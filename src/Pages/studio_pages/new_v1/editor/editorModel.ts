



//  My VERSION

// editorModel.ts 
import { NEW_OPENING_DEFAULTS } from "../catalog/finishCatalog";
import { DEFAULT_PAINT_COLOUR, ROOM_THEMES } from "../catalog/roomThemes";
import type { CeilingFinishChoice, FloorFinishChoice, RoomTheme, WallFinishChoice } from "../catalog/roomThemes";
import type { StudioRateForSave } from "../types/studioApi.types";
import type { DecorForSave, ElectricalPointForSave, FurnitureForSave, LightForSave, OpeningForSave, RoomForSave, StudioDocument, WallForSave, WallLayerForSave } from "../types/studioApi.types";
import { DEFAULT_PRICING_SETTINGS } from "../types/studioEnums";
import { emptyStudioLabourPlan } from "../labourEngine/labourEngineCore";
import type { StudioLabourPlan } from "../labourEngine/labourEngineTypes";
// import type { AdditionalCharge, OpeningType, PriceListFile, PriceLock, PricedFields, PricingSettings, StudioLabourCosts, StudioStatus, ViewerSettings, WallLabel } from "../types/studio.types";
import type { AdditionalCharge, OpeningType, PriceListFile, PriceLock, PricedFields, PricingSettings, StudioStatus, ViewerSettings, WallLabel } from "../types/studio.types";
////////////////////////////////CHANGES STARTED/////////////////////////////////////////
import { EMPTY_MASTER_MATERIALS } from "../types/studio.types";
import type { StudioMasterMaterials } from "../types/studio.types";
///////////////////////////////CHANGES ENDED////////////////////////////////////////////////

/**
 * The editing model of the 3D viewer. Saved items keep their backend `_id`. Every room and opening also gets a
 * `clientKey`, which only exists in the browser (scene objects, React keys, selection); the backend strips it on save.
 */
export type EditorOpening = OpeningForSave & { clientKey: string };
export type EditorFurniture = FurnitureForSave & { clientKey: string };
export type EditorDecor = DecorForSave & { clientKey: string };
export type EditorLight = LightForSave & { clientKey: string };
export type EditorElectricalPoint = ElectricalPointForSave & { clientKey: string };
export type EditorRoom = Omit<RoomForSave, "openings" | "furniture" | "decorItems" | "lights" | "electricalPoints"> & {
  clientKey: string;
  openings: EditorOpening[];
  furniture: EditorFurniture[];
  decorItems: EditorDecor[];
  lights: EditorLight[];
  electricalPoints: EditorElectricalPoint[];
};

export interface EditorStudio {
  studioId: string;
  version: number;
  quoteName: string;
  status: StudioStatus;
  viewerSettings: ViewerSettings;
  pricingSettings: PricingSettings;
  studioRates: StudioRateForSave[];
  priceLock: PriceLock;
  additionalCharges: AdditionalCharge[]
  /** Labour Engine plan of this quote (settings, latest record, history, frozen flag). */
  labourPlan: StudioLabourPlan;
  clientApproved: boolean;
  // labourCost: StudioLabourCosts[]
  priceLists: PriceListFile[];
  rooms: EditorRoom[];
  hub: { hubId: string | null; materialPercentage: number | null; labourPercentage: number | null };
  ////////////////////////////////CHANGES STARTED/////////////////////////////////////////
  /** Whole-home plywood, inner and outer laminate (studio variant page). */
  masterMaterials: StudioMasterMaterials;
  ///////////////////////////////CHANGES ENDED////////////////////////////////////////////////
  //////////////////////////CHAGNES STARTED//////////////////////////
  /** Quote tab "Calculate the fabrication cost" switch. false: factory fabrication is ₹0 in the quote and every document. */
  isFabricationCostEnabled: boolean;
  /////////////////////////////CHANGES ENDED//////////////////////////

}

export const WALL_LABEL_ORDER: WallLabel[] = ["A", "B", "C", "D"];
const MINIMUM_ROOM_SIDE = 900;
const MINIMUM_WALL_HEIGHT = 2100;
const MAXIMUM_WALL_HEIGHT = 6000;
const MINIMUM_OPENING_SIDE = 300;
const MINIMUM_CEILING_DROP = 150;

let clientKeyCounter = 0;
/** A browser-only key for a new item. Never sent as an id. */
export const createClientKey = (): string => {
  clientKeyCounter += 1;
  return `new-${clientKeyCounter}`;
};

