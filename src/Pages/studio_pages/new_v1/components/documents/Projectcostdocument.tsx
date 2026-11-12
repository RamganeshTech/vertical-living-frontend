import { Download } from "lucide-react";
import { FURNITURE_CATALOG } from "../../catalog/furnitureCatalog";
import { PRICE_UNIT_LABELS } from "../../catalog/rateCatalog";
import type { EditorRoom } from "../../editor/editorModel";
import { QUOTE_CATEGORY_LABELS } from "../../pricing/studioPricing";
import type { QuoteCategory, StudioQuote } from "../../pricing/studioPricing";
import { formatIndianRupees } from "../../utils/studioFormatters";
import { furnitureLabourArea } from "../../formula/labourFormula";

interface CostLine {
  itemNo: string;
  description: string;
  detail: string;
  quantity: number;
  unit: string;
  rate: number;
  amount: number;
  isSample: boolean;
  isMissing: boolean;
}

interface CostSection {
  key: string;
  letter: string;
  title: string;
  lines: CostLine[];
  subtotal: number;
}

const round2 = (value: number) => Math.round(value * 100) / 100;
const formatQuantity = (quantity: number) => quantity.toLocaleString("en-IN", { maximumFractionDigits: 2 });

/** Which Project cost section a furniture-level QuoteLine belongs in, by its real rateKey (from furnitureBreakdownRequests). */
type FurnitureBucket = "boards" | "finishes" | "vendor" | "hardware" | "other";
// const classifyFurnitureLine = (rateKey: string): FurnitureBucket => {
//   if (rateKey === "") return "vendor"; // whole unit priced as a catalogue product
//   if (rateKey.startsWith("carcass.") || rateKey === "backPanel" || rateKey === "plinth") return "boards";
//   if (rateKey.startsWith("shutter.")) return "finishes";
//   if (rateKey.startsWith("countertop.")) return "vendor";
//   if (rateKey === "hinge" || rateKey === "drawerChannel" || rateKey.startsWith("handle.") || rateKey === "hangingRod" || rateKey.startsWith("accessory.")) return "hardware";
//   return "other";
// };


// after
const classifyFurnitureLine = (rateKey: string): FurnitureBucket => {
  if (rateKey === "") return "vendor"; // whole unit priced as a catalogue product
  if (rateKey === "backPanel" || rateKey === "plinth") return "boards"; // carcass. is handled separately by boardCostLines (named "Plywood")
  if (rateKey.startsWith("shutter.")) return "finishes";
  if (rateKey.startsWith("countertop.")) return "vendor";
  if (rateKey === "hinge" || rateKey === "drawerChannel" || rateKey.startsWith("handle.") || rateKey === "hangingRod" || rateKey.startsWith("accessory.")) return "hardware";
  return "other";
};

// after (new function)
/** Plywood lines from every furniture item's priceBreakdown, grouped by thickness + rate, shown simply as "Plywood". */
const boardCostLines = (rooms: EditorRoom[]): CostLine[] => {
  const grouped = new Map<string, CostLine>();
  for (const room of rooms) {
    for (const item of room.furniture) {
      for (const line of item.priceBreakdown) {
        if (line.sheetsRequired == null || line.thickness == null || line.totalPrice <= 0) continue;
        const key = `${line.thickness}|${line.unitPrice}`;
        const existing = grouped.get(key);
        if (existing) {
          existing.quantity = round2(existing.quantity + line.quantity);
          existing.amount = round2(existing.amount + line.totalPrice);
          continue;
        }
        grouped.set(key, {
          itemNo: "",
          description: "Plywood",
          detail: "",
          quantity: line.quantity,
          unit: "sqft",
          rate: line.unitPrice,
          amount: line.totalPrice,
          isSample: false,
          isMissing: line.unitPrice <= 0,
        });
      }
    }
  }
  return [...grouped.values()];
};

/** Furniture-category lines, grouped by material (rateKey + rate + description), real rate and amount, across the whole studio. */
const furnitureCostLines = (quote: StudioQuote, bucket: FurnitureBucket): CostLine[] => {
  const grouped = new Map<string, { description: string; quantity: number; unit: string; rate: number; amount: number; origin: string }>();
  for (const roomQuote of quote.rooms) {
    for (const line of roomQuote.lines) {
      if (line.category !== "furniture" || classifyFurnitureLine(line.rateKey) !== bucket || !line.isIncluded || line.amount <= 0) continue;
      // label is pushed as `${unit code and name}: ${material description}`; the part after the colon is the material itself.
      const description = line.rateKey === "" ? line.label : (line.label.split(": ").slice(1).join(": ") || line.label);
      const key = `${line.rateKey}|${description}|${line.unitPrice}`;
      const existing = grouped.get(key);
      if (existing) {
        existing.quantity = round2(existing.quantity + line.quantity);
        existing.amount = round2(existing.amount + line.amount);
        continue;
      }
      grouped.set(key, { description, quantity: line.quantity, unit: PRICE_UNIT_LABELS[line.unit] ?? line.unit, rate: line.unitPrice, amount: line.amount, origin: line.origin });
    }
  }
  return [...grouped.values()].map((group) => ({ itemNo: "", description: group.description, detail: "", quantity: group.quantity, unit: group.unit, rate: group.rate, amount: group.amount, isSample: group.origin === "sample", isMissing: group.origin === "missing" }));
};

