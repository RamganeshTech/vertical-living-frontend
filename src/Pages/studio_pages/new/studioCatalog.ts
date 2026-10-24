import type { OpKind, Wall } from "./planReader";

/* ---------- option lists, copied from the HTML prototype ---------- */
export type Shutter = "std" | "glass" | "open";
type Swatch = [string, string];


export type QuantityBasis = "fixed" | "wall_area" | "floor_area" | "run_length";
export type PriceSource = "none" | "library" | "manual";

export type Attributes = Record<string, unknown>;
export type DataSource = "extracted" | "manual" | "edited";

export interface PlanBox { page: number; x: number; y: number; width: number; height: number; scale?: number }

/** A chosen material or part with its price and quantity. Money is in paise. */
export interface PricedMaterial {
  materialId?: string;
  name?: string;
  productCode?: string;
  textureUrl?: string;
  unitPrice: number;
  priceUnit: string;
  quantity: number;
  quantityBasis: QuantityBasis;
  currency: string;
  priceSource: PriceSource;
  pricedAt?: string;
  note?: string;
}

/** Same formula as the backend, so 3D and saved totals agree. A missing material adds nothing. */
export const lineTotal = (m?: Pick<PricedMaterial, "unitPrice" | "quantity">) => (m ? Math.round(m.unitPrice * m.quantity) : 0);

export interface Accessory {
  id: string;
  key: string;              // catalog key, e.g. "hyd", "led"
  name?: string;
  accessoryType?: string;   // "handle" | "light" | "fitting" ...
  attachedTo?: string;
  colorHex?: string;
  material?: PricedMaterial;
  attributes?: Attributes;
}

/** One covering on a wall. endHeight 0 = up to the ceiling. */
export interface WallLayer {
  id: string;
  layerType: string;        // paint | texture | wallpaper | tile | fluted | wood ...
  startHeight: number;
  endHeight: number;
  colorHex?: string;
  pattern?: string;
  material?: PricedMaterial;
  attributes?: Attributes;
}

export interface RoomWall {
  id: string;
  label: Wall;
    length?: number;
  height?: number;
  layers: WallLayer[];      // bottom to top; empty = existing wall
    attributes?: Attributes;

}

export const SHUT: Record<Shutter, string> = { std: "Standard", glass: "Glass", open: "Open" };
export const CARCASS: Record<string, string> = { ply_bwp: "BWP plywood", ply_mr: "MR plywood", hdhmr: "HDHMR" };
export const FINISH: Record<string, string> = { f_lam: "Laminate, matt", f_lamg: "Laminate, gloss", f_mem: "Membrane", f_acr: "Acrylic", f_pu: "PU paint", f_ven: "Wood veneer", f_lacq: "Lacquered glass", f_flut: "Fluted" };
// export const FINISH_LOOK: Record<string, { rough: number; clear: number; metal?: number }> = {
export const FINISH_LOOK: Record<string, { roughness: number; clearcoat: number; metalness?: number }> = {

  f_lam: { roughness: 0.62, clearcoat: 0 }, f_lamg: { roughness: 0.14, clearcoat: 0.6 }, f_mem: { roughness: 0.38, clearcoat: 0.2 }, f_acr: { roughness: 0.07, clearcoat: 1 },
  f_pu: { roughness: 0.22, clearcoat: 0.7 }, f_ven: { roughness: 0.42, clearcoat: 0.35 }, f_lacq: { roughness: 0.04, clearcoat: 1, metalness: 0.1 }, f_flut: { roughness: 0.5, clearcoat: 0 },
};
export const TOPS: Record<string, string> = { none: "No countertop", top_gr: "Granite", top_qz: "Quartz" };
export const WFIN: Record<string, string> = { none: "Existing / none", paint: "Paint", texture: "Texture paint", wallpaper: "Wallpaper", tile: "Wall tiles", fluted: "Fluted panel", wood: "Wood panelling" };
export const WPAT: Record<string, string> = { damask: "Damask", botanical: "Botanical", geometric: "Geometric", stripes: "Stripes" };
export const WTILE: Record<string, string> = { t300x450: "300 × 450", t300x600: "300 × 600" };
export const TILEH: Record<string, string> = { "0": "Full height", "2400": "Up to 2400 mm", "2100": "Up to 2100 mm", "1200": "Up to 1200 mm (dado)" };

