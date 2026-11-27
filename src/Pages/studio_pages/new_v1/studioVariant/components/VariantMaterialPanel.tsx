





import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
// import { useGetLabourRateConfigCategories, useGetSingleLabourCostByCategoryName } from "../../../../../apiList/Quote Api/RateConfig Api/labourRateconfigApi";
import type { EditorRoom } from "../../editor/editorModel";
import type { EditorSelection } from "../../hooks/useStudioEditor";
import type { FurnitureMaterials, MaterialSelection, PriceUnit } from "../../types/studio.types";
import { formatIndianRupees } from "../../utils/studioFormatters";
import type { MaterialOption } from "../types/studioVariant.types";
import { useVariantMaterialOptions } from "../hooks/useVariantMaterialOptions";
import type { VariantEdit } from "../utils/variantEdits";
import { isHandPicked, MASTER_MATERIAL_ROLE } from "../utils/variantEdits";
import type { MasterMaterialKey, StudioMasterMaterials } from "../../types/studio.types";

import { LIGHT_CATALOG } from "../../catalog/lightingCatalog";
import type { QuoteLine, StudioQuote } from "../../pricing/studioPricing";
import { useGetLibraryDesignsForDropdown } from "../../../../../apiList/libraryDesign_api/librarydesignApi";
import { hasBackPanel } from "../../production/cutList";

/** Starting category names. The user can type any category; change these to match your material categories. */
const FURNITURE_ROLES: { role: keyof FurnitureMaterials; label: string; category: string; unit: PriceUnit }[] = [
  { role: "carcassBoard", label: "Carcass board", category: "plywood", unit: "squareFoot" },
  // { role: "backPanel", label: "Back panel", category: "plywood", unit: "squareFoot" },
  // Back panel (closed units only: wardrobe, TV unit, kitchen units, shoe rack, bookshelf, crockery, pooja …). Plywood brands only.
  { role: "backPanel", label: "Back panel", category: "plywood", unit: "squareFoot" },
  { role: "shutterFinish", label: "Shutter finish", category: "outer laminate", unit: "squareFoot" },
  { role: "hinge", label: "Hinges", category: "hinges", unit: "piece" },
  { role: "drawerChannel", label: "channels", category: "channel", unit: "piece" },
  { role: "handle", label: "Handles", category: "handles", unit: "piece" },
  { role: "hangingRod", label: "Hanging rod", category: "hanging rod", unit: "runningFoot" },
  { role: "countertop", label: "Worktop", category: "countertop", unit: "squareFoot" },
];
const WALL_CATEGORY: Record<string, string> = {
  paint: "paint", texturePaint: "texture paint", wallpaper: "wallpaper", wallTiles: "wall tiles", flutedPanel: "fluted panel", woodPanelling: "wood panelling",
};
const CATEGORY_SUGGESTIONS = ["plywood", "inner laminate", "outer laminate", "hinges", "handles", "wallpaper", "wall tiles", "floor tiles", "paint", "false ceiling"];
const CATEGORY_LIST_ID = "variant-material-categories";
const UNIT_SHORT: Record<string, string> = { squareFoot: "sq ft", runningFoot: "rft", piece: "pc" };

const selectClassName = "w-full rounded-lg border border-gray-300 bg-white p-2.5 text-sm text-text-main outline-none focus:ring-2 focus:ring-action-primary";
export const cardClassName = "flex flex-col gap-3 rounded-xl border border-ash-light bg-white p-3";

// const toSelection = (option: MaterialOption, categoryName: string): MaterialSelection => ({
//   materialType: categoryName, colour: "", productName: option.productName, thickness: option.thickness,
//   textureImageUrl: option.imageUrl, rateConfigurationItemId: option.value, rateConfigurationItemName: option.label,
//   unitPrice: option.ratePerUnit, unit: option.unit,
// });

/** A "nothing chosen" MaterialSelection, used by every per-item Clear button. */
const clearedSelection = (unit: PriceUnit): MaterialSelection => ({
  materialType: "",
  colour: "",
  productName: "",
  thickness: 0,
  textureImageUrl: "",
  libraryDesignId: null,
  rateConfigurationItemId: null,
  rateConfigurationItemName: "",
  unitPrice: 0,
  unit,
});


const toSelection = (option: MaterialOption, categoryName: string): MaterialSelection => {
  // console.log("📦 toSelection called:", { 
  //   label: option.label, 
  //   imageUrl: option.imageUrl,  // ← Is this populated?
  //   categoryName 
  // });
  const selection: MaterialSelection = {
    materialType: categoryName,
    colour: "",
    productName: option.productName,
    thickness: Number(option.thickness),
    textureImageUrl: option.imageUrl,  // ← This should have the URL
    libraryDesignId: null,
    rateConfigurationItemId: option.value,
    rateConfigurationItemName: option.label,
    unitPrice: option.ratePerUnit,
    unit: option.unit,
  };
  // console.log("✅ toSelection returns:", selection);
  return selection;
};

// interface CurrentChoice { id: string | null; name: string; unitPrice: number; unit: PriceUnit }

// interface PricedLineInfo { quantity: number; unit: PriceUnit; unitPrice: number; amount: number }
// sheets / thickness: a plywood, back panel or laminate line priced in whole 8 × 4 ft sheets (cut list).
interface PricedLineInfo { quantity: number; unit: PriceUnit; unitPrice: number; amount: number; sheets?: number | null; thickness?: number | null }
// category: the material category the saved item was picked from (master pickers), so the list opens on it again.
// imageUrl: the saved item's picture, shown when the item is not in the list that is open.

//////////////////////////////CHANGES STARTED////////////////////////////
// interface CurrentChoice { id: string | null; name: string; unitPrice: number; unit: PriceUnit; line?: PricedLineInfo; category?: string; imageUrl?: string }
// thickness: the saved board's thickness (mm), shown beside the name in the dropdown.
interface CurrentChoice { id: string | null; name: string; unitPrice: number; unit: PriceUnit; line?: PricedLineInfo; category?: string; imageUrl?: string; thickness?: number | null }
///////////////////////////////CHAGNES ENDED////////////////////////////////////



const formatQuantity = (quantity: number) => String(Math.round(quantity * 100) / 100);
const ROLE_RATE_PREFIX: Record<keyof FurnitureMaterials, string> = {
  carcassBoard: "carcass.", backPanel: "backPanel", shutterFinish: "shutter.", edgeBanding: "edgeBanding", countertop: "countertop.",
  hinge: "hinge", drawerChannel: "drawerChannel", handle: "handle.", hangingRod: "hangingRod",
};

interface SummaryRow { key: string; title: string; detail: string; count: number; amount: number; firstKey: string }

const SummaryList = ({ heading, rows, onPick }: { heading: string; rows: SummaryRow[]; onPick: (clientKey: string) => void }) => (
  <section className={cardClassName}>
    <h3 className="text-sm font-bold text-text-strong">{heading}</h3>
    {rows.map((row) => (
      <button key={row.key} type="button" onClick={() => onPick(row.firstKey)} className="flex w-full items-start justify-between gap-2 rounded-lg border border-ash-light p-2 text-left text-xs hover:bg-ash-lighter">
        <span className="min-w-0">
          <span className="block font-semibold text-text-strong">{row.count} × {row.title}</span>
          <span className="block text-text-muted">{row.detail}</span>
        </span>
        <span className="shrink-0 font-semibold tabular-nums text-text-strong">{formatIndianRupees(row.amount)}</span>
      </button>
    ))}
    <p className="flex justify-between text-xs font-bold text-text-strong">
      <span>Total</span><span className="tabular-nums">{formatIndianRupees(rows.reduce((sum, row) => sum + row.amount, 0))}</span>
    </p>
  </section>
);

