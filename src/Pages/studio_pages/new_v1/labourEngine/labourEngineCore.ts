// // labourEngineCore.ts
/**
 * The Labour Engine calculation. Pure functions: no React, no network, no browser storage.
 *
 *   1. Read the design      every wall layer, ceiling, floor, skirting, opening, point, light, decor item, unit
 *   2. Apply the rules      item.field matches pattern → work norm, quantity from the item
 *   3. Hours                quantity × norm hours × (1 + site factor %); helper hours = hours × helper ratio
 *   4. Days per trade       round up to ½ day ( max( hours ÷ hours per day ÷ crew , busiest room ÷ hours per day ÷ crew in one room ) )
 *   5. Stages               a stage starts when every stage it waits for has ended; project days = latest end
 *   6. Cost                 man-days × day rate + helper-days × helper rate
 *   7. Module labour        each modular unit's own hours × rates, folded into that module's price
 *
 * Every number comes from the LabourEngineConfig passed in; nothing is hard-coded here.
 */
import type {
  CarpentrySizeMethod,
  FurnitureBuildRoute,
  LabourEngineConfig,
  LabourInputRoom,
  LabourNorm,
  LabourPlan,
  LabourPlanSettings,
  LabourStagePlan,
  LabourStageTrade,
  LabourTradePlan,
  LabourWorkLine,
  ModuleLabour,
  SizeComparison,
  SizeComparisonRow,
  StudioLabourPlan,
} from "./labourEngineTypes";

const SQUARE_MILLIMETRES_PER_SQUARE_FOOT = 92903.04;
const MILLIMETRES_PER_FOOT = 304.8;

/** Unit types whose fronts are shutters (one shutter per 600 mm of width), for the handle estimate. */
const SHUTTERED_UNIT_TYPES = new Set([
  "baseUnit", "sinkUnit", "blindCornerUnit", "wallUnit", "wallCornerUnit", "tallStorageUnit", "loft", "wardrobe",
  "crockeryUnit", "tvUnit", "shoeRack", "officeCredenza", "officeTallStorage", "glassDisplayCounter", "medicineRack",
  "lockerUnit", "receptionCounter", "cashCounter", "nurseStationCounter", "barCounterUnit",
]);

export const SIZE_METHOD_NAMES: Record<CarpentrySizeMethod, string> = {
  rft: "Method A: per running ft of width",
  stepped: "Method B: first 600 mm + each extra 300 mm",
  fixed: "Fixed hours per unit (size ignored)",
};

export const roundTo = (value: number, decimals: number): number => {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
};
const roundHalfUp = (days: number): number => Math.ceil(days * 2 - 1e-9) / 2;
const toNumber = (value: unknown): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};
const readField = (source: object | null | undefined, fieldName: string): unknown =>
  source ? (source as Record<string, unknown>)[fieldName] : undefined;
const isIncluded = (source: object): boolean => readField(source, "isIncludedInQuote") !== false;

export const DEFAULT_LABOUR_PLAN_SETTINGS: LabourPlanSettings = {
  siteFactorPercentage: 0,
  crewOverrides: {},
  moduleRoutes: {},
  startDate: null,
  targetDays: null,

    excludedTrades: [],

};

/** This quote's labour settings, or the defaults for a studio saved before the Labour Engine existed. */
export const labourSettingsOf = (labourPlan: StudioLabourPlan | null | undefined): LabourPlanSettings => ({
  ...DEFAULT_LABOUR_PLAN_SETTINGS,
  ...(labourPlan?.settings ?? {}),
  crewOverrides: { ...(labourPlan?.settings?.crewOverrides ?? {}) },
  moduleRoutes: { ...(labourPlan?.settings?.moduleRoutes ?? {}) },
    excludedTrades: [...(labourPlan?.settings?.excludedTrades ?? [])],

});

export const emptyStudioLabourPlan = (): StudioLabourPlan => ({
  settings: { ...DEFAULT_LABOUR_PLAN_SETTINGS, crewOverrides: {}, moduleRoutes: {} ,  excludedTrades: []},
  latestRecord: null,
  history: [],
  isFrozen: false,
  frozenAt: null,
});

