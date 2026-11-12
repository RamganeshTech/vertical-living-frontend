/**
 * Reads a vendor price list (Excel .xlsx, CSV or a text PDF) into rows of item name, unit and price, and suggests which
 * Studio rate each row is for. The designer confirms every match before anything is applied.
 * Excel is read without any extra library (pricing/xlsxReader.ts); old .xls files must be saved as .xlsx first.
 */
import { RATE_DEFINITIONS } from "../catalog/rateCatalog";
import { readXlsxWorkbook } from "./xlsxReader";
import type { PriceUnit } from "../types/studio.types";

export interface PriceListRow {
  rowNumber: number;
  itemName: string;
  unitText: string;
  unit: PriceUnit | null;
  unitPrice: number;
  /** Sheet name for Excel files with several sheets (empty otherwise). */
  sheetName?: string;
  /** Best guess of the Studio rate, or null when nothing fits well. */
  suggestedRateKey: string | null;
  suggestionScore: number;
}

/* ------------------------------------------------------------------ */
/* Units and prices                                                    */
/* ------------------------------------------------------------------ */

const UNIT_WORDS: [RegExp, PriceUnit][] = [
  [/\b(sq\.?\s*ft|sqft|sft|square\s*feet|per\s*sq)\b/i, "squareFoot"],
  [/\b(r\.?\s*ft|rft|rmt|running\s*f(ee|oo)t|per\s*ft|lin\.?\s*ft)\b/i, "runningFoot"],
  [/\b(nos?\.?|pcs?\.?|pieces?|each|unit)\b/i, "piece"],
  [/\b(sets?)\b/i, "set"],
  [/\b(pairs?|pr)\b/i, "pair"],
  [/\b(sheets?)\b/i, "sheet"],
  [/\b(packs?|boxe?s?)\b/i, "pack"],
  [/\b(ltrs?|litres?|liters?)\b/i, "litre"],
  [/\b(ls|lump\s*sum)\b/i, "lumpSum"],
];

export const readUnit = (text: string): PriceUnit | null => UNIT_WORDS.find(([pattern]) => pattern.test(text))?.[1] ?? null;

/** "₹1,25,000.50", "Rs. 950/-", "1250" → number; text without a price → null. Indian digit grouping is fine. */
export const readPrice = (text: string): number | null => {
  const match = /(?:₹|rs\.?|inr)?\s*(\d{1,3}(?:,\d{2,3})+(?:\.\d+)?|\d+(?:\.\d+)?)\s*(?:\/-)?\s*$/i.exec(text.trim());
  if (!match) return null;
  const value = Number(match[1].replace(/,/g, ""));
  return Number.isFinite(value) && value > 0 ? value : null;
};

/* ------------------------------------------------------------------ */
/* Matching rows to rate keys                                          */
/* ------------------------------------------------------------------ */

