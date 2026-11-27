




//  MY VERSION


// studioPricing.ts
/**
 * The Studio pricing engine (pure TypeScript, no React).
 *
 * 1. Quantities come from the design: wall areas less doors, windows and tall units; floor area; skirting; ceiling
 *    area and cove length; each unit's boards, shutters, worktop, hinges, channels, handles; lights, points, items.
 * 2. Each quantity gets a rate by key (catalog/rateCatalog.ts): an attached brand material first, then the studio's
 *    own rate, the organisation's Rate Configuration, and finally the sample rate.
 * 3. Totals follow the backend's formula exactly (studio.pricing.ts), so the live figure equals the saved one.
 *
 * While prices are locked, a part that was already saved keeps its saved price as long as it is the same product.
 */
import { DECOR_CATALOG } from "../catalog/decorCatalog";
import { FURNITURE_CATALOG } from "../catalog/furnitureCatalog";
import { isShutterFinishKind } from "../catalog/furnitureFinishCatalog";
import { LIGHT_CATALOG } from "../catalog/lightingCatalog";
import { RATE_DEFINITION_BY_KEY } from "../catalog/rateCatalog";
import { findSharedOpenings } from "./sharedOpenings";
import type { EditorDecor, EditorElectricalPoint, EditorFurniture, EditorLight, EditorOpening, EditorRoom } from "../editor/editorModel";
import { wallLength } from "../editor/editorModel";
import type { RateConfigurationItem } from "../integration/rateConfiguration";
import type { FurnitureMaterials, MaterialSelection, PriceUnit, PricingSettings, StudioRateSource, WallLayerType } from "../types/studio.types";
import type { FurnitureLabour } from "../types/studio.types";

import { furnitureLabourCost } from "../formula/labourFormula";

//////////////////////////////CHANGES STARTED////////////////////////////
// import { DEFAULT_IN_HOUSE_SHUTTER_FINISHES, hasBackPanel, SHEET_AREA_SQUARE_FEET, unitBoardSheets } from "../production/cutList";
import { DEFAULT_IN_HOUSE_SHUTTER_FINISHES, hasBackPanel, SHEET_AREA_SQUARE_FEET, SWING_ARM_HEIGHT, SWING_ARM_TOP_WIDTH, SWING_FRAME_HEIGHT, unitBoardSheets } from "../production/cutList";
///////////////////////////////CHAGNES ENDED////////////////////////////////////
import type { FurnitureFabrication } from "../types/studio.types";
import type { FactoryFabricationConfig } from "../labourEngine/labourEngineTypes";

export const SQUARE_MILLIMETRES_PER_SQUARE_FOOT = 92903.04;
export const MILLIMETRES_PER_FOOT = 304.8;
export const SHEET_AREA_SQFT = 32;

export const roundCurrency = (amount: number): number => Math.round((Number.isFinite(amount) ? amount : 0) * 100) / 100;
const roundQuantity = (quantity: number): number => Math.round(Math.max(0, quantity) * 100) / 100;
export const squareFeet = (widthInMillimetres: number, heightInMillimetres: number): number => (Math.max(0, widthInMillimetres) * Math.max(0, heightInMillimetres)) / SQUARE_MILLIMETRES_PER_SQUARE_FOOT;
const runningFeet = (lengthInMillimetres: number): number => Math.max(0, lengthInMillimetres) / MILLIMETRES_PER_FOOT;
const overlap = (firstStart: number, firstEnd: number, secondStart: number, secondEnd: number): number => Math.max(0, Math.min(firstEnd, secondEnd) - Math.max(firstStart, secondStart));


const attachedFrom = (part: { usesMaterialItem?: boolean; rateConfigurationItemId: string | null; rateConfigurationItemName: string; unitPrice: number; unit: PriceUnit }): MaterialSelection | null =>
  part.usesMaterialItem && part.rateConfigurationItemId && part.unitPrice > 0
    ? { materialType: "", colour: "", productName: "", thickness: null, textureImageUrl: "", libraryDesignId: null, rateConfigurationItemId: part.rateConfigurationItemId, rateConfigurationItemName: part.rateConfigurationItemName, unitPrice: part.unitPrice, unit: part.unit }
    : null;

const mergeMaterials = (base: FurnitureMaterials, overrides?: FurnitureMaterials | null): FurnitureMaterials => {
  if (!overrides) return base;
  const merged = { ...base };
  for (const role of Object.keys(base) as (keyof FurnitureMaterials)[]) {
    if (overrides[role]?.rateConfigurationItemId) merged[role] = overrides[role];
  }
  return merged;
};

/* ------------------------------------------------------------------ */
/* Rates                                                               */
/* ------------------------------------------------------------------ */

export type RateOrigin = "material" | "studio" | "rateConfiguration" | "sample" | "locked" | "missing";

export interface ResolvedRate {
  rateKey: string;
  unitPrice: number;
  unit: PriceUnit;
  rateConfigurationItemId: string | null;
  rateConfigurationItemName: string;
  origin: RateOrigin;
}

export interface StudioRateInput {
  rateKey: string;
  rateConfigurationItemId: string | null;
  rateConfigurationItemName: string;
  unitPrice: number;
  unit: PriceUnit;
  source: StudioRateSource;
}


export type RateResolver = (rateKey: string, attachedMaterial?: MaterialSelection | null) => ResolvedRate;

/** Studio rate → Rate Configuration item mapped to the key → sample rate. A material carrying its own item price wins. */
// export const createRateResolver = (studioRates: StudioRateInput[], rateConfigurationItems: RateConfigurationItem[]): RateResolver => {
export const createRateResolver = (
  studioRates: StudioRateInput[],
  rateConfigurationItems: RateConfigurationItem[],
  options: { materialOnly?: boolean } = {}
): RateResolver => {

  const studioRateByKey = new Map(studioRates.map((studioRate) => [studioRate.rateKey, studioRate]));
  const itemByKey = new Map(rateConfigurationItems.filter((item) => item.rateKey).map((item) => [item.rateKey ?? "", item]));
  return (rateKey, attachedMaterial) => {
    const definition = RATE_DEFINITION_BY_KEY.get(rateKey);
    const unit = definition?.unit ?? "piece";
    if (attachedMaterial && attachedMaterial.rateConfigurationItemId && attachedMaterial.unitPrice > 0) {
      return { rateKey, unitPrice: attachedMaterial.unitPrice, unit, rateConfigurationItemId: attachedMaterial.rateConfigurationItemId, rateConfigurationItemName: attachedMaterial.rateConfigurationItemName, origin: "material" };
    }
    // Variations: nothing is priced unless a material product was chosen. No studio, Rate Configuration or sample rates.
    if (options.materialOnly) return { rateKey, unitPrice: 0, unit, rateConfigurationItemId: null, rateConfigurationItemName: "", origin: "missing" };
    const studioRate = studioRateByKey.get(rateKey);
    if (studioRate) return { rateKey, unitPrice: studioRate.unitPrice, unit, rateConfigurationItemId: studioRate.rateConfigurationItemId, rateConfigurationItemName: studioRate.rateConfigurationItemName, origin: "studio" };
    const item = itemByKey.get(rateKey);
    if (item) return { rateKey, unitPrice: item.unitPrice, unit, rateConfigurationItemId: item._id, rateConfigurationItemName: item.name, origin: "rateConfiguration" };
    if (definition) return { rateKey, unitPrice: definition.sampleRate, unit, rateConfigurationItemId: null, rateConfigurationItemName: "", origin: "sample" };
    return { rateKey, unitPrice: 0, unit, rateConfigurationItemId: null, rateConfigurationItemName: "", origin: "missing" };
  };
};

/* ------------------------------------------------------------------ */
/* Price lock: saved prices by address                                 */
/* ------------------------------------------------------------------ */

type PricedRecord = { [fieldName: string]: unknown };
const isPricedRecord = (candidate: unknown): candidate is PricedRecord => typeof candidate === "object" && candidate !== null && !Array.isArray(candidate);
const PRICE_IDENTITY_FIELDS = ["rateKey", "layerType", "finishType", "material", "ceilingType", "openingType", "lightType", "lengthInRunningFeet", "pointType", "decorType", "accessoryType", "furnitureType"] as const;
export const priceIdentityOf = (part: object): string => {
  const record = part as PricedRecord;
  return JSON.stringify(PRICE_IDENTITY_FIELDS.map((fieldName) => record[fieldName] ?? null));
};

/** Same addressing as the backend's keepLockedPrices: own _id, or nearest parent _id plus the path. */
export const collectSavedPrices = (value: unknown, anchor = "", path = "", found = new Map<string, PricedRecord>()): Map<string, PricedRecord> => {
  if (Array.isArray(value)) {
    value.forEach((item) => collectSavedPrices(item, anchor, path, found));
    return found;
  }
  if (!isPricedRecord(value)) return found;
  const ownId = typeof value._id === "string" ? value._id : "";
  if (typeof value.unitPrice === "number") found.set(ownId || `${anchor}/${path}`, value);
  for (const [fieldName, fieldValue] of Object.entries(value)) {
    if (typeof fieldValue === "object" && fieldValue !== null) collectSavedPrices(fieldValue, ownId || anchor, ownId ? fieldName : `${path}.${fieldName}`, found);
  }
  return found;
};

/**
 * The labour cost of one furniture item FOR EVERY CALCULATION: read from its "labour" object.
 * item.labourCost is only the fallback for studios saved before the labour object existed (it is kept equal to
 * the labour object on every save, so older code and saved quotes are not affected).
 */
export const furnitureLabourCostOf = (item: { labour?: { labourCost?: number } | null; labourCost?: number }): number => {
  const cost = Number(item.labour ? item.labour.labourCost : item.labourCost);
  return Number.isFinite(cost) && cost > 0 ? cost : 0;
};

export interface PricingContext {
  resolveRate: RateResolver;
  settings: PricingSettings;
  isLocked: boolean;
  /** Prices of the saved studio by address (collectSavedPrices of the saved rooms); used only while locked. */
  savedPrices: Map<string, PricedRecord>;
  // labourCost?: StudioLabourCosts[];
  /** Copies of doors between two rooms that are priced in the other room (opening clientKey → that room's name). */
  sharedOpenings?: Map<string, string>;
  /**
   * Labour Engine: the labour of one modular unit (₹), folded into that module's price. Return null to use the
   * earlier sq ft formula for that unit (the engine is not loaded or failed).
   */
  moduleLabourCost?: (item: EditorFurniture) => number | null;
  /**
   * Labour Engine: the full labour detail of one modular unit (carpenters, days, hours), saved on the item as
   * "labour". Return null when the engine has nothing for the unit. When this is not given at all (documents,
   * variants), the item keeps the labour detail it was saved with.
   */
  moduleLabourDetail?: (item: EditorFurniture) => FurnitureLabour | null;

