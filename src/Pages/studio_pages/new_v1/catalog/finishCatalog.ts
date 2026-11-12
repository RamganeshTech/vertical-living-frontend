import type { CeilingType, FloorFinishType, OpeningType, SkirtingMaterial, WallLayerType, WallpaperPattern } from "../types/studio.types";

/** A named colour shown as a swatch. */
export interface ColourOption {
  name: string;
  colour: string;
}

export interface TileSizeOption {
  label: string;
  width: number;
  height: number;
}

export interface WallFinishDefinition {
  layerType: WallLayerType;
  displayName: string;
  description: string;
  colours: ColourOption[];
}

export interface FloorFinishDefinition {
  finishType: FloorFinishType;
  displayName: string;
  description: string;
  colours: ColourOption[];
  /** Tile or plank sizes in mm; empty for finishes without a module (existing floor). */
  moduleSizes: TileSizeOption[];
  defaultWastagePercentage: number;
}

const PAINT_COLOURS: ColourOption[] = [
  { name: "Ivory", colour: "#F1ECE2" },
  { name: "Linen", colour: "#E8DFD0" },
  { name: "Sage", colour: "#A9B89C" },
  { name: "Powder blue", colour: "#BFD0DE" },
  { name: "Teal", colour: "#1F6F78" },
  { name: "Terracotta", colour: "#C66B4B" },
  { name: "Mustard", colour: "#D9A441" },
  { name: "Blush", colour: "#E4B7AE" },
  { name: "Navy", colour: "#24345C" },
  { name: "Emerald", colour: "#1F6B4F" },
  { name: "Charcoal", colour: "#3C3F46" },
  { name: "Warm grey", colour: "#B7AFA3" },
];

const TEXTURE_COLOURS: ColourOption[] = [
  { name: "Stone", colour: "#CFC9BF" },
  { name: "Sand", colour: "#D8C3A0" },
  { name: "Clay", colour: "#B9785A" },
  { name: "Olive", colour: "#7D8455" },
  { name: "Slate", colour: "#5D6670" },
  { name: "Ocean", colour: "#2E6E8E" },
  { name: "Plum", colour: "#6E3B5A" },
  { name: "Concrete", colour: "#9A9893" },
];

const WALLPAPER_COLOURS: ColourOption[] = [
  { name: "Sage leaf", colour: "#B9C7B0" },
  { name: "Mist blue", colour: "#BFD0DE" },
  { name: "Champagne", colour: "#E6D5B8" },
  { name: "Rose", colour: "#D9A6A0" },
  { name: "Forest", colour: "#2F5D4A" },
  { name: "Midnight", colour: "#26304A" },
  { name: "Ochre", colour: "#C99A3C" },
  { name: "Pearl", colour: "#EEE8DC" },
];

const WALL_TILE_COLOURS: ColourOption[] = [
  { name: "Gloss white", colour: "#F3F1EC" },
  { name: "Cream", colour: "#ECE8E1" },
  { name: "Sea green", colour: "#7FB7A8" },
  { name: "Cobalt", colour: "#2D5DA8" },
  { name: "Grey stone", colour: "#9EA3A6" },
  { name: "Terrazzo", colour: "#D7CFC4" },
  { name: "Black gloss", colour: "#26272B" },
  { name: "Sand beige", colour: "#D6C2A4" },
];

const FLUTED_COLOURS: ColourOption[] = [
  { name: "Graphite", colour: "#3C3F46" },
  { name: "Walnut", colour: "#6B4429" },
  { name: "Natural oak", colour: "#B98A55" },
  { name: "Ivory", colour: "#EEE8DC" },
  { name: "Olive", colour: "#5E6B45" },
  { name: "Navy", colour: "#24345C" },
];

const WOOD_COLOURS: ColourOption[] = [
  { name: "Natural oak", colour: "#B98A55" },
  { name: "Teak", colour: "#8A5A2B" },
  { name: "Walnut", colour: "#6B4429" },
  { name: "Ash white", colour: "#D9CBB5" },
  { name: "Smoked oak", colour: "#5A4637" },
  { name: "Wenge", colour: "#3B2A20" },
];

export const WALL_FINISHES: Record<WallLayerType, WallFinishDefinition> = {
  paint: { layerType: "paint", displayName: "Paint", description: "Smooth matt emulsion", colours: PAINT_COLOURS },
  texturePaint: { layerType: "texturePaint", displayName: "Texture paint", description: "Rough sand-finish texture", colours: TEXTURE_COLOURS },
  wallpaper: { layerType: "wallpaper", displayName: "Wallpaper", description: "Printed pattern, choose a design", colours: WALLPAPER_COLOURS },
  wallTiles: { layerType: "wallTiles", displayName: "Wall tiles", description: "Glazed tiles with grout lines", colours: WALL_TILE_COLOURS },
  flutedPanel: { layerType: "flutedPanel", displayName: "Fluted panel", description: "Vertical ribs with real grooves", colours: FLUTED_COLOURS },
  woodPanelling: { layerType: "woodPanelling", displayName: "Wood panelling", description: "Veneer planks with grain", colours: WOOD_COLOURS },
};

