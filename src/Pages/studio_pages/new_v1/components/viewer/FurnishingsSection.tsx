
import { useMemo, useState } from "react";
import { AlertTriangle, ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Copy, Minus, Plus, RotateCw, Sofa, Sparkles, Trash2 } from "lucide-react";
import { DECOR_CATALOG, DECOR_GROUPS } from "../../catalog/decorCatalog";
import { ACCESSORY_LABELS, FURNITURE_CATALOG, FURNITURE_GROUPS } from "../../catalog/furnitureCatalog";
import { CARCASS_BOARDS, COUNTERTOPS, HANDLE_STYLES, isShutterFinishKind, SHUTTER_FINISH_KINDS, SHUTTER_FINISHES } from "../../catalog/furnitureFinishCatalog";
import type { ShutterFinishKind } from "../../catalog/furnitureFinishCatalog";
import type { EditorDecor, EditorFurniture, EditorRoom } from "../../editor/editorModel";
import { decorLabel, furnitureLabel, listRoomConflicts } from "../../editor/furnitureLayout";
import type { FurnishingReference } from "../../editor/furnitureLayout";
import {
  addBrandProduct,
  addDecor,
  addFurniture,
  duplicateFurnishing,
  nudgeFurnishing,
  removeFurnishing,
  resizeDecor,
  resizeFurniture,
  rotateFurnishing,
   setRoomFurnitureMaterial,
  //////////////////////////////CHANGES STARTED////////////////////////////
  setFurnitureVariant,
  ///////////////////////////////CHAGNES ENDED////////////////////////////////////

  styleRoom,
  toggleAccessory,
  updateDecor,
  updateFurnitureOptions,
} from "../../editor/furnitureModel";
import type { LayoutResult, NudgeDirection } from "../../editor/furnitureModel";
import { useStudioBrandLibrary } from "../../integration/brandLibrary";
import type { BrandSwatch } from "../../integration/brandLibrary";
import type { StudioEditor } from "../../hooks/useStudioEditor";
import { formatLength } from "../../planReader/lengthParsing";
import type { MaterialSelection, ShutterType, WallLabel } from "../../types/studio.types";
import { notifyStudioError, notifyStudioSuccess } from "../../utils/studioNotifications";
import { ChoiceGrid, ColourSwatches, FieldLabel, LengthField, PanelSection, SelectField, ToggleRow } from "./panelControls";
//////////////////////////////CHANGES STARTED////////////////////////////
import { FurnitureVariantPicker } from "./FurnitureVariantPicker";
///////////////////////////////CHAGNES ENDED////////////////////////////////////


const SHUTTER_TYPE_LABELS: Record<ShutterType, string> = { standard: "Solid shutters", glass: "Glass shutters", open: "Open (no shutters)" };
const STEP = 50;

interface FurnishingsSectionProps {
  editor: StudioEditor;
  room: EditorRoom;
  organizationId: string;
  addToWall: WallLabel;
  isOpen: boolean;
  onToggle: () => void;
}

/** Brand and built-in swatches for one finish; catalogue photos show as thumbnails. */
const SwatchPicker = ({ swatches, selected, onPick }: { swatches: BrandSwatch[]; selected: Pick<MaterialSelection, "colour" | "textureImageUrl" | "rateConfigurationItemId">; onPick: (swatch: BrandSwatch) => void }) => (
  <div className="flex flex-wrap gap-1.5">
    {swatches.map((swatch) => {
      const isSelected = swatch.textureImageUrl ? swatch.textureImageUrl === selected.textureImageUrl : !selected.textureImageUrl && swatch.colour.toLowerCase() === selected.colour.toLowerCase() && (swatch.rateConfigurationItemId ?? null) === (selected.rateConfigurationItemId ?? null);
      const title = [swatch.brandName, swatch.productName, swatch.unitPrice ? `₹${swatch.unitPrice}/${swatch.unit === "squareFoot" ? "sqft" : swatch.unit}` : ""].filter(Boolean).join(" · ");
      return (
        <button
          key={`${swatch.brandName}-${swatch.productName}-${swatch.colour}-${swatch.textureImageUrl}`}
          type="button"
          onClick={() => onPick(swatch)}
          title={title}
          aria-label={`${title}${isSelected ? " (selected)" : ""}`}
          className={`h-9 w-9 overflow-hidden rounded-lg border bg-cover bg-center shadow-sm transition-transform hover:scale-110 ${isSelected ? "border-action-primary ring-2 ring-action-primary ring-offset-1" : "border-black/10"}`}
          style={{ backgroundColor: swatch.colour, backgroundImage: swatch.textureImageUrl ? `url("${swatch.textureImageUrl}")` : undefined }}
        />
      );
    })}
  </div>
);