/* ------------------------------------------------------------------ */
/* Size-based hours for per-unit carpentry                             */
/* ------------------------------------------------------------------ */

export interface SizedHours {
  fixedHours: number;
  methodAHours: number;
  methodBHours: number;
  steps: number;
  runningFeet: number;
  usedHours: number;
  workingA: string;
  workingB: string;
}

/** Method A = width in rft × hours per rft. Method B = first 600 mm hours + each extra 300 mm (or part) × step hours. */
export const sizedHours = (norm: LabourNorm, widthInMillimetres: number, method: CarpentrySizeMethod): SizedHours => {
  const width = toNumber(widthInMillimetres);
  const baseWidth = norm.baseWidth || 600;
  const stepWidth = norm.stepWidth || 300;
  const runningFeet = width / MILLIMETRES_PER_FOOT;
  const methodAHours = roundTo(runningFeet * toNumber(norm.rftHours), 3);
  const steps = Math.max(0, Math.ceil((width - baseWidth) / stepWidth - 1e-9));
  const methodBHours = roundTo(toNumber(norm.hours) + steps * toNumber(norm.stepHours), 3);
  const fixedHours = toNumber(norm.hours);
  const usedHours = method === "rft" ? methodAHours : method === "fixed" ? fixedHours : methodBHours;
  return {
    fixedHours,
    methodAHours,
    methodBHours,
    steps,
    runningFeet: roundTo(runningFeet, 2),
    usedHours,
    workingA: `${width} mm = ${roundTo(runningFeet, 2)} rft × ${norm.rftHours} h/rft = ${methodAHours} h`,
    workingB: `${width} mm = first ${baseWidth} mm ${norm.hours} h + ${steps} × ${stepWidth} mm × ${norm.stepHours} h = ${methodBHours} h`,
  };
};

/* ------------------------------------------------------------------ */
/* Step 1: read the design                                             */
/* ------------------------------------------------------------------ */

interface DesignItem {
  source: string;
  fields: Record<string, unknown>;
  what: string;
  itemKey: string | null;
}

export const furnitureKey = (item: { _id?: string; clientKey?: string }): string => item._id || item.clientKey || "";

export const routeForFurniture = (
  item: { _id?: string; clientKey?: string; furnitureType?: string },
  config: LabourEngineConfig,
  settings: LabourPlanSettings
): FurnitureBuildRoute => {
  if (item.furnitureType && (config.alwaysFittedTypes ?? []).includes(item.furnitureType)) return "factory";
//////////////////CHANGES STARTED //////////////////////////
  // return settings.moduleRoutes[furnitureKey(item)] ?? config.defaultFurnitureRoute ?? "site";
  return settings.moduleRoutes[furnitureKey(item)] ?? config.defaultFurnitureRoute ?? "factory";
/////////////////////////CHGNES ENDED/////////////////////////
};

