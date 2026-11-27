
//  md sir version

import {
  ACESFilmicToneMapping, Box3, BoxGeometry, BufferGeometry, Color,
  DirectionalLight, EdgesGeometry, Float32BufferAttribute, Group, HemisphereLight,
  LineSegments, Mesh, MeshStandardMaterial, OrthographicCamera, PCFShadowMap, PerspectiveCamera,
  Plane, PlaneGeometry, PMREMGenerator, PointLight, Raycaster,
  Scene, SRGBColorSpace, Vector2, Vector3, WebGLRenderer,
} from "three";
import type { LineBasicMaterial as LineBasicMaterialType, Object3D, Texture } from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { EditorRoom } from "../editor/editorModel";
import { boxOfShape, findConflicts, snapAlongWall, snapOnFloor } from "../editor/furnitureLayout";
import type { FurnishingReference, LayoutBox, PlacedShape } from "../editor/furnitureLayout";
import type { ObjectPlacement } from "../types/studio.types";
import { ProductModelCache } from "./decorBuilder";
import { buildFixtures } from "./fixtureBuilder";
import type { BuiltFixtures } from "./fixtureBuilder";
import { capturePanoramaImage } from "./panoramaCapture";
import { RoomLightRig } from "./roomLightRig";
import { applyPlacement, buildFurnishings } from "./furnishingLayer";
import type { BuiltFurnishings } from "./furnishingLayer";
import type { EditorSelection, ViewMode } from "../hooks/useStudioEditor";
import { MaterialLibrary } from "./finishMaterials";
import { clearTextureNoiseCache } from "./proceduralTextures";
import { buildRoom } from "./roomBuilder";
import type { BuiltRoom, PickTarget } from "./roomBuilder";
import { GeometryCollector, METRES_PER_MILLIMETRE, wallFrameFor } from "./wallGeometry";

export interface StudioSceneState {
  rooms: EditorRoom[];
  focusedRoomKey: string | null;
  viewMode: ViewMode;
  selection: EditorSelection;
  /** Furniture and decor that clash with something; outlined in red. */
  conflictKeys: string[];
  /** How many fittings may cast shadows (the studio's viewer setting). */
  shadowCastingLightLimit: number;
  /** False in the read-only share viewer: furniture cannot be dragged. */
  allowsDragging: boolean;
}

export interface StudioSceneCallbacks {
  onPick: (pickTarget: PickTarget | null) => void;
  /** A drag ended where the item fits. */
  onFurnishingMoved: (roomKey: string, reference: FurnishingReference, placement: ObjectPlacement) => void;
  /** A drag ended where the item would clash; it went back to where it was. */
  onFurnishingMoveRefused: (message: string) => void;
}

/** One room: a container (placed on the floor plan) holding its shell (walls, floor, ceiling) and its furnishings. */
interface RoomEntry {
  room: EditorRoom;
  container: Group;
  shell: BuiltRoom | null;
  buildToken?: number
  shellSignature: string;
  furnishings: BuiltFurnishings | null;
  furnishingSignature: string;
  fixtures: BuiltFixtures | null;
  fixturesSignature: string;
}

interface DragState {
  roomKey: string;
  reference: FurnishingReference;
  typeKey: string;
  pivot: Group;
  originalShape: PlacedShape;
  shape: PlacedShape;
  plane: Plane;
  grabOffsetX: number;
  grabOffsetZ: number;
  grabOffsetAlong: number;
  isValid: boolean;
  message: string;
  hasMoved: boolean;
  startPointer: Vector2;
  outline: LineSegments | null;
}

const furnitureCandidateShape = (drag: DragState) => ({ ...furnitureCandidateFields(drag), kind: "furniture" as const });
const decorCandidateShape = (drag: DragState) => ({ ...furnitureCandidateFields(drag), kind: "decor" as const });
const furnitureCandidateFields = (drag: DragState) => ({ ...drag.originalShape, clientKey: drag.reference.clientKey, typeKey: drag.typeKey });

/** Shell = everything but furnishings; furnishings = units, decor and the room's furniture finishes. */
const shellSignatureOf = (room: EditorRoom): string => JSON.stringify({ ...room, furniture: null, decorItems: null, furnitureMaterials: null, name: null, lights: null, electricalPoints: null, lightingMode: null });
// const furnishingSignatureOf = (room: EditorRoom): string => JSON.stringify([room.furniture, room.decorItems, room.furnitureMaterials, room.roomKind, room.width, room.depth]);
// const furnishingSignatureOf = (room: EditorRoom) =>
//   JSON.stringify({
//     furniture: room.furniture.map((f) => [f.clientKey, f.width, f.height, f.depth, f.shelfCount, f.drawerCount, f.shutterType, f.materialOverrides ?? null]),
//     decor: room.decorItems.map((d) => d.clientKey),
//     materials: room.furnitureMaterials,
//   });

//////////////////////////////CHANGES STARTED////////////////////////////
// Every field the 3D unit builder reads must be in this signature, otherwise that change is not redrawn until some
// other unit changes. designVariant was missing, so a variation that keeps the same shutter type / shelf / drawer
// counts (e.g. wardrobe hinged → sliding) did not rebuild on its own. Placement stays out on purpose: dragging
// moves the unit's pivot directly, without a rebuild.
const furnishingSignatureOf = (room: EditorRoom) =>
  JSON.stringify({
    furniture: room.furniture.map((f) => [
      f.clientKey,
      f.furnitureType,
      f.designVariant ?? null,
      f.width,
      f.height,
      f.depth,
      f.heightFromFloor,
      f.headboardHeight,
      f.shelfCount,
      f.drawerCount,
      f.shutterType,
      f.hasHangingRod,
      f.hasHydraulicLift,
      f.hasUpholsteredHeadboard,
      f.shutterFinishOverride ?? null,
      f.accessories,
      f.materialOverrides ?? null,
    ]),
    decor: room.decorItems.map((d) => d.clientKey),
    materials: room.furnitureMaterials,
  });
///////////////////////////////CHAGNES ENDED////////////////////////////////////
/** Fixtures = light fittings and electrical plates; the lighting mode changes lights only, never geometry. */
const fixturesSignatureOf = (room: EditorRoom): string => JSON.stringify([room.lights, room.electricalPoints, room.width, room.depth, room.wallHeight, room.ceiling.ceilingType, room.ceiling.levelFromFloor]);

/** Sun, sky and environment for each lighting mode, for the 3D view and for standing in the room. */
const MODE_LOOKS = {
  day: { sun: [2.1, 0.3], sky: [0.5, 0.25], environment: [0.45, 0.32], exposure: [0.92, 0.85], glow: 0, background: "#E8EBF1" },
  lightsOn: { sun: [0.55, 0.06], sky: [0.16, 0.06], environment: [0.16, 0.09], exposure: [0.98, 0.95], glow: 1, background: "#C9CFDA" },
  night: { sun: [0, 0], sky: [0.035, 0.02], environment: [0.035, 0.025], exposure: [1.05, 1.05], glow: 1.15, background: "#121A2B" },
} as const;

const EYE_HEIGHT = 1.45;
const CLICK_TOLERANCE_PIXELS = 6;
const PANORAMA_RESUME_DELAY_MILLISECONDS = 3500;
const MINIMUM_FIELD_OF_VIEW = 30;
const MAXIMUM_FIELD_OF_VIEW = 95;
/** Time each frame may spend building rooms, so the page never freezes while a large floor loads. */
const BUILD_BUDGET_MILLISECONDS = 28;

