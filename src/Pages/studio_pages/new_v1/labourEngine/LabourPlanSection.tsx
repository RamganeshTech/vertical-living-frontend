// LabourPlanSection.tsx
/**
 * The full labour plan, printed with Project cost: summary, work sequence, trades, labour per module, the
 * calculation record (method used and history) and every working line. Internal only: the client quote shows
 * module prices with labour inside, never this split.
 */
import { useMemo, useState } from "react";
import { AlertTriangle, Lock, Settings2 } from "lucide-react";
import useGetRole from "../../../../Hooks/useGetRole";
import { formatIndianRupees } from "../utils/studioFormatters";
import { addWorkingDays, SIZE_METHOD_NAMES } from "./labourEngineCore";
import type { LabourCalculationRecord, LabourPlan, StudioLabourPlan } from "./labourEngineTypes";

const roundOne = (value: number) => Math.round(value * 10) / 10;
const formatDate = (date: Date) => date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
const formatDateTime = (isoText: string) => {
  const date = new Date(isoText);
  return Number.isNaN(date.getTime()) ? isoText : date.toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
};
const routeLabel = (route: string) => (route === "site" ? "Made at site" : "Factory, fitted at site");

/** Answer G3: the worker role sees days and workers, never rupees. */
export const useShowsLabourCost = (): boolean => {
  const { role } = useGetRole();
  return Boolean(role) && String(role).toLowerCase() !== "worker";
};

