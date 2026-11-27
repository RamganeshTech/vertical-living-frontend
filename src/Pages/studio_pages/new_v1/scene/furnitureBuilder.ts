// furnitureBuilder.ts
//////////////////////////////CHANGES STARTED////////////////////////////
// import type { Group, Material } from "three";
import type { Group, Material, Texture } from "three";
///////////////////////////////CHAGNES ENDED////////////////////////////////////
import { FURNITURE_CATALOG } from "../catalog/furnitureCatalog";
import { isShutterFinishKind } from "../catalog/furnitureFinishCatalog";
import type { HandleStyle } from "../catalog/furnitureFinishCatalog";
import type { EditorFurniture } from "../editor/editorModel";
import type { MaterialLibrary, ShutterLook } from "./finishMaterials";
import { PartBuilder } from "./partBuilder";
//////////////////////////////CHANGES STARTED////////////////////////////
// import { loadMaterialTexture, texturePanel } from "./materialTextures";
import { getLoadedMaterialTexture, loadMaterialTexture, texturePanel } from "./materialTextures";
///////////////////////////////CHAGNES ENDED//////////////////////////////////// 

//////////////////////////////CHANGES STARTED////////////////////////////
import { planStorageFronts, variantLayoutOf } from "../catalog/furnitureVariants";
///////////////////////////////CHAGNES ENDED////////////////////////////////////


/** The room-wide furniture look, with the defaults already filled in. */
export interface RoomFurnitureLook {
  shutter: ShutterLook;
  carcassColour: string;
  countertopType: string;
  countertopColour: string;
  handleStyle: HandleStyle;
  handleColour: string;
  fabricAccent: string;
}

const BOARD = 18;
const BACK_PANEL = 6;
const GAP = 3;
const SHUTTER = 18;
const WORKTOP = 20;
const HEADBOARD_FABRIC = "#7A8794";
const BOOK_COLOURS = ["#8E2C2C", "#24345C", "#2F7D62", "#D29A2E", "#EEE8DC", "#3D3F45", "#B5654A", "#5A7AA8"];

/** Deterministic random numbers from a text, so books and stitching look the same on every rebuild. */
const randomFrom = (seedText: string): (() => number) => {
  let state = 2166136261;
  for (const character of seedText) state = Math.imul(state ^ character.charCodeAt(0), 16777619) >>> 0;
  return () => {
    state = Math.imul(state ^ (state >>> 15), 2246822507) >>> 0;
    state = Math.imul(state ^ (state >>> 13), 3266489909) >>> 0;
    return ((state ^= state >>> 16) >>> 0) / 4294967296;
  };
};

export interface UnitContext {
  parts: PartBuilder;
  item: EditorFurniture;
  look: RoomFurnitureLook;
  library: MaterialLibrary;
  shutterMaterial: Material;
  carcassMaterial: Material;
  shutterLook: ShutterLook;  // ← ADD THIS
  bottom: number;
  top: number;
  width: number;
  depth: number;
}

const hasAccessory = (item: EditorFurniture, accessoryType: string): boolean => item.accessories.some((accessory) => accessory.accessoryType === accessoryType);

/** A handle on a shutter or drawer front. `isVertical` for tall doors; `edge` is where on the front it goes. */
const addHandle = (context: UnitContext, frontLeft: number, frontRight: number, frontBottom: number, frontTop: number, placement: "nearTop" | "nearBottom" | "middle" | "leftEdge" | "rightEdge") => {
  const { parts, look, library, depth } = context;
  if (look.handleStyle === "handleless") return;
  const metal = library.metal(look.handleColour);
  const front = depth + SHUTTER;
  if (look.handleStyle === "gProfile") {
    const y = placement === "nearBottom" ? frontBottom : frontTop - 22;
    parts.box(metal, frontLeft, frontRight, y, y + 22, front, front + 8);
    return;
  }
  const centreY = placement === "nearTop" ? frontTop - 60 : placement === "nearBottom" ? frontBottom + 60 : Math.min((frontBottom + frontTop) / 2, 1050);
  const centreX = placement === "leftEdge" ? frontLeft + 45 : placement === "rightEdge" ? frontRight - 45 : (frontLeft + frontRight) / 2;
  if (look.handleStyle === "knob") {
    parts.cylinder(metal, 14, 14, 26, [centreX, centreY, front + 13], [Math.PI / 2, 0, 0], 16);
    return;
  }
  const isVertical = placement === "leftEdge" || placement === "rightEdge";
  const length = Math.min(isVertical ? 300 : 192, Math.max(96, (isVertical ? frontTop - frontBottom : frontRight - frontLeft) * 0.4));
  if (isVertical) parts.box(metal, centreX - 6, centreX + 6, centreY - length / 2, centreY + length / 2, front + 22, front + 32);
  else parts.box(metal, centreX - length / 2, centreX + length / 2, centreY - 6, centreY + 6, front + 22, front + 32);
  // Two standoffs hold the bar off the front.
  for (const offset of [-length / 2 + 15, length / 2 - 15]) {
    if (isVertical) parts.box(metal, centreX - 5, centreX + 5, centreY + offset - 5, centreY + offset + 5, front, front + 22);
    else parts.box(metal, centreX + offset - 5, centreX + offset + 5, centreY - 5, centreY + 5, front, front + 22);
  }
};


//////////////////////////////CHANGES STARTED////////////////////////////
// Moved to planStorageFronts (catalog/furnitureVariants.ts), which also lays out the design variations.
// /** Shutters across the front: one up to 600 mm, two up to 1200 mm, then one per 600 mm. */
// const shutterSpans = (width: number): [number, number][] => {
//   const count = width <= 600 ? 1 : width <= 1200 ? 2 : Math.ceil(width / 600);
//   const shutterWidth = (width - GAP * (count + 1)) / count;
//   return Array.from({ length: count }, (_unused, index) => [GAP + index * (shutterWidth + GAP), GAP + index * (shutterWidth + GAP) + shutterWidth]);
// };
//
// const handlePlacementFor = (context: UnitContext, shutterIndex: number, shutterCount: number): "nearTop" | "nearBottom" | "leftEdge" | "rightEdge" => {
//   const catalogEntry = FURNITURE_CATALOG[context.item.furnitureType];
//   if (catalogEntry?.wallRow === "upper") return "nearBottom";
//   if (context.top - context.bottom < 1000) return "nearTop";
//   // Tall doors: pairs open from the middle.
//   if (shutterCount === 1) return "rightEdge";
//   return shutterIndex % 2 === 0 ? "rightEdge" : "leftEdge";
// };
///////////////////////////////CHAGNES ENDED////////////////////////////////////