const designItemsOfRoom = (room: LabourInputRoom, config: LabourEngineConfig, settings: LabourPlanSettings): DesignItem[] => {
  const items: DesignItem[] = [];
  const floor = room.floor ?? null;
  const roomArea = toNumber(readField(floor, "grossAreaInSquareFeet")) || (toNumber(room.width) * toNumber(room.depth)) / SQUARE_MILLIMETRES_PER_SQUARE_FOOT;
  const push = (source: string, item: object, what: string, extraFields: Record<string, unknown> = {}, itemKey: string | null = null) =>
    items.push({ source, fields: { ...(item as Record<string, unknown>), roomArea, ...extraFields }, what, itemKey });

  for (const wall of room.walls ?? []) {
    for (const layer of wall.layers ?? []) push("wallLayer", layer, `Wall ${wall.label ?? ""}`.trim());
  }
  const ceiling = room.ceiling ?? {};
  const coveLight = readField(ceiling, "coveLight");
  push("ceiling", ceiling, "Ceiling", {
    coveLightRft: coveLight ? toNumber(readField(coveLight as object, "lengthInRunningFeet")) : 0,
    hasCoveLight: String(Boolean(readField(ceiling, "hasCoveLight"))),
  });
  if (floor && (toNumber(readField(floor, "totalPrice")) > 0 || readField(floor, "isIncludedInQuote") === true || toNumber(readField(floor, "netAreaInSquareFeet")) > 0)) {
    push("floor", floor, "Floor");
  }
  const skirting = readField(floor, "skirting") as object | undefined;
  const skirtingMaterial = readField(skirting, "material");
  if (skirting && skirtingMaterial && skirtingMaterial !== "none" && toNumber(readField(skirting, "lengthInRunningFeet")) > 0) push("skirting", skirting, "Skirting");
  for (const opening of room.openings ?? []) {
    if (readField(opening, "productType") !== "byBuilder" && readField(opening, "isIncludedInQuote") !== false) {
      push("opening", { quantity: 1, ...(opening as Record<string, unknown>) }, `${String(readField(opening, "code") || readField(opening, "openingType") || "Opening")} on wall ${String(readField(opening, "wallLabel") ?? "")}`);
    }
  }
  for (const point of (room.electricalPoints ?? []).filter(isIncluded)) push("electricalPoint", { quantity: 1, ...(point as Record<string, unknown>) }, String(readField(point, "pointType") ?? "Point"));
  for (const light of (room.lights ?? []).filter(isIncluded)) push("light", { quantity: 1, ...(light as Record<string, unknown>) }, String(readField(light, "lightType") ?? "Light"));
  for (const service of (room.services ?? []).filter(isIncluded)) push("service", { quantity: 1, ...(service as Record<string, unknown>) }, String(readField(service, "label") || readField(service, "itemType") || "Service"));
  for (const decor of (room.decorItems ?? []).filter(isIncluded)) push("decor", { quantity: 1, ...(decor as Record<string, unknown>) }, String(readField(decor, "label") || readField(decor, "decorType") || "Decor"));

  for (const unit of room.furniture ?? []) {
    const width = toNumber(unit.width);
    const height = toNumber(unit.height);
    const furnitureType = unit.furnitureType ?? "otherUnit";
    const shutters = unit.shutterType !== "open" && SHUTTERED_UNIT_TYPES.has(furnitureType) ? Math.max(1, Math.ceil(width / 600)) : 0;
    const fronts = shutters + toNumber(unit.drawerCount);
    const key = furnitureKey(unit) || null;
    const route = routeForFurniture(unit, config, settings);
    const label = `${unit.code ?? ""} ${furnitureType}`.trim();
    push("furniture", {}, label, {
      furnitureType,
      route,
      widthMm: width,
      unitCount: 1,
      frontSqft: roundTo((width * height) / SQUARE_MILLIMETRES_PER_SQUARE_FOOT, 2),
      widthRft: roundTo(width / MILLIMETRES_PER_FOOT, 2),
      hasFronts: String(fronts > 0),
      frontsEstimate: fronts,
    }, key);
    for (const accessory of unit.accessories ?? []) {
      push("accessory", {}, `${unit.code ?? ""} ${accessory.label || accessory.accessoryType || "accessory"}`.trim(), { accessoryType: accessory.accessoryType ?? "other", quantity: Math.max(1, toNumber(accessory.quantity) || 1) }, key);
    }
  }
  const hasCarpentry = (room.furniture ?? []).length > 0
    || (room.walls ?? []).some((wall) => (wall.layers ?? []).some((layer) => /woodPanelling|flutedPanel/.test(String(readField(layer, "layerType") ?? ""))));
  push("room", {}, "Room", { kind: "room", hasCarpentry: String(hasCarpentry), one: 1 });
  return items;
};

/* ------------------------------------------------------------------ */
/* Step 2: rules → work lines                                          */
/* ------------------------------------------------------------------ */

interface RawWorkLine {
  roomName: string;
  itemKey: string | null;
  what: string;
  sourceText: string;
  ruleIndex: number;
  norm: LabourNorm;
  quantity: number;
  stage: string;
}

const AUTO_QUANTITY_FIELD: Record<string, string> = { unit: "unitCount", "sqft front": "frontSqft", rft: "widthRft" };

