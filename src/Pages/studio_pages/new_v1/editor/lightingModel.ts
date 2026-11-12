import { ELECTRICAL_CATALOG } from "../catalog/electricalCatalog";
import { FURNITURE_CATALOG } from "../catalog/furnitureCatalog";
import {
  DEFAULT_COLOUR_TEMPERATURE_BY_ROOM_KIND,
  LIGHT_CATALOG,
  lumensOfLight,
  MAINTENANCE_FACTOR,
  TARGET_LUX_BY_ROOM_KIND,
  UTILISATION_FACTOR,
} from "../catalog/lightingCatalog";
import type { ColourTemperatureKelvin, ElectricalPointType, LightType, ObjectPlacement, WallLabel } from "../types/studio.types";
import { createClientKey, wallLength, WALL_LABEL_ORDER } from "./editorModel";
import type { EditorElectricalPoint, EditorLight, EditorRoom } from "./editorModel";
import { boxOfShape } from "./furnitureLayout";
import type { LayoutBox } from "./furnitureLayout";

/**
 * Lights and electrical points: adding, moving and editing them, the automatic ceiling plan (lumen method)
 * and the automatic electrical points. Positions are in mm, room coordinates: x along walls A and C, z along B and D.
 * A ceiling or floor light uses `positionX/positionZ` (its centre); a wall light or strip uses `positionAlongWall`
 * (its centre). An electrical point's `positionAlongWall` is the centre of its plate.
 */

export const LIGHT_GRID_STEP = 50;
const MINIMUM_DISTANCE_FROM_WALL = 300;
const MINIMUM_PLATE_GAP = 60;
const OPENING_MARGIN = 100;

export const ceilingLevelOf = (room: Pick<EditorRoom, "ceiling" | "wallHeight">): number => (room.ceiling.ceilingType === "none" ? room.wallHeight : Math.min(room.wallHeight, room.ceiling.levelFromFloor || room.wallHeight));

const roundToGrid = (value: number): number => Math.round(value / LIGHT_GRID_STEP) * LIGHT_GRID_STEP;
const clamp = (value: number, minimum: number, maximum: number): number => Math.max(minimum, Math.min(maximum, value));

const freePlacement = (positionX: number, positionZ: number): ObjectPlacement => ({ placementType: "freeStanding", wallLabel: null, wallRow: null, positionAlongWall: 0, positionX, positionZ, rotationDegrees: 0 });
const wallPlacement = (wallLabel: WallLabel, centreAlong: number): ObjectPlacement => ({ placementType: "wall", wallLabel, wallRow: null, positionAlongWall: centreAlong, positionX: 0, positionZ: 0, rotationDegrees: 0 });

/** Room point (x, z) of a spot on a wall. */
export const pointOnWallInRoom = (room: Pick<EditorRoom, "width" | "depth">, wallLabel: WallLabel, along: number): { x: number; z: number } => {
  if (wallLabel === "A") return { x: along, z: 0 };
  if (wallLabel === "C") return { x: along, z: room.depth };
  if (wallLabel === "B") return { x: 0, z: along };
  return { x: room.width, z: along };
};

/** Where a light sits in the room (mm): x, height of the fitting, z. */
export const lightPosition = (room: Pick<EditorRoom, "width" | "depth" | "ceiling" | "wallHeight">, light: Pick<EditorLight, "lightType" | "placement" | "height">): { x: number; y: number; z: number } => {
  const entry = LIGHT_CATALOG[light.lightType];
  const ceilingLevel = ceilingLevelOf(room);
  if (light.placement.placementType === "wall" && light.placement.wallLabel) {
    const point = pointOnWallInRoom(room, light.placement.wallLabel, light.placement.positionAlongWall);
    return { ...point, y: light.height || entry.defaultHeight };
  }
  const y = entry.mountType === "ceiling" ? ceilingLevel - (light.height || 0) : entry.mountType === "floor" ? 0 : light.height || entry.defaultHeight;
  return { x: light.placement.positionX, y, z: light.placement.positionZ };
};

/* ------------------------------------------------------------------ */
/* Creating and editing lights                                        */
/* ------------------------------------------------------------------ */

export const createLight = (room: Pick<EditorRoom, "roomKind">, lightType: LightType, placement: ObjectPlacement, overrides: Partial<EditorLight> = {}): EditorLight => {
  const entry = LIGHT_CATALOG[lightType];
  return {
    clientKey: createClientKey(),
    lightType,
    mountType: entry.mountType,
    wattage: entry.defaultWattage,
    colourTemperature: DEFAULT_COLOUR_TEMPERATURE_BY_ROOM_KIND[room.roomKind],
    brightnessPercentage: 100,
    beamAngleDegrees: entry.defaultBeamAngle,
    isSwitchedOn: true,
    placement,
    height: entry.defaultHeight,
    lengthInRunningFeet: entry.defaultLengthInRunningFeet,
    isIncludedInQuote: true,
    wiring: { rateConfigurationItemId: null, rateConfigurationItemName: "", unitPrice: 0, quantity: 1, unit: "piece", totalPrice: 0 },
    rateConfigurationItemId: null,
    rateConfigurationItemName: "",
    unitPrice: 0,
    quantity: 1,
    unit: "piece",
    totalPrice: 0,
    labourCategoryName: null,
    labourRatePerSquareFoot: 0,
      labourCategoryId: null,

    labourCost: 0,
    ...overrides,
  };
};