const addBooks = (context: UnitContext, shelfBottom: number, shelfTop: number, left: number, right: number, seed: string) => {
  const random = randomFrom(seed);
  let x = left + 15;
  while (x < right - 60) {
    if (random() < 0.12) {
      x += 60 + random() * 80;
      continue;
    }
    const bookWidth = 22 + random() * 28;
    const bookHeight = Math.min(shelfTop - shelfBottom - 15, 170 + random() * 110);
    if (bookHeight < 80) break;
    const material = context.library.furnitureBlock(BOOK_COLOURS[Math.floor(random() * BOOK_COLOURS.length)]);
    context.parts.box(material, x, x + bookWidth, shelfBottom, shelfBottom + bookHeight, BACK_PANEL + 20, Math.min(context.depth - 20, BACK_PANEL + 20 + 150 + random() * 60));
    x += bookWidth + 2;
  }
};


//////////////////////////////CHANGES STARTED////////////////////////////
// The old version waited for the laminate picture to download before the panel was made, so after a change
// the old furniture stayed on screen until every picture had loaded. Now the panel is made at once in the new
// laminate's colour, and its picture is laid on as soon as it arrives (at once when it is already loaded).
// const createPanelMaterial = async (shutterLook: ShutterLook, library: MaterialLibrary, panelWidthMm: number, panelHeightMm: number, panelId: string): Promise<Material> => {
//   console.log("🔧 createPanelMaterial called:", { panelId, textureImageUrl: shutterLook.textureImageUrl, panelWidthMm, panelHeightMm });
//
//   const base = library.shutter(shutterLook).material.clone();
//
//   if (shutterLook.textureImageUrl) {
//     console.log("📥 Loading texture from:", shutterLook.textureImageUrl);
//     const tileTexture = await loadMaterialTexture(shutterLook.textureImageUrl);
//     console.log("✅ Texture loaded:", tileTexture ? "YES" : "NO (null)");
//
//     if (tileTexture) {
//       const scaledTexture = texturePanel(tileTexture, {
//         widthMm: panelWidthMm,
//         heightMm: panelHeightMm,
//         key: panelId,
//         sampleSizeMm: 600,
//       });
//       console.log("✨ Scaled texture applied to panel:", panelId);
//       base.map = scaledTexture;
//       base.needsUpdate = true;
//       base.color.set("#FFFFFF");
//     }
//   } else {
//     console.log("⚠️ No textureImageUrl provided");
//   }
// // console.log('🎨 final material check:', panelId, { hasMap: !!base.map, mapImage: base.map?.image?.src });
//   return base;
// };

const createPanelMaterial = async (shutterLook: ShutterLook, library: MaterialLibrary, panelWidthMm: number, panelHeightMm: number, panelId: string): Promise<Material> => {
  const base = library.shutter(shutterLook).material.clone();
  const imageUrl = shutterLook.textureImageUrl;
  if (!imageUrl) return base;

  const applyTile = (tileTexture: Texture | null) => {
    if (!tileTexture) return;
    base.map = texturePanel(tileTexture, { widthMm: panelWidthMm, heightMm: panelHeightMm, key: panelId, sampleSizeMm: 600 });
    base.color.set("#FFFFFF");
    base.needsUpdate = true;
  };

  const readyTile = getLoadedMaterialTexture(imageUrl);
  if (readyTile !== undefined) {
    applyTile(readyTile);
    return base;
  }
  // Not loaded yet: show the panel now, lay the picture on when it arrives and draw again.
  void loadMaterialTexture(imageUrl).then((tileTexture) => {
    applyTile(tileTexture);
    library.requestRedraw();
  });
  return base;
};
///////////////////////////////CHAGNES ENDED////////////////////////////////////


