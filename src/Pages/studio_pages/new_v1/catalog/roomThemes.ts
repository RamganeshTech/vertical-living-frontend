import type { CeilingType, FloorFinishType, RoomKind, SkirtingMaterial, WallLabel, WallLayerType, WallpaperPattern } from "../types/studio.types";

/** One wall's look. Tiles may stop at `tiledHeight` (0 = full height); the wall above is painted `paintAboveColour`. */
export interface WallFinishChoice {
  layerType: WallLayerType;
  colour: string;
  wallpaperPattern: WallpaperPattern | null;
  tileWidth: number;
  tileHeight: number;
  tiledHeight: number;
  paintAboveColour: string;
}

export interface FloorFinishChoice {
  finishType: FloorFinishType;
  colour: string;
  tileWidth: number;
  tileHeight: number;
  skirtingMaterial: SkirtingMaterial;
  skirtingHeight: number;
}

export interface CeilingFinishChoice {
  ceilingType: CeilingType;
  colour: string;
  dropBelowWallHeight: number;
  bandWidth: number;
  hasCoveLight: boolean;
}

export interface RoomTheme {
  walls: Record<WallLabel, WallFinishChoice>;
  floor: FloorFinishChoice;
  ceiling: CeilingFinishChoice;
}

export const DEFAULT_PAINT_COLOUR = "#F1ECE2";

export const paintFinish = (colour: string): WallFinishChoice => ({
  layerType: "paint",
  colour,
  wallpaperPattern: null,
  tileWidth: 0,
  tileHeight: 0,
  tiledHeight: 0,
  paintAboveColour: DEFAULT_PAINT_COLOUR,
});

const textureFinish = (colour: string): WallFinishChoice => ({ ...paintFinish(colour), layerType: "texturePaint" });
const wallpaperFinish = (colour: string, wallpaperPattern: WallpaperPattern): WallFinishChoice => ({ ...paintFinish(colour), layerType: "wallpaper", wallpaperPattern });
const flutedFinish = (colour: string): WallFinishChoice => ({ ...paintFinish(colour), layerType: "flutedPanel" });
const woodFinish = (colour: string): WallFinishChoice => ({ ...paintFinish(colour), layerType: "woodPanelling" });
const tileFinish = (colour: string, tileWidth: number, tileHeight: number, tiledHeight: number, paintAboveColour = DEFAULT_PAINT_COLOUR): WallFinishChoice => ({
  ...paintFinish(colour),
  layerType: "wallTiles",
  tileWidth,
  tileHeight,
  tiledHeight,
  paintAboveColour,
});

const floor = (finishType: FloorFinishType, colour: string, tileWidth: number, tileHeight: number, skirtingMaterial: SkirtingMaterial): FloorFinishChoice => ({
  finishType,
  colour,
  tileWidth,
  tileHeight,
  skirtingMaterial,
  skirtingHeight: skirtingMaterial === "none" ? 0 : 100,
});

const ceiling = (ceilingType: CeilingType, colour = "#F6F4EF", hasCoveLight = ceilingType === "peripheralCove" || ceilingType === "floatingIslandCove"): CeilingFinishChoice => ({
  ceilingType,
  colour,
  dropBelowWallHeight: ceilingType === "none" ? 0 : 300,
  bandWidth: 600,
  hasCoveLight,
});

const walls = (wallA: WallFinishChoice, wallB: WallFinishChoice, wallC: WallFinishChoice, wallD: WallFinishChoice): Record<WallLabel, WallFinishChoice> => ({ A: wallA, B: wallB, C: wallC, D: wallD });

