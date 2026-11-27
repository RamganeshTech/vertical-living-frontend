// import type { OpeningType, WallLabel } from "../types/studio.types";
// import { parseDimension } from "./lengthParsing";
// import { isSameTextDirection } from "./roomTextReader";
// import { roomBoxOnPage } from "./wallFitting";
// import type {
//   AssignedOpening,
//   DetectedRoom,
//   OpeningSchedule,
//   OpeningSpecification,
//   OpeningTag,
//   PixelBox,
//   PlanPixelMap,
//   PlanTextItem,
// } from "./planReader.types";

// /** Tags used on Indian residential plans: MD main door, PD pooja door, D door, SD sliding door, W window, KW kitchen window, V ventilator… */
// const OPENING_TAG_PATTERN = /^(MD|PD|VD|SD|FD|FW|KW|SW|KV|D|W|V)(\d{1,2}(?:\.\d)?)?[*'’]*$/;
// const SCHEDULE_LINE_PATTERN = /^((?:MD|PD|VD|SD|FD|FW|KW|SW|KV|D|W|V)(?:\d{1,2}(?:\.\d)?)?)[*'’]*\s*[-–:=]\s*(.+)$/;

// /** Standard sizes used when the plan has no schedule: [type, width, height] in mm. */
// const STANDARD_OPENING_SIZES: Record<string, [OpeningType, number, number]> = {
//   MD: ["door", 1050, 2100],
//   PD: ["door", 750, 2100],
//   VD: ["door", 600, 2100],
//   D: ["door", 900, 2100],
//   SD: ["slidingDoor", 1800, 2100],
//   FD: ["slidingDoor", 1800, 2100],
//   FW: ["slidingDoor", 1500, 2100],
//   W: ["window", 1200, 1200],
//   SW: ["window", 1200, 1200],
//   KW: ["window", 1200, 1000],
//   V: ["ventilator", 600, 450],
//   KV: ["ventilator", 600, 450],
// };

// const LINTEL_HEIGHT = 2100;

// export const normaliseOpeningCode = (code: string): string => code.toUpperCase().replace(/[*'’\s]/g, "");

// const openingTypeFromDescription = (description: string, fallbackType: OpeningType): OpeningType => {
//   const text = description.toLowerCase();
//   if (/sliding door|french|patio/.test(text)) return "slidingDoor";
//   if (/door/.test(text)) return "door";
//   if (/vent|exhaust|louver|louvre/.test(text)) return "ventilator";
//   if (/window/.test(text)) return "window";
//   if (/arch|opening|passage/.test(text)) return "openArch";
//   return fallbackType;
// };

// /** Sill height: doors start at the floor; windows sit at 900 mm unless tall; ventilators sit just under the lintel. */
// export const sillHeightFor = (openingType: OpeningType, openingHeight: number): number => {
//   if (openingType === "door" || openingType === "slidingDoor" || openingType === "openArch") return 0;
//   if (openingType === "ventilator") return Math.max(0, LINTEL_HEIGHT - openingHeight);
//   if (openingHeight >= 1700 || openingHeight + 900 > 2250) return Math.max(0, LINTEL_HEIGHT - openingHeight);
//   return 900;
// };

// const standardSizeFor = (code: string): [OpeningType, number, number] => {
//   const prefix = normaliseOpeningCode(code).replace(/[\d.]+$/, "");
//   return STANDARD_OPENING_SIZES[prefix] ?? STANDARD_OPENING_SIZES.D;
// };

// /** Size and type for an opening code: from the plan's schedule when it is there, otherwise the standard size. */
// export const openingSpecificationFor = (code: string, schedule: OpeningSchedule): OpeningSpecification => {
//   const scheduled = schedule[normaliseOpeningCode(code)];
//   if (scheduled) return scheduled;
//   const [openingType, width, height] = standardSizeFor(code);
//   return { openingType, width, height, sillHeight: sillHeightFor(openingType, height), sizeSource: "standardSize", description: "" };
// };

// const positionAlongText = (fromItem: PlanTextItem, toItem: PlanTextItem): { along: number; across: number } => {
//   const angleInRadians = (fromItem.angleDegrees * Math.PI) / 180;
//   const deltaX = toItem.centreX - fromItem.centreX;
//   const deltaY = toItem.centreY - fromItem.centreY;
//   return {
//     along: deltaX * Math.cos(angleInRadians) + deltaY * Math.sin(angleInRadians),
//     across: -deltaX * Math.sin(angleInRadians) + deltaY * Math.cos(angleInRadians),
//   };
// };

