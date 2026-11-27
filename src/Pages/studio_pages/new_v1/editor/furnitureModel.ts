import { ACCESSORY_LABELS, FURNITURE_CATALOG } from "../catalog/furnitureCatalog";
//////////////////////////////CHANGES STARTED////////////////////////////
import { variantsFor } from "../catalog/furnitureVariants";
///////////////////////////////CHAGNES ENDED////////////////////////////////////

import { DECOR_CATALOG, BRAND_PRODUCT_DECOR_TYPE } from "../catalog/decorCatalog";
import type { BrandProduct } from "../integration/brandLibrary";
import type { FurnitureMaterials, MaterialSelection, ObjectPlacement, PricedFields, ShutterType, WallLabel } from "../types/studio.types";
import { createClientKey, WALL_LABEL_ORDER, wallLength } from "./editorModel";
import type { EditorDecor, EditorFurniture, EditorRoom } from "./editorModel";
import {
  decorCandidate,
  findConflicts,
  findFreeSpotOnFloor,
  findFreeStartOnWall,
  furnitureCandidate,
  NEXT_WALL_CLOCKWISE,
} from "./furnitureLayout";
import type { FurnishingReference } from "./furnitureLayout";

/** The result of a change that has to fit: the new room, or why it was refused (nothing changes then). */
export type LayoutResult = { isApplied: true; room: EditorRoom; selectedKey: string | null } | { isApplied: false; message: string };

/** A copy is a new item: it must not carry the original's backend id. */
const withoutSavedId = <Item extends { _id?: string }>(item: Item): Omit<Item, "_id"> => {
  const { _id, ...fields } = item;
  void _id;
  return fields;
};

const refused = (message: string): LayoutResult => ({ isApplied: false, message });
const applied = (room: EditorRoom, selectedKey: string | null = null): LayoutResult => ({ isApplied: true, room, selectedKey });

/** Which way a free item faces: its back against this wall, front into the room. */
export const BACK_TO_WALL_ROTATION: Record<WallLabel, number> = { A: 0, D: 90, C: 180, B: 270 };
const OPPOSITE_WALL: Record<WallLabel, WallLabel> = { A: "C", C: "A", B: "D", D: "B" };

// const unpriced = (unit: PricedFields["unit"], quantity = 1): PricedFields => ({ rateConfigurationItemId: null, rateConfigurationItemName: "", unitPrice: 0, quantity, unit, totalPrice: 0, labourCategoryName: null, labourRatePerSquareFoot: 0, labourCost: 0 });
const unpriced = (unit: PricedFields["unit"], quantity = 1): PricedFields => ({ rateConfigurationItemId: null, rateConfigurationItemName: "", unitPrice: 0, quantity, unit, totalPrice: 0, labourCategoryId: null, labourCategoryName: null, labourRatePerSquareFoot: 0, labourCost: 0 });

const wallPlacement = (wallLabel: WallLabel, wallRow: "lower" | "upper", positionAlongWall: number): ObjectPlacement => ({
  placementType: "wall",
  wallLabel,
  wallRow,
  positionAlongWall: Math.round(positionAlongWall),
  positionX: 0,
  positionZ: 0,
  rotationDegrees: 0,
});

const floorPlacement = (positionX: number, positionZ: number, rotationDegrees: number): ObjectPlacement => ({
  placementType: "freeStanding",
  wallLabel: null,
  wallRow: null,
  positionAlongWall: 0,
  positionX: Math.round(positionX),
  positionZ: Math.round(positionZ),
  rotationDegrees,
});

/** A point `distanceFromWall` mm into the room, `along` mm along the wall (room coordinates). */
const pointFromWall = (room: EditorRoom, wallLabel: WallLabel, along: number, distanceFromWall: number): { x: number; z: number } => {
  if (wallLabel === "A") return { x: along, z: distanceFromWall };
  if (wallLabel === "C") return { x: along, z: room.depth - distanceFromWall };
  if (wallLabel === "B") return { x: distanceFromWall, z: along };
  return { x: room.width - distanceFromWall, z: along };
};

const distanceAcross = (room: EditorRoom, wallLabel: WallLabel): number => (wallLabel === "A" || wallLabel === "C" ? room.depth : room.width);

const nextCode = (room: EditorRoom): string => {
  const highest = room.furniture.reduce((maximum, item) => Math.max(maximum, Number(item.code.replace(/^\D+/, "")) || 0), 0);
  return `U${highest + 1}`;
};

/* ------------------------------------------------------------------ */
/* Creating                                                            */
/* ------------------------------------------------------------------ */

