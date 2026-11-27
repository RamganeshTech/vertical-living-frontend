//////////////////////////////CHANGES STARTED////////////////////////////
// furnitureVariants.ts
// Design variations of the modular units (wardrobe, study table, shoe rack, …). The chosen variation is saved on the
// unit as `designVariant`; no value = the first (standard) design, so studios saved before this look the same.
// One front planner (planStorageFronts) is used by the 3D builder and by the preview cards, so both always match.
import type { ShutterType, WallRow } from "../types/studio.types";

/** How the fronts of a cabinet open. */
export type FrontStyle = "hinged" | "sliding" | "liftUp" | "tiltOut" | "louvred" | "drawers";

/** How a study table is built. */
export type TableStyle = "classic" | "pedestal" | "hutch" | "floating";

export interface VariantLayout {
  front?: FrontStyle;
  /** Drawers across the bottom, under the shutters. */
  bottomDrawers?: number;
  /** Drawers across the top, above the shutters. */
  topDrawers?: number;
  /** An open shelf column on one side (units 900 mm and wider). */
  openSide?: "left" | "right";
  /** Width of the open side column, mm (default 450). */
  openSideWidth?: number;
  /** Share of the height left open at the top (0–1). */
  openTopFraction?: number;
  /** Share of the closed height with glass shutters at the top (0–1); the rest stays solid. */
  glassTopFraction?: number;
  /** Study tables only. */
  table?: TableStyle;
  /** Drawer units only: an open niche above the drawers. */
  openNiche?: boolean;
}

/** Options set on the unit when the variation is picked (only those the unit type offers are applied). */
export interface VariantOptions {
  shutterType?: ShutterType;
  shelfCount?: number;
  drawerCount?: number;
  hasHangingRod?: boolean;
}

export interface FurnitureDesignVariant {
  variantKey: string;
  label: string;
  description: string;
  layout: VariantLayout;
  options?: VariantOptions;
}

const variant = (variantKey: string, label: string, description: string, layout: VariantLayout = {}, options?: VariantOptions): FurnitureDesignVariant => ({ variantKey, label, description, layout, options });

