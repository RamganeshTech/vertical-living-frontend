




// My VERSION


// studio.types.ts
/**
 * Studio types as the browser receives them (ids are strings, dates are ISO strings).
 * Mirror of the backend file studio.types.ts.
 */
import type {
  CEILING_TYPES,
  COLOUR_TEMPERATURES_KELVIN,
  ELECTRICAL_POINT_TYPES,
  EXTRACTION_SOURCES,
  FLOOR_FINISH_TYPES,
  FLOOR_PLAN_FILE_TYPES,
  FLOOR_PLAN_IMPORT_MODES,
  FURNITURE_PRICING_METHODS,
  LENGTH_UNITS,
  LIGHT_MOUNT_TYPES,
  LIGHT_TYPES,
  LIGHTING_MODES,
  OPENING_TYPES,
  PLACEMENT_TYPES,
  PRICE_UNITS,
  ROOM_KINDS,
  ROOM_LAYOUT_TEMPLATES,
  SHUTTER_TYPES,
  SKIRTING_MATERIALS,
  STUDIO_RATE_SOURCES,
  STUDIO_STATUSES,
  WALL_LABELS,
  WALL_LAYER_TYPES,
  WALL_ROWS,
  WALLPAPER_PATTERNS,
} from "./studioEnums";
import type { StudioLabourPlan } from "../labourEngine/labourEngineTypes";

/* ------------------------------------------------------------------ */
/* Enum types                                                          */
/* ------------------------------------------------------------------ */

export type StudioStatus = (typeof STUDIO_STATUSES)[number];
export type FloorPlanFileType = (typeof FLOOR_PLAN_FILE_TYPES)[number];
export type ExtractionSource = (typeof EXTRACTION_SOURCES)[number];
export type LengthUnit = (typeof LENGTH_UNITS)[number];
export type RoomKind = (typeof ROOM_KINDS)[number];
export type RoomLayoutTemplate = (typeof ROOM_LAYOUT_TEMPLATES)[number];
export type WallLabel = (typeof WALL_LABELS)[number];
export type WallLayerType = (typeof WALL_LAYER_TYPES)[number];
export type WallpaperPattern = (typeof WALLPAPER_PATTERNS)[number];
export type FloorFinishType = (typeof FLOOR_FINISH_TYPES)[number];
export type SkirtingMaterial = (typeof SKIRTING_MATERIALS)[number];
export type CeilingType = (typeof CEILING_TYPES)[number];
export type OpeningType = (typeof OPENING_TYPES)[number];
export type PlacementType = (typeof PLACEMENT_TYPES)[number];
export type WallRow = (typeof WALL_ROWS)[number];
export type ShutterType = (typeof SHUTTER_TYPES)[number];
export type FurniturePricingMethod = (typeof FURNITURE_PRICING_METHODS)[number];
export type LightType = (typeof LIGHT_TYPES)[number];
export type LightMountType = (typeof LIGHT_MOUNT_TYPES)[number];
export type ColourTemperatureKelvin = (typeof COLOUR_TEMPERATURES_KELVIN)[number];
export type LightingMode = (typeof LIGHTING_MODES)[number];
export type PriceUnit = (typeof PRICE_UNITS)[number];
export type ElectricalPointType = (typeof ELECTRICAL_POINT_TYPES)[number];
export type FloorPlanImportMode = (typeof FLOOR_PLAN_IMPORT_MODES)[number];
export type StudioRateSource = (typeof STUDIO_RATE_SOURCES)[number];

/* ------------------------------------------------------------------ */
/* Shared field groups                                                 */
/* ------------------------------------------------------------------ */

/**
 * The price that was used for one priced element. Stored next to the element so a saved
 * quote never changes when the Rate Configuration library changes later.
 */
export interface PricedFields {
  rateConfigurationItemId: string | null;
  rateConfigurationItemName: string;
  unitPrice: number;
  quantity: number;
  unit: PriceUnit;
  totalPrice: number;
  usesMaterialItem?: boolean;
  labourCategoryName: string | null;   // new
  labourCategoryId: string | null;
  labourRatePerSquareFoot: number;     // new
  labourCost: number;                  // new
}

