
// import { Download } from "lucide-react";
// import { useState } from "react";
// import { RATE_DEFINITION_BY_KEY } from "../../catalog/rateCatalog";
// import { WALLPAPER_PATTERN_LABELS } from "../../catalog/finishCatalog";
// ////////////////////////////////CHANGES STARTED/////////////////////////////////////////
// import {
//   boardPurchase, feetToMillimetres, formatPurchaseQuantity, hardwarePurchase, isPlankRateKey, isSkirtingRateKey, isSlabRateKey, isTiledRateKey,
//   millimetresToFeet, piecesPerBoxFor, purchaseFor, PURCHASE_ASSUMPTIONS, skirtingPurchase, slabPurchase, tilePurchase, tileSizeOptionsFor, wallpaperPurchase,
// } from "../../production/purchaseUnits";
// ///////////////////////////////CHANGES ENDED////////////////////////////////////////////////
// import type { TileSize } from "../../production/purchaseUnits";
// // import { FURNITURE_CATALOG } from "../../catalog/furnitureCatalog";
// // import { isShutterFinishKind, SHUTTER_FINISHES } from "../../catalog/furnitureFinishCatalog";
// import { PRICE_UNIT_LABELS } from "../../catalog/rateCatalog";
// import type { EditorRoom } from "../../editor/editorModel";
// import { QUOTE_CATEGORY_LABELS } from "../../pricing/studioPricing";
// import type { QuoteCategory, StudioQuote } from "../../pricing/studioPricing";
// import type { CutList } from "../../production/cutList";

// interface BoqLine {
//   itemNo: string;
//   description: string;
//   detail: string;
//   brand: string;
//   quantity: number;
//   unit: string;
//   /** The same quantity counted other ways, e.g. ["14 pieces", "56 sqft"]. */
//   alsoAs?: string[];
//   /** How the purchase quantity was worked out. */
//   working?: string;
//   /** Tiles and planks: the size can be changed on the BOQ. */
//   ////////////////////////////////CHANGES STARTED/////////////////////////////////////////
//   // kind "slab": marble / granite, counted in slabs of a size (no boxes).
//   tile?: { groupKey: string; rateKey: string; squareFeet: number; size: TileSize; pieceWord: string; kind: "tile" | "slab" };
//   /** Skirting: the height (inches) can be changed on the BOQ; sqft = rft × height ÷ 12. */
//   skirting?: { groupKey: string; runningFeet: number };
//   ///////////////////////////////CHANGES ENDED////////////////////////////////////////////////
//   /** Wallpaper: the roll size can be changed on the BOQ. */
//   wallpaper?: { groupKey: string; squareFeet: number };
// }

// interface BoqSection {
//   key: string;
//   letter: string;
//   title: string;
//   lines: BoqLine[];
// }

// /** Units whose display label takes an "s" when the quantity isn't 1 (board sheets, hardware pairs/sets...). */
// const PLURALISABLE_UNITS = new Set(["sheet", "pair", "set", "pack", "day"]);

// const formatQuantity = (quantity: number) => quantity.toLocaleString("en-IN", { maximumFractionDigits: 2 });

// // const formatQty = (line: BoqLine) => `${formatQuantity(line.quantity)} ${line.unit}${PLURALISABLE_UNITS.has(line.unit) && line.quantity !== 1 ? "s" : ""}`;
// // "2 sheets", "3 boxes", "14 litres" (box → boxes, litre → litres ...); other units as before.
// const formatQty = (line: BoqLine) =>
//   PLURALISABLE_UNITS.has(line.unit) ? `${formatQuantity(line.quantity)} ${line.unit}${line.quantity !== 1 ? "s" : ""}` : formatPurchaseQuantity(line.quantity, line.unit);

// /** One row per placed modular unit: code, type, size and finish. The board/shutter/hardware quantities that make
//  * it up are listed separately below, from the same cut list the factory works off. */
// // const furnitureLines = (rooms: EditorRoom[]): BoqLine[] =>
// //   rooms.flatMap((room) =>
// //     room.furniture
// //       .filter((item) => item.totalPrice > 0)
// //       .map((item) => {
// //         const entry = FURNITURE_CATALOG[item.furnitureType];
// //         const selection = item.shutterFinishOverride ?? room.furnitureMaterials.shutterFinish;
// //         const finishKind = isShutterFinishKind(selection.materialType) ? selection.materialType : room.roomKind === "kitchen" ? "acrylic" : "laminateMatt";
// //         const finish = SHUTTER_FINISHES[finishKind].displayName;
// //         return {
// //           itemNo: "",
// //           description: `${room.name} ${item.code} · ${entry?.displayName ?? item.furnitureType}`,
// //           detail: [`${Math.round(item.width)} × ${Math.round(item.height)} × ${Math.round(item.depth)} mm`, item.shutterType !== "open" ? finish : "Open front"].filter(Boolean).join(" · "),
// //           brand: selection.productName ?? "",
// //           quantity: 1,
// //           unit: "no.",
// //         };
// //       }),
// //   );




// // after
// /** Plywood rows, grouped by thickness and brand, straight from every furniture item's priceBreakdown — not
//  * the factory cut list. sheetsRequired and quantity (sqft) are summed across every item that uses that board. */
// // const plywoodLines = (rooms: EditorRoom[]): BoqLine[] => {
// //   const grouped = new Map<string, BoqLine & { totalSqft: number }>();
// //   for (const room of rooms) {
// //     for (const item of room.furniture) {
// //       for (const line of item.priceBreakdown) {
// //         if (line.sheetsRequired == null || line.thickness == null) continue;
// //         const brand = line.rateConfigurationItemName || "";
// //         const key = `${line.thickness}|${brand}`;
// //         const existing = grouped.get(key);
// //         if (existing) {
// //           existing.quantity += line.sheetsRequired;
// //           existing.totalSqft += line.quantity;
// //           continue;
// //         }
// //         grouped.set(key, {
// //           itemNo: "",
// //           description: `${line.thickness} mm plywood`,
// //           detail: "",
// //           brand,
// //           quantity: line.sheetsRequired,
// //           unit: "sheet",
// //           totalSqft: line.quantity,
// //         });
// //       }
// //     }
// //   }
// //   return [...grouped.values()].map(({ totalSqft, ...line }) => ({ ...line, detail: `${formatQuantity(totalSqft)} sqft total` }));
// // };

// // Sheets are worked out from the TOTAL sq ft of each thickness and brand, rounded up once: 56 sqft ÷ 32 = 1.75 → 2
// // sheets. (Adding up each item's own rounded-up sheets ordered more sheets than the job needs.)
// const plywoodLines = (rooms: EditorRoom[]): BoqLine[] => {
//   // Every carcass board line counts, also the ones with no CRM plywood chosen yet (no thickness): those are
//   // grouped by the studio's board material and shown without a thickness.
//   const grouped = new Map<string, { thickness: number | null; material: string; brand: string; totalSqft: number }>();
//   for (const room of rooms) {
//     for (const item of room.furniture) {
//       for (const line of item.priceBreakdown) {
//         const isBoard = line.rateKey.startsWith("carcass.") || (line.sheetsRequired != null && line.thickness != null);
//         if (!isBoard || line.quantity <= 0) continue;
//         const brand = line.rateConfigurationItemName || "";
//         const thickness = line.thickness ?? null;
//         const material = (RATE_DEFINITION_BY_KEY.get(line.rateKey)?.label ?? "Plywood").replace(/^Carcass: /, "");
//         const key = `${thickness ?? material}|${brand}`;
//         const existing = grouped.get(key) ?? { thickness, material, brand, totalSqft: 0 };
//         existing.totalSqft += line.quantity;
//         grouped.set(key, existing);
//       }
//     }
//   }
//   return [...grouped.values()].map((group) => {
//     const purchase = boardPurchase(group.totalSqft);
//     const description = group.thickness != null ? `${group.thickness} mm plywood` : `${group.material} (thickness not chosen)`;
//     return { itemNo: "", description, detail: "", brand: group.brand, quantity: purchase.quantity, unit: "sheet", alsoAs: purchase.alsoAs, working: purchase.working };
//   });
// };

// /** From the factory cut list: one row per board material, in whole sheets. */
// // const boardLines = (cutList: CutList): BoqLine[] =>
// //   cutList.boards.map((board) => ({
// //     itemNo: "",
// //     description: `${board.materialName}`,
// //     detail: `${board.panelCount} panels cut · ${Math.round(board.yield * 100)}% sheet yield · ${board.edgeBandingMetres} m edge band`,
// //     brand: "",
// //     quantity: board.sheets.length,
// //     unit: "sheet",
// //   }));



// /** From the factory cut list: shutters and drawer fronts grouped by finish, colour, brand and who makes them. */
// const shutterLines = (cutList: CutList): BoqLine[] => {
//   const grouped = new Map<string, BoqLine>();
//   for (const line of cutList.shutters) {
//     const key = `${line.finishName}|${line.colour}|${line.brandName}|${line.madeBy}|${line.kind}`;
//     const existing = grouped.get(key);
//     if (existing) {
//       existing.quantity += line.quantity;
//       continue;
//     }
//     grouped.set(key, {
//       itemNo: "",
//       description: line.finishName,
//       detail: [line.madeBy === "inHouse" ? "In-house" : "Vendor order", line.kind === "drawerFront" ? "drawer fronts" : line.kind === "glassShutter" ? "glass shutters" : "shutters"].join(" · "),
//       brand: line.brandName,
//       quantity: line.quantity,
//       unit: "no.",
//     });
//   }
//   return [...grouped.values()];
// };

// /** From the factory cut list: hardware and accessories, already totalled across every unit. */
// // const hardwareLines = (cutList: CutList): BoqLine[] =>
// //   cutList.hardware.map((line) => ({
// //     itemNo: "",
// //     description: line.itemName,
// //     detail: line.usedIn.join(", "),
// //     brand: "",
// //     quantity: line.quantity,
// //     unit: line.unitName,
// //   }));
// // Hinges in pairs, rods and G-profiles in metres, the rest as counted by the cut list.
// const hardwareLines = (cutList: CutList): BoqLine[] =>
//   cutList.hardware.map((line) => {
//     const purchase = hardwarePurchase(line.itemName, line.quantity, line.unitName);
//     return { itemNo: "", description: line.itemName, detail: line.usedIn.join(", "), brand: "", quantity: purchase.quantity, unit: purchase.unit, alsoAs: purchase.alsoAs, working: purchase.working };
//   });

