


// variantEdits.ts 
// import { LIGHT_CATALOG } from "../../catalog/lightingCatalog";
// import { LIGHT_CATALOG } from "../../catalog/lightingCatalog";
import type { EditorRoom } from "../../editor/editorModel";
import type { FurnitureMaterials, MaterialSelection, WallLabel } from "../../types/studio.types";
import type { MasterMaterialKey } from "../../types/studio.types";
//////////////////CHANGES STARTED //////////////////////////
import { hasBackPanel } from "../../production/cutList";
/////////////////////////CHGNES ENDED/////////////////////////


export type VariantEdit =
  | { kind: "furnitureMaterial"; roomKey: string; furnitureKeys: string[]; role: keyof FurnitureMaterials; selection: MaterialSelection }
  | { kind: "furnitureLabour"; roomKey: string; furnitureKeys: string[]; categoryName: string; ratePerSquareFoot: number }
  | { kind: "accessory"; roomKey: string; furnitureKey: string; index: number | null; selection?: MaterialSelection; quantity?: number; remove?: boolean }
  | { kind: "wallLayer"; roomKey: string; wallLabel: WallLabel; layerIndex: number; selection: MaterialSelection }
  | { kind: "floor"; roomKey: string; part: "floor" | "skirting"; selection: MaterialSelection }
  | { kind: "ceiling"; roomKey: string; part: "ceiling" | "coveLight"; selection: MaterialSelection }
  | { kind: "light"; roomKey: string; lightKeys: string[]; part: "fitting" | "wiring"; selection: MaterialSelection }
  | { kind: "point"; roomKey: string; pointKeys: string[]; selection: MaterialSelection }
  | { kind: "opening"; roomKey: string; openingKey: string; selection: MaterialSelection }
  | { kind: "decor"; roomKey: string; decorKey: string; selection: MaterialSelection }
  | { kind: "lightQuantity"; roomKey: string; lightKeys: string[]; quantity: number; unit: "piece" | "runningFoot" }
  //////////////////CHANGES STARTED //////////////////////////
  // A quantity typed by hand for one material of one or more furniture (null: back to the calculated quantity).
  | { kind: "furnitureQuantity"; roomKey: string; furnitureKeys: string[]; role: keyof FurnitureMaterials; quantity: number | null }
  /////////////////////////CHGNES ENDED/////////////////////////
// | { kind: "additionalCharges"; charges: AdditionalCharge[] }

const EMPTY_SELECTION: MaterialSelection = {
  materialType: "", colour: "", productName: "", thickness: null, textureImageUrl: "",
  rateConfigurationItemId: null, rateConfigurationItemName: "", unitPrice: 0, unit: "squareFoot", libraryDesignId: null
};
const ROLES: (keyof FurnitureMaterials)[] = ["carcassBoard", "backPanel", "shutterFinish", "edgeBanding", "countertop", "hinge", "drawerChannel", "handle", "hangingRod"];
const emptyMaterials = (): FurnitureMaterials =>
  Object.fromEntries(ROLES.map((role) => [role, { ...EMPTY_SELECTION }])) as unknown as FurnitureMaterials;

const withMaterial = <Part extends { rateConfigurationItemId: string | null; rateConfigurationItemName: string; unitPrice: number }>(part: Part, selection: MaterialSelection): Part => ({
  ...part,
  rateConfigurationItemId: selection.rateConfigurationItemId,
  rateConfigurationItemName: selection.rateConfigurationItemName,
  unitPrice: selection.unitPrice,
  usesMaterialItem: true,
});

