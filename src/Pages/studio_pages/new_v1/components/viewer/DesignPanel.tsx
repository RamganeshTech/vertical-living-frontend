// Desingpanel.tsx
import { useEffect, useState } from "react";
import { Building2, FileUp, Home, Palette, Ruler } from "lucide-react";
import { ROOM_THEMES } from "../../catalog/roomThemes";
import { applyRoomTheme, renameRoom, resizeRoom, setWallHeight } from "../../editor/editorModel";
import type { EditorRoom } from "../../editor/editorModel";
import type { EditorSelection, StudioEditor } from "../../hooks/useStudioEditor";
import { formatLength, millimetresToSquareFeet } from "../../planReader/lengthParsing";
import type { StudioDocument } from "../../types/studioApi.types";
import { ROOM_KINDS, STUDIO_STATUSES } from "../../types/studioEnums";
import type { RoomKind, StudioStatus, WallLabel } from "../../types/studio.types";
import { ROOM_KIND_LABELS, STUDIO_STATUS_LABELS } from "../../utils/studioFormatters";
import { CeilingSection, FloorSection } from "./FloorCeilingSections";
import { ElectricalSection } from "./ElectricalSection";
import { FurnishingsSection } from "./FurnishingsSection";
import { LightingSection } from "./LightingSection";
import { OpeningsSection } from "./OpeningsSection";
import { FieldLabel, LengthField, PanelSection, SelectField, useOpenSections } from "./panelControls";
import { WallsSection } from "./WallsSection";
import { HubSection } from "./HubSection";

const sectionForSelection = (selection: EditorSelection): string | null => {
  if (!selection) return null;
  if (selection.kind === "wall") return "walls";
  if (selection.kind === "opening") return "openings";
  if (selection.kind === "furniture" || selection.kind === "decor") return "furniture";
  if (selection.kind === "light") return "lighting";
  if (selection.kind === "electricalPoint") return "electrical";
  return selection.kind;
};

interface RoomDesignProps {
  editor: StudioEditor;
  room: EditorRoom;
}