const isShownOnScreen = (object: Object3D): boolean => {
  let current: Object3D | null = object;
  while (current) {
    if (!current.visible) return false;
    current = current.parent;
  }
  return true;
};

/**
 * The studio's Three.js world, kept outside React: React calls `update()` with the editing state and the scene
 * rebuilds only the rooms that changed. Call `dispose()` on unmount; it frees every GPU resource it created.
 */
export class StudioScene {
  private readonly container: HTMLElement;
  private readonly callbacks: StudioSceneCallbacks;
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly perspectiveCamera = new PerspectiveCamera(45, 1, 0.05, 400);
  private readonly orthographicCamera = new OrthographicCamera(-10, 10, 10, -10, 0.1, 400);
  private camera: PerspectiveCamera | OrthographicCamera = this.perspectiveCamera;
  private controls: OrbitControls;
  private readonly library: MaterialLibrary;
  private readonly pmremGenerator: PMREMGenerator;
  private readonly environmentTexture: Texture;
  private readonly sun = new DirectionalLight("#FFF3E2", 2.4);
  private readonly sky = new HemisphereLight("#FFFFFF", "#CFC8BD", 0.55);
  private readonly roomLight = new PointLight("#FFF1DE", 0, 0, 2);
  private readonly ground: Mesh<PlaneGeometry, MeshStandardMaterial>;
  private readonly roomsRoot = new Group();
  private readonly roomEntries = new Map<string, RoomEntry>();
  /** Rooms waiting to be (re)built, focused room first; built a few per frame. */
  private buildQueue: EditorRoom[] = [];
  private readonly productModels = new ProductModelCache();
  private readonly lightRig: RoomLightRig;
  private drag: DragState | null = null;
  private readonly raycaster = new Raycaster();
  private readonly resizeObserver: ResizeObserver;
  private selectionOverlay: Group | null = null;
    private state: StudioSceneState = { rooms: [], focusedRoomKey: null, viewMode: "orbit", selection: null, conflictKeys: [], shadowCastingLightLimit: 4, allowsDragging: true };
  private labelsVisible = true;
  private framedFor = "";
  private renderRequested = true;
  private pointerDownAt: Vector2 | null = null;
  private readonly touchPoints = new Map<number, Vector2>();
  private pinchStartDistance = 0;
  private pinchStartFieldOfView = 0;
  private panoramaResumeTimer = 0;
  private isDisposed = false;

  constructor(container: HTMLElement, callbacks: StudioSceneCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.renderer = new WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.92;
    this.renderer.shadowMap.enabled = true;
    // three.js r183 folded PCFSoftShadowMap into PCFShadowMap: soft edges now come from `shadow.radius`.
    this.renderer.shadowMap.type = PCFShadowMap;
    this.renderer.domElement.style.display = "block";
    this.renderer.domElement.style.touchAction = "none";
    container.appendChild(this.renderer.domElement);

    this.library = new MaterialLibrary(this.renderer.capabilities.getMaxAnisotropy(), () => {
      this.renderRequested = true;
    });
    this.pmremGenerator = new PMREMGenerator(this.renderer);
    const roomEnvironment = new RoomEnvironment();
    this.environmentTexture = this.pmremGenerator.fromScene(roomEnvironment, 0.04).texture;
    roomEnvironment.traverse((child) => {
      if (child instanceof Mesh) {
        child.geometry.dispose();
        const materials = Array.isArray(child.material) ? child.material : [child.material];
        for (const material of materials) material.dispose();
      }
    });
    this.scene.environment = this.environmentTexture;
    this.scene.environmentIntensity = 0.45;
    this.scene.background = new Color("#E8EBF1");

    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.025;
    this.sun.shadow.radius = 3;
    this.roomLight.castShadow = true;
    this.roomLight.shadow.mapSize.set(1024, 1024);
    this.roomLight.shadow.bias = -0.002;
    this.roomLight.shadow.radius = 5;
    this.scene.add(this.sky, this.sun, this.sun.target, this.roomLight, this.roomsRoot);
    this.lightRig = new RoomLightRig(this.scene);

    this.ground = new Mesh(new PlaneGeometry(400, 400), new MeshStandardMaterial({ color: "#D6DAE1", roughness: 1 }));
    this.ground.rotation.x = -Math.PI / 2;
    this.ground.position.y = -0.003;
    this.ground.receiveShadow = true;
    this.scene.add(this.ground);

    this.controls = this.createControls(this.perspectiveCamera);
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(container);
    this.resize();

    const canvas = this.renderer.domElement;
    // Capture phase: a press on furniture must be seen before the camera controls start turning the view.
    canvas.addEventListener("pointerdown", this.handlePointerDown, { capture: true });
    canvas.addEventListener("pointerup", this.handlePointerUp);
    canvas.addEventListener("pointermove", this.handlePointerMove);
    canvas.addEventListener("pointercancel", this.handlePointerCancel);
    canvas.addEventListener("wheel", this.handleWheel, { passive: false });
    this.renderer.setAnimationLoop(this.renderFrame);
  }

  /* ---------------------------------------------------------------- */
  /* Public API                                                        */
  /* ---------------------------------------------------------------- */

  update(nextState: StudioSceneState): void {
    if (this.isDisposed) return;
    this.state = nextState;
    this.syncRooms();
    this.layoutRooms();
    const framingKey = `${nextState.focusedRoomKey ?? "floor"}|${nextState.viewMode}|${nextState.rooms.length}`;
    if (framingKey !== this.framedFor) {
      this.framedFor = framingKey;
      this.applyViewMode();
    }
    this.updateSelectionOverlay();
    this.renderRequested = true;
  }

  /**
   * A 360° photo (equirectangular, 2:1) from where the camera stands, or from the middle of the open room in the
   * 3D and plan views. All walls and the ceiling are shown while it is taken. Returns a JPEG with the 360° tags
   * (GPano XMP), so WhatsApp-shared files open as 360° in Google Photos and Facebook.
   */
  async capturePanorama(outputWidth = 4096): Promise<Blob> {
    const focused = this.state.focusedRoomKey ? this.roomEntries.get(this.state.focusedRoomKey) : undefined;
    if (!focused) throw new Error("Open a room first, then take the 360° photo.");
    const isStanding = this.state.viewMode === "eyeLevel" || this.state.viewMode === "panorama";
    const position = isStanding ? this.perspectiveCamera.position.clone() : this.findStandingSpot(focused).position;
    // Show every wall and the ceiling, as when standing in the room.
    for (const wall of focused.shell?.walls ?? []) {
      wall.fullGroup.visible = true;
      wall.stubGroup.visible = false;
    }
    if (focused.shell) focused.shell.ceilingGroup.visible = true;
    for (const item of focused.furnishings?.items.values() ?? []) item.pivot.visible = true;
    for (const fixture of focused.fixtures?.items.values() ?? []) fixture.pivot.visible = true;
    this.clearSelectionOverlay();
    const blob = await capturePanoramaImage(this.renderer, this.scene, position, outputWidth, this.renderer.toneMappingExposure);
    this.layoutRooms();
    this.updateCutaway();
    this.updateSelectionOverlay();
    this.renderRequested = true;
    return blob;
  }

