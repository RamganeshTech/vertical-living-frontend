// room builters.ts
// import { CylinderGeometry, Group, InstancedMesh, Matrix4, Mesh, Quaternion, Vector3 } from "three";
import { CanvasTexture, CylinderGeometry, DoubleSide, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, PlaneGeometry, Quaternion, SRGBColorSpace, Vector3 } from "three";
import type { BufferGeometry, Material, Object3D } from "three";
import { DEFAULT_PAINT_COLOUR } from "../catalog/roomThemes";
import type { EditorRoom } from "../editor/editorModel";
import { WALL_LABEL_ORDER } from "../editor/editorModel";
import type { WallLabel } from "../types/studio.types";
import type { FloorLook, MaterialLibrary, WallLayerLook } from "./finishMaterials";
import { buildOpeningMeshes, PartsByMaterial } from "./openingBuilder";
import { GeometryCollector, METRES_PER_MILLIMETRE, pointOnWall, splitWallIntoRectangles, WALL_THICKNESS_MILLIMETRES, wallFrameFor } from "./wallGeometry";
import type { WallBand, WallFrame, WallHole } from "./wallGeometry";

/** What a click in the 3D view lands on. Stored in `userData.pickTarget` of every pickable mesh. */
export type PickTarget =
  | { roomKey: string; part: "wall"; wallLabel: WallLabel }
  | { roomKey: string; part: "floor" }
  | { roomKey: string; part: "ceiling" }
  | { roomKey: string; part: "opening"; openingKey: string }
  | { roomKey: string; part: "furniture"; furnitureKey: string }
  | { roomKey: string; part: "decor"; decorKey: string }
  | { roomKey: string; part: "light"; lightKey: string }
  | { roomKey: string; part: "electricalPoint"; pointKey: string };

export interface BuiltWall {
  wallLabel: WallLabel;
  /** The full wall with finish, openings, skirting and wall-hung furniture. */
  fullGroup: Group;
  /** A low plinth shown instead of the full wall when the wall is between the camera and the room. */
  stubGroup: Group;
  /** Centre of the wall face and the direction into the room, in room coordinates (metres). */
  centre: Vector3;
  inward: Vector3;
}

export interface BuiltRoom {
  roomKey: string;
  group: Group;
  walls: BuiltWall[];
  ceilingGroup: Group;
    /** Room name + size, flat on the floor; shown only in plan view. */

    planLabel: Mesh;

  /** Room size in metres. */
  width: number;
  depth: number;
  height: number;
  dispose: () => void;
}

const FINISH_OFFSET = 0.6;
const STUB_HEIGHT = 120;
const FLUTE_PITCH = 40;
const FLUTE_RADIUS = 15;
const COVE_GAP = 80;
const BODY_PLASTER = "#E4E0D8";

const PLAN_LABEL_CANVAS_WIDTH = 512;
const PLAN_LABEL_CANVAS_HEIGHT = 256;
const PLAN_LABEL_MIN_WIDTH_METRES = 1.0;
const PLAN_LABEL_MAX_WIDTH_METRES = 2.6;

const millimetresToFeetInches = (millimetres: number): string => {
  const totalInches = millimetres / 25.4;
  const feet = Math.floor(totalInches / 12);
  const inches = Math.round(totalInches - feet * 12);
  return inches === 12 ? `${feet + 1}'0"` : `${feet}'${inches}"`;
};

/** Room name + size (feet-inches) painted on a canvas texture, laid flat on the floor. Visible only in plan view. */
const buildPlanLabel = (room: EditorRoom): Mesh => {
  const canvas = document.createElement("canvas");
  canvas.width = PLAN_LABEL_CANVAS_WIDTH;
  canvas.height = PLAN_LABEL_CANVAS_HEIGHT;
  const context = canvas.getContext("2d");
  if (context) {
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillStyle = "#1F2430";
    context.font = "700 68px sans-serif";
    context.fillText(room.name, canvas.width / 2, canvas.height / 2 - 34);
    context.font = "400 46px sans-serif";
    context.fillStyle = "#4B5563";
    context.fillText(`${millimetresToFeetInches(room.width)} x ${millimetresToFeetInches(room.depth)}`, canvas.width / 2, canvas.height / 2 + 36);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  const material = new MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, side: DoubleSide });
  const aspect = canvas.width / canvas.height;
  const smallestSide = Math.min(room.width, room.depth) * METRES_PER_MILLIMETRE;
  const labelWidthInMetres = Math.max(PLAN_LABEL_MIN_WIDTH_METRES, Math.min(PLAN_LABEL_MAX_WIDTH_METRES, smallestSide * 0.68));
  const geometry = new PlaneGeometry(labelWidthInMetres, labelWidthInMetres / aspect);
  const mesh = new Mesh(geometry, material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set((room.width / 2) * METRES_PER_MILLIMETRE, 0.02, (room.depth / 2) * METRES_PER_MILLIMETRE);
  mesh.renderOrder = 5;
  mesh.visible = false;
  return mesh;
};

const tagPickable = (object: Object3D, pickTarget: PickTarget): void => {
  object.traverse((child) => {
    child.userData.pickTarget = pickTarget;
  });
};

const meshFrom = (collector: GeometryCollector, material: Material, castsShadow: boolean, receivesShadow = true): Mesh | null => {
  if (collector.isEmpty) return null;
  const mesh = new Mesh(collector.build(), material);
  mesh.castShadow = castsShadow;
  mesh.receiveShadow = receivesShadow;
  return mesh;
};

/** The finish bands of a wall from its layers. `endHeight` 0 means to the top of the wall. */
const bandsFromLayers = (room: EditorRoom, wallLabel: WallLabel): { bands: WallBand[]; looks: WallLayerLook[] } => {
  const wall = room.walls.find((candidate) => candidate.label === wallLabel);
  const layers = [...(wall?.layers ?? [])].sort((first, second) => first.startHeight - second.startHeight);
  return {
    bands: layers.map((layer) => ({ bottom: layer.startHeight, top: layer.endHeight > 0 ? Math.min(layer.endHeight, room.wallHeight) : room.wallHeight })),
    looks: layers.map((layer) => ({ layerType: layer.layerType, colour: layer.colour, wallpaperPattern: layer.wallpaperPattern, tileWidth: layer.tileWidth, tileHeight: layer.tileHeight })),
  };
};

/** Vertical half-round ribs for a fluted panel, one InstancedMesh per wall. */
const buildFlutedRibs = (frame: WallFrame, rectangles: { start: number; end: number; bottom: number; top: number }[], ribGeometry: BufferGeometry, material: Material): InstancedMesh | null => {
  const ribPositions: { along: number; bottom: number; top: number }[] = [];
  for (const rectangle of rectangles) {
    const ribCount = Math.floor((rectangle.end - rectangle.start) / FLUTE_PITCH);
    const sideMargin = (rectangle.end - rectangle.start - ribCount * FLUTE_PITCH) / 2;
    for (let rib = 0; rib < ribCount; rib += 1) ribPositions.push({ along: rectangle.start + sideMargin + FLUTE_PITCH * (rib + 0.5), bottom: rectangle.bottom, top: rectangle.top });
  }
  if (ribPositions.length === 0) return null;
  const ribs = new InstancedMesh(ribGeometry, material, ribPositions.length);
  const facing = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), Math.atan2(frame.inward.x, frame.inward.z));
  const matrix = new Matrix4();
  ribPositions.forEach((rib, ribIndex) => {
    const centre = pointOnWall(frame, rib.along, (rib.bottom + rib.top) / 2, FINISH_OFFSET);
    matrix.compose(centre, facing, new Vector3(1, (rib.top - rib.bottom) * METRES_PER_MILLIMETRE, 1));
    ribs.setMatrixAt(ribIndex, matrix);
  });
  ribs.instanceMatrix.needsUpdate = true;
  ribs.castShadow = true;
  ribs.receiveShadow = true;
  return ribs;
};