/** Variations per furniture type. The first one is the standard design. Types not listed have one design only. */
export const FURNITURE_VARIANTS: Record<string, FurnitureDesignVariant[]> = {
  wardrobe: [
    variant("hinged", "Hinged shutters", "Full-height hinged doors; hanging rod and shelves inside.", {}, { shutterType: "standard" }),
    variant("sliding", "Sliding shutters", "Doors slide on a top track; no swing space needed in small rooms.", { front: "sliding" }, { shutterType: "standard" }),
    variant("withDrawers", "Shutters + drawers", "Hinged doors above, two drawers along the bottom.", { bottomDrawers: 2 }, { shutterType: "standard" }),
    variant("openSide", "Open side shelves", "Hinged doors with an open display column on the right.", { openSide: "right" }, { shutterType: "standard" }),
  ],
  studyTable: [
    variant("classic", "Panel + metal legs", "Side panel, two metal legs and one drawer.", { table: "classic" }, { drawerCount: 1 }),
    variant("pedestal", "Drawer pedestal", "A three-drawer pedestal on one side for files and stationery.", { table: "pedestal" }, { drawerCount: 3 }),
    variant("hutch", "With overhead shelf", "Open book shelf fixed on the wall above the table.", { table: "hutch" }, { drawerCount: 1 }),
    variant("floating", "Wall-hung (floating)", "Fixed to the wall, no legs; easy to clean under.", { table: "floating" }, { drawerCount: 1 }),
  ],
  shoeRack: [
    variant("hinged", "Hinged shutters", "Plain doors with shelves inside.", {}, { shutterType: "standard" }),
    variant("tiltOut", "Tilt-out flaps", "Slim flaps that tilt out; shoes stand at an angle.", { front: "tiltOut" }, { shutterType: "standard" }),
    variant("louvred", "Louvred (ventilated)", "Slatted doors let air through and keep odour out.", { front: "louvred" }, { shutterType: "standard" }),
    variant("openWithDrawer", "Open + top drawer", "Open shelves with a drawer on top for keys and polish.", { topDrawers: 1 }, { shutterType: "open" }),
  ],
  bookshelf: [
    variant("open", "Open shelves", "Fully open book shelves.", {}, { shutterType: "open" }),
    variant("closedBottom", "Open top, closed bottom", "Open shelves above, hinged doors below for storage.", { openTopFraction: 0.6 }, { shutterType: "standard" }),
    variant("glass", "Glass shutters", "Framed glass doors keep the books dust-free.", {}, { shutterType: "glass" }),
  ],
  crockeryUnit: [
    variant("glass", "Full glass", "Framed glass doors over the full height.", {}, { shutterType: "glass" }),
    variant("glassTop", "Glass top, solid bottom", "Display glass above, closed storage below.", { glassTopFraction: 0.6 }, { shutterType: "standard" }),
    variant("openTop", "Open top, solid bottom", "Open display shelves above, doors below.", { openTopFraction: 0.55 }, { shutterType: "standard" }),
  ],
  poojaUnit: [
    variant("open", "Open mandir", "Open shelves for the idols.", {}, { shutterType: "open" }),
    variant("closedBottom", "Open top, closed bottom", "Open mandir above, doors below for pooja items.", { openTopFraction: 0.6 }, { shutterType: "standard" }),
    variant("withDrawers", "Open + drawers", "Open mandir with two drawers below.", { bottomDrawers: 2 }, { shutterType: "open" }),
  ],
  tvUnit: [
    variant("flap", "Flap shutters", "Doors along the unit with handles at the top.", {}, { shutterType: "standard" }),
    variant("drawers", "Drawers", "A row of drawers along the unit.", { front: "drawers" }, { shutterType: "standard" }),
    variant("open", "Open", "Open shelf for the set-top box and speakers.", {}, { shutterType: "open" }),
  ],
  baseUnit: [
    variant("shutters", "Shutters", "Hinged doors with a shelf inside.", {}, { shutterType: "standard" }),
    variant("drawerOnTop", "Drawer + shutters", "A top drawer for cutlery with doors below.", { topDrawers: 1 }, { shutterType: "standard" }),
  ],
  wallUnit: [
    variant("hinged", "Hinged shutters", "Standard side-opening doors.", {}, { shutterType: "standard" }),
    variant("liftUp", "Lift-up flap", "Doors open upward on a lift-up fitting.", { front: "liftUp" }, { shutterType: "standard" }),
    variant("glass", "Glass shutters", "Framed glass doors to show crockery.", {}, { shutterType: "glass" }),
  ],
  tallStorageUnit: [
    variant("hinged", "Hinged shutters", "Full-height doors with shelves inside.", {}, { shutterType: "standard" }),
    variant("withDrawers", "Shutters + drawers", "Doors above, two drawers below.", { bottomDrawers: 2 }, { shutterType: "standard" }),
    variant("glassTop", "Glass top, solid bottom", "Glass doors above, solid doors below.", { glassTopFraction: 0.4 }, { shutterType: "standard" }),
  ],
  loft: [
    variant("hinged", "Hinged shutters", "Side-opening loft doors.", {}, { shutterType: "standard" }),
    variant("liftUp", "Lift-up flap", "Loft doors that lift up.", { front: "liftUp" }, { shutterType: "standard" }),
  ],
  bedsideTable: [
    variant("twoDrawers", "Two drawers", "Two equal drawers.", {}, { drawerCount: 2 }),
    variant("drawerNiche", "Drawer + open niche", "One drawer with an open niche above for books and a phone.", { openNiche: true }, { drawerCount: 1 }),
  ],
  dressingUnit: [
    variant("drawers", "Drawers", "Stacked drawers under the mirror.", {}, { drawerCount: 3 }),
    variant("drawerNiche", "Drawers + open niche", "Two drawers with an open niche for daily-use items.", { openNiche: true }, { drawerCount: 2 }),
  ],
  vanityUnit: [
    variant("shutters", "Shutters", "Doors under the wash basin.", {}, { shutterType: "standard" }),
    variant("drawers", "Drawers", "Drawers side by side under the basin.", { front: "drawers" }, { shutterType: "standard" }),
  ],
  bathroomTallUnit: [
    variant("hinged", "Hinged shutters", "Full-height doors.", {}, { shutterType: "standard" }),
    variant("openTop", "Open top, closed bottom", "Open shelves for towels above, doors below.", { openTopFraction: 0.4 }, { shutterType: "standard" }),
  ],
};

