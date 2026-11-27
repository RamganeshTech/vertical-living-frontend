//  fixturesBuilder.ts
import { Group, InstancedMesh, LineSegments, Matrix4, Mesh, Quaternion, Vector3 } from "three";
import type { Object3D } from "three";
import { ELECTRICAL_CATALOG } from "../catalog/electricalCatalog";
import { colourOfTemperature, LIGHT_CATALOG } from "../catalog/lightingCatalog";
import type { EditorElectricalPoint, EditorLight, EditorRoom } from "../editor/editorModel";
import { ceilingLevelOf, lightPosition } from "../editor/lightingModel";
import type { WallLabel } from "../types/studio.types";
import type { MaterialLibrary } from "./finishMaterials";
import { PartBuilder } from "./partBuilder";
import { METRES_PER_MILLIMETRE, pointOnWall, wallFrameFor } from "./wallGeometry";

export interface BuiltFixture {
  kind: "light" | "electricalPoint";
  pivot: Group;
  /** Wall the fixture is on, so it hides with a cut-away wall; null for ceiling and floor fittings. */
  wallLabel: WallLabel | null;
  isOnCeiling: boolean;
}

export interface BuiltFixtures {
  group: Group;
  items: Map<string, BuiltFixture>;
  dispose: () => void;
}

/** Turns a pivot so x runs along the wall, y up and z into the room; centred fixtures look the same from either end. */
const placeOnWall = (pivot: Group, room: Pick<EditorRoom, "width" | "depth">, wallLabel: WallLabel, along: number, height: number, offsetFromWall: number): void => {
  const frame = wallFrameFor(wallLabel, room.width, room.depth);
  const up = new Vector3(0, 1, 0);
  const keepsDirection = frame.along.clone().cross(up).dot(frame.inward) > 0;
  const unitX = keepsDirection ? frame.along.clone() : frame.along.clone().negate();
  pivot.position.copy(pointOnWall(frame, along, height, offsetFromWall));
  pivot.quaternion.copy(new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(unitX, up, frame.inward)));
};