  /** Labour Engine total (all trades) before the hub. When absent, the per-furniture labour is used. */
  labourPlanBase?: number | null;
  /** Hub location adjustment, + or − %, applied only to freshly resolved (non-locked, non-saved) prices. */
  hubMaterialPercentage?: number | null;
  hubLabourPercentage?: number | null;
  /** Shutter finishes cut in-house from the carcass board (studio settings → production). Default: laminates, veneer, fluted. */
  inHouseShutterFinishes?: string[];
  /** Factory fabrication rates (Labour Engine settings). Not given: a saved fabrication keeps its saved rate. */
  factoryFabrication?: FactoryFabricationConfig | null;
  /** Where each unit is built (Labour Engine route). Not given: the saved route, else factory. */
  routeOf?: (item: EditorFurniture) => "site" | "factory";
  //////////////////////////CHAGNES STARTED//////////////////////////
  /** Quote tab "Calculate the fabrication cost" switch. false: no factory fabrication on any unit (₹0). Not given: on. */
  isFabricationCostEnabled?: boolean;
  /////////////////////////////CHANGES ENDED//////////////////////////


}

/* ------------------------------------------------------------------ */
/* Quote lines                                                         */
/* ------------------------------------------------------------------ */

export type QuoteCategory = "furniture" | "walls" | "floor" | "ceiling" | "openings" | "lighting" | "electrical" | "decor";

export const QUOTE_CATEGORY_LABELS: Record<QuoteCategory, string> = {
  furniture: "Modular furniture",
  walls: "Walls",
  floor: "Floor & skirting",
  ceiling: "Ceiling",
  openings: "Doors & windows",
  lighting: "Lighting",
  electrical: "Electrical",
  decor: "Loose items",
};

export interface QuoteLine {
  lineKey: string;
  category: QuoteCategory;
  label: string;
  /** How the quantity was found, in words and numbers. */
  working: string;
  quantity: number;
  unit: PriceUnit;
  unitPrice: number;
  amount: number;
  rateKey: string;
  origin: RateOrigin;
  isIncluded: boolean;
  /** Whole 8 × 4 ft sheets of a board / laminate line (from the cut list); quantity is then sheets × 32 sqft. */
  sheets?: number | null;
  /** Board thickness (mm) of a sheet line. */
  thickness?: number | null;
}

export interface RoomQuote {
  roomKey: string;
  roomName: string;
  lines: QuoteLine[];
  totals: Record<QuoteCategory, number>;
  subtotal: number;
  /** Labour, installation and margin inside the furniture total (shown on their own). */
  furnitureMaterialCost: number;

  //////////////////////////CHAGNES STARTED//////////////////////////
  /** Factory fabrication (edge banding) of the units built in the factory; part of the modular total, with margin. */
  furnitureFabricationCost: number;
  /////////////////////////////CHANGES ENDED//////////////////////////

  furnitureLabourCost: number;
  furnitureInstallationCost: number;
  furnitureMarginAmount: number;
}

// export interface LabourRoomLine {
//   roomKey: string;
//   roomName: string;
//   squareFeet: number;
//   amount: number;
// }

export interface StudioQuote {
  rooms: RoomQuote[];
  subtotal: number;
  // labourRooms: LabourRoomLine[];
  /** Project adjustment (+ or −) on the subtotal. */
  adjustmentAmount: number;
  /** subtotal + adjustment: what GST is charged on. */
  taxableAmount: number;
  gstAmount: number;
  grandTotal: number;
  /////////////////////////////CHANGES STARTED/////////////////////////////////////
  /** Additional charges with margin (inside taxableAmount: GST is charged on them). */
  additionalChargesAmount?: number;
  //////////////////////////////CHAGNES ENDED////////////////////////////////////////
  /** Rate keys priced at a sample rate (no studio rate or Rate Configuration item yet). */
  sampleRateKeys: string[];
  missingRateKeys: string[];

  // labourRows: StudioLabourCosts[];
  labourTotal: number;
  // totalSquareFeet: number;

}

interface PricedResult {
  unitPrice: number;
  rateConfigurationItemId: string | null;
  rateConfigurationItemName: string;
  origin: RateOrigin;
}

/** Today's rate, or, while locked, the saved price of the same product at this address. */
const priceFor = (context: PricingContext, address: string | null, part: object, rateKey: string, attachedMaterial?: MaterialSelection | null): PricedResult => {
  if (context.isLocked && address) {
    const saved = context.savedPrices.get(address);
    if (saved && priceIdentityOf(saved) === priceIdentityOf(part) && typeof saved.unitPrice === "number") {
      return {
        unitPrice: saved.unitPrice,
        rateConfigurationItemId: typeof saved.rateConfigurationItemId === "string" ? saved.rateConfigurationItemId : null,
        rateConfigurationItemName: typeof saved.rateConfigurationItemName === "string" ? saved.rateConfigurationItemName : "",
        origin: "locked",
      };
    }
  }
  // const resolved = context.resolveRate(rateKey, attachedMaterial);
  // return { unitPrice: resolved.unitPrice, rateConfigurationItemId: resolved.rateConfigurationItemId, rateConfigurationItemName: resolved.rateConfigurationItemName, origin: resolved.origin };

  const resolved = context.resolveRate(rateKey, attachedMaterial);
  const materialMultiplier = 1 + (context.hubMaterialPercentage ?? 0) / 100;
  return { unitPrice: roundCurrency(resolved.unitPrice * materialMultiplier), rateConfigurationItemId: resolved.rateConfigurationItemId, rateConfigurationItemName: resolved.rateConfigurationItemName, origin: resolved.origin };

};

/* ------------------------------------------------------------------ */
/* Walls, floor, ceiling                                               */
/* ------------------------------------------------------------------ */

// const WALL_WASTAGE: Record<WallLayerType, number> = { paint: 0, texturePaint: 0, wallpaper: 10, wallTiles: 8, flutedPanel: 5, woodPanelling: 8 };
const WALL_WASTAGE: Record<WallLayerType, number> = { paint: 0, texturePaint: 0, wallpaper: 0, wallTiles: 0, flutedPanel: 0, woodPanelling: 0 };

/** Paint and panels are not done behind floor-to-loft units; tiles are (they are laid before the units go in). */
const HIDDEN_BEHIND_TALL_UNITS = new Set<WallLayerType>(["paint", "texturePaint", "wallpaper", "flutedPanel", "woodPanelling"]);

const defaultBoxCoverage = (tileWidth: number, tileHeight: number): number => {
  const tileArea = squareFeet(tileWidth, tileHeight);
  if (tileArea <= 0) return 0;
  const piecesPerBox = Math.max(1, Math.round(15.5 / tileArea));
  return roundQuantity(piecesPerBox * tileArea);
};

const priceWalls = (room: EditorRoom, context: PricingContext, lines: QuoteLine[]): EditorRoom["walls"] =>
  room.walls.map((wall) => {
    const length = wallLength(room, wall.label);
    const openings = room.openings.filter((opening) => opening.wallLabel === wall.label);
    const tallUnits = room.furniture.filter((item) => item.placement.placementType === "wall" && item.placement.wallLabel === wall.label && item.heightFromFloor < 200 && item.height >= 1800);
    return {
      ...wall,
      length,
      height: room.wallHeight,
      layers: wall.layers.map((layer, layerIndex) => {
        const bottom = Math.max(0, layer.startHeight);
        const top = layer.endHeight > 0 ? Math.min(layer.endHeight, room.wallHeight) : room.wallHeight;
        const band = Math.max(0, top - bottom);
        const gross = squareFeet(length, band);
        const openingsArea = openings.reduce((total, opening) => total + squareFeet(overlap(0, length, opening.positionAlongWall, opening.positionAlongWall + opening.width), overlap(bottom, top, opening.sillHeight, opening.sillHeight + opening.height)), 0);
        const hidden = HIDDEN_BEHIND_TALL_UNITS.has(layer.layerType)
          ? tallUnits.reduce((total, item) => total + squareFeet(item.width, overlap(bottom, top, item.heightFromFloor, item.heightFromFloor + item.height)), 0)
          : 0;
        const net = Math.max(0, gross - openingsArea - hidden);
        const wastage = WALL_WASTAGE[layer.layerType] ?? 0;
        const quantity = roundQuantity(net * (1 + wastage / 100));
        const rateKey = `wall.${layer.layerType}`;
        const address = layer._id ?? null;
        // const price = priceFor(context, address, layer, rateKey);
        const price = priceFor(context, address, layer, rateKey, attachedFrom(layer));
        const isTiles = layer.layerType === "wallTiles";
        const boxCoverage = isTiles ? layer.boxCoverageInSquareFeet || defaultBoxCoverage(layer.tileWidth, layer.tileHeight) : 0;
        const amount = roundCurrency(price.unitPrice * quantity);
        lines.push({
          lineKey: `${wall.label}-${layer._id ?? layerIndex}`,
          category: "walls",
          label: `Wall ${wall.label}: ${RATE_DEFINITION_BY_KEY.get(rateKey)?.label ?? layer.layerType}`,
          working: `${Math.round(length)} × ${Math.round(band)} mm = ${gross.toFixed(1)} sqft${openingsArea > 0 ? ` − openings ${openingsArea.toFixed(1)}` : ""}${hidden > 0 ? ` − behind tall units ${hidden.toFixed(1)}` : ""}${wastage ? ` + ${wastage}% wastage` : ""}`,
          quantity,
          unit: "squareFoot",
          unitPrice: price.unitPrice,
          amount,
          rateKey,
          origin: price.origin,
          isIncluded: true,
        });
        return {
          ...layer,
          grossAreaInSquareFeet: roundQuantity(gross),
          openingsAreaInSquareFeet: roundQuantity(openingsArea),
          hiddenAreaInSquareFeet: roundQuantity(hidden),
          netAreaInSquareFeet: roundQuantity(net),
          wastagePercentage: wastage,
          boxCoverageInSquareFeet: boxCoverage,
          tilePiecesToOrder: isTiles && layer.tileWidth > 0 && layer.tileHeight > 0 ? Math.ceil((quantity * SQUARE_MILLIMETRES_PER_SQUARE_FOOT) / (layer.tileWidth * layer.tileHeight)) : 0,
          tileBoxesToOrder: isTiles && boxCoverage > 0 ? Math.ceil(quantity / boxCoverage) : 0,
          quantity,
          unit: "squareFoot",
          unitPrice: price.unitPrice,
          rateConfigurationItemId: price.rateConfigurationItemId,
          rateConfigurationItemName: price.rateConfigurationItemName,
          totalPrice: amount,
        };
      }),
    };
  });

