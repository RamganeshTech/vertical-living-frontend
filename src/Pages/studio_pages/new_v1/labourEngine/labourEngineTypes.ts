
// //  md sir version

// // labourEngineTypes.ts
// /**
//  * Labour Engine types. The engine is its own module: it reads rooms through the small input shapes below
//  * (never the studio's own types), so a change elsewhere in the studio cannot break it, and the engine can be
//  * replaced without touching the studio.
//  */

// /** How a per-unit carpentry item's width changes its hours. */
// export type CarpentrySizeMethod = "rft" | "stepped" | "fixed";

// /** Where a modular unit is built: by carpenters at site, or in the factory and only fitted at site. */
// export type FurnitureBuildRoute = "site" | "factory";

// export interface LabourTrade {
//   key: string;
//   name: string;
//   /** Rupees per worker per day. */
//   dayRate: number;
//   /** Default number of skilled workers. */
//   crew: number;
//   /** Most workers of this trade who can work in one room at once. */
//   maxPerRoom: number;
//   colour: string;
//   defaultStage: string;
//   rateSource: string;
// }

// export interface LabourNorm {
//   key: string;
//   trade: string;
//   /** "sqft", "sqft front", "rft", "unit", "no", "room" and so on. */
//   unit: string;
//   /** Skilled hours per one unit of work. */
//   hours: number;
//   /** Helper hours per skilled hour. */
//   helperRatio: number;
//   /** Share of the work done in the first-fix stage (services), or null when it is done in one go. */
//   firstFix: number | null;
//   label: string;
//   basis: string;
//   confidence: string;
//   /** Size-based per-unit carpentry (kitchen, wall, tall units, lofts). */
//   sized?: boolean;
//   baseWidth?: number;
//   stepWidth?: number;
//   stepHours?: number;
//   rftHours?: number;
// }

// /** Turns one thing in the design into work: "furniture.furnitureType = wardrobe → norm carp.wardrobe". */
// export interface LabourRule {
//   source: string;
//   field: string;
//   /** Regular expression tested against the field value (case-insensitive). */
//   match: string;
//   /** Norm key; "{value}" is replaced with the field value. */
//   norm: string;
//   /** Stage key, or "auto" for the trade's default stage. */
//   stage: string;
//   /** Field holding the quantity, or "auto" (unit = 1, sqft front = W × H, rft = W). */
//   qty: string;
//   note: string;
//   normFallback?: string;
//   /** Used only when no other rule matched the same item. */
//   fallback?: boolean;
//   factor?: number | null;
//   carpentry?: boolean;
//   /** Extra condition on a second field of the same item. */
//   when?: { field: string; match: string } | null;
// }

// export interface LabourStage {
//   key: string;
//   name: string;
//   /** Stage keys this stage waits for. */
//   after: string[];
//   waitDays: number;
//   waitNote: string;
// }

// ///////////////////CHAGNES STARTED//////////////////////////////////
// /** One edge banding choice of the factory, priced per square foot of board. */
// export interface EdgeBandingOption {
//   key: string;
//   label: string;
//   ratePerSquareFoot: number;
// }

// /**
//  * Factory fabrication (cutting, edge banding, boring) of a unit built in the factory.
//  * Cost = (carcass + back panel sheets from the cut list) × sheet area × the selected edge banding rate.
//  * Laminate is not counted.
//  */
// export interface FactoryFabricationConfig {
//   edgeBandingOptions: EdgeBandingOption[];
//   selectedEdgeBanding: string;
//   sheetAreaSquareFeet: number;
//   /** Which cut list boards are counted: "carcass", "backPanel". */
//   countedBoards: string[];
//   note: string;
// }

// /////////////////////CHAGNES ENDED///////////////////////////////////
// /** All rates, norms, rules and stages. Data only: changing it never needs a code change. */
// export interface LabourEngineConfig {
//   schema: "vl.labourEngine.config";
//   version: number;
//   updatedAt: string;
//   updatedBy: string;
//   hoursPerDay: number;
//   helperRate: number;
//   sundayOff: boolean;
//   setupDays: number;
//   epoxyCureDays: number;
//   carpentryBufferManDays: number;
//   carpentrySizeMethod: CarpentrySizeMethod;
//   defaultFurnitureRoute: FurnitureBuildRoute;
//   /** Unit types that are always fitted, never built at site (mirror panels, wall shelves). */
//   alwaysFittedTypes: string[];
//   ///////////////////CHAGNES STARTED//////////////////////////////////
//   /** Factory fabrication rates (edge banding per sqft of sheet). Optional so settings saved earlier still load. */
//   factoryFabrication?: FactoryFabricationConfig;
//   /////////////////////CHAGNES ENDED///////////////////////////////////
//   trades: LabourTrade[];
//   norms: LabourNorm[];
//   rules: LabourRule[];
//   stages: LabourStage[];
// }