/** Cabinet: carcass, shelves, plinth, worktop, shutters (solid, glass, mirror or open) and handles. */
const buildStorage = async (context: UnitContext) => {
  // const { parts, item, look, library, shutterMaterial, carcassMaterial, bottom, top, width, depth } = context;
  const { parts, item, look, library, shutterMaterial, carcassMaterial, bottom, top, width, depth, shutterLook } = context;

  const catalogEntry = FURNITURE_CATALOG[item.furnitureType];
  const isOpen = item.shutterType === "open" || (catalogEntry?.shutterOptions.length ?? 1) === 0;
  const insideMaterial = isOpen ? shutterMaterial : carcassMaterial;
  parts.box(insideMaterial, 0, BOARD, bottom, top, 0, depth);
  parts.box(insideMaterial, width - BOARD, width, bottom, top, 0, depth);
  parts.box(insideMaterial, BOARD, width - BOARD, bottom, bottom + BOARD, 0, depth);
  parts.box(insideMaterial, BOARD, width - BOARD, top - BOARD, top, 0, depth);
  parts.box(isOpen ? shutterMaterial : carcassMaterial, BOARD, width - BOARD, bottom + BOARD, top - BOARD, 0, BACK_PANEL);
  const shelfCount = Math.max(0, item.shelfCount);
  for (let shelf = 1; shelf <= shelfCount; shelf += 1) {
    const shelfY = bottom + ((top - bottom) * shelf) / (shelfCount + 1);
    parts.box(insideMaterial, BOARD, width - BOARD, shelfY - BOARD / 2, shelfY + BOARD / 2, BACK_PANEL, depth - 20);
  }
  if (catalogEntry?.hasPlinth && bottom >= 60) parts.box(library.furnitureBlock("#2B2C30"), 30, width - 30, 0, bottom, 40, depth - 50);
  if (catalogEntry?.hasCountertop) parts.box(library.countertop(look.countertopType, look.countertopColour).material, 0, width, top, top + WORKTOP, 0, depth + 30);
  if (item.hasHangingRod && item.shutterType !== "standard") parts.cylinder(library.metal(), 12, 12, width - 2 * BOARD, [width / 2, top - 280, depth / 2], [0, 0, Math.PI / 2], 12);

  const showsBooks = item.furnitureType === "bookshelf" || (isOpen && (item.furnitureType === "crockeryUnit" || item.furnitureType === "tallStorageUnit"));
  if (showsBooks || (item.shutterType === "glass" && item.furnitureType === "bookshelf")) {
    const levels = [bottom + BOARD, ...Array.from({ length: shelfCount }, (_unused, shelf) => bottom + ((top - bottom) * (shelf + 1)) / (shelfCount + 1) + BOARD / 2), top - BOARD];
    for (let level = 0; level < levels.length - 1; level += 1) addBooks(context, levels[level], levels[level + 1], BOARD, width - BOARD, `${item.clientKey}:${level}`);
  }
  if (hasAccessory(item, "ledProfileLight")) {
    const glow = library.coveGlow("#FFE7C2");
    if (catalogEntry?.wallRow === "upper") parts.box(glow, BOARD, width - BOARD, bottom - 4, bottom, depth - 70, depth - 50);
    else parts.box(glow, BOARD, width - BOARD, top - BOARD - 6, top - BOARD, depth - 60, depth - 45);
  }
  // if (isOpen) return;

  // const spans = shutterSpans(width);
  // // spans.forEach(([left, right], index) => {
  // for (const [index, [left, right]] of spans.entries()) {

  //   const isMirror = index === 0 && hasAccessory(item, "mirrorShutter") && item.shutterType === "standard";
  //   if (item.shutterType === "glass") {
  //     const frame = 45;
  //     parts.box(shutterMaterial, left, left + frame, bottom + GAP, top - GAP, depth, depth + SHUTTER);
  //     parts.box(shutterMaterial, right - frame, right, bottom + GAP, top - GAP, depth, depth + SHUTTER);
  //     parts.box(shutterMaterial, left + frame, right - frame, top - GAP - frame, top - GAP, depth, depth + SHUTTER);
  //     parts.box(shutterMaterial, left + frame, right - frame, bottom + GAP, bottom + GAP + frame, depth, depth + SHUTTER);
  //     parts.frontFace(library.glass(), left + frame, right - frame, bottom + GAP + frame, top - GAP - frame, depth + SHUTTER / 2);
  //   } else {
  //     // parts.box(shutterMaterial, left, right, bottom + GAP, top - GAP, depth, depth + SHUTTER);
  //     // Solid shutter: use panel material wit`h texture
  //     const panelWidth = right - left;
  //     const panelHeight = (top - GAP) - (bottom + GAP);
  //     const panelMaterial = await createPanelMaterial(
  //       shutterLook,
  //       library,
  //       panelWidth,
  //       panelHeight,
  //       `${item.clientKey}:shutter:${index}`
  //     );
  //     parts.box(panelMaterial, left, right, bottom + GAP, top - GAP, depth, depth + SHUTTER);
  //     if (isMirror) parts.frontFace(library.mirror(), left + 40, right - 40, bottom + 120, top - 120, depth + SHUTTER + 0.6);
  //   }
  //   addHandle(context, left, right, bottom + GAP, top - GAP, handlePlacementFor(context, index, spans.length));
  // };


  
  //////////////////////////////CHANGES STARTED////////////////////////////
  // The fronts now follow the unit's design variation (sliding, drawers, louvred, open side column, …).
  // With the standard variation the plan gives the same hinged doors as before.
  const plan = planStorageFronts({ width, bottom, top, shutterType: item.shutterType, isOpen, layout: variantLayoutOf(item), wallRow: catalogEntry?.wallRow, gap: GAP });
  for (const dividerX of plan.dividers) parts.box(insideMaterial, dividerX - BOARD / 2, dividerX + BOARD / 2, bottom + BOARD, top - BOARD, BACK_PANEL, depth);
  for (const boardY of plan.boards) parts.box(insideMaterial, Math.max(BOARD, plan.closedLeft), Math.min(width - BOARD, plan.closedRight), boardY - BOARD / 2, boardY + BOARD / 2, BACK_PANEL, depth);
  // Books on alternate shelves of an open side column (wardrobe display shelves).
  if (!showsBooks && plan.dividers.length > 0) {
    for (const zone of plan.openZones.filter((candidate) => candidate.x0 !== plan.closedLeft || candidate.x1 !== plan.closedRight)) {
      const levels = [bottom + BOARD, ...Array.from({ length: shelfCount }, (_unused, shelf) => bottom + ((top - bottom) * (shelf + 1)) / (shelfCount + 1) + BOARD / 2), top - BOARD];
      for (let level = 1; level < levels.length - 1; level += 2) addBooks(context, levels[level], levels[level + 1], zone.x0 + BOARD, zone.x1 - BOARD, `${item.clientKey}:side:${level}`);
    }
  }
  const metal = library.metal(look.handleColour);
  for (const front of plan.fronts) {
    const panelId = `${item.clientKey}:${front.kind}:${front.index}:${Math.round(front.y0)}`;
    const frontBack = depth + front.layer * (SHUTTER + 4);
    const frontFace = frontBack + SHUTTER;
    if (front.kind === "glass") {
      const frame = 45;
      parts.box(shutterMaterial, front.x0, front.x0 + frame, front.y0, front.y1, frontBack, frontFace);
      parts.box(shutterMaterial, front.x1 - frame, front.x1, front.y0, front.y1, frontBack, frontFace);
      parts.box(shutterMaterial, front.x0 + frame, front.x1 - frame, front.y1 - frame, front.y1, frontBack, frontFace);
      parts.box(shutterMaterial, front.x0 + frame, front.x1 - frame, front.y0, front.y0 + frame, frontBack, frontFace);
      parts.frontFace(library.glass(), front.x0 + frame, front.x1 - frame, front.y0 + frame, front.y1 - frame, frontBack + SHUTTER / 2);
    } else if (front.kind === "louvred") {
      // A frame with slats; the dark backing shows between the slats.
      const frame = 55;
      const panelMaterial = await createPanelMaterial(shutterLook, library, front.x1 - front.x0, front.y1 - front.y0, panelId);
      parts.box(panelMaterial, front.x0, front.x0 + frame, front.y0, front.y1, frontBack, frontFace);
      parts.box(panelMaterial, front.x1 - frame, front.x1, front.y0, front.y1, frontBack, frontFace);
      parts.box(panelMaterial, front.x0 + frame, front.x1 - frame, front.y1 - frame, front.y1, frontBack, frontFace);
      parts.box(panelMaterial, front.x0 + frame, front.x1 - frame, front.y0, front.y0 + frame, frontBack, frontFace);
      parts.box(library.furnitureBlock("#2B2C30"), front.x0 + frame, front.x1 - frame, front.y0 + frame, front.y1 - frame, frontBack, frontBack + 3);
      for (let slatY = front.y0 + frame + 12; slatY + 24 <= front.y1 - frame; slatY += 42) {
        parts.box(panelMaterial, front.x0 + frame, front.x1 - frame, slatY, slatY + 24, frontBack + 4, frontFace - 4);
      }
    } else {
      const panelMaterial = await createPanelMaterial(shutterLook, library, front.x1 - front.x0, front.y1 - front.y0, panelId);
      parts.box(panelMaterial, front.x0, front.x1, front.y0, front.y1, frontBack, frontFace);
      const isMirror = front.kind === "solid" && front.index === 0 && hasAccessory(item, "mirrorShutter") && item.shutterType === "standard";
      if (isMirror) parts.frontFace(library.mirror(), front.x0 + 40, front.x1 - 40, front.y0 + 120, front.y1 - 120, frontFace + 0.6);
      // Tilt-out flaps: a shadow line under each flap shows the tilt.
      if (front.kind === "tiltFlap") parts.box(library.furnitureBlock("#2B2C30"), front.x0, front.x1, front.y0 - GAP, front.y0, frontBack - 6, frontBack);
    }
    if (front.handle === "slideLeft" || front.handle === "slideRight") {
      // Sliding doors: a profile handle at the door's inner edge.
      const profileX = front.handle === "slideRight" ? front.x1 - 30 : front.x0 + 18;
      parts.box(metal, profileX, profileX + 12, front.y0 + 150, front.y1 - 150, frontFace, frontFace + 14);
    } else {
      addHandle({ ...context, depth: frontBack }, front.x0, front.x1, front.y0, front.y1, front.handle);
    }
  }
  if (plan.isSliding) {
    // Top and bottom tracks.
    const trackDepth = depth + 2 * SHUTTER + 8;
    parts.box(metal, 0, width, top - 22, top, depth, trackDepth);
    parts.box(metal, 0, width, bottom, bottom + 12, depth, trackDepth);
  }
  ///////////////////////////////CHAGNES ENDED////////////////////////////////////


};

