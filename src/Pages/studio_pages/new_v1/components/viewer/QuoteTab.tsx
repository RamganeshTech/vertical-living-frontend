


//  my  version (2nnd part )
import { useEffect, useRef, useState } from "react";
import { labourDetailsByRoom } from "../../pricing/labourAllocation";
import { quoteLabourBase } from "../../pricing/clientQuotation";
import type { EditorRoom } from "../../editor/editorModel";
import { FURNITURE_CATALOG } from "../../catalog/furnitureCatalog";
import { LabourPlanPanel } from "../../labourEngine/LabourPlanPanel";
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
// import { furnitureLabourCostOf } from "../../pricing/studioPricing";
import { ConvertToInternalQuoteButton } from "./ConvertToInternalQuoteButton";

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



//////////////////////////////CHANGES STARTED////////////////////////////
/**
 * A percentage box that recalculates the quote while typing (before: only on blur, when clicking outside).
 * Keeps its own text so an empty box or "12." can be typed; a blank or rejected value goes back to the saved one on blur.
 */
const LivePercentageInput = ({ value, onCommit, disabled, ariaLabel, min, max, step = 0.5 }: {
  value: number; onCommit: (next: number) => void; disabled?: boolean; ariaLabel: string; min?: number; max?: number; step?: number;
}) => {
  const [text, setText] = useState(String(value));
  useEffect(() => {
    // An outside change (load, discard, lock) — show it, unless the box already shows the same number.
    setText((current) => (current.trim() !== "" && Number(current) === value ? current : String(value)));
  }, [value]);
  return (
    <input
      type="number"
      min={min}
      max={max}
      step={step}
      disabled={disabled}
      value={text}
      onChange={(changeEvent) => {
        const nextText = changeEvent.currentTarget.value;
        setText(nextText);
        if (nextText.trim() === "") return; // wait for a number
        const nextValue = Number(nextText);
        if (Number.isFinite(nextValue) && nextValue !== value) onCommit(nextValue);
      }}
      onBlur={() => setText(String(value))}
      className="w-full rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-sm tabular-nums disabled:bg-slate-100"
      aria-label={ariaLabel}
    />
  );
};

/**
 * "Show margin" switch, just below the price lock. Off: margin % and margin amounts are hidden in the Quote tab,
 * so the client does not see them while the screen is shared. Display only — the prices do not change.
 */
const ShowMarginSwitch = ({ isShown, onToggle }: { isShown: boolean; onToggle: () => void }) => (
  <section className={`flex items-center justify-between gap-3 rounded-xl border p-3 ${isShown ? "border-indigo-300 bg-indigo-50" : "border-slate-300 bg-slate-50"}`}>
    <div className="min-w-0">
      <p className="text-sm font-bold text-text-strong">Show margin</p>
      <p className="text-[11px] text-text-muted">
        {isShown ? "On: margin % and margin amounts are visible." : "Off: margin is hidden on screen (safe for screen sharing). Prices are unchanged."}
      </p>
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={isShown}
      aria-label="Show margin"
      onClick={onToggle}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${isShown ? "bg-indigo-600" : "bg-slate-400"}`}
    >
      <span className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${isShown ? "translate-x-5" : "translate-x-0.5"}`} />
    </button>
  </section>
);
///////////////////////////////CHAGNES ENDED////////////////////////////////////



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

// const RoomSection = ({ roomQuote }: { roomQuote: RoomQuote }) => {