/** Plan footprints (mm) of furniture and decor standing on the floor, for keeping floor lamps clear. */
const floorFootprints = (room: EditorRoom): LayoutBox[] =>
  [...room.furniture, ...room.decorItems].filter((item) => item.heightFromFloor < 1200).map((item) => boxOfShape(room, item));

/** The grid point farthest from the walls' edge zone and from existing points; ties go to the centre. */
const farthestFreePoint = (room: EditorRoom, occupied: { x: number; z: number }[], avoidBoxes: LayoutBox[], edgeDistance: number): { x: number; z: number } => {
  let best = { x: roundToGrid(room.width / 2), z: roundToGrid(room.depth / 2), score: -Infinity };
  for (let x = edgeDistance; x <= room.width - edgeDistance; x += 100) {
    for (let z = edgeDistance; z <= room.depth - edgeDistance; z += 100) {
      if (avoidBoxes.some((box) => x > box.minimumX - 150 && x < box.maximumX + 150 && z > box.minimumZ - 150 && z < box.maximumZ + 150)) continue;
      const nearest = occupied.reduce((closest, point) => Math.min(closest, Math.hypot(point.x - x, point.z - z)), Infinity);
      const score = Math.min(nearest, 5000) - 0.05 * Math.hypot(x - room.width / 2, z - room.depth / 2);
      if (score > best.score) best = { x, z, score };
    }
  }
  return { x: roundToGrid(best.x), z: roundToGrid(best.z) };
};

/** Longest clear stretch of a wall at a height (no openings, no wall units there); returns its centre and length. */
const clearStretchOnWall = (room: EditorRoom, wallLabel: WallLabel, bottom: number, top: number): { centre: number; length: number } => {
  const length = wallLength(room, wallLabel);
  const blocked: [number, number][] = [
    ...room.openings.filter((opening) => opening.wallLabel === wallLabel && opening.sillHeight < top && opening.sillHeight + opening.height > bottom).map((opening): [number, number] => [opening.positionAlongWall, opening.positionAlongWall + opening.width]),
    ...room.furniture
      .filter((item) => item.placement.placementType === "wall" && item.placement.wallLabel === wallLabel && item.heightFromFloor < top && item.heightFromFloor + item.height > bottom)
      .map((item): [number, number] => [item.placement.positionAlongWall, item.placement.positionAlongWall + item.width]),
  ].sort((first, second) => first[0] - second[0]);
  let best = { centre: length / 2, length: 0 };
  let cursor = 0;
  for (const [start, end] of [...blocked, [length, length] as [number, number]]) {
    if (start - cursor > best.length) best = { centre: (cursor + start) / 2, length: start - cursor };
    cursor = Math.max(cursor, end);
  }
  return best;
};

/** Adds a light where it makes sense: ceiling lights at the emptiest ceiling spot, wall lights on the clearest wall, lamps clear of furniture. */
export const addLight = (room: EditorRoom, lightType: LightType, preferredWall: WallLabel): { room: EditorRoom; clientKey: string } => {
  const entry = LIGHT_CATALOG[lightType];
  let light: EditorLight;
  if (entry.mountType === "wall" || entry.mountType === "cove") {
    const height = entry.defaultHeight;
    const stretch = clearStretchOnWall(room, preferredWall, height - 150, height + 150);
    const length = entry.hasLength ? clamp(entry.defaultLengthInRunningFeet * 304.8, 300, Math.max(300, stretch.length - 100)) : 0;
    light = createLight(room, lightType, wallPlacement(preferredWall, roundToGrid(stretch.centre)), { lengthInRunningFeet: entry.hasLength ? Math.round((length / 304.8) * 10) / 10 : 0 });
  } else if (entry.mountType === "ceiling") {
    const occupied = room.lights.filter((existing) => LIGHT_CATALOG[existing.lightType].mountType === "ceiling").map((existing) => ({ x: existing.placement.positionX, z: existing.placement.positionZ }));
    const point = farthestFreePoint(room, occupied, [], Math.min(MINIMUM_DISTANCE_FROM_WALL * 2, Math.min(room.width, room.depth) / 2 - 1));
    light = createLight(room, lightType, freePlacement(point.x, point.z));
  } else {
    const occupied = room.lights.map((existing) => ({ x: existing.placement.positionX, z: existing.placement.positionZ }));
    const point = farthestFreePoint(room, occupied, entry.mountType === "floor" ? floorFootprints(room) : [], 350);
    light = createLight(room, lightType, freePlacement(point.x, point.z));
  }
  return { room: { ...room, lights: [...room.lights, light] }, clientKey: light.clientKey };
};

export type LightChanges = Partial<Pick<EditorLight, "lightType" | "wattage" | "colourTemperature" | "brightnessPercentage" | "beamAngleDegrees" | "isSwitchedOn" | "height" | "lengthInRunningFeet" | "isIncludedInQuote" | "placement">>;

