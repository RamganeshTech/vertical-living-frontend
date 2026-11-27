


// //  MD SIR VERSION

// import { Download } from "lucide-react";
// //////////////////CHANGES STARTED //////////////////////////
// import { Fragment } from "react";
// /////////////////////////CHGNES ENDED/////////////////////////
// import { FURNITURE_CATALOG } from "../../catalog/furnitureCatalog";
// import { PRICE_UNIT_LABELS } from "../../catalog/rateCatalog";
// import type { EditorRoom } from "../../editor/editorModel";
// import { QUOTE_CATEGORY_LABELS } from "../../pricing/studioPricing";
// import type { QuoteCategory, StudioQuote } from "../../pricing/studioPricing";

// import { furnitureLabourCostOf } from "../../pricing/studioPricing";
// import { formatIndianRupees } from "../../utils/studioFormatters";
// import { furnitureLabourArea } from "../../formula/labourFormula";
// import { furnitureKey } from "../../labourEngine/labourEngineCore";
// import type { ModuleLabour } from "../../labourEngine/labourEngineTypes";
// import { formatPurchaseQuantity, isTiledRateKey, isPlankRateKey, piecesPerBoxFor, purchaseFor, tilePurchase  } from "../../production/purchaseUnits";
// // import { formatPurchaseQuantity, isTiledRateKey, isPlankRateKey, piecesPerBoxFor, purchaseFor, tilePurchase } from "../../production/purchaseUnits";
// import type { PurchaseQuantity } from "../../production/purchaseUnits";
// import { houseSheetGroups, SHEET_ROLE_LABELS } from "../../production/houseSheets";
// //////////////////CHANGES STARTED //////////////////////////
// import type { LabourPlan } from "../../labourEngine/labourEngineTypes";
// import { allocateLabour, splitLabour } from "../../pricing/labourAllocation";
// import type { LabourShare } from "../../pricing/labourAllocation";
// import type { PricingSettings } from "../../types/studio.types";
// /////////////////////////CHGNES ENDED/////////////////////////
// // interface CostLine {
// export interface CostLine {
//   itemNo: string;
//   description: string;
//   detail: string;
//   quantity: number;
//   unit: string;
//   rate: number;
//   amount: number;
//   isSample: boolean;
//   isMissing: boolean;
//   /** The studio's rate key, to show the quantity in the unit a shop sells in (sheets, litres, boxes ...). */
//   rateKey?: string;
//   /** Tiles and planks: the tile size of the room, for boxes and pieces. */
//   tile?: { width: number; height: number; boxCoverage: number };
//   /** Quantity in the unit a shop sells in. The amount is NOT worked out from it: amount stays quantity × rate. */
//   purchase?: PurchaseQuantity;
// }

// // interface CostSection {
// export interface CostSection {
//   key: string;
//   letter: string;
//   title: string;
//   lines: CostLine[];
//   subtotal: number;
// }

// const round2 = (value: number) => Math.round(value * 100) / 100;
// const formatQuantity = (quantity: number) => quantity.toLocaleString("en-IN", { maximumFractionDigits: 2 });

// /** Which Project cost section a furniture-level QuoteLine belongs in, by its real rateKey (from furnitureBreakdownRequests). */
// type FurnitureBucket = "boards" | "finishes" | "vendor" | "hardware" | "other";
// // const classifyFurnitureLine = (rateKey: string): FurnitureBucket => {
// //   if (rateKey === "") return "vendor"; // whole unit priced as a catalogue product
// //   if (rateKey.startsWith("carcass.") || rateKey === "backPanel" || rateKey === "plinth") return "boards";
// //   if (rateKey.startsWith("shutter.")) return "finishes";
// //   if (rateKey.startsWith("countertop.")) return "vendor";
// //   if (rateKey === "hinge" || rateKey === "drawerChannel" || rateKey.startsWith("handle.") || rateKey === "hangingRod" || rateKey.startsWith("accessory.")) return "hardware";
// //   return "other";
// // };


// // after
// // Boards were listed twice: "Plywood" (boardCostLines) and again as "Carcass boards" under Other furniture costs,
// // because carcass.* fell through to "other". Carcass and back panel are now only in boardCostLines (in sheets).
// type FurnitureBucketOrSheets = FurnitureBucket | "sheets";
// // const classifyFurnitureLine = (rateKey: string): FurnitureBucket => {
// const classifyFurnitureLine = (rateKey: string): FurnitureBucketOrSheets => {
//   if (rateKey === "") return "vendor"; // whole unit priced as a catalogue product
//   if (rateKey.startsWith("carcass.") || rateKey === "backPanel") return "sheets";
//   if (rateKey === "fabrication.edgeBanding") return "sheets"; // its own section (factory fabrication)
//   if (rateKey === "plinth") return "boards";
//   // if (rateKey === "backPanel" || rateKey === "plinth") return "boards"; // carcass. is handled separately by boardCostLines (named "Plywood")
//   if (rateKey.startsWith("shutter.")) return "finishes";
//   if (rateKey.startsWith("countertop.")) return "vendor";
//   if (rateKey === "hinge" || rateKey === "drawerChannel" || rateKey.startsWith("handle.") || rateKey === "hangingRod" || rateKey.startsWith("accessory.")) return "hardware";
//   return "other";
// };

// // after (new function)
// /** Plywood lines from every furniture item's priceBreakdown, grouped by thickness + rate, shown simply as "Plywood". */
// // const boardCostLines = (rooms: EditorRoom[]): CostLine[] => {
// //   const grouped = new Map<string, CostLine>();
// //   for (const room of rooms) {
// //     for (const item of room.furniture) {
// //       for (const line of item.priceBreakdown) {
// //         if (line.sheetsRequired == null || line.thickness == null || line.totalPrice <= 0) continue;
// //         const key = `${line.thickness}|${line.unitPrice}`;
// //         const existing = grouped.get(key);
// //         if (existing) {
// //           existing.quantity = round2(existing.quantity + line.quantity);
// //           existing.amount = round2(existing.amount + line.totalPrice);
// //           continue;
// //         }
// //         grouped.set(key, {
// //           itemNo: "",
// //           description: "Plywood",
// //           detail: "",
// //           quantity: line.quantity,
// //           unit: "sqft",
// //           rate: line.unitPrice,
// //           amount: line.totalPrice,
// //           isSample: false,
// //           isMissing: line.unitPrice <= 0,
// //           rateKey: line.rateKey,
// //         });
// //       }
// //     }
// //   }
// //   return [...grouped.values()];
// // };
// // Carcass and back panel, once each, in whole sheets (each furniture's own sheets added up), with the sqft.
// const boardCostLines = (rooms: EditorRoom[]): CostLine[] =>
//   houseSheetGroups(rooms)
//     .filter((group) => group.role !== "laminate" && group.amount > 0)
//     .map((group) => ({
//       itemNo: "",
//       description: `${group.brand || group.material}${group.thickness != null && !(group.brand || group.material).includes(String(group.thickness)) ? ` · ${group.thickness} mm` : ""} (${SHEET_ROLE_LABELS[group.role]})`,
//       detail: `${group.sheets} pc × ${group.unitPrice > 0 ? `₹${formatQuantity(round2(group.unitPrice * 32))} a sheet` : "no rate"} · ${formatQuantity(group.squareFeet)} sqft`,
//       quantity: group.sheets,
//       unit: "pc",
//       rate: round2(group.unitPrice * 32),
//       amount: round2(group.amount),
//       isSample: false,
//       isMissing: group.unitPrice <= 0,
//     }));

// /** Factory fabrication: one row per furniture built in the factory, (carcass + back panel sheets) × 32 sqft × edge banding rate. */
// const fabricationCostLines = (rooms: EditorRoom[]): CostLine[] =>
//   rooms.flatMap((room) =>
//     room.furniture
//       .filter((item) => (item.fabricationCost ?? 0) > 0 && item.fabrication)
//       .map((item) => {
//         const fabrication = item.fabrication!;
//         return {
//           itemNo: "",
//           description: `${room.name} ${item.code} · ${FURNITURE_CATALOG[item.furnitureType]?.displayName ?? item.furnitureType}`,
//           detail: `${fabrication.edgeBandingLabel} · ${fabrication.sheets} sheets (${fabrication.carcassSheets} carcass + ${fabrication.backPanelSheets} back panel) × ${fabrication.sheetAreaSquareFeet} sqft`,
//           quantity: fabrication.squareFeet,
//           unit: "sqft",
//           rate: fabrication.ratePerSquareFoot,
//           amount: item.fabricationCost ?? 0,
//           isSample: false,
//           isMissing: fabrication.ratePerSquareFoot <= 0,
//         };
//       }),
//   );

// /** Furniture-category lines, grouped by material (rateKey + rate + description), real rate and amount, across the whole studio. */
// const furnitureCostLines = (quote: StudioQuote, bucket: FurnitureBucket): CostLine[] => {
//   // const grouped = new Map<string, { description: string; quantity: number; unit: string; rate: number; amount: number; origin: string }>();
//   const grouped = new Map<string, { description: string; quantity: number; unit: string; rate: number; amount: number; origin: string; rateKey: string }>();
//   for (const roomQuote of quote.rooms) {
//     for (const line of roomQuote.lines) {
//       if (line.category !== "furniture" || classifyFurnitureLine(line.rateKey) !== bucket || !line.isIncluded || line.amount <= 0) continue;
//       // label is pushed as `${unit code and name}: ${material description}`; the part after the colon is the material itself.
//       const description = line.rateKey === "" ? line.label : (line.label.split(": ").slice(1).join(": ") || line.label);
//       const key = `${line.rateKey}|${description}|${line.unitPrice}`;
//       const existing = grouped.get(key);
//       if (existing) {
//         existing.quantity = round2(existing.quantity + line.quantity);
//         existing.amount = round2(existing.amount + line.amount);
//         continue;
//       }
//       // grouped.set(key, { description, quantity: line.quantity, unit: PRICE_UNIT_LABELS[line.unit] ?? line.unit, rate: line.unitPrice, amount: line.amount, origin: line.origin });
//       grouped.set(key, { description, quantity: line.quantity, unit: PRICE_UNIT_LABELS[line.unit] ?? line.unit, rate: line.unitPrice, amount: line.amount, origin: line.origin, rateKey: line.rateKey });
//     }
//   }
//   // return [...grouped.values()].map((group) => ({ itemNo: "", description: group.description, detail: "", quantity: group.quantity, unit: group.unit, rate: group.rate, amount: group.amount, isSample: group.origin === "sample", isMissing: group.origin === "missing" }));
//   return [...grouped.values()].map((group) => ({ itemNo: "", description: group.description, detail: "", quantity: group.quantity, unit: group.unit, rate: group.rate, amount: group.amount, isSample: group.origin === "sample", isMissing: group.origin === "missing", rateKey: group.rateKey }));
// };

