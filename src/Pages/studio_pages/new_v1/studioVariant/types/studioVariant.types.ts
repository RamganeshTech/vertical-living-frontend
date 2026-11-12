// // types/studioVariant.types.ts


import type { IStudio, PriceUnit, StudioStatus } from "../../types/studio.types";

export interface StudioVariantDocument extends IStudio {
  studioId: string;
}

/** What the page sends: the studio's content. Ids, number, dates and version are set by the server. */
export type CreateStudioVariantPayload = Omit<
  IStudio,
  "_id" | "quoteNo" | "createdAt" | "updatedAt" | "createdBy" | "updatedBy" | "version"
>;

export interface MaterialOption {
  value: string; // MaterialItemModel _id
  label: string;
  productName: string;
  thickness: string | null;
  ratePerUnit: number;
  // libraryDesignId: string | null;
  unit: PriceUnit;
  imageUrl: string;
}



/** One row of the list: the list endpoint sends this summary, not the whole document with all its rooms. */
export type StudioVariantListItem = Pick<StudioVariantDocument, "_id" | "studioId" | "quoteNo" | "quoteName" | "status" | "projectId" | "createdAt" | "updatedAt"> & {
  projectName: string;
  roomCount: number;
  grandTotal: number;
};

export interface StudioVariantList {
  items: StudioVariantListItem[];
  totalCount: number;
  page: number;
  pageSize: number;
}

export interface StudioVariantListFilters {
  studioId: string | null;
  projectId: string | null;
  status: StudioStatus | null;
  searchText: string;
  page: number;
  pageSize: number;
}



export type UpdateStudioVariantRequest = Partial<CreateStudioVariantPayload> & { version: number };
export interface DeletedStudioVariantResult { variantId: string; quoteNo: string }


/** What the public link returns: the variation without ids, rates, settings or client details. */
export type SharedStudioVariantView = Omit<
  StudioVariantDocument,
  "_id" | "organizationId" | "studioId" | "projectId" | "createdBy" | "updatedBy" | "lock" | "shareLinks" | "priceLists" | "studioRates" | "pricingSettings" | "priceLock" | "quotationDetails" | "floorPlan" | "extraction"
> & { showsPrices: boolean };

export interface StudioVariantShareLinkRequest { showsPrices: boolean; expiresInDays: number }