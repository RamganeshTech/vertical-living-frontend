import { Download } from "lucide-react";
// import { FURNITURE_CATALOG } from "../../catalog/furnitureCatalog";
// import { isShutterFinishKind, SHUTTER_FINISHES } from "../../catalog/furnitureFinishCatalog";
import { PRICE_UNIT_LABELS } from "../../catalog/rateCatalog";
import type { EditorRoom } from "../../editor/editorModel";
import { QUOTE_CATEGORY_LABELS } from "../../pricing/studioPricing";
import type { QuoteCategory, StudioQuote } from "../../pricing/studioPricing";
import type { CutList } from "../../production/cutList";

interface BoqLine {
  itemNo: string;
  description: string;
  detail: string;
  brand: string;
  quantity: number;
  unit: string;
}

interface BoqSection {
  key: string;
  letter: string;
  title: string;
  lines: BoqLine[];
}

/** Units whose display label takes an "s" when the quantity isn't 1 (board sheets, hardware pairs/sets...). */
const PLURALISABLE_UNITS = new Set(["sheet", "pair", "set", "pack", "day"]);

const formatQuantity = (quantity: number) => quantity.toLocaleString("en-IN", { maximumFractionDigits: 2 });

const formatQty = (line: BoqLine) => `${formatQuantity(line.quantity)} ${line.unit}${PLURALISABLE_UNITS.has(line.unit) && line.quantity !== 1 ? "s" : ""}`;

/** One row per placed modular unit: code, type, size and finish. The board/shutter/hardware quantities that make
 * it up are listed separately below, from the same cut list the factory works off. */
// const furnitureLines = (rooms: EditorRoom[]): BoqLine[] =>
//   rooms.flatMap((room) =>
//     room.furniture
//       .filter((item) => item.totalPrice > 0)
//       .map((item) => {
//         const entry = FURNITURE_CATALOG[item.furnitureType];
//         const selection = item.shutterFinishOverride ?? room.furnitureMaterials.shutterFinish;
//         const finishKind = isShutterFinishKind(selection.materialType) ? selection.materialType : room.roomKind === "kitchen" ? "acrylic" : "laminateMatt";
//         const finish = SHUTTER_FINISHES[finishKind].displayName;
//         return {
//           itemNo: "",
//           description: `${room.name} ${item.code} · ${entry?.displayName ?? item.furnitureType}`,
//           detail: [`${Math.round(item.width)} × ${Math.round(item.height)} × ${Math.round(item.depth)} mm`, item.shutterType !== "open" ? finish : "Open front"].filter(Boolean).join(" · "),
//           brand: selection.productName ?? "",
//           quantity: 1,
//           unit: "no.",
//         };
//       }),
//   );

  


  // after
/** Plywood rows, grouped by thickness and brand, straight from every furniture item's priceBreakdown — not
 * the factory cut list. sheetsRequired and quantity (sqft) are summed across every item that uses that board. */
const plywoodLines = (rooms: EditorRoom[]): BoqLine[] => {
  const grouped = new Map<string, BoqLine & { totalSqft: number }>();
  for (const room of rooms) {
    for (const item of room.furniture) {
      for (const line of item.priceBreakdown) {
        if (line.sheetsRequired == null || line.thickness == null) continue;
        const brand = line.rateConfigurationItemName || "";
        const key = `${line.thickness}|${brand}`;
        const existing = grouped.get(key);
        if (existing) {
          existing.quantity += line.sheetsRequired;
          existing.totalSqft += line.quantity;
          continue;
        }
        grouped.set(key, {
          itemNo: "",
          description: `${line.thickness} mm plywood`,
          detail: "",
          brand,
          quantity: line.sheetsRequired,
          unit: "sheet",
          totalSqft: line.quantity,
        });
      }
    }
  }
  return [...grouped.values()].map(({ totalSqft, ...line }) => ({ ...line, detail: `${formatQuantity(totalSqft)} sqft total` }));
};

/** From the factory cut list: one row per board material, in whole sheets. */
// const boardLines = (cutList: CutList): BoqLine[] =>
//   cutList.boards.map((board) => ({
//     itemNo: "",
//     description: `${board.materialName}`,
//     detail: `${board.panelCount} panels cut · ${Math.round(board.yield * 100)}% sheet yield · ${board.edgeBandingMetres} m edge band`,
//     brand: "",
//     quantity: board.sheets.length,
//     unit: "sheet",
//   }));



