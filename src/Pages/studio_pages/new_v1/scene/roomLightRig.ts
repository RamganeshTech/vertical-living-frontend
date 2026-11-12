import { Color, HemisphereLight, Object3D, PointLight, SpotLight } from "three";
import type { Scene } from "three";
import { colourOfTemperature, LIGHT_CATALOG, lumensOfLight, MAINTENANCE_FACTOR, UTILISATION_FACTOR } from "../catalog/lightingCatalog";
import type { EditorRoom } from "../editor/editorModel";
import { ceilingLevelOf, lightPosition } from "../editor/lightingModel";
import { METRES_PER_MILLIMETRE } from "./wallGeometry";

/**
 * The real three.js lights for the open room. three.js uses physical units (candela for point and spot lights,
 * with inverse-square fall-off), so each fitting's lumens become candela over its beam:
 *   spot:  cd = lm ÷ (2π × (1 − cos(beam ÷ 2)))
 *   point: cd = lm ÷ 4π
 * The scene's other lights are not in lux, so one factor (SCENE_UNITS_PER_CANDELA) brings fittings into the same
 * range; it was set by eye against the day view. A fixed pool of lights is reused, so changing a light never makes
 * three.js rebuild its shaders; lights beyond the pool add their share to a soft fill instead.
 */
const SPOT_POOL_SIZE = 10;
const POINT_POOL_SIZE = 6;
const SCENE_UNITS_PER_CANDELA = 0.011;
const FILL_SCENE_UNITS_PER_LUX = 0.0016;
const SPOT_TYPES = new Set(["cobDownlight", "ledPanel", "pendant", "ceilingFanWithLight", "trackLight"]);
/** Cove strips: about 10 W a metre at 80 lm/W. */
const COVE_LUMENS_PER_METRE = 800;

interface Emitter {
  isSpot: boolean;
  lumens: number;
  colour: string;
  beamAngleDegrees: number;
  /** Metres, room coordinates. */
  position: [number, number, number];
}

export class RoomLightRig {
  private readonly spots: SpotLight[] = [];
  private readonly points: PointLight[] = [];
  private readonly fill = new HemisphereLight("#FFE9CF", "#6B5E50", 0);
  private readonly root = new Object3D();

  constructor(scene: Scene) {
    for (let index = 0; index < SPOT_POOL_SIZE; index += 1) {
      const spot = new SpotLight("#FFFFFF", 0, 12, Math.PI / 4, 0.55, 2);
      spot.shadow.mapSize.set(512, 512);
      spot.shadow.bias = -0.0015;
      spot.shadow.normalBias = 0.02;
      spot.shadow.radius = 4;
      spot.shadow.camera.near = 0.1;
      this.root.add(spot, spot.target);
      this.spots.push(spot);
    }
    for (let index = 0; index < POINT_POOL_SIZE; index += 1) {
      const point = new PointLight("#FFFFFF", 0, 10, 2);
      this.root.add(point);
      this.points.push(point);
    }
    this.root.add(this.fill);
    this.root.visible = false;
    scene.add(this.root);
  }

  /** Every light that gives out light in the room, with cove strips split into four emitters along the band. */
  private emittersOf(room: EditorRoom): Emitter[] {
    const emitters: Emitter[] = [];
    for (const light of room.lights) {
      if (!light.isSwitchedOn || light.brightnessPercentage <= 0) continue;
      const position = lightPosition(room, light);
      const isSpot = SPOT_TYPES.has(light.lightType);
      // Spots sit just under the fitting; lamps glow from inside their shade.
      const lampOffset = light.lightType === "floorLamp" ? -170 : light.lightType === "tableLamp" ? 300 : light.lightType === "pendant" ? -30 : light.lightType === "chandelier" ? 190 : light.lightType === "ceilingFanWithLight" ? -(Math.max(250, light.height) - light.height) - 90 : isSpot ? -20 : 0;
      const wallOffset = light.placement.placementType === "wall" ? 120 : 0;
      let { x, z } = position;
      if (wallOffset > 0 && light.placement.wallLabel) {
        if (light.placement.wallLabel === "A") z += wallOffset;
        else if (light.placement.wallLabel === "C") z -= wallOffset;
        else if (light.placement.wallLabel === "B") x += wallOffset;
        else x -= wallOffset;
      }
      const baseY = light.lightType === "floorLamp" ? position.y + (light.height || LIGHT_CATALOG.floorLamp.defaultHeight) : position.y;
      emitters.push({
        isSpot,
        lumens: lumensOfLight(light),
        colour: colourOfTemperature(light.colourTemperature),
        beamAngleDegrees: light.beamAngleDegrees,
        position: [x * METRES_PER_MILLIMETRE, (baseY + lampOffset) * METRES_PER_MILLIMETRE, z * METRES_PER_MILLIMETRE],
      });
    }
    if (room.ceiling.ceilingType !== "none" && room.ceiling.hasCoveLight) {
      const perimeterMetres = room.ceiling.coveLight.lengthInRunningFeet > 0 ? room.ceiling.coveLight.lengthInRunningFeet * 0.3048 : (2 * (room.width + room.depth)) / 1000;
      const lumensEach = (perimeterMetres * COVE_LUMENS_PER_METRE) / 4;
      const y = (ceilingLevelOf(room) - 60) * METRES_PER_MILLIMETRE;
      const inset = Math.min(room.ceiling.bandWidth || 450, 600) * METRES_PER_MILLIMETRE;
      const width = room.width * METRES_PER_MILLIMETRE;
      const depth = room.depth * METRES_PER_MILLIMETRE;
      for (const position of [[width / 2, y, inset], [width / 2, y, depth - inset], [inset, y, depth / 2], [width - inset, y, depth / 2]] as [number, number, number][]) {
        emitters.push({ isSpot: false, lumens: lumensEach, colour: "#FFD9A6", beamAngleDegrees: 180, position });
      }
    }
    return emitters;
  }

