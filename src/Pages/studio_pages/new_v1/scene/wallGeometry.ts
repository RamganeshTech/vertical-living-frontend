import { BufferGeometry, Float32BufferAttribute, Vector3 } from "three";
import type { WallLabel } from "../types/studio.types";

/** Scene units are metres; studio data is in millimetres. */
export const METRES_PER_MILLIMETRE = 0.001;
export const WALL_THICKNESS_MILLIMETRES = 150;

/**
 * Where a wall sits in room coordinates (metres, origin at the room's top-left inside corner, x = width, z = depth).
 * `along` runs the way positions along the wall are measured; `inward` points into the room.
 */
export interface WallFrame {
  wallLabel: WallLabel;
  origin: Vector3;
  along: Vector3;
  inward: Vector3;
  length: number;
}

export const wallFrameFor = (wallLabel: WallLabel, roomWidth: number, roomDepth: number): WallFrame => {
  const widthInMetres = roomWidth * METRES_PER_MILLIMETRE;
  const depthInMetres = roomDepth * METRES_PER_MILLIMETRE;
  switch (wallLabel) {
    case "A":
      return { wallLabel, origin: new Vector3(0, 0, 0), along: new Vector3(1, 0, 0), inward: new Vector3(0, 0, 1), length: roomWidth };
    case "C":
      return { wallLabel, origin: new Vector3(0, 0, depthInMetres), along: new Vector3(1, 0, 0), inward: new Vector3(0, 0, -1), length: roomWidth };
    case "B":
      return { wallLabel, origin: new Vector3(0, 0, 0), along: new Vector3(0, 0, 1), inward: new Vector3(1, 0, 0), length: roomDepth };
    default:
      return { wallLabel, origin: new Vector3(widthInMetres, 0, 0), along: new Vector3(0, 0, 1), inward: new Vector3(-1, 0, 0), length: roomDepth };
  }
};

/** A point on a wall: mm along it, mm above the floor, mm towards the room (negative = into the wall). */
export const pointOnWall = (frame: WallFrame, along: number, height: number, inwardOffset: number): Vector3 =>
  frame.origin
    .clone()
    .addScaledVector(frame.along, along * METRES_PER_MILLIMETRE)
    .add(new Vector3(0, height * METRES_PER_MILLIMETRE, 0))
    .addScaledVector(frame.inward, inwardOffset * METRES_PER_MILLIMETRE);

/** Collects quads and builds one BufferGeometry. Each quad is turned to face the given normal. */
export class GeometryCollector {
  private readonly positions: number[] = [];
  private readonly normals: number[] = [];
  private readonly uvs: number[] = [];
  private readonly indices: number[] = [];

  get isEmpty(): boolean {
    return this.indices.length === 0;
  }

  /** Corners in order around the quad; uv per corner (mm). */
  addQuad(corners: [Vector3, Vector3, Vector3, Vector3], normal: Vector3, cornerUvs: [number, number][]): void {
    const firstEdge = corners[1].clone().sub(corners[0]);
    const secondEdge = corners[2].clone().sub(corners[0]);
    const facesNormal = firstEdge.cross(secondEdge).dot(normal) >= 0;
    const order = facesNormal ? [0, 1, 2, 3] : [0, 3, 2, 1];
    const startIndex = this.positions.length / 3;
    for (const cornerIndex of order) {
      const corner = corners[cornerIndex];
      this.positions.push(corner.x, corner.y, corner.z);
      this.normals.push(normal.x, normal.y, normal.z);
      this.uvs.push(cornerUvs[cornerIndex][0], cornerUvs[cornerIndex][1]);
    }
    this.indices.push(startIndex, startIndex + 1, startIndex + 2, startIndex, startIndex + 2, startIndex + 3);
  }

  /**
   * A box aligned to a wall: [alongStart, alongEnd] × [bottom, top] × [inwardStart, inwardEnd] in mm.
   * `skipInnerFace` leaves out the face towards the room (when a finish plane covers it).
   */
  addWallBox(frame: WallFrame, alongStart: number, alongEnd: number, bottom: number, top: number, inwardStart: number, inwardEnd: number, skipInnerFace = false): void {
    const corner = (along: number, height: number, inward: number) => pointOnWall(frame, along, height, inward);
    const up = new Vector3(0, 1, 0);
    const down = new Vector3(0, -1, 0);
    const backward = frame.along.clone().negate();
    const outward = frame.inward.clone().negate();
    if (!skipInnerFace) {
      this.addQuad([corner(alongStart, bottom, inwardEnd), corner(alongEnd, bottom, inwardEnd), corner(alongEnd, top, inwardEnd), corner(alongStart, top, inwardEnd)], frame.inward, [[alongStart, bottom], [alongEnd, bottom], [alongEnd, top], [alongStart, top]]);
    }
    this.addQuad([corner(alongStart, bottom, inwardStart), corner(alongEnd, bottom, inwardStart), corner(alongEnd, top, inwardStart), corner(alongStart, top, inwardStart)], outward, [[alongStart, bottom], [alongEnd, bottom], [alongEnd, top], [alongStart, top]]);
    this.addQuad([corner(alongStart, top, inwardStart), corner(alongEnd, top, inwardStart), corner(alongEnd, top, inwardEnd), corner(alongStart, top, inwardEnd)], up, [[alongStart, inwardStart], [alongEnd, inwardStart], [alongEnd, inwardEnd], [alongStart, inwardEnd]]);
    this.addQuad([corner(alongStart, bottom, inwardStart), corner(alongEnd, bottom, inwardStart), corner(alongEnd, bottom, inwardEnd), corner(alongStart, bottom, inwardEnd)], down, [[alongStart, inwardStart], [alongEnd, inwardStart], [alongEnd, inwardEnd], [alongStart, inwardEnd]]);
    this.addQuad([corner(alongStart, bottom, inwardStart), corner(alongStart, bottom, inwardEnd), corner(alongStart, top, inwardEnd), corner(alongStart, top, inwardStart)], backward, [[inwardStart, bottom], [inwardEnd, bottom], [inwardEnd, top], [inwardStart, top]]);
    this.addQuad([corner(alongEnd, bottom, inwardStart), corner(alongEnd, bottom, inwardEnd), corner(alongEnd, top, inwardEnd), corner(alongEnd, top, inwardStart)], frame.along, [[inwardStart, bottom], [inwardEnd, bottom], [inwardEnd, top], [inwardStart, top]]);
  }

