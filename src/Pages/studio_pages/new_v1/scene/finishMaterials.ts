// finishMaterials.ts 
import { Color, DoubleSide, LineBasicMaterial, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, 
  // RepeatWrapping,
   SRGBColorSpace, TextureLoader, Vector2 } from "three";
import type { Material, Texture } from "three";
import type { ShutterFinishKind } from "../catalog/furnitureFinishCatalog";
import type { FloorFinishType, SkirtingMaterial, WallLayerType, WallpaperPattern } from "../types/studio.types";
import {
  createAntiSkidTextures,
  createGlazedVitrifiedTextures,
  createGraniteTextures,
  createLargeSlabTextures,
  createMarbleTextures,
  createPaintTextures,
  createPlainTextures,
  createPlankTextures,
  createTexturePaintTextures,
  createVitrifiedTextures,
  createWallpaperTextures,
  createWallTileTextures,
  shadeColour,
} from "./proceduralTextures";
import type { TextureSet } from "./proceduralTextures";
import { loadMaterialTexture } from "./materialTextures";

/** A material plus the size (mm) one texture repeat covers. Geometry UVs are in mm. */
export interface FinishMaterial {
  material: MeshStandardMaterial;
  worldWidth: number;
  worldHeight: number;
}

export interface WallLayerLook {
  layerType: WallLayerType;
  colour: string;
  wallpaperPattern: WallpaperPattern | null;
  tileWidth: number;
  tileHeight: number;
}

export interface FloorLook {
  finishType: FloorFinishType;
  colour: string;
  tileWidth: number;
  tileHeight: number;
}

export const SELECTION_COLOUR = "#2563EB";
export const CONFLICT_COLOUR = "#DC2626";

/** A shutter look: finish kind, colour and, for brand swatches, the catalogue photo of the sheet. */
export interface ShutterLook {
  finishKind: ShutterFinishKind;
  colour: string;
  textureImageUrl: string;
}

/** Gloss and clearcoat per shutter finish, as in the HTML studio. */
const SHUTTER_SURFACE: Record<ShutterFinishKind, { roughness: number; clearcoat: number; clearcoatRoughness: number }> = {
  laminateMatt: { roughness: 0.62, clearcoat: 0, clearcoatRoughness: 0.4 },
  laminateGloss: { roughness: 0.14, clearcoat: 0.6, clearcoatRoughness: 0.08 },
  membrane: { roughness: 0.38, clearcoat: 0.2, clearcoatRoughness: 0.2 },
  acrylic: { roughness: 0.07, clearcoat: 1, clearcoatRoughness: 0.02 },
  polyurethanePaint: { roughness: 0.22, clearcoat: 0.7, clearcoatRoughness: 0.1 },
  woodVeneer: { roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.25 },
  lacqueredGlass: { roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.01 },
  fluted: { roughness: 0.5, clearcoat: 0, clearcoatRoughness: 0.4 },
};

/** Standard laminate / veneer sheet (mm): a catalogue photo covers one sheet. */
// const SHEET_WIDTH = 1220;
// const SHEET_HEIGHT = 2440;

/**
 * Every material the studio scene uses, cached by look so rooms share them. Owns all textures:
 * `dispose()` frees every material and texture it ever made.
 */
export class MaterialLibrary {
  private readonly finishMaterials = new Map<string, FinishMaterial>();
  private readonly plainMaterials = new Map<string, Material>();
  /** Glowing materials and their full glow: lit fittings, cove strips and lamp shades follow the room's lighting mode. */
  private readonly glowMaterials = new Map<MeshStandardMaterial, number>();
  private glowLevel = 1;
  private readonly textures = new Set<Texture>();
  private readonly maximumAnisotropy: number;

  private readonly textureLoader = new TextureLoader();
  private readonly onTextureLoaded: () => void;
  private isDisposed = false;

  /** `onTextureLoaded` is called when a catalogue photo arrives, so the scene can draw again. */
  constructor(maximumAnisotropy: number, onTextureLoaded: () => void = () => undefined) {
    this.maximumAnisotropy = Math.min(8, Math.max(1, maximumAnisotropy));
    this.onTextureLoaded = onTextureLoaded;
    this.textureLoader.setCrossOrigin("anonymous");
  }

  private registerTextures(textureSet: TextureSet): TextureSet {
    for (const texture of [textureSet.map, textureSet.normalMap, textureSet.roughnessMap]) {
      if (!texture) continue;
      texture.repeat.set(1 / textureSet.worldWidth, 1 / textureSet.worldHeight);
      texture.anisotropy = this.maximumAnisotropy;
      this.textures.add(texture);
    }
    return textureSet;
  }