/** Area working for a wall layer, a floor or a ceiling. All areas in square feet. */
export interface AreaFields {
  grossAreaInSquareFeet: number;
  openingsAreaInSquareFeet: number;
  hiddenAreaInSquareFeet: number;
  netAreaInSquareFeet: number;
  wastagePercentage: number;
}

/** A material chosen for a role (carcass board, shutter finish, hinge and so on). */
export interface MaterialSelection {
  /** Finish or board kind, for example "acrylic", "woodVeneer", "bwpPlywood", "quartz", "barHandle". */
  materialType: string;
  colour: string;
  /** Brand and catalogue image of the chosen swatch (empty for built-in colours). */
  productName: string;
  thickness: number | null;
  textureImageUrl: string;
  libraryDesignId: string | null
  rateConfigurationItemId: string | null;
  rateConfigurationItemName: string;
  unitPrice: number;
  unit: PriceUnit;

  /**
   * Who chose this material for a furniture: "master" (whole-home choice on the studio variant page), "room"
   * ("apply to all furniture in this room") or "furniture" (that furniture alone). A whole-home choice is not
   * applied over "room" and "furniture" choices. Empty or missing on older studios.
   */
  appliedBy?: "" | "master" | "room" | "furniture";
}


/** One line of a price breakdown (for furniture and openings). */
export interface PriceBreakdownLine {
  _id: string;
  label: string;
  /** The Studio rate this line was priced with (e.g. "carcass.bwpPlywood"). */
  rateKey: string;
  rateConfigurationItemId: string | null;
  rateConfigurationItemName: string;
  unitPrice: number;
  quantity: number;
  unit: PriceUnit;
  sheetAreaSqft: number | null
  sheetsRequired: number | null
  thickness: number | null
  totalPrice: number;
}

/** Where an object sits: against a wall (position along it) or free in the room (room coordinates). */
export interface ObjectPlacement {
  placementType: PlacementType;
  wallLabel: WallLabel | null;
  wallRow: WallRow | null;
  positionAlongWall: number;
  positionX: number;
  positionZ: number;
  rotationDegrees: number;
}

/* ------------------------------------------------------------------ */
/* Floor plan and extraction                                           */
/* ------------------------------------------------------------------ */

export interface FloorPlanFile {
  _id: string;
  fileType: FloorPlanFileType;
  url: string;
  originalName: string;
  pageNumber: number;
  uploadedAt: string;
}

export interface ExtractionDetails {
  source: ExtractionSource;
  lengthUnit: LengthUnit;
  millimetresPerPixel: number;
  pageNumber: number;
  pageWidthInPixels: number;
  pageHeightInPixels: number;
  renderScale: number;
  detectedRoomCount: number;
  detectedOpeningCount: number;
  warnings: string[];
  extractedAt: string | null;
}

export interface PlanBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

/* ------------------------------------------------------------------ */
/* Room parts                                                          */
/* ------------------------------------------------------------------ */

export interface WallLayer extends PricedFields, AreaFields {
  _id: string;
  layerType: WallLayerType;
  colour: string;
  wallpaperPattern: WallpaperPattern | null;
  tileWidth: number;
  tileHeight: number;
  boxCoverageInSquareFeet: number;
  tilePiecesToOrder: number;
  tileBoxesToOrder: number;
  startHeight: number;
  endHeight: number;
}

export interface Wall {
  _id: string;
  label: WallLabel;
  length: number;
  height: number;
  layers: WallLayer[];
}

export interface Opening extends PricedFields {
  _id: string;
  code: string;
  wallLabel: WallLabel;
  openingType: OpeningType;
  positionAlongWall: number;
  width: number;
  height: number;
  sillHeight: number;
  productType: string;
  frameColour: string;
  hasMosquitoMesh: boolean;
  hasGrill: boolean;
  isIncludedInQuote: boolean;
  priceBreakdown: PriceBreakdownLine[];
  materialSelection?: MaterialSelection | null;   // add this

}