export const FCOL: Record<string, Swatch[]> = {
  TILE: [["Statuario White", "#ECE8E1"], ["Crema Beige", "#D8C7A9"], ["Cement Grey", "#A9A8A3"], ["Charcoal", "#45464A"], ["Terracotta", "#B4654A"], ["Sage", "#AFBFA6"]],
  WOOD: [["Natural Oak", "#B98A55"], ["Teak", "#8A5A2B"], ["Walnut", "#6B4429"], ["Ash Grey", "#9A948B"]],
  MARB: [["Statuario", "#F3F0EA"], ["Botticino", "#E3D4BA"], ["Emperador", "#6A4B3A"], ["Nero Marquina", "#2A2A2D"]],
  GRAN: [["Black Galaxy", "#1D1C21"], ["Tan Brown", "#5A3E33"], ["Steel Grey", "#6C6E73"], ["Kashmir White", "#D9D4CB"]],
};
// export const FLOORS: Record<string, { n: string; col?: string }> = {
export const FLOORS: Record<string, { name: string; colorGroup?: string }> = {

  none: { name: "Existing floor" },
  vit: { name: "Vitrified tile 600 × 600", colorGroup: "TILE" }, gvt: { name: "Glazed vitrified tile 600 × 1200", colorGroup: "TILE" },
  slab: { name: "Large slab tile 800 × 1600", colorGroup: "TILE" }, anti: { name: "Anti-skid tile 300 × 300 (bath, balcony)", colorGroup: "TILE" },
  wood: { name: "Wooden laminate, 8 mm", colorGroup: "WOOD" }, spc: { name: "SPC vinyl plank, 5 mm (waterproof)", colorGroup: "WOOD" },
  marble: { name: "Italian marble", colorGroup: "MARB" }, granite: { name: "Granite", colorGroup: "GRAN" },
};
// export const fcList = (f: string): Swatch[] => FCOL[FLOORS[f]?.col ?? ""] ?? FCOL.TILE;
export const fcList = (f: string): Swatch[] => FCOL[FLOORS[f]?.colorGroup ?? ""] ?? FCOL.TILE;

export const COLORS: Swatch[] = [["Ruby Red", "#C8102E"], ["Cobalt Blue", "#1F4FD8"], ["Emerald", "#0E8F62"], ["Saffron", "#F2A007"], ["Terracotta", "#C2653D"], ["Sage", "#8FA98B"], ["Navy", "#1E2A4A"], ["Graphite", "#2E3440"], ["Frost White", "#EEEDE8"], ["Natural Oak", "#B98A55"], ["Teak", "#8A5A2B"], ["Walnut", "#6B4429"]];
export const WCOL: Swatch[] = [["Ivory", "#F1ECE2"], ["Warm Grey", "#CFC9BF"], ["Sage", "#B9C7B0"], ["Powder Blue", "#BFD0DE"], ["Blush", "#E9C9C1"], ["Terracotta", "#C98466"], ["Mustard", "#D9A441"], ["Charcoal", "#3C3F46"]];
export const WOODS: Swatch[] = [["Natural Oak", "#B98A55"], ["Teak", "#8A5A2B"], ["Walnut", "#6B4429"]];
export const TCOL: Swatch[] = [...FCOL.TILE, ["Ocean Blue", "#5C8DB5"], ["Emerald", "#2F7D62"]];
export const DCOL: Swatch[] = [["Teak", "#8A5A2B"], ["Walnut", "#6B4429"], ["Natural Oak", "#B98A55"], ["Frost White", "#EEEDE8"], ["Graphite", "#2E3440"], ["Sage", "#8FA98B"]];
export const WINCOL: Swatch[] = [["White", "#F2F2EF"], ["Black", "#1E1F22"], ["Wood", "#7A5233"], ["Champagne", "#C9B38A"]];

