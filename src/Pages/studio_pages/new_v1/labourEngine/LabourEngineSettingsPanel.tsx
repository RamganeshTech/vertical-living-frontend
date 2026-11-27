

  // LabourEngineSettingsPanel.tsx
  /**
   * Labour Engine settings: the logic, carpentry size method and build route, trade day rates and crews, output
   * norms, rules, stages and the change history. Saving here changes labour on every quote straight away; no code
   * change is needed. Owner, CTO and staff can edit (answer G2).
   */
  import { useMemo, useState } from "react";
  import { History, Loader2, RotateCcw, Save, X } from "lucide-react";
  import useGetRole from "../../../../Hooks/useGetRole";
  import { formatIndianRupees } from "../utils/studioFormatters";
  import { useLabourEngineConfig, useLabourEngineHistory, useSaveLabourEngineSettings } from "./labourEngineApi";
  import { planLabourSafely } from "./useLabourPlan";
  import { DEFAULT_LABOUR_ENGINE_CONFIG } from "./labourEngineDefaults";
  import { sizedHours } from "./labourEngineCore";
  import type { CarpentrySizeMethod, FurnitureBuildRoute, LabourEngineConfig, LabourInputRoom, LabourNorm, LabourPlan, LabourTrade } from "./labourEngineTypes";
  import type { FactoryFabricationConfig } from "./labourEngineTypes";

  /** Installation norms: "carp.<furniture type>" with a label "…: install" (not accessories, handles, site-made, panelling). */
  const isInstallationNorm = (norm: LabourNorm) =>
    norm.key.startsWith("carp.") && !norm.key.startsWith("carp.accessory.") && / install$/i.test(norm.label.replace(/:/, " ").trim()) ;

  import { Button } from "../../../../components/ui/Button";
  import { toast } from "../../../../utils/toast";

  // type SettingsTab = "logic" | "carpentry" | "trades" | "norms" | "rules" | "stages" | "test" | "history";
  type SettingsTab = "logic" | "carpentry" | "fabrication" | "installation" | "trades" | "norms" | "rules" | "stages" | "test" | "history";
  const TABS: { tab: SettingsTab; label: string }[] = [
    { tab: "logic", label: "Logic and formulas" },
    { tab: "carpentry", label: "Carpentry" },
    { tab: "fabrication", label: "Factory fabrication" },
    { tab: "installation", label: "Installation" },
    { tab: "trades", label: "Trades and day rates" },
    { tab: "norms", label: "Output norms" },
    { tab: "rules", label: "Design → work rules" },
    { tab: "stages", label: "Work sequence" },
    { tab: "test", label: "Test on this design" },
    { tab: "history", label: "Changes" },
  ];
  const EDITOR_ROLES = ["owner", "cto", "staff"];
  const roundOne = (value: number) => Math.round(value * 10) / 10;
  const cellInput = "w-20 rounded border border-slate-300 px-1.5 py-0.5 text-right text-xs focus:outline-none focus:ring-2 focus:ring-blue-500";

  const NumberCell = ({ value, onChange, isDisabled, step = 0.01 }: { value: number | undefined; onChange: (next: number) => void; isDisabled: boolean; step?: number }) => (
    <input type="number" step={step} min={0} disabled={isDisabled} className={cellInput} value={value ?? 0} onChange={(changeEvent) => onChange(Number(changeEvent.target.value) || 0)} />
  );

  const LOGIC_LINES: [string, string][] = [
    ["1 · Read the 3D design", "every wall layer, ceiling, floor, skirting, door, point, light, decor item, modular unit, room"],
    ["2 · Match rules", "item.field matches pattern → work norm; quantity = the item's quantity field (tab \"Design → work rules\")"],
    ["3 · Hours", "Hours = quantity × norm hours × (1 + site factor %);  Helper hours = Hours × helper ratio"],
    ["4 · Days per trade", "Days = round up to ½ day ( max( Hours ÷ hours per day ÷ crew , busiest room hours ÷ hours per day ÷ crew in one room ) )"],
    ["5 · Stages", "Stage days = slowest trade + wait days;  a stage starts when the stages it waits for end;  project days = latest end"],
    ["6 · Cost", "Trade cost = man-days × day rate + helper-days × helper rate"],
    ["7 · Module labour", "Each unit's own hours ÷ hours per day × day rate (+ helpers) → added into that module's price"],
    ["Carpentry size", "Method A: width in rft × hours per rft.  Method B: first 600 mm hours + each extra 300 mm × step hours"],
    ["Build route", "Made at site: front area (W × H sq ft) × site-made hours.  Factory: fitting hours only"],
    ["Factory fabrication", "Factory units: (carcass + back panel sheets from the cut list) × 32 sqft × edge banding ₹/sqft (tab \"Factory fabrication\"); carpenter labour = installation only (tab \"Installation\")"],
  ];

  const TEST_RESULT_ROWS: [string, (plan: LabourPlan) => string][] = [
    ["Working days", (plan) => String(roundOne(plan.workingDays))],
    ["Skilled man-days", (plan) => String(roundOne(plan.skilledManDays))],
    ["Labour cost, all trades", (plan) => formatIndianRupees(plan.labourCost)],
    ["Labour inside module prices", (plan) => formatIndianRupees(Object.values(plan.moduleLabour).reduce((sum, module) => sum + module.totalCost, 0))],
  ];

  export const LabourEngineSettingsPanel = ({ organizationId, rooms, onClose }: { organizationId: string; rooms: ReadonlyArray<LabourInputRoom>; onClose: () => void }) => {
    const { role } = useGetRole();
    const canEdit = EDITOR_ROLES.includes(String(role ?? "").toLowerCase());
    const active = useLabourEngineConfig(organizationId);
    const saveMutation = useSaveLabourEngineSettings(organizationId);
    const [tab, setTab] = useState<SettingsTab>("logic");
    const [draftConfig, setDraftConfig] = useState<LabourEngineConfig>(() => structuredClone(active.config));
    const [summary, setSummary] = useState("");
    const [normTradeFilter, setNormTradeFilter] = useState("all");
    const [message, setMessage] = useState("");
    const history = useLabourEngineHistory(organizationId, tab === "history");
    // const isChanged = useMemo(() => JSON.stringify(draftConfig) !== JSON.stringify(active.config), [draftConfig, active.config]);

    const isChanged = useMemo(
      () =>
        active.isUsingDefaults ||
        JSON.stringify(draftConfig) !== JSON.stringify(active.config),
      [draftConfig, active.config, active.isUsingDefaults]
    );

    const patchConfig = (patch: Partial<LabourEngineConfig>) => setDraftConfig((current) => ({ ...current, ...patch }));
    const patchTrade = (tradeKey: string, patch: Partial<LabourTrade>) =>
      setDraftConfig((current) => ({ ...current, trades: current.trades.map((trade) => (trade.key === tradeKey ? { ...trade, ...patch } : trade)) }));
    const patchNorm = (normKey: string, patch: Partial<LabourNorm>) =>
      setDraftConfig((current) => ({ ...current, norms: current.norms.map((norm) => (norm.key === normKey ? { ...norm, ...patch } : norm)) }));
    // Factory fabrication rates; settings saved before this existed start from the first settings.
    const fabrication: FactoryFabricationConfig = draftConfig.factoryFabrication ?? DEFAULT_LABOUR_ENGINE_CONFIG.factoryFabrication!;
    const patchFabrication = (patch: Partial<FactoryFabricationConfig>) =>
      setDraftConfig((current) => ({ ...current, factoryFabrication: { ...(current.factoryFabrication ?? DEFAULT_LABOUR_ENGINE_CONFIG.factoryFabrication!), ...patch } }));
    const installationNorms = draftConfig.norms.filter(isInstallationNorm);

    const save = async () => {
      try {
        setMessage("");
        // await saveMutation.mutateAsync(
        //   { baseVersion: active.savedVersion, summary: summary.trim() || "Edited", config: draftConfig },
        //   {
        //     onSuccess: (saved) => {
        //       if (saved.config) setDraftConfig(structuredClone(saved.config));
        //       setSummary("");
        //       setMessage(`Saved as version ${saved.version}. Every quote now uses it.`);
        //     },
        //     onError: (saveError) => setMessage(saveError.validationErrors.length > 0 ? saveError.validationErrors.join(" · ") : saveError.message),
        //   }
        // );


        const saved = await saveMutation.mutateAsync({
          baseVersion: active.savedVersion,
          summary: summary.trim() || "Edited",
          config: draftConfig,
        });

        if (saved.config) {
          setDraftConfig(structuredClone(saved.config));
        }

        setSummary("");
        setMessage(`Saved as version ${saved.version}. Every quote now uses it.`);


        toast({ title: "Success", description: "saved successfully" })

      }
      catch (error: any) {
        toast({ title: "Error", description: error.message, variant: "destructive" })
      }

    };

    const livePlan = useMemo(() => planLabourSafely(rooms, active.config, undefined), [rooms, active.config]);
    const draftPlan = useMemo(() => (tab === "test" ? planLabourSafely(rooms, draftConfig, undefined) : null), [tab, rooms, draftConfig]);
    const sizedNorms = draftConfig.norms.filter((norm) => norm.sized);
    const visibleNorms = draftConfig.norms.filter((norm) => normTradeFilter === "all" || norm.trade === normTradeFilter);

    return (
      <div className="overflow-y-auto bg-brand-surface p-4 text-slate-900" role="dialog" aria-label="Labour Engine settings">
        <div className="mx-auto max-w-full space-y-3">
          {/* <header className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 border-t-4 border-t-blue-700 p-3">
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-bold uppercase tracking-wider text-blue-700">Vertical Living Studios · module</p>
              <h2 className="text-lg font-black">Labour Engine</h2>
              <p className="text-[11px] text-slate-500">{active.isUsingDefaults ? "First settings (nothing saved on the server yet)" : `Live settings v${active.savedVersion}`} · one set for the whole firm</p>
            </div>
            {canEdit && (
              <>
                <input value={summary} onChange={(changeEvent) => setSummary(changeEvent.target.value)} placeholder="What did you change?" className="w-56 rounded-lg border border-slate-300 px-2 py-1.5 text-xs" />
                <button type="button" disabled={!isChanged || saveMutation.isPending}
                  //////////////////CHANGES STARTED //////////////////////////
                  title={(!isChanged || saveMutation.isPending) ? !isChanged ? "No changes to save" : "Please wait: saving" : undefined}
                  /////////////////////////CHGNES ENDED/////////////////////////
                  onClick={save} className="inline-flex items-center gap-1 rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-800 disabled:opacity-40">
                  {saveMutation.isPending ? <Loader2 size={13} className="animate-spin" aria-hidden="true" /> : <Save size={13} aria-hidden="true" />} Save for all quotes
                </button>
                <button type="button" disabled={!isChanged}
                  //////////////////CHANGES STARTED //////////////////////////
                  title={(!isChanged) ? "No changes to discard" : undefined}
                  /////////////////////////CHGNES ENDED/////////////////////////
                  onClick={() => setDraftConfig(structuredClone(active.config))} className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700 disabled:opacity-40">Discard</button>
                <button type="button" onClick={() => setDraftConfig({ ...structuredClone(DEFAULT_LABOUR_ENGINE_CONFIG), version: active.config.version })} className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700" title="Loads the first settings into the editor; nothing changes until you save">
                  <RotateCcw size={13} aria-hidden="true" /> First settings
                </button>
              </>
            )}
            <button type="button" onClick={onClose} className="inline-flex items-center gap-1 rounded-lg border border-blue-200 px-3 py-1.5 text-xs font-bold text-blue-700"><X size={13} aria-hidden="true" /> Close</button>
          </header> */}

          <header className="flex flex-wrap items-center gap-3  bg-brand-surface p-2 border-b border-ash-dark">
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Vertical Living Studios · module</p>
              <h2 className="text-2xl font-bold text-slate-900">Labour Engine</h2>
              {/* <p className="text-[11px] text-slate-500">{active.isUsingDefaults ? "First settings (nothing saved on the server yet)" : `Live settings v${active.savedVersion}`} · one set for the whole firm</p> */}
            </div>
            {canEdit && (
              <>
                <input value={summary} onChange={(changeEvent) => setSummary(changeEvent.target.value)} placeholder="What did you change?" className="w-56 rounded-lg border border-slate-300 px-2 py-2 text-sm" />
                <Button variant="dark" size="md" isLoading={saveMutation.isPending} disabled={!isChanged} onClick={save}
                  title={!isChanged ? "No changes made. Make changes to the settings before saving." : "Save Labour Engine settings"}

                >
                  <Save size={13} className="mr-1.5" aria-hidden="true" /> Save
                </Button>
                <Button variant="outline" size="md" disabled={!isChanged}
                  //////////////////CHANGES STARTED //////////////////////////
                  title={(!isChanged) ? "No changes to discard" : undefined}
                  /////////////////////////CHGNES ENDED/////////////////////////
                  onClick={() => setDraftConfig(structuredClone(active.config))}>
                  Discard
                </Button>
                <Button variant="white" size="md" onClick={() => setDraftConfig({ ...structuredClone(DEFAULT_LABOUR_ENGINE_CONFIG), version: active.config.version })} title="Loads the first settings into the editor; nothing changes until you save">
                  <RotateCcw size={13} className="mr-1.5" aria-hidden="true" /> First settings
                </Button>
              </>
            )}
            <Button variant="outline" size="md" onClick={onClose}>
              <X size={13} className="mr-1.5" aria-hidden="true" /> Close
            </Button>
          </header>
          {message && <p className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs text-blue-900">{message}</p>}
          {active.problem && <p className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900">{active.problem}</p>}

          <nav className="flex flex-wrap gap-1" aria-label="Labour Engine sections">
            {TABS.map(({ tab: tabName, label }) => (
              <button key={tabName} type="button" onClick={() => setTab(tabName)} aria-pressed={tab === tabName} className={`rounded-lg px-3 py-1.5 text-xs font-bold ${tab === tabName ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"}`}>{label}</button>
            ))}
          </nav>

          <div className="rounded-xl border border-slate-200 p-3 text-xs">
            {tab === "logic" && (
              <div className="grid gap-4 lg:grid-cols-2">
                <div>
                  <h3 className="mb-2 font-black uppercase">How the engine works</h3>
                  <dl className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-[11.5px] leading-relaxed">
                    {LOGIC_LINES.map(([step, formula]) => <div key={step}><dt className="text-slate-500">{step}</dt><dd>{formula}</dd></div>)}
                  </dl>
                </div>
                <div>
                  <h3 className="mb-2 font-black uppercase">General settings</h3>
                  <table className="w-full">
                    <tbody>
                      {([["hoursPerDay", "Productive hours per worker-day", 1], ["helperRate", "Helper day rate ₹", 50], ["setupDays", "Site setup and protection (days)", 0.5], ["epoxyCureDays", "Epoxy curing before traffic (days)", 1], ["carpentryBufferManDays", "Carpentry buffer (man-days per project)", 0.5]] as const).map(([field, label, step]) => (
                        <tr key={field} className="border-t border-slate-100"><td className="py-1.5">{label}</td><td className="py-1.5 text-right"><NumberCell value={draftConfig[field]} step={step} isDisabled={!canEdit} onChange={(next) => patchConfig({ [field]: next } as Partial<LabourEngineConfig>)} /></td></tr>
                      ))}
                      <tr className="border-t border-slate-100"><td className="py-1.5">Sundays off</td><td className="py-1.5 text-right">
                        <select disabled={!canEdit} value={draftConfig.sundayOff ? "yes" : "no"} onChange={(changeEvent) => patchConfig({ sundayOff: changeEvent.target.value === "yes" })} className="rounded border border-slate-300 px-1.5 py-0.5"><option value="yes">Yes</option><option value="no">No</option></select>
                      </td></tr>
                    </tbody>
                  </table>
                  <p className="mt-2 text-[11px] text-slate-500">Day rates for all trades except carpentry are placeholders between ₹700 and ₹1,300 until the CRM labour module has them.</p>
                </div>
              </div>
            )}

            {tab === "carpentry" && (
              <div className="space-y-3">
                <div className="flex flex-wrap gap-4">
                  <label className="block"><span className="mb-0.5 block font-bold uppercase text-slate-500">Size method for per-unit types</span>
                    <select disabled={!canEdit} value={draftConfig.carpentrySizeMethod} onChange={(changeEvent) => patchConfig({ carpentrySizeMethod: changeEvent.target.value as CarpentrySizeMethod })} className="rounded border border-slate-300 px-2 py-1">
                      <option value="rft">Method A: per running ft of width</option>
                      <option value="stepped">Method B: first 600 mm + each extra 300 mm</option>
                      <option value="fixed">Fixed hours per unit (size ignored)</option>
                    </select>
                  </label>
                  <label className="block"><span className="mb-0.5 block font-bold uppercase text-slate-500">Units are built by default</span>
                    <select disabled={!canEdit} value={draftConfig.defaultFurnitureRoute} onChange={(changeEvent) => patchConfig({ defaultFurnitureRoute: changeEvent.target.value as FurnitureBuildRoute })} className="rounded border border-slate-300 px-2 py-1">
                      <option value="site">Made by carpenters at site</option>
                      <option value="factory">In the factory, fitted at site</option>
                    </select>
                  </label>
                  <label className="block"><span className="mb-0.5 block font-bold uppercase text-slate-500">Always fitted (never site-made)</span>
                    <input disabled={!canEdit} value={draftConfig.alwaysFittedTypes.join(", ")} onChange={(changeEvent) => patchConfig({ alwaysFittedTypes: changeEvent.target.value.split(",").map((type) => type.trim()).filter(Boolean) })} className="w-72 rounded border border-slate-300 px-2 py-1" />
                  </label>
                </div>
                <h3 className="font-black uppercase">Size-based units: both methods</h3>
                <table className="w-full">
                  <thead><tr className="text-left text-[10px] uppercase text-slate-500"><th className="py-1">Unit</th><th className="py-1 text-right">B: first 600 mm h</th><th className="py-1 text-right">B: + per 300 mm h</th><th className="py-1 text-right">A: h per rft</th><th className="py-1 text-right">600 mm A / B</th><th className="py-1 text-right">900 mm A / B</th><th className="py-1 text-right">1200 mm A / B</th></tr></thead>
                  <tbody>
                    {sizedNorms.map((norm) => (
                      <tr key={norm.key} className="border-t border-slate-100">
                        <td className="py-1">{norm.label}</td>
                        <td className="py-1 text-right"><NumberCell value={norm.hours} isDisabled={!canEdit} onChange={(next) => patchNorm(norm.key, { hours: next })} /></td>
                        <td className="py-1 text-right"><NumberCell value={norm.stepHours} isDisabled={!canEdit} onChange={(next) => patchNorm(norm.key, { stepHours: next })} /></td>
                        <td className="py-1 text-right"><NumberCell value={norm.rftHours} step={0.001} isDisabled={!canEdit} onChange={(next) => patchNorm(norm.key, { rftHours: next })} /></td>
                        {[600, 900, 1200].map((width) => {
                          const hours = sizedHours(norm, width, draftConfig.carpentrySizeMethod);
                          return <td key={width} className="py-1 text-right tabular-nums">{Math.round(hours.methodAHours * 100) / 100} / {Math.round(hours.methodBHours * 100) / 100}</td>;
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
                <h3 className="font-black uppercase">All carpentry norms</h3>
                <p className="text-[11px] text-slate-500">Edit them in "Output norms" with the trade filter set to Carpenters. "Unit made at site" decides site-made labour: hours per sq ft of front.</p>
              </div>
            )}

            {tab === "fabrication" && (
              <div className="space-y-3">
                <h3 className="font-black uppercase">Factory fabrication (edge banding)</h3>
                <p className="text-[11px] text-slate-500">For units built in the factory: fabrication = (carcass + back panel sheets from the cut list) × {fabrication.sheetAreaSquareFeet} sqft × the selected edge banding rate. Laminate is not counted. It is added to each unit's price (with margin) and saved on the furniture.</p>
                <table className="w-full max-w-xl">
                  <thead><tr className="text-left text-[10px] uppercase text-slate-500"><th className="py-1">Use</th><th className="py-1">Edge banding</th><th className="py-1 text-right">₹ per sqft</th><th className="py-1 text-right">One sheet ({fabrication.sheetAreaSquareFeet} sqft)</th></tr></thead>
                  <tbody>
                    {fabrication.edgeBandingOptions.map((option) => (
                      <tr key={option.key} className="border-t border-slate-100">
                        <td className="py-1.5"><input type="radio" name="edgeBanding" disabled={!canEdit} checked={fabrication.selectedEdgeBanding === option.key} onChange={() => patchFabrication({ selectedEdgeBanding: option.key })} aria-label={`Use ${option.label}`} /></td>
                        <td className="py-1.5">{option.label}{fabrication.selectedEdgeBanding === option.key && <span className="ml-1 rounded bg-blue-100 px-1 text-[10px] font-bold text-blue-800">default</span>}</td>
                        <td className="py-1.5 text-right"><NumberCell value={option.ratePerSquareFoot} step={1} isDisabled={!canEdit} onChange={(next) => patchFabrication({ edgeBandingOptions: fabrication.edgeBandingOptions.map((candidate) => (candidate.key === option.key ? { ...candidate, ratePerSquareFoot: next } : candidate)) })} /></td>
                        <td className="py-1.5 text-right tabular-nums">{formatIndianRupees(option.ratePerSquareFoot * fabrication.sheetAreaSquareFeet)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <label className="inline-flex items-center gap-2"><span className="font-bold uppercase text-slate-500">Sheet area (sqft)</span>
                  <NumberCell value={fabrication.sheetAreaSquareFeet} step={1} isDisabled={!canEdit} onChange={(next) => patchFabrication({ sheetAreaSquareFeet: next > 0 ? next : 32 })} />
                </label>
                <div className="flex gap-4">
                  {(["carcass", "backPanel"] as const).map((board) => (
                    <label key={board} className="inline-flex items-center gap-1">
                      <input type="checkbox" disabled={!canEdit} checked={fabrication.countedBoards.includes(board)} onChange={() => patchFabrication({ countedBoards: fabrication.countedBoards.includes(board) ? fabrication.countedBoards.filter((candidate) => candidate !== board) : [...fabrication.countedBoards, board] })} />
                      Count {board === "carcass" ? "carcass" : "back panel"} sheets
                    </label>
                  ))}
                </div>
                <p className="text-[11px] text-slate-500">Example: a wardrobe with 3 carcass + 1 back panel sheets at {formatIndianRupees(fabrication.edgeBandingOptions.find((option) => option.key === fabrication.selectedEdgeBanding)?.ratePerSquareFoot ?? 0)}/sqft = 4 × {fabrication.sheetAreaSquareFeet} = {4 * fabrication.sheetAreaSquareFeet} sqft × rate = {formatIndianRupees(4 * fabrication.sheetAreaSquareFeet * (fabrication.edgeBandingOptions.find((option) => option.key === fabrication.selectedEdgeBanding)?.ratePerSquareFoot ?? 0))}.</p>
              </div>
            )}

            {tab === "installation" && (
              <div className="space-y-2">
                <h3 className="font-black uppercase">Installation time per furniture type</h3>
                <p className="text-[11px] text-slate-500">Carpenter labour of a factory-built unit is installation only: these hours × the carpenter day rate ÷ hours per day (+ helpers). Values marked "Guessing" are placeholders; change them to your site timings. Size-based units also use the Carpentry tab.</p>
                <table className="w-full">
                  <thead><tr className="text-left text-[10px] uppercase text-slate-500"><th className="py-1">Furniture</th><th className="py-1">Per</th><th className="py-1 text-right">Install hours</th><th className="py-1 text-right">Helper ratio</th><th className="py-1">Confidence</th></tr></thead>
                  <tbody>
                    {installationNorms.map((norm) => (
                      <tr key={norm.key} className="border-t border-slate-100">
                        <td className="py-1">{norm.label.replace(/: install$/i, "")}<span className="block font-mono text-[10px] text-slate-500">{norm.key}</span></td>
                        <td className="py-1">{norm.unit === "sqft front" ? "sqft of front (W × H)" : norm.unit === "unit" ? (norm.sized ? "unit (first 600 mm)" : "unit") : norm.unit}</td>
                        <td className="py-1 text-right"><NumberCell value={norm.hours} step={0.01} isDisabled={!canEdit} onChange={(next) => patchNorm(norm.key, { hours: next, confidence: "Set by the firm" })} /></td>
                        <td className="py-1 text-right"><NumberCell value={norm.helperRatio} step={0.05} isDisabled={!canEdit} onChange={(next) => patchNorm(norm.key, { helperRatio: next })} /></td>
                        <td className={`py-1 text-[11px] font-bold ${norm.confidence === "Guessing" ? "text-orange-700" : "text-slate-600"}`}>{norm.confidence === "Guessing" ? "Guessing (placeholder)" : norm.confidence}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {tab === "trades" && (
              <table className="w-full">
                <thead><tr className="text-left text-[10px] uppercase text-slate-500">
                  <th className="py-1">Trade</th>
                  <th className="py-1 text-right">Day rate ₹</th>
                  <th className="py-1 text-right">Default crew</th>
                  <th className="py-1 text-right">Max in one room</th>
                  <th className="py-1 text-right pr-2 ">Rate from</th></tr></thead>
                <tbody>
                  {draftConfig.trades.map((trade) => (
                    <tr key={trade.key} className="border-t border-slate-100">
                      <td className="py-1.5"><span className="mr-1 inline-block h-2 w-2 rounded-full" style={{ background: trade.colour }} />{trade.name}</td>
                      <td className="py-1.5 text-right"><NumberCell value={trade.dayRate} step={50} isDisabled={!canEdit} onChange={(next) => patchTrade(trade.key, { dayRate: next })} /></td>
                      <td className="py-1.5 text-right"><NumberCell value={trade.crew} step={1} isDisabled={!canEdit} onChange={(next) => patchTrade(trade.key, { crew: Math.max(1, Math.round(next)) })} /></td>
                      <td className="py-1.5 text-right"><NumberCell value={trade.maxPerRoom} step={1} isDisabled={!canEdit} onChange={(next) => patchTrade(trade.key, { maxPerRoom: Math.max(1, Math.round(next)) })} /></td>
                      <td className="py-1.5 text-right pr-2 text-slate-500">{trade.rateSource}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {tab === "norms" && (
              <div className="space-y-2">
                <label className="inline-flex items-center gap-2"><span className="font-bold uppercase text-slate-500">Trade</span>
                  <select value={normTradeFilter} onChange={(changeEvent) => setNormTradeFilter(changeEvent.target.value)} className="rounded border border-slate-300 px-2 py-1">
                    <option value="all">All trades ({draftConfig.norms.length})</option>
                    {draftConfig.trades.map((trade) => <option key={trade.key} value={trade.key}>{trade.name}</option>)}
                  </select>
                </label>
                <table className="w-full">
                  <thead><tr className="text-left text-[10px] uppercase text-slate-500"><th className="py-1">Work</th><th className="py-1">Unit</th><th className="py-1 text-right">Hours per unit</th><th className="py-1 text-right">Helper ratio</th><th className="py-1">Basis</th><th className="py-1">Confidence</th></tr></thead>
                  <tbody>
                    {visibleNorms.map((norm) => (
                      <tr key={norm.key} className="border-t border-slate-100 align-top">
                        <td className="py-1">{norm.label}<span className="block font-mono text-[10px] text-slate-500">{norm.key}</span></td>
                        <td className="py-1">{norm.unit}</td>
                        <td className="py-1 text-right"><NumberCell value={norm.hours} step={0.001} isDisabled={!canEdit} onChange={(next) => patchNorm(norm.key, { hours: next })} /></td>
                        <td className="py-1 text-right"><NumberCell value={norm.helperRatio} step={0.05} isDisabled={!canEdit} onChange={(next) => patchNorm(norm.key, { helperRatio: next })} /></td>
                        <td className="py-1 text-[11px] text-slate-600">{norm.basis}</td>
                        <td className={`py-1 text-[11px] font-bold ${norm.confidence === "Guessing" ? "text-orange-700" : norm.confidence === "Likely" ? "text-blue-700" : "text-slate-600"}`}>{norm.confidence}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {tab === "rules" && (
              <div>
                <p className="mb-2 text-[11px] text-slate-500">Each rule turns a thing in the design into work. Shown read-only here; ask Prabhu sir or Disha to add or change a rule.</p>
                <table className="w-full">
                  <thead><tr className="text-left text-[10px] uppercase text-slate-500"><th className="py-1">#</th><th className="py-1">From the design</th><th className="py-1">Matches</th><th className="py-1">Work norm</th><th className="py-1">Quantity</th><th className="py-1">Note</th></tr></thead>
                  <tbody>
                    {draftConfig.rules.map((rule, index) => (
                      <tr key={`${rule.source}-${rule.field}-${index}`} className="border-t border-slate-100 align-top">
                        <td className="py-1">{index + 1}</td>
                        <td className="py-1 font-mono">{rule.source}.{rule.field}{rule.when ? <span className="block text-slate-500">and {rule.when.field} ~ {rule.when.match}</span> : null}</td>
                        <td className="py-1 font-mono">{rule.match}</td>
                        <td className="py-1 font-mono">{rule.norm}{rule.fallback ? " (only if nothing else matched)" : ""}</td>
                        <td className="py-1 font-mono">{rule.qty}</td>
                        <td className="py-1 text-[11px] text-slate-600">{rule.note}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {tab === "stages" && (
              <table className="w-full">
                <thead><tr className="text-left text-[10px] uppercase text-slate-500"><th className="py-1">Stage</th><th className="py-1">Waits for</th><th className="py-1 text-right">Extra wait days</th><th className="py-1">Why</th></tr></thead>
                <tbody>
                  {draftConfig.stages.map((stage) => (
                    <tr key={stage.key} className="border-t border-slate-100">
                      <td className="py-1.5">{stage.name}</td>
                      <td className="py-1.5 text-slate-600">{stage.after.map((key) => draftConfig.stages.find((candidate) => candidate.key === key)?.name ?? key).join(", ") || "site handover"}</td>
                      <td className="py-1.5 text-right"><NumberCell value={stage.waitDays} step={0.5} isDisabled={!canEdit} onChange={(next) => setDraftConfig((current) => ({ ...current, stages: current.stages.map((candidate) => (candidate.key === stage.key ? { ...candidate, waitDays: next } : candidate)) }))} /></td>
                      <td className="py-1.5 text-slate-600">{stage.waitNote}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {tab === "test" && (
              <div className="space-y-2">
                <p className="text-[11px] text-slate-500">The design open now, with the live settings and with your unsaved edits.</p>
                <table className="w-full max-w-xl">
                  <thead><tr className="text-left text-[10px] uppercase text-slate-500"><th className="py-1">Result</th><th className="py-1 text-right">Live settings</th><th className="py-1 text-right">Your edits</th></tr></thead>
                  <tbody>
                    {TEST_RESULT_ROWS.map(([label, read]) => (
                      <tr key={label} className="border-t border-slate-100">
                        <td className="py-1.5">{label}</td>
                        <td className="py-1.5 text-right tabular-nums">{livePlan.plan ? read(livePlan.plan) : livePlan.error}</td>
                        <td className="py-1.5 text-right font-bold tabular-nums">{draftPlan?.plan ? read(draftPlan.plan) : draftPlan?.error}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {tab === "history" && (
              <div>
                <h3 className="mb-2 inline-flex items-center gap-1 font-black uppercase"><History size={14} aria-hidden="true" /> Changes, newest first</h3>
                {history.isLoading && <Loader2 size={16} className="animate-spin" aria-label="Loading" />}
                {history.isError && <p className="text-amber-800">{history.error.message}</p>}
                {history.data && history.data.length === 0 && <p className="text-slate-500">No changes saved yet.</p>}
                <table className="w-full max-w-3xl">
                  <tbody>
                    {history.data?.map((entry) => (
                      <tr key={entry.version} className="border-t border-slate-100">
                        <td className="py-1.5 font-bold">v{entry.version}</td>
                        <td className="py-1.5 text-slate-500">{new Date(entry.changedAt).toLocaleString("en-IN")}</td>
                        <td className="py-1.5">{entry.changedByRole || "—"}</td>
                        <td className="py-1.5">{entry.summary}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };