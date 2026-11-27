import { useState } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Copy, Lightbulb, Moon, Power, Sparkles, Sun, SunDim, Trash2 } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { COLOUR_TEMPERATURE_LABELS, colourOfTemperature, LIGHT_CATALOG, LIGHT_GROUPS, lumensOfLight, MAINTENANCE_FACTOR, TARGET_LUX_BY_ROOM_KIND, UTILISATION_FACTOR } from "../../catalog/lightingCatalog";
import type { EditorLight, EditorRoom } from "../../editor/editorModel";
import { addLight, autoLightRoom, averageLuxOfRoom, duplicateLight, moveLight, nudgeLight, removeLight, switchAllLights, updateElectricalPoint, updateLight } from "../../editor/lightingModel";
import type { AutoLightingWorking } from "../../editor/lightingModel";
import type { StudioEditor } from "../../hooks/useStudioEditor";
import { formatLength } from "../../planReader/lengthParsing";
import { COLOUR_TEMPERATURES_KELVIN, LIGHT_TYPES } from "../../types/studioEnums";
import type { ColourTemperatureKelvin, LightingMode, LightType, WallLabel } from "../../types/studio.types";
import { notifyStudioError } from "../../utils/studioNotifications";
import { CeilingPlan } from "./CeilingPlan";
import { FieldLabel, LengthField, PanelSection, SelectField, ToggleRow } from "./panelControls";

const MODES: { mode: LightingMode; label: string; icon: LucideIcon }[] = [
  { mode: "day", label: "Day", icon: Sun },
  { mode: "lightsOn", label: "Evening", icon: SunDim },
  { mode: "night", label: "Night", icon: Moon },
];

const STEP = 50;
const formatNumber = (value: number, digits = 0) => value.toLocaleString("en-IN", { maximumFractionDigits: digits, minimumFractionDigits: digits });

interface LightingSectionProps {
  editor: StudioEditor;
  room: EditorRoom;
  addToWall: WallLabel;
  isOpen: boolean;
  onToggle: () => void;
}

const SmallButton = ({ label, icon: Icon, onClick, isDanger = false }: { label: string; icon: LucideIcon; onClick: () => void; isDanger?: boolean }) => (
  <button type="button" onClick={onClick} title={label} aria-label={label} className={`inline-flex items-center justify-center rounded-lg border p-2 ${isDanger ? "border-red-200 text-action-danger hover:bg-red-50" : "border-ash-light text-text-main hover:bg-ash-lighter"}`}>
    <Icon size={15} aria-hidden="true" />
  </button>
);

/** The working of the automatic plan, line by line, so the designer can check it. */
const WorkingCard = ({ working, onClose }: { working: AutoLightingWorking; onClose: () => void }) => (
  <div className="rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-950">
    <div className="mb-1 flex items-center justify-between">
      <span className="font-bold">How the lights were worked out</span>
      <button type="button" onClick={onClose} className="text-[11px] font-semibold underline">Hide</button>
    </div>
    <ol className="list-decimal space-y-0.5 pl-4 tabular-nums">
      <li>Floor area = {formatNumber(working.floorAreaSquareMetres, 2)} m² ({formatNumber(working.floorAreaSquareFeet, 1)} sqft)</li>
      <li>Target = {working.targetLux} lux for this room type</li>
      <li>
        Lumens needed = {working.targetLux} × {formatNumber(working.floorAreaSquareMetres, 2)} ÷ ({UTILISATION_FACTOR} × {MAINTENANCE_FACTOR}) = <b>{formatNumber(working.lumensNeeded)} lm</b>
      </li>
      {working.fanLumens > 0 && <li>Fan light kit gives {formatNumber(working.fanLumens)} lm, leaving {formatNumber(Math.max(0, working.lumensNeeded - working.fanLumens))} lm</li>}
      <li>
        One {working.fittingName} {working.fittingWattage} W = {working.fittingWattage} W × {LIGHT_CATALOG[working.fittingType].lumensPerWatt} lm/W = {formatNumber(working.lumensPerFitting)} lm
      </li>
      {working.gridFittingCount > 0 && (
        <li>
          Grid {working.gridColumns} × {working.gridRows}, about {formatNumber(working.spacingAcross)} × {formatNumber(working.spacingDown)} mm apart = <b>{working.gridFittingCount} fittings</b>
        </li>
      )}
      <li>
        Achieved ≈ ({working.gridFittingCount} × {formatNumber(working.lumensPerFitting)}{working.fanLumens > 0 ? ` + ${formatNumber(working.fanLumens)}` : ""}) × {UTILISATION_FACTOR} × {MAINTENANCE_FACTOR} ÷ {formatNumber(working.floorAreaSquareMetres, 2)} = <b>{formatNumber(working.achievedLux)} lux</b>
      </li>
    </ol>
    {working.extras.length > 0 && <p className="mt-1">Also added: {working.extras.join("; ")}.</p>}
    <p className="mt-1 text-[11px] text-amber-800">An average by the lumen method, a rule of thumb. A lighting designer's point-by-point calculation can differ.</p>
  </div>
);

