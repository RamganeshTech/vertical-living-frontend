/**
 * Factory cut list: every board panel of every modular unit, the sheets each board needs, edge banding,
 * shutters for the finish vendor, and hardware. Pure TypeScript.
 *
 * Construction assumed (common Indian modular practice; your factory may differ, so the sizes are in one place):
 * 18 mm carcass with sides running full height, top and bottom between the sides, 8 mm back panel in a groove,
 * 18 mm shutters with a 3 mm gap, 100 mm plinth, drawer boxes 120 mm high, sheets 2440 × 1220 mm.
 */
import { ACCESSORY_LABELS, FURNITURE_CATALOG } from "../catalog/furnitureCatalog";
import { CARCASS_BOARDS, isShutterFinishKind, SHUTTER_FINISHES } from "../catalog/furnitureFinishCatalog";
import type { EditorFurniture, EditorRoom } from "../editor/editorModel";

export const CARCASS_THICKNESS = 18;
export const BACK_THICKNESS = 8;
export const SHUTTER_GAP = 3;
export const SHEET_LENGTH = 2440;
export const SHEET_WIDTH = 1220;
export const SAW_KERF = 4;
export const SHEET_TRIM = 10;
const DRAWER_BOX_HEIGHT = 120;
const PLINTH_HEIGHT = 100;
const SHUTTER_WIDTH = 450;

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