export interface Skirting extends PricedFields {
  material: SkirtingMaterial;
  skirtingHeight: number;
  lengthInRunningFeet: number;
}

export interface FloorFinish extends PricedFields, AreaFields {
  finishType: FloorFinishType;
  colour: string;
  tileWidth: number;
  tileHeight: number;
  boxCoverageInSquareFeet: number;
  tilePiecesToOrder: number;
  tileBoxesToOrder: number;
  skirting: Skirting;
}

export interface CoveLight extends PricedFields {
  lengthInRunningFeet: number;
}

export interface CeilingFinish extends PricedFields, AreaFields {
  ceilingType: CeilingType;
  levelFromFloor: number;
  bandWidth: number;
  colour: string;
  flatAreaInSquareFeet: number;
  dropAreaInSquareFeet: number;
  hasCoveLight: boolean;
  coveLight: CoveLight;
}

export interface FurnitureAccessory extends PricedFields {
  _id: string;
  accessoryType: string;
  label: string;
}

export interface FurnitureMaterials {
  carcassBoard: MaterialSelection;
  backPanel: MaterialSelection;
  shutterFinish: MaterialSelection;
  edgeBanding: MaterialSelection;
  countertop: MaterialSelection;
  hinge: MaterialSelection;
  drawerChannel: MaterialSelection;
  handle: MaterialSelection;
  hangingRod: MaterialSelection;
}

/**
 * Full labour detail of one furniture item, from the Labour Engine. Saved next to labourCost (which stays a
 * number) so the studio can be turned into an internal quote and the labour can be rechecked later.
 */
export interface FurnitureLabour {
  /** Trade key from the Labour Engine, "carpentry" today. */
  trade: string;
  /** Where the unit is built: "site" or "factory". */
  route: string | null;
  /** Skilled workers (carpenters) in the crew. */
  labourCount: number;
  /** Days for that crew, rounded up to half a day. */
  days: number;
  /** Exact skilled man-days = skilledHours / hoursPerDay. */
  manDays: number;
  hoursPerDay: number;
  skilledHours: number;
  /** Helper hours: a share of the skilled hours, not a separate person-type. */
  helperHours: number;
  skilledCost: number;
  helperCost: number;
  /** Final ₹ = skilledCost + helperCost; always the same as the furniture's labourCost. */
  labourCost: number;
  /** The working, so the figure can be rechecked. */
  method: string;

  /** Carpenter day rate the Labour Engine used for this furniture (Labour Engine / hub rate card). */
  dayRate?: number;


}

///////////////////CHAGNES STARTED//////////////////////////////////
/**
 * Factory fabrication of one furniture (cutting, edge banding, boring), when it is built in the factory.
 * fabricationCost = sheets × sheetAreaSquareFeet × ratePerSquareFoot (carcass + back panel sheets; laminate not counted).
 */
export interface FurnitureFabrication {
  route: string;
  edgeBanding: string;
  edgeBandingLabel: string;
  ratePerSquareFoot: number;
  carcassSheets: number;
  backPanelSheets: number;
  sheets: number;
  sheetAreaSquareFeet: number;
  squareFeet: number;
  fabricationCost: number;
  method: string;
}

/////////////////////CHAGNES ENDED///////////////////////////////////
export interface FurnitureItem extends PricedFields {
  _id: string;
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
  isCustomSize: boolean;
  shutterFinishOverride: MaterialSelection | null;
  //////////////////////////////CHANGES STARTED////////////////////////////
  /** Design variation key (catalog/furnitureVariants.ts), e.g. "sliding" for a wardrobe. Not set: the standard design. */
  designVariant?: string | null;
  ///////////////////////////////CHAGNES ENDED////////////////////////////////////
  accessories: FurnitureAccessory[];
  materialOverrides?: FurnitureMaterials | null;

  //////////////////CHANGES STARTED //////////////////////////
  /**
   * Quantities typed by hand in the Materials panel, per material (role). Sheet materials (plywood, back panel,
   * laminate) in pieces (8 × 4 ft sheets), the others in their own unit. Not set: the calculated quantity is used.
   */
  materialQuantities?: Partial<Record<keyof FurnitureMaterials, number>> | null;
  /////////////////////////CHGNES ENDED/////////////////////////

