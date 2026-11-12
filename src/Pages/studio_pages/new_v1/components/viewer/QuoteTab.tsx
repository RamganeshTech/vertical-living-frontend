import { useRef, useState } from "react";
import { AlertTriangle, ChevronDown, ChevronRight, Lock, LockOpen, Loader2 } from "lucide-react";
import { PRICE_UNIT_LABELS, RATE_DEFINITION_BY_KEY } from "../../catalog/rateCatalog";
import type { StudioEditor } from "../../hooks/useStudioEditor";
import { QUOTE_CATEGORY_LABELS, roundCurrency } from "../../pricing/studioPricing";
import type { QuoteCategory, QuoteLine, RateOrigin, RoomQuote } from "../../pricing/studioPricing";
import type { StudioDocument } from "../../types/studioApi.types";
import type { AdditionalCharge, PricingSettings } from "../../types/studio.types";
import { formatIndianRupees, formatShortDate } from "../../utils/studioFormatters";
import { cardClassName } from "../../studioVariant/components/VariantMaterialPanel";
import { Button } from "../../../../../components/ui/Button";

export const ORIGIN_BADGES: Record<RateOrigin, { label: string; className: string }> = {
  material: { label: "Brand", className: "bg-fuchsia-100 text-fuchsia-800" },
  studio: { label: "Studio", className: "bg-blue-100 text-blue-800" },
  rateConfiguration: { label: "Rate config", className: "bg-emerald-100 text-emerald-800" },
  sample: { label: "Sample", className: "bg-amber-100 text-amber-900" },
  locked: { label: "Locked", className: "bg-slate-200 text-slate-800" },
  missing: { label: "No rate", className: "bg-red-100 text-red-800" },
};

const CATEGORY_ORDER: QuoteCategory[] = ["furniture", "walls", "floor", "ceiling", "openings", "lighting", "electrical", "decor"];
const formatQuantity = (quantity: number) => quantity.toLocaleString("en-IN", { maximumFractionDigits: 2 });

const PERCENTAGE_FIELDS: { settingName: keyof PricingSettings; label: string; hint: string }[] = [
  // { settingName: "labourPercentage", label: "Labour %", hint: "On modular material cost" },
  // { settingName: "installationPercentage", label: "Installation %", hint: "On modular material cost" },
  { settingName: "marginPercentage", label: "Margin %", hint: "On material cost" },
  { settingName: "gstPercentage", label: "GST %", hint: "On the subtotal" },
];

const LineRow = ({ line }: { line: QuoteLine }) => {
  const badge = ORIGIN_BADGES[line.origin];
  return (
    <li className={`rounded-md px-2 py-1.5 ${line.isIncluded ? "bg-white" : "bg-slate-50 opacity-60"}`}>
      <div className="flex items-start justify-between gap-2 text-xs">
        <span className="min-w-0 font-medium text-text-main">{line.label}</span>
        <span className="shrink-0 font-semibold tabular-nums text-text-strong">{line.isIncluded ? formatIndianRupees(line.amount) : "Not in quote"}</span>
      </div>
      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-text-muted">
        <span className="tabular-nums">
          {formatQuantity(line.quantity)} {PRICE_UNIT_LABELS[line.unit]} × {formatIndianRupees(line.unitPrice)}
        </span>
        {line.rateKey && <span className={`rounded px-1 py-px text-[10px] font-bold ${badge.className}`}>{badge.label}</span>}
      </div>
      {line.working && <p className="mt-0.5 text-[10.5px] leading-snug text-text-soft">{line.working}</p>}
    </li>
  );
};

