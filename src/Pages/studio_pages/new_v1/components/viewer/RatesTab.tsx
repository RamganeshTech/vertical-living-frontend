import { useMemo, useState } from "react";
import { FileSpreadsheet, Lock, RotateCcw, Search } from "lucide-react";
import { PRICE_UNIT_LABELS, RATE_DEFINITIONS, RATE_GROUPS } from "../../catalog/rateCatalog";
import type { RateDefinition } from "../../catalog/rateCatalog";
import type { StudioEditor } from "../../hooks/useStudioEditor";
import { createRateResolver } from "../../pricing/studioPricing";
import { formatIndianRupees, formatShortDate } from "../../utils/studioFormatters";
import { PriceListImportDialog } from "./PriceListImportDialog";
import { ORIGIN_BADGES } from "./QuoteTab";

/**
 * Rates tab: every rate the quote uses, where it comes from (studio, Rate Configuration, sample), and a box to set
 * the studio's own rate. A Rate Configuration item can be attached to any rate. Vendor price lists are read here too.
 */
export const RatesTab = ({ editor }: { editor: StudioEditor }) => {
  const [searchText, setSearchText] = useState("");
  const [showsAll, setShowsAll] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const draft = editor.draft;
  const quote = editor.quote;
  const resolveRate = useMemo(() => createRateResolver(draft?.studioRates ?? [], editor.rateConfigurationItems), [draft?.studioRates, editor.rateConfigurationItems]);
  const usage = useMemo(() => {
    const byKey = new Map<string, { lineCount: number; amount: number }>();
    for (const line of quote?.rooms.flatMap((roomQuote) => roomQuote.lines) ?? []) {
      if (!line.rateKey || !line.isIncluded) continue;
      const entry = byKey.get(line.rateKey) ?? { lineCount: 0, amount: 0 };
      byKey.set(line.rateKey, { lineCount: entry.lineCount + 1, amount: entry.amount + line.amount });
    }
    return byKey;
  }, [quote]);
  if (!draft) return null;
  // Staff see the rates but cannot change them; the owner and CTO set them (as with your labour and material modules).
  const isLocked = draft.priceLock.isLocked || !editor.canManagePrices;
  const query = searchText.trim().toLowerCase();
  const visible = (definition: RateDefinition) => (showsAll || usage.has(definition.rateKey) || draft.studioRates.some((studioRate) => studioRate.rateKey === definition.rateKey)) && (!query || definition.label.toLowerCase().includes(query) || definition.rateKey.toLowerCase().includes(query));
  const items = editor.rateConfigurationItems;

  return (
    <div className="space-y-2.5">
      {isLocked && (
        <p className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-100 px-3 py-2 text-xs text-slate-800">
          <Lock size={14} aria-hidden="true" /> {editor.canManagePrices ? "Prices are locked. Unlock them in the Quote tab to change rates." : "Rates are set by the owner or CTO. Use the project adjustment in the Quote tab to raise or lower this quote."}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <label className="relative min-w-0 flex-1">
          <Search size={14} className="absolute left-2 top-1/2 -translate-y-1/2 text-text-soft" aria-hidden="true" />
          <input value={searchText} onChange={(changeEvent) => setSearchText(changeEvent.target.value)} placeholder="Search rates" className="w-full rounded-lg border border-gray-300 py-1.5 pl-7 pr-2 text-sm" aria-label="Search rates" />
        </label>
        <button type="button" disabled={isLocked}
          //////////////////CHANGES STARTED //////////////////////////
          title={(isLocked) ? "Prices are locked: unlock them in the Quote tab to change rates" : undefined}
          /////////////////////////CHGNES ENDED/////////////////////////
          onClick={() => setIsImportOpen(true)} className="inline-flex items-center gap-1 rounded-lg bg-gradient-to-r from-emerald-600 to-teal-600 px-2.5 py-1.5 text-xs font-semibold text-white shadow-sm disabled:opacity-50">
          <FileSpreadsheet size={14} aria-hidden="true" /> Read a price list
        </button>
      </div>
      <label className="flex items-center gap-2 text-xs text-text-muted">
        <input type="checkbox" checked={showsAll} onChange={(changeEvent) => setShowsAll(changeEvent.target.checked)} /> Show every rate, not only the ones in this quote
      </label>
      {items.length === 0 && <p className="rounded-lg bg-amber-50 px-3 py-2 text-[11px] text-amber-900">The Rate Configuration is not connected yet (integration/rateConfiguration.ts), so rates without a studio rate use the sample rates.</p>}

      {RATE_GROUPS.map((group) => {
        const definitions = RATE_DEFINITIONS.filter((definition) => definition.group === group && visible(definition));
        if (definitions.length === 0) return null;
        return (
          <section key={group} className="rounded-xl border border-ash-light bg-white p-2.5">
            <h3 className="mb-1.5 text-[10px] font-bold uppercase tracking-wide text-text-soft">{group}</h3>
            <ul className="space-y-1.5">
              {definitions.map((definition) => {
                const resolved = resolveRate(definition.rateKey);
                const studioRate = draft.studioRates.find((candidate) => candidate.rateKey === definition.rateKey);
                const used = usage.get(definition.rateKey);
                const badge = ORIGIN_BADGES[resolved.origin];
                const matchingItems = items.filter((item) => !item.rateKey || item.rateKey === definition.rateKey);
                return (
                  <li key={definition.rateKey} className="rounded-lg border border-ash-lighter px-2 py-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-text-main">{definition.label}</p>
                        <p className="text-[10.5px] text-text-soft">
                          <span className={`mr-1 rounded px-1 py-px text-[10px] font-bold ${badge.className}`}>{badge.label}</span>
                          {resolved.rateConfigurationItemName && <span className="mr-1">{resolved.rateConfigurationItemName}</span>}
                          {used ? `${used.lineCount} line${used.lineCount > 1 ? "s" : ""} · ${formatIndianRupees(used.amount)}` : "not used"}
                        </p>
                      </div>
                      <label className="flex shrink-0 items-center gap-1">
                        <span className="text-xs text-text-muted">₹</span>
                        <input
                          type="number"
                          min={0}
                          step={1}
                          disabled={isLocked}
                          key={`${definition.rateKey}-${resolved.unitPrice}`}
                          defaultValue={resolved.unitPrice}
                          onBlur={(focusEvent) => {
                            const unitPrice = Number(focusEvent.currentTarget.value);
                            if (!Number.isFinite(unitPrice) || unitPrice < 0 || unitPrice === resolved.unitPrice) return;
                            editor.setStudioRate(definition.rateKey, { rateConfigurationItemId: null, rateConfigurationItemName: "", unitPrice, unit: definition.unit, source: "manual" });
                          }}
                          className="w-20 rounded-md border border-gray-300 px-1.5 py-1 text-right text-sm tabular-nums disabled:bg-slate-100"
                          aria-label={`Rate for ${definition.label}, rupees per ${PRICE_UNIT_LABELS[definition.unit]}`}
                        />
                        <span className="w-8 text-[11px] text-text-muted">/{PRICE_UNIT_LABELS[definition.unit]}</span>
                      </label>
                    </div>
                    {(matchingItems.length > 0 || studioRate) && !isLocked && (
                      <div className="mt-1 flex items-center gap-1.5">
                        {matchingItems.length > 0 && (
                          <select
                            value={studioRate?.rateConfigurationItemId ?? ""}
                            onChange={(changeEvent) => {
                              const item = matchingItems.find((candidate) => candidate._id === changeEvent.target.value);
                              if (item) editor.setStudioRate(definition.rateKey, { rateConfigurationItemId: item._id, rateConfigurationItemName: item.name, unitPrice: item.unitPrice, unit: definition.unit, source: "rateConfiguration" });
                            }}
                            className="min-w-0 flex-1 rounded-md border border-gray-300 px-1.5 py-1 text-[11px]"
                            aria-label={`Attach a Rate Configuration item to ${definition.label}`}
                          >
                            <option value="">Attach a Rate Configuration item…</option>
                            {matchingItems.map((item) => (
                              <option key={item._id} value={item._id}>{`${item.name}${item.brandName ? ` (${item.brandName})` : ""} · ₹${item.unitPrice}/${PRICE_UNIT_LABELS[item.unit]}${item.unit !== definition.unit ? " ⚠ unit differs" : ""}`}</option>
                            ))}
                          </select>
                        )}
                        {studioRate && (
                          <button type="button" onClick={() => editor.setStudioRate(definition.rateKey, null)} className="inline-flex shrink-0 items-center gap-1 rounded-md px-1.5 py-1 text-[11px] font-semibold text-text-muted hover:bg-ash-lighter" title="Use the Rate Configuration or sample rate again">
                            <RotateCcw size={12} aria-hidden="true" /> Reset
                          </button>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}

      {draft.priceLists.length > 0 && (
        <section className="rounded-xl border border-ash-light bg-white p-2.5">
          <h3 className="mb-1.5 text-[10px] font-bold uppercase tracking-wide text-text-soft">Price lists read</h3>
          <ul className="space-y-1 text-xs">
            {draft.priceLists.map((priceList) => (
              <li key={priceList._id} className="flex items-center justify-between gap-2">
                <a href={priceList.url} target="_blank" rel="noreferrer" className="min-w-0 truncate text-action-primary underline-offset-2 hover:underline">{priceList.originalName || "Price list"}</a>
                <span className="shrink-0 text-text-muted">{formatShortDate(priceList.uploadedAt)} · {priceList.appliedRateCount} of {priceList.rowCount} rows</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {isImportOpen && <PriceListImportDialog editor={editor} onClose={() => setIsImportOpen(false)} />}
    </div>
  );
};