export const createFurnitureItem = (room: EditorRoom, furnitureType: string, placement: ObjectPlacement): EditorFurniture | null => {
  const catalogEntry = FURNITURE_CATALOG[furnitureType];
  if (!catalogEntry) return null;
  // const defaultWidth = catalogEntry.isBed ? catalogEntry.minimumWidth : Math.min(catalogEntry.maximumWidth, Math.max(catalogEntry.minimumWidth, 600));

  /////////////////////////////CHANGES STARTED/////////////////////////////////////
  // const defaultWidth = catalogEntry.isBed ? catalogEntry.minimumWidth : Math.min(catalogEntry.maximumWidth, Math.max(catalogEntry.minimumWidth, 600));
  const defaultWidth = catalogEntry.isBed ? catalogEntry.minimumWidth : Math.min(catalogEntry.maximumWidth, Math.max(catalogEntry.minimumWidth, catalogEntry.defaultWidth ?? 600));
//////////////////////////////CHAGNES ENDED////////////////////////////////////////
  return {
    clientKey: createClientKey(),
    code: nextCode(room),
    furnitureType,
    placement,
    width: furnitureType === "queenBedWithStorage" ? 1600 : defaultWidth,
    height: catalogEntry.height,
    depth: catalogEntry.depth,
    heightFromFloor: catalogEntry.heightFromFloor,
    headboardHeight: catalogEntry.headboardHeight,
    shutterType: catalogEntry.defaultShutterType,
    shelfCount: catalogEntry.shelfCount,
    drawerCount: catalogEntry.drawerCount,
    hasHangingRod: catalogEntry.hasHangingRod,
    hasHydraulicLift: catalogEntry.defaultAccessoryTypes.includes("hydraulicLift"),
    hasUpholsteredHeadboard: catalogEntry.isBed,
    isCustomSize: false,
    shutterFinishOverride: null,
    accessories: catalogEntry.defaultAccessoryTypes
      .filter((accessoryType) => accessoryType !== "hydraulicLift")
      .map((accessoryType) => ({ accessoryType, label: ACCESSORY_LABELS[accessoryType] ?? accessoryType, ...unpriced("piece") })),
    pricingMethod: "computedFromPanels",
    priceBreakdown: [],
    materialCost: 0,
    // labourCost: 0,
    installationCost: 0,
    marginAmount: 0,
    ...unpriced("piece"),
  };
};

export const createDecorItem = (decorType: string, placement: ObjectPlacement, colour?: string): EditorDecor | null => {
  const catalogEntry = DECOR_CATALOG[decorType];
  if (!catalogEntry) return null;
  return {
    clientKey: createClientKey(),
    decorType,
    label: catalogEntry.displayName,
    placement,
    width: catalogEntry.width,
    height: catalogEntry.height,
    depth: catalogEntry.depth,
    heightFromFloor: catalogEntry.heightFromFloor,
    colour: colour ?? catalogEntry.colours[0].colour,
    modelUrl: "",
    imageUrl: "",
    isIncludedInQuote: false,
    ...unpriced("piece"),
  };
};

/** Adds a modular unit on the preferred wall (or the next walls) at the first spot where it fits. */
export const addFurniture = (room: EditorRoom, furnitureType: string, preferredWall: WallLabel): LayoutResult => {
  const catalogEntry = FURNITURE_CATALOG[furnitureType];
  if (!catalogEntry) return refused("Unknown furniture type");
  const item = createFurnitureItem(room, furnitureType, wallPlacement(preferredWall, catalogEntry.wallRow, 0));
  if (!item) return refused("Unknown furniture type");
  const wallsToTry = [preferredWall, ...WALL_LABEL_ORDER.filter((wallLabel) => wallLabel !== preferredWall)];
  for (const wallLabel of wallsToTry) {
    const start = findFreeStartOnWall(room, furnitureCandidate({ ...item, placement: wallPlacement(wallLabel, catalogEntry.wallRow, 0) }), wallLabel, 0);
    if (start === null) continue;
    const placed: EditorFurniture = { ...item, placement: wallPlacement(wallLabel, catalogEntry.wallRow, start) };
    return applied({ ...room, furniture: [...room.furniture, placed] }, placed.clientKey);
  }
  return refused(`No free ${item.width} mm on any wall for a ${catalogEntry.displayName.toLowerCase()}. Make space or make it narrower.`);
};

/** Adds loose furniture or decor: wall items on the preferred wall, floor items in the first clear spot near the middle. */
export const addDecor = (room: EditorRoom, decorType: string, preferredWall: WallLabel, colour?: string): LayoutResult => {
  const catalogEntry = DECOR_CATALOG[decorType];
  if (!catalogEntry) return refused("Unknown item");
  if (catalogEntry.mount === "wall") {
    const item = createDecorItem(decorType, wallPlacement(preferredWall, "upper", 0), colour);
    if (!item) return refused("Unknown item");
    for (const wallLabel of [preferredWall, ...WALL_LABEL_ORDER.filter((candidateWall) => candidateWall !== preferredWall)]) {
      const middle = wallLength(room, wallLabel) / 2 - item.width / 2;
      const start = findFreeStartOnWall(room, decorCandidate({ ...item, placement: wallPlacement(wallLabel, "upper", 0) }), wallLabel, middle);
      if (start === null) continue;
      const placed = { ...item, placement: wallPlacement(wallLabel, "upper", start) };
      return applied({ ...room, decorItems: [...room.decorItems, placed] }, placed.clientKey);
    }
    return refused(`No free wall space for ${catalogEntry.displayName.toLowerCase()}`);
  }
  const item = createDecorItem(decorType, floorPlacement(room.width / 2, room.depth / 2, BACK_TO_WALL_ROTATION[preferredWall]), colour);
  if (!item) return refused("Unknown item");
  const spot = findFreeSpotOnFloor(room, decorCandidate(item), room.width / 2, room.depth / 2);
  if (!spot) return refused(`No clear floor space for ${catalogEntry.displayName.toLowerCase()}`);
  const placed = { ...item, placement: floorPlacement(spot.positionX, spot.positionZ, item.placement.rotationDegrees) };
  return applied({ ...room, decorItems: [...room.decorItems, placed] }, placed.clientKey);
};

/** Adds a brand product from the library, shown with its own 3D model, or its photo on a box of its size. */
export const addBrandProduct = (room: EditorRoom, product: BrandProduct, preferredWall: WallLabel): LayoutResult => {
  const base: EditorDecor = {
    clientKey: createClientKey(),
    decorType: BRAND_PRODUCT_DECOR_TYPE,
    label: [product.brandName, product.productName].filter(Boolean).join(" · "),
    placement: product.mount === "wall" ? wallPlacement(preferredWall, "upper", 0) : floorPlacement(room.width / 2, room.depth / 2, BACK_TO_WALL_ROTATION[preferredWall]),
    width: product.width,
    height: product.height,
    depth: product.depth,
    heightFromFloor: product.heightFromFloor,
    colour: "#CCCCCC",
    modelUrl: product.modelUrl,
    imageUrl: product.imageUrl,
    isIncludedInQuote: true,
    ...unpriced("piece"),
    rateConfigurationItemId: product.rateConfigurationItemId,
    rateConfigurationItemName: [product.brandName, product.productName].filter(Boolean).join(" · "),
    unitPrice: product.unitPrice,
  };
  if (product.mount === "wall") {
    const start = findFreeStartOnWall(room, decorCandidate(base), preferredWall, wallLength(room, preferredWall) / 2 - base.width / 2);
    if (start === null) return refused(`No free space on wall ${preferredWall}`);
    const placed = { ...base, placement: wallPlacement(preferredWall, "upper", start) };
    return applied({ ...room, decorItems: [...room.decorItems, placed] }, placed.clientKey);
  }
  const spot = findFreeSpotOnFloor(room, decorCandidate(base), room.width / 2, room.depth / 2);
  if (!spot) return refused("No clear floor space for this product");
  const placed = { ...base, placement: floorPlacement(spot.positionX, spot.positionZ, base.placement.rotationDegrees) };
  return applied({ ...room, decorItems: [...room.decorItems, placed] }, placed.clientKey);
};

/* ------------------------------------------------------------------ */
/* Moving, turning, copying, removing                                  */
/* ------------------------------------------------------------------ */

const firstConflictMessage = (room: EditorRoom, candidate: Parameters<typeof findConflicts>[1]): string | null => findConflicts(room, candidate)[0]?.message ?? null;

/** Puts an item at a new placement if it fits there; otherwise nothing changes. */
export const placeFurnishing = (room: EditorRoom, reference: FurnishingReference, placement: ObjectPlacement): LayoutResult => {
  if (reference.kind === "furniture") {
    const item = room.furniture.find((candidate) => candidate.clientKey === reference.clientKey);
    if (!item) return refused("That unit is no longer in the room");
    const moved = { ...item, placement };
    const conflict = firstConflictMessage(room, furnitureCandidate(moved));
    if (conflict) return refused(conflict);
    return applied({ ...room, furniture: room.furniture.map((candidate) => (candidate.clientKey === item.clientKey ? moved : candidate)) }, item.clientKey);
  }
  const item = room.decorItems.find((candidate) => candidate.clientKey === reference.clientKey);
  if (!item) return refused("That item is no longer in the room");
  const moved = { ...item, placement };
  const conflict = firstConflictMessage(room, decorCandidate(moved));
  if (conflict) return refused(conflict);
  return applied({ ...room, decorItems: room.decorItems.map((candidate) => (candidate.clientKey === item.clientKey ? moved : candidate)) }, item.clientKey);
};

const findPlacedShape = (room: EditorRoom, reference: FurnishingReference): EditorFurniture | EditorDecor | undefined =>
  reference.kind === "furniture" ? room.furniture.find((item) => item.clientKey === reference.clientKey) : room.decorItems.find((item) => item.clientKey === reference.clientKey);

