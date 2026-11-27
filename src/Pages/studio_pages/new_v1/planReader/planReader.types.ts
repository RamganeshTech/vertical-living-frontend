
// planreader.types.ts 
import type { OpeningType, RoomKind, WallLabel } from "../types/studio.types";

/**
 * Wall convention used everywhere in the Studio module (plan seen from above, page orientation):
 *   A = top wall, measured left → right        C = bottom wall, measured left → right
 *   B = left wall, measured top → bottom       D = right wall, measured top → bottom
 * Room width runs along walls A and C; room depth runs along walls B and D. All lengths in mm.
 */

/** One piece of text from the PDF, in rendered-canvas pixels (the centre of the text). */
export interface PlanTextItem {
  text: string;
  centreX: number;
  centreY: number;
  fontSize: number;
  /** Text direction in degrees: 0 = left to right, 90 / -90 = vertical. */
  angleDegrees: number;
  /** Set once the item has been used as a room size, so it is not read again as an opening size. */
  isUsedForRoom: boolean;
  ////////////////////////////////CHANGES STARTED/////////////////////////////////////////
  /** Length of the text along its direction, in pixels. Used to join words and characters into phrases. */
  textWidth?: number;
  ///////////////////////////////CHANGES ENDED////////////////////////////////////////////////
}

export type ParsedLengthUnit = "feetInches" | "millimetre" | "metre";

/** A size such as 12'6" X 14'0" or 3600 x 3000, converted to millimetres. */
export interface ParsedDimension {
  firstLength: number;
  secondLength: number;
  unit: ParsedLengthUnit;
  matchedText: string;
}

export interface PlanPoint {
  x: number;
  y: number;
}

/** A rectangle on the rendered page, in pixels. */
export interface PixelBox {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

////////////////////////////////CHANGES STARTED/////////////////////////////////////////
// "aiRead": read by "Extract with AI" (Gemini, through the backend).
export type DetectedRoomSource = "drawingText" | "nameOnly" | "estimatedFromScale" | "drawnByUser" | "editedByUser" | "aiRead";
///////////////////////////////CHANGES ENDED////////////////////////////////////////////////

/** A room in the review popup. `reviewKey` exists only in the browser to key list rows; it is never sent. */
export interface DetectedRoom {
  reviewKey: number;
  name: string;
  roomKind: RoomKind;
  width: number;
  depth: number;
  labelPosition: PlanPoint | null;
  box: PixelBox | null;
  source: DetectedRoomSource;
  isSelected: boolean;
  /** 0 to 1: how well the box sits on wall lines. Below 0.45 the position is marked unsure. */
  wallFitScore: number | null;
}

/** An opening tag (D1, W2, KW…) found on the plan. */
export interface OpeningTag {
  code: string;
  centreX: number;
  centreY: number;
  fontSize: number;
}

/** Width, height and type of an opening code, from the plan's schedule or from standard sizes. */
export interface OpeningSpecification {
  openingType: OpeningType;
  width: number;
  height: number;
  sillHeight: number;
  sizeSource: "schedule" | "standardSize";
  description: string;
}

export type OpeningSchedule = Record<string, OpeningSpecification>;

/** An opening placed on one wall of one detected room. */
export interface AssignedOpening {
  code: string;
  wallLabel: WallLabel;
  openingType: OpeningType;
  positionAlongWall: number;
  width: number;
  height: number;
  sillHeight: number;
  isSnappedToWallGap: boolean;
  sizeSource: OpeningSpecification["sizeSource"];
}

/** Dark pixels of the rendered plan on a coarse grid; walls show up as dark cells. */
export interface DarkPixelGrid {
  cellSize: number;
  columnCount: number;
  rowCount: number;
  darkCells: Uint8Array;
}

/** Grey level of every pixel of the rendered page (1 = dark). */
export interface PlanPixelMap {
  width: number;
  height: number;
  darkPixels: Uint8Array;
}

export interface WallFitResult {
  millimetresPerPixel: number;
  averageScore: number;
}

////////////////////////////////CHANGES STARTED/////////////////////////////////////////
/** Where a furniture in the review popup came from. */
export type DetectedFurnitureSource = "planText" | "aiRead" | "addedByUser";

/**
 * One modular furniture found on the plan (its label, e.g. "WARDROBE", "TV UNIT") or added by the user.
 * Floor plans give no furniture sizes, so the size is the catalogue's standard size for the type.
 */
export interface DetectedFurniture {
  furnitureKey: number;
  /** reviewKey of the room it belongs to. */
  roomReviewKey: number;
  /** Key of FURNITURE_CATALOG (catalog/furnitureCatalog.ts). */
  furnitureType: string;
  /** The words on the plan ("WARDROBE"), or the catalogue name when added by the user. */
  label: string;
  /** Where the label is on the rendered page (pixels); null when added by the user. */
  position: PlanPoint | null;
  /** Standard width for this type, mm (the user can change it later in the studio). */
  width: number;
  source: DetectedFurnitureSource;
}
///////////////////////////////CHANGES ENDED////////////////////////////////////////////////