// /**
//  * Carpenter labour: one row per priced furniture unit, with the amount the quote was priced with. When the
//  * Labour Engine priced the unit, the row shows its hours and build route; otherwise the earlier sq ft area and rate.
//  */
// const labourCostLines = (rooms: EditorRoom[], moduleLabour?: Record<string, ModuleLabour>): CostLine[] =>
//   rooms.flatMap((room) =>
//     room.furniture
//       // Same labour amount as the quote (labour object; labourCost only for older studios).
//       .filter((item) => furnitureLabourCostOf(item) > 0)
//       .map((item) => {
//         // Labour read from the labour object (labourCost only for older studios). Named itemLabourCost below.
//         const itemLabourCost = furnitureLabourCostOf(item);
//         const entry = FURNITURE_CATALOG[item.furnitureType];
//         const area = furnitureLabourArea(item.furnitureType, item.width, item.height, item.depth);
//         const engineLabour = moduleLabour?.[furnitureKey(item)];
//         const isSquareFootPriced = item.labourRatePerSquareFoot > 0 && Math.abs(area * item.labourRatePerSquareFoot - item.labourCost) < 1;
//         if (engineLabour && !isSquareFootPriced) {
//           const hours = round2(engineLabour.skilledHours);
//           return {
//             itemNo: "",
//             description: `${room.name} ${item.code} · ${entry?.displayName ?? item.furnitureType}`,
//             // The carpenter day rate is the one the Labour Engine used (rate card from the backend), saved with the furniture.
//             detail: `Labour Engine · ${engineLabour.route === "site" ? "made at site" : "factory, fitted at site"} · ${hours} h + ${round2(engineLabour.helperHours)} helper h`
//               + (item.labour?.dayRate ? ` · carpenter ₹${round2(item.labour.dayRate).toLocaleString("en-IN")} a day` : ""),
//             quantity: hours,
//             unit: "hours",
//             // rate: hours > 0 ? round2(item.labourCost / hours) : 0,
//             rate: hours > 0 ? round2(itemLabourCost / hours) : 0,

//             // amount: item.labourCost,
//             amount: itemLabourCost,

//             // Not a sample: the amount is the Labour Engine's, at the labour rates saved in the backend.
//             isSample: false,
//             isMissing: false,
//           };
//         }
//         return {
//           itemNo: "",
//           description: `${room.name} ${item.code} · ${entry?.displayName ?? item.furnitureType}`,
//           detail: item.labourCategoryName || "No labour category set",
//           quantity: round2(area),
//           unit: "sqft",
//           rate: item.labourRatePerSquareFoot,
//           amount: item.labourCost,
//           isSample: false,
//           isMissing: !item.labourCategoryName || item.labourRatePerSquareFoot <= 0,
//         };
//       }),
//   );

// /** Everything that isn't furniture (walls, floor, ceiling, openings, lighting, electrical, loose items): the same
//  * priced lines the quotation shows, grouped by material across every room, real rate and amount. */
// // const categoryCostLines = (quote: StudioQuote, category: QuoteCategory): CostLine[] => {
// //   const grouped = new Map<string, { description: string; quantity: number; unit: string; rate: number; amount: number; origin: string }>();
// //   for (const roomQuote of quote.rooms) {
// //     for (const line of roomQuote.lines) {
// //       if (line.category !== category || !line.isIncluded || line.amount <= 0) continue;
// //       const key = `${line.label}|${line.unitPrice}|${line.unit}`;
// //       const existing = grouped.get(key);
// //       if (existing) {
// //         existing.quantity = round2(existing.quantity + line.quantity);
// //         existing.amount = round2(existing.amount + line.amount);
// //         continue;
// //       }
// //       grouped.set(key, { description: line.label, quantity: line.quantity, unit: PRICE_UNIT_LABELS[line.unit] ?? line.unit, rate: line.unitPrice, amount: line.amount, origin: line.origin });
// //     }
// //   }
// //   return [...grouped.values()].map((group) => ({ itemNo: "", description: group.description, detail: "", quantity: group.quantity, unit: group.unit, rate: group.rate, amount: group.amount, isSample: group.origin === "sample", isMissing: group.origin === "missing" }));
// // };

// // Same lines and amounts as before; the rate key and (for tiles) the room's tile size are kept with each group, so
// // the Qty column can show sheets, litres, boxes ... Tiles of different sizes are kept apart.
// const tileOfLine = (rooms: EditorRoom[], roomKey: string, lineKey: string): CostLine["tile"] => {
//   const room = rooms.find((candidate) => candidate.clientKey === roomKey);
//   if (!room) return undefined;
//   if (lineKey === "floor") return { width: room.floor.tileWidth, height: room.floor.tileHeight, boxCoverage: room.floor.boxCoverageInSquareFeet };
//   for (const wall of room.walls) {
//     const layerIndex = wall.layers.findIndex((layer, index) => `${wall.label}-${layer._id ?? index}` === lineKey);
//     if (layerIndex >= 0) {
//       const layer = wall.layers[layerIndex];
//       return { width: layer.tileWidth, height: layer.tileHeight, boxCoverage: layer.boxCoverageInSquareFeet };
//     }
//   }
//   return undefined;
// };

// const categoryCostLines = (quote: StudioQuote, category: QuoteCategory, rooms: EditorRoom[] = []): CostLine[] => {
//   const grouped = new Map<string, { description: string; quantity: number; unit: string; rate: number; amount: number; origin: string; rateKey: string; tile?: CostLine["tile"] }>();
//   for (const roomQuote of quote.rooms) {
//     for (const line of roomQuote.lines) {
//       if (line.category !== category || !line.isIncluded || line.amount <= 0) continue;
//       const tile = isTiledRateKey(line.rateKey) ? tileOfLine(rooms, roomQuote.roomKey, line.lineKey) : undefined;
//       const key = `${line.label}|${line.unitPrice}|${line.unit}|${tile ? `${tile.width}x${tile.height}` : ""}`;
//       const existing = grouped.get(key);
//       if (existing) {
//         existing.quantity = round2(existing.quantity + line.quantity);
//         existing.amount = round2(existing.amount + line.amount);
//         continue;
//       }
//       grouped.set(key, { description: line.label, quantity: line.quantity, unit: PRICE_UNIT_LABELS[line.unit] ?? line.unit, rate: line.unitPrice, amount: line.amount, origin: line.origin, rateKey: line.rateKey, tile });
//     }
//   }
//   return [...grouped.values()].map((group) => ({ itemNo: "", description: group.description, detail: "", quantity: group.quantity, unit: group.unit, rate: group.rate, amount: group.amount, isSample: group.origin === "sample", isMissing: group.origin === "missing", rateKey: group.rateKey, tile: group.tile }));
// };

// /** The quantity in the unit a shop sells in. Only for display: the amount stays quantity × rate as priced. */
// const withPurchase = (line: CostLine): CostLine => {
//   if (!line.rateKey) return line;
//   if (line.tile && isTiledRateKey(line.rateKey)) {
//     const size = { width: line.tile.width, height: line.tile.height, piecesPerBox: piecesPerBoxFor(line.tile, line.tile.boxCoverage) };
//     return { ...line, purchase: tilePurchase(line.quantity, size, isPlankRateKey(line.rateKey) ? "planks" : "pieces") };
//   }
//   const purchase = purchaseFor(line.rateKey, line.quantity, line.unit === "sqft" ? "squareFoot" : line.unit === "rft" ? "runningFoot" : line.unit, line.unit);
//   return purchase.unit === line.unit && purchase.quantity === round2(line.quantity) ? line : { ...line, purchase };
// };

// const OTHER_CATEGORIES: QuoteCategory[] = ["walls", "floor", "ceiling", "openings", "lighting", "electrical", "decor"];

// //////////////////CHANGES STARTED //////////////////////////
// /** Labour of all trades (Labour Engine), one row per trade: the labour cost the quote was priced with. */
// const tradeLabourLines = (shares: LabourShare[]): CostLine[] => {
//   const byTrade = new Map<string, { name: string; amount: number; works: Map<string, { quantity: number; unit: string }> }>();
//   for (const share of shares) {
//     const entry = byTrade.get(share.tradeKey) ?? { name: share.tradeName, amount: 0, works: new Map() };
//     entry.amount += share.cost;
//     const work = entry.works.get(share.what) ?? { quantity: 0, unit: share.unit };
//     work.quantity += share.quantity;
//     entry.works.set(share.what, work);
//     byTrade.set(share.tradeKey, entry);
//   }
//   return [...byTrade.values()].filter((entry) => entry.amount > 0).map((entry) => ({
//     itemNo: "",
//     description: entry.name,
//     detail: [...entry.works.entries()].slice(0, 6).map(([what, work]) => (work.quantity > 0 ? `${what}: ${formatQuantity(round2(work.quantity))} ${work.unit}` : what)).join(" · "),
//     quantity: 1,
//     unit: "job",
//     rate: round2(entry.amount),
//     amount: round2(entry.amount),
//     isSample: false,
//     isMissing: false,
//   }));
// };

// /** Labour by room: each trade, and carpentry furniture-wise (setting-out shared by the room's units). ₹ before hub and margin. */
// export interface RoomLabourRow { roomName: string; work: string; amount: number }
// export const labourByRoomRows = (shares: LabourShare[], rooms: EditorRoom[]): { roomName: string; rows: RoomLabourRow[]; total: number }[] => {
//   const { byFurniture, otherShares } = splitLabour(shares, rooms);
//   const result: { roomName: string; rows: RoomLabourRow[]; total: number }[] = [];
//   for (const room of rooms) {
//     const rows: RoomLabourRow[] = [];
//     for (const item of room.furniture) {
//       const amount = byFurniture.get(furnitureKey(item)) ?? 0;
//       if (amount > 0) rows.push({ roomName: room.name, work: `Carpentry · ${item.code} ${FURNITURE_CATALOG[item.furnitureType]?.displayName ?? item.furnitureType}`, amount: round2(amount) });
//     }
//     const byTrade = new Map<string, number>();
//     for (const share of otherShares) if (share.roomKey === room.clientKey) byTrade.set(share.tradeName, (byTrade.get(share.tradeName) ?? 0) + share.cost);
//     for (const [tradeName, amount] of byTrade) if (amount > 0) rows.push({ roomName: room.name, work: tradeName, amount: round2(amount) });
//     if (rows.length > 0) result.push({ roomName: room.name, rows, total: round2(rows.reduce((total, row) => total + row.amount, 0)) });
//   }
//   const siteByTrade = new Map<string, number>();
//   for (const share of otherShares) if (!share.roomKey) siteByTrade.set(share.tradeName, (siteByTrade.get(share.tradeName) ?? 0) + share.cost);
//   const siteRows = [...siteByTrade.entries()].filter(([, amount]) => amount > 0).map(([tradeName, amount]) => ({ roomName: "Whole site", work: tradeName, amount: round2(amount) }));
//   if (siteRows.length > 0) result.push({ roomName: "Whole site", rows: siteRows, total: round2(siteRows.reduce((total, row) => total + row.amount, 0)) });
//   return result;
// };

