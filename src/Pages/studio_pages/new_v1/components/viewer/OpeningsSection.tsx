import { useMemo } from "react";
import { DoorOpen, Plus, Trash2 } from "lucide-react";
import { findSharedOpenings } from "../../pricing/sharedOpenings";
import { FRAME_COLOURS, OPENING_PRODUCTS } from "../../catalog/finishCatalog";
import { addOpening, removeOpening, updateOpening, WALL_LABEL_ORDER, wallLength } from "../../editor/editorModel";
import type { EditorRoom, OpeningChanges } from "../../editor/editorModel";
import type { StudioEditor } from "../../hooks/useStudioEditor";
import { formatLength } from "../../planReader/lengthParsing";
import { OPENING_TYPES } from "../../types/studioEnums";
import type { OpeningType, WallLabel } from "../../types/studio.types";
import { OPENING_TYPE_LABELS } from "../../utils/studioFormatters";
import { ColourSwatches, FieldLabel, LengthField, PanelSection, SelectField, ToggleRow } from "./panelControls";

interface OpeningsSectionProps {
  editor: StudioEditor;
  room: EditorRoom;
  addToWall: WallLabel;
  isOpen: boolean;
  onToggle: () => void;
}

/** Doors and windows of the room: list, one editor for the picked opening, and add buttons. */
export const OpeningsSection = ({ editor, room, addToWall, isOpen, onToggle }: OpeningsSectionProps) => {
  const selectedKey = editor.selection?.kind === "opening" ? editor.selection.openingKey : null;
  const selected = room.openings.find((opening) => opening.clientKey === selectedKey) ?? null;
  const change = (changes: OpeningChanges) => {
    if (!selected) return;
    editor.updateRoom(room.clientKey, (currentRoom) => updateOpening(currentRoom, selected.clientKey, changes));
  };
  const add = (openingType: OpeningType) => {
    // Worked out from the room as shown, so the new opening's key is known straight away for selecting it.
    const { openingKey, room: roomWithOpening } = addOpening(room, openingType, addToWall);
    editor.updateRoom(room.clientKey, () => roomWithOpening);
    editor.setSelection({ kind: "opening", openingKey });
  };
  const isWindowLike = selected?.openingType === "window" || selected?.openingType === "ventilator";
  const allRooms = editor.draft?.rooms;
  const sharedOpenings = useMemo(() => findSharedOpenings(allRooms ?? []), [allRooms]);
  const pricedIn = selected ? sharedOpenings.get(selected.clientKey) : undefined;

  return (
    <PanelSection sectionId="studio-section-openings" title="Doors & windows" subtitle={`${room.openings.length} on this room`} icon={DoorOpen} tint="openings" isOpen={isOpen} onToggle={onToggle}>
      {room.openings.length > 0 ? (
        <ul className="flex flex-col gap-1" aria-label="Openings">
          {room.openings.map((opening) => (
            <li key={opening.clientKey}>
              <button
                type="button"
                onClick={() => editor.setSelection({ kind: "opening", openingKey: opening.clientKey })}
                className={`flex w-full items-center gap-2 rounded-lg border px-2 py-1.5 text-left text-xs ${opening.clientKey === selectedKey ? "border-rose-500 bg-rose-50" : "border-ash-light bg-white hover:border-gray-400"}`}
              >
                <span className="w-9 shrink-0 font-mono font-bold text-text-strong">{opening.code || "—"}</span>
                <span className="min-w-0 flex-1 truncate text-text-main">{OPENING_TYPE_LABELS[opening.openingType]} · wall {opening.wallLabel}</span>
                <span className="shrink-0 tabular-nums text-text-muted">{formatLength(opening.width, editor.displayUnit)} × {formatLength(opening.height, editor.displayUnit)}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-xs text-text-muted">No doors or windows yet.</p>
      )}

      {selected && (
        <div className="space-y-2.5 rounded-lg border border-rose-200 bg-rose-50/40 p-2.5">
          <div className="flex gap-2">
            <SelectField<OpeningType> label="Type" value={selected.openingType} options={OPENING_TYPES.map((openingType) => ({ value: openingType, label: OPENING_TYPE_LABELS[openingType] }))} onChange={(openingType) => change({ openingType })} />
            <SelectField<WallLabel> label="Wall" value={selected.wallLabel} options={WALL_LABEL_ORDER.map((wallLabel) => ({ value: wallLabel, label: `Wall ${wallLabel}` }))} onChange={(wallLabel) => change({ wallLabel })} />
          </div>
          <div className="flex gap-2">
            <LengthField label="From wall start" valueInMillimetres={selected.positionAlongWall} displayUnit={editor.displayUnit} allowZero onCommit={(positionAlongWall) => change({ positionAlongWall })} />
            <LengthField label="Width" valueInMillimetres={selected.width} displayUnit={editor.displayUnit} minimum={300} onCommit={(width) => change({ width })} />
          </div>
          <div className="flex gap-2">
            <LengthField label="Height" valueInMillimetres={selected.height} displayUnit={editor.displayUnit} minimum={300} onCommit={(height) => change({ height })} />
            <LengthField label="Sill height" valueInMillimetres={selected.sillHeight} displayUnit={editor.displayUnit} allowZero onCommit={(sillHeight) => change({ sillHeight })} />
          </div>
          <p className="text-[11px] text-text-muted">Wall {selected.wallLabel} is {formatLength(wallLength(room, selected.wallLabel), editor.displayUnit)} long. Sizes outside the wall are pulled back to fit.</p>
          <SelectField label="Product" value={selected.productType} options={OPENING_PRODUCTS[selected.openingType]} onChange={(productType) => change({ productType })} />
          <ColourSwatches label="Frame colour" options={FRAME_COLOURS} selectedColour={selected.frameColour} onSelect={(frameColour) => change({ frameColour })} />
          {isWindowLike && (
            <>
              <ToggleRow label="Mosquito mesh" isOn={selected.hasMosquitoMesh} onChange={(hasMosquitoMesh) => change({ hasMosquitoMesh })} />
              <ToggleRow label="Safety grill" isOn={selected.hasGrill} onChange={(hasGrill) => change({ hasGrill })} />
            </>
          )}
          {pricedIn ? (
            <p className="rounded-lg bg-sky-50 px-2.5 py-1.5 text-xs text-sky-900">Shared door: it is also on {pricedIn}&apos;s wall and is priced there (the room it opens into), so it is counted once.</p>
          ) : (
            <ToggleRow label="Add to quote" hint="Off when the builder supplies it" isOn={selected.isIncludedInQuote} onChange={(isIncludedInQuote) => change({ isIncludedInQuote })} />
          )}
          <button
            type="button"
            onClick={() => {
              editor.updateRoom(room.clientKey, (currentRoom) => removeOpening(currentRoom, selected.clientKey));
              editor.setSelection(null);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-semibold text-action-danger hover:bg-red-50"
          >
            <Trash2 size={14} aria-hidden="true" /> Remove {selected.code || OPENING_TYPE_LABELS[selected.openingType].toLowerCase()}
          </button>
        </div>
      )}

      <div>
        <FieldLabel>Add on wall {addToWall}</FieldLabel>
        <div className="flex flex-wrap gap-1.5">
          {OPENING_TYPES.map((openingType) => (
            <button key={openingType} type="button" onClick={() => add(openingType)} aria-label={`Add ${OPENING_TYPE_LABELS[openingType].toLowerCase()} on wall ${addToWall}`} className="inline-flex items-center gap-1 rounded-lg border border-ash-light bg-white px-2 py-1 text-xs font-semibold text-text-main hover:border-rose-400 hover:text-rose-700">
              <Plus size={12} aria-hidden="true" /> {OPENING_TYPE_LABELS[openingType]}
            </button>
          ))}
        </div>
        <p className="mt-1 text-[11px] text-text-muted">Pick a wall in the Walls section (or click a wall in 3D) to add there.</p>
      </div>
    </PanelSection>
  );
};
