//  furnitureCatalog.ts
import type { ShutterType, WallRow } from "../types/studio.types";

/** Standard sizes of every modular furniture type, in mm. Stage 4 adds pricing and the 3D builders on top. */
export interface FurnitureCatalogEntry {
  furnitureType: string;
  displayName: string;
  group: "Kitchen" | "Bedroom" | "Living & dining" | "Foyer" | "Study" | "Storage";
  wallRow: WallRow;
  height: number;
  depth: number;
  heightFromFloor: number;
  shelfCount: number;
  drawerCount: number;
  hasHangingRod: boolean;
  defaultShutterType: ShutterType;
  headboardHeight: number;
  isBed: boolean;
  isSink: boolean;
  defaultAccessoryTypes: string[];
  /** Accessories the designer can tick for this type (keys of ACCESSORY_LABELS). */
  accessoryOptions: string[];
  /** Shutter types offered; empty = no shutters (beds, tables, mirrors, open shelves). */
  shutterOptions: ShutterType[];
  minimumWidth: number;
  maximumWidth: number;
  /** Plain worktop on top (kitchen base units). */
  hasCountertop: boolean;
  /** Kick plinth under the unit (floor-standing storage). */
  hasPlinth: boolean;
  /** How the inside is laid out, for the 3D builder. */
  build: "storage" | "drawers" | "bed" | "table" | "mirror" | "openShelf" | "tvUnit" | "bench" | "sink";
}

const entry = (
  furnitureType: string,
  displayName: string,
  group: FurnitureCatalogEntry["group"],
  wallRow: WallRow,
  height: number,
  depth: number,
  heightFromFloor: number,
  details: Partial<Omit<FurnitureCatalogEntry, "furnitureType" | "displayName" | "group" | "wallRow" | "height" | "depth" | "heightFromFloor">> = {}
): FurnitureCatalogEntry => ({
  accessoryOptions: details.accessoryOptions ?? [],
  shutterOptions: details.shutterOptions ?? ["standard", "glass", "open"],
  minimumWidth: details.minimumWidth ?? 300,
  maximumWidth: details.maximumWidth ?? 1200,
  hasCountertop: details.hasCountertop ?? false,
  hasPlinth: details.hasPlinth ?? (wallRow === "lower" && heightFromFloor >= 100 && height >= 600),
  build: details.build ?? "storage",
  furnitureType,
  displayName,
  group,
  wallRow,
  height,
  depth,
  heightFromFloor,
  shelfCount: details.shelfCount ?? 0,
  drawerCount: details.drawerCount ?? 0,
  hasHangingRod: details.hasHangingRod ?? false,
  defaultShutterType: details.defaultShutterType ?? "standard",
  headboardHeight: details.headboardHeight ?? 0,
  isBed: details.isBed ?? false,
  isSink: details.isSink ?? false,
  defaultAccessoryTypes: details.defaultAccessoryTypes ?? [],
});

const KITCHEN_BASE_ACCESSORIES = ["plateRack", "cutleryTray", "bottlePullOut", "wasteBin", "magicCorner", "ledProfileLight"];
const KITCHEN_WALL_ACCESSORIES = ["liftUpMechanism", "ledProfileLight"];
const WARDROBE_ACCESSORIES = ["mirrorShutter", "internalDrawer", "trouserPullOut", "tieRack", "ledProfileLight"];