/** Drawer stack (kitchen drawer unit, bedside, dresser, bench base): equal fronts with handles. */
const buildDrawers = async (context: UnitContext) => {
  const { parts, item,
    // shutterMaterial,
    carcassMaterial, library, look, bottom, top, width, depth, shutterLook } = context;
  const catalogEntry = FURNITURE_CATALOG[item.furnitureType];
  parts.box(carcassMaterial, 0, BOARD, bottom, top, 0, depth);
  parts.box(carcassMaterial, width - BOARD, width, bottom, top, 0, depth);
  parts.box(carcassMaterial, BOARD, width - BOARD, top - BOARD, top, 0, depth);
  if (catalogEntry?.hasPlinth && bottom >= 60) parts.box(library.furnitureBlock("#2B2C30"), 30, width - 30, 0, bottom, 40, depth - 50);
  if (catalogEntry?.hasCountertop) parts.box(library.countertop(look.countertopType, look.countertopColour).material, 0, width, top, top + WORKTOP, 0, depth + 30);
  const drawerCount = Math.max(1, item.drawerCount);
  // const frontHeight = (top - bottom - GAP * (drawerCount + 1)) / drawerCount;
  //////////////////////////////CHANGES STARTED////////////////////////////
  // "Drawer + open niche" variation: an open niche at the top, the drawers below it.
  const nicheHeight = variantLayoutOf(item).openNiche ? Math.max(120, Math.min(280, (top - bottom) * 0.35)) : 0;
  const drawersTop = top - nicheHeight;
  if (nicheHeight > 0) {
    parts.box(carcassMaterial, BOARD, width - BOARD, drawersTop - BOARD, drawersTop, 0, depth);
    parts.box(carcassMaterial, BOARD, width - BOARD, drawersTop, top - BOARD, 0, BACK_PANEL);
  }
  const frontHeight = (drawersTop - (nicheHeight > 0 ? BOARD : 0) - bottom - GAP * (drawerCount + 1)) / drawerCount;
  ///////////////////////////////CHAGNES ENDED////////////////////////////////////

  for (let drawer = 0; drawer < drawerCount; drawer += 1) {
    const frontBottom = bottom + GAP + drawer * (frontHeight + GAP);
    // parts.box(shutterMaterial, GAP, width - GAP, frontBottom, frontBottom + frontHeight, depth, depth + SHUTTER);
    const panelMaterial = await createPanelMaterial(shutterLook, library, width - 2 * GAP, frontHeight, `${item.clientKey}:drawer:${drawer}`);
    parts.box(panelMaterial, GAP, width - GAP, frontBottom, frontBottom + frontHeight, depth, depth + SHUTTER);
    addHandle(context, GAP, width - GAP, frontBottom, frontBottom + frontHeight, "middle");
  }
  // if (item.furnitureType === "dressingUnit") {
  //   // A mirror above the dresser.
  //   parts.box(shutterMaterial, width / 2 - 300, width / 2 + 300, top + 250, top + 1150, 0, 18);

  if (item.furnitureType === "dressingUnit") {
    const panelMaterial = await createPanelMaterial(shutterLook, library, 600, 900, `${item.clientKey}:mirror:frame`);
    parts.box(panelMaterial, width / 2 - 300, width / 2 + 300, top + 250, top + 1150, 0, 18);
    parts.frontFace(library.mirror(), width / 2 - 275, width / 2 + 275, top + 275, top + 1125, 18.6);
  }

};