// export const OPT: Record<OpKind, { n: string; c: string; w: number; h: number; sill: number }> = {
export const OPT: Record<OpKind, { name: string; codePrefix: string; width: number; height: number; sillHeight: number }> = {
  door: { name: "Door", codePrefix: "D", width: 900, height: 2100, sillHeight: 0 },
  window: { name: "Window", codePrefix: "W", width: 1200, height: 1200, sillHeight: 900 },
  slide: { name: "Sliding glass door", codePrefix: "S", width: 1800, height: 2100, sillHeight: 0 },
  vent: { name: "Ventilator", codePrefix: "V", width: 600, height: 450, sillHeight: 1650 },
  arch: { name: "Open archway", codePrefix: "A", width: 1000, height: 2100, sillHeight: 0 },
};


export interface UnitType {
  name: string; group: string; row: "L" | "U";   // L = floor row, U = upper row
  height: number; depth: number; heightFromFloor: number; // mm
  shelfCount?: number;                           // shelves inside
  drawerCount?: number;                          // drawers: a drawer unit has no shutters
  hasCountertop?: 1; hasSink?: 1; hasTvPanel?: 1; blindWidth?: number; hasHangingRod?: 1; headboardHeight?: number;
  unitKind?: "bed" | "study" | "mirror";         // beds, study table and mirror have no shutters either
  defaults?: { shutter?: Shutter; accessories?: string[] };
}


const ut = (name: string, group: string, row: "L" | "U", height: number, depth: number, heightFromFloor: number, o: Partial<UnitType> = {}): UnitType => ({ name, group, row, height, depth, heightFromFloor, ...o });