// /** Fabrication of each furniture, grouped by room, and the house total. */
// export const fabricationByRoom = (rooms: EditorRoom[]) => {
//   const roomsWithFabrication = rooms
//     .map((room) => {
//       const units = room.furniture.filter((item) => (item.fabricationCost ?? 0) > 0 && item.fabrication);
//       return {
//         roomName: room.name,
//         units: units.map((item) => ({ name: `${item.code} ${FURNITURE_CATALOG[item.furnitureType]?.displayName ?? item.furnitureType}`, fabrication: item.fabrication!, amount: item.fabricationCost ?? 0 })),
//         sheets: units.reduce((total, item) => total + (item.fabrication?.sheets ?? 0), 0),
//         squareFeet: units.reduce((total, item) => total + (item.fabrication?.squareFeet ?? 0), 0),
//         total: round2(units.reduce((total, item) => total + (item.fabricationCost ?? 0), 0)),
//       };
//     })
//     .filter((room) => room.units.length > 0);
//   return {
//     rooms: roomsWithFabrication,
//     sheets: roomsWithFabrication.reduce((total, room) => total + room.sheets, 0),
//     squareFeet: round2(roomsWithFabrication.reduce((total, room) => total + room.squareFeet, 0)),
//     total: round2(roomsWithFabrication.reduce((total, room) => total + room.total, 0)),
//   };
// };
// /////////////////////////CHGNES ENDED/////////////////////////

// // const buildProjectCostSections = (rooms: EditorRoom[], quote: StudioQuote): CostSection[] => {
// //   const raw: { key: string; title: string; lines: CostLine[] }[] = [
// //     { key: "boards", title: "Boards", lines: furnitureCostLines(quote, "boards") },
// // const buildProjectCostSections = (rooms: EditorRoom[], quote: StudioQuote, moduleLabour?: Record<string, ModuleLabour>): CostSection[] => {
// // Exported for the documents snapshot saved with the studio.
// //////////////////CHANGES STARTED //////////////////////////
// // export const buildProjectCostSections = (rooms: EditorRoom[], quote: StudioQuote, moduleLabour?: Record<string, ModuleLabour>): CostSection[] => {
// // labourShares: the labour of all trades (Labour Engine), so the cost has the same labour as the quote.
// export const buildProjectCostSections = (rooms: EditorRoom[], quote: StudioQuote, moduleLabour?: Record<string, ModuleLabour>, labourShares?: LabourShare[]): CostSection[] => {
// /////////////////////////CHGNES ENDED/////////////////////////
//   const raw: { key: string; title: string; lines: CostLine[] }[] = [
//     // { key: "boards", title: "Boards", lines: [...boardCostLines(rooms), ...furnitureCostLines(quote, "boards")] },
//     { key: "boards", title: "Boards (whole 8 × 4 ft sheets)", lines: [...boardCostLines(rooms), ...furnitureCostLines(quote, "boards")] },
//     { key: "finishes", title: "Shutter and door finishes", lines: furnitureCostLines(quote, "finishes") },
//     { key: "vendor", title: "Vendor products and worktops", lines: furnitureCostLines(quote, "vendor") },
//     { key: "hardware", title: "Hardware and accessories", lines: furnitureCostLines(quote, "hardware") },
//     { key: "otherFurniture", title: "Other furniture costs", lines: furnitureCostLines(quote, "other") },
//     { key: "fabrication", title: "Factory fabrication (edge banding)", lines: fabricationCostLines(rooms) },
//     // { key: "labour", title: "Carpenter labour (site)", lines: labourCostLines(rooms, moduleLabour) },
// //////////////////CHANGES STARTED //////////////////////////
//     // { key: "labour", title: "Carpenter labour (installation at site)", lines: labourCostLines(rooms, moduleLabour) },
//     labourShares
//       ? { key: "labour", title: "Labour, all trades (carpentry = installation of factory units)", lines: tradeLabourLines(labourShares) }
//       : { key: "labour", title: "Carpenter labour (installation at site)", lines: labourCostLines(rooms, moduleLabour) },
// /////////////////////////CHGNES ENDED/////////////////////////
//     // ...OTHER_CATEGORIES.map((category) => ({ key: category, title: QUOTE_CATEGORY_LABELS[category], lines: categoryCostLines(quote, category) })),
//     ...OTHER_CATEGORIES.map((category) => ({ key: category, title: QUOTE_CATEGORY_LABELS[category], lines: categoryCostLines(quote, category, rooms) })),
//   ];
//   return raw
//     .filter((section) => section.lines.length > 0)
//     .map((section, index) => {
//       const letter = String.fromCharCode(65 + index);
//       // const lines = section.lines.map((line, lineIndex) => ({ ...line, itemNo: `${letter}${lineIndex + 1}` }));
//       const lines = section.lines.map((line, lineIndex) => withPurchase({ ...line, itemNo: `${letter}${lineIndex + 1}` }));
//       return { ...section, letter, lines, subtotal: round2(lines.reduce((sum, line) => sum + line.amount, 0)) };
//     });
// };

// const csvCell = (value: string | number): string => {
//   const text = String(value);
//   return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
// };

// const projectCostToCsv = (sections: CostSection[], total: number): string =>
//   [
//     // ["Item", "Description", "Detail", "Qty", "Unit", "Rate", "Amount"],
//     // ...sections.flatMap((section) => [
//     //   [`${section.letter}. ${section.title}`, "", "", "", "", "", ""],
//     //   ...section.lines.map((line) => [line.itemNo, line.description, line.detail, line.quantity, line.unit, line.rate, line.amount]),
//     //   ["", `Subtotal ${section.letter}`, "", "", "", "", section.subtotal],
//     // ]),
//     // ["", "TOTAL COST (before margin and GST)", "", "", "", "", total],
//     // "Buy as" = the quantity in the unit a shop sells in; Qty × Rate = Amount stays as priced.
//     ["Item", "Description", "Detail", "Buy as", "Qty", "Unit", "Rate", "Amount"],
//     ...sections.flatMap((section) => [
//       [`${section.letter}. ${section.title}`, "", "", "", "", "", "", ""],
//       ...section.lines.map((line) => [line.itemNo, line.description, line.detail, line.purchase ? [formatPurchaseQuantity(line.purchase.quantity, line.purchase.unit), ...line.purchase.alsoAs.filter((text) => !text.endsWith(line.unit))].join(" · ") : "", line.quantity, line.unit, line.rate, line.amount]),
//       ["", `Subtotal ${section.letter}`, "", "", "", "", "", section.subtotal],
//     ]),
//     ["", "TOTAL COST (before margin and GST)", "", "", "", "", "", total],
//   ]
//     .map((row) => row.map(csvCell).join(","))
//     .join("\n");

// interface ProjectCostDocumentProps {
//   rooms: EditorRoom[];
//   quote: StudioQuote;
//   quoteNo: string;
//   /** Labour Engine labour per module (optional): shows hours and build route on the labour rows. */
//   moduleLabour?: Record<string, ModuleLabour>;
//   //////////////////CHANGES STARTED //////////////////////////
//   /** Labour Engine plan and the labour cost the quote was priced with: labour of all trades in the cost. */
//   labourPlan?: LabourPlan | null;
//   labourBase?: number;
//   hubLabourPercentage?: number;
//   /** Margin, adjustment and GST: the summary adds up to the quotation total. */
//   pricingSettings?: PricingSettings;
//   /////////////////////////CHGNES ENDED/////////////////////////
// }

// /** The internal cost working: materials (by real rate, no sample pricing hidden), factory-priced finishes and
//  * carpenter labour, all from the same 3D design the quote itself is priced from. Before margin and GST — not the
//  * client quotation; see the Quotation tab for that. */
// //////////////////CHANGES STARTED //////////////////////////
// // export const ProjectCostDocument = ({ rooms, quote, quoteNo, moduleLabour }: ProjectCostDocumentProps) => {
// //   const sections = buildProjectCostSections(rooms, quote, moduleLabour);
// export const ProjectCostDocument = ({ rooms, quote, quoteNo, moduleLabour, labourPlan, labourBase, hubLabourPercentage = 0, pricingSettings }: ProjectCostDocumentProps) => {
//   const labourShares = labourBase !== undefined ? allocateLabour(labourPlan, rooms, labourBase) : undefined;
//   const sections = buildProjectCostSections(rooms, quote, moduleLabour, labourShares);
//   const roomLabour = labourShares ? labourByRoomRows(labourShares, rooms) : [];
//   const fabrication = fabricationByRoom(rooms);
//   // From cost to the quotation total.
//   const sumOf = (keys: (key: string) => boolean) => round2(sections.filter((section) => keys(section.key)).reduce((total, section) => total + section.subtotal, 0));
//   const materialsTotal = sumOf((key) => key !== "fabrication" && key !== "labour");
//   const fabricationTotal = sumOf((key) => key === "fabrication");
//   const labourCost = sumOf((key) => key === "labour");
//   const installationTotal = round2(rooms.reduce((total, room) => total + room.furniture.reduce((sum, item) => sum + (item.totalPrice > 0 ? item.installationCost : 0), 0), 0));
//   const furnitureMargin = round2(rooms.reduce((total, room) => total + room.furniture.reduce((sum, item) => sum + item.marginAmount, 0), 0));
//   const labourAfterHub = round2(labourCost * (1 + hubLabourPercentage / 100));
//   const labourHub = round2(labourAfterHub - labourCost);
//   const labourMargin = round2(quote.labourTotal - labourAfterHub);
//   const costTotal = round2(materialsTotal + installationTotal + fabricationTotal + labourCost);
//   const workedSubtotal = round2(costTotal + furnitureMargin + labourHub + labourMargin);
//   const subtotalDifference = round2(quote.subtotal - workedSubtotal);
//   const additionalCharges = round2(quote.grandTotal - quote.taxableAmount - quote.gstAmount);
// /////////////////////////CHGNES ENDED/////////////////////////
//   const total = round2(sections.reduce((sum, section) => sum + section.subtotal, 0));
//   const allLines = sections.flatMap((section) => section.lines);
//   const sampleCount = allLines.filter((line) => line.isSample).length;
//   const missingCount = allLines.filter((line) => line.isMissing).length;

//   const downloadCsv = () => {
//     const url = URL.createObjectURL(new Blob([ + projectCostToCsv(sections, total)], { type: "text/csv;charset=utf-8" }));
//     const link = document.createElement("a");
//     link.href = url;
//     link.download = `${quoteNo}-project-cost.csv`;
//     link.click();
//     URL.revokeObjectURL(url);
//   };

//   if (sections.length === 0) return <p className="rounded-lg bg-white p-4 text-sm text-slate-600">No modular units in this studio yet.</p>;

