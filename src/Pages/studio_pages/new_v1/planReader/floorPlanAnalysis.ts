import { assignOpeningsToRooms, openingsFromText } from "./openingReader";
import type { DetectedRoom, OpeningSchedule, OpeningTag, PlanPixelMap, PlanTextItem } from "./planReader.types";
import { estimateScaleFromLabels, roomsFromText } from "./roomTextReader";
import { buildDarkPixelGrid, buildPlanPixelMap, fitRoomsToWalls } from "./wallFitting";
import type { RenderedPagePixels } from "./wallFitting";

export type FloorPlanReadStatus = "roomsRead" | "noRoomText";

export interface FloorPlanAnalysis {
  status: FloorPlanReadStatus;
  rooms: DetectedRoom[];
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
export const analyseFloorPlanPage = (textItems: PlanTextItem[], pagePixels: RenderedPagePixels): FloorPlanAnalysis => {
  const pixelMap = buildPlanPixelMap(pagePixels);
  const rooms = roomsFromText(textItems, 1);
  const { tags, schedule } = openingsFromText(textItems);
  const roomsWithSizes = rooms.filter((room) => room.width > 0 && room.depth > 0);
  const warnings: string[] = [];

  if (roomsWithSizes.length < MINIMUM_ROOMS_WITH_SIZES) {
    warnings.push("No readable room sizes on this page. It may be a scanned drawing; draw the rooms by hand.");
    return { status: "noRoomText", rooms, openingTags: tags, openingSchedule: schedule, millimetresPerPixel: 0, lengthUnit: "feetInches", pixelMap, warnings };
  }

  const firstUnitRoom = textItems.find((item) => item.isUsedForRoom);
  const lengthUnit = firstUnitRoom && /['’′]/.test(firstUnitRoom.text) ? "feetInches" : "millimetre";
  const initialScale = estimateScaleFromLabels(rooms);
  const fitResult = fitRoomsToWalls(buildDarkPixelGrid(pixelMap), rooms, initialScale, 0.15, 0.45);

  for (const room of rooms) {
    if (room.wallFitScore !== null && room.wallFitScore < UNSURE_FIT_SCORE) warnings.push(`${room.name}: position unsure, check its box`);
    if (room.source === "nameOnly") warnings.push(`${room.name}: no size written on the plan`);
  }
  if (!initialScale) warnings.push("Could not work out the drawing scale; room positions are approximate.");

  return {
    status: "roomsRead",
    rooms,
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