// //////////////////////////////CHANGES STARTED////////////////////////////
// isMarginShown: the Quote tab "Show margin" switch.
const RoomSection = ({ roomQuote, isMarginShown = true }: { roomQuote: RoomQuote; isMarginShown?: boolean }) => {
  // ///////////////////////////////CHAGNES ENDED////////////////////////////////////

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
                        {/* //////////////////////////CHAGNES STARTED////////////////////////// */}
                        {/* Factory fabrication is inside the modular total, so it is shown between material and labour. */}
                        {roomQuote.furnitureFabricationCost > 0 && (
                          <><dt className="text-text-muted">Fabrication</dt><dd className="text-right tabular-nums">{formatIndianRupees(roomQuote.furnitureFabricationCost)}</dd></>
                        )}
                        {/* /////////////////////////////CHANGES ENDED////////////////////////// */}
                        <dt className="text-text-muted">Labour (not included in the modular total)</dt><dd className="text-right tabular-nums">{formatIndianRupees(roomQuote.furnitureLabourCost)}</dd>
                        {/* <dt className="text-text-muted">Installation</dt><dd className="text-right tabular-nums">{formatIndianRupees(roomQuote.furnitureInstallationCost)}</dd> */}
                        {/* <dt className="text-text-muted">Margin</dt><dd className="text-right tabular-nums">{formatIndianRupees(roomQuote.furnitureMarginAmount)}</dd> */}

                          {/* //////////////////////////////CHANGES STARTED//////////////////////////// */}
                        {isMarginShown && (
                          <><dt className="text-text-muted">Margin <br/> (calculated from material and fabrication only)</dt><dd className="text-right tabular-nums">{formatIndianRupees(roomQuote.furnitureMarginAmount)}</dd></>
                        )}
                        {/* ///////////////////////////////CHAGNES ENDED//////////////////////////////////// */}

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



// //////////////////////////CHAGNES STARTED//////////////////////////
/**
 * "Calculate the fabrication cost" switch, just above "Boards and factory fabrication".
 * On: factory-built units get their fabrication. Off: fabrication is ₹0 in the quote and every studio document.
 */
const FabricationCostSwitch = ({ editor, isLocked }: { editor: StudioEditor; isLocked: boolean }) => {
  const isEnabled = editor.draft?.isFabricationCostEnabled !== false;
  const isDisabled = isLocked || !editor.canManagePrices;
  return (
    <section className={`flex items-center justify-between gap-3 rounded-xl border p-3 ${isEnabled ? "border-emerald-300 bg-emerald-50" : "border-slate-300 bg-slate-50"}`}>
      <div className="min-w-0">
        <p className="text-sm font-bold text-text-strong">Calculate the fabrication cost</p>
        <p className="text-[11px] text-text-muted">
          {isEnabled
            ? "On: factory fabrication (edge banding) is added to each factory-built unit."
            : "Off: factory fabrication is ₹0 in the quote, cut list, BOQ, project cost and quotation."}
          {isLocked ? " Unlock prices to change it." : !editor.canManagePrices ? " Set by the owner or CTO." : ""}
        </p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={isEnabled}
        aria-label="Calculate the fabrication cost"
        disabled={isDisabled}
        onClick={() => editor.setFabricationCostEnabled(!isEnabled)}
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${isEnabled ? "bg-emerald-600" : "bg-slate-400"}`}
      >
        <span className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${isEnabled ? "translate-x-5" : "translate-x-0.5"}`} />
      </button>
    </section>
  );
};
// /////////////////////////////CHANGES ENDED//////////////////////////



/**
 * Plywood, back panel and factory fabrication of every furniture: sheets × 32 sqft × rate = amount, a total per room
 * and the house total. Fabrication = (carcass + back panel sheets) × 32 sqft × edge banding rate (Labour Engine).
 */
// const FabricationSection = ({ rooms }: { rooms: EditorRoom[] }) => {

