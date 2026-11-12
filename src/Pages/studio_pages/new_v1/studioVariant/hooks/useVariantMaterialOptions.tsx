// useVariantMaterialOptions.tsx
import { useMemo } from "react";
import type { MaterialOption } from "../types/studioVariant.types";
import type { PriceUnit } from "../../types/studio.types";
import { useGetMaterialBrands } from "../../../../../apiList/Quote Api/QuoteVariant Api/quoteVariantApi";

/** Finds a value in a material's flexible data object whatever the key's case or spacing is. */
const pickValue = (data: Record<string, unknown>, matcher: RegExp): unknown => {
  const matchingKey = Object.keys(data).find((key) => matcher.test(key.trim()));
  return matchingKey === undefined ? undefined : data[matchingKey];
};

export const RATE_KEY = /^rs$/i;
export const PRODUCT_NAME_KEY = /^(brands?(\s*(light\s*)?name)?|product\s*name)$/i;
// const THICKNESS_KEY = /^thickness/i;
export const THICKNESS_KEY = /^thickness(?:\s*\(mm\))?$/i;
export const IMAGE_KEY = /^(image|img|images)$/i;

const toText = (value: unknown): string => (Array.isArray(value) ? toText(value[0]) : value == null ? "" : String(value).trim());
const toRate = (value: unknown): number => {
  const parsedRate = Number.parseFloat(toText(value).replace(/[^0-9.]/g, ""));
  return Number.isFinite(parsedRate) ? parsedRate : 0;
};

/** All items of one material category (e.g. "plywood") as dropdown options with their rate. */
export const useVariantMaterialOptions = (organizationId: string, categoryName: string, unit: PriceUnit = "squareFoot") => {
  const { data: materialItems, isLoading, isError } = useGetMaterialBrands(organizationId, categoryName);

  const options = useMemo<MaterialOption[]>(
    () =>
      ((materialItems as Array<{ _id: string; data?: Record<string, unknown> }> | undefined) ?? []).map((materialItem) => {
        const data = materialItem.data ?? {};
        const productName = toText(pickValue(data, PRODUCT_NAME_KEY)) || "Unknown";
        const thickness = toText(pickValue(data, THICKNESS_KEY)) || null;
        return {
          value: String(materialItem._id),
          label: thickness ? `${productName} · ${thickness}` : productName,
          productName,
          thickness,
          ratePerUnit: toRate(pickValue(data, RATE_KEY)),
          unit,
          imageUrl: toText(pickValue(data, IMAGE_KEY)),
        };
      }),
    [materialItems, unit]
  );

  return { options, isLoading, isError };
};