  /** A flat rectangle on a wall face (finish layer), `inwardOffset` mm in front of the wall. */
  addWallFace(frame: WallFrame, alongStart: number, alongEnd: number, bottom: number, top: number, inwardOffset: number): void {
    const corner = (along: number, height: number) => pointOnWall(frame, along, height, inwardOffset);
    this.addQuad([corner(alongStart, bottom), corner(alongEnd, bottom), corner(alongEnd, top), corner(alongStart, top)], frame.inward, [[alongStart, bottom], [alongEnd, bottom], [alongEnd, top], [alongStart, top]]);
  }

  /** A horizontal rectangle in room coordinates (mm), facing up or down. UVs follow x and z in mm. */
  addHorizontalRectangle(left: number, front: number, right: number, back: number, height: number, isFacingUp: boolean): void {
    const corner = (x: number, z: number) => new Vector3(x * METRES_PER_MILLIMETRE, height * METRES_PER_MILLIMETRE, z * METRES_PER_MILLIMETRE);
    this.addQuad([corner(left, front), corner(right, front), corner(right, back), corner(left, back)], new Vector3(0, isFacingUp ? 1 : -1, 0), [[left, front], [right, front], [right, back], [left, back]]);
  }

  build(): BufferGeometry {
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute("normal", new Float32BufferAttribute(this.normals, 3));
    geometry.setAttribute("uv", new Float32BufferAttribute(this.uvs, 2));
    geometry.setIndex(this.indices);
    geometry.computeBoundingSphere();
    geometry.computeBoundingBox();
    return geometry;
  }
}

/** A hole through a wall (door, window…), in mm along the wall and above the floor. */
export interface WallHole {
  start: number;
  end: number;
  bottom: number;
  top: number;
}

/** A rectangle of wall surface, tagged with the finish band it belongs to (-1 = not covered by any layer). */
export interface WallRectangle {
  start: number;
  end: number;
  bottom: number;
  top: number;
  bandIndex: number;
}

export interface WallBand {
  bottom: number;
  top: number;
}

/**
 * Cuts a wall of `length` × `height` into rectangles around the holes and at the band edges, then joins
 * neighbouring pieces of the same band on each row so the wall uses few triangles.
 */
export const splitWallIntoRectangles = (length: number, height: number, holes: WallHole[], bands: WallBand[]): WallRectangle[] => {
  const clampedHoles = holes
    .map((hole) => ({ start: Math.max(0, hole.start), end: Math.min(length, hole.end), bottom: Math.max(0, hole.bottom), top: Math.min(height, hole.top) }))
    .filter((hole) => hole.end - hole.start > 1 && hole.top - hole.bottom > 1);
  const alongCuts = [...new Set([0, length, ...clampedHoles.flatMap((hole) => [hole.start, hole.end])])].sort((first, second) => first - second);
  const heightCuts = [
    ...new Set([0, height, ...clampedHoles.flatMap((hole) => [hole.bottom, hole.top]), ...bands.flatMap((band) => [band.bottom, band.top]).filter((cut) => cut > 0 && cut < height)]),
  ].sort((first, second) => first - second);
  const rectangles: WallRectangle[] = [];
  for (let rowIndex = 0; rowIndex < heightCuts.length - 1; rowIndex += 1) {
    const bottom = heightCuts[rowIndex];
    const top = heightCuts[rowIndex + 1];
    const middleHeight = (bottom + top) / 2;
    const bandIndex = bands.findIndex((band) => middleHeight >= band.bottom && middleHeight <= band.top);
    let open: WallRectangle | null = null;
    for (let columnIndex = 0; columnIndex < alongCuts.length - 1; columnIndex += 1) {
      const start = alongCuts[columnIndex];
      const end = alongCuts[columnIndex + 1];
      const middleAlong = (start + end) / 2;
      const isInHole = clampedHoles.some((hole) => middleAlong > hole.start && middleAlong < hole.end && middleHeight > hole.bottom && middleHeight < hole.top);
      if (isInHole) {
        if (open) rectangles.push(open);
        open = null;
        continue;
      }
      if (open && open.end === start) open.end = end;
      else {
        if (open) rectangles.push(open);
        open = { start, end, bottom, top, bandIndex };
      }
    }
    if (open) rectangles.push(open);
  }
  return rectangles;
};
