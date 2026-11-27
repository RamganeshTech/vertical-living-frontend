// documentsSnapshot.ts (new file)
/**
 * Builds the documents snapshot saved with the studio (updateStudio → documentsSnapshot): the same functions the
 * BOQ, project cost, cut list and quotation pages use, so the saved figures match what those pages show.
 */
import { buildBoqSections } from "../components/documents/BOQDocument";
import { buildProjectCostSections } from "../components/documents/Projectcostdocument";
import type { EditorRoom } from "../editor/editorModel";
import type { ModuleLabour } from "../labourEngine/labourEngineTypes";
import type { StudioQuote } from "../pricing/studioPricing";
import type { StudioDocumentsSnapshot } from "../types/studio.types";
import { buildCutList, DEFAULT_IN_HOUSE_SHUTTER_FINISHES } from "./cutList";
import { houseSheetGroups } from "./houseSheets";
import type { LabourPlan } from "../labourEngine/labourEngineTypes";
import { allocateLabour } from "../pricing/labourAllocation";

const round2 = (value: number) => Math.round(value * 100) / 100;

export const buildDocumentsSnapshot = (
  rooms: EditorRoom[],
  quote: StudioQuote,
  inHouseFinishes: string[] = DEFAULT_IN_HOUSE_SHUTTER_FINISHES,
  moduleLabour?: Record<string, ModuleLabour>,
  // The Labour Engine plan and the labour cost the quote was priced with: the project cost has all trades.
  labour?: { plan: LabourPlan | null; labourBase: number },
): StudioDocumentsSnapshot => {
  const cutList = buildCutList(rooms, inHouseFinishes);
  // const projectCost = buildProjectCostSections(rooms, quote, moduleLabour);
  const projectCost = buildProjectCostSections(rooms, quote, moduleLabour, labour ? allocateLabour(labour.plan, rooms, labour.labourBase) : undefined);
  const fabricationByItem = new Map(rooms.flatMap((room) => room.furniture.map((item) => [item._id || item.clientKey, item.fabricationCost ?? 0] as const)));
  return {
    calculatedAt: new Date().toISOString(),
    sheets: houseSheetGroups(rooms).map((group) => ({ role: group.role, thickness: group.thickness, material: group.material, brand: group.brand, sheets: group.sheets, squareFeet: round2(group.squareFeet), amount: round2(group.amount) })),
    furnitureSheets: cutList.units.map((unit) => ({
      roomName: unit.roomName, unitCode: unit.unitCode, unitName: unit.unitName, boardRole: unit.boardRole, materialName: unit.materialName, thickness: unit.thickness,
      sheetCount: unit.sheetCount, sheetSquareFeet: unit.sheetSquareFeet, panelSquareFeet: unit.panelSquareFeet,
      // The fabrication is per furniture; shown on its carcass row only, so it is not counted twice.
      fabricationCost: unit.boardRole === "carcass" ? fabricationByItem.get(unit.itemKey) ?? 0 : 0,
    })),
    cutList: {
      totalSheets: cutList.totalSheets,
      panelCount: cutList.panels.reduce((total, panel) => total + panel.quantity, 0),
/////////////////////////////CHANGES STARTED/////////////////////////////////////
      // boards: cutList.boards.map((board) => ({ materialName: board.materialName, thickness: board.thickness, sheets: board.sheets.length, panelCount: board.panelCount, edgeBandingMetres: board.edgeBandingMetres })),
      boards: cutList.boards.map((board) => ({ materialName: board.materialName, thickness: board.thickness, sheets: board.sheetCount, panelCount: board.panelCount, edgeBandingMetres: board.edgeBandingMetres })),
//////////////////////////////CHAGNES ENDED////////////////////////////////////////
    },
    boq: buildBoqSections(rooms, quote, cutList).map((section) => ({
      key: section.key, letter: section.letter, title: section.title,
      lines: section.lines.map((line) => ({ itemNo: line.itemNo, description: line.description, detail: line.detail, brand: line.brand, quantity: line.quantity, unit: line.unit, alsoAs: line.alsoAs ?? [], working: line.working ?? "" })),
    })),
    projectCost: projectCost.map((section) => ({
      key: section.key, letter: section.letter, title: section.title, subtotal: section.subtotal,
      lines: section.lines.map((line) => ({ itemNo: line.itemNo, description: line.description, detail: line.detail, quantity: line.quantity, unit: line.unit, rate: line.rate, amount: line.amount })),
    })),
    projectCostTotal: round2(projectCost.reduce((total, section) => total + section.subtotal, 0)),
    fabricationTotal: round2(rooms.reduce((total, room) => total + room.furniture.reduce((sum, item) => sum + (item.fabricationCost ?? 0), 0), 0)),
    quotation: {
      subtotal: quote.subtotal, labourTotal: quote.labourTotal, adjustmentAmount: quote.adjustmentAmount, taxableAmount: quote.taxableAmount, gstAmount: quote.gstAmount, grandTotal: quote.grandTotal,
      rooms: quote.rooms.map((room) => ({ roomName: room.roomName, subtotal: room.subtotal })),
    },
  };
};
