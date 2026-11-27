//////////////////CHANGES STARTED //////////////////////////
// clientQuotation.ts (new file)
/**
 * The client quotation rows with the labour inside each item's rate (labour is not shown as its own line).
 *
 * - Modular unit: materials + factory fabrication + its carpentry labour, each with its margin
 *   (labour also with the hub %). Room setting-out and buffer days are shared by the room's units.
 * - Wall / floor / ceiling / electrical lines: their trade's labour is added to their rate.
 * - Labour of a trade whose work has no line in the room (e.g. painting while the walls are excluded) is shown
 *   as a work row, e.g. "Painters work", so nothing is hidden and the rows add up to the subtotal.
 * - Labour for the whole site is shared by every row, by amount.
 *
 * The rows of all rooms add up exactly to quote.subtotal.
 */
import { FURNITURE_CATALOG } from "../catalog/furnitureCatalog";
import { isShutterFinishKind, SHUTTER_FINISHES } from "../catalog/furnitureFinishCatalog";
import type { EditorRoom } from "../editor/editorModel";
import { furnitureKey } from "../labourEngine/labourEngineCore";
import type { LabourPlan } from "../labourEngine/labourEngineTypes";
import type { PriceUnit } from "../types/studio.types";
import { allocateLabour, CATEGORIES_OF_TARGET, labourPriceFactor, splitLabour } from "./labourAllocation";
import type { LabourShare } from "./labourAllocation";
import { furnitureLabourCostOf, roundCurrency } from "./studioPricing";
import type { QuoteLine, StudioQuote } from "./studioPricing";

/** How a row's amount is made up (shown under the row when "Show breakdown" is on). */
export interface ClientRowBreakdown {
  /** Materials (and installation) at cost, and the margin on them. */
  materialCost: number;
  materialMargin: number;
  /** Factory fabrication at cost, and the margin on it. */
  fabricationCost: number;
  fabricationMargin: number;
  fabricationWorking: string;
  /** Labour at cost, and the hub % + margin on it. */
  labourCost: number;
  labourExtra: number;
  labourWorking: string;
  /** Margin % on materials and fabrication. */
  marginPercentage: number;
}

export interface ClientQuotationRow {
  rowKey: string;
  description: string;
  detail: string;
  quantity: number;
  unit: PriceUnit;
  rate: number;
  amount: number;
  breakdown: ClientRowBreakdown;
  /** A work row (labour of a trade with no priced item in this room). */
  isWorkRow: boolean;
}

export interface ClientQuotationRoom {
  roomKey: string;
  roomName: string;
  rows: ClientQuotationRow[];
  subtotal: number;
}

export interface ClientQuotation {
  rooms: ClientQuotationRoom[];
  /** Work for the whole site when there is no row to carry it. */
  siteRows: ClientQuotationRow[];
  /** = quote.subtotal */
  rowsTotal: number;
  labourCost: number;
  labourTotal: number;
  fabricationTotal: number;
}

/** The labour cost the quote was priced with: the saved Labour Engine cost, else the labour saved on each furniture. */
export const quoteLabourBase = (rooms: EditorRoom[], savedLabourCost: number | null | undefined): number =>
  savedLabourCost != null ? savedLabourCost : roundCurrency(rooms.reduce((total, room) => total + room.furniture.reduce((sum, item) => sum + furnitureLabourCostOf(item), 0), 0));

const emptyBreakdown = (marginPercentage: number): ClientRowBreakdown => ({
  materialCost: 0, materialMargin: 0, fabricationCost: 0, fabricationMargin: 0, fabricationWorking: "", labourCost: 0, labourExtra: 0, labourWorking: "", marginPercentage,
});

interface WorkingRow extends ClientQuotationRow {
  /** Labour cost and price added to this row (before rounding to the total). */
  labourCostAdded: number;
  labourPriceAdded: number;
  labourTrades: Set<string>;
  baseAmount: number;
}