export const TYPES: Record<string, UnitType> = {
  base: ut("Base unit", "Kitchen", "L", 720, 560, 100, { shelfCount: 1, hasCountertop: 1 }),
  sink: ut("Sink unit", "Kitchen", "L", 720, 560, 100, { shelfCount: 0, hasCountertop: 1, hasSink: 1 }),
  drawer: ut("Drawer unit", "Kitchen", "L", 720, 560, 100, { shelfCount: 0, hasCountertop: 1, drawerCount: 3 }),
  corner: ut("Corner unit (blind)", "Kitchen", "L", 720, 560, 100, { shelfCount: 1, hasCountertop: 1, blindWidth: 600 }),
  ucorner: ut("Wall corner unit", "Kitchen", "U", 720, 350, 1450, { shelfCount: 1, blindWidth: 350 }),
  robe: ut("Wardrobe", "Bedroom", "L", 2100, 600, 100, { shelfCount: 3, hasHangingRod: 1 }),
  bed_s: ut("Single bed with storage", "Bedroom", "L", 450, 2000, 0, { unitKind: "bed", headboardHeight: 1000, defaults: { accessories: ["hyd"] } }),
  bed_q: ut("Queen bed with storage", "Bedroom", "L", 450, 2050, 0, { unitKind: "bed", headboardHeight: 1100, defaults: { accessories: ["hyd"] } }),
  bed_k: ut("King bed with storage", "Bedroom", "L", 450, 2100, 0, { unitKind: "bed", headboardHeight: 1150, defaults: { accessories: ["hyd"] } }),
  side: ut("Bedside table", "Bedroom", "L", 450, 400, 100, { drawerCount: 2 }),
  dresser: ut("Dressing unit", "Bedroom", "L", 650, 420, 100, { drawerCount: 3 }),
  tv: ut("TV unit (wall-hung)", "Living & dining", "L", 400, 400, 250, { shelfCount: 1, hasTvPanel: 1 }),
  book: ut("Bookshelf", "Living & dining", "L", 2100, 350, 100, { shelfCount: 5, defaults: { shutter: "open" } }),
  crockery: ut("Crockery unit", "Living & dining", "L", 2100, 450, 100, { shelfCount: 4, defaults: { shutter: "glass" } }),
  pooja: ut("Pooja unit", "Living & dining", "L", 2100, 450, 100, { shelfCount: 2, defaults: { shutter: "open", accessories: ["led"] } }),
  shoe: ut("Shoe rack (wall-hung)", "Foyer", "L", 900, 350, 150, { shelfCount: 3 }),
  bench: ut("Seating bench", "Foyer", "L", 350, 400, 100, { drawerCount: 1, defaults: { accessories: ["cush"] } }),
  mirror: ut("Mirror panel", "Foyer", "U", 900, 20, 1100, { unitKind: "mirror" }),
  study: ut("Study table", "Study", "L", 750, 600, 0, { unitKind: "study", defaults: { accessories: ["cable"] } }),
  tall: ut("Tall storage unit", "Storage", "L", 2100, 560, 100, { shelfCount: 4 }),
  wall: ut("Wall unit", "Storage", "U", 720, 350, 1450, { shelfCount: 1 }),
  loft: ut("Loft", "Storage", "U", 600, 600, 2250, { shelfCount: 0 }),
  shelf: ut("Wall shelf (open)", "Storage", "U", 300, 250, 1500, { shelfCount: 0, defaults: { shutter: "open" } }),
};
export const GROUPS = ["Kitchen", "Bedroom", "Living & dining", "Foyer", "Study", "Storage"];
export const KIND_GROUP: Record<string, string> = { kitchen: "Kitchen", bedroom: "Bedroom", kids: "Bedroom", living: "Living & dining", dining: "Living & dining", foyer: "Foyer", study: "Study" };
export const DEF_W: Record<string, number> = { sink: 900, corner: 900, ucorner: 600, robe: 1200, bed_s: 1000, bed_q: 1650, bed_k: 1800, side: 450, dresser: 900, tv: 1200, book: 900, crockery: 900, pooja: 900, shoe: 900, bench: 900, mirror: 600, study: 1200, loft: 1200, shelf: 900 };

/** accessory name and the unit types it fits */
export const ACC: Record<string, [string, string[]]> = {
  cutlery: ["Cutlery organiser", ["drawer"]], plate: ["Plate and cup basket", ["base", "drawer"]], bottle: ["Bottle pull-out", ["base"]],
  waste: ["Waste bin pull-out", ["sink"]], sinktray: ["Aluminium sink tray", ["sink"]], magic: ["Magic corner", ["corner"]],
  swing: ["Swing-out corner", ["corner"]], carousel: ["Carousel, ¾ round", ["corner"]], pantry: ["Tall pantry pull-out", ["tall"]],
  ovenh: ["Oven / microwave housing", ["tall"]], lift: ["Lift-up flap fitting", ["wall", "ucorner", "loft"]],
  led: ["LED profile light", ["wall", "ucorner", "robe", "tall", "loft", "tv", "book", "crockery", "pooja", "shelf", "shoe"]],
  trouser: ["Trouser pull-out", ["robe"]], mirror: ["Inside-door mirror", ["robe"]], intdr: ["Internal drawers, set of 2", ["robe"]],
  tie: ["Tie and belt rack", ["robe"]], hyd: ["Hydraulic bed lift", ["bed_s", "bed_q", "bed_k"]], uph: ["Upholstered headboard", ["bed_s", "bed_q", "bed_k"]],
  cush: ["Bench cushion", ["bench"]], cable: ["Cable management kit", ["tv", "study"]],
};