const unpricedFields = (unit: PricedFields["unit"]): PricedFields => ({
  rateConfigurationItemId: null,
  rateConfigurationItemName: "",
  unitPrice: 0,
  quantity: 0,
  unit,
  totalPrice: 0,
  usesMaterialItem: false,
  labourCategoryName: null,
  labourCategoryId: null,
  labourRatePerSquareFoot: 0,
  labourCost: 0
});

const emptyAreaFields = { grossAreaInSquareFeet: 0, openingsAreaInSquareFeet: 0, hiddenAreaInSquareFeet: 0, netAreaInSquareFeet: 0, wastagePercentage: 0 };

export const wallLength = (room: Pick<EditorRoom, "width" | "depth">, wallLabel: WallLabel): number => (wallLabel === "A" || wallLabel === "C" ? room.width : room.depth);

/* ------------------------------------------------------------------ */
/* Mapping                                                             */
/* ------------------------------------------------------------------ */

/** The one mapper from the saved studio to the editing model (deep copy, so edits never touch the query cache). */
export const mapStudioToEditorModel = (studio: StudioDocument): EditorStudio => ({
  studioId: studio._id,
  version: studio.version,
  quoteName: studio.quoteName,
  status: studio.status,
  viewerSettings: { shadowCastingLightLimit: studio.viewerSettings?.shadowCastingLightLimit ?? 4, defaultLightingMode: studio.viewerSettings?.defaultLightingMode ?? "day" },
  pricingSettings: { ...DEFAULT_PRICING_SETTINGS, ...studio.pricingSettings },
  studioRates: structuredClone(studio.studioRates ?? []),
  priceLock: studio.priceLock ?? { isLocked: false, lockedAt: null, lockedBy: null },
  priceLists: studio.priceLists ?? [],
  // labourCost: structuredClone(studio.labourCost ?? []),
  additionalCharges: structuredClone(studio.additionalCharges ?? []),   // ← add this
  labourPlan: studio.labourPlan ? structuredClone(studio.labourPlan) : emptyStudioLabourPlan(),
  hub: studio.hub ?? { hubId: null, materialPercentage: null, labourPercentage: null },
  ////////////////////////////////CHANGES STARTED/////////////////////////////////////////
  masterMaterials: { ...EMPTY_MASTER_MATERIALS, ...(studio.masterMaterials ?? {}) },
  ///////////////////////////////CHANGES ENDED////////////////////////////////////////////////
  clientApproved: studio.clientApproved === true,
  //////////////////////////CHAGNES STARTED//////////////////////////
  // Older studios have no switch: on, as before.
  isFabricationCostEnabled: studio.isFabricationCostEnabled !== false,
  /////////////////////////////CHANGES ENDED//////////////////////////
  rooms: studio.rooms.map((room) => {
    const roomCopy = structuredClone(room);
    return {
      ...roomCopy,
      clientKey: roomCopy._id,
      walls: WALL_LABEL_ORDER.map((wallLabel) => {
        const savedWall = roomCopy.walls.find((wall) => wall.label === wallLabel);
        return savedWall ?? createWall(wallLabel, wallLength(roomCopy, wallLabel), roomCopy.wallHeight, paintFinish(DEFAULT_PAINT_COLOUR));
      }),
      openings: roomCopy.openings.map((opening) => ({ ...opening, clientKey: opening._id })),
      furniture: roomCopy.furniture.map((item) => ({ ...item, clientKey: item._id })),
      decorItems: roomCopy.decorItems.map((item) => ({ ...item, clientKey: item._id })),
      lights: roomCopy.lights.map((light) => ({ ...light, unit: "piece" as const, clientKey: light._id })),
      electricalPoints: roomCopy.electricalPoints.map((point) => ({ ...point, clientKey: point._id })),

    };
  }),
});

const withoutClientKey = <Item extends { clientKey: string }>(item: Item): Omit<Item, "clientKey"> => {
  const { clientKey, ...fields } = item;
  void clientKey;
  return fields;
};

/** Rooms for PUT /:organizationId/:studioId. Browser-only keys are removed; new items carry no _id. */
export const toRoomsForSave = (rooms: EditorRoom[]): RoomForSave[] =>
  rooms.map((room) => {
    const { clientKey: roomClientKey, openings, furniture, decorItems, lights, electricalPoints, ...roomFields } = room;
    void roomClientKey;
    return {
      ...roomFields,
      openings: openings.map(withoutClientKey),
      furniture: furniture.map(withoutClientKey),
      decorItems: decorItems.map(withoutClientKey),
      lights: lights.map(withoutClientKey),
      electricalPoints: electricalPoints.map(withoutClientKey),
    };
  });