const Stepper = ({ label, value, minimum, maximum, onChange }: { label: string; value: number; minimum: number; maximum: number; onChange: (value: number) => void }) => (
  <div className="flex-1">
    <FieldLabel>{label}</FieldLabel>
    <div className="flex items-center gap-1">
      <button type="button" onClick={() => onChange(Math.max(minimum, value - 1))} className="rounded-md border border-ash-light p-1.5 hover:bg-ash-lighter" aria-label={`Fewer ${label.toLowerCase()}`}>
        <Minus size={14} aria-hidden="true" />
      </button>
      <span className="w-8 text-center text-sm font-semibold tabular-nums">{value}</span>
      <button type="button" onClick={() => onChange(Math.min(maximum, value + 1))} className="rounded-md border border-ash-light p-1.5 hover:bg-ash-lighter" aria-label={`More ${label.toLowerCase()}`}>
        <Plus size={14} aria-hidden="true" />
      </button>
    </div>
  </div>
);

const ActionButton = ({ label, icon: Icon, onClick, isDanger = false }: { label: string; icon: typeof ArrowLeft; onClick: () => void; isDanger?: boolean }) => (
  <button
    type="button"
    onClick={onClick}
    title={label}
    aria-label={label}
    className={`inline-flex items-center justify-center rounded-lg border p-2 ${isDanger ? "border-red-200 text-action-danger hover:bg-red-50" : "border-ash-light text-text-main hover:bg-ash-lighter"}`}
  >
    <Icon size={15} aria-hidden="true" />
  </button>
);

