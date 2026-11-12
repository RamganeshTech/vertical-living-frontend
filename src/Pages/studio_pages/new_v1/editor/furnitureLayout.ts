import { DECOR_CATALOG } from "../catalog/decorCatalog";
import { FURNITURE_CATALOG } from "../catalog/furnitureCatalog";
import type { ObjectPlacement, WallLabel } from "../types/studio.types";
import type { EditorDecor, EditorFurniture, EditorRoom } from "./editorModel";
import { wallLength } from "./editorModel";

/**
 * Where furniture and decor sit, and whether they clash. Room coordinates in mm: x along the width (wall A),
 * z along the depth (wall B), y up. Shared by the 3D drag and the panel buttons, so both follow the same rules.
 */
export interface LayoutBox {
  minimumX: number;
  maximumX: number;
  minimumY: number;
  maximumY: number;
  minimumZ: number;
  maximumZ: number;
}

export type FurnishingKind = "furniture" | "decor";

export interface FurnishingReference {
  kind: FurnishingKind;
  clientKey: string;
}

export interface LayoutConflict {
  reason: "overlap" | "opening" | "outsideRoom";
  message: string;
  otherKey: string | null;
}

/** Size and placement shared by furniture units and decor items. */
export interface PlacedShape {
  placement: ObjectPlacement;
  width: number;
  depth: number;
  height: number;
  heightFromFloor: number;
}

const OVERLAP_TOLERANCE = 5;
const SNAP_DISTANCE = 60;
const WALL_SNAP_DISTANCE = 120;

/** Clockwise round the plan: top, right, bottom, left. Used to turn a wall unit onto the next wall. */
export const NEXT_WALL_CLOCKWISE: Record<WallLabel, WallLabel> = { A: "D", D: "C", C: "B", B: "A" };

const isQuarterTurned = (rotationDegrees: number): boolean => Math.abs(Math.round(rotationDegrees / 90)) % 2 === 1;

/** The box an item fills in the room. Wall items stand against their wall; free items are centred on their position. */
export const boxOfShape = (room: Pick<EditorRoom, "width" | "depth">, shape: PlacedShape): LayoutBox => {
  const bottom = shape.heightFromFloor;
  const top = shape.heightFromFloor + shape.height;
  const { placement } = shape;
  if (placement.placementType === "wall" && placement.wallLabel) {
    const start = placement.positionAlongWall;
    const end = start + shape.width;
    switch (placement.wallLabel) {
      case "A":
        return { minimumX: start, maximumX: end, minimumZ: 0, maximumZ: shape.depth, minimumY: bottom, maximumY: top };
      case "C":
        return { minimumX: start, maximumX: end, minimumZ: room.depth - shape.depth, maximumZ: room.depth, minimumY: bottom, maximumY: top };
      case "B":
        return { minimumX: 0, maximumX: shape.depth, minimumZ: start, maximumZ: end, minimumY: bottom, maximumY: top };
      default:
        return { minimumX: room.width - shape.depth, maximumX: room.width, minimumZ: start, maximumZ: end, minimumY: bottom, maximumY: top };
    }
  }
  const turned = isQuarterTurned(placement.rotationDegrees);
  const halfAlongX = (turned ? shape.depth : shape.width) / 2;
  const halfAlongZ = (turned ? shape.width : shape.depth) / 2;
  return {
    minimumX: placement.positionX - halfAlongX,
    maximumX: placement.positionX + halfAlongX,
    minimumZ: placement.positionZ - halfAlongZ,
    maximumZ: placement.positionZ + halfAlongZ,
    minimumY: bottom,
    maximumY: top,
  };
};

export const boxesOverlap = (first: LayoutBox, second: LayoutBox): boolean =>
  Math.min(first.maximumX, second.maximumX) - Math.max(first.minimumX, second.minimumX) > OVERLAP_TOLERANCE &&
  Math.min(first.maximumY, second.maximumY) - Math.max(first.minimumY, second.minimumY) > OVERLAP_TOLERANCE &&
  Math.min(first.maximumZ, second.maximumZ) - Math.max(first.minimumZ, second.minimumZ) > OVERLAP_TOLERANCE;