const compilePattern = (pattern: string): RegExp | null => {
  try {
    return new RegExp(pattern, "i");
  } catch {
    return null;
  }
};

export const buildWorkLines = (rooms: ReadonlyArray<LabourInputRoom>, config: LabourEngineConfig, settings: LabourPlanSettings): RawWorkLine[] => {
  const normsByKey = new Map(config.norms.map((norm) => [norm.key, norm]));
  const tradeKeys = new Set(config.trades.map((trade) => trade.key));
  const patterns = config.rules.map((rule) => compilePattern(rule.match));
  const conditionPatterns = config.rules.map((rule) => (rule.when ? compilePattern(rule.when.match) : null));
  const sizeMethod = config.carpentrySizeMethod || "rft";
  const lines: RawWorkLine[] = [];

  for (const room of rooms) {
    const roomName = room.name || "Room";
    for (const item of designItemsOfRoom(room, config, settings)) {
      let matched = false;
      const apply = (ruleIndex: number) => {
        const rule = config.rules[ruleIndex];
        const pattern = patterns[ruleIndex];
        if (rule.source !== item.source || !pattern) return;
        const value = item.fields[rule.field];
        if (value == null || !pattern.test(String(value))) return;
        if (rule.when) {
          const condition = conditionPatterns[ruleIndex];
          const conditionValue = item.fields[rule.when.field];
          if (!condition || conditionValue == null || !condition.test(String(conditionValue))) return;
        }
        let normKey = rule.norm.replace("{value}", String(value));
        let norm = normsByKey.get(normKey);
        if (!norm && rule.normFallback) {
          normKey = rule.normFallback;
          norm = normsByKey.get(normKey);
        }
        if (!norm || !tradeKeys.has(norm.trade)) return;
        matched = true;
        const quantityField = rule.qty === "auto" ? AUTO_QUANTITY_FIELD[norm.unit] ?? "unitCount" : rule.qty;
        const factor = rule.factor != null ? toNumber(rule.factor) : 1;
        let quantity = toNumber(item.fields[quantityField]) * factor;
        let what = item.what;
        if (item.source === "furniture" && rule.qty === "auto" && norm.sized && sizeMethod !== "fixed") {
          const sized = sizedHours(norm, toNumber(item.fields.widthMm), sizeMethod);
          quantity = roundTo(sized.usedHours / (toNumber(norm.hours) || 1), 3);
          what += ` · ${sizeMethod === "rft" ? `A: ${sized.workingA}` : `B: ${sized.workingB}`}`;
        }
        if (!(quantity > 0)) return;
        lines.push({ roomName, itemKey: item.itemKey, what, sourceText: `${rule.source}.${rule.field} = ${String(value)}`, ruleIndex, norm, quantity, stage: rule.stage });
      };
      config.rules.forEach((rule, ruleIndex) => { if (!rule.fallback) apply(ruleIndex); });
      if (!matched) config.rules.forEach((rule, ruleIndex) => { if (rule.fallback) apply(ruleIndex); });
    }
  }
  return lines;
};

/* ------------------------------------------------------------------ */
/* Step 3: hours, stages, crews, critical path, cost                   */
/* ------------------------------------------------------------------ */

/** Stage keys in an order where every stage comes after the stages it waits for. */
export const orderStages = (stages: LabourEngineConfig["stages"]): string[] => {
  const byKey = new Map(stages.map((stage) => [stage.key, stage]));
  const done = new Set<string>();
  const order: string[] = [];
  const visit = (key: string, path: Set<string>) => {
    const stage = byKey.get(key);
    if (done.has(key) || !stage || path.has(key)) return;
    path.add(key);
    stage.after.forEach((previous) => visit(previous, path));
    path.delete(key);
    done.add(key);
    order.push(key);
  };
  stages.forEach((stage) => visit(stage.key, new Set()));
  return order;
};

export interface PlanOptions {
  config: LabourEngineConfig;
  settings?: Partial<LabourPlanSettings>;
}

