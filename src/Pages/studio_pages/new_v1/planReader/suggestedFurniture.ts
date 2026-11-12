import { ACCESSORY_LABELS, FURNITURE_CATALOG } from "../catalog/furnitureCatalog";
import { isSpaceSlot, layoutsForRoomKind } from "../catalog/roomTemplates";
import type { TemplateSlot } from "../catalog/roomTemplates";
import { boxesOverlap, boxOfShape, doorSwingBoxes } from "../editor/furnitureLayout";
import type { LayoutBox } from "../editor/furnitureLayout";
import type { ImportedFurniturePayload, ImportedOpeningPayload } from "../types/studioApi.types";
import type { RoomKind, RoomLayoutTemplate, WallLabel, WallRow } from "../types/studio.types";

const WALL_ORDER: WallLabel[] = ["A", "B", "C", "D"];
const MINIMUM_OVERLAP_TO_CLASH = 20;
const BED_CLEARANCE_AT_FOOT = 300;
const SPACE_HEIGHTS: Record<"lowerSpace" | "upperSpace", { heightFromFloor: number; height: number; wallRow: WallRow }> = {
  lowerSpace: { heightFromFloor: 0, height: 820, wallRow: "lower" },
  upperSpace: { heightFromFloor: 1450, height: 720, wallRow: "upper" },
};

interface PlacedSlot {
  slot: TemplateSlot;
  wallLabel: WallLabel;
  wallRow: WallRow;
  positionAlongWall: number;
  heightFromFloor: number;
  height: number;
  depth: number;
  isSpace: boolean;
}

export interface SuggestedFurnitureResult {
  layoutTemplate: RoomLayoutTemplate;
  furniture: ImportedFurniturePayload[];
}

const wallLengthOf = (wallLabel: WallLabel, roomWidth: number, roomDepth: number): number => (wallLabel === "A" || wallLabel === "C" ? roomWidth : roomDepth);

const boxOfSlot = (placedSlot: PlacedSlot, roomWidth: number, roomDepth: number): LayoutBox =>
  boxOfShape(
    { width: roomWidth, depth: roomDepth },
    {
      placement: { placementType: "wall", wallLabel: placedSlot.wallLabel, wallRow: placedSlot.wallRow, positionAlongWall: placedSlot.positionAlongWall, positionX: 0, positionZ: 0, rotationDegrees: 0 },
      width: placedSlot.slot.width,
      depth: placedSlot.depth,
      height: placedSlot.height,
      heightFromFloor: placedSlot.heightFromFloor,
    }
  );

const overlapLength = (firstStart: number, firstEnd: number, secondStart: number, secondEnd: number): number =>
  Math.min(firstEnd, secondEnd) - Math.max(firstStart, secondStart);

const slotGeometry = (templateSlot: TemplateSlot): { wallRow: WallRow; heightFromFloor: number; height: number; depth: number; isSpace: boolean } | null => {
  if (templateSlot.slotType === "lowerSpace" || templateSlot.slotType === "upperSpace") {
    const space = SPACE_HEIGHTS[templateSlot.slotType];
    return { ...space, depth: 0, isSpace: true };
  }
  const catalogEntry = FURNITURE_CATALOG[templateSlot.slotType];
  if (!catalogEntry) return null;
  return { wallRow: catalogEntry.wallRow, heightFromFloor: catalogEntry.heightFromFloor, height: catalogEntry.height, depth: catalogEntry.depth, isSpace: false };
};

/** Turns a template so its wall A content faces another wall: 1 step moves A → B, B → C and so on. */
const turnSlots = (slots: TemplateSlot[], turnSteps: number): TemplateSlot[] =>
  slots.map((templateSlot) => ({ ...templateSlot, wallLabel: WALL_ORDER[(WALL_ORDER.indexOf(templateSlot.wallLabel) + turnSteps) % 4] }));

/**
 * Lays the slots of one wall and row end to end. Walls A and C start at the corners; walls B and D start
 * after the depth of any unit on A sitting in that corner, and stop before any unit on C in the other corner.
 */
