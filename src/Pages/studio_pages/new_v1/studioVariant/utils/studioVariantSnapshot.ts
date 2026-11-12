import type { StudioDocument } from "../../types/studioApi.types";
import type { CreateStudioVariantPayload } from "../types/studioVariant.types";

const MILLIMETRES_PER_FOOT = 304.8;

/** Front-face area of a piece of furniture in square feet (width × height). Labour is charged on this. */
export const furnitureAreaInSquareFeet = (widthMillimetres: number, heightMillimetres: number) =>
  (widthMillimetres / MILLIMETRES_PER_FOOT) * (heightMillimetres / MILLIMETRES_PER_FOOT);

export const labourCostFor = (areaInSquareFeet: number, ratePerSquareFoot: number) =>
  Math.round(areaInSquareFeet * ratePerSquareFoot * 100) / 100;

/** Everything the saved studio holds goes into the variation as is; the server sets the ids, number and dates. */
export const buildVariantPayload = (studio: StudioDocument, quoteName: string): CreateStudioVariantPayload => {
  const { _id, quoteNo, createdAt, updatedAt, createdBy, updatedBy, version,
    
    ...snapshot } = studio;
    console.log(quoteNo, createdAt, updatedAt, createdBy, updatedBy, version)
  return { ...snapshot, quoteName: quoteName.trim() || studio.quoteName };
};