export const planLabour = (rooms: ReadonlyArray<LabourInputRoom>, options: PlanOptions): LabourPlan => {
  const config = options.config;
  const settings: LabourPlanSettings = { ...DEFAULT_LABOUR_PLAN_SETTINGS, ...(options.settings ?? {}) };
  settings.crewOverrides = { ...(options.settings?.crewOverrides ?? {}) };
  settings.moduleRoutes = { ...(options.settings?.moduleRoutes ?? {}) };
  const hoursPerDay = Math.max(1, toNumber(config.hoursPerDay) || 7);
  const siteFactor = 1 + toNumber(settings.siteFactorPercentage) / 100;
  const tradesByKey = new Map(config.trades.map((trade) => [trade.key, trade]));
  const stageKeys = new Set(config.stages.map((stage) => stage.key));

  const excludedTrades = new Set(settings.excludedTrades ?? []);


  /* hours per line, split into first and second fix where the norm says so */
  const lines: LabourWorkLine[] = [];
  for (const raw of buildWorkLines(rooms, config, settings)) {
    const norm = raw.norm;
    const trade = tradesByKey.get(norm.trade);
      if (!trade || excludedTrades.has(trade.key)) continue;   // ← the actual exclusion
    if (!trade) continue;
    const baseHours = raw.quantity * toNumber(norm.hours) * siteFactor;
    const addLine = (stageKey: string, share: number, part: string) => {
      const hours = baseHours * share;
      if (hours <= 0) return;
      lines.push({
        roomName: raw.roomName,
        itemKey: raw.itemKey,
        what: raw.what,
        sourceText: raw.sourceText,
        ruleIndex: raw.ruleIndex,
        norm,
        quantity: raw.quantity,
        stageKey: stageKeys.has(stageKey) ? stageKey : trade.defaultStage || "install",
        share,
        part,
        hours,
        helperHours: hours * toNumber(norm.helperRatio),
        formula: `${roundTo(raw.quantity, 2)} ${norm.unit} × ${norm.hours} h${siteFactor !== 1 ? ` × ${roundTo(siteFactor, 2)}` : ""}${share !== 1 ? ` × ${Math.round(share * 100)}%` : ""} = ${roundTo(hours, 2)} h`,
      });
    };
    if (raw.stage === "auto" && norm.firstFix != null) {
      addLine("first", toNumber(norm.firstFix), "first fix");
      addLine("second", 1 - toNumber(norm.firstFix), "second fix");
    } else {
      addLine(raw.stage === "auto" ? trade.defaultStage : raw.stage, 1, "");
    }
  }

  /* group by stage and trade */
  const stages: Record<string, LabourStagePlan> = {};
  for (const stage of config.stages) stages[stage.key] = { ...stage, trades: {}, workDays: 0, cureDays: 0, days: 0, startDay: 0, endDay: 0 };
  for (const line of lines) {
    const stage = stages[line.stageKey];
    if (!stage) continue;
    const entry: LabourStageTrade = stage.trades[line.norm.trade] ?? (stage.trades[line.norm.trade] = {
      hours: 0, helperHours: 0, roomNames: [], hoursByRoom: {}, bufferManDays: 0, crew: 0, usefulCrew: 0, helpers: 0, days: 0, formula: "",
    });
    entry.hours += line.hours;
    entry.helperHours += line.helperHours;
    if (!entry.roomNames.includes(line.roomName)) entry.roomNames.push(line.roomName);
    entry.hoursByRoom[line.roomName] = (entry.hoursByRoom[line.roomName] ?? 0) + line.hours;
  }
  const carpentryBuffer = toNumber(config.carpentryBufferManDays);
  for (const stage of Object.values(stages)) {
    const carpentry = stage.trades.carpentry;
    if (carpentry && carpentry.hours > 0 && carpentryBuffer > 0) {
      carpentry.hours += carpentryBuffer * hoursPerDay;
      carpentry.bufferManDays = carpentryBuffer;
    }
  }

  const crewFor = (tradeKey: string): number => Math.max(1, Math.round(settings.crewOverrides[tradeKey] ?? tradesByKey.get(tradeKey)?.crew ?? 1));
  const usesEpoxy = lines.some((line) => line.norm.key === "floor.epoxy");
  for (const stageConfig of config.stages) {
    const stage = stages[stageConfig.key];
    let workDays = 0;
    for (const [tradeKey, entry] of Object.entries(stage.trades)) {
      const trade = tradesByKey.get(tradeKey);
      const maxPerRoom = Math.max(1, toNumber(trade?.maxPerRoom) || 2);
      entry.crew = crewFor(tradeKey);
      entry.usefulCrew = maxPerRoom * Math.max(1, entry.roomNames.length);
      const busiestRoom = Object.entries(entry.hoursByRoom).sort((first, second) => second[1] - first[1])[0];
      const daysByCrew = entry.hours / hoursPerDay / entry.crew;
      const daysByRoom = busiestRoom ? busiestRoom[1] / hoursPerDay / Math.min(entry.crew, maxPerRoom) : 0;
      entry.days = entry.hours > 0 ? roundHalfUp(Math.max(daysByCrew, daysByRoom)) : 0;
      entry.helpers = entry.hours > 0 ? Math.ceil(entry.crew * (entry.helperHours / entry.hours) - 1e-9) : 0;
      entry.formula = `${roundTo(entry.hours, 2)} h${entry.bufferManDays ? ` (incl. ${entry.bufferManDays} buffer day)` : ""} ÷ ${hoursPerDay} h/day ÷ ${entry.crew} = ${roundTo(daysByCrew, 2)} d`
        + (busiestRoom && daysByRoom > daysByCrew ? `; busiest room ${busiestRoom[0]} ${roundTo(busiestRoom[1], 2)} h ÷ ${hoursPerDay} ÷ ${Math.min(entry.crew, maxPerRoom)} = ${roundTo(daysByRoom, 2)} d` : "")
        + ` → ${entry.days} days (½-day steps)`;
      workDays = Math.max(workDays, entry.days);
    }
    if (stageConfig.key === "setup" && lines.length > 0) workDays = toNumber(config.setupDays);
    stage.cureDays = stageConfig.key === "install" && usesEpoxy ? toNumber(config.epoxyCureDays) : 0;
    stage.workDays = workDays;
    stage.days = workDays > 0 ? workDays + toNumber(stageConfig.waitDays) + stage.cureDays : 0;
  }

  /* critical path */
  const stageOrder = orderStages(config.stages);
  for (const key of stageOrder) {
    const stage = stages[key];
    stage.startDay = Math.max(0, ...stage.after.filter((previous) => stages[previous]).map((previous) => stages[previous].endDay));
    stage.endDay = stage.startDay + stage.days;
  }
  const workingDays = Math.max(0, ...stageOrder.map((key) => stages[key].endDay));

  /* per trade */
  const trades: Record<string, LabourTradePlan> = {};
  for (const trade of config.trades) {
    trades[trade.key] = { trade, skilledManDays: 0, helperDays: 0, days: 0, crew: crewFor(trade.key), quantities: {}, rate: toNumber(trade.dayRate), cost: 0, costFormula: "" };
  }
  for (const line of lines) {
    const quantities = trades[line.norm.trade].quantities;
    const entry = quantities[line.norm.label] ?? (quantities[line.norm.label] = { unit: line.norm.unit, value: 0 });
    if (!(line.part === "second fix" && toNumber(line.norm.firstFix) > 0)) entry.value += line.quantity;
  }
  for (const key of stageOrder) {
    for (const [tradeKey, entry] of Object.entries(stages[key].trades)) {
      trades[tradeKey].skilledManDays += entry.hours / hoursPerDay;
      trades[tradeKey].helperDays += entry.helperHours / hoursPerDay;
      trades[tradeKey].days += entry.days;
    }
  }
  let labourCost = 0;
  let skilledManDays = 0;
  let helperDays = 0;
  for (const tradePlan of Object.values(trades)) {
    tradePlan.cost = tradePlan.skilledManDays * tradePlan.rate + tradePlan.helperDays * toNumber(config.helperRate);
    tradePlan.costFormula = `${roundTo(tradePlan.skilledManDays, 2)} man-days × ₹${tradePlan.rate} + ${roundTo(tradePlan.helperDays, 2)} helper-days × ₹${config.helperRate}`;
    labourCost += tradePlan.cost;
    skilledManDays += tradePlan.skilledManDays;
    helperDays += tradePlan.helperDays;
  }

  /* most workers on site on any one day */
  let peakWorkers = 0;
  for (const key of stageOrder) {
    const stage = stages[key];
    if (!stage.days) continue;
    let workers = 0;
    for (const otherKey of stageOrder) {
      const other = stages[otherKey];
      if (other.days && other.startDay <= stage.startDay + 1e-9 && other.endDay > stage.startDay + 1e-9) {
        for (const entry of Object.values(other.trades)) if (entry.days) workers += entry.crew + entry.helpers;
      }
    }
    peakWorkers = Math.max(peakWorkers, workers);
  }

  const warnings: string[] = [];
  for (const key of stageOrder) {
    for (const [tradeKey, entry] of Object.entries(stages[key].trades)) {
      if (entry.crew > entry.usefulCrew && entry.hours > 0) {
        const trade = tradesByKey.get(tradeKey);
        warnings.push(`${trade?.name ?? tradeKey}: ${entry.crew} in "${stages[key].name}" but only about ${entry.usefulCrew} can work at once (${entry.roomNames.length} room${entry.roomNames.length > 1 ? "s" : ""} × ${trade?.maxPerRoom}).`);
      }
    }
  }

  return {
    config,
    settings,
    lines,
    stages,
    stageOrder,
    trades,
    workingDays,
    labourCost,
    skilledManDays,
    helperDays,
    peakWorkers,
    warnings,
    hoursPerDay,
    moduleLabour: moduleLabourOf(rooms, lines, config, settings, hoursPerDay),
    sizeComparison: compareSizeMethods(rooms, config),
  };
};