export type NudgeDirection = "left" | "right" | "forward" | "back";

/** Moves an item by `step` mm: wall items slide along their wall; floor items move left/right/forward/back on the plan. */
export const nudgeFurnishing = (room: EditorRoom, reference: FurnishingReference, direction: NudgeDirection, step: number): LayoutResult => {
  const item = findPlacedShape(room, reference);
  if (!item) return refused("Nothing to move");
  const placement = item.placement;
  if (placement.placementType === "wall") {
    if (direction !== "left" && direction !== "right") return refused("Wall units move along their wall only");
    return placeFurnishing(room, reference, { ...placement, positionAlongWall: placement.positionAlongWall + (direction === "right" ? step : -step) });
  }
  const deltaX = direction === "left" ? -step : direction === "right" ? step : 0;
  const deltaZ = direction === "forward" ? -step : direction === "back" ? step : 0;
  return placeFurnishing(room, reference, { ...placement, positionX: placement.positionX + deltaX, positionZ: placement.positionZ + deltaZ });
};

/** Turns a floor item 90°; a wall unit moves to the next wall clockwise, at the first spot where it fits. */
export const rotateFurnishing = (room: EditorRoom, reference: FurnishingReference): LayoutResult => {
  const item = findPlacedShape(room, reference);
  if (!item) return refused("Nothing to turn");
  const placement = item.placement;
  if (placement.placementType !== "wall" || !placement.wallLabel) {
    return placeFurnishing(room, reference, { ...placement, rotationDegrees: (placement.rotationDegrees + 90) % 360 });
  }
  let nextWall: WallLabel = placement.wallLabel;
  for (let turn = 0; turn < 3; turn += 1) {
    nextWall = NEXT_WALL_CLOCKWISE[nextWall];
    const candidatePlacement = { ...placement, wallLabel: nextWall, positionAlongWall: 0 };
    const candidate = reference.kind === "furniture" ? furnitureCandidate({ ...(item as EditorFurniture), placement: candidatePlacement }) : decorCandidate({ ...(item as EditorDecor), placement: candidatePlacement });
    const start = findFreeStartOnWall(room, candidate, nextWall, Math.min(placement.positionAlongWall, wallLength(room, nextWall) - item.width));
    if (start !== null) return placeFurnishing(room, reference, { ...candidatePlacement, positionAlongWall: start });
  }
  return refused("No other wall has room for it");
};

/** Copies an item into the nearest free space beside it. */
export const duplicateFurnishing = (room: EditorRoom, reference: FurnishingReference): LayoutResult => {
  const item = findPlacedShape(room, reference);
  if (!item) return refused("Nothing to copy");
  const copyKey = createClientKey();
  const placement = item.placement;
  if (reference.kind === "furniture") {
    const copy: EditorFurniture = { ...(item as EditorFurniture), clientKey: copyKey, code: nextCode(room), accessories: (item as EditorFurniture).accessories.map(withoutSavedId), priceBreakdown: [] };
    delete copy._id;
    if (placement.placementType === "wall" && placement.wallLabel) {
      const start = findFreeStartOnWall(room, furnitureCandidate(copy), placement.wallLabel, placement.positionAlongWall + item.width);
      if (start === null) return refused(`No free ${item.width} mm left on wall ${placement.wallLabel}`);
      return applied({ ...room, furniture: [...room.furniture, { ...copy, placement: { ...placement, positionAlongWall: start } }] }, copyKey);
    }
    const spot = findFreeSpotOnFloor(room, furnitureCandidate(copy), placement.positionX + item.width + 50, placement.positionZ);
    if (!spot) return refused("No clear floor space for a copy");
    return applied({ ...room, furniture: [...room.furniture, { ...copy, placement: { ...placement, ...spot } }] }, copyKey);
  }
  const copy: EditorDecor = { ...(item as EditorDecor), clientKey: copyKey };
  delete copy._id;
  if (placement.placementType === "wall" && placement.wallLabel) {
    const start = findFreeStartOnWall(room, decorCandidate(copy), placement.wallLabel, placement.positionAlongWall + item.width);
    if (start === null) return refused("No free wall space for a copy");
    return applied({ ...room, decorItems: [...room.decorItems, { ...copy, placement: { ...placement, positionAlongWall: start } }] }, copyKey);
  }
  const spot = findFreeSpotOnFloor(room, decorCandidate(copy), placement.positionX + item.width + 50, placement.positionZ);
  if (!spot) return refused("No clear floor space for a copy");
  return applied({ ...room, decorItems: [...room.decorItems, { ...copy, placement: { ...placement, ...spot } }] }, copyKey);
};

export const removeFurnishing = (room: EditorRoom, reference: FurnishingReference): EditorRoom =>
  reference.kind === "furniture"
    ? { ...room, furniture: room.furniture.filter((item) => item.clientKey !== reference.clientKey) }
    : { ...room, decorItems: room.decorItems.filter((item) => item.clientKey !== reference.clientKey) };

