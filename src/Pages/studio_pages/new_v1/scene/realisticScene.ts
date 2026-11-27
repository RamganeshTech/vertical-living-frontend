

//////////////////////////////CHANGES STARTED////////////////////////////
// PointLight is no longer used (the single bounce light became four soft wall panels).
// import {
//   CanvasTexture, DirectionalLight, EquirectangularReflectionMapping, Group, HalfFloatType, HemisphereLight, InstancedMesh, Mesh,
//   Matrix4, MeshStandardMaterial, NeutralToneMapping, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator, PointLight, Scene, ShaderMaterial,
//   SRGBColorSpace, Vector2, Vector3, WebGLRenderer, WebGLRenderTarget,
// } from "three";
import {
  CanvasTexture, DirectionalLight, EquirectangularReflectionMapping, Group, HalfFloatType, HemisphereLight, InstancedMesh, Mesh,
  Matrix4, MeshStandardMaterial, NeutralToneMapping, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Scene, ShaderMaterial,
  SRGBColorSpace, Vector2, Vector3, WebGLRenderer, WebGLRenderTarget,
} from "three";
///////////////////////////////CHAGNES ENDED////////////////////////////////////
import type { Material, Object3D, Texture } from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { GTAOPass } from "three/examples/jsm/postprocessing/GTAOPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
//////////////////////////////CHANGES STARTED////////////////////////////
// Screen-space reflections come with the "three" package already installed: no new package.
import { MeshPhysicalMaterial, RectAreaLight, RepeatWrapping, SpotLight, UnsignedIntType } from "three";
import { RectAreaLightUniformsLib } from "three/examples/jsm/lights/RectAreaLightUniformsLib.js";
import { SSRPass } from "three/examples/jsm/postprocessing/SSRPass.js";
///////////////////////////////CHAGNES ENDED////////////////////////////////////
import type { EditorRoom } from "../editor/editorModel";
import { ProductModelCache } from "./decorBuilder";
import { MaterialLibrary } from "./finishMaterials";
import { buildFixtures } from "./fixtureBuilder";
import type { BuiltFixtures } from "./fixtureBuilder";
import { buildFurnishings } from "./furnishingLayer";
import type { BuiltFurnishings } from "./furnishingLayer";
import { buildRoom } from "./roomBuilder";
import type { BuiltRoom } from "./roomBuilder";
import { RoomLightRig } from "./roomLightRig";
import { METRES_PER_MILLIMETRE } from "./wallGeometry";

/**
 * REALISTIC MODE — a separate, view-only renderer for presentation images, like the "Realistic" style of Revit.
 *
 * It has its own WebGL renderer, scene, materials, model cache, lights and camera, so nothing here touches the
 * editing view (StudioScene): the 3D / Plan / Eye level / 360° modes keep working exactly as before. It only
 * reads the rooms; it never changes them, and nothing in it can be clicked or dragged.
 *
 * What makes it look real (all built into three.js, no new packages):
 *   - Progressive rendering: while the camera is still, every frame adds one more sample with the camera moved by
 *     a fraction of a pixel and the sun moved across its disc, and the samples are averaged. After about 2 seconds
 *     the picture is free of jagged edges and the sun shadows have soft, real-looking edges (penumbra).
 *   - Ambient occlusion (GTAO): the soft darkening where walls meet the floor and ceiling, under and behind furniture.
 *   - Physically based lighting: a sun that shines in through the window openings, sky light, reflections from an
 *     environment, and the room's real light fittings (in lumens) for evening and night.
 *   - Neutral tone mapping (Khronos PBR Neutral), so the finishes keep the colours that were picked.
 *   - A soft glow (bloom) round very bright parts: lamps at night and sunlit patches.
 */

export type RealisticLighting = "day" | "lightsOn" | "night";
/** The on-screen arrows (and the same keys): inside a room they walk, on the whole floor they turn and zoom. */
export type RealisticMoveDirection = "forward" | "back" | "left" | "right";
/** Whole-floor view: how fast the arrows turn round the floor (radians a second) and zoom (share of the distance a second). */
const FLOOR_TURN_RADIANS_PER_SECOND = 1.1;
const FLOOR_ZOOM_PER_SECOND = 0.9;

export interface RealisticProgress {
  /** Samples averaged into the picture so far. */
  samples: number;
  /** Samples at which the picture is finished. */
  targetSamples: number;
  /** Rooms, furniture, brand models or material photos still loading (the picture waits for them). */
  isBuilding: boolean;
  /** The graphics card dropped the 3D context (out of memory or driver reset). */
  isContextLost: boolean;
  //////////////////////////////CHANGES STARTED////////////////////////////
  /** Reflections were switched on but this graphics card drew them too slowly, so they were paused by themselves. */
  areReflectionsPaused: boolean;
  ///////////////////////////////CHAGNES ENDED////////////////////////////////////
}


interface RealisticRoomEntry {
  room: EditorRoom;
  signature: string;
  container: Group;
  shell: BuiltRoom | null;
  furnishings: BuiltFurnishings | null;
  fixtures: BuiltFixtures | null;
  buildToken: number;
}

interface Viewpoint {
  position: Vector3;
  lookAt: Vector3;
}

/**
 * Samples for the finished picture on screen. 48 jittered samples already give clean edges and soft sun
 * shadows; more only added waiting time (96 before).
 */
const TARGET_SAMPLES = 48;
/** Samples for "Save image": more than on screen, since the image is kept and printed. */
const CAPTURE_SAMPLES = 64;
/** Nothing has loaded for this long = the room is complete, so the finished picture will not be redone. */
const SETTLE_MILLISECONDS = 700;
/** While loading, a preview is drawn at most this often, so loading never fights with the drawing for the GPU. */
const LOADING_PREVIEW_INTERVAL_MILLISECONDS = 200;
/**
 * Pixel ratio of the live view. Every sample is moved by a fraction of a pixel and averaged (supersampling),
 * so 1.5 looks as sharp as 2 on a retina screen at about half the GPU work per sample.
 */
const MAXIMUM_PIXEL_RATIO = 1.5;
/** The camera counts as moved above this (metres / matrix units); smaller float noise must not restart the picture. */
const CAMERA_MOVE_EPSILON = 1e-6;
/** While the camera is moving, effects are drawn at this share of the resolution: dragging stays smooth on laptops. */
const MOVING_RESOLUTION_SCALE = 0.5;
const EYE_HEIGHT = 1.45;
/** Vertical field of view in walk mode; about a 20 mm lens on a full-frame camera, as interior photographers use. */
const WALK_FIELD_OF_VIEW = 62;
const MINIMUM_FIELD_OF_VIEW = 30;
const MAXIMUM_FIELD_OF_VIEW = 90;
const WALK_SPEED_METRES_PER_SECOND = 1.4;
const KEEP_FROM_WALL_METRES = 0.3;
/** Angular radius of the sun used for soft shadow edges (the real sun is 0.27°; a little more reads as sky softening). */
const SUN_SOFTNESS_RADIANS = 0.012;
const BUILD_BUDGET_MILLISECONDS = 24;
//////////////////////////////CHANGES STARTED////////////////////////////
/* Reflections (SSR). They are drawn only while the camera is still, so turning or walking never pays for them. */
/** The camera must be still this long before reflections start, so a slow drag never switches them on and off. */
const REFLECTION_SETTLE_MILLISECONDS = 250;
/** Reflections are traced at half resolution (a quarter of the pixels); the averaged samples smooth the result. */
const REFLECTION_RESOLUTION_SCALE = 0.5;
/** How far (metres) a reflected ray travels: enough to reach across a room, short enough to stay cheap. */
const REFLECTION_MAX_DISTANCE_METRES = 3.5;
const REFLECTION_THICKNESS_METRES = 0.03;
const REFLECTION_OPACITY = 0.45;
/** Watchdog: this many frames in a row slower than this, while reflections are drawn, pauses them by themselves. */
const SLOW_REFLECTION_FRAME_MILLISECONDS = 120;
const SLOW_REFLECTION_FRAME_LIMIT = 4;
/** The first reflection samples compile the shader once; they are not counted by the watchdog. */
const REFLECTION_WARM_UP_SAMPLES = 2;
/** Glossy enough to reflect the room: a clear coat at least this strong and this smooth, or a base this smooth. */
const GLOSSY_CLEARCOAT_MINIMUM = 0.4;
const GLOSSY_CLEARCOAT_ROUGHNESS_MAXIMUM = 0.12;
const GLOSSY_ROUGHNESS_MAXIMUM = 0.15;

/* Daylight fill: four soft panels of light, one on each wall, instead of one light in the middle of the room.
   Each panel stands in for its wall bouncing daylight back into the room. Panels (three.js area lights, built in)
   instead of small point lights: tested, small point lights near the walls left bright dots on glossy doors and
   shutters; a panel gives the broad, soft sheen a real lit wall gives. */
const FILL_LIGHT_COUNT = 4;
/** Each panel covers this share of its wall's length and height, centred on the wall. */
const FILL_PANEL_WIDTH_SHARE = 0.8;
const FILL_PANEL_HEIGHT_SHARE = 0.7;
/** Distance of each panel in front of its wall (metres). */
const FILL_PANEL_OFFSET_METRES = 0.05;

/* Contact-hardening shadows. While the camera is still every sample moves the sun across its disc and each fitting
   across its lit face; averaged, that gives real penumbrae: sharp where a leg meets the floor, softer further away.
   The shadow-map blur is therefore kept small then, so it does not soften the contact as well. */