  private cachedFinish(cacheKey: string, create: () => FinishMaterial): FinishMaterial {
    const cached = this.finishMaterials.get(cacheKey);
    if (cached) return cached;
    const created = create();
    this.finishMaterials.set(cacheKey, created);
    return created;
  }

  private cachedPlain<MaterialType extends Material>(cacheKey: string, create: () => MaterialType): MaterialType {
    const cached = this.plainMaterials.get(cacheKey);
    if (cached) return cached as MaterialType;
    const created = create();
    this.plainMaterials.set(cacheKey, created);
    return created;
  }

  private physicalFromTextures(
    textureSet: TextureSet,
    settings: { roughness: number; clearcoat?: number; clearcoatRoughness?: number; normalStrength?: number; metalness?: number; reflectionStrength?: number }
  ): FinishMaterial {
    const registered = this.registerTextures(textureSet);
    const material = new MeshPhysicalMaterial({
      map: registered.map,
      normalMap: registered.normalMap,
      normalScale: new Vector2(settings.normalStrength ?? 1, settings.normalStrength ?? 1),
      roughnessMap: registered.roughnessMap,
      roughness: settings.roughness,
      metalness: settings.metalness ?? 0,
      clearcoat: settings.clearcoat ?? 0,
      clearcoatRoughness: settings.clearcoatRoughness ?? 0.1,
      envMapIntensity: settings.reflectionStrength ?? 1,
    });
    return { material, worldWidth: registered.worldWidth, worldHeight: registered.worldHeight };
  }

  /** The inner-face material of one wall layer. Fluted panels use `flutedRib` and `flutedBacking` instead. */
  wallLayer(look: WallLayerLook): FinishMaterial {
    const cacheKey = `wall:${look.layerType}:${look.colour}:${look.wallpaperPattern ?? ""}:${look.tileWidth}x${look.tileHeight}`;
    return this.cachedFinish(cacheKey, () => {
      switch (look.layerType) {
        case "texturePaint":
          return this.physicalFromTextures(createTexturePaintTextures(look.colour), { roughness: 1, normalStrength: 1.1, reflectionStrength: 0.45 });
        case "wallpaper":
          return this.physicalFromTextures(createWallpaperTextures(look.colour, look.wallpaperPattern ?? "damask"), { roughness: 0.72, normalStrength: 0.35, reflectionStrength: 0.5 });
        case "wallTiles":
          return this.physicalFromTextures(createWallTileTextures(look.colour, look.tileWidth, look.tileHeight), { roughness: 1, clearcoat: 0.45, clearcoatRoughness: 0.08, normalStrength: 0.8 });
        case "woodPanelling":
          return this.physicalFromTextures(createPlankTextures(look.colour, 2400, 150, { isVertical: true, grooveDepth: 4, seed: 61 }), { roughness: 1, clearcoat: 0.2, clearcoatRoughness: 0.4, normalStrength: 0.9, reflectionStrength: 0.6 });
        case "flutedPanel":
          return this.flutedBacking(look.colour);
        default:
          return this.physicalFromTextures(createPaintTextures(look.colour), { roughness: 0.94, normalStrength: 0.25, reflectionStrength: 0.4 });
      }
    });
  }

  /** The darker panel behind fluted ribs (what shows in the grooves). */
  flutedBacking(colour: string): FinishMaterial {
    return this.cachedFinish(`flutedBacking:${colour}`, () => this.physicalFromTextures(createPlainTextures(shadeColourHex(colour, -0.35), 0.05), { roughness: 0.85, reflectionStrength: 0.4 }));
  }

  /** The rounded ribs of a fluted panel: satin laminate. */
  flutedRib(colour: string): MeshPhysicalMaterial {
    return this.cachedPlain(`flutedRib:${colour}`, () => new MeshPhysicalMaterial({ color: new Color(colour), roughness: 0.75, envMapIntensity: 0.3 }));
  }