/** From the factory cut list: shutters and drawer fronts grouped by finish, colour, brand and who makes them. */
const shutterLines = (cutList: CutList): BoqLine[] => {
  const grouped = new Map<string, BoqLine>();
  for (const line of cutList.shutters) {
    const key = `${line.finishName}|${line.colour}|${line.brandName}|${line.madeBy}|${line.kind}`;
    const existing = grouped.get(key);
    if (existing) {
      existing.quantity += line.quantity;
      continue;
    }
    grouped.set(key, {
      itemNo: "",
      description: line.finishName,
      detail: [line.madeBy === "inHouse" ? "In-house" : "Vendor order", line.kind === "drawerFront" ? "drawer fronts" : line.kind === "glassShutter" ? "glass shutters" : "shutters"].join(" · "),
      brand: line.brandName,
      quantity: line.quantity,
      unit: "no.",
    });
  }
  return [...grouped.values()];
};

/** From the factory cut list: hardware and accessories, already totalled across every unit. */
const hardwareLines = (cutList: CutList): BoqLine[] =>
  cutList.hardware.map((line) => ({
    itemNo: "",
    description: line.itemName,
    detail: line.usedIn.join(", "),
    brand: "",
    quantity: line.quantity,
    unit: line.unitName,
  }));

/** Everything that isn't modular furniture (walls, floor, ceiling, openings, lighting, electrical, loose items),
 * pulled from the same priced lines the quotation uses, grouped across all rooms, quantity only. */
const categoryLines = (quote: StudioQuote, category: QuoteCategory): BoqLine[] => {
  const grouped = new Map<string, BoqLine & { rooms: Set<string> }>();
  for (const roomQuote of quote.rooms) {
    for (const line of roomQuote.lines) {
      if (line.category !== category || !line.isIncluded || line.quantity <= 0) continue;
      const key = `${line.label}|${line.unit}`;
      const existing = grouped.get(key);
      if (existing) {
        existing.quantity = Math.round((existing.quantity + line.quantity) * 100) / 100;
        existing.rooms.add(roomQuote.roomName);
        continue;
      }
      grouped.set(key, { itemNo: "", description: line.label, detail: line.working, brand: "", quantity: line.quantity, unit: PRICE_UNIT_LABELS[line.unit] ?? line.unit, rooms: new Set([roomQuote.roomName]) });
    }
  }
  return [...grouped.values()].map(({ rooms, ...line }) => ({ ...line, detail: rooms.size > 1 ? `${line.detail} · ${[...rooms].join(", ")}` : line.detail }));
};

const OTHER_CATEGORIES: QuoteCategory[] = ["walls", "floor", "ceiling", "openings", "lighting", "electrical", "decor"];

// const buildBoqSections = (rooms: EditorRoom[], quote: StudioQuote, cutList: CutList): BoqSection[] => {
//   const raw: { key: string; title: string; lines: BoqLine[] }[] = [
//     { key: "furniture", title: "Modular furniture units", lines: furnitureLines(rooms) },
//     { key: "boards", title: "Boards", lines: boardLines(cutList) },
//     { key: "shutters", title: "Shutters and door finishes", lines: shutterLines(cutList) },
//     { key: "hardware", title: "Hardware and accessories", lines: hardwareLines(cutList) },
//     ...OTHER_CATEGORIES.map((category) => ({ key: category, title: QUOTE_CATEGORY_LABELS[category], lines: categoryLines(quote, category) })),
//   ];
//   return raw
//     .filter((section) => section.lines.length > 0)
//     .map((section, index) => {
//       const letter = String.fromCharCode(65 + index);
//       return { ...section, letter, lines: section.lines.map((line, lineIndex) => ({ ...line, itemNo: `${letter}${lineIndex + 1}` })) };
//     });
// };