/* ------------------------------------------------------------------ */
/* Size and options                                                    */
/* ------------------------------------------------------------------ */

export interface FurnitureSizeChanges {
  width?: number;
  height?: number;
  depth?: number;
  heightFromFloor?: number;
}

/** New size within the type's limits; refused if it would clash or leave the room. Marks custom sizes. */
export const resizeFurniture = (room: EditorRoom, clientKey: string, changes: FurnitureSizeChanges): LayoutResult => {
  const item = room.furniture.find((candidate) => candidate.clientKey === clientKey);
  if (!item) return refused("That unit is no longer in the room");
  const catalogEntry = FURNITURE_CATALOG[item.furnitureType];
  const width = Math.round(Math.max(catalogEntry?.minimumWidth ?? 200, Math.min(catalogEntry?.maximumWidth ?? 3000, changes.width ?? item.width)));
  const height = Math.round(Math.max(150, Math.min(room.wallHeight, changes.height ?? item.height)));
  const depth = Math.round(Math.max(200, Math.min(2400, changes.depth ?? item.depth)));
  const heightFromFloor = Math.round(Math.max(0, Math.min(room.wallHeight - height, changes.heightFromFloor ?? item.heightFromFloor)));
  const resized: EditorFurniture = { ...item, width, height, depth, heightFromFloor };
  resized.isCustomSize = !catalogEntry || height !== catalogEntry.height || depth !== catalogEntry.depth || heightFromFloor !== catalogEntry.heightFromFloor;
  const conflict = firstConflictMessage(room, furnitureCandidate(resized));
  if (conflict) return refused(conflict);
  return applied({ ...room, furniture: room.furniture.map((candidate) => (candidate.clientKey === clientKey ? resized : candidate)) }, clientKey);
};

export const resizeDecor = (room: EditorRoom, clientKey: string, width: number): LayoutResult => {
  const item = room.decorItems.find((candidate) => candidate.clientKey === clientKey);
  if (!item) return refused("That item is no longer in the room");
  const resized = { ...item, width: Math.round(Math.max(300, Math.min(6000, width))) };
  const conflict = firstConflictMessage(room, decorCandidate(resized));
  if (conflict) return refused(conflict);
  return applied({ ...room, decorItems: room.decorItems.map((candidate) => (candidate.clientKey === clientKey ? resized : candidate)) }, clientKey);
};


// export type FurnitureOptionChanges = Partial<Pick<EditorFurniture, "shutterType" | "shelfCount" | "drawerCount" | "hasHangingRod" | "hasHydraulicLift" | "hasUpholsteredHeadboard" | "shutterFinishOverride">>;
//////////////////////////////CHANGES STARTED////////////////////////////
// designVariant: the unit's design variation (catalog/furnitureVariants.ts).
export type FurnitureOptionChanges = Partial<Pick<EditorFurniture, "shutterType" | "shelfCount" | "drawerCount" | "hasHangingRod" | "hasHydraulicLift" | "hasUpholsteredHeadboard" | "shutterFinishOverride" | "designVariant">>;
///////////////////////////////CHAGNES ENDED////////////////////////////////////


export const updateFurnitureOptions = (room: EditorRoom, clientKey: string, changes: FurnitureOptionChanges): EditorRoom => ({
  ...room,
  furniture: room.furniture.map((item) => {
    if (item.clientKey !== clientKey) return item;
    const shelfCount = Math.max(0, Math.min(20, Math.round(changes.shelfCount ?? item.shelfCount)));
    const drawerCount = Math.max(0, Math.min(12, Math.round(changes.drawerCount ?? item.drawerCount)));
    const shutterType: ShutterType = changes.shutterType ?? item.shutterType;
    return { ...item, ...changes, shelfCount, drawerCount, shutterType };
  }),
});


//////////////////////////////CHANGES STARTED////////////////////////////
/**
 * Picks a design variation for a unit: saves its key and sets the options that go with it (shutter type, shelves,
 * drawers, hanging rod), only those the unit type offers. Size, finish and accessories are kept.
 */
export const setFurnitureVariant = (room: EditorRoom, clientKey: string, variantKey: string): EditorRoom => {
  const item = room.furniture.find((candidate) => candidate.clientKey === clientKey);
  if (!item) return room;
  const picked = variantsFor(item.furnitureType).find((candidate) => candidate.variantKey === variantKey);
  if (!picked) return room;
  const catalogEntry = FURNITURE_CATALOG[item.furnitureType];
  const options = picked.options ?? {};
  const changes: FurnitureOptionChanges = { designVariant: picked.variantKey };
  if (options.shutterType && catalogEntry?.shutterOptions.includes(options.shutterType)) changes.shutterType = options.shutterType;
  if (options.shelfCount != null) changes.shelfCount = options.shelfCount;
  if (options.drawerCount != null) changes.drawerCount = options.drawerCount;
  if (options.hasHangingRod != null) changes.hasHangingRod = options.hasHangingRod;
  return updateFurnitureOptions(room, clientKey, changes);
};
///////////////////////////////CHAGNES ENDED////////////////////////////////////