const boardName = (room: EditorRoom): string => {
  const board = CARCASS_BOARDS.find((candidate) => candidate.materialType === room.furnitureMaterials.carcassBoard.materialType) ?? CARCASS_BOARDS[0];
  return board.displayName;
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
  const carcass = `${boardName(room)} ${CARCASS_THICKNESS} mm`;
  const back = `Back panel ${BACK_THICKNESS} mm`;
  const common = { roomName: room.name, unitCode: item.code || "U", unitName, hasGrain: false };
  const T = CARCASS_THICKNESS;
  const { width: W, height: H, depth: D } = item;
  const innerWidth = W - 2 * T;
  const panels: CutPanel[] = [];
  const add = (partName: string, firstSide: number, secondSide: number, quantity: number, materialName: string, thickness: number, bandedLongEdges: number, bandedShortEdges: number) => {
    if (quantity > 0 && firstSide > 0 && secondSide > 0) panels.push(panel({ ...common, partName, quantity, materialName, thickness, bandedLongEdges, bandedShortEdges }, firstSide, secondSide));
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
      add("Drawer bottom", 400 - 2 * T, D - 50, item.drawerCount, back, BACK_THICKNESS, 0, 0);
    }
    return panels;
  }

  // Cabinets: storage, drawers, sink, TV unit, open shelf.
  add("Side", H, D, 2, carcass, T, 1, 0);
  add("Top and bottom", innerWidth, D, 2, carcass, T, 1, 0);
  const partitions = Math.max(0, Math.ceil(W / 900) - 1);
  add("Divider", H - 2 * T, D - 20, partitions, carcass, T, 1, 0);
  const bays = partitions + 1;
  const bayWidth = (innerWidth - partitions * T) / bays;
  add("Shelf", bayWidth, D - 20, item.shelfCount * bays, carcass, T, 1, 0);
  if (build !== "openShelf") add("Back", W - 4, H - 4, 1, back, BACK_THICKNESS, 0, 0);
  if (entry?.hasPlinth && item.heightFromFloor > 0) add("Plinth", W, PLINTH_HEIGHT, 1, carcass, T, 1, 0);
  if (build === "drawers") {
    const drawers = Math.max(1, item.drawerCount);
    add("Drawer side", D - 50, DRAWER_BOX_HEIGHT, 2 * drawers, carcass, T, 1, 0);
    add("Drawer front and back (inner)", bayWidth - 26 - 2 * T, DRAWER_BOX_HEIGHT, 2 * drawers, carcass, T, 1, 0);
    add("Drawer bottom", bayWidth - 26, D - 50, drawers, back, BACK_THICKNESS, 0, 0);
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
/* Whole studio                                                        */
/* ------------------------------------------------------------------ */

export interface CutList {
  panels: CutPanel[];
  boards: BoardRequirement[];
  shutters: ShutterOrderLine[];
  hardware: HardwareLine[];
  totalSheets: number;
}

const edgeBandingMetres = (panels: CutPanel[]): number => panels.reduce((total, cutPanel) => total + cutPanel.quantity * (cutPanel.bandedLongEdges * cutPanel.length + cutPanel.bandedShortEdges * cutPanel.width), 0) / 1000;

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
  for (const room of rooms) {
    for (const item of room.furniture) {
      if (item.pricingMethod === "rateConfigurationItem") continue;
      panels.push(...panelsOfUnit(item, room).flatMap(splitOversizePanel));
      const unitShutters = shuttersOfUnit(item, room, inHouseFinishes);
      shutters.push(...unitShutters);
      // In-house shutters are cut from 18 mm board with all four edges banded, like any other panel.
      for (const line of unitShutters.filter((candidate) => candidate.madeBy === "inHouse")) {
        panels.push(...splitOversizePanel(panel({ roomName: room.name, unitCode: item.code || "U", unitName: FURNITURE_CATALOG[item.furnitureType]?.displayName ?? item.furnitureType, partName: line.kind === "drawerFront" ? `Drawer front (${line.finishName})` : `Shutter (${line.finishName})`, quantity: line.quantity, thickness: CARCASS_THICKNESS, materialName: `${boardName(room)} ${CARCASS_THICKNESS} mm`, bandedLongEdges: 2, bandedShortEdges: 2, hasGrain: line.finishKind === "woodVeneer" || line.finishKind === "fluted" }, line.height, line.width)));
      }
      const where = `${room.name} ${item.code}`;
      const doorShutters = unitShutters.filter((line) => line.kind !== "drawerFront").reduce((total, line) => total + line.quantity, 0);
      const drawerFronts = unitShutters.filter((line) => line.kind === "drawerFront").reduce((total, line) => total + line.quantity, 0);
      const hingesEach = item.height > 1500 ? 4 : item.height > 900 ? 3 : 2;
      addHardware("Soft-close hinge", doorShutters * hingesEach, "no.", where);
      addHardware("Soft-close drawer channel", drawerFronts + (FURNITURE_CATALOG[item.furnitureType]?.build === "table" ? item.drawerCount : 0), "pair", where);
      const handleStyle = room.furnitureMaterials.handle.materialType || "barHandle";
      if (handleStyle === "gProfile") addHardware("G-profile handle", Math.round((item.width / 1000) * 100) / 100 * Math.max(1, drawerFronts), "m", where);
      else if (handleStyle !== "handleless") addHardware(handleStyle === "knob" ? "Knob" : "Bar handle", doorShutters + drawerFronts, "no.", where);
      if (item.hasHangingRod) addHardware("Wardrobe rod", Math.round(item.width) / 1000, "m", where);
      for (const accessory of item.accessories) addHardware(accessory.label || ACCESSORY_LABELS[accessory.accessoryType] || accessory.accessoryType, Math.max(1, accessory.quantity || 1), "no.", where);
    }
  }
  const byBoard = new Map<string, CutPanel[]>();
  for (const cutPanel of panels) byBoard.set(cutPanel.materialName, [...(byBoard.get(cutPanel.materialName) ?? []), cutPanel]);
  const boards = [...byBoard.entries()].map(([materialName, boardPanels]): BoardRequirement => {
    const sheets = nestPanels(boardPanels);
    const usedArea = sheets.reduce((total, sheet) => total + sheet.usedArea, 0);
    return {
      materialName,
      thickness: boardPanels[0].thickness,
      sheets,
      panelCount: boardPanels.reduce((total, cutPanel) => total + cutPanel.quantity, 0),
      yield: sheets.length > 0 ? usedArea / (sheets.length * SHEET_LENGTH * SHEET_WIDTH) : 0,
      edgeBandingMetres: Math.round(edgeBandingMetres(boardPanels) * 10) / 10,
    };
  });
  return {
    panels,
    boards,
    shutters,
    hardware: [...hardware.values()].map((line) => ({ ...line, quantity: Math.round(line.quantity * 100) / 100 })),
    totalSheets: boards.reduce((total, board) => total + board.sheets.length, 0),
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
