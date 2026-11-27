// labourAllocation.ts (new file)
/**
 * Where the labour of the quote goes: the Labour Engine's trade costs split to each room, trade and furniture.
 *
 * - Each trade's cost (man-days × day rate + helper-days × helper rate, buffer days included) is split over
 *   that trade's work lines by their hours (hours × day rate + helper hours × helper rate).
 * - A line of one furniture goes to that furniture; wall / floor / ceiling / electrical lines go to that part
 *   of the room; room setting-out goes to the room.
 * - Rooms with the same name (e.g. three "Toilet") share their non-furniture lines by floor area.
 * - Everything is scaled so the shares add up to the labour cost the quote was priced with (labourBase).
 *
 * Used by the quotation (labour inside each item's rate), the quote tab and the project cost.
 */
import type { EditorRoom } from "../editor/editorModel";
import { furnitureKey } from "../labourEngine/labourEngineCore";
import type { LabourPlan } from "../labourEngine/labourEngineTypes";
import { furnitureLabourCostOf, roundCurrency } from "./studioPricing";
import type { QuoteCategory, StudioQuote } from "./studioPricing";

/** What a share of labour belongs to. "room": a room-level job (setting-out, cleaning …). */
export type LabourTargetKind = "furniture" | "walls" | "floor" | "ceiling" | "electrical" | "room";

export interface LabourShare {
  /** null: work for the whole site, not one room. */
  roomKey: string | null;
  roomName: string;
  tradeKey: string;
  tradeName: string;
  /** The furniture this labour belongs to (target "furniture"). */
  itemKey: string | null;
  target: LabourTargetKind;
  /** The work, e.g. "Wall putty, 2 coats + sanding" or "Wardrobe: install". */
  what: string;
  quantity: number;
  unit: string;
  /** ₹ before hub and margin. All shares add up to the quote's labour cost. */
  cost: number;
}

const targetOfLine = (what: string, tradeKey: string): LabourTargetKind => {
  if (/^wall\b/i.test(what)) return "walls";
  if (/^ceiling\b/i.test(what)) return "ceiling";
  if (/^(floor|skirting)\b/i.test(what)) return "floor";
  if (tradeKey === "electrical") return "electrical";
  return "room";
};

const areaOf = (room: EditorRoom) => Math.max(1, (room.width || 0) * (room.depth || 0));

/**
 * The labour of the quote by room, trade and furniture.
 * plan: the Labour Engine plan (null → the labour saved on each furniture is used).
 * labourBase: the labour cost the quote was priced with (before hub and margin).
 */