const CalculationRecordBox = ({ plan, savedPlan, isFrozen }: { plan: LabourPlan; savedPlan: StudioLabourPlan | null; isFrozen: boolean }) => {
  const comparison = plan.sizeComparison;
  const previous: LabourCalculationRecord | undefined = savedPlan?.history?.[0];
  const hasChanged = Boolean(previous && !isFrozen && (previous.sizeMethod !== comparison.method || previous.configVersion !== plan.config.version || previous.defaultFurnitureRoute !== plan.config.defaultFurnitureRoute));
  const difference = (hours: number) => {
    const value = roundOne(hours - comparison.usedHours);
    return `${value > 0 ? "+" : ""}${value}`;
  };
  return (
    <div className="rounded-xl border border-slate-200 border-l-4 border-l-blue-700 bg-white p-3 text-xs text-slate-800">
      <p className="font-bold">Carpentry calculation record · method used: {comparison.methodName}</p>
      <p className="text-[11px] text-slate-500">
        Labour Engine settings v{plan.config.version} · units built by default: {routeLabel(plan.config.defaultFurnitureRoute).toLowerCase()}
        {isFrozen && savedPlan?.frozenAt ? ` · frozen on ${formatDateTime(savedPlan.frozenAt)}` : ""}
      </p>
      {hasChanged && previous && (
        <p className="mt-2 rounded-md border border-amber-400 bg-amber-50 px-2 py-1.5 text-amber-900">
          <b>Changed since the last saved calculation:</b> was {previous.sizeMethodName || SIZE_METHOD_NAMES[previous.sizeMethod]} (settings v{previous.configVersion}), {roundOne(previous.workingDays)} days on {formatDateTime(previous.calculatedAt)}; now {comparison.methodName} (settings v{plan.config.version}), {roundOne(plan.workingDays)} days.
        </p>
      )}
      {comparison.totals.unitCount === 0 ? (
        <p className="mt-1 text-slate-500">No size-based units (kitchen, wall, tall units, lofts and similar) in this design, so the size method changed no hours.</p>
      ) : (
        <table className="mt-2 w-full max-w-md">
          <thead><tr className="text-left text-[10px] uppercase text-slate-500"><th className="py-1">Method</th><th className="py-1 text-right">Fitting hours</th><th className="py-1 text-right">vs used</th></tr></thead>
          <tbody>
            {([["rft", "A · per running ft", comparison.totals.methodAHours], ["stepped", "B · first 600 mm + each extra 300 mm", comparison.totals.methodBHours], ["fixed", "Fixed per unit (size ignored)", comparison.totals.fixedHours]] as const).map(([method, label, hours]) => (
              <tr key={method} className="border-t border-slate-100">
                <td className="py-1">{comparison.method === method ? "✔ " : ""}{label}</td>
                <td className="py-1 text-right tabular-nums">{roundOne(hours)}</td>
                <td className="py-1 text-right tabular-nums">{difference(hours)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {(savedPlan?.history?.length ?? 0) > 0 && (
        <details className="mt-2">
          <summary className="cursor-pointer font-semibold">History for this quote ({savedPlan?.history.length})</summary>
          <table className="mt-1 w-full max-w-xl">
            <thead><tr className="text-left text-[10px] uppercase text-slate-500"><th>When</th><th>Method</th><th className="text-right">Settings</th><th className="text-right">Days</th></tr></thead>
            <tbody>
              {savedPlan?.history.slice(0, 20).map((record) => (
                <tr key={record.calculatedAt} className="border-t border-slate-100">
                  <td className="py-0.5 text-slate-500">{formatDateTime(record.calculatedAt)}</td>
                  <td>{record.sizeMethod === "rft" ? "A · per rft" : record.sizeMethod === "fixed" ? "Fixed" : "B · 600 + 300 steps"} · {record.defaultFurnitureRoute === "site" ? "site" : "factory"}</td>
                  <td className="text-right">v{record.configVersion}</td>
                  <td className="text-right tabular-nums">{roundOne(record.workingDays)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      )}
      <p className="mt-1.5 text-[11px] text-slate-500">Rates and norms are first estimates to be checked on site. Change them in the Labour Engine settings; this record keeps what was used each time.</p>
    </div>
  );
};

export const LabourPlanSection = ({ plan, error, savedPlan, isFrozen, onOpenSettings }: {
  plan: LabourPlan | null;
  error: string | null;
  savedPlan: StudioLabourPlan | null;
  isFrozen: boolean;
  onOpenSettings?: () => void;
}) => {
  const showsCost = useShowsLabourCost();
  const [showsWorkings, setShowsWorkings] = useState(false);
  const finishDate = useMemo(() => {
    if (!plan) return null;
    const start = plan.settings.startDate ? new Date(plan.settings.startDate) : new Date();
    return addWorkingDays(start, plan.workingDays, plan.config.sundayOff);
  }, [plan]);

  if (error || !plan) {
    return (
      <section className="mx-auto mt-4 max-w-[210mm] rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
        <p className="flex items-center gap-1.5 font-bold"><AlertTriangle size={15} aria-hidden="true" /> Labour plan not available</p>
        <p className="text-xs">{error ?? "The Labour Engine has not calculated this design yet."} Labour in the prices uses the earlier sq ft formula until this is fixed.</p>
      </section>
    );
  }

  const hoursPerDay = plan.hoursPerDay;
  const dayWidth = 100 / Math.max(1, plan.workingDays);
  const modules = Object.values(plan.moduleLabour);
  const modulesTotal = modules.reduce((sum, module) => sum + module.totalCost, 0);

  return (
    <section className="drawing-sheet mx-auto mt-4 max-w-[210mm] space-y-3 rounded-xl border border-slate-200 border-t-4 border-t-blue-700 bg-white p-4 text-slate-900 print:break-before-page">
      <header className="flex flex-wrap items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-bold uppercase tracking-wider text-blue-700">Project cost · all trades · internal</p>
          <h2 className="text-base font-black">Labour plan: workers and days for this design</h2>
          <p className="text-[11px] text-slate-500">Labour Engine settings v{plan.config.version} · {hoursPerDay} h per day · helper ₹{plan.config.helperRate} per day · {plan.config.sundayOff ? "Sundays off" : "7-day week"}{plan.settings.siteFactorPercentage ? ` · site factor +${plan.settings.siteFactorPercentage}%` : ""}</p>
        </div>
        {isFrozen && <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-1 text-[11px] font-bold text-slate-700"><Lock size={12} aria-hidden="true" /> Frozen with the price lock</span>}
        {onOpenSettings && (
          <button type="button" onClick={onOpenSettings} className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-white px-2.5 py-1.5 text-xs font-bold text-blue-700 hover:bg-blue-50 print:hidden">
            <Settings2 size={14} aria-hidden="true" /> Labour Engine settings
          </button>
        )}
      </header>

      {plan.settings.excludedTrades.length > 0 && (
        <p className="text-[11px] text-amber-700">
          Excluded from this quote: {plan.settings.excludedTrades.map((key) => plan.trades[key]?.trade.name.split(" (")[0] ?? key).join(", ")}
        </p>
      )}

      <div className={`grid gap-2 ${showsCost ? "grid-cols-2 sm:grid-cols-5" : "grid-cols-2 sm:grid-cols-4"}`}>
        {[
          { label: "Working days", value: String(roundOne(plan.workingDays)), accent: "border-l-blue-700 text-blue-700" },
          { label: "Finish date", value: finishDate ? formatDate(finishDate) : "—", accent: "border-l-cyan-600 text-cyan-700" },
          { label: "Peak workers on site", value: String(plan.peakWorkers), accent: "border-l-orange-600 text-orange-700" },
          { label: "Man-days (skilled + helpers)", value: `${Math.round(plan.skilledManDays)} + ${Math.round(plan.helperDays)}`, accent: "border-l-emerald-600 text-emerald-700" },
          ...(showsCost ? [{ label: "Labour cost, all trades", value: formatIndianRupees(plan.labourCost), accent: "border-l-slate-900 text-slate-900" }] : []),
        ].map((tile) => (
          <div key={tile.label} className={`rounded-lg border border-slate-200 border-l-4 bg-white px-2.5 py-2 ${tile.accent}`}>
            <span className="block text-[10px] font-bold uppercase tracking-wide text-slate-500">{tile.label}</span>
            <b className="text-lg font-black">{tile.value}</b>
          </div>
        ))}
      </div>

      <CalculationRecordBox plan={plan} savedPlan={savedPlan} isFrozen={isFrozen} />

      <div>
        <h3 className="mb-1 text-xs font-black uppercase tracking-wide">Work sequence</h3>
        <table className="w-full text-xs">
          <thead><tr className="text-left text-[10px] uppercase text-slate-500"><th className="w-[38%] py-1">Stage and crews</th><th className="w-[8%] py-1 text-right">Days</th><th className="py-1 pl-2">Day 0 → {roundOne(plan.workingDays)}</th></tr></thead>
          <tbody>
            {plan.stageOrder.map((key) => plan.stages[key]).filter((stage) => stage.days > 0).map((stage) => {
              const crews = Object.entries(stage.trades).filter(([, entry]) => entry.days > 0);
              return (
                <tr key={stage.key} className="border-t border-slate-100 align-top">
                  <td className="py-1.5">
                    <b>{stage.name}</b>
                    {crews.map(([tradeKey, entry]) => (
                      <span key={tradeKey} className="block text-[10.5px] text-slate-500">
                        {entry.crew}{entry.helpers ? ` + ${entry.helpers} helper` : ""} {(plan.trades[tradeKey]?.trade.name ?? tradeKey).split(" (")[0].toLowerCase()}: <span className="font-mono">{entry.formula}</span>
                      </span>
                    ))}
                    {(stage.waitDays > 0 || stage.cureDays > 0) && <span className="block text-[10.5px] text-slate-500">+ wait {stage.waitDays + stage.cureDays} d{stage.waitNote ? ` (${stage.waitNote})` : ""}</span>}
                  </td>
                  <td className="py-1.5 text-right tabular-nums">{roundOne(stage.days)}</td>
                  <td className="py-1.5 pl-2">
                    <div className="relative h-3 rounded bg-slate-50">
                      <div className="absolute top-0.5 h-2 rounded bg-blue-600" style={{ left: `${stage.startDay * dayWidth}%`, width: `${Math.max(1.2, stage.days * dayWidth)}%` }} />
                    </div>
                    <span className="text-[10px] text-slate-500">day {roundOne(stage.startDay)} → {roundOne(stage.endDay)}</span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div>
        <h3 className="mb-1 text-xs font-black uppercase tracking-wide">Trades</h3>
        <table className="w-full text-xs">
          <thead><tr className="text-left text-[10px] uppercase text-slate-500"><th className="py-1">Trade</th><th className="py-1">Work from the design</th><th className="py-1 text-right">Man-days</th><th className="py-1 text-right">Crew</th><th className="py-1 text-right">Days</th>{showsCost && <th className="py-1 text-right">Cost</th>}</tr></thead>
          <tbody>
            {Object.entries(plan.trades).filter(([, trade]) => trade.skilledManDays > 0).map(([tradeKey, trade]) => (
              <tr key={tradeKey} className="border-t border-slate-100 align-top">
                <td className="py-1.5"><span className="mr-1 inline-block h-2 w-2 rounded-full" style={{ background: trade.trade.colour }} /><b>{trade.trade.name}</b>{showsCost && <span className="block text-[10.5px] text-slate-500">₹{trade.rate}/day · {trade.trade.rateSource}</span>}</td>
                <td className="py-1.5 text-[10.5px] text-slate-600">{Object.entries(trade.quantities).filter(([, quantity]) => quantity.value > 0).map(([label, quantity]) => <span key={label} className="block">{label}: <b>{roundOne(quantity.value)} {quantity.unit}</b></span>)}</td>
                <td className="py-1.5 text-right tabular-nums">{roundOne(trade.skilledManDays)}{trade.helperDays > 0.05 && <span className="block text-[10.5px] text-slate-500">+{roundOne(trade.helperDays)} helper</span>}</td>
                <td className="py-1.5 text-right tabular-nums">{trade.crew}</td>
                <td className="py-1.5 text-right tabular-nums">{roundOne(trade.days)}</td>
                {showsCost && <td className="py-1.5 text-right tabular-nums">{formatIndianRupees(trade.cost)}<span className="block font-mono text-[10px] text-slate-500">{trade.costFormula}</span></td>}
              </tr>
            ))}
            <tr className="border-t-2 border-slate-300 font-bold">
              <td className="py-1.5" colSpan={2}>Total</td>
              <td className="py-1.5 text-right tabular-nums">{roundOne(plan.skilledManDays)}<span className="block text-[10.5px] font-normal text-slate-500">+{roundOne(plan.helperDays)}</span></td>
              <td />
              <td className="py-1.5 text-right tabular-nums">{roundOne(plan.workingDays)}</td>
              {showsCost && <td className="py-1.5 text-right tabular-nums">{formatIndianRupees(plan.labourCost)}</td>}
            </tr>
          </tbody>
        </table>
        {plan.warnings.length > 0 && <ul className="mt-2 list-disc rounded-lg border border-amber-200 bg-amber-50 py-1.5 pl-6 text-[11px] text-amber-900">{plan.warnings.map((warning) => <li key={warning}>{warning}</li>)}</ul>}
      </div>

      {modules.length > 0 && (
        <div>
          <h3 className="mb-1 text-xs font-black uppercase tracking-wide">Labour inside each module price</h3>
          <table className="w-full text-xs">
            <thead><tr className="text-left text-[10px] uppercase text-slate-500"><th className="py-1">Room · unit</th><th className="py-1">Built</th><th className="py-1 text-right">Hours</th>{showsCost && <th className="py-1 text-right">Labour</th>}</tr></thead>
            <tbody>
              {modules.map((module) => (
                <tr key={module.itemKey} className="border-t border-slate-100">
                  <td className="py-1">{module.roomName} · {module.code} {module.furnitureType}</td>
                  <td className="py-1 text-slate-600">{routeLabel(module.route)}</td>
                  <td className="py-1 text-right tabular-nums">{roundOne(module.skilledHours)}{module.helperHours > 0 && <span className="text-slate-500"> + {roundOne(module.helperHours)}</span>}</td>
                  {showsCost && <td className="py-1 text-right tabular-nums">{formatIndianRupees(module.totalCost)}</td>}
                </tr>
              ))}
              {showsCost && <tr className="border-t-2 border-slate-300 font-bold"><td className="py-1" colSpan={3}>Module labour total (in the module prices)</td><td className="py-1 text-right tabular-nums">{formatIndianRupees(modulesTotal)}</td></tr>}
            </tbody>
          </table>
          <p className="mt-1 text-[11px] text-slate-500">Room setting-out and the carpentry buffer day are in the trade totals above, not in module prices. Painting, tiling, ceiling and other trades are planned here but not yet added to the client prices.</p>
        </div>
      )}

      <div className="print:hidden">
        <button type="button" onClick={() => setShowsWorkings(!showsWorkings)} className="text-xs font-bold text-blue-700 hover:underline">
          {showsWorkings ? "Hide" : "Show"} workings: every quantity, rule, norm and hour ({plan.lines.length} lines)
        </button>
        {showsWorkings && (
          <table className="mt-1 w-full text-[11px]">
            <thead><tr className="text-left text-[10px] uppercase text-slate-500"><th>Room</th><th>From the design</th><th>Work</th><th>Formula</th></tr></thead>
            <tbody>
              {plan.lines.map((line, index) => (
                <tr key={`${line.roomName}-${index}`} className="border-t border-slate-100 align-top">
                  <td className="py-0.5">{line.roomName}</td>
                  <td className="py-0.5 text-slate-600">{line.what}<span className="block font-mono text-[10px]">{line.sourceText}</span></td>
                  <td className="py-0.5">{line.norm.label}{line.part ? ` · ${line.part}` : ""}<span className="block text-[10px] text-slate-500">rule #{line.ruleIndex + 1} → norm {line.norm.key} ({line.norm.confidence})</span></td>
                  <td className="py-0.5 font-mono">{line.formula}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
};

/** Short labour summary under the BOQ (answer D6): days, man-days and crews per trade. No rupees. */
export const LabourDaysSummary = ({ plan }: { plan: LabourPlan | null }) => {
  if (!plan || plan.workingDays <= 0) return null;
  return (
    <section className="drawing-sheet mx-auto mt-4 max-w-[210mm] rounded-xl border border-slate-200 bg-white p-4 text-xs text-slate-900">
      <h3 className="mb-1 text-xs font-black uppercase tracking-wide">Labour summary · {roundOne(plan.workingDays)} working days</h3>
      <table className="w-full">
        <thead><tr className="text-left text-[10px] uppercase text-slate-500"><th className="py-1">Trade</th><th className="py-1 text-right">Crew</th><th className="py-1 text-right">Man-days</th><th className="py-1 text-right">Helper-days</th><th className="py-1 text-right">Days on site</th></tr></thead>
        <tbody>
          {Object.values(plan.trades).filter((trade) => trade.skilledManDays > 0).map((trade) => (
            <tr key={trade.trade.key} className="border-t border-slate-100">
              <td className="py-1">{trade.trade.name}</td>
              <td className="py-1 text-right tabular-nums">{trade.crew}</td>
              <td className="py-1 text-right tabular-nums">{roundOne(trade.skilledManDays)}</td>
              <td className="py-1 text-right tabular-nums">{roundOne(trade.helperDays)}</td>
              <td className="py-1 text-right tabular-nums">{roundOne(trade.days)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-1 text-[11px] text-slate-500">From the Labour Engine (settings v{plan.config.version}, {plan.sizeComparison.methodName}). Norms are first estimates until checked on site.</p>
    </section>
  );
};
