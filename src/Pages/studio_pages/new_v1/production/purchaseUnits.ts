// purchaseUnits.ts  (NEW FILE)
/**
 * Turns the quantities the studio prices with (mostly sq ft) into the units a shop sells in, for the BOQ that is
 * sent to vendors and for the Qty column of Project cost:
 *
 *   plywood / boards     sheets of 8 × 4 ft (32 sq ft), always rounded UP: 56 sq ft ÷ 32 = 1.75 → 2 sheets
 *   paint                litres, rounded up      texture paint   litres, rounded up
 *   wallpaper            rolls + sq ft           tiles, planks   boxes + pieces + sq ft (tile size can be changed)
 *   light wiring         metres of wire          hinges          pairs
 *   lights, doors, points, accessories          pieces (as before)
 *
 * Only the QUANTITY shown changes. Money is never worked out from these units: every amount stays the studio's
 * sq ft × rate, so nothing here changes a price or a total.
 *
 * Every figure below that is not something the studio stores is an assumption, kept in PURCHASE_ASSUMPTIONS so it
 * can be corrected in one place. They are placeholders until checked with the site team and the vendors.
 */
import type { TileSizeOption } from "../catalog/finishCatalog";
import { FLOOR_FINISHES, WALL_TILE_SIZES } from "../catalog/finishCatalog";

export const PURCHASE_ASSUMPTIONS = {
  /** One plywood / board sheet, 8 × 4 ft. */
  sheetSquareFeet: 32,
  /** Emulsion paint: coats, and the area one litre covers in one coat (sq ft). */
  paintCoats: 2,
  paintSquareFeetPerLitrePerCoat: 120,
  /** Texture paint: one coat; the area one litre covers (sq ft). */
  textureSquareFeetPerLitre: 30,
  /** One wallpaper roll (about 0.53 × 10 m), sq ft. Can be changed on the BOQ. */
  wallpaperRollSquareFeet: 57,
  /** Wire for one light point (phase, neutral and earth together), metres. */
  wireMetresPerLightPoint: 15,
  /** A box of tiles or planks covers about this much (sq ft) when the box size is not known. */
  tileBoxSquareFeet: 15.5,
  ////////////////////////////////CHANGES STARTED/////////////////////////////////////////
  /** Skirting height when none is entered on the BOQ, inches (sq ft = running ft × height ÷ 12). */
  skirtingHeightInches: 4,
  ///////////////////////////////CHANGES ENDED////////////////////////////////////////////////
} as const;

const SQUARE_MILLIMETRES_PER_SQUARE_FOOT = 92903.04;
////////////////////////////////CHANGES STARTED/////////////////////////////////////////
const MILLIMETRES_PER_FOOT = 304.8;

/** Tile and slab sizes are kept in mm (as the studio stores them) and entered and shown in feet on the BOQ. */
// export const millimetresToFeet = (millimetres: number): number => Math.round((millimetres / MILLIMETRES_PER_FOOT) * 1000) / 1000;
export const millimetresToFeet = (millimetres: number): number => Math.round((millimetres / MILLIMETRES_PER_FOOT) * 2) / 2;
export const feetToMillimetres = (feet: number): number => feet * MILLIMETRES_PER_FOOT;
///////////////////////////////CHANGES ENDED////////////////////////////////////////////////

const roundUp = (value: number): number => (value > 0 ? Math.ceil(value - 1e-9) : 0);
const roundTwo = (value: number): number => Math.round(value * 100) / 100;
const formatNumber = (value: number): string => value.toLocaleString("en-IN", { maximumFractionDigits: 2 });

/** What the vendor is asked for: the main quantity and unit, the other ways of counting it, and how it was worked out. */
export interface PurchaseQuantity {
  quantity: number;
  /** Singular unit word: "sheet", "litre", "metre", "pair", "roll", "box", "no.", "sqft", "rft" ... */
  unit: string;
  /** Other counts shown next to it, e.g. ["56 sqft", "14 pieces"]. */
  alsoAs: string[];
  /** The working, e.g. "56 sqft ÷ 32 sqft a sheet = 1.75 → 2 sheets". */
  working: string;
}