/** which controls a unit type gets: the same conditions the HTML uses */
export function unitRules(type: string) {
  const T = TYPES[type];
  return {
    shutter: !T.drawerCount && !T.unitKind,
    accessories: Object.entries(ACC).filter(([, v]) => v[1].includes(type)).map(([key, v]) => ({ key, label: v[0] })),
    // sizeFields: (T.unitKind === "bed" ? ["h", "d", "head"] : T.unitKind === "study" ? ["h", "d"] : ["h", "d", "y"]) as ("h" | "d" | "y" | "head")[],
    sizeFields: (T.unitKind === "bed" ? ["height", "depth", "headboardHeight"] : T.unitKind === "study" ? ["height", "depth"] : ["height", "depth", "heightFromFloor"]) as ("height" | "depth" | "heightFromFloor" | "headboardHeight")[],
    count: (T.unitKind ? null : T.drawerCount ? "drawers" : "shelves") as "drawers" | "shelves" | null,
    rod: type === "robe",
  };
}

/* ---------- loose furniture and decor ---------- */

export interface DecType {
  name: string; group: string; width: number; depth: number; height: number; colors: Swatch[];
  wallMounted?: 1; heightFromFloor?: number; liftHeight?: number; resizableWidth?: 1; isRug?: 1; isRound?: 1;
}
const FABC: Swatch[] = [["Oatmeal", "#CDBFA8"], ["Charcoal", "#3D3F45"], ["Teal", "#1F6F78"], ["Mustard", "#D29A2E"], ["Blush", "#D9A6A0"], ["Navy", "#24345C"]];
const DWOOD: Swatch[] = [["Natural Oak", "#B98A55"], ["Teak", "#8A5A2B"], ["Walnut", "#6B4429"], ["Black", "#24252A"]];
const APPC: Swatch[] = [["Steel", "#B8BEC7"], ["Black", "#24252A"], ["White", "#F2F2EF"]];
const ARTC: Swatch[] = [["Sunset", "#E06C3C"], ["Ocean", "#2B6CB0"], ["Forest", "#2F7D62"], ["Mono", "#3D3F45"]];
const POT: Swatch[] = [["Terracotta", "#B5654A"], ["White", "#EEEDE8"], ["Black", "#24252A"]];
const WHITE: Swatch[] = [["White", "#F4F4F2"]];


const dc = (name: string, group: string, width: number, depth: number, height: number, colors: Swatch[], o: Partial<DecType> = {}): DecType => ({ name, group, width, depth, height, colors, ...o });