// const addScheduleEntry = (schedule: OpeningSchedule, code: string, sizeText: string, description: string): boolean => {
//   const dimension = parseDimension(sizeText);
//   if (!dimension) return false;
//   const normalisedCode = normaliseOpeningCode(code);
//   const openingType = openingTypeFromDescription(description, standardSizeFor(normalisedCode)[0]);
//   schedule[normalisedCode] = {
//     openingType,
//     width: dimension.firstLength,
//     height: dimension.secondLength,
//     sillHeight: sillHeightFor(openingType, dimension.secondLength),
//     sizeSource: "schedule",
//     description: description.replace(dimension.matchedText, "").trim(),
//   };
//   return true;
// };

// /**
//  * Finds opening tags drawn on the plan and the door/window schedule.
//  * Schedule lines look like "D1 - DOOR 3'0\" X 7'0\"" (one text item) or a code, words and a size on one row.
//  * Run after `roomsFromText`, so sizes already used for rooms are skipped.
//  */
// export const openingsFromText = (textItems: PlanTextItem[]): { tags: OpeningTag[]; schedule: OpeningSchedule } => {
//   const schedule: OpeningSchedule = {};
//   const tags: OpeningTag[] = [];
//   const sizeItems = textItems.filter((item) => !item.isUsedForRoom && parseDimension(item.text) !== null);
//   for (const item of textItems) {
//     const text = item.text.trim();
//     const scheduleLine = text.match(SCHEDULE_LINE_PATTERN);
//     if (scheduleLine && addScheduleEntry(schedule, scheduleLine[1], scheduleLine[2], scheduleLine[2])) continue;
//     if (!OPENING_TAG_PATTERN.test(text)) continue;
//     const code = normaliseOpeningCode(text);

//     // A tag followed on the same row by words and a size is a schedule row split into several text items.
//     let nearestSizeOnRow: { sizeItem: PlanTextItem; along: number } | null = null;
//     for (const sizeItem of sizeItems) {
//       if (sizeItem === item || !isSameTextDirection(item, sizeItem)) continue;
//       const offset = positionAlongText(item, sizeItem);
//       const largestFontSize = Math.max(item.fontSize, sizeItem.fontSize);
//       if (Math.abs(offset.across) < largestFontSize * 0.7 && offset.along > 0 && offset.along < largestFontSize * 45) {
//         if (!nearestSizeOnRow || offset.along < nearestSizeOnRow.along) nearestSizeOnRow = { sizeItem, along: offset.along };
//       }
//     }
//     if (nearestSizeOnRow) {
//       const rowLimit = nearestSizeOnRow.along;
//       const description = textItems
//         .filter((otherItem) => otherItem !== item && otherItem !== nearestSizeOnRow?.sizeItem && isSameTextDirection(item, otherItem))
//         .filter((otherItem) => !parseDimension(otherItem.text) && /[A-Za-z]{3}/.test(otherItem.text))
//         .filter((otherItem) => {
//           const offset = positionAlongText(item, otherItem);
//           return Math.abs(offset.across) < Math.max(item.fontSize, otherItem.fontSize) * 0.7 && offset.along > 0 && offset.along < rowLimit;
//         })
//         .map((otherItem) => otherItem.text.trim())
//         .join(" ");
//       if (description && addScheduleEntry(schedule, code, nearestSizeOnRow.sizeItem.text, description)) continue;
//     }
//     tags.push({ code, centreX: item.centreX, centreY: item.centreY, fontSize: item.fontSize });
//   }
//   return { tags, schedule };
// };

// const isWallAlongWidth = (wallLabel: WallLabel): boolean => wallLabel === "A" || wallLabel === "C";