/** Changes a light. Changing its type resets the settings that belong to the type, keeping the place where possible. */
export const updateLight = (room: EditorRoom, clientKey: string, changes: LightChanges): EditorRoom => ({
  ...room,
  lights: room.lights.map((light) => {
    if (light.clientKey !== clientKey) return light;
    if (changes.lightType && changes.lightType !== light.lightType) {
      const entry = LIGHT_CATALOG[changes.lightType];
      const wasOnWall = light.placement.placementType === "wall";
      const goesOnWall = entry.mountType === "wall" || entry.mountType === "cove";
      let placement = light.placement;
      if (wasOnWall && !goesOnWall && light.placement.wallLabel) {
        const point = pointOnWallInRoom(room, light.placement.wallLabel, light.placement.positionAlongWall);
        placement = freePlacement(clamp(point.x, 400, room.width - 400), clamp(point.z, 400, room.depth - 400));
      } else if (!wasOnWall && goesOnWall) {
        placement = wallPlacement("A", clamp(light.placement.positionX, 200, room.width - 200));
      }
      return {
        ...light,
        lightType: changes.lightType,
        mountType: entry.mountType,
        wattage: entry.defaultWattage,
        beamAngleDegrees: entry.defaultBeamAngle,
        height: entry.defaultHeight,
        lengthInRunningFeet: entry.defaultLengthInRunningFeet,
        placement,
      };
    }
    return { ...light, ...changes };
  }),
});

/** Keeps a moved light inside the room: ceiling and floor fittings 150 mm off the walls, wall fittings on their wall. */
export const moveLight = (room: EditorRoom, clientKey: string, placement: ObjectPlacement): EditorRoom => {
  const light = room.lights.find((candidate) => candidate.clientKey === clientKey);
  if (!light) return room;
  if (placement.placementType === "wall" && placement.wallLabel) {
    const halfLength = LIGHT_CATALOG[light.lightType].hasLength ? (light.lengthInRunningFeet * 304.8) / 2 : 100;
    const length = wallLength(room, placement.wallLabel);
    return updateLight(room, clientKey, { placement: { ...placement, positionAlongWall: roundToGrid(clamp(placement.positionAlongWall, halfLength, Math.max(halfLength, length - halfLength))) } });
  }
  return updateLight(room, clientKey, { placement: { ...placement, positionX: roundToGrid(clamp(placement.positionX, 150, room.width - 150)), positionZ: roundToGrid(clamp(placement.positionZ, 150, room.depth - 150)) } });
};

export const nudgeLight = (room: EditorRoom, clientKey: string, deltaX: number, deltaZ: number): EditorRoom => {
  const light = room.lights.find((candidate) => candidate.clientKey === clientKey);
  if (!light) return room;
  if (light.placement.placementType === "wall") return moveLight(room, clientKey, { ...light.placement, positionAlongWall: light.placement.positionAlongWall + deltaX + deltaZ });
  return moveLight(room, clientKey, { ...light.placement, positionX: light.placement.positionX + deltaX, positionZ: light.placement.positionZ + deltaZ });
};

export const duplicateLight = (room: EditorRoom, clientKey: string): { room: EditorRoom; clientKey: string } | null => {
  const light = room.lights.find((candidate) => candidate.clientKey === clientKey);
  if (!light) return null;
  const { _id: savedId, ...fields } = light;
  void savedId;
  const copy: EditorLight = { ...structuredClone(fields), clientKey: createClientKey() };
  const nextRoom = { ...room, lights: [...room.lights, copy] };
  const moved = light.placement.placementType === "wall" ? moveLight(nextRoom, copy.clientKey, { ...light.placement, positionAlongWall: light.placement.positionAlongWall + 400 }) : moveLight(nextRoom, copy.clientKey, { ...light.placement, positionX: light.placement.positionX + (light.placement.positionX + 600 < room.width ? 600 : -600) });
  return { room: moved, clientKey: copy.clientKey };
};

export const removeLight = (room: EditorRoom, clientKey: string): EditorRoom => ({ ...room, lights: room.lights.filter((light) => light.clientKey !== clientKey) });

/** Turns every light of the room on or off. */
export const switchAllLights = (room: EditorRoom, isSwitchedOn: boolean): EditorRoom => ({ ...room, lights: room.lights.map((light) => ({ ...light, isSwitchedOn })) });

/* ------------------------------------------------------------------ */
/* Automatic ceiling plan (lumen method)                               */
/* ------------------------------------------------------------------ */

export interface AutoLightingWorking {
  floorAreaSquareMetres: number;
  floorAreaSquareFeet: number;
  targetLux: number;
  /** lux × area ÷ (utilisation × maintenance) */
  lumensNeeded: number;
  fittingType: LightType;
  fittingName: string;
  fittingWattage: number;
  lumensPerFitting: number;
  /** Light from a fan's light kit, counted before the grid. */
  fanLumens: number;
  gridColumns: number;
  gridRows: number;
  spacingAcross: number;
  spacingDown: number;
  gridFittingCount: number;
  /** count × lumens × utilisation × maintenance ÷ area */
  achievedLux: number;
  extras: string[];
}

