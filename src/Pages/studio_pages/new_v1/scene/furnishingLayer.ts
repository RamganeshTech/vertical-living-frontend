//  furnishingLayer.ts 
// import { Group, InstancedMesh, LineSegments, Matrix4, Mesh, Quaternion, Vector3 } from "three";
// import { CanvasTexture, DoubleSide, Group, InstancedMesh, LineSegments, Matrix4, Mesh, MeshBasicMaterial, PlaneGeometry, Quaternion, SRGBColorSpace, Vector3 } from "three";
import { CanvasTexture, DoubleSide, Euler, Group, InstancedMesh, LineSegments, Matrix4, Mesh, MeshBasicMaterial, PlaneGeometry, Quaternion, SRGBColorSpace, Vector3 } from "three";


import type { Object3D } from "three";
import { isHandleStyle, isShutterFinishKind } from "../catalog/furnitureFinishCatalog";
import { DEFAULT_SHUTTER_COLOURS } from "../catalog/roomThemes";
import type { EditorRoom } from "../editor/editorModel";
import type { FurnishingReference, PlacedShape } from "../editor/furnitureLayout";
import type { WallLabel } from "../types/studio.types";
import { buildDecorItem } from "./decorBuilder";
import type { ProductModelCache } from "./decorBuilder";
import type { MaterialLibrary } from "./finishMaterials";
import { buildFurnitureUnit } from "./furnitureBuilder";
import type { RoomFurnitureLook } from "./furnitureBuilder";
import { METRES_PER_MILLIMETRE, pointOnWall, wallFrameFor } from "./wallGeometry";

// export interface BuiltFurnishing {
//   reference: FurnishingReference;
//   /** Positioned on its wall or the floor; moving this moves the item. */
//   pivot: Group;
//   wallLabel: WallLabel | null;
//   /** Highest point in mm: tall or high items on a cut-away wall are hidden in the 3D view. */
//   topHeight: number;
// }

export interface BuiltFurnishing {
  reference: FurnishingReference;
  /** Positioned on its wall or the floor; moving this moves the item. */
  pivot: Group;
  wallLabel: WallLabel | null;
  /** Highest point in mm: tall or high items on a cut-away wall are hidden in the 3D view. */
  topHeight: number;
  /** Name + size, flat above the item; shown only in plan view. */
  planLabel: Mesh;
}

export interface BuiltFurnishings {
  group: Group;
  items: Map<string, BuiltFurnishing>;
  dispose: () => void;
}

// const WALL_GAP = 2;

const WALL_GAP = 2;
const FURNITURE_LABEL_CANVAS_WIDTH = 420;
const FURNITURE_LABEL_CANVAS_HEIGHT = 220;
const FURNITURE_LABEL_MIN_WIDTH_METRES = 0.6;
const FURNITURE_LABEL_MAX_WIDTH_METRES = 1.1;

/** Always flat, facing up, with text reading upright — independent of whichever way the item itself is turned. */
const FLAT_UPRIGHT_QUATERNION = new Quaternion().setFromEuler(new Euler(-Math.PI / 2, 0, 0));
/** Extra push into the room, applied to every other label, so neighbouring units' labels land in two rows instead of one pile. */
const FURNITURE_LABEL_STAGGER_METRES = 0.55;


const millimetresToFeetInches = (millimetres: number): string => {
  const totalInches = millimetres / 25.4;
  const feet = Math.floor(totalInches / 12);
  const inches = Math.round(totalInches - feet * 12);
  return inches === 12 ? `${feet + 1}'0"` : `${feet}'${inches}"`;
};

/** "studyTable" -> "Study Table" for display on the plan-view label. */
const humanizeTypeName = (typeKey: string): string =>
  typeKey
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/^./, (firstCharacter) => firstCharacter.toUpperCase());

/**
 * Name + size on a canvas texture, laid flat above the item's footprint. Depth-testing is off so it always
 * draws on top of the item's own mesh in plan view, whatever the item's height.
 */
