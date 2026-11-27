

//  md sir version

/**
 * Factory cut list: every board panel of every modular unit, the sheets each board needs, edge banding,
 * shutters for the finish vendor, and hardware. Pure TypeScript.
 *
 * Construction assumed (common Indian modular practice; your factory may differ, so the sizes are in one place):
 * 18 mm carcass with sides running full height, top and bottom between the sides, 8 mm back panel in a groove,
 * 18 mm shutters with a 3 mm gap, 100 mm plinth, drawer boxes 120 mm high, sheets 2440 × 1220 mm.
 */
/*
 * NOW (instruction 6):
 * - Board thickness = the thickness of the plywood chosen for the furniture (carcass board, back panel).
 *   Only when the chosen plywood has no thickness: 16 mm carcass, 12 mm back panel.
 * - Back panel: every closed cabinet (wardrobe, TV unit, kitchen units, shoe rack, bookshelf, crockery, pooja…),
 *   not beds, tables, benches, open wall shelves or mirrors. Cut from the back panel plywood chosen
 *   (plywood brands only); drawer bottoms are cut from the same board.
 * - Sheets are worked out for EACH FURNITURE on its own (its panels nested on whole 8 × 4 ft sheets, wastage
 *   included), and the house total is the sum. These sheet counts are the ones the quote, the material panel,
 *   the BOQ, the project cost and the internal quote use (studioPricing.ts reads unitBoardSheets()).
 */

import { ACCESSORY_LABELS, FURNITURE_CATALOG } from "../catalog/furnitureCatalog";
import { CARCASS_BOARDS, isShutterFinishKind, SHUTTER_FINISHES } from "../catalog/furnitureFinishCatalog";
import type { EditorFurniture, EditorRoom } from "../editor/editorModel";
import type { FurnitureMaterials, MaterialSelection } from "../types/studio.types";

// export const CARCASS_THICKNESS = 18;
// export const BACK_THICKNESS = 8;
/** Used only when the chosen plywood has no thickness. */
export const CARCASS_THICKNESS = 16;
export const BACK_THICKNESS = 12;
/** One 8 × 4 ft sheet. */
export const SHEET_AREA_SQUARE_FEET = 32;

export const SHUTTER_GAP = 3;
export const SHEET_LENGTH = 2440;
export const SHEET_WIDTH = 1220;
export const SAW_KERF = 4;
export const SHEET_TRIM = 10;
const DRAWER_BOX_HEIGHT = 120;
const PLINTH_HEIGHT = 100;
const SHUTTER_WIDTH = 450;



//////////////////////////////CHANGES STARTED////////////////////////////
/** Swing (jhoola) parts, mm: seat frame rail height, arm height above the seat, arm top width. */
export const SWING_FRAME_HEIGHT = 100;
export const SWING_ARM_HEIGHT = 250;
export const SWING_ARM_TOP_WIDTH = 80;
///////////////////////////////CHAGNES ENDED////////////////////////////////////


export interface CutPanel {
  roomName: string;
  unitCode: string;
  unitName: string;
  partName: string;
  /** Along the grain / the longer side, mm. */
  length: number;
  width: number;
  thickness: number;
  quantity: number;
  /** Board to cut from, e.g. "BWP plywood, white liner 18 mm". */
  materialName: string;
  /** Edges to band on the long and the short sides (0, 1 or 2 each). */
  bandedLongEdges: number;
  bandedShortEdges: number;
  /** Veneer and wood finishes keep their grain; such panels are never turned when nesting. */
  hasGrain: boolean;
  /** Which board it is cut from: the carcass plywood (also in-house shutters) or the back panel plywood. */
  boardRole?: BoardRole;
  /** Rate Configuration item of that board (null when no brand is chosen yet). */
  rateConfigurationItemId?: string | null;
}

export interface ShutterOrderLine {
  roomName: string;
  unitCode: string;
  finishName: string;
  colour: string;
  brandName: string;
  height: number;
  width: number;
  quantity: number;
  kind: "shutter" | "drawerFront" | "glassShutter";
  finishKind: string;
  /** In-house shutters are cut from board here (and counted in the sheets); the rest go on the vendor order. */
  madeBy: "inHouse" | "vendor";
}

/** Finishes your own factory makes, unless Studio settings say otherwise (laminate pressing and veneer are common in-house). */
export const DEFAULT_IN_HOUSE_SHUTTER_FINISHES = ["laminateMatt", "laminateGloss", "woodVeneer", "fluted"];

export interface HardwareLine {
  itemName: string;
  quantity: number;
  unitName: string;
  usedIn: string[];
}

// const boardName = (room: EditorRoom): string => {
//   const board = CARCASS_BOARDS.find((candidate) => candidate.materialType === room.furnitureMaterials.carcassBoard.materialType) ?? CARCASS_BOARDS[0];
//   return board.displayName;
// };
export type BoardRole = "carcass" | "backPanel";