const RoomSection = ({ roomQuote }: { roomQuote: RoomQuote }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [openCategory, setOpenCategory] = useState<QuoteCategory | null>(null);
  const categories = CATEGORY_ORDER.filter((category) => roomQuote.lines.some((line) => line.category === category));
  return (
    <section className="overflow-hidden rounded-xl border border-ash-light bg-white">
      <button type="button" onClick={() => setIsOpen(!isOpen)} className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left" aria-expanded={isOpen}>
        <span className="flex items-center gap-1.5 text-sm font-bold text-text-strong">
          {isOpen ? <ChevronDown size={15} aria-hidden="true" /> : <ChevronRight size={15} aria-hidden="true" />}
          {roomQuote.roomName}
        </span>
        <span className="text-sm font-bold tabular-nums text-text-strong">{formatIndianRupees(roomQuote.subtotal)}</span>
      </button>
      {isOpen && (
        <div className="space-y-1 border-t border-ash-light bg-slate-50/60 px-2 py-2">
          {categories.length === 0 && <p className="px-1 text-xs text-text-soft">Nothing priced in this room yet.</p>}
          {categories.map((category) => {
            const categoryLines = roomQuote.lines.filter((line) => line.category === category);
            const isCategoryOpen = openCategory === category;
            return (
              <div key={category}>
                <button type="button" onClick={() => setOpenCategory(isCategoryOpen ? null : category)} className="flex w-full items-center justify-between rounded-md px-1.5 py-1 text-left text-xs hover:bg-white" aria-expanded={isCategoryOpen}>
                  <span className="flex items-center gap-1 font-semibold text-text-main">
                    {isCategoryOpen ? <ChevronDown size={13} aria-hidden="true" /> : <ChevronRight size={13} aria-hidden="true" />}
                    {QUOTE_CATEGORY_LABELS[category]} <span className="font-normal text-text-soft">({categoryLines.length})</span>
                  </span>
                  <span className="tabular-nums text-text-main">{formatIndianRupees(roomQuote.totals[category])}</span>
                </button>
                {isCategoryOpen && (
                  <>
                    <ul className="mt-1 space-y-1">{categoryLines.map((line) => <LineRow key={line.lineKey} line={line} />)}</ul>
                    {category === "furniture" && roomQuote.furnitureMaterialCost > 0 && (
                      <dl className="mt-1 grid grid-cols-[1fr_auto] gap-x-3 rounded-md bg-white px-2 py-1.5 text-[11px]">
                        <dt className="text-text-muted">Material</dt><dd className="text-right tabular-nums">{formatIndianRupees(roomQuote.furnitureMaterialCost)}</dd>
                        <dt className="text-text-muted">Labour</dt><dd className="text-right tabular-nums">{formatIndianRupees(roomQuote.furnitureLabourCost)}</dd>
                        {/* <dt className="text-text-muted">Installation</dt><dd className="text-right tabular-nums">{formatIndianRupees(roomQuote.furnitureInstallationCost)}</dd> */}
                        <dt className="text-text-muted">Margin</dt><dd className="text-right tabular-nums">{formatIndianRupees(roomQuote.furnitureMarginAmount)}</dd>
                        <dt className="font-semibold">Modular total</dt><dd className="text-right font-semibold tabular-nums">{formatIndianRupees(roomQuote.totals.furniture)}</dd>
                      </dl>
                    )}
                  </>
                )}
              </div>
            );
          })}

        </div>
      )}
    </section>
  );
};



interface ChargeRow { id: string; workName: string; amount: string }

let chargeRowCounter = 0;
const newChargeRow = (): ChargeRow => ({ id: `charge-${chargeRowCounter++}`, workName: "", amount: "" });
const isRowEmpty = (row: ChargeRow) => row.workName.trim() === "" && row.amount.trim() === "";
const isRowComplete = (row: ChargeRow) => row.workName.trim() !== "" && row.amount.trim() !== "";

const toRows = (charges: AdditionalCharge[]): ChargeRow[] => {
  const rows = charges.map((charge) => ({ id: newChargeRow().id, workName: charge.workName ?? "", amount: charge.amount !== undefined ? String(charge.amount) : "" }));
  return rows.length === 0 || !isRowEmpty(rows[rows.length - 1]) ? [...rows, newChargeRow()] : rows;
};