export const allocateLabour = (plan: LabourPlan | null | undefined, rooms: EditorRoom[], labourBase: number): LabourShare[] => {
  const roomsByName = new Map<string, EditorRoom[]>();
  for (const room of rooms) roomsByName.set(room.name, [...(roomsByName.get(room.name) ?? []), room]);
  const roomOfItem = new Map<string, EditorRoom>();
  for (const room of rooms) for (const item of room.furniture) roomOfItem.set(furnitureKey(item), room);

  const raw: LabourShare[] = [];
  const push = (share: Omit<LabourShare, "roomKey" | "roomName">, roomName: string, itemKey: string | null) => {
    if (!(share.cost > 0)) return;
    const itemRoom = itemKey ? roomOfItem.get(itemKey) : undefined;
    if (itemRoom) {
      raw.push({ ...share, itemKey, target: "furniture", roomKey: itemRoom.clientKey, roomName: itemRoom.name });
      return;
    }
    const namedRooms = roomsByName.get(roomName) ?? [];
    if (namedRooms.length === 0) {
      raw.push({ ...share, itemKey: null, target: "room", roomKey: null, roomName: roomName || "Whole site" });
      return;
    }
    const totalArea = namedRooms.reduce((total, room) => total + areaOf(room), 0);
    for (const room of namedRooms) {
      raw.push({ ...share, itemKey: null, roomKey: room.clientKey, roomName: room.name, cost: (share.cost * areaOf(room)) / totalArea, quantity: (share.quantity * areaOf(room)) / totalArea });
    }
  };

  if (plan) {
    const helperRate = Number(plan.config.helperRate) || 0;
    for (const tradePlan of Object.values(plan.trades)) {
      if (!(tradePlan.cost > 0)) continue;
      const tradeKey = tradePlan.trade.key;
      const lines = plan.lines.filter((line) => line.norm.trade === tradeKey);
      const weightOf = (line: (typeof lines)[number]) => line.hours * tradePlan.rate + line.helperHours * helperRate;
      const totalWeight = lines.reduce((total, line) => total + weightOf(line), 0);
      if (totalWeight <= 0) {
        push({ tradeKey, tradeName: tradePlan.trade.name, itemKey: null, target: "room", what: tradePlan.trade.name, quantity: 0, unit: "", cost: tradePlan.cost }, "", null);
        continue;
      }
      for (const line of lines) {
        const cost = (tradePlan.cost * weightOf(line)) / totalWeight;
        push({ tradeKey, tradeName: tradePlan.trade.name, itemKey: line.itemKey, target: targetOfLine(line.what, tradeKey), what: line.norm.label || line.what, quantity: line.quantity, unit: line.norm.unit, cost }, line.roomName, line.itemKey);
      }
    }
  } else {
    // No Labour Engine plan: the labour saved on each furniture (carpentry).
    for (const room of rooms) {
      for (const item of room.furniture) {
        push({ tradeKey: "carpentry", tradeName: "Carpenters", itemKey: furnitureKey(item), target: "furniture", what: `${item.code} labour`, quantity: 1, unit: "unit", cost: furnitureLabourCostOf(item) }, room.name, furnitureKey(item));
      }
    }
  }

  // Merge equal shares (same room, trade, furniture, target and work) and scale to the quote's labour cost.
  const merged = new Map<string, LabourShare>();
  for (const share of raw) {
    const key = `${share.roomKey}|${share.tradeKey}|${share.itemKey}|${share.target}|${share.what}|${share.unit}`;
    const existing = merged.get(key);
    if (existing) {
      existing.cost += share.cost;
      existing.quantity += share.quantity;
    } else merged.set(key, { ...share });
  }
  const shares = [...merged.values()];
  const rawTotal = shares.reduce((total, share) => total + share.cost, 0);
  if (rawTotal <= 0) {
    return labourBase > 0 ? [{ roomKey: null, roomName: "Whole site", tradeKey: "site", tradeName: "Site work", itemKey: null, target: "room", what: "Site work", quantity: 0, unit: "", cost: roundCurrency(labourBase) }] : [];
  }
  const factor = labourBase > 0 ? labourBase / rawTotal : 1;
  const scaled = shares.map((share) => ({ ...share, cost: roundCurrency(share.cost * factor), quantity: Math.round(share.quantity * 100) / 100 }));
  // The rounding difference goes on the largest share, so the shares add up exactly.
  const target = labourBase > 0 ? roundCurrency(labourBase) : roundCurrency(rawTotal);
  const difference = roundCurrency(target - scaled.reduce((total, share) => total + share.cost, 0));
  if (difference !== 0 && scaled.length > 0) {
    const largest = scaled.reduce((best, share) => (share.cost > best.cost ? share : best), scaled[0]);
    largest.cost = roundCurrency(largest.cost + difference);
  }
  return scaled;
};

/**
 * Labour of each furniture (its own lines plus its share of the room's carpentry setting-out and buffer, shared
 * by the room's furniture in proportion to their labour), and the rest of the labour (walls, floor, ceiling,
 * electrical, room jobs and site work). ₹ before hub and margin. The input shares are not changed.
 */
export const splitLabour = (shares: LabourShare[], rooms: EditorRoom[]): { byFurniture: Map<string, number>; otherShares: LabourShare[] } => {
  const byFurniture = new Map<string, number>();
  for (const share of shares) if (share.target === "furniture" && share.itemKey) byFurniture.set(share.itemKey, (byFurniture.get(share.itemKey) ?? 0) + share.cost);
  const otherShares: LabourShare[] = [];
  const ownLabour = new Map(byFurniture);
  for (const share of shares) {
    if (share.target === "furniture") continue;
    const room = share.roomKey ? rooms.find((candidate) => candidate.clientKey === share.roomKey) : undefined;
    const units = (room?.furniture ?? []).filter((item) => item.totalPrice > 0);
    if (share.target !== "room" || share.tradeKey !== "carpentry" || units.length === 0) {
      otherShares.push({ ...share });
      continue;
    }
    const weights = units.map((item) => ownLabour.get(furnitureKey(item)) ?? 0);
    const totalWeight = weights.reduce((total, weight) => total + weight, 0);
    units.forEach((item, index) => {
      const portion = totalWeight > 0 ? (share.cost * weights[index]) / totalWeight : share.cost / units.length;
      byFurniture.set(furnitureKey(item), (byFurniture.get(furnitureKey(item)) ?? 0) + portion);
    });
  }
  return { byFurniture, otherShares };
};

/** The hub % and margin % on labour, as one multiplier: the quote's labour total ÷ its labour cost. */
export const labourPriceFactor = (quote: StudioQuote, labourBase: number): number => (labourBase > 0 ? quote.labourTotal / labourBase : 1);

/** The quote category a labour target is folded into in the quotation. */
export const CATEGORIES_OF_TARGET: Record<Exclude<LabourTargetKind, "furniture" | "room">, QuoteCategory[]> = {
  walls: ["walls"],
  floor: ["floor"],
  ceiling: ["ceiling"],
  electrical: ["electrical", "lighting"],
};