// const FLOOR_WASTAGE: Record<string, number> = { existing: 0, vitrified: 5, glazedVitrified: 5, largeSlab: 8, antiSkid: 5, woodenLaminate: 5, spc: 5, marble: 10, granite: 8 };
const FLOOR_WASTAGE: Record<string, number> = { existing: 0, vitrified: 0, glazedVitrified: 0, largeSlab: 0, antiSkid: 0, woodenLaminate: 0, spc: 0, marble: 0, granite: 0 };
const TILED_FLOORS = new Set(["vitrified", "glazedVitrified", "largeSlab", "antiSkid"]);

const priceFloor = (room: EditorRoom, context: PricingContext, lines: QuoteLine[]): EditorRoom["floor"] => {
  const floor = room.floor;
  const gross = squareFeet(room.width, room.depth);
  const wastage = FLOOR_WASTAGE[floor.finishType] ?? 0; // the 0 here is wastage
  const isExisting = floor.finishType === "existing";
  const quantity = isExisting ? 0 : roundQuantity(gross * (1 + wastage / 100));
  const rateKey = `floor.${floor.finishType}`;
  const roomAddress = room._id ? `${room._id}/floor` : null;
  // const price = isExisting ? { unitPrice: 0, rateConfigurationItemId: null, rateConfigurationItemName: "", origin: "sample" as RateOrigin } : priceFor(context, roomAddress, floor, rateKey);
  const price = isExisting ? { unitPrice: 0, rateConfigurationItemId: null, rateConfigurationItemName: "", origin: "sample" as RateOrigin } : priceFor(context, roomAddress, floor, rateKey, attachedFrom(floor));
  const amount = roundCurrency(price.unitPrice * quantity);
  const isTiled = TILED_FLOORS.has(floor.finishType);
  const boxCoverage = isTiled ? floor.boxCoverageInSquareFeet || defaultBoxCoverage(floor.tileWidth, floor.tileHeight) : 0;
  if (!isExisting) {
    lines.push({ lineKey: "floor", category: "floor", label: RATE_DEFINITION_BY_KEY.get(rateKey)?.label ?? "Floor", working: `${Math.round(room.width)} × ${Math.round(room.depth)} mm = ${gross.toFixed(1)} sqft + ${wastage}% wastage`, quantity, unit: "squareFoot", unitPrice: price.unitPrice, amount, rateKey, origin: price.origin, isIncluded: true });
  }
  // Skirting runs round the room except across doorways.
  const doorWidths = room.openings.filter((opening) => opening.openingType === "door" || opening.openingType === "slidingDoor" || opening.openingType === "openArch").reduce((total, opening) => total + opening.width, 0);
  const skirting = floor.skirting;
  const hasSkirting = skirting.material !== "none";
  const skirtingLength = hasSkirting ? roundQuantity(runningFeet(2 * (room.width + room.depth) - doorWidths)) : 0;
  const skirtingKey = `skirting.${skirting.material}`;
  const skirtingPrice = hasSkirting ? priceFor(context, room._id ? `${room._id}/floor.skirting` : null, skirting, skirtingKey, attachedFrom(skirting)) : { unitPrice: 0, rateConfigurationItemId: null, rateConfigurationItemName: "", origin: "sample" as RateOrigin };
  const skirtingAmount = roundCurrency(skirtingPrice.unitPrice * skirtingLength);
  if (hasSkirting) {
    lines.push({ lineKey: "skirting", category: "floor", label: RATE_DEFINITION_BY_KEY.get(skirtingKey)?.label ?? "Skirting", working: `Perimeter ${Math.round(2 * (room.width + room.depth))} mm − doorways ${Math.round(doorWidths)} mm`, quantity: skirtingLength, unit: "runningFoot", unitPrice: skirtingPrice.unitPrice, amount: skirtingAmount, rateKey: skirtingKey, origin: skirtingPrice.origin, isIncluded: true });
  }
  return {
    ...floor,
    grossAreaInSquareFeet: roundQuantity(gross),
    openingsAreaInSquareFeet: 0,
    hiddenAreaInSquareFeet: 0,
    netAreaInSquareFeet: roundQuantity(gross),
    wastagePercentage: wastage,
    boxCoverageInSquareFeet: boxCoverage,
    tilePiecesToOrder: isTiled && floor.tileWidth > 0 && floor.tileHeight > 0 ? Math.ceil((quantity * SQUARE_MILLIMETRES_PER_SQUARE_FOOT) / (floor.tileWidth * floor.tileHeight)) : 0,
    tileBoxesToOrder: isTiled && boxCoverage > 0 ? Math.ceil(quantity / boxCoverage) : 0,
    quantity,
    unit: "squareFoot",
    unitPrice: price.unitPrice,
    rateConfigurationItemId: price.rateConfigurationItemId,
    rateConfigurationItemName: price.rateConfigurationItemName,
    totalPrice: amount,
    skirting: { ...skirting, lengthInRunningFeet: skirtingLength, quantity: skirtingLength, unit: "runningFoot", unitPrice: skirtingPrice.unitPrice, rateConfigurationItemId: skirtingPrice.rateConfigurationItemId, rateConfigurationItemName: skirtingPrice.rateConfigurationItemName, totalPrice: skirtingAmount },
  };
};

const CEILING_DROP_FACE = 150;

const priceCeiling = (room: EditorRoom, context: PricingContext, lines: QuoteLine[]): EditorRoom["ceiling"] => {
  const ceiling = room.ceiling;
  if (ceiling.ceilingType === "none") {
    return { ...ceiling, grossAreaInSquareFeet: 0, netAreaInSquareFeet: 0, flatAreaInSquareFeet: 0, dropAreaInSquareFeet: 0, quantity: 0, totalPrice: 0, coveLight: { ...ceiling.coveLight, lengthInRunningFeet: 0, quantity: 0, totalPrice: 0 } };
  }
  const flatArea = squareFeet(room.width, room.depth);
  const band = Math.max(300, Math.min(ceiling.bandWidth || 600, Math.min(room.width, room.depth) / 2 - 300));
  const innerPerimeter = ceiling.ceilingType === "flat" ? 0 : 2 * (Math.max(0, room.width - 2 * band) + Math.max(0, room.depth - 2 * band));
  const dropArea = squareFeet(innerPerimeter, CEILING_DROP_FACE);
  const quantity = roundQuantity(flatArea + dropArea);
  const rateKey = `ceiling.${ceiling.ceilingType}`;
  const price = priceFor(context, room._id ? `${room._id}/ceiling` : null, ceiling, rateKey, attachedFrom(ceiling));
  const amount = roundCurrency(price.unitPrice * quantity);
  lines.push({ lineKey: "ceiling", category: "ceiling", label: RATE_DEFINITION_BY_KEY.get(rateKey)?.label ?? "False ceiling", working: `${flatArea.toFixed(1)} sqft${dropArea > 0 ? ` + band drop ${Math.round(innerPerimeter)} × ${CEILING_DROP_FACE} mm = ${dropArea.toFixed(1)} sqft` : ""}`, quantity, unit: "squareFoot", unitPrice: price.unitPrice, amount, rateKey, origin: price.origin, isIncluded: true });
  // const hasCove = ceiling.hasCoveLight && innerPerimeter > 0;
  // const coveLength = hasCove ? roundQuantity(runningFeet(innerPerimeter)) : 0;
  // const covePrice = hasCove ? priceFor(context, room._id ? `${room._id}/ceiling.coveLight` : null, ceiling.coveLight, "ceiling.coveLight", attachedFrom(ceiling.coveLight)) : { unitPrice: 0, rateConfigurationItemId: null, rateConfigurationItemName: "", origin: "sample" as RateOrigin };
  // const coveAmount = roundCurrency(covePrice.unitPrice * coveLength);
  // if (hasCove) lines.push({ lineKey: "cove", category: "ceiling", label: "Cove LED strip with driver", working: `Inner edge of the band ${Math.round(innerPerimeter)} mm`, quantity: coveLength, unit: "runningFoot", unitPrice: covePrice.unitPrice, amount: coveAmount, rateKey: "ceiling.coveLight", origin: covePrice.origin, isIncluded: true });
  // after
  const hasCove = ceiling.hasCoveLight && innerPerimeter > 0;
  // const coveQuantity = hasCove ? Math.max(1, ceiling.coveLight.quantity || 1) : 0;
  const coveQuantity = hasCove ? 1 : 0; // quantity isn't geometry-driven anymore; fixed at 1 until a quantity field is added
  const covePrice = hasCove ? priceFor(context, room._id ? `${room._id}/ceiling.coveLight` : null, ceiling.coveLight, "ceiling.coveLight", attachedFrom(ceiling.coveLight)) : { unitPrice: 0, rateConfigurationItemId: null, rateConfigurationItemName: "", origin: "sample" as RateOrigin };
  const coveAmount = roundCurrency(covePrice.unitPrice * coveQuantity);
  if (hasCove) lines.push({ lineKey: "cove", category: "ceiling", label: "Cove LED strip with driver", working: `${coveQuantity} pc`, quantity: coveQuantity, unit: "piece", unitPrice: covePrice.unitPrice, amount: coveAmount, rateKey: "ceiling.coveLight", origin: covePrice.origin, isIncluded: true });
  return {
    ...ceiling,
    grossAreaInSquareFeet: roundQuantity(flatArea),
    openingsAreaInSquareFeet: 0,
    hiddenAreaInSquareFeet: 0,
    netAreaInSquareFeet: quantity,
    flatAreaInSquareFeet: roundQuantity(flatArea),
    dropAreaInSquareFeet: roundQuantity(dropArea),
    quantity,
    unit: "squareFoot",
    unitPrice: price.unitPrice,
    rateConfigurationItemId: price.rateConfigurationItemId,
    rateConfigurationItemName: price.rateConfigurationItemName,
    totalPrice: amount,
    // coveLight: { ...ceiling.coveLight, lengthInRunningFeet: coveLength, quantity: coveLength, unit: "runningFoot", unitPrice: covePrice.unitPrice, rateConfigurationItemId: covePrice.rateConfigurationItemId, rateConfigurationItemName: covePrice.rateConfigurationItemName, totalPrice: coveAmount },
    coveLight: { ...ceiling.coveLight, lengthInRunningFeet: roundQuantity(runningFeet(innerPerimeter)), quantity: coveQuantity, unit: "piece", rateConfigurationItemId: covePrice.rateConfigurationItemId, rateConfigurationItemName: covePrice.rateConfigurationItemName, totalPrice: coveAmount },
  };
};