/** Bed with storage: base, mattress, duvet, pillows and a headboard (channel-stitched when upholstered). */
const buildBed = async (context: UnitContext) => {
  const { parts, item, look, library,
    // shutterMaterial,
    width, depth, shutterLook } = context;
  const baseHeight = item.height;
  // parts.box(library.furnitureBlock("#2B2C30"), 50, width - 50, 0, 60, 50, depth - 50);
  // parts.box(shutterMaterial, 0, width, 60, baseHeight, 80, depth);

  parts.box(library.furnitureBlock("#2B2C30"), 50, width - 50, 0, 60, 50, depth - 50);
  const basePanelMaterial = await createPanelMaterial(shutterLook, library, width, baseHeight - 60, `${item.clientKey}:bed:base`);
  parts.box(basePanelMaterial, 0, width, 60, baseHeight, 80, depth);

  parts.box(library.fabric("#F2EFE8"), 25, width - 25, baseHeight, baseHeight + 200, 110, depth - 15);
  parts.box(library.fabric(look.fabricAccent), 15, width - 15, baseHeight + 120, baseHeight + 214, 110 + (depth - 110) * 0.38, depth - 5);
  const pillowCount = width >= 1300 ? 2 : 1;
  for (let pillow = 0; pillow < pillowCount; pillow += 1) {
    const centreX = pillowCount === 1 ? width / 2 : width / 4 + (pillow * width) / 2;
    parts.ellipsoid(library.fabric("#FAF8F3"), [Math.min(330, width / (2 * pillowCount) - 40), 70, 170], [centreX, baseHeight + 270, 330]);
  }
  const headboardTop = Math.max(item.headboardHeight, baseHeight + 400);
  if (item.hasUpholsteredHeadboard) {
    const channelCount = Math.max(4, Math.round((width + 120) / 220));
    const channelWidth = (width + 120) / channelCount;
    const headboardFabric = library.fabric(HEADBOARD_FABRIC);
    for (let channel = 0; channel < channelCount; channel += 1) {
      const left = -60 + channel * channelWidth;
      parts.box(headboardFabric, left + 3, left + channelWidth - 3, 200, headboardTop, 10, 85);
    }
    parts.box(library.furnitureBlock("#2B2C30"), -60, width + 60, 200, headboardTop, 0, 10);
    // } else {
    //   parts.box(shutterMaterial, -40, width + 40, 0, headboardTop, 0, 60);
    // }
  } else {
    const headboardMaterial = await createPanelMaterial(shutterLook, library, width + 80, headboardTop, `${item.clientKey}:bed:headboard`);
    parts.box(headboardMaterial, -40, width + 40, 0, headboardTop, 0, 60);
  }

  if (item.hasHydraulicLift) parts.box(library.metal("#3A3B3F"), 40, 60, 120, 140, depth * 0.3, depth * 0.7);
};