//////////////////CHANGES STARTED //////////////////////////
/** One work line of a furniture's labour: the norm, its working and its cost at the day rates. */
export interface FurnitureLabourLine { what: string; formula: string; hours: number; helperHours: number; cost: number }
export interface FurnitureLabourDetail {
  itemKey: string;
  code: string;
  furnitureType: string;
  lines: FurnitureLabourLine[];
  /** Σ lines: hours × day rate ÷ hours a day (+ helpers). */
  directCost: number;
  /** Crew-day rounding and buffer days of the trade, shared by hours (and scaling to the saved labour cost). */
  crewAndBuffer: number;
  /** The room's setting-out and other carpentry without a unit, shared by the room's units. */
  roomShare: number;
  total: number;
}
export interface RoomLabourDetail {
  roomKey: string | null;
  roomName: string;
  furniture: FurnitureLabourDetail[];
  carpentryTotal: number;
  /** Other trades, room-wise only (painting, tiling, electrical …). */
  trades: { tradeName: string; works: string; amount: number }[];
  total: number;
}

/**
 * Labour of the quote, furniture-wise (carpentry) and room-wise (other trades), with how each furniture's amount is
 * worked out. ₹ before hub and margin; the house total = the labour cost the quote was priced with.
 */
export const labourDetailsByRoom = (plan: LabourPlan | null | undefined, rooms: EditorRoom[], labourBase: number): { rooms: RoomLabourDetail[]; houseTotal: number } => {
  const shares = allocateLabour(plan, rooms, labourBase);
  const { byFurniture, otherShares } = splitLabour(shares, rooms);
  const hoursPerDay = Math.max(1, Number(plan?.config.hoursPerDay) || 7);
  const helperRate = Number(plan?.config.helperRate) || 0;
  const result: RoomLabourDetail[] = [];
  for (const room of rooms) {
    const furniture: FurnitureLabourDetail[] = [];
    for (const item of room.furniture) {
      const key = furnitureKey(item);
      const total = byFurniture.get(key) ?? 0;
      if (total <= 0) continue;
      const own = shares.filter((share) => share.target === "furniture" && share.itemKey === key).reduce((sum, share) => sum + share.cost, 0);
      const lines: FurnitureLabourLine[] = (plan?.lines ?? [])
        .filter((line) => line.itemKey === key && line.norm.trade === "carpentry")
        .map((line) => {
          const rate = plan?.trades[line.norm.trade]?.rate ?? 0;
          return { what: line.norm.label || line.what, formula: line.formula, hours: line.hours, helperHours: line.helperHours, cost: roundCurrency((line.hours * rate + line.helperHours * helperRate) / hoursPerDay) };
        });
      const directCost = roundCurrency(lines.reduce((sum, line) => sum + line.cost, 0));
      furniture.push({
        itemKey: key, code: item.code, furnitureType: item.furnitureType, lines, directCost,
        crewAndBuffer: roundCurrency(own - directCost), roomShare: roundCurrency(total - own), total: roundCurrency(total),
      });
    }
    const tradeMap = new Map<string, { amount: number; works: Map<string, { quantity: number; unit: string }> }>();
    for (const share of otherShares) {
      if (share.roomKey !== room.clientKey) continue;
      const entry = tradeMap.get(share.tradeName) ?? { amount: 0, works: new Map() };
      entry.amount += share.cost;
      const work = entry.works.get(share.what) ?? { quantity: 0, unit: share.unit };
      work.quantity += share.quantity;
      entry.works.set(share.what, work);
      tradeMap.set(share.tradeName, entry);
    }
    const trades = [...tradeMap.entries()].filter(([, entry]) => entry.amount > 0).map(([tradeName, entry]) => ({
      tradeName,
      works: [...entry.works.entries()].map(([what, work]) => (work.quantity > 0 ? `${what} ${Math.round(work.quantity * 100) / 100} ${work.unit}` : what)).join(" · "),
      amount: roundCurrency(entry.amount),
    }));
    const carpentryTotal = roundCurrency(furniture.reduce((sum, unit) => sum + unit.total, 0));
    const total = roundCurrency(carpentryTotal + trades.reduce((sum, trade) => sum + trade.amount, 0));
    if (total > 0) result.push({ roomKey: room.clientKey, roomName: room.name, furniture, carpentryTotal, trades, total });
  }
  const siteTrades = new Map<string, number>();
  for (const share of otherShares) if (!share.roomKey) siteTrades.set(share.tradeName, (siteTrades.get(share.tradeName) ?? 0) + share.cost);
  if (siteTrades.size > 0) {
    const trades = [...siteTrades.entries()].map(([tradeName, amount]) => ({ tradeName, works: "", amount: roundCurrency(amount) }));
    result.push({ roomKey: null, roomName: "Whole site", furniture: [], carpentryTotal: 0, trades, total: roundCurrency(trades.reduce((sum, trade) => sum + trade.amount, 0)) });
  }
  return { rooms: result, houseTotal: roundCurrency(result.reduce((sum, room) => sum + room.total, 0)) };
};
/////////////////////////CHGNES ENDED/////////////////////////