  /** Re-frames the camera on what is showing (the "fit" button). */
  frameView(): void {
    this.applyViewMode();
    this.renderRequested = true;
  }

   /** Shows or hides the room/furniture name+size labels in plan view, independent of which room is open. */
  setLabelsVisible(visible: boolean): void {
    this.labelsVisible = visible;
    this.layoutRooms();
    this.renderRequested = true;
  }

  dispose(): void {
    if (this.isDisposed) return;
    this.isDisposed = true;
    window.clearTimeout(this.panoramaResumeTimer);
    this.renderer.setAnimationLoop(null);
    const canvas = this.renderer.domElement;
    canvas.removeEventListener("pointerdown", this.handlePointerDown, { capture: true });
    canvas.removeEventListener("pointerup", this.handlePointerUp);
    canvas.removeEventListener("pointermove", this.handlePointerMove);
    canvas.removeEventListener("pointercancel", this.handlePointerCancel);
    canvas.removeEventListener("wheel", this.handleWheel);
    this.resizeObserver.disconnect();
    this.controls.dispose();
    this.clearSelectionOverlay();
    for (const entry of this.roomEntries.values()) {
      entry.shell?.dispose();
      entry.furnishings?.dispose();
      entry.fixtures?.dispose();
    }
    this.roomEntries.clear();
    this.lightRig.dispose();
    this.productModels.dispose();
    this.ground.geometry.dispose();
    this.ground.material.dispose();
    this.sun.shadow.map?.dispose();
    this.roomLight.shadow.map?.dispose();
    this.library.dispose();
    clearTextureNoiseCache();
    this.environmentTexture.dispose();
    this.pmremGenerator.dispose();
    this.renderer.renderLists.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    canvas.remove();
  }

  /* ---------------------------------------------------------------- */
  /* Rooms                                                             */
  /* ---------------------------------------------------------------- */

  /** Removes deleted rooms now and queues rooms whose shell or furnishings changed. */
  private syncRooms(): void {
    const wantedKeys = new Set(this.state.rooms.map((room) => room.clientKey));
    for (const [roomKey, entry] of this.roomEntries) {
      if (wantedKeys.has(roomKey)) continue;
      this.roomsRoot.remove(entry.container);
      entry.shell?.dispose();
      entry.furnishings?.dispose();
      entry.fixtures?.dispose();
      this.roomEntries.delete(roomKey);
    }
    const changedRooms = this.state.rooms.filter((room) => {
      const existing = this.roomEntries.get(room.clientKey);
      if (existing && existing.shellSignature === shellSignatureOf(room) && existing.furnishingSignature === furnishingSignatureOf(room) && existing.fixturesSignature === fixturesSignatureOf(room)) {
        existing.room = room;
        return false;
      }
      return true;
    });
    const focusedKey = this.state.focusedRoomKey;
    this.buildQueue = changedRooms.sort((first, second) => Number(second.clientKey === focusedKey) - Number(first.clientKey === focusedKey));
  }

  /** Builds queued rooms within the frame budget, rebuilding only the layer that changed. Returns true when something was built. */
  private buildQueuedRooms(): boolean {
    if (this.buildQueue.length === 0) return false;
    const started = performance.now();
    let hasBuilt = false;
    while (this.buildQueue.length > 0 && (performance.now() - started < BUILD_BUDGET_MILLISECONDS || !hasBuilt)) {
      const room = this.buildQueue.shift();
      if (!room) break;
      let entry = this.roomEntries.get(room.clientKey);
      if (!entry) {
        entry = { room, container: new Group(), shell: null, shellSignature: "", furnishings: null, furnishingSignature: "", fixtures: null, fixturesSignature: "" };
        this.roomsRoot.add(entry.container);
        this.roomEntries.set(room.clientKey, entry);
      }
      entry.room = room;
      const shellSignature = shellSignatureOf(room);
      if (entry.shellSignature !== shellSignature) {
        if (entry.shell) {
          entry.container.remove(entry.shell.group);
          entry.shell.dispose();
        }
        entry.shell = buildRoom(room, this.library);
        entry.container.add(entry.shell.group);
        entry.shellSignature = shellSignature;
      }
      const furnishingSignature = furnishingSignatureOf(room);
      if (entry.furnishingSignature !== furnishingSignature) {
        if (entry.furnishings) {
          entry.container.remove(entry.furnishings.group);
          entry.furnishings.dispose();
        }
        // entry.furnishings = buildFurnishings(room, this.library, this.productModels, () => {
        //   this.renderRequested = true;
        // });
        // entry.container.add(entry.furnishings.group);
        // Handle the async buildFurnishings with .then()

        // buildFurnishings(room, this.library, this.productModels, () => {
        //   this.renderRequested = true;
        // }).then((furnishings) => {
        //   if (entry.furnishings) {
        //     entry.container.remove(entry.furnishings.group);
        //     entry.furnishings.dispose();
        //   }
        //   entry.furnishings = furnishings;
        //   entry.container.add(entry.furnishings.group);
        //   this.renderRequested = true;
        // });



        const token = (entry.buildToken = (entry.buildToken ?? 0) + 1);
        buildFurnishings(room, this.library, this.productModels, () => {
          this.renderRequested = true;
        }).then((furnishings) => {
          if (token !== entry.buildToken) {
            furnishings.dispose(); // a newer build has started, so this one is stale
            return;
          }
          if (entry.furnishings) {
            entry.container.remove(entry.furnishings.group);
            entry.furnishings.dispose();
          }
          entry.furnishings = furnishings;
          entry.container.add(entry.furnishings.group);
          this.renderRequested = true;
        });
        entry.furnishingSignature = furnishingSignature;
      }
      const fixturesSignature = fixturesSignatureOf(room);
      if (entry.fixturesSignature !== fixturesSignature) {
        if (entry.fixtures) {
          entry.container.remove(entry.fixtures.group);
          entry.fixtures.dispose();
        }
        entry.fixtures = buildFixtures(room, this.library);
        entry.container.add(entry.fixtures.group);
        entry.fixturesSignature = fixturesSignature;
      }
      hasBuilt = true;
    }
    this.layoutRooms();
    this.updateSelectionOverlay();
    return hasBuilt;
  }

  /** Whole floor: every room at its place on the plan. Focused: only that room, at the origin. */
  // private layoutRooms(): void {
  //   const { focusedRoomKey, viewMode } = this.state;
  //   const showsCeilings = viewMode === "eyeLevel" || viewMode === "panorama";
  //   for (const [roomKey, entry] of this.roomEntries) {
  //     const isShown = focusedRoomKey === null || roomKey === focusedRoomKey;
  //     entry.container.visible = isShown;
  //     if (entry.shell) entry.shell.ceilingGroup.visible = showsCeilings;
  //     if (focusedRoomKey === null) entry.container.position.set(entry.room.floorPlanPositionX * METRES_PER_MILLIMETRE, 0, entry.room.floorPlanPositionY * METRES_PER_MILLIMETRE);
  //     else entry.container.position.set(0, 0, 0);
  //   }
  //   this.updateLights();
  // }