export const applyVariantEdit = (room: EditorRoom, edit: VariantEdit): EditorRoom => {
  switch (edit.kind) {
    // case "furnitureMaterial":
    //   return {
    //     ...room,
    //     furniture: room.furniture.map((item) =>
    //       edit.furnitureKeys.includes(item.clientKey)
    //         ? { ...item, materialOverrides: { ...(item.materialOverrides ?? emptyMaterials()), [edit.role]: edit.selection } }
    //         : item
    //     ),
    //   };

    case "furnitureMaterial": {
      console.log("✏️ furnitureMaterial edit:", { role: edit.role, keys: edit.furnitureKeys, selection: edit.selection });

      const updatedRoom = {
        ...room,
        furniture: room.furniture.map((item) =>
          edit.furnitureKeys.includes(item.clientKey)
            ? { ...item, materialOverrides: { ...(item.materialOverrides ?? emptyMaterials()), [edit.role]: edit.selection } }
            : item
        ),
      };
      // Also update the room-wide default if applying to shutterFinish
      if (edit.role === "shutterFinish") {
        updatedRoom.furnitureMaterials = {
          ...updatedRoom.furnitureMaterials,
          shutterFinish: { ...updatedRoom.furnitureMaterials.shutterFinish, ...edit.selection },
        };
      }



      return updatedRoom;
    }

    //////////////////CHANGES STARTED //////////////////////////
    case "furnitureQuantity":
      return {
        ...room,
        furniture: room.furniture.map((item) => {
          if (!edit.furnitureKeys.includes(item.clientKey)) return item;
          const materialQuantities = { ...(item.materialQuantities ?? {}) };
          if (edit.quantity == null || !(edit.quantity >= 0)) delete materialQuantities[edit.role];
          else materialQuantities[edit.role] = edit.quantity;
          return { ...item, materialQuantities: Object.keys(materialQuantities).length > 0 ? materialQuantities : null };
        }),
      };
    /////////////////////////CHGNES ENDED/////////////////////////
    case "furnitureLabour":
      return {
        ...room,
        furniture: room.furniture.map((item) =>
          edit.furnitureKeys.includes(item.clientKey) ? { ...item, labourCategoryName: edit.categoryName, labourRatePerSquareFoot: edit.ratePerSquareFoot } : item
        ),
      };
    case "accessory":
      return {
        ...room,
        furniture: room.furniture.map((item) => {
          if (item.clientKey !== edit.furnitureKey) return item;
          if (edit.remove) return { ...item, accessories: item.accessories.filter((_accessory, index) => index !== edit.index) };
          if (edit.index === null && edit.selection) {
            const added = {
              accessoryType: "customMaterial", label: edit.selection.productName, unit: "piece", quantity: edit.quantity ?? 1, totalPrice: 0,
              labourCategoryName: null, labourRatePerSquareFoot: 0, labourCost: 0,
              ...withMaterial({ rateConfigurationItemId: null as string | null, rateConfigurationItemName: "", unitPrice: 0 }, edit.selection),
            } as unknown as EditorRoom["furniture"][number]["accessories"][number];
            return { ...item, accessories: [...item.accessories, added] };
          }
          return {
            ...item,
            accessories: item.accessories.map((accessory, index) => {
              if (index !== edit.index) return accessory;
              const priced = edit.selection ? { ...withMaterial(accessory, edit.selection), label: edit.selection.productName || accessory.label } : accessory;
              return { ...priced, quantity: edit.quantity ?? priced.quantity };
            }),
          };
        }),
      };
    case "wallLayer":
      return {
        ...room,
        walls: room.walls.map((wall) =>
          wall.label === edit.wallLabel ? { ...wall, layers: wall.layers.map((layer, index) => (index === edit.layerIndex ? withMaterial(layer, edit.selection) : layer)) } : wall
        ),
      };
    case "floor":
      return edit.part === "floor"
        ? { ...room, floor: withMaterial(room.floor, edit.selection) }
        : { ...room, floor: { ...room.floor, skirting: withMaterial(room.floor.skirting, edit.selection) } };
    case "ceiling":
      return edit.part === "ceiling"
        ? { ...room, ceiling: withMaterial(room.ceiling, edit.selection) }
        : { ...room, ceiling: { ...room.ceiling, coveLight: withMaterial(room.ceiling.coveLight, edit.selection) } };
    case "light":
      return {
        ...room,
        lights: room.lights.map((light) => {
          if (!edit.lightKeys.includes(light.clientKey)) return light;
          if (edit.part === "wiring") return { ...light, wiring: withMaterial(light.wiring, edit.selection) };
          // const price = LIGHT_CATALOG[light.lightType].hasLength ? Math.round(edit.selection.unitPrice * light.lengthInRunningFeet * 100) / 100 : edit.selection.unitPrice;
          // return withMaterial(light, { ...edit.selection, unitPrice: price });
          return withMaterial(light, edit.selection);
        }),
      };
    // case "lightQuantity":
    //   return { ...room, lights: room.lights.map((light) => (edit.lightKeys.includes(light.clientKey) ? { ...light, quantity: edit.quantity, unit: edit.unit } : light)) };

    // case "lightQuantity": {
    //   return {
    //     ...room,
    //     lights: room.lights.map((light) =>
    //       edit.lightKeys.includes(light.clientKey)
    //         ? { ...light, quantity: edit.quantity, unit: LIGHT_CATALOG[light.lightType].hasLength ? "runningFoot" : "piece" }
    //         : light
    //     ),
    //   };
    // }

    // after
    case "lightQuantity": {
      return {
        ...room,
        lights: room.lights.map((light) =>
          edit.lightKeys.includes(light.clientKey) ? { ...light, quantity: edit.quantity, unit: "piece" } : light
        ),
      };
    }
    case "point":
      return { ...room, electricalPoints: room.electricalPoints.map((point) => (edit.pointKeys.includes(point.clientKey) ? withMaterial(point, edit.selection) : point)) };
    case "opening":
      return { ...room, openings: room.openings.map((opening) => (opening.clientKey === edit.openingKey ? { ...opening, materialSelection: edit.selection } : opening)) };
    case "decor":
      return { ...room, decorItems: room.decorItems.map((item) => (item.clientKey === edit.decorKey ? withMaterial(item, edit.selection) : item)) };
  }
};