//   return (
//     <article className="mx-auto max-w-[210mm] space-y-4 bg-white p-6 text-[12px] text-slate-900 print:p-0">
//       <header className="flex flex-wrap items-start justify-between gap-2 border-b-4 border-indigo-600 pb-2">
//         <div>
//           <h1 className="text-lg font-black">Project cost · {quoteNo}</h1>
//           <p className="text-[11px] text-slate-600">Materials, finishes and carpenter labour, from the 3D design · before margin and GST</p>
//         </div>
//         <button type="button" onClick={downloadCsv} className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 print:hidden">
//           <Download size={14} aria-hidden="true" /> Excel (CSV)
//         </button>
//       </header>

//       {(sampleCount > 0 || missingCount > 0) && (
//         <p className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-[11px] text-amber-800">
//           {sampleCount > 0 && <>{sampleCount} line{sampleCount === 1 ? "" : "s"} use sample rates (not your configured prices). </>}
//           {missingCount > 0 && <>{missingCount} line{missingCount === 1 ? "" : "s"} have no rate set yet.</>}
//         </p>
//       )}

//       <section className="break-inside-avoid rounded-lg border border-slate-200">
//         <h2 className="border-b border-slate-200 px-3 py-1.5 text-xs font-extrabold uppercase tracking-wide text-slate-600">Summary</h2>
//         <div className="divide-y divide-slate-100">
//           {sections.map((section) => (
//             <div key={section.key} className="flex items-baseline justify-between px-3 py-1">
//               <span><span className="mr-1.5 font-bold text-indigo-700">{section.letter}</span>{section.title}</span>
//               <span className="tabular-nums font-semibold">{formatIndianRupees(section.subtotal)}</span>
//             </div>
//           ))}
//           <div className="flex items-baseline justify-between bg-slate-900 px-3 py-1.5 font-black text-white">
//             <span>Total cost</span>
//             <span className="tabular-nums">{formatIndianRupees(total)}</span>
//           </div>
//         </div>
//       </section>

//       {/* //////////////////CHANGES STARTED ////////////////////////// */}
//       {/* From the cost to the quotation total: every rupee of the quote is explained here. */}
//       <section className="break-inside-avoid rounded-lg border-2 border-indigo-600">
//         <h2 className="border-b border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-extrabold uppercase tracking-wide text-indigo-800">From cost to the quotation total</h2>
//         <div className="divide-y divide-slate-100">
//           {[
//             { label: "Materials (all material sections above)", amount: materialsTotal },
//             ...(installationTotal > 0 ? [{ label: "Installation charges on furniture", amount: installationTotal }] : []),
//             { label: `Factory fabrication (${fabrication.sheets} sheets × 32 sqft = ${formatQuantity(fabrication.squareFeet)} sqft × edge banding rate)`, amount: fabricationTotal },
//             { label: "Labour, all trades", amount: labourCost },
//           ].map((row) => (
//             <div key={row.label} className="flex justify-between px-3 py-1"><span>+ {row.label}</span><span className="tabular-nums">{formatIndianRupees(row.amount)}</span></div>
//           ))}
//           <div className="flex justify-between bg-slate-100 px-3 py-1 font-bold"><span>= Cost</span><span className="tabular-nums">{formatIndianRupees(costTotal)}</span></div>
//           <div className="flex justify-between px-3 py-1"><span>+ Margin {pricingSettings?.marginPercentage ?? ""}% on furniture materials and fabrication</span><span className="tabular-nums">{formatIndianRupees(furnitureMargin)}</span></div>
//           <div className="flex justify-between px-3 py-1"><span>+ Hub {hubLabourPercentage}% on labour</span><span className="tabular-nums">{formatIndianRupees(labourHub)}</span></div>
//           <div className="flex justify-between px-3 py-1"><span>+ Margin {pricingSettings?.marginPercentage ?? ""}% on labour</span><span className="tabular-nums">{formatIndianRupees(labourMargin)}</span></div>
//           {Math.abs(subtotalDifference) >= 0.01 && <div className="flex justify-between px-3 py-1 text-amber-800"><span>+ Other (rounding, or lines priced outside these sections)</span><span className="tabular-nums">{formatIndianRupees(subtotalDifference)}</span></div>}
//           <div className="flex justify-between bg-slate-100 px-3 py-1 font-bold"><span>= Subtotal (as in the quotation)</span><span className="tabular-nums">{formatIndianRupees(quote.subtotal)}</span></div>
//           {quote.adjustmentAmount !== 0 && <div className="flex justify-between px-3 py-1"><span>+ Project adjustment {pricingSettings?.projectAdjustmentPercentage ?? ""}%</span><span className="tabular-nums">{formatIndianRupees(quote.adjustmentAmount)}</span></div>}
//           <div className="flex justify-between px-3 py-1"><span>+ GST {pricingSettings?.gstPercentage ?? ""}%</span><span className="tabular-nums">{formatIndianRupees(quote.gstAmount)}</span></div>
//           {additionalCharges > 0.5 && <div className="flex justify-between px-3 py-1"><span>+ Additional charges (with margin)</span><span className="tabular-nums">{formatIndianRupees(additionalCharges)}</span></div>}
//           <div className="flex justify-between bg-slate-900 px-3 py-1.5 font-black text-white"><span>= Quotation total</span><span className="tabular-nums text-orange-300">{formatIndianRupees(quote.grandTotal)}</span></div>
//         </div>
//       </section>

//       {fabrication.rooms.length > 0 && (
//         <section className="break-inside-avoid">
//           <h2 className="mb-1 text-sm font-extrabold">Factory fabrication by furniture and room</h2>
//           <table className="w-full border-collapse text-[11px]">
//             <thead><tr className="text-left text-[10px] uppercase text-slate-500"><th className="py-1">Furniture</th><th className="py-1">Working</th><th className="py-1 text-right">Amount</th></tr></thead>
//             <tbody>
//               {fabrication.rooms.map((room) => (
//                 <Fragment key={room.roomName}>
//                   {room.units.map((unit) => (
//                     <tr key={`${room.roomName}-${unit.name}`} className="border-t border-slate-100">
//                       <td className="py-0.5">{room.roomName} · {unit.name}</td>
//                       <td className="py-0.5 text-slate-600">{unit.fabrication.sheets} sheets × {unit.fabrication.sheetAreaSquareFeet} sqft = {formatQuantity(unit.fabrication.squareFeet)} sqft × ₹{unit.fabrication.ratePerSquareFoot}</td>
//                       <td className="py-0.5 text-right tabular-nums">{formatIndianRupees(unit.amount)}</td>
//                     </tr>
//                   ))}
//                   <tr className="border-t border-slate-300 bg-slate-50 font-bold"><td className="py-0.5" colSpan={2}>{room.roomName} total ({room.sheets} sheets, {formatQuantity(room.squareFeet)} sqft)</td><td className="py-0.5 text-right tabular-nums">{formatIndianRupees(room.total)}</td></tr>
//                 </Fragment>
//               ))}
//               <tr className="border-t-2 border-slate-900 font-black"><td className="py-1" colSpan={2}>House total: {fabrication.sheets} sheets × 32 sqft = {formatQuantity(fabrication.squareFeet)} sqft</td><td className="py-1 text-right tabular-nums">{formatIndianRupees(fabrication.total)}</td></tr>
//             </tbody>
//           </table>
//         </section>
//       )}

//       {roomLabour.length > 0 && (
//         <section className="break-inside-avoid">
//           <h2 className="mb-1 text-sm font-extrabold">Labour by room (cost, before hub and margin)</h2>
//           <table className="w-full border-collapse text-[11px]">
//             <thead><tr className="text-left text-[10px] uppercase text-slate-500"><th className="py-1">Room</th><th className="py-1">Trade / furniture</th><th className="py-1 text-right">Amount</th></tr></thead>
//             <tbody>
//               {roomLabour.map((room) => (
//                 <Fragment key={room.roomName}>
//                   {room.rows.map((row) => (
//                     <tr key={`${room.roomName}-${row.work}`} className="border-t border-slate-100"><td className="py-0.5">{row.roomName}</td><td className="py-0.5">{row.work}</td><td className="py-0.5 text-right tabular-nums">{formatIndianRupees(row.amount)}</td></tr>
//                   ))}
//                   <tr className="border-t border-slate-300 bg-slate-50 font-bold"><td className="py-0.5" colSpan={2}>{room.roomName} labour</td><td className="py-0.5 text-right tabular-nums">{formatIndianRupees(room.total)}</td></tr>
//                 </Fragment>
//               ))}
//               <tr className="border-t-2 border-slate-900 font-black"><td className="py-1" colSpan={2}>Labour, all rooms</td><td className="py-1 text-right tabular-nums">{formatIndianRupees(round2(roomLabour.reduce((sum, room) => sum + room.total, 0)))}</td></tr>
//             </tbody>
//           </table>
//         </section>
//       )}
//       {/* /////////////////////////CHGNES ENDED///////////////////////// */}

//       {sections.map((section) => (
//         <section key={section.key} className="break-inside-avoid">
//           <h2 className="mb-1 text-sm font-extrabold">
//             <span className="text-indigo-700">{section.letter}.</span> {section.title}
//           </h2>
//           <table className="w-full border-collapse text-[11px]">
//             <thead>
//               <tr className="text-left text-[10px] uppercase text-slate-500">
//                 <th className="py-1 pr-1">No.</th>
//                 <th className="py-1">Item and specification</th>
//                 <th className="py-1 text-right">Qty</th>
//                 <th className="py-1 text-right">Rate</th>
//                 <th className="py-1 text-right">Amount</th>
//               </tr>
//             </thead>
//             <tbody>
//               {section.lines.map((line) => (
//                 <tr key={line.itemNo} className="border-t border-slate-100 align-top">
//                   <td className="py-1 pr-1 font-mono text-[10px] text-slate-500">{line.itemNo}</td>
//                   <td className="py-1">
//                     <span className="font-semibold">{line.description}</span>
//                     {line.detail && <span className="block text-[10px] text-slate-600">{line.detail}</span>}
//                   </td>
//                   {/* <td className="whitespace-nowrap py-1 text-right tabular-nums">{formatQuantity(line.quantity)} {line.unit}</td> */}
//                   <td className="whitespace-nowrap py-1 text-right align-top tabular-nums">
//                     {line.purchase ? (
//                       <>
//                         <span className="font-semibold">{formatPurchaseQuantity(line.purchase.quantity, line.purchase.unit)}</span>
//                         {line.purchase.alsoAs.filter((text) => !text.endsWith(line.unit)).map((text) => <span key={text} className="block text-[10px] text-slate-500">{text}</span>)}
//                         {!line.purchase.alsoAs.some((text) => text.startsWith(`${formatQuantity(line.quantity)} `)) && <span className="block text-[10px] text-slate-500">{formatQuantity(line.quantity)} {line.unit} priced</span>}
//                       </>
//                     ) : (
//                       <>{formatQuantity(line.quantity)} {line.unit}</>
//                     )}
//                   </td>
//                   <td className="whitespace-nowrap py-1 text-right tabular-nums">
//                     {/* {formatIndianRupees(line.rate)} */}
//                     {formatIndianRupees(line.rate)}<span className="text-[10px] text-slate-500"> / {line.unit}</span>
//                     {line.isSample && <span className="ml-1 rounded bg-amber-100 px-1 text-[8.5px] font-bold uppercase text-amber-700">Sample</span>}
//                     {line.isMissing && <span className="ml-1 rounded bg-red-100 px-1 text-[8.5px] font-bold uppercase text-red-700">No rate</span>}
//                   </td>
//                   <td className="whitespace-nowrap py-1 text-right font-semibold tabular-nums">{formatIndianRupees(line.amount)}</td>
//                 </tr>
//               ))}
//               <tr className="border-t-2 border-slate-300 font-bold">
//                 <td className="py-1" colSpan={4}>Subtotal {section.letter}</td>
//                 <td className="py-1 text-right tabular-nums">{formatIndianRupees(section.subtotal)}</td>
//               </tr>
//             </tbody>
//           </table>
//         </section>
//       ))}
//     </article>
//   );
// };





