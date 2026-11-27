// useLabourPlan.ts
/**
 * Runs the Labour Engine on the current design. Recalculates whenever the rooms, the settings or this quote's
 * labour settings change, so every design or dimension edit updates labour straight away.
 *
 * Kept apart from the studio on purpose: if the engine fails, the result carries the error and no plan, and the
 * studio carries on with its earlier labour calculation instead of breaking.
 */
import { useMemo } from "react";
import { furnitureKey, planLabour } from "./labourEngineCore";
import type { LabourCalculationRecord, LabourEngineConfig, LabourInputRoom, LabourPlan, LabourPlanSettings } from "./labourEngineTypes";

export interface LabourPlanResult {
  plan: LabourPlan | null;
  error: string | null;
}

/** planLabour that never throws. */
export const planLabourSafely = (rooms: ReadonlyArray<LabourInputRoom>, config: LabourEngineConfig, settings: Partial<LabourPlanSettings> | undefined): LabourPlanResult => {
  try {
    return { plan: planLabour(rooms, { config, settings }), error: null };
  } catch (error) {
    console.error("Labour Engine failed; the studio's earlier labour calculation is used", error);
    return { plan: null, error: error instanceof Error ? error.message : "The Labour Engine could not calculate this design" };
  }
};

export const useLabourPlan = (rooms: ReadonlyArray<LabourInputRoom> | null | undefined, config: LabourEngineConfig, settings: Partial<LabourPlanSettings> | undefined): LabourPlanResult =>
  useMemo(() => (rooms ? planLabourSafely(rooms, config, settings) : { plan: null, error: null }), [rooms, config, settings]);

const roundTwo = (value: number) => Math.round(value * 100) / 100;

/** What this calculation used and gave, to be saved with the studio. */
export const buildCalculationRecord = (plan: LabourPlan): LabourCalculationRecord => ({
  calculatedAt: new Date().toISOString(),
  configVersion: plan.config.version,
  sizeMethod: plan.sizeComparison.method,
  sizeMethodName: plan.sizeComparison.methodName,
  defaultFurnitureRoute: plan.config.defaultFurnitureRoute,
  workingDays: plan.workingDays,
  skilledManDays: roundTwo(plan.skilledManDays),
  helperDays: roundTwo(plan.helperDays),
  labourCost: roundTwo(plan.labourCost),
  moduleLabourCost: roundTwo(Object.values(plan.moduleLabour).reduce((sum, module) => sum + module.totalCost, 0)),
  sizedUnitCount: plan.sizeComparison.totals.unitCount,
  sizedHoursMethodA: roundTwo(plan.sizeComparison.totals.methodAHours),
  sizedHoursMethodB: roundTwo(plan.sizeComparison.totals.methodBHours),
  sizedHoursFixed: roundTwo(plan.sizeComparison.totals.fixedHours),
  costByTrade: Object.fromEntries(
    Object.entries(plan.trades).map(([key, trade]) => [
      key,
      {
        name: trade.trade.name,
        cost: roundTwo(trade.cost),
        skilledManDays: roundTwo(trade.skilledManDays),
        helperDays: roundTwo(trade.helperDays),
        days: trade.days,
      },
    ])
  ),
});

/**
 * For pricing: the labour of one modular unit from the engine, or null to let pricing use its earlier formula
 * (engine failed, or the unit is unknown to the engine).
 */
export const createModuleLabourResolver = (plan: LabourPlan | null) =>
  (item: { _id?: string; clientKey?: string }): number | null => {
    if (!plan) return null;
    const module = plan.moduleLabour[furnitureKey(item)];
    return module ? module.totalCost : null;
  };


  
/**
 * For pricing: the full labour detail of one modular unit (carpenters, days, hours, cost), saved on the
 * furniture item next to labourCost. Returns null when the engine has nothing for this unit.
 *
 *   man-days = skilled hours / productive hours per day
 *   days     = man-days / carpenters in the crew, rounded up to half a day
 *
 * The type is written out here (not imported from the studio types) so the Labour Engine stays a separate module.
 */
export interface ModuleLabourDetail {
  trade: string;
  route: string | null;
  labourCount: number;
  days: number;
  manDays: number;
  hoursPerDay: number;
  skilledHours: number;
  helperHours: number;
  skilledCost: number;
  helperCost: number;
  labourCost: number;
  method: string;
  ////////////////////////////////CHANGES STARTED/////////////////////////////////////////
  /** Carpenter day rate the Labour Engine used (rate card of the hub / Labour Engine settings). */
  dayRate: number;
  ///////////////////////////////CHANGES ENDED////////////////////////////////////////////////
}

export const createModuleLabourDetailResolver = (plan: LabourPlan | null) => {
  // The trade that does most of the hours on each unit (carpentry today; read from the plan, not hardcoded).
  const hoursByItemAndTrade = new Map<string, Map<string, number>>();
  for (const line of plan?.lines ?? []) {
    if (!line.itemKey) continue;
    const tradeHours = hoursByItemAndTrade.get(line.itemKey) ?? new Map<string, number>();
    tradeHours.set(line.norm.trade, (tradeHours.get(line.norm.trade) ?? 0) + line.hours);
    hoursByItemAndTrade.set(line.itemKey, tradeHours);
  }
  return (item: { _id?: string; clientKey?: string }): ModuleLabourDetail | null => {
    if (!plan) return null;
    const key = furnitureKey(item);
    const module = plan.moduleLabour[key];
    if (!module) return null;
    const tradeHours = [...(hoursByItemAndTrade.get(key) ?? new Map<string, number>())].sort((first, second) => second[1] - first[1]);
    const trade = tradeHours[0]?.[0] ?? "carpentry";
    const labourCount = Math.max(1, Math.round(plan.trades[trade]?.crew ?? 1));
    const hoursPerDay = Math.max(1, plan.hoursPerDay || 7);
    const manDays = module.skilledHours / hoursPerDay;
    const days = Math.ceil((manDays / labourCount) * 2 - 1e-9) / 2;
    return {
      trade,
      route: module.route ?? null,
      labourCount,
      days,
      manDays: roundTwo(manDays),
      hoursPerDay,
      skilledHours: roundTwo(module.skilledHours),
      helperHours: roundTwo(module.helperHours),
      skilledCost: roundTwo(module.skilledCost),
      helperCost: roundTwo(module.helperCost),
      labourCost: roundTwo(module.totalCost),
      ////////////////////////////////CHANGES STARTED/////////////////////////////////////////
      // The Labour Engine's day rate for this trade, saved so the internal quote never needs a hard-coded rate.
      dayRate: roundTwo(plan.trades[trade]?.rate ?? 0),
      ///////////////////////////////CHANGES ENDED////////////////////////////////////////////////
      method: `${roundTwo(module.skilledHours)} h ÷ ${hoursPerDay} h/day = ${roundTwo(manDays)} man-days ÷ ${labourCount} = ${days} days; ${module.formula}`,
    };
  };
};