// after
const buildBoqSections = (rooms: EditorRoom[], quote: StudioQuote, cutList: CutList): BoqSection[] => {
  const raw: { key: string; title: string; lines: BoqLine[] }[] = [
    { key: "boards", title: "Boards", lines: plywoodLines(rooms) },
    { key: "shutters", title: "Shutters and door finishes", lines: shutterLines(cutList) },
    { key: "hardware", title: "Hardware and accessories", lines: hardwareLines(cutList) },
    ...OTHER_CATEGORIES.map((category) => ({ key: category, title: QUOTE_CATEGORY_LABELS[category], lines: categoryLines(quote, category) })),
  ];

   return raw
    .filter((section) => section.lines.length > 0)
    .map((section, index) => {
      const letter = String.fromCharCode(65 + index);
      return { ...section, letter, lines: section.lines.map((line, lineIndex) => ({ ...line, itemNo: `${letter}${lineIndex + 1}` })) };
    });
};


const csvCell = (value: string | number): string => {
  const text = String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

const boqToCsv = (sections: BoqSection[]): string =>
  [
    ["Item", "Description", "Detail", "Brand", "Qty", "Unit"],
    ...sections.flatMap((section) => [
      [`${section.letter}. ${section.title}`, "", "", "", "", ""],
      ...section.lines.map((line) => [line.itemNo, line.description, line.detail, line.brand, line.quantity, line.unit]),
    ]),
  ]
    .map((row) => row.map(csvCell).join(","))
    .join("\n");

interface BOQDocumentProps {
  rooms: EditorRoom[];
  quote: StudioQuote;
  cutList: CutList;
  quoteNo: string;
}

/** Bill of quantities: every material and unit the design needs, by category, no pricing — quantities only.
 * Board, shutter and hardware quantities come from the factory cutting layout; everything else from the room design. */
export const BOQDocument = ({ rooms, quote, cutList, quoteNo }: BOQDocumentProps) => {
  const sections = buildBoqSections(rooms, quote, cutList);
  const totalItems = sections.reduce((total, section) => total + section.lines.length, 0);

  const downloadCsv = () => {
    const url = URL.createObjectURL(new Blob(["﻿" + boqToCsv(sections)], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `${quoteNo}-BOQ.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (totalItems === 0) return <p className="rounded-lg bg-white p-4 text-sm text-slate-600">No modular units in this studio yet.</p>;

  return (
    <article className="mx-auto max-w-[210mm] space-y-4 bg-white p-6 text-[12px] text-slate-900 print:p-0">
      <header className="flex flex-wrap items-start justify-between gap-2 border-b-4 border-violet-600 pb-2">
        <div>
          <h1 className="text-lg font-black">Bill of quantities · {quoteNo}</h1>
          <p className="text-[11px] text-slate-600">Materials and units for the design as drawn in 3D · {totalItems} items</p>
        </div>
        <button type="button" onClick={downloadCsv} className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-violet-700 print:hidden">
          <Download size={14} aria-hidden="true" /> Excel (CSV)
        </button>
      </header>

      <p className="text-[10.5px] text-slate-500">Board and shutter quantities are whole sheets and pieces from the factory cutting layout, already totalled across every unit. Everything else is quantity only, grouped across rooms.</p>

      {sections.map((section) => (
        <section key={section.key}>
          <h2 className="mb-1 text-sm font-extrabold">
            <span className="text-violet-700">{section.letter}.</span> {section.title}
          </h2>
          <table className="w-full border-collapse text-[11px]">
            <thead>
              <tr className="text-left text-[10px] uppercase text-slate-500">
                <th className="py-1 pr-1">No.</th>
                <th className="py-1">Material and specification</th>
                <th className="py-1">Brand</th>
                <th className="py-1 text-right">Qty</th>
              </tr>
            </thead>
            <tbody>
              {section.lines.map((line) => (
                <tr key={line.itemNo} className="break-inside-avoid border-t border-slate-100 align-top">
                  <td className="py-1 pr-1 font-mono text-[10px] text-slate-500">{line.itemNo}</td>
                  <td className="py-1">
                    <span className="font-semibold">{line.description}</span>
                    {line.detail && <span className="block text-[10px] text-slate-600">{line.detail}</span>}
                  </td>
                  <td className="py-1 pr-2">{line.brand || <span className="text-slate-400">—</span>}</td>
                  <td className="whitespace-nowrap py-1 text-right font-semibold tabular-nums">{formatQty(line)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ))}
    </article>
  );
};