const AdditionalChargesSection = ({ charges, onChange }: { charges: AdditionalCharge[]; onChange: (next: AdditionalCharge[]) => void }) => {
  const [rows, setRows] = useState<ChargeRow[]>(() => toRows(charges));
  const skipNextSyncRef = useRef(false);
  const lastChargesRef = useRef(charges);

  if (lastChargesRef.current !== charges) {
    lastChargesRef.current = charges;
    if (skipNextSyncRef.current) {
      skipNextSyncRef.current = false; // this change came from our own commit; rows are already correct
    } else {
      setRows(toRows(charges)); // an external change (initial load, discard) — resync
    }
  }

  const commit = (nextRows: ChargeRow[]) => {
    const trimmed = [...nextRows];
    while (trimmed.length > 1 && isRowEmpty(trimmed[trimmed.length - 1]) && isRowEmpty(trimmed[trimmed.length - 2])) {
      trimmed.pop();
    }
    if (trimmed.length === 0 || !isRowEmpty(trimmed[trimmed.length - 1])) {
      trimmed.push(newChargeRow());
    }
    setRows(trimmed);
    skipNextSyncRef.current = true; // the parent's `charges` prop is about to change because of this call — ignore that echo
    // onChange(
    //   trimmed
    //     .filter((row) => !isRowEmpty(row))
    //     .map((row) => ({ workName: row.workName.trim(), amount: row.amount.trim() === "" ? undefined : Math.round(Number(row.amount)) }))
    // );

    onChange(
      trimmed
        .filter(isRowComplete)
        .map((row) => ({ workName: row.workName.trim(), amount: Math.round(Number(row.amount)) }))
    );
  };

  const updateRow = (id: string, patch: Partial<ChargeRow>) => commit(rows.map((row) => (row.id === id ? { ...row, ...patch } : row)));
  const removeRow = (id: string) => commit(rows.filter((row) => row.id !== id));

  return (
    <section className={cardClassName}>
      <h3 className="text-sm font-bold text-text-strong">Additional charges</h3>
      <div className="flex flex-col gap-2">
        {rows.map((row) => (
          <div key={row.id} className="flex items-center gap-2">
            <input
              value={row.workName}
              onChange={(changeEvent) => updateRow(row.id, { workName: changeEvent.target.value })}
              placeholder="Work name"
              className="flex-1 rounded-md border border-gray-300 px-2 py-1.5 text-sm outline-none focus:ring-2 focus:ring-action-primary"
            />
            <input
              value={row.amount}
              onChange={(changeEvent) => updateRow(row.id, { amount: changeEvent.target.value.replace(/[^\d]/g, "") })}
              placeholder="Amount"
              inputMode="numeric"
              className="w-26 rounded-md border border-gray-300 px-2 py-1.5 text-sm outline-none focus:ring-2 focus:ring-action-primary"
            />
            {!isRowEmpty(row) && (
              <Button variant="danger" size="sm" type="button" onClick={() => removeRow(row.id)} 
              className="!px-2"
              // className="shrink-0 text-xs font-semibold text-action-danger hover:underline"
              >
                {/* <i className="fas fa-trash-bin"></i> */}
                    <i className="fas fa-trash" aria-hidden="true"></i>


              </Button>
            )}
          </div>
        ))}
      </div>
      <button type="button" onClick={() => commit([...rows, newChargeRow()])} className="self-end text-xs font-semibold text-action-primary hover:underline">
        + Add
      </button>
    </section>
  );
};