const buildWall = (room: EditorRoom, wallLabel: WallLabel, library: MaterialLibrary, ribGeometry: BufferGeometry, floorLook: FloorLook): BuiltWall => {
  const frame = wallFrameFor(wallLabel, room.width, room.depth);
  const fullGroup = new Group();
  const stubGroup = new Group();
  const wallOpenings = room.openings.filter((opening) => opening.wallLabel === wallLabel);
  const holes: WallHole[] = wallOpenings.map((opening) => ({ start: opening.positionAlongWall, end: opening.positionAlongWall + opening.width, bottom: opening.sillHeight, top: opening.sillHeight + opening.height }));
  const { bands, looks } = bandsFromLayers(room, wallLabel);
  const plaster = library.plaster(BODY_PLASTER).material;

  // Finish layers on the inner face.
  const faceCollectors = new Map<number, GeometryCollector>();
  const flutedRectangles = new Map<number, { start: number; end: number; bottom: number; top: number }[]>();
  for (const rectangle of splitWallIntoRectangles(frame.length, room.wallHeight, holes, bands)) {
    const collector = faceCollectors.get(rectangle.bandIndex) ?? new GeometryCollector();
    collector.addWallFace(frame, rectangle.start, rectangle.end, rectangle.bottom, rectangle.top, FINISH_OFFSET);
    faceCollectors.set(rectangle.bandIndex, collector);
    if (rectangle.bandIndex >= 0 && looks[rectangle.bandIndex].layerType === "flutedPanel") {
      flutedRectangles.set(rectangle.bandIndex, [...(flutedRectangles.get(rectangle.bandIndex) ?? []), rectangle]);
    }
  }
  for (const [bandIndex, collector] of faceCollectors) {
    const look: WallLayerLook = bandIndex >= 0 ? looks[bandIndex] : { layerType: "paint", colour: DEFAULT_PAINT_COLOUR, wallpaperPattern: null, tileWidth: 0, tileHeight: 0 };
    const face = meshFrom(collector, library.wallLayer(look).material, false);
    if (face) fullGroup.add(face);
    const ribRectangles = flutedRectangles.get(bandIndex);
    if (ribRectangles) {
      const ribs = buildFlutedRibs(frame, ribRectangles, ribGeometry, library.flutedRib(look.colour));
      if (ribs) fullGroup.add(ribs);
    }
  }

  // Wall body, cut round the openings; the ends run past the corners so walls meet cleanly.
  const bodyCollector = new GeometryCollector();
  for (const rectangle of splitWallIntoRectangles(frame.length, room.wallHeight, holes, [])) {
    const start = rectangle.start === 0 ? -WALL_THICKNESS_MILLIMETRES : rectangle.start;
    const end = rectangle.end === frame.length ? frame.length + WALL_THICKNESS_MILLIMETRES : rectangle.end;
    bodyCollector.addWallBox(frame, start, end, rectangle.bottom, rectangle.top, -WALL_THICKNESS_MILLIMETRES, 0, true);
  }
  const body = meshFrom(bodyCollector, plaster, true);
  if (body) fullGroup.add(body);
  tagPickable(fullGroup, { roomKey: room.clientKey, part: "wall", wallLabel });

  // Skirting, broken at doors and other openings that reach the floor.
  if (room.floor.skirting.material !== "none" && room.floor.skirting.skirtingHeight > 0) {
    const floorOpenings = holes.filter((hole) => hole.bottom < 10).sort((first, second) => first.start - second.start);
    const skirtingCollector = new GeometryCollector();
    let cursor = 0;
    for (const hole of [...floorOpenings, { start: frame.length, end: frame.length, bottom: 0, top: 0 }]) {
      if (hole.start - cursor > 20) skirtingCollector.addWallBox(frame, cursor, hole.start, 0, room.floor.skirting.skirtingHeight, FINISH_OFFSET, 12);
      cursor = Math.max(cursor, hole.end);
    }
    const skirting = meshFrom(skirtingCollector, library.skirting(room.floor.skirting.material, floorLook).material, false);
    if (skirting) {
      tagPickable(skirting, { roomKey: room.clientKey, part: "floor" });
      fullGroup.add(skirting);
    }
  }

  for (const opening of wallOpenings) {
    const openingGroup = new Group();
    for (const mesh of buildOpeningMeshes(opening, frame, library)) openingGroup.add(mesh);
    tagPickable(openingGroup, { roomKey: room.clientKey, part: "opening", openingKey: opening.clientKey });
    fullGroup.add(openingGroup);
  }

  const stubCollector = new GeometryCollector();
  stubCollector.addWallBox(frame, -WALL_THICKNESS_MILLIMETRES, frame.length + WALL_THICKNESS_MILLIMETRES, 0, STUB_HEIGHT, -WALL_THICKNESS_MILLIMETRES, 0);
  const stub = meshFrom(stubCollector, library.plaster("#3A3D44").material, false);
  if (stub) {
    tagPickable(stub, { roomKey: room.clientKey, part: "wall", wallLabel });
    stubGroup.add(stub);
  }
  stubGroup.visible = false;

  return {
    wallLabel,
    fullGroup,
    stubGroup,
    centre: pointOnWall(frame, frame.length / 2, room.wallHeight / 2, 0),
    inward: frame.inward.clone(),
  };
};