  pricingMethod: FurniturePricingMethod;
  priceBreakdown: PriceBreakdownLine[];

  materialCost: number;
  // labourCost: number;
  installationCost: number;
  marginAmount: number;
  labour?: FurnitureLabour | null;
  ///////////////////CHAGNES STARTED//////////////////////////////////
  /** Factory fabrication ₹ (0 when built at site). Included in totalPrice. */
  fabricationCost?: number;
  fabrication?: FurnitureFabrication | null;
  /////////////////////CHAGNES ENDED///////////////////////////////////
}

export interface DecorItem extends PricedFields {
  _id: string;
  decorType: string;
  label: string;
  placement: ObjectPlacement;
  width: number;
  height: number;
  depth: number;
  heightFromFloor: number;
  colour: string;
  modelUrl: string;
  imageUrl: string;
  isIncludedInQuote: boolean;
}

export interface LightWiring {
  rateConfigurationItemId: string | null;
  rateConfigurationItemName: string;
  unitPrice: number;
  quantity: number;
  unit: PriceUnit;
  totalPrice: number;
}

export interface StudioLight extends PricedFields {
  _id: string;
  lightType: LightType;
  mountType: LightMountType;
  wattage: number;
  colourTemperature: ColourTemperatureKelvin;
  brightnessPercentage: number;
  beamAngleDegrees: number;
  isSwitchedOn: boolean;
  placement: ObjectPlacement;
  height: number;
  unit: "piece"
  lengthInRunningFeet: number;
  isIncludedInQuote: boolean;
  wiring: LightWiring;
}

export interface ElectricalPoint extends PricedFields {
  _id: string;
  pointType: ElectricalPointType;
  wallLabel: WallLabel;
  positionAlongWall: number;
  heightFromFloor: number;
  isIncludedInQuote: boolean;
}

export interface RoomPricing {
  furnitureTotal: number;
  wallsTotal: number;
  floorTotal: number;
  ceilingTotal: number;
  openingsTotal: number;
  lightingTotal: number;
  electricalTotal: number;
  decorTotal: number;
  subtotal: number;
}

export interface Room {
  _id: string;
  name: string;
  roomKind: RoomKind;
  layoutTemplate: RoomLayoutTemplate;
  width: number;
  depth: number;
  wallHeight: number;
  floorPlanPositionX: number;
  floorPlanPositionY: number;
  planBox: PlanBox | null;
  isManuallyDrawn: boolean;
  lightingMode: LightingMode;
  furnitureMaterials: FurnitureMaterials;
  walls: Wall[];
  openings: Opening[];
  floor: FloorFinish;
  ceiling: CeilingFinish;
  furniture: FurnitureItem[];
  decorItems: DecorItem[];
  lights: StudioLight[];
  electricalPoints: ElectricalPoint[];
  pricing: RoomPricing;
}

/* ------------------------------------------------------------------ */
/* Studio                                                              */
/* ------------------------------------------------------------------ */



export interface AdditionalCharge {
  workName?: string,
  amount?: number;
}
export interface PricingSettings {
  labourPercentage: number;
  installationPercentage: number;
  marginPercentage: number;
  gstPercentage: number;
  /** + raises, − lowers the whole project before GST. */
  projectAdjustmentPercentage: number;
}

export interface StudioTotals {
  /** Sum of the rooms. */
  subtotal: number;
  /** subtotal × projectAdjustmentPercentage (negative for a discount). */
  adjustmentAmount: number;
  gstAmount: number;
  grandTotal: number;
}

export interface ViewerSettings {
  shadowCastingLightLimit: number;
  defaultLightingMode: LightingMode;
}

export interface ImportOptions {
  addOpenings: boolean;
  addSuggestedFurniture: boolean;
}


