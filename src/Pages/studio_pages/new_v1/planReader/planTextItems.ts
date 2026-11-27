import type { PlanTextItem } from "./planReader.types";

/** The two fields of a pdf.js text item the reader needs. */
export interface PdfTextItemLike {
  str: string;
  width: number;
  transform: number[];
}

/** 2D affine matrix product, same as pdf.js Util.transform(first, second). */
export const multiplyTransforms = (first: number[], second: number[]): number[] => [
  first[0] * second[0] + first[2] * second[1],
  first[1] * second[0] + first[3] * second[1],
  first[0] * second[2] + first[2] * second[3],
  first[1] * second[2] + first[3] * second[3],
  first[0] * second[4] + first[2] * second[5] + first[4],
  first[1] * second[4] + first[3] * second[5] + first[5],
];

export const isPdfTextItem = (item: unknown): item is PdfTextItemLike =>
  typeof item === "object" && item !== null && "str" in item && "transform" in item && "width" in item;

/**
 * pdf.js text items → text centres in rendered-canvas pixels, with font size and direction.
 * `viewportTransform` is the page viewport's transform at `renderScale`.
 */
export const toPlanTextItems = (items: unknown[], viewportTransform: number[], renderScale: number): PlanTextItem[] => {
  const textItems: PlanTextItem[] = [];
  for (const item of items) {
    if (!isPdfTextItem(item) || !item.str.trim()) continue;
    const transform = multiplyTransforms(viewportTransform, item.transform);
    const fontSize = Math.hypot(transform[2], transform[3]);
    const directionLength = Math.hypot(transform[0], transform[1]);
    if (!fontSize || !directionLength) continue;
    const directionX = transform[0] / directionLength;
    const directionY = transform[1] / directionLength;
    const upX = -transform[2] / fontSize;
    const upY = -transform[3] / fontSize;
    const textWidth = item.width * renderScale;
    textItems.push({
      text: item.str,
      centreX: transform[4] + (directionX * textWidth) / 2 + upX * fontSize * 0.35,
      centreY: transform[5] + (directionY * textWidth) / 2 + upY * fontSize * 0.35,
      fontSize,
      angleDegrees: Math.round((Math.atan2(directionY, directionX) * 180) / Math.PI),
      isUsedForRoom: false,
      ////////////////////////////////CHANGES STARTED/////////////////////////////////////////
      textWidth,
      ///////////////////////////////CHANGES ENDED////////////////////////////////////////////////
    });
  }
  return textItems;
};

////////////////////////////////CHANGES STARTED/////////////////////////////////////////
/* ------------------------------------------------------------------ */
/* Joining words and characters into phrases                           */
/* ------------------------------------------------------------------ */