/* ------------------------------------------------------------------ */
/* Step 7: labour per modular unit                                     */
/* ------------------------------------------------------------------ */

/**
 * Labour of one modular unit = its own lines (the unit, its handles, its accessories) × the trade day rate and
 * the helper rate. Room setting-out and the carpentry buffer day are project-level and are not added to modules.
 */
const moduleLabourOf = (
  rooms: ReadonlyArray<LabourInputRoom>,
  lines: LabourWorkLine[],
  config: LabourEngineConfig,
  settings: LabourPlanSettings,
  hoursPerDay: number
): Record<string, ModuleLabour> => {
  const rateByTrade = new Map(config.trades.map((trade) => [trade.key, toNumber(trade.dayRate)]));
  const helperRate = toNumber(config.helperRate);
  const result: Record<string, ModuleLabour> = {};
  for (const room of rooms) {
    for (const unit of room.furniture ?? []) {
      const key = furnitureKey(unit);
      if (!key) continue;
      result[key] = {
        itemKey: key,
        roomName: room.name || "Room",
        code: unit.code ?? "",
        furnitureType: unit.furnitureType ?? "",
        route: routeForFurniture(unit, config, settings),
        skilledHours: 0,
        helperHours: 0,
        skilledCost: 0,
        helperCost: 0,
        totalCost: 0,
        formula: "",
      };
    }
  }
  for (const line of lines) {
    const entry = line.itemKey ? result[line.itemKey] : undefined;
    if (!entry) continue;
    entry.skilledHours += line.hours;
    entry.helperHours += line.helperHours;
    entry.skilledCost += (line.hours / hoursPerDay) * (rateByTrade.get(line.norm.trade) ?? 0);
    entry.helperCost += (line.helperHours / hoursPerDay) * helperRate;
  }
  for (const entry of Object.values(result)) {
    entry.skilledCost = roundTo(entry.skilledCost, 2);
    entry.helperCost = roundTo(entry.helperCost, 2);
    entry.totalCost = roundTo(entry.skilledCost + entry.helperCost, 2);
    entry.formula = `${roundTo(entry.skilledHours, 2)} h ÷ ${hoursPerDay} × day rate + ${roundTo(entry.helperHours, 2)} helper h ÷ ${hoursPerDay} × ₹${helperRate} = ₹${entry.totalCost}`;
  }
  return result;
};

