import axios from "axios";

/* ---------- API response (what extractFloorPlan returns in data) ---------- */
export type StudioStatus = "" | "draft" | "in_review" | "confirmed" | "archived"

export type WallLabel = "A" | "B" | "C" | "D" | "E" | "F" | "G" | "H";
export type Alignment = "start" | "center" | "end";

export interface Appearance {
  materialName?: string;
  colorHex?: string;
  finish?: string;
  textureUrl?: string;
}

export interface Size {
  width?: number;
  depth?: number;
  height?: number;
}

// interface ExtractionMeta {
//   source: "extracted" | "manual" | "edited";
//   confidence?: number;
//   estimated: boolean;
//   rawText?: string;
// }

// export interface StudioWall {
//   _id: string;
//   label: WallLabel;
//   length?: number;
//   height?: number;
//   appearance: Appearance;
// }

// export interface StudioOpening extends ExtractionMeta {
//   _id: string;
//   kind: string;
//   tag?: string;
//   wallLabel?: WallLabel;
//   width?: number;
//   height?: number;
//   sill?: number;
//   offset?: number;
//   appearance: Appearance;
// }

// export interface StudioObject extends ExtractionMeta {
//   _id: string;
//   category: string;
//   label?: string;
//   wallLabel?: WallLabel;
//   alignment?: Alignment;
//   positionX?: number;
//   positionY?: number;
//   rotationDeg: number;
//   size: Size;
//   appearance: Appearance;
// }

// export interface StudioRoom extends ExtractionMeta {
//   _id: string;
//   name: string;
//   type: string;
//   zone: "room" | "non_room";
//   include: boolean;
//   width?: number;
//   depth?: number;
//   height?: number;
//   isRectangular: boolean;
//   walls: StudioWall[];
//   openings: StudioOpening[];
//   objects: StudioObject[];
//   floor: Appearance;
//   ceiling: Appearance;
// }

// export interface Studio {
//   _id: string;
//   name: string;
//   status: string;
//   floorPlan?: { _id: string; type: string; url: string; originalName?: string };
//   extraction?: { model: string; warnings: string[]; extractedAt: string };
//   defaults: { ceilingHeight: number };
//   rooms: StudioRoom[];
// }

export interface SavedMaterial {
  materialId?: string;
  name?: string;
  productCode?: string;
  textureUrl?: string;
  unitPrice: number;
  priceUnit: string;
  quantity: number;
  quantityBasis: "fixed" | "wall_area" | "floor_area" | "run_length";
  currency: string;
  priceSource: "none" | "library" | "manual";
  pricedAt?: string;
  note?: string;
}

export interface SavedAttributes {
  [key: string]: unknown;
}

export interface SavedAccessory {
  _id: string;
  key: string;
  name?: string;
  accessoryType?: string;
  attachedTo?: string;
  colorHex?: string;
  material?: SavedMaterial;
  attributes?: SavedAttributes;
}

export interface SavedLayer {
  _id: string;
  layerType: string;
  startHeight: number;
  endHeight: number;
  colorHex?: string;
  pattern?: string;
  material?: SavedMaterial;
  attributes?: SavedAttributes;
}

export interface SavedWall {
  _id: string;
  label: "A" | "B" | "C" | "D";
  length?: number;
  height?: number;
  layers: SavedLayer[];
  attributes?: SavedAttributes;
}

export interface SavedOpening {
  _id: string;
  wall: "A" | "B" | "C" | "D";
  kind: "door" | "window" | "slide" | "vent" | "arch";
  offset: number;
  width: number;
  height: number;
  sillHeight: number;
  code: string;
  frameColor: string;
  material?: SavedMaterial;
  source: "extracted" | "manual" | "edited";
  confidence?: number;
  estimated: boolean;
  rawText?: string;
  attributes?: SavedAttributes;
}

export interface SavedItem {
  _id: string;
  category: "unit" | "decor";
  type: string;
  wall: "A" | "B" | "C" | "D" | "F";
  offsetAlongWall: number;
  freeX: number;
  freeZ: number;
  rotation: number;
  width: number;
  shutter?: "std" | "glass" | "open";
  height?: number;
  depth?: number;
  heightFromFloor?: number;
  shelfCount?: number;
  drawerCount?: number;
  hangingRod?: number;
  headboardHeight?: number;
  color?: string;
  material?: SavedMaterial;
  accessories: SavedAccessory[];
  attributes?: SavedAttributes;
}

export interface StudioRoom {
  _id: string;
  name: string;
  kind: string;
  zone: "room" | "non_room";
  include: boolean;
  notes?: string;
  width: number;
  depth: number;
  height: number;
  floorX: number;
  floorZ: number;
  walls: SavedWall[];
  openings: SavedOpening[];
  items: SavedItem[];
  carcass: string;
  finish: string;
  furnitureColor: string;
  furnitureMaterial?: SavedMaterial;
  countertop: string;
  countertopMaterial?: SavedMaterial;
  floorFinish: string;
  floorColor: string;
  floorMaterial?: SavedMaterial;
  source: "extracted" | "manual" | "edited";
  confidence?: number;
  estimated: boolean;
  rawText?: string;
}

export interface Studio {
  _id: string;
  name: string;
  status: StudioStatus;
  floorPlan?: { _id: string; type: "image" | "pdf"; url: string; originalName?: string };
  extraction?: { model: string; warnings: string[]; extractedAt: string; mmPerPixel?: number };
  defaults: { ceilingHeight: number };
  rooms: StudioRoom[];
}

export interface ExtractionSummary {
  rooms: number;
  nonRoomAreas: number;
  openings: number;
  objects: number;
  warnings: number;
}

export interface ExtractFloorPlanResult {
  studio: Studio;
  summary: ExtractionSummary;
}

/* ---------- display helpers (all stored sizes are mm) ---------- */

export type LengthUnit = "ft" | "mm";

const MM_PER_INCH = 25.4;

export const formatLength = (mm: number | undefined, unit: LengthUnit): string => {
  if (mm === undefined) return "—";
  if (unit === "mm") return `${Math.round(mm)} mm`;

  const halfInches = Math.round((mm / MM_PER_INCH) * 2);
  const feet = Math.floor(halfInches / 24);
  const inches = (halfInches % 24) / 2;
  return `${feet}'${Math.floor(inches)}${inches % 1 ? "½" : ""}"`;
};

export const humanize = (value: string): string => {
  const text = value.replace(/_/g, " ").trim();
  return text.charAt(0).toUpperCase() + text.slice(1);
};

/** True when a value should be looked at by the designer. */
export const needsCheck = (item: { estimated: boolean; confidence?: number }): boolean =>
  item.estimated || (item.confidence ?? 1) < 0.7;

/** The backend sends { ok: false, message } on errors, axios hides it in response.data. */
export const getErrorMessage = (error: unknown): string => {
  if (axios.isAxiosError(error)) {
    const message = (error.response?.data as { message?: string } | undefined)?.message;
    if (message) return message;
    if (error.code === "ECONNABORTED") return "Reading the plan took too long. Please try again.";
    return error.message;
  }
  return error instanceof Error ? error.message : "Something went wrong";
};