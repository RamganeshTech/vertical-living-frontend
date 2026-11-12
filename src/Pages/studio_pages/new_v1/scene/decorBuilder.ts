import { Box3, Group, Mesh, Texture, Vector3 } from "three";
import type { Material, Object3D } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { BRAND_PRODUCT_DECOR_TYPE } from "../catalog/decorCatalog";
import type { EditorDecor } from "../editor/editorModel";
import type { MaterialLibrary } from "./finishMaterials";
import { shadeColourHex } from "./finishMaterials";
import { PartBuilder } from "./partBuilder";
import { METRES_PER_MILLIMETRE } from "./wallGeometry";

/**
 * Loose furniture, appliances and decor, built in "unit space" like modular units (mm): x from 0 to the width,
 * y up from the floor, z from the back (0, against a wall) to the front (depth).
 */
type DecorBuilderFunction = (parts: PartBuilder, item: EditorDecor, library: MaterialLibrary) => void;

const legs = (parts: PartBuilder, material: Material, width: number, depth: number, height: number, inset: number, thickness = 35) => {
  for (const x of [inset, width - inset - thickness]) for (const z of [inset, depth - inset - thickness]) parts.box(material, x, x + thickness, 0, height, z, z + thickness);
};

const sofa = (parts: PartBuilder, item: EditorDecor, library: MaterialLibrary, seatCount: number, chaiseDepth = 0) => {
  const fabric = library.fabric(item.colour);
  const cushion = library.fabric(shadeColourHex(item.colour, 0.08));
  const wood = library.wood("#6B4429").material;
  const { width, depth } = item;
  const armWidth = 160;
  const backDepth = 200;
  const seatDepth = depth - (chaiseDepth > 0 ? chaiseDepth : 0);
  legs(parts, wood, width, seatDepth, 120, 60, 40);
  parts.box(fabric, 0, width, 120, 420, 0, seatDepth);
  parts.box(fabric, 0, armWidth, 420, 640, 0, seatDepth);
  parts.box(fabric, width - armWidth, width, 420, 640, 0, seatDepth);
  parts.box(fabric, armWidth, width - armWidth, 420, 780, 0, backDepth);
  const seatSpan = (width - 2 * armWidth) / seatCount;
  for (let seat = 0; seat < seatCount; seat += 1) {
    const left = armWidth + seat * seatSpan;
    parts.box(cushion, left + 6, left + seatSpan - 6, 420, 540, backDepth, seatDepth - 20);
    parts.box(cushion, left + 10, left + seatSpan - 10, 540, 760, backDepth - 10, backDepth + 140);
  }
  if (chaiseDepth > 0) {
    // L-shape: a chaise on the right side, running towards the front.
    parts.box(fabric, width - 900, width, 120, 420, seatDepth, depth);
    parts.box(cushion, width - 890, width - armWidth - 6, 420, 540, seatDepth - 20, depth - 20);
    legs(parts, wood, 900, chaiseDepth, 120, 60, 40);
  }
  parts.box(library.fabric(shadeColourHex(item.colour, -0.25)), armWidth + 40, armWidth + 420, 545, 845, backDepth + 120, backDepth + 260);
};