   private layoutRooms(): void {
    const { focusedRoomKey, viewMode } = this.state;
    const showsCeilings = viewMode === "eyeLevel" || viewMode === "panorama";
    // const showsPlanLabels = viewMode === "plan";
        const showsPlanLabels = viewMode === "plan" && this.labelsVisible;

    // Furniture names/sizes clutter the whole-floor plan; show them only once a single room is open.
    const showsFurnitureLabels = showsPlanLabels && focusedRoomKey !== null;
    for (const [roomKey, entry] of this.roomEntries) {
      const isShown = focusedRoomKey === null || roomKey === focusedRoomKey;
      entry.container.visible = isShown;
      if (entry.shell) {
        entry.shell.ceilingGroup.visible = showsCeilings;
        entry.shell.planLabel.visible = showsPlanLabels;
      }
      for (const furnishing of entry.furnishings?.items.values() ?? []) furnishing.planLabel.visible = showsFurnitureLabels;
      if (focusedRoomKey === null) entry.container.position.set(entry.room.floorPlanPositionX * METRES_PER_MILLIMETRE, 0, entry.room.floorPlanPositionY * METRES_PER_MILLIMETRE);
      else entry.container.position.set(0, 0, 0);
    }
    this.updateLights();
  }

  /** Bounds of what is showing, from the room data (so framing does not wait for rooms to be built). */
  private visibleBounds(): Box3 {
    const bounds = new Box3();
    const { focusedRoomKey } = this.state;
    for (const room of this.state.rooms) {
      if (focusedRoomKey !== null && room.clientKey !== focusedRoomKey) continue;
      const originX = focusedRoomKey === null ? room.floorPlanPositionX * METRES_PER_MILLIMETRE : 0;
      const originZ = focusedRoomKey === null ? room.floorPlanPositionY * METRES_PER_MILLIMETRE : 0;
      bounds.expandByPoint(new Vector3(originX, 0, originZ));
      bounds.expandByPoint(new Vector3(originX + room.width * METRES_PER_MILLIMETRE, room.wallHeight * METRES_PER_MILLIMETRE, originZ + room.depth * METRES_PER_MILLIMETRE));
    }
    if (bounds.isEmpty()) bounds.set(new Vector3(-2, 0, -2), new Vector3(2, 3, 2));
    return bounds;
  }

  /** Sun shadow box fitted to what is showing; an interior light in the focused room for standing views. */
  private updateLights(): void {
    const bounds = this.visibleBounds();
    const centre = bounds.getCenter(new Vector3());
    const size = bounds.getSize(new Vector3());
    const largestSide = Math.max(size.x, size.z, 3);
    const isStandingView = this.state.viewMode === "eyeLevel" || this.state.viewMode === "panorama";
    this.sun.position.copy(centre).add(new Vector3(-0.55, 1.35, 0.75).multiplyScalar(largestSide * 1.6));
    this.sun.target.position.copy(centre);
    const shadowCamera = this.sun.shadow.camera;
    const halfExtent = largestSide * 0.85;
    shadowCamera.left = -halfExtent;
    shadowCamera.right = halfExtent;
    shadowCamera.top = halfExtent;
    shadowCamera.bottom = -halfExtent;
    shadowCamera.near = 0.1;
    shadowCamera.far = largestSide * 5;
    shadowCamera.updateProjectionMatrix();
    const focused = this.state.focusedRoomKey ? this.roomEntries.get(this.state.focusedRoomKey) : undefined;
    // The whole floor is always shown by day; a room shows its own lighting mode.
    const mode = focused ? focused.room.lightingMode : "day";
    const look = MODE_LOOKS[mode];
    const viewIndex = isStandingView ? 1 : 0;
    this.sun.intensity = look.sun[viewIndex];
    this.sun.castShadow = look.sun[viewIndex] > 0;
    this.sky.intensity = look.sky[viewIndex];
    this.scene.environmentIntensity = look.environment[viewIndex];
    this.renderer.toneMappingExposure = look.exposure[viewIndex];
    if (this.scene.background instanceof Color) this.scene.background.set(look.background);
    this.library.setGlowLevel(look.glow);
    this.lightRig.apply(focused && mode !== "day" ? focused.room : null, this.state.shadowCastingLightLimit);

    if (focused && mode === "day") {
      // By day, a soft lamp under the ceiling stands in for light bouncing round the room when standing inside.
      const widthInMetres = focused.room.width * METRES_PER_MILLIMETRE;
      const depthInMetres = focused.room.depth * METRES_PER_MILLIMETRE;
      const floorArea = widthInMetres * depthInMetres;
      this.roomLight.position.set(widthInMetres / 2, focused.room.wallHeight * METRES_PER_MILLIMETRE - 0.25, depthInMetres / 2);
      this.roomLight.intensity = isStandingView ? Math.max(70, Math.min(220, 8 * floorArea)) * 1.3 : 0;
      this.roomLight.castShadow = isStandingView;
    } else {
      this.roomLight.intensity = 0;
      this.roomLight.castShadow = false;
    }
  }

  /* ---------------------------------------------------------------- */
  /* Cameras and views                                                 */
  /* ---------------------------------------------------------------- */