  floor(look: FloorLook): FinishMaterial {
    const cacheKey = `floor:${look.finishType}:${look.colour}:${look.tileWidth}x${look.tileHeight}`;
    return this.cachedFinish(cacheKey, () => {
      switch (look.finishType) {
        case "vitrified":
          return this.physicalFromTextures(createVitrifiedTextures(look.colour, look.tileWidth, look.tileHeight), { roughness: 1, clearcoat: 0.55, clearcoatRoughness: 0.06, normalStrength: 0.7 });
        case "glazedVitrified":
          return this.physicalFromTextures(createGlazedVitrifiedTextures(look.colour, look.tileWidth, look.tileHeight), { roughness: 1, clearcoat: 0.85, clearcoatRoughness: 0.04, normalStrength: 0.7 });
        case "largeSlab":
          return this.physicalFromTextures(createLargeSlabTextures(look.colour, look.tileWidth, look.tileHeight), { roughness: 1, clearcoat: 0.85, clearcoatRoughness: 0.04, normalStrength: 0.5 });
        case "antiSkid":
          return this.physicalFromTextures(createAntiSkidTextures(look.colour, look.tileWidth, look.tileHeight), { roughness: 1, normalStrength: 1 });
        case "woodenLaminate":
          return this.physicalFromTextures(createPlankTextures(look.colour, look.tileWidth || 1200, look.tileHeight || 195, { isVertical: false, grooveDepth: 3, seed: 67 }), { roughness: 1, clearcoat: 0.2, clearcoatRoughness: 0.3, normalStrength: 0.8 });
        case "spc":
          return this.physicalFromTextures(createPlankTextures(look.colour, look.tileWidth || 1220, look.tileHeight || 180, { isVertical: false, grooveDepth: 2.5, seed: 71 }), { roughness: 1, normalStrength: 0.7 });
        case "marble":
          return this.physicalFromTextures(createMarbleTextures(look.colour, look.tileWidth, look.tileHeight), { roughness: 1, clearcoat: 1, clearcoatRoughness: 0.03, normalStrength: 0.4 });
        case "granite":
          return this.physicalFromTextures(createGraniteTextures(look.colour, look.tileWidth, look.tileHeight), { roughness: 1, clearcoat: 0.9, clearcoatRoughness: 0.05, normalStrength: 0.4 });
        default:
          return this.physicalFromTextures(createVitrifiedTextures(look.colour, 600, 600), { roughness: 1, clearcoat: 0.15, normalStrength: 0.5 });
      }
    });
  }

  skirting(material: SkirtingMaterial, floorLook: FloorLook): FinishMaterial {
    if (material === "laminate") return this.cachedFinish(`skirting:laminate:${floorLook.colour}`, () => this.physicalFromTextures(createPlankTextures(floorLook.finishType === "woodenLaminate" || floorLook.finishType === "spc" ? floorLook.colour : "#8A5A2B", 1200, 100, { isVertical: false, grooveDepth: 1, seed: 73 }), { roughness: 1, clearcoat: 0.3 }));
    if (material === "stone") return this.floor({ finishType: "granite", colour: "#1D1D1F", tileWidth: 600, tileHeight: 1200 });
    return this.floor(floorLook);
  }

  /** Painted plaster: ceilings, slab, wall body and false-ceiling board. */
  plaster(colour: string): FinishMaterial {
    return this.cachedFinish(`plaster:${colour}`, () => this.physicalFromTextures(createPlainTextures(colour, 0.03), { roughness: 0.95, reflectionStrength: 0.4 }));
  }

  /** Door leaf: painted for builder doors, wood veneer for veneer and panel doors, solid laminate otherwise. */
  doorLeaf(productType: string, colour: string): FinishMaterial {
    if (productType === "flushDoorVeneer" || productType === "solidWoodPanel") {
      return this.cachedFinish(`doorVeneer:${colour}`, () => this.physicalFromTextures(createPlankTextures(shadeColourHex(colour, 0.12), 2100, 300, { isVertical: true, grooveDepth: 1, seed: 79 }), { roughness: 1, clearcoat: 0.5, clearcoatRoughness: 0.2 }));
    }
    const leafColour = productType === "byBuilder" ? "#E9E2D6" : productType === "wpcDoor" ? "#F2F0EB" : colour;
    return this.cachedFinish(`doorPlain:${leafColour}`, () => this.physicalFromTextures(createPlainTextures(leafColour, 0.02), { roughness: 0.5, clearcoat: 0.3 }));
  }

  frame(colour: string): MeshPhysicalMaterial {
    return this.cachedPlain(`frame:${colour}`, () => new MeshPhysicalMaterial({ color: new Color(colour), roughness: 0.42, metalness: 0.05, clearcoat: 0.3 }));
  }