const BUILDERS: Record<string, DecorBuilderFunction> = {
  sofaThreeSeater: (parts, item, library) => sofa(parts, item, library, 3),
  sofaTwoSeater: (parts, item, library) => sofa(parts, item, library, 2),
  sofaLShaped: (parts, item, library) => sofa(parts, item, library, 3, 800),
  armchair: (parts, item, library) => sofa(parts, item, library, 1),
  loungeChair: (parts, item, library) => sofa(parts, item, library, 1),
  coffeeTable: (parts, item, library) => {
    const wood = library.wood(item.colour).material;
    parts.box(wood, 0, item.width, item.height - 30, item.height, 0, item.depth);
    parts.box(wood, 40, item.width - 40, 90, 110, 40, item.depth - 40);
    legs(parts, library.metal("#24252A"), item.width, item.depth, item.height - 30, 30, 25);
  },
  roundCoffeeTable: (parts, item, library) => {
    parts.cylinder(library.wood(item.colour).material, item.width / 2, item.width / 2, 30, [item.width / 2, item.height - 15, item.depth / 2], [0, 0, 0], 40);
    parts.cylinder(library.metal("#24252A"), 60, 160, item.height - 30, [item.width / 2, (item.height - 30) / 2, item.depth / 2], [0, 0, 0], 24);
  },
  sideTable: (parts, item, library) => {
    parts.cylinder(library.wood(item.colour).material, item.width / 2, item.width / 2, 25, [item.width / 2, item.height - 12, item.depth / 2], [0, 0, 0], 32);
    parts.cylinder(library.metal("#B8913F"), 18, 18, item.height - 25, [item.width / 2, (item.height - 25) / 2, item.depth / 2], [0, 0, 0], 12);
    parts.cylinder(library.metal("#B8913F"), 140, 140, 12, [item.width / 2, 6, item.depth / 2], [0, 0, 0], 32);
  },
  consoleTable: (parts, item, library) => {
    const wood = library.wood(item.colour).material;
    parts.box(wood, 0, item.width, item.height - 30, item.height, 0, item.depth);
    parts.box(wood, 0, 30, 0, item.height - 30, 0, item.depth);
    parts.box(wood, item.width - 30, item.width, 0, item.height - 30, 0, item.depth);
    parts.box(wood, 30, item.width - 30, 150, 175, 20, item.depth - 20);
  },
  largeRug: (parts, item, library) => {
    parts.box(library.fabric(shadeColourHex(item.colour, -0.3)), 0, item.width, 0, 10, 0, item.depth);
    parts.box(library.fabric(item.colour), 80, item.width - 80, 0, 12, 80, item.depth - 80);
  },
  bedroomRug: (parts, item, library) => {
    parts.box(library.fabric(shadeColourHex(item.colour, -0.25)), 0, item.width, 0, 10, 0, item.depth);
    parts.box(library.fabric(item.colour), 60, item.width - 60, 0, 12, 60, item.depth - 60);
  },
  floorLamp: (parts, item, library) => {
    const metal = library.metal(item.colour);
    parts.cylinder(metal, 160, 170, 25, [item.width / 2, 12, item.depth / 2], [0, 0, 0], 32);
    parts.cylinder(metal, 12, 12, item.height - 350, [item.width / 2, (item.height - 350) / 2 + 25, item.depth / 2], [0, 0, 0], 12);
    parts.cylinder(library.lampShade("#F1E9DA"), 140, 210, 330, [item.width / 2, item.height - 165, item.depth / 2], [0, 0, 0], 28);
  },
  tallPlant: (parts, item, library) => plant(parts, item, library, 5),
  smallPlant: (parts, item, library) => plant(parts, item, library, 3),
  diningSetFour: (parts, item, library) => dining(parts, item, library, 2),
  diningSetSix: (parts, item, library) => dining(parts, item, library, 3),
  bedEndBench: (parts, item, library) => {
    legs(parts, library.wood("#6B4429").material, item.width, item.depth, 180, 30, 40);
    parts.box(library.fabric(item.colour), 0, item.width, 180, item.height, 0, item.depth);
  },
  refrigeratorSingleDoor: (parts, item, library) => refrigerator(parts, item, library, 1),
  refrigeratorSideBySide: (parts, item, library) => refrigerator(parts, item, library, 2),
  washingMachine: (parts, item, library) => {
    const body = library.appliance(item.colour);
    parts.box(body, 0, item.width, 0, item.height, 0, item.depth);
    parts.cylinder(library.metal("#8C9096"), 200, 200, 30, [item.width / 2, item.height * 0.45, item.depth + 10], [Math.PI / 2, 0, 0], 40);
    parts.cylinder(library.glass(), 160, 160, 34, [item.width / 2, item.height * 0.45, item.depth + 14], [Math.PI / 2, 0, 0], 40);
    parts.box(library.furnitureBlock("#2B2C30"), 40, item.width - 40, item.height - 110, item.height - 30, item.depth, item.depth + 4);
  },
  kitchenChimney: (parts, item, library) => {
    const steel = library.appliance("#B8BEC7");
    const bottom = item.heightFromFloor;
    parts.box(steel, 0, item.width, bottom, bottom + 80, 0, item.depth);
    parts.box(steel, item.width * 0.3, item.width * 0.7, bottom + 80, bottom + item.height, 0, item.depth * 0.55);
    parts.box(library.furnitureBlock("#2B2C30"), 30, item.width - 30, bottom - 2, bottom, 30, item.depth - 30);
  },
  officeChair: (parts, item, library) => {
    const fabric = library.fabric(item.colour);
    const metal = library.metal("#24252A");
    const centreX = item.width / 2;
    const centreZ = item.depth / 2;
    parts.cylinder(metal, 300, 300, 30, [centreX, 60, centreZ], [0, 0, 0], 5);
    parts.cylinder(metal, 25, 25, 380, [centreX, 260, centreZ], [0, 0, 0], 12);
    parts.box(fabric, centreX - 240, centreX + 240, 450, 520, centreZ - 220, centreZ + 240);
    parts.box(fabric, centreX - 220, centreX + 220, 560, item.height, centreZ - 260, centreZ - 200);
  },
  westernToilet: (parts, item, library) => {
    const ceramic = library.ceramic(item.colour);
    parts.box(ceramic, 0, item.width, 380, item.height, 0, 170);
    parts.ellipsoid(ceramic, [item.width / 2, 200, 260], [item.width / 2, 200, 400]);
    parts.box(ceramic, 30, item.width - 30, 390, 410, 170, item.depth - 20);
  },
  washBasin: (parts, item, library) => {
    const bottom = item.heightFromFloor;
    const ceramic = library.ceramic(item.colour);
    parts.box(ceramic, 0, item.width, bottom, bottom + item.height, 0, item.depth);
    parts.box(library.metal("#7E848C"), 70, item.width - 70, bottom + item.height, bottom + item.height + 1, 90, item.depth - 60);
    parts.cylinder(library.metal(), 14, 16, 160, [item.width / 2, bottom + item.height + 80, 50], [0, 0, 0], 16);
  },
  largeWallArt: (parts, item, library) => wallArt(parts, item, library),
  smallWallArt: (parts, item, library) => wallArt(parts, item, library),
  roundMirror: (parts, item, library) => {
    const centre: [number, number, number] = [item.width / 2, item.heightFromFloor + item.height / 2, 10];
    parts.cylinder(library.wood(item.colour).material, item.width / 2, item.width / 2, 20, centre, [Math.PI / 2, 0, 0], 48);
    parts.cylinder(library.mirror(), item.width / 2 - 30, item.width / 2 - 30, 22, centre, [Math.PI / 2, 0, 0], 48);
  },
  curtains: (parts, item, library) => {
    // Two pleated panels drawn to the sides, on a rod near the ceiling.
    const fabric = library.fabric(item.colour);
    const top = item.heightFromFloor + item.height;
    parts.cylinder(library.metal("#24252A"), 12, 12, item.width, [item.width / 2, top - 20, 70], [0, 0, Math.PI / 2], 12);
    const panelWidth = item.width * 0.28;
    for (const panelLeft of [0, item.width - panelWidth]) {
      const pleatCount = Math.max(4, Math.round(panelWidth / 90));
      for (let pleat = 0; pleat < pleatCount; pleat += 1) {
        const left = panelLeft + (pleat * panelWidth) / pleatCount;
        const forward = pleat % 2 === 0 ? 30 : 0;
        parts.box(fabric, left, left + panelWidth / pleatCount + 4, item.heightFromFloor + 10, top - 40, 50 + forward, 75 + forward);
      }
    }
  },
  splitAirConditioner: (parts, item, library) => {
    const bottom = item.heightFromFloor;
    const body = library.ceramic(item.colour);
    parts.box(body, 0, item.width, bottom + 40, bottom + item.height, 0, item.depth);
    parts.cylinder(body, item.depth / 2, item.depth / 2, item.width, [item.width / 2, bottom + 60, item.depth / 2], [0, 0, Math.PI / 2], 24);
    parts.box(library.furnitureBlock("#3A3D44"), 60, item.width - 60, bottom + 30, bottom + 50, item.depth - 60, item.depth - 10);
  },
  wallTelevision: (parts, item, library) => {
    const bottom = item.heightFromFloor;
    parts.box(library.furnitureBlock("#0B0C10"), 0, item.width, bottom, bottom + item.height, 0, item.depth);
    parts.frontFace(library.screen(), 10, item.width - 10, bottom + 10, bottom + item.height - 10, item.depth + 0.5);
  },
  beanBag: (parts, item, library) => parts.ellipsoid(library.fabric(item.colour), [item.width / 2, item.height / 2, item.depth / 2], [item.width / 2, item.height / 2, item.depth / 2], 24),
};