/** A colourful starting look per room type, so a new room never shows as plain grey or white. Wall A is the feature wall. */
export const ROOM_THEMES: Record<RoomKind, RoomTheme> = {
  living: {
    walls: walls(flutedFinish("#3C3F46"), textureFinish("#CFC9BF"), paintFinish("#E8DFD0"), paintFinish("#E8DFD0")),
    floor: floor("marble", "#EFEDE9", 600, 1200, "stone"),
    ceiling: ceiling("peripheralCove"),
  },
  dining: {
    walls: walls(woodFinish("#B98A55"), paintFinish("#A9B89C"), paintFinish(DEFAULT_PAINT_COLOUR), paintFinish(DEFAULT_PAINT_COLOUR)),
    floor: floor("glazedVitrified", "#F1EEE8", 600, 1200, "tile"),
    ceiling: ceiling("floatingIslandCove"),
  },
  kitchen: {
    walls: walls(tileFinish("#7FB7A8", 300, 600, 2100), paintFinish(DEFAULT_PAINT_COLOUR), paintFinish(DEFAULT_PAINT_COLOUR), tileFinish("#7FB7A8", 300, 600, 2100)),
    floor: floor("vitrified", "#D8C7AA", 600, 600, "tile"),
    ceiling: ceiling("flat"),
  },
  bedroom: {
    walls: walls(wallpaperFinish("#B9C7B0", "botanical"), paintFinish(DEFAULT_PAINT_COLOUR), textureFinish("#D8C3A0"), paintFinish(DEFAULT_PAINT_COLOUR)),
    floor: floor("woodenLaminate", "#B98A55", 1200, 195, "laminate"),
    ceiling: ceiling("floatingIslandCove"),
  },
  kidsRoom: {
    walls: walls(wallpaperFinish("#BFD0DE", "geometric"), paintFinish("#D9A441"), paintFinish(DEFAULT_PAINT_COLOUR), paintFinish("#BFD0DE")),
    floor: floor("woodenLaminate", "#D9CBB5", 1200, 195, "laminate"),
    ceiling: ceiling("peripheralCove"),
  },
  study: {
    walls: walls(paintFinish("#1F6F78"), woodFinish("#B98A55"), paintFinish(DEFAULT_PAINT_COLOUR), paintFinish(DEFAULT_PAINT_COLOUR)),
    floor: floor("spc", "#C9A77A", 1220, 180, "laminate"),
    ceiling: ceiling("flat"),
  },
  foyer: {
    walls: walls(woodFinish("#8A5A2B"), paintFinish("#E8DFD0"), paintFinish("#E8DFD0"), paintFinish("#E8DFD0")),
    floor: floor("marble", "#E2D4BB", 600, 1200, "stone"),
    ceiling: ceiling("peripheralCove"),
  },
  pooja: {
    walls: walls(woodFinish("#8A5A2B"), paintFinish("#F1E3C6"), paintFinish("#F1E3C6"), paintFinish("#F1E3C6")),
    floor: floor("marble", "#EFEDE9", 600, 1200, "stone"),
    ceiling: ceiling("floatingIslandCove", "#F1E9DA"),
  },
  utility: {
    walls: walls(tileFinish("#ECE8E1", 300, 450, 1200), paintFinish(DEFAULT_PAINT_COLOUR), paintFinish(DEFAULT_PAINT_COLOUR), paintFinish(DEFAULT_PAINT_COLOUR)),
    floor: floor("antiSkid", "#9FA2A1", 300, 300, "tile"),
    ceiling: ceiling("none"),
  },
  bathroom: {
    walls: walls(tileFinish("#2D5DA8", 300, 600, 2100), tileFinish("#F3F1EC", 300, 600, 2100), tileFinish("#F3F1EC", 300, 600, 2100), tileFinish("#F3F1EC", 300, 600, 2100)),
    floor: floor("antiSkid", "#5D6168", 300, 300, "none"),
    ceiling: ceiling("flat", "#F6F4EF", false),
  },
  balcony: {
    walls: walls(textureFinish("#C66B4B"), paintFinish(DEFAULT_PAINT_COLOUR), paintFinish(DEFAULT_PAINT_COLOUR), paintFinish(DEFAULT_PAINT_COLOUR)),
    floor: floor("antiSkid", "#B5694A", 400, 400, "tile"),
    ceiling: ceiling("none"),
  },
  lift: {
    // walls: walls(textureFinish("#C66B4B"), paintFinish(DEFAULT_PAINT_COLOUR), paintFinish(DEFAULT_PAINT_COLOUR), paintFinish(DEFAULT_PAINT_COLOUR)),
    walls: walls(tileFinish("#ECE8E1", 300, 450, 1200), paintFinish(DEFAULT_PAINT_COLOUR), paintFinish(DEFAULT_PAINT_COLOUR), paintFinish(DEFAULT_PAINT_COLOUR)),
    floor: floor("antiSkid", "#B5694A", 400, 400, "tile"),
    ceiling: ceiling("none"),
  },
  other: {
    walls: walls(paintFinish("#A9B89C"), paintFinish(DEFAULT_PAINT_COLOUR), paintFinish(DEFAULT_PAINT_COLOUR), paintFinish(DEFAULT_PAINT_COLOUR)),
    floor: floor("vitrified", "#EDE6D8", 600, 600, "tile"),
    ceiling: ceiling("flat"),
  },
};

/** Shutter colour shown for a room's furniture until a finish is chosen (the furniture stage adds full finishes). */
export const DEFAULT_SHUTTER_COLOURS: Record<RoomKind, string> = {
  kitchen: "#C8102E",
  bedroom: "#B98A55",
  kidsRoom: "#1F4FD8",
  living: "#6B4429",
  dining: "#8FA98B",
  foyer: "#8A5A2B",
  study: "#2E3440",
  pooja: "#8A5A2B",
  utility: "#8FA98B",
  bathroom: "#B98A55",
  balcony: "#B98A55",
  lift: "#B98A55",
  other: "#B98A55",
};