const furnitureDetail = (item: EditorRoom["furniture"][number], room: EditorRoom): string => {
  const selection = item.shutterFinishOverride ?? room.furnitureMaterials.shutterFinish;
  const finishKind = isShutterFinishKind(selection.materialType) ? selection.materialType : room.roomKind === "kitchen" ? "acrylic" : "laminateMatt";
  const finish = SHUTTER_FINISHES[finishKind].displayName;
  const accessories = item.accessories.map((accessory) => accessory.label).filter(Boolean).join(", ");
  const sheetsOf = (isRole: (rateKey: string) => boolean) => item.priceBreakdown.filter((line) => isRole(line.rateKey)).reduce((total, line) => total + (line.sheetsRequired ?? 0), 0);
  const plywoodSheets = sheetsOf((rateKey) => rateKey.startsWith("carcass."));
  const backPanelSheets = sheetsOf((rateKey) => rateKey === "backPanel");
  const laminateSheets = sheetsOf((rateKey) => rateKey.startsWith("shutter."));
  const sheets = [plywoodSheets ? `plywood ${plywoodSheets} pc` : "", backPanelSheets ? `back panel ${backPanelSheets} pc` : "", laminateSheets ? `laminate ${laminateSheets} pc` : ""].filter(Boolean).join(", ");
  return [
    `${Math.round(item.width)} W × ${Math.round(item.height)} H × ${Math.round(item.depth)} D mm`,
    finish && item.shutterType !== "open" ? `${finish}${selection.productName ? ` (${selection.productName})` : ""} shutters` : "",
    accessories,
    sheets ? `Sheets (8 × 4 ft): ${sheets}` : "",
  ].filter(Boolean).join(" · ");
};

const shortTradeName = (name: string) => name.split(" (")[0];