/* ------------------------------------------------------------------ */
/* Walls                                                               */
/* ------------------------------------------------------------------ */

const paintFinish = (colour: string): WallFinishChoice => ({
  layerType: "paint",
  colour,
  wallpaperPattern: null,
  tileWidth: 0,
  tileHeight: 0,
  tiledHeight: 0,
  paintAboveColour: DEFAULT_PAINT_COLOUR,
});

const createLayer = (choice: WallFinishChoice, startHeight: number, endHeight: number): WallLayerForSave => ({
  layerType: choice.layerType,
  colour: choice.colour,
  wallpaperPattern: choice.layerType === "wallpaper" ? choice.wallpaperPattern ?? "damask" : null,
  tileWidth: choice.layerType === "wallTiles" ? choice.tileWidth || 300 : 0,
  tileHeight: choice.layerType === "wallTiles" ? choice.tileHeight || 600 : 0,
  boxCoverageInSquareFeet: 0,
  tilePiecesToOrder: 0,
  tileBoxesToOrder: 0,
  startHeight,
  endHeight,
  ...emptyAreaFields,
  wastagePercentage: choice.layerType === "wallTiles" ? 8 : 0,
  ...unpricedFields("squareFoot"),
});

/**
 * Layers for one wall look. `endHeight` 0 means "to the top of the wall". Tiles that stop below the wall top get a
 * paint layer above them, because the spec prices the wall above the tiles as paint.
 */
export const layersForFinish = (choice: WallFinishChoice, wallHeight: number): WallLayerForSave[] => {
  if (choice.layerType === "wallTiles" && choice.tiledHeight > 0 && choice.tiledHeight < wallHeight) {
    return [createLayer(choice, 0, choice.tiledHeight), createLayer(paintFinish(choice.paintAboveColour), choice.tiledHeight, 0)];
  }
  return [createLayer({ ...choice, tiledHeight: 0 }, 0, 0)];
};

const createWall = (label: WallLabel, length: number, height: number, choice: WallFinishChoice): WallForSave => ({
  label,
  length,
  height,
  layers: layersForFinish(choice, height),
});

/** The look of one wall, read back from its layers (the main layer is the one starting at the floor). */
export const readWallFinish = (wall: WallForSave): WallFinishChoice => {
  const mainLayer = wall.layers.find((layer) => layer.startHeight === 0) ?? wall.layers[0];
  if (!mainLayer) return paintFinish(DEFAULT_PAINT_COLOUR);
  const upperPaint = wall.layers.find((layer) => layer !== mainLayer && layer.layerType === "paint");
  return {
    layerType: mainLayer.layerType,
    colour: mainLayer.colour,
    wallpaperPattern: mainLayer.wallpaperPattern,
    tileWidth: mainLayer.tileWidth,
    tileHeight: mainLayer.tileHeight,
    tiledHeight: mainLayer.layerType === "wallTiles" ? mainLayer.endHeight : 0,
    paintAboveColour: upperPaint ? upperPaint.colour : DEFAULT_PAINT_COLOUR,
  };
};

/**
 * Applies a look to some walls. When only the colour, pattern or tile size changes, the existing layers (with their
 * ids and chosen rate items) are kept and updated; a new finish type starts fresh layers with no rate item.
 */
export const applyWallFinish = (room: EditorRoom, wallLabels: WallLabel[], choice: WallFinishChoice): EditorRoom => ({
  ...room,
  walls: room.walls.map((wall) => {
    if (!wallLabels.includes(wall.label)) return wall;
    const newLayers = layersForFinish(choice, wall.height);
    const keptLayers = newLayers.map((newLayer, layerIndex) => {
      const existingLayer = wall.layers[layerIndex];
      if (existingLayer && existingLayer.layerType === newLayer.layerType && wall.layers.length === newLayers.length) {
        return { ...existingLayer, colour: newLayer.colour, wallpaperPattern: newLayer.wallpaperPattern, tileWidth: newLayer.tileWidth, tileHeight: newLayer.tileHeight, startHeight: newLayer.startHeight, endHeight: newLayer.endHeight };
      }
      return newLayer;
    });
    return { ...wall, layers: keptLayers };
  }),
});

/* ------------------------------------------------------------------ */
/* Room size and height                                                */
/* ------------------------------------------------------------------ */