function plant(parts: PartBuilder, item: EditorDecor, library: MaterialLibrary, leafLayers: number) {
  const centreX = item.width / 2;
  const centreZ = item.depth / 2;
  const potHeight = item.height * 0.3;
  parts.cylinder(library.ceramic(item.colour), item.width * 0.42, item.width * 0.32, potHeight, [centreX, potHeight / 2, centreZ], [0, 0, 0], 28);
  parts.cylinder(library.fabric("#3B2A20"), item.width * 0.4, item.width * 0.4, 6, [centreX, potHeight - 2, centreZ], [0, 0, 0], 28);
  const leafGreens = ["#2F6B34", "#3F7D3A", "#4E8F3F"];
  for (let layer = 0; layer < leafLayers; layer += 1) {
    const height = potHeight + ((item.height - potHeight) * (layer + 0.6)) / leafLayers;
    for (let leaf = 0; leaf < 5; leaf += 1) {
      const angle = (leaf / 5) * Math.PI * 2 + layer * 0.7;
      const spread = item.width * (0.18 + 0.12 * (1 - layer / leafLayers));
      parts.ellipsoid(library.foliage(leafGreens[(leaf + layer) % 3]), [item.width * 0.2, 45, item.width * 0.09], [centreX + Math.cos(angle) * spread, height, centreZ + Math.sin(angle) * spread]);
    }
  }
  parts.cylinder(library.foliage("#3B5E2B"), 10, 14, item.height - potHeight, [centreX, potHeight + (item.height - potHeight) / 2, centreZ], [0, 0, 0], 8);
}

