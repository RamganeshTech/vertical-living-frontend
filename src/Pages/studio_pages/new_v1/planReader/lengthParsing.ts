// import type { ParsedDimension } from "./planReader.types";

// export type LengthDisplayUnit = "feetInches" | "millimetre";

// const MILLIMETRES_PER_INCH = 25.4;
// const MINIMUM_MILLIMETRE_DIMENSION = 600;

// const INCH_FRACTIONS: Record<string, number> = { "½": 0.5, "¼": 0.25, "¾": 0.75 };

// /** One feet-inches length: 12', 12'6", 12' 6½", 12'-6" (inches optional). */
// const FEET_INCHES_PATTERN = String.raw`(\d{1,3})\s*['’′]\s*-?\s*(?:(\d{1,2}(?:\.\d+)?)\s*([½¼¾])?\s*(?:"|”|″|'')?)?`;
// const FEET_INCHES_DIMENSION = new RegExp(`${FEET_INCHES_PATTERN}\\s*[xX×*]\\s*${FEET_INCHES_PATTERN}`);
// const MILLIMETRE_DIMENSION = /(\d{3,5}(?:\.\d+)?)\s*(?:mm)?\s*[xX×*]\s*(\d{3,5}(?:\.\d+)?)\s*(?:mm)?\b/;
// const METRE_DIMENSION = /(\d{1,2}\.\d{1,3})\s*m?\s*[xX×*]\s*(\d{1,2}\.\d{1,3})\s*m\b/i;

// export const feetInchesToMillimetres = (feetText: string | undefined, inchesText: string | undefined, fractionText: string | undefined): number => {
//   const totalInches = (Number(feetText) || 0) * 12 + (Number(inchesText) || 0) + (fractionText ? INCH_FRACTIONS[fractionText] ?? 0 : 0);
//   return Math.round(totalInches * MILLIMETRES_PER_INCH);
// };

// /** Reads a room or opening size from text. Returns null when the text holds no size. */
// export const parseDimension = (text: string): ParsedDimension | null => {
//   const feetInchesMatch = text.match(FEET_INCHES_DIMENSION);
//   if (feetInchesMatch) {
//     return {
//       firstLength: feetInchesToMillimetres(feetInchesMatch[1], feetInchesMatch[2], feetInchesMatch[3]),
//       secondLength: feetInchesToMillimetres(feetInchesMatch[4], feetInchesMatch[5], feetInchesMatch[6]),
//       unit: "feetInches",
//       matchedText: feetInchesMatch[0],
//     };
//   }
//   const metreMatch = text.match(METRE_DIMENSION);
//   if (metreMatch) {
//     return {
//       firstLength: Math.round(Number(metreMatch[1]) * 1000),
//       secondLength: Math.round(Number(metreMatch[2]) * 1000),
//       unit: "metre",
//       matchedText: metreMatch[0],
//     };
//   }
//   const millimetreMatch = text.match(MILLIMETRE_DIMENSION);
//   if (millimetreMatch && Number(millimetreMatch[1]) >= MINIMUM_MILLIMETRE_DIMENSION && Number(millimetreMatch[2]) >= MINIMUM_MILLIMETRE_DIMENSION) {
//     return {
//       firstLength: Math.round(Number(millimetreMatch[1])),
//       secondLength: Math.round(Number(millimetreMatch[2])),
//       unit: "millimetre",
//       matchedText: millimetreMatch[0],
//     };
//   }
//   return null;
// };

// /**
//  * Reads one length typed by the user: 12'6", 12', 3.6m, 3810, 3810mm.
//  * A bare number of 60 or less is taken as feet (12 → 12 feet); 300 or more as millimetres.
//  * Returns 0 when the text cannot be read.
//  */
// export const parseTypedLength = (typedText: string): number => {
//   const text = typedText.trim();
//   if (!text) return 0;
//   const feetMatch = text.match(/^(\d{1,3})\s*['’′]\s*-?\s*(\d{1,2}(?:\.\d+)?)?\s*([½¼¾])?/);
//   if (feetMatch) return feetInchesToMillimetres(feetMatch[1], feetMatch[2], feetMatch[3]);
//   const metreMatch = text.match(/^(\d+(?:\.\d+)?)\s*m$/i);
//   if (metreMatch) return Math.round(Number(metreMatch[1]) * 1000);
//   const numberMatch = text.match(/^(\d+(?:\.\d+)?)\s*(?:mm)?$/i);
//   if (numberMatch) {
//     const value = Number(numberMatch[1]);
//     if (value >= 300) return Math.round(value);
//     if (value <= 60) return Math.round(value * 304.8);
//   }
//   return 0;
// };