// const FabricationSection = ({ rooms }: { rooms: EditorRoom[] }) => {
// //////////////////////////CHAGNES STARTED//////////////////////////
// isEnabled: the Quote tab "Calculate the fabrication cost" switch. Off: every unit shows ₹0 and why.
const FabricationSection = ({ rooms, isEnabled = true }: { rooms: EditorRoom[]; isEnabled?: boolean }) => {
  // /////////////////////////////CHANGES ENDED//////////////////////////

  // const [isOpen, setIsOpen] = useState(true);
  // An accordion: closed until the user opens it.
  const [isOpen, setIsOpen] = useState(false);
  // Each room is an accordion too (closed until clicked).
  const [openRooms, setOpenRooms] = useState<Set<string>>(new Set());
  const toggleRoom = (roomKey: string) => setOpenRooms((current) => {
    const next = new Set(current);
    if (next.has(roomKey)) next.delete(roomKey); else next.add(roomKey);
    return next;
  });
  const sheetLine = (item: EditorRoom["furniture"][number], isRole: (rateKey: string) => boolean, label: string) => {
    const lines = item.priceBreakdown.filter((line) => isRole(line.rateKey) && line.sheetsRequired != null && line.quantity > 0);
    if (lines.length === 0) return null;
    const sheets = lines.reduce((total, line) => total + (line.sheetsRequired ?? 0), 0);
    const amount = roundCurrency(lines.reduce((total, line) => total + line.totalPrice, 0));
    const rate = lines[0].unitPrice;
    return `${label} ${sheets} pc × 32 sqft = ${formatQuantity(sheets * 32)} sqft × ${formatIndianRupees(rate)} = ${formatIndianRupees(amount)}`;
  };
  const roomRows = rooms
    .map((room) => {
      const units = room.furniture.filter((item) => item.priceBreakdown.some((line) => line.sheetsRequired != null));
      return { room, units, total: roundCurrency(units.reduce((total, item) => total + (item.fabricationCost ?? 0), 0)), sheets: units.reduce((total, item) => total + (item.fabrication?.sheets ?? 0), 0) };
    })
    .filter((row) => row.units.length > 0);
  if (roomRows.length === 0) return null;
  const houseTotal = roundCurrency(roomRows.reduce((total, row) => total + row.total, 0));
  const houseSheets = roomRows.reduce((total, row) => total + row.sheets, 0);
  const rates = [...new Set(roomRows.flatMap((row) => row.units.map((item) => item.fabrication?.ratePerSquareFoot).filter((rate): rate is number => rate != null)))];
  return (
    <section className="overflow-hidden rounded-xl border border-ash-light bg-white">
      <button type="button" onClick={() => setIsOpen((current) => !current)} aria-expanded={isOpen} className="flex w-full items-center justify-between gap-2 p-3 text-left">
        {/* <span className="text-sm font-bold text-text-strong">Boards and factory fabrication</span> */}
        <span className="flex items-center gap-1 text-sm font-bold text-text-strong">{isOpen ? <ChevronDown size={15} aria-hidden="true" /> : <ChevronRight size={15} aria-hidden="true" />}Boards and factory fabrication</span>
        <span className="text-sm font-bold tabular-nums text-text-strong">{formatIndianRupees(houseTotal)}</span>
      </button>
      {isOpen && (
        <div className="space-y-2 border-t border-ash-light p-3">
          {/* Before: every room's furniture shown at once. Now each room is an accordion: room and total; click to open. */}
          {/*
          {roomRows.map(({ room, units, total, sheets }) => (
            <div key={room.clientKey}>
              <p className="flex justify-between text-xs font-bold text-text-strong"><span>{room.name}</span><span className="tabular-nums">fabrication {formatIndianRupees(total)}</span></p>
              <ul className="mt-0.5 space-y-1">
                {units.map((item) => (
                  <li key={item.clientKey} className="rounded-md bg-ash-lighter/50 px-2 py-1 text-[11px] text-text-main">
                    <span className="font-semibold">{item.code} {FURNITURE_CATALOG[item.furnitureType]?.displayName ?? item.furnitureType}</span>
                    {[sheetLine(item, (rateKey) => rateKey.startsWith("carcass."), "Plywood"), sheetLine(item, (rateKey) => rateKey === "backPanel", "Back panel"), sheetLine(item, (rateKey) => rateKey.startsWith("shutter."), "Laminate")]
                      .filter(Boolean).map((text) => <span key={text} className="block text-text-muted">{text}</span>)}
                    {item.fabrication && (item.fabricationCost ?? 0) > 0
                      ? <span className="block font-semibold text-emerald-800">Fabrication: ({item.fabrication.carcassSheets} + {item.fabrication.backPanelSheets}) sheets × {item.fabrication.sheetAreaSquareFeet} sqft = {formatQuantity(item.fabrication.squareFeet)} sqft × {formatIndianRupees(item.fabrication.ratePerSquareFoot)} ({item.fabrication.edgeBandingLabel}) = {formatIndianRupees(item.fabricationCost ?? 0)}</span>
                      : <span className="block text-amber-800">No factory fabrication (made at site)</span>}
                  </li>
                ))}
              </ul>
              <p className="mt-0.5 text-right text-[11px] text-text-muted">{room.name}: {sheets} sheets · {formatQuantity(sheets * 32)} sqft · {formatIndianRupees(total)}</p>
            </div>
          ))}
          */}
          {roomRows.map(({ room, units, total, sheets }) => {
            const isRoomOpen = openRooms.has(room.clientKey);
            return (
              <div key={room.clientKey} className="rounded-lg border border-ash-light">
                <button type="button" onClick={() => toggleRoom(room.clientKey)} aria-expanded={isRoomOpen} className="flex w-full items-center justify-between gap-2 px-2 py-1.5 text-left text-xs font-bold text-text-strong">
                  <span className="flex items-center gap-1">{isRoomOpen ? <ChevronDown size={13} aria-hidden="true" /> : <ChevronRight size={13} aria-hidden="true" />}{room.name}</span>
                  <span className="tabular-nums">{sheets} sheets · {formatIndianRupees(total)}</span>
                </button>
                {isRoomOpen && (
                  <div className="border-t border-ash-light px-2 py-1.5">
                    <ul className="space-y-1">
                      {units.map((item) => (
                        <li key={item.clientKey} className="rounded-md bg-ash-lighter/50 px-2 py-1 text-[11px] text-text-main">
                          <span className="font-semibold">{item.code} {FURNITURE_CATALOG[item.furnitureType]?.displayName ?? item.furnitureType}</span>
                          {[sheetLine(item, (rateKey) => rateKey.startsWith("carcass."), "Plywood"), sheetLine(item, (rateKey) => rateKey === "backPanel", "Back panel"), sheetLine(item, (rateKey) => rateKey.startsWith("shutter."), "Laminate")]
                            .filter(Boolean).map((text) => <span key={text} className="block text-text-muted">{text}</span>)}
                          {/* {item.fabrication && (item.fabricationCost ?? 0) > 0 ? (
                            <>
                              <span className="block font-semibold text-emerald-800">Fabrication: ({item.fabrication.carcassSheets} + {item.fabrication.backPanelSheets}) sheets × {item.fabrication.sheetAreaSquareFeet} sqft = {formatQuantity(item.fabrication.squareFeet)} sqft × {formatIndianRupees(item.fabrication.ratePerSquareFoot)} ({item.fabrication.edgeBandingLabel}) = {formatIndianRupees(item.fabricationCost ?? 0)}</span>
                              <span className="block text-[10.5px] text-emerald-900">Added because this unit is built in the factory ("Where each unit is built" = Factory): the factory cuts and edge-bands the boards; the site carpenters only install it.</span>
                            </>
                          ) : (
                            <span className="block text-amber-800">No factory fabrication: this unit is made at site ("Where each unit is built" = Made at site), so the carpenters build it at site and their labour is higher instead.</span>
                          )} */}

                          {/* //////////////////////////CHAGNES STARTED////////////////////////// */}
                          {!isEnabled ? (
                            <span className="block text-slate-500">Factory fabrication: ₹0 ("Calculate the fabrication cost" is switched off for this quote).</span>
                          ) : item.fabrication && (item.fabricationCost ?? 0) > 0 ? (
                            /* /////////////////////////////CHANGES ENDED////////////////////////// */
                            <>
                              <span className="block font-semibold text-emerald-800">Fabrication: ({item.fabrication.carcassSheets} + {item.fabrication.backPanelSheets}) sheets × {item.fabrication.sheetAreaSquareFeet} sqft = {formatQuantity(item.fabrication.squareFeet)} sqft × {formatIndianRupees(item.fabrication.ratePerSquareFoot)} ({item.fabrication.edgeBandingLabel}) = {formatIndianRupees(item.fabricationCost ?? 0)}</span>
                              <span className="block text-[10.5px] text-emerald-900">Added because this unit is built in the factory ("Where each unit is built" = Factory): the factory cuts and edge-bands the boards; the site carpenters only install it.</span>
                            </>
                          ) : (
                            <span className="block text-amber-800">No factory fabrication: this unit is made at site ("Where each unit is built" = Made at site), so the carpenters build it at site and their labour is higher instead.</span>
                          )}
                        </li>
                      ))}
                    </ul>
                    <p className="mt-0.5 text-right text-[11px] text-text-muted">{room.name}: {sheets} sheets · {formatQuantity(sheets * 32)} sqft · {formatIndianRupees(total)}</p>
                  </div>
                )}
              </div>
            );
          })}
          <p className="flex justify-between border-t border-ash-light pt-1 text-xs font-extrabold text-text-strong">
            <span>House fabrication: {houseSheets} sheets × 32 sqft = {formatQuantity(houseSheets * 32)} sqft{rates.length === 1 ? ` × ${formatIndianRupees(rates[0])}` : ""}</span>
            <span className="tabular-nums">{formatIndianRupees(houseTotal)}</span>
          </p>
          {/* <p className="text-[11px] text-text-muted">Fabrication is inside each unit's price (with margin). Rates: Labour Engine settings → Factory fabrication.</p>
        </div>
      )}
    </section>
  );
}; */}

          {/* <p className="text-[11px] text-text-muted">Fabrication is inside each unit's price (with margin). Rates: Labour Engine settings → Factory fabrication.</p> */}
          {/* //////////////////////////CHAGNES STARTED////////////////////////// */}
          {isEnabled
            ? <p className="text-[11px] text-text-muted">Fabrication is inside each unit's price (with margin). Rates: Labour Engine settings → Factory fabrication.</p>
            : <p className="text-[11px] font-semibold text-amber-800">Fabrication cost is switched off: ₹0 in this quote, cut list, BOQ, project cost and quotation. Switch it on above to add it.</p>}
          {/* /////////////////////////////CHANGES ENDED////////////////////////// */}
        </div>
      )}
    </section>
  );
};