const ROOMS_WITH_FANS = new Set(["bedroom", "kidsRoom", "living", "study", "dining"]);
const FAN_CLEARANCE = 750;

/** The lights the automatic plan would put in this room, and the working behind them. Furniture is used for pendants, strips and wall lights. */
/** A loft over a wardrobe or tall unit: nothing to light beneath it. */
const sitsOnTallUnit = (room: EditorRoom, upper: EditorRoom["furniture"][number]): boolean =>
  room.furniture.some(
    (lower) =>
      lower !== upper &&
      lower.placement.placementType === "wall" &&
      lower.placement.wallLabel === upper.placement.wallLabel &&
      lower.heightFromFloor + lower.height >= upper.heightFromFloor - 300 &&
      lower.heightFromFloor < upper.heightFromFloor &&
      lower.placement.positionAlongWall < upper.placement.positionAlongWall + upper.width &&
      lower.placement.positionAlongWall + lower.width > upper.placement.positionAlongWall
  );

export const planAutoLighting = (room: EditorRoom): { lights: EditorLight[]; working: AutoLightingWorking } => {
  const floorAreaSquareMetres = (room.width / 1000) * (room.depth / 1000);
  const targetLux = TARGET_LUX_BY_ROOM_KIND[room.roomKind];
  const lumensNeeded = (targetLux * floorAreaSquareMetres) / (UTILISATION_FACTOR * MAINTENANCE_FACTOR);
  const hasFalseCeiling = room.ceiling.ceilingType !== "none";
  // A recessed downlight needs a false ceiling; on a plain slab, surface panels are used.
  const fittingType: LightType = hasFalseCeiling ? "cobDownlight" : "ledPanel";
  const isTaskRoom = targetLux >= 300;
  const fittingWattage = fittingType === "cobDownlight" ? (isTaskRoom ? 9 : 7) : isTaskRoom ? 18 : 12;
  const fittingName = LIGHT_CATALOG[fittingType].displayName;
  const lumensPerFitting = lumensOfLight({ lightType: fittingType, wattage: fittingWattage, brightnessPercentage: 100, lengthInRunningFeet: 0 });
  const lights: EditorLight[] = [];
  const extras: string[] = [];

  const hasFan = ROOMS_WITH_FANS.has(room.roomKind) && Math.min(room.width, room.depth) >= 2400;
  const centre = { x: roundToGrid(room.width / 2), z: roundToGrid(room.depth / 2) };
  let fanLumens = 0;
  if (hasFan) {
    const fan = createLight(room, "ceilingFanWithLight", freePlacement(centre.x, centre.z));
    lights.push(fan);
    fanLumens = lumensOfLight(fan);
    extras.push(`1 ceiling fan with light at the centre (${Math.round(fanLumens)} lm)`);
  }

  const gridLumens = Math.max(0, lumensNeeded - fanLumens);
  const wantedCount = Math.max(hasFan ? 0 : 1, Math.ceil(gridLumens / lumensPerFitting));
  let gridColumns = 0;
  let gridRows = 0;
  let gridFittingCount = 0;
  if (wantedCount > 0) {
    gridColumns = Math.max(1, Math.round(Math.sqrt((wantedCount * room.width) / room.depth)));
    gridRows = Math.max(1, Math.ceil(wantedCount / gridColumns));
    for (let row = 0; row < gridRows; row += 1) {
      for (let column = 0; column < gridColumns; column += 1) {
        const x = roundToGrid(((column + 0.5) * room.width) / gridColumns);
        const z = roundToGrid(((row + 0.5) * room.depth) / gridRows);
        if (hasFan && Math.hypot(x - centre.x, z - centre.z) < FAN_CLEARANCE) continue;
        lights.push(createLight(room, fittingType, freePlacement(x, z), { wattage: fittingWattage }));
        gridFittingCount += 1;
      }
    }
  }

  // Pendants over a dining table, 750 mm above its top.
  for (const diningSet of room.decorItems.filter((item) => item.decorType === "diningSetFour" || item.decorType === "diningSetSix")) {
    const pendantCount = diningSet.decorType === "diningSetSix" ? 3 : 2;
    const isAlongX = diningSet.placement.rotationDegrees % 180 === 0;
    const tableLength = Math.max(diningSet.width, diningSet.depth) * 0.6;
    const drop = clamp(ceilingLevelOf(room) - 750 - 1500, 400, 1200);
    for (let index = 0; index < pendantCount; index += 1) {
      const offset = (index - (pendantCount - 1) / 2) * (tableLength / pendantCount);
      lights.push(createLight(room, "pendant", freePlacement(roundToGrid(diningSet.placement.positionX + (isAlongX ? offset : 0)), roundToGrid(diningSet.placement.positionZ + (isAlongX ? 0 : offset))), { height: drop, colourTemperature: 2700 }));
    }
    extras.push(`${pendantCount} pendants over the dining table`);
  }

  // Profile strips under every run of wall units hung 1.3 m or higher (task light on the counter).
  for (const wallLabel of WALL_LABEL_ORDER) {
    const upperUnits = room.furniture.filter((item) => item.placement.placementType === "wall" && item.placement.wallLabel === wallLabel && item.placement.wallRow === "upper" && item.heightFromFloor >= 1300 && !sitsOnTallUnit(room, item)).sort((first, second) => first.placement.positionAlongWall - second.placement.positionAlongWall);
    if (upperUnits.length === 0) continue;
    const start = upperUnits[0].placement.positionAlongWall;
    const end = Math.max(...upperUnits.map((item) => item.placement.positionAlongWall + item.width));
    const lengthInRunningFeet = Math.round(((end - start) / 304.8) * 10) / 10;
    lights.push(createLight(room, "coveLedStrip", wallPlacement(wallLabel, roundToGrid((start + end) / 2)), { height: Math.min(...upperUnits.map((item) => item.heightFromFloor)) - 20, lengthInRunningFeet, colourTemperature: 4000 }));
    extras.push(`${lengthInRunningFeet} ft profile strip under the wall units on wall ${wallLabel}`);
  }

  // Bedside wall lights either side of a bed.
  const bed = room.furniture.find((item) => FURNITURE_CATALOG[item.furnitureType]?.isBed && item.placement.placementType === "wall" && item.placement.wallLabel);
  if (bed && bed.placement.wallLabel) {
    const bedWall = bed.placement.wallLabel;
    const sides = [bed.placement.positionAlongWall - 250, bed.placement.positionAlongWall + bed.width + 250].filter((along) => along > 150 && along < wallLength(room, bedWall) - 150);
    for (const along of sides) lights.push(createLight(room, "wallLight", wallPlacement(bedWall, roundToGrid(along)), { height: 1300, colourTemperature: 2700, wattage: 5 }));
    if (sides.length > 0) extras.push(`${sides.length} bedside wall light${sides.length > 1 ? "s" : ""}`);
  }

  const totalFittingLumens = gridFittingCount * lumensPerFitting + fanLumens;
  const achievedLux = floorAreaSquareMetres > 0 ? (totalFittingLumens * UTILISATION_FACTOR * MAINTENANCE_FACTOR) / floorAreaSquareMetres : 0;
  return {
    lights,
    working: {
      floorAreaSquareMetres,
      floorAreaSquareFeet: floorAreaSquareMetres * 10.7639,
      targetLux,
      lumensNeeded,
      fittingType,
      fittingName,
      fittingWattage,
      lumensPerFitting,
      fanLumens,
      gridColumns,
      gridRows,
      spacingAcross: gridColumns > 0 ? room.width / gridColumns : 0,
      spacingDown: gridRows > 0 ? room.depth / gridRows : 0,
      gridFittingCount,
      achievedLux,
      extras,
    },
  };
};