// /** Everything that isn't modular furniture (walls, floor, ceiling, openings, lighting, electrical, loose items),
//  * pulled from the same priced lines the quotation uses, grouped across all rooms, quantity only. */
// // const categoryLines = (quote: StudioQuote, category: QuoteCategory): BoqLine[] => {
// //   const grouped = new Map<string, BoqLine & { rooms: Set<string> }>();
// //   for (const roomQuote of quote.rooms) {
// //     for (const line of roomQuote.lines) {
// //       if (line.category !== category || !line.isIncluded || line.quantity <= 0) continue;
// //       const key = `${line.label}|${line.unit}`;
// //       const existing = grouped.get(key);
// //       if (existing) {
// //         existing.quantity = Math.round((existing.quantity + line.quantity) * 100) / 100;
// //         existing.rooms.add(roomQuote.roomName);
// //         continue;
// //       }
// //       grouped.set(key, { itemNo: "", description: line.label, detail: line.working, brand: "", quantity: line.quantity, unit: PRICE_UNIT_LABELS[line.unit] ?? line.unit, rooms: new Set([roomQuote.roomName]) });
// //     }
// //   }
// //   return [...grouped.values()].map(({ rooms, ...line }) => ({ ...line, detail: rooms.size > 1 ? `${line.detail} · ${[...rooms].join(", ")}` : line.detail }));
// // };

// // Grouped by MATERIAL (rate key) across walls and rooms, then put in the unit a shop sells in (purchaseFor):
// // paint in litres, light wiring in metres of wire, hinges in pairs ... Tiles, planks and wallpaper are left out here:
// // they come from the rooms (tileLines, wallpaperLines), where the tile size and wallpaper design are known.
// const categoryLines = (quote: StudioQuote, category: QuoteCategory): BoqLine[] => {
//   const grouped = new Map<string, { rateKey: string; description: string; unit: string; unitLabel: string; quantity: number; pieces: number; rooms: Set<string>; working: string }>();
//   for (const roomQuote of quote.rooms) {
//     for (const line of roomQuote.lines) {
//       if (line.category !== category || !line.isIncluded || line.quantity <= 0) continue;
//       ////////////////////////////////CHANGES STARTED/////////////////////////////////////////
//       // Tiles, planks, marble, granite and wallpaper come from the rooms (tileLines, wallpaperLines).
//       if (isTiledRateKey(line.rateKey) || isSlabRateKey(line.rateKey) || line.rateKey === "wall.wallpaper") continue;
//       ///////////////////////////////CHANGES ENDED////////////////////////////////////////////////
//       const materialName = line.rateKey ? RATE_DEFINITION_BY_KEY.get(line.rateKey)?.label : undefined;
//       // Lines without a rate key, and doors and windows (one line per opening), keep their own label.
//       const description = materialName && category !== "openings" ? materialName : line.label.split(": ").slice(-1)[0] || line.label;
//       const key = `${line.rateKey || line.label}|${description}|${line.unit}`;
//       const existing = grouped.get(key) ?? { rateKey: line.rateKey, description, unit: line.unit, unitLabel: PRICE_UNIT_LABELS[line.unit] ?? line.unit, quantity: 0, pieces: 0, rooms: new Set<string>(), working: line.working };
//       existing.quantity = Math.round((existing.quantity + line.quantity) * 100) / 100;
//       existing.pieces += 1;
//       existing.rooms.add(roomQuote.roomName);
//       grouped.set(key, existing);
//     }
//   }
//   ////////////////////////////////CHANGES STARTED/////////////////////////////////////////
//   return [...grouped.entries()].map(([groupKey, group]) => {
//     // Skirting: rft and sqft at the default height (changed on the BOQ); everything else as before.
//     const isSkirting = isSkirtingRateKey(group.rateKey) && group.unit === "runningFoot";
//     const purchase = isSkirting ? skirtingPurchase(group.quantity) : purchaseFor(group.rateKey, group.quantity, group.unit, group.unitLabel);
//     // Doors and windows priced by sq ft are bought as pieces of a size: show the count too.
//     const alsoAs = category === "openings" && group.unit !== "piece" ? [`${group.pieces} ${group.pieces === 1 ? "no." : "nos"}`, ...purchase.alsoAs] : purchase.alsoAs;
//     const roomsText = [...group.rooms].join(", ");
//     return {
//       itemNo: "", description: group.description, detail: roomsText, brand: "", quantity: purchase.quantity, unit: purchase.unit, alsoAs, working: purchase.working,
//       ...(isSkirting ? { skirting: { groupKey, runningFeet: group.quantity } } : {}),
//     };
//   });
//   ///////////////////////////////CHANGES ENDED////////////////////////////////////////////////
// };

// ////////////////////////////////CHANGES STARTED/////////////////////////////////////////
// const TILE_WORD = (rateKey: string) => (isSlabRateKey(rateKey) ? "slabs" : isPlankRateKey(rateKey) ? "planks" : "pieces");
// ///////////////////////////////CHANGES ENDED////////////////////////////////////////////////

// /** Tiles and planks of the floor and walls, by finish and tile size, from the rooms: sqft, pieces and boxes. */
// const tileLines = (rooms: EditorRoom[], category: "walls" | "floor"): BoqLine[] => {
//   const grouped = new Map<string, { rateKey: string; squareFeet: number; width: number; height: number; boxCoverage: number; rooms: Set<string> }>();
//   const add = (rateKey: string, squareFeet: number, width: number, height: number, boxCoverage: number, roomName: string) => {
//     ////////////////////////////////CHANGES STARTED/////////////////////////////////////////
//     if ((!isTiledRateKey(rateKey) && !isSlabRateKey(rateKey)) || squareFeet <= 0) return;
//     // A slab with no size saved: the studio's first size for that stone.
//     if ((!width || !height) && isSlabRateKey(rateKey)) {
//       const firstSize = tileSizeOptionsFor(rateKey)[0];
//       width = firstSize?.width ?? 0;
//       height = firstSize?.height ?? 0;
//     }
//     ///////////////////////////////CHANGES ENDED////////////////////////////////////////////////
//     const key = `${rateKey}|${width}x${height}`;
//     const existing = grouped.get(key) ?? { rateKey, squareFeet: 0, width, height, boxCoverage, rooms: new Set<string>() };
//     existing.squareFeet = Math.round((existing.squareFeet + squareFeet) * 100) / 100;
//     existing.rooms.add(roomName);
//     grouped.set(key, existing);
//   };
//   for (const room of rooms) {
//     if (category === "floor") add(`floor.${room.floor.finishType}`, room.floor.quantity, room.floor.tileWidth, room.floor.tileHeight, room.floor.boxCoverageInSquareFeet, room.name);
//     else for (const wall of room.walls) for (const layer of wall.layers) add(`wall.${layer.layerType}`, layer.quantity, layer.tileWidth, layer.tileHeight, layer.boxCoverageInSquareFeet, room.name);
//   }
//   ////////////////////////////////CHANGES STARTED/////////////////////////////////////////
//   return [...grouped.entries()].map(([groupKey, group]) => {
//     const kind: "tile" | "slab" = isSlabRateKey(group.rateKey) ? "slab" : "tile";
//     const size: TileSize = { width: group.width, height: group.height, piecesPerBox: kind === "slab" ? 0 : piecesPerBoxFor(group, group.boxCoverage) };
//     const purchase = kind === "slab" ? slabPurchase(group.squareFeet, size) : tilePurchase(group.squareFeet, size, TILE_WORD(group.rateKey));
//     return {
//       itemNo: "", description: RATE_DEFINITION_BY_KEY.get(group.rateKey)?.label ?? group.rateKey, detail: [...group.rooms].join(", "), brand: "",
//       quantity: purchase.quantity, unit: purchase.unit, alsoAs: purchase.alsoAs, working: purchase.working,
//       tile: { groupKey, rateKey: group.rateKey, squareFeet: group.squareFeet, size, pieceWord: TILE_WORD(group.rateKey), kind },
//     };
//   });
//   ///////////////////////////////CHANGES ENDED////////////////////////////////////////////////
// };

// /** Wallpaper by design, from the rooms: rolls and sqft. */
// const wallpaperLines = (rooms: EditorRoom[]): BoqLine[] => {
//   const grouped = new Map<string, { pattern: string; colour: string; squareFeet: number; rooms: Set<string> }>();
//   for (const room of rooms) {
//     for (const wall of room.walls) {
//       for (const layer of wall.layers) {
//         if (layer.layerType !== "wallpaper" || layer.quantity <= 0) continue;
//         const pattern = layer.wallpaperPattern ? WALLPAPER_PATTERN_LABELS[layer.wallpaperPattern] ?? layer.wallpaperPattern : "Wallpaper";
//         const key = `wallpaper|${pattern}|${layer.colour}`;
//         const existing = grouped.get(key) ?? { pattern, colour: layer.colour, squareFeet: 0, rooms: new Set<string>() };
//         existing.squareFeet = Math.round((existing.squareFeet + layer.quantity) * 100) / 100;
//         existing.rooms.add(room.name);
//         grouped.set(key, existing);
//       }
//     }
//   }
//   return [...grouped.entries()].map(([groupKey, group]) => {
//     const purchase = wallpaperPurchase(group.squareFeet);
//     return {
//       itemNo: "", description: `Wallpaper · ${group.pattern}`, detail: `${group.colour} · ${[...group.rooms].join(", ")}`, brand: "",
//       quantity: purchase.quantity, unit: purchase.unit, alsoAs: purchase.alsoAs, working: purchase.working,
//       wallpaper: { groupKey, squareFeet: group.squareFeet },
//     };
//   });
// };

// /** Tile size and roll size changed on the BOQ (kept on this screen only; the studio itself is not changed). */
// interface BoqOverrides {
//   tiles: Record<string, TileSize>;
//   rolls: Record<string, number>;
//   ////////////////////////////////CHANGES STARTED/////////////////////////////////////////
//   /** Skirting height in inches, by skirting row. */
//   skirtingInches: Record<string, number>;
//   ///////////////////////////////CHANGES ENDED////////////////////////////////////////////////
// }

