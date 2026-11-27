////////////////////////////////CHANGES STARTED/////////////////////////////////////////
// furnitureTextReader.ts  (NEW FILE)
import { FURNITURE_CATALOG } from "../catalog/furnitureCatalog";
import type { DetectedFurniture, DetectedRoom, PixelBox, PlanTextItem } from "./planReader.types";
import { roomBoxOnPage } from "./wallFitting";

/**
 * Furniture is read from the plan only: a room gets the furniture whose label is written inside it
 * ("WARDROBE", "TV UNIT", "SHOE RACK"…). Nothing is added because of the room type any more.
 * Floor plans give no furniture sizes, so each one gets the standard width below (clamped to the catalogue's
 * smallest and largest width for the type); height and depth come from the catalogue.
 *
 * Only modular furniture the studio builds is read. Loose furniture (sofa, dining table, fridge, washing machine)
 * and sanitary fittings are left out on purpose: they are not made by the carpenter.
 */
interface FurnitureLabelRule {
  pattern: RegExp;
  furnitureType: string;
  standardWidth: number;
}

/** Checked in this order: the first rule that matches wins ("KING BED" before "BED"). */
const FURNITURE_LABEL_RULES: FurnitureLabelRule[] = [
  { pattern: /\b(ward\s*robes?|w\s*\/\s*r(obe)?|w\.\s*r\.?|wardrobe)\b/i, furnitureType: "wardrobe", standardWidth: 1200 },
  { pattern: /\bking(\s*size)?\s*(bed|cot)\b/i, furnitureType: "kingBedWithStorage", standardWidth: 1800 },
  { pattern: /\b(single|bunk|kids?)\s*(bed|cot)\b/i, furnitureType: "singleBedWithStorage", standardWidth: 900 },
  { pattern: /\b(queen(\s*size)?|double|d\.)\s*(bed|cot)\b/i, furnitureType: "queenBedWithStorage", standardWidth: 1500 },
  { pattern: /^\s*(bed|cot|q\.?\s*bed|d\.?\s*bed)\s*$/i, furnitureType: "queenBedWithStorage", standardWidth: 1500 },
  { pattern: /\b(bed\s*side(\s*table)?|side\s*table|night\s*stand)\b/i, furnitureType: "bedsideTable", standardWidth: 450 },
  { pattern: /\b(dressing(\s*(table|unit|mirror))?|dresser)\b/i, furnitureType: "dressingUnit", standardWidth: 900 },
  { pattern: /\b(t\.?\s*v\.?(\s*(unit|cabinet|panel|wall))?|lcd(\s*unit)?|led\s*unit|media\s*unit|entertainment\s*unit)\b/i, furnitureType: "tvUnit", standardWidth: 1800 },
  { pattern: /\b(book\s*(shelf|shelves|case|rack)|library\s*unit)\b/i, furnitureType: "bookshelf", standardWidth: 900 },
  { pattern: /\b(crockery(\s*unit)?|display\s*unit|show\s*case|bar\s*unit|bar\s*counter)\b/i, furnitureType: "crockeryUnit", standardWidth: 1200 },
  { pattern: /\b(pooja\s*(unit|shelf|cabinet)|puja\s*(unit|shelf)|mandir|temple\s*unit)\b/i, furnitureType: "poojaUnit", standardWidth: 900 },
  { pattern: /\b(shoe\s*(rack|cabinet|unit|storage))\b/i, furnitureType: "shoeRack", standardWidth: 900 },
  { pattern: /\b(seating\s*bench|bench)\b/i, furnitureType: "seatingBench", standardWidth: 1200 },
   //////////////////////////////CHANGES STARTED////////////////////////////
  // "SWING", "JHOOLA", "JHULA", "OONJAL" (not "swing door").
  { pattern: /\b(jhoola|jhula|jhoola\s*swing|oonjal|unjal|swing(\s*(unit|seat|chair))?)\b(?!\s*door)/i, furnitureType: "swingUnit", standardWidth: 1200 },
  ///////////////////////////////CHAGNES ENDED////////////////////////////////////
  { pattern: /\b(study\s*(table|desk|unit)|work\s*(table|desk|station)|computer\s*table|desk)\b/i, furnitureType: "studyTable", standardWidth: 1200 },
  { pattern: /\b(kitchen\s*sink|sink)\b/i, furnitureType: "sinkUnit", standardWidth: 900 },
  { pattern: /\b(hob|stove|cooking\s*range|kitchen\s*(counter|platform)|k\.\s*p\.?|counter|platform)\b/i, furnitureType: "baseUnit", standardWidth: 900 },
  { pattern: /\b(tall\s*(unit|storage)|pantry\s*unit|larder|storage\s*unit)\b/i, furnitureType: "tallStorageUnit", standardWidth: 600 },
  { pattern: /\b(over\s*head(\s*(unit|cabinet|storage))?|wall\s*(cabinet|unit)|o\s*\/\s*h)\b/i, furnitureType: "wallUnit", standardWidth: 900 },
  { pattern: /\bloft\b/i, furnitureType: "loft", standardWidth: 1200 },
  { pattern: /\bmirror\b/i, furnitureType: "mirrorPanel", standardWidth: 600 },
];