/** Carpenter labour: one row per priced furniture unit, the same sqft area and rate the quote itself was priced with. */
const labourCostLines = (rooms: EditorRoom[]): CostLine[] =>
  rooms.flatMap((room) =>
    room.furniture
      .filter((item) => item.labourCost > 0)
      .map((item) => {
        const entry = FURNITURE_CATALOG[item.furnitureType];
        const area = furnitureLabourArea(item.furnitureType, item.width, item.height, item.depth);
        return {
          itemNo: "",
          description: `${room.name} ${item.code} · ${entry?.displayName ?? item.furnitureType}`,
          detail: item.labourCategoryName || "No labour category set",
          quantity: round2(area),
          unit: "sqft",
          rate: item.labourRatePerSquareFoot,
          amount: item.labourCost,
          isSample: false,
          isMissing: !item.labourCategoryName || item.labourRatePerSquareFoot <= 0,
        };
      }),
  );

/** Everything that isn't furniture (walls, floor, ceiling, openings, lighting, electrical, loose items): the same
 * priced lines the quotation shows, grouped by material across every room, real rate and amount. */
const categoryCostLines = (quote: StudioQuote, category: QuoteCategory): CostLine[] => {
  const grouped = new Map<string, { description: string; quantity: number; unit: string; rate: number; amount: number; origin: string }>();
  for (const roomQuote of quote.rooms) {
    for (const line of roomQuote.lines) {
      if (line.category !== category || !line.isIncluded || line.amount <= 0) continue;
      const key = `${line.label}|${line.unitPrice}|${line.unit}`;
      const existing = grouped.get(key);
      if (existing) {
        existing.quantity = round2(existing.quantity + line.quantity);
        existing.amount = round2(existing.amount + line.amount);
        continue;
      }
      grouped.set(key, { description: line.label, quantity: line.quantity, unit: PRICE_UNIT_LABELS[line.unit] ?? line.unit, rate: line.unitPrice, amount: line.amount, origin: line.origin });
    }
  }
  return [...grouped.values()].map((group) => ({ itemNo: "", description: group.description, detail: "", quantity: group.quantity, unit: group.unit, rate: group.rate, amount: group.amount, isSample: group.origin === "sample", isMissing: group.origin === "missing" }));
};

const OTHER_CATEGORIES: QuoteCategory[] = ["walls", "floor", "ceiling", "openings", "lighting", "electrical", "decor"];

// const buildProjectCostSections = (rooms: EditorRoom[], quote: StudioQuote): CostSection[] => {
//   const raw: { key: string; title: string; lines: CostLine[] }[] = [
//     { key: "boards", title: "Boards", lines: furnitureCostLines(quote, "boards") },
const buildProjectCostSections = (rooms: EditorRoom[], quote: StudioQuote): CostSection[] => {
  const raw: { key: string; title: string; lines: CostLine[] }[] = [
    { key: "boards", title: "Boards", lines: [...boardCostLines(rooms), ...furnitureCostLines(quote, "boards")] },
    { key: "finishes", title: "Shutter and door finishes", lines: furnitureCostLines(quote, "finishes") },
    { key: "vendor", title: "Vendor products and worktops", lines: furnitureCostLines(quote, "vendor") },
    { key: "hardware", title: "Hardware and accessories", lines: furnitureCostLines(quote, "hardware") },
    { key: "otherFurniture", title: "Other furniture costs", lines: furnitureCostLines(quote, "other") },
    { key: "labour", title: "Carpenter labour (site)", lines: labourCostLines(rooms) },
    ...OTHER_CATEGORIES.map((category) => ({ key: category, title: QUOTE_CATEGORY_LABELS[category], lines: categoryCostLines(quote, category) })),
  ];
  return raw
    .filter((section) => section.lines.length > 0)
    .map((section, index) => {
      const letter = String.fromCharCode(65 + index);
      const lines = section.lines.map((line, lineIndex) => ({ ...line, itemNo: `${letter}${lineIndex + 1}` }));
      return { ...section, letter, lines, subtotal: round2(lines.reduce((sum, line) => sum + line.amount, 0)) };
    });
};