// /** Applies the sizes changed on the BOQ to the tile and wallpaper rows. */
// const withOverrides = (line: BoqLine, overrides: BoqOverrides): BoqLine => {
//   if (line.tile) {
//     ////////////////////////////////CHANGES STARTED/////////////////////////////////////////
//     const size = overrides.tiles[line.tile.groupKey] ?? line.tile.size;
//     const purchase = line.tile.kind === "slab" ? slabPurchase(line.tile.squareFeet, size) : tilePurchase(line.tile.squareFeet, size, line.tile.pieceWord);
//     ///////////////////////////////CHANGES ENDED////////////////////////////////////////////////
//     return { ...line, quantity: purchase.quantity, unit: purchase.unit, alsoAs: purchase.alsoAs, working: purchase.working, tile: { ...line.tile, size } };
//   }
//   if (line.wallpaper) {
//     const purchase = wallpaperPurchase(line.wallpaper.squareFeet, overrides.rolls[line.wallpaper.groupKey]);
//     return { ...line, quantity: purchase.quantity, unit: purchase.unit, alsoAs: purchase.alsoAs, working: purchase.working };
//   }
//   ////////////////////////////////CHANGES STARTED/////////////////////////////////////////
//   if (line.skirting) {
//     const purchase = skirtingPurchase(line.skirting.runningFeet, overrides.skirtingInches[line.skirting.groupKey]);
//     return { ...line, quantity: purchase.quantity, unit: purchase.unit, alsoAs: purchase.alsoAs, working: purchase.working };
//   }
//   ///////////////////////////////CHANGES ENDED////////////////////////////////////////////////
//   return line;
// };

// const OTHER_CATEGORIES: QuoteCategory[] = ["walls", "floor", "ceiling", "openings", "lighting", "electrical", "decor"];

// // const buildBoqSections = (rooms: EditorRoom[], quote: StudioQuote, cutList: CutList): BoqSection[] => {
// //   const raw: { key: string; title: string; lines: BoqLine[] }[] = [
// //     { key: "furniture", title: "Modular furniture units", lines: furnitureLines(rooms) },
// //     { key: "boards", title: "Boards", lines: boardLines(cutList) },
// //     { key: "shutters", title: "Shutters and door finishes", lines: shutterLines(cutList) },
// //     { key: "hardware", title: "Hardware and accessories", lines: hardwareLines(cutList) },
// //     ...OTHER_CATEGORIES.map((category) => ({ key: category, title: QUOTE_CATEGORY_LABELS[category], lines: categoryLines(quote, category) })),
// //   ];
// //   return raw
// //     .filter((section) => section.lines.length > 0)
// //     .map((section, index) => {
// //       const letter = String.fromCharCode(65 + index);
// //       return { ...section, letter, lines: section.lines.map((line, lineIndex) => ({ ...line, itemNo: `${letter}${lineIndex + 1}` })) };
// //     });
// // };


// // after
// const buildBoqSections = (rooms: EditorRoom[], quote: StudioQuote, cutList: CutList): BoqSection[] => {
//   const raw: { key: string; title: string; lines: BoqLine[] }[] = [
//     { key: "boards", title: "Boards", lines: plywoodLines(rooms) },
//     { key: "shutters", title: "Shutters and door finishes", lines: shutterLines(cutList) },
//     { key: "hardware", title: "Hardware and accessories", lines: hardwareLines(cutList) },
//     // ...OTHER_CATEGORIES.map((category) => ({ key: category, title: QUOTE_CATEGORY_LABELS[category], lines: categoryLines(quote, category) })),
//     ...OTHER_CATEGORIES.map((category) => ({
//       key: category,
//       title: QUOTE_CATEGORY_LABELS[category],
//       lines: [
//         ...(category === "walls" || category === "floor" ? tileLines(rooms, category) : []),
//         ...(category === "walls" ? wallpaperLines(rooms) : []),
//         ...categoryLines(quote, category),
//       ],
//     })),
//   ];

//   return raw
//     .filter((section) => section.lines.length > 0)
//     .map((section, index) => {
//       const letter = String.fromCharCode(65 + index);
//       return { ...section, letter, lines: section.lines.map((line, lineIndex) => ({ ...line, itemNo: `${letter}${lineIndex + 1}` })) };
//     });
// };


// const csvCell = (value: string | number): string => {
//   const text = String(value);
//   return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
// };

// // Qty and unit are the purchase quantity; "Also as" has the sqft / pieces next to it, "Working" how it was found.
// const boqToCsv = (sections: BoqSection[]): string =>
//   [
//     ["Item", "Description", "Detail", "Brand", "Qty", "Unit", "Also as", "Working"],
//     ...sections.flatMap((section) => [
//       [`${section.letter}. ${section.title}`, "", "", "", "", "", "", ""],
//       ...section.lines.map((line) => [line.itemNo, line.description, line.detail, line.brand, line.quantity, formatQty(line).replace(/^[\d,.]+ /, ""), (line.alsoAs ?? []).join(" · "), line.working ?? ""]),
//     ]),
//   ]
//     .map((row) => row.map(csvCell).join(","))
//     .join("\n");

// interface BOQDocumentProps {
//   rooms: EditorRoom[];
//   quote: StudioQuote;
//   cutList: CutList;
//   quoteNo: string;
// }

// /** Bill of quantities: every material and unit the design needs, by category, no pricing — quantities only.
//  * Board, shutter and hardware quantities come from the factory cutting layout; everything else from the room design. */
// export const BOQDocument = ({ rooms, quote, cutList, quoteNo }: BOQDocumentProps) => {
//   // const sections = buildBoqSections(rooms, quote, cutList);
//   ////////////////////////////////CHANGES STARTED/////////////////////////////////////////
//   const [overrides, setOverrides] = useState<BoqOverrides>({ tiles: {}, rolls: {}, skirtingInches: {} });
//   ///////////////////////////////CHANGES ENDED////////////////////////////////////////////////
//   const sections = buildBoqSections(rooms, quote, cutList).map((section) => ({ ...section, lines: section.lines.map((line) => withOverrides(line, overrides)) }));
//   const setTileSize = (groupKey: string, size: TileSize) => setOverrides((current) => ({ ...current, tiles: { ...current.tiles, [groupKey]: size } }));
//   const setRollSize = (groupKey: string, rollSquareFeet: number) => setOverrides((current) => ({ ...current, rolls: { ...current.rolls, [groupKey]: rollSquareFeet } }));
//   ////////////////////////////////CHANGES STARTED/////////////////////////////////////////
//   const setSkirtingHeight = (groupKey: string, inches: number) => setOverrides((current) => ({ ...current, skirtingInches: { ...current.skirtingInches, [groupKey]: inches } }));
//   // Tile / slab width or height typed in feet; kept in mm. Pieces in a box follow the new size (can be changed after).
//   const setTileSide = (tile: NonNullable<BoqLine["tile"]>, side: "width" | "height", feet: number) => {
//     const size = { ...tile.size, [side]: feetToMillimetres(Math.max(0, feet)) };
//     setTileSize(tile.groupKey, { ...size, piecesPerBox: tile.kind === "slab" ? 0 : piecesPerBoxFor(size) });
//   };
//   ///////////////////////////////CHANGES ENDED////////////////////////////////////////////////
//   const totalItems = sections.reduce((total, section) => total + section.lines.length, 0);

//   const downloadCsv = () => {
//     const url = URL.createObjectURL(new Blob([ boqToCsv(sections)], { type: "text/csv;charset=utf-8" }));
//     const link = document.createElement("a");
//     link.href = url;
//     link.download = `${quoteNo}-BOQ.csv`;
//     link.click();
//     URL.revokeObjectURL(url);
//   };

//   if (totalItems === 0) return <p className="rounded-lg bg-white p-4 text-sm text-slate-600">No modular units in this studio yet.</p>;

//   return (
//     <article className="mx-auto max-w-[210mm] space-y-4 bg-white p-6 text-[12px] text-slate-900 print:p-0">
//       <header className="flex flex-wrap items-start justify-between gap-2 border-b-4 border-violet-600 pb-2">
//         <div>
//           <h1 className="text-lg font-black">Bill of quantities · {quoteNo}</h1>
//           <p className="text-[11px] text-slate-600">Materials and units for the design as drawn in 3D · {totalItems} items</p>
//         </div>
//         <button type="button" onClick={downloadCsv} className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-violet-700 print:hidden">
//           <Download size={14} aria-hidden="true" /> Excel (CSV)
//         </button>
//       </header>

//       {/* <p className="text-[10.5px] text-slate-500">Board and shutter quantities are whole sheets and pieces from the factory cutting layout, already totalled across every unit. Everything else is quantity only, grouped across rooms.</p> */}
//       <p className="text-[10.5px] text-slate-500">
//         Quantities are in the units shops sell in: plywood in whole 8 × 4 ft sheets (rounded up), paint in litres, wire in metres, hinges in pairs,
//         {/* ////////////////////////////////CHANGES STARTED///////////////////////////////////////// */}
//         tiles in boxes and pieces with the sqft for safety, marble and granite in slabs, skirting in rft and sqft ({PURCHASE_ASSUMPTIONS.skirtingHeightInches} in high unless changed),
//         wallpaper in rolls with the sqft. Tile and slab sizes (in feet), skirting height and roll sizes can be changed below before printing.
//         {/* ///////////////////////////////CHANGES ENDED//////////////////////////////////////////////// */}
//         Paint {PURCHASE_ASSUMPTIONS.paintCoats} coats at {PURCHASE_ASSUMPTIONS.paintSquareFeetPerLitrePerCoat} sqft a litre, {PURCHASE_ASSUMPTIONS.wireMetresPerLightPoint} m of wire a light point.
//       </p>