/** Labels that name a space, not a unit: "DRESSING ROOM", "POOJA ROOM", "STORE AREA". */
const SPACE_WORD_PATTERN = /\b(room|area|space|zone|lobby|passage|toilet|bath|balcony|terrace)\b/i;
/** Notes and title-block words that mention furniture but are not labels on the plan. */
const NOTE_WORD_PATTERN = /\b(note|notes|legend|schedule|drawing|drg|scale|plan|detail|section|elevation|by\s+client|by\s+owner|existing)\b/i;
const LONGEST_FURNITURE_LABEL = 30;

export interface FurnitureLabelMatch {
  furnitureType: string;
  standardWidth: number;
}

/** The furniture a label names, or null. "WARDROBE" → wardrobe; "DRESSING ROOM" → null (it is a room). */
export const furnitureFromLabel = (labelText: string): FurnitureLabelMatch | null => {
  const text = labelText.trim();
  if (!text || text.length > LONGEST_FURNITURE_LABEL || SPACE_WORD_PATTERN.test(text) || NOTE_WORD_PATTERN.test(text)) return null;
  for (const rule of FURNITURE_LABEL_RULES) {
    if (!rule.pattern.test(text) || !FURNITURE_CATALOG[rule.furnitureType]) continue;
    const catalogEntry = FURNITURE_CATALOG[rule.furnitureType];
    return {
      furnitureType: rule.furnitureType,
      standardWidth: Math.min(catalogEntry.maximumWidth, Math.max(catalogEntry.minimumWidth, rule.standardWidth)),
    };
  }
  return null;
};

export const isFurnitureLabel = (labelText: string): boolean => furnitureFromLabel(labelText) !== null;

/** Standard width of a furniture type added by hand (same widths as the plan labels). */
export const standardFurnitureWidth = (furnitureType: string): number => {
  const catalogEntry = FURNITURE_CATALOG[furnitureType];
  if (!catalogEntry) return 900;
  const rule = FURNITURE_LABEL_RULES.find((candidate) => candidate.furnitureType === furnitureType);
  const width = rule ? rule.standardWidth : Math.round((catalogEntry.minimumWidth + catalogEntry.maximumWidth) / 2 / 50) * 50;
  return Math.min(catalogEntry.maximumWidth, Math.max(catalogEntry.minimumWidth, width));
};

const isInsideBox = (box: PixelBox, x: number, y: number): boolean => x >= box.left && x <= box.right && y >= box.top && y <= box.bottom;
const distanceToBox = (box: PixelBox, x: number, y: number): number =>
  Math.hypot(Math.max(box.left - x, 0, x - box.right), Math.max(box.top - y, 0, y - box.bottom));
const boxArea = (box: PixelBox): number => (box.right - box.left) * (box.bottom - box.top);

/**
 * The room a point on the page belongs to: the smallest room box around it; otherwise the nearest box or room
 * label within `reach` pixels. Null when no room is near (a label outside the flat).
 */
export const roomForPoint = (rooms: DetectedRoom[], millimetresPerPixel: number, x: number, y: number, reach: number): DetectedRoom | null => {
  let best: { room: DetectedRoom; score: number } | null = null;
  for (const room of rooms) {
    const box = roomBoxOnPage(room, millimetresPerPixel);
    let score: number;
    if (box && isInsideBox(box, x, y)) score = -1 / Math.max(boxArea(box), 1);
    else if (box) score = distanceToBox(box, x, y);
    else if (room.labelPosition) score = Math.hypot(room.labelPosition.x - x, room.labelPosition.y - y);
    else continue;
    if (score > reach) continue;
    if (!best || score < best.score) best = { room, score };
  }
  return best ? best.room : null;
};

/**
 * Furniture labels on the plan → furniture of the room each label is in.
 * Text already used as a room name or size is skipped. `startingKey` numbers the furniture for the review list.
 */
export const furnitureFromText = (
  textItems: PlanTextItem[],
  rooms: DetectedRoom[],
  millimetresPerPixel: number,
  startingKey: number
): { furniture: DetectedFurniture[]; unplacedLabels: string[] } => {
  const furniture: DetectedFurniture[] = [];
  const unplacedLabels: string[] = [];
  let nextKey = startingKey;
  for (const item of textItems) {
    if (item.isUsedForRoom) continue;
    const match = furnitureFromLabel(item.text);
    if (!match) continue;
    const room = roomForPoint(rooms, millimetresPerPixel, item.centreX, item.centreY, item.fontSize * 6);
    if (!room) {
      unplacedLabels.push(item.text.trim());
      continue;
    }
    furniture.push({
      furnitureKey: nextKey++,
      roomReviewKey: room.reviewKey,
      furnitureType: match.furnitureType,
      label: item.text.trim(),
      position: { x: item.centreX, y: item.centreY },
      width: match.standardWidth,
      source: "planText",
    });
  }
  return { furniture, unplacedLabels };
};
///////////////////////////////CHANGES ENDED////////////////////////////////////////////////