const STILL_SUN_SHADOW_RADIUS = 1;
const MOVING_SUN_SHADOW_RADIUS = 2;
const STILL_SPOT_SHADOW_RADIUS = 1.5;
const MOVING_SPOT_SHADOW_RADIUS = 4;
/** Sun shadow offset along the surface normal, in shadow-map texels (a fixed 2 cm before lifted furniture off the floor). */
const SUN_NORMAL_BIAS_TEXELS = 1.5;
const SPOT_NORMAL_BIAS_METRES = 0.008;
/** Radius of the lit face of a downlight or lamp (metres), for the soft edges of its shadows. */
const SPOT_SOURCE_RADIUS_METRES = 0.035;

/* Material realism: a very fine surface texture (like real laminate, paint or powder coat) on satin finishes that
   had a perfectly flat surface. Only in this realistic view; the finishes and colours on offer do not change. */
const MICRO_SURFACE_PIXELS = 256;
/** One repeat of the fine surface covers this many millimetres (UVs are in mm). */
const MICRO_SURFACE_MILLIMETRES = 300;
const MICRO_NORMAL_STRENGTH = 0.3;
/** The roughness map runs from this value to 1; the material's roughness is raised by the average, so the overall gloss stays the same. */
const MICRO_ROUGHNESS_LOW = 0.86;
const MICRO_ROUGHNESS_MEAN = (MICRO_ROUGHNESS_LOW + 1) / 2;
const MICRO_SURFACE_MINIMUM_ROUGHNESS = 0.3;
const MICRO_SURFACE_MAXIMUM_ROUGHNESS = 0.9;
///////////////////////////////CHAGNES ENDED////////////////////////////////////

/** Light levels for each lighting mode. Exposure is set for neutral tone mapping. */
const LIGHTING_LOOKS: Record<RealisticLighting, { sun: number; sunColour: string; sky: number; skyColour: string; groundColour: string; environment: number; fill: number; glow: number; exposure: number; skyTop: string; skyHorizon: string; groundTint: string }> = {
  day: { sun: 3.4, sunColour: "#FFF1DC", sky: 0.34, skyColour: "#DCE8F7", groundColour: "#B9AE9C", environment: 0.3, fill: 1, glow: 0, exposure: 0.82, skyTop: "#7FAEE3", skyHorizon: "#E9F1FA", groundTint: "#B8B2A6" },
  lightsOn: { sun: 0.55, sunColour: "#FFB27A", sky: 0.14, skyColour: "#9AA8C8", groundColour: "#5E5246", environment: 0.12, fill: 0.25, glow: 1, exposure: 1.1, skyTop: "#33426B", skyHorizon: "#F2A877", groundTint: "#5A544C" },
  night: { sun: 0, sunColour: "#FFFFFF", sky: 0.025, skyColour: "#4A5878", groundColour: "#1D1A17", environment: 0.03, fill: 0, glow: 1.15, exposure: 1.15, skyTop: "#070B16", skyHorizon: "#18223A", groundTint: "#24221F" },
};

/** Everything the 3D builders read for the shell, furniture and fittings: a change to any of it rebuilds the room. */
const roomSignatureOf = (room: EditorRoom): string => JSON.stringify(room);

/** One number of the Halton low-discrepancy sequence: spreads the sub-pixel samples evenly. */
const halton = (index: number, base: number): number => {
  let result = 0;
  let fraction = 1 / base;
  let remaining = index;
  while (remaining > 0) {
    result += fraction * (remaining % base);
    remaining = Math.floor(remaining / base);
    fraction /= base;
  }
  return result;
};

const materialsOf = (object: Mesh | InstancedMesh): Material[] => (Array.isArray(object.material) ? object.material : [object.material]);

/** Lit faces of fittings, cove strips and lamp shades: they must not throw a shadow over their own light. */
const isGlowingMaterial = (material: Material): boolean => {
  if (!(material instanceof MeshStandardMaterial)) return false;
  const emissive = material.emissive;
  return material.emissiveIntensity > 0.2 && emissive.r + emissive.g + emissive.b > 0.15;
};

const isSeeThroughMaterial = (material: Material): boolean => material.transparent || material.opacity < 1 || ("transmission" in material && Number((material as { transmission: number }).transmission) > 0);

//////////////////////////////CHANGES STARTED////////////////////////////
/** Polished and glossy finishes (tiles, marble, granite, quartz, acrylic, gloss laminate, mirrors) show the room in reflections. */
const isGlossyMaterial = (material: Material): boolean => {
  if (!(material instanceof MeshStandardMaterial) || isSeeThroughMaterial(material) || isGlowingMaterial(material)) return false;
  const hasGlossyCoat = material instanceof MeshPhysicalMaterial && material.clearcoat >= GLOSSY_CLEARCOAT_MINIMUM && material.clearcoatRoughness <= GLOSSY_CLEARCOAT_ROUGHNESS_MAXIMUM;
  const hasGlossyBase = !material.roughnessMap && material.roughness <= GLOSSY_ROUGHNESS_MAXIMUM;
  return hasGlossyCoat || hasGlossyBase;
};

/** A small fixed "random" sequence, so the fine surface is the same every time the view opens. */
const seededRandom = (seed: number): (() => number) => {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
};

let microSurfaceTextures: { normal: CanvasTexture; roughness: CanvasTexture } | null = null;

/** Seamless fine surface (normal map + roughness map), made once from blurred noise that wraps at the edges. */
const microSurface = (): { normal: CanvasTexture; roughness: CanvasTexture } => {
  if (microSurfaceTextures) return microSurfaceTextures;
  const size = MICRO_SURFACE_PIXELS;
  const random = seededRandom(97);
  let heights = new Float32Array(size * size);
  for (let index = 0; index < heights.length; index += 1) heights[index] = random();
  const at = (field: Float32Array, x: number, y: number): number => field[((y + size) % size) * size + ((x + size) % size)];
  for (let pass = 0; pass < 2; pass += 1) {
    const blurred = new Float32Array(size * size);
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        let sum = 0;
        for (let offsetY = -1; offsetY <= 1; offsetY += 1) for (let offsetX = -1; offsetX <= 1; offsetX += 1) sum += at(heights, x + offsetX, y + offsetY);
        blurred[y * size + x] = sum / 9;
      }
    }
    heights = blurred;
  }
  let lowest = Infinity;
  let highest = -Infinity;
  for (const value of heights) {
    lowest = Math.min(lowest, value);
    highest = Math.max(highest, value);
  }
  const range = Math.max(1e-6, highest - lowest);
  for (let index = 0; index < heights.length; index += 1) heights[index] = (heights[index] - lowest) / range;

  const makeCanvas = (paint: (x: number, y: number) => [number, number, number]): CanvasTexture => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const context = canvas.getContext("2d");
    if (context) {
      const image = context.createImageData(size, size);
      for (let y = 0; y < size; y += 1) {
        for (let x = 0; x < size; x += 1) {
          const [red, green, blue] = paint(x, y);
          const pixel = (y * size + x) * 4;
          image.data[pixel] = red;
          image.data[pixel + 1] = green;
          image.data[pixel + 2] = blue;
          image.data[pixel + 3] = 255;
        }
      }
      context.putImageData(image, 0, 0);
    }
    const texture = new CanvasTexture(canvas);
    texture.wrapS = texture.wrapT = RepeatWrapping;
    texture.repeat.set(1 / MICRO_SURFACE_MILLIMETRES, 1 / MICRO_SURFACE_MILLIMETRES);
    texture.anisotropy = 4;
    return texture;
  };
  const normal = makeCanvas((x, y) => {
    const slopeX = (at(heights, x + 1, y) - at(heights, x - 1, y)) * 2;
    const slopeY = (at(heights, x, y + 1) - at(heights, x, y - 1)) * 2;
    const length = Math.hypot(slopeX, slopeY, 1);
    return [Math.round(((-slopeX / length) * 0.5 + 0.5) * 255), Math.round(((-slopeY / length) * 0.5 + 0.5) * 255), Math.round(((1 / length) * 0.5 + 0.5) * 255)];
  });
  const roughness = makeCanvas((x, y) => {
    const value = Math.round((MICRO_ROUGHNESS_LOW + (1 - MICRO_ROUGHNESS_LOW) * at(heights, x, y)) * 255);
    return [value, value, value];
  });
  microSurfaceTextures = { normal, roughness };
  return microSurfaceTextures;
};

const disposeMicroSurface = (): void => {
  microSurfaceTextures?.normal.dispose();
  microSurfaceTextures?.roughness.dispose();
  microSurfaceTextures = null;
};

const refinedMaterials = new WeakSet<Material>();
let isAreaLightLibraryReady = false;

/**
 * Material realism pass (realistic view only: this view has its own material library, so the editing view is not
 * changed). Satin finishes with a perfectly flat surface — matt laminate, membrane, carcass, painted door leaves,
 * powder-coated fittings — get the fine surface texture of the real material, which breaks up their highlights the
 * way real laminate does. Finishes that already have a texture (tiles, wood, stone, paint), glossy, metal, glass and
 * glowing parts are left exactly as they are.
 */
const refineSurface = (material: Material): void => {
  if (refinedMaterials.has(material)) return;
  refinedMaterials.add(material);
  if (!(material instanceof MeshStandardMaterial) || !material.toneMapped) return;
  if (material.normalMap || material.roughnessMap || isSeeThroughMaterial(material) || isGlowingMaterial(material)) return;
  if (material.metalness > 0.5 || material.roughness < MICRO_SURFACE_MINIMUM_ROUGHNESS || material.roughness > MICRO_SURFACE_MAXIMUM_ROUGHNESS) return;
  const surface = microSurface();
  material.normalMap = surface.normal;
  material.normalScale.set(MICRO_NORMAL_STRENGTH, MICRO_NORMAL_STRENGTH);
  material.roughnessMap = surface.roughness;
  material.roughness = Math.min(1, material.roughness / MICRO_ROUGHNESS_MEAN);
  material.needsUpdate = true;
};