/** False ceiling: flat board, peripheral band with cove, or floating island with cove. The slab is always there. */
const buildCeiling = (room: EditorRoom, library: MaterialLibrary): Group => {
  const group = new Group();
  const parts = new PartsByMaterial();
  const board = library.plaster(room.ceiling.colour).material;
  const glow = library.coveGlow();
  const { width, depth, wallHeight } = room;
  const level = Math.min(room.ceiling.levelFromFloor, wallHeight - 100);
  const band = Math.max(300, Math.min(room.ceiling.bandWidth, Math.min(width, depth) / 2 - 300));
  const slab = parts.collector(library.plaster("#F6F4EF").material);
  const boardParts = parts.collector(board);
  const glowParts = parts.collector(glow);
  const verticalFace = (collector: GeometryCollector, wallLabel: WallLabel, inset: number, alongStart: number, alongEnd: number, bottom: number, top: number, facesInward: boolean) => {
    // A vertical face parallel to a wall, `inset` mm into the room.
    const frame = wallFrameFor(wallLabel, width, depth);
    const turned = facesInward ? frame : { ...frame, inward: frame.inward.clone().negate() };
    collector.addQuad(
      [pointOnWall(frame, alongStart, bottom, inset), pointOnWall(frame, alongEnd, bottom, inset), pointOnWall(frame, alongEnd, top, inset), pointOnWall(frame, alongStart, top, inset)],
      turned.inward,
      [[alongStart, bottom], [alongEnd, bottom], [alongEnd, top], [alongStart, top]]
    );
  };

  slab.addHorizontalRectangle(0, 0, width, depth, wallHeight, false);
  if (room.ceiling.ceilingType === "flat") {
    boardParts.addHorizontalRectangle(0, 0, width, depth, level, false);
  } else if (room.ceiling.ceilingType === "peripheralCove") {
    boardParts.addHorizontalRectangle(0, 0, width, band, level, false);
    boardParts.addHorizontalRectangle(0, depth - band, width, depth, level, false);
    boardParts.addHorizontalRectangle(0, band, band, depth - band, level, false);
    boardParts.addHorizontalRectangle(width - band, band, width, depth - band, level, false);
    // The drop faces round the opening, stopping short of the slab so the cove light shows through the gap.
    const dropTop = wallHeight - COVE_GAP;
    verticalFace(boardParts, "A", band, band, width - band, level, dropTop, false);
    verticalFace(boardParts, "C", band, band, width - band, level, dropTop, false);
    verticalFace(boardParts, "B", band, band, depth - band, level, dropTop, false);
    verticalFace(boardParts, "D", band, band, depth - band, level, dropTop, false);
    if (room.ceiling.hasCoveLight) {
      for (const wallLabel of WALL_LABEL_ORDER) {
        const frame = wallFrameFor(wallLabel, width, depth);
        const stripLength = wallLabel === "A" || wallLabel === "C" ? width : depth;
        glowParts.addWallBox(frame, band - 30, stripLength - band + 30, dropTop - 30, dropTop - 12, band - 70, band - 50);
      }
    }
  } else if (room.ceiling.ceilingType === "floatingIslandCove") {
    const islandThickness = 100;
    boardParts.addHorizontalRectangle(band, band, width - band, depth - band, level, false);
    boardParts.addHorizontalRectangle(band, band, width - band, depth - band, level + islandThickness, true);
    verticalFace(boardParts, "A", band, band, width - band, level, level + islandThickness, false);
    verticalFace(boardParts, "C", band, band, width - band, level, level + islandThickness, false);
    verticalFace(boardParts, "B", band, band, depth - band, level, level + islandThickness, false);
    verticalFace(boardParts, "D", band, band, depth - band, level, level + islandThickness, false);
    if (room.ceiling.hasCoveLight) {
      for (const wallLabel of WALL_LABEL_ORDER) {
        const frame = wallFrameFor(wallLabel, width, depth);
        const stripLength = wallLabel === "A" || wallLabel === "C" ? width : depth;
        glowParts.addWallBox(frame, band + 20, stripLength - band - 20, level + islandThickness, level + islandThickness + 14, band + 20, band + 34);
      }
    }
  }
  for (const mesh of parts.toMeshes(false)) group.add(mesh);
  tagPickable(group, { roomKey: room.clientKey, part: "ceiling" });
  return group;
};