//       {sections.map((section) => (
//         <section key={section.key}>
//           <h2 className="mb-1 text-sm font-extrabold">
//             <span className="text-violet-700">{section.letter}.</span> {section.title}
//           </h2>
//           <table className="w-full border-collapse text-[11px]">
//             <thead>
//               <tr className="text-left text-[10px] uppercase text-slate-500">
//                 <th className="py-1 pr-1">No.</th>
//                 <th className="py-1">Material and specification</th>
//                 <th className="py-1">Brand</th>
//                 <th className="py-1 text-right">Qty</th>
//               </tr>
//             </thead>
//             <tbody>
//               {section.lines.map((line) => (
//                 <tr key={line.itemNo} className="break-inside-avoid border-t border-slate-100 align-top">
//                   <td className="py-1 pr-1 font-mono text-[10px] text-slate-500">{line.itemNo}</td>
//                   <td className="py-1">
//                     <span className="font-semibold">{line.description}</span>
//                     {line.detail && <span className="block text-[10px] text-slate-600">{line.detail}</span>}
//                     {line.working && <span className="block text-[10px] text-slate-500">{line.working}</span>}
//                     {line.tile && (
//                       <span className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px] text-slate-600 print:hidden">
//                         {/* ////////////////////////////////CHANGES STARTED///////////////////////////////////////// */}
//                         {line.tile.kind === "slab" ? "Slab size" : "Tile size"} (ft)
//                         <input
//                           type="number"
//                           min={0}
//                           // step={0.25}
//                           step={0.5}   // was 0.25
//                           aria-label="Width in feet"
//                           value={millimetresToFeet(line.tile.size.width)}
//                           onChange={(changeEvent) => setTileSide(line.tile!, "width", Number(changeEvent.target.value) || 0)}
//                           className="w-14 rounded border border-slate-300 px-1 py-0.5"
//                         />
//                         ×
//                         <input
//                           type="number"
//                           min={0}
//                           // step={0.25}
//                             step={0.5}   // was 0.25 — must match millimetresToFeet's 0.5 rounding grid

//                           aria-label="Height in feet"
//                           value={millimetresToFeet(line.tile.size.height)}
//                           onChange={(changeEvent) => setTileSide(line.tile!, "height", Number(changeEvent.target.value) || 0)}
//                           className="w-14 rounded border border-slate-300 px-1 py-0.5"
//                         />
//                         {/* Pieces in a box: tiles and planks only (slabs are not boxed). */}
//                         {line.tile.kind === "tile" && (
//                           <label className="inline-flex items-center gap-1">
//                             {line.tile.pieceWord} a box
//                             <input
//                               type="number"
//                               min={1}
//                               value={line.tile.size.piecesPerBox}
//                               onChange={(changeEvent) => setTileSize(line.tile!.groupKey, { ...line.tile!.size, piecesPerBox: Math.max(1, Math.round(Number(changeEvent.target.value) || 1)) })}
//                               className="w-12 rounded border border-slate-300 px-1 py-0.5"
//                             />
//                           </label>
//                         )}
//                         {/* ///////////////////////////////CHANGES ENDED//////////////////////////////////////////////// */}
//                       </span>
//                     )}
//                     {/* ////////////////////////////////CHANGES STARTED///////////////////////////////////////// */}
//                     {line.skirting && (
//                       <label className="mt-0.5 flex items-center gap-1 text-[10px] text-slate-600 print:hidden">
//                         Skirting height (inches)
//                         <input
//                           type="number"
//                           min={1}
//                           step={0.5}
//                           value={overrides.skirtingInches[line.skirting.groupKey] ?? PURCHASE_ASSUMPTIONS.skirtingHeightInches}
//                           onChange={(changeEvent) => setSkirtingHeight(line.skirting!.groupKey, Math.max(0.5, Number(changeEvent.target.value) || PURCHASE_ASSUMPTIONS.skirtingHeightInches))}
//                           className="w-14 rounded border border-slate-300 px-1 py-0.5"
//                         />
//                       </label>
//                     )}
//                     {/* ///////////////////////////////CHANGES ENDED//////////////////////////////////////////////// */}
//                     {line.wallpaper && (
//                       <label className="mt-0.5 inline-flex items-center gap-1 text-[10px] text-slate-600 print:hidden">
//                         sqft a roll
//                         <input
//                           type="number"
//                           min={1}
//                           value={overrides.rolls[line.wallpaper.groupKey] ?? PURCHASE_ASSUMPTIONS.wallpaperRollSquareFeet}
//                           onChange={(changeEvent) => setRollSize(line.wallpaper!.groupKey, Math.max(1, Number(changeEvent.target.value) || PURCHASE_ASSUMPTIONS.wallpaperRollSquareFeet))}
//                           className="w-14 rounded border border-slate-300 px-1 py-0.5"
//                         />
//                       </label>
//                     )}
//                   </td>
//                   <td className="py-1 pr-2">{line.brand || <span className="text-slate-400">—</span>}</td>
//                   {/* <td className="whitespace-nowrap py-1 text-right font-semibold tabular-nums">{formatQty(line)}</td> */}
//                   <td className="whitespace-nowrap py-1 text-right align-top tabular-nums">
//                     <span className="font-semibold">{formatQty(line)}</span>
//                     {(line.alsoAs ?? []).map((text) => <span key={text} className="block text-[10px] text-slate-500">{text}</span>)}
//                   </td>
//                 </tr>
//               ))}
//             </tbody>
//           </table>
//         </section>
//       ))}
//     </article>
//   );
// };


//  md sir version


// import { Download } from "lucide-react";
// // import { FURNITURE_CATALOG } from "../../catalog/furnitureCatalog";
// // import { isShutterFinishKind, SHUTTER_FINISHES } from "../../catalog/furnitureFinishCatalog";
// import { PRICE_UNIT_LABELS } from "../../catalog/rateCatalog";
// import type { EditorRoom } from "../../editor/editorModel";
// import { QUOTE_CATEGORY_LABELS } from "../../pricing/studioPricing";
// import type { QuoteCategory, StudioQuote } from "../../pricing/studioPricing";
// import type { CutList } from "../../production/cutList";

// interface BoqLine {
//   itemNo: string;
//   description: string;
//   detail: string;
//   brand: string;
//   quantity: number;
//   unit: string;
// }

// interface BoqSection {
//   key: string;
//   letter: string;
//   title: string;
//   lines: BoqLine[];
// }

// /** Units whose display label takes an "s" when the quantity isn't 1 (board sheets, hardware pairs/sets...). */
// const PLURALISABLE_UNITS = new Set(["sheet", "pair", "set", "pack", "day"]);

// const formatQuantity = (quantity: number) => quantity.toLocaleString("en-IN", { maximumFractionDigits: 2 });

// const formatQty = (line: BoqLine) => `${formatQuantity(line.quantity)} ${line.unit}${PLURALISABLE_UNITS.has(line.unit) && line.quantity !== 1 ? "s" : ""}`;

// /** One row per placed modular unit: code, type, size and finish. The board/shutter/hardware quantities that make
//  * it up are listed separately below, from the same cut list the factory works off. */
// // const furnitureLines = (rooms: EditorRoom[]): BoqLine[] =>
// //   rooms.flatMap((room) =>
// //     room.furniture
// //       .filter((item) => item.totalPrice > 0)
// //       .map((item) => {
// //         const entry = FURNITURE_CATALOG[item.furnitureType];
// //         const selection = item.shutterFinishOverride ?? room.furnitureMaterials.shutterFinish;
// //         const finishKind = isShutterFinishKind(selection.materialType) ? selection.materialType : room.roomKind === "kitchen" ? "acrylic" : "laminateMatt";
// //         const finish = SHUTTER_FINISHES[finishKind].displayName;
// //         return {
// //           itemNo: "",
// //           description: `${room.name} ${item.code} · ${entry?.displayName ?? item.furnitureType}`,
// //           detail: [`${Math.round(item.width)} × ${Math.round(item.height)} × ${Math.round(item.depth)} mm`, item.shutterType !== "open" ? finish : "Open front"].filter(Boolean).join(" · "),
// //           brand: selection.productName ?? "",
// //           quantity: 1,
// //           unit: "no.",
// //         };
// //       }),
// //   );




//   // after
// /** Plywood rows, grouped by thickness and brand, straight from every furniture item's priceBreakdown — not
//  * the factory cut list. sheetsRequired and quantity (sqft) are summed across every item that uses that board. */
// const plywoodLines = (rooms: EditorRoom[]): BoqLine[] => {
//   const grouped = new Map<string, BoqLine & { totalSqft: number }>();
//   for (const room of rooms) {
//     for (const item of room.furniture) {
//       for (const line of item.priceBreakdown) {
//         if (line.sheetsRequired == null || line.thickness == null) continue;
//         const brand = line.rateConfigurationItemName || "";
//         const key = `${line.thickness}|${brand}`;
//         const existing = grouped.get(key);
//         if (existing) {
//           existing.quantity += line.sheetsRequired;
//           existing.totalSqft += line.quantity;
//           continue;
//         }
//         grouped.set(key, {
//           itemNo: "",
//           description: `${line.thickness} mm plywood`,
//           detail: "",
//           brand,
//           quantity: line.sheetsRequired,
//           unit: "sheet",
//           totalSqft: line.quantity,
//         });
//       }
//     }
//   }
//   return [...grouped.values()].map(({ totalSqft, ...line }) => ({ ...line, detail: `${formatQuantity(totalSqft)} sqft total` }));
// };

// /** From the factory cut list: one row per board material, in whole sheets. */
// // const boardLines = (cutList: CutList): BoqLine[] =>
// //   cutList.boards.map((board) => ({
// //     itemNo: "",
// //     description: `${board.materialName}`,
// //     detail: `${board.panelCount} panels cut · ${Math.round(board.yield * 100)}% sheet yield · ${board.edgeBandingMetres} m edge band`,
// //     brand: "",
// //     quantity: board.sheets.length,
// //     unit: "sheet",
// //   }));



// /** From the factory cut list: shutters and drawer fronts grouped by finish, colour, brand and who makes them. */
// const shutterLines = (cutList: CutList): BoqLine[] => {
//   const grouped = new Map<string, BoqLine>();
//   for (const line of cutList.shutters) {
//     const key = `${line.finishName}|${line.colour}|${line.brandName}|${line.madeBy}|${line.kind}`;
//     const existing = grouped.get(key);
//     if (existing) {
//       existing.quantity += line.quantity;
//       continue;
//     }
//     grouped.set(key, {
//       itemNo: "",
//       description: line.finishName,
//       detail: [line.madeBy === "inHouse" ? "In-house" : "Vendor order", line.kind === "drawerFront" ? "drawer fronts" : line.kind === "glassShutter" ? "glass shutters" : "shutters"].join(" · "),
//       brand: line.brandName,
//       quantity: line.quantity,
//       unit: "no.",
//     });
//   }
//   return [...grouped.values()];
// };

// /** From the factory cut list: hardware and accessories, already totalled across every unit. */
// const hardwareLines = (cutList: CutList): BoqLine[] =>
//   cutList.hardware.map((line) => ({
//     itemNo: "",
//     description: line.itemName,
//     detail: line.usedIn.join(", "),
//     brand: "",
//     quantity: line.quantity,
//     unit: line.unitName,
//   }));