const clampOpeningToWall = <Opening extends OpeningForSave>(opening: Opening, room: Pick<EditorRoom, "width" | "depth" | "wallHeight">): Opening => {
  const length = wallLength(room, opening.wallLabel);
  const width = Math.max(MINIMUM_OPENING_SIDE, Math.min(opening.width, length - 100));
  const height = Math.max(MINIMUM_OPENING_SIDE, Math.min(opening.height, room.wallHeight - 100));
  const sillHeight = Math.max(0, Math.min(opening.sillHeight, room.wallHeight - height - 50));
  const positionAlongWall = Math.round(Math.max(0, Math.min(opening.positionAlongWall, length - width)));
  return { ...opening, width, height, sillHeight, positionAlongWall };
};

/** Resizing a room moves its walls: A and C follow the width, B and D the depth. Openings stay on their walls. */
export const resizeRoom = (room: EditorRoom, width: number, depth: number): EditorRoom => {
  const newWidth = Math.max(MINIMUM_ROOM_SIDE, Math.round(width));
  const newDepth = Math.max(MINIMUM_ROOM_SIDE, Math.round(depth));
  const resized: EditorRoom = { ...room, width: newWidth, depth: newDepth };
  return {
    ...resized,
    walls: room.walls.map((wall) => ({ ...wall, length: wallLength(resized, wall.label) })),
    openings: room.openings.map((opening) => clampOpeningToWall(opening, resized)),
  };
};

/** Wall (and ceiling) height. The false ceiling keeps its drop below the slab; tiles never go above the wall. */
export const setWallHeight = (room: EditorRoom, wallHeight: number): EditorRoom => {
  const newHeight = Math.max(MINIMUM_WALL_HEIGHT, Math.min(MAXIMUM_WALL_HEIGHT, Math.round(wallHeight)));
  const currentDrop = room.wallHeight - room.ceiling.levelFromFloor;
  const resized: EditorRoom = { ...room, wallHeight: newHeight };
  return {
    ...resized,
    walls: room.walls.map((wall) => {
      const finish = readWallFinish(wall);
      const keepsTiles = finish.layerType === "wallTiles" && finish.tiledHeight > 0 && finish.tiledHeight < newHeight;
      const layers = finish.layerType === "wallTiles" && !keepsTiles && wall.layers.length > 1 ? layersForFinish({ ...finish, tiledHeight: 0 }, newHeight) : wall.layers;
      return { ...wall, height: newHeight, layers };
    }),
    ceiling: { ...room.ceiling, levelFromFloor: newHeight - Math.max(MINIMUM_CEILING_DROP, currentDrop) },
    openings: room.openings.map((opening) => clampOpeningToWall(opening, resized)),
  };
};

/* ------------------------------------------------------------------ */
/* Floor and ceiling                                                   */
/* ------------------------------------------------------------------ */

export const readFloorFinish = (room: EditorRoom): FloorFinishChoice => ({
  finishType: room.floor.finishType,
  colour: room.floor.colour,
  tileWidth: room.floor.tileWidth,
  tileHeight: room.floor.tileHeight,
  skirtingMaterial: room.floor.skirting.material,
  skirtingHeight: room.floor.skirting.skirtingHeight,
});

export const applyFloorFinish = (room: EditorRoom, choice: FloorFinishChoice): EditorRoom => {
  const isNewFinish = choice.finishType !== room.floor.finishType;
  const isNewSkirting = choice.skirtingMaterial !== room.floor.skirting.material;
  return {
    ...room,
    floor: {
      ...room.floor,
      ...(isNewFinish ? unpricedFields("squareFoot") : {}),
      finishType: choice.finishType,
      colour: choice.colour,
      tileWidth: choice.tileWidth,
      tileHeight: choice.tileHeight,
      skirting: {
        ...room.floor.skirting,
        ...(isNewSkirting ? unpricedFields("runningFoot") : {}),
        material: choice.skirtingMaterial,
        skirtingHeight: choice.skirtingMaterial === "none" ? 0 : Math.max(50, choice.skirtingHeight || 100),
      },
    },
  };
};

export const readCeilingFinish = (room: EditorRoom): CeilingFinishChoice => ({
  ceilingType: room.ceiling.ceilingType,
  colour: room.ceiling.colour,
  dropBelowWallHeight: Math.max(0, room.wallHeight - room.ceiling.levelFromFloor),
  bandWidth: room.ceiling.bandWidth,
  hasCoveLight: room.ceiling.hasCoveLight,
});

