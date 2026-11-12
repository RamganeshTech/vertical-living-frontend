/**
 * The brand library for the 3D studio: laminate, veneer, acrylic and other shutter swatches with catalogue images,
 * and brand products with their own 3D models.
 *
 * CRM hook-up (check): your team owns the Rate Configuration library. Point `useStudioBrandLibrary` at it:
 * map each rate configuration item that is a finish to a `BrandSwatch`, and each product with a GLB model to a
 * `BrandProduct`. Until then the studio uses the built-in swatches below, which have no price.
 *
 * Images and models are loaded by WebGL, so the bucket that serves them must allow cross-origin GET (CORS).
 */
import type { ShutterFinishKind } from "../catalog/furnitureFinishCatalog";
import { SHUTTER_FINISHES, SHUTTER_FINISH_KINDS } from "../catalog/furnitureFinishCatalog";
import type { PriceUnit } from "../types/studio.types";

export interface BrandSwatch {
  rateConfigurationItemId: string | null;
  brandName: string;
  productName: string;
  finishKind: ShutterFinishKind;
  colour: string;
  /** Catalogue photo of the sheet; shown on the shutters in 3D. Empty = plain colour. */
  textureImageUrl: string;
  unitPrice: number;
  unit: PriceUnit;
}

export interface BrandProduct {
  rateConfigurationItemId: string | null;
  brandName: string;
  productName: string;
  /** GLB / glTF model in metres, origin at the base; empty when the item only has photos. */
  modelUrl: string;
  /** Product photo (front view). Shown on the item's front in 3D when there is no model, and in the picker. */
  imageUrl: string;
  width: number;
  depth: number;
  height: number;
  mount: "floor" | "wall";
  heightFromFloor: number;
  unitPrice: number;
}

export interface StudioBrandLibrary {
  swatches: BrandSwatch[];
  products: BrandProduct[];
  isLoading: boolean;
}

/** Every built-in colour of every finish, as library swatches without brand or price. */
export const BUILT_IN_SWATCHES: BrandSwatch[] = SHUTTER_FINISH_KINDS.flatMap((finishKind) =>
  SHUTTER_FINISHES[finishKind].colours.map((option) => ({
    rateConfigurationItemId: null,
    brandName: "",
    productName: option.name,
    finishKind,
    colour: option.colour,
    textureImageUrl: "",
    unitPrice: 0,
    unit: "squareFoot" as const,
  }))
);

const builtInLibrary: StudioBrandLibrary = { swatches: BUILT_IN_SWATCHES, products: [], isLoading: false };

/** Swap the body for a query on your rate configuration items (see the note at the top of this file). */
export const useStudioBrandLibrary = (organizationId: string): StudioBrandLibrary => {
  void organizationId;
  return builtInLibrary;
};
