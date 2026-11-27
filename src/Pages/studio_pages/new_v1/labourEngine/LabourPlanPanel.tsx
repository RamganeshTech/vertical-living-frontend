// // LabourPlanPanel.tsx
/**
 * The labour plan in the studio's Quote tab: days, workers and cost for the design as it is now, and this
 * quote's labour choices (site factor, crews, where each unit is built). Every change recalculates at once.
 */
import { useState } from "react";
import { AlertTriangle, HardHat, Lock, Settings2 } from "lucide-react";
import type { StudioEditor } from "../hooks/useStudioEditor";
import { formatIndianRupees } from "../utils/studioFormatters";
import { furnitureKey, suggestCrews } from "./labourEngineCore";
import { LabourEngineSettingsPanel } from "./LabourEngineSettingsPanel";
import { useShowsLabourCost } from "./LabourPlanSection";
import type { FurnitureBuildRoute } from "./labourEngineTypes";

const roundOne = (value: number) => Math.round(value * 10) / 10;
const inputClass = "w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs outline-none focus:ring-2 focus:ring-blue-500";

const TRADE_DISPLAY_LABELS: Record<string, string> = {
  carpentry: "Carpentry — fittings & buffers",
};


export const LabourPlanPanel = ({ editor }: { editor: StudioEditor }) => {
  const showsCost = useShowsLabourCost();
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [crewMessage, setCrewMessage] = useState("");
  const { plan, error, settings, isFrozen, settingsProblem, isUsingDefaultSettings } = editor.labour;
  const draft = editor.draft;
  if (!draft) return null;

  const suggest = () => {
    if (!plan || !settings.targetDays) {
      setCrewMessage("Enter target days first.");
      return;
    }
    const result = suggestCrews(draft.rooms, { config: plan.config, settings }, settings.targetDays);
    editor.setLabourPlanSettings({ crewOverrides: result.plan.settings.crewOverrides });
    setCrewMessage(result.isMet ? `Done: ${roundOne(result.plan.workingDays)} days with the crews below.` : `Best possible is ${roundOne(result.plan.workingDays)} days: rooms limit how many can work at once.`);
  };

  return (
    <section className="space-y-2 rounded-xl border border-slate-200 border-t-4 border-t-blue-700 bg-white p-3 text-xs text-slate-800">
      <div className="flex items-center gap-2">
        <HardHat size={16} className="text-blue-700" aria-hidden="true" />
        <p className="flex-1 text-sm font-bold">Labour plan</p>
        <button type="button" onClick={() => setIsSettingsOpen(true)} className="inline-flex items-center gap-1 rounded-lg border border-blue-200 px-2 py-1 text-[11px] font-bold text-blue-700 hover:bg-blue-50">
          <Settings2 size={13} aria-hidden="true" /> Labour Engine
        </button>
      </div>

      {(error || settingsProblem) && (
        <p className="flex items-start gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-2 py-1.5 text-amber-900">
          <AlertTriangle size={13} className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>{error ? `${error}. Module prices use the earlier sq ft labour until this is fixed.` : settingsProblem}</span>
        </p>
      )}
      {isUsingDefaultSettings && !settingsProblem && <p className="text-[11px] text-slate-500">Using the first Labour Engine settings: nothing is saved on the server yet.</p>}
      {isFrozen && <p className="flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1.5 font-semibold text-slate-700"><Lock size={12} aria-hidden="true" /> Frozen: prices are locked or the client approved. Module labour stays as saved.</p>}

      {plan && (
        <>
          <div className="grid grid-cols-3 gap-1.5">
            <div className="rounded-lg border border-slate-200 border-l-4 border-l-blue-700 px-2 py-1.5"><span className="block text-[10px] uppercase text-slate-500">Days</span><b className="text-base text-blue-700">{roundOne(plan.workingDays)}</b></div>
            <div className="rounded-lg border border-slate-200 border-l-4 border-l-orange-600 px-2 py-1.5"><span className="block text-[10px] uppercase text-slate-500">Peak workers</span><b className="text-base text-orange-700">{plan.peakWorkers}</b></div>
            <div className="rounded-lg border border-slate-200 border-l-4 border-l-slate-900 px-2 py-1.5"><span className="block text-[10px] uppercase text-slate-500">{showsCost ? "All labour" : "Man-days"}</span><b className="text-base">{showsCost ? formatIndianRupees(plan.labourCost) : Math.round(plan.skilledManDays)}</b></div>
          </div>
          <p className="text-[11px] text-slate-500">Carpentry size method: <b>{plan.sizeComparison.methodName}</b> · settings v{plan.config.version}. Full plan, history and workings: Documents → Project cost.</p>

          <div className="grid grid-cols-3 gap-1.5">
            <label className="block"><span className="mb-0.5 block text-[10px] font-semibold uppercase text-slate-500">Site factor %</span>
              <input type="number" min={0} max={60} disabled={isFrozen} className={inputClass} value={settings.siteFactorPercentage}
                onChange={(changeEvent) => editor.setLabourPlanSettings({ siteFactorPercentage: Math.max(0, Number(changeEvent.target.value) || 0) })} title="No lift, occupied home, night work" />
            </label>
            <label className="block"><span className="mb-0.5 block text-[10px] font-semibold uppercase text-slate-500">Start date</span>
              <input type="date" disabled={isFrozen} className={inputClass} value={settings.startDate ?? ""} onChange={(changeEvent) => editor.setLabourPlanSettings({ startDate: changeEvent.target.value || null })} />
            </label>
            <label className="block"><span className="mb-0.5 block text-[10px] font-semibold uppercase text-slate-500">Target days</span>
              <input type="number" min={1} disabled={isFrozen} className={inputClass} value={settings.targetDays ?? ""} placeholder="optional" onChange={(changeEvent) => editor.setLabourPlanSettings({ targetDays: Number(changeEvent.target.value) || null })} />
            </label>
          </div>


          <details>
            <summary className="cursor-pointer font-semibold">Trades in this quote</summary>
            <ul className="mt-1 space-y-1">
              {plan.config.trades.map((trade) => {
                const isExcluded = settings.excludedTrades.includes(trade.key);
                return (
                  // <li key={trade.key} className="flex items-center justify-between gap-2">
                  //   <span className={isExcluded ? "text-slate-400 line-through" : ""}>{trade.name.split(" (")[0]}</span>

                  <li key={trade.key} className="flex items-center justify-between gap-2">
                    <span className={isExcluded ? "text-slate-400 line-through" : ""}>
                      {TRADE_DISPLAY_LABELS[trade.key] ?? trade.name.split(" (")[0]}
                    </span>
                    <label className="inline-flex items-center gap-1 text-[11px]">
                      <input
                        type="checkbox"
                        disabled={isFrozen}
                        checked={!isExcluded}
                        onChange={(changeEvent) => {
                          const next = changeEvent.target.checked
                            ? settings.excludedTrades.filter((key) => key !== trade.key)
                            : [...settings.excludedTrades, trade.key];
                          editor.setLabourPlanSettings({ excludedTrades: next });
                        }}
                      />
                      {isExcluded ? "Excluded" : "Included"}
                    </label>
                  </li>
                );
              })}
            </ul>
          </details>

          <div className="flex flex-wrap gap-1.5">
            <button type="button" disabled={isFrozen}
              title={(isFrozen) ? "Frozen: prices are locked or the client approved this quote" : undefined}
              onClick={suggest} className="rounded-lg bg-blue-700 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-blue-800 disabled:opacity-50">Suggest crews</button>
            <button type="button" disabled={isFrozen}
              title={(isFrozen) ? "Frozen: prices are locked or the client approved this quote" : undefined}
              onClick={() => { editor.setLabourPlanSettings({ crewOverrides: {} }); setCrewMessage("Crews back to the Labour Engine defaults."); }} className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-200 disabled:opacity-50">Reset crews</button>
            {crewMessage && <span className="self-center text-[11px] text-slate-600">{crewMessage}</span>}
          </div>



          <details>
            <summary className="cursor-pointer font-semibold">Crew per trade</summary>
            <ul className="mt-1 space-y-1">
              {Object.entries(plan.trades).filter(([, trade]) => trade.skilledManDays > 0).map(([tradeKey, trade]) => (
                <li key={tradeKey} className="flex items-center justify-between gap-2">
                  <span>{trade.trade.name.split(" (")[0]} · {roundOne(trade.days)} d</span>
                  <input type="number" min={1} max={20} disabled={isFrozen} aria-label={`${trade.trade.name} crew`} className="w-16 rounded border border-slate-300 px-1.5 py-0.5 text-right"
                    value={trade.crew} onChange={(changeEvent) => editor.setLabourPlanSettings({ crewOverrides: { ...settings.crewOverrides, [tradeKey]: Math.max(1, Math.min(20, Math.round(Number(changeEvent.target.value) || 1))) } })} />
                </li>
              ))}
            </ul>
          </details>

          <details>
            <summary className="cursor-pointer font-semibold">Where each unit is built ({Object.keys(plan.moduleLabour).length})</summary>
            <p className="mt-1 text-[11px] text-slate-500">Default: {plan.config.defaultFurnitureRoute === "site" ? "made at site" : "factory, fitted at site"}. A unit's labour goes into that module's price.</p>
            <ul className="mt-1 space-y-1">
              {draft.rooms.flatMap((room) => room.furniture.map((item) => {
                const key = furnitureKey(item);
                const module = plan.moduleLabour[key];
                if (!module) return null;
                const isAlwaysFitted = plan.config.alwaysFittedTypes.includes(item.furnitureType);

                /////////////////////////////CHANGES STARTED/////////////////////////////////////
                // Why the price changes with the route: factory = installation-only labour + factory fabrication;
                // made at site = full site carpentry labour, no fabrication.
                const pricedItem = editor.pricing?.rooms.find((candidate) => candidate.clientKey === room.clientKey)?.furniture.find((candidate) => candidate.clientKey === item.clientKey);
                const fabricationCost = pricedItem?.fabricationCost ?? 0;
                const routeReason = module.route === "site"
                  ? `Made at site: carpenters build the unit at site, so the labour (${formatIndianRupees(module.totalCost)}) is the full site carpentry; no factory fabrication.`
                  : `Factory: the factory cuts and edge-bands the boards${fabricationCost > 0 ? ` (factory fabrication ${formatIndianRupees(fabricationCost)} is added to the unit's price${pricedItem?.fabrication ? `: ${pricedItem.fabrication.sheets} sheets × ${pricedItem.fabrication.sheetAreaSquareFeet} sqft × ₹${pricedItem.fabrication.ratePerSquareFoot}` : ""})` : ""}; the labour (${formatIndianRupees(module.totalCost)}) is installation at site only.`;
                //////////////////////////////CHAGNES ENDED////////////////////////////////////////

                return (
                  // <li key={key} className="flex items-center justify-between gap-2">
                  <li key={key} className="flex flex-col gap-1">
                    {/* /////////////////////////////CHANGES STARTED///////////////////////////////////// */}
                    {/*
                  <li key={key} className="flex items-center justify-between gap-2">
                    <span className="min-w-0 truncate">{room.name} · {item.code} {item.furnitureType}</span>
                    {showsCost && <span className="tabular-nums text-slate-600">{formatIndianRupees(module.totalCost)}</span>}
                    <select disabled={isFrozen || isAlwaysFitted} aria-label={`Where ${item.code} is built`} className="rounded border border-slate-300 px-1 py-0.5"
                      value={settings.moduleRoutes[key] ?? ""} onChange={(changeEvent) => editor.setModuleBuildRoute(key, (changeEvent.target.value || null) as FurnitureBuildRoute | null)}>
                      <option value="">Default ({module.route === "site" ? "site" : "factory"})</option>
                      <option value="site">Made at site</option>
                      <option value="factory">Factory, fitted</option>
                    </select>
                    <span className="basis-full text-[10.5px] text-slate-500">{routeReason}</span>
                  </li>
                    */}
                    {/* Before: name, rate, select and the reason in one row (the reason pushed the layout). Now the reason is under the row. */}
                    <div className="flex items-center justify-between gap-2">
                      <span className="min-w-0 truncate">{room.name} · {item.code} {item.furnitureType}</span>
                      {showsCost && <span className="tabular-nums text-slate-600">{formatIndianRupees(module.totalCost)}</span>}
                      <select disabled={isFrozen || isAlwaysFitted} aria-label={`Where ${item.code} is built`} className="shrink-0 rounded border border-slate-300 px-1 py-0.5"
                        title={isFrozen ? "Frozen: prices are locked or the client approved this quote" : isAlwaysFitted ? "This type is always fitted at site" : undefined}
                        value={settings.moduleRoutes[key] ?? ""} onChange={(changeEvent) => editor.setModuleBuildRoute(key, (changeEvent.target.value || null) as FurnitureBuildRoute | null)}>
                        <option value="">Default ({module.route === "site" ? "site" : "factory"})</option>
                        <option value="site">Made at site</option>
                        <option value="factory">Factory, fitted</option>
                      </select>
                    </div>
                    <p className="mt-0.5 text-[10.5px] leading-snug text-slate-500">{routeReason}</p>
                    {/* //////////////////////////////CHAGNES ENDED//////////////////////////////////////// */}
                  </li>
                );
              }))}
            </ul>
          </details>
        </>
      )}

      {isSettingsOpen && <LabourEngineSettingsPanel organizationId={editor.organizationId} rooms={draft.rooms} onClose={() => setIsSettingsOpen(false)} />}
    </section>
  );
};
