// decorCatalog.ts
import type { ColourOption } from "./finishCatalog";

/**
 * Loose furniture, appliances and decor (sofas, tables, rugs, plants, curtains, AC, TV, art…), from the HTML studio.
 * Sizes in mm. `mount` says where an item lives: on the floor, on a wall at `heightFromFloor`, or on a worktop.
 */
export interface DecorCatalogEntry {
  decorType: string;
  displayName: string;
  group: "Living" | "Dining" | "Bedroom" | "Kitchen and utility" | "Study" | "Bathroom" | "Decor";
  width: number;
  depth: number;
  height: number;
  mount: "floor" | "wall";
  heightFromFloor: number;
  colours: ColourOption[];
  /** Rugs lie under other things and never count as overlapping. */
  isRug: boolean;
  /** The width can be changed (rugs, curtains, art, TV). */
  isResizable: boolean;
}

const FABRIC: ColourOption[] = [
  { name: "Oatmeal", colour: "#CDBFA8" },
  { name: "Charcoal", colour: "#3D3F45" },
  { name: "Teal", colour: "#1F6F78" },
  { name: "Mustard", colour: "#D29A2E" },
  { name: "Blush", colour: "#D9A6A0" },
  { name: "Navy", colour: "#24345C" },
  { name: "Olive", colour: "#6F7A45" },
  { name: "Ivory", colour: "#EEE8DC" },
];
const WOOD: ColourOption[] = [
  { name: "Natural oak", colour: "#B98A55" },
  { name: "Teak", colour: "#8A5A2B" },
  { name: "Walnut", colour: "#6B4429" },
  { name: "Black", colour: "#24252A" },
];
const APPLIANCE: ColourOption[] = [
  { name: "Steel", colour: "#B8BEC7" },
  { name: "Black", colour: "#24252A" },
  { name: "White", colour: "#F2F2EF" },
];
const ART: ColourOption[] = [
  { name: "Sunset", colour: "#E06C3C" },
  { name: "Ocean", colour: "#2B6CB0" },
  { name: "Forest", colour: "#2F7D62" },
  { name: "Mono", colour: "#3D3F45" },
];
const POT: ColourOption[] = [
  { name: "Terracotta", colour: "#B5654A" },
  { name: "White", colour: "#EEEDE8" },
  { name: "Black", colour: "#24252A" },
];
const WHITE: ColourOption[] = [{ name: "White", colour: "#F4F4F2" }];

const item = (
  decorType: string,
  displayName: string,
  group: DecorCatalogEntry["group"],
  size: [number, number, number],
  colours: ColourOption[],
  options: Partial<Pick<DecorCatalogEntry, "mount" | "heightFromFloor" | "isRug" | "isResizable">> = {}
): DecorCatalogEntry => ({
  decorType,
  displayName,
  group,
  width: size[0],
  depth: size[1],
  height: size[2],
  colours,
  mount: options.mount ?? "floor",
  heightFromFloor: options.heightFromFloor ?? 0,
  isRug: options.isRug ?? false,
  isResizable: options.isResizable ?? false,
});