//  MD SIR VERSION

import { Download } from "lucide-react";
import { Fragment } from "react";
import { FURNITURE_CATALOG } from "../../catalog/furnitureCatalog";
import { PRICE_UNIT_LABELS } from "../../catalog/rateCatalog";
import type { EditorRoom } from "../../editor/editorModel";
import { QUOTE_CATEGORY_LABELS } from "../../pricing/studioPricing";
import type { QuoteCategory, StudioQuote } from "../../pricing/studioPricing";

import { furnitureLabourCostOf } from "../../pricing/studioPricing";
import { formatIndianRupees } from "../../utils/studioFormatters";
import { furnitureLabourArea } from "../../formula/labourFormula";
import { furnitureKey } from "../../labourEngine/labourEngineCore";
import type { ModuleLabour } from "../../labourEngine/labourEngineTypes";
import { formatPurchaseQuantity, isTiledRateKey, isPlankRateKey, piecesPerBoxFor, purchaseFor, tilePurchase  } from "../../production/purchaseUnits";
// import { formatPurchaseQuantity, isTiledRateKey, isPlankRateKey, piecesPerBoxFor, purchaseFor, tilePurchase } from "../../production/purchaseUnits";
import type { PurchaseQuantity } from "../../production/purchaseUnits";
import { houseSheetGroups, SHEET_ROLE_LABELS } from "../../production/houseSheets";
import type { LabourPlan } from "../../labourEngine/labourEngineTypes";
import { allocateLabour, splitLabour } from "../../pricing/labourAllocation";
import type { LabourShare } from "../../pricing/labourAllocation";
import type { PricingSettings } from "../../types/studio.types";
// interface CostLine {
export interface CostLine {
  itemNo: string;
  description: string;
  detail: string;
  quantity: number;
  unit: string;
  rate: number;
  amount: number;
  isSample: boolean;
  isMissing: boolean;
  /** The studio's rate key, to show the quantity in the unit a shop sells in (sheets, litres, boxes ...). */
  rateKey?: string;
  /** Tiles and planks: the tile size of the room, for boxes and pieces. */
  tile?: { width: number; height: number; boxCoverage: number };
  /** Quantity in the unit a shop sells in. The amount is NOT worked out from it: amount stays quantity × rate. */
  purchase?: PurchaseQuantity;
}

// interface CostSection {
export interface CostSection {
  key: string;
  letter: string;
  title: string;
  lines: CostLine[];
  subtotal: number;
}

const round2 = (value: number) => Math.round(value * 100) / 100;
const formatQuantity = (quantity: number) => quantity.toLocaleString("en-IN", { maximumFractionDigits: 2 });

/** Which Project cost section a furniture-level QuoteLine belongs in, by its real rateKey (from furnitureBreakdownRequests). */
type FurnitureBucket = "boards" | "finishes" | "vendor" | "hardware" | "other";
// const classifyFurnitureLine = (rateKey: string): FurnitureBucket => {
//   if (rateKey === "") return "vendor"; // whole unit priced as a catalogue product
//   if (rateKey.startsWith("carcass.") || rateKey === "backPanel" || rateKey === "plinth") return "boards";
//   if (rateKey.startsWith("shutter.")) return "finishes";
//   if (rateKey.startsWith("countertop.")) return "vendor";
//   if (rateKey === "hinge" || rateKey === "drawerChannel" || rateKey.startsWith("handle.") || rateKey === "hangingRod" || rateKey.startsWith("accessory.")) return "hardware";
//   return "other";
// };


// after
// Boards were listed twice: "Plywood" (boardCostLines) and again as "Carcass boards" under Other furniture costs,
// because carcass.* fell through to "other". Carcass and back panel are now only in boardCostLines (in sheets).
type FurnitureBucketOrSheets = FurnitureBucket | "sheets";
// const classifyFurnitureLine = (rateKey: string): FurnitureBucket => {
const classifyFurnitureLine = (rateKey: string): FurnitureBucketOrSheets => {
  if (rateKey === "") return "vendor"; // whole unit priced as a catalogue product
  if (rateKey.startsWith("carcass.") || rateKey === "backPanel") return "sheets";
  if (rateKey === "fabrication.edgeBanding") return "sheets"; // its own section (factory fabrication)
  if (rateKey === "plinth") return "boards";
  // if (rateKey === "backPanel" || rateKey === "plinth") return "boards"; // carcass. is handled separately by boardCostLines (named "Plywood")
  if (rateKey.startsWith("shutter.")) return "finishes";
  if (rateKey.startsWith("countertop.")) return "vendor";
  if (rateKey === "hinge" || rateKey === "drawerChannel" || rateKey.startsWith("handle.") || rateKey === "hangingRod" || rateKey.startsWith("accessory.")) return "hardware";
  return "other";
};

// after (new function)
/** Plywood lines from every furniture item's priceBreakdown, grouped by thickness + rate, shown simply as "Plywood". */
// const boardCostLines = (rooms: EditorRoom[]): CostLine[] => {
//   const grouped = new Map<string, CostLine>();
//   for (const room of rooms) {
//     for (const item of room.furniture) {
//       for (const line of item.priceBreakdown) {
//         if (line.sheetsRequired == null || line.thickness == null || line.totalPrice <= 0) continue;
//         const key = `${line.thickness}|${line.unitPrice}`;
//         const existing = grouped.get(key);
//         if (existing) {
//           existing.quantity = round2(existing.quantity + line.quantity);
//           existing.amount = round2(existing.amount + line.totalPrice);
//           continue;
//         }
//         grouped.set(key, {
//           itemNo: "",
//           description: "Plywood",
//           detail: "",
//           quantity: line.quantity,
//           unit: "sqft",
//           rate: line.unitPrice,
//           amount: line.totalPrice,
//           isSample: false,
//           isMissing: line.unitPrice <= 0,
//           rateKey: line.rateKey,
//         });
//       }
//     }
//   }
//   return [...grouped.values()];
// };
// Carcass and back panel, once each, in whole sheets (each furniture's own sheets added up), with the sqft.
const boardCostLines = (rooms: EditorRoom[]): CostLine[] =>
  houseSheetGroups(rooms)
    .filter((group) => group.role !== "laminate" && group.amount > 0)
    .map((group) => ({
      itemNo: "",
      description: `${group.brand || group.material}${group.thickness != null && !(group.brand || group.material).includes(String(group.thickness)) ? ` · ${group.thickness} mm` : ""} (${SHEET_ROLE_LABELS[group.role]})`,
      detail: `${group.sheets} pc × ${group.unitPrice > 0 ? `₹${formatQuantity(round2(group.unitPrice * 32))} a sheet` : "no rate"} · ${formatQuantity(group.squareFeet)} sqft`,
      quantity: group.sheets,
      unit: "pc",
      rate: round2(group.unitPrice * 32),
      amount: round2(group.amount),
      isSample: false,
      isMissing: group.unitPrice <= 0,
    }));

/** Factory fabrication: one row per furniture built in the factory, (carcass + back panel sheets) × 32 sqft × edge banding rate. */
const fabricationCostLines = (rooms: EditorRoom[]): CostLine[] =>
  rooms.flatMap((room) =>
    room.furniture
      .filter((item) => (item.fabricationCost ?? 0) > 0 && item.fabrication)
      .map((item) => {
        const fabrication = item.fabrication!;
        return {
          itemNo: "",
          description: `${room.name} ${item.code} · ${FURNITURE_CATALOG[item.furnitureType]?.displayName ?? item.furnitureType}`,
          detail: `${fabrication.edgeBandingLabel} · ${fabrication.sheets} sheets (${fabrication.carcassSheets} carcass + ${fabrication.backPanelSheets} back panel) × ${fabrication.sheetAreaSquareFeet} sqft`,
          quantity: fabrication.squareFeet,
          unit: "sqft",
          rate: fabrication.ratePerSquareFoot,
          amount: item.fabricationCost ?? 0,
          isSample: false,
          isMissing: fabrication.ratePerSquareFoot <= 0,
        };
      }),
  );

/** Furniture-category lines, grouped by material (rateKey + rate + description), real rate and amount, across the whole studio. */
const furnitureCostLines = (quote: StudioQuote, bucket: FurnitureBucket): CostLine[] => {
  // const grouped = new Map<string, { description: string; quantity: number; unit: string; rate: number; amount: number; origin: string }>();
  const grouped = new Map<string, { description: string; quantity: number; unit: string; rate: number; amount: number; origin: string; rateKey: string }>();
  for (const roomQuote of quote.rooms) {
    for (const line of roomQuote.lines) {
      if (line.category !== "furniture" || classifyFurnitureLine(line.rateKey) !== bucket || !line.isIncluded || line.amount <= 0) continue;
      // label is pushed as `${unit code and name}: ${material description}`; the part after the colon is the material itself.
      const description = line.rateKey === "" ? line.label : (line.label.split(": ").slice(1).join(": ") || line.label);
      const key = `${line.rateKey}|${description}|${line.unitPrice}`;
      const existing = grouped.get(key);
      if (existing) {
        existing.quantity = round2(existing.quantity + line.quantity);
        existing.amount = round2(existing.amount + line.amount);
        continue;
      }
      // grouped.set(key, { description, quantity: line.quantity, unit: PRICE_UNIT_LABELS[line.unit] ?? line.unit, rate: line.unitPrice, amount: line.amount, origin: line.origin });
      grouped.set(key, { description, quantity: line.quantity, unit: PRICE_UNIT_LABELS[line.unit] ?? line.unit, rate: line.unitPrice, amount: line.amount, origin: line.origin, rateKey: line.rateKey });
    }
  }
  // return [...grouped.values()].map((group) => ({ itemNo: "", description: group.description, detail: "", quantity: group.quantity, unit: group.unit, rate: group.rate, amount: group.amount, isSample: group.origin === "sample", isMissing: group.origin === "missing" }));
  return [...grouped.values()].map((group) => ({ itemNo: "", description: group.description, detail: "", quantity: group.quantity, unit: group.unit, rate: group.rate, amount: group.amount, isSample: group.origin === "sample", isMissing: group.origin === "missing", rateKey: group.rateKey }));
};