/** Words vendors use for each rate, on top of the rate's own label. */
const SYNONYMS: Record<string, string[]> = {
  "wall.paint": ["emulsion", "paint", "painting", "putty"],
  "wall.texturePaint": ["texture"],
  "wall.wallpaper": ["wallpaper", "wall paper"],
  "wall.wallTiles": ["wall tile", "dado", "ceramic wall"],
  "wall.flutedPanel": ["fluted", "wpc", "pvc panel"],
  "wall.woodPanelling": ["panelling", "paneling", "wall veneer"],
  "floor.vitrified": ["vitrified", "double charge", "pgvt"],
  "floor.glazedVitrified": ["gvt", "glazed vitrified"],
  "floor.largeSlab": ["slab", "800x1600", "1200x2400"],
  "floor.antiSkid": ["anti skid", "antiskid", "matt ceramic"],
  "floor.woodenLaminate": ["laminate flooring", "wooden floor"],
  "floor.spc": ["spc", "vinyl"],
  "floor.marble": ["marble", "italian"],
  "floor.granite": ["granite floor"],
  "ceiling.flat": ["gypsum", "false ceiling", "pop"],
  "ceiling.coveLight": ["cove", "strip light"],
  "carcass.bwpPlywood": ["bwp", "710", "marine ply", "plywood"],
  "carcass.mrPlywood": ["mr ply", "commercial ply", "303"],
  "carcass.hdhmr": ["hdhmr", "hdf"],
  backPanel: ["back panel", "8mm", "6mm ply"],
  "shutter.laminateMatt": ["suede", "matt laminate", "1mm laminate"],
  "shutter.laminateGloss": ["gloss laminate", "high gloss"],
  "shutter.membrane": ["membrane", "pvc membrane"],
  "shutter.acrylic": ["acrylic"],
  "shutter.polyurethanePaint": ["pu", "polyurethane", "duco"],
  "shutter.woodVeneer": ["veneer"],
  "shutter.lacqueredGlass": ["lacquered", "back painted glass"],
  "shutter.glass": ["profile shutter", "glass shutter", "aluminium profile"],
  "countertop.granite": ["granite top", "granite counter", "black galaxy"],
  "countertop.quartz": ["quartz"],
  hinge: ["hinge", "hinges"],
  drawerChannel: ["channel", "tandem", "drawer slide"],
  "handle.barHandle": ["handle", "bar handle"],
  "handle.knob": ["knob"],
  "handle.gProfile": ["g profile", "gola"],
  "light.cobDownlight": ["cob", "downlight", "spot light"],
  "light.ledPanel": ["panel light", "slim panel"],
  "light.wiring": ["light point", "wiring point"],
  "point.socket6Ampere": ["6a", "6 amp", "5a socket"],
  "point.socket16Ampere": ["16a", "16 amp", "power socket", "power point"],
  "point.acPoint": ["ac point", "ac socket", "25a"],
  "point.geyserPoint": ["geyser"],
  "point.tvPoint": ["tv point", "dth"],
  "point.lanPoint": ["lan", "cat6", "rj45"],
  "point.usbPoint": ["usb"],
};

const normalise = (text: string): string => text.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const wordsOf = (text: string): Set<string> => new Set(normalise(text).split(" ").filter((word) => word.length > 1 && !["with", "and", "the", "for", "supplied", "fixed", "shutter", "per"].includes(word)));

/** Scores each rate against the item text: whole synonym phrases count most, shared label words a little. */
export const suggestRateKey = (itemName: string, unit: PriceUnit | null): { rateKey: string | null; score: number } => {
  const text = ` ${normalise(itemName)} `;
  const itemWords = wordsOf(itemName);
  let best: { rateKey: string | null; score: number } = { rateKey: null, score: 0 };
  for (const definition of RATE_DEFINITIONS) {
    let score = 0;
    for (const synonym of SYNONYMS[definition.rateKey] ?? []) if (text.includes(` ${normalise(synonym)} `)) score += 3 + normalise(synonym).split(" ").length;
    for (const word of wordsOf(definition.label)) if (itemWords.has(word)) score += 1;
    if (unit && unit === definition.unit) score += 1;
    if (score > best.score) best = { rateKey: definition.rateKey, score };
  }
  return best.score >= 3 ? best : { rateKey: null, score: best.score };
};

const toRow = (rowNumber: number, itemName: string, unitText: string, unitPrice: number): PriceListRow => {
  const unit = readUnit(unitText) ?? readUnit(itemName);
  const suggestion = suggestRateKey(itemName, unit);
  return { rowNumber, itemName: itemName.trim().slice(0, 200), unitText: unitText.trim(), unit, unitPrice, suggestedRateKey: suggestion.rateKey, suggestionScore: suggestion.score };
};

/* ------------------------------------------------------------------ */
/* CSV                                                                 */
/* ------------------------------------------------------------------ */

