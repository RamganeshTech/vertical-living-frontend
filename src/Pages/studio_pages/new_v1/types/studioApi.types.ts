
//  MY VERSION

// StudioApiError.type.ts

///////////////////CHAGNES STARTED//////////////////////////////////
import type { StudioDocumentsSnapshot } from "./studio.types";
/////////////////////CHAGNES ENDED///////////////////////////////////
import type {
  CeilingType,
  DecorItem,
  ElectricalPoint,
  FurnitureAccessory,
  FurnitureItem,
  PriceBreakdownLine,
  FloorFinishType,
  IStudio,
  LightingMode,
  ObjectPlacement,
  Opening,
  OpeningType,
  PlanBox,
  PricingSettings,
  Room,
  RoomKind,
  RoomLayoutTemplate,
  ShutterType,
  SkirtingMaterial,
  StudioLight,
  StudioListResult,
  StudioRate,
  StudioSettings,
  QuotationDetails,
  StudioStatus,
  Wall,
  WallLabel,
  WallLayer,
  // StudioLabourCosts,
  AdditionalCharge,
} from "./studio.types";
import type { StudioLabourPlan } from "../labourEngine/labourEngineTypes";

import type { StudioMasterMaterials } from "./studio.types";


export interface ApiSuccessBody<ResponseData> {
  ok: true;
  message: string;
  data: ResponseData;
}

export interface ApiErrorBody {
  ok: false;
  message: string;
  errors?: string[];
  currentVersion?: number;
}

export interface CreateStudioRequest {
  quoteName: string;
  projectId: string | null;
}

/** A saved item keeps its _id; a new item has none, and the backend creates it. */
export type WithOptionalId<Item extends { _id: string }> = Omit<Item, "_id"> & { _id?: string };
export type WallLayerForSave = WithOptionalId<WallLayer>;
export type WallForSave = Omit<WithOptionalId<Wall>, "layers"> & { layers: WallLayerForSave[] };
export type OpeningForSave = Omit<WithOptionalId<Opening>, "priceBreakdown"> & { priceBreakdown: WithOptionalId<PriceBreakdownLine>[] };
export type FurnitureForSave = Omit<WithOptionalId<FurnitureItem>, "accessories" | "priceBreakdown"> & {
  accessories: WithOptionalId<FurnitureAccessory>[];
  priceBreakdown: WithOptionalId<PriceBreakdownLine>[];
};
export type DecorForSave = WithOptionalId<DecorItem>;
export type LightForSave = WithOptionalId<StudioLight>;
export type ElectricalPointForSave = WithOptionalId<ElectricalPoint>;

/** Rooms are sent without ids for new items; the backend creates every id. */
export type RoomForSave = Omit<WithOptionalId<Room>, "walls" | "openings" | "furniture" | "decorItems" | "lights" | "electricalPoints"> & {
  walls: WallForSave[];
  openings: OpeningForSave[];
  furniture: FurnitureForSave[];
  decorItems: DecorForSave[];
  lights: LightForSave[];
  electricalPoints: ElectricalPointForSave[];
};

export interface UpdateStudioRequest {
  version: number;
  quoteName?: string;
  projectId?: string | null;
  status?: StudioStatus;
  pricingSettings?: Partial<PricingSettings>;
  viewerSettings?: { shadowCastingLightLimit?: number; defaultLightingMode?: LightingMode };
  studioRates?: StudioRateForSave[];
  additionalCharges?: AdditionalCharge[];
  // labourCost?: StudioLabourCosts[];
  /** Labour Engine plan: this quote's settings and the latest calculation record. */
  hub?: { hubId: string | null; materialPercentage: number | null; labourPercentage: number | null } | null;
  labourPlan?: Pick<StudioLabourPlan, "settings" | "latestRecord">;
  quotationDetails?: QuotationDetails;
  rooms?: RoomForSave[];
  /** Whole-home plywood, inner and outer laminate (studio variant page). */
  masterMaterials?: StudioMasterMaterials | null;
  ///////////////////CHAGNES STARTED//////////////////////////////////
  /** The documents' figures (sheets, BOQ, project cost, quote totals, cut list), rebuilt on every save. */
  documentsSnapshot?: StudioDocumentsSnapshot | null;
  /////////////////////CHAGNES ENDED///////////////////////////////////
  //////////////////////////CHAGNES STARTED//////////////////////////
  /** Quote tab "Calculate the fabrication cost" switch. */
  isFabricationCostEnabled?: boolean;
  /////////////////////////////CHANGES ENDED//////////////////////////
}