  glass(): MeshPhysicalMaterial {
    return this.cachedPlain("glass", () => {
      const material = new MeshPhysicalMaterial({ color: new Color("#CFE3E8"), roughness: 0.03, metalness: 0, transparent: true, opacity: 0.22, envMapIntensity: 1.6, side: DoubleSide });
      material.depthWrite = false;
      return material;
    });
  }

  /**
   * Mirror glass. It reflects the studio's light environment, not the real room (a true reflection needs an extra
   * render per mirror); a small blue-grey glow keeps it from going black when it faces a dark part of that environment.
   */
  mirror(): MeshStandardMaterial {
    return this.cachedPlain("mirror", () => new MeshStandardMaterial({ color: new Color("#B9C4CA"), roughness: 0.06, metalness: 0.6, envMapIntensity: 2.2, emissive: new Color("#5D6B74"), emissiveIntensity: 0.35 }));
  }

  metal(colour = "#C8C9CC"): MeshStandardMaterial {
    return this.cachedPlain(`metal:${colour}`, () => new MeshStandardMaterial({ color: new Color(colour), roughness: 0.28, metalness: 1 }));
  }

  mosquitoMesh(): MeshStandardMaterial {
    return this.cachedPlain("mosquitoMesh", () => new MeshStandardMaterial({ color: new Color("#2B2D30"), roughness: 0.9, transparent: true, opacity: 0.5, side: DoubleSide, depthWrite: false }));
  }

  /** Glowing LED strip for cove lights (warm white). Real light output arrives with the lighting stage. */
  coveGlow(colour = "#FFD9A6"): MeshStandardMaterial {
    return this.cachedPlain(`coveGlow:${colour}`, () => this.glowing(new MeshStandardMaterial({ color: new Color(colour), emissive: new Color(colour), emissiveIntensity: 2.4, roughness: 0.6 }), 2.4));
  }

  /** Simple satin laminate for furniture shown as blocks until the furniture stage builds them in detail. */
  furnitureBlock(colour: string): MeshPhysicalMaterial {
    return this.cachedPlain(`furniture:${colour}`, () => new MeshPhysicalMaterial({ color: new Color(colour), roughness: 0.38, clearcoat: 0.45, clearcoatRoughness: 0.2 }));
  }

  fabric(colour: string): MeshStandardMaterial {
    return this.cachedPlain(`fabric:${colour}`, () => new MeshStandardMaterial({ color: new Color(colour), roughness: 0.96 }));
  }

  selectionFill(): MeshBasicMaterial {
    return this.cachedPlain("selectionFill", () => new MeshBasicMaterial({ color: new Color(SELECTION_COLOUR), transparent: true, opacity: 0.16, depthWrite: false, side: DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 }));
  }

  selectionLine(): LineBasicMaterial {
    return this.cachedPlain("selectionLine", () => new LineBasicMaterial({ color: new Color(SELECTION_COLOUR), depthTest: false, transparent: true }));
  }

  /**
   * Shutter material for a finish. Wood veneer shows grain, fluted shows grooves, glossy finishes get clearcoat.
   * A brand swatch's catalogue photo is loaded in the background and laid over the shutter at real sheet size.
   */
  shutter(look: ShutterLook): FinishMaterial {
    const surface = SHUTTER_SURFACE[look.finishKind] ?? SHUTTER_SURFACE.laminateMatt;
    return this.cachedFinish(`shutter:${look.finishKind}:${look.colour}:${look.textureImageUrl}`, () => {
      let finish: FinishMaterial;
      if (look.finishKind === "woodVeneer") {
        finish = this.physicalFromTextures(createPlankTextures(look.colour, 2440, 305, { isVertical: true, grooveDepth: 0.6, seed: 83 }), { roughness: 1, clearcoat: surface.clearcoat, clearcoatRoughness: surface.clearcoatRoughness, normalStrength: 0.5 });
      } else if (look.finishKind === "fluted") {
        finish = this.physicalFromTextures(createPlankTextures(look.colour, 2400, 32, { isVertical: true, grooveDepth: 9, seed: 89 }), { roughness: 1, normalStrength: 1.4 });
      } else {
        finish = this.physicalFromTextures(createPlainTextures(look.colour, 0.015), { roughness: surface.roughness, clearcoat: surface.clearcoat, clearcoatRoughness: surface.clearcoatRoughness });
      }
      if (look.textureImageUrl) this.applyCatalogueImage(finish.material, look.textureImageUrl);
      return finish;
    });
  }