/** The furniture's own materials: a role chosen on the furniture (with a rate item) wins over the room's. */
export const furnitureMaterialsOf = (item: EditorFurniture, room: EditorRoom): FurnitureMaterials => {
  const overrides = item.materialOverrides;
  if (!overrides) return room.furnitureMaterials;
  const merged = { ...room.furnitureMaterials };
  for (const role of Object.keys(merged) as (keyof FurnitureMaterials)[]) {
    if (overrides[role]?.rateConfigurationItemId) merged[role] = overrides[role];
  }
  return merged;
};

const thicknessOf = (selection: MaterialSelection | undefined, fallback: number): number => {
  const thickness = Number(selection?.thickness);
  return Number.isFinite(thickness) && thickness > 0 ? thickness : fallback;
};

/** Carcass board thickness: the chosen plywood's, else 16 mm. */
export const carcassThicknessOf = (item: EditorFurniture, room: EditorRoom): number => thicknessOf(furnitureMaterialsOf(item, room).carcassBoard, CARCASS_THICKNESS);
/** Back panel thickness: the chosen back panel plywood's, else 12 mm. */
export const backPanelThicknessOf = (item: EditorFurniture, room: EditorRoom): number => thicknessOf(furnitureMaterialsOf(item, room).backPanel, BACK_THICKNESS);

/** "Century Club Prime BWP 710 · 16 mm": the chosen brand, else the room's board type (carcass) or "Back panel plywood". */
const boardLabel = (selection: MaterialSelection | undefined, fallbackName: string, thickness: number): string => {
  const name = selection?.rateConfigurationItemId && selection.rateConfigurationItemName ? selection.rateConfigurationItemName : fallbackName;
  return new RegExp(`\\b${thickness}\\s*(mm)?\\s*$`).test(name) ? `${name}${/mm\s*$/.test(name) ? "" : " mm"}` : `${name} ${thickness} mm`;
};

const roomBoardName = (room: EditorRoom): string => {
  const board = CARCASS_BOARDS.find((candidate) => candidate.materialType === room.furnitureMaterials.carcassBoard.materialType) ?? CARCASS_BOARDS[0];
  return board.displayName;
};

/** Board name, thickness and rate item of the carcass and the back panel of one furniture. */
export const boardsOfFurniture = (item: EditorFurniture, room: EditorRoom) => {
  const materials = furnitureMaterialsOf(item, room);
  const carcassThickness = carcassThicknessOf(item, room);
  const backThickness = backPanelThicknessOf(item, room);
  const carcassName = boardLabel(materials.carcassBoard, roomBoardName(room), carcassThickness);
  const backName = boardLabel(materials.backPanel, "Back panel plywood", backThickness);
  return {
    carcass: { name: carcassName, thickness: carcassThickness, rateConfigurationItemId: materials.carcassBoard?.rateConfigurationItemId ?? null },
    // Same plywood chosen for both: the back panel is still listed (and nested) on its own.
    backPanel: { name: backName === carcassName ? `${backName} (back panel)` : backName, thickness: backThickness, rateConfigurationItemId: materials.backPanel?.rateConfigurationItemId ?? null },
  };
};

/** Units that get a back panel: closed cabinets. Beds, tables, benches, open wall shelves and mirrors do not. */
export const hasBackPanel = (furnitureType: string): boolean => {
  const build = FURNITURE_CATALOG[furnitureType]?.build ?? "storage";

  //////////////////////////////CHANGES STARTED////////////////////////////
  // return build !== "bed" && build !== "table" && build !== "bench" && build !== "mirror" && build !== "openShelf";
  // A swing has no back panel either.
  return build !== "bed" && build !== "table" && build !== "bench" && build !== "mirror" && build !== "openShelf" && build !== "swing";
  ///////////////////////////////CHAGNES ENDED////////////////////////////////////
};
const panel = (base: Omit<CutPanel, "length" | "width">, firstSide: number, secondSide: number): CutPanel => {
  const length = Math.round(Math.max(firstSide, secondSide));
  const width = Math.round(Math.min(firstSide, secondSide));
  return { ...base, length, width };
};