/** Quote tab: live prices of the draft, room by room and line by line, with the percentages and the price lock. */
export const QuoteTab = ({ studio, editor,  additionalCharges
  , onChangeAdditionalCharges

}: { studio: StudioDocument; editor: StudioEditor,
 additionalCharges: AdditionalCharge[];
    onChangeAdditionalCharges: (next: AdditionalCharge[]) => void; 

 }) => {
  const quote = editor.quote;
  const draft = editor.draft;
  if (!quote || !draft) return null;
  const isLocked = draft.priceLock.isLocked;


  const labourRooms = (editor.pricing?.rooms ?? draft.rooms).map((room) => ({
    roomKey: room.clientKey,
    roomName: room.name,
    amount: roundCurrency(room.furniture.reduce((sum, item) => sum + item.labourCost, 0)),
  })).filter((row) => row.amount > 0);
  const labourTotal = roundCurrency(labourRooms.reduce((sum, row) => sum + row.amount, 0));

  return (
    <div className="space-y-2.5">
      <section className={`rounded-xl border p-3 ${isLocked ? "border-slate-300 bg-slate-100" : "border-emerald-200 bg-emerald-50"}`}>
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-sm font-bold text-text-strong">
              {isLocked ? <Lock size={15} aria-hidden="true" /> : <LockOpen size={15} aria-hidden="true" />} {isLocked ? "Prices locked" : "Prices follow today's rates"}
            </p>
            <p className="text-[11px] text-text-muted">{isLocked ? `Since ${draft.priceLock.lockedAt ? formatShortDate(draft.priceLock.lockedAt) : "—"}. Saved lines keep their price; new items and changed products take today's rate.` : "Lock when the client accepts, so later rate changes do not alter this quote."}</p>
          </div>
          <button type="button" disabled={editor.isChangingPriceLock || !editor.canManagePrices} onClick={() => editor.setPriceLock(!isLocked)} className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-white ${isLocked ? "bg-slate-700 hover:bg-slate-800" : "bg-emerald-600 hover:bg-emerald-700"}`} title="Owner and CTO only">
            {editor.isChangingPriceLock && <Loader2 size={13} className="animate-spin" aria-hidden="true" />}
            {editor.canManagePrices ? (isLocked ? "Unlock" : "Lock prices") : isLocked ? "Locked" : "Owner / CTO locks"}
          </button>
        </div>
      </section>

      {editor.canSave && <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">Live figures for your unsaved design. The saved total is {formatIndianRupees(studio.totals.grandTotal)}; save to store these.</p>}
      {quote.sampleRateKeys.length > 0 && (
        <p className="flex items-start gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-950">
          <AlertTriangle size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>{quote.sampleRateKeys.length} rates in this quote are <b>sample rates</b> (placeholders, not your prices): {quote.sampleRateKeys.slice(0, 4).map((rateKey) => RATE_DEFINITION_BY_KEY.get(rateKey)?.label ?? rateKey).join(", ")}{quote.sampleRateKeys.length > 4 ? "…" : ""}. Set them in the Rates tab or connect the Rate Configuration.</span>
        </p>
      )}

      {quote.rooms.map((roomQuote) => <RoomSection key={roomQuote.roomKey} roomQuote={roomQuote} />)}

      {/* {quote.labourRows.length > 0 && (
        <section className="rounded-xl border border-ash-light bg-white p-3">
          <p className="mb-1.5 flex justify-between text-sm font-bold text-text-strong">
            <span>Labour</span>
            <span className="tabular-nums">{formatIndianRupees(quote.labourTotal)}</span>
          </p>
          <ul className="space-y-1">
            {quote.labourRows.map((row, index) => (
              <li key={row._id ?? index} className="flex justify-between text-xs text-text-main">
                <span>{row.categoryName || "No category chosen"} · {formatQuantity(row.totalSquareFeet)} sq ft × {formatIndianRupees(row.ratePerSquareFoot)}</span>
                <span className="tabular-nums">{formatIndianRupees(row.totalCost)}</span>
              </li>
            ))}
          </ul>

          <div className="mt-2 border-t border-ash-light pt-2">
            <p className="mb-1 text-[10px] font-bold uppercase tracking-wide text-text-soft">Room-wise</p>
            <ul className="space-y-1">
              {quote.labourRooms.map((line) => (
                <li key={line.roomKey} className="flex justify-between gap-2 text-xs text-text-main">
                  <span>{line.roomName} · {formatQuantity(line.squareFeet)} sq ft</span>
                  <span className="tabular-nums">{formatIndianRupees(line.amount)}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )} */}

            {labourTotal > 0 && (
        <section className="rounded-xl border border-ash-light bg-white p-3">
          <p className="mb-1.5 flex justify-between text-sm font-bold text-text-strong">
            <span>Labour</span>
            <span className="tabular-nums">{formatIndianRupees(labourTotal)}</span>
          </p>
          <ul className="space-y-1">
            {labourRooms.map((line) => (
              <li key={line.roomKey} className="flex justify-between gap-2 text-xs text-text-main">
                <span>{line.roomName}</span>
                <span className="tabular-nums">{formatIndianRupees(line.amount)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="rounded-xl border border-orange-200 bg-orange-50/50 p-3">
        <p className="mb-1 text-[10px] font-bold uppercase tracking-wide text-orange-800">Project adjustment</p>
        <div className="flex items-end gap-2">
          <label className="block w-28">
            <span className="mb-0.5 block text-[11px] font-semibold text-text-muted">Raise or lower %</span>
            <input
              type="number"
              step={0.5}
              min={editor.adjustmentLimits.minimumPercentage}
              max={editor.adjustmentLimits.maximumPercentage}
              disabled={isLocked}
              key={`adjustment-${draft.pricingSettings.projectAdjustmentPercentage}`}
              defaultValue={draft.pricingSettings.projectAdjustmentPercentage}
              onBlur={(focusEvent) => editor.setPricingSetting("projectAdjustmentPercentage", Number(focusEvent.currentTarget.value))}
              className="w-full rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-sm tabular-nums disabled:bg-slate-100"
              aria-label="Project adjustment percentage"
            />
          </label>
          <p className="pb-1 text-[11px] text-text-muted">
            {quote.adjustmentAmount === 0 ? "No adjustment." : `${quote.adjustmentAmount > 0 ? "+" : ""}${formatIndianRupees(quote.adjustmentAmount)} on ${formatIndianRupees(quote.subtotal)}, before GST.`} {editor.canManagePrices ? "" : `Staff range: ${editor.adjustmentLimits.minimumPercentage}% to +${editor.adjustmentLimits.maximumPercentage}%.`}
          </p>
        </div>
      </section>

      <AdditionalChargesSection charges={additionalCharges} onChange={onChangeAdditionalCharges} />


      <section className="rounded-xl border border-ash-light bg-white p-3">
        <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wide text-text-soft">Percentages {editor.canManagePrices ? "" : "(set by the owner or CTO)"}</p>
        <div className="grid grid-cols-2 gap-2">
          {PERCENTAGE_FIELDS.map(({ settingName, label, hint }) => (
            <label key={settingName} className="block" title={hint}>
              <span className="mb-0.5 block text-[11px] font-semibold text-text-muted">{label}</span>
              <input
                type="number"
                min={0}
                max={settingName === "gstPercentage" ? 100 : 500}
                step={0.5}
                disabled={isLocked || !editor.canManagePrices}
                key={`${settingName}-${draft.pricingSettings[settingName]}`}
                defaultValue={draft.pricingSettings[settingName]}
                onBlur={(focusEvent) => editor.setPricingSetting(settingName, Number(focusEvent.currentTarget.value))}
                className="w-full rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-sm tabular-nums disabled:bg-slate-100"
                aria-label={label}
              />
            </label>
          ))}
        </div>
      </section>

      <section className="rounded-xl bg-gradient-to-br from-slate-950 to-indigo-950 p-3 text-sm text-white">
        {/* {quote.labourTotal > 0 && <div className="flex justify-between"><span className="text-white/70">Includes labour</span><span className="tabular-nums">{formatIndianRupees(quote.labourTotal)}</span></div>} */}
                {labourTotal > 0 && <div className="flex justify-between"><span className="text-white/70">Includes labour</span><span className="tabular-nums">{formatIndianRupees(labourTotal)}</span></div>}
        <div className="flex justify-between"><span className="text-white/70">Subtotal</span><span className="tabular-nums">{formatIndianRupees(quote.subtotal)}</span></div>
        {quote.adjustmentAmount !== 0 && <div className="flex justify-between"><span className="text-white/70">Project adjustment {draft.pricingSettings.projectAdjustmentPercentage}%</span><span className="tabular-nums">{formatIndianRupees(quote.adjustmentAmount)}</span></div>}
        <div className="flex justify-between"><span className="text-white/70">GST {draft.pricingSettings.gstPercentage}%</span><span className="tabular-nums">{formatIndianRupees(quote.gstAmount)}</span></div>
        <div className="mt-1 flex justify-between border-t border-white/20 pt-1 text-base font-extrabold"><span>Total</span><span className="tabular-nums text-orange-400">{formatIndianRupees(quote.grandTotal)}</span></div>
      </section>
    </div>
  );
};