const buildFurnishingPlanLabel = (name: string, widthMillimetres: number, depthMillimetres: number): Mesh => {
  const canvas = document.createElement("canvas");
  canvas.width = FURNITURE_LABEL_CANVAS_WIDTH;
  canvas.height = FURNITURE_LABEL_CANVAS_HEIGHT;
  // const context = canvas.getContext("2d");
  // if (context) {
  //   context.textAlign = "center";
  //   context.textBaseline = "middle";
  //   context.fillStyle = "#1F2430";
  //   context.font = "700 46px sans-serif";
  //   context.fillText(name, canvas.width / 2, canvas.height / 2 - 28);
  //   context.font = "400 34px sans-serif";
  //   context.fillStyle = "#4B5563";
  //   context.fillText(`${millimetresToFeetInches(widthMillimetres)} x ${millimetresToFeetInches(depthMillimetres)}`, canvas.width / 2, canvas.height / 2 + 28);
  // }

    const context = canvas.getContext("2d");
  if (context) {
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillStyle = "#1F2430";
    context.font = "700 58px sans-serif";
    context.fillText(name, canvas.width / 2, canvas.height / 2 - 30);
    context.font = "400 42px sans-serif";
    context.fillStyle = "#4B5563";
    context.fillText(`${millimetresToFeetInches(widthMillimetres)} x ${millimetresToFeetInches(depthMillimetres)}`, canvas.width / 2, canvas.height / 2 + 32);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
//   const material = new MeshBasicMaterial({ map: texture, transparent: true, depthTest: false, depthWrite: false, side: DoubleSide });
//   const aspect = canvas.width / canvas.height;
//   const smallestSide = Math.min(widthMillimetres, depthMillimetres) * METRES_PER_MILLIMETRE;
//   const labelWidthInMetres = Math.max(FURNITURE_LABEL_MIN_WIDTH_METRES, Math.min(FURNITURE_LABEL_MAX_WIDTH_METRES, smallestSide * 0.85));
//   const geometry = new PlaneGeometry(labelWidthInMetres, labelWidthInMetres / aspect);
//   const mesh = new Mesh(geometry, material);
//   mesh.rotation.x = -Math.PI / 2;
//   mesh.renderOrder = 20;
//   mesh.visible = false;
//   return mesh;
// };


  const material = new MeshBasicMaterial({ map: texture, transparent: true, depthTest: false, depthWrite: false, side: DoubleSide });
  const aspect = canvas.width / canvas.height;
  const smallestSide = Math.min(widthMillimetres, depthMillimetres) * METRES_PER_MILLIMETRE;
  const labelWidthInMetres = Math.max(FURNITURE_LABEL_MIN_WIDTH_METRES, Math.min(FURNITURE_LABEL_MAX_WIDTH_METRES, smallestSide * 0.85));
  const geometry = new PlaneGeometry(labelWidthInMetres, labelWidthInMetres / aspect);
  const mesh = new Mesh(geometry, material);
  // Rotation is set per-item in addItem, to counter that item's own pivot rotation and keep text upright.
  mesh.renderOrder = 20;
  mesh.visible = false;
  return mesh;
};


/** The room's furniture look with defaults: room-type shutter colour, white carcass, black granite, steel bar handles. */
export const roomFurnitureLook = (room: EditorRoom): RoomFurnitureLook => {
  const materials = room.furnitureMaterials;
  const shutter = materials.shutterFinish;
  const countertop = materials.countertop;
  const handle = materials.handle;
  return {
    shutter: {
      finishKind: isShutterFinishKind(shutter.materialType) ? shutter.materialType : room.roomKind === "kitchen" ? "acrylic" : "laminateMatt",
      colour: shutter.colour || DEFAULT_SHUTTER_COLOURS[room.roomKind],
      textureImageUrl: shutter.textureImageUrl ?? "",
    },
    carcassColour: materials.carcassBoard.colour || "#EDEBE6",
    countertopType: countertop.materialType === "quartz" ? "quartz" : "granite",
    countertopColour: countertop.colour || "#1D1D1F",
    handleStyle: isHandleStyle(handle.materialType) ? handle.materialType : "barHandle",
    handleColour: handle.colour || "#C8C9CC",
    fabricAccent: room.roomKind === "kidsRoom" ? "#5AA7E0" : room.roomKind === "bedroom" ? "#24345C" : "#CDBFA8",
  };
};

/**
 * Where an item goes in room space (metres): the pivot's position and turn, and the offset of the item's
 * unit space inside the pivot. Wall items run along their wall facing into the room; free items turn round their centre.
 */
export const placementTransform = (room: Pick<EditorRoom, "width" | "depth">, shape: PlacedShape): { position: Vector3; quaternion: Quaternion; innerOffset: Vector3 } => {
  const { placement } = shape;
  if (placement.placementType === "wall" && placement.wallLabel) {
    const frame = wallFrameFor(placement.wallLabel, room.width, room.depth);
    const up = new Vector3(0, 1, 0);
    const keepsDirection = frame.along.clone().cross(up).dot(frame.inward) > 0;
    // On walls where "along" and "into the room" would mirror the unit, it is built from the far end instead.
    const unitX = keepsDirection ? frame.along.clone() : frame.along.clone().negate();
    const origin = pointOnWall(frame, keepsDirection ? placement.positionAlongWall : placement.positionAlongWall + shape.width, 0, WALL_GAP);
    const quaternion = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(unitX, up, frame.inward));
    return { position: origin, quaternion, innerOffset: new Vector3(0, 0, 0) };
  }
  return {
    position: new Vector3(placement.positionX * METRES_PER_MILLIMETRE, 0, placement.positionZ * METRES_PER_MILLIMETRE),
    quaternion: new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), (-placement.rotationDegrees * Math.PI) / 180),
    innerOffset: new Vector3((-shape.width / 2) * METRES_PER_MILLIMETRE, 0, (-shape.depth / 2) * METRES_PER_MILLIMETRE),
  };
};