/** Every board panel of one unit. Shutters and drawer fronts are in the shutter order, not here. */
export const panelsOfUnit = (item: EditorFurniture, room: EditorRoom): CutPanel[] => {
  const entry = FURNITURE_CATALOG[item.furnitureType];
  const build = entry?.build ?? "storage";
  if (build === "mirror") return [];
  const unitName = entry?.displayName ?? item.furnitureType;
  // const carcass = `${boardName(room)} ${CARCASS_THICKNESS} mm`;
  // const back = `Back panel ${BACK_THICKNESS} mm`;
  // const T = CARCASS_THICKNESS;
  // Thickness and name of the plywood chosen for this furniture (16 mm / 12 mm only when it has none).
  const boards = boardsOfFurniture(item, room);
  const carcass = boards.carcass.name;
  const back = boards.backPanel.name;
  const T = boards.carcass.thickness;
  const BACK = boards.backPanel.thickness;
  const common = { roomName: room.name, unitCode: item.code || "U", unitName, hasGrain: false };
  const { width: W, height: H, depth: D } = item;
  const innerWidth = W - 2 * T;
  const panels: CutPanel[] = [];
  const add = (partName: string, firstSide: number, secondSide: number, quantity: number, materialName: string, thickness: number, bandedLongEdges: number, bandedShortEdges: number) => {
    const boardRole: BoardRole = materialName === back ? "backPanel" : "carcass";
    const rateConfigurationItemId = boardRole === "backPanel" ? boards.backPanel.rateConfigurationItemId : boards.carcass.rateConfigurationItemId;
    if (quantity > 0 && firstSide > 0 && secondSide > 0) panels.push(panel({ ...common, partName, quantity, materialName, thickness, bandedLongEdges, bandedShortEdges, boardRole, rateConfigurationItemId }, firstSide, secondSide));
  };

  if (build === "bed") {
    add("Platform top", W, D, 1, carcass, T, 2, 2);
    add("Side rail", D, H, 2, carcass, T, 1, 0);
    add("End rail", innerWidth, H, 2, carcass, T, 1, 0);
    add("Centre support", D - 2 * T, H - T, Math.max(1, Math.round(W / 900) - 1), carcass, T, 0, 0);
    if (item.hasHydraulicLift) add("Storage base", innerWidth, D - 2 * T, 1, carcass, T, 0, 0);
    add("Headboard backing", W, item.headboardHeight || entry?.headboardHeight || 1000, 1, carcass, T, 1, 2);
    return panels;
  }
  if (build === "table" || build === "bench") {
    add("Top", W, D, 1, carcass, T, 2, 2);
    add("Leg panel", H - T, D, 2, carcass, T, 1, 0);
    add("Modesty panel", innerWidth, H / 2, 1, carcass, T, 1, 0);
    if (item.drawerCount > 0) {
      add("Drawer side", D - 50, DRAWER_BOX_HEIGHT, 2 * item.drawerCount, carcass, T, 1, 0);
      add("Drawer back", 400 - 2 * T, DRAWER_BOX_HEIGHT, item.drawerCount, carcass, T, 1, 0);
      add("Drawer bottom", 400 - 2 * T, D - 50, item.drawerCount, back, BACK, 0, 0);
    }
    return panels;
  }


   //////////////////////////////CHANGES STARTED////////////////////////////
  // Swing (jhoola): all panels from the carcass plywood, no back panel, no shutters.
  //   Seat frame  = front + back rails (W × 100) and side rails (D − 2T × 100), a cross rail every 600 mm
  //   Seat        = 2 layers W × D glued (36 mm with 18 mm ply), carries the load from the chains
  //   Backrest    = W × (H − 100 − 2T), with a W × 100 stiffener behind it
  //   Arms        = 2 side panels D × 250 and 2 arm tops D × 80
  if (build === "swing") {
    const seatHeight = 2 * T;
    const backrestHeight = H - SWING_FRAME_HEIGHT - seatHeight;
    add("Seat (2 layers, glued)", W, D, 2, carcass, T, 2, 2);
    add("Seat frame, front and back", W, SWING_FRAME_HEIGHT, 2, carcass, T, 1, 0);
    add("Seat frame, side", D - 2 * T, SWING_FRAME_HEIGHT, 2, carcass, T, 1, 0);
    add("Seat frame, cross rail", D - 2 * T, SWING_FRAME_HEIGHT, Math.max(0, Math.ceil(W / 600) - 1), carcass, T, 0, 0);
    add("Backrest", W, backrestHeight, 1, carcass, T, 1, 2);
    add("Backrest stiffener", W, SWING_FRAME_HEIGHT, 1, carcass, T, 0, 0);
    add("Armrest side", D, SWING_ARM_HEIGHT, 2, carcass, T, 1, 2);
    add("Armrest top", D, SWING_ARM_TOP_WIDTH, 2, carcass, T, 2, 2);
    return panels;
  }
  ///////////////////////////////CHAGNES ENDED////////////////////////////////////
  
  // Cabinets: storage, drawers, sink, TV unit, open shelf.
  add("Side", H, D, 2, carcass, T, 1, 0);
  add("Top and bottom", innerWidth, D, 2, carcass, T, 1, 0);
  const partitions = Math.max(0, Math.ceil(W / 900) - 1);
  add("Divider", H - 2 * T, D - 20, partitions, carcass, T, 1, 0);
  const bays = partitions + 1;
  const bayWidth = (innerWidth - partitions * T) / bays;
  add("Shelf", bayWidth, D - 20, item.shelfCount * bays, carcass, T, 1, 0);
  // if (build !== "openShelf") add("Back", W - 4, H - 4, 1, back, BACK_THICKNESS, 0, 0);
  if (hasBackPanel(item.furnitureType)) add("Back panel", W - 4, H - 4, 1, back, BACK, 0, 0);
  if (entry?.hasPlinth && item.heightFromFloor > 0) add("Plinth", W, PLINTH_HEIGHT, 1, carcass, T, 1, 0);
  if (build === "drawers") {
    const drawers = Math.max(1, item.drawerCount);
    add("Drawer side", D - 50, DRAWER_BOX_HEIGHT, 2 * drawers, carcass, T, 1, 0);
    add("Drawer front and back (inner)", bayWidth - 26 - 2 * T, DRAWER_BOX_HEIGHT, 2 * drawers, carcass, T, 1, 0);
    add("Drawer bottom", bayWidth - 26, D - 50, drawers, back, BACK, 0, 0);
  }
  return panels;
};