/* ------------------------------------------------------------------ */
/* Breakdown lines (openings and furniture)                            */
/* ------------------------------------------------------------------ */

type BreakdownLine = EditorFurniture["priceBreakdown"][number];

/** The price line (rate key prefix) of each furniture material, for quantities typed by hand. */
/////////////////////////////CHANGES STARTED/////////////////////////////////////
/** Line names for materials the staff added by hand (the design had none). */
const ADDED_BY_HAND_LABELS: Record<string, string> = {
  hinge: "Soft-close hinges", drawerChannel: "Drawer channels", hangingRod: "Hanging rod", handle: "Handles", countertop: "Worktop", shutterFinish: "Shutters",
};
//////////////////////////////CHAGNES ENDED////////////////////////////////////////
export const MATERIAL_ROLE_RATE_PREFIX: Record<string, string> = {
  carcassBoard: "carcass.", backPanel: "backPanel", shutterFinish: "shutter.", edgeBanding: "edgeBanding", countertop: "countertop.",
  hinge: "hinge", drawerChannel: "drawerChannel", handle: "handle.", hangingRod: "hangingRod",
};

interface BreakdownRequest {
  rateKey: string;
  label: string;
  quantity: number;
  working: string;
  attachedMaterial?: MaterialSelection | null;
  /** Whole 8 × 4 ft sheets (from the cut list); quantity is then sheets × 32 sqft. */
  sheets?: number | null;
  /** Board thickness used in the cut list (the chosen brand's, else 16 / 12 mm). */
  thickness?: number | null;
}

/** Turns wanted lines into breakdown lines, reusing the saved line (and its _id) with the same rate key. */
const buildBreakdown = (existing: BreakdownLine[], requests: BreakdownRequest[], context: PricingContext): { lines: BreakdownLine[]; workings: Map<string, string>; origins: Map<string, RateOrigin> } => {
  const existingByKey = new Map(existing.map((line) => [line.rateKey, line]));
  const workings = new Map<string, string>();
  const origins = new Map<string, RateOrigin>();
  const lines = requests

    .filter((request) => request.quantity > 0)
    .map((request): BreakdownLine => {
      const previous = existingByKey.get(request.rateKey);
      const quantity = roundQuantity(request.quantity);
      const part = { rateKey: request.rateKey };
      const price = priceFor(context, previous?._id ?? null, part, request.rateKey, request.attachedMaterial);
      workings.set(request.rateKey, request.working);
      origins.set(request.rateKey, price.origin);
      const isPlywood = request.attachedMaterial?.materialType === "plywood";

      return {
        ...(previous?._id ? { _id: previous._id } : {}),
        label: request.label,
        rateKey: request.rateKey,
        rateConfigurationItemId: price.rateConfigurationItemId,
        rateConfigurationItemName: price.rateConfigurationItemName,
        unitPrice: price.unitPrice,
        quantity,
        unit: RATE_DEFINITION_BY_KEY.get(request.rateKey)?.unit ?? "piece",
        // unit: request.attachedMaterial?.rateConfigurationItemId ? request.attachedMaterial.unit : RATE_DEFINITION_BY_KEY.get(request.rateKey)?.unit ?? "piece",
        totalPrice: roundCurrency(price.unitPrice * quantity),
        // thickness: request.attachedMaterial?.thickness ?? null,
        // sheetAreaSqft: isPlywood ? SHEET_AREA_SQFT : null,
        // sheetsRequired: isPlywood
        //   ? Math.ceil(quantity / SHEET_AREA_SQFT)
        //   : null,
        // Sheet lines (carcass, back panel, laminate) carry the cut list's whole sheets and thickness.
        thickness: request.thickness ?? request.attachedMaterial?.thickness ?? null,
        sheetAreaSqft: request.sheets != null || isPlywood ? SHEET_AREA_SQFT : null,
        sheetsRequired: request.sheets != null
          ? request.sheets
          : isPlywood
            ? Math.ceil(quantity / SHEET_AREA_SQFT)
            : null,
      };
    });
  return { lines, workings, origins };
};

const priceOpening = (opening: EditorOpening, context: PricingContext, lines: QuoteLine[]): EditorOpening => {
  if (opening.openingType === "openArch") return { ...opening, priceBreakdown: [], quantity: 0, unitPrice: 0, totalPrice: 0 };
  const pricedIn = context.sharedOpenings?.get(opening.clientKey);
  if (pricedIn) {
    lines.push({ lineKey: `${opening.clientKey}-shared`, category: "openings", label: `${opening.code || opening.openingType} (wall ${opening.wallLabel}): shared door, priced in ${pricedIn}`, working: "One door between two rooms is counted once", quantity: 0, unit: "piece", unitPrice: 0, amount: 0, rateKey: "", origin: "sample", isIncluded: false });
    return { ...opening, priceBreakdown: [], quantity: 0, unit: "piece", unitPrice: 0, totalPrice: 0 };
  }
  const area = squareFeet(opening.width, opening.height);
  const isDoor = opening.openingType === "door";
  const requests: BreakdownRequest[] = [
    { rateKey: `opening.${opening.openingType}`, label: RATE_DEFINITION_BY_KEY.get(`opening.${opening.openingType}`)?.label ?? opening.openingType, quantity: isDoor ? 1 : area, working: isDoor ? "1 door" : `${Math.round(opening.width)} × ${Math.round(opening.height)} mm = ${area.toFixed(1)} sqft`, attachedMaterial: opening.materialSelection ?? null },
    { rateKey: "opening.mosquitoMesh", label: "Mosquito mesh", quantity: opening.hasMosquitoMesh ? area : 0, working: `${area.toFixed(1)} sqft` },
    { rateKey: "opening.grill", label: "Safety grill", quantity: opening.hasGrill ? area : 0, working: `${area.toFixed(1)} sqft` },
  ];
  const breakdown = buildBreakdown(opening.priceBreakdown, requests, context);
  const total = roundCurrency(breakdown.lines.reduce((sum, line) => sum + line.totalPrice, 0));
  for (const line of breakdown.lines) {
    lines.push({ lineKey: `${opening.clientKey}-${line.rateKey}`, category: "openings", label: `${opening.code || opening.openingType} (wall ${opening.wallLabel}): ${line.label}`, working: breakdown.workings.get(line.rateKey) ?? "", quantity: line.quantity, unit: line.unit, unitPrice: line.unitPrice, amount: line.totalPrice, rateKey: line.rateKey, origin: breakdown.origins.get(line.rateKey) ?? "sample", isIncluded: opening.isIncludedInQuote });
  }
  return { ...opening, priceBreakdown: breakdown.lines, quantity: 1, unit: "piece", unitPrice: total, totalPrice: total };
};

const SHUTTER_WIDTH = 450;