export const DEC: Record<string, DecType> = {
  sofa3: dc("3-seater sofa", "Living", 2100, 900, 800, FABC), sofa2: dc("2-seater sofa", "Living", 1500, 900, 800, FABC),
  lsofa: dc("L-shaped sofa", "Living", 2600, 1700, 800, FABC), armchair: dc("Armchair", "Living", 800, 800, 800, FABC),
  coffee: dc("Coffee table", "Living", 1100, 600, 400, DWOOD), coffee_rd: dc("Round coffee table", "Living", 800, 800, 400, DWOOD, { isRound: 1 }),
  side_tbl: dc("Side table", "Living", 450, 450, 550, DWOOD), console: dc("Console table", "Living", 1200, 350, 800, DWOOD),
  ottoman: dc("Ottoman", "Living", 600, 600, 420, FABC), rug_l: dc("Rug, large", "Living", 2400, 1700, 12, FABC, { isRug: 1, resizableWidth: 1 }),
  floor_lamp: dc("Floor lamp", "Living", 450, 450, 1700, APPC, { isRound: 1 }), plant_big: dc("Plant, tall", "Living", 500, 500, 1500, POT, { isRound: 1 }),
  dining4: dc("Dining set, 4 seats", "Dining", 1400, 1500, 780, DWOOD), dining6: dc("Dining set, 6 seats", "Dining", 1900, 1600, 780, DWOOD),
  bar_stools2: dc("Bar stools, pair", "Dining", 950, 450, 760, DWOOD),
  rug_b: dc("Rug, bedroom", "Bedroom", 2000, 1400, 12, FABC, { isRug: 1, resizableWidth: 1 }), bench_end: dc("Bed-end bench", "Bedroom", 1400, 450, 450, FABC),
  lounge_chair: dc("Lounge chair", "Bedroom", 750, 800, 850, FABC), floor_mirror: dc("Floor mirror", "Bedroom", 600, 60, 1700, DWOOD),
  dresser_stool: dc("Dresser stool", "Bedroom", 400, 400, 450, FABC),
  fridge_sd: dc("Refrigerator, single door", "Kitchen and utility", 700, 700, 1750, APPC), fridge_dd: dc("Refrigerator, side-by-side", "Kitchen and utility", 920, 750, 1800, APPC),
  washer: dc("Washing machine", "Kitchen and utility", 600, 600, 850, APPC), microwave: dc("Microwave (on counter)", "Kitchen and utility", 500, 380, 300, APPC, { liftHeight: 920 }),
  chimney: dc("Kitchen chimney", "Kitchen and utility", 900, 480, 650, APPC, { wallMounted: 1, heightFromFloor: 1600 }),
  office_chair: dc("Office chair", "Study", 650, 650, 1100, FABC), table_lamp: dc("Table lamp", "Study", 300, 300, 500, FABC, { liftHeight: 550 }),
  wc: dc("Western WC", "Bathroom", 400, 680, 780, WHITE), basin: dc("Wash basin, wall-hung", "Bathroom", 550, 450, 180, WHITE, { wallMounted: 1, heightFromFloor: 800 }),
  shower: dc("Shower glass partition", "Bathroom", 900, 40, 2000, [["Clear", "#D9EEF3"]]),
  art_l: dc("Wall art, large", "Decor", 1200, 40, 800, ARTC, { wallMounted: 1, heightFromFloor: 1400, resizableWidth: 1 }), art_s: dc("Wall art, small", "Decor", 600, 30, 600, ARTC, { wallMounted: 1, heightFromFloor: 1450 }),
  art_set3: dc("Wall art, set of 3", "Decor", 1500, 30, 500, ARTC, { wallMounted: 1, heightFromFloor: 1450 }), clock: dc("Wall clock", "Decor", 400, 40, 400, DWOOD, { wallMounted: 1, heightFromFloor: 1900 }),
  mirror_rd: dc("Round mirror", "Decor", 700, 30, 700, DWOOD, { wallMounted: 1, heightFromFloor: 1200 }), curtains: dc("Curtains with rod", "Decor", 2000, 120, 2600, FABC, { wallMounted: 1, heightFromFloor: 0, resizableWidth: 1 }),
  ac: dc("Split AC, indoor unit", "Decor", 950, 230, 300, WHITE, { wallMounted: 1, heightFromFloor: 2250 }), tv_wall: dc("TV, wall-mounted", "Decor", 1450, 60, 830, [["Black", "#0B0C10"]], { wallMounted: 1, heightFromFloor: 1000, resizableWidth: 1 }),
  plant_small: dc("Plant, small", "Decor", 350, 350, 700, POT, { isRound: 1 }), bean_bag: dc("Bean bag", "Decor", 800, 800, 700, FABC, { isRound: 1 }),
  toy_box: dc("Toy box", "Decor", 800, 450, 500, [["Sunshine", "#F2B33D"], ["Sky", "#5AA7E0"], ["Mint", "#6CC5A4"]]),
};

export const DGROUPS = ["Living", "Dining", "Bedroom", "Kitchen and utility", "Study", "Bathroom", "Decor"];

export const unitTypeGroups = (row?: "L" | "U", first?: string) =>
  (first ? [first, ...GROUPS.filter((g) => g !== first)] : GROUPS)
    .map((g) => ({ g, items: Object.entries(TYPES).filter(([, t]) => t.group === g && (!row || t.row === row)).map(([k, t]) => [k, t.name] as [string, string]) }))
    .filter((x) => x.items.length);
export const decorGroups = () =>
  DGROUPS.map((g) => ({ g, items: Object.entries(DEC).filter(([, v]) => v.group === g).map(([k, v]) => [k, v.name] as [string, string]) }));