/** Rugs lie under everything and curtains hang in front of windows: neither counts as a clash. */
export const isNonColliding = (kind: FurnishingKind, typeKey: string): boolean =>
  kind === "decor" && (DECOR_CATALOG[typeKey]?.isRug === true || typeKey === "curtains");

export const furnitureLabel = (item: EditorFurniture): string => `${item.code || "Unit"} ${FURNITURE_CATALOG[item.furnitureType]?.displayName.toLowerCase() ?? item.furnitureType}`;
export const decorLabel = (item: EditorDecor): string => item.label || DECOR_CATALOG[item.decorType]?.displayName || item.decorType;

/** The space a door needs to open: its width, as deep as it is wide, in front of the wall (room coordinates). */
type SwingOpening = Pick<EditorRoom["openings"][number], "openingType" | "wallLabel" | "positionAlongWall" | "width" | "height" | "sillHeight" | "code">;

export const doorSwingBoxes = (room: Pick<EditorRoom, "width" | "depth"> & { openings: SwingOpening[] }): { box: LayoutBox; label: string }[] =>
  room.openings
    .filter((opening) => opening.openingType === "door" || opening.openingType === "slidingDoor" || opening.openingType === "openArch")
    .map((opening) => {
      const swingDepth = opening.openingType === "door" ? Math.min(opening.width, 900) : 300;
      const shape: PlacedShape = {
        placement: { placementType: "wall", wallLabel: opening.wallLabel, wallRow: "lower", positionAlongWall: opening.positionAlongWall, positionX: 0, positionZ: 0, rotationDegrees: 0 },
        width: opening.width,
        depth: swingDepth,
        height: opening.height,
        heightFromFloor: opening.sillHeight,
      };
      return { box: boxOfShape(room, shape), label: opening.code || "door" };
    });

/**
 * Everything the candidate clashes with: other units and decor, the space in front of doors, windows and doors
 * covered by a wall unit, and the walls themselves (sticking out of the room or past the end of its wall).
 */
export const findConflicts = (room: EditorRoom, candidate: FurnishingReference & PlacedShape & { typeKey: string }): LayoutConflict[] => {
  const conflicts: LayoutConflict[] = [];
  const box = boxOfShape(room, candidate);
  const { placement } = candidate;
  if (placement.placementType === "wall" && placement.wallLabel) {
    const length = wallLength(room, placement.wallLabel);
    if (placement.positionAlongWall < -1 || placement.positionAlongWall + candidate.width > length + 1) {
      conflicts.push({ reason: "outsideRoom", message: `Runs past the end of wall ${placement.wallLabel}`, otherKey: null });
    }
  } else if (box.minimumX < -1 || box.minimumZ < -1 || box.maximumX > room.width + 1 || box.maximumZ > room.depth + 1) {
    conflicts.push({ reason: "outsideRoom", message: "Goes through a wall", otherKey: null });
  }
  if (box.maximumY > room.wallHeight + 1) conflicts.push({ reason: "outsideRoom", message: "Taller than the ceiling", otherKey: null });
  if (isNonColliding(candidate.kind, candidate.typeKey)) return conflicts;

  for (const item of room.furniture) {
    if (candidate.kind === "furniture" && item.clientKey === candidate.clientKey) continue;
    if (boxesOverlap(box, boxOfShape(room, item))) conflicts.push({ reason: "overlap", message: `Overlaps ${furnitureLabel(item)}`, otherKey: item.clientKey });
  }
  for (const item of room.decorItems) {
    if (candidate.kind === "decor" && item.clientKey === candidate.clientKey) continue;
    if (isNonColliding("decor", item.decorType)) continue;
    if (boxesOverlap(box, boxOfShape(room, item))) conflicts.push({ reason: "overlap", message: `Overlaps ${decorLabel(item)}`, otherKey: item.clientKey });
  }
  // A unit fixed on a wall must not cover a window or door in that wall.
  if (placement.placementType === "wall" && placement.wallLabel) {
    for (const opening of room.openings.filter((candidateOpening) => candidateOpening.wallLabel === placement.wallLabel)) {
      const coversAlong = Math.min(placement.positionAlongWall + candidate.width, opening.positionAlongWall + opening.width) - Math.max(placement.positionAlongWall, opening.positionAlongWall) > 20;
      const coversHeight = Math.min(box.maximumY, opening.sillHeight + opening.height) - Math.max(box.minimumY, opening.sillHeight) > 20;
      if (coversAlong && coversHeight) conflicts.push({ reason: "opening", message: `Blocks ${opening.code || opening.openingType}`, otherKey: opening.clientKey });
    }
  }
  for (const swing of doorSwingBoxes(room)) {
    // Anything starting below 1.2 m is in the way of someone walking through.
    if (box.minimumY < 1200 && boxesOverlap({ ...box, minimumY: 0 }, swing.box)) conflicts.push({ reason: "opening", message: `Blocks the way through ${swing.label}`, otherKey: null });
  }
  return conflicts;
};