const buildTable = async (context: UnitContext) => {
  const { parts, item, library, width, depth, shutterLook } = context;
  // const topThickness = 25;
  // const height = item.height;
  // parts.box(shutterMaterial, 0, width, height - topThickness, height, 0, depth);
  // parts.box(shutterMaterial, 0, 25, 0, height - topThickness, 30, depth - 30);
  // parts.box(shutterMaterial, 25, width - 60, 350, height - topThickness, 40, 58);


  const topThickness = 25;
  const height = item.height;
  const topMaterial = await createPanelMaterial(shutterLook, library, width, topThickness, `${item.clientKey}:table:top`);
  parts.box(topMaterial, 0, width, height - topThickness, height, 0, depth);
  // const baseMaterial = await createPanelMaterial(shutterLook, library, 25, height - topThickness - 350, `${item.clientKey}:table:base:left`);
  // parts.box(baseMaterial, 0, 25, 0, height - topThickness, 30, depth - 30);
  // const midMaterial = await createPanelMaterial(shutterLook, library, width - 85, height - topThickness - 350, `${item.clientKey}:table:base:mid`);
  // parts.box(midMaterial, 25, width - 60, 350, height - topThickness, 40, 58);

  // for (const legZ of [60, depth - 60]) parts.box(library.metal("#2B2C30"), width - 60, width - 30, 0, height - topThickness, legZ - 15, legZ + 15);
  // // if (item.drawerCount > 0) {
  // //   parts.box(shutterMaterial, width - 520, width - 70, height - topThickness - 150, height - topThickness - GAP, 60, depth - 20);

  // if (item.drawerCount > 0) {
  //   const drawerMaterial = await createPanelMaterial(shutterLook, library, width - 520, 150, `${item.clientKey}:table:drawer`);
  //   parts.box(drawerMaterial, width - 520, width - 70, height - topThickness - 150, height - topThickness - GAP, 60, depth - 20);
  //   addHandle({ ...context, depth: depth - 20 - SHUTTER }, width - 520, width - 70, height - topThickness - 150, height - topThickness, "middle");
  // }

  
  //////////////////////////////CHANGES STARTED////////////////////////////
  // Study table design variations: classic (as before), drawer pedestal, overhead shelf, wall-hung.
  const tableStyle = variantLayoutOf(item).table ?? "classic";
  const underTop = height - topThickness;
  if (tableStyle === "floating") {
    // Fixed to the wall: two metal brackets under the top, no legs.
    for (const bracketX of [80, width - 80]) parts.box(library.metal("#2B2C30"), bracketX - 15, bracketX + 15, underTop - 40, underTop, 0, depth * 0.6);
  } else {
    const baseMaterial = await createPanelMaterial(shutterLook, library, 25, underTop - 350, `${item.clientKey}:table:base:left`);
    parts.box(baseMaterial, 0, 25, 0, underTop, 30, depth - 30);
  }
  if (tableStyle === "pedestal") {
    // A drawer pedestal on the right instead of the metal legs.
    const pedestalWidth = Math.min(450, Math.max(350, width * 0.33));
    const pedestalLeft = width - pedestalWidth;
    const pedestalFront = depth - 40;
    parts.box(context.carcassMaterial, pedestalLeft, width, 0, underTop, 30, pedestalFront);
    const midMaterial = await createPanelMaterial(shutterLook, library, pedestalLeft - 25, underTop - 350, `${item.clientKey}:table:base:mid`);
    parts.box(midMaterial, 25, pedestalLeft, 350, underTop, 40, 58);
    const drawerCount = Math.max(1, item.drawerCount);
    const frontHeight = (underTop - 60 - GAP * (drawerCount + 1)) / drawerCount;
    for (let drawer = 0; drawer < drawerCount; drawer += 1) {
      const frontBottom = 60 + GAP + drawer * (frontHeight + GAP);
      const drawerMaterial = await createPanelMaterial(shutterLook, library, pedestalWidth - 2 * GAP, frontHeight, `${item.clientKey}:table:pedestal:${drawer}`);
      parts.box(drawerMaterial, pedestalLeft + GAP, width - GAP, frontBottom, frontBottom + frontHeight, pedestalFront, pedestalFront + SHUTTER);
      addHandle({ ...context, depth: pedestalFront }, pedestalLeft + GAP, width - GAP, frontBottom, frontBottom + frontHeight, "middle");
    }
  } else {
    if (tableStyle !== "floating") {
      const midMaterial = await createPanelMaterial(shutterLook, library, width - 85, underTop - 350, `${item.clientKey}:table:base:mid`);
      parts.box(midMaterial, 25, width - 60, 350, underTop, 40, 58);
      for (const legZ of [60, depth - 60]) parts.box(library.metal("#2B2C30"), width - 60, width - 30, 0, underTop, legZ - 15, legZ + 15);
    }
    if (item.drawerCount > 0) {
      const drawerMaterial = await createPanelMaterial(shutterLook, library, width - 520, 150, `${item.clientKey}:table:drawer`);
      parts.box(drawerMaterial, width - 520, width - 70, underTop - 150, underTop - GAP, 60, depth - 20);
      addHandle({ ...context, depth: depth - 20 - SHUTTER }, width - 520, width - 70, underTop - 150, underTop, "middle");
    }
  }
  if (tableStyle === "hutch") {
    // An open book shelf on the wall above the table.
    const hutchBottom = height + 450;
    const hutchTop = hutchBottom + 380;
    const hutchDepth = Math.min(300, depth);
    const hutchMaterial = await createPanelMaterial(shutterLook, library, width, hutchTop - hutchBottom, `${item.clientKey}:table:hutch`);
    parts.box(hutchMaterial, 0, BOARD, hutchBottom, hutchTop, 0, hutchDepth);
    parts.box(hutchMaterial, width - BOARD, width, hutchBottom, hutchTop, 0, hutchDepth);
    parts.box(hutchMaterial, BOARD, width - BOARD, hutchBottom, hutchBottom + BOARD, 0, hutchDepth);
    parts.box(hutchMaterial, BOARD, width - BOARD, hutchTop - BOARD, hutchTop, 0, hutchDepth);
    parts.box(context.carcassMaterial, BOARD, width - BOARD, hutchBottom + BOARD, hutchTop - BOARD, 0, BACK_PANEL);
    addBooks({ ...context, depth: hutchDepth }, hutchBottom + BOARD, hutchTop - BOARD, BOARD, width * 0.6, `${item.clientKey}:hutch`);
  }
  ///////////////////////////////CHAGNES ENDED////////////////////////////////////

  if (hasAccessory(item, "cableManager")) parts.cylinder(library.metal("#2B2C30"), 30, 30, 4, [width - 150, height + 1, 90], [0, 0, 0], 16);
};

const buildMirror = async (context: UnitContext) => {
  const { parts, library,
    //  shutterMaterial,
    bottom, top, width, shutterLook } = context;
  // parts.box(shutterMaterial, 0, width, bottom, top, 0, 20);
  // parts.frontFace(library.mirror(), 25, width - 25, bottom + 25, top - 25, 20.6);

  const frameMaterial = await createPanelMaterial(shutterLook, library, width, top - bottom, `${context.item.clientKey}:mirror:frame`);
  parts.box(frameMaterial, 0, width, bottom, top, 0, 20);
  parts.frontFace(library.mirror(), 25, width - 25, bottom + 25, top - 25, 20.6);
};

const buildOpenShelf = async (context: UnitContext) => {
  const { parts, item, library, bottom, width, depth, shutterLook } = context;
  // parts.box(shutterMaterial, 0, width, bottom, bottom + 25, 0, depth);
  const shelfMaterial = await createPanelMaterial(shutterLook, library, width, 25, `${item.clientKey}:shelf:edge`);
  parts.box(shelfMaterial, 0, width, bottom, bottom + 25, 0, depth);
  addBooks({ ...context, depth: depth + BACK_PANEL }, bottom + 25, bottom + 300, 40, Math.min(width - 40, 40 + width * 0.45), `${item.clientKey}:shelf`);
  parts.ellipsoid(library.ceramic("#B5654A"), [55, 80, 55], [width * 0.75, bottom + 105, depth / 2]);
  if (hasAccessory(item, "ledProfileLight")) parts.box(library.coveGlow("#FFE7C2"), 20, width - 20, bottom - 4, bottom, depth - 40, depth - 25);
};