/** Replaces the room's lights with the automatic plan. */
export const autoLightRoom = (room: EditorRoom): { room: EditorRoom; working: AutoLightingWorking } => {
  const { lights, working } = planAutoLighting(room);
  return { room: { ...room, lights }, working };
};

/** Lux on the floor from the lights now in the room, by the same lumen method (an average, not a point reading). */
export const averageLuxOfRoom = (room: EditorRoom): number => {
  const floorAreaSquareMetres = (room.width / 1000) * (room.depth / 1000);
  if (floorAreaSquareMetres <= 0) return 0;
  const lumens = room.lights.filter((light) => light.isSwitchedOn).reduce((total, light) => total + lumensOfLight(light), 0);
  return (lumens * UTILISATION_FACTOR * MAINTENANCE_FACTOR) / floorAreaSquareMetres;
};

/* ------------------------------------------------------------------ */
/* Electrical points                                                   */
/* ------------------------------------------------------------------ */

export const createElectricalPoint = (pointType: ElectricalPointType, wallLabel: WallLabel, positionAlongWall: number, heightFromFloor?: number): EditorElectricalPoint => ({
  clientKey: createClientKey(),
  pointType,
  wallLabel,
  positionAlongWall,
  heightFromFloor: heightFromFloor ?? ELECTRICAL_CATALOG[pointType].defaultHeight,
  isIncludedInQuote: true,
  rateConfigurationItemId: null,
  rateConfigurationItemName: "",
  unitPrice: 0,
  quantity: 1,
  unit: "piece",
  totalPrice: 0,
   labourCategoryName: null,
   labourCategoryId: null, 
  labourRatePerSquareFoot: 0,
  labourCost: 0,
});

/** True when a plate at this spot would sit inside a door or window, behind a wall unit, or on another plate. */
const isPlateBlocked = (room: EditorRoom, points: EditorElectricalPoint[], wallLabel: WallLabel, centreAlong: number, heightFromFloor: number, plateWidth: number, plateHeight: number, ignoreKey: string | null): boolean => {
  const left = centreAlong - plateWidth / 2;
  const right = centreAlong + plateWidth / 2;
  const bottom = heightFromFloor - plateHeight / 2;
  const top = heightFromFloor + plateHeight / 2;
  if (left < 100 || right > wallLength(room, wallLabel) - 100) return true;
  const overlaps = (start: number, end: number, low: number, high: number, margin: number) => left < end + margin && right > start - margin && bottom < high + margin && top > low - margin;
  if (room.openings.some((opening) => opening.wallLabel === wallLabel && overlaps(opening.positionAlongWall, opening.positionAlongWall + opening.width, opening.sillHeight, opening.sillHeight + opening.height, OPENING_MARGIN))) return true;
  if (room.furniture.some((item) => item.placement.placementType === "wall" && item.placement.wallLabel === wallLabel && overlaps(item.placement.positionAlongWall, item.placement.positionAlongWall + item.width, item.heightFromFloor, item.heightFromFloor + item.height, 0))) return true;
  return points.some((point) => {
    if (point.clientKey === ignoreKey || point.wallLabel !== wallLabel) return false;
    const other = ELECTRICAL_CATALOG[point.pointType];
    return overlaps(point.positionAlongWall - other.plateWidth / 2, point.positionAlongWall + other.plateWidth / 2, point.heightFromFloor - other.plateHeight / 2, point.heightFromFloor + other.plateHeight / 2, MINIMUM_PLATE_GAP / 2);
  });
};