/** Modular units and loose items of the room: finishes, adding, the item list, clashes and the editor for the picked item. */
export const FurnishingsSection = ({ editor, room, organizationId, addToWall, isOpen, onToggle }: FurnishingsSectionProps) => {
  const library = useStudioBrandLibrary(organizationId);
  const [addTab, setAddTab] = useState<"modular" | "decor" | "products">("modular");
  // "Add new furniture" next to the selected one: the type picked from every modular type (any room).
  const [newFurnitureType, setNewFurnitureType] = useState("");

  const conflicts = useMemo(() => listRoomConflicts(room), [room]);
  const conflictByKey = useMemo(() => new Map(conflicts.map((entry) => [entry.clientKey, entry])), [conflicts]);
  const selection = editor.selection;
  const selectedFurniture = selection?.kind === "furniture" ? room.furniture.find((item) => item.clientKey === selection.clientKey) : undefined;
  const selectedDecor = selection?.kind === "decor" ? room.decorItems.find((item) => item.clientKey === selection.clientKey) : undefined;

  /** Applies a change that has to fit; a refused change leaves the room as it was and says why. */
  const applyLayout = (result: LayoutResult, kind: FurnishingReference["kind"]) => {
    if (!result.isApplied) {
      notifyStudioError(new Error(result.message), "Cannot do that here");
      return;
    }
    editor.updateRoom(room.clientKey, () => result.room);
    if (result.selectedKey) editor.setSelection({ kind, clientKey: result.selectedKey });
  };

  const shutterSelection = room.furnitureMaterials.shutterFinish;
  const roomFinishKind: ShutterFinishKind = isShutterFinishKind(shutterSelection.materialType) ? shutterSelection.materialType : room.roomKind === "kitchen" ? "acrylic" : "laminateMatt";
  const swatchesFor = (finishKind: ShutterFinishKind) => library.swatches.filter((swatch) => swatch.finishKind === finishKind);
  const selectionFromSwatch = (swatch: BrandSwatch): Partial<MaterialSelection> => ({
    materialType: swatch.finishKind,
    colour: swatch.colour,
    // brandName: swatch.brandName,
    productName: swatch.brandName,
    textureImageUrl: swatch.textureImageUrl,
    rateConfigurationItemId: swatch.rateConfigurationItemId,
    rateConfigurationItemName: [swatch.brandName, swatch.productName].filter(Boolean).join(" · "),
    unitPrice: swatch.unitPrice,
    unit: swatch.unit,
  });
  const hasCountertops = room.furniture.some((item) => FURNITURE_CATALOG[item.furnitureType]?.hasCountertop);
  const countertopType = room.furnitureMaterials.countertop.materialType === "quartz" ? "quartz" : "granite";
  const countertopDefinition = COUNTERTOPS.find((countertop) => countertop.materialType === countertopType) ?? COUNTERTOPS[0];
  const handleStyle = HANDLE_STYLES.find((style) => style.handleStyle === room.furnitureMaterials.handle.materialType) ?? HANDLE_STYLES[0];

  const renderFurnitureEditor = (item: EditorFurniture) => {
    const catalogEntry = FURNITURE_CATALOG[item.furnitureType];
    const reference: FurnishingReference = { kind: "furniture", clientKey: item.clientKey };
    const ownFinish = item.shutterFinishOverride && isShutterFinishKind(item.shutterFinishOverride.materialType) ? item.shutterFinishOverride : null;
    return (
      <div className="space-y-2.5 rounded-lg border border-emerald-200 bg-emerald-50/40 p-2.5">
        <p className="text-sm font-bold text-text-strong">{furnitureLabel(item)}{item.isCustomSize ? <span className="ml-1 text-[11px] font-semibold text-amber-700">custom size</span> : null}</p>
        <div className="flex flex-wrap gap-1.5">
          <ActionButton label="Move left 50 mm" icon={ArrowLeft} onClick={() => applyLayout(nudgeFurnishing(room, reference, "left", STEP), "furniture")} />
          <ActionButton label="Move right 50 mm" icon={ArrowRight} onClick={() => applyLayout(nudgeFurnishing(room, reference, "right", STEP), "furniture")} />
          <ActionButton label={item.placement.placementType === "wall" ? "Turn onto the next wall" : "Turn 90°"} icon={RotateCw} onClick={() => applyLayout(rotateFurnishing(room, reference), "furniture")} />
          <ActionButton label="Duplicate" icon={Copy} onClick={() => applyLayout(duplicateFurnishing(room, reference), "furniture")} />
          <ActionButton
            label="Delete"
            icon={Trash2}
            isDanger
            onClick={() => {
              editor.updateRoom(room.clientKey, (currentRoom) => removeFurnishing(currentRoom, reference));
              editor.setSelection(null);
            }}
          />
        </div>
        <div className="flex items-center gap-1.5">
          <select value={newFurnitureType} onChange={(changeEvent) => setNewFurnitureType(changeEvent.target.value)} aria-label="New furniture type"
            className="min-w-0 flex-1 rounded-md border border-ash-light bg-white px-2 py-1 text-xs text-text-main">
            <option value="">Add new furniture…</option>
            {FURNITURE_GROUPS.map((group) => (
              <optgroup key={group} label={group}>
                {Object.values(FURNITURE_CATALOG).filter((entry) => entry.group === group).map((entry) => <option key={entry.furnitureType} value={entry.furnitureType}>{entry.displayName}</option>)}
              </optgroup>
            ))}
          </select>
          <button type="button" disabled={!newFurnitureType}
            //////////////////CHANGES STARTED //////////////////////////
            title={(!newFurnitureType) ? "Choose a furniture type in the list first" : undefined}
            /////////////////////////CHGNES ENDED/////////////////////////
            onClick={() => {
              applyLayout(addFurniture(room, newFurnitureType, item.placement.wallLabel ?? addToWall), "furniture");
              setNewFurnitureType("");
            }}
            className="rounded-md bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-40">
            + Add new
          </button>
        </div>
        <p className="text-[11px] text-text-muted">Drag it in 3D to move it along wall {item.placement.wallLabel ?? ""}; it snaps to the wall ends and to the units beside it.</p>
        <div className="grid grid-cols-2 gap-2">
          <LengthField label="Width" valueInMillimetres={item.width} displayUnit={editor.displayUnit} minimum={catalogEntry?.minimumWidth ?? 200} onCommit={(width) => applyLayout(resizeFurniture(room, item.clientKey, { width }), "furniture")} />
          <LengthField label="Height" valueInMillimetres={item.height} displayUnit={editor.displayUnit} minimum={150} onCommit={(height) => applyLayout(resizeFurniture(room, item.clientKey, { height }), "furniture")} />
          <LengthField label="Depth" valueInMillimetres={item.depth} displayUnit={editor.displayUnit} minimum={200} onCommit={(depth) => applyLayout(resizeFurniture(room, item.clientKey, { depth }), "furniture")} />
          <LengthField label="Height from floor" valueInMillimetres={item.heightFromFloor} displayUnit={editor.displayUnit} allowZero onCommit={(heightFromFloor) => applyLayout(resizeFurniture(room, item.clientKey, { heightFromFloor }), "furniture")} />
        </div>
         {/* //////////////////////////////CHANGES STARTED//////////////////////////// */}
        {/* Design variations of this unit, with a front-view preview of each (drawn at this unit's size and colour). */}
        <FurnitureVariantPicker item={item} room={room} onPick={(variantKey) => editor.updateRoom(room.clientKey, (currentRoom) => setFurnitureVariant(currentRoom, item.clientKey, variantKey))} />
        {/* ///////////////////////////////CHAGNES ENDED//////////////////////////////////// */}

        {catalogEntry && catalogEntry.shutterOptions.length > 1 && (
          <SelectField<ShutterType> label="Shutters" value={item.shutterType} options={catalogEntry.shutterOptions.map((shutterType) => ({ value: shutterType, label: SHUTTER_TYPE_LABELS[shutterType] }))} onChange={(shutterType) => editor.updateRoom(room.clientKey, (currentRoom) => updateFurnitureOptions(currentRoom, item.clientKey, { shutterType }))} />
        )}
        {catalogEntry && catalogEntry.build !== "bed" && catalogEntry.build !== "mirror" && (
          <div className="flex gap-3">
            {(catalogEntry.build === "storage" || catalogEntry.build === "sink" || catalogEntry.build === "tvUnit") && <Stepper label="Shelves" value={item.shelfCount} minimum={0} maximum={12} onChange={(shelfCount) => editor.updateRoom(room.clientKey, (currentRoom) => updateFurnitureOptions(currentRoom, item.clientKey, { shelfCount }))} />}
            {(catalogEntry.build === "drawers" || catalogEntry.build === "table" || catalogEntry.build === "bench") && <Stepper label="Drawers" value={item.drawerCount} minimum={catalogEntry.build === "table" ? 0 : 1} maximum={8} onChange={(drawerCount) => editor.updateRoom(room.clientKey, (currentRoom) => updateFurnitureOptions(currentRoom, item.clientKey, { drawerCount }))} />}
          </div>
        )}
        {item.furnitureType === "wardrobe" && <ToggleRow label="Hanging rod" isOn={item.hasHangingRod} onChange={(hasHangingRod) => editor.updateRoom(room.clientKey, (currentRoom) => updateFurnitureOptions(currentRoom, item.clientKey, { hasHangingRod }))} />}
        {catalogEntry?.isBed && (
          <>
            <ToggleRow label="Hydraulic lift storage" isOn={item.hasHydraulicLift} onChange={(hasHydraulicLift) => editor.updateRoom(room.clientKey, (currentRoom) => updateFurnitureOptions(currentRoom, item.clientKey, { hasHydraulicLift }))} />
            <ToggleRow label="Upholstered headboard" isOn={item.hasUpholsteredHeadboard} onChange={(hasUpholsteredHeadboard) => editor.updateRoom(room.clientKey, (currentRoom) => updateFurnitureOptions(currentRoom, item.clientKey, { hasUpholsteredHeadboard }))} />
          </>
        )}
        {catalogEntry && catalogEntry.accessoryOptions.length > 0 && (
          <div>
            <FieldLabel>Accessories</FieldLabel>
            {catalogEntry.accessoryOptions.map((accessoryType) => (
              <ToggleRow key={accessoryType} label={ACCESSORY_LABELS[accessoryType] ?? accessoryType} isOn={item.accessories.some((accessory) => accessory.accessoryType === accessoryType)} onChange={() => editor.updateRoom(room.clientKey, (currentRoom) => toggleAccessory(currentRoom, item.clientKey, accessoryType))} />
            ))}
          </div>
        )}
        {catalogEntry && catalogEntry.build !== "mirror" && (
          <div>
            <ToggleRow
              label="Own finish for this unit"
              hint={ownFinish ? `${SHUTTER_FINISHES[ownFinish.materialType as ShutterFinishKind].displayName}${ownFinish.productName  ? ` · ${ownFinish.productName }` : ""}` : "Uses the room's shutter finish"}
              isOn={ownFinish !== null}
              onChange={(isOn) =>
                editor.updateRoom(room.clientKey, (currentRoom) =>
                  updateFurnitureOptions(currentRoom, item.clientKey, {
                    shutterFinishOverride: isOn ? { ...currentRoom.furnitureMaterials.shutterFinish, materialType: roomFinishKind, colour: currentRoom.furnitureMaterials.shutterFinish.colour || "#F2F0EB" } : null,
                  })
                )
              }
            />
            {ownFinish && (
              <div className="mt-1.5 space-y-1.5">
                <SelectField<ShutterFinishKind> label="Finish" value={ownFinish.materialType as ShutterFinishKind} options={SHUTTER_FINISH_KINDS.map((finishKind) => ({ value: finishKind, label: SHUTTER_FINISHES[finishKind].displayName }))} onChange={(finishKind) => editor.updateRoom(room.clientKey, (currentRoom) => updateFurnitureOptions(currentRoom, item.clientKey, { shutterFinishOverride: { ...ownFinish, materialType: finishKind, textureImageUrl: "", productName : "", rateConfigurationItemId: null, colour: SHUTTER_FINISHES[finishKind].colours[0].colour } }))} />
                <SwatchPicker swatches={swatchesFor(ownFinish.materialType as ShutterFinishKind)} selected={ownFinish} onPick={(swatch) => editor.updateRoom(room.clientKey, (currentRoom) => updateFurnitureOptions(currentRoom, item.clientKey, { shutterFinishOverride: { ...ownFinish, ...selectionFromSwatch(swatch) } }))} />
              </div>
            )}
          </div>
        )}
        {conflictByKey.get(item.clientKey)?.conflicts.map((conflict) => (
          <p key={conflict.message} className="flex items-center gap-1.5 text-xs font-semibold text-red-700"><AlertTriangle size={13} aria-hidden="true" /> {conflict.message}</p>
        ))}
      </div>
    );
  };

  const renderDecorEditor = (item: EditorDecor) => {
    const catalogEntry = DECOR_CATALOG[item.decorType];
    const reference: FurnishingReference = { kind: "decor", clientKey: item.clientKey };
    const isFloorItem = item.placement.placementType !== "wall";
    const nudge = (direction: NudgeDirection) => applyLayout(nudgeFurnishing(room, reference, direction, STEP), "decor");
    return (
      <div className="space-y-2.5 rounded-lg border border-emerald-200 bg-emerald-50/40 p-2.5">
        <p className="text-sm font-bold text-text-strong">{decorLabel(item)}</p>
        <div className="flex flex-wrap gap-1.5">
          <ActionButton label="Move left 50 mm" icon={ArrowLeft} onClick={() => nudge("left")} />
          <ActionButton label="Move right 50 mm" icon={ArrowRight} onClick={() => nudge("right")} />
          {isFloorItem && <ActionButton label="Move up the plan 50 mm" icon={ArrowUp} onClick={() => nudge("forward")} />}
          {isFloorItem && <ActionButton label="Move down the plan 50 mm" icon={ArrowDown} onClick={() => nudge("back")} />}
          <ActionButton label={isFloorItem ? "Turn 90°" : "Move to the next wall"} icon={RotateCw} onClick={() => applyLayout(rotateFurnishing(room, reference), "decor")} />
          <ActionButton label="Duplicate" icon={Copy} onClick={() => applyLayout(duplicateFurnishing(room, reference), "decor")} />
          <ActionButton
            label="Delete"
            icon={Trash2}
            isDanger
            onClick={() => {
              editor.updateRoom(room.clientKey, (currentRoom) => removeFurnishing(currentRoom, reference));
              editor.setSelection(null);
            }}
          />
        </div>
        {catalogEntry && catalogEntry.colours.length > 1 && <ColourSwatches label="Colour" options={catalogEntry.colours} selectedColour={item.colour} onSelect={(colour) => editor.updateRoom(room.clientKey, (currentRoom) => updateDecor(currentRoom, item.clientKey, { colour }))} />}
        {catalogEntry?.isResizable && <LengthField label="Width" valueInMillimetres={item.width} displayUnit={editor.displayUnit} minimum={300} onCommit={(width) => applyLayout(resizeDecor(room, item.clientKey, width), "decor")} />}
        {!isFloorItem && <LengthField label="Height from floor" valueInMillimetres={item.heightFromFloor} displayUnit={editor.displayUnit} allowZero onCommit={(heightFromFloor) => editor.updateRoom(room.clientKey, (currentRoom) => updateDecor(currentRoom, item.clientKey, { heightFromFloor: Math.max(0, Math.min(currentRoom.wallHeight - item.height, heightFromFloor)) }))} />}
        <ToggleRow label="Supply in the quote" hint="Off when the client buys it" isOn={item.isIncludedInQuote} onChange={(isIncludedInQuote) => editor.updateRoom(room.clientKey, (currentRoom) => updateDecor(currentRoom, item.clientKey, { isIncludedInQuote }))} />
        {conflictByKey.get(item.clientKey)?.conflicts.map((conflict) => (
          <p key={conflict.message} className="flex items-center gap-1.5 text-xs font-semibold text-red-700"><AlertTriangle size={13} aria-hidden="true" /> {conflict.message}</p>
        ))}
      </div>
    );
  };

  return (
    <PanelSection sectionId="studio-section-furniture" title="Furniture & decor" subtitle={`${room.furniture.length} units · ${room.decorItems.length} loose items${conflicts.length ? ` · ${conflicts.length} clashes` : ""}`} icon={Sofa} tint="furniture" isOpen={isOpen} onToggle={onToggle}>
      {conflicts.length > 0 && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-2 text-xs text-red-800">
          <p className="mb-1 flex items-center gap-1.5 font-bold"><AlertTriangle size={14} aria-hidden="true" /> {conflicts.length} item{conflicts.length > 1 ? "s" : ""} clash (red outline in 3D)</p>
          <ul className="space-y-0.5">
            {conflicts.slice(0, 6).map((entry) => (
              <li key={entry.clientKey}>
                <button type="button" className="text-left underline-offset-2 hover:underline" onClick={() => editor.setSelection({ kind: room.furniture.some((item) => item.clientKey === entry.clientKey) ? "furniture" : "decor", clientKey: entry.clientKey })}>
                  {entry.label}: {entry.conflicts[0].message}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {selectedFurniture && renderFurnitureEditor(selectedFurniture)}
      {selectedDecor && renderDecorEditor(selectedDecor)}

      <div>
        <FieldLabel>Shutter finish for the room</FieldLabel>
        <ChoiceGrid<ShutterFinishKind>
          label=""
          options={SHUTTER_FINISH_KINDS.map((finishKind) => ({ value: finishKind, label: SHUTTER_FINISHES[finishKind].displayName, hint: SHUTTER_FINISHES[finishKind].description, swatch: SHUTTER_FINISHES[finishKind].colours[0].colour }))}
          selectedValue={roomFinishKind}
          onSelect={(finishKind) => editor.updateRoom(room.clientKey, (currentRoom) => setRoomFurnitureMaterial(currentRoom, "shutterFinish", { materialType: finishKind, colour: SHUTTER_FINISHES[finishKind].colours[0].colour, textureImageUrl: "", productName : "" }))}
        />
        <div className="mt-2">
          <SwatchPicker swatches={swatchesFor(roomFinishKind)} selected={{ colour: shutterSelection.colour, textureImageUrl: shutterSelection.textureImageUrl ?? "", rateConfigurationItemId: shutterSelection.rateConfigurationItemId }} onPick={(swatch) => editor.updateRoom(room.clientKey, (currentRoom) => setRoomFurnitureMaterial(currentRoom, "shutterFinish", selectionFromSwatch(swatch)))} />
          {shutterSelection.productName  && <p className="mt-1 text-[11px] text-text-muted">{shutterSelection.rateConfigurationItemName || shutterSelection.productName}</p>}
        </div>
      </div>
      <div className="flex gap-2">
        <SelectField label="Carcass board" value={CARCASS_BOARDS.some((board) => board.materialType === room.furnitureMaterials.carcassBoard.materialType) ? room.furnitureMaterials.carcassBoard.materialType : CARCASS_BOARDS[0].materialType} options={CARCASS_BOARDS.map((board) => ({ value: board.materialType, label: board.displayName }))} onChange={(materialType) => editor.updateRoom(room.clientKey, (currentRoom) => setRoomFurnitureMaterial(currentRoom, "carcassBoard", { materialType, colour: CARCASS_BOARDS.find((board) => board.materialType === materialType)?.colour ?? "#EDEBE6" }))} />
        <SelectField label="Handles" value={handleStyle.handleStyle} options={HANDLE_STYLES.map((style) => ({ value: style.handleStyle, label: style.displayName }))} onChange={(materialType) => editor.updateRoom(room.clientKey, (currentRoom) => setRoomFurnitureMaterial(currentRoom, "handle", { materialType, colour: HANDLE_STYLES.find((style) => style.handleStyle === materialType)?.colours[0].colour ?? "#C8C9CC" }))} />
      </div>
      {handleStyle.colours.length > 1 && <ColourSwatches label="Handle finish" options={handleStyle.colours} selectedColour={room.furnitureMaterials.handle.colour || handleStyle.colours[0].colour} onSelect={(colour) => editor.updateRoom(room.clientKey, (currentRoom) => setRoomFurnitureMaterial(currentRoom, "handle", { materialType: handleStyle.handleStyle, colour }))} />}
      {hasCountertops && (
        <>
          <SelectField label="Worktop" value={countertopType} options={COUNTERTOPS.map((countertop) => ({ value: countertop.materialType, label: countertop.displayName }))} onChange={(materialType) => editor.updateRoom(room.clientKey, (currentRoom) => setRoomFurnitureMaterial(currentRoom, "countertop", { materialType, colour: COUNTERTOPS.find((countertop) => countertop.materialType === materialType)?.colours[0].colour ?? "#1D1D1F" }))} />
          <ColourSwatches label="Worktop colour" options={countertopDefinition.colours} selectedColour={room.furnitureMaterials.countertop.colour || countertopDefinition.colours[0].colour} onSelect={(colour) => editor.updateRoom(room.clientKey, (currentRoom) => setRoomFurnitureMaterial(currentRoom, "countertop", { materialType: countertopType, colour }))} />
        </>
      )}

      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <FieldLabel>Add to the room (wall {addToWall})</FieldLabel>
          <button
            type="button"
            onClick={() => {
              editor.updateRoom(room.clientKey, (currentRoom) => styleRoom(currentRoom));
              notifyStudioSuccess("Room styled", "Loose furniture and decor added for this room type. Earlier decor was replaced.");
            }}
            className="inline-flex items-center gap-1 rounded-lg bg-gradient-to-r from-fuchsia-600 to-orange-500 px-2.5 py-1 text-xs font-semibold text-white shadow-sm hover:opacity-95"
          >
            <Sparkles size={13} aria-hidden="true" /> Style this room
          </button>
        </div>
        <div className="mb-2 inline-flex rounded-lg border border-ash-light p-0.5 text-xs font-semibold" role="tablist">
          {([["modular", "Modular"], ["decor", "Loose & decor"], ["products", "Brand products"]] as const).map(([tab, label]) => (
            <button key={tab} type="button" role="tab" aria-selected={addTab === tab} onClick={() => setAddTab(tab)} className={`rounded-md px-2.5 py-1 ${addTab === tab ? "bg-emerald-600 text-white" : "text-text-muted"}`}>
              {label}
            </button>
          ))}
        </div>
        {addTab === "modular" && <p className="mb-1 text-[11px] text-text-muted">All modular furniture (any room): e.g. bathroom storage in a toilet, a wardrobe in a study.</p>}
        {addTab === "modular" &&
          FURNITURE_GROUPS.map((group) => (
            <div key={group} className="mb-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wide text-text-soft">{group}</span>
              <div className="mt-0.5 flex flex-wrap gap-1">
                {Object.values(FURNITURE_CATALOG)
                  .filter((entry) => entry.group === group)
                  .map((entry) => (
                    <button key={entry.furnitureType} type="button" onClick={() => applyLayout(addFurniture(room, entry.furnitureType, addToWall), "furniture")} className="rounded-md border border-ash-light bg-white px-2 py-1 text-xs text-text-main hover:border-emerald-500 hover:text-emerald-700" aria-label={`Add ${entry.displayName.toLowerCase()}`}>
                      + {entry.displayName}
                    </button>
                  ))}
              </div>
            </div>
          ))}
        {addTab === "decor" &&
          DECOR_GROUPS.map((group) => (
            <div key={group} className="mb-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wide text-text-soft">{group}</span>
              <div className="mt-0.5 flex flex-wrap gap-1">
                {Object.values(DECOR_CATALOG)
                  .filter((entry) => entry.group === group)
                  .map((entry) => (
                    <button key={entry.decorType} type="button" onClick={() => applyLayout(addDecor(room, entry.decorType, addToWall), "decor")} className="rounded-md border border-ash-light bg-white px-2 py-1 text-xs text-text-main hover:border-emerald-500 hover:text-emerald-700" aria-label={`Add ${entry.displayName.toLowerCase()}`}>
                      + {entry.displayName}
                    </button>
                  ))}
              </div>
            </div>
          ))}
        {addTab === "products" &&
          (library.products.length === 0 ? (
            <p className="text-xs text-text-muted">No brand products in the library yet. They come from the Rate Configuration once it is connected: items with a 3D model show the model, items with photos show the photo.</p>
          ) : (
            <div className="flex flex-col gap-1">
              {library.products.map((product) => (
                <button key={`${product.rateConfigurationItemId ?? ""}-${product.productName}-${product.modelUrl}-${product.imageUrl}`} type="button" onClick={() => applyLayout(addBrandProduct(room, product, addToWall), "decor")} className="flex items-center gap-2 rounded-md border border-ash-light bg-white px-2 py-1.5 text-left text-xs hover:border-emerald-500">
                  {product.imageUrl ? <img src={product.imageUrl} alt="" className="h-9 w-9 shrink-0 rounded object-cover" loading="lazy" /> : <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded bg-slate-100 text-[9px] font-bold text-slate-500">3D</span>}
                  <span className="min-w-0 flex-1"><span className="font-semibold">{product.productName}</span> <span className="text-text-muted">{product.brandName}</span>{product.modelUrl ? <span className="ml-1 rounded bg-indigo-100 px-1 text-[9px] font-bold text-indigo-700">3D</span> : null}</span>
                  <span className="tabular-nums text-text-muted">{product.unitPrice ? `₹${product.unitPrice.toLocaleString("en-IN")}` : ""}</span>
                </button>
              ))}
            </div>
          ))}
      </div>

      <div>
        <FieldLabel>In this room</FieldLabel>
        <ul className="flex flex-col gap-1">
          {room.furniture.map((item) => (
            <li key={item.clientKey}>
              <button type="button" onClick={() => editor.setSelection({ kind: "furniture", clientKey: item.clientKey })} className={`flex w-full items-center gap-2 rounded-md border px-2 py-1 text-left text-xs ${selection?.kind === "furniture" && selection.clientKey === item.clientKey ? "border-emerald-500 bg-emerald-50" : "border-ash-light bg-white hover:border-gray-400"}`}>
                <span className="w-8 shrink-0 font-mono font-bold">{item.code}</span>
                <span className="min-w-0 flex-1 truncate">{FURNITURE_CATALOG[item.furnitureType]?.displayName ?? item.furnitureType}</span>
                <span className="shrink-0 tabular-nums text-text-muted">{formatLength(item.width, editor.displayUnit)}</span>
                {conflictByKey.has(item.clientKey) && <AlertTriangle size={13} className="shrink-0 text-red-600" aria-label="Clashes" />}
              </button>
            </li>
          ))}
          {room.decorItems.map((item) => (
            <li key={item.clientKey}>
              <button type="button" onClick={() => editor.setSelection({ kind: "decor", clientKey: item.clientKey })} className={`flex w-full items-center gap-2 rounded-md border px-2 py-1 text-left text-xs ${selection?.kind === "decor" && selection.clientKey === item.clientKey ? "border-emerald-500 bg-emerald-50" : "border-ash-light bg-white hover:border-gray-400"}`}>
                <span className="w-8 shrink-0 text-text-soft">·</span>
                <span className="min-w-0 flex-1 truncate">{decorLabel(item)}</span>
                {conflictByKey.has(item.clientKey) && <AlertTriangle size={13} className="shrink-0 text-red-600" aria-label="Clashes" />}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </PanelSection>
  );
};