// export interface StudioLabourCosts {
//   _id?:string;
//   categoryId: string | null
//   categoryName: string | null;
//   ratePerSquareFoot: number;
//   totalSquareFeet: number;   // computed, stored for the record
//   totalCost: number;         // computed, stored for the record
// }


/** A rate this studio uses instead of the organisation's Rate Configuration (or the sample rate). */
export interface StudioRate {
  _id: string;
  rateKey: string;
  rateConfigurationItemId: string | null;
  rateConfigurationItemName: string;
  unitPrice: number;
  unit: PriceUnit;
  source: StudioRateSource;
}

/** While locked, the saved unit prices of existing lines and the percentages cannot change; quantities still follow the design. */
export interface PriceLock {
  isLocked: boolean;
  lockedAt: string | null;
  lockedBy: string | null;
}

export interface PriceListFile {
  _id: string;
  url: string;
  originalName: string;
  rowCount: number;
  appliedRateCount: number;
  uploadedAt: string;
  uploadedBy: string | null;
}

/** A link that shows the studio in a read-only 3D and 360° viewer, without signing in. */
export interface ShareLink {
  _id: string;
  token: string;
  showsPrices: boolean;
  createdAt: string;
  expiresAt: string;
  isRevoked: boolean;
  createdBy: string | null;
  viewCount: number;
}

export interface ClientDetails {
  name: string;
  phone: string;
  email: string;
  address: string;
  gstin: string;
}

export interface PaymentStage {
  label: string;
  percentage: number;
}

/** What the quotation prints for this client. With usesOrganisationDefaults, terms and schedule come from Studio settings. */
export interface QuotationDetails {
  client: ClientDetails;
  usesOrganisationDefaults: boolean;
  terms: string[];
  paymentSchedule: PaymentStage[];
  validityDays: number;
  notes: string;
}

export interface CompanyDetails {
  companyName: string;
  tagline: string;
  addressLines: string[];
  phone: string;
  email: string;
  website: string;
  gstin: string;
  logoUrl: string;
  bankDetails: string[];
}

/** One per organisation: letterhead, quotation defaults, default percentages, staff limits, factory choices. */
export interface StudioSettings {
  _id: string;
  organizationId: string;
  company: CompanyDetails;
  quotationDefaults: { terms: string[]; paymentSchedule: PaymentStage[]; validityDays: number; notes: string };
  pricingDefaults: PricingSettings;
  staffAdjustmentLimits: { minimumPercentage: number; maximumPercentage: number };
  production: { inHouseShutterFinishes: string[] };
  updatedBy: string | null;
  updatedAt: string;
}

export interface EditLock {
  userId: string | null;
  expiresAt: string | null;
}

export interface IStudio {
  _id: string;
  organizationId: string;
  projectId: string | null;
  quoteNo: string;
  quoteName: string;
  status: StudioStatus;
  schemaVersion: number;
  version: number;
  currency: string;
  floorPlan: FloorPlanFile | null;
  extraction: ExtractionDetails;
  importOptions: ImportOptions;
  pricingSettings: PricingSettings;
  studioRates: StudioRate[];
  priceLock: PriceLock;
  priceLists: PriceListFile[];
  shareLinks: ShareLink[];
  quotationDetails: QuotationDetails;
  viewerSettings: ViewerSettings;
  rooms: Room[];

  // labourCost: StudioLabourCosts[]
  additionalCharges: AdditionalCharge[]
  /** Labour Engine plan of this quote (labourEngine module); null on studios saved before it existed. */

  hub: {
    hubId: string | null
    materialPercentage: number | null,
    labourPercentage: number | null
  },

  /** Whole-home plywood, inner and outer laminate chosen on the studio variant page (null when not chosen). */
  masterMaterials?: StudioMasterMaterials | null;


  ///////////////////CHAGNES STARTED//////////////////////////////////
  /** The calculated figures of the documents (sheets, BOQ, project cost, quote totals, cut list), saved on every save. */
  documentsSnapshot?: StudioDocumentsSnapshot | null;
  /////////////////////CHAGNES ENDED///////////////////////////////////
  //////////////////////////CHAGNES STARTED//////////////////////////
  /** Quote tab "Calculate the fabrication cost" switch. false: factory fabrication is ₹0 everywhere. Missing (older studios) = on. */
  isFabricationCostEnabled?: boolean;
  /////////////////////////////CHANGES ENDED//////////////////////////