export const applyPlacement = (pivot: Group, room: Pick<EditorRoom, "width" | "depth">, shape: PlacedShape): void => {
  const transform = placementTransform(room, shape);
  pivot.position.copy(transform.position);
  pivot.quaternion.copy(transform.quaternion);
  const unit = pivot.children[0];
  if (unit) unit.position.copy(transform.innerOffset);
};

const tagPickable = (object: Object3D, pickTarget: Record<string, string>) => object.traverse((child) => (child.userData.pickTarget = pickTarget));

/** Builds every modular unit and decor item of a room, each in its own pivot so it can be dragged on its own. */
export const buildFurnishings = async (room: EditorRoom, library: MaterialLibrary, models: ProductModelCache, onModelReady: () => void): Promise<BuiltFurnishings> => {
  const group = new Group();
  group.name = `furnishings:${room.name}`;
  const items = new Map<string, BuiltFurnishing>();
  const look = roomFurnitureLook(room);

  // const addItem = (reference: FurnishingReference, shape: PlacedShape, unit: Group) => {
  //   const pivot = new Group();
  //   pivot.add(unit);
  //   applyPlacement(pivot, room, shape);
  //   tagPickable(pivot, reference.kind === "furniture" ? { roomKey: room.clientKey, part: "furniture", furnitureKey: reference.clientKey } : { roomKey: room.clientKey, part: "decor", decorKey: reference.clientKey });
  //   group.add(pivot);
  //   items.set(reference.clientKey, { reference, pivot, wallLabel: shape.placement.placementType === "wall" ? shape.placement.wallLabel : null, topHeight: shape.heightFromFloor + shape.height });
  // };

  // const addItem = (reference: FurnishingReference, shape: PlacedShape, unit: Group, name: string) => {
  //   const pivot = new Group();
  //   pivot.add(unit);
  //   applyPlacement(pivot, room, shape);
  //   tagPickable(pivot, reference.kind === "furniture" ? { roomKey: room.clientKey, part: "furniture", furnitureKey: reference.clientKey } : { roomKey: room.clientKey, part: "decor", decorKey: reference.clientKey });
  //   const planLabel = buildFurnishingPlanLabel(name, shape.width, shape.depth);
  //   // Pivot-local footprint centre: wall items start at one corner and run +width/+depth; floor items are
  //   // already centred on the pivot (see placementTransform's innerOffset), so the offset there is zero.
  //   const footprintCentreOffset = shape.placement.placementType === "wall" ? { x: shape.width / 2, z: shape.depth / 2 } : { x: 0, z: 0 };
  //   planLabel.position.set(footprintCentreOffset.x * METRES_PER_MILLIMETRE, (shape.heightFromFloor + shape.height) * METRES_PER_MILLIMETRE + 0.05, footprintCentreOffset.z * METRES_PER_MILLIMETRE);
  //   pivot.add(planLabel);
  //   group.add(pivot);
  //   items.set(reference.clientKey, { reference, pivot, wallLabel: shape.placement.placementType === "wall" ? shape.placement.wallLabel : null, topHeight: shape.heightFromFloor + shape.height, planLabel });
  // };


    let labelStaggerIndex = 0;

  const addItem = (reference: FurnishingReference, shape: PlacedShape, unit: Group, name: string) => {
    const pivot = new Group();
    pivot.add(unit);
    applyPlacement(pivot, room, shape);
    tagPickable(pivot, reference.kind === "furniture" ? { roomKey: room.clientKey, part: "furniture", furnitureKey: reference.clientKey } : { roomKey: room.clientKey, part: "decor", decorKey: reference.clientKey });
    const planLabel = buildFurnishingPlanLabel(name, shape.width, shape.depth);
    // Counter this item's own pivot rotation so the label always reads upright in plan view, whichever wall it's on.
    planLabel.quaternion.copy(pivot.quaternion).invert().multiply(FLAT_UPRIGHT_QUATERNION);
    // Pivot-local footprint centre: wall items start at one corner and run +width/+depth; floor items are
    // already centred on the pivot (see placementTransform's innerOffset), so the offset there is zero.
    const footprintCentreOffset = shape.placement.placementType === "wall" ? { x: shape.width / 2, z: shape.depth / 2 } : { x: 0, z: 0 };
    // Every other item's label is pushed further into the room, so two labels side by side along a wall
    // land in alternating rows instead of overlapping.
    const staggerOffsetMetres = labelStaggerIndex % 2 === 1 ? FURNITURE_LABEL_STAGGER_METRES : 0;
    labelStaggerIndex += 1;
    planLabel.position.set(
      footprintCentreOffset.x * METRES_PER_MILLIMETRE,
      (shape.heightFromFloor + shape.height) * METRES_PER_MILLIMETRE + 0.05,
      footprintCentreOffset.z * METRES_PER_MILLIMETRE + staggerOffsetMetres
    );
    pivot.add(planLabel);
    group.add(pivot);
    items.set(reference.clientKey, { reference, pivot, wallLabel: shape.placement.placementType === "wall" ? shape.placement.wallLabel : null, topHeight: shape.heightFromFloor + shape.height, planLabel });
  };
  
  // for (const item of room.furniture) addItem({ kind: "furniture", clientKey: item.clientKey }, item, buildFurnitureUnit(item, look, library));

  // // Use for...of instead of forEach so we can await
  // for (const item of room.furniture) {
  //   const unit = await buildFurnitureUnit(item, look, library);
  //   addItem({ kind: "furniture", clientKey: item.clientKey }, item, unit);
  // }

  // for (const item of room.decorItems) addItem({ kind: "decor", clientKey: item.clientKey }, item, buildDecorItem(item, library, models, onModelReady));


  // Use for...of instead of forEach so we can await
  for (const item of room.furniture) {
    const unit = await buildFurnitureUnit(item, look, library);
    // addItem({ kind: "furniture", clientKey: item.clientKey }, item, unit, item.name);
        addItem({ kind: "furniture", clientKey: item.clientKey }, item, unit, humanizeTypeName(item.furnitureType));

  }

  // for (const item of room.decorItems) addItem({ kind: "decor", clientKey: item.clientKey }, item, buildDecorItem(item, library, models, onModelReady), item.name);
    for (const item of room.decorItems) addItem({ kind: "decor", clientKey: item.clientKey }, item, buildDecorItem(item, library, models, onModelReady), humanizeTypeName(item.decorType));

  return {
    group,
    items,
    // dispose: () => {
    //   // Materials belong to the MaterialLibrary and brand models to the ProductModelCache; only built geometry is freed.
    //   const freeGeometry = (object: Object3D) => {
    //     if (object.userData.isSharedModel) return;
    //     if (object instanceof InstancedMesh) object.dispose();
    //     else if (object instanceof Mesh || object instanceof LineSegments) object.geometry.dispose();
    //     for (const child of object.children) freeGeometry(child);
    //   };
    //   freeGeometry(group);
    // },

    dispose: () => {
      // Materials belong to the MaterialLibrary and brand models to the ProductModelCache; only built geometry is freed.
      const freeGeometry = (object: Object3D) => {
        if (object.userData.isSharedModel) return;
        if (object instanceof InstancedMesh) object.dispose();
        else if (object instanceof Mesh || object instanceof LineSegments) object.geometry.dispose();
        for (const child of object.children) freeGeometry(child);
      };
      freeGeometry(group);
      // Plan-label canvas textures aren't shared with the MaterialLibrary, so free them here.
      for (const item of items.values()) {
        const labelMaterial = item.planLabel.material as MeshBasicMaterial;
        labelMaterial.map?.dispose();
        labelMaterial.dispose();
      }
    },
  };
};
 
