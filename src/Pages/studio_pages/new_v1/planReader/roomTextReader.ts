

//  roomtextreader.ts

import type { RoomKind } from "../types/studio.types";
import { parseDimension } from "./lengthParsing";
import type { DetectedRoom, ParsedDimension, PlanTextItem } from "./planReader.types";
////////////////////////////////CHANGES STARTED/////////////////////////////////////////
import { isFurnitureLabel } from "./furnitureTextReader";
///////////////////////////////CHANGES ENDED////////////////////////////////////////////////

const MINIMUM_ROOM_SIDE = 600;
const MAXIMUM_ROOM_SIDE = 20000;

/** Labels that are never rooms (lifts, shafts, notes, title block words…). */
const NOT_A_ROOM_PATTERN =
  /\b(size|qty|s\.?no|ots|shaft|duct|corridor|stair|staircase|slab|wide|lintel|sill|scale|loft|note|legend|ventilator|grill|joinery|parking|setback|road|plot|site|fire|schedule|drg|plan|dimensions?)\b/i;
const OPENING_WORD_PATTERN = /\b(door|window|vent|opening|french|sliding|upvc|frame)\b/i;

/** Room type from the label, for example "M.BED" → bedroom. */
export const roomKindFromName = (roomName: string): RoomKind => {
  const name = roomName.toLowerCase();
    if (/\blift\b|elevator/.test(name)) return "lift";
  if (/kitchen|pantry/.test(name)) return "kitchen";
  if (/kid|child|nursery/.test(name)) return "kidsRoom";
  if (/bed|guest|master/.test(name)) return "bedroom";
  if (/toilet|bath|wash\s*room|\bwc\b|powder|restroom/.test(name)) return "bathroom";
  if (/balcon|sit\s*out|deck|terrace|verandah|veranda|portico/.test(name)) return "balcony";
  if (/utility|wash\s*area|service|laundry|store/.test(name)) return "utility";
  if (/pooja|puja|prayer|mandir/.test(name)) return "pooja";
  if (/living|hall|lounge|family|drawing/.test(name)) return "living";
  if (/dining/.test(name)) return "dining";
  if (/foyer|lobby|entrance|entry|passage/.test(name)) return "foyer";
  if (/study|office|work|library/.test(name)) return "study";
  return "other";
};

const ROOM_NAME_REPLACEMENTS: [RegExp, string][] = [
  [/^m\.?\s*bed(room)?(\s+\d)?$/i, "Master bedroom"],
  [/^c\.?\s*toilet$/i, "Common toilet"],
  [/^m\.?\s*toilet$/i, "Master toilet"],
  [/^bed\s*-?\s*(\d)$/i, "Bedroom $1"],
  [/^bedroom\s*-?\s*(\d)$/i, "Bedroom $1"],
  [/^living\s*\/\s*dining$/i, "Living / dining"],
  [/^dress$/i, "Dress room"],
];

/** "M.BED" → "Master bedroom", "KITCHEN" → "Kitchen", "BED-02" → "Bedroom 2". */
export const cleanRoomName = (rawName: string): string => {
  const name = rawName
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[:\-–]+$/, "")
    .trim()
    .replace(/\s*[-–]\s*0*(\d+)$/, " $1");
  for (const [pattern, replacement] of ROOM_NAME_REPLACEMENTS) {
    if (pattern.test(name)) return name.replace(pattern, replacement);
  }
  const lowerCaseName = name.toLowerCase().replace(/\s*\/\s*/g, " / ");
  return (lowerCaseName.charAt(0).toUpperCase() + lowerCaseName.slice(1)).slice(0, 40);
};