const RoomDesign = ({ editor, room }: RoomDesignProps) => {
  const { openSections, toggle, open } = useOpenSections(["room", "walls"]);
  const [wallTarget, setWallTarget] = useState<WallLabel | "all">("all");
  const [seenSelection, setSeenSelection] = useState<EditorSelection>(null);

  // A pick in 3D picks the matching wall here too (adjusted during render, not in an effect).
  if (editor.selection !== seenSelection) {
    setSeenSelection(editor.selection);
    if (editor.selection?.kind === "wall") setWallTarget(editor.selection.wallLabel);
    if (editor.selection?.kind === "electricalPoint") {
      const pickedKey = editor.selection.clientKey;
      const pickedPoint = room.electricalPoints.find((point) => point.clientKey === pickedKey);
      if (pickedPoint) setWallTarget(pickedPoint.wallLabel);
    }
  }

  const selectedSection = sectionForSelection(editor.selection);
  useEffect(() => {
    if (!selectedSection) return;
    open(selectedSection);
    window.setTimeout(() => document.getElementById(`studio-section-${selectedSection}`)?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 30);
  }, [editor.selection, selectedSection, open]);

  const selectedOpening = editor.selection?.kind === "opening" ? room.openings.find((opening) => opening.clientKey === (editor.selection?.kind === "opening" ? editor.selection.openingKey : "")) : undefined;
  const addToWall: WallLabel = wallTarget !== "all" ? wallTarget : selectedOpening?.wallLabel ?? "A";

  return (
    <div className="space-y-2.5">
      <PanelSection sectionId="studio-section-room" title={room.name} subtitle={`${ROOM_KIND_LABELS[room.roomKind]} · ${formatLength(room.width, editor.displayUnit)} × ${formatLength(room.depth, editor.displayUnit)} · ${millimetresToSquareFeet(room.width, room.depth)} sqft`} icon={Home} tint="room" isOpen={openSections.has("room")} onToggle={() => toggle("room")}>
        <label className="block">
          <FieldLabel>Room name</FieldLabel>
          <input
            key={room.name}
            defaultValue={room.name}
            onBlur={(focusEvent) => {
              const newName = focusEvent.currentTarget.value;
              if (newName.trim() && newName.trim() !== room.name) editor.updateRoom(room.clientKey, (currentRoom) => renameRoom(currentRoom, newName));
              else focusEvent.currentTarget.value = room.name;
            }}
            className="w-full rounded-lg border border-gray-300 px-2.5 py-1.5 text-sm text-text-main outline-none focus:ring-2 focus:ring-action-primary"
            aria-label="Room name"
          />
        </label>
        <SelectField<RoomKind> label="Room type" value={room.roomKind} options={ROOM_KINDS.map((roomKind) => ({ value: roomKind, label: ROOM_KIND_LABELS[roomKind] }))} onChange={(roomKind) => editor.updateRoom(room.clientKey, (currentRoom) => ({ ...currentRoom, roomKind }))} />
        <div className="flex items-end gap-2">
          <LengthField label="Width (walls A, C)" valueInMillimetres={room.width} displayUnit={editor.displayUnit} minimum={900} onCommit={(width) => editor.updateRoom(room.clientKey, (currentRoom) => resizeRoom(currentRoom, width, currentRoom.depth))} />
          <span className="pb-2 font-bold text-text-soft" aria-hidden="true">×</span>
          <LengthField label="Depth (walls B, D)" valueInMillimetres={room.depth} displayUnit={editor.displayUnit} minimum={900} onCommit={(depth) => editor.updateRoom(room.clientKey, (currentRoom) => resizeRoom(currentRoom, currentRoom.width, depth))} />
        </div>
        <LengthField label="Wall and ceiling height" valueInMillimetres={room.wallHeight} displayUnit={editor.displayUnit} minimum={2100} onCommit={(wallHeight) => editor.updateRoom(room.clientKey, (currentRoom) => setWallHeight(currentRoom, wallHeight))} />
        <button
          type="button"
          onClick={() => editor.updateRoom(room.clientKey, (currentRoom) => applyRoomTheme(currentRoom, ROOM_THEMES[currentRoom.roomKind]))}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-fuchsia-600 to-orange-500 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:opacity-95"
          title="Walls, floor and ceiling in the starting look for this room type"
        >
          <Palette size={16} aria-hidden="true" /> Apply the {ROOM_KIND_LABELS[room.roomKind].toLowerCase()} colour theme
        </button>
      </PanelSection>
      <WallsSection editor={editor} room={room} wallTarget={wallTarget} onWallTargetChange={setWallTarget} isOpen={openSections.has("walls")} onToggle={() => toggle("walls")} />
      <FloorSection editor={editor} room={room} isOpen={openSections.has("floor")} onToggle={() => toggle("floor")} />
      <CeilingSection editor={editor} room={room} isOpen={openSections.has("ceiling")} onToggle={() => toggle("ceiling")} />
      <OpeningsSection editor={editor} room={room} addToWall={addToWall} isOpen={openSections.has("openings")} onToggle={() => toggle("openings")} />
      <FurnishingsSection editor={editor} room={room} organizationId={editor.organizationId} addToWall={addToWall} isOpen={openSections.has("furniture")} onToggle={() => toggle("furniture")} />
      <LightingSection editor={editor} room={room} addToWall={addToWall} isOpen={openSections.has("lighting")} onToggle={() => toggle("lighting")} />
      <ElectricalSection editor={editor} room={room} addToWall={addToWall} onAddToWallChange={setWallTarget} isOpen={openSections.has("electrical")} onToggle={() => toggle("electrical")} />
    </div>
  );
};