/** Wall-hung TV unit with flap shutters, and the TV screen above it when the wall is tall enough. */
const buildTelevisionUnit = async (context: UnitContext) => {
  await buildStorage({ ...context, item: { ...context.item, shelfCount: 0 } });
  const { parts, library, top, width } = context;
  const screenWidth = Math.min(1450, width - 100);
  const screenHeight = screenWidth * 0.5625;
  const screenBottom = top + 280;
  parts.box(library.furnitureBlock("#0B0C10"), width / 2 - screenWidth / 2, width / 2 + screenWidth / 2, screenBottom, screenBottom + screenHeight, 15, 45);
  parts.frontFace(library.screen(), width / 2 - screenWidth / 2 + 8, width / 2 + screenWidth / 2 - 8, screenBottom + 8, screenBottom + screenHeight - 8, 45.5);
};

const buildBench = async (context: UnitContext) => {
  const { parts, item, look, library } = context;
  await buildDrawers({ ...context, top: context.top - 80 });
  if (hasAccessory(item, "cushion")) parts.box(library.fabric(look.fabricAccent), 10, context.width - 10, context.top - 80, context.top, 10, context.depth + SHUTTER - 10);
};


//////////////////////////////CHANGES STARTED////////////////////////////
/** Swing (jhoola) sizes in mm; the same rail, arm and arm-top sizes as the cut list. */
const SWING_FRAME = 100;
const SWING_SEAT = 36;
const SWING_ARM = 250;
const SWING_ARM_CAP = 22;
const SWING_CHAIN_LINK = 46;
/** Ceiling used when the room's ceiling height is not known. */
const DEFAULT_SWING_CEILING = 2700;

/** One chain from `from` to `to` (both in the unit's y–z plane at the same x): oval links, every other one turned. */
const addSwingChain = (parts: PartBuilder, metal: Material, x: number, from: [number, number], to: [number, number]) => {
  const [y0, z0] = from;
  const [y1, z1] = to;
  const rise = y1 - y0;
  const run = z1 - z0;
  const length = Math.hypot(rise, run);
  if (length < SWING_CHAIN_LINK) return;
  // A link stands along y; turning it about x by this angle lays it along the chain.
  const tilt = Math.atan2(run, rise);
  const links = Math.floor(length / (SWING_CHAIN_LINK * 0.8));
  for (let link = 0; link <= links; link += 1) {
    const share = link / Math.max(1, links);
    parts.ellipsoid(metal, [9, SWING_CHAIN_LINK / 2, 3.5], [x, y0 + rise * share, z0 + run * share], 8, [tilt, link % 2 === 0 ? 0 : Math.PI / 2, 0]);
  }
};

/**
 * Hanging swing: seat frame, 2-layer seat, backrest, two arms with arm tops, and four chains (two on each side)
 * meeting at a hook in the ceiling above the middle of the seat. Cushion accessory: seat cushion and back pillows.
 */
const buildSwing = async (context: UnitContext, ceilingHeight: number) => {
  const { parts, item, look, library, bottom, top, width, depth, shutterLook, carcassMaterial } = context;
  const seatBottom = bottom + SWING_FRAME;
  const seatTop = seatBottom + SWING_SEAT;
  const backThickness = 2 * BOARD;
  const armThickness = 2 * BOARD;
  const armTop = seatTop + SWING_ARM;

  // Seat frame, set in 15 mm so the seat overhangs it (a shadow line under the seat).
  const frameMaterial = await createPanelMaterial(shutterLook, library, width, SWING_FRAME, `${item.clientKey}:swing:frame`);
  parts.box(frameMaterial, 15, width - 15, bottom, seatBottom, 15, depth - 15);
  // Seat.
  const seatMaterial = await createPanelMaterial(shutterLook, library, width, depth, `${item.clientKey}:swing:seat`);
  parts.box(seatMaterial, 0, width, seatBottom, seatTop, 0, depth);
  // Backrest with a raised inner panel.
  const backMaterial = await createPanelMaterial(shutterLook, library, width, top - seatTop, `${item.clientKey}:swing:back`);
  parts.box(backMaterial, 0, width, seatTop, top, 0, backThickness);
  if (top - seatTop > 220 && width > 300) parts.box(carcassMaterial, 70, width - 70, seatTop + 90, top - 70, backThickness, backThickness + 6);
  // Arms and arm tops (the arm tops overhang a little at the front and outside).
  const armMaterial = await createPanelMaterial(shutterLook, library, depth, SWING_ARM, `${item.clientKey}:swing:arm`);
  parts.box(armMaterial, 0, armThickness, seatTop, armTop, backThickness, depth);
  parts.box(armMaterial, width - armThickness, width, seatTop, armTop, backThickness, depth);
  parts.box(armMaterial, -8, armThickness + 8, armTop, armTop + SWING_ARM_CAP, backThickness, depth + 10);
  parts.box(armMaterial, width - armThickness - 8, width + 8, armTop, armTop + SWING_ARM_CAP, backThickness, depth + 10);

  if (hasAccessory(item, "cushion")) {
    const fabric = library.fabric(look.fabricAccent);
    parts.box(fabric, armThickness + 6, width - armThickness - 6, seatTop, seatTop + 90, backThickness + 6, depth - 15);
    const pillowCount = width >= 1200 ? 2 : 1;
    const pillowRadius = Math.min(240, (width - 2 * armThickness - 80) / (2 * pillowCount));
    for (let pillow = 0; pillow < pillowCount; pillow += 1) {
      const centreX = width / 2 + (pillowCount === 1 ? 0 : (pillow === 0 ? -1 : 1) * (pillowRadius + 15));
      parts.ellipsoid(library.fabric(shadeHex(look.fabricAccent)), [pillowRadius, 170, 70], [centreX, seatTop + 90 + 170, backThickness + 75], 16);
    }
  }

  // Chains: from the back of the backrest top and the front of each arm top, up to one hook above each side.
  const ceiling = ceilingHeight > 0 ? ceilingHeight : DEFAULT_SWING_CEILING;
  const hookY = ceiling - 60;
  if (hasAccessory(item, "swingChainSet") && hookY > top + 150) {
    const brass = library.metal("#B08D57");
    const hookZ = depth / 2;
    for (const chainX of [armThickness / 2, width - armThickness / 2]) {
      addSwingChain(parts, brass, chainX, [top, backThickness / 2], [hookY, hookZ]);
      addSwingChain(parts, brass, chainX, [armTop + SWING_ARM_CAP, depth - 30], [hookY, hookZ]);
      // Ceiling plate and eye hook.
      parts.box(brass, chainX - 45, chainX + 45, ceiling - 12, ceiling, hookZ - 45, hookZ + 45);
      parts.ellipsoid(brass, [14, 30, 5], [chainX, ceiling - 40, hookZ], 10);
    }
  }
};