// /**
//  * Looks along one wall of a room box for a gap with no wall lines (where the door or window is drawn),
//  * close to where the tag says it is. Returns the gap centre and length in mm along the wall, or null.
//  */
// export const findWallGap = (
//   pixelMap: PlanPixelMap,
//   box: PixelBox,
//   wallLabel: WallLabel,
//   expectedCentreAlongWall: number,
//   expectedWidth: number,
//   millimetresPerPixel: number
// ): { centreAlongWall: number; gapLength: number } | null => {
//   const outwardReach = Math.max(3, 250 / millimetresPerPixel);
//   const inwardReach = Math.max(1, 30 / millimetresPerPixel);
//   const wallLengthInPixels = isWallAlongWidth(wallLabel) ? box.right - box.left : box.bottom - box.top;
//   const darkFractionProfile: number[] = [];
//   const isDarkAt = (pixelX: number, pixelY: number): number => {
//     const roundedX = Math.round(pixelX);
//     const roundedY = Math.round(pixelY);
//     if (roundedX < 0 || roundedY < 0 || roundedX >= pixelMap.width || roundedY >= pixelMap.height) return 0;
//     return pixelMap.darkPixels[roundedY * pixelMap.width + roundedX];
//   };
//   for (let along = 0; along <= wallLengthInPixels; along += 1) {
//     let darkCount = 0;
//     let sampleCount = 0;
//     for (let across = -outwardReach; across <= inwardReach; across += 1) {
//       let pixelX = 0;
//       let pixelY = 0;
//       if (wallLabel === "A") {
//         pixelX = box.left + along;
//         pixelY = box.top + across;
//       } else if (wallLabel === "C") {
//         pixelX = box.left + along;
//         pixelY = box.bottom - across;
//       } else if (wallLabel === "B") {
//         pixelX = box.left + across;
//         pixelY = box.top + along;
//       } else {
//         pixelX = box.right - across;
//         pixelY = box.top + along;
//       }
//       darkCount += isDarkAt(pixelX, pixelY);
//       sampleCount += 1;
//     }
//     darkFractionProfile.push(darkCount / sampleCount);
//   }
//   const sortedProfile = [...darkFractionProfile].sort((first, second) => first - second);
//   const typicalWallDarkness = sortedProfile[Math.floor(sortedProfile.length * 0.6)];
//   if (typicalWallDarkness < 0.06) return null;

//   const gapRuns: [number, number][] = [];
//   let runStart = -1;
//   for (let along = 0; along <= darkFractionProfile.length; along += 1) {
//     const isGap = along < darkFractionProfile.length && darkFractionProfile[along] < typicalWallDarkness * 0.3;
//     if (isGap && runStart < 0) runStart = along;
//     if (!isGap && runStart >= 0) {
//       gapRuns.push([runStart, along]);
//       runStart = -1;
//     }
//   }
//   const expectedWidthInPixels = expectedWidth / millimetresPerPixel;
//   const expectedCentreInPixels = expectedCentreAlongWall / millimetresPerPixel;
//   let bestGap: { distance: number; centre: number; length: number } | null = null;
//   for (const [gapStart, gapEnd] of gapRuns) {
//     const gapLength = gapEnd - gapStart;
//     const gapCentre = (gapStart + gapEnd) / 2;
//     if (gapLength < expectedWidthInPixels * 0.55 || gapLength > expectedWidthInPixels * 1.8) continue;
//     const distance = Math.abs(gapCentre - expectedCentreInPixels);
//     if (distance > expectedWidthInPixels / 2 + 900 / millimetresPerPixel) continue;
//     if (!bestGap || distance < bestGap.distance) bestGap = { distance, centre: gapCentre, length: gapLength };
//   }
//   return bestGap ? { centreAlongWall: bestGap.centre * millimetresPerPixel, gapLength: bestGap.length * millimetresPerPixel } : null;
// };

// const rangesOverlap = (firstStart: number, firstEnd: number, secondStart: number, secondEnd: number): number =>
//   Math.min(firstEnd, secondEnd) - Math.max(firstStart, secondStart);

// interface WallCandidate {
//   room: DetectedRoom;
//   box: PixelBox;
//   wallLabel: WallLabel;
//   isHorizontal: boolean;
//   wallCoordinate: number;
//   distanceFromTag: number;
//   alongWallInPixels: number;
// }

// /**
//  * Puts every opening tag on the wall it sits on. A door in a wall shared by two rooms is added to both rooms.
//  * Returns the openings for each room, keyed by the room's reviewKey.
//  */
// export const assignOpeningsToRooms = (
//   rooms: DetectedRoom[],
//   tags: OpeningTag[],
//   schedule: OpeningSchedule,
//   millimetresPerPixel: number,
//   pixelMap: PlanPixelMap | null
// ): Map<number, AssignedOpening[]> => {
//   const openingsByRoom = new Map<number, AssignedOpening[]>();
//   if (!millimetresPerPixel || tags.length === 0) return openingsByRoom;
//   const tagDistanceLimit = 520 / millimetresPerPixel;
//   const boxMargin = 100 / millimetresPerPixel;
//   const sharedWallBand = 350 / millimetresPerPixel;
//   const roomsWithBoxes = rooms
//     .filter((room) => room.isSelected && room.width >= 900 && room.depth >= 900)
//     .map((room) => ({ room, box: roomBoxOnPage(room, millimetresPerPixel) }))
//     .filter((entry): entry is { room: DetectedRoom; box: PixelBox } => entry.box !== null);

