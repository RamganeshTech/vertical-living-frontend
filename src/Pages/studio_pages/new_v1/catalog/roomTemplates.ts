import type { RoomKind, RoomLayoutTemplate, ShutterType, WallLabel } from "../types/studio.types";

/** A furnitureType from FURNITURE_CATALOG, or "lowerSpace" / "upperSpace" to keep an empty stretch of wall (for a hob, a window or a bed's side). */
export type TemplateSlotType = string;

export interface TemplateSlot {
  wallLabel: WallLabel;
  slotType: TemplateSlotType;
  width: number;
  shutterType?: ShutterType;
  accessoryTypes?: string[];
  hasUpholsteredHeadboard?: boolean;
}

const slot = (wallLabel: WallLabel, slotType: TemplateSlotType, width: number, details: Omit<TemplateSlot, "wallLabel" | "slotType" | "width"> = {}): TemplateSlot => ({
  wallLabel,
  slotType,
  width,
  ...details,
});

export const isSpaceSlot = (slotType: TemplateSlotType): boolean => slotType === "lowerSpace" || slotType === "upperSpace";

const KITCHEN_LAYOUTS: Partial<Record<RoomLayoutTemplate, TemplateSlot[]>> = {
  lShaped: [
    slot("A", "blindCornerUnit", 900, { accessoryTypes: ["magicCorner"] }),
    slot("A", "sinkUnit", 900, { accessoryTypes: ["wasteBin", "sinkTray"] }),
    slot("A", "drawerUnit", 600, { accessoryTypes: ["cutleryTray"] }),
    slot("A", "tallStorageUnit", 600, { accessoryTypes: ["pantryPullOut"] }),
    slot("A", "wallCornerUnit", 750, { accessoryTypes: ["ledProfileLight"] }),
    slot("A", "upperSpace", 900),
    slot("A", "wallUnit", 650, { shutterType: "glass", accessoryTypes: ["ledProfileLight"] }),
    slot("B", "baseUnit", 600, { accessoryTypes: ["plateRack"] }),
    slot("B", "drawerUnit", 600),
    slot("B", "baseUnit", 600),
    slot("B", "wallUnit", 600, { accessoryTypes: ["liftUpMechanism", "ledProfileLight"] }),
    slot("B", "upperSpace", 900),
    slot("B", "wallUnit", 550, { shutterType: "glass", accessoryTypes: ["ledProfileLight"] }),
  ],
  straight: [
    slot("A", "tallStorageUnit", 600, { accessoryTypes: ["pantryPullOut"] }),
    slot("A", "baseUnit", 600, { accessoryTypes: ["plateRack"] }),
    slot("A", "sinkUnit", 900, { accessoryTypes: ["wasteBin"] }),
    slot("A", "drawerUnit", 600, { accessoryTypes: ["cutleryTray"] }),
    slot("A", "baseUnit", 300, { accessoryTypes: ["bottlePullOut"] }),
    slot("A", "upperSpace", 600),
    slot("A", "wallUnit", 900, { accessoryTypes: ["liftUpMechanism", "ledProfileLight"] }),
    slot("A", "wallUnit", 900, { shutterType: "glass", accessoryTypes: ["ledProfileLight"] }),
    slot("A", "wallUnit", 600, { accessoryTypes: ["ledProfileLight"] }),
  ],
  parallel: [
    slot("A", "drawerUnit", 600, { accessoryTypes: ["cutleryTray"] }),
    slot("A", "sinkUnit", 900, { accessoryTypes: ["wasteBin", "sinkTray"] }),
    slot("A", "baseUnit", 600),
    slot("A", "tallStorageUnit", 600, { accessoryTypes: ["ovenHousing"] }),
    slot("A", "wallUnit", 600, { accessoryTypes: ["ledProfileLight"] }),
    slot("A", "upperSpace", 900),
    slot("A", "wallUnit", 600, { shutterType: "glass", accessoryTypes: ["ledProfileLight"] }),
    slot("C", "tallStorageUnit", 600, { accessoryTypes: ["pantryPullOut"] }),
    slot("C", "baseUnit", 900, { accessoryTypes: ["plateRack"] }),
    slot("C", "drawerUnit", 600),
    slot("C", "lowerSpace", 600),
    slot("C", "upperSpace", 600),
    slot("C", "wallUnit", 900, { accessoryTypes: ["liftUpMechanism", "ledProfileLight"] }),
    slot("C", "wallUnit", 600, { shutterType: "open" }),
    slot("C", "upperSpace", 600),
  ],
};