/** Board, shutter, worktop and hardware quantities of one modular unit, from its size and options. */
// export const furnitureBreakdownRequests = (item: EditorFurniture, room: EditorRoom): BreakdownRequest[] => {
export const furnitureBreakdownRequests = (item: EditorFurniture, room: EditorRoom, inHouseFinishes: string[] = DEFAULT_IN_HOUSE_SHUTTER_FINISHES): BreakdownRequest[] => {
  const entry = FURNITURE_CATALOG[item.furnitureType];
  const build = entry?.build ?? "storage";
  const { width, height, depth } = item;
  // const materials = room.furnitureMaterials;
  const materials = mergeMaterials(room.furnitureMaterials, item.materialOverrides);
  const shutterSelection = item.shutterFinishOverride ?? materials.shutterFinish;
  // const finishKind = isShutterFinishKind(shutterSelection.materialType) ? shutterSelection.materialType : room.roomKind === "kitchen" ? "acrylic" : "laminateMatt";
  const baseFinishType = room.furnitureMaterials.shutterFinish.materialType;
  const finishKind = isShutterFinishKind(baseFinishType) ? baseFinishType : room.roomKind === "kitchen" ? "acrylic" : "laminateMatt";

  // const boardKey = `carcass.${materials.carcassBoard.materialType || "bwpPlywood"}`;
  const boardKey = `carcass.${room.furnitureMaterials.carcassBoard.materialType || "bwpPlywood"}`;
  const requests: BreakdownRequest[] = [];
  const area = (first: number, second: number) => squareFeet(first, second);
  const partitions = Math.max(0, Math.ceil(width / 900) - 1);

  let carcassArea = 0;
  let carcassWorking = "";
  if (build === "bed") {
    carcassArea = area(width, depth) + 2 * area(depth, height) + 2 * area(width, height) + (item.hasHydraulicLift ? area(width, depth) : 0);
    carcassWorking = `top ${area(width, depth).toFixed(1)} + sides and ends ${(2 * area(depth, height) + 2 * area(width, height)).toFixed(1)}${item.hasHydraulicLift ? ` + storage base ${area(width, depth).toFixed(1)}` : ""} sqft`;
  } else if (build === "table" || build === "bench") {
    carcassArea = area(width, depth) + 2 * area(depth, height) + area(width, height / 2);
    carcassWorking = `top ${area(width, depth).toFixed(1)} + 2 legs ${(2 * area(depth, height)).toFixed(1)} + modesty ${area(width, height / 2).toFixed(1)} sqft`;
    //////////////////////////////CHANGES STARTED////////////////////////////
  } else if (build === "swing") {
    // Swing: 2-layer seat, seat frame rails, backrest + stiffener, 2 arms (same parts as the cut list; no back panel).
    const seat = 2 * area(width, depth);
    const frame = 2 * area(width, SWING_FRAME_HEIGHT) + 2 * area(depth, SWING_FRAME_HEIGHT) + Math.max(0, Math.ceil(width / 600) - 1) * area(depth, SWING_FRAME_HEIGHT);
    const backrest = area(width, Math.max(0, height - SWING_FRAME_HEIGHT - 36)) + area(width, SWING_FRAME_HEIGHT);
    const arms = 2 * area(depth, SWING_ARM_HEIGHT) + 2 * area(depth, SWING_ARM_TOP_WIDTH);
    carcassArea = seat + frame + backrest + arms;
    carcassWorking = `seat (2 layers) ${seat.toFixed(1)} + seat frame ${frame.toFixed(1)} + backrest ${backrest.toFixed(1)} + arms ${arms.toFixed(1)} sqft`;
    ///////////////////////////////CHAGNES ENDED////////////////////////////////////
  } else if (build !== "mirror") {
    const sides = 2 * area(height, depth);
    const topAndBottom = 2 * area(width, depth);
    const shelves = item.shelfCount * area(width, depth);
    const dividers = partitions * area(height, depth);
    carcassArea = sides + topAndBottom + shelves + dividers;
    carcassWorking = `2 sides ${sides.toFixed(1)} + top and bottom ${topAndBottom.toFixed(1)}${shelves ? ` + ${item.shelfCount} shelves ${shelves.toFixed(1)}` : ""}${dividers ? ` + ${partitions} dividers ${dividers.toFixed(1)}` : ""} sqft`;
  }
  // requests.push({ rateKey: boardKey, label: "Carcass boards", quantity: carcassArea, working: carcassWorking, attachedMaterial: materials.carcassBoard });
  // Boards are bought in whole 8 × 4 ft sheets: the sheets come from this furniture's own cut list
  // (its panels nested on sheets, wastage included), so the cut list, BOQ, project cost and quote show the same count.
  const boardSheets = unitBoardSheets(item, room, inHouseFinishes);
  const carcassBoards = boardSheets.filter((board) => board.boardRole === "carcass");
  const backBoards = boardSheets.filter((board) => board.boardRole === "backPanel");
  const carcassSheets = carcassBoards.reduce((total, board) => total + board.sheetCount, 0);
  const carcassPanelArea = carcassBoards.reduce((total, board) => total + board.panelSquareFeet, 0);
  if (carcassSheets > 0) {
    requests.push({
      rateKey: boardKey, label: "Carcass boards", quantity: carcassSheets * SHEET_AREA_SQUARE_FEET,
      working: `${carcassSheets} sheet${carcassSheets === 1 ? "" : "s"} (8 × 4 ft, ${carcassBoards[0].thickness} mm) × ${SHEET_AREA_SQUARE_FEET} sqft from the cut list; panels ${carcassPanelArea.toFixed(1)} sqft (${carcassWorking})`,
      attachedMaterial: materials.carcassBoard, sheets: carcassSheets, thickness: carcassBoards[0].thickness,
    });
    // } else if (carcassArea > 0) {
    //   // No cut list panels (should not happen): whole sheets of the area.
    //   const fallbackSheets = Math.ceil(carcassArea / SHEET_AREA_SQUARE_FEET);
    //   requests.push({ rateKey: boardKey, label: "Carcass boards", quantity: fallbackSheets * SHEET_AREA_SQUARE_FEET, working: `${fallbackSheets} sheets for ${carcassWorking}`, attachedMaterial: materials.carcassBoard, sheets: fallbackSheets });
    // }
    // No sheets outside the cut list: a unit with no cut list panels (or 0 typed) has no board line, so the
    // Materials panel, BOQ, project cost and quote always show the cut list's count.
  }
  void carcassArea; // the area is in the working (carcassWorking); the sheets come from the cut list
  const typedNote = (boards: typeof carcassBoards) => (boards.some((board) => board.isTyped) ? ` (typed by hand in the Materials panel; the nesting needs ${boards.reduce((total, board) => total + board.calculatedSheetCount, 0)})` : "");
  if (carcassSheets > 0 && requests.length > 0 && requests[requests.length - 1].rateKey === boardKey) requests[requests.length - 1].working += typedNote(carcassBoards);
  const backSheets = backBoards.reduce((total, board) => total + board.sheetCount, 0);
  // Closed units: back panel (+ drawer bottoms). Beds, tables and benches have no back panel, but their drawer
  // bottoms are cut from the back panel board, so they are priced on the same line.
  if (backSheets > 0) {
    const backPanelArea = backBoards.reduce((total, board) => total + board.panelSquareFeet, 0);
    requests.push({
      rateKey: "backPanel", label: hasBackPanel(item.furnitureType) ? "Back panel" : "Drawer bottoms (back panel board)", quantity: backSheets * SHEET_AREA_SQUARE_FEET,
      working: `${backSheets} sheet${backSheets === 1 ? "" : "s"} (8 × 4 ft, ${backBoards[0].thickness} mm) × ${SHEET_AREA_SQUARE_FEET} sqft from the cut list; back panel and drawer bottoms ${backPanelArea.toFixed(1)} sqft`,
      attachedMaterial: materials.backPanel, sheets: backSheets, thickness: backBoards[0].thickness,
    });
    requests[requests.length - 1].working += typedNote(backBoards);
  }
  // if (build !== "bed" && build !== "table" && build !== "bench" && build !== "mirror") requests.push({ rateKey: "backPanel", label: "Back panel", quantity: area(width, height), working: `${Math.round(width)} × ${Math.round(height)} mm`, attachedMaterial: materials.backPanel });

  const hasFront = entry ? entry.shutterOptions.length > 0 : true;
  const frontArea = area(width, height);
  if (build === "mirror") {
    requests.push({ rateKey: "shutter.glass", label: "Mirror with frame", quantity: frontArea, working: `${Math.round(width)} × ${Math.round(height)} mm` });
  } else if (hasFront && item.shutterType !== "open") {
    const shutterKey = item.shutterType === "glass" ? "shutter.glass" : `shutter.${finishKind}`;
    // requests.push({ rateKey: shutterKey, label: item.shutterType === "glass" ? "Glass shutters" : "Shutters", quantity: frontArea, working: `front ${Math.round(width)} × ${Math.round(height)} mm`, attachedMaterial: item.shutterType === "glass" ? null : shutterSelection });
    // A laminate (in-house) shutter's board is in the carcass sheets above; its laminate is bought in whole sheets.
    const isSheetFinish = item.shutterType !== "glass" && inHouseFinishes.includes(finishKind);
    const laminateSheets = isSheetFinish ? Math.ceil(frontArea / SHEET_AREA_SQUARE_FEET - 1e-9) : 0;
    if (isSheetFinish && laminateSheets > 0) {
      requests.push({ rateKey: shutterKey, label: "Shutters", quantity: laminateSheets * SHEET_AREA_SQUARE_FEET, working: `front ${Math.round(width)} × ${Math.round(height)} mm = ${frontArea.toFixed(1)} sqft → ${laminateSheets} laminate sheet${laminateSheets === 1 ? "" : "s"} × ${SHEET_AREA_SQUARE_FEET} sqft`, attachedMaterial: shutterSelection, sheets: laminateSheets });
    } else {
      requests.push({ rateKey: shutterKey, label: item.shutterType === "glass" ? "Glass shutters" : "Shutters", quantity: frontArea, working: `front ${Math.round(width)} × ${Math.round(height)} mm`, attachedMaterial: item.shutterType === "glass" ? null : shutterSelection });
    }
  }

  const isDrawerUnit = build === "drawers";
  const shutterCount = hasFront && item.shutterType !== "open" && !isDrawerUnit && build !== "mirror" ? Math.max(1, Math.round(width / SHUTTER_WIDTH)) : 0;
  const hingesPerShutter = height > 1500 ? 4 : height > 900 ? 3 : 2;
  if (shutterCount > 0) requests.push({ rateKey: "hinge", label: "Soft-close hinges", quantity: shutterCount * hingesPerShutter, working: `${shutterCount} shutters × ${hingesPerShutter} hinges`, attachedMaterial: materials.hinge });
  const drawerCount = isDrawerUnit || build === "table" || build === "bench" ? item.drawerCount : 0;
  const internalDrawers = item.accessories.filter((accessory) => accessory.accessoryType === "internalDrawer").length;
  if (drawerCount + internalDrawers > 0) requests.push({ rateKey: "drawerChannel", label: "Drawer channels", quantity: drawerCount + internalDrawers, working: `${drawerCount + internalDrawers} drawers`, attachedMaterial: materials.drawerChannel });
  // Reverted to use the merged/override-aware `materials` value, not the room default.
  // The room-default version (previously active) ignored this item's own materialOverrides,
  // which silently dropped per-item handle choices that differ from the room default.
  // No corresponding bug ticket/comment was found explaining the room-default version as intentional.
  const handleStyle = materials.handle.materialType || "barHandle";
  // const handleStyle = room.furnitureMaterials.handle.materialType || "barHandle";
  const handleKey = `handle.${handleStyle}`;
  if (handleStyle === "gProfile") {
    if (shutterCount + drawerCount > 0) requests.push({ rateKey: handleKey, label: "G-profile handle", quantity: runningFeet(width) * Math.max(1, drawerCount), working: `${Math.round(width)} mm × ${Math.max(1, drawerCount)} rows`, attachedMaterial: materials.handle });
  } else if (handleStyle !== "handleless" && shutterCount + drawerCount > 0) {
    // requests.push({ rateKey: handleKey, label: "Handles", quantity: shutterCount + drawerCount, working: `${shutterCount} shutters + ${drawerCount} drawers`, attachedMaterial: materials.handle });
    requests.push({ rateKey: handleKey, label: "Handles", quantity: shutterCount + drawerCount, working: `${shutterCount} shutters + ${drawerCount} drawers`, attachedMaterial: materials.handle });

  }
  if (entry?.hasCountertop) {
    const countertopKey = `countertop.${materials.countertop.materialType === "quartz" ? "quartz" : "granite"}`;
    requests.push({ rateKey: countertopKey, label: "Worktop", quantity: area(width, depth + 40), working: `${Math.round(width)} × ${Math.round(depth + 40)} mm (40 mm nosing)`, attachedMaterial: materials.countertop });
  }
  if (entry?.hasPlinth && item.heightFromFloor > 0) requests.push({ rateKey: "plinth", label: "Plinth", quantity: runningFeet(width), working: `${Math.round(width)} mm` });
  if (item.hasHangingRod) requests.push({ rateKey: "hangingRod", label: "Hanging rod", quantity: runningFeet(width), working: `${Math.round(width)} mm`, attachedMaterial: materials.hangingRod });
  if (entry?.isBed && item.hasUpholsteredHeadboard) requests.push({ rateKey: "headboard.upholstered", label: "Upholstered headboard", quantity: area(width, item.headboardHeight || entry.headboardHeight), working: `${Math.round(width)} × ${Math.round(item.headboardHeight || entry.headboardHeight)} mm` });
  // Quantities typed by hand in the Materials panel (per material); sheet materials in pieces (8 × 4 ft sheets).
  const typedQuantities = item.materialQuantities ?? {};
  for (const [role, typed] of Object.entries(typedQuantities) as [keyof typeof MATERIAL_ROLE_RATE_PREFIX, number][]) {
    if (typed == null || !(typed >= 0)) continue;
    // Plywood and back panel sheets typed by hand are applied in the cut list (unitBoardSheets), so every document has them.
    if (role === "carcassBoard" || role === "backPanel") continue;
    const prefix = MATERIAL_ROLE_RATE_PREFIX[role];
    const request = prefix ? requests.find((candidate) => candidate.rateKey.startsWith(prefix)) : undefined;
    /////////////////////////////CHANGES STARTED/////////////////////////////////////
    // if (!request) continue;
    // The design has none of this material (e.g. hinges on a bed) but the staff typed a quantity: add it, priced at the
    // chosen material's rate (else the studio rate). It then shows in the quote, BOQ, project cost and quotation.
    if (!request) {
      const addedKey = role === "hinge" ? "hinge"
        : role === "drawerChannel" ? "drawerChannel"
          : role === "hangingRod" ? "hangingRod"
            : role === "handle" ? handleKey
              : role === "countertop" ? `countertop.${materials.countertop?.materialType === "quartz" ? "quartz" : "granite"}`
                : role === "shutterFinish" ? `shutter.${finishKind}`
                  : null;
      if (addedKey && typed > 0) {
        requests.push({
          rateKey: addedKey,
          label: `${ADDED_BY_HAND_LABELS[role] ?? role} (added by hand)`,
          quantity: typed,
          working: `${typed} added by hand in the Materials panel (the design has none)`,
          attachedMaterial: materials[role as keyof typeof materials] ?? null,
        });
      }
      continue;
    }
    //////////////////////////////CHAGNES ENDED////////////////////////////////////////
    if (request.sheets != null) {
      request.working = `${typed} sheet${typed === 1 ? "" : "s"} typed by hand (calculated ${request.sheets}) × ${SHEET_AREA_SQUARE_FEET} sqft`;
      request.sheets = typed;
      request.quantity = typed * SHEET_AREA_SQUARE_FEET;
    } else {
      request.working = `${typed} typed by hand (calculated ${Math.round(request.quantity * 100) / 100})`;
      request.quantity = typed;
    }
  }
  return requests;
};