/** The nearest free spot to `preferredAlong` on the wall, searching both ways in 50 mm steps; null when the wall is full. */
export const findPlateSpot = (room: EditorRoom, points: EditorElectricalPoint[], pointType: ElectricalPointType, wallLabel: WallLabel, preferredAlong: number, heightFromFloor: number, ignoreKey: string | null = null): number | null => {
  const entry = ELECTRICAL_CATALOG[pointType];
  const length = wallLength(room, wallLabel);
  for (let step = 0; step <= length / LIGHT_GRID_STEP; step += 1) {
    for (const direction of step === 0 ? [0] : [1, -1]) {
      const along = roundToGrid(preferredAlong) + direction * step * LIGHT_GRID_STEP;
      if (!isPlateBlocked(room, points, wallLabel, along, heightFromFloor, entry.plateWidth, entry.plateHeight, ignoreKey)) return along;
    }
  }
  return null;
};

export type PointResult = { isApplied: true; room: EditorRoom; clientKey: string } | { isApplied: false; message: string };

export const addElectricalPoint = (room: EditorRoom, pointType: ElectricalPointType, wallLabel: WallLabel): PointResult => {
  const height = ELECTRICAL_CATALOG[pointType].defaultHeight;
  const along = findPlateSpot(room, room.electricalPoints, pointType, wallLabel, wallLength(room, wallLabel) / 2, height);
  if (along === null) return { isApplied: false, message: `No free space on wall ${wallLabel} at ${height} mm` };
  const point = createElectricalPoint(pointType, wallLabel, along, height);
  return { isApplied: true, room: { ...room, electricalPoints: [...room.electricalPoints, point] }, clientKey: point.clientKey };
};

export type PointChanges = Partial<Pick<EditorElectricalPoint, "pointType" | "wallLabel" | "positionAlongWall" | "heightFromFloor" | "isIncludedInQuote">>;

/** Moves or changes a point; a spot inside a door, window or wall unit is refused. */
export const updateElectricalPoint = (room: EditorRoom, clientKey: string, changes: PointChanges): PointResult => {
  const point = room.electricalPoints.find((candidate) => candidate.clientKey === clientKey);
  if (!point) return { isApplied: false, message: "Point not found" };
  const next = { ...point, ...changes };
  if (changes.wallLabel && changes.wallLabel !== point.wallLabel && changes.positionAlongWall === undefined) next.positionAlongWall = Math.min(point.positionAlongWall, wallLength(room, changes.wallLabel) - 200);
  const entry = ELECTRICAL_CATALOG[next.pointType];
  next.positionAlongWall = roundToGrid(next.positionAlongWall);
  next.heightFromFloor = clamp(Math.round(next.heightFromFloor), entry.plateHeight / 2 + 100, room.wallHeight - entry.plateHeight / 2 - 50);
  if (isPlateBlocked(room, room.electricalPoints, next.wallLabel, next.positionAlongWall, next.heightFromFloor, entry.plateWidth, entry.plateHeight, clientKey)) {
    return { isApplied: false, message: `${entry.displayName} would sit in a door, window, wall unit or another plate there` };
  }
  return { isApplied: true, room: { ...room, electricalPoints: room.electricalPoints.map((candidate) => (candidate.clientKey === clientKey ? next : candidate)) }, clientKey };
};

export const removeElectricalPoint = (room: EditorRoom, clientKey: string): EditorRoom => ({ ...room, electricalPoints: room.electricalPoints.filter((point) => point.clientKey !== clientKey) });

export const duplicateElectricalPoint = (room: EditorRoom, clientKey: string): PointResult => {
  const point = room.electricalPoints.find((candidate) => candidate.clientKey === clientKey);
  if (!point) return { isApplied: false, message: "Point not found" };
  const along = findPlateSpot(room, room.electricalPoints, point.pointType, point.wallLabel, point.positionAlongWall + ELECTRICAL_CATALOG[point.pointType].plateWidth + MINIMUM_PLATE_GAP, point.heightFromFloor);
  if (along === null) return { isApplied: false, message: `No free space on wall ${point.wallLabel}` };
  const copy = createElectricalPoint(point.pointType, point.wallLabel, along, point.heightFromFloor);
  return { isApplied: true, room: { ...room, electricalPoints: [...room.electricalPoints, copy] }, clientKey: copy.clientKey };
};