export const applyCeilingFinish = (room: EditorRoom, choice: CeilingFinishChoice): EditorRoom => {
  const drop = Math.max(MINIMUM_CEILING_DROP, Math.min(900, Math.round(choice.dropBelowWallHeight || 300)));
  const largestBand = Math.max(300, Math.floor(Math.min(room.width, room.depth) / 2) - 300);
  return {
    ...room,
    ceiling: {
      ...room.ceiling,
      ...(choice.ceilingType !== room.ceiling.ceilingType ? unpricedFields("squareFoot") : {}),
      ceilingType: choice.ceilingType,
      colour: choice.colour,
      levelFromFloor: room.wallHeight - drop,
      bandWidth: Math.max(300, Math.min(largestBand, Math.round(choice.bandWidth || 600))),
      hasCoveLight: choice.ceilingType === "peripheralCove" || choice.ceilingType === "floatingIslandCove" ? choice.hasCoveLight : false,
    },
  };
};

/** Gives the room the colourful look for its type (walls, floor, ceiling). */
export const applyRoomTheme = (room: EditorRoom, theme: RoomTheme = ROOM_THEMES[room.roomKind]): EditorRoom => {
  let themedRoom = room;
  for (const wallLabel of WALL_LABEL_ORDER) themedRoom = applyWallFinish(themedRoom, [wallLabel], theme.walls[wallLabel]);
  themedRoom = applyFloorFinish(themedRoom, theme.floor);
  return applyCeilingFinish(themedRoom, theme.ceiling);
};

/* ------------------------------------------------------------------ */
/* Doors and windows                                                   */
/* ------------------------------------------------------------------ */

export type OpeningChanges = Partial<
  Pick<EditorOpening, "code" | "wallLabel" | "openingType" | "positionAlongWall" | "width" | "height" | "sillHeight" | "productType" | "frameColour" | "hasMosquitoMesh" | "hasGrill" | "isIncludedInQuote">
>;

export const updateOpening = (room: EditorRoom, openingKey: string, changes: OpeningChanges): EditorRoom => ({
  ...room,
  openings: room.openings.map((opening) => {
    if (opening.clientKey !== openingKey) return opening;
    const typeChanged = changes.openingType !== undefined && changes.openingType !== opening.openingType;
    const merged: EditorOpening = { ...opening, ...changes, ...(typeChanged ? { productType: "byBuilder" } : {}) };
    return clampOpeningToWall(merged, room);
  }),
});

/** Largest stretch of a wall with no opening on it, as [start, end] in mm. */
const largestFreeStretch = (room: EditorRoom, wallLabel: WallLabel): [number, number] => {
  const length = wallLength(room, wallLabel);
  const taken = room.openings
    .filter((opening) => opening.wallLabel === wallLabel)
    .map((opening): [number, number] => [opening.positionAlongWall, opening.positionAlongWall + opening.width])
    .sort((first, second) => first[0] - second[0]);
  let best: [number, number] = [0, 0];
  let cursor = 0;
  for (const [start, end] of [...taken, [length, length] as [number, number]]) {
    if (start - cursor > best[1] - best[0]) best = [cursor, start];
    cursor = Math.max(cursor, end);
  }
  return best;
};

/** Adds a door, window… in the middle of the largest free stretch of the wall. Returns the room and the new opening's key. */
export const addOpening = (room: EditorRoom, openingType: OpeningType, wallLabel: WallLabel): { room: EditorRoom; openingKey: string } => {
  const defaults = NEW_OPENING_DEFAULTS[openingType];
  const [freeStart, freeEnd] = largestFreeStretch(room, wallLabel);
  const width = Math.min(defaults.width, Math.max(MINIMUM_OPENING_SIDE, freeEnd - freeStart - 100));
  const sameCodeCount = room.openings.filter((opening) => opening.code.replace(/\d+$/, "") === defaults.code).length;
  const clientKey = createClientKey();
  const opening: EditorOpening = clampOpeningToWall(
    {
      clientKey,
      code: `${defaults.code}${sameCodeCount + 1}`,
      wallLabel,
      openingType,
      positionAlongWall: Math.round((freeStart + freeEnd) / 2 - width / 2),
      width,
      height: defaults.height,
      sillHeight: defaults.sillHeight,
      productType: "byBuilder",
      frameColour: openingType === "door" ? "#6B4429" : "#F2F2EF",
      hasMosquitoMesh: false,
      hasGrill: false,
      isIncludedInQuote: false,
      priceBreakdown: [],
      ...unpricedFields("piece"),
    },
    room
  );
  return { room: { ...room, openings: [...room.openings, opening] }, openingKey: clientKey };
};

export const removeOpening = (room: EditorRoom, openingKey: string): EditorRoom => ({
  ...room,
  openings: room.openings.filter((opening) => opening.clientKey !== openingKey),
});

export const renameRoom = (room: EditorRoom, name: string): EditorRoom => ({ ...room, name: name.trim().slice(0, 120) || room.name });