// /** Everything that isn't modular furniture (walls, floor, ceiling, openings, lighting, electrical, loose items),
//  * pulled from the same priced lines the quotation uses, grouped across all rooms, quantity only. */
// const categoryLines = (quote: StudioQuote, category: QuoteCategory): BoqLine[] => {
//   const grouped = new Map<string, BoqLine & { rooms: Set<string> }>();
//   for (const roomQuote of quote.rooms) {
//     for (const line of roomQuote.lines) {
//       if (line.category !== category || !line.isIncluded || line.quantity <= 0) continue;
//       const key = `${line.label}|${line.unit}`;
//       const existing = grouped.get(key);
//       if (existing) {
//         existing.quantity = Math.round((existing.quantity + line.quantity) * 100) / 100;
//         existing.rooms.add(roomQuote.roomName);
//         continue;
//       }
//       grouped.set(key, { itemNo: "", description: line.label, detail: line.working, brand: "", quantity: line.quantity, unit: PRICE_UNIT_LABELS[line.unit] ?? line.unit, rooms: new Set([roomQuote.roomName]) });
//     }
//   }
//   return [...grouped.values()].map(({ rooms, ...line }) => ({ ...line, detail: rooms.size > 1 ? `${line.detail} · ${[...rooms].join(", ")}` : line.detail }));
// };

// const OTHER_CATEGORIES: QuoteCategory[] = ["walls", "floor", "ceiling", "openings", "lighting", "electrical", "decor"];

// // const buildBoqSections = (rooms: EditorRoom[], quote: StudioQuote, cutList: CutList): BoqSection[] => {
// //   const raw: { key: string; title: string; lines: BoqLine[] }[] = [
// //     { key: "furniture", title: "Modular furniture units", lines: furnitureLines(rooms) },
// //     { key: "boards", title: "Boards", lines: boardLines(cutList) },
// //     { key: "shutters", title: "Shutters and door finishes", lines: shutterLines(cutList) },
// //     { key: "hardware", title: "Hardware and accessories", lines: hardwareLines(cutList) },
// //     ...OTHER_CATEGORIES.map((category) => ({ key: category, title: QUOTE_CATEGORY_LABELS[category], lines: categoryLines(quote, category) })),
// //   ];
// //   return raw
// //     .filter((section) => section.lines.length > 0)
// //     .map((section, index) => {
// //       const letter = String.fromCharCode(65 + index);
// //       return { ...section, letter, lines: section.lines.map((line, lineIndex) => ({ ...line, itemNo: `${letter}${lineIndex + 1}` })) };
// //     });
// // };


// // after
// const buildBoqSections = (rooms: EditorRoom[], quote: StudioQuote, cutList: CutList): BoqSection[] => {
//   const raw: { key: string; title: string; lines: BoqLine[] }[] = [
//     { key: "boards", title: "Boards", lines: plywoodLines(rooms) },
//     { key: "shutters", title: "Shutters and door finishes", lines: shutterLines(cutList) },
//     { key: "hardware", title: "Hardware and accessories", lines: hardwareLines(cutList) },
//     ...OTHER_CATEGORIES.map((category) => ({ key: category, title: QUOTE_CATEGORY_LABELS[category], lines: categoryLines(quote, category) })),
//   ];

//    return raw
//     .filter((section) => section.lines.length > 0)
//     .map((section, index) => {
//       const letter = String.fromCharCode(65 + index);
//       return { ...section, letter, lines: section.lines.map((line, lineIndex) => ({ ...line, itemNo: `${letter}${lineIndex + 1}` })) };
//     });
// };


// const csvCell = (value: string | number): string => {
//   const text = String(value);
//   return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
// };

// const boqToCsv = (sections: BoqSection[]): string =>
//   [
//     ["Item", "Description", "Detail", "Brand", "Qty", "Unit"],
//     ...sections.flatMap((section) => [
//       [`${section.letter}. ${section.title}`, "", "", "", "", ""],
//       ...section.lines.map((line) => [line.itemNo, line.description, line.detail, line.brand, line.quantity, line.unit]),
//     ]),
//   ]
//     .map((row) => row.map(csvCell).join(","))
//     .join("\n");

// interface BOQDocumentProps {
//   rooms: EditorRoom[];
//   quote: StudioQuote;
//   cutList: CutList;
//   quoteNo: string;
// }

// /** Bill of quantities: every material and unit the design needs, by category, no pricing — quantities only.
//  * Board, shutter and hardware quantities come from the factory cutting layout; everything else from the room design. */
// export const BOQDocument = ({ rooms, quote, cutList, quoteNo }: BOQDocumentProps) => {
//   const sections = buildBoqSections(rooms, quote, cutList);
//   const totalItems = sections.reduce((total, section) => total + section.lines.length, 0);

//   const downloadCsv = () => {
//     const url = URL.createObjectURL(new Blob([ boqToCsv(sections)], { type: "text/csv;charset=utf-8" }));
//     const link = document.createElement("a");
//     link.href = url;
//     link.download = `${quoteNo}-BOQ.csv`;
//     link.click();
//     URL.revokeObjectURL(url);
//   };

//   if (totalItems === 0) return <p className="rounded-lg bg-white p-4 text-sm text-slate-600">No modular units in this studio yet.</p>;

//   return (
//     <article className="mx-auto max-w-[210mm] space-y-4 bg-white p-6 text-[12px] text-slate-900 print:p-0">
//       <header className="flex flex-wrap items-start justify-between gap-2 border-b-4 border-violet-600 pb-2">
//         <div>
//           <h1 className="text-lg font-black">Bill of quantities · {quoteNo}</h1>
//           <p className="text-[11px] text-slate-600">Materials and units for the design as drawn in 3D · {totalItems} items</p>
//         </div>
//         <button type="button" onClick={downloadCsv} className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-violet-700 print:hidden">
//           <Download size={14} aria-hidden="true" /> Excel (CSV)
//         </button>
//       </header>

//       <p className="text-[10.5px] text-slate-500">Board and shutter quantities are whole sheets and pieces from the factory cutting layout, already totalled across every unit. Everything else is quantity only, grouped across rooms.</p>

//       {sections.map((section) => (
//         <section key={section.key}>
//           <h2 className="mb-1 text-sm font-extrabold">
//             <span className="text-violet-700">{section.letter}.</span> {section.title}
//           </h2>
//           <table className="w-full border-collapse text-[11px]">
//             <thead>
//               <tr className="text-left text-[10px] uppercase text-slate-500">
//                 <th className="py-1 pr-1">No.</th>
//                 <th className="py-1">Material and specification</th>
//                 <th className="py-1">Brand</th>
//                 <th className="py-1 text-right">Qty</th>
//               </tr>
//             </thead>
//             <tbody>
//               {section.lines.map((line) => (
//                 <tr key={line.itemNo} className="break-inside-avoid border-t border-slate-100 align-top">
//                   <td className="py-1 pr-1 font-mono text-[10px] text-slate-500">{line.itemNo}</td>
//                   <td className="py-1">
//                     <span className="font-semibold">{line.description}</span>
//                     {line.detail && <span className="block text-[10px] text-slate-600">{line.detail}</span>}
//                   </td>
//                   <td className="py-1 pr-2">{line.brand || <span className="text-slate-400">—</span>}</td>
//                   <td className="whitespace-nowrap py-1 text-right font-semibold tabular-nums">{formatQty(line)}</td>
//                 </tr>
//               ))}
//             </tbody>
//           </table>
//         </section>
//       ))}
//     </article>
//   );
// };





//  md sir version

import { Download } from "lucide-react";
import { useState } from "react";
import { RATE_DEFINITION_BY_KEY } from "../../catalog/rateCatalog";
///////////////////CHAGNES STARTED//////////////////////////////////
import { houseSheetGroups, SHEET_ROLE_LABELS } from "../../production/houseSheets";
/////////////////////CHAGNES ENDED///////////////////////////////////
import { WALLPAPER_PATTERN_LABELS } from "../../catalog/finishCatalog";
///////////////////CHAGNES STARTED//////////////////////////////////
// boardPurchase is no longer used: plywood sheets are the furniture-wise sheets (houseSheetGroups).
/////////////////////CHAGNES ENDED///////////////////////////////////
import {
  // boardPurchase,
  feetToMillimetres, formatPurchaseQuantity, hardwarePurchase, isPlankRateKey, isSkirtingRateKey, isSlabRateKey, isTiledRateKey,
  millimetresToFeet, piecesPerBoxFor, purchaseFor, PURCHASE_ASSUMPTIONS, skirtingPurchase, slabPurchase, tilePurchase, tileSizeOptionsFor, wallpaperPurchase,
} from "../../production/purchaseUnits";
import type { TileSize } from "../../production/purchaseUnits";
// import { FURNITURE_CATALOG } from "../../catalog/furnitureCatalog";
// import { isShutterFinishKind, SHUTTER_FINISHES } from "../../catalog/furnitureFinishCatalog";
import { PRICE_UNIT_LABELS } from "../../catalog/rateCatalog";
import type { EditorRoom } from "../../editor/editorModel";
import { QUOTE_CATEGORY_LABELS } from "../../pricing/studioPricing";
import type { QuoteCategory, StudioQuote } from "../../pricing/studioPricing";
import type { CutList } from "../../production/cutList";

///////////////////CHAGNES STARTED//////////////////////////////////
// interface BoqLine {
export interface BoqLine {
/////////////////////CHAGNES ENDED///////////////////////////////////
  itemNo: string;
  description: string;
  detail: string;
  brand: string;
  quantity: number;
  unit: string;
  /** The same quantity counted other ways, e.g. ["14 pieces", "56 sqft"]. */
  alsoAs?: string[];
  /** How the purchase quantity was worked out. */
  working?: string;
  /** Tiles and planks: the size can be changed on the BOQ. */
  // kind "slab": marble / granite, counted in slabs of a size (no boxes).
  tile?: { groupKey: string; rateKey: string; squareFeet: number; size: TileSize; pieceWord: string; kind: "tile" | "slab" };
  /** Skirting: the height (inches) can be changed on the BOQ; sqft = rft × height ÷ 12. */
  skirting?: { groupKey: string; runningFeet: number };
  /** Wallpaper: the roll size can be changed on the BOQ. */
  wallpaper?: { groupKey: string; squareFeet: number };
}

