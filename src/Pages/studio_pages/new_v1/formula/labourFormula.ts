// labourFormula.ts
import { FURNITURE_CATALOG } from "../catalog/furnitureCatalog";
import { roundCurrency, squareFeet } from "../pricing/studioPricing";

/**
 * Furniture whose labour is billed on its footprint (width x depth) because it has no
 * front/shutter face — a bed, table or bench is worked on lying down, not stood up.
 * Everything else (wardrobes, units, racks, etc.) is billed on its front face (width x height).
 */
//////////////////////////////CHANGES STARTED////////////////////////////
// export const SURFACE_BILLED_BUILDS = new Set(["bed", "table", "bench"]);
// A swing is billed on its seat (width x depth), like a bench.
export const SURFACE_BILLED_BUILDS = new Set(["bed", "table", "bench", "swing"]);
///////////////////////////////CHAGNES ENDED////////////////////////////////////

/** The billable labour area in sqft for one furniture item, by its catalog build type. */
export const furnitureLabourArea = (furnitureType: string, width: number, height: number, depth: number): number => {
  const build = FURNITURE_CATALOG[furnitureType]?.build ?? "";
  return SURFACE_BILLED_BUILDS.has(build) ? squareFeet(width, depth) : squareFeet(width, height);
};

/** Labour cost for one furniture item: billable area x the carpenter's sqft rate. */
export const furnitureLabourCost = (
  furnitureType: string,
  width: number,
  height: number,
  depth: number,
  labourCategoryName: string | null,
  labourRatePerSquareFoot: number
): number => {
  if (!labourCategoryName || labourRatePerSquareFoot <= 0) return 0;
  const area = furnitureLabourArea(furnitureType, width, height, depth);
  return roundCurrency(area * labourRatePerSquareFoot);
};