// export interface LabourEngineChange {
//   version: number;
//   changedAt: string;
//   changedBy: string;
//   summary: string;
// }

// /* ------------------------------------------------------------------ */
// /* What the engine reads from the design                               */
// /* ------------------------------------------------------------------ */

// export interface LabourInputAccessory {
//   accessoryType?: string;
//   label?: string;
//   quantity?: number;
// }

// export interface LabourInputFurniture {
//   _id?: string;
//   clientKey?: string;
//   code?: string;
//   furnitureType?: string;
//   width?: number;
//   height?: number;
//   shutterType?: string;
//   drawerCount?: number;
//   accessories?: ReadonlyArray<LabourInputAccessory>;
// }

// export interface LabourInputWall {
//   label?: string;
//   layers?: ReadonlyArray<object>;
// }

// export interface LabourInputRoom {
//   _id?: string;
//   clientKey?: string;
//   name?: string;
//   width?: number;
//   depth?: number;
//   walls?: ReadonlyArray<LabourInputWall>;
//   ceiling?: object | null;
//   floor?: object | null;
//   openings?: ReadonlyArray<object>;
//   electricalPoints?: ReadonlyArray<object>;
//   lights?: ReadonlyArray<object>;
//   decorItems?: ReadonlyArray<object>;
//   services?: ReadonlyArray<object>;
//   furniture?: ReadonlyArray<LabourInputFurniture>;
// }

// /* ------------------------------------------------------------------ */
// /* Per-studio settings and the saved record                            */
// /* ------------------------------------------------------------------ */

// export interface LabourPlanSettings {
//   /** Extra % on all hours for a hard site: no lift, occupied home, night work. */
//   siteFactorPercentage: number;
//   /** Crew per trade chosen on this quote; missing trades use the engine default. */
//   crewOverrides: Record<string, number>;
//   /** Build route per furniture item (by its id); missing items use the engine default. */
//   moduleRoutes: Record<string, FurnitureBuildRoute>;
//   startDate: string | null;
//   targetDays: number | null;

//   /** Trade keys turned off for this quote — e.g. skip false-ceiling labour entirely. */
//   excludedTrades: string[];
// }

// /** One trade's share of a saved calculation — the per-trade split shown in documents/review. */
// export interface LabourTradeCostSummary {
//   name: string;
//   cost: number;
//   skilledManDays: number;
//   helperDays: number;
//   days: number;
// }

// /** What one calculation used and gave. Kept with the studio so a quote can be rechecked later. */
// export interface LabourCalculationRecord {
//   calculatedAt: string;
//   configVersion: number;
//   sizeMethod: CarpentrySizeMethod;
//   sizeMethodName: string;
//   defaultFurnitureRoute: FurnitureBuildRoute;
//   workingDays: number;
//   skilledManDays: number;
//   helperDays: number;
//   labourCost: number;
//   moduleLabourCost: number;
//   sizedUnitCount: number;
//   sizedHoursMethodA: number;
//   sizedHoursMethodB: number;
//   sizedHoursFixed: number;
//   costByTrade: Record<string, LabourTradeCostSummary>;
// }

// /** Saved on the studio document (studio.labourPlan) through the normal updateStudio call. */
// export interface StudioLabourPlan {
//   settings: LabourPlanSettings;
//   latestRecord: LabourCalculationRecord | null;
//   /** Newest first, at most 20. */
//   history: LabourCalculationRecord[];
//   /** True once prices are locked or the client has approved: the record stops changing. */
//   isFrozen: boolean;
//   frozenAt: string | null;
// }

// /* ------------------------------------------------------------------ */
// /* Engine output                                                       */
// /* ------------------------------------------------------------------ */