// Why: many CAD exports write a label in pieces: every word, or even every character, is its own text item,
// and a size like 12'6" X 14'0" comes as three items ("12'6"", "X", "14'0""). Read one by one, those pieces are
// never a room name or a room size, so such plans showed "no readable room sizes". Pieces on the same line, in
// the same direction and size, with a gap smaller than about one letter height, are joined into one phrase.
const SAME_LINE_TOLERANCE = 0.45; // × font size, across the text direction
const LARGEST_WORD_GAP = 1.1; // × font size, along the text direction
const OVERLAP_ALLOWED = 0.35; // × font size: pieces may overlap a little
const SPACE_GAP = 0.18; // × font size: a bigger gap than this becomes a space
/** Pieces of a size ("12'", "0"", "X", "14'6"", "FT") may stand further apart: up to two letter heights. */
const LARGEST_SIZE_GAP = 2;
const SIZE_PIECE_PATTERN = /^([\d'’′"”″.½¼¾\-\s]+|[xX×*]|ft\.?|feet|mm|m|in\.?)$/i;

interface PhrasePiece {
  item: PlanTextItem;
  along: number;
  across: number;
  start: number;
  end: number;
}

const directionOf = (angleDegrees: number) => {
  const angle = (angleDegrees * Math.PI) / 180;
  return { cos: Math.cos(angle), sin: Math.sin(angle) };
};

const isSimilarSize = (first: PlanTextItem, second: PlanTextItem): boolean => {
  const ratio = first.fontSize / second.fontSize;
  return ratio > 0.72 && ratio < 1.39;
};

/**
 * Joins text pieces written on one line into phrases ("MASTER" + "BEDROOM" → "MASTER BEDROOM",
 * "1","2","'","6"… → "12'6""). Pieces that already hold whole words are left as they are.
 * Pure: no DOM, so it runs in tests too.
 */
export const mergeTextItemsIntoPhrases = (textItems: PlanTextItem[]): PlanTextItem[] => {
  const groups = new Map<number, PlanTextItem[]>();
  for (const item of textItems) {
    const angleKey = Math.round((((item.angleDegrees % 360) + 360) % 360) / 5) * 5 % 360;
    const group = groups.get(angleKey) ?? [];
    group.push(item);
    groups.set(angleKey, group);
  }
  const phrases: PlanTextItem[] = [];
  for (const [angleKey, items] of groups) {
    const { cos, sin } = directionOf(angleKey);
    const pieces: PhrasePiece[] = items.map((item) => {
      const along = item.centreX * cos + item.centreY * sin;
      const across = -item.centreX * sin + item.centreY * cos;
      const halfWidth = (item.textWidth ?? item.text.length * item.fontSize * 0.55) / 2;
      return { item, along, across, start: along - halfWidth, end: along + halfWidth };
    });
    // Pieces whose middles are on one line (within about half a letter height) form a line.
    pieces.sort((first, second) => first.across - second.across);
    const lines: PhrasePiece[][] = [];
    for (const piece of pieces) {
      const currentLine = lines[lines.length - 1];
      if (currentLine && Math.abs(piece.across - currentLine[0].across) <= Math.max(piece.item.fontSize, currentLine[0].item.fontSize) * SAME_LINE_TOLERANCE) currentLine.push(piece);
      else lines.push([piece]);
    }
    const chains: PhrasePiece[][] = [];
    for (const line of lines) {
      line.sort((first, second) => first.start - second.start);
      let chain: PhrasePiece[] = [];
      for (const piece of line) {
        const last = chain[chain.length - 1];
        if (last) {
          const fontSize = Math.max(piece.item.fontSize, last.item.fontSize);
          const gap = piece.start - last.end;
          const largestGap = SIZE_PIECE_PATTERN.test(piece.item.text.trim()) && SIZE_PIECE_PATTERN.test(last.item.text.trim()) ? LARGEST_SIZE_GAP : LARGEST_WORD_GAP;
          const joins = isSimilarSize(piece.item, last.item) && gap >= -fontSize * OVERLAP_ALLOWED && gap <= fontSize * largestGap;
          if (!joins) {
            chains.push(chain);
            chain = [];
          }
        }
        chain.push(piece);
      }
      if (chain.length > 0) chains.push(chain);
    }
    for (const chain of chains) {
      const piece = chain[0];
      if (chain.length === 1) {
        phrases.push(piece.item);
        continue;
      }
      let text = chain[0].item.text;
      for (let index = 1; index < chain.length; index += 1) {
        const gap = chain[index].start - chain[index - 1].end;
        const needsSpace = gap > Math.max(chain[index].item.fontSize, chain[index - 1].item.fontSize) * SPACE_GAP && !/\s$/.test(text) && !/^\s/.test(chain[index].item.text);
        text += (needsSpace ? " " : "") + chain[index].item.text;
      }
      const start = chain[0].start;
      const end = Math.max(...chain.map((member) => member.end));
      const across = chain.reduce((total, member) => total + member.across, 0) / chain.length;
      const middle = (start + end) / 2;
      phrases.push({
        text: text.replace(/\s+/g, " ").trim(),
        centreX: middle * cos - across * sin,
        centreY: middle * sin + across * cos,
        fontSize: Math.max(...chain.map((member) => member.item.fontSize)),
        angleDegrees: chain[0].item.angleDegrees,
        isUsedForRoom: false,
        textWidth: end - start,
      });
    }
  }
  return phrases;
};
///////////////////////////////CHANGES ENDED////////////////////////////////////////////////