///////////////////CHAGNES STARTED//////////////////////////////////
// interface BoqSection {
export interface BoqSection {
/////////////////////CHAGNES ENDED///////////////////////////////////
  key: string;
  letter: string;
  title: string;
  lines: BoqLine[];
}

/** Units whose display label takes an "s" when the quantity isn't 1 (board sheets, hardware pairs/sets...). */
const PLURALISABLE_UNITS = new Set(["sheet", "pair", "set", "pack", "day"]);

const formatQuantity = (quantity: number) => quantity.toLocaleString("en-IN", { maximumFractionDigits: 2 });

// const formatQty = (line: BoqLine) => `${formatQuantity(line.quantity)} ${line.unit}${PLURALISABLE_UNITS.has(line.unit) && line.quantity !== 1 ? "s" : ""}`;
// "2 sheets", "3 boxes", "14 litres" (box → boxes, litre → litres ...); other units as before.
const formatQty = (line: BoqLine) =>
  PLURALISABLE_UNITS.has(line.unit) ? `${formatQuantity(line.quantity)} ${line.unit}${line.quantity !== 1 ? "s" : ""}` : formatPurchaseQuantity(line.quantity, line.unit);

/** One row per placed modular unit: code, type, size and finish. The board/shutter/hardware quantities that make
 * it up are listed separately below, from the same cut list the factory works off. */
// const furnitureLines = (rooms: EditorRoom[]): BoqLine[] =>
//   rooms.flatMap((room) =>
//     room.furniture
//       .filter((item) => item.totalPrice > 0)
//       .map((item) => {
//         const entry = FURNITURE_CATALOG[item.furnitureType];
//         const selection = item.shutterFinishOverride ?? room.furnitureMaterials.shutterFinish;
//         const finishKind = isShutterFinishKind(selection.materialType) ? selection.materialType : room.roomKind === "kitchen" ? "acrylic" : "laminateMatt";
//         const finish = SHUTTER_FINISHES[finishKind].displayName;
//         return {
//           itemNo: "",
//           description: `${room.name} ${item.code} · ${entry?.displayName ?? item.furnitureType}`,
//           detail: [`${Math.round(item.width)} × ${Math.round(item.height)} × ${Math.round(item.depth)} mm`, item.shutterType !== "open" ? finish : "Open front"].filter(Boolean).join(" · "),
//           brand: selection.productName ?? "",
//           quantity: 1,
//           unit: "no.",
//         };
//       }),
//   );




// after
/** Plywood rows, grouped by thickness and brand, straight from every furniture item's priceBreakdown — not
 * the factory cut list. sheetsRequired and quantity (sqft) are summed across every item that uses that board. */
// const plywoodLines = (rooms: EditorRoom[]): BoqLine[] => {
//   const grouped = new Map<string, BoqLine & { totalSqft: number }>();
//   for (const room of rooms) {
//     for (const item of room.furniture) {
//       for (const line of item.priceBreakdown) {
//         if (line.sheetsRequired == null || line.thickness == null) continue;
//         const brand = line.rateConfigurationItemName || "";
//         const key = `${line.thickness}|${brand}`;
//         const existing = grouped.get(key);
//         if (existing) {
//           existing.quantity += line.sheetsRequired;
//           existing.totalSqft += line.quantity;
//           continue;
//         }
//         grouped.set(key, {
//           itemNo: "",
//           description: `${line.thickness} mm plywood`,
//           detail: "",
//           brand,
//           quantity: line.sheetsRequired,
//           unit: "sheet",
//           totalSqft: line.quantity,
//         });
//       }
//     }
//   }
//   return [...grouped.values()].map(({ totalSqft, ...line }) => ({ ...line, detail: `${formatQuantity(totalSqft)} sqft total` }));
// };

// Sheets are worked out from the TOTAL sq ft of each thickness and brand, rounded up once: 56 sqft ÷ 32 = 1.75 → 2
// sheets. (Adding up each item's own rounded-up sheets ordered more sheets than the job needs.)
///////////////////CHAGNES STARTED//////////////////////////////////
// Before: sheets from the TOTAL sqft of each thickness and brand, rounded up once.
// const plywoodLines = (rooms: EditorRoom[]): BoqLine[] => {
//   // Every carcass board line counts, also the ones with no CRM plywood chosen yet (no thickness): those are
//   // grouped by the studio's board material and shown without a thickness.
//   const grouped = new Map<string, { thickness: number | null; material: string; brand: string; totalSqft: number }>();
//   for (const room of rooms) {
//     for (const item of room.furniture) {
//       for (const line of item.priceBreakdown) {
//         const isBoard = line.rateKey.startsWith("carcass.") || (line.sheetsRequired != null && line.thickness != null);
//         if (!isBoard || line.quantity <= 0) continue;
//         const brand = line.rateConfigurationItemName || "";
//         const thickness = line.thickness ?? null;
//         const material = (RATE_DEFINITION_BY_KEY.get(line.rateKey)?.label ?? "Plywood").replace(/^Carcass: /, "");
//         const key = `${thickness ?? material}|${brand}`;
//         const existing = grouped.get(key) ?? { thickness, material, brand, totalSqft: 0 };
//         existing.totalSqft += line.quantity;
//         grouped.set(key, existing);
//       }
//     }
//   }
//   return [...grouped.values()].map((group) => {
//     const purchase = boardPurchase(group.totalSqft);
//     const description = group.thickness != null ? `${group.thickness} mm plywood` : `${group.material} (thickness not chosen)`;
//     return { itemNo: "", description, detail: "", brand: group.brand, quantity: purchase.quantity, unit: "sheet", alsoAs: purchase.alsoAs, working: purchase.working };
//   });
// };
// Now (Prabhu, option A): each furniture's own whole sheets from its cut list (wastage included), added up for the
// house. The same counts are in the cut list, project cost, quote and variant panel. Carcass, back panel and
// laminate are separate rows.
const plywoodLines = (rooms: EditorRoom[]): BoqLine[] =>
  houseSheetGroups(rooms).map((group) => {
    const description = group.role === "laminate"
      ? `Laminate (${group.material})`
      : group.thickness != null ? `${group.thickness} mm plywood (${SHEET_ROLE_LABELS[group.role]})` : `${group.material} (${SHEET_ROLE_LABELS[group.role]}, thickness not chosen)`;
    return {
      itemNo: "", description, detail: "", brand: group.brand, quantity: group.sheets, unit: "sheet",
      alsoAs: [`${formatQuantity(group.squareFeet)} sqft`],
      working: `Furniture-wise whole sheets (8 × 4 ft, wastage included): ${group.parts.join(" + ")} = ${group.sheets} sheets × 32 sqft = ${formatQuantity(group.squareFeet)} sqft`,
    };
  });
/////////////////////CHAGNES ENDED///////////////////////////////////

/** From the factory cut list: one row per board material, in whole sheets. */
// const boardLines = (cutList: CutList): BoqLine[] =>
//   cutList.boards.map((board) => ({
//     itemNo: "",
//     description: `${board.materialName}`,
//     detail: `${board.panelCount} panels cut · ${Math.round(board.yield * 100)}% sheet yield · ${board.edgeBandingMetres} m edge band`,
//     brand: "",
//     quantity: board.sheets.length,
//     unit: "sheet",
//   }));



/** From the factory cut list: shutters and drawer fronts grouped by finish, colour, brand and who makes them. */
const shutterLines = (cutList: CutList): BoqLine[] => {
  const grouped = new Map<string, BoqLine>();
  for (const line of cutList.shutters) {
    const key = `${line.finishName}|${line.colour}|${line.brandName}|${line.madeBy}|${line.kind}`;
    const existing = grouped.get(key);
    if (existing) {
      existing.quantity += line.quantity;
      continue;
    }
    grouped.set(key, {
      itemNo: "",
      description: line.finishName,
      detail: [line.madeBy === "inHouse" ? "In-house" : "Vendor order", line.kind === "drawerFront" ? "drawer fronts" : line.kind === "glassShutter" ? "glass shutters" : "shutters"].join(" · "),
      brand: line.brandName,
      quantity: line.quantity,
      unit: "no.",
    });
  }
  return [...grouped.values()];
};

/** From the factory cut list: hardware and accessories, already totalled across every unit. */
// const hardwareLines = (cutList: CutList): BoqLine[] =>
//   cutList.hardware.map((line) => ({
//     itemNo: "",
//     description: line.itemName,
//     detail: line.usedIn.join(", "),
//     brand: "",
//     quantity: line.quantity,
//     unit: line.unitName,
//   }));
// Hinges in pairs, rods and G-profiles in metres, the rest as counted by the cut list.
const hardwareLines = (cutList: CutList): BoqLine[] =>
  cutList.hardware.map((line) => {
    const purchase = hardwarePurchase(line.itemName, line.quantity, line.unitName);
    return { itemNo: "", description: line.itemName, detail: line.usedIn.join(", "), brand: "", quantity: purchase.quantity, unit: purchase.unit, alsoAs: purchase.alsoAs, working: purchase.working };
  });

/** Everything that isn't modular furniture (walls, floor, ceiling, openings, lighting, electrical, loose items),
 * pulled from the same priced lines the quotation uses, grouped across all rooms, quantity only. */
// const categoryLines = (quote: StudioQuote, category: QuoteCategory): BoqLine[] => {
//   const grouped = new Map<string, BoqLine & { rooms: Set<string> }>();
//   for (const roomQuote of quote.rooms) {
//     for (const line of roomQuote.lines) {
//       if (line.category !== category || !line.isIncluded || line.quantity <= 0) continue;
//       const key = `${line.label}|${line.unit}`;
//       const existing = grouped.get(key);
//       if (existing) {
//         existing.quantity = Math.round((existing.quantity + line.quantity) * 100) / 100;
//         existing.rooms.add(roomQuote.roomName);
//         continue;
//       }
//       grouped.set(key, { itemNo: "", description: line.label, detail: line.working, brand: "", quantity: line.quantity, unit: PRICE_UNIT_LABELS[line.unit] ?? line.unit, rooms: new Set([roomQuote.roomName]) });
//     }
//   }
//   return [...grouped.values()].map(({ rooms, ...line }) => ({ ...line, detail: rooms.size > 1 ? `${line.detail} · ${[...rooms].join(", ")}` : line.detail }));
// };