/**
 * Carpenter labour: one row per priced furniture unit, with the amount the quote was priced with. When the
 * Labour Engine priced the unit, the row shows its hours and build route; otherwise the earlier sq ft area and rate.
 */
const labourCostLines = (rooms: EditorRoom[], moduleLabour?: Record<string, ModuleLabour>): CostLine[] =>
  rooms.flatMap((room) =>
    room.furniture
      // Same labour amount as the quote (labour object; labourCost only for older studios).
      .filter((item) => furnitureLabourCostOf(item) > 0)
      .map((item) => {
        // Labour read from the labour object (labourCost only for older studios). Named itemLabourCost below.
        const itemLabourCost = furnitureLabourCostOf(item);
        const entry = FURNITURE_CATALOG[item.furnitureType];
        const area = furnitureLabourArea(item.furnitureType, item.width, item.height, item.depth);
        const engineLabour = moduleLabour?.[furnitureKey(item)];
        const isSquareFootPriced = item.labourRatePerSquareFoot > 0 && Math.abs(area * item.labourRatePerSquareFoot - item.labourCost) < 1;
        if (engineLabour && !isSquareFootPriced) {
          const hours = round2(engineLabour.skilledHours);
          return {
            itemNo: "",
            description: `${room.name} ${item.code} · ${entry?.displayName ?? item.furnitureType}`,
            // The carpenter day rate is the one the Labour Engine used (rate card from the backend), saved with the furniture.
            detail: `Labour Engine · ${engineLabour.route === "site" ? "made at site" : "factory, fitted at site"} · ${hours} h + ${round2(engineLabour.helperHours)} helper h`
              + (item.labour?.dayRate ? ` · carpenter ₹${round2(item.labour.dayRate).toLocaleString("en-IN")} a day` : ""),
            quantity: hours,
            unit: "hours",
            // rate: hours > 0 ? round2(item.labourCost / hours) : 0,
            rate: hours > 0 ? round2(itemLabourCost / hours) : 0,

            // amount: item.labourCost,
            amount: itemLabourCost,

            // Not a sample: the amount is the Labour Engine's, at the labour rates saved in the backend.
            isSample: false,
            isMissing: false,
          };
        }
        return {
          itemNo: "",
          description: `${room.name} ${item.code} · ${entry?.displayName ?? item.furnitureType}`,
          detail: item.labourCategoryName || "No labour category set",
          quantity: round2(area),
          unit: "sqft",
          rate: item.labourRatePerSquareFoot,
          amount: item.labourCost,
          isSample: false,
          isMissing: !item.labourCategoryName || item.labourRatePerSquareFoot <= 0,
        };
      }),
  );

/** Everything that isn't furniture (walls, floor, ceiling, openings, lighting, electrical, loose items): the same
 * priced lines the quotation shows, grouped by material across every room, real rate and amount. */
// const categoryCostLines = (quote: StudioQuote, category: QuoteCategory): CostLine[] => {
//   const grouped = new Map<string, { description: string; quantity: number; unit: string; rate: number; amount: number; origin: string }>();
//   for (const roomQuote of quote.rooms) {
//     for (const line of roomQuote.lines) {
//       if (line.category !== category || !line.isIncluded || line.amount <= 0) continue;
//       const key = `${line.label}|${line.unitPrice}|${line.unit}`;
//       const existing = grouped.get(key);
//       if (existing) {
//         existing.quantity = round2(existing.quantity + line.quantity);
//         existing.amount = round2(existing.amount + line.amount);
//         continue;
//       }
//       grouped.set(key, { description: line.label, quantity: line.quantity, unit: PRICE_UNIT_LABELS[line.unit] ?? line.unit, rate: line.unitPrice, amount: line.amount, origin: line.origin });
//     }
//   }
//   return [...grouped.values()].map((group) => ({ itemNo: "", description: group.description, detail: "", quantity: group.quantity, unit: group.unit, rate: group.rate, amount: group.amount, isSample: group.origin === "sample", isMissing: group.origin === "missing" }));
// };

// Same lines and amounts as before; the rate key and (for tiles) the room's tile size are kept with each group, so
// the Qty column can show sheets, litres, boxes ... Tiles of different sizes are kept apart.
const tileOfLine = (rooms: EditorRoom[], roomKey: string, lineKey: string): CostLine["tile"] => {
  const room = rooms.find((candidate) => candidate.clientKey === roomKey);
  if (!room) return undefined;
  if (lineKey === "floor") return { width: room.floor.tileWidth, height: room.floor.tileHeight, boxCoverage: room.floor.boxCoverageInSquareFeet };
  for (const wall of room.walls) {
    const layerIndex = wall.layers.findIndex((layer, index) => `${wall.label}-${layer._id ?? index}` === lineKey);
    if (layerIndex >= 0) {
      const layer = wall.layers[layerIndex];
      return { width: layer.tileWidth, height: layer.tileHeight, boxCoverage: layer.boxCoverageInSquareFeet };
    }
  }
  return undefined;
};

const categoryCostLines = (quote: StudioQuote, category: QuoteCategory, rooms: EditorRoom[] = []): CostLine[] => {
  const grouped = new Map<string, { description: string; quantity: number; unit: string; rate: number; amount: number; origin: string; rateKey: string; tile?: CostLine["tile"] }>();
  for (const roomQuote of quote.rooms) {
    for (const line of roomQuote.lines) {
      if (line.category !== category || !line.isIncluded || line.amount <= 0) continue;
      const tile = isTiledRateKey(line.rateKey) ? tileOfLine(rooms, roomQuote.roomKey, line.lineKey) : undefined;
      const key = `${line.label}|${line.unitPrice}|${line.unit}|${tile ? `${tile.width}x${tile.height}` : ""}`;
      const existing = grouped.get(key);
      if (existing) {
        existing.quantity = round2(existing.quantity + line.quantity);
        existing.amount = round2(existing.amount + line.amount);
        continue;
      }
      grouped.set(key, { description: line.label, quantity: line.quantity, unit: PRICE_UNIT_LABELS[line.unit] ?? line.unit, rate: line.unitPrice, amount: line.amount, origin: line.origin, rateKey: line.rateKey, tile });
    }
  }
  return [...grouped.values()].map((group) => ({ itemNo: "", description: group.description, detail: "", quantity: group.quantity, unit: group.unit, rate: group.rate, amount: group.amount, isSample: group.origin === "sample", isMissing: group.origin === "missing", rateKey: group.rateKey, tile: group.tile }));
};

/** The quantity in the unit a shop sells in. Only for display: the amount stays quantity × rate as priced. */
const withPurchase = (line: CostLine): CostLine => {
  if (!line.rateKey) return line;
  if (line.tile && isTiledRateKey(line.rateKey)) {
    const size = { width: line.tile.width, height: line.tile.height, piecesPerBox: piecesPerBoxFor(line.tile, line.tile.boxCoverage) };
    return { ...line, purchase: tilePurchase(line.quantity, size, isPlankRateKey(line.rateKey) ? "planks" : "pieces") };
  }
  const purchase = purchaseFor(line.rateKey, line.quantity, line.unit === "sqft" ? "squareFoot" : line.unit === "rft" ? "runningFoot" : line.unit, line.unit);
  return purchase.unit === line.unit && purchase.quantity === round2(line.quantity) ? line : { ...line, purchase };
};

const OTHER_CATEGORIES: QuoteCategory[] = ["walls", "floor", "ceiling", "openings", "lighting", "electrical", "decor"];

/** Labour of all trades (Labour Engine), one row per trade: the labour cost the quote was priced with. */
const tradeLabourLines = (shares: LabourShare[]): CostLine[] => {
  const byTrade = new Map<string, { name: string; amount: number; works: Map<string, { quantity: number; unit: string }> }>();
  for (const share of shares) {
    const entry = byTrade.get(share.tradeKey) ?? { name: share.tradeName, amount: 0, works: new Map() };
    entry.amount += share.cost;
    const work = entry.works.get(share.what) ?? { quantity: 0, unit: share.unit };
    work.quantity += share.quantity;
    entry.works.set(share.what, work);
    byTrade.set(share.tradeKey, entry);
  }
  return [...byTrade.values()].filter((entry) => entry.amount > 0).map((entry) => ({
    itemNo: "",
    description: entry.name,
    detail: [...entry.works.entries()].slice(0, 6).map(([what, work]) => (work.quantity > 0 ? `${what}: ${formatQuantity(round2(work.quantity))} ${work.unit}` : what)).join(" · "),
    quantity: 1,
    unit: "job",
    rate: round2(entry.amount),
    amount: round2(entry.amount),
    isSample: false,
    isMissing: false,
  }));
};

/** Labour by room: each trade, and carpentry furniture-wise (setting-out shared by the room's units). ₹ before hub and margin. */
export interface RoomLabourRow { roomName: string; work: string; amount: number }
export const labourByRoomRows = (shares: LabourShare[], rooms: EditorRoom[]): { roomName: string; rows: RoomLabourRow[]; total: number }[] => {
  const { byFurniture, otherShares } = splitLabour(shares, rooms);
  const result: { roomName: string; rows: RoomLabourRow[]; total: number }[] = [];
  for (const room of rooms) {
    const rows: RoomLabourRow[] = [];
    for (const item of room.furniture) {
      const amount = byFurniture.get(furnitureKey(item)) ?? 0;
      if (amount > 0) rows.push({ roomName: room.name, work: `Carpentry · ${item.code} ${FURNITURE_CATALOG[item.furnitureType]?.displayName ?? item.furnitureType}`, amount: round2(amount) });
    }
    const byTrade = new Map<string, number>();
    for (const share of otherShares) if (share.roomKey === room.clientKey) byTrade.set(share.tradeName, (byTrade.get(share.tradeName) ?? 0) + share.cost);
    for (const [tradeName, amount] of byTrade) if (amount > 0) rows.push({ roomName: room.name, work: tradeName, amount: round2(amount) });
    if (rows.length > 0) result.push({ roomName: room.name, rows, total: round2(rows.reduce((total, row) => total + row.amount, 0)) });
  }
  const siteByTrade = new Map<string, number>();
  for (const share of otherShares) if (!share.roomKey) siteByTrade.set(share.tradeName, (siteByTrade.get(share.tradeName) ?? 0) + share.cost);
  const siteRows = [...siteByTrade.entries()].filter(([, amount]) => amount > 0).map(([tradeName, amount]) => ({ roomName: "Whole site", work: tradeName, amount: round2(amount) }));
  if (siteRows.length > 0) result.push({ roomName: "Whole site", rows: siteRows, total: round2(siteRows.reduce((total, row) => total + row.amount, 0)) });
  return result;
};