  /** A product photo stretched over a face of width × height mm whose bottom edge is `bottom` mm (face UVs are in mm). */
  productPhoto(imageUrl: string, width: number, height: number, bottom: number): MeshStandardMaterial {
    return this.cachedPlain(`productPhoto:${imageUrl}:${width}:${height}:${bottom}`, () => {
      const material = new MeshStandardMaterial({ color: new Color("#E5E7EB"), roughness: 0.55 });
      this.textureLoader.load(
        imageUrl,
        (photo) => {
          if (this.isDisposed) {
            photo.dispose();
            return;
          }
          photo.colorSpace = SRGBColorSpace;
          photo.repeat.set(1 / Math.max(1, width), 1 / Math.max(1, height));
          photo.offset.set(0, -bottom / Math.max(1, height));
          photo.anisotropy = this.maximumAnisotropy;
          this.textures.add(photo);
          material.map = photo;
          material.color.set("#FFFFFF");
          material.needsUpdate = true;
          this.onTextureLoaded();
        },
        undefined,
        () => {
          // A grey face stays when the photo cannot be loaded (bad link or CORS).
        }
      );
      return material;
    });
  }

  // private applyCatalogueImage(material: MeshStandardMaterial, imageUrl: string): void {
  //   this.textureLoader.load(
  //     imageUrl,
  //     (photo) => {
  //       if (this.isDisposed) {
  //         photo.dispose();
  //         return;
  //       }
  //       photo.colorSpace = SRGBColorSpace;
  //       photo.wrapS = RepeatWrapping;
  //       photo.wrapT = RepeatWrapping;
  //       photo.repeat.set(1 / SHEET_WIDTH, 1 / SHEET_HEIGHT);
  //       photo.anisotropy = this.maximumAnisotropy;
  //       this.textures.add(photo);
  //       material.map = photo;
  //       material.color.set("#FFFFFF");
  //       material.needsUpdate = true;
  //       this.onTextureLoaded();
  //     },
  //     undefined,
  //     () => {
  //       // The plain colour stays when the photo cannot be loaded (bad link or CORS); nothing else to do.
  //     }
  //   );
  // }

  private applyCatalogueImage(material: MeshStandardMaterial, imageUrl: string): void {
    loadMaterialTexture(imageUrl).then((texture) => {
      if (this.isDisposed || !texture) return;

      texture.colorSpace = SRGBColorSpace;
      texture.anisotropy = this.maximumAnisotropy;
      this.textures.add(texture);

      material.map = texture;
      material.color.set("#FFFFFF");
      material.needsUpdate = true;
      this.onTextureLoaded();
    });
  }

  /** Carcass board: matt laminate liner. */
  carcass(colour: string): MeshPhysicalMaterial {
    return this.cachedPlain(`carcass:${colour}`, () => new MeshPhysicalMaterial({ color: new Color(colour), roughness: 0.7, envMapIntensity: 0.6 }));
  }

  /** Kitchen worktop: granite with crystals, or quartz (fine speckle, polished). */
  countertop(materialType: string, colour: string): FinishMaterial {
    if (materialType === "quartz") {
      return this.cachedFinish(`quartz:${colour}`, () => this.physicalFromTextures(createVitrifiedTextures(colour, 3000, 3000), { roughness: 1, clearcoat: 0.8, clearcoatRoughness: 0.05, normalStrength: 0.1 }));
    }
    return this.floor({ finishType: "granite", colour, tileWidth: 3000, tileHeight: 3000 });
  }

  /** Wood for loose furniture (tables, legs, frames): horizontal grain, satin. */
  wood(colour: string): FinishMaterial {
    return this.cachedFinish(`wood:${colour}`, () => this.physicalFromTextures(createPlankTextures(colour, 2000, 400, { isVertical: false, grooveDepth: 0.4, seed: 97 }), { roughness: 1, clearcoat: 0.3, clearcoatRoughness: 0.3, normalStrength: 0.4 }));
  }

  /** Glazed ceramic (pots, sanitaryware, appliances in white). */
  ceramic(colour: string): MeshPhysicalMaterial {
    return this.cachedPlain(`ceramic:${colour}`, () => new MeshPhysicalMaterial({ color: new Color(colour), roughness: 0.25, clearcoat: 0.6, clearcoatRoughness: 0.1 }));
  }