/** Lights of the room: lighting mode, the automatic plan with its working, the ceiling plan, adding and editing fittings. */
export const LightingSection = ({ editor, room, addToWall, isOpen, onToggle }: LightingSectionProps) => {
  const [working, setWorking] = useState<AutoLightingWorking | null>(null);
  const selection = editor.selection;
  const selectedLight = selection?.kind === "light" ? room.lights.find((light) => light.clientKey === selection.clientKey) : undefined;
  const totalWattage = room.lights.reduce((total, light) => total + (light.lightType === "coveLedStrip" ? light.wattage * light.lengthInRunningFeet * 0.3048 : light.wattage), 0);
  const averageLux = averageLuxOfRoom(room);
  const targetLux = TARGET_LUX_BY_ROOM_KIND[room.roomKind];
  const change = (changeRoom: (currentRoom: EditorRoom) => EditorRoom) => editor.updateRoom(room.clientKey, changeRoom);

  const renderLightEditor = (light: EditorLight) => {
    const entry = LIGHT_CATALOG[light.lightType];
    const isOnWall = light.placement.placementType === "wall";
    const lumens = lumensOfLight(light);
    return (
      <div className="space-y-2.5 rounded-lg border border-amber-300 bg-amber-50/50 p-2.5">
        <div className="flex items-center gap-2">
          <span className="h-4 w-4 shrink-0 rounded-full border border-black/10" style={{ backgroundColor: light.isSwitchedOn ? colourOfTemperature(light.colourTemperature) : "#FFFFFF" }} />
          <p className="text-sm font-bold text-text-strong">{entry.displayName}</p>
        </div>
        <p className="text-[11px] tabular-nums text-text-muted">
          {light.lightType === "coveLedStrip"
            ? `${light.wattage} W/m × ${formatNumber(light.lengthInRunningFeet * 0.3048, 2)} m × ${entry.lumensPerWatt} lm/W × ${light.brightnessPercentage}% = ${formatNumber(lumens)} lm`
            : `${light.wattage} W × ${entry.lumensPerWatt} lm/W × ${light.brightnessPercentage}% = ${formatNumber(lumens)} lm`}
        </p>
        <div className="flex flex-wrap gap-1.5">
          <SmallButton label={isOnWall ? "Move left 50 mm" : "Move left (towards wall B) 50 mm"} icon={ArrowLeft} onClick={() => change((currentRoom) => nudgeLight(currentRoom, light.clientKey, -STEP, 0))} />
          <SmallButton label={isOnWall ? "Move right 50 mm" : "Move right (towards wall D) 50 mm"} icon={ArrowRight} onClick={() => change((currentRoom) => nudgeLight(currentRoom, light.clientKey, STEP, 0))} />
          {!isOnWall && <SmallButton label="Move up the plan (towards wall A) 50 mm" icon={ArrowUp} onClick={() => change((currentRoom) => nudgeLight(currentRoom, light.clientKey, 0, -STEP))} />}
          {!isOnWall && <SmallButton label="Move down the plan (towards wall C) 50 mm" icon={ArrowDown} onClick={() => change((currentRoom) => nudgeLight(currentRoom, light.clientKey, 0, STEP))} />}
          <SmallButton
            label="Duplicate"
            icon={Copy}
            onClick={() => {
              const result = duplicateLight(room, light.clientKey);
              if (!result) return;
              change(() => result.room);
              editor.setSelection({ kind: "light", clientKey: result.clientKey });
            }}
          />
          <SmallButton
            label="Delete"
            icon={Trash2}
            isDanger
            onClick={() => {
              change((currentRoom) => removeLight(currentRoom, light.clientKey));
              editor.setSelection(null);
            }}
          />
        </div>
        <SelectField<LightType> label="Fitting" value={light.lightType} options={LIGHT_TYPES.map((lightType) => ({ value: lightType, label: LIGHT_CATALOG[lightType].displayName }))} onChange={(lightType) => change((currentRoom) => updateLight(currentRoom, light.clientKey, { lightType }))} />
        <div>
          <FieldLabel>{light.lightType === "coveLedStrip" ? "Watts per metre" : "Watts"}</FieldLabel>
          <div className="flex flex-wrap gap-1">
            {entry.wattageOptions.map((wattage) => (
              <button key={wattage} type="button" onClick={() => change((currentRoom) => updateLight(currentRoom, light.clientKey, { wattage }))} className={`rounded-md border px-2 py-1 text-xs font-semibold tabular-nums ${light.wattage === wattage ? "border-amber-500 bg-amber-100 text-amber-900" : "border-ash-light bg-white"}`} aria-pressed={light.wattage === wattage}>
                {wattage} W
              </button>
            ))}
          </div>
        </div>
        <div>
          <FieldLabel>Colour</FieldLabel>
          <div className="grid grid-cols-3 gap-1">
            {COLOUR_TEMPERATURES_KELVIN.map((kelvin: ColourTemperatureKelvin) => (
              <button key={kelvin} type="button" onClick={() => change((currentRoom) => updateLight(currentRoom, light.clientKey, { colourTemperature: kelvin }))} className={`flex items-center gap-1 rounded-md border px-1.5 py-1 text-[11px] leading-tight ${light.colourTemperature === kelvin ? "border-amber-500 bg-amber-100 font-semibold" : "border-ash-light bg-white"}`} aria-pressed={light.colourTemperature === kelvin} title={COLOUR_TEMPERATURE_LABELS[kelvin]}>
                <span className="h-3 w-3 shrink-0 rounded-full border border-black/10" style={{ backgroundColor: colourOfTemperature(kelvin) }} />
                {COLOUR_TEMPERATURE_LABELS[kelvin].replace(/ \d+ K$/, "")}
              </button>
            ))}
          </div>
        </div>
        <label className="block">
          <FieldLabel>Brightness {light.brightnessPercentage}%</FieldLabel>
          <input type="range" min={10} max={100} step={5} value={light.brightnessPercentage} onChange={(changeEvent) => change((currentRoom) => updateLight(currentRoom, light.clientKey, { brightnessPercentage: Number(changeEvent.target.value) }))} className="w-full accent-amber-500" aria-label="Brightness" />
        </label>
        {entry.beamAngleOptions.length > 1 && (
          <div>
            <FieldLabel>Beam</FieldLabel>
            <div className="flex gap-1">
              {entry.beamAngleOptions.map((beamAngleDegrees) => (
                <button key={beamAngleDegrees} type="button" onClick={() => change((currentRoom) => updateLight(currentRoom, light.clientKey, { beamAngleDegrees }))} className={`rounded-md border px-2 py-1 text-xs font-semibold ${light.beamAngleDegrees === beamAngleDegrees ? "border-amber-500 bg-amber-100" : "border-ash-light bg-white"}`} aria-pressed={light.beamAngleDegrees === beamAngleDegrees}>
                  {beamAngleDegrees}°
                </button>
              ))}
            </div>
          </div>
        )}
        <div className="grid grid-cols-2 gap-2">
          {(light.lightType === "pendant" || light.lightType === "chandelier" || light.lightType === "ceilingFanWithLight") && <LengthField label="Drop from ceiling" valueInMillimetres={light.height} displayUnit={editor.displayUnit} minimum={150} onCommit={(height) => change((currentRoom) => updateLight(currentRoom, light.clientKey, { height: Math.min(height, currentRoom.wallHeight - 1800) }))} />}
          {(entry.mountType === "wall" || entry.mountType === "cove" || light.lightType === "tableLamp") && <LengthField label={light.lightType === "tableLamp" ? "Table height" : "Height from floor"} valueInMillimetres={light.height || entry.defaultHeight} displayUnit={editor.displayUnit} minimum={100} onCommit={(height) => change((currentRoom) => updateLight(currentRoom, light.clientKey, { height: Math.min(height, currentRoom.wallHeight - 100) }))} />}
          {light.lightType === "floorLamp" && <LengthField label="Lamp height" valueInMillimetres={light.height || entry.defaultHeight} displayUnit={editor.displayUnit} minimum={900} onCommit={(height) => change((currentRoom) => updateLight(currentRoom, light.clientKey, { height: Math.min(height, 2000) }))} />}
          {entry.hasLength && (
            <label className="block min-w-0">
              <FieldLabel>Length (ft)</FieldLabel>
              <input type="number" min={1} max={60} step={0.5} defaultValue={light.lengthInRunningFeet} key={light.lengthInRunningFeet} onBlur={(focusEvent) => { const lengthInRunningFeet = Number(focusEvent.currentTarget.value); if (lengthInRunningFeet > 0 && lengthInRunningFeet <= 60) change((currentRoom) => updateLight(currentRoom, light.clientKey, { lengthInRunningFeet })); }} className="w-full rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-sm tabular-nums" aria-label="Length in running feet" />
            </label>
          )}
          {!isOnWall && <LengthField label="From wall B" valueInMillimetres={light.placement.positionX} displayUnit={editor.displayUnit} minimum={150} onCommit={(positionX) => change((currentRoom) => moveLight(currentRoom, light.clientKey, { ...light.placement, positionX }))} />}
          {!isOnWall && <LengthField label="From wall A" valueInMillimetres={light.placement.positionZ} displayUnit={editor.displayUnit} minimum={150} onCommit={(positionZ) => change((currentRoom) => moveLight(currentRoom, light.clientKey, { ...light.placement, positionZ }))} />}
          {isOnWall && light.placement.wallLabel && <LengthField label={`Centre along wall ${light.placement.wallLabel}`} valueInMillimetres={light.placement.positionAlongWall} displayUnit={editor.displayUnit} minimum={100} onCommit={(positionAlongWall) => change((currentRoom) => moveLight(currentRoom, light.clientKey, { ...light.placement, positionAlongWall }))} />}
        </div>
        {isOnWall && (
          <SelectField<WallLabel> label="Wall" value={light.placement.wallLabel ?? "A"} options={(["A", "B", "C", "D"] as WallLabel[]).map((wallLabel) => ({ value: wallLabel, label: `Wall ${wallLabel}` }))} onChange={(wallLabel) => change((currentRoom) => moveLight(currentRoom, light.clientKey, { ...light.placement, wallLabel }))} />
        )}
        <ToggleRow label="Switched on" isOn={light.isSwitchedOn} onChange={(isSwitchedOn) => change((currentRoom) => updateLight(currentRoom, light.clientKey, { isSwitchedOn }))} />
        <ToggleRow label="Supply in the quote" hint="Priced per fitting, plus its wiring" isOn={light.isIncludedInQuote} onChange={(isIncludedInQuote) => change((currentRoom) => updateLight(currentRoom, light.clientKey, { isIncludedInQuote }))} />
      </div>
    );
  };

  return (
    <PanelSection sectionId="studio-section-lighting" title="Lighting" subtitle={`${room.lights.length} fittings · ${formatNumber(totalWattage)} W · ≈${formatNumber(averageLux)} of ${targetLux} lux`} icon={Lightbulb} tint="lighting" isOpen={isOpen} onToggle={onToggle}>
      <div>
        <FieldLabel>See the room</FieldLabel>
        <div className="grid grid-cols-3 gap-1" role="radiogroup" aria-label="Lighting mode">
          {MODES.map(({ mode, label, icon: Icon }) => (
            <button key={mode} type="button" role="radio" aria-checked={room.lightingMode === mode} onClick={() => change((currentRoom) => ({ ...currentRoom, lightingMode: mode }))} className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-2 py-1.5 text-xs font-semibold ${room.lightingMode === mode ? (mode === "night" ? "border-indigo-700 bg-indigo-900 text-white" : "border-amber-500 bg-amber-100 text-amber-900") : "border-ash-light bg-white text-text-main"}`}>
              <Icon size={14} aria-hidden="true" /> {label}
            </button>
          ))}
        </div>
        {room.lightingMode === "day" && room.lights.length > 0 && <p className="mt-1 text-[11px] text-text-muted">Pick Evening or Night to see the fittings light the room.</p>}
      </div>

      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => {
            const result = autoLightRoom(room);
            change(() => ({ ...result.room, lightingMode: room.lightingMode === "day" ? "lightsOn" : room.lightingMode }));
            setWorking(result.working);
            editor.setSelection(null);
          }}
          className="inline-flex items-center gap-1 rounded-lg bg-gradient-to-r from-amber-500 to-orange-600 px-2.5 py-1.5 text-xs font-semibold text-white shadow-sm hover:opacity-95"
        >
          <Sparkles size={13} aria-hidden="true" /> Light this room
        </button>
        <button type="button" onClick={() => change((currentRoom) => switchAllLights(currentRoom, !currentRoom.lights.every((light) => light.isSwitchedOn)))} className="inline-flex items-center gap-1 rounded-lg border border-ash-light bg-white px-2.5 py-1.5 text-xs font-semibold text-text-main hover:bg-ash-lighter" disabled={room.lights.length === 0}
          //////////////////CHANGES STARTED //////////////////////////
          title={(room.lights.length === 0) ? "This room has no lights yet" : undefined}
          /////////////////////////CHGNES ENDED/////////////////////////
          >
          <Power size={13} aria-hidden="true" /> {room.lights.every((light) => light.isSwitchedOn) ? "All off" : "All on"}
        </button>
      </div>
      {working && <WorkingCard working={working} onClose={() => setWorking(null)} />}

      <CeilingPlan
        room={room}
        selectedKey={selection && "clientKey" in selection ? selection.clientKey : null}
        showsLights
        showsPoints
        onSelectLight={(clientKey) => editor.setSelection({ kind: "light", clientKey })}
        onSelectPoint={(clientKey) => editor.setSelection({ kind: "electricalPoint", clientKey })}
        onMoveLight={(clientKey, placement) => change((currentRoom) => moveLight(currentRoom, clientKey, placement))}
        onMovePoint={(clientKey, positionAlongWall) => {
          const result = updateElectricalPoint(room, clientKey, { positionAlongWall });
          if (result.isApplied) change(() => result.room);
          else notifyStudioError(new Error(result.message), "Cannot place it there");
        }}
      />
      <p className="text-[11px] text-text-muted">Ceiling plan, drawn the same way round as the floor plan. Drag a light or a blue point to move it; furniture shows faintly underneath.</p>

      {selectedLight && renderLightEditor(selectedLight)}

      <div>
        <FieldLabel>Add a light (wall {addToWall} for wall fittings)</FieldLabel>
        {LIGHT_GROUPS.map((group) => (
          <div key={group} className="mb-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wide text-text-soft">{group}</span>
            <div className="mt-0.5 flex flex-wrap gap-1">
              {LIGHT_TYPES.filter((lightType) => LIGHT_CATALOG[lightType].group === group).map((lightType) => (
                <button
                  key={lightType}
                  type="button"
                  title={LIGHT_CATALOG[lightType].description}
                  onClick={() => {
                    const result = addLight(room, lightType, addToWall);
                    change(() => ({ ...result.room, lightingMode: room.lightingMode === "day" ? "lightsOn" : room.lightingMode }));
                    editor.setSelection({ kind: "light", clientKey: result.clientKey });
                  }}
                  className="rounded-md border border-ash-light bg-white px-2 py-1 text-xs text-text-main hover:border-amber-500 hover:text-amber-800"
                  aria-label={`Add ${LIGHT_CATALOG[lightType].displayName.toLowerCase()}`}
                >
                  + {LIGHT_CATALOG[lightType].displayName}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      {room.lights.length > 0 && (
        <ul className="flex flex-col gap-1">
          {room.lights.map((light) => {
            const isSelected = selectedLight?.clientKey === light.clientKey;
            const where = light.placement.placementType === "wall" ? `wall ${light.placement.wallLabel ?? ""}` : `${formatLength(light.placement.positionX, editor.displayUnit)}, ${formatLength(light.placement.positionZ, editor.displayUnit)}`;
            return (
              <li key={light.clientKey}>
                <button type="button" onClick={() => editor.setSelection({ kind: "light", clientKey: light.clientKey })} className={`flex w-full items-center gap-2 rounded-md border px-2 py-1 text-left text-xs ${isSelected ? "border-amber-500 bg-amber-50" : "border-ash-light bg-white hover:border-gray-400"}`}>
                  <span className="h-3 w-3 shrink-0 rounded-full border border-black/10" style={{ backgroundColor: light.isSwitchedOn ? colourOfTemperature(light.colourTemperature) : "#FFFFFF" }} />
                  <span className="min-w-0 flex-1 truncate">{LIGHT_CATALOG[light.lightType].displayName}</span>
                  <span className="shrink-0 tabular-nums text-text-muted">{light.wattage} W</span>
                  <span className="hidden shrink-0 tabular-nums text-text-soft sm:inline">{where}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <div className="flex items-end gap-2 border-t border-ash-light pt-2">
        <SelectField
          label="Shadows from (all rooms)"
          value={String(editor.shadowCastingLightLimit)}
          options={["0", "1", "2", "3", "4", "6", "8"].map((count) => ({ value: count, label: count === "0" ? "No fittings (fastest)" : `${count} brightest fitting${count === "1" ? "" : "s"}` }))}
          onChange={(count) => editor.setShadowCastingLightLimit(Number(count))}
        />
        <button type="button" onClick={() => editor.setDefaultLightingMode(room.lightingMode)} className="shrink-0 rounded-lg border border-ash-light bg-white px-2 py-1.5 text-[11px] font-semibold text-text-main hover:bg-ash-lighter" title="Use this room's lighting mode in every room">
          Same mode in all rooms
        </button>
      </div>
    </PanelSection>
  );
};