/**
 * Factory fabrication of one unit built in the factory: (carcass + back panel sheets) × 32 sqft × edge banding rate.
 * Laminate is not counted. Site-made units have none. Without rates in the context (documents, variants), a saved
 * fabrication keeps its saved rate with today's sheets; while prices are locked the saved rate is kept too.
 */
export const fabricationOfFurniture = (item: EditorFurniture, breakdownLines: BreakdownLine[], context: PricingContext): FurnitureFabrication | null => {
  //////////////////////////CHAGNES STARTED//////////////////////////
  // Switch off in the Quote tab: no fabrication at all, so the quote, cut list, BOQ, project cost and quotation show ₹0.
  if (context.isFabricationCostEnabled === false) return null;
  /////////////////////////////CHANGES ENDED//////////////////////////X
  const saved = item.fabrication ?? null;
  const route = context.routeOf ? context.routeOf(item) : (saved?.route === "site" ? "site" : "factory");
  if (route !== "factory") return null;
  const config = context.factoryFabrication ?? null;
  if (!config && !saved) return null;
  const counted = new Set(config?.countedBoards ?? ["carcass", "backPanel"]);
  const sheetsOf = (isRole: (rateKey: string) => boolean) => breakdownLines.filter((line) => isRole(line.rateKey)).reduce((total, line) => total + (line.sheetsRequired ?? 0), 0);
  const carcassSheets = counted.has("carcass") ? sheetsOf((rateKey) => rateKey.startsWith("carcass.")) : 0;
  const backPanelSheets = counted.has("backPanel") ? sheetsOf((rateKey) => rateKey === "backPanel") : 0;
  const sheets = carcassSheets + backPanelSheets;
  if (sheets <= 0) return null;
  const option = config ? config.edgeBandingOptions.find((candidate) => candidate.key === config.selectedEdgeBanding) ?? config.edgeBandingOptions[0] : null;
  const keepSaved = Boolean(saved && (!config || (context.isLocked && saved.edgeBanding === option?.key)));
  const ratePerSquareFoot = keepSaved && saved ? saved.ratePerSquareFoot : option?.ratePerSquareFoot ?? 0;
  const edgeBanding = keepSaved && saved ? saved.edgeBanding : option?.key ?? "";
  const edgeBandingLabel = keepSaved && saved ? saved.edgeBandingLabel : option?.label ?? edgeBanding;
  const sheetAreaSquareFeet = config?.sheetAreaSquareFeet || saved?.sheetAreaSquareFeet || SHEET_AREA_SQUARE_FEET;
  const squareFeet = sheets * sheetAreaSquareFeet;
  const fabricationCost = roundCurrency(squareFeet * ratePerSquareFoot);
  return {
    route, edgeBanding, edgeBandingLabel, ratePerSquareFoot, carcassSheets, backPanelSheets, sheets, sheetAreaSquareFeet, squareFeet, fabricationCost,
    // method: `(${carcassSheets} carcass + ${backPanelSheets} back panel sheets) × ${sheetAreaSquareFeet} sqft = ${squareFeet} sqft × ₹${ratePerSquareFoot} (${edgeBandingLabel}) = ₹${fabricationCost}`,
    // With the reason, so a jump in the unit's price is explained where the amount is added.
    method: `Added because this unit is built in the factory ("Where each unit is built" = Factory): the factory cuts and edge-bands the boards, and the site carpenters only install it. (${carcassSheets} carcass + ${backPanelSheets} back panel sheets) × ${sheetAreaSquareFeet} sqft = ${squareFeet} sqft × ₹${ratePerSquareFoot} (${edgeBandingLabel}) = ₹${fabricationCost}. Made at site instead: no fabrication, but the carpenters build the unit at site (more site labour).`,
  };
};