/** Fabrication of each furniture, grouped by room, and the house total. */
export const fabricationByRoom = (rooms: EditorRoom[]) => {
  const roomsWithFabrication = rooms
    .map((room) => {
      const units = room.furniture.filter((item) => (item.fabricationCost ?? 0) > 0 && item.fabrication);
      return {
        roomName: room.name,
        units: units.map((item) => ({ name: `${item.code} ${FURNITURE_CATALOG[item.furnitureType]?.displayName ?? item.furnitureType}`, fabrication: item.fabrication!, amount: item.fabricationCost ?? 0 })),
        sheets: units.reduce((total, item) => total + (item.fabrication?.sheets ?? 0), 0),
        squareFeet: units.reduce((total, item) => total + (item.fabrication?.squareFeet ?? 0), 0),
        total: round2(units.reduce((total, item) => total + (item.fabricationCost ?? 0), 0)),
      };
    })
    .filter((room) => room.units.length > 0);
  return {
    rooms: roomsWithFabrication,
    sheets: roomsWithFabrication.reduce((total, room) => total + room.sheets, 0),
    squareFeet: round2(roomsWithFabrication.reduce((total, room) => total + room.squareFeet, 0)),
    total: round2(roomsWithFabrication.reduce((total, room) => total + room.total, 0)),
  };
};

// const buildProjectCostSections = (rooms: EditorRoom[], quote: StudioQuote): CostSection[] => {
//   const raw: { key: string; title: string; lines: CostLine[] }[] = [
//     { key: "boards", title: "Boards", lines: furnitureCostLines(quote, "boards") },
// const buildProjectCostSections = (rooms: EditorRoom[], quote: StudioQuote, moduleLabour?: Record<string, ModuleLabour>): CostSection[] => {
// Exported for the documents snapshot saved with the studio.
// export const buildProjectCostSections = (rooms: EditorRoom[], quote: StudioQuote, moduleLabour?: Record<string, ModuleLabour>): CostSection[] => {
// labourShares: the labour of all trades (Labour Engine), so the cost has the same labour as the quote.
export const buildProjectCostSections = (rooms: EditorRoom[], quote: StudioQuote, moduleLabour?: Record<string, ModuleLabour>, labourShares?: LabourShare[]): CostSection[] => {
  const raw: { key: string; title: string; lines: CostLine[] }[] = [
    // { key: "boards", title: "Boards", lines: [...boardCostLines(rooms), ...furnitureCostLines(quote, "boards")] },
    { key: "boards", title: "Boards (whole 8 × 4 ft sheets)", lines: [...boardCostLines(rooms), ...furnitureCostLines(quote, "boards")] },
    { key: "finishes", title: "Shutter and door finishes", lines: furnitureCostLines(quote, "finishes") },
    { key: "vendor", title: "Vendor products and worktops", lines: furnitureCostLines(quote, "vendor") },
    { key: "hardware", title: "Hardware and accessories", lines: furnitureCostLines(quote, "hardware") },
    { key: "otherFurniture", title: "Other furniture costs", lines: furnitureCostLines(quote, "other") },
    { key: "fabrication", title: "Factory fabrication (edge banding)", lines: fabricationCostLines(rooms) },
    // { key: "labour", title: "Carpenter labour (site)", lines: labourCostLines(rooms, moduleLabour) },
    // { key: "labour", title: "Carpenter labour (installation at site)", lines: labourCostLines(rooms, moduleLabour) },
    labourShares
      ? { key: "labour", title: "Labour, all trades (carpentry = installation of factory units)", lines: tradeLabourLines(labourShares) }
      : { key: "labour", title: "Carpenter labour (installation at site)", lines: labourCostLines(rooms, moduleLabour) },
    // ...OTHER_CATEGORIES.map((category) => ({ key: category, title: QUOTE_CATEGORY_LABELS[category], lines: categoryCostLines(quote, category) })),
    ...OTHER_CATEGORIES.map((category) => ({ key: category, title: QUOTE_CATEGORY_LABELS[category], lines: categoryCostLines(quote, category, rooms) })),
  ];
  return raw
    .filter((section) => section.lines.length > 0)
    .map((section, index) => {
      const letter = String.fromCharCode(65 + index);
      // const lines = section.lines.map((line, lineIndex) => ({ ...line, itemNo: `${letter}${lineIndex + 1}` }));
      const lines = section.lines.map((line, lineIndex) => withPurchase({ ...line, itemNo: `${letter}${lineIndex + 1}` }));
      return { ...section, letter, lines, subtotal: round2(lines.reduce((sum, line) => sum + line.amount, 0)) };
    });
};

