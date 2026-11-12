// furnitureFinsihCatalog.ts
import type { ColourOption } from "./finishCatalog";

/**
 * Shutter finishes, carcass boards, worktops and handles for modular furniture. The look of each finish
 * (gloss, grain, clearcoat) is set in scene/finishMaterials.ts; brand swatches from the library add catalogue images.
 */
export type ShutterFinishKind = "laminateMatt" | "laminateGloss" | "membrane" | "acrylic" | "polyurethanePaint" | "woodVeneer" | "lacqueredGlass" | "fluted";

export interface ShutterFinishDefinition {
  finishKind: ShutterFinishKind;
  displayName: string;
  description: string;
  colours: ColourOption[];
}

const SOLID_COLOURS: ColourOption[] = [
  { name: "Frosty white", colour: "#F2F0EB" },
  { name: "Cashmere", colour: "#D8CBB8" },
  { name: "Sage", colour: "#8FA98B" },
  { name: "Teal", colour: "#1F6F78" },
  { name: "Ruby", colour: "#C8102E" },
  { name: "Mustard", colour: "#D29A2E" },
  { name: "Navy", colour: "#24345C" },
  { name: "Graphite", colour: "#2E3440" },
];

const WOOD_COLOURS: ColourOption[] = [
  { name: "Natural oak", colour: "#B98A55" },
  { name: "Teak", colour: "#8A5A2B" },
  { name: "Walnut", colour: "#6B4429" },
  { name: "Ash white", colour: "#D9CBB5" },
  { name: "Smoked oak", colour: "#5A4637" },
];

export const SHUTTER_FINISHES: Record<ShutterFinishKind, ShutterFinishDefinition> = {
  laminateMatt: { finishKind: "laminateMatt", displayName: "Laminate, matt", description: "1 mm suede laminate", colours: [...WOOD_COLOURS, ...SOLID_COLOURS] },
  laminateGloss: { finishKind: "laminateGloss", displayName: "Laminate, gloss", description: "High-gloss laminate", colours: SOLID_COLOURS },
  membrane: { finishKind: "membrane", displayName: "Membrane", description: "PVC membrane, soft sheen", colours: [...SOLID_COLOURS, ...WOOD_COLOURS] },
  acrylic: { finishKind: "acrylic", displayName: "Acrylic", description: "Mirror-gloss acrylic", colours: SOLID_COLOURS },
  polyurethanePaint: { finishKind: "polyurethanePaint", displayName: "PU paint", description: "Sprayed PU, satin", colours: SOLID_COLOURS },
  woodVeneer: { finishKind: "woodVeneer", displayName: "Wood veneer", description: "Natural veneer with grain, lacquered", colours: WOOD_COLOURS },
  lacqueredGlass: { finishKind: "lacqueredGlass", displayName: "Lacquered glass", description: "Back-painted glass", colours: SOLID_COLOURS },
  fluted: { finishKind: "fluted", displayName: "Fluted", description: "Vertical grooves", colours: [...WOOD_COLOURS, ...SOLID_COLOURS] },
};

export const SHUTTER_FINISH_KINDS = Object.keys(SHUTTER_FINISHES) as ShutterFinishKind[];

export const isShutterFinishKind = (value: string): value is ShutterFinishKind => value in SHUTTER_FINISHES;

export const CARCASS_BOARDS: { materialType: string; displayName: string; colour: string }[] = [
  { materialType: "bwpPlywood", displayName: "BWP plywood, white liner", colour: "#EDEBE6" },
  { materialType: "mrPlywood", displayName: "MR plywood, white liner", colour: "#EAE7E0" },
  { materialType: "hdhmr", displayName: "HDHMR, white liner", colour: "#E9E9E6" },
  { materialType: "bwpPlywoodOakLiner", displayName: "BWP plywood, oak liner", colour: "#CDB28C" },
];

export const COUNTERTOPS: { materialType: string; displayName: string; colours: ColourOption[] }[] = [
  {
    materialType: "granite",
    displayName: "Granite",
    colours: [
      { name: "Absolute black", colour: "#1D1D1F" },
      { name: "Tan brown", colour: "#5A3B2E" },
      { name: "Steel grey", colour: "#6E6F72" },
    ],
  },
  {
    materialType: "quartz",
    displayName: "Quartz",
    colours: [
      { name: "Pure white", colour: "#F1F0EC" },
      { name: "Calacatta", colour: "#ECE8E1" },
      { name: "Concrete", colour: "#A7A6A2" },
      { name: "Black sparkle", colour: "#232325" },
    ],
  },
];

export type HandleStyle = "barHandle" | "knob" | "gProfile" | "handleless";

export const HANDLE_STYLES: { handleStyle: HandleStyle; displayName: string; colours: ColourOption[] }[] = [
  { handleStyle: "barHandle", displayName: "Bar handle", colours: [{ name: "Brushed steel", colour: "#C8C9CC" }, { name: "Matt black", colour: "#24252A" }, { name: "Brass", colour: "#B8913F" }] },
  { handleStyle: "knob", displayName: "Knob", colours: [{ name: "Brushed steel", colour: "#C8C9CC" }, { name: "Brass", colour: "#B8913F" }] },
  { handleStyle: "gProfile", displayName: "G-profile (aluminium)", colours: [{ name: "Champagne", colour: "#B9A57E" }, { name: "Black", colour: "#24252A" }] },
  { handleStyle: "handleless", displayName: "Handleless (push to open)", colours: [{ name: "None", colour: "#000000" }] },
];

export const isHandleStyle = (value: string): value is HandleStyle => HANDLE_STYLES.some((style) => style.handleStyle === value);
