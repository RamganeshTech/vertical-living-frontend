// import { FLOOR_FINISHES } from "../catalog/finishCatalog";
// import { ROOM_THEMES } from "../catalog/roomThemes";
// import { layersForFinish } from "../editor/editorModel";
// import { DEFAULT_WALL_HEIGHT_MILLIMETRES } from "../types/studioEnums";
// import type { ImportedCeilingPayload, ImportedFloorPayload, ImportedOpeningPayload, ImportedRoomPayload, ImportedWallPayload } from "../types/studioApi.types";
// import type { RoomKind, WallLabel } from "../types/studio.types";
// import type { AssignedOpening, DetectedRoom } from "./planReader.types";
// import { suggestFurnitureForRoom } from "./suggestedFurniture";
// import { roomBoxOnPage } from "./wallFitting";

// /** Smallest room side the studio accepts (mm). Smaller boxes are usually shafts or ducts. */
// export const MINIMUM_IMPORTED_ROOM_SIDE = 900;

// const ROOM_KIND_ORDER: RoomKind[] = ["living", "dining", "kitchen", "bedroom", "kidsRoom", "study", "pooja", "foyer", "utility", "bathroom", "balcony", "other"];
// export interface RoomPayloadOptions {
//   millimetresPerPixel: number;
//   openingsByRoom: Map<number, AssignedOpening[]>;
//   addOpenings: boolean;
//   addSuggestedFurniture: boolean;
// }

// export const isRoomReadyToCreate = (room: DetectedRoom): boolean =>
//   room.isSelected && room.width >= MINIMUM_IMPORTED_ROOM_SIDE && room.depth >= MINIMUM_IMPORTED_ROOM_SIDE && room.name.trim().length > 0;

// /** Walls with the colourful starting look for the room type (see catalog/roomThemes.ts). */
// const buildWalls = (room: DetectedRoom): ImportedWallPayload[] =>
//   (["A", "B", "C", "D"] as WallLabel[]).map((label) => ({
//     label,
//     length: label === "A" || label === "C" ? Math.round(room.width) : Math.round(room.depth),
//     height: DEFAULT_WALL_HEIGHT_MILLIMETRES,
//     layers: layersForFinish(ROOM_THEMES[room.roomKind].walls[label], DEFAULT_WALL_HEIGHT_MILLIMETRES),
//   }));

// const buildFloor = (roomKind: RoomKind): ImportedFloorPayload => {
//   const floorTheme = ROOM_THEMES[roomKind].floor;
//   return {
//     finishType: floorTheme.finishType,
//     colour: floorTheme.colour,
//     tileWidth: floorTheme.tileWidth,
//     tileHeight: floorTheme.tileHeight,
//     wastagePercentage: FLOOR_FINISHES[floorTheme.finishType].defaultWastagePercentage,
//     skirting: { material: floorTheme.skirtingMaterial, skirtingHeight: floorTheme.skirtingHeight },
//   };
// };

// const buildCeiling = (roomKind: RoomKind): ImportedCeilingPayload => {
//   const ceilingTheme = ROOM_THEMES[roomKind].ceiling;
//   return {
//     ceilingType: ceilingTheme.ceilingType,
//     colour: ceilingTheme.colour,
//     levelFromFloor: DEFAULT_WALL_HEIGHT_MILLIMETRES - (ceilingTheme.ceilingType === "none" ? 0 : ceilingTheme.dropBelowWallHeight),
//     bandWidth: ceilingTheme.bandWidth,
//     hasCoveLight: ceilingTheme.hasCoveLight,
//   };
// };

// const toOpeningPayload = (opening: AssignedOpening): ImportedOpeningPayload => ({
//   code: opening.code,
//   wallLabel: opening.wallLabel,
//   openingType: opening.openingType,
//   positionAlongWall: opening.positionAlongWall,
//   width: opening.width,
//   height: opening.height,
//   sillHeight: opening.sillHeight,
//   isIncludedInQuote: false,
// });

// /** Turns the reviewed rooms into the rooms the backend saves, ordered living → kitchen → bedrooms → service rooms. */
// export const buildImportedRooms = (rooms: DetectedRoom[], options: RoomPayloadOptions): ImportedRoomPayload[] => {
//   const roomsToCreate = rooms
//     .filter(isRoomReadyToCreate)
//     .sort((firstRoom, secondRoom) => ROOM_KIND_ORDER.indexOf(firstRoom.roomKind) - ROOM_KIND_ORDER.indexOf(secondRoom.roomKind));
//   const boxes = roomsToCreate.map((room) => roomBoxOnPage(room, options.millimetresPerPixel));
//   let smallestLeft = Infinity;
//   let smallestTop = Infinity;
//   for (const box of boxes) {
//     if (!box || !options.millimetresPerPixel) continue;
//     smallestLeft = Math.min(smallestLeft, box.left * options.millimetresPerPixel);
//     smallestTop = Math.min(smallestTop, box.top * options.millimetresPerPixel);
//   }