interface FloorOverviewProps {
  editor: StudioEditor;
  studio: StudioDocument;
  onImportFloorPlan: () => void;
}

const FloorOverview = ({ editor, studio, onImportFloorPlan }: FloorOverviewProps) => {
  const { openSections, toggle } = useOpenSections(["studio", "rooms"]);
  const draft = editor.draft;
  if (!draft) return null;
  const totalArea = draft.rooms.reduce((total, room) => total + millimetresToSquareFeet(room.width, room.depth), 0);
  return (
    <div className="space-y-2.5">
      <PanelSection sectionId="studio-section-studio" title={studio.quoteNo} subtitle={draft.quoteName} icon={Building2} tint="studio" isOpen={openSections.has("studio")} onToggle={() => toggle("studio")}>
        <SelectField<StudioStatus> label="Status" value={draft.status} options={STUDIO_STATUSES.map((status) => ({ value: status, label: STUDIO_STATUS_LABELS[status] }))} onChange={editor.setStatus} />
        <div>
          <FieldLabel>Floor plan</FieldLabel>
          {studio.floorPlan ? (
            <a href={studio.floorPlan.url} target="_blank" rel="noreferrer" className="block truncate text-sm font-semibold text-action-primary hover:underline">
              {studio.floorPlan.originalName || "View the uploaded plan"}
            </a>
          ) : (
            <p className="text-sm text-text-muted">Not uploaded yet</p>
          )}
        </div>
        <button
          type="button"
          onClick={onImportFloorPlan}
          disabled={editor.isDirty}
          title={editor.isDirty ? "Save your changes first" : undefined}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-ash-light px-3 py-2 text-sm font-semibold text-text-main hover:bg-ash-lighter disabled:opacity-50"
        >
          <FileUp size={16} aria-hidden="true" /> {studio.floorPlan ? "Re-import floor plan" : "Import floor plan"}
        </button>
      </PanelSection>
      <PanelSection sectionId="studio-section-rooms" title="Rooms" subtitle={`${draft.rooms.length} rooms · ${totalArea.toFixed(1)} sqft carpet area`} icon={Ruler} tint="room" isOpen={openSections.has("rooms")} onToggle={() => toggle("rooms")}>
        <ul className="flex flex-col gap-1">
          {draft.rooms.map((room) => (
            <li key={room.clientKey}>
              <button type="button" onClick={() => editor.focusRoom(room.clientKey)} className="flex w-full items-center justify-between gap-2 rounded-lg border border-ash-light bg-white px-2.5 py-2 text-left text-sm hover:border-blue-400 hover:bg-blue-50">
                <span className="min-w-0">
                  <span className="block truncate font-semibold text-text-strong">{room.name}</span>
                  <span className="block text-[11px] text-text-muted">{ROOM_KIND_LABELS[room.roomKind]}</span>
                </span>
                <span className="shrink-0 text-right text-xs tabular-nums text-text-muted">
                  {formatLength(room.width, editor.displayUnit)} × {formatLength(room.depth, editor.displayUnit)}
                  <span className="block">{millimetresToSquareFeet(room.width, room.depth)} sqft</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
        <p className="text-[11px] text-text-muted">Click a room here, on its chip or in 3D to open it and change its walls, floor, ceiling, doors and windows.</p>
      </PanelSection>
      <HubSection editor={editor} organizationId={editor.organizationId} isOpen={openSections.has("hub")} onToggle={() => toggle("hub")} />
    </div>
  );
};

interface DesignPanelProps {
  editor: StudioEditor;
  studio: StudioDocument;
  onImportFloorPlan: () => void;
}

export const DesignPanel = ({ editor, studio, onImportFloorPlan }: DesignPanelProps) =>
  editor.focusedRoom ? <RoomDesign key={editor.focusedRoom.clientKey} editor={editor} room={editor.focusedRoom} /> : <FloorOverview editor={editor} studio={studio} onImportFloorPlan={onImportFloorPlan} />;