/** Splits CSV or tab-separated text into cells, honouring quotes. */
export const parseDelimitedText = (text: string): string[][] => {
  const delimiter = (text.split("\n")[0] ?? "").includes("\t") ? "\t" : ",";
  const rows: string[][] = [];
  let cells: string[] = [];
  let cell = "";
  let isQuoted = false;
  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    if (isQuoted) {
      if (character === '"' && text[index + 1] === '"') {
        cell += '"';
        index += 1;
      } else if (character === '"') isQuoted = false;
      else cell += character;
    } else if (character === '"') isQuoted = true;
    else if (character === delimiter) {
      cells.push(cell);
      cell = "";
    } else if (character === "\n" || character === "\r") {
      if (character === "\r" && text[index + 1] === "\n") index += 1;
      cells.push(cell);
      if (cells.some((value) => value.trim())) rows.push(cells);
      cells = [];
      cell = "";
    } else cell += character;
  }
  cells.push(cell);
  if (cells.some((value) => value.trim())) rows.push(cells);
  return rows;
};

/**
 * Rows of a price-list table. The item column is the widest text column; the price column is the right-most
 * column that holds numbers in most rows (vendors often put MRP first and the offer price last); a unit column is used if found.
 */
export const rowsFromTable = (table: string[][]): PriceListRow[] => {
  if (table.length === 0) return [];
  const columnCount = Math.max(...table.map((row) => row.length));
  const header = table[0].map((cell) => normalise(cell));
  const hasHeader = header.some((cell) => /item|description|product|particular|name|rate|price/.test(cell));
  const body = hasHeader ? table.slice(1) : table;
  const columns = Array.from({ length: columnCount }, (_unused, columnIndex) => body.map((row) => (row[columnIndex] ?? "").trim()));
  const priceShare = columns.map((column) => column.filter((cell) => readPrice(cell) !== null).length / Math.max(1, column.length));
  // The right-most rate/price/offer/net column wins; MRP only when nothing else is there.
  const priceHeaders = header.map((cell, columnIndex) => ({ cell, columnIndex })).filter(({ cell }) => /\b(rate|price|offer|net|amount)\b/.test(cell) && !/qty|quantity|mrp/.test(cell));
  const headerPrice = priceHeaders.length > 0 ? priceHeaders[priceHeaders.length - 1].columnIndex : header.findIndex((cell) => /\bmrp\b/.test(cell));
  let priceColumn = headerPrice;
  if (priceColumn < 0) for (let columnIndex = columnCount - 1; columnIndex >= 0; columnIndex -= 1) if (priceShare[columnIndex] >= 0.6) { priceColumn = columnIndex; break; }
  const textLength = columns.map((column, columnIndex) => (columnIndex === priceColumn ? 0 : column.reduce((total, cell) => total + (readPrice(cell) === null ? cell.length : 0), 0)));
  const headerItem = header.findIndex((cell) => /item|description|product|particular|name/.test(cell));
  const itemColumn = headerItem >= 0 ? headerItem : textLength.indexOf(Math.max(...textLength));
  const unitColumn = header.findIndex((cell) => /\b(unit|uom|per)\b/.test(cell));
  if (priceColumn < 0 || itemColumn < 0) return [];
  return body
    .map((row, rowIndex) => {
      const unitPrice = readPrice(row[priceColumn] ?? "");
      const itemName = row[itemColumn] ?? "";
      if (unitPrice === null || !itemName.trim()) return null;
      return toRow(rowIndex + (hasHeader ? 2 : 1), itemName, unitColumn >= 0 ? row[unitColumn] ?? "" : "", unitPrice);
    })
    .filter((row): row is PriceListRow => row !== null);
};

/* ------------------------------------------------------------------ */
/* PDF text lines                                                      */
/* ------------------------------------------------------------------ */