  /** Painted or brushed appliance body. */
  appliance(colour: string): MeshPhysicalMaterial {
    const isSteel = colour.toUpperCase() === "#B8BEC7";
    return this.cachedPlain(`appliance:${colour}`, () => new MeshPhysicalMaterial({ color: new Color(colour), roughness: isSteel ? 0.32 : 0.3, metalness: isSteel ? 0.85 : 0.1, clearcoat: isSteel ? 0 : 0.5 }));
  }

  foliage(colour = "#3F7D3A"): MeshStandardMaterial {
    return this.cachedPlain(`foliage:${colour}`, () => new MeshStandardMaterial({ color: new Color(colour), roughness: 0.75 }));
  }

  /** TV and screen glass: near-black gloss with a faint blue glow. */
  screen(): MeshPhysicalMaterial {
    return this.cachedPlain("screen", () => new MeshPhysicalMaterial({ color: new Color("#05070B"), roughness: 0.05, clearcoat: 1, emissive: new Color("#0B1A33"), emissiveIntensity: 0.6 }));
  }

  /** Lamp shade glowing softly from inside. */
  lampShade(colour: string): MeshStandardMaterial {
    return this.cachedPlain(`shade:${colour}`, () => this.glowing(new MeshStandardMaterial({ color: new Color(colour), roughness: 0.9, emissive: new Color("#FFE2B0"), emissiveIntensity: 0.35, side: DoubleSide }), 0.35));
  }

  private glowing(material: MeshStandardMaterial, fullGlow: number): MeshStandardMaterial {
    this.glowMaterials.set(material, fullGlow);
    material.emissiveIntensity = fullGlow * this.glowLevel;
    return material;
  }

  /** 0 = lights look switched off (day), 1 = normal glow, above 1 for night. Updates every glowing material at once. */
  setGlowLevel(level: number): void {
    if (Math.abs(level - this.glowLevel) < 0.001) return;
    this.glowLevel = level;
    for (const [material, fullGlow] of this.glowMaterials) material.emissiveIntensity = fullGlow * level;
  }

  /** White powder-coated body of a light fitting or fan. */
  fittingBody(colour = "#F2F2F0"): MeshStandardMaterial {
    return this.cachedPlain(`fittingBody:${colour}`, () => new MeshStandardMaterial({ color: new Color(colour), roughness: 0.45, metalness: 0.25 }));
  }

  /** The lit face of a fitting (diffuser, bulb, strip) at its colour temperature; plain white when switched off. */
  fittingGlow(colour: string, isSwitchedOn: boolean): MeshStandardMaterial {
    if (!isSwitchedOn) return this.cachedPlain("fittingOff", () => new MeshStandardMaterial({ color: new Color("#ECEBE6"), roughness: 0.3 }));
    return this.cachedPlain(`fittingGlow:${colour}`, () => this.glowing(new MeshStandardMaterial({ color: new Color(colour), emissive: new Color(colour), emissiveIntensity: 3, roughness: 0.3, toneMapped: false }), 3));
  }

  /** Switch and socket plates: white gloss; `dark` for rockers, socket holes and grilles. */
  switchPlate(dark = false): MeshStandardMaterial {
    return this.cachedPlain(dark ? "switchPlateDark" : "switchPlate", () => new MeshStandardMaterial({ color: new Color(dark ? "#3A3D44" : "#F7F7F5"), roughness: dark ? 0.6 : 0.22 }));
  }

  /** Hanging cords and thin black parts. */
  cord(): MeshStandardMaterial {
    return this.cachedPlain("cord", () => new MeshStandardMaterial({ color: new Color("#1E1F22"), roughness: 0.6 }));
  }

  conflictLine(): LineBasicMaterial {
    return this.cachedPlain("conflictLine", () => new LineBasicMaterial({ color: new Color(CONFLICT_COLOUR), depthTest: false, transparent: true }));
  }

  dispose(): void {
    this.isDisposed = true;
    for (const finish of this.finishMaterials.values()) finish.material.dispose();
    for (const material of this.plainMaterials.values()) material.dispose();
    for (const texture of this.textures) texture.dispose();
    this.finishMaterials.clear();
    this.plainMaterials.clear();
    this.glowMaterials.clear();
    this.textures.clear();
  }
}

/** Same as shadeColour but returns #rrggbb, for the texture painters that take hex colours. */
export const shadeColourHex = (hexColour: string, amount: number): string => {
  const rgbText = shadeColour(hexColour, amount);
  const channels = rgbText.match(/\d+/g) ?? ["0", "0", "0"];
  return `#${channels.slice(0, 3).map((channel) => Number(channel).toString(16).padStart(2, "0")).join("")}`;
};