/** One light fitting in its own millimetre space: ceiling fittings hang down from y = 0; wall fittings face +z; lamps stand on y = 0. */
const buildFitting = (light: EditorLight, library: MaterialLibrary): Group => {
  const parts = new PartBuilder();
  const entry = LIGHT_CATALOG[light.lightType];
  const body = library.fittingBody();
  const glow = library.fittingGlow(colourOfTemperature(light.colourTemperature), light.isSwitchedOn);
  const size = entry.fittingSize;
  const drop = Math.max(0, light.height);
  switch (light.lightType) {
    case "cobDownlight":
      parts.cylinder(body, size / 2, size / 2, 8, [0, -4, 0], [0, 0, 0], 24);
      parts.cylinder(glow, size / 2 - 14, size / 2 - 14, 2, [0, -9, 0], [0, 0, 0], 24);
      break;
    case "ledPanel":
      parts.cylinder(body, size / 2, size / 2, 14, [0, -7, 0], [0, 0, 0], 32);
      parts.cylinder(glow, size / 2 - 8, size / 2 - 8, 2, [0, -15, 0], [0, 0, 0], 32);
      break;
    case "pendant": {
      const shadeHeight = 220;
      parts.cylinder(body, 45, 45, 20, [0, -10, 0]);
      parts.cylinder(library.cord(), 2.5, 2.5, Math.max(10, drop - shadeHeight), [0, -(drop - shadeHeight) / 2, 0], [0, 0, 0], 6);
      parts.cylinder(library.fittingBody("#2B2D30"), 45, size / 2, shadeHeight, [0, -drop + shadeHeight / 2, 0], [0, 0, 0], 28);
      parts.cylinder(glow, size / 2 - 18, size / 2 - 18, 3, [0, -drop - 2, 0], [0, 0, 0], 28);
      break;
    }
    case "chandelier": {
      const ringRadius = size / 2 - 60;
      const ringY = -drop + 120;
      parts.cylinder(library.metal("#C9A75E"), 50, 50, 18, [0, -9, 0]);
      parts.cylinder(library.metal("#C9A75E"), 5, 5, Math.max(10, drop - 120), [0, -(drop - 120) / 2, 0], [0, 0, 0], 8);
      parts.ellipsoid(library.metal("#C9A75E"), [70, 90, 70], [0, ringY, 0]);
      for (let arm = 0; arm < 6; arm += 1) {
        const angle = (arm / 6) * Math.PI * 2;
        const x = Math.cos(angle) * ringRadius;
        const z = -Math.sin(angle) * ringRadius;
        parts.cylinder(library.metal("#C9A75E"), 6, 6, ringRadius, [x / 2, ringY, z / 2], [0, angle, Math.PI / 2], 6);
        parts.cylinder(library.metal("#C9A75E"), 22, 16, 40, [x, ringY + 20, z], [0, 0, 0], 12);
        parts.ellipsoid(glow, [26, 42, 26], [x, ringY + 70, z], 12);
      }
      break;
    }
    case "ceilingFanWithLight": {
      const hubY = -Math.max(250, drop);
      parts.cylinder(body, 40, 40, 30, [0, -15, 0]);
      parts.cylinder(body, 12, 12, Math.abs(hubY), [0, hubY / 2, 0], [0, 0, 0], 8);
      parts.cylinder(body, 115, 105, 80, [0, hubY - 20, 0], [0, 0, 0], 32);
      for (let blade = 0; blade < 3; blade += 1) {
        const angle = (blade / 3) * Math.PI * 2;
        parts.ellipsoid(library.fittingBody("#E9E6DF"), [250, 5, 55], [Math.cos(angle) * 340, hubY - 25, -Math.sin(angle) * 340], 16, [0, angle, 0]);
      }
      parts.cylinder(glow, 85, 85, 30, [0, hubY - 75, 0], [0, 0, 0], 28);
      break;
    }
    case "trackLight": {
      const length = Math.max(300, light.lengthInRunningFeet * 304.8);
      parts.box(library.fittingBody("#26282C"), -length / 2, length / 2, -40, 0, -20, 20);
      const headCount = Math.max(2, Math.min(6, Math.round(length / 600)));
      for (let head = 0; head < headCount; head += 1) {
        const x = -length / 2 + ((head + 0.5) * length) / headCount;
        parts.cylinder(library.fittingBody("#26282C"), 32, 32, 110, [x, -105, 0], [0, 0, 0], 16);
        parts.cylinder(glow, 26, 26, 2, [x, -161, 0], [0, 0, 0], 16);
      }
      break;
    }
    case "coveLedStrip": {
      const length = Math.max(300, light.lengthInRunningFeet * 304.8);
      parts.box(library.metal("#BFC3C8"), -length / 2, length / 2, -10, 10, 0, 18);
      parts.box(glow, -length / 2 + 5, length / 2 - 5, -12, -9, 2, 16);
      break;
    }
    case "wallLight":
      parts.box(body, -45, 45, -90, 90, 0, 14);
      parts.cylinder(library.fittingBody("#2B2D30"), 60, 60, 170, [0, 0, 80], [0, 0, 0], 24);
      parts.cylinder(glow, 55, 55, 2, [0, 86, 80], [0, 0, 0], 24);
      parts.cylinder(glow, 55, 55, 2, [0, -86, 80], [0, 0, 0], 24);
      break;
    case "floorLamp": {
      const lampHeight = Math.max(900, light.height || entry.defaultHeight);
      parts.cylinder(library.metal("#2B2D30"), 150, 160, 25, [0, 12, 0], [0, 0, 0], 28);
      parts.cylinder(library.metal("#2B2D30"), 12, 12, lampHeight - 300, [0, (lampHeight - 300) / 2 + 25, 0], [0, 0, 0], 10);
      parts.cylinder(library.lampShade("#F1E9DA"), 160, 210, 300, [0, lampHeight - 150, 0], [0, 0, 0], 32);
      if (light.isSwitchedOn) parts.ellipsoid(glow, [45, 60, 45], [0, lampHeight - 170, 0], 12);
      break;
    }
    case "tableLamp":
      parts.ellipsoid(library.ceramic("#D7CFC2"), [90, 120, 90], [0, 120, 0], 20);
      parts.cylinder(library.lampShade("#F1E9DA"), 110, 150, 200, [0, 330, 0], [0, 0, 0], 28);
      if (light.isSwitchedOn) parts.ellipsoid(glow, [35, 45, 35], [0, 300, 0], 12);
      break;
  }
  return parts.build(false);
};