/* ------------------------------------------------------------------ */
/* Size methods side by side, for the method record                    */
/* ------------------------------------------------------------------ */

export const compareSizeMethods = (rooms: ReadonlyArray<LabourInputRoom>, config: LabourEngineConfig): SizeComparison => {
  const method = config.carpentrySizeMethod || "rft";
  const normsByKey = new Map(config.norms.map((norm) => [norm.key, norm]));
  const rows = new Map<string, SizeComparisonRow>();
  const totals = { fixedHours: 0, methodAHours: 0, methodBHours: 0, unitCount: 0 };
  for (const room of rooms) {
    for (const unit of room.furniture ?? []) {
      const norm = normsByKey.get(`carp.${unit.furnitureType}`);
      if (!norm?.sized) continue;
      const hours = sizedHours(norm, toNumber(unit.width), method);
      const row = rows.get(norm.label) ?? { label: norm.label, count: 0, widths: [], fixedHours: 0, methodAHours: 0, methodBHours: 0 };
      row.count += 1;
      row.widths.push(toNumber(unit.width));
      row.fixedHours += hours.fixedHours;
      row.methodAHours += hours.methodAHours;
      row.methodBHours += hours.methodBHours;
      rows.set(norm.label, row);
      totals.fixedHours += hours.fixedHours;
      totals.methodAHours += hours.methodAHours;
      totals.methodBHours += hours.methodBHours;
      totals.unitCount += 1;
    }
  }
  const usedHours = method === "rft" ? totals.methodAHours : method === "fixed" ? totals.fixedHours : totals.methodBHours;
  return { rows: [...rows.values()], totals, method, methodName: SIZE_METHOD_NAMES[method], usedHours };
};