////////////////////////////////CHANGES STARTED/////////////////////////////////////////
const PLURAL_UNITS: Record<string, string> = { sheet: "sheets", litre: "litres", metre: "metres", pair: "pairs", roll: "rolls", box: "boxes", piece: "pieces", slab: "slabs", set: "sets", pack: "packs", day: "days" };
///////////////////////////////CHANGES ENDED////////////////////////////////////////////////

/** "2 sheets", "1 box", "14.5 sqft". */
export const formatPurchaseQuantity = (quantity: number, unit: string): string =>
  `${formatNumber(quantity)} ${quantity !== 1 && PLURAL_UNITS[unit] ? PLURAL_UNITS[unit] : unit}`;

/* ------------------------------------------------------------------ */
/* Boards                                                              */
/* ------------------------------------------------------------------ */

/** Whole sheets for a board area: 56 sqft → 2 sheets. */
export const sheetsForSquareFeet = (squareFeet: number): number => roundUp(squareFeet / PURCHASE_ASSUMPTIONS.sheetSquareFeet);

export const boardPurchase = (squareFeet: number): PurchaseQuantity => {
  const sheets = sheetsForSquareFeet(squareFeet);
  const exact = squareFeet / PURCHASE_ASSUMPTIONS.sheetSquareFeet;
  return {
    quantity: sheets,
    unit: "sheet",
    alsoAs: [`${formatNumber(roundTwo(squareFeet))} sqft`],
    working: `${formatNumber(roundTwo(squareFeet))} sqft ÷ ${PURCHASE_ASSUMPTIONS.sheetSquareFeet} sqft a sheet = ${formatNumber(roundTwo(exact))} → ${formatPurchaseQuantity(sheets, "sheet")}`,
  };
};

/* ------------------------------------------------------------------ */
/* Tiles and planks                                                    */
/* ------------------------------------------------------------------ */

export interface TileSize {
  /** mm */
  width: number;
  /** mm */
  height: number;
  /** Pieces in one box. 0 = work it out from a box of about 15.5 sqft. */
  piecesPerBox: number;
}

export const tileSquareFeet = (size: Pick<TileSize, "width" | "height">): number =>
  size.width > 0 && size.height > 0 ? (size.width * size.height) / SQUARE_MILLIMETRES_PER_SQUARE_FOOT : 0;

/** Pieces in a box: the given number, else the box coverage the studio saved, else a box of about 15.5 sqft. */
export const piecesPerBoxFor = (size: Pick<TileSize, "width" | "height">, boxCoverageInSquareFeet = 0): number => {
  const area = tileSquareFeet(size);
  if (area <= 0) return 0;
  const coverage = boxCoverageInSquareFeet > 0 ? boxCoverageInSquareFeet : PURCHASE_ASSUMPTIONS.tileBoxSquareFeet;
  return Math.max(1, Math.round(coverage / area));
};

////////////////////////////////CHANGES STARTED/////////////////////////////////////////
/** "2 × 2 ft" from a size in mm. */
export const sizeInFeet = (size: Pick<TileSize, "width" | "height">): string => `${formatNumber(millimetresToFeet(size.width))} × ${formatNumber(millimetresToFeet(size.height))} ft`;
///////////////////////////////CHANGES ENDED////////////////////////////////////////////////
/** Tiles: pieces = sqft ÷ sqft of one tile, rounded up; boxes = pieces ÷ pieces in a box, rounded up. */
export const tilePurchase = (squareFeet: number, size: TileSize, pieceWord = "pieces"): PurchaseQuantity => {
  const area = tileSquareFeet(size);
  if (area <= 0) return { quantity: roundTwo(squareFeet), unit: "sqft", alsoAs: [], working: "No tile size: shown in sqft" };
  const piecesPerBox = size.piecesPerBox > 0 ? size.piecesPerBox : piecesPerBoxFor(size);
  const pieces = roundUp(squareFeet / area);
  const boxes = roundUp(pieces / piecesPerBox);
  return {
    quantity: boxes,
    unit: "box",
    alsoAs: [`${formatNumber(pieces)} ${pieceWord}`, `${formatNumber(roundTwo(squareFeet))} sqft`],
    ////////////////////////////////CHANGES STARTED/////////////////////////////////////////
    working: `${formatNumber(roundTwo(squareFeet))} sqft ÷ ${formatNumber(roundTwo(area))} sqft a piece (${sizeInFeet(size)}) = ${formatNumber(pieces)} ${pieceWord}; ÷ ${piecesPerBox} in a box = ${formatPurchaseQuantity(boxes, "box")}`,
    ///////////////////////////////CHANGES ENDED////////////////////////////////////////////////
  };
};