// /** 3810 → 12'6" (to the nearest half inch) or "3810". Empty for 0. */
// export const formatLength = (lengthInMillimetres: number, displayUnit: LengthDisplayUnit): string => {
//   if (!lengthInMillimetres) return "";
//   if (displayUnit === "millimetre") return String(Math.round(lengthInMillimetres));
//   const totalHalfInches = Math.round((lengthInMillimetres / MILLIMETRES_PER_INCH) * 2);
//   const totalInches = totalHalfInches / 2;
//   const feet = Math.floor(totalInches / 12);
//   const remainingInches = totalInches - feet * 12;
//   return `${feet}'${Math.floor(remainingInches)}${remainingInches % 1 ? "½" : ""}"`;
// };

// export const millimetresToSquareFeet = (widthInMillimetres: number, depthInMillimetres: number): number =>
//   Math.round(((widthInMillimetres * depthInMillimetres) / 92903.04) * 10) / 10;





import type { ParsedDimension } from "./planReader.types";

export type LengthDisplayUnit = "feetInches" | "millimetre";

const MILLIMETRES_PER_INCH = 25.4;
const MINIMUM_MILLIMETRE_DIMENSION = 600;

const INCH_FRACTIONS: Record<string, number> = { "½": 0.5, "¼": 0.25, "¾": 0.75 };

////////////////////////////////CHANGES STARTED/////////////////////////////////////////
/**
 * One feet-inches length: 12', 12'6", 12' 6½", 12'-6", 12.5', 12 FT, 12FT 6IN (inches optional).
 * Feet can be marked with ' ’ ′ or FT / FEET; inches with " ” ″ '' or IN / INCH.
 */