/* ------------------------------------------------------------------ */
/* Whole-home (master) plywood and laminates                           */
/* ------------------------------------------------------------------ */

/** The furniture material each whole-home choice sets. Inner laminate has no furniture-level choice in the studio:
 * it is only saved on the studio and passed to the internal quote. */
export const MASTER_MATERIAL_ROLE: Record<MasterMaterialKey, keyof FurnitureMaterials | null> = {
  plywood: "carcassBoard",
  outerLaminate: "shutterFinish",
  innerLaminate: null,
  //////////////////CHANGES STARTED //////////////////////////
  backPanel: "backPanel",
  /////////////////////////CHGNES ENDED/////////////////////////
};

/** True when this furniture's material was chosen by hand (for that furniture, or with the room tick). Choices
 * saved before "appliedBy" existed were also made by hand on this page, so they count as hand-picked too. */
export const isHandPicked = (selection: MaterialSelection | null | undefined): boolean =>
  Boolean(selection?.rateConfigurationItemId) && selection?.appliedBy !== "master";

/**
 * Applies a whole-home plywood / outer laminate to every furniture of one room. Furniture whose material was chosen
 * by hand keep it, unless replaceHandPicked is true. selection null clears the whole-home choice: furniture that
 * had it go back to the room's material. Catalogue products (bought ready) are not changed.
 */
export const applyMasterMaterial = (room: EditorRoom, key: MasterMaterialKey, selection: MaterialSelection | null, replaceHandPicked: boolean): EditorRoom => {
  const role = MASTER_MATERIAL_ROLE[key];
  if (!role) return room;
  const furniture = room.furniture.map((item) => {
    if (item.pricingMethod === "rateConfigurationItem") return item;
    //////////////////CHANGES STARTED //////////////////////////
    // The whole-home back panel goes only to furniture that has a back panel (a wardrobe yes, a bed no).
    if (role === "backPanel" && !hasBackPanel(item.furnitureType)) return item;
    /////////////////////////CHGNES ENDED/////////////////////////
    const current = item.materialOverrides?.[role];
    if (!selection) {
      if (current?.appliedBy !== "master") return item;
      return { ...item, materialOverrides: { ...(item.materialOverrides ?? emptyMaterials()), [role]: { ...EMPTY_SELECTION } } };
    }
    if (!replaceHandPicked && isHandPicked(current)) return item;
    const effective = current?.rateConfigurationItemId ? current : room.furnitureMaterials[role];
    // Outer laminate: the look (library swatch) stays; only the brand and rate change, as on the furniture picker.
    const chosen: MaterialSelection = role === "shutterFinish"
      ? { ...selection, textureImageUrl: effective.textureImageUrl, libraryDesignId: effective.libraryDesignId ?? null, appliedBy: "master" }
      : { ...selection, appliedBy: "master" };
    return { ...item, materialOverrides: { ...(item.materialOverrides ?? emptyMaterials()), [role]: chosen } };
  });
  // Same as the furniture picker: an outer laminate choice also becomes the room's shutter finish.
  const furnitureMaterials = selection && role === "shutterFinish"
    ? { ...room.furnitureMaterials, shutterFinish: { ...room.furnitureMaterials.shutterFinish, ...selection, textureImageUrl: room.furnitureMaterials.shutterFinish.textureImageUrl, libraryDesignId: room.furnitureMaterials.shutterFinish.libraryDesignId ?? null } }
    : room.furnitureMaterials;
  return { ...room, furniture, furnitureMaterials };
};