export const toggleAccessory = (room: EditorRoom, clientKey: string, accessoryType: string): EditorRoom => ({
  ...room,
  furniture: room.furniture.map((item) => {
    if (item.clientKey !== clientKey) return item;
    const hasIt = item.accessories.some((accessory) => accessory.accessoryType === accessoryType);
    return {
      ...item,
      accessories: hasIt
        ? item.accessories.filter((accessory) => accessory.accessoryType !== accessoryType)
        : [...item.accessories, { accessoryType, label: ACCESSORY_LABELS[accessoryType] ?? accessoryType, ...unpriced("piece") }],
    };
  }),
});

/** Room-wide material for one role (shutter finish, carcass board, worktop, handle…). */
export const setRoomFurnitureMaterial = (room: EditorRoom, role: keyof FurnitureMaterials, selection: Partial<MaterialSelection>): EditorRoom => ({
  ...room,
  furnitureMaterials: {
    ...room.furnitureMaterials,
    [role]: {
      ...room.furnitureMaterials[role],
      ...selection,
      // A different finish or a different swatch drops the old rate item unless the new one brings its own.
      ...(selection.rateConfigurationItemId === undefined && (selection.materialType !== undefined || selection.colour !== undefined) ? { rateConfigurationItemId: null, rateConfigurationItemName: "", unitPrice: 0 } : {}),
    },
  },
});

export const updateDecor = (room: EditorRoom, clientKey: string, changes: Partial<Pick<EditorDecor, "colour" | "label" | "isIncludedInQuote" | "heightFromFloor">>): EditorRoom => ({
  ...room,
  decorItems: room.decorItems.map((item) => (item.clientKey === clientKey ? { ...item, ...changes } : item)),
});

/* ------------------------------------------------------------------ */
/* Style this room                                                     */
/* ------------------------------------------------------------------ */

const STYLE_FABRICS: Partial<Record<EditorRoom["roomKind"], { main: string; accent: string; rug: string }>> = {
  living: { main: "#1F6F78", accent: "#D29A2E", rug: "#CDBFA8" },
  bedroom: { main: "#24345C", accent: "#D9A6A0", rug: "#D9A6A0" },
  kidsRoom: { main: "#D29A2E", accent: "#1F6F78", rug: "#EEE8DC" },
  study: { main: "#3D3F45", accent: "#6F7A45", rug: "#CDBFA8" },
};

/**
 * Dresses the room with loose furniture and decor for its type, like the HTML studio: sofa facing the TV,
 * coffee table and rug, plants, art, AC, curtains at every window, dining set, bathroom fittings…
 * Earlier decor is replaced (brand products are kept). Anything that would clash is moved to a clear spot or left out.
 */
