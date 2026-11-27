////////////////////////////////CHANGES STARTED/////////////////////////////////////////
// detectedFurnitureLayout.ts  (NEW FILE)
import { ACCESSORY_LABELS, FURNITURE_CATALOG } from "../catalog/furnitureCatalog";
import type { ImportedFurniturePayload } from "../types/studioApi.types";
import type { WallLabel, WallRow } from "../types/studio.types";
import type { DetectedFurniture, PixelBox } from "./planReader.types";

/**
 * Puts the furniture found on the plan on the walls of its room.
 * Each unit goes on the wall nearest to where its label is written, centred on the label, kept inside the wall,
 * and pushed along so units on the same wall and row do not overlap. A unit that does not fit there goes on the
 * next wall with room. Furniture with no position (added by hand) fills the walls from wall A.
 * Sizes are the catalogue's standard ones: the floor plan gives none. The designer can move and resize them later.
 */
const WALL_ORDER: WallLabel[] = ["A", "B", "C", "D"];

interface PlacedUnit {
  wallLabel: WallLabel;
  wallRow: WallRow;
  start: number;
  end: number;
}

const wallLengthOf = (wallLabel: WallLabel, roomWidth: number, roomDepth: number): number => (wallLabel === "A" || wallLabel === "C" ? roomWidth : roomDepth);

/** Nearest wall to a point inside the room box, and the point's distance along that wall (mm from its start). */
const nearestWall = (box: PixelBox, millimetresPerPixel: number, x: number, y: number): { wallLabel: WallLabel; along: number } => {
  const distances: { wallLabel: WallLabel; distance: number; along: number }[] = [
    { wallLabel: "A", distance: y - box.top, along: (x - box.left) * millimetresPerPixel },
    { wallLabel: "C", distance: box.bottom - y, along: (x - box.left) * millimetresPerPixel },
    { wallLabel: "B", distance: x - box.left, along: (y - box.top) * millimetresPerPixel },
    { wallLabel: "D", distance: box.right - x, along: (y - box.top) * millimetresPerPixel },
  ];
  distances.sort((first, second) => first.distance - second.distance);
  return { wallLabel: distances[0].wallLabel, along: distances[0].along };
};

/** First free stretch of `width` on a wall and row, as close to `wantedStart` as possible; null when it is full. */
const freeStartOnWall = (placed: PlacedUnit[], wallLabel: WallLabel, wallRow: WallRow, wallLength: number, width: number, wantedStart: number): number | null => {
  if (width > wallLength) return null;
  const taken = placed.filter((unit) => unit.wallLabel === wallLabel && unit.wallRow === wallRow).sort((first, second) => first.start - second.start);
  const gaps: { from: number; to: number }[] = [];
  let cursor = 0;
  for (const unit of taken) {
    if (unit.start > cursor) gaps.push({ from: cursor, to: unit.start });
    cursor = Math.max(cursor, unit.end);
  }
  if (cursor < wallLength) gaps.push({ from: cursor, to: wallLength });
  let best: number | null = null;
  for (const gap of gaps) {
    if (gap.to - gap.from < width) continue;
    const start = Math.min(Math.max(wantedStart, gap.from), gap.to - width);
    if (best === null || Math.abs(start - wantedStart) < Math.abs(best - wantedStart)) best = start;
  }
  return best;
};

const toPayload = (item: DetectedFurniture, wallLabel: WallLabel, wallRow: WallRow, positionAlongWall: number, width: number, unitNumber: number): ImportedFurniturePayload | null => {
  const catalogEntry = FURNITURE_CATALOG[item.furnitureType];
  if (!catalogEntry) return null;
  const accessoryTypes = catalogEntry.defaultAccessoryTypes;
  return {
    code: `U${unitNumber}`,
    furnitureType: catalogEntry.furnitureType,
    placement: { placementType: "wall", wallLabel, wallRow, positionAlongWall: Math.round(positionAlongWall), positionX: 0, positionZ: 0, rotationDegrees: 0 },
    width: Math.round(width),
    height: catalogEntry.height,
    depth: catalogEntry.depth,
    heightFromFloor: catalogEntry.heightFromFloor,
    headboardHeight: catalogEntry.headboardHeight,
    shutterType: catalogEntry.defaultShutterType,
    shelfCount: catalogEntry.shelfCount,
    drawerCount: catalogEntry.drawerCount,
    hasHangingRod: catalogEntry.hasHangingRod,
    hasHydraulicLift: accessoryTypes.includes("hydraulicLift"),
    hasUpholsteredHeadboard: false,
    accessories: accessoryTypes
      .filter((accessoryType) => accessoryType !== "hydraulicLift")
      .map((accessoryType) => ({ accessoryType, label: ACCESSORY_LABELS[accessoryType] ?? accessoryType })),
  };
};

/** The room's detected furniture as the furniture the backend saves (codes U1, U2… in wall order). */
export const layoutDetectedFurniture = (
  furniture: DetectedFurniture[],
  roomWidth: number,
  roomDepth: number,
  box: PixelBox | null,
  millimetresPerPixel: number
): ImportedFurniturePayload[] => {
  const placed: PlacedUnit[] = [];
  const result: ImportedFurniturePayload[] = [];
  // Units with a label position first (they choose their wall), then the ones added by hand.
  const ordered = [...furniture].sort((first, second) => Number(second.position !== null) - Number(first.position !== null));
  for (const item of ordered) {
    const catalogEntry = FURNITURE_CATALOG[item.furnitureType];
    if (!catalogEntry) continue;
    const wallRow = catalogEntry.wallRow;
    let width = Math.min(catalogEntry.maximumWidth, Math.max(catalogEntry.minimumWidth, item.width));
    const preferred = box && item.position && millimetresPerPixel > 0 ? nearestWall(box, millimetresPerPixel, item.position.x, item.position.y) : null;
    const wallsToTry: WallLabel[] = preferred ? [preferred.wallLabel, ...WALL_ORDER.filter((wall) => wall !== preferred.wallLabel)] : WALL_ORDER;
    let chosen: { wallLabel: WallLabel; start: number } | null = null;
    for (const wallLabel of wallsToTry) {
      const wallLength = wallLengthOf(wallLabel, roomWidth, roomDepth);
      const wantedStart = preferred && wallLabel === preferred.wallLabel ? preferred.along - width / 2 : 0;
      const start = freeStartOnWall(placed, wallLabel, wallRow, wallLength, width, wantedStart);
      if (start !== null) {
        chosen = { wallLabel, start };
        break;
      }
    }
    if (!chosen) {
      // No wall has room at the standard width: shrink to the catalogue's smallest width on the first wall with space.
      width = catalogEntry.minimumWidth;
      for (const wallLabel of wallsToTry) {
        const start = freeStartOnWall(placed, wallLabel, wallRow, wallLengthOf(wallLabel, roomWidth, roomDepth), width, 0);
        if (start !== null) {
          chosen = { wallLabel, start };
          break;
        }
      }
    }
    if (!chosen) continue; // the room is full; the designer can add it in the studio
    placed.push({ wallLabel: chosen.wallLabel, wallRow, start: chosen.start, end: chosen.start + width });
    const payload = toPayload(item, chosen.wallLabel, wallRow, chosen.start, width, result.length + 1);
    if (payload) result.push(payload);
  }
  return result;
};
///////////////////////////////CHANGES ENDED////////////////////////////////////////////////