/** Shutters and drawer fronts of a unit, marked in-house or vendor by finish (glass profile shutters always come from a vendor). */
export const shuttersOfUnit = (item: EditorFurniture, room: EditorRoom, inHouseFinishes: string[] = DEFAULT_IN_HOUSE_SHUTTER_FINISHES): ShutterOrderLine[] => {
  const entry = FURNITURE_CATALOG[item.furnitureType];
  const build = entry?.build ?? "storage";
  if (!entry || entry.shutterOptions.length === 0 || item.shutterType === "open" || build === "mirror" || build === "bed" || build === "table" || build === "bench") return [];
  const selection = item.shutterFinishOverride ?? room.furnitureMaterials.shutterFinish;
  const finishKind = isShutterFinishKind(selection.materialType) ? selection.materialType : room.roomKind === "kitchen" ? "acrylic" : "laminateMatt";
  const madeBy: ShutterOrderLine["madeBy"] = item.shutterType !== "glass" && inHouseFinishes.includes(finishKind) ? "inHouse" : "vendor";
  const base = { roomName: room.name, unitCode: item.code || "U", finishName: SHUTTER_FINISHES[finishKind].displayName, colour: selection.colour, brandName: selection.productName  ?? "", finishKind, madeBy };
  if (build === "drawers") {
    const drawers = Math.max(1, item.drawerCount);
    return [{ ...base, kind: "drawerFront", height: Math.round(item.height / drawers - SHUTTER_GAP), width: Math.round(item.width - SHUTTER_GAP), quantity: drawers }];
  }
  const count = Math.max(1, Math.round(item.width / SHUTTER_WIDTH));
  return [{ ...base, kind: item.shutterType === "glass" ? "glassShutter" : "shutter", finishName: item.shutterType === "glass" ? "Aluminium profile with glass" : base.finishName, height: Math.round(item.height - SHUTTER_GAP), width: Math.round(item.width / count - SHUTTER_GAP), quantity: count }];
};

/**
 * A panel bigger than a sheet (a queen bed's platform is 1500 mm wide; a sheet is 1220) is cut in equal parts
 * and joined on a batten. Each part is listed, so the sheet count is real.
 */
export const splitOversizePanel = (cutPanel: CutPanel): CutPanel[] => {
  const usableLength = SHEET_LENGTH - 2 * SHEET_TRIM;
  const usableWidth = SHEET_WIDTH - 2 * SHEET_TRIM;
  const lengthParts = Math.ceil(cutPanel.length / usableLength);
  const widthParts = Math.ceil(cutPanel.width / usableWidth);
  if (lengthParts === 1 && widthParts === 1) return [cutPanel];
  const parts = lengthParts * widthParts;
  return [panel({ ...cutPanel, partName: `${cutPanel.partName} (${parts} parts, joined)`, quantity: cutPanel.quantity * parts }, Math.round(cutPanel.length / lengthParts), Math.round(cutPanel.width / widthParts))];
};

/* ------------------------------------------------------------------ */
/* Sheet nesting                                                       */
/* ------------------------------------------------------------------ */

export interface PlacedPiece {
  label: string;
  x: number;
  y: number;
  length: number;
  width: number;
}

export interface SheetLayout {
  pieces: PlacedPiece[];
  usedArea: number;
}

export interface BoardRequirement {
  materialName: string;
  thickness: number;
  sheets: SheetLayout[];
  /** Sheets to buy: Σ each furniture's sheets (a quantity typed by hand counts as typed). Use this, not sheets.length. */
  sheetCount: number;
  panelCount: number;
  /** Share of the sheets' area that becomes panels. */
  yield: number;
  edgeBandingMetres: number;
}

/**
 * Guillotine shelf packing: pieces from biggest to smallest, laid in strips across each 2440 × 1220 sheet,
 * turned when that fits better (unless the panel has grain). Simple and close to what panel saws cut; a CNC
 * optimiser usually saves a little more, so treat the sheet count as an upper estimate.
 */
