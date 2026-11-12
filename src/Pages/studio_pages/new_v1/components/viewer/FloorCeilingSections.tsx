import { Grid3x3, LampCeiling } from "lucide-react";
import { CEILING_COLOURS, CEILING_LABELS, FLOOR_FINISHES, SKIRTING_LABELS } from "../../catalog/finishCatalog";
import type { CeilingFinishChoice, FloorFinishChoice } from "../../catalog/roomThemes";
import { applyCeilingFinish, applyFloorFinish, readCeilingFinish, readFloorFinish } from "../../editor/editorModel";
import type { EditorRoom } from "../../editor/editorModel";
import type { StudioEditor } from "../../hooks/useStudioEditor";
import { formatLength, millimetresToSquareFeet } from "../../planReader/lengthParsing";
import { CEILING_TYPES, FLOOR_FINISH_TYPES, SKIRTING_MATERIALS } from "../../types/studioEnums";
import type { CeilingType, FloorFinishType, SkirtingMaterial } from "../../types/studio.types";
import { ChoiceGrid, ColourSwatches, LengthField, PanelSection, SelectField, ToggleRow } from "./panelControls";

interface SectionProps {
  editor: StudioEditor;
  room: EditorRoom;
  isOpen: boolean;
  onToggle: () => void;
}

/** Floor finish, colour, tile or plank size and skirting. */
export const FloorSection = ({ editor, room, isOpen, onToggle }: SectionProps) => {
  const floor = readFloorFinish(room);
  const definition = FLOOR_FINISHES[floor.finishType];
  const apply = (changes: Partial<FloorFinishChoice>) => editor.updateRoom(room.clientKey, (currentRoom) => applyFloorFinish(currentRoom, { ...readFloorFinish(currentRoom), ...changes }));
  const changeFinishType = (finishType: FloorFinishType) => {
    const nextDefinition = FLOOR_FINISHES[finishType];
    const firstSize = nextDefinition.moduleSizes[0];
    const isPlank = finishType === "woodenLaminate" || finishType === "spc";
    apply({
      finishType,
      colour: nextDefinition.colours[0].colour,
      tileWidth: firstSize.width,
      tileHeight: firstSize.height,
      skirtingMaterial: floor.skirtingMaterial === "none" ? "none" : isPlank ? "laminate" : finishType === "granite" || finishType === "marble" ? "stone" : "tile",
    });
  };
  const sizeKey = `${floor.tileWidth}x${floor.tileHeight}`;
  return (
    <PanelSection sectionId="studio-section-floor" title="Floor" subtitle={`${definition.displayName} · ${millimetresToSquareFeet(room.width, room.depth)} sqft`} icon={Grid3x3} tint="floor" isOpen={isOpen} onToggle={onToggle}>
      <ChoiceGrid
        label="Finish"
        options={FLOOR_FINISH_TYPES.map((finishType) => ({ value: finishType, label: FLOOR_FINISHES[finishType].displayName, hint: FLOOR_FINISHES[finishType].description, swatch: FLOOR_FINISHES[finishType].colours[0].colour }))}
        selectedValue={floor.finishType}
        onSelect={changeFinishType}
      />
      <ColourSwatches label={`${definition.displayName} colour`} options={definition.colours} selectedColour={floor.colour} onSelect={(colour) => apply({ colour })} />
      {definition.moduleSizes.length > 1 && (
        <SelectField
          label={floor.finishType === "woodenLaminate" || floor.finishType === "spc" ? "Plank size (mm)" : "Tile size (mm)"}
          value={definition.moduleSizes.some((size) => `${size.width}x${size.height}` === sizeKey) ? sizeKey : `${definition.moduleSizes[0].width}x${definition.moduleSizes[0].height}`}
          options={definition.moduleSizes.map((size) => ({ value: `${size.width}x${size.height}`, label: size.label }))}
          onChange={(chosenKey) => {
            const [tileWidth, tileHeight] = chosenKey.split("x").map(Number);
            apply({ tileWidth, tileHeight });
          }}
        />
      )}
      <div className="flex gap-2">
        <SelectField<SkirtingMaterial>
          label="Skirting"
          value={floor.skirtingMaterial}
          options={SKIRTING_MATERIALS.map((material) => ({ value: material, label: SKIRTING_LABELS[material] }))}
          onChange={(skirtingMaterial) => apply({ skirtingMaterial, skirtingHeight: skirtingMaterial === "none" ? 0 : floor.skirtingHeight || 100 })}
        />
        {floor.skirtingMaterial !== "none" && (
          <div className="w-28">
            <LengthField label="Skirting height" valueInMillimetres={floor.skirtingHeight} displayUnit="millimetre" minimum={50} onCommit={(skirtingHeight) => apply({ skirtingHeight: Math.min(200, skirtingHeight) })} />
          </div>
        )}
      </div>
    </PanelSection>
  );
};

/** False ceiling type, colour, drop, band width and cove light. */
export const CeilingSection = ({ editor, room, isOpen, onToggle }: SectionProps) => {
  const ceiling = readCeilingFinish(room);
  const apply = (changes: Partial<CeilingFinishChoice>) => editor.updateRoom(room.clientKey, (currentRoom) => applyCeilingFinish(currentRoom, { ...readCeilingFinish(currentRoom), ...changes }));
  const hasBand = ceiling.ceilingType === "peripheralCove" || ceiling.ceilingType === "floatingIslandCove";
  return (
    <PanelSection
      sectionId="studio-section-ceiling"
      title="Ceiling"
      subtitle={`${CEILING_LABELS[ceiling.ceilingType].displayName}${ceiling.ceilingType !== "none" ? ` · ${formatLength(room.ceiling.levelFromFloor, editor.displayUnit)} from floor` : ""}`}
      icon={LampCeiling}
      tint="ceiling"
      isOpen={isOpen}
      onToggle={onToggle}
    >
      <ChoiceGrid<CeilingType>
        label="Type"
        options={CEILING_TYPES.map((ceilingType) => ({ value: ceilingType, label: CEILING_LABELS[ceilingType].displayName, hint: CEILING_LABELS[ceilingType].description }))}
        selectedValue={ceiling.ceilingType}
        onSelect={(ceilingType) => apply({ ceilingType, hasCoveLight: ceilingType === "peripheralCove" || ceilingType === "floatingIslandCove" })}
      />
      <ColourSwatches label="Ceiling colour" options={CEILING_COLOURS} selectedColour={ceiling.colour} onSelect={(colour) => apply({ colour })} />
      {ceiling.ceilingType !== "none" && (
        <div className="flex gap-2">
          <LengthField label="Drop below slab" valueInMillimetres={ceiling.dropBelowWallHeight} displayUnit={editor.displayUnit} minimum={150} onCommit={(dropBelowWallHeight) => apply({ dropBelowWallHeight })} />
          {hasBand && <LengthField label={ceiling.ceilingType === "peripheralCove" ? "Band width" : "Gap to walls"} valueInMillimetres={ceiling.bandWidth} displayUnit={editor.displayUnit} minimum={300} onCommit={(bandWidth) => apply({ bandWidth })} />}
        </div>
      )}
      {hasBand && <ToggleRow label="Cove light" hint="Warm LED strip hidden in the ceiling" isOn={ceiling.hasCoveLight} onChange={(hasCoveLight) => apply({ hasCoveLight })} />}
      <p className="text-[11px] text-text-muted">The ceiling shows in Eye level and 360° views; the 3D view looks in from above.</p>
    </PanelSection>
  );
};