const csvCell = (value: string | number): string => {
  const text = String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

const projectCostToCsv = (sections: CostSection[], total: number): string =>
  [
    ["Item", "Description", "Detail", "Qty", "Unit", "Rate", "Amount"],
    ...sections.flatMap((section) => [
      [`${section.letter}. ${section.title}`, "", "", "", "", "", ""],
      ...section.lines.map((line) => [line.itemNo, line.description, line.detail, line.quantity, line.unit, line.rate, line.amount]),
      ["", `Subtotal ${section.letter}`, "", "", "", "", section.subtotal],
    ]),
    ["", "TOTAL COST (before margin and GST)", "", "", "", "", total],
  ]
    .map((row) => row.map(csvCell).join(","))
    .join("\n");

interface ProjectCostDocumentProps {
  rooms: EditorRoom[];
  quote: StudioQuote;
  quoteNo: string;
}

/** The internal cost working: materials (by real rate, no sample pricing hidden), factory-priced finishes and
 * carpenter labour, all from the same 3D design the quote itself is priced from. Before margin and GST — not the
 * client quotation; see the Quotation tab for that. */
export const ProjectCostDocument = ({ rooms, quote, quoteNo }: ProjectCostDocumentProps) => {
  const sections = buildProjectCostSections(rooms, quote);
  const total = round2(sections.reduce((sum, section) => sum + section.subtotal, 0));
  const allLines = sections.flatMap((section) => section.lines);
  const sampleCount = allLines.filter((line) => line.isSample).length;
  const missingCount = allLines.filter((line) => line.isMissing).length;

  const downloadCsv = () => {
    const url = URL.createObjectURL(new Blob(["﻿" + projectCostToCsv(sections, total)], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `${quoteNo}-project-cost.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (sections.length === 0) return <p className="rounded-lg bg-white p-4 text-sm text-slate-600">No modular units in this studio yet.</p>;

  return (
    <article className="mx-auto max-w-[210mm] space-y-4 bg-white p-6 text-[12px] text-slate-900 print:p-0">
      <header className="flex flex-wrap items-start justify-between gap-2 border-b-4 border-indigo-600 pb-2">
        <div>
          <h1 className="text-lg font-black">Project cost · {quoteNo}</h1>
          <p className="text-[11px] text-slate-600">Materials, finishes and carpenter labour, from the 3D design · before margin and GST</p>
        </div>
        <button type="button" onClick={downloadCsv} className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 print:hidden">
          <Download size={14} aria-hidden="true" /> Excel (CSV)
        </button>
      </header>

      {(sampleCount > 0 || missingCount > 0) && (
        <p className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-[11px] text-amber-800">
          {sampleCount > 0 && <>{sampleCount} line{sampleCount === 1 ? "" : "s"} use sample rates (not your configured prices). </>}
          {missingCount > 0 && <>{missingCount} line{missingCount === 1 ? "" : "s"} have no rate set yet.</>}
        </p>
      )}

      <section className="break-inside-avoid rounded-lg border border-slate-200">
        <h2 className="border-b border-slate-200 px-3 py-1.5 text-xs font-extrabold uppercase tracking-wide text-slate-600">Summary</h2>
        <div className="divide-y divide-slate-100">
          {sections.map((section) => (
            <div key={section.key} className="flex items-baseline justify-between px-3 py-1">
              <span><span className="mr-1.5 font-bold text-indigo-700">{section.letter}</span>{section.title}</span>
              <span className="tabular-nums font-semibold">{formatIndianRupees(section.subtotal)}</span>
            </div>
          ))}
          <div className="flex items-baseline justify-between bg-slate-900 px-3 py-1.5 font-black text-white">
            <span>Total cost</span>
            <span className="tabular-nums">{formatIndianRupees(total)}</span>
          </div>
        </div>
      </section>

      {sections.map((section) => (
        <section key={section.key} className="break-inside-avoid">
          <h2 className="mb-1 text-sm font-extrabold">
            <span className="text-indigo-700">{section.letter}.</span> {section.title}
          </h2>
          <table className="w-full border-collapse text-[11px]">
            <thead>
              <tr className="text-left text-[10px] uppercase text-slate-500">
                <th className="py-1 pr-1">No.</th>
                <th className="py-1">Item and specification</th>
                <th className="py-1 text-right">Qty</th>
                <th className="py-1 text-right">Rate</th>
                <th className="py-1 text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {section.lines.map((line) => (
                <tr key={line.itemNo} className="border-t border-slate-100 align-top">
                  <td className="py-1 pr-1 font-mono text-[10px] text-slate-500">{line.itemNo}</td>
                  <td className="py-1">
                    <span className="font-semibold">{line.description}</span>
                    {line.detail && <span className="block text-[10px] text-slate-600">{line.detail}</span>}
                  </td>
                  <td className="whitespace-nowrap py-1 text-right tabular-nums">{formatQuantity(line.quantity)} {line.unit}</td>
                  <td className="whitespace-nowrap py-1 text-right tabular-nums">
                    {formatIndianRupees(line.rate)}
                    {line.isSample && <span className="ml-1 rounded bg-amber-100 px-1 text-[8.5px] font-bold uppercase text-amber-700">Sample</span>}
                    {line.isMissing && <span className="ml-1 rounded bg-red-100 px-1 text-[8.5px] font-bold uppercase text-red-700">No rate</span>}
                  </td>
                  <td className="whitespace-nowrap py-1 text-right font-semibold tabular-nums">{formatIndianRupees(line.amount)}</td>
                </tr>
              ))}
              <tr className="border-t-2 border-slate-300 font-bold">
                <td className="py-1" colSpan={4}>Subtotal {section.letter}</td>
                <td className="py-1 text-right tabular-nums">{formatIndianRupees(section.subtotal)}</td>
              </tr>
            </tbody>
          </table>
        </section>
      ))}
    </article>
  );
};