export const DECOR_CATALOG: Record<string, DecorCatalogEntry> = {
  sofaThreeSeater: item("sofaThreeSeater", "3-seater sofa", "Living", [2100, 900, 800], FABRIC),
  sofaTwoSeater: item("sofaTwoSeater", "2-seater sofa", "Living", [1500, 900, 800], FABRIC),
  sofaLShaped: item("sofaLShaped", "L-shaped sofa", "Living", [2600, 1700, 800], FABRIC),
  armchair: item("armchair", "Armchair", "Living", [800, 800, 800], FABRIC),
  coffeeTable: item("coffeeTable", "Coffee table", "Living", [1100, 600, 400], WOOD),
  roundCoffeeTable: item("roundCoffeeTable", "Round coffee table", "Living", [800, 800, 400], WOOD),
  sideTable: item("sideTable", "Side table", "Living", [450, 450, 550], WOOD),
  consoleTable: item("consoleTable", "Console table", "Living", [1200, 350, 800], WOOD),
  largeRug: item("largeRug", "Rug, large", "Living", [2400, 1700, 12], FABRIC, { isRug: true, isResizable: true }),
  floorLamp: item("floorLamp", "Floor lamp", "Living", [450, 450, 1700], APPLIANCE),
  tallPlant: item("tallPlant", "Plant, tall", "Living", [500, 500, 1500], POT),
  diningSetFour: item("diningSetFour", "Dining set, 4 seats", "Dining", [1400, 1500, 780], WOOD),
  diningSetSix: item("diningSetSix", "Dining set, 6 seats", "Dining", [1900, 1600, 780], WOOD),
  bedroomRug: item("bedroomRug", "Rug, bedroom", "Bedroom", [2000, 1400, 12], FABRIC, { isRug: true, isResizable: true }),
  bedEndBench: item("bedEndBench", "Bed-end bench", "Bedroom", [1400, 450, 450], FABRIC),
  loungeChair: item("loungeChair", "Lounge chair", "Bedroom", [750, 800, 850], FABRIC),
  refrigeratorSingleDoor: item("refrigeratorSingleDoor", "Refrigerator, single door", "Kitchen and utility", [700, 700, 1750], APPLIANCE),
  refrigeratorSideBySide: item("refrigeratorSideBySide", "Refrigerator, side-by-side", "Kitchen and utility", [920, 750, 1800], APPLIANCE),
  washingMachine: item("washingMachine", "Washing machine", "Kitchen and utility", [600, 600, 850], APPLIANCE),
  kitchenChimney: item("kitchenChimney", "Kitchen chimney", "Kitchen and utility", [900, 480, 650], APPLIANCE, { mount: "wall", heightFromFloor: 1600 }),
  officeChair: item("officeChair", "Office chair", "Study", [650, 650, 1100], FABRIC),
  westernToilet: item("westernToilet", "Western WC", "Bathroom", [400, 680, 780], WHITE),
  washBasin: item("washBasin", "Wash basin, wall-hung", "Bathroom", [550, 450, 180], WHITE, { mount: "wall", heightFromFloor: 800 }),
  largeWallArt: item("largeWallArt", "Wall art, large", "Decor", [1200, 40, 800], ART, { mount: "wall", heightFromFloor: 1400, isResizable: true }),
  smallWallArt: item("smallWallArt", "Wall art, small", "Decor", [600, 30, 600], ART, { mount: "wall", heightFromFloor: 1450 }),
  roundMirror: item("roundMirror", "Round mirror", "Decor", [700, 30, 700], WOOD, { mount: "wall", heightFromFloor: 1200 }),
  curtains: item("curtains", "Curtains with rod", "Decor", [2000, 120, 2600], FABRIC, { mount: "wall", heightFromFloor: 0, isResizable: true }),
  splitAirConditioner: item("splitAirConditioner", "Split AC, indoor unit", "Decor", [950, 230, 300], WHITE, { mount: "wall", heightFromFloor: 2250 }),
  wallTelevision: item("wallTelevision", "TV, wall-mounted", "Decor", [1450, 60, 830], [{ name: "Black", colour: "#0B0C10" }], { mount: "wall", heightFromFloor: 1000, isResizable: true }),
  smallPlant: item("smallPlant", "Plant, small", "Decor", [350, 350, 700], POT),
  beanBag: item("beanBag", "Bean bag", "Decor", [800, 800, 700], FABRIC),
};

/** A brand product from the library with its own 3D model (GLB). Shown with the model instead of a built shape. */
export const BRAND_PRODUCT_DECOR_TYPE = "brandProduct";

export const DECOR_GROUPS: DecorCatalogEntry["group"][] = ["Living", "Dining", "Bedroom", "Kitchen and utility", "Study", "Bathroom", "Decor"];