/**
 * Labour of the quote: carpentry furniture-wise (how each amount is worked out), grouped room-wise, other trades
 * room-wise only, and the house total. Rooms and furniture open like an accordion.
 */
// const LabourBreakdownSection = ({ editor }: { editor: StudioEditor }) => {

// //////////////////////////////CHANGES STARTED////////////////////////////
const LabourBreakdownSection = ({ editor, isMarginShown = true }: { editor: StudioEditor; isMarginShown?: boolean }) => {
  // ///////////////////////////////CHAGNES ENDED////////////////////////////////////

  const [openRooms, setOpenRooms] = useState<Set<string>>(new Set());
  const [openUnits, setOpenUnits] = useState<Set<string>>(new Set());
  const quote = editor.quote;
  const draft = editor.draft;
  if (!quote || !draft) return null;
  const plan = editor.labour.plan;
  const rooms = editor.pricing?.rooms ?? draft.rooms;
  // The labour cost the quote was priced with (before hub and margin).
  const labourBase = plan ? roundCurrency(plan.labourCost) : quoteLabourBase(rooms, draft.labourPlan?.latestRecord?.labourCost);
  const details = labourDetailsByRoom(plan, rooms, labourBase);
  if (details.rooms.length === 0) return null;
  const toggle = (setter: typeof setOpenRooms, key: string) => setter((current) => {
    const next = new Set(current);
    if (next.has(key)) next.delete(key); else next.add(key);
    return next;
  });
  const hubPercentage = draft.hub?.labourPercentage ?? 0;
  const excludedTrades = plan?.settings.excludedTrades ?? [];
  return (
    <section className="rounded-xl border border-ash-light bg-white p-3">
      <p className="mb-1 flex justify-between text-sm font-bold text-text-strong">
        <span>Labour (furniture-wise and room-wise)</span>
        <span className="tabular-nums">{formatIndianRupees(details.houseTotal)}</span>
      </p>
      <p className="mb-2 text-[11px] text-text-muted">At cost (day rates). Carpentry is worked out for each furniture; painting, tiling, electrical and other trades are room-wise. Click a room or a furniture to see the working.</p>
      <ul className="space-y-1.5">
        {details.rooms.map((room) => {
          const roomKey = room.roomKey ?? "site";
          const isRoomOpen = openRooms.has(roomKey);
          return (
            <li key={roomKey} className="rounded-lg border border-ash-light">
              <button type="button" onClick={() => toggle(setOpenRooms, roomKey)} aria-expanded={isRoomOpen} className="flex w-full items-center justify-between gap-2 px-2 py-1.5 text-left text-xs font-bold text-text-strong">
                <span className="flex items-center gap-1">{isRoomOpen ? <ChevronDown size={13} aria-hidden="true" /> : <ChevronRight size={13} aria-hidden="true" />}{room.roomName}</span>
                <span className="tabular-nums">{formatIndianRupees(room.total)}</span>
              </button>
              {isRoomOpen && (
                <div className="space-y-1 border-t border-ash-light px-2 py-1.5">
                  {room.furniture.length > 0 && <p className="text-[10px] font-bold uppercase tracking-wide text-text-soft">Carpentry, furniture-wise</p>}
                  {room.furniture.map((unit) => {
                    const unitKey = `${roomKey}-${unit.itemKey}`;
                    const isUnitOpen = openUnits.has(unitKey);
                    return (
                      <div key={unitKey} className="rounded-md bg-ash-lighter/50">
                        <button type="button" onClick={() => toggle(setOpenUnits, unitKey)} aria-expanded={isUnitOpen} className="flex w-full items-center justify-between gap-2 px-2 py-1 text-left text-xs text-text-main">
                          <span className="flex items-center gap-1">{isUnitOpen ? <ChevronDown size={12} aria-hidden="true" /> : <ChevronRight size={12} aria-hidden="true" />}{unit.code} {FURNITURE_CATALOG[unit.furnitureType]?.displayName ?? unit.furnitureType}</span>
                          <span className="font-semibold tabular-nums">{formatIndianRupees(unit.total)}</span>
                        </button>
                        {isUnitOpen && (
                          <ul className="space-y-0.5 px-2 pb-1.5 text-[11px] text-text-muted">
                            {unit.lines.map((line, index) => (
                              <li key={`${unitKey}-${index}`} className="flex justify-between gap-2">
                                <span>{line.what}: {line.formula || `${formatQuantity(line.hours)} h`}{line.helperHours > 0 ? ` (+ ${formatQuantity(line.helperHours)} h helper)` : ""}</span>
                                <span className="tabular-nums">{formatIndianRupees(line.cost)}</span>
                              </li>
                            ))}
                            {unit.lines.length > 0 && (
                              <li className="text-[10px]">hours × ₹{plan?.trades.carpentry?.rate ?? 0} a day ÷ {plan?.config.hoursPerDay ?? 7} h (+ helper hours × ₹{plan?.config.helperRate ?? 0} a day ÷ {plan?.config.hoursPerDay ?? 7} h)</li>
                            )}
                            {unit.crewAndBuffer !== 0 && (
                              <li className="flex justify-between gap-2"><span>Crew-day rounding and buffer days (carpentry, shared by hours)</span><span className="tabular-nums">{formatIndianRupees(unit.crewAndBuffer)}</span></li>
                            )}
                            {unit.roomShare !== 0 && (
                              <li className="flex justify-between gap-2"><span>Room setting-out (shared by this room's units)</span><span className="tabular-nums">{formatIndianRupees(unit.roomShare)}</span></li>
                            )}
                            <li className="flex justify-between gap-2 border-t border-ash-light pt-0.5 font-semibold text-text-main"><span>{unit.code} labour</span><span className="tabular-nums">{formatIndianRupees(unit.total)}</span></li>
                          </ul>
                        )}
                      </div>
                    );
                  })}
                  {room.furniture.length > 0 && (
                    <p className="flex justify-between text-xs font-semibold text-text-main"><span>Carpentry, {room.roomName}</span><span className="tabular-nums">{formatIndianRupees(room.carpentryTotal)}</span></p>
                  )}
                  {room.trades.length > 0 && <p className="pt-1 text-[10px] font-bold uppercase tracking-wide text-text-soft">Other trades, room-wise</p>}
                  {room.trades.map((trade) => (
                    <p key={`${roomKey}-${trade.tradeName}`} className="flex justify-between gap-2 text-xs text-text-main">
                      <span>{trade.tradeName.split(" (")[0]}{trade.works && <span className="block text-[11px] text-text-muted">{trade.works}</span>}</span>
                      <span className="tabular-nums">{formatIndianRupees(trade.amount)}</span>
                    </p>
                  ))}
                  <p className="flex justify-between border-t border-ash-light pt-1 text-xs font-bold text-text-strong"><span>{room.roomName} labour</span><span className="tabular-nums">{formatIndianRupees(room.total)}</span></p>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <div className="mt-2 space-y-0.5 border-t border-ash-light pt-1.5 text-xs">
        <p className="flex justify-between font-medium text-text-strong"><span>House labour (all rooms, at cost)</span><span className="tabular-nums">{formatIndianRupees(details.houseTotal)}</span></p>
        <p className="flex justify-between text-text-strong">
          {/* <span>In the quote, with hub {hubPercentage}% and margin {draft.pricingSettings.marginPercentage}%</span> */}
          {/* //////////////////////////////CHANGES STARTED//////////////////////////// */}
          <span className="text-text-strong font-bold">In the quote, with hub {hubPercentage}%{isMarginShown ? ` and margin ${draft.pricingSettings.marginPercentage}%` : ""}</span>
          {/* ///////////////////////////////CHAGNES ENDED//////////////////////////////////// */}
          <span className="tabular-nums font-bold">
            {formatIndianRupees(quote.labourTotal)}</span></p>
        {excludedTrades.length > 0 && <p className="text-[11px] text-amber-800">Not charged (excluded in the Labour Engine): {excludedTrades.join(", ")}</p>}
      </div>
    </section>
  );
};
/** Quote tab: live prices of the draft, room by room and line by line, with the percentages and the price lock. */
export const QuoteTab = ({ studio, editor, additionalCharges
  , onChangeAdditionalCharges

}: {
  studio: StudioDocument; editor: StudioEditor,
  additionalCharges: AdditionalCharge[];
  onChangeAdditionalCharges: (next: AdditionalCharge[]) => void;

}) => {
   // //////////////////////////////CHANGES STARTED////////////////////////////
  // Display only (not saved): hide the margin while the screen is shared with the client. Before the early return (hook rule).
  const [isMarginShown, setIsMarginShown] = useState(true);
  // ///////////////////////////////CHAGNES ENDED////////////////////////////////////

  const quote = editor.quote;
  const draft = editor.draft;
  if (!quote || !draft) return null;
  const isLocked = draft.priceLock.isLocked;


  // Now in LabourBreakdownSection (furniture-wise and room-wise).
  // const labourRooms = (editor.pricing?.rooms ?? draft.rooms).map((room) => ({
  // roomKey: room.clientKey,
  // roomName: room.name,
  // amount: roundCurrency(room.furniture.reduce((sum, item) => sum + furnitureLabourCostOf(item), 0)), // read from the labour object
  // // amount: roundCurrency(room.furniture.reduce((sum, item) => sum + item.labourCost, 0)),
  // })).filter((row) => row.amount > 0);


  // const labourTotal = roundCurrency(labourRooms.reduce((sum, row) => sum + row.amount, 0));
  // // const labourFullTotal = editor.labour.plan ? roundCurrency(editor.labour.plan.labourCost) : labourTotal;
  // const labourFullTotal = quote.labourTotal;
  const labourFullTotal = quote.labourTotal;
  // // const labourTotal = quote.labourTotal;

  // const carpentryExcluded = new Set(editor.labour.plan?.settings.excludedTrades ?? []).has("carpentry");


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

        {/* //////////////////////////////CHANGES STARTED//////////////////////////// */}
      <ShowMarginSwitch isShown={isMarginShown} onToggle={() => setIsMarginShown((current) => !current)} />
      {/* ///////////////////////////////CHAGNES ENDED//////////////////////////////////// */}


      {editor.canSave && <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">Live figures for your unsaved design. The saved total is {formatIndianRupees(studio.totals.grandTotal)}; save to store these.</p>}
      {quote.sampleRateKeys.length > 0 && (
        <p className="flex items-start gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-950">
          <AlertTriangle size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>{quote.sampleRateKeys.length} rates in this quote are <b>sample rates</b> (placeholders, not your prices): {quote.sampleRateKeys.slice(0, 4).map((rateKey) => RATE_DEFINITION_BY_KEY.get(rateKey)?.label ?? rateKey).join(", ")}{quote.sampleRateKeys.length > 4 ? "…" : ""}. Set them in the Rates tab or connect the Rate Configuration.</span>
        </p>
      )}

       
      {/* <FabricationSection rooms={editor.pricing?.rooms ?? draft.rooms} /> */}
      {/* //////////////////////////CHAGNES STARTED////////////////////////// */}
      <FabricationCostSwitch editor={editor} isLocked={isLocked} />
      <FabricationSection rooms={editor.pricing?.rooms ?? draft.rooms} isEnabled={draft.isFabricationCostEnabled !== false} />
      {/* /////////////////////////////CHANGES ENDED////////////////////////// */}

      <span className="flex items-center gap-1 text-sm font-bold text-text-strong">Material and Fabrication </span>


      {/* {quote.rooms.map((roomQuote) => <RoomSection key={roomQuote.roomKey} roomQuote={roomQuote} />)} */}
      {/* //////////////////////////////CHANGES STARTED//////////////////////////// */}
      {quote.rooms.map((roomQuote) => <RoomSection key={roomQuote.roomKey} roomQuote={roomQuote} isMarginShown={isMarginShown} />)}
      {/* ///////////////////////////////CHAGNES ENDED//////////////////////////////////// */}



      {/* <LabourBreakdownSection editor={editor} /> */}

       {/* //////////////////////////////CHANGES STARTED//////////////////////////// */}
      <LabourBreakdownSection editor={editor} isMarginShown={isMarginShown} />
      {/* ///////////////////////////////CHAGNES ENDED//////////////////////////////////// */}


      {/* Labour Engine (its own module): days, workers and this quote's labour choices */}
      <LabourPlanPanel editor={editor} />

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
          {/* //////////////////////////////CHANGES STARTED//////////////////////////// */}
          {/*
          {PERCENTAGE_FIELDS.map(({ settingName, label, hint }) => (
            <label key={settingName} className="block" title={hint}>
              <span className="mb-0.5 block text-[11px] font-semibold text-text-muted">{label}</span>
              <input
                type="number"
                min={0}
                max={settingName === "gstPercentage" ? 100 : 100}
                step={0.5}
                disabled={isLocked
                  || !editor.canManagePrices
                }
                key={`${settingName}-${draft.pricingSettings[settingName]}`}
                defaultValue={draft.pricingSettings[settingName]}
                onBlur={(focusEvent) => editor.setPricingSetting(settingName, Number(focusEvent.currentTarget.value))}
                className="w-full rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-sm tabular-nums disabled:bg-slate-100"
                aria-label={label}
              />
            </label>
          ))}
          */}
          {/* Hidden margin field when "Show margin" is off; both boxes now recalculate while typing. */}
          {PERCENTAGE_FIELDS.filter(({ settingName }) => isMarginShown || settingName !== "marginPercentage").map(({ settingName, label, hint }) => (
            <label key={settingName} className="block" title={hint}>
              <span className="mb-0.5 block text-[11px] font-semibold text-text-muted">{label}</span>
              <LivePercentageInput
                value={draft.pricingSettings[settingName]}
                onCommit={(nextValue) => editor.setPricingSetting(settingName, nextValue)}
                min={0}
                max={100}
                disabled={isLocked || !editor.canManagePrices}
                ariaLabel={label}
              />
            </label>
          ))}
          {/* ///////////////////////////////CHAGNES ENDED//////////////////////////////////// */}
        </div>
      </section>

      {!editor.labour.isReady && (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
          Calculating labour… the total below may still change.
        </p>
      )}


      <section className="rounded-xl bg-gradient-to-br from-slate-950 to-indigo-950 p-3 text-sm text-white">
        {/* {quote.labourTotal > 0 && <div className="flex justify-between"><span className="text-white/70">Includes labour</span><span className="tabular-nums">{formatIndianRupees(quote.labourTotal)}</span></div>} */}
        {/* {labourTotal > 0 && <div className="flex justify-between"><span className="text-white/70">Labour Total</span><span className="tabular-nums">{formatIndianRupees(labourTotal)}</span></div>} */}
        {labourFullTotal > 0 && (
          <div className="flex justify-between">
            <span className="text-white/70">Labour (all trades, included below)</span>
            <span className="tabular-nums">{formatIndianRupees(labourFullTotal)}</span>
          </div>
        )}
        {/* /////////////////////////////CHANGES STARTED///////////////////////////////////// */}
        {/* <div className="flex justify-between"><span className="text-white/70">Total</span><span className="tabular-nums">{formatIndianRupees(quote.subtotal)}</span></div> */}
        {/* Materials and labour → additional charges (only when there are any, with margin) → total → GST → total incl. GST. */}
        <div className="flex justify-between"><span className="text-white/70">Materials and labour</span><span className="tabular-nums">{formatIndianRupees(quote.subtotal)}</span></div>
        {quote.adjustmentAmount !== 0 && <div className="flex justify-between"><span className="text-white/70">Project adjustment {draft.pricingSettings.projectAdjustmentPercentage}%</span><span className="tabular-nums">{formatIndianRupees(quote.adjustmentAmount)}</span></div>}
        {(quote.additionalChargesAmount ?? 0) > 0 && (
          <div className="flex justify-between">
            {/* <span className="text-white/70">Additional charges (with margin {draft.pricingSettings.marginPercentage}%)</span> */}
            {/* //////////////////////////////CHANGES STARTED//////////////////////////// */}
            <span className="text-white/70">Additional charges{isMarginShown ? ` (with margin ${draft.pricingSettings.marginPercentage}%)` : ""}</span>
            {/* ///////////////////////////////CHAGNES ENDED//////////////////////////////////// */}
            <span className="tabular-nums">{formatIndianRupees(quote.additionalChargesAmount ?? 0)}</span></div>
        )}
        <div className="flex justify-between border-t border-white/20 pt-1 font-bold"><span>Total</span><span className="tabular-nums">{formatIndianRupees(quote.taxableAmount)}</span></div>
        <div className="flex justify-between"><span className="text-white/70">GST {draft.pricingSettings.gstPercentage}%</span><span className="tabular-nums">{formatIndianRupees(quote.gstAmount)}</span></div>
        {/* <div className="mt-1 flex justify-between border-t border-white/20 pt-1 text-base font-extrabold"><span>Total</span><span className="tabular-nums text-orange-400">{formatIndianRupees(quote.grandTotal)}</span></div> */}
        <div className="mt-1 flex justify-between border-t border-white/20 pt-1 text-base font-extrabold"><span>Total incl. GST</span><span className="tabular-nums text-orange-400">{formatIndianRupees(quote.grandTotal)}</span></div>
        {/* //////////////////////////////CHAGNES ENDED//////////////////////////////////////// */}
      </section>

      {/* Studio -> internal quote. Works on the SAVED studio, so it waits until there is nothing left to save. */}
      <ConvertToInternalQuoteButton studioId={String(studio._id)} quoteNo={studio.quoteNo} hasUnsavedChanges={editor.canSave} />
    </div>
  );
};