/** The sizes the studio offers for a tiled finish, for the size picker on the BOQ. */
export const tileSizeOptionsFor = (rateKey: string): TileSizeOption[] => {
  if (rateKey === "wall.wallTiles") return WALL_TILE_SIZES;
  if (rateKey.startsWith("floor.")) {
    const finishType = rateKey.slice("floor.".length) as keyof typeof FLOOR_FINISHES;
    return FLOOR_FINISHES[finishType]?.moduleSizes ?? [];
  }
  return [];
};

/** Finishes bought in boxes of tiles or planks. Marble, granite and the rest stay in sqft. */
export const isTiledRateKey = (rateKey: string): boolean =>
  rateKey === "wall.wallTiles"
  || rateKey === "floor.vitrified" || rateKey === "floor.glazedVitrified" || rateKey === "floor.largeSlab" || rateKey === "floor.antiSkid"
  || rateKey === "floor.woodenLaminate" || rateKey === "floor.spc";

export const isPlankRateKey = (rateKey: string): boolean => rateKey === "floor.woodenLaminate" || rateKey === "floor.spc";

////////////////////////////////CHANGES STARTED/////////////////////////////////////////
/* ------------------------------------------------------------------ */
/* Marble and granite slabs                                            */
/* ------------------------------------------------------------------ */

/** Finishes bought as stone slabs or pieces of a size (no boxes). */
export const isSlabRateKey = (rateKey: string): boolean => rateKey === "floor.marble" || rateKey === "floor.granite";

/**
 * Marble / granite: pieces = sqft ÷ sqft of one slab, rounded up, like tiles but without boxes.
 * Cutting waste is not added: slabs are cut to the room, so add a few pieces if the vendor asks.
 */
export const slabPurchase = (squareFeet: number, size: Pick<TileSize, "width" | "height">): PurchaseQuantity => {
  const area = tileSquareFeet(size);
  if (area <= 0) return { quantity: roundTwo(squareFeet), unit: "sqft", alsoAs: [], working: "No slab size: shown in sqft" };
  const slabs = roundUp(squareFeet / area);
  return {
    quantity: slabs,
    unit: "slab",
    alsoAs: [`${formatNumber(roundTwo(squareFeet))} sqft`, `${formatNumber(roundTwo(slabs * area))} sqft bought`],
    working: `${formatNumber(roundTwo(squareFeet))} sqft ÷ ${formatNumber(roundTwo(area))} sqft a slab (${sizeInFeet(size)}) = ${formatNumber(roundTwo(squareFeet / area))} → ${formatPurchaseQuantity(slabs, "slab")}`,
  };
};

/* ------------------------------------------------------------------ */
/* Skirting                                                            */
/* ------------------------------------------------------------------ */

export const isSkirtingRateKey = (rateKey: string): boolean => rateKey.startsWith("skirting.");

/** Skirting: running ft as priced, and sq ft = running ft × height (inches) ÷ 12. */
export const skirtingPurchase = (runningFeet: number, heightInches: number = PURCHASE_ASSUMPTIONS.skirtingHeightInches): PurchaseQuantity => {
  const height = heightInches > 0 ? heightInches : PURCHASE_ASSUMPTIONS.skirtingHeightInches;
  const squareFeet = roundTwo((runningFeet * height) / 12);
  return {
    quantity: roundTwo(runningFeet),
    // unit: "rft",
    unit: "sqft",
    // alsoAs: [`${formatNumber(squareFeet)} sqft`],
    alsoAs: [`${formatNumber(squareFeet)} rft`],
    working: `${formatNumber(roundTwo(runningFeet))} rft × ${formatNumber(height)} in high ÷ 12 = ${formatNumber(squareFeet)} sqft`,
  };
};
///////////////////////////////CHANGES ENDED////////////////////////////////////////////////

/* ------------------------------------------------------------------ */
/* Wallpaper                                                           */
/* ------------------------------------------------------------------ */