// export interface LabourWorkLine {
//   roomName: string;
//   /** Furniture id (or browser key) when the line belongs to one modular unit, else null. */
//   itemKey: string | null;
//   what: string;
//   sourceText: string;
//   ruleIndex: number;
//   norm: LabourNorm;
//   quantity: number;
//   stageKey: string;
//   share: number;
//   part: string;
//   hours: number;
//   helperHours: number;
//   formula: string;
// }

// export interface LabourStageTrade {
//   hours: number;
//   helperHours: number;
//   roomNames: string[];
//   hoursByRoom: Record<string, number>;
//   bufferManDays: number;
//   crew: number;
//   usefulCrew: number;
//   helpers: number;
//   days: number;
//   formula: string;
// }

// export interface LabourStagePlan extends LabourStage {
//   trades: Record<string, LabourStageTrade>;
//   workDays: number;
//   cureDays: number;
//   days: number;
//   startDay: number;
//   endDay: number;
// }

// export interface LabourTradePlan {
//   trade: LabourTrade;
//   skilledManDays: number;
//   helperDays: number;
//   days: number;
//   crew: number;
//   quantities: Record<string, { unit: string; value: number }>;
//   rate: number;
//   cost: number;
//   costFormula: string;
// }

// /** Labour for one modular unit: what is folded into that module's price. */
// export interface ModuleLabour {
//   itemKey: string;
//   roomName: string;
//   code: string;
//   furnitureType: string;
//   route: FurnitureBuildRoute;
//   skilledHours: number;
//   helperHours: number;
//   skilledCost: number;
//   helperCost: number;
//   totalCost: number;
//   formula: string;
// }

// export interface SizeComparisonRow {
//   label: string;
//   count: number;
//   widths: number[];
//   fixedHours: number;
//   methodAHours: number;
//   methodBHours: number;
// }

// export interface SizeComparison {
//   rows: SizeComparisonRow[];
//   totals: { fixedHours: number; methodAHours: number; methodBHours: number; unitCount: number };
//   method: CarpentrySizeMethod;
//   methodName: string;
//   usedHours: number;
// }

// export interface LabourPlan {
//   config: LabourEngineConfig;
//   settings: LabourPlanSettings;
//   lines: LabourWorkLine[];
//   stages: Record<string, LabourStagePlan>;
//   stageOrder: string[];
//   trades: Record<string, LabourTradePlan>;
//   workingDays: number;
//   labourCost: number;
//   skilledManDays: number;
//   helperDays: number;
//   peakWorkers: number;
//   warnings: string[];
//   hoursPerDay: number;
//   moduleLabour: Record<string, ModuleLabour>;
//   sizeComparison: SizeComparison;
// }



//  md sir version

// labourEngineTypes.ts
/**
 * Labour Engine types. The engine is its own module: it reads rooms through the small input shapes below
 * (never the studio's own types), so a change elsewhere in the studio cannot break it, and the engine can be
 * replaced without touching the studio.
 */

/** How a per-unit carpentry item's width changes its hours. */
export type CarpentrySizeMethod = "rft" | "stepped" | "fixed";

/** Where a modular unit is built: by carpenters at site, or in the factory and only fitted at site. */
export type FurnitureBuildRoute = "site" | "factory";

export interface LabourTrade {
  key: string;
  name: string;
  /** Rupees per worker per day. */
  dayRate: number;
  /** Default number of skilled workers. */
  crew: number;
  /** Most workers of this trade who can work in one room at once. */
  maxPerRoom: number;
  colour: string;
  defaultStage: string;
  rateSource: string;
}

export interface LabourNorm {
  key: string;
  trade: string;
  /** "sqft", "sqft front", "rft", "unit", "no", "room" and so on. */
  unit: string;
  /** Skilled hours per one unit of work. */
  hours: number;
  /** Helper hours per skilled hour. */
  helperRatio: number;
  /** Share of the work done in the first-fix stage (services), or null when it is done in one go. */
  firstFix: number | null;
  label: string;
  basis: string;
  confidence: string;
  /** Size-based per-unit carpentry (kitchen, wall, tall units, lofts). */
  sized?: boolean;
  baseWidth?: number;
  stepWidth?: number;
  stepHours?: number;
  rftHours?: number;
}