/** Builds the client quotation rows (see the file comment). */
export const buildClientQuotation = (
  rooms: EditorRoom[],
  quote: StudioQuote,
  options: { plan?: LabourPlan | null; labourBase: number; marginPercentage: number },
): ClientQuotation => {
  const { labourBase, marginPercentage } = options;
  const shares = allocateLabour(options.plan, rooms, labourBase);
  const factor = labourPriceFactor(quote, labourBase);
  const { byFurniture, otherShares } = splitLabour(shares, rooms);

  const roomRows = new Map<string, WorkingRow[]>();
  const roomLineRows = new Map<string, Map<string, WorkingRow>>(); // lineKey → row (non-furniture lines)
  const lineCategory = new Map<string, QuoteLine["category"]>();

  for (const roomQuote of quote.rooms) {
    const room = rooms.find((candidate) => candidate.clientKey === roomQuote.roomKey);
    if (!room) continue;
    const rows: WorkingRow[] = [];
    // Modular units: materials + fabrication + labour.
    for (const item of room.furniture) {
      const labourCost = byFurniture.get(furnitureKey(item)) ?? 0;
      if (item.totalPrice <= 0 && labourCost <= 0) continue;
      const materialCost = roundCurrency(item.materialCost + item.installationCost);
      const fabricationCost = roundCurrency(item.fabricationCost ?? 0);
      const materialMargin = fabricationCost > 0 ? roundCurrency((item.materialCost * marginPercentage) / 100) : roundCurrency(item.marginAmount);
      const fabricationMargin = roundCurrency(item.marginAmount - materialMargin);
      const fabrication = item.fabrication;
      const entry = FURNITURE_CATALOG[item.furnitureType];
      rows.push({
        rowKey: item.clientKey,
        description: `${item.code} ${entry?.displayName ?? item.furnitureType}`,
        detail: furnitureDetail(item, room),
        quantity: 1,
        unit: "piece",
        rate: item.totalPrice,
        amount: item.totalPrice,
        baseAmount: item.totalPrice,
        isWorkRow: false,
        labourCostAdded: labourCost,
        labourPriceAdded: labourCost * factor,
        labourTrades: new Set(labourCost > 0 ? ["Carpentry (installation)"] : []),
        breakdown: {
          ...emptyBreakdown(marginPercentage),
          materialCost, materialMargin, fabricationCost, fabricationMargin: fabricationCost > 0 ? fabricationMargin : 0,
          fabricationWorking: fabrication && fabricationCost > 0 ? `${fabrication.edgeBandingLabel}: ${fabrication.sheets} sheets × ${fabrication.sheetAreaSquareFeet} sqft = ${fabrication.squareFeet} sqft × ₹${fabrication.ratePerSquareFoot}` : "",
        },
      });
    }
    // Other priced lines, one row per line for now (grouped below).
    const lineRows = new Map<string, WorkingRow>();
    for (const line of roomQuote.lines) {
      if (line.category === "furniture" || !line.isIncluded || line.amount <= 0) continue;
      const row: WorkingRow = {
        rowKey: `${room.clientKey}-${line.lineKey}`, description: line.label, detail: line.working, quantity: line.quantity, unit: line.unit, rate: line.unitPrice, amount: line.amount, baseAmount: line.amount,
        isWorkRow: false, labourCostAdded: 0, labourPriceAdded: 0, labourTrades: new Set(), breakdown: { ...emptyBreakdown(marginPercentage), materialCost: line.amount },
      };
      lineRows.set(line.lineKey, row);
      lineCategory.set(`${room.clientKey}|${line.lineKey}`, line.category);
      rows.push(row);
    }
    roomRows.set(room.clientKey, rows);
    roomLineRows.set(room.clientKey, lineRows);
  }

  const addLabour = (targets: WorkingRow[], share: LabourShare) => {
    const total = targets.reduce((sum, row) => sum + row.baseAmount, 0);
    targets.forEach((row) => {
      const portion = total > 0 ? row.baseAmount / total : 1 / targets.length;
      row.labourCostAdded += share.cost * portion;
      row.labourPriceAdded += share.cost * factor * portion;
      row.labourTrades.add(shortTradeName(share.tradeName));
    });
  };
  const workRows = new Map<string, WorkingRow>(); // room|trade → work row
  const siteShares: LabourShare[] = [];
  for (const share of otherShares) {
    if (!share.roomKey || !roomRows.has(share.roomKey)) {
      siteShares.push(share);
      continue;
    }
    const rows = roomRows.get(share.roomKey) ?? [];
    const lineRows = [...(roomLineRows.get(share.roomKey)?.entries() ?? [])];
    let targets: WorkingRow[] = [];
    if (share.target === "walls" || share.target === "floor" || share.target === "ceiling" || share.target === "electrical") {
      const categories = CATEGORIES_OF_TARGET[share.target];
      targets = lineRows.filter(([lineKey]) => categories.includes(lineCategory.get(`${share.roomKey}|${lineKey}`) ?? "decor")).map(([, row]) => row);
    } else {
      targets = rows.filter((row) => !row.isWorkRow);
    }
    if (targets.length > 0) {
      addLabour(targets, share);
      continue;
    }
    // No item in this room for this work: a work row of that trade (no word "labour").
    const workKey = `${share.roomKey}|${share.tradeKey}`;
    let workRow = workRows.get(workKey);
    if (!workRow) {
      workRow = {
        rowKey: `work-${workKey}`, description: `${shortTradeName(share.tradeName)} work`, detail: "", quantity: 1, unit: "lumpSum", rate: 0, amount: 0, baseAmount: 0,
        isWorkRow: true, labourCostAdded: 0, labourPriceAdded: 0, labourTrades: new Set([shortTradeName(share.tradeName)]), breakdown: emptyBreakdown(marginPercentage),
      };
      workRows.set(workKey, workRow);
      rows.push(workRow);
    }
    workRow.labourCostAdded += share.cost;
    workRow.labourPriceAdded += share.cost * factor;
    const quantityText = share.quantity > 0 ? `${share.what}: ${Math.round(share.quantity * 100) / 100} ${share.unit}` : share.what;
    workRow.detail = workRow.detail ? `${workRow.detail} · ${quantityText}` : quantityText;
  }
  // Whole-site labour: shared by every row of every room, by amount; a site row if there are no rows.
  const allRows = [...roomRows.values()].flat().filter((row) => row.baseAmount > 0);
  const siteRows: WorkingRow[] = [];
  for (const share of siteShares) {
    if (allRows.length > 0) {
      addLabour(allRows, share);
      continue;
    }
    siteRows.push({
      rowKey: `site-${share.tradeKey}-${siteRows.length}`, description: `${shortTradeName(share.tradeName)} work`, detail: share.what, quantity: 1, unit: "lumpSum", rate: 0, amount: 0, baseAmount: 0,
      isWorkRow: true, labourCostAdded: share.cost, labourPriceAdded: share.cost * factor, labourTrades: new Set([shortTradeName(share.tradeName)]), breakdown: emptyBreakdown(marginPercentage),
    });
  }

  // Amounts: priced amount + labour price, rounded; the rounding difference goes on the largest row.
  const everyRow = [...[...roomRows.values()].flat(), ...siteRows];
  for (const row of everyRow) {
    row.amount = roundCurrency(row.baseAmount + row.labourPriceAdded);
    row.breakdown.labourCost = roundCurrency(row.labourCostAdded);
    row.breakdown.labourExtra = roundCurrency(row.amount - row.baseAmount - row.breakdown.labourCost);
    row.breakdown.labourWorking = [...row.labourTrades].join(", ");
  }
  const difference = roundCurrency(quote.subtotal - everyRow.reduce((total, row) => total + row.amount, 0));
  if (difference !== 0 && everyRow.length > 0 && Math.abs(difference) < 5) {
    const largest = everyRow.reduce((best, row) => (row.amount > best.amount ? row : best), everyRow[0]);
    largest.amount = roundCurrency(largest.amount + difference);
    largest.breakdown.labourExtra = roundCurrency(largest.breakdown.labourExtra + difference);
  }

  const furnitureRowKeys = new Set(rooms.flatMap((room) => room.furniture.map((item) => item.clientKey)));
  // Group equal non-furniture rows (same label and rate), so 8 downlights print as one row of 8.
  const finish = (rows: WorkingRow[]): ClientQuotationRow[] => {
    const result: ClientQuotationRow[] = [];
    const grouped = new Map<string, ClientQuotationRow>();
    for (const row of rows) {
      if (row.amount <= 0) continue;
      const isLine = !row.isWorkRow && !furnitureRowKeys.has(row.rowKey);
      const key = isLine ? `${row.description}|${row.rate}|${row.unit}` : "";
      const existing = key ? grouped.get(key) : undefined;
      const clean: ClientQuotationRow = { rowKey: row.rowKey, description: row.description, detail: row.detail, quantity: row.quantity, unit: row.unit, rate: row.rate, amount: row.amount, breakdown: { ...row.breakdown }, isWorkRow: row.isWorkRow };
      if (existing) {
        existing.quantity = Math.round((existing.quantity + clean.quantity) * 100) / 100;
        existing.amount = roundCurrency(existing.amount + clean.amount);
        existing.breakdown.materialCost = roundCurrency(existing.breakdown.materialCost + clean.breakdown.materialCost);
        existing.breakdown.labourCost = roundCurrency(existing.breakdown.labourCost + clean.breakdown.labourCost);
        existing.breakdown.labourExtra = roundCurrency(existing.breakdown.labourExtra + clean.breakdown.labourExtra);
        continue;
      }
      if (key) grouped.set(key, clean);
      result.push(clean);
    }
    // Rate = amount ÷ quantity (labour is inside the rate).
    for (const row of result) row.rate = row.quantity > 0 ? roundCurrency(row.amount / row.quantity) : row.amount;
    return result;
  };
  const clientRooms: ClientQuotationRoom[] = quote.rooms
    .map((roomQuote) => {
      const rows = finish(roomRows.get(roomQuote.roomKey) ?? []);
      return { roomKey: roomQuote.roomKey, roomName: roomQuote.roomName, rows, subtotal: roundCurrency(rows.reduce((total, row) => total + row.amount, 0)) };
    })
    .filter((room) => room.rows.length > 0);
  const clientSiteRows = finish(siteRows);
  return {
    rooms: clientRooms,
    siteRows: clientSiteRows,
    rowsTotal: roundCurrency(clientRooms.reduce((total, room) => total + room.subtotal, 0) + clientSiteRows.reduce((total, row) => total + row.amount, 0)),
    labourCost: roundCurrency(labourBase),
    labourTotal: quote.labourTotal,
    fabricationTotal: roundCurrency(rooms.reduce((total, room) => total + room.furniture.reduce((sum, item) => sum + (item.fabricationCost ?? 0), 0), 0)),
  };
};
/////////////////////////CHGNES ENDED/////////////////////////