  /**
   * Lights the room (null = off). The brightest `shadowLimit` spots cast shadows. Returns the number of emitters
   * that did not fit the pool (their light went into the soft fill).
   */
  apply(room: EditorRoom | null, shadowLimit: number): number {
    if (!room) {
      this.root.visible = false;
      return 0;
    }
    this.root.visible = true;
    const emitters = this.emittersOf(room).sort((first, second) => second.lumens - first.lumens);
    const spotEmitters = emitters.filter((emitter) => emitter.isSpot);
    const pointEmitters = emitters.filter((emitter) => !emitter.isSpot);
    let overflowLumens = 0;
    this.spots.forEach((spot, index) => {
      const emitter = spotEmitters[index];
      if (!emitter) {
        spot.intensity = 0;
        spot.castShadow = false;
        return;
      }
      const halfAngle = Math.min(85, Math.max(5, emitter.beamAngleDegrees / 2)) * (Math.PI / 180);
      const candela = emitter.lumens / (2 * Math.PI * (1 - Math.cos(halfAngle)));
      spot.angle = halfAngle;
      spot.color = new Color(emitter.colour);
      spot.intensity = candela * SCENE_UNITS_PER_CANDELA;
      spot.position.set(...emitter.position);
      spot.target.position.set(emitter.position[0], 0, emitter.position[2]);
      spot.target.updateMatrixWorld();
      spot.castShadow = index < shadowLimit;
    });
    for (const emitter of spotEmitters.slice(SPOT_POOL_SIZE)) overflowLumens += emitter.lumens;
    this.points.forEach((point, index) => {
      const emitter = pointEmitters[index];
      if (!emitter) {
        point.intensity = 0;
        return;
      }
      point.color = new Color(emitter.colour);
      point.intensity = (emitter.lumens / (4 * Math.PI)) * SCENE_UNITS_PER_CANDELA;
      point.position.set(...emitter.position);
    });
    for (const emitter of pointEmitters.slice(POINT_POOL_SIZE)) overflowLumens += emitter.lumens;
    const floorArea = (room.width / 1000) * (room.depth / 1000);
    // Light bouncing off walls and ceiling, plus any fittings beyond the pool: a soft fill by the lumen method.
    const totalLumens = emitters.reduce((total, emitter) => total + emitter.lumens, 0);
    const bounceLux = floorArea > 0 ? (totalLumens * 0.25 * UTILISATION_FACTOR * MAINTENANCE_FACTOR) / floorArea : 0;
    const overflowLux = floorArea > 0 ? (overflowLumens * UTILISATION_FACTOR * MAINTENANCE_FACTOR) / floorArea : 0;
    this.fill.intensity = (bounceLux + overflowLux) * FILL_SCENE_UNITS_PER_LUX;
    return Math.max(0, spotEmitters.length - SPOT_POOL_SIZE) + Math.max(0, pointEmitters.length - POINT_POOL_SIZE);
  }

  dispose(): void {
    for (const spot of this.spots) spot.shadow.map?.dispose();
    for (const spot of this.spots) spot.dispose();
    for (const point of this.points) point.dispose();
    this.fill.dispose();
    this.root.removeFromParent();
  }
}