export const nestPanels = (panels: CutPanel[]): SheetLayout[] => {
  const usableLength = SHEET_LENGTH - 2 * SHEET_TRIM;
  const usableWidth = SHEET_WIDTH - 2 * SHEET_TRIM;
  const pieces = panels
    .flatMap((cutPanel) => Array.from({ length: cutPanel.quantity }, () => cutPanel))
    .map((cutPanel) => {
      // Lay each piece with its long side along the sheet unless it cannot fit that way.
      const fitsLong = cutPanel.length <= usableLength && cutPanel.width <= usableWidth;
      return { label: `${cutPanel.unitCode} ${cutPanel.partName}`, length: fitsLong ? cutPanel.length : Math.min(cutPanel.length, usableLength), width: fitsLong ? cutPanel.width : Math.min(cutPanel.width, usableWidth), canTurn: !cutPanel.hasGrain };
    })
    .sort((first, second) => second.width - first.width || second.length - first.length);
  const sheets: { strips: { y: number; height: number; usedLength: number }[]; pieces: PlacedPiece[]; usedArea: number }[] = [];
  for (const piece of pieces) {
    let isPlaced = false;
    for (const sheet of sheets) {
      for (const strip of sheet.strips) {
        const options = [
          { length: piece.length, width: piece.width },
          ...(piece.canTurn && piece.width <= usableLength ? [{ length: piece.width, width: piece.length }] : []),
        ].filter((option) => option.width <= strip.height && strip.usedLength + option.length <= usableLength);
        if (options.length > 0) {
          const option = options.sort((first, second) => second.width - first.width)[0];
          sheet.pieces.push({ label: piece.label, x: SHEET_TRIM + strip.usedLength, y: SHEET_TRIM + strip.y, length: option.length, width: option.width });
          strip.usedLength += option.length + SAW_KERF;
          sheet.usedArea += option.length * option.width;
          isPlaced = true;
          break;
        }
      }
      if (isPlaced) break;
      const usedHeight = sheet.strips.reduce((total, strip) => total + strip.height + SAW_KERF, 0);
      if (usedHeight + piece.width <= usableWidth) {
        sheet.strips.push({ y: usedHeight, height: piece.width, usedLength: piece.length + SAW_KERF });
        sheet.pieces.push({ label: piece.label, x: SHEET_TRIM, y: SHEET_TRIM + usedHeight, length: piece.length, width: piece.width });
        sheet.usedArea += piece.length * piece.width;
        isPlaced = true;
        break;
      }
    }
    if (!isPlaced) sheets.push({ strips: [{ y: 0, height: piece.width, usedLength: piece.length + SAW_KERF }], pieces: [{ label: piece.label, x: SHEET_TRIM, y: SHEET_TRIM, length: piece.length, width: piece.width }], usedArea: piece.length * piece.width });
  }
  return sheets.map((sheet) => ({ pieces: sheet.pieces, usedArea: sheet.usedArea }));
};

/* ------------------------------------------------------------------ */
/* Sheets of one furniture                                             */
/* ------------------------------------------------------------------ */

/** Every board panel cut for one furniture: carcass and back panel, plus in-house shutters (cut from the carcass board). */
export const boardPanelsOfUnit = (item: EditorFurniture, room: EditorRoom, inHouseFinishes: string[] = DEFAULT_IN_HOUSE_SHUTTER_FINISHES): CutPanel[] => {
  if (item.pricingMethod === "rateConfigurationItem") return [];
  const panels = panelsOfUnit(item, room).flatMap(splitOversizePanel);
  const boards = boardsOfFurniture(item, room);
  for (const line of shuttersOfUnit(item, room, inHouseFinishes).filter((candidate) => candidate.madeBy === "inHouse")) {
    panels.push(...splitOversizePanel(panel({
      roomName: room.name, unitCode: item.code || "U", unitName: FURNITURE_CATALOG[item.furnitureType]?.displayName ?? item.furnitureType,
      partName: line.kind === "drawerFront" ? `Drawer front (${line.finishName})` : `Shutter (${line.finishName})`, quantity: line.quantity,
      thickness: boards.carcass.thickness, materialName: boards.carcass.name, bandedLongEdges: 2, bandedShortEdges: 2,
      hasGrain: line.finishKind === "woodVeneer" || line.finishKind === "fluted", boardRole: "carcass", rateConfigurationItemId: boards.carcass.rateConfigurationItemId,
    }, line.height, line.width)));
  }
  return panels;
};