/** Screen-space reflections whose buffers are not resized while the camera moves (they are not drawn then), so starting
 *  and stopping a drag never reallocates them or recompiles their shader. */
class StillOnlySSRPass extends SSRPass {
  isResizeHeld = false;

  setSize(width: number, height: number): void {
    if (!this.isResizeHeld) super.setSize(width, height);
  }
}
///////////////////////////////CHAGNES ENDED////////////////////////////////////

/** Every solid part throws and catches shadows; glass, mesh and glowing parts let light through. */
const prepareForRealism = (root: Object3D): void => {
  root.traverse((child) => {
    if (!(child instanceof Mesh) && !(child instanceof InstancedMesh)) return;
    const materials = materialsOf(child);
    const isSeeThrough = materials.some(isSeeThroughMaterial);
    const isGlowing = materials.some(isGlowingMaterial);
    child.castShadow = !isSeeThrough && !isGlowing;
    child.receiveShadow = !isGlowing;
    //////////////////////////////CHANGES STARTED////////////////////////////
    for (const material of materials) refineSurface(material);
    ///////////////////////////////CHAGNES ENDED////////////////////////////////////
  });
};

/** A sky painted top to bottom (zenith, horizon, ground), used as the background seen through the windows. */
const createSkyTexture = (top: string, horizon: string, ground: string): CanvasTexture => {
  const canvas = document.createElement("canvas");
  canvas.width = 4;
  canvas.height = 256;
  const context = canvas.getContext("2d");
  if (context) {
    const gradient = context.createLinearGradient(0, 0, 0, canvas.height);
    gradient.addColorStop(0, top);
    gradient.addColorStop(0.47, horizon);
    gradient.addColorStop(0.5, horizon);
    gradient.addColorStop(0.53, ground);
    gradient.addColorStop(1, ground);
    context.fillStyle = gradient;
    context.fillRect(0, 0, canvas.width, canvas.height);
  }
  const texture = new CanvasTexture(canvas);
  texture.mapping = EquirectangularReflectionMapping;
  texture.colorSpace = SRGBColorSpace;
  return texture;
};

/** Averages the new sample into the running picture: result = previous × (1 − weight) + new × weight. */
const createBlendMaterial = (): ShaderMaterial =>
  new ShaderMaterial({
    uniforms: { previousSamples: { value: null }, newSample: { value: null }, newSampleWeight: { value: 1 } },
    vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `
      uniform sampler2D previousSamples;
      uniform sampler2D newSample;
      uniform float newSampleWeight;
      varying vec2 vUv;
      void main() {
        vec4 previous = texture2D(previousSamples, vUv);
        vec4 current = texture2D(newSample, vUv);
        gl_FragColor = mix(previous, current, newSampleWeight);
      }`,
    depthTest: false,
    depthWrite: false,
  });

export class RealisticScene {
  private readonly container: HTMLElement;
  private readonly onProgress: (progress: RealisticProgress) => void;
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(WALK_FIELD_OF_VIEW, 1, 0.05, 500);
  private readonly controls: OrbitControls;
  private readonly library: MaterialLibrary;
  private readonly productModels = new ProductModelCache();
  private readonly pmremGenerator: PMREMGenerator;
  private readonly environmentTexture: Texture;
  private skyTexture: CanvasTexture | null = null;
  private readonly sun = new DirectionalLight("#FFF1DC", 3);
  private readonly sky = new HemisphereLight("#DCE8F7", "#B9AE9C", 0.5);
  //////////////////////////////CHANGES STARTED////////////////////////////
  // /** By day, stands in for the light bouncing round the room off the floor and walls. */
  // private readonly bounceLight = new PointLight("#FFF4E6", 0, 0, 2);
  /** By day, stand in for daylight bouncing off the walls: one soft panel of light on each wall, so corners, alcoves
   *  and the space behind tall units are lit evenly instead of from one bright spot in the middle of the room. */
  private readonly fillLights: RectAreaLight[] = Array.from({ length: FILL_LIGHT_COUNT }, () => new RectAreaLight("#FFF4E6", 0, 1, 1));
  /** The room's own spot lights (from the light rig): moved across their lit face per sample for soft, real shadow edges. */
  private readonly rigSpots: SpotLight[] = [];
  private readonly rigSpotPositions: Vector3[] = [];
  ///////////////////////////////CHAGNES ENDED////////////////////////////////////
  private readonly lightRig: RoomLightRig;
  private readonly ground: Mesh<PlaneGeometry, MeshStandardMaterial>;
  private readonly roomsRoot = new Group();
  private readonly roomEntries = new Map<string, RealisticRoomEntry>();
  private buildQueue: EditorRoom[] = [];
  private pendingFurnishingBuilds = 0;

  private readonly composer: EffectComposer;
  private readonly gtaoPass: GTAOPass;
  private readonly bloomPass: UnrealBloomPass;
  private readonly outputPass = new OutputPass();
  private accumulationTargets: [WebGLRenderTarget, WebGLRenderTarget];
  private readonly blendMaterial = createBlendMaterial();
  private readonly blendQuad: FullScreenQuad;
  //////////////////////////////CHANGES STARTED////////////////////////////
  private readonly renderPass: RenderPass;
  /** Draws the scene itself plus its reflections; while it is on, the plain render pass is off (never both). */
  private readonly reflectionPass: StillOnlySSRPass;
  /** The user's reflections switch (on by default). */
  private isReflectionsOn = true;
  /** Paused by the watchdog on a graphics card that is too slow for them; switching on again gives them another try. */
  private areReflectionsPaused = false;
  private isReflectionPipeline = false;
  private areReflectorsOutdated = true;
  private lastCameraMoveAt = 0;
  private reflectionSamplesDrawn = 0;
  private didDrawReflectionSample = false;
  private slowReflectionFrames = 0;
  private lastReportedReflectionsPaused = false;
  ///////////////////////////////CHAGNES ENDED////////////////////////////////////

  private rooms: EditorRoom[] = [];
  private roomKey: string | null = null;
  private lighting: RealisticLighting = "day";
  private exposureFactor = 1;
  private viewpointIndex = 0;
  private sampleCount = 0;
  private lastReportedSamples = -1;
  private lastReportedBuilding = false;
  private lastReportedContextLost = false;
  private readonly sunBasePosition = new Vector3();
  private lastContentChangeAt = 0;
  /** Shadow maps depend on the lights and the furniture, not on the camera: redrawn only when one of those changes. */
  private areShadowsOutdated = true;
  private lastPreviewAt = 0;
  private isContextLost = false;
  private isShadowMapJittered = false;
  /** Camera pose of the last sample; a different pose starts the picture again. */
  private readonly lastCameraMatrix = new Matrix4();
  private lastFieldOfView = 0;
  private isMovingResolution = false;
  private cssWidth = 1;
  private cssHeight = 1;

  private readonly pressedKeys = new Set<string>();
  /** Arrows held down on the screen (touch or mouse); kept apart from the keys so a key release never cancels them. */
  private readonly heldDirections = new Set<RealisticMoveDirection>();
  private lastFrameTime = 0;
  private isDisposed = false;
  private readonly resizeObserver: ResizeObserver;