//   const wallCandidatesFor = (tag: OpeningTag): WallCandidate[] => {
//     const candidates: WallCandidate[] = [];
//     for (const { room, box } of roomsWithBoxes) {
//       const isWithinWidth = tag.centreX >= box.left - boxMargin && tag.centreX <= box.right + boxMargin;
//       const isWithinDepth = tag.centreY >= box.top - boxMargin && tag.centreY <= box.bottom + boxMargin;
//       if (isWithinWidth) {
//         candidates.push({ room, box, wallLabel: "A", isHorizontal: true, wallCoordinate: box.top, distanceFromTag: Math.abs(tag.centreY - box.top), alongWallInPixels: tag.centreX - box.left });
//         candidates.push({ room, box, wallLabel: "C", isHorizontal: true, wallCoordinate: box.bottom, distanceFromTag: Math.abs(tag.centreY - box.bottom), alongWallInPixels: tag.centreX - box.left });
//       }
//       if (isWithinDepth) {
//         candidates.push({ room, box, wallLabel: "B", isHorizontal: false, wallCoordinate: box.left, distanceFromTag: Math.abs(tag.centreX - box.left), alongWallInPixels: tag.centreY - box.top });
//         candidates.push({ room, box, wallLabel: "D", isHorizontal: false, wallCoordinate: box.right, distanceFromTag: Math.abs(tag.centreX - box.right), alongWallInPixels: tag.centreY - box.top });
//       }
//     }
//     return candidates;
//   };

//   const placements: { tag: OpeningTag; candidate: WallCandidate; tagDistance: number }[] = [];
//   for (const tag of tags) {
//     const candidates = wallCandidatesFor(tag);
//     if (candidates.length === 0) continue;
//     const nearest = candidates.reduce((closest, candidate) => (candidate.distanceFromTag < closest.distanceFromTag ? candidate : closest));
//     if (nearest.distanceFromTag > tagDistanceLimit) continue;
//     const roomsAlreadyUsed = new Set<DetectedRoom>();
//     for (const candidate of candidates) {
//       if (candidate.isHorizontal !== nearest.isHorizontal || Math.abs(candidate.wallCoordinate - nearest.wallCoordinate) > sharedWallBand || roomsAlreadyUsed.has(candidate.room)) continue;
//       roomsAlreadyUsed.add(candidate.room);
//       placements.push({ tag, candidate, tagDistance: nearest.distanceFromTag });
//     }
//   }
//   placements.sort((first, second) => first.tagDistance - second.tagDistance);

//   for (const { tag, candidate } of placements) {
//     const specification = openingSpecificationFor(tag.code, schedule);
//     const { room, box, wallLabel } = candidate;
//     const wallLength = isWallAlongWidth(wallLabel) ? room.width : room.depth;
//     let openingWidth = Math.min(specification.width, wallLength - 100);
//     let centreAlongWall = Math.max(0, candidate.alongWallInPixels * millimetresPerPixel);
//     let isSnappedToWallGap = false;
//     const wallGap = pixelMap ? findWallGap(pixelMap, box, wallLabel, centreAlongWall, openingWidth, millimetresPerPixel) : null;
//     if (wallGap) {
//       centreAlongWall = wallGap.centreAlongWall;
//       isSnappedToWallGap = true;
//       if (specification.sizeSource === "standardSize" && (specification.openingType === "door" || specification.openingType === "openArch")) {
//         openingWidth = Math.min(wallLength - 100, Math.round(wallGap.gapLength / 50) * 50);
//       }
//     }
//     const positionAlongWall = Math.round(Math.max(0, Math.min(wallLength - openingWidth, centreAlongWall - openingWidth / 2)) / 10) * 10;
//     const roomOpenings = openingsByRoom.get(room.reviewKey) ?? [];
//     const overlapsExisting = roomOpenings.some(
//       (existing) => existing.wallLabel === wallLabel && rangesOverlap(existing.positionAlongWall, existing.positionAlongWall + existing.width, positionAlongWall, positionAlongWall + openingWidth) > 0
//     );
//     if (overlapsExisting) continue;
//     roomOpenings.push({
//       code: tag.code,
//       wallLabel,
//       openingType: specification.openingType,
//       positionAlongWall,
//       width: Math.round(openingWidth),
//       height: specification.height,
//       sillHeight: specification.sillHeight,
//       isSnappedToWallGap,
//       sizeSource: specification.sizeSource,
//     });
//     openingsByRoom.set(room.reviewKey, roomOpenings);
//   }
//   return openingsByRoom;
// };




import type { OpeningType, WallLabel } from "../types/studio.types";
import { parseDimension } from "./lengthParsing";
import { isSameTextDirection } from "./roomTextReader";
import { roomBoxOnPage } from "./wallFitting";
import type {
  AssignedOpening,
  DetectedRoom,
  OpeningSchedule,
  OpeningSpecification,
  OpeningTag,
  PixelBox,
  PlanPixelMap,
  PlanTextItem,
} from "./planReader.types";