export const styleRoom = (room: EditorRoom): EditorRoom => {
  const fabrics = STYLE_FABRICS[room.roomKind] ?? { main: "#CDBFA8", accent: "#1F6F78", rug: "#CDBFA8" };
  let styled: EditorRoom = { ...room, decorItems: room.decorItems.filter((item) => item.decorType === BRAND_PRODUCT_DECOR_TYPE) };
  const findUnit = (types: string[]) => styled.furniture.find((item) => types.includes(item.furnitureType) && item.placement.placementType === "wall");

  const addOnFloor = (decorType: string, wallLabel: WallLabel, along: number, distanceFromWall: number, facesAwayFrom: WallLabel, colour?: string, width?: number) => {
    const point = pointFromWall(styled, wallLabel, along, distanceFromWall);
    const item = createDecorItem(decorType, floorPlacement(point.x, point.z, BACK_TO_WALL_ROTATION[facesAwayFrom]), colour);
    if (!item) return;
    if (width) item.width = width;
    const isRug = DECOR_CATALOG[decorType]?.isRug === true;
    if (isRug || findConflicts(styled, decorCandidate(item)).length === 0) {
      styled = { ...styled, decorItems: [...styled.decorItems, item] };
      return;
    }
    const spot = findFreeSpotOnFloor(styled, decorCandidate(item), point.x, point.z);
    if (spot && Math.hypot(spot.positionX - point.x, spot.positionZ - point.z) <= 700) {
      styled = { ...styled, decorItems: [...styled.decorItems, { ...item, placement: { ...item.placement, ...spot } }] };
    }
  };
  const addOnWall = (decorType: string, wallLabel: WallLabel, centreAlong: number, colour?: string, heightFromFloor?: number, width?: number) => {
    const item = createDecorItem(decorType, wallPlacement(wallLabel, "upper", 0), colour);
    if (!item) return;
    if (width) item.width = Math.min(width, wallLength(styled, wallLabel));
    if (heightFromFloor !== undefined) item.heightFromFloor = heightFromFloor;
    const start = findFreeStartOnWall(styled, decorCandidate(item), wallLabel, Math.max(0, centreAlong - item.width / 2));
    if (start === null || Math.abs(start + item.width / 2 - centreAlong) > 600) return;
    styled = { ...styled, decorItems: [...styled.decorItems, { ...item, placement: wallPlacement(wallLabel, "upper", start) }] };
  };
  const curtainsAtWindows = () => {
    for (const opening of styled.openings.filter((candidate) => candidate.openingType === "window" || candidate.openingType === "slidingDoor")) {
      const length = wallLength(styled, opening.wallLabel);
      const width = Math.min(length, opening.width + 600);
      const item = createDecorItem("curtains", wallPlacement(opening.wallLabel, "upper", Math.max(0, Math.min(length - width, opening.positionAlongWall - 300))), fabrics.rug);
      if (!item) continue;
      item.width = width;
      item.height = Math.min(styled.wallHeight - 100, item.height);
      styled = { ...styled, decorItems: [...styled.decorItems, item] };
    }
  };

  const kind = styled.roomKind;
  if (kind === "living") {
    // Sofa facing the TV wall: try the TV unit's wall first, then the others; biggest sofa that fits; slide along to clear doors.
    const tvUnit = findUnit(["tvUnit"]);
    const preferredTvWall: WallLabel = tvUnit?.placement.wallLabel ?? "A";
    const tvWalls: WallLabel[] = [preferredTvWall, ...WALL_LABEL_ORDER.filter((wallLabel) => wallLabel !== preferredTvWall)];
    let chosen: { tvWall: WallLabel; sofa: EditorDecor; centreAlong: number } | null = null;
    for (const tvWall of tvWalls) {
      const length = wallLength(styled, tvWall);
      const across = distanceAcross(styled, tvWall);
      const centreAlong = tvUnit && tvWall === preferredTvWall ? tvUnit.placement.positionAlongWall + tvUnit.width / 2 : length / 2;
      const sofaTypes = ["sofaLShaped", "sofaThreeSeater", "sofaTwoSeater"].filter((sofaType) => DECOR_CATALOG[sofaType].width <= length - 200 && DECOR_CATALOG[sofaType].depth + 1500 <= across);
      for (const sofaType of sofaTypes) {
        const sofaEntry = DECOR_CATALOG[sofaType];
        for (const offset of [0, 300, -300, 600, -600, 900, -900]) {
          const along = Math.min(Math.max(centreAlong + offset, sofaEntry.width / 2 + 100), length - sofaEntry.width / 2 - 100);
          const point = pointFromWall(styled, tvWall, along, across - sofaEntry.depth / 2 - 120);
          const sofa = createDecorItem(sofaType, floorPlacement(point.x, point.z, BACK_TO_WALL_ROTATION[OPPOSITE_WALL[tvWall]]), fabrics.main);
          if (sofa && findConflicts(styled, decorCandidate(sofa)).length === 0) {
            chosen = { tvWall, sofa, centreAlong: along };
            break;
          }
        }
        if (chosen) break;
      }
      if (chosen) break;
    }
    const tvWall = chosen?.tvWall ?? preferredTvWall;
    const length = wallLength(styled, tvWall);
    const across = distanceAcross(styled, tvWall);
    const centreAlong = chosen?.centreAlong ?? length / 2;
    if (chosen) {
      styled = { ...styled, decorItems: [...styled.decorItems, chosen.sofa] };
      const coffeeDistance = across - chosen.sofa.depth - 120 - 400 - 300;
      if (coffeeDistance > 700) {
        addOnFloor("largeRug", tvWall, centreAlong, coffeeDistance, OPPOSITE_WALL[tvWall], fabrics.rug, Math.min(2400, length - 600));
        addOnFloor("coffeeTable", tvWall, centreAlong, coffeeDistance, OPPOSITE_WALL[tvWall], "#6B4429");
      }
    }
    addOnFloor("tallPlant", tvWall, 350, across - 350, tvWall);
    addOnFloor("floorLamp", tvWall, length - 350, across - 350, tvWall);
    if (!tvUnit || tvUnit.placement.wallLabel !== tvWall) addOnWall("wallTelevision", tvWall, centreAlong, undefined, 1000);
    addOnWall("largeWallArt", OPPOSITE_WALL[tvWall], wallLength(styled, OPPOSITE_WALL[tvWall]) / 2, fabrics.accent, 1450);
  } else if (kind === "dining") {
    const isLarge = styled.width >= 3000 && styled.depth >= 3000;
    const item = createDecorItem(isLarge ? "diningSetSix" : "diningSetFour", floorPlacement(styled.width / 2, styled.depth / 2, styled.width >= styled.depth ? 0 : 90), "#8A5A2B");
    if (item && findConflicts(styled, decorCandidate(item)).length === 0) styled = { ...styled, decorItems: [...styled.decorItems, item] };
    addOnWall("largeWallArt", "A", wallLength(styled, "A") / 2, "#2F7D62", 1400);
  } else if (kind === "bedroom" || kind === "kidsRoom") {
    const bed = findUnit(["singleBedWithStorage", "queenBedWithStorage", "kingBedWithStorage"]);
    if (bed?.placement.wallLabel) {
      const bedWall = bed.placement.wallLabel;
      const centreAlong = bed.placement.positionAlongWall + bed.width / 2;
      addOnFloor("bedroomRug", bedWall, centreAlong, bed.depth * 0.7, bedWall, fabrics.rug, Math.min(bed.width + 900, 2400));
      if (kind === "bedroom") {
        addOnFloor("bedEndBench", bedWall, centreAlong, bed.depth + 280, OPPOSITE_WALL[bedWall], fabrics.main);
        addOnWall("largeWallArt", bedWall, centreAlong, fabrics.accent, Math.max(bed.headboardHeight, bed.height + 400) + 250);
        addOnWall("splitAirConditioner", OPPOSITE_WALL[bedWall], wallLength(styled, OPPOSITE_WALL[bedWall]) / 2, undefined, Math.min(2250, styled.wallHeight - 400));
      } else {
        addOnFloor("beanBag", OPPOSITE_WALL[bedWall], 600, 600, OPPOSITE_WALL[bedWall], fabrics.main);
      }
    }
    addOnFloor("smallPlant", bed?.placement.wallLabel ?? "A", 230, 230, bed?.placement.wallLabel ?? "A");
    const desk = findUnit(["studyTable"]);
    if (desk?.placement.wallLabel) addOnFloor("officeChair", desk.placement.wallLabel, desk.placement.positionAlongWall + desk.width / 2, desk.depth + 150, OPPOSITE_WALL[desk.placement.wallLabel], fabrics.main);
  } else if (kind === "study") {
    const desk = findUnit(["studyTable"]);
    if (desk?.placement.wallLabel) addOnFloor("officeChair", desk.placement.wallLabel, desk.placement.positionAlongWall + desk.width / 2, desk.depth + 150, OPPOSITE_WALL[desk.placement.wallLabel], fabrics.main);
    addOnFloor("tallPlant", OPPOSITE_WALL[desk?.placement.wallLabel ?? "A"], 350, 350, OPPOSITE_WALL[desk?.placement.wallLabel ?? "A"]);
  } else if (kind === "foyer") {
    addOnFloor("tallPlant", "C", 350, 350, "C");
    addOnWall("smallWallArt", "B", wallLength(styled, "B") / 2, "#E06C3C", 1450);
  } else if (kind === "bathroom") {
    const wallsWithoutDoors = WALL_LABEL_ORDER.filter((wallLabel) => !styled.openings.some((opening) => opening.wallLabel === wallLabel && opening.openingType === "door"));
    const toiletWall = wallsWithoutDoors[0] ?? "A";
    const basinWall = wallsWithoutDoors[1] ?? OPPOSITE_WALL[toiletWall];
    addOnFloor("westernToilet", toiletWall, Math.min(600, wallLength(styled, toiletWall) / 2), 340, toiletWall);
    addOnWall("washBasin", basinWall, wallLength(styled, basinWall) / 2, undefined, 800);
    addOnWall("roundMirror", basinWall, wallLength(styled, basinWall) / 2, "#6B4429", 1150);
  } else if (kind === "balcony") {
    const longWall: WallLabel = styled.width >= styled.depth ? "A" : "B";
    addOnFloor("tallPlant", longWall === "A" ? "B" : "A", 300, 300, longWall === "A" ? "B" : "A");
    addOnFloor("loungeChair", longWall, wallLength(styled, longWall) / 2, 450, longWall, "#1F6F78");
  } else if (kind === "utility") {
    const freeWall = WALL_LABEL_ORDER.find((wallLabel) => !styled.furniture.some((item) => item.placement.wallLabel === wallLabel && item.heightFromFloor < 900)) ?? "C";
    addOnFloor("washingMachine", freeWall, wallLength(styled, freeWall) / 2, 300, freeWall, "#F2F2EF");
  } else if (kind === "kitchen") {
    const tall = findUnit(["tallStorageUnit"]);
    const fridgeWall = tall?.placement.wallLabel ?? "C";
    addOnFloor("refrigeratorSingleDoor", fridgeWall, tall ? tall.placement.positionAlongWall + tall.width + 360 : 400, 360, fridgeWall, "#B8BEC7");
  }
  if (kind !== "bathroom" && kind !== "kitchen" && kind !== "utility") curtainsAtWindows();
  return styled;
};
