

//  md sir version

// ratecatalog.ts
import { ELECTRICAL_CATALOG } from "./electricalCatalog";
import { DECOR_CATALOG } from "./decorCatalog";
import { ACCESSORY_LABELS } from "./furnitureCatalog";
import { CARCASS_BOARDS, COUNTERTOPS, HANDLE_STYLES, SHUTTER_FINISHES, SHUTTER_FINISH_KINDS } from "./furnitureFinishCatalog";
import { LIGHT_CATALOG } from "./lightingCatalog";
import { ELECTRICAL_POINT_TYPES, LIGHT_TYPES } from "../types/studioEnums";
import type { PriceUnit } from "../types/studio.types";

/**
 * Every rate the studio prices with, by a stable key such as "wall.paint", "shutter.acrylic" or "point.socket6Ampere".
 * A rate comes from (first found): the studio's own rate → the organisation's Rate Configuration (integration/rateConfiguration.ts)
 * → the sample rate below.
 *
 * SAMPLE RATES ARE PLACEHOLDERS. They are rough Chennai 2025–26 figures so a new quote is not ₹0; they are not
 * Vertical Living's rates. Replace them through the Rate Configuration connection (or edit this file).
 */
export type RateGroup = "Walls" | "Floor" | "Ceiling" | "Doors and windows" | "Modular boards" | "Shutters" | "Worktops" | "Hardware" | "Accessories" | "Lighting" | "Electrical" | "Loose items";

export interface RateDefinition {
  rateKey: string;
  label: string;
  group: RateGroup;
  unit: PriceUnit;
  sampleRate: number;
}

const rate = (rateKey: string, label: string, group: RateGroup, unit: PriceUnit, sampleRate: number): RateDefinition => ({ rateKey, label, group, unit, sampleRate });

const WALL_RATES = [
  rate("wall.paint", "Emulsion paint (2 coats, putty, primer)", "Walls", "squareFoot", 24),
  rate("wall.texturePaint", "Texture paint", "Walls", "squareFoot", 65),
  rate("wall.wallpaper", "Wallpaper, supplied and fixed", "Walls", "squareFoot", 95),
  rate("wall.wallTiles", "Wall tiles, supplied and laid", "Walls", "squareFoot", 115),
  rate("wall.flutedPanel", "Fluted panel (PVC/WPC)", "Walls", "squareFoot", 340),
  rate("wall.woodPanelling", "Wood panelling (veneer on ply)", "Walls", "squareFoot", 480),
];

const FLOOR_RATES = [
  rate("floor.vitrified", "Vitrified tiles, supplied and laid", "Floor", "squareFoot", 125),
  rate("floor.glazedVitrified", "Glazed vitrified tiles", "Floor", "squareFoot", 145),
  rate("floor.largeSlab", "Large-format slab tiles", "Floor", "squareFoot", 230),
  rate("floor.antiSkid", "Anti-skid ceramic tiles", "Floor", "squareFoot", 95),
  rate("floor.woodenLaminate", "Wooden laminate flooring", "Floor", "squareFoot", 165),
  rate("floor.spc", "SPC vinyl flooring", "Floor", "squareFoot", 145),
  rate("floor.marble", "Italian/Indian marble, laid and polished", "Floor", "squareFoot", 360),
  rate("floor.granite", "Granite, laid and polished", "Floor", "squareFoot", 190),
  rate("skirting.tile", "Tile skirting", "Floor", "runningFoot", 45),
  rate("skirting.laminate", "Laminate skirting", "Floor", "runningFoot", 60),
  rate("skirting.stone", "Stone skirting", "Floor", "runningFoot", 85),
];

const CEILING_RATES = [
  rate("ceiling.flat", "Gypsum false ceiling, flat", "Ceiling", "squareFoot", 95),
  rate("ceiling.peripheralCove", "Gypsum ceiling, peripheral band with cove", "Ceiling", "squareFoot", 115),
  rate("ceiling.floatingIslandCove", "Gypsum ceiling, floating island with cove", "Ceiling", "squareFoot", 125),
  rate("ceiling.coveLight", "Cove LED strip with driver", "Ceiling", "runningFoot", 180),
];

