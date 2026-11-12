import { ArrowLeft, ArrowRight, Copy, Plug, Sparkles, Trash2 } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { ELECTRICAL_CATALOG, ELECTRICAL_GROUPS } from "../../catalog/electricalCatalog";
import type { EditorElectricalPoint, EditorRoom } from "../../editor/editorModel";
import { WALL_LABEL_ORDER } from "../../editor/editorModel";
import { addElectricalPoint, autoElectricalPoints, duplicateElectricalPoint, removeElectricalPoint, updateElectricalPoint } from "../../editor/lightingModel";
import type { PointChanges, PointResult } from "../../editor/lightingModel";
import type { StudioEditor } from "../../hooks/useStudioEditor";
import { formatLength } from "../../planReader/lengthParsing";
import { ELECTRICAL_POINT_TYPES } from "../../types/studioEnums";
import type { ElectricalPointType, WallLabel } from "../../types/studio.types";
import { notifyStudioError, notifyStudioSuccess } from "../../utils/studioNotifications";
import { FieldLabel, LengthField, PanelSection, SelectField, ToggleRow } from "./panelControls";

interface ElectricalSectionProps {
  editor: StudioEditor;
  room: EditorRoom;
  addToWall: WallLabel;
  onAddToWallChange: (wallLabel: WallLabel) => void;
  isOpen: boolean;
  onToggle: () => void;
}

const STEP = 50;

const SmallButton = ({ label, icon: Icon, onClick, isDanger = false }: { label: string; icon: LucideIcon; onClick: () => void; isDanger?: boolean }) => (
  <button type="button" onClick={onClick} title={label} aria-label={label} className={`inline-flex items-center justify-center rounded-lg border p-2 ${isDanger ? "border-red-200 text-action-danger hover:bg-red-50" : "border-ash-light text-text-main hover:bg-ash-lighter"}`}>
    <Icon size={15} aria-hidden="true" />
  </button>
);