export const wallpaperPurchase = (squareFeet: number, rollSquareFeet: number = PURCHASE_ASSUMPTIONS.wallpaperRollSquareFeet): PurchaseQuantity => {
  const coverage = rollSquareFeet > 0 ? rollSquareFeet : PURCHASE_ASSUMPTIONS.wallpaperRollSquareFeet;
  const rolls = roundUp(squareFeet / coverage);
  return {
    quantity: rolls,
    unit: "roll",
    alsoAs: [`${formatNumber(roundTwo(squareFeet))} sqft`],
    working: `${formatNumber(roundTwo(squareFeet))} sqft ÷ ${formatNumber(coverage)} sqft a roll = ${formatPurchaseQuantity(rolls, "roll")}`,
  };
};

/* ------------------------------------------------------------------ */
/* Everything else, by the studio's rate key                           */
/* ------------------------------------------------------------------ */

/**
 * Purchase quantity for one priced line (quantity in the unit the studio priced it with).
 * Tiles and wallpaper are not handled here (they need a tile size or roll size): see tilePurchase, wallpaperPurchase.
 */
export const purchaseFor = (rateKey: string, quantity: number, pricedUnit: string, pricedUnitLabel: string): PurchaseQuantity => {
  const priced = `${formatNumber(roundTwo(quantity))} ${pricedUnitLabel}`;
  if (rateKey.startsWith("carcass.") || rateKey === "backPanel") return boardPurchase(quantity);
  if (rateKey === "wall.paint") {
    const litres = roundUp((quantity * PURCHASE_ASSUMPTIONS.paintCoats) / PURCHASE_ASSUMPTIONS.paintSquareFeetPerLitrePerCoat);
    return { quantity: litres, unit: "litre", alsoAs: [priced], working: `${priced} × ${PURCHASE_ASSUMPTIONS.paintCoats} coats ÷ ${PURCHASE_ASSUMPTIONS.paintSquareFeetPerLitrePerCoat} sqft a litre = ${formatPurchaseQuantity(litres, "litre")}` };
  }
  if (rateKey === "wall.texturePaint") {
    const litres = roundUp(quantity / PURCHASE_ASSUMPTIONS.textureSquareFeetPerLitre);
    return { quantity: litres, unit: "litre", alsoAs: [priced], working: `${priced} ÷ ${PURCHASE_ASSUMPTIONS.textureSquareFeetPerLitre} sqft a litre = ${formatPurchaseQuantity(litres, "litre")}` };
  }
  if (rateKey === "wall.wallpaper") return wallpaperPurchase(quantity);
  if (rateKey === "light.wiring") {
    const metres = roundUp(quantity * PURCHASE_ASSUMPTIONS.wireMetresPerLightPoint);
    return { quantity: metres, unit: "metre", alsoAs: [`${formatNumber(quantity)} light ${quantity === 1 ? "point" : "points"}`], working: `${formatNumber(quantity)} points × ${PURCHASE_ASSUMPTIONS.wireMetresPerLightPoint} m a point = ${formatNumber(metres)} m of wire` };
  }
  if (rateKey === "hinge") {
    const pairs = roundUp(quantity / 2);
    return { quantity: pairs, unit: "pair", alsoAs: [`${formatNumber(quantity)} hinges`], working: `${formatNumber(quantity)} hinges ÷ 2 = ${formatPurchaseQuantity(pairs, "pair")}` };
  }
  if (rateKey === "hangingRod" && pricedUnit === "runningFoot") {
    const metres = roundTwo(quantity * 0.3048);
    return { quantity: metres, unit: "metre", alsoAs: [priced], working: `${priced} × 0.3048 = ${formatNumber(metres)} m` };
  }
  return { quantity: roundTwo(quantity), unit: pricedUnitLabel, alsoAs: [], working: "" };
};

/** For hardware from the factory cut list, which already counts in its own words ("no.", "pair", "m"). */
export const hardwarePurchase = (itemName: string, quantity: number, unitName: string): PurchaseQuantity => {
  if (/hinge/i.test(itemName) && unitName === "no.") return purchaseFor("hinge", quantity, "piece", "no.");
  if (unitName === "m") return { quantity: roundTwo(quantity), unit: "metre", alsoAs: [], working: "" };
  return { quantity: roundTwo(quantity), unit: unitName, alsoAs: [], working: "" };
};

