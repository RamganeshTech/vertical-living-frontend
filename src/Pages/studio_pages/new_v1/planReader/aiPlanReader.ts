////////////////////////////////CHANGES STARTED/////////////////////////////////////////
// aiPlanReader.ts  (NEW FILE)
import { FURNITURE_CATALOG } from "../catalog/furnitureCatalog";
import { ROOM_KINDS } from "../types/studioEnums";
import type { RoomKind } from "../types/studio.types";
import type { FloorPlanAnalysis } from "./floorPlanAnalysis";
import { furnitureFromLabel, roomForPoint, standardFurnitureWidth } from "./furnitureTextReader";
import { parseDimension } from "./lengthParsing";
// import { openingsFromText } from "./openingReader";
// import type { DetectedFurniture, DetectedRoom, PixelBox, PlanTextItem } from "./planReader.types";

//////////////////////////////CHANGES STARTED////////////////////////////
import { isOpeningTagCode, normaliseOpeningCode, openingsFromText, sillHeightFor } from "./openingReader";
import type { DetectedFurniture, DetectedRoom, OpeningSchedule, OpeningTag, PixelBox, PlanTextItem } from "./planReader.types";
import type { OpeningType } from "../types/studio.types";
///////////////////////////////CHAGNES ENDED////////////////////////////////////

import { cleanRoomName, roomKindFromName } from "./roomTextReader";
import { buildDarkPixelGrid, buildPlanPixelMap, fitRoomsToWalls } from "./wallFitting";
import type { RenderedPagePixels } from "./wallFitting";

/** What the backend returns for "Extract with AI" (studioFloorPlanAi.controller.ts). Boxes are 0–1000 of the image. */
export interface AiFloorPlanRoom {
  name: string;
  roomKind: string;
  sizeText: string;
  widthMm: number;
  depthMm: number;
  /** [ymin, xmin, ymax, xmax], 0–1000; null when not given. */
  box: number[] | null;
}

export interface AiFloorPlanFurniture {
  furnitureType: string;
  label: string;
  roomName: string;
  /** [y, x], 0–1000; null when not given. */
  point: number[] | null;
}

// export interface AiFloorPlanResult {
//   lengthUnit: string;
//   rooms: AiFloorPlanRoom[];
//   furniture: AiFloorPlanFurniture[];

//////////////////////////////CHANGES STARTED////////////////////////////
export interface AiFloorPlanOpening {
  /** Tag as written ("D1", "OP0"…); "" when the plan has none. */
  code: string;
  openingType: string;
  roomNames: string[];
  /** [y, x] of the gap centre in the wall, 0–1000; null when not given. */
  point: number[] | null;
  /** Clear width written on the plan, mm; 0 when not written. */
  widthMm: number;
}

export interface AiFloorPlanResult {
  lengthUnit: string;
  rooms: AiFloorPlanRoom[];
  /** Doors, windows and open passages (older backends send none). */
  openings?: AiFloorPlanOpening[];
  furniture: AiFloorPlanFurniture[];
  ///////////////////////////////CHAGNES ENDED////////////////////////////////////

  notes: string[];
  model: string;
}

const UNSURE_FIT_SCORE = 0.45;
const MINIMUM_ROOM_SIDE = 600;

const median = (values: number[]): number => {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((first, second) => first - second);
  return sorted[Math.floor(sorted.length / 2)];
};

const toPixelBox = (box: number[], pageWidth: number, pageHeight: number): PixelBox => ({
  left: (box[1] / 1000) * pageWidth,
  top: (box[0] / 1000) * pageHeight,
  right: (box[3] / 1000) * pageWidth,
  bottom: (box[2] / 1000) * pageHeight,
});

const normaliseName = (name: string): string => name.toLowerCase().replace(/[^a-z0-9]/g, "");


//////////////////////////////CHANGES STARTED////////////////////////////
/** A tag for an AI opening with no tag of its own, by its kind (OP = open passage). */
const CODE_FOR_OPENING_KIND: Record<string, string> = { door: "D", slidingDoor: "SD", window: "W", ventilator: "V", openArch: "OP" };
const DOOR_HEIGHT = 2100;

/**
 * The openings the AI saw → opening tags at the centre of each gap in the wall, for the ones the PDF text has not
 * already tagged there (scanned plans, untagged doors, open passages like OP0 between living and foyer).
 * A width the AI read for a door or passage goes into the schedule when the plan's own schedule has none for that tag.
 */