  private createControls(camera: PerspectiveCamera | OrthographicCamera): OrbitControls {
    const controls = new OrbitControls(camera, this.renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.09;
    controls.addEventListener("start", this.handleControlsStart);
    controls.addEventListener("end", this.handleControlsEnd);
    // Scroll zoom: OrbitControls moves the camera inside its own wheel handler, so the next controls.update()
    // in renderFrame finds nothing left to do and no frame was drawn until the mouse moved (zoom "stuck", then jumped).
    // Every camera change from the controls now asks for a frame.
    controls.addEventListener("change", this.handleControlsChange);
    return controls;
  }

  private switchCamera(camera: PerspectiveCamera | OrthographicCamera): void {
    if (this.camera === camera) return;
    this.controls.removeEventListener("start", this.handleControlsStart);
    this.controls.removeEventListener("end", this.handleControlsEnd);
    this.controls.removeEventListener("change", this.handleControlsChange);
    this.controls.dispose();
    this.camera = camera;
    this.controls = this.createControls(camera);
  }

  private applyViewMode(): void {
    const bounds = this.visibleBounds();
    const centre = bounds.getCenter(new Vector3());
    const size = bounds.getSize(new Vector3());
    window.clearTimeout(this.panoramaResumeTimer);
    switch (this.state.viewMode) {
      case "plan": {
        this.switchCamera(this.orthographicCamera);
        this.orthographicCamera.position.set(centre.x, 60, centre.z);
        this.orthographicCamera.up.set(0, 0, -1);
        this.orthographicCamera.zoom = 1;
        this.orthographicCamera.lookAt(centre.x, 0, centre.z);
        this.controls.target.set(centre.x, 0, centre.z);
        this.controls.enableRotate = false;
        this.controls.enableZoom = true;
        this.controls.enablePan = true;
        this.controls.screenSpacePanning = true;
        this.controls.minZoom = 0.4;
        this.controls.maxZoom = 6;
        this.controls.autoRotate = false;
        this.fitOrthographic(size);
        break;
      }
      case "eyeLevel":
      case "panorama": {
        this.switchCamera(this.perspectiveCamera);
        const focused = this.state.focusedRoomKey ? this.roomEntries.get(this.state.focusedRoomKey) : undefined;
        const standingSpot = focused ? this.findStandingSpot(focused) : { position: new Vector3(centre.x, EYE_HEIGHT, centre.z), lookAt: new Vector3(centre.x, EYE_HEIGHT, centre.z - 1) };
        this.perspectiveCamera.up.set(0, 1, 0);
        const smallestSide = focused ? Math.min(focused.room.width, focused.room.depth) : 3000;
        this.perspectiveCamera.fov = smallestSide < 2500 ? 88 : 72;
        this.perspectiveCamera.position.copy(standingSpot.position);
        const lookDirection = standingSpot.lookAt.clone().sub(standingSpot.position).normalize();
        this.controls.target.copy(standingSpot.position).addScaledVector(lookDirection, 0.01);
        this.controls.enableRotate = true;
        this.controls.enableZoom = false;
        this.controls.enablePan = false;
        // Each mode sets its own distance limits: the 3D view's minimum would push a standing camera through the wall.
        this.controls.minDistance = 0;
        this.controls.maxDistance = 0.05;
        this.controls.rotateSpeed = -0.35;
        this.controls.minPolarAngle = Math.PI * 0.18;
        this.controls.maxPolarAngle = Math.PI * 0.82;
        this.controls.autoRotate = this.state.viewMode === "panorama";
        this.controls.autoRotateSpeed = -0.6;
        break;
      }
      default: {
        this.switchCamera(this.perspectiveCamera);
        this.perspectiveCamera.up.set(0, 1, 0);
        this.perspectiveCamera.fov = 45;
        const largestSide = Math.max(size.x, size.z, 2.5);
        const distance = (largestSide / 2 / Math.tan(((this.perspectiveCamera.fov / 2) * Math.PI) / 180)) * 1.35;
        this.perspectiveCamera.position.copy(centre).add(new Vector3(0.55, 0.95, 0.85).normalize().multiplyScalar(distance));
        this.controls.target.copy(centre).setY(Math.min(1, size.y / 3));
        this.controls.enableRotate = true;
        this.controls.enableZoom = true;
        this.controls.enablePan = true;
        this.controls.rotateSpeed = 0.7;
        this.controls.minPolarAngle = 0.05;
        this.controls.maxPolarAngle = Math.PI * 0.49;
        this.controls.minDistance = 1.5;
        this.controls.maxDistance = distance * 3;
        this.controls.autoRotate = false;
      }
    }
    this.perspectiveCamera.updateProjectionMatrix();
    this.controls.update();
    this.updateLights();
    this.updateCutaway();
  }

  // private fitOrthographic(size: Vector3): void {
  //   const aspect = this.container.clientWidth / Math.max(1, this.container.clientHeight);
  //   const halfHeight = Math.max(size.z / 2, size.x / 2 / aspect, 1.5) * 1.15;

  private fitOrthographic(size: Vector3): void {
    const aspect = this.container.clientWidth / Math.max(1, this.container.clientHeight);
    const halfHeight = Math.max(size.z / 2, size.x / 2 / aspect, 1.5) * 1.03;
    this.orthographicCamera.left = -halfHeight * aspect;
    this.orthographicCamera.right = halfHeight * aspect;
    this.orthographicCamera.top = halfHeight;
    this.orthographicCamera.bottom = -halfHeight;
    this.orthographicCamera.updateProjectionMatrix();
  }

  /** A clear spot near the middle of the room, away from furniture, looking at the farthest wall. */
  private findStandingSpot(entry: RoomEntry): { position: Vector3; lookAt: Vector3 } {
    const room = entry.room;
    const footprints = room.furniture
      .filter((item) => item.placement.placementType === "wall" && item.placement.wallLabel && item.heightFromFloor < 1200)
      .map((item) => {
        const wallLabel = item.placement.wallLabel ?? "A";
        const along = item.placement.positionAlongWall;
        if (wallLabel === "A") return [along, 0, along + item.width, item.depth];
        if (wallLabel === "C") return [along, room.depth - item.depth, along + item.width, room.depth];
        if (wallLabel === "B") return [0, along, item.depth, along + item.width];
        return [room.width - item.depth, along, room.width, along + item.width];
      });
    const centreX = room.width / 2;
    const centreZ = room.depth / 2;
    let best = { x: centreX, z: centreZ, score: -Infinity };
    for (let x = 400; x <= room.width - 400; x += 100) {
      for (let z = 400; z <= room.depth - 400; z += 100) {
        let clearance = Math.min(x, room.width - x, z, room.depth - z) - 250;
        for (const [left, top, right, bottom] of footprints) {
          const gapX = Math.max(left - x, 0, x - right);
          const gapZ = Math.max(top - z, 0, z - bottom);
          clearance = Math.min(clearance, Math.hypot(gapX, gapZ));
        }
        if (clearance < 250) continue;
        const score = Math.min(clearance, 900) - 0.25 * Math.hypot(x - centreX, z - centreZ);
        if (score > best.score) best = { x, z, score };
      }
    }
    const farthestWall = [
      { distance: best.z, target: new Vector3(best.x, EYE_HEIGHT * 1000, 0) },
      { distance: room.depth - best.z, target: new Vector3(best.x, EYE_HEIGHT * 1000, room.depth) },
      { distance: best.x, target: new Vector3(0, EYE_HEIGHT * 1000, best.z) },
      { distance: room.width - best.x, target: new Vector3(room.width, EYE_HEIGHT * 1000, best.z) },
    ].sort((first, second) => second.distance - first.distance)[0];
    return {
      position: new Vector3(best.x * METRES_PER_MILLIMETRE, EYE_HEIGHT, best.z * METRES_PER_MILLIMETRE),
      lookAt: farthestWall.target.multiplyScalar(METRES_PER_MILLIMETRE),
    };
  }

  /**
   * In the 3D view, walls between the camera and the room drop to a low dark plinth so the room can be seen.
   * In the plan view every wall is a plinth, so the floor reads like a drawing.
   */
  private updateCutaway(): void {
    const cutsWalls = this.state.viewMode === "orbit";
    const isPlan = this.state.viewMode === "plan";
    const cameraPosition = this.camera.position;
    for (const entry of this.roomEntries.values()) {
      if (!entry.container.visible || !entry.shell) continue;
      const roomOrigin = entry.container.position;
      const cutWalls = new Set<string>();
      for (const wall of entry.shell.walls) {
        const wallCentre = wall.centre.clone().add(roomOrigin);
        const isFacingAway = isPlan || (cutsWalls && cameraPosition.clone().sub(wallCentre).dot(wall.inward) < 0);
        if (isFacingAway && !isPlan) cutWalls.add(wall.wallLabel);
        if (wall.fullGroup.visible === isFacingAway) {
          wall.fullGroup.visible = !isFacingAway;
          wall.stubGroup.visible = isFacingAway;
        }
      }
      // Tall or high units on a cut-away wall would hide the room, so they go with the wall (the one being dragged stays).
      for (const item of entry.furnishings?.items.values() ?? []) {
        const isHidden = item.wallLabel !== null && cutWalls.has(item.wallLabel) && item.topHeight > 1000 && this.drag?.pivot !== item.pivot;
        item.pivot.visible = !isHidden;
      }
      // Fittings and plates on a cut-away wall go with it; ceiling fittings stay out of the plan, which shows the floor.
      for (const fixture of entry.fixtures?.items.values() ?? []) {
        fixture.pivot.visible = !(fixture.wallLabel !== null && cutWalls.has(fixture.wallLabel)) && !(isPlan && fixture.isOnCeiling);
      }
    }
  }

  private resize(): void {
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.renderer.setSize(width, height, false);
    this.renderer.domElement.style.width = "100%";
    this.renderer.domElement.style.height = "100%";
    this.perspectiveCamera.aspect = width / height;
    this.perspectiveCamera.updateProjectionMatrix();
    if (this.state.viewMode === "plan") this.fitOrthographic(this.visibleBounds().getSize(new Vector3()));
    this.renderRequested = true;
  }

  // private readonly renderFrame = (): void => {
  //   const hasBuilt = this.buildQueuedRooms();
  //   const hasMoved = this.controls.update();
  //   if (!hasMoved && !this.renderRequested && !hasBuilt) return;
  //   this.renderRequested = false;
  //   this.updateCutaway();
  //   this.renderer.render(this.scene, this.camera);
  // };

  private readonly renderFrame = (): void => {

    // const b0 = performance.now();
    const hasBuilt = this.buildQueuedRooms();
    // const b1 = performance.now();
    // if (b1 - b0 > 1) console.log(`build ${(b1 - b0).toFixed(1)}ms`);

    // const hasBuilt = this.buildQueuedRooms();
    const hasMoved = this.controls.update();
    if (!hasMoved && !this.renderRequested && !hasBuilt) return;
    this.renderRequested = false;
    this.updateCutaway();
    // const t0 = performance.now();
    this.renderer.render(this.scene, this.camera);
    // const t1 = performance.now();
    // this.renderer.getContext().finish(); // waits for the GPU to really finish
    // Removed: gl.finish() made every frame wait for the GPU (a timing aid), which made zoom and rotate stutter.
    // const t2 = performance.now();
    // const i = this.renderer.info;
    // console.log(`submit ${(t1 - t0).toFixed(1)}ms | gpu wait ${(t2 - t1).toFixed(1)}ms | calls ${i.render.calls} | tris ${i.render.triangles} | textures ${i.memory.textures} | geometries ${i.memory.geometries} | programs ${i.programs?.length}`);
  };

  /* ---------------------------------------------------------------- */
  /* Selection highlight                                               */
  /* ---------------------------------------------------------------- */

  private clearSelectionOverlay(): void {
    if (!this.selectionOverlay) return;
    this.selectionOverlay.removeFromParent();
    this.selectionOverlay.traverse((child) => {
      if (child instanceof Mesh || child instanceof LineSegments) child.geometry.dispose();
    });
    this.selectionOverlay = null;
  }

  private updateSelectionOverlay(): void {
    this.clearSelectionOverlay();
    const { selection, focusedRoomKey, conflictKeys } = this.state;
    if (!focusedRoomKey || (!selection && conflictKeys.length === 0)) return;
    const entry = this.roomEntries.get(focusedRoomKey);
    if (!entry) return;
    const room = entry.room;
    const overlay = new Group();
    overlay.renderOrder = 10;
    const fill = this.library.selectionFill();
    const line = this.library.selectionLine();
    const outline = (corners: Vector3[]) => {
      const points: number[] = [];
      corners.forEach((corner, cornerIndex) => {
        const next = corners[(cornerIndex + 1) % corners.length];
        points.push(corner.x, corner.y, corner.z, next.x, next.y, next.z);
      });
      const geometry = new BufferGeometry();
      geometry.setAttribute("position", new Float32BufferAttribute(points, 3));
      const lines = new LineSegments(geometry, line);
      lines.renderOrder = 11;
      overlay.add(lines);
    };
    const outlineBox = (box: LayoutBox, material: LineBasicMaterialType) => {
      const size = new Vector3((box.maximumX - box.minimumX) * METRES_PER_MILLIMETRE + 0.02, (box.maximumY - box.minimumY) * METRES_PER_MILLIMETRE + 0.02, (box.maximumZ - box.minimumZ) * METRES_PER_MILLIMETRE + 0.02);
      const boxGeometry = new BoxGeometry(size.x, size.y, size.z);
      const edges = new LineSegments(new EdgesGeometry(boxGeometry), material);
      boxGeometry.dispose();
      edges.position.set(((box.minimumX + box.maximumX) / 2) * METRES_PER_MILLIMETRE, ((box.minimumY + box.maximumY) / 2) * METRES_PER_MILLIMETRE, ((box.minimumZ + box.maximumZ) / 2) * METRES_PER_MILLIMETRE);
      edges.renderOrder = 12;
      overlay.add(edges);
    };
    for (const conflictKey of conflictKeys) {
      const shape = room.furniture.find((item) => item.clientKey === conflictKey) ?? room.decorItems.find((item) => item.clientKey === conflictKey);
      if (shape && !(this.drag && this.drag.reference.clientKey === conflictKey)) outlineBox(boxOfShape(room, shape), this.library.conflictLine());
    }
    if (!selection) {
      // Only clash outlines to show.
    } else if (selection.kind === "furniture" || selection.kind === "decor") {
      const shape = selection.kind === "furniture" ? room.furniture.find((item) => item.clientKey === selection.clientKey) : room.decorItems.find((item) => item.clientKey === selection.clientKey);
      if (shape && !this.drag) outlineBox(boxOfShape(room, shape), line);
    } else if (selection.kind === "wall") {
      const frame = wallFrameFor(selection.wallLabel, room.width, room.depth);
      const collector = new GeometryCollector();
      collector.addWallFace(frame, 0, frame.length, 0, room.wallHeight, 4);
      overlay.add(new Mesh(collector.build(), fill));
      outline([0, 1, 2, 3].map((corner) => frame.origin.clone().addScaledVector(frame.along, corner === 1 || corner === 2 ? frame.length * METRES_PER_MILLIMETRE : 0).add(new Vector3(0, corner >= 2 ? room.wallHeight * METRES_PER_MILLIMETRE : 0, 0)).addScaledVector(frame.inward, 0.004)));
    } else if (selection.kind === "floor" || selection.kind === "ceiling") {
      const height = selection.kind === "floor" ? 0.004 : (room.ceiling.ceilingType === "none" ? room.wallHeight : room.ceiling.levelFromFloor) * METRES_PER_MILLIMETRE - 0.004;
      const collector = new GeometryCollector();
      collector.addHorizontalRectangle(0, 0, room.width, room.depth, height / METRES_PER_MILLIMETRE, selection.kind === "floor");
      overlay.add(new Mesh(collector.build(), fill));
      const width = room.width * METRES_PER_MILLIMETRE;
      const depth = room.depth * METRES_PER_MILLIMETRE;
      outline([new Vector3(0, height, 0), new Vector3(width, height, 0), new Vector3(width, height, depth), new Vector3(0, height, depth)]);
    } else if (selection.kind === "light" || selection.kind === "electricalPoint") {
      const fixture = entry.fixtures?.items.get(selection.clientKey);
      if (fixture) {
        const bounds = new Box3().setFromObject(fixture.pivot);
        if (!bounds.isEmpty()) {
          bounds.translate(entry.container.position.clone().negate());
          const size = bounds.getSize(new Vector3()).addScalar(0.04);
          const boxGeometry = new BoxGeometry(size.x, size.y, size.z);
          const edges = new LineSegments(new EdgesGeometry(boxGeometry), line);
          boxGeometry.dispose();
          edges.position.copy(bounds.getCenter(new Vector3()));
          edges.renderOrder = 12;
          overlay.add(edges);
        }
      }
    } else if (selection.kind === "opening") {
      const opening = room.openings.find((candidate) => candidate.clientKey === selection.openingKey);
      if (opening) {
        const frame = wallFrameFor(opening.wallLabel, room.width, room.depth);
        const centre = frame.origin
          .clone()
          .addScaledVector(frame.along, (opening.positionAlongWall + opening.width / 2) * METRES_PER_MILLIMETRE)
          .add(new Vector3(0, (opening.sillHeight + opening.height / 2) * METRES_PER_MILLIMETRE, 0))
          .addScaledVector(frame.inward, -0.06);
        const isAlongX = Math.abs(frame.along.x) > 0.5;
        const box = new BoxGeometry(isAlongX ? opening.width * METRES_PER_MILLIMETRE + 0.04 : 0.24, opening.height * METRES_PER_MILLIMETRE + 0.04, isAlongX ? 0.24 : opening.width * METRES_PER_MILLIMETRE + 0.04);
        const edges = new LineSegments(new EdgesGeometry(box), line);
        box.dispose();
        edges.position.copy(centre);
        edges.renderOrder = 11;
        overlay.add(edges);
      }
    }
    entry.container.add(overlay);
    this.selectionOverlay = overlay;
  }

  /* ---------------------------------------------------------------- */
  /* Pointer: picking, pinch and wheel zoom in standing views          */
  /* ---------------------------------------------------------------- */

  private pickAt(clientX: number, clientY: number): PickTarget | null {
    const bounds = this.renderer.domElement.getBoundingClientRect();
    const pointer = new Vector2(((clientX - bounds.left) / bounds.width) * 2 - 1, -((clientY - bounds.top) / bounds.height) * 2 + 1);
    this.raycaster.setFromCamera(pointer, this.camera);
    for (const hit of this.raycaster.intersectObject(this.roomsRoot, true)) {
      const pickTarget = hit.object.userData.pickTarget as PickTarget | undefined;
      if (pickTarget && isShownOnScreen(hit.object)) return pickTarget;
    }
    return null;
  }

  /** The ray under the pointer, hitting a horizontal plane; returns the point in the focused room's coordinates (mm). */
  private pointOnPlane(clientX: number, clientY: number, plane: Plane): Vector3 | null {
    const bounds = this.renderer.domElement.getBoundingClientRect();
    this.raycaster.setFromCamera(new Vector2(((clientX - bounds.left) / bounds.width) * 2 - 1, -((clientY - bounds.top) / bounds.height) * 2 + 1), this.camera);
    const hit = this.raycaster.ray.intersectPlane(plane, new Vector3());
    return hit ? hit.multiplyScalar(1 / METRES_PER_MILLIMETRE) : null;
  }

  /** Starts dragging when the press lands on furniture or decor in the open room. */
  private beginDrag(pointerEvent: PointerEvent): boolean {
    const roomKey = this.state.focusedRoomKey;
    if (!roomKey || this.state.viewMode === "panorama" || !this.state.allowsDragging) return false;
    const target = this.pickAt(pointerEvent.clientX, pointerEvent.clientY);
    if (!target || target.roomKey !== roomKey || (target.part !== "furniture" && target.part !== "decor")) return false;
    const entry = this.roomEntries.get(roomKey);
    const clientKey = target.part === "furniture" ? target.furnitureKey : target.decorKey;
    const builtItem = entry?.furnishings?.items.get(clientKey);
    if (!entry || !builtItem) return false;
    const room = entry.room;
    const furniture = target.part === "furniture" ? room.furniture.find((item) => item.clientKey === clientKey) : undefined;
    const decor = target.part === "decor" ? room.decorItems.find((item) => item.clientKey === clientKey) : undefined;
    const shape: PlacedShape | undefined = furniture ?? decor;
    if (!shape) return false;
    const isWallItem = shape.placement.placementType === "wall" && shape.placement.wallLabel !== null;
    const planeHeight = isWallItem ? (shape.heightFromFloor + shape.height / 2) * METRES_PER_MILLIMETRE : 0;
    const plane = new Plane(new Vector3(0, 1, 0), -planeHeight);
    const grabPoint = this.pointOnPlane(pointerEvent.clientX, pointerEvent.clientY, plane);
    if (!grabPoint) return false;
    let grabOffsetAlong = 0;
    if (isWallItem && shape.placement.wallLabel) {
      const frame = wallFrameFor(shape.placement.wallLabel, room.width, room.depth);
      const origin = frame.origin.clone().multiplyScalar(1 / METRES_PER_MILLIMETRE);
      grabOffsetAlong = grabPoint.clone().sub(origin).dot(frame.along) - shape.placement.positionAlongWall;
    }
    this.drag = {
      roomKey,
      reference: { kind: target.part === "furniture" ? "furniture" : "decor", clientKey },
      typeKey: furniture?.furnitureType ?? decor?.decorType ?? "",
      pivot: builtItem.pivot,
      originalShape: shape,
      shape,
      plane,
      grabOffsetX: grabPoint.x - shape.placement.positionX,
      grabOffsetZ: grabPoint.z - shape.placement.positionZ,
      grabOffsetAlong,
      isValid: true,
      message: "",
      hasMoved: false,
      startPointer: new Vector2(pointerEvent.clientX, pointerEvent.clientY),
      outline: null,
    };
    this.controls.enabled = false;
    this.renderer.domElement.setPointerCapture(pointerEvent.pointerId);
    return true;
  }

  /** Moves the dragged item: along its wall, or across the floor; snaps, checks for clashes, and outlines red when it would clash. */
  private continueDrag(pointerEvent: PointerEvent): void {
    const drag = this.drag;
    if (!drag) return;
    if (!drag.hasMoved && drag.startPointer.distanceTo(new Vector2(pointerEvent.clientX, pointerEvent.clientY)) <= CLICK_TOLERANCE_PIXELS) return;
    const entry = this.roomEntries.get(drag.roomKey);
    const point = this.pointOnPlane(pointerEvent.clientX, pointerEvent.clientY, drag.plane);
    if (!entry || !point) return;
    if (!drag.hasMoved) {
      drag.hasMoved = true;
      this.clearSelectionOverlay();
    }
    const room = entry.room;
    const placement = drag.originalShape.placement;
    let nextPlacement: ObjectPlacement;
    if (placement.placementType === "wall" && placement.wallLabel) {
      const frame = wallFrameFor(placement.wallLabel, room.width, room.depth);
      const along = point.clone().sub(frame.origin.clone().multiplyScalar(1 / METRES_PER_MILLIMETRE)).dot(frame.along) - drag.grabOffsetAlong;
      nextPlacement = { ...placement, positionAlongWall: snapAlongWall(room, { ...drag.originalShape, ...drag.reference }, along) };
    } else {
      const snapped = snapOnFloor(room, { ...drag.originalShape, ...drag.reference }, point.x - drag.grabOffsetX, point.z - drag.grabOffsetZ);
      nextPlacement = { ...placement, ...snapped };
    }
    drag.shape = { ...drag.originalShape, placement: nextPlacement };
    const candidate = drag.reference.kind === "furniture" ? { ...furnitureCandidateShape(drag), placement: nextPlacement } : { ...decorCandidateShape(drag), placement: nextPlacement };
    const conflicts = findConflicts(room, candidate);
    drag.isValid = conflicts.length === 0;
    drag.message = conflicts[0]?.message ?? "";
    applyPlacement(drag.pivot, room, drag.shape);
    this.showDragOutline(drag);
    this.renderer.domElement.style.cursor = "grabbing";
    this.renderRequested = true;
  }

  private showDragOutline(drag: DragState): void {
    const material = drag.isValid ? this.library.selectionLine() : this.library.conflictLine();
    if (!drag.outline) {
      const { width, height, depth, heightFromFloor } = drag.originalShape;
      const boxGeometry = new BoxGeometry(width * METRES_PER_MILLIMETRE + 0.02, height * METRES_PER_MILLIMETRE + 0.02, depth * METRES_PER_MILLIMETRE + 0.02);
      drag.outline = new LineSegments(new EdgesGeometry(boxGeometry), material);
      boxGeometry.dispose();
      drag.outline.position.set((width / 2) * METRES_PER_MILLIMETRE, (heightFromFloor + height / 2) * METRES_PER_MILLIMETRE, (depth / 2) * METRES_PER_MILLIMETRE);
      drag.outline.renderOrder = 12;
      drag.pivot.children[0]?.add(drag.outline);
    }
    drag.outline.material = material;
  }

  private endDrag(pointerEvent: PointerEvent): void {
    const drag = this.drag;
    if (!drag) return;
    this.drag = null;
    this.controls.enabled = true;
    if (drag.outline) {
      drag.outline.removeFromParent();
      drag.outline.geometry.dispose();
    }
    if (this.renderer.domElement.hasPointerCapture(pointerEvent.pointerId)) this.renderer.domElement.releasePointerCapture(pointerEvent.pointerId);
    this.renderer.domElement.style.cursor = "grab";
    const entry = this.roomEntries.get(drag.roomKey);
    if (!drag.hasMoved) {
      // A press without moving is a click: select the item.
      this.callbacks.onPick(drag.reference.kind === "furniture" ? { roomKey: drag.roomKey, part: "furniture", furnitureKey: drag.reference.clientKey } : { roomKey: drag.roomKey, part: "decor", decorKey: drag.reference.clientKey });
      return;
    }
    if (drag.isValid) {
      this.callbacks.onFurnishingMoved(drag.roomKey, drag.reference, drag.shape.placement);
    } else {
      if (entry) applyPlacement(drag.pivot, entry.room, drag.originalShape);
      this.callbacks.onFurnishingMoveRefused(`${drag.message}. Moved back.`);
    }
    this.updateSelectionOverlay();
    this.renderRequested = true;
  }

  private readonly handlePointerDown = (pointerEvent: PointerEvent): void => {
    this.pointerDownAt = new Vector2(pointerEvent.clientX, pointerEvent.clientY);
    if (pointerEvent.pointerType === "touch") {
      this.touchPoints.set(pointerEvent.pointerId, new Vector2(pointerEvent.clientX, pointerEvent.clientY));
      if (this.touchPoints.size === 2) {
        const [first, second] = [...this.touchPoints.values()];
        this.pinchStartDistance = first.distanceTo(second);
        this.pinchStartFieldOfView = this.perspectiveCamera.fov;
      }
    }
    if (pointerEvent.button === 0 && this.touchPoints.size < 2) this.beginDrag(pointerEvent);
  };

  private readonly handlePointerMove = (pointerEvent: PointerEvent): void => {
    if (this.drag) {
      this.continueDrag(pointerEvent);
      return;
    }
    if (pointerEvent.pointerType === "touch" && this.touchPoints.has(pointerEvent.pointerId)) {
      this.touchPoints.set(pointerEvent.pointerId, new Vector2(pointerEvent.clientX, pointerEvent.clientY));
      const isStandingView = this.state.viewMode === "eyeLevel" || this.state.viewMode === "panorama";
      if (isStandingView && this.touchPoints.size === 2 && this.pinchStartDistance > 0) {
        const [first, second] = [...this.touchPoints.values()];
        this.setFieldOfView(this.pinchStartFieldOfView * (this.pinchStartDistance / Math.max(1, first.distanceTo(second))));
      }
      return;
    }
    if (pointerEvent.buttons !== 0) return;
    const target = this.pickAt(pointerEvent.clientX, pointerEvent.clientY);
    const isMovable = this.state.allowsDragging && target !== null && (target.part === "furniture" || target.part === "decor") && target.roomKey === this.state.focusedRoomKey;
    this.renderer.domElement.style.cursor = isMovable ? "grab" : target ? "pointer" : "";
  };

  private readonly handlePointerUp = (pointerEvent: PointerEvent): void => {
    this.touchPoints.delete(pointerEvent.pointerId);
    if (this.touchPoints.size < 2) this.pinchStartDistance = 0;
    const downAt = this.pointerDownAt;
    this.pointerDownAt = null;
    if (this.drag) {
      this.endDrag(pointerEvent);
      return;
    }
    if (!downAt || downAt.distanceTo(new Vector2(pointerEvent.clientX, pointerEvent.clientY)) > CLICK_TOLERANCE_PIXELS) return;
    this.callbacks.onPick(this.pickAt(pointerEvent.clientX, pointerEvent.clientY));
  };

  private readonly handlePointerCancel = (pointerEvent: PointerEvent): void => {
    this.touchPoints.delete(pointerEvent.pointerId);
    this.pointerDownAt = null;
    if (this.drag) {
      const entry = this.roomEntries.get(this.drag.roomKey);
      if (entry) applyPlacement(this.drag.pivot, entry.room, this.drag.originalShape);
      this.drag.outline?.removeFromParent();
      this.drag.outline?.geometry.dispose();
      this.drag = null;
      this.controls.enabled = true;
      this.renderRequested = true;
    }
  };

  private readonly handleWheel = (wheelEvent: WheelEvent): void => {
    if (this.state.viewMode !== "eyeLevel" && this.state.viewMode !== "panorama") return;
    wheelEvent.preventDefault();
    this.setFieldOfView(this.perspectiveCamera.fov + wheelEvent.deltaY * 0.03);
  };

  private setFieldOfView(fieldOfView: number): void {
    this.perspectiveCamera.fov = Math.max(MINIMUM_FIELD_OF_VIEW, Math.min(MAXIMUM_FIELD_OF_VIEW, fieldOfView));
    this.perspectiveCamera.updateProjectionMatrix();
    this.renderRequested = true;
  }

  /** The controls moved the camera (scroll zoom, rotate, pan, damping): draw it on the next frame. */
  private readonly handleControlsChange = (): void => {
    this.renderRequested = true;
  };

  private readonly handleControlsStart = (): void => {
    window.clearTimeout(this.panoramaResumeTimer);
    if (this.state.viewMode === "panorama") this.controls.autoRotate = false;
  };

  private readonly handleControlsEnd = (): void => {
    if (this.state.viewMode !== "panorama") return;
    window.clearTimeout(this.panoramaResumeTimer);
    this.panoramaResumeTimer = window.setTimeout(() => {
      if (!this.isDisposed && this.state.viewMode === "panorama") this.controls.autoRotate = true;
    }, PANORAMA_RESUME_DELAY_MILLISECONDS);
  };
}