/** Where a decor item or unit meets its wall: the wall and the centre along it (wall items), or the nearest wall (free items). */
const wallSpotOf = (room: EditorRoom, item: { placement: ObjectPlacement; width: number; depth: number }): { wallLabel: WallLabel; along: number } => {
  if (item.placement.placementType === "wall" && item.placement.wallLabel) return { wallLabel: item.placement.wallLabel, along: item.placement.positionAlongWall + item.width / 2 };
  const { positionX: x, positionZ: z } = item.placement;
  const distances: { wallLabel: WallLabel; distance: number; along: number }[] = [
    { wallLabel: "A", distance: z, along: x },
    { wallLabel: "C", distance: room.depth - z, along: x },
    { wallLabel: "B", distance: x, along: z },
    { wallLabel: "D", distance: room.width - x, along: z },
  ];
  const nearest = distances.sort((first, second) => first.distance - second.distance)[0];
  return { wallLabel: nearest.wallLabel, along: nearest.along };
};

const MAIN_BOARD_BY_ROOM_KIND: Partial<Record<EditorRoom["roomKind"], ElectricalPointType>> = { living: "switchboard12Module", bedroom: "switchboard8Module", kidsRoom: "switchboard8Module", study: "switchboard8Module", dining: "switchboard8Module" };

/**
 * The usual points for an Indian home room: a switchboard at the latch side of the door, bedside and TV points,
 * kitchen counter power, AC, geyser and exhaust. Each lands on the nearest free spot (not in a door, window or behind a unit).
 */