/** The whole sheets one furniture needs of one board (its panels nested on 8 × 4 ft sheets, wastage included). */
export interface UnitBoardSheets {
  itemKey: string;
  roomName: string;
  unitCode: string;
  unitName: string;
  boardRole: BoardRole;
  materialName: string;
  thickness: number;
  rateConfigurationItemId: string | null;
  sheets: SheetLayout[];
  sheetCount: number;
  /** Sheets the nesting needs (sheetCount differs only when a quantity was typed by hand in the Materials panel). */
  calculatedSheetCount: number;
  isTyped: boolean;
  /** sheetCount × 32: what is bought and priced. */
  sheetSquareFeet: number;
  /** Area of the panels only (the rest is wastage). */
  panelSquareFeet: number;
  panelCount: number;
  edgeBandingMetres: number;
}

const SQUARE_MILLIMETRES_PER_SQUARE_FOOT = 92903.04;

/** Carcass and back panel sheets of one furniture. Empty for catalogue products and mirrors. */
// export const unitBoardSheets = (item: EditorFurniture, room: EditorRoom, inHouseFinishes: string[] = DEFAULT_IN_HOUSE_SHUTTER_FINISHES): UnitBoardSheets[] => {
// One place for the sheet count of every document: the nesting, or the number typed by hand in the Materials panel
// (plywood = carcassBoard, back panel = backPanel). Pricing, BOQ, project cost, quote and Materials panel read it here.
export const unitBoardSheets = (item: EditorFurniture, room: EditorRoom, inHouseFinishes: string[] = DEFAULT_IN_HOUSE_SHUTTER_FINISHES): UnitBoardSheets[] => {
  const nested = nestedUnitBoardSheets(item, room, inHouseFinishes);
  /////////////////////////////CHANGES STARTED/////////////////////////////////////
  // Plywood or back panel typed by hand for a unit whose design has none: an extra board row with those sheets.
  if (item.pricingMethod !== "rateConfigurationItem") {
    const boards = boardsOfFurniture(item, room);
    for (const [role, materialKey] of [["carcass", "carcassBoard"], ["backPanel", "backPanel"]] as const) {
      const typed = item.materialQuantities?.[materialKey];
      if (typed == null || !(typed > 0) || nested.some((unit) => unit.boardRole === role)) continue;
      const board = role === "carcass" ? boards.carcass : boards.backPanel;
      nested.push({
        itemKey: item._id || item.clientKey, roomName: room.name, unitCode: item.code || "U", unitName: FURNITURE_CATALOG[item.furnitureType]?.displayName ?? item.furnitureType,
        boardRole: role, materialName: board.name, thickness: board.thickness, rateConfigurationItemId: board.rateConfigurationItemId ?? null,
        sheets: [], sheetCount: 0, calculatedSheetCount: 0, isTyped: false, sheetSquareFeet: 0, panelSquareFeet: 0, panelCount: 0, edgeBandingMetres: 0,
      });
    }
  }
  //////////////////////////////CHAGNES ENDED////////////////////////////////////////
  const typedOf = (role: BoardRole) => item.materialQuantities?.[role === "carcass" ? "carcassBoard" : "backPanel"];
  const usedRoles = new Set<BoardRole>();
  return nested.map((unit) => {
    const typed = typedOf(unit.boardRole);
    if (typed == null || !(typed >= 0) || usedRoles.has(unit.boardRole)) return unit;
    usedRoles.add(unit.boardRole);
    const sheetCount = Math.round(typed);
    return { ...unit, sheetCount, sheetSquareFeet: sheetCount * SHEET_AREA_SQUARE_FEET, isTyped: true };
  });
};

const nestedUnitBoardSheets = (item: EditorFurniture, room: EditorRoom, inHouseFinishes: string[] = DEFAULT_IN_HOUSE_SHUTTER_FINISHES): UnitBoardSheets[] => {
  const panels = boardPanelsOfUnit(item, room, inHouseFinishes);
  const byBoard = new Map<string, CutPanel[]>();
  for (const cutPanel of panels) byBoard.set(`${cutPanel.boardRole ?? "carcass"}|${cutPanel.materialName}`, [...(byBoard.get(`${cutPanel.boardRole ?? "carcass"}|${cutPanel.materialName}`) ?? []), cutPanel]);
  return [...byBoard.values()].map((boardPanels) => {
    const sheets = nestPanels(boardPanels);
    const panelArea = boardPanels.reduce((total, cutPanel) => total + cutPanel.quantity * cutPanel.length * cutPanel.width, 0);
    return {
      itemKey: item._id || item.clientKey,
      roomName: room.name,
      unitCode: item.code || "U",
      unitName: FURNITURE_CATALOG[item.furnitureType]?.displayName ?? item.furnitureType,
      boardRole: boardPanels[0].boardRole ?? "carcass",
      materialName: boardPanels[0].materialName,
      thickness: boardPanels[0].thickness,
      rateConfigurationItemId: boardPanels[0].rateConfigurationItemId ?? null,
      sheets,
      sheetCount: sheets.length,
      calculatedSheetCount: sheets.length,
      isTyped: false,
      sheetSquareFeet: sheets.length * SHEET_AREA_SQUARE_FEET,
      panelSquareFeet: Math.round((panelArea / SQUARE_MILLIMETRES_PER_SQUARE_FOOT) * 100) / 100,
      panelCount: boardPanels.reduce((total, cutPanel) => total + cutPanel.quantity, 0),
      edgeBandingMetres: Math.round(edgeBandingMetres(boardPanels) * 10) / 10,
    };
  });
};