  constructor(container: HTMLElement, onProgress: (progress: RealisticProgress) => void) {
    this.container = container;
    this.onProgress = onProgress;
    this.renderer = new WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAXIMUM_PIXEL_RATIO));
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.toneMapping = NeutralToneMapping;
    this.renderer.toneMappingExposure = 1;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.domElement.style.display = "block";
    this.renderer.domElement.style.touchAction = "none";
    this.renderer.domElement.tabIndex = 0;
    this.renderer.domElement.style.outline = "none";
    container.appendChild(this.renderer.domElement);

    // A material photo arrived: the room is not complete yet, so the finished picture waits for it.
    this.library = new MaterialLibrary(this.renderer.capabilities.getMaxAnisotropy(), () => this.markContentChanged());
    this.pmremGenerator = new PMREMGenerator(this.renderer);
    const roomEnvironment = new RoomEnvironment();
    this.environmentTexture = this.pmremGenerator.fromScene(roomEnvironment, 0.04).texture;
    roomEnvironment.traverse((child) => {
      if (child instanceof Mesh) {
        child.geometry.dispose();
        for (const material of materialsOf(child)) material.dispose();
      }
    });
    this.scene.environment = this.environmentTexture;

    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(4096, 4096);
    this.sun.shadow.bias = -0.00025;
    this.sun.shadow.normalBias = 0.02;
    this.sun.shadow.radius = 2;
    //////////////////////////////CHANGES STARTED////////////////////////////
    // this.scene.add(this.sky, this.sun, this.sun.target, this.bounceLight, this.roomsRoot);
    // Area lights need their lookup tables in three.js's uniform library (built in; does not change other views).
    if (!isAreaLightLibraryReady) {
      RectAreaLightUniformsLib.init();
      isAreaLightLibraryReady = true;
    }
    this.scene.add(this.sky, this.sun, this.sun.target, ...this.fillLights, this.roomsRoot);
    ///////////////////////////////CHAGNES ENDED////////////////////////////////////
    this.lightRig = new RoomLightRig(this.scene);
    //////////////////////////////CHANGES STARTED////////////////////////////
    // The rig's spot lights (evening and night): a small offset along the normal, so furniture sits on the floor
    // instead of floating a couple of centimetres above its shadow. Only this view's own rig is changed.
    this.scene.traverse((child) => {
      if (!(child instanceof SpotLight)) return;
      child.shadow.normalBias = SPOT_NORMAL_BIAS_METRES;
      this.rigSpots.push(child);
      this.rigSpotPositions.push(new Vector3());
    });
    ///////////////////////////////CHAGNES ENDED////////////////////////////////////

    this.ground = new Mesh(new PlaneGeometry(600, 600), new MeshStandardMaterial({ color: "#B8B2A6", roughness: 0.95 }));
    this.ground.rotation.x = -Math.PI / 2;
    this.ground.position.y = -0.004;
    this.ground.receiveShadow = true;
    this.scene.add(this.ground);

    // Linear HDR all the way to the end; tone mapping and sRGB happen once, in the output pass.
    const size = this.drawingSize();
    this.composer = new EffectComposer(this.renderer, new WebGLRenderTarget(size.x, size.y, { type: HalfFloatType }));
    this.composer.renderToScreen = false;
    //////////////////////////////CHANGES STARTED////////////////////////////
    // this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.renderPass = new RenderPass(this.scene, this.camera);
    this.composer.addPass(this.renderPass);
    // Reflections: the pass draws the scene and adds what glossy floors, tiles and shutters really reflect (furniture,
    // window light). Off until the camera has been still for a moment; it then replaces the plain render pass.
    this.reflectionPass = new StillOnlySSRPass({ renderer: this.renderer, scene: this.scene, camera: this.camera, width: size.x, height: size.y, selects: [], groundReflector: null });
    // A 24-bit depth buffer (16-bit by default): no flicker between surfaces that are close together, like skirting on a wall.
    if (this.reflectionPass.beautyRenderTarget.depthTexture) this.reflectionPass.beautyRenderTarget.depthTexture.type = UnsignedIntType;
    this.reflectionPass.opacity = REFLECTION_OPACITY;
    this.reflectionPass.maxDistance = REFLECTION_MAX_DISTANCE_METRES;
    this.reflectionPass.thickness = REFLECTION_THICKNESS_METRES;
    this.reflectionPass.blur = true;
    this.reflectionPass.fresnel = true;
    this.reflectionPass.distanceAttenuation = true;
    this.reflectionPass.infiniteThick = false;
    this.reflectionPass.bouncing = false;
    this.reflectionPass.resolutionScale = REFLECTION_RESOLUTION_SCALE;
    this.reflectionPass.enabled = false;
    this.composer.addPass(this.reflectionPass);
    ///////////////////////////////CHAGNES ENDED////////////////////////////////////
    this.gtaoPass = new GTAOPass(this.scene, this.camera, size.x, size.y);
    // 12 directions (16 before): the averaging of the samples removes the extra noise, and each frame is cheaper.
    this.gtaoPass.updateGtaoMaterial({ radius: 0.6, distanceExponent: 1.6, thickness: 1.2, scale: 1.1, samples: 12, distanceFallOff: 1, screenSpaceRadius: false });
    this.gtaoPass.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 16 });
    this.gtaoPass.blendIntensity = 1;
    this.composer.addPass(this.gtaoPass);
    this.bloomPass = new UnrealBloomPass(new Vector2(size.x, size.y), 0.12, 0.35, 3);
    this.composer.addPass(this.bloomPass);
    this.accumulationTargets = [this.createAccumulationTarget(size), this.createAccumulationTarget(size)];
    this.blendQuad = new FullScreenQuad(this.blendMaterial);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    // No damping: the camera stops the moment the mouse stops, so the finished picture starts at once. (With damping
    // the camera kept drifting by tiny amounts and every drift started the picture again: "Rendering 0%" stuck.)
    this.controls.enableDamping = false;

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(container);
    this.resize();

    const canvas = this.renderer.domElement;
    canvas.addEventListener("wheel", this.handleWheel, { passive: false });
    canvas.addEventListener("keydown", this.handleKeyDown);
    canvas.addEventListener("keyup", this.handleKeyUp);
    canvas.addEventListener("blur", this.handleBlur);
    canvas.addEventListener("pointerdown", this.handlePointerDown);
    canvas.addEventListener("webglcontextlost", this.handleContextLost);
    canvas.addEventListener("webglcontextrestored", this.handleContextRestored);
    this.applyLighting();

    this.renderer.setAnimationLoop(this.renderFrame);
  }

  /* ---------------------------------------------------------------- */
  /* Public API                                                        */
  /* ---------------------------------------------------------------- */

  /** The rooms to show (read only). Rooms whose data changed are rebuilt; the others are kept. */
  setRooms(rooms: EditorRoom[]): void {
    if (this.isDisposed) return;
    const isFirstLoad = this.rooms.length === 0;
    this.rooms = rooms;
    const wantedKeys = new Set(rooms.map((room) => room.clientKey));
    let hasRemovedRoom = false;
    for (const [roomKey, entry] of this.roomEntries) {
      if (wantedKeys.has(roomKey)) continue;
      this.disposeEntry(entry);
      this.roomEntries.delete(roomKey);
      hasRemovedRoom = true;
    }
    this.buildQueue = rooms.filter((room) => this.roomEntries.get(room.clientKey)?.signature !== roomSignatureOf(room));
    const wasFocusedRoomRemoved = this.roomKey !== null && !wantedKeys.has(this.roomKey);
    if (wasFocusedRoomRemoved) this.roomKey = null;
    if (isFirstLoad || wasFocusedRoomRemoved) this.applyCamera();
    // The studio hands over a new list after every save or edit anywhere on the page. Starting the picture again
    // when no room actually changed kept it at "Rendering 0%"; now only a real change does.
    else if (this.buildQueue.length > 0 || hasRemovedRoom) {
      this.layoutRooms();
      this.markContentChanged();
    }
  }

  /** Stand inside this room (null = the whole floor seen from above, ceilings off). */
  setRoom(roomKey: string | null): void {
    if (this.isDisposed || roomKey === this.roomKey) return;
    this.roomKey = roomKey;
    this.viewpointIndex = 0;
    this.applyCamera();
  }

  setLighting(lighting: RealisticLighting): void {
    if (this.isDisposed || lighting === this.lighting) return;
    this.lighting = lighting;
    this.applyLighting();
    this.restartSamples();
  }

  /** Brightness on top of the mode's exposure: 1 = as set. */
  setExposure(exposureFactor: number): void {
    if (this.isDisposed) return;
    this.exposureFactor = Math.max(0.3, Math.min(2.5, exposureFactor));
    this.renderer.toneMappingExposure = LIGHTING_LOOKS[this.lighting].exposure * this.exposureFactor;
    // Exposure is applied after the samples are averaged, so the picture does not need to start again.
    this.presentToScreen();
  }

  //////////////////////////////CHANGES STARTED////////////////////////////
  /** Reflections on or off. Switching them on again also gives them another try after the watchdog paused them. */
  setReflections(isOn: boolean): void {
    if (this.isDisposed) return;
    this.isReflectionsOn = isOn;
    this.areReflectionsPaused = false;
    this.slowReflectionFrames = 0;
    this.restartSamples();
    this.reportProgress();
  }
  ///////////////////////////////CHAGNES ENDED////////////////////////////////////

  /** Inside a room: the next corner of the room to look from. Whole floor: back to the starting angle. */
  nextViewpoint(): void {
    if (this.isDisposed) return;
    this.viewpointIndex += 1;
    this.applyCamera();
  }

  /**
   * The current picture as a JPEG at `pixelWidth` wide (same proportions as the screen). The picture is drawn
   * again at that size with the full number of samples, so a saved image is always finished, never grainy.
   */
  async captureImage(pixelWidth = 2560): Promise<Blob> {
    if (this.isDisposed) throw new Error("The realistic view is closed");
    const cssWidth = Math.max(1, this.container.clientWidth);
    const cssHeight = Math.max(1, this.container.clientHeight);
    const pixelRatio = this.renderer.getPixelRatio();
    const captureWidth = Math.min(4096, Math.max(cssWidth, pixelWidth));
    const captureHeight = Math.round((captureWidth * cssHeight) / cssWidth);
    this.renderer.setAnimationLoop(null);
    try {
      this.renderer.setPixelRatio(1);
      this.applySize(captureWidth, captureHeight);
      this.sampleCount = 0;
      this.areShadowsOutdated = true;
      //////////////////////////////CHANGES STARTED////////////////////////////
      // The saved image has the reflections too when they are on.
      this.useReflectionPipeline(this.isReflectionsOn && !this.areReflectionsPaused);
      ///////////////////////////////CHAGNES ENDED////////////////////////////////////
      for (let sample = 0; sample < CAPTURE_SAMPLES; sample += 1) {
        if (this.isDisposed || this.isContextLost) throw new Error("The realistic view was closed while saving");
        this.renderSample();
        // Hand the browser a frame after every two samples, so the page and the mouse never freeze while saving
        // (8 big samples in one go could block a laptop GPU for seconds: the "hanging" feeling).
        //////////////////////////////CHANGES STARTED////////////////////////////
        // With reflections each sample is heavier, so the browser gets a frame after every sample.
        // if (sample % 2 === 1) await new Promise((resolve) => window.requestAnimationFrame(() => resolve(null)));
        if (sample % 2 === 1 || this.isReflectionPipeline) await new Promise((resolve) => window.requestAnimationFrame(() => resolve(null)));
        ///////////////////////////////CHAGNES ENDED////////////////////////////////////
      }
      this.presentToScreen();
      const canvas = this.renderer.domElement;
      // toBlob copies the drawing buffer now, before the browser clears it.
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.94));
      if (!blob) throw new Error("The browser could not make the image");
      return blob;
    } finally {
      this.renderer.setPixelRatio(pixelRatio);
      this.resize();
      if (!this.isDisposed) this.renderer.setAnimationLoop(this.renderFrame);
    }
  }

  dispose(): void {
    if (this.isDisposed) return;
    this.isDisposed = true;
    this.renderer.setAnimationLoop(null);
    this.resizeObserver.disconnect();
    const canvas = this.renderer.domElement;
    canvas.removeEventListener("wheel", this.handleWheel);
    canvas.removeEventListener("keydown", this.handleKeyDown);
    canvas.removeEventListener("keyup", this.handleKeyUp);
    canvas.removeEventListener("blur", this.handleBlur);
    canvas.removeEventListener("pointerdown", this.handlePointerDown);
    canvas.removeEventListener("webglcontextlost", this.handleContextLost);
    canvas.removeEventListener("webglcontextrestored", this.handleContextRestored);
    this.controls.dispose();

    for (const entry of this.roomEntries.values()) this.disposeEntry(entry);
    this.roomEntries.clear();
    this.lightRig.dispose();
    this.productModels.dispose();
    this.library.dispose();
    this.ground.geometry.dispose();
    this.ground.material.dispose();
    this.sun.shadow.map?.dispose();
    this.skyTexture?.dispose();
    this.environmentTexture.dispose();
    this.pmremGenerator.dispose();
    this.gtaoPass.dispose();
    //////////////////////////////CHANGES STARTED////////////////////////////
    this.reflectionPass.dispose();
    for (const fillLight of this.fillLights) fillLight.dispose();
    disposeMicroSurface();
    ///////////////////////////////CHAGNES ENDED////////////////////////////////////
    this.bloomPass.dispose();
    this.outputPass.dispose();
    this.composer.dispose();
    for (const target of this.accumulationTargets) target.dispose();
    this.blendMaterial.dispose();
    this.blendQuad.dispose();
    this.renderer.renderLists.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    canvas.remove();
  }

  /* ---------------------------------------------------------------- */
  /* Rooms                                                             */
  /* ---------------------------------------------------------------- */

  private disposeEntry(entry: RealisticRoomEntry): void {
    entry.buildToken += 1;
    this.roomsRoot.remove(entry.container);
    entry.shell?.dispose();
    entry.furnishings?.dispose();
    entry.fixtures?.dispose();
  }

  /** Builds queued rooms within a time budget per frame, so a large floor never freezes the page. */
  private buildQueuedRooms(): boolean {
    if (this.buildQueue.length === 0) return false;
    const started = performance.now();
    let hasBuilt = false;
    while (this.buildQueue.length > 0 && (performance.now() - started < BUILD_BUDGET_MILLISECONDS || !hasBuilt)) {
      const room = this.buildQueue.shift();
      if (!room) break;
      const previous = this.roomEntries.get(room.clientKey);
      if (previous) this.disposeEntry(previous);
      const entry: RealisticRoomEntry = { room, signature: roomSignatureOf(room), container: new Group(), shell: null, furnishings: null, fixtures: null, buildToken: (previous?.buildToken ?? 0) + 1 };
      entry.container.name = `realistic:${room.name}`;
      this.roomEntries.set(room.clientKey, entry);
      this.roomsRoot.add(entry.container);

      entry.shell = buildRoom(room, this.library);
      entry.shell.planLabel.visible = false;
      for (const wall of entry.shell.walls) {
        wall.fullGroup.visible = true;
        wall.stubGroup.visible = false;
      }
      prepareForRealism(entry.shell.group);
      entry.container.add(entry.shell.group);

      entry.fixtures = buildFixtures(room, this.library);
      prepareForRealism(entry.fixtures.group);
      entry.container.add(entry.fixtures.group);

      const token = entry.buildToken;
      this.pendingFurnishingBuilds += 1;
      buildFurnishings(room, this.library, this.productModels, () => {
        // A brand model arrived: it throws shadows like everything else, and the picture starts again.
        if (entry.furnishings) prepareForRealism(entry.furnishings.group);
        this.markContentChanged();
      })

        .then((furnishings) => {
          if (this.isDisposed || token !== entry.buildToken) {
            furnishings.dispose();
            return;
          }
          for (const item of furnishings.items.values()) item.planLabel.visible = false;
          prepareForRealism(furnishings.group);
          entry.furnishings = furnishings;
          entry.container.add(furnishings.group);
          this.markContentChanged();
        })

        .catch((buildError: unknown) => {
          // One room's furniture failing must not stop the render; the room is shown without it.
          console.warn(`Realistic view: furniture of ${room.name} could not be built`, buildError);
        })
        .finally(() => {
          this.pendingFurnishingBuilds = Math.max(0, this.pendingFurnishingBuilds - 1);
          this.markContentChanged();

        });
      hasBuilt = true;
    }
    this.layoutRooms();
    return hasBuilt;
  }

  private focusedRoom(): EditorRoom | null {
    return this.roomKey ? (this.rooms.find((room) => room.clientKey === this.roomKey) ?? null) : null;
  }

  /**
   * Every room sits at its place on the floor plan, so doorways look into the next room and the sun comes in
   * through the real windows. Inside a room, the world is moved so that room's corner is at the origin
   * (the fittings' lights are worked out in room coordinates).
   */
  private layoutRooms(): void {
    const focused = this.focusedRoom();
    const isInside = focused !== null;
    if (focused) this.roomsRoot.position.set(-focused.floorPlanPositionX * METRES_PER_MILLIMETRE, 0, -focused.floorPlanPositionY * METRES_PER_MILLIMETRE);
    else this.roomsRoot.position.set(0, 0, 0);
    for (const entry of this.roomEntries.values()) {
      entry.container.position.set(entry.room.floorPlanPositionX * METRES_PER_MILLIMETRE, 0, entry.room.floorPlanPositionY * METRES_PER_MILLIMETRE);
      // Inside a room only that room is shown, exactly as in the 3D and Eye level views. Room boxes on the plan can
      // overlap a little; a neighbour's wall then stood inside this room and hid its wood panelling and furniture
      // (the crockery unit looked like a plain box). Fewer objects also makes every sample faster.
      entry.container.visible = !isInside || entry.room.clientKey === focused.clientKey;
      // Ceilings are on inside a room (as in real life) and off for the whole-floor view from above.
      if (entry.shell) entry.shell.ceilingGroup.visible = isInside;
      // Ceiling fittings are hidden with the ceilings in the whole-floor view; they would float in the air.
      for (const fixture of entry.fixtures?.items.values() ?? []) fixture.pivot.visible = isInside || !fixture.isOnCeiling;
    }
    //////////////////////////////CHANGES STARTED////////////////////////////
    // What is shown changed, so the list of glossy surfaces that reflect is made again before the next reflection.
    this.areReflectorsOutdated = true;
    ///////////////////////////////CHAGNES ENDED////////////////////////////////////
    this.fitSunToFloor();
  }

  /* ---------------------------------------------------------------- */
  /* Lights                                                            */
  /* ---------------------------------------------------------------- */

  /** Bounds of the whole floor in world coordinates (metres). */
  private floorBounds(): { centre: Vector3; size: Vector3 } {
    const minimum = new Vector3(Infinity, 0, Infinity);
    const maximum = new Vector3(-Infinity, 0, -Infinity);
    // Inside a room the sun's shadow box covers that room only: the same shadow map gives much sharper shadows.
    const focused = this.focusedRoom();
    for (const room of focused ? [focused] : this.rooms) {
      const x = room.floorPlanPositionX * METRES_PER_MILLIMETRE + this.roomsRoot.position.x;
      const z = room.floorPlanPositionY * METRES_PER_MILLIMETRE + this.roomsRoot.position.z;
      minimum.x = Math.min(minimum.x, x);
      minimum.z = Math.min(minimum.z, z);
      maximum.x = Math.max(maximum.x, x + room.width * METRES_PER_MILLIMETRE);
      maximum.z = Math.max(maximum.z, z + room.depth * METRES_PER_MILLIMETRE);
      maximum.y = Math.max(maximum.y, room.wallHeight * METRES_PER_MILLIMETRE);
    }
    if (!Number.isFinite(minimum.x)) return { centre: new Vector3(0, 1.5, 0), size: new Vector3(4, 3, 4) };
    return { centre: minimum.clone().add(maximum).multiplyScalar(0.5), size: maximum.clone().sub(minimum) };
  }

  /** A late-morning sun low enough to shine in through the windows; its shadow box covers the whole floor. */
  private fitSunToFloor(): void {
    const { centre, size } = this.floorBounds();
    const largestSide = Math.max(size.x, size.z, 4);
    const sunDirection = new Vector3(-0.62, 0.78, 0.5).normalize();
    this.sunBasePosition.copy(centre).addScaledVector(sunDirection, largestSide * 2);
    this.sun.position.copy(this.sunBasePosition);
    this.sun.target.position.copy(centre);
    this.sun.target.updateMatrixWorld();
    const shadowCamera = this.sun.shadow.camera;
    const halfExtent = largestSide * 0.78;
    shadowCamera.left = -halfExtent;
    shadowCamera.right = halfExtent;
    shadowCamera.top = halfExtent;
    shadowCamera.bottom = -halfExtent;
    shadowCamera.near = 0.1;
    shadowCamera.far = largestSide * 5;
    shadowCamera.updateProjectionMatrix();
    //////////////////////////////CHANGES STARTED////////////////////////////
    // Normal offset sized to one shadow-map texel instead of a fixed 2 cm: no gap opens between a leg or a wardrobe
    // and its shadow, so furniture rests on the floor (about 3 mm inside a room, about 9 mm for a 15 m floor).
    this.sun.shadow.normalBias = ((2 * halfExtent) / this.sun.shadow.mapSize.x) * SUN_NORMAL_BIAS_TEXELS;
    ///////////////////////////////CHAGNES ENDED////////////////////////////////////
    this.areShadowsOutdated = true;
  }


  private applyLighting(): void {
    const look = LIGHTING_LOOKS[this.lighting];
    this.sun.intensity = look.sun;
    this.sun.color.set(look.sunColour);
    this.sun.castShadow = look.sun > 0;
    this.sky.intensity = look.sky;
    this.sky.color.set(look.skyColour);
    this.sky.groundColor.set(look.groundColour);
    this.scene.environmentIntensity = look.environment;
    this.renderer.toneMappingExposure = look.exposure * this.exposureFactor;
    this.library.setGlowLevel(look.glow);
    this.areShadowsOutdated = true;
    this.ground.material
.color.set(look.groundTint);
    this.skyTexture?.dispose();
    this.skyTexture = createSkyTexture(look.skyTop, look.skyHorizon, look.groundTint);
    this.scene.background = this.skyTexture;
    this.applyRoomLights();
  }

  /** The open room's own fittings (evening and night) and, by day, the soft bounce of daylight off its surfaces. */
  private applyRoomLights(): void {
    const focused = this.focusedRoom();
    const look = LIGHTING_LOOKS[this.lighting];
    this.lightRig.apply(focused && this.lighting !== "day" ? focused : null, 6);
    //////////////////////////////CHANGES STARTED////////////////////////////
    // if (focused && look.fill > 0) {
    //   const widthInMetres = focused.width * METRES_PER_MILLIMETRE;
    //   const depthInMetres = focused.depth * METRES_PER_MILLIMETRE;
    //   const floorArea = widthInMetres * depthInMetres;
    //   this.bounceLight.position.set(widthInMetres / 2, focused.wallHeight * METRES_PER_MILLIMETRE * 0.45, depthInMetres / 2);
    //   this.bounceLight.distance = Math.hypot(widthInMetres, depthInMetres) * 1.6;
    //   this.bounceLight.intensity = Math.max(4, Math.min(14, 0.6 * floorArea)) * look.fill;
    // } else {
    //   this.bounceLight.intensity = 0;
    // }
    if (focused && look.fill > 0) {
      const widthInMetres = focused.width * METRES_PER_MILLIMETRE;
      const depthInMetres = focused.depth * METRES_PER_MILLIMETRE;
      const floorArea = widthInMetres * depthInMetres;
      // Same total light as the single bounce light before, shared between the four panels: the room is no brighter,
      // only more even. A point light of I gives out 4πI; a one-sided panel of brightness L and area A gives out πLA,
      // so L = 4 × I ÷ (total panel area). Walls: A front (z = 0), C back, B left (x = 0), D right.
      const totalIntensity = Math.max(4, Math.min(14, 0.6 * floorArea)) * look.fill;
      const wallHeightInMetres = focused.wallHeight * METRES_PER_MILLIMETRE;
      const panelHeight = wallHeightInMetres * FILL_PANEL_HEIGHT_SHARE;
      const centreY = wallHeightInMetres / 2;
      const panels: { position: [number, number, number]; facing: [number, number, number]; width: number }[] = [
        { position: [widthInMetres / 2, centreY, FILL_PANEL_OFFSET_METRES], facing: [widthInMetres / 2, centreY, depthInMetres], width: widthInMetres * FILL_PANEL_WIDTH_SHARE },
        { position: [widthInMetres / 2, centreY, depthInMetres - FILL_PANEL_OFFSET_METRES], facing: [widthInMetres / 2, centreY, 0], width: widthInMetres * FILL_PANEL_WIDTH_SHARE },
        { position: [FILL_PANEL_OFFSET_METRES, centreY, depthInMetres / 2], facing: [widthInMetres, centreY, depthInMetres / 2], width: depthInMetres * FILL_PANEL_WIDTH_SHARE },
        { position: [widthInMetres - FILL_PANEL_OFFSET_METRES, centreY, depthInMetres / 2], facing: [0, centreY, depthInMetres / 2], width: depthInMetres * FILL_PANEL_WIDTH_SHARE },
      ];
      const totalPanelArea = panels.reduce((total, panel) => total + panel.width * panelHeight, 0);
      this.fillLights.forEach((fillLight, index) => {
        const panel = panels[index % panels.length];
        fillLight.position.set(...panel.position);
        fillLight.lookAt(...panel.facing);
        fillLight.width = panel.width;
        fillLight.height = panelHeight;
        fillLight.intensity = (4 * totalIntensity) / Math.max(0.01, totalPanelArea);
      });
    } else {
      for (const fillLight of this.fillLights) fillLight.intensity = 0;
    }
    ///////////////////////////////CHAGNES ENDED////////////////////////////////////
  }

  /* ---------------------------------------------------------------- */
  /* Camera                                                            */
  /* ---------------------------------------------------------------- */

  /** The four corners of the room (and its centre), each looking across to the far corner, clear of tall units. */
  private viewpointsOf(room: EditorRoom): Viewpoint[] {
    const width = room.width * METRES_PER_MILLIMETRE;
    const depth = room.depth * METRES_PER_MILLIMETRE;
    const inset = Math.min(0.55, Math.min(width, depth) * 0.18);
    const corners: [number, number][] = [
      [inset, inset],
      [width - inset, depth - inset],
      [width - inset, inset],
      [inset, depth - inset],
    ];
    const footprints = room.furniture
      .filter((item) => item.placement.placementType === "wall" && item.placement.wallLabel && item.heightFromFloor < 1200)
      .map((item) => {
        const wallLabel = item.placement.wallLabel ?? "A";
        const along = item.placement.positionAlongWall;
        const box = wallLabel === "A" ? [along, 0, along + item.width, item.depth] : wallLabel === "C" ? [along, room.depth - item.depth, along + item.width, room.depth] : wallLabel === "B" ? [0, along, item.depth, along + item.width] : [room.width - item.depth, along, room.width, along + item.width];
        return box.map((value) => value * METRES_PER_MILLIMETRE);
      });
    const clearance = ([x, z]: [number, number]): number =>
      footprints.reduce((closest, [left, top, right, bottom]) => Math.min(closest, Math.hypot(Math.max(left - x, 0, x - right), Math.max(top - z, 0, z - bottom))), Infinity);
    // Corners not blocked by a unit first, the room's own order kept among them.
    const ordered = [...corners].sort((first, second) => Number(clearance(second) > 0.2) - Number(clearance(first) > 0.2));
    const viewpoints = ordered.map(([x, z]) => ({ position: new Vector3(x, EYE_HEIGHT, z), lookAt: new Vector3(width - x, 1.15, depth - z) }));
    viewpoints.push({ position: new Vector3(width / 2, EYE_HEIGHT, depth * 0.82), lookAt: new Vector3(width / 2, 1.2, 0) });
    return viewpoints;
  }

  private applyCamera(): void {
    this.layoutRooms();
    this.applyRoomLights();
    const focused = this.focusedRoom();
    if (focused) {
      const viewpoints = this.viewpointsOf(focused);
      const viewpoint = viewpoints[this.viewpointIndex % viewpoints.length];
      this.camera.fov = WALK_FIELD_OF_VIEW;
      this.camera.position.copy(viewpoint.position);
      const lookDirection = viewpoint.lookAt.clone().sub(viewpoint.position).normalize();
      this.controls.target.copy(viewpoint.position).addScaledVector(lookDirection, 0.01);
      this.controls.enableRotate = true;
      this.controls.enableZoom = false;
      this.controls.enablePan = false;
      this.controls.minDistance = 0;
      this.controls.maxDistance = 0.05;
      this.controls.rotateSpeed = -0.3;
      this.controls.minPolarAngle = Math.PI * 0.15;
      this.controls.maxPolarAngle = Math.PI * 0.85;
    } else {
      const { centre, size } = this.floorBounds();
      this.camera.fov = 40;
      const largestSide = Math.max(size.x, size.z, 3);
      const distance = (largestSide / 2 / Math.tan(((this.camera.fov / 2) * Math.PI) / 180)) * 1.3;
      const directions = [new Vector3(0.6, 0.9, 0.85), new Vector3(-0.85, 0.9, 0.6), new Vector3(-0.6, 0.9, -0.85), new Vector3(0.85, 0.9, -0.6)];
      this.camera.position.copy(centre).setY(0).addScaledVector(directions[this.viewpointIndex % directions.length].normalize(), distance);
      this.controls.target.copy(centre).setY(0.6);
      this.controls.enableRotate = true;
      this.controls.enableZoom = true;
      this.controls.enablePan = true;
      this.controls.minDistance = 1.5;
      this.controls.maxDistance = distance * 3;
      this.controls.rotateSpeed = 0.6;
      this.controls.minPolarAngle = 0.05;
      this.controls.maxPolarAngle = Math.PI * 0.48;
    }
    this.camera.updateProjectionMatrix();
    this.controls.update();
    this.restartSamples();
  }

  /** An on-screen arrow pressed (true) or let go (false). */
  setHeldDirection(direction: RealisticMoveDirection, isHeld: boolean): void {
    if (isHeld) this.heldDirections.add(direction);
    else this.heldDirections.delete(direction);
  }

  /** Lets go of every on-screen arrow (finger slid off, window lost focus). */
  releaseHeldDirections(): void {
    this.heldDirections.clear();
  }

  private isMoving(direction: RealisticMoveDirection): boolean {
    if (this.heldDirections.has(direction)) return true;
    const keys = { forward: ["w", "arrowup"], back: ["s", "arrowdown"], left: ["a", "arrowleft"], right: ["d", "arrowright"] }[direction];
    return keys.some((key) => this.pressedKeys.has(key));
  }

  /** Whole floor: left / right turn round the floor, forward / back zoom in and out. */
  private moveRoundFloor(seconds: number): boolean {
    const turn = (Number(this.isMoving("right")) - Number(this.isMoving("left"))) * FLOOR_TURN_RADIANS_PER_SECOND * seconds;
    const zoom = (Number(this.isMoving("forward")) - Number(this.isMoving("back"))) * FLOOR_ZOOM_PER_SECOND * seconds;
    if (turn === 0 && zoom === 0) return false;
    const offset = this.camera.position.clone().sub(this.controls.target);
    offset.applyAxisAngle(new Vector3(0, 1, 0), -turn);
    const distance = Math.max(this.controls.minDistance, Math.min(this.controls.maxDistance, offset.length() * (1 - zoom)));
    offset.setLength(distance);
    this.camera.position.copy(this.controls.target).add(offset);
    this.camera.lookAt(this.controls.target);
    return true;
  }

  /** W A S D or the arrow keys walk round the open room (kept off the walls). */
  private walk(seconds: number): boolean {
    const focused = this.focusedRoom();
    const isAnyHeld = this.pressedKeys.size > 0 || this.heldDirections.size > 0;
    if (!isAnyHeld) return false;
    if (!focused) return this.moveRoundFloor(Math.min(seconds, 0.1));
    const forward = this.controls.target.clone().sub(this.camera.position).setY(0);
    if (forward.lengthSq() < 1e-8) return false;
    forward.normalize();
    const right = new Vector3(-forward.z, 0, forward.x);
    const step = new Vector3();
    if (this.isMoving("forward")) step.add(forward);
    if (this.isMoving("back")) step.sub(forward);
    if (this.isMoving("right")) step.add(right);
    if (this.isMoving("left")) step.sub(right);
    if (step.lengthSq() === 0) return false;
    step.normalize().multiplyScalar(WALK_SPEED_METRES_PER_SECOND * Math.min(seconds, 0.1));
    const widthInMetres = focused.width * METRES_PER_MILLIMETRE;
    const depthInMetres = focused.depth * METRES_PER_MILLIMETRE;
    const next = this.camera.position.clone().add(step);
    next.x = Math.max(KEEP_FROM_WALL_METRES, Math.min(widthInMetres - KEEP_FROM_WALL_METRES, next.x));
    next.z = Math.max(KEEP_FROM_WALL_METRES, Math.min(depthInMetres - KEEP_FROM_WALL_METRES, next.z));
    const moved = next.clone().sub(this.camera.position);
    this.camera.position.add(moved);
    this.controls.target.add(moved);
    return moved.lengthSq() > 0;
  }

  /* ---------------------------------------------------------------- */
  /* Rendering                                                         */
  /* ---------------------------------------------------------------- */

  private drawingSize(): Vector2 {
    const pixelRatio = this.renderer.getPixelRatio();
    return new Vector2(Math.max(1, Math.floor(this.container.clientWidth * pixelRatio)), Math.max(1, Math.floor(this.container.clientHeight * pixelRatio)));
  }

  private createAccumulationTarget(size: Vector2): WebGLRenderTarget {
    const target = new WebGLRenderTarget(size.x, size.y, { type: HalfFloatType, depthBuffer: false });
    target.texture.name = "RealisticScene.samples";
    return target;
  }

  private resize(): void {
    this.applySize(Math.max(1, this.container.clientWidth), Math.max(1, this.container.clientHeight));
  }

  private applySize(width: number, height: number): void {
    this.cssWidth = width;
    this.cssHeight = height;
    this.isMovingResolution = false;
    this.renderer.setSize(width, height, false);
    this.renderer.domElement.style.width = "100%";
    this.renderer.domElement.style.height = "100%";
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    const pixelRatio = this.renderer.getPixelRatio();
    //////////////////////////////CHANGES STARTED////////////////////////////
    this.reflectionPass.isResizeHeld = false;
    ///////////////////////////////CHAGNES ENDED////////////////////////////////////
    this.composer.setPixelRatio(pixelRatio);
    this.composer.setSize(width, height);
    const drawingWidth = Math.max(1, Math.floor(width * pixelRatio));
    const drawingHeight = Math.max(1, Math.floor(height * pixelRatio));
    for (const target of this.accumulationTargets) target.setSize(drawingWidth, drawingHeight);
    this.restartSamples();
  }

  private restartSamples(): void {
    this.sampleCount = 0;
  }

  /** A room, furniture, brand model or material photo was added or changed: shadows and the picture are redone. */
  private markContentChanged(): void {
    this.lastContentChangeAt = performance.now();
    this.areShadowsOutdated = true;
    //////////////////////////////CHANGES STARTED////////////////////////////
    this.areReflectorsOutdated = true;
    ///////////////////////////////CHAGNES ENDED////////////////////////////////////
    this.restartSamples();
  }

  //////////////////////////////CHANGES STARTED////////////////////////////
  /**
   * Switches between the plain picture and the picture with reflections. The picture starts again on a switch, so
   * samples with and without reflections are never averaged together.
   */
  private useReflectionPipeline(isWanted: boolean): void {
    if (isWanted === this.isReflectionPipeline) return;
    this.isReflectionPipeline = isWanted;
    this.reflectionPass.enabled = isWanted;
    this.renderPass.enabled = !isWanted;
    this.reflectionSamplesDrawn = 0;
    this.slowReflectionFrames = 0;
    this.restartSamples();
  }

  /** The visible glossy surfaces (polished floors, tiles, worktops, gloss shutters, mirrors): only these reflect. */
  private refreshReflectors(): void {
    if (!this.areReflectorsOutdated) return;
    this.areReflectorsOutdated = false;
    const reflectors: Mesh[] = [];
    this.roomsRoot.traverseVisible((child) => {
      if (child instanceof Mesh && materialsOf(child).some(isGlossyMaterial)) reflectors.push(child);
    });
    this.reflectionPass.selects = reflectors;
  }

  /**
   * Watchdog: if frames with reflections keep taking too long on this graphics card, reflections pause by themselves
   * and the plain picture is drawn, so the view never feels stuck. The switch on the bar turns them on again.
   */
  private watchReflectionSpeed(frameMilliseconds: number): void {
    if (!this.didDrawReflectionSample) return;
    this.didDrawReflectionSample = false;
    if (this.reflectionSamplesDrawn <= REFLECTION_WARM_UP_SAMPLES) return;
    this.slowReflectionFrames = frameMilliseconds > SLOW_REFLECTION_FRAME_MILLISECONDS ? this.slowReflectionFrames + 1 : 0;
    if (this.slowReflectionFrames < SLOW_REFLECTION_FRAME_LIMIT) return;
    this.areReflectionsPaused = true;
    this.useReflectionPipeline(false);
    console.warn("Realistic view: reflections paused, this graphics card draws them too slowly");
  }

  private areRigSpotsJittered = false;

  /** Moves the room's spot lights a little across their lit face (null puts them back), for soft, real shadow edges. */
  private jitterRigSpots(sampleIndex: number | null): void {
    if (sampleIndex === null) {
      if (this.areRigSpotsJittered) this.rigSpots.forEach((spot, index) => spot.position.copy(this.rigSpotPositions[index]));
      this.areRigSpotsJittered = false;
      return;
    }
    this.areRigSpotsJittered = true;
    const angle = halton(sampleIndex, 11) * Math.PI * 2;
    const radius = Math.sqrt(halton(sampleIndex, 13)) * SPOT_SOURCE_RADIUS_METRES;
    this.rigSpots.forEach((spot, index) => {
      this.rigSpotPositions[index].copy(spot.position);
      spot.position.x += Math.cos(angle) * radius;
      spot.position.z += Math.sin(angle) * radius;
    });
  }
  ///////////////////////////////CHAGNES ENDED////////////////////////////////////

  /** True while anything is still loading, and for a short moment after, so the finished picture is drawn once, complete. */
  private isLoadingContent(): boolean {
    return this.buildQueue.length > 0 || this.pendingFurnishingBuilds > 0 || performance.now() - this.lastContentChangeAt < SETTLE_MILLISECONDS;
  }

  /** One more sample: the scene with the camera moved a fraction of a pixel and the sun moved across its disc. */
  private renderSample(): void {
    const sampleIndex = this.sampleCount;
    const [previousTarget, nextTarget] = this.accumulationTargets;
    const drawing = new Vector2(previousTarget.width, previousTarget.height);
    if (sampleIndex > 0) {
      const jitterX = halton(sampleIndex, 2) - 0.5;
      const jitterY = halton(sampleIndex, 3) - 0.5;
      this.camera.setViewOffset(drawing.x, drawing.y, jitterX, jitterY, drawing.x, drawing.y);
      // A random point on the sun's disc, so shadow edges blur the way they do in real sunlight.
      const toSun = this.sunBasePosition.clone().sub(this.sun.target.position);
      const distance = toSun.length();
      const across = new Vector3(0, 1, 0).cross(toSun).normalize();
      const up = toSun.clone().cross(across).normalize();
      const angle = halton(sampleIndex, 5) * Math.PI * 2;
      const radius = Math.sqrt(halton(sampleIndex, 7)) * Math.tan(SUN_SOFTNESS_RADIANS) * distance;
      this.sun.position.copy(this.sunBasePosition).addScaledVector(across, Math.cos(angle) * radius).addScaledVector(up, Math.sin(angle) * radius);
      //////////////////////////////CHANGES STARTED////////////////////////////
      // The same for the room's own fittings in the evening and at night.
      this.jitterRigSpots(sampleIndex);
      ///////////////////////////////CHAGNES ENDED////////////////////////////////////
    } else {
      this.sun.position.copy(this.sunBasePosition);
    }
    //////////////////////////////CHANGES STARTED////////////////////////////
    // Contact-hardening shadows: while the camera is still, the moving sun and fittings make the soft edges, so the
    // shadow-map blur stays small and the shadow is sharp where an object touches the floor or the wall. While the
    // camera moves (no averaging) the earlier, softer blur hides the jagged shadow edges.
    this.sun.shadow.radius = this.isMovingResolution ? MOVING_SUN_SHADOW_RADIUS : STILL_SUN_SHADOW_RADIUS;
    for (const spot of this.rigSpots) spot.shadow.radius = this.isMovingResolution ? MOVING_SPOT_SHADOW_RADIUS : STILL_SPOT_SHADOW_RADIUS;
    if (this.isReflectionPipeline) {
      this.refreshReflectors();
      // The reflection pass reads the camera's projection only when it is resized; the sub-pixel shift and the zoom
      // change it every sample, so it is handed over here.
      const uniforms = this.reflectionPass.ssrMaterial.uniforms;
      uniforms.cameraProjectionMatrix.value.copy(this.camera.projectionMatrix);
      uniforms.cameraInverseProjectionMatrix.value.copy(this.camera.projectionMatrixInverse);
      this.reflectionSamplesDrawn += 1;
      this.didDrawReflectionSample = true;
    }
    ///////////////////////////////CHAGNES ENDED////////////////////////////////////
    // Shadow maps do not depend on the camera. They are redrawn only when the sun is moved across its disc (still
    // camera, finishing the picture), when the sun goes back after that, or when lights or furniture changed.
    // Turning the view therefore costs one scene draw instead of a scene draw plus every shadow map.
    const isSunJittered = sampleIndex > 0;
    if (isSunJittered || this.isShadowMapJittered || this.areShadowsOutdated) this.renderer.shadowMap.needsUpdate = true;
    this.isShadowMapJittered = isSunJittered;
    this.areShadowsOutdated = false;
    this.composer.render();
    this.camera.clearViewOffset();
    this.sun.position.copy(this.sunBasePosition);
    //////////////////////////////CHANGES STARTED////////////////////////////
    this.jitterRigSpots(null);
    ///////////////////////////////CHAGNES ENDED////////////////////////////////////

    this.blendMaterial.uniforms.previousSamples.value = previousTarget.texture;
    this.blendMaterial.uniforms.newSample.value = this.composer.readBuffer.texture;
    this.blendMaterial.uniforms.newSampleWeight.value = 1 / (sampleIndex + 1);
    this.renderer.setRenderTarget(nextTarget);
    this.blendQuad.render(this.renderer);
    this.renderer.setRenderTarget(null);
    this.accumulationTargets = [nextTarget, previousTarget];
    this.sampleCount = sampleIndex + 1;
  }

  /** Tone maps the averaged picture onto the canvas. */
  private presentToScreen(): void {
    this.outputPass.renderToScreen = true;
    this.outputPass.render(this.renderer, this.accumulationTargets[1], this.accumulationTargets[0], 0, false);
  }

  private reportProgress(): void {
    const isBuilding = this.isLoadingContent();
    const samples = isBuilding ? 0 : Math.min(this.sampleCount, TARGET_SAMPLES);
    // Report every few samples only: React re-renders on each report.
    const reportedSamples = samples === TARGET_SAMPLES ? samples : samples - (samples % 4);
    //////////////////////////////CHANGES STARTED////////////////////////////
    // if (reportedSamples === this.lastReportedSamples && isBuilding === this.lastReportedBuilding && this.isContextLost === this.lastReportedContextLost) return;
    if (reportedSamples === this.lastReportedSamples && isBuilding === this.lastReportedBuilding && this.isContextLost === this.lastReportedContextLost && this.areReflectionsPaused === this.lastReportedReflectionsPaused) return;
    this.lastReportedReflectionsPaused = this.areReflectionsPaused;
    ///////////////////////////////CHAGNES ENDED////////////////////////////////////
    this.lastReportedSamples = reportedSamples;
    this.lastReportedBuilding = isBuilding;
    this.lastReportedContextLost = this.isContextLost;
    //////////////////////////////CHANGES STARTED////////////////////////////
    // this.onProgress({ samples: reportedSamples, targetSamples: TARGET_SAMPLES, isBuilding, isContextLost: this.isContextLost });
    this.onProgress({ samples: reportedSamples, targetSamples: TARGET_SAMPLES, isBuilding, isContextLost: this.isContextLost, areReflectionsPaused: this.areReflectionsPaused });
    ///////////////////////////////CHAGNES ENDED////////////////////////////////////
  }


  /** True when the camera moved or zoomed since the last sample (float noise below the epsilon is ignored). */
  private hasCameraMoved(): boolean {
    this.camera.updateMatrixWorld();
    const current = this.camera.matrixWorld.elements;
    const previous = this.lastCameraMatrix.elements;
    let hasMoved = Math.abs(this.camera.fov - this.lastFieldOfView) > CAMERA_MOVE_EPSILON;
    for (let index = 0; index < 16 && !hasMoved; index += 1) hasMoved = Math.abs(current[index] - previous[index]) > CAMERA_MOVE_EPSILON;
    if (hasMoved) {
      this.lastCameraMatrix.copy(this.camera.matrixWorld);
      this.lastFieldOfView = this.camera.fov;
    }
    return hasMoved;
  }

  /**
   * Dynamic resolution, as in game engines: half resolution for the scene and its effects while the view turns
   * (a quarter of the pixels to draw), full resolution again the moment it stops, before the finished picture.
   */
  private setMovingResolution(isMoving: boolean): void {
    if (isMoving === this.isMovingResolution) return;
    this.isMovingResolution = isMoving;
    //////////////////////////////CHANGES STARTED////////////////////////////
    // Reflections are not drawn while moving, so their buffers keep their full size (no reallocating, no recompiling).
    this.reflectionPass.isResizeHeld = isMoving;
    ///////////////////////////////CHAGNES ENDED////////////////////////////////////
    this.composer.setPixelRatio(this.renderer.getPixelRatio() * (isMoving ? MOVING_RESOLUTION_SCALE : 1));
    this.composer.setSize(this.cssWidth, this.cssHeight);
  }

  private readonly renderFrame = (time: number): void => {
    if (this.isContextLost) return;
    const seconds = this.lastFrameTime ? (time - this.lastFrameTime) / 1000 : 0;
    this.lastFrameTime = time;
    //////////////////////////////CHANGES STARTED////////////////////////////
    this.watchReflectionSpeed(seconds * 1000);
    ///////////////////////////////CHAGNES ENDED////////////////////////////////////
    if (this.buildQueuedRooms()) this.markContentChanged();
    this.walk(seconds);
    this.controls.update();
    // The picture starts again only when the camera really moved: compared pose to pose, not on control events.
    const hasMoved = this.hasCameraMoved();
    if (hasMoved) this.restartSamples();
    this.setMovingResolution(hasMoved || this.isLoadingContent());
    //////////////////////////////CHANGES STARTED////////////////////////////
    // Reflections only once the camera has been still for a moment and everything has loaded: dragging, walking,
    // zooming and loading never draw them, so moving the view is exactly as light as before.
    if (hasMoved) this.lastCameraMoveAt = time;
    const isSettled = time - this.lastCameraMoveAt >= REFLECTION_SETTLE_MILLISECONDS;
    this.useReflectionPipeline(this.isReflectionsOn && !this.areReflectionsPaused && !this.isMovingResolution && isSettled && !this.isLoadingContent());
    ///////////////////////////////CHAGNES ENDED////////////////////////////////////

    if (this.isLoadingContent()) {
      // Still loading: a plain preview a few times a second, so the GPU is free for loading and the progress does
      // not jump back and forth. The finished picture starts once everything is in, so it is drawn only once.
      if (time - this.lastPreviewAt >= LOADING_PREVIEW_INTERVAL_MILLISECONDS || this.sampleCount === 0) {
        this.restartSamples();
        this.renderSample();
        this.presentToScreen();
        this.lastPreviewAt = time;
      }
      this.reportProgress();
      return;
    }

    if (this.sampleCount < TARGET_SAMPLES) {
      this.renderSample();
      this.presentToScreen();
    }
    this.reportProgress();
  };


  /* ---------------------------------------------------------------- */
  /* Input                                                             */
  /* ---------------------------------------------------------------- */

  /** The graphics card dropped the context (out of memory, driver reset): stop drawing and tell the user, instead of hanging. */
  private readonly handleContextLost = (lostEvent: Event): void => {
    lostEvent.preventDefault();
    this.isContextLost = true;
    this.reportProgress();
  };

  private readonly handleContextRestored = (): void => {
    this.isContextLost = false;
    this.markContentChanged();
    this.reportProgress();
  };


  private readonly handleWheel = (wheelEvent: WheelEvent): void => {
    if (!this.focusedRoom()) return;
    wheelEvent.preventDefault();
    this.camera.fov = Math.max(MINIMUM_FIELD_OF_VIEW, Math.min(MAXIMUM_FIELD_OF_VIEW, this.camera.fov + wheelEvent.deltaY * 0.03));
    this.camera.updateProjectionMatrix();
    this.restartSamples();
  };

  private readonly handlePointerDown = (): void => {
    this.renderer.domElement.focus({ preventScroll: true });
  };

  private readonly handleKeyDown = (keyEvent: KeyboardEvent): void => {
    const key = keyEvent.key.toLowerCase();
    if (!["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)) return;
    keyEvent.preventDefault();
    this.pressedKeys.add(key);
  };

  private readonly handleKeyUp = (keyEvent: KeyboardEvent): void => {
    this.pressedKeys.delete(keyEvent.key.toLowerCase());
  };

  private readonly handleBlur = (): void => {
    this.pressedKeys.clear();
  };
}