const FEET_INCHES_PATTERN = String.raw`(\d{1,3}(?:\.\d+)?)\s*(?:['’′]|ft\.?|feet)\s*-?\s*(?:(\d{1,2}(?:\.\d+)?)\s*([½¼¾])?\s*(?:"|”|″|''|in\b\.?|inch(?:es)?)?)?`;
const FEET_INCHES_DIMENSION = new RegExp(`${FEET_INCHES_PATTERN}\\s*[xX×*]\\s*${FEET_INCHES_PATTERN}`, "i");
const MILLIMETRE_DIMENSION = /(\d{3,5}(?:\.\d+)?)\s*(?:mm)?\s*[xX×*]\s*(\d{3,5}(?:\.\d+)?)\s*(?:mm)?\b/i;
const METRE_DIMENSION = /(\d{1,2}\.\d{1,3})\s*m?\s*[xX×*]\s*(\d{1,2}\.\d{1,3})\s*m\b/i;
/** 4.20 X 3.60 with no unit: read as metres when both are 10 or less (rooms are rarely over 10 m a side). */
const PLAIN_METRE_DIMENSION = /(?<![\d.'’])(\d{1,2}\.\d{1,3})\s*[xX×*]\s*(\d{1,2}\.\d{1,3})(?![\d'’′"”″])/;
const LARGEST_PLAIN_METRES = 10;
///////////////////////////////CHANGES ENDED////////////////////////////////////////////////

export const feetInchesToMillimetres = (feetText: string | undefined, inchesText: string | undefined, fractionText: string | undefined): number => {
  const totalInches = (Number(feetText) || 0) * 12 + (Number(inchesText) || 0) + (fractionText ? INCH_FRACTIONS[fractionText] ?? 0 : 0);
  return Math.round(totalInches * MILLIMETRES_PER_INCH);
};

/** Reads a room or opening size from text. Returns null when the text holds no size. */
export const parseDimension = (text: string): ParsedDimension | null => {
  const feetInchesMatch = text.match(FEET_INCHES_DIMENSION);
  if (feetInchesMatch) {
    return {
      firstLength: feetInchesToMillimetres(feetInchesMatch[1], feetInchesMatch[2], feetInchesMatch[3]),
      secondLength: feetInchesToMillimetres(feetInchesMatch[4], feetInchesMatch[5], feetInchesMatch[6]),
      unit: "feetInches",
      matchedText: feetInchesMatch[0],
    };
  }
  const metreMatch = text.match(METRE_DIMENSION);
  if (metreMatch) {
    return {
      firstLength: Math.round(Number(metreMatch[1]) * 1000),
      secondLength: Math.round(Number(metreMatch[2]) * 1000),
      unit: "metre",
      matchedText: metreMatch[0],
    };
  }
  ////////////////////////////////CHANGES STARTED/////////////////////////////////////////
  const plainMetreMatch = text.match(PLAIN_METRE_DIMENSION);
  if (plainMetreMatch && Number(plainMetreMatch[1]) <= LARGEST_PLAIN_METRES && Number(plainMetreMatch[2]) <= LARGEST_PLAIN_METRES) {
    return {
      firstLength: Math.round(Number(plainMetreMatch[1]) * 1000),
      secondLength: Math.round(Number(plainMetreMatch[2]) * 1000),
      unit: "metre",
      matchedText: plainMetreMatch[0],
    };
  }
  ///////////////////////////////CHANGES ENDED////////////////////////////////////////////////
  const millimetreMatch = text.match(MILLIMETRE_DIMENSION);
  if (millimetreMatch && Number(millimetreMatch[1]) >= MINIMUM_MILLIMETRE_DIMENSION && Number(millimetreMatch[2]) >= MINIMUM_MILLIMETRE_DIMENSION) {
    return {
      firstLength: Math.round(Number(millimetreMatch[1])),
      secondLength: Math.round(Number(millimetreMatch[2])),
      unit: "millimetre",
      matchedText: millimetreMatch[0],
    };
  }
  return null;
};

/**
 * Reads one length typed by the user: 12'6", 12', 3.6m, 3810, 3810mm.
 * A bare number of 60 or less is taken as feet (12 → 12 feet); 300 or more as millimetres.
 * Returns 0 when the text cannot be read.
 */
export const parseTypedLength = (typedText: string): number => {
  const text = typedText.trim();
  if (!text) return 0;
  const feetMatch = text.match(/^(\d{1,3})\s*['’′]\s*-?\s*(\d{1,2}(?:\.\d+)?)?\s*([½¼¾])?/);
  if (feetMatch) return feetInchesToMillimetres(feetMatch[1], feetMatch[2], feetMatch[3]);
  const metreMatch = text.match(/^(\d+(?:\.\d+)?)\s*m$/i);
  if (metreMatch) return Math.round(Number(metreMatch[1]) * 1000);
  const numberMatch = text.match(/^(\d+(?:\.\d+)?)\s*(?:mm)?$/i);
  if (numberMatch) {
    const value = Number(numberMatch[1]);
    if (value >= 300) return Math.round(value);
    if (value <= 60) return Math.round(value * 304.8);
  }
  return 0;
};

/** 3810 → 12'6" (to the nearest half inch) or "3810". Empty for 0. */
export const formatLength = (lengthInMillimetres: number, displayUnit: LengthDisplayUnit): string => {
  if (!lengthInMillimetres) return "";
  if (displayUnit === "millimetre") return String(Math.round(lengthInMillimetres));
  const totalHalfInches = Math.round((lengthInMillimetres / MILLIMETRES_PER_INCH) * 2);
  const totalInches = totalHalfInches / 2;
  const feet = Math.floor(totalInches / 12);
  const remainingInches = totalInches - feet * 12;
  return `${feet}'${Math.floor(remainingInches)}${remainingInches % 1 ? "½" : ""}"`;
};

export const millimetresToSquareFeet = (widthInMillimetres: number, depthInMillimetres: number): number =>
  Math.round(((widthInMillimetres * depthInMillimetres) / 92903.04) * 10) / 10;