/** A slightly darker shade of a hex colour (back pillows a shade deeper than the seat cushion). */
const shadeHex = (hex: string): string => {
  const value = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!value) return hex;
  const number = parseInt(value[1], 16);
  const channel = (shift: number) => Math.round(((number >> shift) & 255) * 0.82).toString(16).padStart(2, "0");
  return `#${channel(16)}${channel(8)}${channel(0)}`;
};
///////////////////////////////CHAGNES ENDED////////////////////////////////////



const buildSink = async (context: UnitContext) => {
  await buildStorage(context);
  const { parts, library, top, width, depth } = context;
  const steel = library.metal("#B8BEC7");
  const bowlWidth = Math.min(780, width - 150);
  const bowlLeft = width / 2 - bowlWidth / 2;
  // The bowl: a steel rim and a darker recessed bottom, so it reads as a basin from above.
  parts.box(steel, bowlLeft, bowlLeft + bowlWidth, top + WORKTOP, top + WORKTOP + 2, 90, depth - 70);
  parts.box(library.metal("#7E848C"), bowlLeft + 25, bowlLeft + bowlWidth - 25, top + WORKTOP + 2, top + WORKTOP + 3, 115, depth - 95);
  parts.cylinder(steel, 16, 18, 300, [width / 2, top + WORKTOP + 150, 55], [0, 0, 0], 16);
  parts.cylinder(steel, 12, 12, 200, [width / 2, top + WORKTOP + 290, 150], [Math.PI / 2, 0, 0], 12);
};


/**
 * Builds one modular unit in its own space (mm): x from 0 to its width, y up from the floor, z from the wall
 * (0) to the front (depth). The caller places it on its wall or on the floor.
 */
// export const buildFurnitureUnit = async (item: EditorFurniture, look: RoomFurnitureLook, library: MaterialLibrary): Promise<Group> => {
  
//////////////////////////////CHANGES STARTED////////////////////////////
// export const buildFurnitureUnit = async (item: EditorFurniture, look: RoomFurnitureLook, library: MaterialLibrary): Promise<Group> => {
// ceilingHeight (mm, optional): where a swing's chains are hooked; other units ignore it.
export const buildFurnitureUnit = async (item: EditorFurniture, look: RoomFurnitureLook, library: MaterialLibrary, ceilingHeight = 0): Promise<Group> => {
///////////////////////////////CHAGNES ENDED////////////////////////////////////

  const parts = new PartBuilder();
  // A unit can have its own finish; otherwise it uses the room's shutter finish.
  // const override = item.shutterFinishOverride;


  // const override = item.materialOverrides?.shutterFinish;
  // console.log("🔍 override read:", { item: item.clientKey, override });

  // const shutterLook: ShutterLook = {
  //   finishKind: override && isShutterFinishKind(override.materialType) ? override.materialType : look.shutter.finishKind,
  //   colour: override?.colour || look.shutter.colour,
  //   textureImageUrl: override?.textureImageUrl || look.shutter.textureImageUrl,
  // };


  
  //////////////////////////////CHANGES STARTED////////////////////////////
  // "Own finish for this unit" in the design panel saves to item.shutterFinishOverride; a variant's hand-picked
  // material saves to item.materialOverrides.shutterFinish. Only the second was read, so the unit's own finish
  // and colour never showed. The design-panel choice wins, then the variant pick, then the room's finish.
  const ownFinish = item.shutterFinishOverride && isShutterFinishKind(item.shutterFinishOverride.materialType) ? item.shutterFinishOverride : null;
  const variantFinish = item.materialOverrides?.shutterFinish;
  const override = ownFinish ?? (variantFinish && isShutterFinishKind(variantFinish.materialType) ? variantFinish : null);

  // With an own finish, its texture photo is used as it is: empty means a plain colour, so the room's brand photo
  // must not cover the colour picked for this unit.
  const shutterLook: ShutterLook = override
    ? {
        finishKind: override.materialType as ShutterLook["finishKind"],
        colour: override.colour || look.shutter.colour,
        textureImageUrl: override.textureImageUrl ?? "",
      }
    : look.shutter;
  ///////////////////////////////CHAGNES ENDED////////////////////////////////////




  
  const context: UnitContext = {
    parts,
    item,
    look,
    library,
    shutterMaterial: library.shutter(shutterLook).material,
    carcassMaterial: library.carcass(look.carcassColour),
    shutterLook,  // ← ADD THIS
    bottom: item.heightFromFloor,
    top: item.heightFromFloor + item.height,
    width: item.width,
    depth: item.depth - SHUTTER,
  };
  switch (FURNITURE_CATALOG[item.furnitureType]?.build ?? "storage") {
    case "drawers":
      // buildDrawers(context);
      await buildDrawers(context);  // ← make async

      break;
    case "bed":
      await buildBed({ ...context, depth: item.depth });
      break;
    case "table":
      await buildTable({ ...context, depth: item.depth });
      break;
    case "mirror":
      await buildMirror(context);
      break;
    case "openShelf":
      await buildOpenShelf({ ...context, depth: item.depth });
      break;
    case "tvUnit":
      await buildTelevisionUnit(context);
      break;
    case "bench":
      await buildBench(context);
      break;
    case "sink":
      await buildSink(context);
      break;
        //////////////////////////////CHANGES STARTED////////////////////////////
    case "swing":
      await buildSwing({ ...context, depth: item.depth }, ceilingHeight);
      break;
    ///////////////////////////////CHAGNES ENDED////////////////////////////////////
    default:
      await buildStorage(context);
  }
  return parts.build(true);
};