export const FURNITURE_CATALOG: Record<string, FurnitureCatalogEntry> = {
  baseUnit: entry("baseUnit", "Base unit", "Kitchen", "lower", 720, 560, 100, { shelfCount: 1, hasCountertop: true, accessoryOptions: KITCHEN_BASE_ACCESSORIES, maximumWidth: 1000 }),
  sinkUnit: entry("sinkUnit", "Sink unit", "Kitchen", "lower", 720, 560, 100, { isSink: true, hasCountertop: true, build: "sink", accessoryOptions: ["wasteBin", "sinkTray"], minimumWidth: 600, maximumWidth: 1200 }),
  drawerUnit: entry("drawerUnit", "Drawer unit", "Kitchen", "lower", 720, 560, 100, { drawerCount: 3, hasCountertop: true, build: "drawers", shutterOptions: ["standard"], accessoryOptions: ["cutleryTray"], maximumWidth: 1000 }),
  blindCornerUnit: entry("blindCornerUnit", "Corner unit (blind)", "Kitchen", "lower", 720, 560, 100, { shelfCount: 1, hasCountertop: true, accessoryOptions: ["magicCorner"], minimumWidth: 800, maximumWidth: 1100 }),
  wallCornerUnit: entry("wallCornerUnit", "Wall corner unit", "Kitchen", "upper", 720, 350, 1450, { shelfCount: 1, accessoryOptions: KITCHEN_WALL_ACCESSORIES, minimumWidth: 600, maximumWidth: 900 }),
  wardrobe: entry("wardrobe", "Wardrobe", "Bedroom", "lower", 2100, 600, 100, { shelfCount: 3, hasHangingRod: true, accessoryOptions: WARDROBE_ACCESSORIES, minimumWidth: 450, maximumWidth: 1200 }),
  singleBedWithStorage: entry("singleBedWithStorage", "Single bed with storage", "Bedroom", "lower", 450, 2000, 0, { isBed: true, headboardHeight: 1000, defaultAccessoryTypes: ["hydraulicLift"], build: "bed", shutterOptions: [], minimumWidth: 900, maximumWidth: 1200, hasPlinth: false }),
  queenBedWithStorage: entry("queenBedWithStorage", "Queen bed with storage", "Bedroom", "lower", 450, 2050, 0, { isBed: true, headboardHeight: 1100, defaultAccessoryTypes: ["hydraulicLift"], build: "bed", shutterOptions: [], minimumWidth: 1500, maximumWidth: 1700, hasPlinth: false }),
  kingBedWithStorage: entry("kingBedWithStorage", "King bed with storage", "Bedroom", "lower", 450, 2100, 0, { isBed: true, headboardHeight: 1150, defaultAccessoryTypes: ["hydraulicLift"], build: "bed", shutterOptions: [], minimumWidth: 1800, maximumWidth: 2000, hasPlinth: false }),
  bedsideTable: entry("bedsideTable", "Bedside table", "Bedroom", "lower", 450, 400, 100, { drawerCount: 2, build: "drawers", shutterOptions: ["standard"], minimumWidth: 350, maximumWidth: 600 }),
  dressingUnit: entry("dressingUnit", "Dressing unit", "Bedroom", "lower", 650, 420, 100, { drawerCount: 3, build: "drawers", shutterOptions: ["standard"], accessoryOptions: ["ledProfileLight"], minimumWidth: 450, maximumWidth: 1200 }),
  tvUnit: entry("tvUnit", "TV unit (wall-hung)", "Living & dining", "lower", 400, 400, 250, { shelfCount: 1, build: "tvUnit", accessoryOptions: ["ledProfileLight", "cableManager"], minimumWidth: 900, maximumWidth: 2400, hasPlinth: false, defaultShutterType: "open" }),
  bookshelf: entry("bookshelf", "Bookshelf", "Living & dining", "lower", 2100, 350, 100, { shelfCount: 5, defaultShutterType: "open", accessoryOptions: ["ledProfileLight"], minimumWidth: 450, maximumWidth: 1200 }),
  crockeryUnit: entry("crockeryUnit", "Crockery unit", "Living & dining", "lower", 2100, 450, 100, { shelfCount: 4, defaultShutterType: "glass", accessoryOptions: ["ledProfileLight"], minimumWidth: 600, maximumWidth: 1800 }),
  poojaUnit: entry("poojaUnit", "Pooja unit", "Living & dining", "lower", 2100, 450, 100, { shelfCount: 2, defaultShutterType: "open", defaultAccessoryTypes: ["ledProfileLight"], accessoryOptions: ["ledProfileLight"], minimumWidth: 600, maximumWidth: 1500 }),
  shoeRack: entry("shoeRack", "Shoe rack (wall-hung)", "Foyer", "lower", 900, 350, 150, { shelfCount: 3, accessoryOptions: ["ledProfileLight"], minimumWidth: 450, maximumWidth: 1500, hasPlinth: false }),
  seatingBench: entry("seatingBench", "Seating bench", "Foyer", "lower", 350, 400, 100, { drawerCount: 1, defaultAccessoryTypes: ["cushion"], build: "bench", shutterOptions: ["standard"], accessoryOptions: ["cushion"], minimumWidth: 600, maximumWidth: 1800 }),
  mirrorPanel: entry("mirrorPanel", "Mirror panel", "Foyer", "upper", 900, 20, 1100, { build: "mirror", shutterOptions: [], minimumWidth: 300, maximumWidth: 1800 }),
  studyTable: entry("studyTable", "Study table", "Study", "lower", 750, 600, 0, { defaultAccessoryTypes: ["cableManager"], build: "table", drawerCount: 1, shutterOptions: [], accessoryOptions: ["cableManager"], minimumWidth: 900, maximumWidth: 2000, hasPlinth: false }),
  tallStorageUnit: entry("tallStorageUnit", "Tall storage unit", "Storage", "lower", 2100, 560, 100, { shelfCount: 4, accessoryOptions: ["pantryPullOut", "ovenHousing"], minimumWidth: 450, maximumWidth: 900 }),
  wallUnit: entry("wallUnit", "Wall unit", "Storage", "upper", 720, 350, 1450, { shelfCount: 1, accessoryOptions: KITCHEN_WALL_ACCESSORIES, minimumWidth: 300, maximumWidth: 1200 }),
  loft: entry("loft", "Loft", "Storage", "upper", 600, 600, 2250, { shelfCount: 0, shutterOptions: ["standard"], minimumWidth: 450, maximumWidth: 1200 }),
  openWallShelf: entry("openWallShelf", "Wall shelf (open)", "Storage", "upper", 300, 250, 1500, { defaultShutterType: "open", build: "openShelf", shutterOptions: [], accessoryOptions: ["ledProfileLight"], minimumWidth: 300, maximumWidth: 2400 }),
};

export const FURNITURE_GROUPS: FurnitureCatalogEntry["group"][] = ["Kitchen", "Bedroom", "Living & dining", "Foyer", "Study", "Storage"];

/** Display names of accessories. Prices come from the Rate Configuration in Stage 6. */
export const ACCESSORY_LABELS: Record<string, string> = {
  pantryPullOut: "Pantry pull-out",
  plateRack: "Plate rack",
  wasteBin: "Waste bin",
  cutleryTray: "Cutlery tray",
  bottlePullOut: "Bottle pull-out",
  liftUpMechanism: "Lift-up mechanism",
  ledProfileLight: "LED profile light",
  sinkTray: "Sink tray",
  magicCorner: "Magic corner",
  ovenHousing: "Oven housing",
  mirrorShutter: "Mirror shutter",
  internalDrawer: "Internal drawer",
  trouserPullOut: "Trouser pull-out",
  tieRack: "Tie and belt rack",
  hydraulicLift: "Hydraulic lift",
  cableManager: "Cable manager",
  cushion: "Cushion",
};