/** True when the text looks like a room label rather than a tag, number, size or note. */
export const isRoomNameText = (text: string): boolean => {
  const trimmedText = text.trim();
  return (
    trimmedText.length >= 3 &&
    trimmedText.length <= 28 &&
    /[A-Za-z]{3}/.test(trimmedText) &&
    !/\d['’]/.test(trimmedText) &&
    !NOT_A_ROOM_PATTERN.test(trimmedText) &&
    !OPENING_WORD_PATTERN.test(trimmedText) &&
    !/^[A-Z]{1,3}\d+(\.\d+)?[\s'*]*(-|$)/.test(trimmedText) &&
    !/^[A-Z]{1,2}[\s'*]*(-|$)/.test(trimmedText) &&
    !/^\d+\s*[.)]/.test(trimmedText) &&
    !/^(up|dn|down|tm|ib)$/i.test(trimmedText)
  );
};

export const isSameTextDirection = (firstItem: PlanTextItem, secondItem: PlanTextItem): boolean =>
  Math.abs(((firstItem.angleDegrees - secondItem.angleDegrees + 540) % 360) - 180) <= 10;

interface DimensionCandidate {
  item: PlanTextItem;
  dimension: ParsedDimension;
  nameInSameText: string;
  matchedName: { text: string; centreX: number; centreY: number } | null;
}

interface NamePairing {
  candidate: DimensionCandidate;
  nameItem: PlanTextItem;
  score: number;
}

/**
 * Pairs each size text with the nearest room name written in the same direction, then turns each pair into a room.
 * Names with no size are kept as "name only" rooms (not selected) so the user can type their size.
 */
export const roomsFromText = (textItems: PlanTextItem[], startingReviewKey: number): DetectedRoom[] => {
  const dimensionCandidates: DimensionCandidate[] = [];
  const nameItems: PlanTextItem[] = [];
  for (const item of textItems) {
    const dimension = parseDimension(item.text);
    if (dimension) {
      dimensionCandidates.push({ item, dimension, nameInSameText: item.text.replace(dimension.matchedText, "").trim(), matchedName: null });
    } else if (isRoomNameText(item.text)) {
      nameItems.push(item);
    }
  }

  const usedNameItems = new Set<PlanTextItem>();
  const pairings: NamePairing[] = [];
  for (const candidate of dimensionCandidates) {
    if (candidate.nameInSameText && isRoomNameText(candidate.nameInSameText)) {
      candidate.matchedName = { text: candidate.nameInSameText, centreX: candidate.item.centreX, centreY: candidate.item.centreY };
      continue;
    }
    for (const nameItem of nameItems) {
      if (!isSameTextDirection(nameItem, candidate.item)) continue;
      const largestFontSize = Math.max(nameItem.fontSize, candidate.item.fontSize);
      const distance = Math.hypot(nameItem.centreX - candidate.item.centreX, nameItem.centreY - candidate.item.centreY);
      if (distance > largestFontSize * 3.6) continue;
      const angleInRadians = (candidate.item.angleDegrees * Math.PI) / 180;
      const offsetAcrossText =
        -(nameItem.centreX - candidate.item.centreX) * Math.sin(angleInRadians) + (nameItem.centreY - candidate.item.centreY) * Math.cos(angleInRadians);
      const unknownKindPenalty = roomKindFromName(nameItem.text) === "other" ? 1.8 : 1;
      const nameBelowSizePenalty = offsetAcrossText < 0 ? 1 : 1.4;
      ////////////////////////////////CHANGES STARTED/////////////////////////////////////////
      // A furniture label ("WARDROBE", "BED") near a room size is taken only when no real room name is closer.
      const furniturePenalty = isFurnitureLabel(nameItem.text) ? 2.5 : 1;
      pairings.push({ candidate, nameItem, score: distance * unknownKindPenalty * nameBelowSizePenalty * furniturePenalty });
      ///////////////////////////////CHANGES ENDED////////////////////////////////////////////////

    }
  }
  pairings.sort((firstPairing, secondPairing) => firstPairing.score - secondPairing.score);
  for (const pairing of pairings) {
    if (pairing.candidate.matchedName || usedNameItems.has(pairing.nameItem)) continue;
    pairing.candidate.matchedName = { text: pairing.nameItem.text, centreX: pairing.nameItem.centreX, centreY: pairing.nameItem.centreY };
    usedNameItems.add(pairing.nameItem);
    ////////////////////////////////CHANGES STARTED/////////////////////////////////////////
    // The name is part of a room now, so it is not read again as a furniture label.
    pairing.nameItem.isUsedForRoom = true;
    ///////////////////////////////CHANGES ENDED////////////////////////////////////////////////
  }

  const rooms: DetectedRoom[] = [];
  let nextReviewKey = startingReviewKey;
  for (const candidate of dimensionCandidates) {
    if (candidate.matchedName) candidate.item.isUsedForRoom = true;
  }
  for (const candidate of dimensionCandidates) {
    const matchedName = candidate.matchedName;
    if (!matchedName || NOT_A_ROOM_PATTERN.test(matchedName.text) || OPENING_WORD_PATTERN.test(matchedName.text)) continue;
    const { firstLength, secondLength } = candidate.dimension;
    if (firstLength < MINIMUM_ROOM_SIDE || secondLength < MINIMUM_ROOM_SIDE || firstLength > MAXIMUM_ROOM_SIDE || secondLength > MAXIMUM_ROOM_SIDE) continue;
    // On a vertical label the first number runs along the text, which is the room's depth on the page.
    const isVerticalText = Math.abs(Math.sin((candidate.item.angleDegrees * Math.PI) / 180)) > 0.7;
    rooms.push({
      reviewKey: nextReviewKey++,
      name: cleanRoomName(matchedName.text),
      roomKind: roomKindFromName(matchedName.text),
      width: isVerticalText ? secondLength : firstLength,
      depth: isVerticalText ? firstLength : secondLength,
      labelPosition: { x: (matchedName.centreX + candidate.item.centreX) / 2, y: (matchedName.centreY + candidate.item.centreY) / 2 },
      box: null,
      source: "drawingText",
      isSelected: true,
      wallFitScore: null,
    });
  }

  for (const nameItem of nameItems) {
    if (usedNameItems.has(nameItem)) continue;
    ////////////////////////////////CHANGES STARTED/////////////////////////////////////////
    // A furniture label with no size is furniture, not a room ("BED", "STUDY TABLE" used to become rooms).
    if (isFurnitureLabel(nameItem.text)) continue;
    ///////////////////////////////CHANGES ENDED////////////////////////////////////////////////
    const roomKind = roomKindFromName(nameItem.text);
    if (roomKind === "other") continue;
    const isNearExistingRoom = rooms.some(
      (room) =>
        room.labelPosition !== null &&
        Math.hypot(room.labelPosition.x - nameItem.centreX, room.labelPosition.y - nameItem.centreY) < nameItem.fontSize * (room.roomKind === roomKind ? 9 : 2)
    );
    if (isNearExistingRoom) continue;
    ////////////////////////////////CHANGES STARTED/////////////////////////////////////////
    nameItem.isUsedForRoom = true;
    ///////////////////////////////CHANGES ENDED////////////////////////////////////////////////
    rooms.push({
      reviewKey: nextReviewKey++,
      name: cleanRoomName(nameItem.text),
      roomKind,
      width: 0,
      depth: 0,
      labelPosition: { x: nameItem.centreX, y: nameItem.centreY },
      box: null,
      source: "nameOnly",
      isSelected: false,
      wallFitScore: null,
    });
  }
  return rooms;
};

/**
 * First guess of millimetres per pixel. Room labels sit near room centres, so the distance between
 * neighbouring labels is roughly half of each room's size added together. The most common answer wins.
 */
export const estimateScaleFromLabels = (rooms: DetectedRoom[]): number => {
  const roomsWithSizes = rooms.filter((room) => room.width > 0 && room.depth > 0 && room.labelPosition !== null);
  const candidateScales: number[] = [];
  for (const room of roomsWithSizes) {
    const ownLabel = room.labelPosition;
    if (!ownLabel) continue;
    const neighbours = roomsWithSizes
      .filter((otherRoom) => otherRoom !== room)
      .map((otherRoom) => {
        const otherLabel = otherRoom.labelPosition ?? ownLabel;
        return { otherRoom, horizontalGap: otherLabel.x - ownLabel.x, verticalGap: otherLabel.y - ownLabel.y };
      })
      .sort((first, second) => Math.hypot(first.horizontalGap, first.verticalGap) - Math.hypot(second.horizontalGap, second.verticalGap))
      .slice(0, 3);
    for (const { otherRoom, horizontalGap, verticalGap } of neighbours) {
      if (Math.abs(horizontalGap) > Math.abs(verticalGap) * 1.6 && Math.abs(horizontalGap) > 4) {
        candidateScales.push((room.width + otherRoom.width) / 2 / Math.abs(horizontalGap));
      } else if (Math.abs(verticalGap) > Math.abs(horizontalGap) * 1.6 && Math.abs(verticalGap) > 4) {
        candidateScales.push((room.depth + otherRoom.depth) / 2 / Math.abs(verticalGap));
      }
    }
  }
  if (candidateScales.length === 0) return 0;
  const logarithms = candidateScales.map(Math.log).sort((first, second) => first - second);
  let bestLogarithm = 0;
  let bestNeighbourCount = 0;
  for (const logarithm of logarithms) {
    const neighbourCount = logarithms.filter((other) => Math.abs(other - logarithm) < 0.12).length;
    if (neighbourCount > bestNeighbourCount) {
      bestNeighbourCount = neighbourCount;
      bestLogarithm = logarithm;
    }
  }
  const closeLogarithms = logarithms.filter((logarithm) => Math.abs(logarithm - bestLogarithm) < 0.12);
  return Math.exp(closeLogarithms[Math.floor(closeLogarithms.length / 2)]);
};