/* ------------------------------------------------------------------ */
/* Helpers for screens                                                 */
/* ------------------------------------------------------------------ */

/** Adds one worker at a time to the slowest trade until the target days are met or nothing can grow. */
export const suggestCrews = (rooms: ReadonlyArray<LabourInputRoom>, options: PlanOptions, targetDays: number): { isMet: boolean; plan: LabourPlan } => {
  const settings: LabourPlanSettings = { ...DEFAULT_LABOUR_PLAN_SETTINGS, ...(options.settings ?? {}), crewOverrides: { ...(options.settings?.crewOverrides ?? {}) } };
  for (let attempt = 0; attempt < 150; attempt += 1) {
    const plan = planLabour(rooms, { config: options.config, settings });
    if (plan.workingDays <= targetDays) return { isMet: true, plan };
    let best: { tradeKey: string; gain: number; crew: number } | null = null;
    for (const key of plan.stageOrder) {
      const stage = plan.stages[key];
      for (const [tradeKey, entry] of Object.entries(stage.trades)) {
        if (!entry.hours || entry.days < stage.workDays - 1e-9 || entry.crew >= entry.usefulCrew) continue;
        const newDays = Math.ceil((entry.hours / plan.hoursPerDay / (entry.crew + 1)) * 2 - 1e-9) / 2;
        const gain = entry.days - newDays;
        if (!best || gain > best.gain) best = { tradeKey, gain, crew: entry.crew };
      }
    }
    if (!best || best.gain <= 0) return { isMet: false, plan };
    settings.crewOverrides[best.tradeKey] = best.crew + 1;
  }
  return { isMet: false, plan: planLabour(rooms, { config: options.config, settings }) };
};

/** Finish date from a start date and working days, skipping Sundays when the settings say so. */
export const addWorkingDays = (startDate: Date, workingDays: number, isSundayOff: boolean): Date => {
  const date = new Date(startDate);
  let daysLeft = Math.ceil(workingDays - 1e-9);
  while (daysLeft > 0) {
    date.setDate(date.getDate() + 1);
    if (isSundayOff && date.getDay() === 0) continue;
    daysLeft -= 1;
  }
  return date;
};
