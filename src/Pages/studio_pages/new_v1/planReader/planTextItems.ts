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
    });
  }
  return textItems;
};