export const planAutoElectricalPoints = (room: EditorRoom): { points: EditorElectricalPoint[]; skipped: string[] } => {
  const points: EditorElectricalPoint[] = [];
  const skipped: string[] = [];
  const place = (pointType: ElectricalPointType, wallLabel: WallLabel, preferredAlong: number, heightFromFloor?: number) => {
    const height = heightFromFloor ?? ELECTRICAL_CATALOG[pointType].defaultHeight;
    const along = findPlateSpot(room, points, pointType, wallLabel, preferredAlong, height);
    if (along === null) skipped.push(`${ELECTRICAL_CATALOG[pointType].displayName} on wall ${wallLabel}`);
    else points.push(createElectricalPoint(pointType, wallLabel, along, height));
  };
  const doors = room.openings.filter((opening) => opening.openingType === "door" || opening.openingType === "slidingDoor" || opening.openingType === "openArch");
  const mainDoor = doors[0];
  const mainBoard = MAIN_BOARD_BY_ROOM_KIND[room.roomKind] ?? "switchboard4Module";
  if (mainDoor) {
    const length = wallLength(room, mainDoor.wallLabel);
    const afterDoor = mainDoor.positionAlongWall + mainDoor.width + 150 + ELECTRICAL_CATALOG[mainBoard].plateWidth / 2;
    const beforeDoor = mainDoor.positionAlongWall - 150 - ELECTRICAL_CATALOG[mainBoard].plateWidth / 2;
    place(mainBoard, mainDoor.wallLabel, length - mainDoor.positionAlongWall - mainDoor.width > mainDoor.positionAlongWall ? afterDoor : beforeDoor);
  } else {
    place(mainBoard, "A", 300);
  }
  const longestWall = (exclude: WallLabel[] = []): WallLabel =>
    WALL_LABEL_ORDER.filter((wallLabel) => !exclude.includes(wallLabel)).sort((first, second) => clearStretchOnWall(room, second, 2000, 2300).length - clearStretchOnWall(room, first, 2000, 2300).length)[0] ?? "A";
  const addAirConditionerPoint = (avoidWall: WallLabel | null) => {
    const airConditioner = room.decorItems.find((item) => item.decorType === "splitAirConditioner");
    if (airConditioner) {
      const spot = wallSpotOf(room, airConditioner);
      place("acPoint", spot.wallLabel, spot.along + airConditioner.width / 2 + 150);
      return;
    }
    const wallLabel = longestWall(avoidWall ? [avoidWall] : []);
    const stretch = clearStretchOnWall(room, wallLabel, 2000, 2300);
    place("acPoint", wallLabel, stretch.centre + 600);
  };

  switch (room.roomKind) {
    case "living": {
      const television = room.furniture.find((item) => item.furnitureType === "tvUnit") ?? room.decorItems.find((item) => item.decorType === "wallTelevision");
      const spot = television ? wallSpotOf(room, television) : { wallLabel: "A" as WallLabel, along: room.width / 2 };
      place("tvPoint", spot.wallLabel, spot.along, 1100);
      place("socket6Ampere", spot.wallLabel, spot.along + 250, 1100);
      place("lanPoint", spot.wallLabel, spot.along - 250, 1100);
      place("socket6Ampere", longestWall([spot.wallLabel]), 400);
      addAirConditionerPoint(spot.wallLabel);
      break;
    }
    case "bedroom":
    case "kidsRoom": {
      const bed = room.furniture.find((item) => FURNITURE_CATALOG[item.furnitureType]?.isBed);
      if (bed) {
        const spot = wallSpotOf(room, bed);
        for (const side of [bed.placement.positionAlongWall - 300, bed.placement.positionAlongWall + bed.width + 300]) {
          place("socket6Ampere", spot.wallLabel, side, 650);
          place("usbPoint", spot.wallLabel, side, 750);
        }
        const opposite: Record<WallLabel, WallLabel> = { A: "C", C: "A", B: "D", D: "B" };
        place("tvPoint", opposite[spot.wallLabel], spot.along, 1100);
        place("socket6Ampere", opposite[spot.wallLabel], spot.along + 250, 1100);
        addAirConditionerPoint(spot.wallLabel);
      } else {
        place("socket6Ampere", "A", room.width / 3, 300);
        addAirConditionerPoint(null);
      }
      break;
    }
    case "study": {
      const desk = room.furniture.find((item) => item.furnitureType === "studyTable");
      const spot = desk ? wallSpotOf(room, desk) : { wallLabel: longestWall(), along: room.width / 2 };
      for (const [pointType, offset] of [["socket6Ampere", -200], ["socket6Ampere", 0], ["usbPoint", 200], ["lanPoint", 400]] as [ElectricalPointType, number][]) place(pointType, spot.wallLabel, spot.along + offset, 900);
      addAirConditionerPoint(null);
      break;
    }
    case "kitchen": {
      for (const wallLabel of WALL_LABEL_ORDER) {
        const counters = room.furniture.filter((item) => item.placement.placementType === "wall" && item.placement.wallLabel === wallLabel && FURNITURE_CATALOG[item.furnitureType]?.hasCountertop);
        if (counters.length === 0) continue;
        const start = Math.min(...counters.map((item) => item.placement.positionAlongWall));
        const end = Math.max(...counters.map((item) => item.placement.positionAlongWall + item.width));
        const sockets = clamp(Math.floor((end - start) / 1200), 1, 3);
        for (let index = 0; index < sockets; index += 1) place("socket16Ampere", wallLabel, start + ((index + 0.5) * (end - start)) / sockets, 1100);
      }
      const fridge = room.decorItems.find((item) => item.decorType.startsWith("refrigerator"));
      if (fridge) {
        const spot = wallSpotOf(room, fridge);
        place("socket16Ampere", spot.wallLabel, spot.along + fridge.width / 2 + 150, 1200);
      }
      const chimney = room.decorItems.find((item) => item.decorType === "kitchenChimney");
      if (chimney) {
        const spot = wallSpotOf(room, chimney);
        place("socket16Ampere", spot.wallLabel, spot.along, 2150);
      } else {
        const windowWall = room.openings.find((opening) => opening.openingType === "window" || opening.openingType === "ventilator");
        place("exhaustFan", windowWall?.wallLabel ?? "A", windowWall ? windowWall.positionAlongWall + windowWall.width + 300 : room.width / 2);
      }
      break;
    }
    case "bathroom": {
      const doorWall = mainDoor?.wallLabel ?? "A";
      const opposite: Record<WallLabel, WallLabel> = { A: "C", C: "A", B: "D", D: "B" };
      place("geyserPoint", opposite[doorWall], 400);
      const ventilator = room.openings.find((opening) => opening.openingType === "ventilator" || opening.openingType === "window");
      if (ventilator) place("exhaustFan", ventilator.wallLabel, ventilator.positionAlongWall + ventilator.width + 250);
      else place("exhaustFan", opposite[doorWall], wallLength(room, opposite[doorWall]) - 400);
      const basin = room.decorItems.find((item) => item.decorType === "washBasin");
      const basinSpot = basin ? wallSpotOf(room, basin) : { wallLabel: doorWall, along: wallLength(room, doorWall) / 2 };
      place("socket6Ampere", basinSpot.wallLabel, basinSpot.along + 400, 1100);
      break;
    }
    case "utility": {
      const washer = room.decorItems.find((item) => item.decorType === "washingMachine");
      const spot = washer ? wallSpotOf(room, washer) : { wallLabel: longestWall(), along: 500 };
      place("socket16Ampere", spot.wallLabel, spot.along, 1100);
      place("socket6Ampere", spot.wallLabel, spot.along + 500, 1100);
      break;
    }
    case "dining":
      place("socket6Ampere", longestWall(), 400, 300);
      addAirConditionerPoint(null);
      break;
    case "balcony":
      place("socket6Ampere", mainDoor?.wallLabel ?? "A", 300, 300);
      break;
    default:
      place("socket6Ampere", mainDoor?.wallLabel ?? "A", 300, 300);
  }
  return { points, skipped };
};

/** Replaces the room's points with the automatic set. */
export const autoElectricalPoints = (room: EditorRoom): { room: EditorRoom; added: number; skipped: string[] } => {
  const { points, skipped } = planAutoElectricalPoints({ ...room, electricalPoints: [] });
  return { room: { ...room, electricalPoints: points }, added: points.length, skipped };
};

export const LIGHTING_MODE_LABELS = { day: "Day", lightsOn: "Evening, lights on", night: "Night" } as const;

export const colourTemperatureFor = (kelvin: number): ColourTemperatureKelvin => (kelvin <= 3000 ? 2700 : kelvin <= 5000 ? 4000 : 6500);