//   return roomsToCreate.map((room, roomIndex) => {
//     const box = boxes[roomIndex];
//     const openings = options.addOpenings ? (options.openingsByRoom.get(room.reviewKey) ?? []).map(toOpeningPayload) : [];
//     const suggestion = options.addSuggestedFurniture ? suggestFurnitureForRoom(room.roomKind, room.width, room.depth, openings) : null;
//     const hasPosition = box !== null && options.millimetresPerPixel > 0 && Number.isFinite(smallestLeft);
//     return {
//       name: room.name.trim().slice(0, 120),
//       roomKind: room.roomKind,
//       layoutTemplate: suggestion ? suggestion.layoutTemplate : "empty",
//       width: Math.round(room.width),
//       depth: Math.round(room.depth),
//       wallHeight: DEFAULT_WALL_HEIGHT_MILLIMETRES,
//       floorPlanPositionX: hasPosition && box ? Math.round(box.left * options.millimetresPerPixel - smallestLeft) : 0,
//       floorPlanPositionY: hasPosition && box ? Math.round(box.top * options.millimetresPerPixel - smallestTop) : 0,
//       planBox: box ? { left: Math.round(box.left), top: Math.round(box.top), width: Math.round(box.right - box.left), height: Math.round(box.bottom - box.top) } : null,
//       isManuallyDrawn: room.source === "drawnByUser",
//       walls: buildWalls(room),
//       floor: buildFloor(room.roomKind),
//       ceiling: buildCeiling(room.roomKind),
//       openings,
//       furniture: suggestion ? suggestion.furniture : [],
//     };
//   });
// };


//  md sir version



import { FLOOR_FINISHES } from "../catalog/finishCatalog";
import { ROOM_THEMES } from "../catalog/roomThemes";
import { layersForFinish } from "../editor/editorModel";
import { DEFAULT_WALL_HEIGHT_MILLIMETRES } from "../types/studioEnums";
import type { ImportedCeilingPayload, ImportedFloorPayload, ImportedOpeningPayload, ImportedRoomPayload, ImportedWallPayload } from "../types/studioApi.types";
import type { RoomKind, WallLabel } from "../types/studio.types";
import type { AssignedOpening, DetectedFurniture, DetectedRoom } from "./planReader.types";
// Furniture now comes only from the plan (labels inside each room) or from the user; no list per room type.
// import { suggestFurnitureForRoom } from "./suggestedFurniture";
//////////////////CHANGES STARTED //////////////////////////
import { suggestFurnitureForRoom } from "./suggestedFurniture";
/////////////////////////CHGNES ENDED/////////////////////////
import { layoutDetectedFurniture } from "./detectedFurnitureLayout";
import { roomBoxOnPage } from "./wallFitting";

/** Smallest room side the studio accepts (mm). Smaller boxes are usually shafts or ducts. */
export const MINIMUM_IMPORTED_ROOM_SIDE = 900;

const ROOM_KIND_ORDER: RoomKind[] = ["living", "dining", "kitchen", "bedroom", "kidsRoom", "study", "pooja", "foyer", "utility", "bathroom", "balcony", "other"];
export interface RoomPayloadOptions {
  millimetresPerPixel: number;
  openingsByRoom: Map<number, AssignedOpening[]>;
  addOpenings: boolean;
  /** Add the furniture found on the plan (and added in the popup). */
  addDetectedFurniture: boolean;
  /** Detected furniture by room reviewKey. */
  furnitureByRoom: Map<number, DetectedFurniture[]>;
  //////////////////CHANGES STARTED //////////////////////////
  /**
   * "plan" (default): the furniture found on the plan; a room with none gets the standard furniture of its type.
   * "default": every room gets the standard furniture of its type, whatever the plan shows.
   */
  furnitureMode?: "plan" | "default";
  /////////////////////////CHGNES ENDED/////////////////////////
}

export const isRoomReadyToCreate = (room: DetectedRoom): boolean =>
  room.isSelected && room.width >= MINIMUM_IMPORTED_ROOM_SIDE && room.depth >= MINIMUM_IMPORTED_ROOM_SIDE && room.name.trim().length > 0;

/** Walls with the colourful starting look for the room type (see catalog/roomThemes.ts). */
const buildWalls = (room: DetectedRoom): ImportedWallPayload[] =>
  (["A", "B", "C", "D"] as WallLabel[]).map((label) => ({
    label,
    length: label === "A" || label === "C" ? Math.round(room.width) : Math.round(room.depth),
    height: DEFAULT_WALL_HEIGHT_MILLIMETRES,
    layers: layersForFinish(ROOM_THEMES[room.roomKind].walls[label], DEFAULT_WALL_HEIGHT_MILLIMETRES),
  }));

const buildFloor = (roomKind: RoomKind): ImportedFloorPayload => {
  const floorTheme = ROOM_THEMES[roomKind].floor;
  return {
    finishType: floorTheme.finishType,
    colour: floorTheme.colour,
    tileWidth: floorTheme.tileWidth,
    tileHeight: floorTheme.tileHeight,
    wastagePercentage: FLOOR_FINISHES[floorTheme.finishType].defaultWastagePercentage,
    skirting: { material: floorTheme.skirtingMaterial, skirtingHeight: floorTheme.skirtingHeight },
  };
};