export const variantsFor = (furnitureType: string): FurnitureDesignVariant[] => FURNITURE_VARIANTS[furnitureType] ?? [];

/** The unit's design variation (the standard one when none is saved or the saved key is unknown). */
export const variantOf = (item: { furnitureType: string; designVariant?: string | null }): FurnitureDesignVariant | null => {
  const variants = variantsFor(item.furnitureType);
  if (variants.length === 0) return null;
  return variants.find((candidate) => candidate.variantKey === item.designVariant) ?? variants[0];
};

export const variantLayoutOf = (item: { furnitureType: string; designVariant?: string | null }): VariantLayout => variantOf(item)?.layout ?? {};

// ---------------------------------------------------------------- fronts of a cabinet (3D and preview) ----

export type FrontKind = "solid" | "glass" | "drawer" | "louvred" | "flap" | "tiltFlap" | "slidingPanel";
export type HandlePlacement = "nearTop" | "nearBottom" | "middle" | "leftEdge" | "rightEdge" | "slideLeft" | "slideRight";

export interface PlannedFront {
  x0: number; x1: number; y0: number; y1: number;
  kind: FrontKind;
  handle: HandlePlacement;
  /** Sliding doors: 0 = back track, 1 = front track. */
  layer: number;
  /** Position among the doors of its zone (the mirror accessory goes on index 0). */
  index: number;
}

export interface FrontPlan {
  /** The closed part of the width (the rest is the open side column). */
  closedLeft: number;
  closedRight: number;
  /** Vertical divider boards (x, mm) between the closed part and an open column. */
  dividers: number[];
  /** Fixed horizontal boards (y, mm) between drawers, open parts and shutters, across the closed part. */
  boards: number[];
  fronts: PlannedFront[];
  /** Open (no front) areas, for books and display. */
  openZones: { x0: number; x1: number; y0: number; y1: number }[];
  isSliding: boolean;
}

/** Standard door count: one up to 600 mm, two up to 1200 mm, then one per 600 mm. */
const doorCount = (width: number) => (width <= 600 ? 1 : width <= 1200 ? 2 : Math.ceil(width / 600));

const spansBetween = (left: number, right: number, count: number, gap: number): [number, number][] => {
  const doorWidth = (right - left - gap * (count + 1)) / count;
  return Array.from({ length: count }, (_unused, index) => [left + gap + index * (doorWidth + gap), left + gap + index * (doorWidth + gap) + doorWidth]);
};

/**
 * Lays out the fronts of a cabinet from its size, shutter type and variation. Coordinates in mm: x from 0 to width,
 * y from `bottom` to `top`. With no variation this gives exactly the standard hinged doors.
 */