/** Turns one thing in the design into work: "furniture.furnitureType = wardrobe → norm carp.wardrobe". */
export interface LabourRule {
  source: string;
  field: string;
  /** Regular expression tested against the field value (case-insensitive). */
  match: string;
  /** Norm key; "{value}" is replaced with the field value. */
  norm: string;
  /** Stage key, or "auto" for the trade's default stage. */
  stage: string;
  /** Field holding the quantity, or "auto" (unit = 1, sqft front = W × H, rft = W). */
  qty: string;
  note: string;
  normFallback?: string;
  /** Used only when no other rule matched the same item. */
  fallback?: boolean;
  factor?: number | null;
  carpentry?: boolean;
  /** Extra condition on a second field of the same item. */
  when?: { field: string; match: string } | null;
}

export interface LabourStage {
  key: string;
  name: string;
  /** Stage keys this stage waits for. */
  after: string[];
  waitDays: number;
  waitNote: string;
}

/** One edge banding choice of the factory, priced per square foot of board. */
export interface EdgeBandingOption {
  key: string;
  label: string;
  ratePerSquareFoot: number;
}

/**
 * Factory fabrication (cutting, edge banding, boring) of a unit built in the factory.
 * Cost = (carcass + back panel sheets from the cut list) × sheet area × the selected edge banding rate.
 * Laminate is not counted.
 */
export interface FactoryFabricationConfig {
  edgeBandingOptions: EdgeBandingOption[];
  selectedEdgeBanding: string;
  sheetAreaSquareFeet: number;
  /** Which cut list boards are counted: "carcass", "backPanel". */
  countedBoards: string[];
  note: string;
}

/** All rates, norms, rules and stages. Data only: changing it never needs a code change. */
export interface LabourEngineConfig {
  schema: "vl.labourEngine.config";
  version: number;
  updatedAt: string;
  updatedBy: string;
  hoursPerDay: number;
  helperRate: number;
  sundayOff: boolean;
  setupDays: number;
  epoxyCureDays: number;
  carpentryBufferManDays: number;
  carpentrySizeMethod: CarpentrySizeMethod;
  defaultFurnitureRoute: FurnitureBuildRoute;
  /** Unit types that are always fitted, never built at site (mirror panels, wall shelves). */
  alwaysFittedTypes: string[];
  /** Factory fabrication rates (edge banding per sqft of sheet). Optional so settings saved earlier still load. */
  factoryFabrication?: FactoryFabricationConfig;
  //////////////////CHANGES STARTED //////////////////////////
  /** Set once the default route was moved to "factory" (settings saved before that are moved on load). */
  factoryDefaultApplied?: boolean;
  /////////////////////////CHGNES ENDED/////////////////////////

  trades: LabourTrade[];
  norms: LabourNorm[];
  rules: LabourRule[];
  stages: LabourStage[];
}

export interface LabourEngineChange {
  version: number;
  changedAt: string;
  changedBy: string;
  summary: string;
}

/* ------------------------------------------------------------------ */
/* What the engine reads from the design                               */
/* ------------------------------------------------------------------ */

export interface LabourInputAccessory {
  accessoryType?: string;
  label?: string;
  quantity?: number;
}

export interface LabourInputFurniture {
  _id?: string;
  clientKey?: string;
  code?: string;
  furnitureType?: string;
  width?: number;
  height?: number;
  shutterType?: string;
  drawerCount?: number;
  accessories?: ReadonlyArray<LabourInputAccessory>;
}

export interface LabourInputWall {
  label?: string;
  layers?: ReadonlyArray<object>;
}

export interface LabourInputRoom {
  _id?: string;
  clientKey?: string;
  name?: string;
  width?: number;
  depth?: number;
  walls?: ReadonlyArray<LabourInputWall>;
  ceiling?: object | null;
  floor?: object | null;
  openings?: ReadonlyArray<object>;
  electricalPoints?: ReadonlyArray<object>;
  lights?: ReadonlyArray<object>;
  decorItems?: ReadonlyArray<object>;
  services?: ReadonlyArray<object>;
  furniture?: ReadonlyArray<LabourInputFurniture>;
}

/* ------------------------------------------------------------------ */
/* Per-studio settings and the saved record                            */
/* ------------------------------------------------------------------ */