/**
 * Builds one room's shell in room coordinates (metres; origin at the top-left inside corner, x = width, z = depth):
 * floor, walls with finishes and openings, skirting and ceiling. Furniture and decor are a separate layer
 * (furnishingLayer.ts), so moving a sofa does not rebuild the walls.
 */
export const buildRoom = (room: EditorRoom, library: MaterialLibrary): BuiltRoom => {
  const group = new Group();
  group.name = `room:${room.name}`;
  const floorLook: FloorLook = { finishType: room.floor.finishType, colour: room.floor.colour, tileWidth: room.floor.tileWidth, tileHeight: room.floor.tileHeight };
  const ribGeometry = new CylinderGeometry(FLUTE_RADIUS * METRES_PER_MILLIMETRE, FLUTE_RADIUS * METRES_PER_MILLIMETRE, 1, 10, 1, true, -Math.PI / 2, Math.PI);

  const floorCollector = new GeometryCollector();
  floorCollector.addHorizontalRectangle(0, 0, room.width, room.depth, 0, true);
  const floor = meshFrom(floorCollector, library.floor(floorLook).material, false, true);
  if (floor) {
    tagPickable(floor, { roomKey: room.clientKey, part: "floor" });
    group.add(floor);
  }

  const walls = WALL_LABEL_ORDER.map((wallLabel) => buildWall(room, wallLabel, library, ribGeometry, floorLook));
  for (const wall of walls) group.add(wall.fullGroup, wall.stubGroup);
  const ceilingGroup = buildCeiling(room, library);
  group.add(ceilingGroup);
   const planLabel = buildPlanLabel(room);
  group.add(planLabel);

  return {
    roomKey: room.clientKey,
    group,
    walls,
    ceilingGroup,
        planLabel,

    width: room.width * METRES_PER_MILLIMETRE,
    depth: room.depth * METRES_PER_MILLIMETRE,
    height: room.wallHeight * METRES_PER_MILLIMETRE,
    dispose: () => {
      // Materials and textures belong to the MaterialLibrary; only this room's geometry is freed here.
      group.traverse((child) => {
        if (child instanceof InstancedMesh) child.dispose();
        else if (child instanceof Mesh && child.geometry !== ribGeometry) child.geometry.dispose();
      });
      ribGeometry.dispose();
       planLabel.geometry.dispose();
      const planLabelMaterial = planLabel.material as MeshBasicMaterial;
      planLabelMaterial.map?.dispose();
      planLabelMaterial.dispose();
    },
  };
};