export type StudioSettingsForSave = Omit<StudioSettings, "_id" | "organizationId" | "updatedBy" | "updatedAt">;

export type StudioRateForSave = WithOptionalId<StudioRate>;

export interface ShareLinkRequest {
  expiresInDays: number;
  showsPrices: boolean;
}

/** What a client sees through a share link: the design, and prices only if the link allows them. */
export interface SharedStudioView {
  quoteNo: string;
  quoteName: string;
  rooms: Room[];
  viewerSettings: IStudio["viewerSettings"];
  showsPrices: boolean;
  totals: IStudio["totals"] | null;
  gstPercentage: number | null;
  expiresAt: string;
}

export interface PriceLockRequest {
  version: number;
  isLocked: boolean;
}

/** A vendor price list: the file (stored through the CRM's S3 upload) and the rates the designer matched from it. */
export interface PriceListUploadRequest {
  file: File;
  version: number;
  rowCount: number;
  studioRates: StudioRateForSave[];
}

export interface StudioListFilters {
  projectId: string | null;
  status: StudioStatus | null;
  searchText: string;
  page: number;
  pageSize: number;
}

/* ------------------------------------------------------------------ */
/* Floor plan import: rooms made from the plan                          */
/* Only the fields the reader knows are sent; the backend schema fills  */
/* every other field (finishes, pricing, lights…) with its defaults.    */
/* ------------------------------------------------------------------ */

export interface ImportedWallPayload {
  label: WallLabel;
  length: number;
  height: number;
  layers: WallLayerForSave[];
}

export interface ImportedFloorPayload {
  finishType: FloorFinishType;
  colour: string;
  tileWidth: number;
  tileHeight: number;
  wastagePercentage: number;
  skirting: { material: SkirtingMaterial; skirtingHeight: number };
}

export interface ImportedCeilingPayload {
  ceilingType: CeilingType;
  colour: string;
  levelFromFloor: number;
  bandWidth: number;
  hasCoveLight: boolean;
}

export interface ImportedOpeningPayload {
  code: string;
  wallLabel: WallLabel;
  openingType: OpeningType;
  positionAlongWall: number;
  width: number;
  height: number;
  sillHeight: number;
  isIncludedInQuote: boolean;
}

export interface ImportedFurnitureAccessoryPayload {
  accessoryType: string;
  label: string;
}

export interface ImportedFurniturePayload {
  code: string;
  furnitureType: string;
  placement: ObjectPlacement;
  width: number;
  height: number;
  depth: number;
  heightFromFloor: number;
  headboardHeight: number;
  shutterType: ShutterType;
  shelfCount: number;
  drawerCount: number;
  hasHangingRod: boolean;
  hasHydraulicLift: boolean;
  hasUpholsteredHeadboard: boolean;
  accessories: ImportedFurnitureAccessoryPayload[];
}

export interface ImportedRoomPayload {
  name: string;
  roomKind: RoomKind;
  layoutTemplate: RoomLayoutTemplate;
  width: number;
  depth: number;
  wallHeight: number;
  /** Where the room sits on the whole floor, in mm from the top-left room. */
  floorPlanPositionX: number;
  floorPlanPositionY: number;
  /** The room's box on the rendered PDF page, in pixels at extraction.renderScale. */
  planBox: PlanBox | null;
  isManuallyDrawn: boolean;
  walls: ImportedWallPayload[];
  floor: ImportedFloorPayload;
  ceiling: ImportedCeilingPayload;
  openings: ImportedOpeningPayload[];
  furniture: ImportedFurniturePayload[];
}

export interface FloorPlanUploadRequest {
  file: File;
  version: number;
  importMode: "replace" | "append";
  addOpenings: boolean;
  addSuggestedFurniture: boolean;
  extraction: {
    lengthUnit: "millimetre" | "feetInches" | "metre";
    millimetresPerPixel: number;
    pageNumber: number;
    pageWidthInPixels: number;
    pageHeightInPixels: number;
    renderScale: number;
    detectedRoomCount: number;
    detectedOpeningCount: number;
    warnings: string[];
  };
  rooms: ImportedRoomPayload[];

  //////////////////////////CHAGNES STARTED//////////////////////////
  /** Trade keys left out of the labour after a fresh import (every trade: labour starts at ₹0). */
  excludedTrades?: string[];
  /////////////////////////////CHANGES ENDED//////////////////////////
}



export interface DeletedStudioResult {
  studioId: string;
  quoteNo: string;
}

export type StudioDocument = IStudio;
export type StudioList = StudioListResult;