/** Switchboards, sockets and appliance points on the walls: automatic set, adding, a count by type and the editor for the picked point. */
export const ElectricalSection = ({ editor, room, addToWall, onAddToWallChange, isOpen, onToggle }: ElectricalSectionProps) => {
  const selection = editor.selection;
  const selectedPoint = selection?.kind === "electricalPoint" ? room.electricalPoints.find((point) => point.clientKey === selection.clientKey) : undefined;
  const countsByType = ELECTRICAL_POINT_TYPES.map((pointType) => ({ pointType, count: room.electricalPoints.filter((point) => point.pointType === pointType).length })).filter((entry) => entry.count > 0);

  const applyPoint = (result: PointResult) => {
    if (!result.isApplied) {
      notifyStudioError(new Error(result.message), "Cannot place it there");
      return;
    }
    editor.updateRoom(room.clientKey, () => result.room);
    editor.setSelection({ kind: "electricalPoint", clientKey: result.clientKey });
  };
  const changePoint = (point: EditorElectricalPoint, changes: PointChanges) => applyPoint(updateElectricalPoint(room, point.clientKey, changes));

  const renderPointEditor = (point: EditorElectricalPoint) => {
    const entry = ELECTRICAL_CATALOG[point.pointType];
    return (
      <div className="space-y-2.5 rounded-lg border border-sky-300 bg-sky-50/60 p-2.5">
        <p className="text-sm font-bold text-text-strong">
          <span className="mr-1.5 rounded bg-blue-700 px-1.5 py-0.5 text-[11px] text-white">{entry.symbol}</span>
          {entry.displayName}
        </p>
        <p className="text-[11px] text-text-muted">{entry.description}</p>
        <div className="flex flex-wrap gap-1.5">
          <SmallButton label="Move left 50 mm" icon={ArrowLeft} onClick={() => changePoint(point, { positionAlongWall: point.positionAlongWall - STEP })} />
          <SmallButton label="Move right 50 mm" icon={ArrowRight} onClick={() => changePoint(point, { positionAlongWall: point.positionAlongWall + STEP })} />
          <SmallButton label="Duplicate" icon={Copy} onClick={() => applyPoint(duplicateElectricalPoint(room, point.clientKey))} />
          <SmallButton
            label="Delete"
            icon={Trash2}
            isDanger
            onClick={() => {
              editor.updateRoom(room.clientKey, (currentRoom) => removeElectricalPoint(currentRoom, point.clientKey));
              editor.setSelection(null);
            }}
          />
        </div>
        <SelectField<ElectricalPointType> label="Type" value={point.pointType} options={ELECTRICAL_POINT_TYPES.map((pointType) => ({ value: pointType, label: ELECTRICAL_CATALOG[pointType].displayName }))} onChange={(pointType) => changePoint(point, { pointType, heightFromFloor: ELECTRICAL_CATALOG[pointType].defaultHeight })} />
        <div className="grid grid-cols-2 gap-2">
          <SelectField<WallLabel> label="Wall" value={point.wallLabel} options={WALL_LABEL_ORDER.map((wallLabel) => ({ value: wallLabel, label: `Wall ${wallLabel}` }))} onChange={(wallLabel) => changePoint(point, { wallLabel })} />
          <LengthField label="Centre along wall" valueInMillimetres={point.positionAlongWall} displayUnit={editor.displayUnit} minimum={100} onCommit={(positionAlongWall) => changePoint(point, { positionAlongWall })} />
          <LengthField label="Height from floor" valueInMillimetres={point.heightFromFloor} displayUnit={editor.displayUnit} minimum={100} onCommit={(heightFromFloor) => changePoint(point, { heightFromFloor })} />
        </div>
        <ToggleRow label="Supply in the quote" hint="Priced per point" isOn={point.isIncludedInQuote} onChange={(isIncludedInQuote) => changePoint(point, { isIncludedInQuote })} />
      </div>
    );
  };

  return (
    <PanelSection sectionId="studio-section-electrical" title="Electrical points" subtitle={`${room.electricalPoints.length} points${countsByType.length ? ` · ${countsByType.slice(0, 3).map((entry) => `${entry.count}×${ELECTRICAL_CATALOG[entry.pointType].symbol}`).join(", ")}` : ""}`} icon={Plug} tint="electrical" isOpen={isOpen} onToggle={onToggle}>
      <button
        type="button"
        onClick={() => {
          const result = autoElectricalPoints(room);
          editor.updateRoom(room.clientKey, () => result.room);
          editor.setSelection(null);
          notifyStudioSuccess("Points added", `${result.added} points in ${room.name}${result.skipped.length ? `. No free spot for: ${result.skipped.join(", ")}` : ""}. Earlier points were replaced.`);
        }}
        className="inline-flex items-center gap-1 self-start rounded-lg bg-gradient-to-r from-sky-600 to-blue-700 px-2.5 py-1.5 text-xs font-semibold text-white shadow-sm hover:opacity-95"
      >
        <Sparkles size={13} aria-hidden="true" /> Add the usual points
      </button>
      <p className="text-[11px] text-text-muted">Switchboard by the door, bedside, TV, AC, kitchen counter, geyser and exhaust points, at usual Indian heights. Each one avoids doors, windows and wall units. Drag them on the ceiling plan in Lighting, or edit below.</p>

      {selectedPoint && renderPointEditor(selectedPoint)}

      <div>
        <FieldLabel>Add a point on wall</FieldLabel>
        <div className="mb-1.5 flex gap-1" role="radiogroup" aria-label="Wall for new points">
          {WALL_LABEL_ORDER.map((wallLabel) => (
            <button key={wallLabel} type="button" role="radio" aria-checked={addToWall === wallLabel} onClick={() => onAddToWallChange(wallLabel)} className={`rounded-md border px-2.5 py-1 text-xs font-semibold ${addToWall === wallLabel ? "border-blue-600 bg-blue-600 text-white" : "border-ash-light bg-white"}`}>
              {wallLabel}
            </button>
          ))}
        </div>
        {ELECTRICAL_GROUPS.map((group) => (
          <div key={group} className="mb-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wide text-text-soft">{group}</span>
            <div className="mt-0.5 flex flex-wrap gap-1">
              {ELECTRICAL_POINT_TYPES.filter((pointType) => ELECTRICAL_CATALOG[pointType].group === group).map((pointType) => (
                <button key={pointType} type="button" title={ELECTRICAL_CATALOG[pointType].description} onClick={() => applyPoint(addElectricalPoint(room, pointType, addToWall))} className="rounded-md border border-ash-light bg-white px-2 py-1 text-xs text-text-main hover:border-blue-500 hover:text-blue-800" aria-label={`Add ${ELECTRICAL_CATALOG[pointType].displayName.toLowerCase()} on wall ${addToWall}`}>
                  + {ELECTRICAL_CATALOG[pointType].displayName}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      {room.electricalPoints.length > 0 && (
        <div className="space-y-1.5">
          {WALL_LABEL_ORDER.map((wallLabel) => {
            const pointsOnWall = room.electricalPoints.filter((point) => point.wallLabel === wallLabel).sort((first, second) => first.positionAlongWall - second.positionAlongWall);
            if (pointsOnWall.length === 0) return null;
            return (
              <div key={wallLabel}>
                <span className="text-[10px] font-bold uppercase tracking-wide text-text-soft">Wall {wallLabel}</span>
                <ul className="mt-0.5 flex flex-col gap-1">
                  {pointsOnWall.map((point) => (
                    <li key={point.clientKey}>
                      <button type="button" onClick={() => editor.setSelection({ kind: "electricalPoint", clientKey: point.clientKey })} className={`flex w-full items-center gap-2 rounded-md border px-2 py-1 text-left text-xs ${selectedPoint?.clientKey === point.clientKey ? "border-blue-500 bg-blue-50" : "border-ash-light bg-white hover:border-gray-400"}`}>
                        <span className="w-9 shrink-0 rounded bg-blue-700 px-1 text-center text-[10px] font-bold text-white">{ELECTRICAL_CATALOG[point.pointType].symbol}</span>
                        <span className="min-w-0 flex-1 truncate">{ELECTRICAL_CATALOG[point.pointType].displayName}</span>
                        <span className="shrink-0 tabular-nums text-text-muted">↑{formatLength(point.heightFromFloor, editor.displayUnit)}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      )}
    </PanelSection>
  );
};