// Grouped by MATERIAL (rate key) across walls and rooms, then put in the unit a shop sells in (purchaseFor):
// paint in litres, light wiring in metres of wire, hinges in pairs ... Tiles, planks and wallpaper are left out here:
// they come from the rooms (tileLines, wallpaperLines), where the tile size and wallpaper design are known.
const categoryLines = (quote: StudioQuote, category: QuoteCategory): BoqLine[] => {
  const grouped = new Map<string, { rateKey: string; description: string; unit: string; unitLabel: string; quantity: number; pieces: number; rooms: Set<string>; working: string }>();
  for (const roomQuote of quote.rooms) {
    for (const line of roomQuote.lines) {
      if (line.category !== category || !line.isIncluded || line.quantity <= 0) continue;
      // Tiles, planks, marble, granite and wallpaper come from the rooms (tileLines, wallpaperLines).
      if (isTiledRateKey(line.rateKey) || isSlabRateKey(line.rateKey) || line.rateKey === "wall.wallpaper") continue;
      const materialName = line.rateKey ? RATE_DEFINITION_BY_KEY.get(line.rateKey)?.label : undefined;
      // Lines without a rate key, and doors and windows (one line per opening), keep their own label.
      const description = materialName && category !== "openings" ? materialName : line.label.split(": ").slice(-1)[0] || line.label;
      const key = `${line.rateKey || line.label}|${description}|${line.unit}`;
      const existing = grouped.get(key) ?? { rateKey: line.rateKey, description, unit: line.unit, unitLabel: PRICE_UNIT_LABELS[line.unit] ?? line.unit, quantity: 0, pieces: 0, rooms: new Set<string>(), working: line.working };
      existing.quantity = Math.round((existing.quantity + line.quantity) * 100) / 100;
      existing.pieces += 1;
      existing.rooms.add(roomQuote.roomName);
      grouped.set(key, existing);
    }
  }
  return [...grouped.entries()].map(([groupKey, group]) => {
    // Skirting: rft and sqft at the default height (changed on the BOQ); everything else as before.
    const isSkirting = isSkirtingRateKey(group.rateKey) && group.unit === "runningFoot";
    const purchase = isSkirting ? skirtingPurchase(group.quantity) : purchaseFor(group.rateKey, group.quantity, group.unit, group.unitLabel);
    // Doors and windows priced by sq ft are bought as pieces of a size: show the count too.
    const alsoAs = category === "openings" && group.unit !== "piece" ? [`${group.pieces} ${group.pieces === 1 ? "no." : "nos"}`, ...purchase.alsoAs] : purchase.alsoAs;
    const roomsText = [...group.rooms].join(", ");
    return {
      itemNo: "", description: group.description, detail: roomsText, brand: "", quantity: purchase.quantity, unit: purchase.unit, alsoAs, working: purchase.working,
      ...(isSkirting ? { skirting: { groupKey, runningFeet: group.quantity } } : {}),
    };
  });
};

const TILE_WORD = (rateKey: string) => (isSlabRateKey(rateKey) ? "slabs" : isPlankRateKey(rateKey) ? "planks" : "pieces");

/** Tiles and planks of the floor and walls, by finish and tile size, from the rooms: sqft, pieces and boxes. */
const tileLines = (rooms: EditorRoom[], category: "walls" | "floor"): BoqLine[] => {
  const grouped = new Map<string, { rateKey: string; squareFeet: number; width: number; height: number; boxCoverage: number; rooms: Set<string> }>();
  const add = (rateKey: string, squareFeet: number, width: number, height: number, boxCoverage: number, roomName: string) => {
    if ((!isTiledRateKey(rateKey) && !isSlabRateKey(rateKey)) || squareFeet <= 0) return;
    // A slab with no size saved: the studio's first size for that stone.
    if ((!width || !height) && isSlabRateKey(rateKey)) {
      const firstSize = tileSizeOptionsFor(rateKey)[0];
      width = firstSize?.width ?? 0;
      height = firstSize?.height ?? 0;
    }
    const key = `${rateKey}|${width}x${height}`;
    const existing = grouped.get(key) ?? { rateKey, squareFeet: 0, width, height, boxCoverage, rooms: new Set<string>() };
    existing.squareFeet = Math.round((existing.squareFeet + squareFeet) * 100) / 100;
    existing.rooms.add(roomName);
    grouped.set(key, existing);
  };
  for (const room of rooms) {
    if (category === "floor") add(`floor.${room.floor.finishType}`, room.floor.quantity, room.floor.tileWidth, room.floor.tileHeight, room.floor.boxCoverageInSquareFeet, room.name);
    else for (const wall of room.walls) for (const layer of wall.layers) add(`wall.${layer.layerType}`, layer.quantity, layer.tileWidth, layer.tileHeight, layer.boxCoverageInSquareFeet, room.name);
  }
  return [...grouped.entries()].map(([groupKey, group]) => {
    const kind: "tile" | "slab" = isSlabRateKey(group.rateKey) ? "slab" : "tile";
    const size: TileSize = { width: group.width, height: group.height, piecesPerBox: kind === "slab" ? 0 : piecesPerBoxFor(group, group.boxCoverage) };
    const purchase = kind === "slab" ? slabPurchase(group.squareFeet, size) : tilePurchase(group.squareFeet, size, TILE_WORD(group.rateKey));
    return {
      itemNo: "", description: RATE_DEFINITION_BY_KEY.get(group.rateKey)?.label ?? group.rateKey, detail: [...group.rooms].join(", "), brand: "",
      quantity: purchase.quantity, unit: purchase.unit, alsoAs: purchase.alsoAs, working: purchase.working,
      tile: { groupKey, rateKey: group.rateKey, squareFeet: group.squareFeet, size, pieceWord: TILE_WORD(group.rateKey), kind },
    };
  });
};

/** Wallpaper by design, from the rooms: rolls and sqft. */
const wallpaperLines = (rooms: EditorRoom[]): BoqLine[] => {
  const grouped = new Map<string, { pattern: string; colour: string; squareFeet: number; rooms: Set<string> }>();
  for (const room of rooms) {
    for (const wall of room.walls) {
      for (const layer of wall.layers) {
        if (layer.layerType !== "wallpaper" || layer.quantity <= 0) continue;
        const pattern = layer.wallpaperPattern ? WALLPAPER_PATTERN_LABELS[layer.wallpaperPattern] ?? layer.wallpaperPattern : "Wallpaper";
        const key = `wallpaper|${pattern}|${layer.colour}`;
        const existing = grouped.get(key) ?? { pattern, colour: layer.colour, squareFeet: 0, rooms: new Set<string>() };
        existing.squareFeet = Math.round((existing.squareFeet + layer.quantity) * 100) / 100;
        existing.rooms.add(room.name);
        grouped.set(key, existing);
      }
    }
  }
  return [...grouped.entries()].map(([groupKey, group]) => {
    const purchase = wallpaperPurchase(group.squareFeet);
    return {
      itemNo: "", description: `Wallpaper · ${group.pattern}`, detail: `${group.colour} · ${[...group.rooms].join(", ")}`, brand: "",
      quantity: purchase.quantity, unit: purchase.unit, alsoAs: purchase.alsoAs, working: purchase.working,
      wallpaper: { groupKey, squareFeet: group.squareFeet },
    };
  });
};

/** Tile size and roll size changed on the BOQ (kept on this screen only; the studio itself is not changed). */
interface BoqOverrides {
  tiles: Record<string, TileSize>;
  rolls: Record<string, number>;
  /** Skirting height in inches, by skirting row. */
  skirtingInches: Record<string, number>;
}

/** Applies the sizes changed on the BOQ to the tile and wallpaper rows. */
const withOverrides = (line: BoqLine, overrides: BoqOverrides): BoqLine => {
  if (line.tile) {
    const size = overrides.tiles[line.tile.groupKey] ?? line.tile.size;
    const purchase = line.tile.kind === "slab" ? slabPurchase(line.tile.squareFeet, size) : tilePurchase(line.tile.squareFeet, size, line.tile.pieceWord);
    return { ...line, quantity: purchase.quantity, unit: purchase.unit, alsoAs: purchase.alsoAs, working: purchase.working, tile: { ...line.tile, size } };
  }
  if (line.wallpaper) {
    const purchase = wallpaperPurchase(line.wallpaper.squareFeet, overrides.rolls[line.wallpaper.groupKey]);
    return { ...line, quantity: purchase.quantity, unit: purchase.unit, alsoAs: purchase.alsoAs, working: purchase.working };
  }
  if (line.skirting) {
    const purchase = skirtingPurchase(line.skirting.runningFeet, overrides.skirtingInches[line.skirting.groupKey]);
    return { ...line, quantity: purchase.quantity, unit: purchase.unit, alsoAs: purchase.alsoAs, working: purchase.working };
  }
  return line;
};

const OTHER_CATEGORIES: QuoteCategory[] = ["walls", "floor", "ceiling", "openings", "lighting", "electrical", "decor"];

// const buildBoqSections = (rooms: EditorRoom[], quote: StudioQuote, cutList: CutList): BoqSection[] => {
//   const raw: { key: string; title: string; lines: BoqLine[] }[] = [
//     { key: "furniture", title: "Modular furniture units", lines: furnitureLines(rooms) },
//     { key: "boards", title: "Boards", lines: boardLines(cutList) },
//     { key: "shutters", title: "Shutters and door finishes", lines: shutterLines(cutList) },
//     { key: "hardware", title: "Hardware and accessories", lines: hardwareLines(cutList) },
//     ...OTHER_CATEGORIES.map((category) => ({ key: category, title: QUOTE_CATEGORY_LABELS[category], lines: categoryLines(quote, category) })),
//   ];
//   return raw
//     .filter((section) => section.lines.length > 0)
//     .map((section, index) => {
//       const letter = String.fromCharCode(65 + index);
//       return { ...section, letter, lines: section.lines.map((line, lineIndex) => ({ ...line, itemNo: `${letter}${lineIndex + 1}` })) };
//     });
// };