/* ------------------------------------------------------------------ */
/* Whole studio                                                        */
/* ------------------------------------------------------------------ */

export interface CutList {
  panels: CutPanel[];
  boards: BoardRequirement[];
  shutters: ShutterOrderLine[];
  hardware: HardwareLine[];
  totalSheets: number;
  /** Sheets of each furniture and board (the boards above are these added up). */
  units: UnitBoardSheets[];
}

// A function (not a const) so the per-furniture sheets above can use it.
function edgeBandingMetres(panels: CutPanel[]): number {
  return panels.reduce((total, cutPanel) => total + cutPanel.quantity * (cutPanel.bandedLongEdges * cutPanel.length + cutPanel.bandedShortEdges * cutPanel.width), 0) / 1000;
}
// const edgeBandingMetres = (panels: CutPanel[]): number => panels.reduce((total, cutPanel) => total + cutPanel.quantity * (cutPanel.bandedLongEdges * cutPanel.length + cutPanel.bandedShortEdges * cutPanel.width), 0) / 1000;
// 
export const buildCutList = (rooms: EditorRoom[], inHouseFinishes: string[] = DEFAULT_IN_HOUSE_SHUTTER_FINISHES): CutList => {
  const panels: CutPanel[] = [];
  const shutters: ShutterOrderLine[] = [];
  const hardware = new Map<string, HardwareLine>();
  const addHardware = (itemName: string, quantity: number, unitName: string, usedIn: string) => {
    if (quantity <= 0) return;
    const line = hardware.get(itemName) ?? { itemName, quantity: 0, unitName, usedIn: [] };
    line.quantity += quantity;
    if (!line.usedIn.includes(usedIn)) line.usedIn.push(usedIn);
    hardware.set(itemName, line);
  };
  const units: UnitBoardSheets[] = [];
  for (const room of rooms) {
    for (const item of room.furniture) {
      if (item.pricingMethod === "rateConfigurationItem") continue;
      // panels.push(...panelsOfUnit(item, room).flatMap(splitOversizePanel));
      // Panels (carcass, back panel, in-house shutters) and the sheets of this furniture on its own.
      panels.push(...boardPanelsOfUnit(item, room, inHouseFinishes));
      units.push(...unitBoardSheets(item, room, inHouseFinishes));
      const unitShutters = shuttersOfUnit(item, room, inHouseFinishes);
      shutters.push(...unitShutters);
      // (in-house shutters are now cut in boardPanelsOfUnit above, from the furniture's own carcass board and thickness)
      // In-house shutters are cut from 18 mm board with all four edges banded, like any other panel.
      // for (const line of unitShutters.filter((candidate) => candidate.madeBy === "inHouse")) {
      // panels.push(...splitOversizePanel(panel({ roomName: room.name, unitCode: item.code || "U", unitName: FURNITURE_CATALOG[item.furnitureType]?.displayName ?? item.furnitureType, partName: line.kind === "drawerFront" ? `Drawer front (${line.finishName})` : `Shutter (${line.finishName})`, quantity: line.quantity, thickness: CARCASS_THICKNESS, materialName: `${boardName(room)} ${CARCASS_THICKNESS} mm`, bandedLongEdges: 2, bandedShortEdges: 2, hasGrain: line.finishKind === "woodVeneer" || line.finishKind === "fluted" }, line.height, line.width)));
      // }
      const where = `${room.name} ${item.code}`;
      const doorShutters = unitShutters.filter((line) => line.kind !== "drawerFront").reduce((total, line) => total + line.quantity, 0);
      const drawerFronts = unitShutters.filter((line) => line.kind === "drawerFront").reduce((total, line) => total + line.quantity, 0);
      const hingesEach = item.height > 1500 ? 4 : item.height > 900 ? 3 : 2;
      /////////////////////////////CHANGES STARTED/////////////////////////////////////
      // addHardware("Soft-close hinge", doorShutters * hingesEach, "no.", where);
      // addHardware("Soft-close drawer channel", drawerFronts + (FURNITURE_CATALOG[item.furnitureType]?.build === "table" ? item.drawerCount : 0), "pair", where);
      // const handleStyle = room.furnitureMaterials.handle.materialType || "barHandle";
      // if (handleStyle === "gProfile") addHardware("G-profile handle", Math.round((item.width / 1000) * 100) / 100 * Math.max(1, drawerFronts), "m", where);
      // else if (handleStyle !== "handleless") addHardware(handleStyle === "knob" ? "Knob" : "Bar handle", doorShutters + drawerFronts, "no.", where);
      // // if (item.hasHangingRod) addHardware("Wardrobe rod", Math.round(item.width) / 1000, "m", where);
      // if (item.hasHangingRod) addHardware("Wardrobe rod", 1, "no.", where);
      // A quantity typed by hand in the Materials panel wins (also when the design has none, e.g. hinges on a bed),
      // so the BOQ orders what the quote charges.
      const typed = item.materialQuantities ?? {};
      const withTyped = (role: "hinge" | "drawerChannel" | "handle" | "hangingRod", calculated: number) => (typed[role] != null && typed[role]! >= 0 ? typed[role]! : calculated);
      const whereOf = (role: "hinge" | "drawerChannel" | "handle" | "hangingRod") => (typed[role] != null ? `${where} (typed by hand)` : where);
      addHardware("Soft-close hinge", withTyped("hinge", doorShutters * hingesEach), "no.", whereOf("hinge"));
      addHardware("Soft-close drawer channel", withTyped("drawerChannel", drawerFronts + (FURNITURE_CATALOG[item.furnitureType]?.build === "table" ? item.drawerCount : 0)), "pair", whereOf("drawerChannel"));
      const handleStyle = room.furnitureMaterials.handle.materialType || "barHandle";
      if (typed.handle != null) addHardware("Handle (typed by hand)", typed.handle, "no.", where);
      else if (handleStyle === "gProfile") addHardware("G-profile handle", Math.round((item.width / 1000) * 100) / 100 * Math.max(1, drawerFronts), "m", where);
      else if (handleStyle !== "handleless") addHardware(handleStyle === "knob" ? "Knob" : "Bar handle", doorShutters + drawerFronts, "no.", where);
      if (typed.hangingRod != null) addHardware("Wardrobe rod (typed by hand)", Math.round(typed.hangingRod * 0.3048 * 100) / 100, "m", where);
      else if (item.hasHangingRod) addHardware("Wardrobe rod", 1, "no.", where);
      //////////////////////////////CHAGNES ENDED////////////////////////////////////////
      for (const accessory of item.accessories) addHardware(accessory.label || ACCESSORY_LABELS[accessory.accessoryType] || accessory.accessoryType, Math.max(1, accessory.quantity || 1), "no.", where);
    }
  }
  // Before: all furniture nested together per board (fewer sheets, but the furniture-wise counts did not add up).
  // Now: each furniture's own sheets, added up per board, so every document shows the same sheet counts.
  const byBoard = new Map<string, UnitBoardSheets[]>();
  for (const unit of units) byBoard.set(unit.materialName, [...(byBoard.get(unit.materialName) ?? []), unit]);
  const boards = [...byBoard.entries()].map(([materialName, boardUnits]): BoardRequirement => {
    const sheets = boardUnits.flatMap((unit) => unit.sheets.map((sheet) => ({ ...sheet, pieces: sheet.pieces })));
    const usedArea = sheets.reduce((total, sheet) => total + sheet.usedArea, 0);
    return {
      materialName,
      thickness: boardUnits[0].thickness,
      sheets,
      sheetCount: boardUnits.reduce((total, unit) => total + unit.sheetCount, 0),
      panelCount: boardUnits.reduce((total, unit) => total + unit.panelCount, 0),
      yield: sheets.length > 0 ? usedArea / (sheets.length * SHEET_LENGTH * SHEET_WIDTH) : 0,
      edgeBandingMetres: Math.round(boardUnits.reduce((total, unit) => total + unit.edgeBandingMetres, 0) * 10) / 10,
    };
  });
  return {
    panels,
    boards,
    shutters,
    hardware: [...hardware.values()].map((line) => ({ ...line, quantity: Math.round(line.quantity * 100) / 100 })),
    // totalSheets: boards.reduce((total, board) => total + board.sheets.length, 0),
    totalSheets: boards.reduce((total, board) => total + board.sheetCount, 0),
    units,
  };
};

const csvCell = (value: string | number): string => {
  const text = String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

/** The panel list as CSV for the panel saw or CNC software. */
export const cutListToCsv = (cutList: CutList): string =>
  [
    ["Room", "Unit", "Part", "Length mm", "Width mm", "Thickness mm", "Qty", "Material", "Banded long edges", "Banded short edges"],
    ...cutList.panels.map((cutPanel) => [cutPanel.roomName, `${cutPanel.unitCode} ${cutPanel.unitName}`, cutPanel.partName, cutPanel.length, cutPanel.width, cutPanel.thickness, cutPanel.quantity, cutPanel.materialName, cutPanel.bandedLongEdges, cutPanel.bandedShortEdges]),
  ]
    .map((row) => row.map(csvCell).join(","))
    .join("\n");


    
    