export const furnitureCandidate = (item: EditorFurniture): FurnishingReference & PlacedShape & { typeKey: string } => ({ ...item, kind: "furniture", typeKey: item.furnitureType });
export const decorCandidate = (item: EditorDecor): FurnishingReference & PlacedShape & { typeKey: string } => ({ ...item, kind: "decor", typeKey: item.decorType });

/** Every clash in the room, once per pair, for the warning list and the red outlines in 3D. */
export const listRoomConflicts = (room: EditorRoom): { clientKey: string; label: string; conflicts: LayoutConflict[] }[] => {
  const results: { clientKey: string; label: string; conflicts: LayoutConflict[] }[] = [];
  for (const item of room.furniture) {
    const conflicts = findConflicts(room, furnitureCandidate(item));
    if (conflicts.length > 0) results.push({ clientKey: item.clientKey, label: furnitureLabel(item), conflicts });
  }
  for (const item of room.decorItems) {
    const conflicts = findConflicts(room, decorCandidate(item));
    if (conflicts.length > 0) results.push({ clientKey: item.clientKey, label: decorLabel(item), conflicts });
  }
  return results;
};

/* ------------------------------------------------------------------ */
/* Snapping                                                            */
/* ------------------------------------------------------------------ */

/** Keeps a wall item on its wall and snaps its ends to the wall ends and to neighbouring units within 60 mm. */
export const snapAlongWall = (room: EditorRoom, candidate: FurnishingReference & PlacedShape, proposedStart: number): number => {
  const wallLabel = candidate.placement.wallLabel;
  if (!wallLabel) return proposedStart;
  const length = wallLength(room, wallLabel);
  const edges = [0, length];
  for (const item of [...room.furniture, ...room.decorItems]) {
    if (item.clientKey === candidate.clientKey || item.placement.placementType !== "wall" || item.placement.wallLabel !== wallLabel) continue;
    edges.push(item.placement.positionAlongWall, item.placement.positionAlongWall + item.width);
  }
  let snappedStart = proposedStart;
  let bestDistance = SNAP_DISTANCE;
  for (const edge of edges) {
    if (Math.abs(proposedStart - edge) < bestDistance) {
      bestDistance = Math.abs(proposedStart - edge);
      snappedStart = edge;
    }
    if (Math.abs(proposedStart + candidate.width - edge) < bestDistance) {
      bestDistance = Math.abs(proposedStart + candidate.width - edge);
      snappedStart = edge - candidate.width;
    }
  }
  return Math.round(Math.max(0, Math.min(length - candidate.width, snappedStart)));
};