const aiOpeningTags = (
  aiOpenings: AiFloorPlanOpening[],
  textTags: OpeningTag[],
  schedule: OpeningSchedule,
  pageWidth: number,
  pageHeight: number,
  millimetresPerPixel: number,
  fontSize: number
): OpeningTag[] => {
  const sameSpot = millimetresPerPixel > 0 ? 450 / millimetresPerPixel : Math.max(pageWidth, pageHeight) * 0.015;
  const added: OpeningTag[] = [];
  for (const aiOpening of aiOpenings) {
    if (!aiOpening.point) continue;
    const centreX = (aiOpening.point[1] / 1000) * pageWidth;
    const centreY = (aiOpening.point[0] / 1000) * pageHeight;
    const code = aiOpening.code && isOpeningTagCode(aiOpening.code)
      ? normaliseOpeningCode(aiOpening.code)
      : CODE_FOR_OPENING_KIND[aiOpening.openingType] ?? "D";
    const distanceTo = (tag: OpeningTag) => Math.hypot(tag.centreX - centreX, tag.centreY - centreY);
    // Already tagged by the PDF text: the same tag close by (the label sits beside the gap), or any tag right on the spot.
    const isAlreadyTagged = [...textTags, ...added].some((tag) => distanceTo(tag) < sameSpot || (tag.code === code && distanceTo(tag) < sameSpot * 2));
    if (isAlreadyTagged) continue;
    const openingType = aiOpening.openingType as OpeningType;
    const isFullHeight = openingType === "door" || openingType === "slidingDoor" || openingType === "openArch";
    if (aiOpening.widthMm > 0 && isFullHeight && aiOpening.code && !schedule[code]) {
      schedule[code] = { openingType, width: aiOpening.widthMm, height: DOOR_HEIGHT, sillHeight: sillHeightFor(openingType, DOOR_HEIGHT), sizeSource: "schedule", description: "Width read by AI" };
    }
    added.push({ code, centreX, centreY, fontSize });
  }
  return added;
};
///////////////////////////////CHAGNES ENDED////////////////////////////////////


/**
 * The AI answer → the same review data as "Normal extract": rooms (sizes exactly as written when the AI copied
 * the size text, boxes fitted to the walls), furniture inside each room, and doors / windows from the PDF text.
 * Pure: no DOM, so it runs in tests too.
 */
