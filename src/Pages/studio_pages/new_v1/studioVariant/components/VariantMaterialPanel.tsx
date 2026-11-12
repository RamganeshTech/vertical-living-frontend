import { useEffect, useRef, useState } from "react";
// import { useGetLabourRateConfigCategories, useGetSingleLabourCostByCategoryName } from "../../../../../apiList/Quote Api/RateConfig Api/labourRateconfigApi";
import type { EditorRoom } from "../../editor/editorModel";
import type { EditorSelection } from "../../hooks/useStudioEditor";
import type { FurnitureMaterials, MaterialSelection, PriceUnit } from "../../types/studio.types";
import { formatIndianRupees } from "../../utils/studioFormatters";
import type { MaterialOption } from "../types/studioVariant.types";
import { useVariantMaterialOptions } from "../hooks/useVariantMaterialOptions";
import type { VariantEdit } from "../utils/variantEdits";
import { LIGHT_CATALOG } from "../../catalog/lightingCatalog";
import type { QuoteLine, StudioQuote } from "../../pricing/studioPricing";
import { useGetLibraryDesignsForDropdown } from "../../../../../apiList/libraryDesign_api/librarydesignApi";

/** Starting category names. The user can type any category; change these to match your material categories. */
const FURNITURE_ROLES: { role: keyof FurnitureMaterials; label: string; category: string; unit: PriceUnit }[] = [
  { role: "carcassBoard", label: "Carcass board", category: "plywood", unit: "squareFoot" },
  // { role: "backPanel", label: "Back panel", category: "plywood", unit: "squareFoot" },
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

interface PricedLineInfo { quantity: number; unit: PriceUnit; unitPrice: number; amount: number }
interface CurrentChoice { id: string | null; name: string; unitPrice: number; unit: PriceUnit; line?: PricedLineInfo }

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



const SwatchSelect = ({ organizationId, category, unit, currentId, onPick }: {
  organizationId: string; category: string; unit: PriceUnit; currentId: string | null; onPick: (selection: MaterialSelection) => void;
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

  return (
    <div ref={containerRef} className="relative">
      <button type="button" onClick={() => setIsOpen((open) => !open)} aria-expanded={isOpen} className={`${selectClassName} flex items-center gap-2 text-left`}>
        {current?.imageUrl ? <img src={current.imageUrl} alt="" className="h-8 w-8 rounded object-cover" /> : <span className="h-8 w-8 rounded bg-ash-lighter" />}
        <span className="min-w-0 flex-1 truncate">
          {current ? current.label : isLoading ? "Loading…" : options.length ? `Choose from ${options.length} items` : `No items in "${category}"`}
        </span>
      </button>
      {isOpen && (
        // <div className="absolute left-0 right-0 z-20 mt-1 rounded-xl border border-ash-light bg-white p-2 shadow-lg">
        <div className="absolute left-0 right-0 z-50 mt-1 rounded-xl border border-ash-light bg-white p-2 shadow-lg">
          <input value={searchText} onChange={(changeEvent) => setSearchText(changeEvent.target.value)} placeholder="Search" className="w-full rounded-md border border-gray-300 px-2 py-1.5 text-sm outline-none focus:ring-2 focus:ring-action-primary" />
          <div className="mt-2 grid max-h-72 grid-cols-3 gap-2 overflow-y-auto">
            {visibleOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => { onPick(toSelection(option, category)); setIsOpen(false); }}
                className={`flex flex-col gap-1 rounded-lg border p-1.5 text-left text-[11px] hover:border-action-primary ${option.value === currentId ? "border-action-primary" : "border-ash-light"}`}
              >
                {option.imageUrl ? <img src={option.imageUrl} alt="" loading="lazy" className="h-16 w-full rounded object-cover" /> : <span className="h-16 w-full rounded bg-ash-lighter" />}
                <span className="line-clamp-2 font-semibold text-text-strong">{option.label}</span>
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
const MaterialPicker = ({ organizationId, label, defaultCategory, unit, current, onPick }: {
  organizationId: string; label: string; defaultCategory: string; unit: PriceUnit; current: CurrentChoice | null; onPick: (selection: MaterialSelection) => void;
}) => {
  const [typedCategory, setTypedCategory] = useState(defaultCategory);
  const [category, setCategory] = useState(defaultCategory);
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
      {category && <SwatchSelect organizationId={organizationId} category={category} unit={unit} currentId={current?.id ?? null} onPick={onPick} />}

      {current && (
        <p className="text-xs text-text-muted">
          {!current.id
            ? "Not chosen yet, so not priced"
            : current.line
              ? `${current.name} — ${formatQuantity(current.line.quantity)} ${UNIT_SHORT[current.line.unit] ?? current.line.unit} × ${formatIndianRupees(current.line.unitPrice)} = ${formatIndianRupees(current.line.amount)}`
              : `${current.name} — ${formatIndianRupees(current.unitPrice)}/${UNIT_SHORT[current.unit] ?? current.unit}`}
        </p>
      )}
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

const choiceOf = (part: { rateConfigurationItemId: string | null; rateConfigurationItemName: string; unitPrice: number; unit: PriceUnit; productName?: string }): CurrentChoice => ({
  id: part.rateConfigurationItemId, name: part.productName || part.rateConfigurationItemName, unitPrice: part.unitPrice, unit: part.unit,
});



export const VariantMaterialPanel = ({ organizationId, rooms, selectedRoomKey,
  onSelectRoom, selection, onSelect, onApply, quote,
  // additionalCharges
  // , onChangeAdditionalCharges 
}: {
  organizationId: string;
  rooms: EditorRoom[];
  selectedRoomKey: string | null;
  onSelectRoom: (roomKey: string | null) => void;
  selection: EditorSelection;
  onSelect: (selection: EditorSelection) => void;
  onApply: (edit: VariantEdit) => void;
  quote: StudioQuote | null;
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
    line: line ? { quantity: line.quantity, unit: line.unit, unitPrice: line.unitPrice, amount: line.amount } : quote ? { quantity: 0, unit: choice.unit, unitPrice: choice.unitPrice, amount: 0 } : undefined,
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

            {FURNITURE_ROLES.map(({ role, label, category, unit }) => {
              const override = item.materialOverrides?.[role];
              const effective = override?.rateConfigurationItemId ? override : room.furnitureMaterials[role];
              // Outer laminate (shutterFinish): rate-config item gives price/name only; texture now comes
              // from the Material Library dropdown below. To revert, set isOuterLaminate to false.
              const isOuterLaminate = role === "shutterFinish";
              return (
                <div key={`${item.clientKey}-${role}`} className="flex flex-col gap-2">
                  <MaterialPicker organizationId={organizationId} label={label} defaultCategory={category} unit={unit}
                    current={withLine(choiceOf(effective), lineByPrefix(item.clientKey, ROLE_RATE_PREFIX[role]))}
                    onPick={(picked) => onApply({
                      kind: "furnitureMaterial", roomKey, furnitureKeys, role,
                      // LIBRARY TEXTURE: keep the library swatch image/id when only the rate item changes.
                      // Remove this ternary (just use `picked`) to let the rate item's own image win again.
                      selection: isOuterLaminate ? { ...picked, textureImageUrl: effective.textureImageUrl, libraryDesignId: effective.libraryDesignId ?? null } : picked,
                    })} />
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
                  onPick={(picked) => onApply({ kind: "accessory", roomKey, furnitureKey: item.clientKey, index, selection: picked })} />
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
              onPick={(picked) => onApply({ kind: "wallLayer", roomKey, wallLabel: wall.label, layerIndex, selection: picked })} />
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
            onPick={(picked) => onApply({ kind: "floor", roomKey, part: "floor", selection: picked })} />
          {room.floor.skirting.material !== "none" && (
            <MaterialPicker key={`${roomKey}-skirting`} organizationId={organizationId} label="Skirting" defaultCategory="skirting" unit="runningFoot" current={withLine(choiceOf(room.floor.skirting), lineByKey("skirting"))}
              onPick={(picked) => onApply({ kind: "floor", roomKey, part: "skirting", selection: picked })} />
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
            onPick={(picked) => onApply({ kind: "ceiling", roomKey, part: "ceiling", selection: picked })} />
          {room.ceiling.hasCoveLight && (
            // <MaterialPicker key={`${roomKey}-cove`} organizationId={organizationId} label="Cove light" defaultCategory="cove light" unit="runningFoot" current={withLine(choiceOf(room.ceiling.coveLight), lineByKey("cove"))}
            <MaterialPicker key={`${roomKey}-cove`} organizationId={organizationId} label="Cove light" defaultCategory="cove light" unit="piece" current={withLine(choiceOf(room.ceiling.coveLight), lineByKey("cove"))} 
              onPick={(picked) => onApply({ kind: "ceiling", roomKey, part: "coveLight", selection: picked })} />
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
            onPick={(picked) => onApply({ kind: "light", roomKey, lightKeys, part: "fitting", selection: picked })} />
          <MaterialPicker key={`${light.clientKey}-wiring`} organizationId={organizationId} label="Wiring" defaultCategory="wiring" unit="piece"
            current={withLine(choiceOf(light.wiring), lineByKey(`${light.clientKey}-wiring`))}
            onPick={(picked) => onApply({ kind: "light", roomKey, lightKeys, part: "wiring", selection: picked })} />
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
            onPick={(picked) => onApply({ kind: "point", roomKey, pointKeys, selection: picked })} />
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
            onPick={(picked) => onApply({ kind: "opening", roomKey, openingKey: opening.clientKey, selection: picked })} />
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
            onPick={(picked) => onApply({ kind: "decor", roomKey, decorKey: item.clientKey, selection: picked })} />
        </section>
      );
    }


    return <p className="rounded-xl border border-dashed border-ash-light bg-white p-4 text-center text-sm text-text-muted">Pick a furniture piece, wall, floor or ceiling here, or click it in the 3D view.</p>;
  };

  return (
    <div className="flex flex-col gap-4">
      <datalist id={CATEGORY_LIST_ID}>{CATEGORY_SUGGESTIONS.map((suggestion) => <option key={suggestion} value={suggestion} />)}</datalist>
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
      {/* <AdditionalChargesSection charges={additionalCharges} onChange={onChangeAdditionalCharges} /> */}
    </div>
  );
};