/** A switch or socket plate facing +z, centred on 0. */
const buildPlate = (point: EditorElectricalPoint, library: MaterialLibrary): Group => {
  const parts = new PartBuilder();
  const entry = ELECTRICAL_CATALOG[point.pointType];
  const plate = library.switchPlate();
  const dark = library.switchPlate(true);
  const halfWidth = entry.plateWidth / 2;
  const halfHeight = entry.plateHeight / 2;
  parts.box(plate, -halfWidth, halfWidth, -halfHeight, halfHeight, 0, 10);
  const facingFront: [number, number, number] = [Math.PI / 2, 0, 0];
  if (point.pointType.startsWith("switchboard")) {
    const rows = entry.moduleCount > 8 ? 2 : 1;
    const perRow = Math.ceil(entry.moduleCount / rows);
    const moduleWidth = (entry.plateWidth - 30) / perRow;
    for (let row = 0; row < rows; row += 1) {
      for (let column = 0; column < perRow; column += 1) {
        const x = -halfWidth + 15 + (column + 0.5) * moduleWidth;
        const y = rows === 1 ? 0 : row === 0 ? 30 : -30;
        parts.box(dark, x - moduleWidth / 2 + 3, x + moduleWidth / 2 - 3, y - 20, y + 20, 10, 13);
      }
    }
  } else if (point.pointType === "exhaustFan") {
    for (let ring = 0; ring < 4; ring += 1) parts.cylinder(dark, 100 - ring * 22, 100 - ring * 22, 3, [0, 0, 11 + ring], facingFront, 28);
    parts.cylinder(plate, 25, 25, 3, [0, 0, 16], facingFront, 16);
  } else if (point.pointType === "tvPoint") {
    for (const x of [-40, 0, 40]) parts.box(dark, x - 12, x + 12, -12, 12, 10, 13);
  } else if (point.pointType === "lanPoint" || point.pointType === "usbPoint") {
    parts.box(dark, -14, 14, -10, 10, 10, 13);
    if (point.pointType === "usbPoint") parts.box(dark, -14, 14, 16, 22, 10, 13);
  } else {
    // Indian 3-pin socket: two holes below, a larger earth hole above.
    const holeSize = point.pointType === "socket16Ampere" || point.pointType === "acPoint" || point.pointType === "geyserPoint" ? 7 : 5;
    parts.cylinder(dark, holeSize * 1.4, holeSize * 1.4, 3, [0, 14, 11], facingFront, 12);
    parts.cylinder(dark, holeSize, holeSize, 3, [-14, -12, 11], facingFront, 12);
    parts.cylinder(dark, holeSize, holeSize, 3, [14, -12, 11], facingFront, 12);
    if (point.pointType !== "socket6Ampere") parts.box(library.switchPlate(true), halfWidth - 22, halfWidth - 10, -halfHeight + 10, -halfHeight + 22, 10, 12);
  }
  return parts.build(false);
};

const tagPickable = (object: Object3D, pickTarget: Record<string, string>) => object.traverse((child) => (child.userData.pickTarget = pickTarget));

/** Every light fitting and electrical plate of a room, each in its own pivot. */
export const buildFixtures = (room: EditorRoom, library: MaterialLibrary): BuiltFixtures => {
  const group = new Group();
  group.name = `fixtures:${room.name}`;
  const items = new Map<string, BuiltFixture>();
  for (const light of room.lights) {
    const pivot = new Group();
    const fitting = buildFitting(light, library);
    pivot.add(fitting);
    const entry = LIGHT_CATALOG[light.lightType];
    const isOnWall = light.placement.placementType === "wall" && light.placement.wallLabel !== null;
    if (isOnWall && light.placement.wallLabel) {
      placeOnWall(pivot, room, light.placement.wallLabel, light.placement.positionAlongWall, light.height || entry.defaultHeight, 2);
    } else {
      const position = lightPosition(room, light);
      // Ceiling fittings are built hanging from y = 0, so their pivot is at the ceiling and `height` is their drop.
      const pivotHeight = entry.mountType === "ceiling" ? ceilingLevelOf(room) - 2 : position.y;
      pivot.position.set(position.x * METRES_PER_MILLIMETRE, pivotHeight * METRES_PER_MILLIMETRE, position.z * METRES_PER_MILLIMETRE);
    }
    tagPickable(pivot, { roomKey: room.clientKey, part: "light", lightKey: light.clientKey });
    group.add(pivot);
    items.set(light.clientKey, { kind: "light", pivot, wallLabel: isOnWall ? light.placement.wallLabel : null, isOnCeiling: entry.mountType === "ceiling" });
  }
  for (const point of room.electricalPoints) {
    const pivot = new Group();
    pivot.add(buildPlate(point, library));
    placeOnWall(pivot, room, point.wallLabel, point.positionAlongWall, point.heightFromFloor, 1);
    tagPickable(pivot, { roomKey: room.clientKey, part: "electricalPoint", pointKey: point.clientKey });
    group.add(pivot);
    items.set(point.clientKey, { kind: "electricalPoint", pivot, wallLabel: point.wallLabel, isOnCeiling: false });
  }
  return {
    group,
    items,
    dispose: () => {
      group.traverse((object) => {
        if (object instanceof InstancedMesh) object.dispose();
        else if (object instanceof Mesh || object instanceof LineSegments) object.geometry.dispose();
      });
    },
  };
};