const priceFurniture = (item: EditorFurniture, room: EditorRoom, context: PricingContext, lines: QuoteLine[]): EditorFurniture => {
  const label = `${item.code || "Unit"} ${FURNITURE_CATALOG[item.furnitureType]?.displayName ?? item.furnitureType}`;
  const accessories = item.accessories.map((accessory) => {
    const rateKey = `accessory.${accessory.accessoryType}`;
    // const price = priceFor(context, accessory._id ?? null, accessory, rateKey);
    const price = priceFor(context, accessory._id ?? null, accessory, rateKey, attachedFrom(accessory));
    const quantity = Math.max(1, accessory.quantity || 1);
    const amount = roundCurrency(price.unitPrice * quantity);
    lines.push({ lineKey: `${item.clientKey}-${accessory._id ?? accessory.accessoryType}`, category: "furniture", label: `${label}: ${accessory.label || accessory.accessoryType}`, working: `${quantity} no.`, quantity, unit: "piece", unitPrice: price.unitPrice, amount, rateKey, origin: price.origin, isIncluded: true });
    return { ...accessory, quantity, unit: "piece" as PriceUnit, unitPrice: price.unitPrice, rateConfigurationItemId: price.rateConfigurationItemId, rateConfigurationItemName: price.rateConfigurationItemName, totalPrice: amount };
  });
  const accessoriesTotal = roundCurrency(accessories.reduce((sum, accessory) => sum + accessory.totalPrice, 0));
  if (item.pricingMethod === "rateConfigurationItem") {
    const productTotal = roundCurrency(item.unitPrice * item.quantity);
    const materialCost = roundCurrency(productTotal + accessoriesTotal);
    lines.push({ lineKey: `${item.clientKey}-product`, category: "furniture", label, working: `${item.quantity} × catalogue product`, quantity: item.quantity, unit: item.unit, unitPrice: item.unitPrice, amount: productTotal, rateKey: "", origin: "material", isIncluded: true });
    // A catalogue product has no carpenter labour, so no labour detail either.
    // return { ...item, accessories, materialCost, labourCost: 0, labour: null, installationCost: 0, marginAmount: 0, totalPrice: materialCost };
    return { ...item, accessories, materialCost, labourCost: 0, labour: null, installationCost: 0, marginAmount: 0, fabricationCost: 0, fabrication: null, totalPrice: materialCost };
    // return { ...item, accessories, materialCost, labourCost: 0, installationCost: 0, marginAmount: 0, totalPrice: materialCost };
  }
  // const breakdown = buildBreakdown(item.priceBreakdown, furnitureBreakdownRequests(item, room), context);
  const breakdown = buildBreakdown(item.priceBreakdown, furnitureBreakdownRequests(item, room, context.inHouseShutterFinishes ?? DEFAULT_IN_HOUSE_SHUTTER_FINISHES), context);
  for (const line of breakdown.lines) {
    // lines.push({ lineKey: `${item.clientKey}-${line.rateKey}`, category: "furniture", label: `${label}: ${line.label}`, working: breakdown.workings.get(line.rateKey) ?? "", quantity: line.quantity, unit: line.unit, unitPrice: line.unitPrice, amount: line.totalPrice, rateKey: line.rateKey, origin: breakdown.origins.get(line.rateKey) ?? "sample", isIncluded: true });
    const isSheetLine = line.sheetsRequired != null && (line.rateKey.startsWith("carcass.") || line.rateKey === "backPanel" || line.rateKey.startsWith("shutter."));
    lines.push({ lineKey: `${item.clientKey}-${line.rateKey}`, category: "furniture", label: `${label}: ${line.label}`, working: breakdown.workings.get(line.rateKey) ?? "", quantity: line.quantity, unit: line.unit, unitPrice: line.unitPrice, amount: line.totalPrice, rateKey: line.rateKey, origin: breakdown.origins.get(line.rateKey) ?? "sample", isIncluded: true, sheets: isSheetLine ? line.sheetsRequired : null, thickness: isSheetLine ? line.thickness : null });
  }
  const { settings } = context;
  const materialCost = roundCurrency(breakdown.lines.reduce((sum, line) => sum + line.totalPrice, 0) + accessoriesTotal);

  // const labourCost = roundCurrency((materialCost * settings.labourPercentage) / 100);

  // below is the previous one 
  // const labourArea = squareFeet(item.width, item.height);
  // const labourCost = item.labourCategoryName && item.labourRatePerSquareFoot > 0
  //   ? roundCurrency(labourArea * item.labourRatePerSquareFoot)
  //   : roundCurrency((materialCost * settings.labourPercentage) / 100);



  //  belwo is the new one
  // Beds and tables/benches are worked on their footprint (width x depth); 
  // everything else on its front face (width x height).
  //   const build = FURNITURE_CATALOG[item.furnitureType]?.build ?? "storage";
  // const labourArea = build === "bed" || build === "table" || build === "bench" ? squareFeet(item.width, item.depth) : squareFeet(item.width, item.height);
  // const labourCost = item.labourCategoryName && item.labourRatePerSquareFoot > 0
  //   ? roundCurrency(labourArea * item.labourRatePerSquareFoot)
  //   : roundCurrency((materialCost * settings.labourPercentage) / 100);

  // const labourCost = 0; // labour is priced once for the whole studio (Labour tab), not per furniture
  // labour is priced once for the furniture (Labour tab), not for whole studio 

  // Labour Engine first (hours × day rates); the sq ft formula only when the engine gives nothing for this unit.
  const engineLabourCost = context.moduleLabourCost ? context.moduleLabourCost(item) : null;

  const labourCost = engineLabourCost != null
    ? roundCurrency(engineLabourCost)
    : furnitureLabourCost(item.furnitureType, item.width, item.height, item.depth, item.labourCategoryName, item.labourRatePerSquareFoot);


  // Full labour detail next to labourCost. Its labourCost is always the same figure as the item's labourCost.
  // No resolver given (documents, variants): keep what was saved. Engine has nothing for this unit: null.
  const engineLabourDetail = context.moduleLabourDetail ? context.moduleLabourDetail(item) : undefined;
  const labour: FurnitureLabour | null = engineLabourDetail === undefined
    ? item.labour ?? null
    : engineLabourDetail && engineLabourCost != null ? { ...engineLabourDetail, labourCost } : null;

  // const hubLabourMultiplier = 1 + (context.hubLabourPercentage ?? 0) / 100;
  // const labourCost = engineLabourCost != null
  //   ? roundCurrency(engineLabourCost)
  //   : roundCurrency(furnitureLabourCost(item.furnitureType, item.width, item.height, item.depth, item.labourCategoryName, item.labourRatePerSquareFoot) * hubLabourMultiplier);

  // const installationCost = roundCurrency((materialCost * settings.installationPercentage) / 100);
  const installationCost = 0; // installation is no longer a percentage-based charge

  // const marginAmount = roundCurrency(((materialCost + labourCost + installationCost) * settings.marginPercentage) / 100);
  // const marginAmount = roundCurrency((materialCost * settings.marginPercentage) / 100);
  // Factory fabrication (edge banding on the carcass + back panel sheets) is part of the unit's price, with margin.
  const fabrication = fabricationOfFurniture(item, breakdown.lines, context);
  const fabricationCost = fabrication?.fabricationCost ?? 0;
  if (fabrication && fabricationCost > 0) {
    lines.push({ lineKey: `${item.clientKey}-fabrication`, category: "furniture", label: `${label}: Factory fabrication (${fabrication.edgeBandingLabel})`, working: fabrication.method, quantity: fabrication.squareFeet, unit: "squareFoot", unitPrice: fabrication.ratePerSquareFoot, amount: fabricationCost, rateKey: "fabrication.edgeBanding", origin: "studio", isIncluded: true });
  }
  const marginAmount = roundCurrency(((materialCost + fabricationCost) * settings.marginPercentage) / 100);
  return {
    ...item, accessories, priceBreakdown: breakdown.lines, materialCost, labourCost, installationCost, marginAmount,
    labour,
    fabricationCost,
    fabrication,
    // totalPrice: roundCurrency(materialCost + installationCost + marginAmount)
    totalPrice: roundCurrency(materialCost + fabricationCost + installationCost + marginAmount)
  };
  // return { ...item, accessories, priceBreakdown: breakdown.lines, materialCost, labourCost, installationCost, marginAmount, totalPrice: roundCurrency(materialCost + labourCost + installationCost + marginAmount) };
};

/* ------------------------------------------------------------------ */
/* Lights, points, loose items                                         */
/* ------------------------------------------------------------------ */

const priceLight = (light: EditorLight, context: PricingContext, lines: QuoteLine[]): EditorLight => {
  const rateKey = `light.${light.lightType}`;
  const entry = LIGHT_CATALOG[light.lightType];
  const attachedLight = attachedFrom(light);
  const price = priceFor(context, light._id ?? null, light, rateKey, attachedLight);
  // // A chosen product costs exactly rate × quantity (pieces or running feet). Without one, the old rules apply.
  // const quantity = attachedLight ? roundQuantity(light.quantity > 0 ? light.quantity : 1) : 1;
  // // const unit: PriceUnit = attachedLight && light.unit === "runningFoot" ? "runningFoot" : "piece";
  // const unit: PriceUnit = "piece"; // was: attachedLight && light.unit === "runningFoot" ? ... : "piece"

  // // const unitPrice = attachedLight
  // //   ? price.unitPrice
  // //   : context.isLocked && price.origin === "locked" ? price.unitPrice : entry.hasLength ? roundCurrency(price.unitPrice * light.lengthInRunningFeet) : price.unitPrice;

  // const unitPrice = price.unitPrice; // lights are always priced per piece now, length never multiplies price
  // const wiringPrice = priceFor(context, light._id ? `${light._id}/wiring` : null, light.wiring, "light.wiring", attachedFrom(light.wiring));
  // const wiringQuantity = attachedLight && unit === "piece" ? quantity : 1;

  const quantity = roundQuantity(light.quantity > 0 ? light.quantity : 1);
  const unit: PriceUnit = "piece";
  const unitPrice = price.unitPrice;
  const wiringPrice = priceFor(context, light._id ? `${light._id}/wiring` : null, light.wiring, "light.wiring", attachedFrom(light.wiring));
  const wiringQuantity = quantity;

  const fittingTotal = roundCurrency(unitPrice * quantity);
  const wiringTotal = roundCurrency(wiringPrice.unitPrice * wiringQuantity);

  // lines.push({ lineKey: light.clientKey, category: "lighting", label: `${entry.displayName} ${light.wattage} W`, working: attachedLight ? `${quantity} ${unit === "runningFoot" ? "ft" : "no."} × ₹${unitPrice}` : entry.hasLength ? `${light.lengthInRunningFeet} ft × ₹${price.unitPrice}/rft` : "1 fitting", quantity, unit, unitPrice, amount: fittingTotal, rateKey, origin: price.origin, isIncluded: light.isIncludedInQuote });
  lines.push({
    lineKey: light.clientKey, category: "lighting", label: `${entry.displayName} ${light.wattage} W`,
    working: `${quantity} no. × ₹${unitPrice}`,
    quantity, unit: "piece", unitPrice, amount: fittingTotal, rateKey, origin: price.origin, isIncluded: light.isIncludedInQuote,
  });

  lines.push({ lineKey: `${light.clientKey}-wiring`, category: "lighting", label: `Wiring for ${entry.displayName.toLowerCase()}`, working: `${wiringQuantity} point${wiringQuantity > 1 ? "s" : ""}`, quantity: wiringQuantity, unit: "piece", unitPrice: wiringPrice.unitPrice, amount: wiringTotal, rateKey: "light.wiring", origin: wiringPrice.origin, isIncluded: light.isIncludedInQuote });
  return {
    ...light,
    quantity,
    unit,
    unitPrice,
    rateConfigurationItemId: price.rateConfigurationItemId,
    rateConfigurationItemName: price.rateConfigurationItemName,
    totalPrice: fittingTotal,
    wiring: { ...light.wiring, quantity: wiringQuantity, unit: "piece", unitPrice: wiringPrice.unitPrice, rateConfigurationItemId: wiringPrice.rateConfigurationItemId, rateConfigurationItemName: wiringPrice.rateConfigurationItemName, totalPrice: wiringTotal },
  };
};
const pricePoint = (point: EditorElectricalPoint, context: PricingContext, lines: QuoteLine[]): EditorElectricalPoint => {
  const rateKey = `point.${point.pointType}`;
  // const price = priceFor(context, point._id ?? null, point, rateKey);
  const price = priceFor(context, point._id ?? null, point, rateKey, attachedFrom(point));
  const quantity = Math.max(1, point.quantity || 1);
  const amount = roundCurrency(price.unitPrice * quantity);
  lines.push({ lineKey: point.clientKey, category: "electrical", label: `${RATE_DEFINITION_BY_KEY.get(rateKey)?.label ?? point.pointType} (wall ${point.wallLabel})`, working: `${quantity} point${quantity > 1 ? "s" : ""}`, quantity, unit: "piece", unitPrice: price.unitPrice, amount, rateKey, origin: price.origin, isIncluded: point.isIncludedInQuote });
  return { ...point, quantity, unit: "piece", unitPrice: price.unitPrice, rateConfigurationItemId: price.rateConfigurationItemId, rateConfigurationItemName: price.rateConfigurationItemName, totalPrice: amount };
};