// after
///////////////////CHAGNES STARTED//////////////////////////////////
// const buildBoqSections = (rooms: EditorRoom[], quote: StudioQuote, cutList: CutList): BoqSection[] => {
// Exported so the studio can save the BOQ figures with the design (documents snapshot).
export const buildBoqSections = (rooms: EditorRoom[], quote: StudioQuote, cutList: CutList): BoqSection[] => {
/////////////////////CHAGNES ENDED///////////////////////////////////
  const raw: { key: string; title: string; lines: BoqLine[] }[] = [
    { key: "boards", title: "Boards", lines: plywoodLines(rooms) },
    { key: "shutters", title: "Shutters and door finishes", lines: shutterLines(cutList) },
    { key: "hardware", title: "Hardware and accessories", lines: hardwareLines(cutList) },
    // ...OTHER_CATEGORIES.map((category) => ({ key: category, title: QUOTE_CATEGORY_LABELS[category], lines: categoryLines(quote, category) })),
    ...OTHER_CATEGORIES.map((category) => ({
      key: category,
      title: QUOTE_CATEGORY_LABELS[category],
      lines: [
        ...(category === "walls" || category === "floor" ? tileLines(rooms, category) : []),
        ...(category === "walls" ? wallpaperLines(rooms) : []),
        ...categoryLines(quote, category),
      ],
    })),
  ];

  return raw
    .filter((section) => section.lines.length > 0)
    .map((section, index) => {
      const letter = String.fromCharCode(65 + index);
      return { ...section, letter, lines: section.lines.map((line, lineIndex) => ({ ...line, itemNo: `${letter}${lineIndex + 1}` })) };
    });
};


const csvCell = (value: string | number): string => {
  const text = String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

// Qty and unit are the purchase quantity; "Also as" has the sqft / pieces next to it, "Working" how it was found.
const boqToCsv = (sections: BoqSection[]): string =>
  [
    ["Item", "Description", "Detail", "Brand", "Qty", "Unit", "Also as", "Working"],
    ...sections.flatMap((section) => [
      [`${section.letter}. ${section.title}`, "", "", "", "", "", "", ""],
      ...section.lines.map((line) => [line.itemNo, line.description, line.detail, line.brand, line.quantity, formatQty(line).replace(/^[\d,.]+ /, ""), (line.alsoAs ?? []).join(" · "), line.working ?? ""]),
    ]),
  ]
    .map((row) => row.map(csvCell).join(","))
    .join("\n");

interface BOQDocumentProps {
  rooms: EditorRoom[];
  quote: StudioQuote;
  cutList: CutList;
  quoteNo: string;
}

/** Bill of quantities: every material and unit the design needs, by category, no pricing — quantities only.
 * Board, shutter and hardware quantities come from the factory cutting layout; everything else from the room design. */
export const BOQDocument = ({ rooms, quote, cutList, quoteNo }: BOQDocumentProps) => {
  // const sections = buildBoqSections(rooms, quote, cutList);
  const [overrides, setOverrides] = useState<BoqOverrides>({ tiles: {}, rolls: {}, skirtingInches: {} });
  const sections = buildBoqSections(rooms, quote, cutList).map((section) => ({ ...section, lines: section.lines.map((line) => withOverrides(line, overrides)) }));
  const setTileSize = (groupKey: string, size: TileSize) => setOverrides((current) => ({ ...current, tiles: { ...current.tiles, [groupKey]: size } }));
  const setRollSize = (groupKey: string, rollSquareFeet: number) => setOverrides((current) => ({ ...current, rolls: { ...current.rolls, [groupKey]: rollSquareFeet } }));
  const setSkirtingHeight = (groupKey: string, inches: number) => setOverrides((current) => ({ ...current, skirtingInches: { ...current.skirtingInches, [groupKey]: inches } }));
  // Tile / slab width or height typed in feet; kept in mm. Pieces in a box follow the new size (can be changed after).
  const setTileSide = (tile: NonNullable<BoqLine["tile"]>, side: "width" | "height", feet: number) => {
    const size = { ...tile.size, [side]: feetToMillimetres(Math.max(0, feet)) };
    setTileSize(tile.groupKey, { ...size, piecesPerBox: tile.kind === "slab" ? 0 : piecesPerBoxFor(size) });
  };
  const totalItems = sections.reduce((total, section) => total + section.lines.length, 0);

  const downloadCsv = () => {
    const url = URL.createObjectURL(new Blob(["﻿" + boqToCsv(sections)], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `${quoteNo}-BOQ.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (totalItems === 0) return <p className="rounded-lg bg-white p-4 text-sm text-slate-600">No modular units in this studio yet.</p>;

  return (
    <article className="mx-auto max-w-[210mm] space-y-4 bg-white p-6 text-[12px] text-slate-900 print:p-0">
      <header className="flex flex-wrap items-start justify-between gap-2 border-b-4 border-violet-600 pb-2">
        <div>
          <h1 className="text-lg font-black">Bill of quantities · {quoteNo}</h1>
          <p className="text-[11px] text-slate-600">Materials and units for the design as drawn in 3D · {totalItems} items</p>
        </div>
        <button type="button" onClick={downloadCsv} className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-violet-700 print:hidden">
          <Download size={14} aria-hidden="true" /> Excel (CSV)
        </button>
      </header>

      {/* <p className="text-[10.5px] text-slate-500">Board and shutter quantities are whole sheets and pieces from the factory cutting layout, already totalled across every unit. Everything else is quantity only, grouped across rooms.</p> */}
      <p className="text-[10.5px] text-slate-500">
        Quantities are in the units shops sell in: plywood in whole 8 × 4 ft sheets (rounded up), paint in litres, wire in metres, hinges in pairs,
        tiles in boxes and pieces with the sqft for safety, marble and granite in slabs, skirting in rft and sqft ({PURCHASE_ASSUMPTIONS.skirtingHeightInches} in high unless changed),
        wallpaper in rolls with the sqft. Tile and slab sizes (in feet), skirting height and roll sizes can be changed below before printing.
        Paint {PURCHASE_ASSUMPTIONS.paintCoats} coats at {PURCHASE_ASSUMPTIONS.paintSquareFeetPerLitrePerCoat} sqft a litre, {PURCHASE_ASSUMPTIONS.wireMetresPerLightPoint} m of wire a light point.
      </p>

      {sections.map((section) => (
        <section key={section.key}>
          <h2 className="mb-1 text-sm font-extrabold">
            <span className="text-violet-700">{section.letter}.</span> {section.title}
          </h2>
          <table className="w-full border-collapse text-[11px]">
            <thead>
              <tr className="text-left text-[10px] uppercase text-slate-500">
                <th className="py-1 pr-1">No.</th>
                <th className="py-1">Material and specification</th>
                <th className="py-1">Brand</th>
                <th className="py-1 text-right">Qty</th>
              </tr>
            </thead>
            <tbody>
              {section.lines.map((line) => (
                <tr key={line.itemNo} className="break-inside-avoid border-t border-slate-100 align-top">
                  <td className="py-1 pr-1 font-mono text-[10px] text-slate-500">{line.itemNo}</td>
                  <td className="py-1">
                    <span className="font-semibold">{line.description}</span>
                    {line.detail && <span className="block text-[10px] text-slate-600">{line.detail}</span>}
                    {line.working && <span className="block text-[10px] text-slate-500">{line.working}</span>}
                    {line.tile && (
                      <span className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px] text-slate-600 print:hidden">
                        {line.tile.kind === "slab" ? "Slab size" : "Tile size"} (ft)
                        <input
                          type="number"
                          min={0}
                          // step={0.25}
                          step={0.5}   // was 0.25
                          aria-label="Width in feet"
                          value={millimetresToFeet(line.tile.size.width)}
                          onChange={(changeEvent) => setTileSide(line.tile!, "width", Number(changeEvent.target.value) || 0)}
                          className="w-14 rounded border border-slate-300 px-1 py-0.5"
                        />
                        ×
                        <input
                          type="number"
                          min={0}
                          // step={0.25}
                            step={0.5}   // was 0.25 — must match millimetresToFeet's 0.5 rounding grid

                          aria-label="Height in feet"
                          value={millimetresToFeet(line.tile.size.height)}
                          onChange={(changeEvent) => setTileSide(line.tile!, "height", Number(changeEvent.target.value) || 0)}
                          className="w-14 rounded border border-slate-300 px-1 py-0.5"
                        />
                        {/* Pieces in a box: tiles and planks only (slabs are not boxed). */}
                        {line.tile.kind === "tile" && (
                          <label className="inline-flex items-center gap-1">
                            {line.tile.pieceWord} a box
                            <input
                              type="number"
                              min={1}
                              value={line.tile.size.piecesPerBox}
                              onChange={(changeEvent) => setTileSize(line.tile!.groupKey, { ...line.tile!.size, piecesPerBox: Math.max(1, Math.round(Number(changeEvent.target.value) || 1)) })}
                              className="w-12 rounded border border-slate-300 px-1 py-0.5"
                            />
                          </label>
                        )}
                      </span>
                    )}
                    {line.skirting && (
                      <label className="mt-0.5 flex items-center gap-1 text-[10px] text-slate-600 print:hidden">
                        Skirting height (inches)
                        <input
                          type="number"
                          min={1}
                          step={0.5}
                          value={overrides.skirtingInches[line.skirting.groupKey] ?? PURCHASE_ASSUMPTIONS.skirtingHeightInches}
                          onChange={(changeEvent) => setSkirtingHeight(line.skirting!.groupKey, Math.max(0.5, Number(changeEvent.target.value) || PURCHASE_ASSUMPTIONS.skirtingHeightInches))}
                          className="w-14 rounded border border-slate-300 px-1 py-0.5"
                        />
                      </label>
                    )}
                    {line.wallpaper && (
                      <label className="mt-0.5 inline-flex items-center gap-1 text-[10px] text-slate-600 print:hidden">
                        sqft a roll
                        <input
                          type="number"
                          min={1}
                          value={overrides.rolls[line.wallpaper.groupKey] ?? PURCHASE_ASSUMPTIONS.wallpaperRollSquareFeet}
                          onChange={(changeEvent) => setRollSize(line.wallpaper!.groupKey, Math.max(1, Number(changeEvent.target.value) || PURCHASE_ASSUMPTIONS.wallpaperRollSquareFeet))}
                          className="w-14 rounded border border-slate-300 px-1 py-0.5"
                        />
                      </label>
                    )}
                  </td>
                  <td className="py-1 pr-2">{line.brand || <span className="text-slate-400">—</span>}</td>
                  {/* <td className="whitespace-nowrap py-1 text-right font-semibold tabular-nums">{formatQty(line)}</td> */}
                  <td className="whitespace-nowrap py-1 text-right align-top tabular-nums">
                    <span className="font-semibold">{formatQty(line)}</span>
                    {(line.alsoAs ?? []).map((text) => <span key={text} className="block text-[10px] text-slate-500">{text}</span>)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ))}
    </article>
  );
};