const placeSlots = (slots: TemplateSlot[], roomWidth: number, roomDepth: number): PlacedSlot[] => {
  const placed: PlacedSlot[] = [];
  const cornerDepths = { startOfWallsBD: { lower: 0, upper: 0 }, endOfWallsBD: { lower: 0, upper: 0 } };
  const wallsInPlacingOrder: WallLabel[] = ["A", "C", "B", "D"];
  for (const wallLabel of wallsInPlacingOrder) {
    for (const wallRow of ["lower", "upper"] as const) {
      const rowSlots = slots
        .filter((templateSlot) => templateSlot.wallLabel === wallLabel)
        .map((templateSlot) => ({ templateSlot, geometry: slotGeometry(templateSlot) }))
        .filter((entry) => entry.geometry !== null && entry.geometry.wallRow === wallRow);
      const wallLength = wallLengthOf(wallLabel, roomWidth, roomDepth);
      const isSideWall = wallLabel === "B" || wallLabel === "D";
      const startOffset = isSideWall ? cornerDepths.startOfWallsBD[wallRow] : 0;
      const endOffset = isSideWall ? cornerDepths.endOfWallsBD[wallRow] : 0;
      const usableLength = wallLength - startOffset - endOffset;
      // Trim from the end until the row fits on the wall.
      const fittingSlots = [...rowSlots];
      while (fittingSlots.length > 0 && fittingSlots.reduce((total, entry) => total + entry.templateSlot.width, 0) > usableLength) fittingSlots.pop();
      let runningPosition = startOffset;
      for (const { templateSlot, geometry } of fittingSlots) {
        if (!geometry) continue;
        placed.push({
          slot: templateSlot,
          wallLabel,
          wallRow,
          positionAlongWall: runningPosition,
          heightFromFloor: geometry.heightFromFloor,
          height: geometry.height,
          depth: geometry.depth,
          isSpace: geometry.isSpace,
        });
        runningPosition += templateSlot.width;
      }
      if (wallLabel === "A" || wallLabel === "C") {
        const realUnits = placed.filter((placedSlot) => placedSlot.wallLabel === wallLabel && placedSlot.wallRow === wallRow && !placedSlot.isSpace && !FURNITURE_CATALOG[placedSlot.slot.slotType]?.isBed);
        const firstUnit = realUnits.find((placedSlot) => placedSlot.positionAlongWall === 0);
        const cornerDepth = firstUnit ? firstUnit.depth : 0;
        const lastUnit = realUnits.find((placedSlot) => Math.abs(placedSlot.positionAlongWall + placedSlot.slot.width - wallLength) < 10);
        if (wallLabel === "A") {
          cornerDepths.startOfWallsBD[wallRow] = Math.max(cornerDepth, lastUnit ? lastUnit.depth : 0);
        } else {
          cornerDepths.endOfWallsBD[wallRow] = Math.max(cornerDepth, lastUnit ? lastUnit.depth : 0);
        }
      }
    }
  }
  return placed;
};

/** Removes beds that would not leave 300 mm at their foot, and turns units that block a door or window into empty space. */
const clearRoomForUse = (placedSlots: PlacedSlot[], roomWidth: number, roomDepth: number, openings: ImportedOpeningPayload[]): PlacedSlot[] =>
  placedSlots
    .filter((placedSlot) => {
      const catalogEntry = FURNITURE_CATALOG[placedSlot.slot.slotType];
      if (!catalogEntry?.isBed) return true;
      const roomLengthInFrontOfWall = placedSlot.wallLabel === "A" || placedSlot.wallLabel === "C" ? roomDepth : roomWidth;
      return catalogEntry.depth <= roomLengthInFrontOfWall - BED_CLEARANCE_AT_FOOT;
    })
    .map((placedSlot) => {
      if (placedSlot.isSpace) return placedSlot;
      const blocksOpening = openings.some(
        (opening) =>
          opening.wallLabel === placedSlot.wallLabel &&
          overlapLength(placedSlot.positionAlongWall, placedSlot.positionAlongWall + placedSlot.slot.width, opening.positionAlongWall, opening.positionAlongWall + opening.width) > MINIMUM_OVERLAP_TO_CLASH &&
          overlapLength(placedSlot.heightFromFloor, placedSlot.heightFromFloor + placedSlot.height, opening.sillHeight, opening.sillHeight + opening.height) > MINIMUM_OVERLAP_TO_CLASH
      );
      // A unit starting below 1.2 m that stands in the space a door needs (also on the wall beside the door) becomes space.
      const slotBox = boxOfSlot(placedSlot, roomWidth, roomDepth);
      const blocksDoorway = slotBox.minimumY < 1200 && doorSwingBoxes({ width: roomWidth, depth: roomDepth, openings }).some((swing) => boxesOverlap({ ...slotBox, minimumY: 0 }, swing.box));
      return blocksOpening || blocksDoorway ? { ...placedSlot, isSpace: true } : placedSlot;
    })
    .map((placedSlot, _index, allSlots) => {
      // Upper units never hang where a tall unit (wardrobe, tall storage) rises, on the same wall or round the corner.
      if (placedSlot.isSpace || placedSlot.wallRow !== "upper") return placedSlot;
      const upperBox = boxOfSlot(placedSlot, roomWidth, roomDepth);
      const hitsTallUnit = allSlots.some((other) => !other.isSpace && other.wallRow === "lower" && boxesOverlap(upperBox, boxOfSlot(other, roomWidth, roomDepth)));
      return hitsTallUnit ? { ...placedSlot, isSpace: true } : placedSlot;
    });