export const analyseAiFloorPlan = (
  aiResult: AiFloorPlanResult,
  pieceItems: PlanTextItem[],
  pagePixels: RenderedPagePixels,
  startingReviewKey: number,
  startingFurnitureKey: number
): FloorPlanAnalysis => {
  const pixelMap = buildPlanPixelMap(pagePixels);
  const warnings: string[] = [...aiResult.notes.map((note) => `AI: ${note}`)];
  const pageWidth = pagePixels.width;
  const pageHeight = pagePixels.height;
  let nextReviewKey = startingReviewKey;
  const rooms: DetectedRoom[] = [];
  const scaleSamples: number[] = [];
  const roomByAiName = new Map<string, DetectedRoom>();

  for (const aiRoom of aiResult.rooms) {
    // The size text copied from the plan wins: it is read with the same rules as Normal extract.
    const parsedSize = aiRoom.sizeText ? parseDimension(aiRoom.sizeText) : null;
    let width = parsedSize ? parsedSize.firstLength : aiRoom.widthMm;
    let depth = parsedSize ? parsedSize.secondLength : aiRoom.depthMm;
    const box = aiRoom.box ? toPixelBox(aiRoom.box, pageWidth, pageHeight) : null;
    if (box && width > 0 && depth > 0) {
      // Width runs along the page's horizontal: turn the size round when the box says the room lies the other way.
      const boxIsWide = box.right - box.left > box.bottom - box.top;
      if (boxIsWide !== width >= depth && Math.abs((box.right - box.left) - (box.bottom - box.top)) > 0.1 * Math.max(box.right - box.left, box.bottom - box.top)) {
        [width, depth] = [depth, width];
      }
      scaleSamples.push(width / (box.right - box.left), depth / (box.bottom - box.top));
    }
    const hasSize = width >= MINIMUM_ROOM_SIDE && depth >= MINIMUM_ROOM_SIDE;
    const roomKind: RoomKind = (ROOM_KINDS as readonly string[]).includes(aiRoom.roomKind) && aiRoom.roomKind !== "other"
      ? (aiRoom.roomKind as RoomKind)
      : roomKindFromName(aiRoom.name);
    const room: DetectedRoom = {
      reviewKey: nextReviewKey++,
      name: cleanRoomName(aiRoom.name) || "Room",
      roomKind,
      width: hasSize ? Math.round(width) : 0,
      depth: hasSize ? Math.round(depth) : 0,
      labelPosition: box ? { x: (box.left + box.right) / 2, y: (box.top + box.bottom) / 2 } : null,
      box,
      source: "aiRead",
      isSelected: hasSize,
      wallFitScore: null,
    };
    rooms.push(room);
    roomByAiName.set(normaliseName(aiRoom.name), room);
    if (!hasSize) warnings.push(`${room.name}: no size written on the plan, type it`);
  }

  // Scale from the AI boxes (mm per pixel), then the boxes are snapped to the wall lines like Normal extract.
  const initialScale = median(scaleSamples.filter((sample) => Number.isFinite(sample) && sample > 0));
  let millimetresPerPixel = initialScale;
  if (initialScale > 0) {
    const roomsWithSize = rooms.filter((room) => room.width > 0 && room.depth > 0);
    for (const room of roomsWithSize) room.box = null; // refitted from the label position, at the plan's real scale
    const fitResult = fitRoomsToWalls(buildDarkPixelGrid(pixelMap), roomsWithSize, initialScale, 0.15, 0.45);
    millimetresPerPixel = fitResult.millimetresPerPixel;
    for (const room of roomsWithSize) {
      if (room.wallFitScore !== null && room.wallFitScore < UNSURE_FIT_SCORE) warnings.push(`${room.name}: position unsure, check its box`);
    }
  } else if (rooms.length > 0) {
    warnings.push("Could not work out the drawing scale from the AI answer; check every room's size and box.");
  }

  let nextFurnitureKey = startingFurnitureKey;
  const furniture: DetectedFurniture[] = [];
  for (const aiFurniture of aiResult.furniture) {
    const furnitureType = FURNITURE_CATALOG[aiFurniture.furnitureType]
      ? aiFurniture.furnitureType
      : furnitureFromLabel(aiFurniture.label)?.furnitureType ?? null;
    if (!furnitureType) continue;
    const position = aiFurniture.point ? { x: (aiFurniture.point[1] / 1000) * pageWidth, y: (aiFurniture.point[0] / 1000) * pageHeight } : null;
    // By its position first (two rooms can have the same name), then by the room name the AI gave.
    const room = (position ? roomForPoint(rooms, millimetresPerPixel, position.x, position.y, Math.max(pageWidth, pageHeight) * 0.02) : null)
      ?? roomByAiName.get(normaliseName(aiFurniture.roomName)) ?? null;
    if (!room) continue;
    furniture.push({
      furnitureKey: nextFurnitureKey++,
      roomReviewKey: room.reviewKey,
      furnitureType,
      label: aiFurniture.label || FURNITURE_CATALOG[furnitureType].displayName,
      position,
      width: standardFurnitureWidth(furnitureType),
      source: "aiRead",
    });
  }

  // Doors and windows still come from the PDF text (tags and schedule), as in Normal extract.
  // const { tags, schedule } = openingsFromText(pieceItems);

  //////////////////////////////CHANGES STARTED////////////////////////////
  // Doors and windows: the PDF text tags and schedule first (as in Normal extract), then the openings the AI saw
  // that the text did not tag (untagged doors, open passages, scanned plans).
  const { tags: textTags, schedule } = openingsFromText(pieceItems);
  const typicalFontSize = median(pieceItems.map((item) => item.fontSize).filter((size) => size > 0)) || 10;
  const addedTags = aiOpeningTags(aiResult.openings ?? [], textTags, schedule, pageWidth, pageHeight, millimetresPerPixel, typicalFontSize);
  const tags = [...textTags, ...addedTags];
  if (addedTags.length > 0) warnings.push(`AI: ${addedTags.length} door / window / opening positions added that were not tagged in the PDF text; check them on the plan.`);
  ///////////////////////////////CHAGNES ENDED////////////////////////////////////
  return {
    status: rooms.some((room) => room.width > 0) ? "roomsRead" : "noRoomText",
    rooms,
    furniture,
    openingTags: tags,
    openingSchedule: schedule,
    millimetresPerPixel,
    lengthUnit: aiResult.lengthUnit === "millimetre" || aiResult.lengthUnit === "metre" ? "millimetre" : "feetInches",
    pixelMap,
    warnings,
  };
};

///////////////////////////////CHANGES ENDED////////////////////////////////////////////////