export const WALLPAPER_PATTERN_LABELS: Record<WallpaperPattern, string> = {
  damask: "Damask",
  botanical: "Botanical",
  geometric: "Geometric",
  stripes: "Stripes",
};

export const WALL_TILE_SIZES: TileSizeOption[] = [
  { label: "300 × 450", width: 300, height: 450 },
  { label: "300 × 600", width: 300, height: 600 },
  { label: "600 × 600", width: 600, height: 600 },
  { label: "600 × 1200", width: 600, height: 1200 },
];

/** Tiled height choices (mm); 0 means the full wall height. */
export const WALL_TILE_HEIGHTS: { label: string; height: number }[] = [
  { label: "Full height", height: 0 },
  { label: "2400 mm", height: 2400 },
  { label: "2100 mm", height: 2100 },
  { label: "1200 mm dado", height: 1200 },
];

export const FLOOR_FINISHES: Record<FloorFinishType, FloorFinishDefinition> = {
  existing: {
    finishType: "existing",
    displayName: "Existing floor",
    description: "Keep the builder's floor (not priced)",
    colours: [{ name: "Builder grey", colour: "#C9C4BA" }, { name: "Cream", colour: "#ECE8E1" }],
    moduleSizes: [{ label: "600 × 600", width: 600, height: 600 }],
    defaultWastagePercentage: 0,
  },
  vitrified: {
    finishType: "vitrified",
    displayName: "Vitrified tiles",
    description: "Polished double-charge tiles",
    colours: [
      { name: "Ivory", colour: "#EDE6D8" },
      { name: "Beige", colour: "#D8C7AA" },
      { name: "Silver grey", colour: "#B9BABA" },
      { name: "Charcoal", colour: "#4A4B4F" },
      { name: "Wood brown", colour: "#8A6A4E" },
    ],
    moduleSizes: [
      { label: "600 × 600", width: 600, height: 600 },
      { label: "800 × 800", width: 800, height: 800 },
      { label: "600 × 1200", width: 600, height: 1200 },
    ],
    defaultWastagePercentage: 8,
  },
  glazedVitrified: {
    finishType: "glazedVitrified",
    displayName: "Glazed vitrified (GVT)",
    description: "High-gloss print with marble look",
    colours: [
      { name: "Statuario look", colour: "#F1EEE8" },
      { name: "Onyx beige", colour: "#E3D3B8" },
      { name: "Grey vein", colour: "#C9CACC" },
      { name: "Emerald onyx", colour: "#3F6B5C" },
      { name: "Nero", colour: "#2B2B2E" },
    ],
    moduleSizes: [
      { label: "600 × 1200", width: 600, height: 1200 },
      { label: "800 × 800", width: 800, height: 800 },
      { label: "800 × 1600", width: 800, height: 1600 },
    ],
    defaultWastagePercentage: 8,
  },
  largeSlab: {
    finishType: "largeSlab",
    displayName: "Large slab",
    description: "1200 × 2400 slabs, thin joints",
    colours: [
      { name: "Calacatta", colour: "#F2EFE9" },
      { name: "Travertine", colour: "#D9C6A6" },
      { name: "Concrete grey", colour: "#A7A6A2" },
      { name: "Armani brown", colour: "#6E5B4C" },
    ],
    moduleSizes: [
      { label: "1200 × 2400", width: 1200, height: 2400 },
      { label: "1600 × 3200", width: 1600, height: 3200 },
    ],
    defaultWastagePercentage: 10,
  },
  antiSkid: {
    finishType: "antiSkid",
    displayName: "Anti-skid tiles",
    description: "Matt textured tiles for wet areas",
    colours: [
      { name: "Grey", colour: "#9FA2A1" },
      { name: "Beige", colour: "#CDBB9C" },
      { name: "Terracotta", colour: "#B5694A" },
      { name: "Slate", colour: "#5D6168" },
    ],
    moduleSizes: [
      { label: "300 × 300", width: 300, height: 300 },
      { label: "400 × 400", width: 400, height: 400 },
      { label: "600 × 600", width: 600, height: 600 },
    ],
    defaultWastagePercentage: 10,
  },
  woodenLaminate: {
    finishType: "woodenLaminate",
    displayName: "Wooden laminate",
    description: "8 mm click planks",
    colours: WOOD_COLOURS,
    moduleSizes: [{ label: "1200 × 195 plank", width: 1200, height: 195 }],
    defaultWastagePercentage: 7,
  },
  spc: {
    finishType: "spc",
    displayName: "SPC flooring",
    description: "Waterproof stone-polymer planks",
    colours: [
      { name: "Light oak", colour: "#C9A77A" },
      { name: "Grey oak", colour: "#9C958B" },
      { name: "Natural ash", colour: "#D2BC98" },
      { name: "Dark walnut", colour: "#5B4130" },
    ],
    moduleSizes: [{ label: "1220 × 180 plank", width: 1220, height: 180 }],
    defaultWastagePercentage: 5,
  },
  marble: {
    finishType: "marble",
    displayName: "Marble",
    description: "Polished natural marble with veins",
    colours: [
      { name: "Statuario white", colour: "#EFEDE9" },
      { name: "Botticino beige", colour: "#E2D4BB" },
      { name: "Emperador brown", colour: "#6F4E37" },
      { name: "Nero Marquina", colour: "#1F1F22" },
      { name: "Verde green", colour: "#2F5546" },
    ],
    moduleSizes: [
      { label: "600 × 1200", width: 600, height: 1200 },
      { label: "1200 × 1800", width: 1200, height: 1800 },
    ],
    defaultWastagePercentage: 12,
  },
  granite: {
    finishType: "granite",
    displayName: "Granite",
    description: "Polished speckled granite",
    colours: [
      { name: "Absolute black", colour: "#1D1D1F" },
      { name: "Tan brown", colour: "#5A3B2E" },
      { name: "Steel grey", colour: "#6E6F72" },
      { name: "Kashmir white", colour: "#DCD6CC" },
      { name: "Red multi", colour: "#8E3B32" },
    ],
    moduleSizes: [
      { label: "600 × 1200", width: 600, height: 1200 },
      { label: "900 × 1800", width: 900, height: 1800 },
    ],
    defaultWastagePercentage: 12,
  },
};