const csvCell = (value: string | number): string => {
  const text = String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

const projectCostToCsv = (sections: CostSection[], total: number): string =>
  [
    // ["Item", "Description", "Detail", "Qty", "Unit", "Rate", "Amount"],
    // ...sections.flatMap((section) => [
    //   [`${section.letter}. ${section.title}`, "", "", "", "", "", ""],
    //   ...section.lines.map((line) => [line.itemNo, line.description, line.detail, line.quantity, line.unit, line.rate, line.amount]),
    //   ["", `Subtotal ${section.letter}`, "", "", "", "", section.subtotal],
    // ]),
    // ["", "TOTAL COST (before margin and GST)", "", "", "", "", total],
    // "Buy as" = the quantity in the unit a shop sells in; Qty × Rate = Amount stays as priced.
    ["Item", "Description", "Detail", "Buy as", "Qty", "Unit", "Rate", "Amount"],
    ...sections.flatMap((section) => [
      [`${section.letter}. ${section.title}`, "", "", "", "", "", "", ""],
      ...section.lines.map((line) => [line.itemNo, line.description, line.detail, line.purchase ? [formatPurchaseQuantity(line.purchase.quantity, line.purchase.unit), ...line.purchase.alsoAs.filter((text) => !text.endsWith(line.unit))].join(" · ") : "", line.quantity, line.unit, line.rate, line.amount]),
      ["", `Subtotal ${section.letter}`, "", "", "", "", "", section.subtotal],
    ]),
    ["", "TOTAL COST (before margin and GST)", "", "", "", "", "", total],
  ]
    .map((row) => row.map(csvCell).join(","))
    .join("\n");

interface ProjectCostDocumentProps {
  rooms: EditorRoom[];
  quote: StudioQuote;
  quoteNo: string;
  /** Labour Engine labour per module (optional): shows hours and build route on the labour rows. */
  moduleLabour?: Record<string, ModuleLabour>;
  /** Labour Engine plan and the labour cost the quote was priced with: labour of all trades in the cost. */
  labourPlan?: LabourPlan | null;
  labourBase?: number;
  hubLabourPercentage?: number;
  /** Margin, adjustment and GST: the summary adds up to the quotation total. */
  pricingSettings?: PricingSettings;
}

/** The internal cost working: materials (by real rate, no sample pricing hidden), factory-priced finishes and
 * carpenter labour, all from the same 3D design the quote itself is priced from. Before margin and GST — not the
 * client quotation; see the Quotation tab for that. */
// export const ProjectCostDocument = ({ rooms, quote, quoteNo, moduleLabour }: ProjectCostDocumentProps) => {
//   const sections = buildProjectCostSections(rooms, quote, moduleLabour);
export const ProjectCostDocument = ({ rooms, quote, quoteNo, moduleLabour, labourPlan, labourBase, hubLabourPercentage = 0, pricingSettings }: ProjectCostDocumentProps) => {
  const labourShares = labourBase !== undefined ? allocateLabour(labourPlan, rooms, labourBase) : undefined;
  const sections = buildProjectCostSections(rooms, quote, moduleLabour, labourShares);
  const roomLabour = labourShares ? labourByRoomRows(labourShares, rooms) : [];
  const fabrication = fabricationByRoom(rooms);
  // From cost to the quotation total.
  const sumOf = (keys: (key: string) => boolean) => round2(sections.filter((section) => keys(section.key)).reduce((total, section) => total + section.subtotal, 0));
  const materialsTotal = sumOf((key) => key !== "fabrication" && key !== "labour");
  const fabricationTotal = sumOf((key) => key === "fabrication");
  const labourCost = sumOf((key) => key === "labour");
  const installationTotal = round2(rooms.reduce((total, room) => total + room.furniture.reduce((sum, item) => sum + (item.totalPrice > 0 ? item.installationCost : 0), 0), 0));
  const furnitureMargin = round2(rooms.reduce((total, room) => total + room.furniture.reduce((sum, item) => sum + item.marginAmount, 0), 0));
  const labourAfterHub = round2(labourCost * (1 + hubLabourPercentage / 100));
  const labourHub = round2(labourAfterHub - labourCost);
  const labourMargin = round2(quote.labourTotal - labourAfterHub);
  const costTotal = round2(materialsTotal + installationTotal + fabricationTotal + labourCost);
  const workedSubtotal = round2(costTotal + furnitureMargin + labourHub + labourMargin);
  const subtotalDifference = round2(quote.subtotal - workedSubtotal);
/////////////////////////////CHANGES STARTED/////////////////////////////////////
  // const additionalCharges = round2(quote.grandTotal - quote.taxableAmount - quote.gstAmount);
  const additionalCharges = round2(quote.additionalChargesAmount ?? 0);
//////////////////////////////CHAGNES ENDED////////////////////////////////////////
  const total = round2(sections.reduce((sum, section) => sum + section.subtotal, 0));
  const allLines = sections.flatMap((section) => section.lines);
  const sampleCount = allLines.filter((line) => line.isSample).length;
  const missingCount = allLines.filter((line) => line.isMissing).length;

  const downloadCsv = () => {
    const url = URL.createObjectURL(new Blob(["﻿" + projectCostToCsv(sections, total)], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `${quoteNo}-project-cost.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (sections.length === 0) return <p className="rounded-lg bg-white p-4 text-sm text-slate-600">No modular units in this studio yet.</p>;

  return (
    <article className="mx-auto max-w-[210mm] space-y-4 bg-white p-6 text-[12px] text-slate-900 print:p-0">
      <header className="flex flex-wrap items-start justify-between gap-2 border-b-4 border-indigo-600 pb-2">
        <div>
          <h1 className="text-lg font-black">Project cost · {quoteNo}</h1>
          <p className="text-[11px] text-slate-600">Materials, finishes and carpenter labour, from the 3D design · before margin and GST</p>
        </div>
        <button type="button" onClick={downloadCsv} className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 print:hidden">
          <Download size={14} aria-hidden="true" /> Excel (CSV)
        </button>
      </header>

      {(sampleCount > 0 || missingCount > 0) && (
        <p className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-[11px] text-amber-800">
          {sampleCount > 0 && <>{sampleCount} line{sampleCount === 1 ? "" : "s"} use sample rates (not your configured prices). </>}
          {missingCount > 0 && <>{missingCount} line{missingCount === 1 ? "" : "s"} have no rate set yet.</>}
        </p>
      )}

      <section className="break-inside-avoid rounded-lg border border-slate-200">
        <h2 className="border-b border-slate-200 px-3 py-1.5 text-xs font-extrabold uppercase tracking-wide text-slate-600">Summary</h2>
        <div className="divide-y divide-slate-100">
          {sections.map((section) => (
            <div key={section.key} className="flex items-baseline justify-between px-3 py-1">
              <span><span className="mr-1.5 font-bold text-indigo-700">{section.letter}</span>{section.title}</span>
              <span className="tabular-nums font-semibold">{formatIndianRupees(section.subtotal)}</span>
            </div>
          ))}
          <div className="flex items-baseline justify-between bg-slate-900 px-3 py-1.5 font-black text-white">
            <span>Total cost</span>
            <span className="tabular-nums">{formatIndianRupees(total)}</span>
          </div>
        </div>
      </section>

      {/* From the cost to the quotation total: every rupee of the quote is explained here. */}
      <section className="break-inside-avoid rounded-lg border-2 border-indigo-600">
        <h2 className="border-b border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-extrabold uppercase tracking-wide text-indigo-800">From cost to the quotation total</h2>
        <div className="divide-y divide-slate-100">
          {[
            { label: "Materials (all material sections above)", amount: materialsTotal },
            ...(installationTotal > 0 ? [{ label: "Installation charges on furniture", amount: installationTotal }] : []),
            { label: `Factory fabrication (${fabrication.sheets} sheets × 32 sqft = ${formatQuantity(fabrication.squareFeet)} sqft × edge banding rate)`, amount: fabricationTotal },
            { label: "Labour, all trades", amount: labourCost },
          ].map((row) => (
            <div key={row.label} className="flex justify-between px-3 py-1"><span>+ {row.label}</span><span className="tabular-nums">{formatIndianRupees(row.amount)}</span></div>
          ))}
          <div className="flex justify-between bg-slate-100 px-3 py-1 font-bold"><span>= Cost</span><span className="tabular-nums">{formatIndianRupees(costTotal)}</span></div>
          <div className="flex justify-between px-3 py-1"><span>+ Margin {pricingSettings?.marginPercentage ?? ""}% on furniture materials and fabrication</span><span className="tabular-nums">{formatIndianRupees(furnitureMargin)}</span></div>
          <div className="flex justify-between px-3 py-1"><span>+ Hub {hubLabourPercentage}% on labour</span><span className="tabular-nums">{formatIndianRupees(labourHub)}</span></div>
          <div className="flex justify-between px-3 py-1"><span>+ Margin {pricingSettings?.marginPercentage ?? ""}% on labour</span><span className="tabular-nums">{formatIndianRupees(labourMargin)}</span></div>
          {Math.abs(subtotalDifference) >= 0.01 && <div className="flex justify-between px-3 py-1 text-amber-800"><span>+ Other (rounding, or lines priced outside these sections)</span><span className="tabular-nums">{formatIndianRupees(subtotalDifference)}</span></div>}
          <div className="flex justify-between bg-slate-100 px-3 py-1 font-bold"><span>= Subtotal (as in the quotation)</span><span className="tabular-nums">{formatIndianRupees(quote.subtotal)}</span></div>
          {quote.adjustmentAmount !== 0 && <div className="flex justify-between px-3 py-1"><span>+ Project adjustment {pricingSettings?.projectAdjustmentPercentage ?? ""}%</span><span className="tabular-nums">{formatIndianRupees(quote.adjustmentAmount)}</span></div>}
          {/* /////////////////////////////CHANGES STARTED///////////////////////////////////// */}
          {/* Additional charges before GST (GST is charged on them). */}
          {additionalCharges > 0 && <div className="flex justify-between px-3 py-1"><span>+ Additional charges (with margin)</span><span className="tabular-nums">{formatIndianRupees(additionalCharges)}</span></div>}
          <div className="flex justify-between bg-slate-100 px-3 py-1 font-bold"><span>= Total</span><span className="tabular-nums">{formatIndianRupees(quote.taxableAmount)}</span></div>
          <div className="flex justify-between px-3 py-1"><span>+ GST {pricingSettings?.gstPercentage ?? ""}%</span><span className="tabular-nums">{formatIndianRupees(quote.gstAmount)}</span></div>
          {/* //////////////////////////////CHAGNES ENDED//////////////////////////////////////// */}
          <div className="flex justify-between bg-slate-900 px-3 py-1.5 font-black text-white"><span>= Quotation total</span><span className="tabular-nums text-orange-300">{formatIndianRupees(quote.grandTotal)}</span></div>
        </div>
      </section>

      {fabrication.rooms.length > 0 && (
        <section className="break-inside-avoid">
          <h2 className="mb-1 text-sm font-extrabold">Factory fabrication by furniture and room</h2>
          <table className="w-full border-collapse text-[11px]">
            <thead><tr className="text-left text-[10px] uppercase text-slate-500"><th className="py-1">Furniture</th><th className="py-1">Working</th><th className="py-1 text-right">Amount</th></tr></thead>
            <tbody>
              {fabrication.rooms.map((room) => (
                <Fragment key={room.roomName}>
                  {room.units.map((unit) => (
                    <tr key={`${room.roomName}-${unit.name}`} className="border-t border-slate-100">
                      <td className="py-0.5">{room.roomName} · {unit.name}</td>
                      <td className="py-0.5 text-slate-600">{unit.fabrication.sheets} sheets × {unit.fabrication.sheetAreaSquareFeet} sqft = {formatQuantity(unit.fabrication.squareFeet)} sqft × ₹{unit.fabrication.ratePerSquareFoot}</td>
                      <td className="py-0.5 text-right tabular-nums">{formatIndianRupees(unit.amount)}</td>
                    </tr>
                  ))}
                  <tr className="border-t border-slate-300 bg-slate-50 font-bold"><td className="py-0.5" colSpan={2}>{room.roomName} total ({room.sheets} sheets, {formatQuantity(room.squareFeet)} sqft)</td><td className="py-0.5 text-right tabular-nums">{formatIndianRupees(room.total)}</td></tr>
                </Fragment>
              ))}
              <tr className="border-t-2 border-slate-900 font-black"><td className="py-1" colSpan={2}>House total: {fabrication.sheets} sheets × 32 sqft = {formatQuantity(fabrication.squareFeet)} sqft</td><td className="py-1 text-right tabular-nums">{formatIndianRupees(fabrication.total)}</td></tr>
            </tbody>
          </table>
        </section>
      )}

      {roomLabour.length > 0 && (
        <section className="break-inside-avoid">
          <h2 className="mb-1 text-sm font-extrabold">Labour by room (cost, before hub and margin)</h2>
          <table className="w-full border-collapse text-[11px]">
            <thead><tr className="text-left text-[10px] uppercase text-slate-500"><th className="py-1">Room</th><th className="py-1">Trade / furniture</th><th className="py-1 text-right">Amount</th></tr></thead>
            <tbody>
              {roomLabour.map((room) => (
                <Fragment key={room.roomName}>
                  {room.rows.map((row) => (
                    <tr key={`${room.roomName}-${row.work}`} className="border-t border-slate-100"><td className="py-0.5">{row.roomName}</td><td className="py-0.5">{row.work}</td><td className="py-0.5 text-right tabular-nums">{formatIndianRupees(row.amount)}</td></tr>
                  ))}
                  <tr className="border-t border-slate-300 bg-slate-50 font-bold"><td className="py-0.5" colSpan={2}>{room.roomName} labour</td><td className="py-0.5 text-right tabular-nums">{formatIndianRupees(room.total)}</td></tr>
                </Fragment>
              ))}
              <tr className="border-t-2 border-slate-900 font-black"><td className="py-1" colSpan={2}>Labour, all rooms</td><td className="py-1 text-right tabular-nums">{formatIndianRupees(round2(roomLabour.reduce((sum, room) => sum + room.total, 0)))}</td></tr>
            </tbody>
          </table>
        </section>
      )}

      {sections.map((section) => (
        <section key={section.key} className="break-inside-avoid">
          <h2 className="mb-1 text-sm font-extrabold">
            <span className="text-indigo-700">{section.letter}.</span> {section.title}
          </h2>
          <table className="w-full border-collapse text-[11px]">
            <thead>
              <tr className="text-left text-[10px] uppercase text-slate-500">
                <th className="py-1 pr-1">No.</th>
                <th className="py-1">Item and specification</th>
                <th className="py-1 text-right">Qty</th>
                <th className="py-1 text-right">Rate</th>
                <th className="py-1 text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {section.lines.map((line) => (
                <tr key={line.itemNo} className="border-t border-slate-100 align-top">
                  <td className="py-1 pr-1 font-mono text-[10px] text-slate-500">{line.itemNo}</td>
                  <td className="py-1">
                    <span className="font-semibold">{line.description}</span>
                    {line.detail && <span className="block text-[10px] text-slate-600">{line.detail}</span>}
                  </td>
                  {/* <td className="whitespace-nowrap py-1 text-right tabular-nums">{formatQuantity(line.quantity)} {line.unit}</td> */}
                  <td className="whitespace-nowrap py-1 text-right align-top tabular-nums">
                    {line.purchase ? (
                      <>
                        <span className="font-semibold">{formatPurchaseQuantity(line.purchase.quantity, line.purchase.unit)}</span>
                        {line.purchase.alsoAs.filter((text) => !text.endsWith(line.unit)).map((text) => <span key={text} className="block text-[10px] text-slate-500">{text}</span>)}
                        {!line.purchase.alsoAs.some((text) => text.startsWith(`${formatQuantity(line.quantity)} `)) && <span className="block text-[10px] text-slate-500">{formatQuantity(line.quantity)} {line.unit} priced</span>}
                      </>
                    ) : (
                      <>{formatQuantity(line.quantity)} {line.unit}</>
                    )}
                  </td>
                  <td className="whitespace-nowrap py-1 text-right tabular-nums">
                    {/* {formatIndianRupees(line.rate)} */}
                    {formatIndianRupees(line.rate)}<span className="text-[10px] text-slate-500"> / {line.unit}</span>
                    {line.isSample && <span className="ml-1 rounded bg-amber-100 px-1 text-[8.5px] font-bold uppercase text-amber-700">Sample</span>}
                    {line.isMissing && <span className="ml-1 rounded bg-red-100 px-1 text-[8.5px] font-bold uppercase text-red-700">No rate</span>}
                  </td>
                  <td className="whitespace-nowrap py-1 text-right font-semibold tabular-nums">{formatIndianRupees(line.amount)}</td>
                </tr>
              ))}
              <tr className="border-t-2 border-slate-300 font-bold">
                <td className="py-1" colSpan={4}>Subtotal {section.letter}</td>
                <td className="py-1 text-right tabular-nums">{formatIndianRupees(section.subtotal)}</td>
              </tr>
            </tbody>
          </table>
        </section>
      ))}
    </article>
  );
};