const OPENING_RATES = [
  rate("opening.door", "Flush door with frame, laminate and hardware", "Doors and windows", "piece", 19500),
  rate("opening.window", "uPVC window with glass", "Doors and windows", "squareFoot", 780),
  rate("opening.slidingDoor", "uPVC/aluminium sliding door", "Doors and windows", "squareFoot", 880),
  rate("opening.ventilator", "Ventilator with louvres", "Doors and windows", "squareFoot", 650),
  rate("opening.mosquitoMesh", "Mosquito mesh shutter", "Doors and windows", "squareFoot", 160),
  rate("opening.grill", "MS safety grill, painted", "Doors and windows", "squareFoot", 210),
];

const BOARD_SAMPLE: Record<string, number> = { bwpPlywood: 230, mrPlywood: 185, hdhmr: 170, bwpPlywoodOakLiner: 265 };
const SHUTTER_SAMPLE: Record<string, number> = { laminateMatt: 360, laminateGloss: 420, membrane: 520, acrylic: 760, polyurethanePaint: 980, woodVeneer: 650, lacqueredGlass: 920, fluted: 700 };

const MODULAR_RATES = [
  ...CARCASS_BOARDS.map((board) => rate(`carcass.${board.materialType}`, `Carcass: ${board.displayName}`, "Modular boards", "squareFoot", BOARD_SAMPLE[board.materialType] ?? 210)),
  // rate("backPanel", "Back panel, 8 mm", "Modular boards", "squareFoot", 75),
  ///////////////////CHAGNES STARTED//////////////////////////////////
  // Back panel (closed units). PLACEHOLDER sample ₹75/sqft until a back panel plywood brand is chosen.
  rate("backPanel", "Back panel, 12 mm", "Modular boards", "squareFoot", 75),
  /////////////////////CHAGNES ENDED///////////////////////////////////
  rate("plinth", "Plinth (kick board)", "Modular boards", "runningFoot", 120),
  rate("headboard.upholstered", "Upholstered headboard panel", "Modular boards", "squareFoot", 650),
  ...SHUTTER_FINISH_KINDS.map((finishKind) => rate(`shutter.${finishKind}`, `Shutter: ${SHUTTER_FINISHES[finishKind].displayName}`, "Shutters", "squareFoot", SHUTTER_SAMPLE[finishKind] ?? 400)),
  rate("shutter.glass", "Shutter: profile with glass", "Shutters", "squareFoot", 850),
  ...COUNTERTOPS.map((countertop) => rate(`countertop.${countertop.materialType}`, `Worktop: ${countertop.displayName}`, "Worktops", "squareFoot", countertop.materialType === "quartz" ? 950 : 380)),
  // ...HANDLE_STYLES.map((style) => rate(`handle.${style.handleStyle}`, `Handle: ${style.displayName}`, "Hardware", style.handleStyle === "gProfile" ? "runningFoot" : "piece", style.handleStyle === "handleless" ? 0 : style.handleStyle === "gProfile" ? 140 : style.handleStyle === "knob" ? 160 : 280)),
  ...HANDLE_STYLES.map((style) => rate(`handle.${style.handleStyle}`, `Handle: ${style.displayName}`, "Hardware", "piece", style.handleStyle === "handleless" ? 0 : style.handleStyle === "gProfile" ? 140 : style.handleStyle === "knob" ? 160 : 280)),
  rate("hinge", "Soft-close hinge", "Hardware", "piece", 190),
  rate("drawerChannel", "Soft-close drawer channel (pair)", "Hardware", "pair", 1250),
  rate("hangingRod", "Wardrobe hanging rod", "Hardware", "runningFoot", 95),
];