/** Tags used on Indian residential plans: MD main door, PD pooja door, D door, SD sliding door, W window, KW kitchen window, V ventilator… */
// const OPENING_TAG_PATTERN = /^(MD|PD|VD|SD|FD|FW|KW|SW|KV|D|W|V)(\d{1,2}(?:\.\d)?)?[*'’]*$/;
// const SCHEDULE_LINE_PATTERN = /^((?:MD|PD|VD|SD|FD|FW|KW|SW|KV|D|W|V)(?:\d{1,2}(?:\.\d)?)?)[*'’]*\s*[-–:=]\s*(.+)$/;
//////////////////////////////CHANGES STARTED////////////////////////////
// OP / OP0 / OP1 = an opening with no shutter (open passage / arch, drawn with dashed lines), LW = louvered window.
// Before, "OP0" between the living and the foyer was not read, so that wall was built solid.
const OPENING_TAG_PATTERN = /^(MD|PD|VD|SD|FD|FW|KW|SW|KV|LW|OP|D|W|V)(\d{1,2}(?:\.\d)?)?[*'’]*$/;
const SCHEDULE_LINE_PATTERN = /^((?:MD|PD|VD|SD|FD|FW|KW|SW|KV|LW|OP|D|W|V)(?:\d{1,2}(?:\.\d)?)?)[*'’]*\s*[-–:=]\s*(.+)$/;

/** True for a tag this reader understands ("D1", "MD", "OP0"…). */
export const isOpeningTagCode = (code: string): boolean => OPENING_TAG_PATTERN.test(code.trim().toUpperCase());
///////////////////////////////CHAGNES ENDED////////////////////////////////////

/** Standard sizes used when the plan has no schedule: [type, width, height] in mm. */
const STANDARD_OPENING_SIZES: Record<string, [OpeningType, number, number]> = {
  MD: ["door", 1050, 2100],
  PD: ["door", 750, 2100],
  VD: ["door", 600, 2100],
  D: ["door", 900, 2100],
  SD: ["slidingDoor", 1800, 2100],
  FD: ["slidingDoor", 1800, 2100],
  FW: ["slidingDoor", 1500, 2100],
  W: ["window", 1200, 1200],
  SW: ["window", 1200, 1200],
  KW: ["window", 1200, 1000],
  V: ["ventilator", 600, 450],
  KV: ["ventilator", 600, 450],
  //////////////////////////////CHANGES STARTED////////////////////////////
  // Open passage: the width is taken from the gap in the wall when it is found (as for doors).
  OP: ["openArch", 900, 2100],
  LW: ["window", 900, 1200],
  ///////////////////////////////CHAGNES ENDED////////////////////////////////////
};

const LINTEL_HEIGHT = 2100;

export const normaliseOpeningCode = (code: string): string => code.toUpperCase().replace(/[*'’\s]/g, "");

const openingTypeFromDescription = (description: string, fallbackType: OpeningType): OpeningType => {
  const text = description.toLowerCase();
  if (/sliding door|french|patio/.test(text)) return "slidingDoor";
  if (/door/.test(text)) return "door";
  if (/vent|exhaust|louver|louvre/.test(text)) return "ventilator";
  if (/window/.test(text)) return "window";
  if (/arch|opening|passage/.test(text)) return "openArch";
  return fallbackType;
};

/** Sill height: doors start at the floor; windows sit at 900 mm unless tall; ventilators sit just under the lintel. */
export const sillHeightFor = (openingType: OpeningType, openingHeight: number): number => {
  if (openingType === "door" || openingType === "slidingDoor" || openingType === "openArch") return 0;
  if (openingType === "ventilator") return Math.max(0, LINTEL_HEIGHT - openingHeight);
  if (openingHeight >= 1700 || openingHeight + 900 > 2250) return Math.max(0, LINTEL_HEIGHT - openingHeight);
  return 900;
};

const standardSizeFor = (code: string): [OpeningType, number, number] => {
  const prefix = normaliseOpeningCode(code).replace(/[\d.]+$/, "");
  return STANDARD_OPENING_SIZES[prefix] ?? STANDARD_OPENING_SIZES.D;
};

/** Size and type for an opening code: from the plan's schedule when it is there, otherwise the standard size. */
export const openingSpecificationFor = (code: string, schedule: OpeningSchedule): OpeningSpecification => {
  const scheduled = schedule[normaliseOpeningCode(code)];
  if (scheduled) return scheduled;
  const [openingType, width, height] = standardSizeFor(code);
  return { openingType, width, height, sillHeight: sillHeightFor(openingType, height), sizeSource: "standardSize", description: "" };
};

const positionAlongText = (fromItem: PlanTextItem, toItem: PlanTextItem): { along: number; across: number } => {
  const angleInRadians = (fromItem.angleDegrees * Math.PI) / 180;
  const deltaX = toItem.centreX - fromItem.centreX;
  const deltaY = toItem.centreY - fromItem.centreY;
  return {
    along: deltaX * Math.cos(angleInRadians) + deltaY * Math.sin(angleInRadians),
    across: -deltaX * Math.sin(angleInRadians) + deltaY * Math.cos(angleInRadians),
  };
};

const addScheduleEntry = (schedule: OpeningSchedule, code: string, sizeText: string, description: string): boolean => {
  const dimension = parseDimension(sizeText);
  if (!dimension) return false;
  const normalisedCode = normaliseOpeningCode(code);
  const openingType = openingTypeFromDescription(description, standardSizeFor(normalisedCode)[0]);
  schedule[normalisedCode] = {
    openingType,
    width: dimension.firstLength,
    height: dimension.secondLength,
    sillHeight: sillHeightFor(openingType, dimension.secondLength),
    sizeSource: "schedule",
    description: description.replace(dimension.matchedText, "").trim(),
  };
  return true;
};

/**
 * Finds opening tags drawn on the plan and the door/window schedule.
 * Schedule lines look like "D1 - DOOR 3'0\" X 7'0\"" (one text item) or a code, words and a size on one row.
 * Run after `roomsFromText`, so sizes already used for rooms are skipped.
 */
export const openingsFromText = (textItems: PlanTextItem[]): { tags: OpeningTag[]; schedule: OpeningSchedule } => {
  const schedule: OpeningSchedule = {};
  const tags: OpeningTag[] = [];
  const sizeItems = textItems.filter((item) => !item.isUsedForRoom && parseDimension(item.text) !== null);
  for (const item of textItems) {
    const text = item.text.trim();
    const scheduleLine = text.match(SCHEDULE_LINE_PATTERN);
    if (scheduleLine && addScheduleEntry(schedule, scheduleLine[1], scheduleLine[2], scheduleLine[2])) continue;
    if (!OPENING_TAG_PATTERN.test(text)) continue;
    const code = normaliseOpeningCode(text);

    // A tag followed on the same row by words and a size is a schedule row split into several text items.
    let nearestSizeOnRow: { sizeItem: PlanTextItem; along: number } | null = null;
    for (const sizeItem of sizeItems) {
      if (sizeItem === item || !isSameTextDirection(item, sizeItem)) continue;
      const offset = positionAlongText(item, sizeItem);
      const largestFontSize = Math.max(item.fontSize, sizeItem.fontSize);
      if (Math.abs(offset.across) < largestFontSize * 0.7 && offset.along > 0 && offset.along < largestFontSize * 45) {
        if (!nearestSizeOnRow || offset.along < nearestSizeOnRow.along) nearestSizeOnRow = { sizeItem, along: offset.along };
      }
    }
    if (nearestSizeOnRow) {
      const rowLimit = nearestSizeOnRow.along;
      const description = textItems
        .filter((otherItem) => otherItem !== item && otherItem !== nearestSizeOnRow?.sizeItem && isSameTextDirection(item, otherItem))
        .filter((otherItem) => !parseDimension(otherItem.text) && /[A-Za-z]{3}/.test(otherItem.text))
        .filter((otherItem) => {
          const offset = positionAlongText(item, otherItem);
          return Math.abs(offset.across) < Math.max(item.fontSize, otherItem.fontSize) * 0.7 && offset.along > 0 && offset.along < rowLimit;
        })
        .map((otherItem) => otherItem.text.trim())
        .join(" ");
      if (description && addScheduleEntry(schedule, code, nearestSizeOnRow.sizeItem.text, description)) continue;
    }
    tags.push({ code, centreX: item.centreX, centreY: item.centreY, fontSize: item.fontSize });
  }
  return { tags, schedule };
};

const isWallAlongWidth = (wallLabel: WallLabel): boolean => wallLabel === "A" || wallLabel === "C";

/**
 * Looks along one wall of a room box for a gap with no wall lines (where the door or window is drawn),
 * close to where the tag says it is. Returns the gap centre and length in mm along the wall, or null.
 */
export const findWallGap = (
  pixelMap: PlanPixelMap,
  box: PixelBox,
  wallLabel: WallLabel,
  expectedCentreAlongWall: number,
  expectedWidth: number,
  millimetresPerPixel: number
): { centreAlongWall: number; gapLength: number } | null => {
  const outwardReach = Math.max(3, 250 / millimetresPerPixel);
  const inwardReach = Math.max(1, 30 / millimetresPerPixel);
  const wallLengthInPixels = isWallAlongWidth(wallLabel) ? box.right - box.left : box.bottom - box.top;
  const darkFractionProfile: number[] = [];
  const isDarkAt = (pixelX: number, pixelY: number): number => {
    const roundedX = Math.round(pixelX);
    const roundedY = Math.round(pixelY);
    if (roundedX < 0 || roundedY < 0 || roundedX >= pixelMap.width || roundedY >= pixelMap.height) return 0;
    return pixelMap.darkPixels[roundedY * pixelMap.width + roundedX];
  };
  for (let along = 0; along <= wallLengthInPixels; along += 1) {
    let darkCount = 0;
    let sampleCount = 0;
    for (let across = -outwardReach; across <= inwardReach; across += 1) {
      let pixelX = 0;
      let pixelY = 0;
      if (wallLabel === "A") {
        pixelX = box.left + along;
        pixelY = box.top + across;
      } else if (wallLabel === "C") {
        pixelX = box.left + along;
        pixelY = box.bottom - across;
      } else if (wallLabel === "B") {
        pixelX = box.left + across;
        pixelY = box.top + along;
      } else {
        pixelX = box.right - across;
        pixelY = box.top + along;
      }
      darkCount += isDarkAt(pixelX, pixelY);
      sampleCount += 1;
    }
    darkFractionProfile.push(darkCount / sampleCount);
  }
  const sortedProfile = [...darkFractionProfile].sort((first, second) => first - second);
  const typicalWallDarkness = sortedProfile[Math.floor(sortedProfile.length * 0.6)];
  if (typicalWallDarkness < 0.06) return null;

  const gapRuns: [number, number][] = [];
  let runStart = -1;
  for (let along = 0; along <= darkFractionProfile.length; along += 1) {
    const isGap = along < darkFractionProfile.length && darkFractionProfile[along] < typicalWallDarkness * 0.3;
    if (isGap && runStart < 0) runStart = along;
    if (!isGap && runStart >= 0) {
      gapRuns.push([runStart, along]);
      runStart = -1;
    }
  }
  const expectedWidthInPixels = expectedWidth / millimetresPerPixel;
  const expectedCentreInPixels = expectedCentreAlongWall / millimetresPerPixel;
  let bestGap: { distance: number; centre: number; length: number } | null = null;
  for (const [gapStart, gapEnd] of gapRuns) {
    const gapLength = gapEnd - gapStart;
    const gapCentre = (gapStart + gapEnd) / 2;
    if (gapLength < expectedWidthInPixels * 0.55 || gapLength > expectedWidthInPixels * 1.8) continue;
    const distance = Math.abs(gapCentre - expectedCentreInPixels);
    if (distance > expectedWidthInPixels / 2 + 900 / millimetresPerPixel) continue;
    if (!bestGap || distance < bestGap.distance) bestGap = { distance, centre: gapCentre, length: gapLength };
  }
  return bestGap ? { centreAlongWall: bestGap.centre * millimetresPerPixel, gapLength: bestGap.length * millimetresPerPixel } : null;
};

const rangesOverlap = (firstStart: number, firstEnd: number, secondStart: number, secondEnd: number): number =>
  Math.min(firstEnd, secondEnd) - Math.max(firstStart, secondStart);

interface WallCandidate {
  room: DetectedRoom;
  box: PixelBox;
  wallLabel: WallLabel;
  isHorizontal: boolean;
  wallCoordinate: number;
  distanceFromTag: number;
  alongWallInPixels: number;
}

/**
 * Puts every opening tag on the wall it sits on. A door in a wall shared by two rooms is added to both rooms.
 * Returns the openings for each room, keyed by the room's reviewKey.
 */
export const assignOpeningsToRooms = (
  rooms: DetectedRoom[],
  tags: OpeningTag[],
  schedule: OpeningSchedule,
  millimetresPerPixel: number,
  pixelMap: PlanPixelMap | null
): Map<number, AssignedOpening[]> => {
  const openingsByRoom = new Map<number, AssignedOpening[]>();
  if (!millimetresPerPixel || tags.length === 0) return openingsByRoom;
  const tagDistanceLimit = 520 / millimetresPerPixel;
  const boxMargin = 100 / millimetresPerPixel;
  const sharedWallBand = 350 / millimetresPerPixel;
  const roomsWithBoxes = rooms
    .filter((room) => room.isSelected && room.width >= 900 && room.depth >= 900)
    .map((room) => ({ room, box: roomBoxOnPage(room, millimetresPerPixel) }))
    .filter((entry): entry is { room: DetectedRoom; box: PixelBox } => entry.box !== null);

  const wallCandidatesFor = (tag: OpeningTag): WallCandidate[] => {
    const candidates: WallCandidate[] = [];
    for (const { room, box } of roomsWithBoxes) {
      const isWithinWidth = tag.centreX >= box.left - boxMargin && tag.centreX <= box.right + boxMargin;
      const isWithinDepth = tag.centreY >= box.top - boxMargin && tag.centreY <= box.bottom + boxMargin;
      if (isWithinWidth) {
        candidates.push({ room, box, wallLabel: "A", isHorizontal: true, wallCoordinate: box.top, distanceFromTag: Math.abs(tag.centreY - box.top), alongWallInPixels: tag.centreX - box.left });
        candidates.push({ room, box, wallLabel: "C", isHorizontal: true, wallCoordinate: box.bottom, distanceFromTag: Math.abs(tag.centreY - box.bottom), alongWallInPixels: tag.centreX - box.left });
      }
      if (isWithinDepth) {
        candidates.push({ room, box, wallLabel: "B", isHorizontal: false, wallCoordinate: box.left, distanceFromTag: Math.abs(tag.centreX - box.left), alongWallInPixels: tag.centreY - box.top });
        candidates.push({ room, box, wallLabel: "D", isHorizontal: false, wallCoordinate: box.right, distanceFromTag: Math.abs(tag.centreX - box.right), alongWallInPixels: tag.centreY - box.top });
      }
    }
    return candidates;
  };

  const placements: { tag: OpeningTag; candidate: WallCandidate; tagDistance: number }[] = [];
  for (const tag of tags) {
    const candidates = wallCandidatesFor(tag);
    if (candidates.length === 0) continue;
    const nearest = candidates.reduce((closest, candidate) => (candidate.distanceFromTag < closest.distanceFromTag ? candidate : closest));
    if (nearest.distanceFromTag > tagDistanceLimit) continue;
    const roomsAlreadyUsed = new Set<DetectedRoom>();
    for (const candidate of candidates) {
      if (candidate.isHorizontal !== nearest.isHorizontal || Math.abs(candidate.wallCoordinate - nearest.wallCoordinate) > sharedWallBand || roomsAlreadyUsed.has(candidate.room)) continue;
      roomsAlreadyUsed.add(candidate.room);
      placements.push({ tag, candidate, tagDistance: nearest.distanceFromTag });
    }
  }
  placements.sort((first, second) => first.tagDistance - second.tagDistance);

  for (const { tag, candidate } of placements) {
    const specification = openingSpecificationFor(tag.code, schedule);
    const { room, box, wallLabel } = candidate;
    const wallLength = isWallAlongWidth(wallLabel) ? room.width : room.depth;
    let openingWidth = Math.min(specification.width, wallLength - 100);
    let centreAlongWall = Math.max(0, candidate.alongWallInPixels * millimetresPerPixel);
    let isSnappedToWallGap = false;
    const wallGap = pixelMap ? findWallGap(pixelMap, box, wallLabel, centreAlongWall, openingWidth, millimetresPerPixel) : null;
    if (wallGap) {
      centreAlongWall = wallGap.centreAlongWall;
      isSnappedToWallGap = true;
      if (specification.sizeSource === "standardSize" && (specification.openingType === "door" || specification.openingType === "openArch")) {
        openingWidth = Math.min(wallLength - 100, Math.round(wallGap.gapLength / 50) * 50);
      }
    }
    const positionAlongWall = Math.round(Math.max(0, Math.min(wallLength - openingWidth, centreAlongWall - openingWidth / 2)) / 10) * 10;
    const roomOpenings = openingsByRoom.get(room.reviewKey) ?? [];
    const overlapsExisting = roomOpenings.some(
      (existing) => existing.wallLabel === wallLabel && rangesOverlap(existing.positionAlongWall, existing.positionAlongWall + existing.width, positionAlongWall, positionAlongWall + openingWidth) > 0
    );
    if (overlapsExisting) continue;
    roomOpenings.push({
      code: tag.code,
      wallLabel,
      openingType: specification.openingType,
      positionAlongWall,
      width: Math.round(openingWidth),
      height: specification.height,
      sillHeight: specification.sillHeight,
      isSnappedToWallGap,
      sizeSource: specification.sizeSource,
    });
    openingsByRoom.set(room.reviewKey, roomOpenings);
  }
  return openingsByRoom;
};
