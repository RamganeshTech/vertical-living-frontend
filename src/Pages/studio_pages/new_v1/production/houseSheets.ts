  // houseSheets.ts (new file)
  /**
   * Whole-house plywood, back panel and laminate sheets, added up from each furniture's own whole sheets
   * (furniture priceBreakdown → sheetsRequired, which come from that furniture's cut list). Used by the BOQ,
   * project cost and the documents snapshot, so every document shows the same counts.
   */
  import { RATE_DEFINITION_BY_KEY } from "../catalog/rateCatalog";
  import type { EditorRoom } from "../editor/editorModel";

  export type SheetBoardRole = "carcass" | "backPanel" | "laminate";

  /** The sheet role of one furniture price line: carcass board, back panel or (in-house shutter) laminate. */
  export const sheetRoleOfLine = (line: { rateKey: string; sheetsRequired?: number | null }): SheetBoardRole | null => {
    if (line.rateKey.startsWith("carcass.")) return "carcass";
    if (line.rateKey === "backPanel") return "backPanel";
    if (line.rateKey.startsWith("shutter.") && line.sheetsRequired != null) return "laminate";
    return null;
  };

  export const SHEET_ROLE_LABELS: Record<SheetBoardRole, string> = { carcass: "carcass", backPanel: "back panel", laminate: "laminate" };

  export interface HouseSheetGroup {
    role: SheetBoardRole;
    thickness: number | null;
    material: string;
    brand: string;
    sheets: number;
    squareFeet: number;
    amount: number;
    unitPrice: number;
    /** "Bedroom 1 W1 2" … for the working. */
    parts: string[];
  }

  /** Whole-house sheets by role, thickness and brand: the sum of every furniture's own sheets. */
  export const houseSheetGroups = (rooms: EditorRoom[]): HouseSheetGroup[] => {
    const grouped = new Map<string, HouseSheetGroup>();
    for (const room of rooms) {
      for (const item of room.furniture) {
        /////////////////////////////CHANGES STARTED/////////////////////////////////////
        // A catalogue product keeps the board lines of an earlier save: they are not sheets of this design.
        if (item.pricingMethod === "rateConfigurationItem") continue;
        //////////////////////////////CHAGNES ENDED////////////////////////////////////////
        for (const line of item.priceBreakdown) {
          const role = sheetRoleOfLine(line);
          if (!role || line.quantity <= 0) continue;
          const sheets = line.sheetsRequired ?? Math.ceil(line.quantity / 32);
          const brand = line.rateConfigurationItemName || "";
          const thickness = line.thickness ?? null;
          const material = (RATE_DEFINITION_BY_KEY.get(line.rateKey)?.label ?? "Plywood").replace(/^Carcass: /, "").replace(/^Shutter: /, "");
          const key = `${role}|${thickness ?? material}|${brand}|${line.unitPrice}`;
          const existing = grouped.get(key) ?? { role, thickness, material, brand, sheets: 0, squareFeet: 0, amount: 0, unitPrice: line.unitPrice, parts: [] };
          existing.sheets += sheets;
          existing.squareFeet += line.quantity;
          existing.amount += line.totalPrice;
          existing.parts.push(`${room.name} ${item.code || ""} ${sheets}`.replace(/\s+/g, " "));
          grouped.set(key, existing);
        }
      }
    }
    const order: SheetBoardRole[] = ["carcass", "backPanel", "laminate"];
    return [...grouped.values()].sort((first, second) => order.indexOf(first.role) - order.indexOf(second.role));
  };