function dining(parts: PartBuilder, item: EditorDecor, library: MaterialLibrary, chairsPerSide: number) {
  const wood = library.wood(item.colour).material;
  const tableWidth = item.width - 200;
  const tableDepth = item.depth - 700;
  const left = (item.width - tableWidth) / 2;
  const front = (item.depth - tableDepth) / 2;
  parts.box(wood, left, left + tableWidth, 740, 780, front, front + tableDepth);
  for (const x of [left + 40, left + tableWidth - 80]) for (const z of [front + 40, front + tableDepth - 80]) parts.box(wood, x, x + 40, 0, 740, z, z + 40);
  const seat = library.fabric("#CDBFA8");
  const chairSpacing = tableWidth / chairsPerSide;
  for (let chair = 0; chair < chairsPerSide; chair += 1) {
    const chairCentre = left + chairSpacing * (chair + 0.5);
    for (const side of [0, 1]) {
      const seatFront = side === 0 ? front - 380 : front + tableDepth + 30;
      parts.box(seat, chairCentre - 220, chairCentre + 220, 430, 480, seatFront, seatFront + 350);
      const backZ = side === 0 ? seatFront : seatFront + 320;
      parts.box(wood, chairCentre - 210, chairCentre + 210, 480, 900, backZ, backZ + 30);
      for (const x of [chairCentre - 200, chairCentre + 170]) for (const z of [seatFront + 10, seatFront + 310]) parts.box(wood, x, x + 30, 0, 430, z, z + 30);
    }
  }
}

