/**
 * CONNECT YOUR RATE CONFIGURATION HERE (the one place the Studio reads the organisation's rates).
 *
 * The team builds the Rate Configuration logic, as agreed. The Studio only needs a list of items in the shape below.
 * Put your items into `rateConfigurationItems` (for example from your own react-query hook) and return them from
 * `useStudioRateConfiguration`. Nothing else in the module has to change.
 *
 * - An item with a `rateKey` (see catalog/rateCatalog.ts, e.g. "wall.paint", "shutter.acrylic", "point.socket6Ampere")
 *   replaces the sample rate for that key in every studio that has not set its own rate.
 * - Items without a `rateKey` still show in the Rates tab picker, so a designer can attach any item to any key.
 * - The chosen item's `_id` and `name` are saved on every line priced with it (`rateConfigurationItemId`, `rateConfigurationItemName`),
 *   so a saved quote keeps its prices when the Rate Configuration changes later.
 */
import type { PriceUnit } from "../types/studio.types";

export interface RateConfigurationItem {
  _id: string;
  name: string;
  unitPrice: number;
  unit: PriceUnit;
  /** The Studio rate this item fills, if your team maps it (see RATE_DEFINITIONS in catalog/rateCatalog.ts). */
  rateKey: string | null;
  category: string;
  brandName: string;
}

/** The variable to fill. Empty = the Studio uses each studio's own rates, then the sample rates. */
export const rateConfigurationItems: RateConfigurationItem[] = [];

export interface StudioRateConfiguration {
  items: RateConfigurationItem[];
  isLoading: boolean;
}

/** Replace the body with your hook (react-query etc.); keep the return shape. */
export const useStudioRateConfiguration = (organizationId: string): StudioRateConfiguration => {
  void organizationId;
  return { items: rateConfigurationItems, isLoading: false };
};
