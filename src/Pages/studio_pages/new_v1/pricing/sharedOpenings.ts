/**
 * A door between two rooms is drawn on both rooms' walls (each room needs the hole), but it is one door.
 * It is priced only in the room it opens into. Indian homes open doors into the more private room (bedroom,
 * bathroom, kitchen), so the more private room owns it; the other copy shows "priced in <room>".
 */
import type { EditorOpening, EditorRoom } from "../editor/editorModel";
import type { RoomKind, WallLabel } from "../types/studio.types";

/** Higher = more private = the door opens into this room. */
const PRIVACY_RANK: Record<RoomKind, number> = {
  bathroom: 7,
  pooja: 6,
  bedroom: 5,
  kidsRoom: 5,
  study: 4,
  kitchen: 3,
  utility: 3,
  dining: 2,
  living: 1,
  foyer: 1,
  other: 1,
  balcony: 0,
  lift: 1
};

/** Rooms are drawn this far apart at most across a shared wall (wall thickness plus drawing slack), mm. */
const MAXIMUM_WALL_GAP = 400;
const MINIMUM_SHARED_PART = 0.5;

interface PlacedOpening {
  room: EditorRoom;
  opening: EditorOpening;
  isAlongX: boolean;
  /** Position of the wall line across it (y for walls A and C, x for B and D), mm on the floor plan. */
  wallLine: number;
  start: number;
  end: number;
}

const placeOnPlan = (room: EditorRoom, opening: EditorOpening): PlacedOpening => {
  const originX = room.floorPlanPositionX;
  const originY = room.floorPlanPositionY;
  const wallLabel: WallLabel = opening.wallLabel;
  const isAlongX = wallLabel === "A" || wallLabel === "C";
  const wallLine = wallLabel === "A" ? originY : wallLabel === "C" ? originY + room.depth : wallLabel === "B" ? originX : originX + room.width;
  const start = (isAlongX ? originX : originY) + opening.positionAlongWall;
  return { room, opening, isAlongX, wallLine, start, end: start + opening.width };
};

/** For every copy that is priced elsewhere: opening clientKey → name of the room that prices it. */
export const findSharedOpenings = (rooms: EditorRoom[]): Map<string, string> => {
  const placed = rooms.flatMap((room) => room.openings.map((opening) => placeOnPlan(room, opening)));
  const pricedElsewhere = new Map<string, string>();
  for (let first = 0; first < placed.length; first += 1) {
    for (let second = first + 1; second < placed.length; second += 1) {
      const a = placed[first];
      const b = placed[second];
      if (a.room.clientKey === b.room.clientKey || a.isAlongX !== b.isAlongX || a.opening.openingType !== b.opening.openingType) continue;
      if (Math.abs(a.wallLine - b.wallLine) > MAXIMUM_WALL_GAP) continue;
      const sharedLength = Math.max(0, Math.min(a.end, b.end) - Math.max(a.start, b.start));
      if (sharedLength < MINIMUM_SHARED_PART * Math.min(a.opening.width, b.opening.width)) continue;
      const aRank = PRIVACY_RANK[a.room.roomKind] ?? 1;
      const bRank = PRIVACY_RANK[b.room.roomKind] ?? 1;
      // Ties go to the room listed first, so the result never flips between saves.
      const [owner, copy] = bRank > aRank ? [b, a] : [a, b];
      if (!pricedElsewhere.has(owner.opening.clientKey)) pricedElsewhere.set(copy.opening.clientKey, owner.room.name);
    }
  }
  return pricedElsewhere;
};