  labourPlan?: StudioLabourPlan | null;
  /** Set when the client approves the quote; the labour plan is then frozen. */

  clientApproved?: boolean;
  totals: StudioTotals;
  lock: EditLock;
  createdBy: string | null;
  updatedBy: string | null;
  createdAt: string;
  updatedAt: string;
}

/* ------------------------------------------------------------------ */
/* Request and response shapes                                         */
/* ------------------------------------------------------------------ */

export interface ApiSuccessResponse<ResponseData> {
  ok: true;
  message: string;
  data: ResponseData;
}

export interface ApiErrorResponse {
  ok: false;
  message: string;
  errors?: string[];
}

export interface StudioListItem {
  _id: string;
  quoteNo: string;
  quoteName: string;
  status: StudioStatus;
  projectId: string | null;
  projectName: string;
  roomCount: number;
  grandTotal: number;
  hasFloorPlan: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface StudioListResult {
  items: StudioListItem[];
  totalCount: number;
  page: number;
  pageSize: number;
}




/** Whole-home material choices of the studio variant page; each one is applied to every furniture of every room. */
export interface StudioMasterMaterials {
  plywood: MaterialSelection | null;
  innerLaminate: MaterialSelection | null;
  outerLaminate: MaterialSelection | null;

  //////////////////CHANGES STARTED //////////////////////////
  /** Back panel plywood, for the furniture that has a back panel (wardrobe, TV unit, kitchen units …; not beds). */
  backPanel?: MaterialSelection | null;
  /////////////////////////CHGNES ENDED/////////////////////////
}

export type MasterMaterialKey = keyof StudioMasterMaterials;


//////////////////CHANGES STARTED //////////////////////////
// export const EMPTY_MASTER_MATERIALS: StudioMasterMaterials = { plywood: null, innerLaminate: null, outerLaminate: null };
export const EMPTY_MASTER_MATERIALS: StudioMasterMaterials = { plywood: null, innerLaminate: null, outerLaminate: null, backPanel: null };
/////////////////////////CHGNES ENDED/////////////////////////


///////////////////CHAGNES STARTED//////////////////////////////////
/**
 * The figures of the documents, worked out from the design and saved with the studio on every save (drawings and
 * Modular 2D are drawn from the design, so they are not stored). Read-only: it is rebuilt on the next save.
 */
export interface StudioDocumentsSnapshot {
  calculatedAt: string;
  /** Whole house: carcass, back panel and laminate sheets by thickness and brand (each furniture's sheets added up). */
  sheets: { role: string; thickness: number | null; material: string; brand: string; sheets: number; squareFeet: number; amount: number }[];
  /** Sheets of each furniture and board, from its own cut list. */
  furnitureSheets: { roomName: string; unitCode: string; unitName: string; boardRole: string; materialName: string; thickness: number; sheetCount: number; sheetSquareFeet: number; panelSquareFeet: number; fabricationCost: number }[];
  cutList: { totalSheets: number; panelCount: number; boards: { materialName: string; thickness: number; sheets: number; panelCount: number; edgeBandingMetres: number }[] };
  boq: { key: string; letter: string; title: string; lines: { itemNo: string; description: string; detail: string; brand: string; quantity: number; unit: string; alsoAs: string[]; working: string }[] }[];
  projectCost: { key: string; letter: string; title: string; subtotal: number; lines: { itemNo: string; description: string; detail: string; quantity: number; unit: string; rate: number; amount: number }[] }[];
  projectCostTotal: number;
  fabricationTotal: number;
  quotation: { subtotal: number; labourTotal: number; adjustmentAmount: number; taxableAmount: number; gstAmount: number; grandTotal: number; rooms: { roomName: string; subtotal: number }[] };
}
/////////////////////CHAGNES ENDED///////////////////////////////////