/** Lights and electrical points of the room, grouped when type, product and price are the same. */
const RoomSummary = ({ room, lineByKey, onSelect }: { room: EditorRoom; lineByKey: (key: string) => QuoteLine | undefined; onSelect: (selection: EditorSelection) => void }) => {
  const lightGroups = new Map<string, SummaryRow>();
  for (const light of room.lights) {
    const entry = LIGHT_CATALOG[light.lightType];
    const fitting = lineByKey(light.clientKey);
    const wiring = lineByKey(`${light.clientKey}-wiring`);
    const amount = light.isIncludedInQuote ? (fitting?.amount ?? 0) + (wiring?.amount ?? 0) : 0;
    // const pieces = light.rateConfigurationItemId && light.unit !== "runningFoot" ? Math.max(1, light.quantity || 1) : 1;
    const pieces = light.rateConfigurationItemId ? Math.max(1, light.quantity || 1) : 1;
    const key = [light.lightType, light.wattage, light.rateConfigurationItemId ?? "", fitting?.unitPrice ?? 0, light.wiring.rateConfigurationItemId ?? "", wiring?.unitPrice ?? 0, light.isIncludedInQuote].join("|");
    const existing = lightGroups.get(key);
    if (existing) { existing.count += pieces; existing.amount += amount; continue; }
    const fittingPrice = formatIndianRupees(fitting?.unitPrice ?? light.unitPrice);
    const perUnit = `${fittingPrice} each`;
    const fittingText = light.rateConfigurationItemId ? `${light.rateConfigurationItemName} — ${perUnit}` : "Product not chosen";
    const wiringText = light.wiring.rateConfigurationItemId ? `${light.wiring.rateConfigurationItemName} — ${formatIndianRupees(wiring?.unitPrice ?? light.wiring.unitPrice)} each` : "not chosen";
    lightGroups.set(key, { key, title: `${entry.displayName} ${light.wattage} W`, detail: `${fittingText} · wiring: ${wiringText}${light.isIncludedInQuote ? "" : " · not in quote"}`, count: pieces, amount, firstKey: light.clientKey });
  }
  const pointGroups = new Map<string, SummaryRow>();
  for (const point of room.electricalPoints) {
    const line = lineByKey(point.clientKey);
    const quantity = line?.quantity ?? (point.quantity || 1);
    const amount = point.isIncludedInQuote ? line?.amount ?? 0 : 0;
    const key = [point.pointType, point.rateConfigurationItemId ?? "", line?.unitPrice ?? 0, point.isIncludedInQuote].join("|");
    const existing = pointGroups.get(key);
    if (existing) { existing.count += quantity; existing.amount += amount; continue; }
    const productText = point.rateConfigurationItemId ? `${point.rateConfigurationItemName} — ${formatIndianRupees(line?.unitPrice ?? point.unitPrice)} each` : "Product not chosen";
    pointGroups.set(key, { key, title: point.pointType, detail: `${productText}${point.isIncludedInQuote ? "" : " · not in quote"}`, count: quantity, amount, firstKey: point.clientKey });
  }
  return (
    <>
      {lightGroups.size > 0 && <SummaryList heading="Lights in this room" rows={[...lightGroups.values()]} onPick={(clientKey) => onSelect({ kind: "light", clientKey })} />}
      {pointGroups.size > 0 && <SummaryList heading="Electrical points in this room" rows={[...pointGroups.values()]} onPick={(clientKey) => onSelect({ kind: "electricalPoint", clientKey })} />}
    </>
  );
};

// const OptionSelect = ({ organizationId, category, unit, currentId, onPick }: {
//   organizationId: string; category: string; unit: PriceUnit; currentId: string | null; onPick: (selection: MaterialSelection) => void;
// }) => {
//   const { options, isLoading } = useVariantMaterialOptions(organizationId, category, unit);
//   return (
//     <select
//       value={currentId && options.some((option) => option.value === currentId) ? currentId : ""}
//       className={selectClassName}
//       onChange={(changeEvent) => {
//         const chosen = options.find((option) => option.value === changeEvent.target.value);
//         if (chosen) onPick(toSelection(chosen, category));
//       }}
//     >
//       <option value="" disabled>{isLoading ? "Loading…" : options.length ? `Choose from ${options.length} items` : `No items in "${category}"`}</option>
//       {options.map((option) => (
//         <option key={option.value} value={option.value}>{option.label} — {formatIndianRupees(option.ratePerUnit)}/{UNIT_SHORT[option.unit] ?? option.unit}</option>
//       ))}
//     </select>
//   );
// };


//////////////////////////////CHANGES STARTED////////////////////////////
/** "18" → "18 mm", "18mm" stays "18mm"; empty, 0 or not a number → null (nothing shown). */
const formatThicknessMm = (thickness: string | number | null | undefined): string | null => {
  const text = thickness == null ? "" : String(thickness).trim();
  if (!text || text === "0" || text === "NaN") return null;
  if (/mm/i.test(text)) return text;
  return Number.isFinite(Number(text)) ? `${text} mm` : text;
};

/** The thickness as a small badge, always visible (tablets have no hover, so the title tooltip is not enough). */
const ThicknessBadge = ({ thickness }: { thickness: string | null }) =>
  thickness ? <span className="shrink-0 self-start whitespace-nowrap rounded bg-action-primary/10 px-1.5 py-0.5 text-[10px] font-bold text-action-primary">{thickness}</span> : null;
///////////////////////////////CHAGNES ENDED////////////////////////////////////