export const planStorageFronts = (input: {
  width: number; bottom: number; top: number; shutterType: ShutterType; isOpen: boolean; layout: VariantLayout; wallRow: WallRow | undefined; gap: number;
}): FrontPlan => {
  const { width, bottom, top, shutterType, isOpen, layout, wallRow, gap } = input;
  const plan: FrontPlan = { closedLeft: 0, closedRight: width, dividers: [], boards: [], fronts: [], openZones: [], isSliding: false };

  if (layout.openSide && width >= 900) {
    const columnWidth = Math.min(layout.openSideWidth ?? 450, width * 0.45);
    if (layout.openSide === "right") plan.closedRight = width - columnWidth; else plan.closedLeft = columnWidth;
    plan.dividers.push(layout.openSide === "right" ? plan.closedRight : plan.closedLeft);
    plan.openZones.push(layout.openSide === "right" ? { x0: plan.closedRight, x1: width, y0: bottom, y1: top } : { x0: 0, x1: plan.closedLeft, y0: bottom, y1: top });
  }
  const left = plan.closedLeft;
  const right = plan.closedRight;
  const totalHeight = top - bottom;
  const drawerHeight = Math.max(150, Math.min(220, totalHeight * 0.14));
  let low = bottom;
  let high = top;

  const addDrawerRow = (rowBottom: number, rowTop: number, index: number) => {
    plan.fronts.push({ x0: left + gap, x1: right - gap, y0: rowBottom + gap, y1: rowTop, kind: "drawer", handle: "middle", layer: 0, index });
  };
  const bottomDrawers = Math.max(0, Math.round(layout.bottomDrawers ?? 0));
  for (let drawer = 0; drawer < bottomDrawers; drawer += 1) {
    addDrawerRow(low, low + drawerHeight, drawer);
    low += drawerHeight;
  }
  if (bottomDrawers > 0) plan.boards.push(low);
  const topDrawers = Math.max(0, Math.round(layout.topDrawers ?? 0));
  for (let drawer = 0; drawer < topDrawers; drawer += 1) {
    addDrawerRow(high - drawerHeight, high - gap, drawer);
    high -= drawerHeight;
  }
  if (topDrawers > 0) plan.boards.push(high);

  if (layout.openTopFraction && layout.openTopFraction > 0) {
    const split = low + (high - low) * (1 - Math.min(0.9, layout.openTopFraction));
    plan.boards.push(split);
    plan.openZones.push({ x0: left, x1: right, y0: split, y1: high });
    high = split;
  }
  if (isOpen || high - low < 80) {
    plan.openZones.push({ x0: left, x1: right, y0: low, y1: high });
    return plan;
  }
  if (layout.glassTopFraction && layout.glassTopFraction > 0) {
    const split = low + (high - low) * (1 - Math.min(0.9, layout.glassTopFraction));
    plan.boards.push(split);
    const glassSpans = spansBetween(left, right, doorCount(right - left), gap);
    glassSpans.forEach(([x0, x1], index) => plan.fronts.push({ x0, x1, y0: split + gap, y1: high - gap, kind: "glass", handle: "nearBottom", layer: 0, index }));
    high = split;
  }

  const zoneWidth = right - left;
  const zoneHeight = high - low;
  const style: FrontStyle = layout.front ?? "hinged";
  const y0 = low + gap;
  const y1 = high - gap;
  if (style === "sliding") {
    plan.isSliding = true;
    const count = zoneWidth > 2100 ? 3 : 2;
    const overlap = 30;
    const panelWidth = (zoneWidth - 2 * gap + overlap * (count - 1)) / count;
    for (let index = 0; index < count; index += 1) {
      const x0 = left + gap + index * (panelWidth - overlap);
      plan.fronts.push({ x0, x1: x0 + panelWidth, y0, y1, kind: "slidingPanel", handle: index === count - 1 ? "slideLeft" : "slideRight", layer: index % 2, index });
    }
    return plan;
  }
  if (style === "liftUp") {
    const count = Math.max(1, Math.ceil(zoneWidth / 900));
    spansBetween(left, right, count, gap).forEach(([x0, x1], index) => plan.fronts.push({ x0, x1, y0, y1, kind: shutterType === "glass" ? "glass" : "flap", handle: wallRow === "upper" ? "nearBottom" : "nearTop", layer: 0, index }));
    return plan;
  }
  if (style === "tiltOut") {
    const rows = Math.max(2, Math.min(4, Math.round(zoneHeight / 280)));
    const columns = zoneWidth > 1200 ? 2 : 1;
    const rowHeight = (zoneHeight - gap) / rows;
    let index = 0;
    for (let row = 0; row < rows; row += 1) {
      const rowBottom = low + gap + row * rowHeight;
      for (const [x0, x1] of spansBetween(left, right, columns, gap)) {
        plan.fronts.push({ x0, x1, y0: rowBottom, y1: rowBottom + rowHeight - gap, kind: "tiltFlap", handle: "nearTop", layer: 0, index });
        index += 1;
      }
    }
    return plan;
  }
  if (style === "drawers") {
    spansBetween(left, right, doorCount(zoneWidth), gap).forEach(([x0, x1], index) => plan.fronts.push({ x0, x1, y0, y1, kind: "drawer", handle: "middle", layer: 0, index }));
    return plan;
  }
  // Hinged (and louvred) doors; tall pairs open from the middle, as before.
  const spans = spansBetween(left, right, doorCount(zoneWidth), gap);
  spans.forEach(([x0, x1], index) => {
    const handle: HandlePlacement = wallRow === "upper" ? "nearBottom" : top - bottom < 1000 ? "nearTop" : spans.length === 1 ? "rightEdge" : index % 2 === 0 ? "rightEdge" : "leftEdge";
    plan.fronts.push({ x0, x1, y0, y1, kind: style === "louvred" ? "louvred" : shutterType === "glass" ? "glass" : "solid", handle, layer: 0, index });
  });
  return plan;
};
///////////////////////////////CHAGNES ENDED////////////////////////////////////