function refrigerator(parts: PartBuilder, item: EditorDecor, library: MaterialLibrary, doorCount: number) {
  const body = library.appliance(item.colour);
  parts.box(body, 0, item.width, 30, item.height, 0, item.depth - 30);
  parts.box(library.furnitureBlock("#2B2C30"), 20, item.width - 20, 0, 30, 20, item.depth - 60);
  const doorWidth = item.width / doorCount;
  for (let door = 0; door < doorCount; door += 1) {
    const doorLeft = door * doorWidth;
    if (doorCount === 1) {
      parts.box(body, doorLeft + 3, doorLeft + doorWidth - 3, item.height * 0.68, item.height - 3, item.depth - 30, item.depth);
      parts.box(body, doorLeft + 3, doorLeft + doorWidth - 3, 33, item.height * 0.68 - 4, item.depth - 30, item.depth);
    } else {
      parts.box(body, doorLeft + 3, doorLeft + doorWidth - 3, 33, item.height - 3, item.depth - 30, item.depth);
    }
    const handleX = doorCount === 1 ? doorLeft + doorWidth - 50 : door === 0 ? doorLeft + doorWidth - 50 : doorLeft + 35;
    parts.box(library.metal("#8C9096"), handleX, handleX + 15, item.height * 0.4, item.height * 0.6, item.depth, item.depth + 35);
  }
}

function wallArt(parts: PartBuilder, item: EditorDecor, library: MaterialLibrary) {
  const bottom = item.heightFromFloor;
  const top = bottom + item.height;
  parts.box(library.wood("#24252A").material, 0, item.width, bottom, top, 0, item.depth);
  parts.box(library.fabric("#F3EFE6"), 30, item.width - 30, bottom + 30, top - 30, 0, item.depth + 1);
  // An abstract print: three bands of the chosen colour family.
  const shades = [0.25, 0, -0.3];
  shades.forEach((shade, band) => {
    const bandLeft = 60 + ((item.width - 120) * band) / 3;
    const bandTop = top - 60 - (band % 2) * 80;
    parts.box(library.fabric(shadeColourHex(item.colour, shade)), bandLeft, bandLeft + (item.width - 120) / 3 - 10, bottom + 60 + band * 30, bandTop, item.depth + 1, item.depth + 2);
  });
}

/* ------------------------------------------------------------------ */
/* Brand products (GLB models)                                         */
/* ------------------------------------------------------------------ */

/**
 * Loads brand product models once per URL and hands out copies scaled to the product's catalogue size.
 * The cache owns the loaded geometry and materials; `dispose()` frees them.
 */
export class ProductModelCache {
  private readonly loader = new GLTFLoader();
  private readonly models = new Map<string, Promise<Object3D | null>>();
  private readonly loadedRoots: Object3D[] = [];

  constructor() {
    this.loader.setCrossOrigin("anonymous");
  }

  private load(modelUrl: string): Promise<Object3D | null> {
    const cached = this.models.get(modelUrl);
    if (cached) return cached;
    const loading = this.loader
      .loadAsync(modelUrl)
      .then((gltf) => {
        this.loadedRoots.push(gltf.scene);
        gltf.scene.traverse((child) => {
          if (child instanceof Mesh) {
            child.castShadow = true;
            child.receiveShadow = true;
          }
        });
        return gltf.scene;
      })
      .catch(() => null);
    this.models.set(modelUrl, loading);
    return loading;
  }