/** Keeps a free item inside the room, backs it onto a wall within 120 mm, and lines it up with neighbours within 60 mm. */
export const snapOnFloor = (room: EditorRoom, candidate: FurnishingReference & PlacedShape, proposedX: number, proposedZ: number): { positionX: number; positionZ: number } => {
  const turned = isQuarterTurned(candidate.placement.rotationDegrees);
  const halfX = (turned ? candidate.depth : candidate.width) / 2;
  const halfZ = (turned ? candidate.width : candidate.depth) / 2;
  let positionX = Math.max(halfX, Math.min(room.width - halfX, proposedX));
  let positionZ = Math.max(halfZ, Math.min(room.depth - halfZ, proposedZ));
  if (positionX - halfX < WALL_SNAP_DISTANCE) positionX = halfX;
  if (room.width - (positionX + halfX) < WALL_SNAP_DISTANCE) positionX = room.width - halfX;
  if (positionZ - halfZ < WALL_SNAP_DISTANCE) positionZ = halfZ;
  if (room.depth - (positionZ + halfZ) < WALL_SNAP_DISTANCE) positionZ = room.depth - halfZ;
  for (const item of [...room.furniture, ...room.decorItems]) {
    if (item.clientKey === candidate.clientKey) continue;
    const other = boxOfShape(room, item);
    for (const [ownEdge, otherEdge] of [
      [positionX - halfX, other.maximumX],
      [positionX + halfX, other.minimumX],
    ]) {
      if (Math.abs(ownEdge - otherEdge) < SNAP_DISTANCE) positionX += otherEdge - ownEdge;
    }
    for (const [ownEdge, otherEdge] of [
      [positionZ - halfZ, other.maximumZ],
      [positionZ + halfZ, other.minimumZ],
    ]) {
      if (Math.abs(ownEdge - otherEdge) < SNAP_DISTANCE) positionZ += otherEdge - ownEdge;
    }
  }
  return { positionX: Math.round(positionX), positionZ: Math.round(positionZ) };
};

/** First clash-free start along a wall for an item of this size, searching outwards from `preferredStart`. */
export const findFreeStartOnWall = (
  room: EditorRoom,
  candidate: FurnishingReference & PlacedShape & { typeKey: string },
  wallLabel: WallLabel,
  preferredStart: number
): number | null => {
  const length = wallLength(room, wallLabel);
  if (candidate.width > length) return null;
  const step = 50;
  for (let offset = 0; offset <= length; offset += step) {
    for (const start of offset === 0 ? [preferredStart] : [preferredStart + offset, preferredStart - offset]) {
      if (start < 0 || start + candidate.width > length) continue;
      const placement: ObjectPlacement = { ...candidate.placement, placementType: "wall", wallLabel, positionAlongWall: Math.round(start) };
      if (findConflicts(room, { ...candidate, placement }).length === 0) return Math.round(start);
    }
  }
  return null;
};

/** First clash-free spot on the floor, searching outwards from (preferredX, preferredZ) on a 100 mm grid. */
export const findFreeSpotOnFloor = (
  room: EditorRoom,
  candidate: FurnishingReference & PlacedShape & { typeKey: string },
  preferredX: number,
  preferredZ: number
): { positionX: number; positionZ: number } | null => {
  const step = 100;
  const maximumRing = Math.ceil(Math.max(room.width, room.depth) / step);
  for (let ring = 0; ring <= maximumRing; ring += 1) {
    for (let offsetX = -ring; offsetX <= ring; offsetX += 1) {
      for (let offsetZ = -ring; offsetZ <= ring; offsetZ += 1) {
        if (Math.max(Math.abs(offsetX), Math.abs(offsetZ)) !== ring) continue;
        const placement: ObjectPlacement = { ...candidate.placement, placementType: "freeStanding", wallLabel: null, wallRow: null, positionX: Math.round(preferredX + offsetX * step), positionZ: Math.round(preferredZ + offsetZ * step) };
        if (findConflicts(room, { ...candidate, placement }).length === 0) return { positionX: placement.positionX, positionZ: placement.positionZ };
      }
    }
  }
  return null;
};