const ACCESSORY_SAMPLE: Record<string, number> = {
  pantryPullOut: 16500, plateRack: 3800, wasteBin: 2400, cutleryTray: 1600, bottlePullOut: 6200, liftUpMechanism: 5200, ledProfileLight: 1800, sinkTray: 900,
  magicCorner: 18500, ovenHousing: 2500, mirrorShutter: 3200, internalDrawer: 4200, trouserPullOut: 5600, tieRack: 2900, hydraulicLift: 6500, cableManager: 650, cushion: 1800,
  //////////////////////////////CHANGES STARTED////////////////////////////
  // PLACEHOLDER: 4 chains (about 4 ft each) + 2 ceiling hooks with anchor fasteners for one swing. Replace with your rate.
  swingChainSet: 4500,
  ///////////////////////////////CHAGNES ENDED////////////////////////////////////

};
const ACCESSORY_RATES = Object.entries(ACCESSORY_LABELS).map(([accessoryType, label]) => rate(`accessory.${accessoryType}`, label, "Accessories", "piece", ACCESSORY_SAMPLE[accessoryType] ?? 1500));

const LIGHT_SAMPLE: Record<string, number> = { cobDownlight: 650, ledPanel: 780, pendant: 3600, chandelier: 18000, ceilingFanWithLight: 6800, trackLight: 950, coveLedStrip: 190, wallLight: 2200, floorLamp: 7500, tableLamp: 3200 };
const LIGHT_RATES = [
  ...LIGHT_TYPES.map((lightType) => rate(`light.${lightType}`, LIGHT_CATALOG[lightType].displayName, "Lighting",  "piece", LIGHT_SAMPLE[lightType] ?? 1000)),
  rate("light.wiring", "Wiring for one light point", "Lighting", "piece", 450),
];

const POINT_SAMPLE: Record<string, number> = { switchboard4Module: 1800, switchboard8Module: 2800, switchboard12Module: 3800, socket6Ampere: 950, socket16Ampere: 1400, tvPoint: 1500, acPoint: 2200, geyserPoint: 2000, exhaustFan: 1800, lanPoint: 1200, usbPoint: 1650 };
const POINT_RATES = ELECTRICAL_POINT_TYPES.map((pointType) => rate(`point.${pointType}`, ELECTRICAL_CATALOG[pointType].displayName, "Electrical", "piece", POINT_SAMPLE[pointType] ?? 1200));

const DECOR_SAMPLE: Record<string, number> = {
  sofaThreeSeater: 48000, sofaTwoSeater: 34000, sofaLShaped: 72000, armchair: 18000, coffeeTable: 14000, roundCoffeeTable: 12000, sideTable: 5500, consoleTable: 16000, largeRug: 14000, floorLamp: 7500,
  tallPlant: 3500, diningSetFour: 42000, diningSetSix: 62000, bedroomRug: 8000, bedEndBench: 12000, loungeChair: 22000, refrigeratorSingleDoor: 22000, refrigeratorSideBySide: 85000, washingMachine: 32000,
  kitchenChimney: 18000, officeChair: 9500, westernToilet: 14000, washBasin: 7500, largeWallArt: 9000, smallWallArt: 3500, roundMirror: 4500, curtains: 9000, splitAirConditioner: 42000, wallTelevision: 55000,
  smallPlant: 1200, beanBag: 4500,
};
const DECOR_RATES = Object.values(DECOR_CATALOG).map((entry) => rate(`decor.${entry.decorType}`, entry.displayName, "Loose items", "piece", DECOR_SAMPLE[entry.decorType] ?? 5000));

export const RATE_DEFINITIONS: RateDefinition[] = [...WALL_RATES, ...FLOOR_RATES, ...CEILING_RATES, ...OPENING_RATES, ...MODULAR_RATES, ...ACCESSORY_RATES, ...LIGHT_RATES, ...POINT_RATES, ...DECOR_RATES];
export const RATE_DEFINITION_BY_KEY: Map<string, RateDefinition> = new Map(RATE_DEFINITIONS.map((definition) => [definition.rateKey, definition]));
export const RATE_GROUPS: RateGroup[] = ["Walls", "Floor", "Ceiling", "Doors and windows", "Modular boards", "Shutters", "Worktops", "Hardware", "Accessories", "Lighting", "Electrical", "Loose items"];

export const PRICE_UNIT_LABELS: Record<PriceUnit, string> = { squareFoot: "sqft", runningFoot: "rft", piece: "no.", set: "set", pair: "pair", sheet: "sheet", pack: "pack", litre: "L", lumpSum: "LS" };