/** Bigger is better: total width of real units, with beds and sinks counting three times. */
const scoreLayout = (placedSlots: PlacedSlot[]): number =>
  placedSlots.reduce((total, placedSlot) => {
    if (placedSlot.isSpace) return total;
    const catalogEntry = FURNITURE_CATALOG[placedSlot.slot.slotType];
    const weight = catalogEntry?.isBed || catalogEntry?.isSink ? 3 : 1;
    return total + placedSlot.slot.width * weight;
  }, 0);

const toFurniturePayload = (placedSlot: PlacedSlot, unitNumber: number): ImportedFurniturePayload | null => {
  const catalogEntry = FURNITURE_CATALOG[placedSlot.slot.slotType];
  if (!catalogEntry) return null;
  const accessoryTypes = placedSlot.slot.accessoryTypes ?? catalogEntry.defaultAccessoryTypes;
  return {
    code: `U${unitNumber}`,
    furnitureType: catalogEntry.furnitureType,
    placement: {
      placementType: "wall",
      wallLabel: placedSlot.wallLabel,
      wallRow: placedSlot.wallRow,
      positionAlongWall: placedSlot.positionAlongWall,
      positionX: 0,
      positionZ: 0,
      rotationDegrees: 0,
    },
    width: placedSlot.slot.width,
    height: catalogEntry.height,
    depth: catalogEntry.depth,
    heightFromFloor: catalogEntry.heightFromFloor,
    headboardHeight: catalogEntry.headboardHeight,
    shutterType: placedSlot.slot.shutterType ?? catalogEntry.defaultShutterType,
    shelfCount: catalogEntry.shelfCount,
    drawerCount: catalogEntry.drawerCount,
    hasHangingRod: catalogEntry.hasHangingRod,
    hasHydraulicLift: accessoryTypes.includes("hydraulicLift"),
    hasUpholsteredHeadboard: placedSlot.slot.hasUpholsteredHeadboard ?? false,
    accessories: accessoryTypes
      .filter((accessoryType) => accessoryType !== "hydraulicLift")
      .map((accessoryType) => ({ accessoryType, label: ACCESSORY_LABELS[accessoryType] ?? accessoryType })),
  };
};

/**
 * Suggested modular furniture for one room: every layout for the room type, turned to face each of the four walls,
 * trimmed to the real wall lengths and kept clear of doors and windows. The layout that keeps the most furniture wins.
 */
export const suggestFurnitureForRoom = (
  roomKind: RoomKind,
  roomWidth: number,
  roomDepth: number,
  openings: ImportedOpeningPayload[]
): SuggestedFurnitureResult => {
  let bestResult: { layoutTemplate: RoomLayoutTemplate; placedSlots: PlacedSlot[]; score: number } | null = null;
  for (const { layoutTemplate, slots } of layoutsForRoomKind(roomKind)) {
    for (let turnSteps = 0; turnSteps < 4; turnSteps += 1) {
      const placedSlots = clearRoomForUse(placeSlots(turnSlots(slots, turnSteps), roomWidth, roomDepth), roomWidth, roomDepth, openings);
      const score = scoreLayout(placedSlots);
      if (!bestResult || score > bestResult.score + 50) bestResult = { layoutTemplate, placedSlots, score };
    }
  }
  if (!bestResult || bestResult.score === 0) return { layoutTemplate: "empty", furniture: [] };
  const furniture: ImportedFurniturePayload[] = [];
  for (const placedSlot of bestResult.placedSlots) {
    if (placedSlot.isSpace || isSpaceSlot(placedSlot.slot.slotType)) continue;
    const payload = toFurniturePayload(placedSlot, furniture.length + 1);
    if (payload) furniture.push(payload);
  }
  return { layoutTemplate: bestResult.layoutTemplate, furniture };
};