export interface Item {
  id: string;
  category: "unit" | "decor";
  type: string;                       // key in TYPES or DEC
  wall: Wall | "F";                   // "F" = free-standing in the room
  offsetAlongWall: number;            // wall items: mm along the wall from the room's outer corner
  freeX: number; freeZ: number;       // free items: centre (mm)
  rotation: number;                   // free items: turn (0, 90, 180, 270)
  width: number;
  shutter?: Shutter;                  // unit options
  // accessories?: string[];
  accessories: Accessory[];
  attributes?: Attributes;
  material?: PricedMaterial;
  height?: number; depth?: number; heightFromFloor?: number;           // size overrides
  shelfCount?: number; drawerCount?: number; hangingRod?: number; headboardHeight?: number;
  color?: string;                     // loose furniture colour
}

// export interface WallFin { t: string; c: string; p?: string; h?: number }
// export interface Opening { id: string; wall: Wall; t: OpKind; x: number; w: number; h: number; sill: number; code: string; fc: string }

export interface WallFin { finishType: string; color: string; pattern?: string; tiledHeight?: number }
// export interface Opening { id: string; wall: Wall; kind: OpKind; offset: number; width: number; height: number; sillHeight: number; code: string; frameColor: string }
export interface Opening { 
  id: string; wall: Wall; kind: OpKind; offset: number; 
  width: number; height: number; sillHeight: number; 
  code: string; frameColor: string; material?: PricedMaterial
attributes?: Attributes;
source?: DataSource; confidence?: number; estimated?: boolean; rawText?: string;
}


export interface EditRoom {
  id: string; name: string; kind: string;
  width: number; depth: number; height: number; // width (walls A, C), depth (walls B, D), ceiling, all mm
  floorX: number; floorZ: number;               // position on the whole floor, mm
  openings: Opening[]; items: Item[];
  walls: RoomWall[];
  carcass: string; finish: string; furnitureColor: string; countertop: string; // furniture materials, for the whole room
  furnitureMaterial?: PricedMaterial; countertopMaterial?: PricedMaterial;
  floorFinish: string; floorColor: string; floorMaterial?: PricedMaterial;

  zone?: "room" | "non_room"; include?: boolean; notes?: string; planBox?: PlanBox;
source?: DataSource; confidence?: number; estimated?: boolean; rawText?: string;
attributes?: Attributes;
}

/** the unit with this item's own height, depth, shelves and so on applied */
export function eff(it: Item): UnitType {
  const T = TYPES[it.type];
  const o: UnitType = { ...T };

  if (it.height != null) o.height = it.height;
  if (it.depth != null) o.depth = it.depth;
  if (it.heightFromFloor != null) o.heightFromFloor = it.heightFromFloor;
  if (it.headboardHeight != null) o.headboardHeight = it.headboardHeight;
  if (it.shelfCount != null) o.shelfCount = it.shelfCount;
  if (it.drawerCount != null && T.drawerCount) o.drawerCount = it.drawerCount;
  if (it.hangingRod != null) o.hasHangingRod = it.hangingRod ? 1 : undefined;
  return o;
}

export function doorCount(it: Item): number {
  const T = eff(it);

  if (T.drawerCount || T.unitKind || it.shutter === "open") return 0;
  if (T.blindWidth) return 1;
  if (it.type === "robe") return Math.max(1, Math.round(it.width / 450));
  if (it.type === "tv") return Math.max(1, Math.round(it.width / 600));
  return it.width > 600 ? 2 : 1;
}

/** a = along the wall, b = out from the wall, h = height, y = height from the floor */
export function dimsOf(it: Item) {
  if (it.category === "unit") { const T = eff(it); return { a: it.width, b: T.depth, h: T.height, y: T.heightFromFloor }; }
  const D = DEC[it.type];
  return { a: it.width, b: D.depth, h: D.height, y: it.heightFromFloor ?? 0 };
}