/** A line of a PDF price list: "Acrylic shutter 1.5 mm   sqft   760" → item, unit, price (the last number). */
export const rowsFromTextLines = (lines: string[]): PriceListRow[] =>
  lines
    .map((line, lineIndex) => {
      const cleaned = line.replace(/\s+/g, " ").trim();
      const unitPrice = readPrice(cleaned);
      if (unitPrice === null) return null;
      const withoutPrice = cleaned.replace(/(?:₹|rs\.?|inr)?\s*[\d,]+(?:\.\d+)?\s*(?:\/-)?\s*$/i, "").trim();
      const unit = readUnit(withoutPrice);
      // A bare year at the end of a heading ("Price list Oct 2026") is not a price.
      const hasPriceMarker = /₹|rs\.?|inr|\/-/i.test(cleaned) || unit !== null;
      if (!hasPriceMarker && Number.isInteger(unitPrice) && unitPrice >= 1900 && unitPrice <= 2100) return null;
      const itemName = withoutPrice.replace(/^\d+[.)]?\s+/, "").replace(UNIT_WORDS.find(([pattern]) => pattern.test(withoutPrice))?.[0] ?? /$^/, "").replace(/[-–:|]+$/, "").trim();
      if (itemName.length < 3) return null;
      return toRow(lineIndex + 1, itemName, unit ? withoutPrice : "", unitPrice);
    })
    .filter((row): row is PriceListRow => row !== null);

/** Groups a PDF page's text pieces into lines by their height on the page, left to right. */
export const groupTextIntoLines = (pieces: { text: string; x: number; y: number }[]): string[] => {
  const sorted = [...pieces].filter((piece) => piece.text.trim()).sort((first, second) => second.y - first.y || first.x - second.x);
  const lines: { y: number; pieces: { text: string; x: number }[] }[] = [];
  for (const piece of sorted) {
    const line = lines.find((candidate) => Math.abs(candidate.y - piece.y) < 3);
    if (line) line.pieces.push(piece);
    else lines.push({ y: piece.y, pieces: [piece] });
  }
  return lines.map((line) => line.pieces.sort((first, second) => first.x - second.x).map((piece) => piece.text).join("  "));
};

/** Reads the file in the browser. Returns the rows found and any problem worth telling the designer. */
export const readPriceListFile = async (file: File): Promise<{ rows: PriceListRow[]; warning: string }> => {
  const name = file.name.toLowerCase();
  if (name.endsWith(".xls")) return { rows: [], warning: "This is an old Excel 97–2003 (.xls) file. Open it in Excel and use File → Save As → Excel Workbook (.xlsx), then upload that." };
  if (name.endsWith(".xlsx") || file.type === "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet") {
    const sheets = await readXlsxWorkbook(new Uint8Array(await file.arrayBuffer()));
    // Each sheet is read as its own table (vendors often keep one category per sheet).
    const rows = sheets.flatMap((sheet) => rowsFromTable(sheet.rows).map((row) => ({ ...row, sheetName: sheets.length > 1 ? sheet.name : "" })));
    rows.forEach((row, index) => (row.rowNumber = index + 1));
    return { rows, warning: rows.length === 0 ? "No rows with an item name and a price were found in this workbook." : "" };
  }
  if (name.endsWith(".pdf") || file.type === "application/pdf") {
    const { openPdfDocument } = await import("../planReader/pdfPageReader");
    const pdfDocument = await openPdfDocument(file);
    try {
      const lines: string[] = [];
      for (let pageNumber = 1; pageNumber <= Math.min(pdfDocument.numPages, 30); pageNumber += 1) {
        const page = await pdfDocument.getPage(pageNumber);
        const content = await page.getTextContent();
        const pieces = content.items.flatMap((item) => ("str" in item ? [{ text: item.str, x: item.transform[4], y: item.transform[5] }] : []));
        lines.push(...groupTextIntoLines(pieces));
        page.cleanup();
      }
      const rows = rowsFromTextLines(lines);
      return { rows, warning: rows.length === 0 ? "No priced lines were found. A scanned (photo) PDF has no text to read; ask the vendor for a CSV or a text PDF." : "" };
    } finally {
      await pdfDocument.destroy();
    }
  }
  const rows = rowsFromTable(parseDelimitedText(await file.text()));
  return { rows, warning: rows.length === 0 ? "No rows with an item name and a price were found in this file." : "" };
};