const priceDecor = (item: EditorDecor, context: PricingContext, lines: QuoteLine[]): EditorDecor => {
  const rateKey = `decor.${item.decorType}`;
  // A brand product keeps the price of its Rate Configuration item.
  const isBrandProduct = !DECOR_CATALOG[item.decorType] && item.unitPrice > 0;
  const price = isBrandProduct ? { unitPrice: item.unitPrice, rateConfigurationItemId: item.rateConfigurationItemId, rateConfigurationItemName: item.rateConfigurationItemName, origin: "material" as RateOrigin } : priceFor(context, item._id ?? null, item, rateKey, attachedFrom(item));
  const quantity = Math.max(1, item.quantity || 1);
  const amount = roundCurrency(price.unitPrice * quantity);
  lines.push({ lineKey: item.clientKey, category: "decor", label: item.label || DECOR_CATALOG[item.decorType]?.displayName || item.decorType, working: `${quantity} no.`, quantity, unit: "piece", unitPrice: price.unitPrice, amount, rateKey, origin: price.origin, isIncluded: item.isIncludedInQuote });
  return { ...item, quantity, unit: "piece", unitPrice: price.unitPrice, rateConfigurationItemId: price.rateConfigurationItemId, rateConfigurationItemName: price.rateConfigurationItemName, totalPrice: amount };
};

/* ------------------------------------------------------------------ */
/* Room and studio                                                     */
/* ------------------------------------------------------------------ */

const emptyTotals = (): Record<QuoteCategory, number> => ({ furniture: 0, walls: 0, floor: 0, ceiling: 0, openings: 0, lighting: 0, electrical: 0, decor: 0 });

export const priceRoom = (room: EditorRoom, context: PricingContext): { room: EditorRoom; quote: RoomQuote } => {
  const lines: QuoteLine[] = [];
  const walls = priceWalls(room, context, lines);
  const floor = priceFloor(room, context, lines);
  const ceiling = priceCeiling(room, context, lines);
  const openings = room.openings.map((opening) => priceOpening(opening, context, lines));
  const furniture = room.furniture.map((item) => priceFurniture(item, room, context, lines));
  const lights = room.lights.map((light) => priceLight(light, context, lines));
  const electricalPoints = room.electricalPoints.map((point) => pricePoint(point, context, lines));
  const decorItems = room.decorItems.map((item) => priceDecor(item, context, lines));

  const totals = emptyTotals();
  totals.furniture = roundCurrency(furniture.reduce((sum, item) => sum + item.totalPrice, 0));
  totals.walls = roundCurrency(walls.reduce((sum, wall) => sum + wall.layers.reduce((layerSum, layer) => layerSum + layer.totalPrice, 0), 0));
  totals.floor = roundCurrency(floor.totalPrice + floor.skirting.totalPrice);
  totals.ceiling = roundCurrency(ceiling.ceilingType === "none" ? 0 : ceiling.totalPrice + (ceiling.hasCoveLight ? ceiling.coveLight.totalPrice : 0));
  totals.openings = roundCurrency(openings.reduce((sum, opening) => sum + (opening.isIncludedInQuote ? opening.totalPrice : 0), 0));
  totals.lighting = roundCurrency(lights.reduce((sum, light) => sum + (light.isIncludedInQuote ? light.totalPrice + light.wiring.totalPrice : 0), 0));
  totals.electrical = roundCurrency(electricalPoints.reduce((sum, point) => sum + (point.isIncludedInQuote ? point.totalPrice : 0), 0));
  totals.decor = roundCurrency(decorItems.reduce((sum, item) => sum + (item.isIncludedInQuote ? item.totalPrice : 0), 0));
  const subtotal = roundCurrency(Object.values(totals).reduce((sum, amount) => sum + amount, 0));
  const pricedRoom: EditorRoom = {
    ...room,
    walls,
    floor,
    ceiling,
    openings,
    furniture,
    lights,
    electricalPoints,
    decorItems,
    pricing: {
      furnitureTotal: totals.furniture,
      wallsTotal: totals.walls,
      floorTotal: totals.floor,
      ceilingTotal: totals.ceiling,
      openingsTotal: totals.openings,
      lightingTotal: totals.lighting,
      electricalTotal: totals.electrical,
      decorTotal: totals.decor,
      subtotal,
    },
  };
  return {
    room: pricedRoom,
    quote: {
      roomKey: room.clientKey,
      roomName: room.name,
      lines,
      totals,
      subtotal,
      furnitureMaterialCost: roundCurrency(furniture.reduce((sum, item) => sum + item.materialCost, 0)),
      //////////////////////////CHAGNES STARTED//////////////////////////
      furnitureFabricationCost: roundCurrency(furniture.reduce((sum, item) => sum + (item.fabricationCost ?? 0), 0)),
      /////////////////////////////CHANGES ENDED//////////////////////////
      furnitureLabourCost: roundCurrency(furniture.reduce((sum, item) => sum + furnitureLabourCostOf(item), 0)),
      // furnitureLabourCost: roundCurrency(furniture.reduce((sum, item) => sum + item.labourCost, 0)),
      furnitureInstallationCost: roundCurrency(furniture.reduce((sum, item) => sum + item.installationCost, 0)),
      furnitureMarginAmount: roundCurrency(furniture.reduce((sum, item) => sum + item.marginAmount, 0)),
    },
  };
};

/** Prices every room and the studio, the same way the backend recalculates on save. */
export const priceStudio = (rooms: EditorRoom[], context: PricingContext, additionalCharges: { amount?: number }[] = []): { rooms: EditorRoom[]; quote: StudioQuote } => {
  const studioContext: PricingContext = { ...context, sharedOpenings: context.sharedOpenings ?? findSharedOpenings(rooms) };
  const priced = rooms.map((room) => priceRoom(room, studioContext));


  const itemLabourTotal = roundCurrency(priced.reduce((sum, entry) => sum + entry.quote.furnitureLabourCost, 0));
  const labourBase = context.labourPlanBase ?? itemLabourTotal;
  // const labourTotal = roundCurrency(labourBase * (1 + (context.hubLabourPercentage ?? 0) / 100));

  const labourAfterHub = roundCurrency(labourBase * (1 + (context.hubLabourPercentage ?? 0) / 100));
  const labourMargin = roundCurrency((labourAfterHub * context.settings.marginPercentage) / 100);
  const labourTotal = roundCurrency(labourAfterHub + labourMargin);


  const roomsSubtotal = roundCurrency(priced.reduce((sum, entry) => sum + entry.quote.subtotal, 0));
  const subtotal = roundCurrency(roomsSubtotal + labourTotal);

  // const subtotal = roundCurrency(priced.reduce((sum, entry) => sum + entry.quote.subtotal, 0));

  // const totalSquareFeet = roundQuantity(rooms.reduce((sum, room) => sum + squareFeet(room.width, room.depth), 0));

  // const labourRate = (context.labourCost ?? []).reduce((sum, row) => sum + row.ratePerSquareFoot, 0);
  // const labourRooms: LabourRoomLine[] = rooms.map((room) => {
  //   const area = roundQuantity(squareFeet(room.width, room.depth));
  //   return { roomKey: room.clientKey, roomName: room.name, squareFeet: area, amount: roundCurrency(area * labourRate) };
  // });
  // const totalSquareFeet = roundQuantity(labourRooms.reduce((sum, line) => sum + line.squareFeet, 0));

  // const labourRows = (context.labourCost ?? []).map((row) => ({ ...row, totalSquareFeet, totalCost: roundCurrency(row.ratePerSquareFoot * totalSquareFeet) }));
  // const labourTotal = roundCurrency(labourRows.reduce((sum, row) => sum + row.totalCost, 0));
  // const subtotal = roundCurrency(priced.reduce((sum, entry) => sum + entry.quote.subtotal, 0) + labourTotal);

  // Same order as the backend: project adjustment on the subtotal, then GST on the adjusted amount.
  const adjustmentAmount = roundCurrency((subtotal * (context.settings.projectAdjustmentPercentage ?? 0)) / 100);
  /////////////////////////////CHANGES STARTED/////////////////////////////////////
  // const taxableAmount = roundCurrency(subtotal + adjustmentAmount);
  // const gstAmount = roundCurrency((taxableAmount * context.settings.gstPercentage) / 100);
  // Order: materials and labour → additional charges (with margin) → total → GST → total incl. GST.
  // (Additional charges were added after GST before.)
  const additionalChargesBeforeGst = roundCurrency(additionalCharges.reduce((sum, charge) => sum + (charge.amount ?? 0), 0) * (1 + context.settings.marginPercentage / 100));
  const taxableAmount = roundCurrency(subtotal + adjustmentAmount + additionalChargesBeforeGst);
  const gstAmount = roundCurrency((taxableAmount * context.settings.gstPercentage) / 100);
  //////////////////////////////CHAGNES ENDED////////////////////////////////////////


  // const additionalChargesTotal = roundCurrency(additionalCharges.reduce((sum, charge) => sum + (charge.amount ?? 0), 0)); // ← new
  /////////////////////////////CHANGES STARTED/////////////////////////////////////
  // (worked out above, before GST, as additionalChargesBeforeGst)
  // const additionalChargesTotal = roundCurrency(additionalCharges.reduce((sum, charge) => sum + (charge.amount ?? 0), 0));
  // const additionalChargesMargin = roundCurrency((additionalChargesTotal * context.settings.marginPercentage) / 100);
  // const additionalChargesWithMargin = roundCurrency(additionalChargesTotal + additionalChargesMargin);
  //////////////////////////////CHAGNES ENDED////////////////////////////////////////



  const allLines = priced.flatMap((entry) => entry.quote.lines);
  return {
    rooms: priced.map((entry) => entry.room),
    quote: {
      rooms: priced.map((entry) => entry.quote),
      subtotal,
      // labourRooms, labourRows, labourTotal, totalSquareFeet,

      labourTotal,
      adjustmentAmount,
      taxableAmount,
      gstAmount,
      // grandTotal: roundCurrency(taxableAmount + gstAmount),
      // grandTotal: roundCurrency(taxableAmount + gstAmount + additionalChargesTotal),  // ← changed
      /////////////////////////////CHANGES STARTED/////////////////////////////////////
      // grandTotal: roundCurrency(taxableAmount + gstAmount + additionalChargesWithMargin),
      // The additional charges (with margin) are inside taxableAmount now, so GST is charged on them too.
      grandTotal: roundCurrency(taxableAmount + gstAmount),
      additionalChargesAmount: additionalChargesBeforeGst,
      //////////////////////////////CHAGNES ENDED////////////////////////////////////////

      sampleRateKeys: [...new Set(allLines.filter((line) => line.origin === "sample" && line.unitPrice > 0 && line.isIncluded).map((line) => line.rateKey))],
      missingRateKeys: [...new Set(allLines.filter((line) => line.origin === "missing" && line.isIncluded).map((line) => line.rateKey))],
    },
  };
};