export interface LabourPlanSettings {
  /** Extra % on all hours for a hard site: no lift, occupied home, night work. */
  siteFactorPercentage: number;
  /** Crew per trade chosen on this quote; missing trades use the engine default. */
  crewOverrides: Record<string, number>;
  /** Build route per furniture item (by its id); missing items use the engine default. */
  moduleRoutes: Record<string, FurnitureBuildRoute>;
  startDate: string | null;
  targetDays: number | null;

  /** Trade keys turned off for this quote — e.g. skip false-ceiling labour entirely. */
  excludedTrades: string[];
}

/** One trade's share of a saved calculation — the per-trade split shown in documents/review. */
export interface LabourTradeCostSummary {
  name: string;
  cost: number;
  skilledManDays: number;
  helperDays: number;
  days: number;
}

/** What one calculation used and gave. Kept with the studio so a quote can be rechecked later. */
export interface LabourCalculationRecord {
  calculatedAt: string;
  configVersion: number;
  sizeMethod: CarpentrySizeMethod;
  sizeMethodName: string;
  defaultFurnitureRoute: FurnitureBuildRoute;
  workingDays: number;
  skilledManDays: number;
  helperDays: number;
  labourCost: number;
  moduleLabourCost: number;
  sizedUnitCount: number;
  sizedHoursMethodA: number;
  sizedHoursMethodB: number;
  sizedHoursFixed: number;
  costByTrade: Record<string, LabourTradeCostSummary>;
}

/** Saved on the studio document (studio.labourPlan) through the normal updateStudio call. */
export interface StudioLabourPlan {
  settings: LabourPlanSettings;
  latestRecord: LabourCalculationRecord | null;
  /** Newest first, at most 20. */
  history: LabourCalculationRecord[];
  /** True once prices are locked or the client has approved: the record stops changing. */
  isFrozen: boolean;
  frozenAt: string | null;
}

/* ------------------------------------------------------------------ */
/* Engine output                                                       */
/* ------------------------------------------------------------------ */

export interface LabourWorkLine {
  roomName: string;
  /** Furniture id (or browser key) when the line belongs to one modular unit, else null. */
  itemKey: string | null;
  what: string;
  sourceText: string;
  ruleIndex: number;
  norm: LabourNorm;
  quantity: number;
  stageKey: string;
  share: number;
  part: string;
  hours: number;
  helperHours: number;
  formula: string;
}

export interface LabourStageTrade {
  hours: number;
  helperHours: number;
  roomNames: string[];
  hoursByRoom: Record<string, number>;
  bufferManDays: number;
  crew: number;
  usefulCrew: number;
  helpers: number;
  days: number;
  formula: string;
}

export interface LabourStagePlan extends LabourStage {
  trades: Record<string, LabourStageTrade>;
  workDays: number;
  cureDays: number;
  days: number;
  startDay: number;
  endDay: number;
}

export interface LabourTradePlan {
  trade: LabourTrade;
  skilledManDays: number;
  helperDays: number;
  days: number;
  crew: number;
  quantities: Record<string, { unit: string; value: number }>;
  rate: number;
  cost: number;
  costFormula: string;
}

/** Labour for one modular unit: what is folded into that module's price. */
export interface ModuleLabour {
  itemKey: string;
  roomName: string;
  code: string;
  furnitureType: string;
  route: FurnitureBuildRoute;
  skilledHours: number;
  helperHours: number;
  skilledCost: number;
  helperCost: number;
  totalCost: number;
  formula: string;
}

export interface SizeComparisonRow {
  label: string;
  count: number;
  widths: number[];
  fixedHours: number;
  methodAHours: number;
  methodBHours: number;
}

export interface SizeComparison {
  rows: SizeComparisonRow[];
  totals: { fixedHours: number; methodAHours: number; methodBHours: number; unitCount: number };
  method: CarpentrySizeMethod;
  methodName: string;
  usedHours: number;
}

export interface LabourPlan {
  config: LabourEngineConfig;
  settings: LabourPlanSettings;
  lines: LabourWorkLine[];
  stages: Record<string, LabourStagePlan>;
  stageOrder: string[];
  trades: Record<string, LabourTradePlan>;
  workingDays: number;
  labourCost: number;
  skilledManDays: number;
  helperDays: number;
  peakWorkers: number;
  warnings: string[];
  hoursPerDay: number;
  moduleLabour: Record<string, ModuleLabour>;
  sizeComparison: SizeComparison;
}