export const SKIRTING_LABELS: Record<SkirtingMaterial, string> = {
  tile: "Tile (matches floor)",
  laminate: "Laminate / wood",
  stone: "Stone (granite)",
  none: "No skirting",
};

export const CEILING_LABELS: Record<CeilingType, { displayName: string; description: string }> = {
  none: { displayName: "No false ceiling", description: "Plain plastered slab" },
  flat: { displayName: "Flat false ceiling", description: "Gypsum board over the whole room" },
  peripheralCove: { displayName: "Peripheral with cove", description: "Lowered band round the walls, cove light inside" },
  floatingIslandCove: { displayName: "Floating island with cove", description: "Lowered island in the middle, light glowing round it" },
};

export const CEILING_COLOURS: ColourOption[] = [
  { name: "Ceiling white", colour: "#F6F4EF" },
  { name: "Warm white", colour: "#F1E9DA" },
  { name: "Soft grey", colour: "#D9D8D4" },
  { name: "Sage", colour: "#C9D3C0" },
  { name: "Sky", colour: "#D3E0EA" },
  { name: "Charcoal", colour: "#3C3F46" },
];

export const FRAME_COLOURS: ColourOption[] = [
  { name: "Teak", colour: "#6B4429" },
  { name: "White uPVC", colour: "#F2F2EF" },
  { name: "Black aluminium", colour: "#24252A" },
  { name: "Champagne aluminium", colour: "#B9A57E" },
  { name: "Walnut", colour: "#4A3222" },
];

export const OPENING_PRODUCTS: Record<OpeningType, { value: string; label: string }[]> = {
  door: [
    { value: "byBuilder", label: "By builder" },
    { value: "flushDoorLaminate", label: "Flush door, laminate" },
    { value: "flushDoorVeneer", label: "Flush door, veneer" },
    { value: "solidWoodPanel", label: "Solid wood panel door" },
    { value: "wpcDoor", label: "WPC door (wet areas)" },
  ],
  window: [
    { value: "byBuilder", label: "By builder" },
    { value: "upvcSliding", label: "uPVC sliding" },
    { value: "upvcCasement", label: "uPVC casement" },
    { value: "aluminiumSliding", label: "Aluminium sliding" },
    { value: "teakCasement", label: "Teak casement" },
  ],
  slidingDoor: [
    { value: "byBuilder", label: "By builder" },
    { value: "upvcSlidingDoor", label: "uPVC sliding door" },
    { value: "aluminiumSlidingDoor", label: "Aluminium slim sliding door" },
  ],
  ventilator: [
    { value: "byBuilder", label: "By builder" },
    { value: "louvredVentilator", label: "Louvred glass ventilator" },
    { value: "exhaustVentilator", label: "Ventilator with exhaust cut-out" },
  ],
  openArch: [
    { value: "byBuilder", label: "By builder" },
    { value: "woodenFrameArch", label: "Wooden frame on arch" },
  ],
};

/** Standard new-opening sizes (mm). */
export const NEW_OPENING_DEFAULTS: Record<OpeningType, { width: number; height: number; sillHeight: number; code: string }> = {
  door: { width: 900, height: 2100, sillHeight: 0, code: "D" },
  window: { width: 1200, height: 1200, sillHeight: 900, code: "W" },
  slidingDoor: { width: 1800, height: 2100, sillHeight: 0, code: "SD" },
  ventilator: { width: 600, height: 450, sillHeight: 1650, code: "V" },
  openArch: { width: 1200, height: 2100, sillHeight: 0, code: "A" },
};