const buildCeiling = (roomKind: RoomKind): ImportedCeilingPayload => {
  const ceilingTheme = ROOM_THEMES[roomKind].ceiling;
  return {
    ceilingType: ceilingTheme.ceilingType,
    colour: ceilingTheme.colour,
    levelFromFloor: DEFAULT_WALL_HEIGHT_MILLIMETRES - (ceilingTheme.ceilingType === "none" ? 0 : ceilingTheme.dropBelowWallHeight),
    bandWidth: ceilingTheme.bandWidth,
    hasCoveLight: ceilingTheme.hasCoveLight,
  };
};

const toOpeningPayload = (opening: AssignedOpening): ImportedOpeningPayload => ({
  code: opening.code,
  wallLabel: opening.wallLabel,
  openingType: opening.openingType,
  positionAlongWall: opening.positionAlongWall,
  width: opening.width,
  height: opening.height,
  sillHeight: opening.sillHeight,
  isIncludedInQuote: false,
});

/** Turns the reviewed rooms into the rooms the backend saves, ordered living → kitchen → bedrooms → service rooms. */
export const buildImportedRooms = (rooms: DetectedRoom[], options: RoomPayloadOptions): ImportedRoomPayload[] => {
  const roomsToCreate = rooms
    .filter(isRoomReadyToCreate)
    .sort((firstRoom, secondRoom) => ROOM_KIND_ORDER.indexOf(firstRoom.roomKind) - ROOM_KIND_ORDER.indexOf(secondRoom.roomKind));
  const boxes = roomsToCreate.map((room) => roomBoxOnPage(room, options.millimetresPerPixel));
  let smallestLeft = Infinity;
  let smallestTop = Infinity;
  for (const box of boxes) {
    if (!box || !options.millimetresPerPixel) continue;
    smallestLeft = Math.min(smallestLeft, box.left * options.millimetresPerPixel);
    smallestTop = Math.min(smallestTop, box.top * options.millimetresPerPixel);
  }

  return roomsToCreate.map((room, roomIndex) => {
    const box = boxes[roomIndex];
    const openings = options.addOpenings ? (options.openingsByRoom.get(room.reviewKey) ?? []).map(toOpeningPayload) : [];
    // const suggestion = options.addSuggestedFurniture ? suggestFurnitureForRoom(room.roomKind, room.width, room.depth, openings) : null;
//////////////////CHANGES STARTED //////////////////////////
    // const furniture = options.addDetectedFurniture
    //   ? layoutDetectedFurniture(options.furnitureByRoom.get(room.reviewKey) ?? [], Math.round(room.width), Math.round(room.depth), box, options.millimetresPerPixel)
    //   : [];
    // Furniture found on the plan; a room with none (or "Load studio with default furniture") gets the standard set
    // of its type: living → TV unit, bookshelves, crockery; bedroom → bed, bedside tables, 3 wardrobes + 3 lofts …
    const isDefaultMode = options.furnitureMode === "default";
    const planFurniture = options.addDetectedFurniture && !isDefaultMode
      ? layoutDetectedFurniture(options.furnitureByRoom.get(room.reviewKey) ?? [], Math.round(room.width), Math.round(room.depth), box, options.millimetresPerPixel)
      : [];
    const suggestion = isDefaultMode || (options.addDetectedFurniture && planFurniture.length === 0)
      ? suggestFurnitureForRoom(room.roomKind, Math.round(room.width), Math.round(room.depth), openings)
      : null;
    const furniture = suggestion && suggestion.furniture.length > 0 ? suggestion.furniture : planFurniture;
/////////////////////////CHGNES ENDED/////////////////////////
    const hasPosition = box !== null && options.millimetresPerPixel > 0 && Number.isFinite(smallestLeft);
    return {
      name: room.name.trim().slice(0, 120),
      roomKind: room.roomKind,
//////////////////CHANGES STARTED //////////////////////////
      // layoutTemplate: "empty",
      layoutTemplate: suggestion && suggestion.furniture.length > 0 ? suggestion.layoutTemplate : "empty",
/////////////////////////CHGNES ENDED/////////////////////////

      width: Math.round(room.width),
      depth: Math.round(room.depth),
      wallHeight: DEFAULT_WALL_HEIGHT_MILLIMETRES,
      floorPlanPositionX: hasPosition && box ? Math.round(box.left * options.millimetresPerPixel - smallestLeft) : 0,
      floorPlanPositionY: hasPosition && box ? Math.round(box.top * options.millimetresPerPixel - smallestTop) : 0,
      planBox: box ? { left: Math.round(box.left), top: Math.round(box.top), width: Math.round(box.right - box.left), height: Math.round(box.bottom - box.top) } : null,
      isManuallyDrawn: room.source === "drawnByUser",
      walls: buildWalls(room),
      floor: buildFloor(room.roomKind),
      ceiling: buildCeiling(room.roomKind),
      openings,
      furniture,

    };
  });
};