const SwatchSelect = ({ organizationId, category, unit, currentId, onPick, savedChoice, onClear }: {
  organizationId: string; category: string; unit: PriceUnit; currentId: string | null; onPick: (selection: MaterialSelection) => void;
  /** The saved choice, shown even when it is not in this category's list (so a saved brand always shows). */
  //////////////////////////////CHANGES STARTED////////////////////////////
  // savedChoice?: { name: string; imageUrl?: string } | null;
  savedChoice?: { name: string; imageUrl?: string; thickness?: number | null } | null;
  ///////////////////////////////CHAGNES ENDED////////////////////////////////////
  /** When given, a × button clears the choice. */
  onClear?: () => void;
}) => {
  const { options, isLoading } = useVariantMaterialOptions(organizationId, category, unit);
  const [isOpen, setIsOpen] = useState(false);
  const [searchText, setSearchText] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen]);

  const current = options.find((option) => option.value === currentId);
  const visibleOptions = options.filter((option) => option.label.toLowerCase().includes(searchText.trim().toLowerCase()));
  // A saved item not found in the open list (another category, or the list still loading) still shows by its saved name.
  const shownSaved = !current && currentId && savedChoice?.name ? savedChoice : null;
  const shownImageUrl = current?.imageUrl || shownSaved?.imageUrl || "";
  const hasChoice = Boolean(currentId);
  //////////////////////////////CHANGES STARTED////////////////////////////
  // Full brand name and thickness: shown on two lines (not cut off) and in the title when the mouse is over it.
  const shownName = current ? current.productName : shownSaved ? shownSaved.name : "";
  const shownThickness = formatThicknessMm(current ? current.thickness : shownSaved?.thickness);
  const shownTitle = shownName ? `${shownName}${shownThickness ? ` · ${shownThickness}` : ""}` : undefined;
  ///////////////////////////////CHAGNES ENDED////////////////////////////////////



  return (
    <div ref={containerRef} className="relative">

      {/* //////////////////////////////CHANGES STARTED//////////////////////////// */}
      {/* <button type="button" onClick={() => setIsOpen((open) => !open)} aria-expanded={isOpen} className={`${selectClassName} flex items-center gap-2 text-left ${hasChoice && onClear ? "pr-9" : ""}`}>
        {shownImageUrl ? <img src={shownImageUrl} alt="" className="h-8 w-8 rounded object-cover" /> : <span className="h-8 w-8 rounded bg-ash-lighter" />}
        <span className="min-w-0 flex-1 truncate">
          {current ? current.label : shownSaved ? shownSaved.name : isLoading ? "Loading…" : options.length ? `Choose from ${options.length} items` : `No items in "${category}"`}
        </span>
      </button> */}
      <button type="button" onClick={() => setIsOpen((open) => !open)} aria-expanded={isOpen} title={shownTitle} className={`${selectClassName} flex items-center gap-2 text-left ${hasChoice && onClear ? "pr-9" : ""}`}>
        {shownImageUrl ? <img src={shownImageUrl} alt="" className="h-8 w-8 shrink-0 rounded object-cover" /> : <span className="h-8 w-8 shrink-0 rounded bg-ash-lighter" />}
        <span className="line-clamp-2 min-w-0 flex-1 break-words leading-snug">
          {shownName || (isLoading ? "Loading…" : options.length ? `Choose from ${options.length} items` : `No items in "${category}"`)}
        </span>
        <ThicknessBadge thickness={shownThickness} />
      </button>
      {/* ///////////////////////////////CHAGNES ENDED//////////////////////////////////// */}
      {hasChoice && onClear && (
        <button
          type="button"
          onClick={(clickEvent) => { clickEvent.stopPropagation(); onClear(); setIsOpen(false); }}
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-text-muted hover:bg-action-danger/10 hover:text-action-danger"
          aria-label="Clear the chosen item"
          title="Clear"
        >
          <X size={14} aria-hidden="true" />
        </button>
      )}
      {isOpen && (
        // <div className="absolute left-0 right-0 z-20 mt-1 rounded-xl border border-ash-light bg-white p-2 shadow-lg">
        <div className="absolute left-0 right-0 z-50 mt-1 rounded-xl border border-ash-light bg-white p-2 shadow-lg">
          <input value={searchText} onChange={(changeEvent) => setSearchText(changeEvent.target.value)} placeholder="Search" className="w-full rounded-md border border-gray-300 px-2 py-1.5 text-sm outline-none focus:ring-2 focus:ring-action-primary" />
          {/* Clear is inside the dropdown (first row), not a separate link under it. */}
          {hasChoice && onClear && (
            <button type="button" onClick={() => { onClear(); setIsOpen(false); }}
              className="mt-2 flex w-full items-center gap-2 rounded-lg border border-dashed border-action-danger/40 px-2 py-1.5 text-left text-xs font-semibold text-action-danger hover:bg-action-danger/10">
              <X size={14} aria-hidden="true" /> Clear selection{shownSaved || current ? ` (${current ? current.label : shownSaved?.name})` : ""}
            </button>
          )}
          <div className="mt-2 grid max-h-72 grid-cols-3 gap-2 overflow-y-auto">
            {visibleOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => { onPick(toSelection(option, category)); setIsOpen(false); }}
                className={`flex flex-col gap-1 rounded-lg border p-1.5 text-left text-[11px] hover:border-action-primary ${option.value === currentId ? "border-action-primary" : "border-ash-light"}`}
                //////////////////////////////CHANGES STARTED////////////////////////////
                title={`${option.productName}${formatThicknessMm(option.thickness) ? ` · ${formatThicknessMm(option.thickness)}` : ""} — ${formatIndianRupees(option.ratePerUnit)}/${UNIT_SHORT[option.unit] ?? option.unit}`}
              ///////////////////////////////CHAGNES ENDED////////////////////////////////////

              >
                {option.imageUrl ? <img src={option.imageUrl} alt="" loading="lazy" className="h-16 w-full rounded object-cover" /> : <span className="h-16 w-full rounded bg-ash-lighter" />}
                {/* <span className="line-clamp-2 font-semibold text-text-strong">{option.label}</span> */}
                {/* //////////////////////////////CHANGES STARTED//////////////////////////// */}
                {/* <span className="line-clamp-2 font-semibold text-text-strong">{option.label}</span> */}
                {/* The full brand name (no cut-off), then the thickness in mm on its own line. */}
                <span className="break-words font-semibold leading-snug text-text-strong">{option.productName}</span>
                <ThicknessBadge thickness={formatThicknessMm(option.thickness)} />
                {/* ///////////////////////////////CHAGNES ENDED//////////////////////////////////// */}
                <span className="tabular-nums text-text-muted">{formatIndianRupees(option.ratePerUnit)}/{UNIT_SHORT[option.unit] ?? option.unit}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

// --- LIBRARY SWATCH PICKER (outer laminate texture) ------------------------------------
// Lets the user choose the shutter's texture image from the Material Library, separately
// from the rate-config item (which still supplies price and name). To revert to the old
// behaviour — rate-config item's own image is the texture — delete/comment this component
// and the two usage blocks marked "LIBRARY TEXTURE" below in FURNITURE_ROLES.map.
const LibrarySwatchSelect = ({ organizationId, currentLibraryDesignId, currentImageUrl, onPick }: {
  organizationId: string;
  currentLibraryDesignId: string | null;
  currentImageUrl: string;
  onPick: (design: { _id: string; imageUrl: string; thumbnailUrl: string; brandName: string; designCode: string }) => void;
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchText, setSearchText] = useState("");
  const { data: designs = [], isLoading } = useGetLibraryDesignsForDropdown({ organizationId, search: searchText || undefined });
  const current = designs.find((design: any) => design._id === currentLibraryDesignId);
  return (
    <div className="relative">
      <button type="button" onClick={() => setIsOpen((open) => !open)} aria-expanded={isOpen} className={`${selectClassName} flex items-center gap-2 text-left`}>
        {(current?.thumbnailUrl || currentImageUrl) ? <img src={current?.thumbnailUrl || currentImageUrl} alt="" className="h-8 w-8 rounded object-cover" /> : <span className="h-8 w-8 rounded bg-ash-lighter" />}
        <span className="min-w-0 flex-1 truncate">
          {current ? `${current.brandName} — ${current.designCode}` : isLoading ? "Loading swatches…" : "Choose texture from Material Library"}
        </span>
      </button>
      {isOpen && (
        <div className="absolute left-0 right-0 z-20 mt-1 rounded-xl border border-ash-light bg-white p-2 shadow-lg">
          <input value={searchText} onChange={(changeEvent) => setSearchText(changeEvent.target.value)} placeholder="Search brand or design code" className="w-full rounded-md border border-gray-300 px-2 py-1.5 text-sm outline-none focus:ring-2 focus:ring-action-primary" />
          <div className="mt-2 grid max-h-72 grid-cols-3 gap-2 overflow-y-auto">
            {designs.map((design: any) => (
              <button
                key={design._id}
                type="button"
                onClick={() => { onPick(design); setIsOpen(false); }}
                className={`flex flex-col gap-1 rounded-lg border p-1.5 text-left text-[11px] hover:border-action-primary ${design._id === currentLibraryDesignId ? "border-action-primary" : "border-ash-light"}`}
              >
                {design.thumbnailUrl ? <img src={design.thumbnailUrl} alt="" loading="lazy" className="h-16 w-full rounded object-cover" /> : <span className="h-16 w-full rounded bg-ash-lighter" />}
                <span className="line-clamp-2 font-semibold text-text-strong">{design.brandName} — {design.designCode}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
// --- END LIBRARY SWATCH PICKER ----------------------------------------------------------

/** A category box (any material category) and the products in it with their rates. */
//////////////////CHANGES STARTED //////////////////////////
/**
 * The quantity of one furniture material in an input box, filled with the calculated quantity (sheets for plywood,
 * back panel and laminate). Typing a different number prices that number; "Use calculated" goes back.
 */
const QuantityInput = ({ value, isTyped, unitLabel, onChange, label }: { value: number; isTyped: boolean; unitLabel: string; onChange: (value: number | null) => void; label: string }) => (
  <span className="inline-flex items-center gap-1">
    <input
      type="number"
      min={0}
      step={unitLabel === "pc" ? 1 : 0.01}
      key={`${value}-${isTyped}`}
      defaultValue={value}
      onBlur={(focusEvent) => {
        const typed = Number(focusEvent.currentTarget.value);
        if (!Number.isFinite(typed) || typed < 0) return;
        if (typed !== value) onChange(unitLabel === "pc" ? Math.round(typed) : typed);
      }}
      onKeyDown={(keyEvent) => { if (keyEvent.key === "Enter") keyEvent.currentTarget.blur(); }}
      aria-label={`${label} quantity`}
      title="Quantity used for the price. Change it if the calculated quantity is wrong."
      className={`w-16 rounded-md border px-1.5 py-0.5 text-right text-xs tabular-nums outline-none focus:ring-2 focus:ring-action-primary ${isTyped ? "border-orange-400 bg-orange-50 font-bold text-orange-900" : "border-gray-300 bg-white text-text-main"}`}
    />
    <span>{unitLabel}</span>
    {isTyped && (
      <button type="button" onClick={() => onChange(null)} className="text-[11px] font-semibold text-action-primary hover:underline" title="Go back to the quantity calculated from the design">
        Use calculated
      </button>
    )}
  </span>
);

// const MaterialPicker = ({ organizationId, label, defaultCategory, unit, current, onPick, onClear }: {
//   organizationId: string; label: string; defaultCategory: string; unit: PriceUnit; current: CurrentChoice | null; onPick: (selection: MaterialSelection) => void;
//   onClear?: () => void;
// }) => {
const MaterialPicker = ({ organizationId, label, defaultCategory, unit, current, onPick, onClear, quantity }: {
  organizationId: string; label: string; defaultCategory: string; unit: PriceUnit; current: CurrentChoice | null; onPick: (selection: MaterialSelection) => void;
  onClear?: () => void;
  /** Furniture materials only (not the whole-home pickers): the quantity in an input box. */
  quantity?: { isTyped: boolean; onChange: (value: number | null) => void };
}) => {
  // The name already ends with the thickness for most boards ("… 710 · 16"): do not add it twice.
  //////////////////////////////CHANGES STARTED////////////////////////////
  // const nameWithThickness = (name: string, thickness: number | null | undefined) => (thickness && !name.includes(String(thickness)) ? `${name} · ${thickness}` : name);
  const nameWithThickness = (name: string, thickness: number | null | undefined) => (thickness ? `${name} · ${formatThicknessMm(thickness)}` : name);
  ///////////////////////////////CHAGNES ENDED////////////////////////////////////
  /////////////////////////CHGNES ENDED/////////////////////////
  // Opens on the category the saved item came from (when known), so the saved item is in the list and shows.
  const [typedCategory, setTypedCategory] = useState(current?.category || defaultCategory);
  const [category, setCategory] = useState(current?.category || defaultCategory);
  // The saved choice can arrive after the picker is shown (save, server reload): open on its category then too.
  const savedCategory = current?.id ? current.category : undefined;
  useEffect(() => {
    if (!savedCategory) return;
    setCategory(savedCategory);
    setTypedCategory(savedCategory);
  }, [savedCategory]);
  const commitCategory = () => setCategory(typedCategory.trim());
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold uppercase tracking-wide text-text-muted">{label}</span>
        <input
          list={CATEGORY_LIST_ID}
          value={typedCategory}
          onChange={(changeEvent) => setTypedCategory(changeEvent.target.value)}
          onBlur={commitCategory}
          onKeyDown={(keyEvent) => { if (keyEvent.key === "Enter") commitCategory(); }}
          placeholder="Material category"
          aria-label={`${label} category`}
          className="w-40 rounded-md border border-gray-300 px-2 py-1 text-xs text-text-main outline-none focus:ring-2 focus:ring-action-primary"
        />
      </div>
      {/* {category && <OptionSelect organizationId={organizationId} category={category} unit={unit} currentId={current?.id ?? null} onPick={onPick} />} */}
      {category && (
        <SwatchSelect organizationId={organizationId} category={category} unit={unit} currentId={current?.id ?? null} onPick={onPick}
          // savedChoice={current?.id ? { name: current.name, imageUrl: current.imageUrl } : null} onClear={onClear} />
          //////////////////////////////CHANGES STARTED////////////////////////////
          savedChoice={current?.id ? { name: current.name, imageUrl: current.imageUrl, thickness: current.thickness ?? current.line?.thickness ?? null } : null} onClear={onClear} />
        ///////////////////////////////CHAGNES ENDED////////////////////////////////////
      )}

      {/* //////////////////CHANGES STARTED ////////////////////////// */}
      {/* Furniture materials: the quantity is an input box (filled with the calculated quantity). */}
      {quantity && current?.line ? (
        <p className="flex flex-wrap items-center gap-1 text-xs text-text-muted">
          <span>{current.id ? nameWithThickness(current.name, current.line.thickness) : "Not chosen yet (sample rate)"} —</span>
          <QuantityInput label={label} value={current.line.sheets ?? Math.round(current.line.quantity * 100) / 100} isTyped={quantity.isTyped}
            unitLabel={current.line.sheets != null ? "pc" : UNIT_SHORT[current.line.unit] ?? current.line.unit} onChange={quantity.onChange} />
          <span>× {formatIndianRupees(current.line.unitPrice)} = {formatIndianRupees(current.line.amount)}</span>
        </p>
      ) : (
        <>
          {/* /////////////////////////CHGNES ENDED///////////////////////// */}
          {current && (
            <p className="text-xs text-text-muted">
              {!current.id
                ? "Not chosen yet, so not priced"
                // Sheet lines: "Century Club Prime BWP 710 · 16 — 2 pc × ₹143 = ₹9,152" (2 × 32 sqft × ₹143), with the sqft below.
                : current.line && current.line.sheets
                  ? `${current.name}${""} — ${current.line.sheets} pc × ${formatIndianRupees(current.line.unitPrice)} = ${formatIndianRupees(current.line.amount)}`
                  : current.line
                    ? `${current.name} — ${formatQuantity(current.line.quantity)} ${UNIT_SHORT[current.line.unit] ?? current.line.unit} × ${formatIndianRupees(current.line.unitPrice)} = ${formatIndianRupees(current.line.amount)}`
                    : `${current.name} — ${formatIndianRupees(current.unitPrice)}/${UNIT_SHORT[current.unit] ?? current.unit}`}
            </p>
          )}
          {/* //////////////////CHANGES STARTED ////////////////////////// */}
        </>
      )}
      {/* /////////////////////////CHGNES ENDED///////////////////////// */}
      {current?.id && current.line?.sheets ? (
        <p className="text-[11px] text-text-muted">{current.line.sheets} sheet{current.line.sheets === 1 ? "" : "s"} (8 × 4 ft) × 32 sqft = {formatQuantity(current.line.quantity)} sqft, from the cut list (wastage included)</p>
      ) : null}
    </div>
  );
};

// const LabourSelect = ({ organizationId, onApply }: { organizationId: string; onApply: (categoryName: string, ratePerSquareFoot: number) => void }) => {
//   const [categoryName, setCategoryName] = useState("");
//   const { data: categories = [] } = useGetLabourRateConfigCategories(organizationId);
//   const { data: dailyRate, isFetching } = useGetSingleLabourCostByCategoryName({ organizationId, categoryName });
//   const ratePerSquareFoot = Number(dailyRate) || 0;
//   return (
//     <div className="flex flex-col gap-2">
//       <select value={categoryName} onChange={(changeEvent) => setCategoryName(changeEvent.target.value)} className={selectClassName}>
//         <option value="">Choose labour category</option>
//         {(categories as Array<{ _id: string; categoryName?: string; name?: string }>).map((category) => {
//           const name = category.categoryName ?? category.name ?? "";
//           return <option key={category._id} value={name}>{name}</option>;
//         })}
//       </select>
//       <div className="flex items-center justify-between text-sm text-text-muted">
//         <span>{categoryName ? (isFetching ? "Loading rate…" : `${formatIndianRupees(ratePerSquareFoot)} per sq ft`) : "No category chosen"}</span>
//         <button type="button" disabled={!categoryName || isFetching} onClick={() => onApply(categoryName, ratePerSquareFoot)}
//           className="rounded-lg bg-action-primary px-3 py-1.5 text-xs font-semibold text-white hover:bg-action-primary-hover disabled:opacity-40">
//           Apply labour
//         </button>
//       </div>
//     </div>
//   );
// };



// interface ChargeRow { id: string; workName: string; amount: string }

// let chargeRowCounter = 0;
// const newChargeRow = (): ChargeRow => ({ id: `charge-${chargeRowCounter++}`, workName: "", amount: "" });
// const isRowEmpty = (row: ChargeRow) => row.workName.trim() === "" && row.amount.trim() === "";
// const isRowComplete = (row: ChargeRow) => row.workName.trim() !== "" && row.amount.trim() !== "";

// const toRows = (charges: AdditionalCharge[]): ChargeRow[] => {
//   const rows = charges.map((charge) => ({ id: newChargeRow().id, workName: charge.workName ?? "", amount: charge.amount !== undefined ? String(charge.amount) : "" }));
//   return rows.length === 0 || !isRowEmpty(rows[rows.length - 1]) ? [...rows, newChargeRow()] : rows;
// };

// const AdditionalChargesSection = ({ charges, onChange }: { charges: AdditionalCharge[]; onChange: (next: AdditionalCharge[]) => void }) => {
//   const [rows, setRows] = useState<ChargeRow[]>(() => toRows(charges));
//   const skipNextSyncRef = useRef(false);
//   const lastChargesRef = useRef(charges);

//   if (lastChargesRef.current !== charges) {
//     lastChargesRef.current = charges;
//     if (skipNextSyncRef.current) {
//       skipNextSyncRef.current = false; // this change came from our own commit; rows are already correct
//     } else {
//       setRows(toRows(charges)); // an external change (initial load, discard) — resync
//     }
//   }

//   const commit = (nextRows: ChargeRow[]) => {
//     const trimmed = [...nextRows];
//     while (trimmed.length > 1 && isRowEmpty(trimmed[trimmed.length - 1]) && isRowEmpty(trimmed[trimmed.length - 2])) {
//       trimmed.pop();
//     }
//     if (trimmed.length === 0 || !isRowEmpty(trimmed[trimmed.length - 1])) {
//       trimmed.push(newChargeRow());
//     }
//     setRows(trimmed);
//     skipNextSyncRef.current = true; // the parent's `charges` prop is about to change because of this call — ignore that echo
//     // onChange(
//     //   trimmed
//     //     .filter((row) => !isRowEmpty(row))
//     //     .map((row) => ({ workName: row.workName.trim(), amount: row.amount.trim() === "" ? undefined : Math.round(Number(row.amount)) }))
//     // );

//     onChange(
//       trimmed
//         .filter(isRowComplete)
//         .map((row) => ({ workName: row.workName.trim(), amount: Math.round(Number(row.amount)) }))
//     );
//   };

//   const updateRow = (id: string, patch: Partial<ChargeRow>) => commit(rows.map((row) => (row.id === id ? { ...row, ...patch } : row)));
//   const removeRow = (id: string) => commit(rows.filter((row) => row.id !== id));

//   return (
//     <section className={cardClassName}>
//       <h3 className="text-sm font-bold text-text-strong">Additional charges</h3>
//       <div className="flex flex-col gap-2">
//         {rows.map((row) => (
//           <div key={row.id} className="flex items-center gap-2">
//             <input
//               value={row.workName}
//               onChange={(changeEvent) => updateRow(row.id, { workName: changeEvent.target.value })}
//               placeholder="Work name"
//               className="flex-1 rounded-md border border-gray-300 px-2 py-1.5 text-sm outline-none focus:ring-2 focus:ring-action-primary"
//             />
//             <input
//               value={row.amount}
//               onChange={(changeEvent) => updateRow(row.id, { amount: changeEvent.target.value.replace(/[^\d]/g, "") })}
//               placeholder="Amount"
//               inputMode="numeric"
//               className="w-28 rounded-md border border-gray-300 px-2 py-1.5 text-sm outline-none focus:ring-2 focus:ring-action-primary"
//             />
//             {!isRowEmpty(row) && (
//               <button type="button" onClick={() => removeRow(row.id)} className="shrink-0 text-xs font-semibold text-action-danger hover:underline">
//                 Remove
//               </button>
//             )}
//           </div>
//         ))}
//       </div>
//       <button type="button" onClick={() => commit([...rows, newChargeRow()])} className="self-start text-xs font-semibold text-action-primary hover:underline">
//         + Add
//       </button>
//     </section>
//   );
// };

// const targetValueOf = (selection: EditorSelection): string =>
//   selection?.kind === "furniture" ? `furniture:${selection.clientKey}` : selection?.kind === "wall" ? `wall:${selection.wallLabel}` : selection?.kind === "floor" ? "floor" : selection?.kind === "ceiling" ? "ceiling" : "";

// const parseTarget = (value: string): EditorSelection => {
//   if (value.startsWith("furniture:")) return { kind: "furniture", clientKey: value.slice(10) };
//   if (value.startsWith("wall:")) return { kind: "wall", wallLabel: value.slice(5) as "A" | "B" | "C" | "D" };
//   if (value === "floor") return { kind: "floor" };
//   if (value === "ceiling") return { kind: "ceiling" };
//   return null;
// };

const targetValueOf = (selection: EditorSelection): string => {
  if (!selection) return "";
  switch (selection.kind) {
    case "furniture": case "light": case "electricalPoint": case "decor": return `${selection.kind}:${selection.clientKey}`;
    case "wall": return `wall:${selection.wallLabel}`;
    case "opening": return `opening:${selection.openingKey}`;
    default: return selection.kind;
  }
};

const parseTarget = (value: string): EditorSelection => {
  const [kind, id = ""] = value.split(":");
  if (kind === "furniture" || kind === "light" || kind === "electricalPoint" || kind === "decor") return { kind, clientKey: id };
  if (kind === "wall") return { kind: "wall", wallLabel: id as "A" | "B" | "C" | "D" };
  if (kind === "opening") return { kind: "opening", openingKey: id };
  if (kind === "floor" || kind === "ceiling") return { kind };
  return null;
};



//////////////////////////////CHANGES STARTED////////////////////////////
// const choiceOf = (part: { rateConfigurationItemId: string | null; rateConfigurationItemName: string; unitPrice: number; unit: PriceUnit; productName?: string }): CurrentChoice => ({
//   id: part.rateConfigurationItemId, name: part.productName || part.rateConfigurationItemName, unitPrice: part.unitPrice, unit: part.unit,
// });
// thickness: plywood / back panel / laminate boards keep their thickness, so the dropdown shows "18 mm".
const choiceOf = (part: { rateConfigurationItemId: string | null; rateConfigurationItemName: string; unitPrice: number; unit: PriceUnit; productName?: string; thickness?: number | null }): CurrentChoice => ({
  id: part.rateConfigurationItemId, name: part.productName || part.rateConfigurationItemName, unitPrice: part.unitPrice, unit: part.unit, thickness: part.thickness ?? null,
});
///////////////////////////////CHAGNES ENDED////////////////////////////////////



const MASTER_PICKERS: { key: MasterMaterialKey; label: string; category: string }[] = [
  { key: "plywood", label: "Plywood (carcass)", category: "plywood" },
  { key: "outerLaminate", label: "Outer laminate (shutters)", category: "outer laminate" },
  { key: "innerLaminate", label: "Inner laminate", category: "inner laminate" },
  //////////////////CHANGES STARTED //////////////////////////
  // Back panel: plywood brands; applied only to furniture that has a back panel (wardrobe yes, bed no).
  { key: "backPanel", label: "Back panel (plywood)", category: "plywood" },
  /////////////////////////CHGNES ENDED/////////////////////////
];

/**
 * Whole-home plywood and laminates. Picking one applies it to every furniture of every room, except the furniture
 * whose material was chosen by hand (for that furniture, or with the room tick), unless the tick below is on.
 * Inner laminate is not priced in the studio: it is saved and passed to the internal quote.
 */
// const MasterMaterialsSection = ({ organizationId, rooms, masterMaterials, onPickMaster }: {
const MasterMaterialsSection = ({ organizationId, rooms, masterMaterials, onPickMaster, quote }: {
  /** Live quote: the whole-home sheet totals come from its lines. */
  quote?: StudioQuote | null;
  organizationId: string;
  rooms: EditorRoom[];
  masterMaterials: StudioMasterMaterials;
  onPickMaster: (key: MasterMaterialKey, selection: MaterialSelection | null, replaceHandPicked: boolean) => void;
}) => {
  const [replaceHandPicked, setReplaceHandPicked] = useState(false);
  // Whole-home sheets: each furniture's own whole sheets (cut list) added up. "44 pc × ₹143 = ₹2,01,344".
  const allLines = quote?.rooms.flatMap((roomQuote) => roomQuote.lines) ?? [];
  const sheetTotalOf = (key: MasterMaterialKey) => {
    const picked = allLines.filter((line) => line.sheets != null && line.isIncluded
      //////////////////CHANGES STARTED //////////////////////////
      // && (key === "plywood" ? line.rateKey.startsWith("carcass.") : key === "outerLaminate" ? line.rateKey.startsWith("shutter.") : line.rateKey.startsWith("carcass.")));
      && (key === "plywood" ? line.rateKey.startsWith("carcass.") : key === "outerLaminate" ? line.rateKey.startsWith("shutter.") : key === "backPanel" ? line.rateKey === "backPanel" : line.rateKey.startsWith("carcass.")));
    /////////////////////////CHGNES ENDED/////////////////////////
    const sheets = picked.reduce((total, line) => total + (line.sheets ?? 0), 0);
    const amount = picked.reduce((total, line) => total + line.amount, 0);
    const rates = [...new Set(picked.map((line) => line.unitPrice))];
    return { sheets, amount, rate: rates.length === 1 ? rates[0] : null };
  };
  const handPickedCount = (key: MasterMaterialKey): number => {
    const role = MASTER_MATERIAL_ROLE[key];
    if (!role) return 0;
    return rooms.reduce((count, room) => count + room.furniture.filter((item) => item.pricingMethod !== "rateConfigurationItem" && isHandPicked(item.materialOverrides?.[role])).length, 0);
  };
  return (
    <section className={cardClassName}>
      <div>
        <h3 className="text-sm font-bold text-text-strong">Whole home: plywood and laminates</h3>
        <p className="text-xs text-text-muted">Applied to every furniture in every room. A furniture you change one by one keeps its own choice.</p>
      </div>
      {MASTER_PICKERS.map(({ key, label, category }) => {
        const chosen = masterMaterials[key];
        const keptCount = handPickedCount(key);
        return (
          <div key={key} className="flex flex-col gap-1">
            {/* key: the picker opens again on the saved item's category once the saved choice is loaded. */}
            {/* <MaterialPicker key={`${key}-${chosen?.materialType ?? ""}`} organizationId ... */}
            {/* The saved item's id is in the key too: after a save the picker opens again on the saved choice. */}
            <MaterialPicker key={`${key}-${chosen?.materialType ?? ""}-${chosen?.rateConfigurationItemId ?? ""}`} organizationId={organizationId} label={label} defaultCategory={category} unit="squareFoot"
              current={chosen ? { ...choiceOf(chosen), category: chosen.materialType || category, imageUrl: chosen.textureImageUrl } : { id: null, name: "", unitPrice: 0, unit: "squareFoot" }}
              onPick={(picked) => onPickMaster(key, toMasterSelection(picked), replaceHandPicked)}
              onClear={() => onPickMaster(key, null, false)} />
            <div className="flex items-center justify-between gap-2 text-[11px] text-text-muted">
              <span>{MASTER_MATERIAL_ROLE[key] ? (keptCount > 0 && !replaceHandPicked ? `${keptCount} furniture chosen one by one keep their own` : "") : "Saved for the internal quote (not priced in the studio)"}</span>
              {/* The Clear link is now inside the dropdown (× and "Clear selection"). */}
              {/* {chosen && (
                <button type="button" onClick={() => onPickMaster(key, null, false)} className="font-semibold text-action-danger hover:underline">Clear</button>
              )} */}
            </div>
            {(() => {
              const total = sheetTotalOf(key);
              if (total.sheets <= 0) return null;
              if (key === "innerLaminate") return <p className="text-[11px] font-semibold text-text-strong">Whole home: {total.sheets} pc (one per plywood sheet, for the internal quote)</p>;
              return (
                <p className="text-[11px] font-semibold text-text-strong">
                  Whole home: {total.sheets} pc{total.rate != null ? ` × ${formatIndianRupees(total.rate)}` : ""} = {formatIndianRupees(total.amount)}
                  <span className="block font-normal text-text-muted">{total.sheets} × 32 sqft = {formatQuantity(total.sheets * 32)} sqft{total.rate == null ? " · different rates in different furniture" : ""}</span>
                </p>
              );
            })()}
          </div>
        );
      })}
      <label className="flex items-center gap-2 text-xs text-text-muted">
        <input type="checkbox" checked={replaceHandPicked} onChange={(changeEvent) => setReplaceHandPicked(changeEvent.target.checked)} />
        Also replace the furniture chosen one by one
      </label>
    </section>
  );
};

const toMasterSelection = (picked: MaterialSelection): MaterialSelection => ({ ...picked, appliedBy: "master" });

export const VariantMaterialPanel = ({ organizationId, rooms, selectedRoomKey,
  onSelectRoom, selection, onSelect, onApply, quote,
  // additionalCharges
  // , onChangeAdditionalCharges 
  masterMaterials, onPickMaster,
}: {
  organizationId: string;
  rooms: EditorRoom[];
  selectedRoomKey: string | null;
  onSelectRoom: (roomKey: string | null) => void;
  selection: EditorSelection;
  onSelect: (selection: EditorSelection) => void;
  onApply: (edit: VariantEdit) => void;
  quote: StudioQuote | null;
  /** Whole-home plywood / laminates; the section shows only when both are given. */
  masterMaterials?: StudioMasterMaterials;
  onPickMaster?: (key: MasterMaterialKey, selection: MaterialSelection | null, replaceHandPicked: boolean) => void;
  // additionalCharges: AdditionalCharge[];
  // onChangeAdditionalCharges: (next: AdditionalCharge[]) => void;   // ← new

}) => {
  const [applyToAllFurniture, setApplyToAllFurniture] = useState(false);
  const [applyToSameType, setApplyToSameType] = useState(false);
  const room = rooms.find((candidate) => candidate.clientKey === selectedRoomKey) ?? null;
  const roomKey = room?.clientKey ?? "";

  const roomLines = quote?.rooms.find((entry) => entry.roomKey === room?.clientKey)?.lines ?? [];
  const lineByKey = (key: string) => roomLines.find((line) => line.lineKey === key);
  const lineByPrefix = (itemKey: string, rateKeyPrefix: string) => roomLines.find((line) => line.lineKey.startsWith(`${itemKey}-`) && line.rateKey.startsWith(rateKeyPrefix));
  const withLine = (choice: CurrentChoice, line: PricedLineInfo | undefined): CurrentChoice => ({
    ...choice,
    // line: line ? { quantity: line.quantity, unit: line.unit, unitPrice: line.unitPrice, amount: line.amount } : quote ? { quantity: 0, unit: choice.unit, unitPrice: choice.unitPrice, amount: 0 } : undefined,
    line: line ? { quantity: line.quantity, unit: line.unit, unitPrice: line.unitPrice, amount: line.amount, sheets: line.sheets ?? null, thickness: line.thickness ?? null } : quote ? { quantity: 0, unit: choice.unit, unitPrice: choice.unitPrice, amount: 0 } : undefined,
  });

  const renderTarget = () => {
    if (!room) return null;
    if (selection?.kind === "furniture") {
      const item = room.furniture.find((candidate) => candidate.clientKey === selection.clientKey);
      if (!item) return null;
      const furnitureKeys = applyToAllFurniture ? room.furniture.map((candidate) => candidate.clientKey) : [item.clientKey];

      const furnitureMaterialTotal =
        FURNITURE_ROLES.reduce((sum, { role }) => sum + (lineByPrefix(item.clientKey, ROLE_RATE_PREFIX[role])?.amount ?? 0), 0) +
        item.accessories.reduce((sum, accessory) => sum + Math.round((accessory.quantity || 1) * accessory.unitPrice * 100) / 100, 0);
      // Back panel only on closed units; factory fabrication shown in sqft and sheets.
      const furnitureRoles = FURNITURE_ROLES.filter(({ role }) => role !== "backPanel" || hasBackPanel(item.furnitureType) || Boolean(lineByPrefix(item.clientKey, "backPanel")));
      const fabricationLine = lineByKey(`${item.clientKey}-fabrication`);


      return (
        <>
          <section className={cardClassName}>
            {/* <h3 className="text-sm font-bold text-text-strong">{item.code} {item.furnitureType} · materials</h3> */}

            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-text-strong">{item.code} {item.furnitureType} · materials</h3>
              <span className="shrink-0 text-xs font-bold tabular-nums text-text-strong">{formatIndianRupees(furnitureMaterialTotal)}</span>
            </div>
            <label className="flex items-center gap-2 text-xs text-text-muted">
              <input type="checkbox" checked={applyToAllFurniture} onChange={(changeEvent) => setApplyToAllFurniture(changeEvent.target.checked)} />
              Apply my choices to all furniture in this room
            </label>


            {/* {furnitureMaterialTotal} */}
            {/* {FURNITURE_ROLES.map(({ role, label, category, unit }) => {
              const override = item.materialOverrides?.[role];
              const effective = override?.rateConfigurationItemId ? override : room.furnitureMaterials[role];
              return (
                <MaterialPicker key={`${item.clientKey}-${role}`} organizationId={organizationId} label={label} defaultCategory={category} unit={unit}
                  current={withLine(choiceOf(effective), lineByPrefix(item.clientKey, ROLE_RATE_PREFIX[role]))} onPick={(picked) => onApply({ kind: "furnitureMaterial", roomKey, furnitureKeys, role, selection: picked })} />
              );
            })} */}

            {/* {FURNITURE_ROLES.map(({ role, label, category, unit }) => { */}
            {furnitureRoles.map(({ role, label, category, unit }) => {
              const override = item.materialOverrides?.[role];
              const effective = override?.rateConfigurationItemId ? override : room.furnitureMaterials[role];
              // Outer laminate (shutterFinish): rate-config item gives price/name only; texture now comes
              // from the Material Library dropdown below. To revert, set isOuterLaminate to false.
              const isOuterLaminate = role === "shutterFinish";
              return (
                <div key={`${item.clientKey}-${role}`} className="flex flex-col gap-2">
                  <MaterialPicker organizationId={organizationId} label={label} defaultCategory={category} unit={unit}
                    current={withLine(choiceOf(effective), lineByPrefix(item.clientKey, ROLE_RATE_PREFIX[role]))}
                    //////////////////CHANGES STARTED //////////////////////////
                    quantity={{
                      isTyped: item.materialQuantities?.[role] != null,
                      onChange: (value) => onApply({ kind: "furnitureQuantity", roomKey, furnitureKeys: [item.clientKey], role, quantity: value }),
                    }}
                    /////////////////////////CHGNES ENDED/////////////////////////
                    onPick={(picked) => onApply({
                      kind: "furnitureMaterial", roomKey, furnitureKeys, role,
                      // LIBRARY TEXTURE: keep the library swatch image/id when only the rate item changes.
                      // Remove this ternary (just use `picked`) to let the rate item's own image win again.
                      selection: {
                        ...(isOuterLaminate ? { ...picked, textureImageUrl: effective.textureImageUrl, libraryDesignId: effective.libraryDesignId ?? null } : picked),
                        appliedBy: applyToAllFurniture ? "room" : "furniture",
                      },
                    })}
                    onClear={() => onApply({
                      kind: "furnitureMaterial", roomKey, furnitureKeys, role,
                      selection: { ...clearedSelection(unit), appliedBy: applyToAllFurniture ? "room" : "furniture" },
                    })}
                  />
                  {/* LIBRARY TEXTURE: remove this block to go back to rate-config-image-only */}
                  {isOuterLaminate && (
                    <LibrarySwatchSelect
                      organizationId={organizationId}
                      currentLibraryDesignId={effective.libraryDesignId ?? null}
                      currentImageUrl={effective.textureImageUrl}
                      onPick={(design) => onApply({ kind: "furnitureMaterial", roomKey, furnitureKeys, role, selection: { ...effective, textureImageUrl: design.imageUrl, libraryDesignId: design._id } })}
                    />
                  )}
                </div>
              );
            })}
            {fabricationLine && (
              <div className="rounded-lg border border-ash-light bg-ash-lighter/40 p-2 text-xs">
                <p className="font-bold uppercase tracking-wide text-text-muted">Factory fabrication</p>
                <p className="text-text-strong">{formatQuantity(fabricationLine.quantity / 32)} sheets × 32 sqft = {formatQuantity(fabricationLine.quantity)} sqft × {formatIndianRupees(fabricationLine.unitPrice)} = {formatIndianRupees(fabricationLine.amount)}</p>
                <p className="text-[11px] text-text-muted">{fabricationLine.working}</p>
              </div>
            )}
          </section>
          {/* <section className={cardClassName}>
            <h3 className="text-sm font-bold text-text-strong">Labour</h3>
            <LabourSelect organizationId={organizationId} onApply={(categoryName, ratePerSquareFoot) => onApply({ kind: "furnitureLabour", roomKey, furnitureKeys, categoryName, ratePerSquareFoot })} />
          </section> */}
          <section className={cardClassName}>
            <h3 className="text-sm font-bold text-text-strong">Extra materials and accessories</h3>
            {item.accessories.map((accessory, index) => (
              <div key={`${item.clientKey}-accessory-${index}`} className="flex flex-col gap-2 rounded-lg border border-ash-light p-2">
                <MaterialPicker organizationId={organizationId} label={accessory.label || accessory.accessoryType} defaultCategory={accessory.accessoryType === "customMaterial" ? "" : accessory.accessoryType} unit="piece"
                  current={withLine(choiceOf(accessory), { quantity: accessory.quantity || 1, unit: "piece", unitPrice: accessory.unitPrice, amount: Math.round((accessory.quantity || 1) * accessory.unitPrice * 100) / 100 })}
                  onPick={(picked) => onApply({ kind: "accessory", roomKey, furnitureKey: item.clientKey, index, selection: picked })}
                  onClear={() => onApply({ kind: "accessory", roomKey, furnitureKey: item.clientKey, index, remove: true })} 
                  />
                <div className="flex items-center justify-between gap-2 text-xs text-text-muted">
                  <label className="flex items-center gap-2">Qty
                    <input type="number" min={1} value={accessory.quantity || 1}
                      onChange={(changeEvent) => onApply({ kind: "accessory", roomKey, furnitureKey: item.clientKey, index, quantity: Math.max(1, Number(changeEvent.target.value) || 1) })}
                      className="w-16 rounded-md border border-gray-300 px-2 py-1 text-xs" />
                  </label>
                  <button type="button" onClick={() => onApply({ kind: "accessory", roomKey, furnitureKey: item.clientKey, index, remove: true })} className="font-semibold text-action-danger hover:underline">Remove</button>
                </div>
              </div>
            ))}
            <MaterialPicker key={`add-${item.clientKey}-${item.accessories.length}`} organizationId={organizationId} label="Add another material" defaultCategory="" unit="piece" current={null}
              onPick={(picked) => onApply({ kind: "accessory", roomKey, furnitureKey: item.clientKey, index: null, selection: picked })} />
          </section>
        </>
      );
    }
    if (selection?.kind === "wall") {
      const wall = room.walls.find((candidate) => candidate.label === selection.wallLabel);
      if (!wall) return null;
      return (
        <section className={cardClassName}>
          <h3 className="text-sm font-bold text-text-strong">Wall {wall.label}</h3>
          {wall.layers.map((layer, layerIndex) => (
            <MaterialPicker key={`${room.clientKey}-${wall.label}-${layerIndex}`} organizationId={organizationId}
              label={`${layer.layerType}${wall.layers.length > 1 ? ` (layer ${layerIndex + 1})` : ""}`} defaultCategory={WALL_CATEGORY[layer.layerType] ?? ""} unit="squareFoot"
              current={withLine(choiceOf(layer), lineByKey(`${wall.label}-${layer._id ?? layerIndex}`))}
              onPick={(picked) => onApply({ kind: "wallLayer", roomKey, wallLabel: wall.label, layerIndex, selection: picked })}
              onClear={() => onApply({ kind: "wallLayer", roomKey, wallLabel: wall.label, layerIndex, selection: clearedSelection("squareFoot") })} />
          ))}
        </section>
      );
    }
    if (selection?.kind === "floor") {
      return (
        <section className={cardClassName}>
          <h3 className="text-sm font-bold text-text-strong">Floor</h3>
          {room.floor.finishType === "existing" && <p className="text-xs text-text-muted">The floor finish is "Existing", so it is not priced. Choose a floor finish in the studio design first.</p>}
          <MaterialPicker key={`${roomKey}-floor`} organizationId={organizationId} label="Floor finish" defaultCategory="floor tiles" unit="squareFoot" current={withLine(choiceOf(room.floor), lineByKey("floor"))}
            onPick={(picked) => onApply({ kind: "floor", roomKey, part: "floor", selection: picked })} 
            onClear={() => onApply({ kind: "floor", roomKey, part: "floor", selection: clearedSelection("squareFoot") })} 
            />
          {room.floor.skirting.material !== "none" && (
            <MaterialPicker key={`${roomKey}-skirting`} organizationId={organizationId} label="Skirting" defaultCategory="skirting" unit="runningFoot" current={withLine(choiceOf(room.floor.skirting), lineByKey("skirting"))}
              onPick={(picked) => onApply({ kind: "floor", roomKey, part: "skirting", selection: picked })} 
              onClear={() => onApply({ kind: "floor", roomKey, part: "skirting", selection: clearedSelection("runningFoot") })} 
              />
          )}
        </section>
      );
    }
    if (selection?.kind === "ceiling") {
      if (room.ceiling.ceilingType === "none") return <p className="text-xs text-text-muted">This room has no false ceiling.</p>;
      return (
        <section className={cardClassName}>
          <h3 className="text-sm font-bold text-text-strong">Ceiling</h3>
          <MaterialPicker key={`${roomKey}-ceiling`} organizationId={organizationId} label="False ceiling" defaultCategory="false ceiling" unit="squareFoot" current={withLine(choiceOf(room.ceiling), lineByKey("ceiling"))}
            onPick={(picked) => onApply({ kind: "ceiling", roomKey, part: "ceiling", selection: picked })}
            onClear={() => onApply({ kind: "ceiling", roomKey, part: "ceiling", selection: clearedSelection("squareFoot") })} 
            />
          {room.ceiling.hasCoveLight && (
            // <MaterialPicker key={`${roomKey}-cove`} organizationId={organizationId} label="Cove light" defaultCategory="cove light" unit="runningFoot" current={withLine(choiceOf(room.ceiling.coveLight), lineByKey("cove"))}
            <MaterialPicker key={`${roomKey}-cove`} organizationId={organizationId} label="Cove light" defaultCategory="cove light" unit="piece" current={withLine(choiceOf(room.ceiling.coveLight), lineByKey("cove"))}
              onPick={(picked) => onApply({ kind: "ceiling", roomKey, part: "coveLight", selection: picked })}
              onClear={() => onApply({ kind: "ceiling", roomKey, part: "coveLight", selection: clearedSelection("piece") })} 
              />
          )}
        </section>
      );
    }


    // if (selection?.kind === "light") {
    //   const light = room.lights.find((candidate) => candidate.clientKey === selection.clientKey);
    //   if (!light) return null;
    //   const entry = LIGHT_CATALOG[light.lightType];
    //   // const lightUnit: "piece" | "runningFoot" = light.unit === "runningFoot" ? "runningFoot" : "piece";
    //   const lightUnit: "piece" | "runningFoot" = entry.hasLength ? "runningFoot" : "piece"; // fixed by fitting type, not by light.unit

    //   const lightKeys = applyToSameType ? room.lights.filter((candidate) => candidate.lightType === light.lightType).map((candidate) => candidate.clientKey) : [light.clientKey];
    //   return (
    //     <section className={cardClassName}>
    //       <h3 className="text-sm font-bold text-text-strong">{entry.displayName}</h3>
    //       <label className="flex items-center gap-2 text-xs text-text-muted">
    //         <input type="checkbox" checked={applyToSameType} onChange={(changeEvent) => setApplyToSameType(changeEvent.target.checked)} />
    //         Apply to all {entry.displayName.toLowerCase()} lights in this room
    //       </label>

    //       {/* <div className="flex flex-wrap items-center gap-2 text-xs text-text-muted">
    //         <label className="flex items-center gap-1">Quantity
    //           <input type="number" min={0.25} step={0.25} value={light.quantity || 1}
    //             onChange={(changeEvent) => onApply({ kind: "lightQuantity", roomKey, lightKeys, quantity: Math.max(0.25, Number(changeEvent.target.value) || 1), unit: lightUnit })}
    //             className="w-20 rounded-md border border-gray-300 px-2 py-1 text-xs" />
    //         </label>
    //         <select value={lightUnit} aria-label="Priced per"
    //           onChange={(changeEvent) => onApply({ kind: "lightQuantity", roomKey, lightKeys, quantity: light.quantity || 1, unit: changeEvent.target.value as "piece" | "runningFoot" })}
    //           className="rounded-md border border-gray-300 px-2 py-1 text-xs">
    //           <option value="piece">pieces</option>
    //           <option value="runningFoot">running feet</option>
    //         </select>
    //         {entry.hasLength && (
    //           <button type="button" onClick={() => onApply({ kind: "lightQuantity", roomKey, lightKeys, quantity: light.lengthInRunningFeet, unit: "runningFoot" })} className="font-semibold text-action-primary hover:underline">
    //             Use the light's length ({light.lengthInRunningFeet} ft)
    //           </button>
    //         )}
    //       </div> */}

    //       {/* the new one  */}
    //       <div className="flex flex-wrap items-center gap-2 text-xs text-text-muted">
    //         <label className="flex items-center gap-1">
    //           {entry.hasLength ? "Length (ft)" : "Quantity"}
    //           <input
    //             type="number" min={entry.hasLength ? 0.25 : 1} step={entry.hasLength ? 0.25 : 1} value={light.quantity || 1}
    //             onChange={(e) => onApply({ kind: "lightQuantity", roomKey, lightKeys, quantity: Math.max(entry.hasLength ? 0.25 : 1, Number(e.target.value) || 1), unit: lightUnit })}
    //             className="w-20 rounded-md border border-gray-300 px-2 py-1 text-xs"
    //           />
    //         </label>
    //         {/* no more unit <select> — it's fixed by the fitting type */}
    //         {/* {entry.hasLength && (
    //           <button type="button" onClick={() => onApply({ kind: "lightQuantity", roomKey, lightKeys, quantity: light.lengthInRunningFeet, unit: "runningFoot" })} className="font-semibold text-action-primary hover:underline">
    //             Use the light's length ({light.lengthInRunningFeet} ft)
    //           </button>
    //         )} */}
    //       </div>


    //       <MaterialPicker key={`${light.clientKey}-fitting`} organizationId={organizationId} label="Fitting" defaultCategory="lights" unit={lightUnit}
    //         current={withLine(choiceOf(light), lineByKey(light.clientKey))}
    //         onPick={(picked) => onApply({ kind: "light", roomKey, lightKeys, part: "fitting", selection: picked })} />
    //       <MaterialPicker key={`${light.clientKey}-wiring`} organizationId={organizationId} label="Wiring" defaultCategory="wiring" unit="piece"
    //         current={withLine(choiceOf(light.wiring), lineByKey(`${light.clientKey}-wiring`))}
    //         onPick={(picked) => onApply({ kind: "light", roomKey, lightKeys, part: "wiring", selection: picked })} />
    //     </section>
    //   );
    // }

    if (selection?.kind === "light") {
      const light = room.lights.find((candidate) => candidate.clientKey === selection.clientKey);
      if (!light) return null;
      const entry = LIGHT_CATALOG[light.lightType];

      const lightKeys = applyToSameType ? room.lights.filter((candidate) => candidate.lightType === light.lightType).map((candidate) => candidate.clientKey) : [light.clientKey];
      return (
        <section className={cardClassName}>
          <h3 className="text-sm font-bold text-text-strong">{entry.displayName}</h3>
          <label className="flex items-center gap-2 text-xs text-text-muted">
            <input type="checkbox" checked={applyToSameType} onChange={(changeEvent) => setApplyToSameType(changeEvent.target.checked)} />
            Apply to all {entry.displayName.toLowerCase()} lights in this room
          </label>

          <div className="flex flex-wrap items-center gap-2 text-xs text-text-muted">
            <label className="flex items-center gap-1">
              Quantity
              <input
                type="number" min={1} step={1} value={light.quantity || 1}
                onChange={(e) => onApply({ kind: "lightQuantity", roomKey, lightKeys, unit: "piece", quantity: Math.max(1, Math.round(Number(e.target.value) || 1)) })}
                className="w-20 rounded-md border border-gray-300 px-2 py-1 text-xs"
              />
            </label>
          </div>

          <MaterialPicker key={`${light.clientKey}-fitting`} organizationId={organizationId} label="Fitting" defaultCategory="lights" unit="piece"
            current={withLine(choiceOf(light), lineByKey(light.clientKey))}
            onPick={(picked) => onApply({ kind: "light", roomKey, lightKeys, part: "fitting", selection: picked })} 
            onClear={() => onApply({ kind: "light", roomKey, lightKeys, part: "fitting", selection: clearedSelection("piece") })} />

          <MaterialPicker key={`${light.clientKey}-wiring`} organizationId={organizationId} label="Wiring" defaultCategory="wiring" unit="piece"
            current={withLine(choiceOf(light.wiring), lineByKey(`${light.clientKey}-wiring`))}
            onPick={(picked) => onApply({ kind: "light", roomKey, lightKeys, part: "wiring", selection: picked })} 
            onClear={() => onApply({ kind: "light", roomKey, lightKeys, part: "wiring", selection: clearedSelection("piece") })} />
        </section>
      );
    }

    if (selection?.kind === "electricalPoint") {
      const point = room.electricalPoints.find((candidate) => candidate.clientKey === selection.clientKey);
      if (!point) return null;
      const pointKeys = applyToSameType ? room.electricalPoints.filter((candidate) => candidate.pointType === point.pointType).map((candidate) => candidate.clientKey) : [point.clientKey];
      return (
        <section className={cardClassName}>
          <h3 className="text-sm font-bold text-text-strong">{point.pointType} (wall {point.wallLabel})</h3>
          <label className="flex items-center gap-2 text-xs text-text-muted">
            <input type="checkbox" checked={applyToSameType} onChange={(changeEvent) => setApplyToSameType(changeEvent.target.checked)} />
            Apply to all points of this type in this room
          </label>
          <MaterialPicker key={point.clientKey} organizationId={organizationId} label="Product" defaultCategory="switches" unit="piece" current={withLine(choiceOf(point), lineByKey(point.clientKey))}
            onPick={(picked) => onApply({ kind: "point", roomKey, pointKeys, selection: picked })} 
            onClear={() => onApply({ kind: "point", roomKey, pointKeys, selection: clearedSelection("piece") })} />
        </section>
      );
    }
    if (selection?.kind === "opening") {
      const opening = room.openings.find((candidate) => candidate.clientKey === selection.openingKey);
      if (!opening) return null;
      const unit: PriceUnit = opening.openingType === "door" ? "piece" : "squareFoot";
      return (
        <section className={cardClassName}>
          <h3 className="text-sm font-bold text-text-strong">{opening.code || opening.openingType}</h3>
          <MaterialPicker key={opening.clientKey} organizationId={organizationId} label="Product" defaultCategory={opening.openingType === "door" ? "doors" : "windows"} unit={unit}
            current={withLine(opening.materialSelection ? choiceOf(opening.materialSelection) : { id: null, name: "", unitPrice: 0, unit }, lineByKey(`${opening.clientKey}-opening.${opening.openingType}`))}
            onPick={(picked) => onApply({ kind: "opening", roomKey, openingKey: opening.clientKey, selection: picked })} 
            onClear={() => onApply({ kind: "opening", roomKey, openingKey: opening.clientKey, selection: clearedSelection(unit) })} 
            />
        </section>
      );
    }
    if (selection?.kind === "decor") {
      const item = room.decorItems.find((candidate) => candidate.clientKey === selection.clientKey);
      if (!item) return null;
      return (
        <section className={cardClassName}>
          <h3 className="text-sm font-bold text-text-strong">{item.label || item.decorType}</h3>
          <MaterialPicker key={item.clientKey} organizationId={organizationId} label="Product" defaultCategory="decor" unit="piece" current={withLine(choiceOf(item), lineByKey(item.clientKey))}
            onPick={(picked) => onApply({ kind: "decor", roomKey, decorKey: item.clientKey, selection: picked })} 
            onClear={() => onApply({ kind: "decor", roomKey, decorKey: item.clientKey, selection: clearedSelection("piece") })} />
        </section>
      );
    }


    return <p className="rounded-xl border border-dashed border-ash-light bg-white p-4 text-center text-sm text-text-muted">Pick a furniture piece, wall, floor or ceiling here, or click it in the 3D view.</p>;
  };

  return (
    <div className="flex flex-col gap-4">
      <datalist id={CATEGORY_LIST_ID}>{CATEGORY_SUGGESTIONS.map((suggestion) => <option key={suggestion} value={suggestion} />)}</datalist>
      {/* {masterMaterials && onPickMaster && <MasterMaterialsSection organizationId={organizationId} rooms={rooms} masterMaterials={masterMaterials} onPickMaster={onPickMaster} />} */}
      {masterMaterials && onPickMaster && <MasterMaterialsSection organizationId={organizationId} rooms={rooms} masterMaterials={masterMaterials} onPickMaster={onPickMaster} quote={quote} />}
      <select value={room?.clientKey ?? ""} onChange={(changeEvent) => onSelectRoom(changeEvent.target.value || null)} className={selectClassName} aria-label="Room">
        <option value="">All rooms</option>
        {rooms.map((candidate) => <option key={candidate.clientKey} value={candidate.clientKey}>{candidate.name}</option>)}
      </select>
      {room ? (
        <select value={targetValueOf(selection)} onChange={(changeEvent) => onSelect(parseTarget(changeEvent.target.value))} className={selectClassName} aria-label="What to change">
          <option value="">What do you want to change?</option>
          {room.furniture.map((item) => <option key={item.clientKey} value={`furniture:${item.clientKey}`}>{item.code} {item.furnitureType}</option>)}
          {room.walls.map((wall) => <option key={wall.label} value={`wall:${wall.label}`}>Wall {wall.label}</option>)}
          {room.openings.map((opening) => <option key={opening.clientKey} value={`opening:${opening.clientKey}`}>{opening.code || opening.openingType}</option>)}
          {room.lights.map((light, index) => <option key={light.clientKey} value={`light:${light.clientKey}`}>{LIGHT_CATALOG[light.lightType].displayName} {index + 1}</option>)}
          {room.electricalPoints.map((point, index) => <option key={point.clientKey} value={`electricalPoint:${point.clientKey}`}>{point.pointType} {index + 1}</option>)}
          {room.decorItems.map((item) => <option key={item.clientKey} value={`decor:${item.clientKey}`}>{item.label || item.decorType}</option>)}
          <option value="floor">Floor and skirting</option>
          <option value="ceiling">Ceiling</option>
        </select>
      ) : (
        <p className="rounded-xl border border-dashed border-ash-light bg-white p-4 text-center text-sm text-text-muted">Pick a room here, or click it in the 3D view.</p>
      )}
      {renderTarget()}
      {room && <RoomSummary room={room} lineByKey={lineByKey} onSelect={onSelect} />}
      {/* Material total after the room-wise amounts: every included priced line of each room, then the whole home. */}
      {quote && quote.rooms.length > 0 && (
        <section className={cardClassName}>
          <h3 className="text-sm font-bold text-text-strong">Material total by room</h3>
          {quote.rooms.map((roomQuote) => {
            const materialAmount = roomQuote.lines.filter((line) => line.isIncluded && line.rateKey !== "fabrication.edgeBanding").reduce((total, line) => total + line.amount, 0);
            return (
              <p key={roomQuote.roomKey} className={`flex justify-between text-xs ${roomQuote.roomKey === room?.clientKey ? "font-bold text-text-strong" : "text-text-muted"}`}>
                <span>{roomQuote.roomName}</span><span className="tabular-nums">{formatIndianRupees(materialAmount)}</span>
              </p>
            );
          })}
          <p className="flex justify-between border-t border-ash-light pt-1 text-xs font-bold text-text-strong">
            <span>Total material</span>
            <span className="tabular-nums">{formatIndianRupees(quote.rooms.reduce((total, roomQuote) => total + roomQuote.lines.filter((line) => line.isIncluded && line.rateKey !== "fabrication.edgeBanding").reduce((sum, line) => sum + line.amount, 0), 0))}</span>
          </p>
          <p className="text-[11px] text-text-muted">At the material rates, before margin, labour, fabrication and GST.</p>
        </section>
      )}
      {/* <AdditionalChargesSection charges={additionalCharges} onChange={onChangeAdditionalCharges} /> */}
    </div>
  );
};