/** The full (two- or three-wall) arrangement for each room type; the one-wall layout keeps wall A only. */
const ROOM_ARRANGEMENTS: Partial<Record<RoomKind, TemplateSlot[]>> = {
  bedroom: [
    slot("A", "lowerSpace", 650),
    slot("A", "bedsideTable", 450),
    slot("A", "queenBedWithStorage", 1600, { accessoryTypes: ["hydraulicLift"], hasUpholsteredHeadboard: true }),
    slot("A", "bedsideTable", 450),
    slot("A", "dressingUnit", 600),
    slot("A", "upperSpace", 3150),
    slot("A", "mirrorPanel", 600),
    /////////////////////////////CHANGES STARTED/////////////////////////////////////
    // slot("B", "wardrobe", 900, { accessoryTypes: ["mirrorShutter", "internalDrawer", "ledProfileLight"] }),
    // 3 ft (915 mm) normal wardrobe
    slot("B", "wardrobe", 915, { accessoryTypes: ["mirrorShutter", "internalDrawer", "ledProfileLight"] }),
    //////////////////////////////CHAGNES ENDED////////////////////////////////////////
    /////////////////////////////CHANGES STARTED/////////////////////////////////////
    // slot("B", "wardrobe", 900, { accessoryTypes: ["trouserPullOut", "tieRack"] }),
    // 3 ft (915 mm) normal wardrobe
    slot("B", "wardrobe", 915, { accessoryTypes: ["trouserPullOut", "tieRack"] }),
    //////////////////////////////CHAGNES ENDED////////////////////////////////////////
    slot("B", "wardrobe", 600, { shutterType: "glass", accessoryTypes: ["ledProfileLight"] }),
    /////////////////////////////CHANGES STARTED/////////////////////////////////////
    // slot("B", "loft", 900),
    // 3 ft (915 mm) normal wardrobe
    slot("B", "loft", 915),
    //////////////////////////////CHAGNES ENDED////////////////////////////////////////
    /////////////////////////////CHANGES STARTED/////////////////////////////////////
    // slot("B", "loft", 900),
    // 3 ft (915 mm) normal wardrobe
    slot("B", "loft", 915),
    //////////////////////////////CHAGNES ENDED////////////////////////////////////////
    slot("B", "loft", 600),
    slot("C", "lowerSpace", 1150),
    slot("C", "tvUnit", 1500, { accessoryTypes: ["ledProfileLight", "cableManager"] }),
  ],
  kidsRoom: [
    slot("A", "lowerSpace", 650),
    slot("A", "singleBedWithStorage", 1000),
    slot("A", "bedsideTable", 450),
    slot("A", "studyTable", 1200),
    slot("A", "upperSpace", 2100),
    slot("A", "openWallShelf", 1200, { accessoryTypes: ["ledProfileLight"] }),
    /////////////////////////////CHANGES STARTED/////////////////////////////////////
    // slot("B", "wardrobe", 900),
    // 3 ft (915 mm) normal wardrobe
    slot("B", "wardrobe", 915),
    //////////////////////////////CHAGNES ENDED////////////////////////////////////////
    /////////////////////////////CHANGES STARTED/////////////////////////////////////
    // slot("B", "wardrobe", 900),
    // 3 ft (915 mm) normal wardrobe
    slot("B", "wardrobe", 915),
    //////////////////////////////CHAGNES ENDED////////////////////////////////////////
    slot("B", "bookshelf", 600),
    /////////////////////////////CHANGES STARTED/////////////////////////////////////
    // slot("B", "loft", 900),
    // 3 ft (915 mm) normal wardrobe
    slot("B", "loft", 915),
    //////////////////////////////CHAGNES ENDED////////////////////////////////////////
    /////////////////////////////CHANGES STARTED/////////////////////////////////////
    // slot("B", "loft", 900),
    // 3 ft (915 mm) normal wardrobe
    slot("B", "loft", 915),
    //////////////////////////////CHAGNES ENDED////////////////////////////////////////
  ],
  living: [
    slot("A", "bookshelf", 600),
    slot("A", "lowerSpace", 600),
    slot("A", "tvUnit", 1800, { accessoryTypes: ["ledProfileLight", "cableManager"] }),
    slot("A", "lowerSpace", 600),
    slot("A", "bookshelf", 600),
    slot("B", "lowerSpace", 2050),
    slot("B", "crockeryUnit", 1200, { accessoryTypes: ["ledProfileLight"] }),
  ],
  dining: [
    slot("A", "crockeryUnit", 1200, { accessoryTypes: ["ledProfileLight"] }),
    slot("A", "baseUnit", 1200),
    slot("A", "lowerSpace", 600),
    slot("A", "upperSpace", 1200),
    slot("A", "openWallShelf", 1200),
    slot("A", "upperSpace", 600),
  ],
  foyer: [
    slot("A", "shoeRack", 900, { accessoryTypes: ["ledProfileLight"] }),
    slot("A", "seatingBench", 900),
    slot("A", "tallStorageUnit", 600),
    slot("A", "mirrorPanel", 600),
    slot("A", "upperSpace", 300),
    slot("A", "openWallShelf", 900),
    slot("A", "upperSpace", 600),
  ],
  pooja: [slot("A", "lowerSpace", 150), slot("A", "poojaUnit", 1200, { accessoryTypes: ["ledProfileLight"] })],

  //////////////////CHANGES STARTED //////////////////////////
  // Bathroom / toilet: vanity under the basin and a mirror cabinet above it (default furniture from the floor plan).
  bathroom: [slot("A", "lowerSpace", 300), slot("A", "vanityUnit", 600), slot("A", "upperSpace", 300), slot("A", "mirrorCabinet", 600)],
  /////////////////////////CHGNES ENDED/////////////////////////

  utility: [slot("A", "baseUnit", 600), slot("A", "tallStorageUnit", 600), slot("A", "upperSpace", 600), slot("A", "wallUnit", 600)],
  study: [
    slot("A", "studyTable", 1500),
    slot("A", "bookshelf", 900),
    slot("A", "lowerSpace", 600),
    slot("A", "openWallShelf", 1500, { accessoryTypes: ["ledProfileLight"] }),
    slot("A", "upperSpace", 1500),
  ],
};

/** Every layout worth trying for a room type, with its slots. Bathrooms, balconies and other rooms get none. */
export const layoutsForRoomKind = (roomKind: RoomKind): { layoutTemplate: RoomLayoutTemplate; slots: TemplateSlot[] }[] => {
  if (roomKind === "kitchen") {
    return (["lShaped", "straight", "parallel"] as const).map((layoutTemplate) => ({ layoutTemplate, slots: KITCHEN_LAYOUTS[layoutTemplate] ?? [] }));
  }
  const arrangement = ROOM_ARRANGEMENTS[roomKind];
  if (!arrangement) return [];
  const usesMoreThanOneWall = arrangement.some((templateSlot) => templateSlot.wallLabel !== "A");
  const oneWallLayout = { layoutTemplate: "oneWall" as const, slots: arrangement.filter((templateSlot) => templateSlot.wallLabel === "A") };
  return usesMoreThanOneWall ? [{ layoutTemplate: "twoWall", slots: arrangement }, oneWallLayout] : [oneWallLayout];
};
