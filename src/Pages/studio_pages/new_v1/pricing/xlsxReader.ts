/**
 * Reads the cells of an Excel workbook (.xlsx) in the browser, with no extra library: an .xlsx file is a zip of
 * XML files, unzipped here with the browser's own DecompressionStream. Values are read as text (numbers as typed,
 * formulas as their last calculated value). Old .xls files (Excel 97–2003) are a different format and are not read.
 */

export interface WorkbookSheet {
  name: string;
  rows: string[][];
}

const readUint16 = (bytes: Uint8Array, offset: number): number => bytes[offset] | (bytes[offset + 1] << 8);
const readUint32 = (bytes: Uint8Array, offset: number): number => (bytes[offset] | (bytes[offset + 1] << 8) | (bytes[offset + 2] << 16) | (bytes[offset + 3] << 24)) >>> 0;

interface ZipEntry {
  name: string;
  method: number;
  compressedSize: number;
  localHeaderOffset: number;
}

/** The file list from the zip's central directory (found from the end of the file). */
const readZipDirectory = (bytes: Uint8Array): ZipEntry[] => {
  let endOfDirectory = -1;
  for (let offset = bytes.length - 22; offset >= Math.max(0, bytes.length - 65557); offset -= 1) {
    if (readUint32(bytes, offset) === 0x06054b50) {
      endOfDirectory = offset;
      break;
    }
  }
  if (endOfDirectory < 0) throw new Error("This is not an Excel (.xlsx) file. If it is an old .xls file, open it in Excel and save as .xlsx or CSV.");
  const entryCount = readUint16(bytes, endOfDirectory + 10);
  let offset = readUint32(bytes, endOfDirectory + 16);
  const entries: ZipEntry[] = [];
  for (let index = 0; index < entryCount && readUint32(bytes, offset) === 0x02014b50; index += 1) {
    const nameLength = readUint16(bytes, offset + 28);
    const extraLength = readUint16(bytes, offset + 30);
    const commentLength = readUint16(bytes, offset + 32);
    entries.push({
      name: new TextDecoder().decode(bytes.subarray(offset + 46, offset + 46 + nameLength)),
      method: readUint16(bytes, offset + 10),
      compressedSize: readUint32(bytes, offset + 20),
      localHeaderOffset: readUint32(bytes, offset + 42),
    });
    offset += 46 + nameLength + extraLength + commentLength;
  }
  return entries;
};

const readZipText = async (bytes: Uint8Array, entry: ZipEntry): Promise<string> => {
  const headerOffset = entry.localHeaderOffset;
  const dataStart = headerOffset + 30 + readUint16(bytes, headerOffset + 26) + readUint16(bytes, headerOffset + 28);
  const data = bytes.slice(dataStart, dataStart + entry.compressedSize);
  if (entry.method === 0) return new TextDecoder().decode(data);
  if (entry.method !== 8) throw new Error("This Excel file uses a compression the browser cannot open. Save it again in Excel.");
  const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  return new Response(stream).text();
};

const decodeXml = (text: string): string =>
  text
    .replace(/&#x([0-9a-f]+);/gi, (_match, hex: string) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_match, decimal: string) => String.fromCodePoint(Number(decimal)))
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&");

/** All text runs inside an element (shared strings and inline strings can be split into rich-text runs). */
const textOf = (xml: string): string => decodeXml([...xml.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((match) => match[1]).join(""));

const attribute = (tag: string, name: string): string => new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1] ?? "";

/** "C12" → column 2 (zero-based). */
const columnIndexOf = (cellReference: string): number => {
  const letters = /^[A-Z]+/.exec(cellReference)?.[0] ?? "A";
  return [...letters].reduce((total, letter) => total * 26 + (letter.charCodeAt(0) - 64), 0) - 1;
};

const readSheetRows = (sheetXml: string, sharedStrings: string[]): string[][] => {
  const rows: string[][] = [];
  for (const rowMatch of sheetXml.matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)) {
    const cells: string[] = [];
    for (const cellMatch of rowMatch[1].matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const tag = cellMatch[1];
      const body = cellMatch[2] ?? "";
      const type = attribute(tag, "t");
      const column = columnIndexOf(attribute(tag, "r"));
      const rawValue = /<v>([\s\S]*?)<\/v>/.exec(body)?.[1] ?? "";
      let value = "";
      if (type === "s") value = sharedStrings[Number(rawValue)] ?? "";
      else if (type === "inlineStr") value = textOf(body);
      else if (type === "b") value = rawValue === "1" ? "TRUE" : "FALSE";
      else value = decodeXml(rawValue);
      while (cells.length < column) cells.push("");
      cells[column] = value;
    }
    if (cells.some((cell) => cell.trim())) rows.push(cells);
  }
  return rows;
};

/** Every sheet of the workbook, in tab order, as rows of cell text. */
export const readXlsxWorkbook = async (fileBytes: Uint8Array): Promise<WorkbookSheet[]> => {
  const entries = readZipDirectory(fileBytes);
  const entryByName = new Map(entries.map((entry) => [entry.name, entry]));
  const read = async (name: string) => {
    const entry = entryByName.get(name);
    return entry ? readZipText(fileBytes, entry) : "";
  };
  const workbookXml = await read("xl/workbook.xml");
  if (!workbookXml) throw new Error("No sheets were found in this Excel file.");
  const relationsXml = await read("xl/_rels/workbook.xml.rels");
  const targetById = new Map([...relationsXml.matchAll(/<Relationship\b[^>]*>/g)].map((match) => [attribute(match[0], "Id"), attribute(match[0], "Target")]));
  const sharedStringsXml = await read("xl/sharedStrings.xml");
  const sharedStrings = [...sharedStringsXml.matchAll(/<si>([\s\S]*?)<\/si>/g)].map((match) => textOf(match[1]));
  const sheets: WorkbookSheet[] = [];
  for (const sheetMatch of workbookXml.matchAll(/<sheet\b[^>]*>/g)) {
    const relationId = attribute(sheetMatch[0], "r:id");
    const target = (targetById.get(relationId) ?? "").replace(/^\/?(xl\/)?/, "");
    const sheetXml = await read(`xl/${target}`);
    if (sheetXml) sheets.push({ name: decodeXml(attribute(sheetMatch[0], "name")), rows: readSheetRows(sheetXml, sharedStrings) });
  }
  return sheets;
};
