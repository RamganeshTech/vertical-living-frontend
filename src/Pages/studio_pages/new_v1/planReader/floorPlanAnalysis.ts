// floorplananalysis.ts
import { assignOpeningsToRooms, openingsFromText } from "./openingReader";
////////////////////////////////CHANGES STARTED/////////////////////////////////////////
import type { DetectedFurniture, DetectedRoom, OpeningSchedule, OpeningTag, PlanPixelMap, PlanTextItem } from "./planReader.types";
import { furnitureFromText } from "./furnitureTextReader";
import { mergeTextItemsIntoPhrases } from "./planTextItems";
///////////////////////////////CHANGES ENDED////////////////////////////////////////////////
import { estimateScaleFromLabels, roomsFromText } from "./roomTextReader";
import { buildDarkPixelGrid, buildPlanPixelMap, fitRoomsToWalls } from "./wallFitting";
import type { RenderedPagePixels } from "./wallFitting";

export type FloorPlanReadStatus = "roomsRead" | "noRoomText";

export interface FloorPlanAnalysis {
  status: FloorPlanReadStatus;
  rooms: DetectedRoom[];
  ////////////////////////////////CHANGES STARTED/////////////////////////////////////////
  /** Furniture whose label is written inside a room on the plan. */
  furniture: DetectedFurniture[];
  ///////////////////////////////CHANGES ENDED////////////////////////////////////////////////
  openingTags: OpeningTag[];
  openingSchedule: OpeningSchedule;
  millimetresPerPixel: number;
  lengthUnit: "feetInches" | "millimetre";
  pixelMap: PlanPixelMap;
  warnings: string[];
}

const MINIMUM_ROOMS_WITH_SIZES = 2;
const UNSURE_FIT_SCORE = 0.45;

/**
 * Reads one rendered page: room names and sizes from the text, boxes fitted to the walls,
 * and door/window tags with sizes from the schedule. Pure: no DOM, so it runs in tests too.
 */
////////////////////////////////CHANGES STARTED/////////////////////////////////////////
export const analyseFloorPlanPage = (pieceItems: PlanTextItem[], pagePixels: RenderedPagePixels): FloorPlanAnalysis => {
  // Words and characters written as separate pieces are joined first ("12'6"" "X" "14'0"" → one size).
  const textItems = mergeTextItemsIntoPhrases(pieceItems);
///////////////////////////////CHANGES ENDED////////////////////////////////////////////////
  const pixelMap = buildPlanPixelMap(pagePixels);
  const rooms = roomsFromText(textItems, 1);
  ////////////////////////////////CHANGES STARTED/////////////////////////////////////////
  // Door and window tags and the schedule are read from the pieces as they were (as before the joining):
  // a schedule row split in cells is already handled there, and a tag must not be joined to the next word.
  const { tags, schedule } = openingsFromText(pieceItems);
  ///////////////////////////////CHANGES ENDED////////////////////////////////////////////////
  const roomsWithSizes = rooms.filter((room) => room.width > 0 && room.depth > 0);
  const warnings: string[] = [];

  if (roomsWithSizes.length < MINIMUM_ROOMS_WITH_SIZES) {
    warnings.push("No readable room sizes on this page. It may be a scanned drawing; draw the rooms by hand.");
    ////////////////////////////////CHANGES STARTED/////////////////////////////////////////
    return { status: "noRoomText", rooms, furniture: [], openingTags: tags, openingSchedule: schedule, millimetresPerPixel: 0, lengthUnit: "feetInches", pixelMap, warnings };
    ///////////////////////////////CHANGES ENDED////////////////////////////////////////////////

  }

  const firstUnitRoom = textItems.find((item) => item.isUsedForRoom);
  ////////////////////////////////CHANGES STARTED/////////////////////////////////////////
  const lengthUnit = firstUnitRoom && /['’′]|\bft\b|feet/i.test(firstUnitRoom.text) ? "feetInches" : "millimetre";
  ///////////////////////////////CHANGES ENDED////////////////////////////////////////////////

  const initialScale = estimateScaleFromLabels(rooms);
  const fitResult = fitRoomsToWalls(buildDarkPixelGrid(pixelMap), rooms, initialScale, 0.15, 0.45);

  for (const room of rooms) {
    if (room.wallFitScore !== null && room.wallFitScore < UNSURE_FIT_SCORE) warnings.push(`${room.name}: position unsure, check its box`);
    if (room.source === "nameOnly") warnings.push(`${room.name}: no size written on the plan`);
  }
  if (!initialScale) warnings.push("Could not work out the drawing scale; room positions are approximate.");
  ////////////////////////////////CHANGES STARTED/////////////////////////////////////////
  const { furniture, unplacedLabels } = furnitureFromText(textItems, rooms, fitResult.millimetresPerPixel, 1);
  if (unplacedLabels.length > 0) warnings.push(`Furniture labels outside every room (not added): ${[...new Set(unplacedLabels)].join(", ")}`);
  ///////////////////////////////CHANGES ENDED////////////////////////////////////////////////

  return {
    status: "roomsRead",
    rooms,
    ////////////////////////////////CHANGES STARTED/////////////////////////////////////////
    furniture,
    ///////////////////////////////CHANGES ENDED////////////////////////////////////////////////
    openingTags: tags,
    openingSchedule: schedule,
    millimetresPerPixel: fitResult.millimetresPerPixel,
    lengthUnit,
    pixelMap,
    warnings,
  };
};

/** Counts the openings placed on rooms (a door between two rooms counts once per room). */
export const countAssignedOpenings = (rooms: DetectedRoom[], analysis: Pick<FloorPlanAnalysis, "openingTags" | "openingSchedule" | "pixelMap">, millimetresPerPixel: number): number => {
  let openingCount = 0;
  assignOpeningsToRooms(rooms, analysis.openingTags, analysis.openingSchedule, millimetresPerPixel, analysis.pixelMap).forEach((openings) => {
    openingCount += openings.length;
  });
  return openingCount;
};