  /** Fills `target` (unit space, mm) with the model scaled into width × height × depth. Calls `onReady` when done. */
  fill(target: Group, item: EditorDecor, onReady: () => void): void {
    void this.load(item.modelUrl).then((model) => {
      if (!model || !target.parent) return;
      const copy = model.clone(true);
      const bounds = new Box3().setFromObject(copy);
      const size = bounds.getSize(new Vector3());
      const scale = new Vector3(
        (item.width * METRES_PER_MILLIMETRE) / Math.max(size.x, 0.001),
        (item.height * METRES_PER_MILLIMETRE) / Math.max(size.y, 0.001),
        (item.depth * METRES_PER_MILLIMETRE) / Math.max(size.z, 0.001)
      );
      const uniform = Math.min(scale.x, scale.y, scale.z);
      copy.scale.setScalar(uniform);
      const scaledBounds = new Box3().setFromObject(copy);
      copy.position.set(
        (item.width * METRES_PER_MILLIMETRE) / 2 - (scaledBounds.min.x + scaledBounds.max.x) / 2,
        item.heightFromFloor * METRES_PER_MILLIMETRE - scaledBounds.min.y,
        (item.depth * METRES_PER_MILLIMETRE) / 2 - (scaledBounds.min.z + scaledBounds.max.z) / 2
      );
      copy.userData.isSharedModel = true;
      target.add(copy);
      onReady();
    });
  }

  dispose(): void {
    for (const root of this.loadedRoots) {
      root.traverse((child) => {
        if (!(child instanceof Mesh)) return;
        child.geometry.dispose();
        const materials = Array.isArray(child.material) ? child.material : [child.material];
        for (const material of materials) {
          for (const value of Object.values(material)) if (value instanceof Texture) value.dispose();
          material.dispose();
        }
      });
    }
    this.loadedRoots.length = 0;
    this.models.clear();
  }
}

/** Builds one decor item in unit space; brand products start as a soft placeholder box and fill in when the model arrives. */
export const buildDecorItem = (item: EditorDecor, library: MaterialLibrary, models: ProductModelCache, onModelReady: () => void): Group => {
  if (item.decorType === BRAND_PRODUCT_DECOR_TYPE && item.modelUrl) {
    const holder = new Group();
    const placeholder = new PartBuilder();
    placeholder.box(library.furnitureBlock("#D5D8DE"), 0, item.width, item.heightFromFloor, item.heightFromFloor + item.height, 0, item.depth);
    const placeholderGroup = placeholder.build(false);
    holder.add(placeholderGroup);
    models.fill(holder, item, () => {
      holder.remove(placeholderGroup);
      placeholderGroup.traverse((child) => {
        if (child instanceof Mesh) child.geometry.dispose();
      });
      onModelReady();
    });
    return holder;
  }
  const parts = new PartBuilder();
  if (item.decorType === BRAND_PRODUCT_DECOR_TYPE && item.imageUrl) {
    // Only photos in the Rate Configuration: a box of the product's size with its photo on the front.
    const top = item.heightFromFloor + item.height;
    parts.box(library.furnitureBlock("#D9DCE1"), 0, item.width, item.heightFromFloor, top, 0, item.depth);
    parts.frontFace(library.productPhoto(item.imageUrl, item.width, item.height, item.heightFromFloor), 0, item.width, item.heightFromFloor, top, item.depth + 1);
    return parts.build(true);
  }
  const builder = BUILDERS[item.decorType];
  if (builder) builder(parts, item, library);
  else parts.box(library.fabric(item.colour), 0, item.width, item.heightFromFloor, item.heightFromFloor + item.height, 0, item.depth);
  return parts.build(!item.decorType.toLowerCase().includes("rug"));
};
