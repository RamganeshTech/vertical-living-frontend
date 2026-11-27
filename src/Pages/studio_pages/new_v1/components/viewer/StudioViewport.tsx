import { useEffect, useMemo, useRef, useState } from "react";
// import { Box, Camera, Eye, FileUp, Loader2, Map as MapIcon, Maximize2, RotateCw } from "lucide-react";
import { Box, Camera, Eye, EyeOff, FileUp, Loader2, Map as MapIcon, Maximize2, RotateCw, Tag } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { listRoomConflicts } from "../../editor/furnitureLayout";
import type { FurnishingReference } from "../../editor/furnitureLayout";
import { placeFurnishing } from "../../editor/furnitureModel";
import type { EditorRoom } from "../../editor/editorModel";
import type { EditorSelection, ViewMode } from "../../hooks/useStudioEditor";
import type { ObjectPlacement } from "../../types/studio.types";
import type { PickTarget } from "../../scene/roomBuilder";
import { StudioScene } from "../../scene/studioScene";
import { notifyStudioError, notifyStudioSuccess } from "../../utils/studioNotifications";
import { Sparkles } from "lucide-react";
// Realistic mode: a separate, view-only renderer shown over this canvas. The modes above are not changed.
import { RealisticViewport } from "./RealisticViewport";

const VIEW_MODES: { mode: ViewMode; label: string; icon: LucideIcon; hint: string }[] = [
  { mode: "orbit", label: "3D", icon: Box, hint: "Turn around the room: drag to rotate, scroll to zoom, right-drag to move" },
  { mode: "plan", label: "Plan", icon: MapIcon, hint: "Top view of the floor" },
  { mode: "eyeLevel", label: "Eye level", icon: Eye, hint: "Stand in the room at 1.45 m: drag to look around, scroll or pinch to zoom" },
  { mode: "panorama", label: "360°", icon: RotateCw, hint: "Stand in the room while the view turns slowly; drag to look around" },
];

/** What the viewport needs: the studio editor satisfies it, and so does the read-only share viewer. */
export interface StudioViewportController {
  draft: { rooms: EditorRoom[]; quoteName: string } | null;
  focusedRoomKey: string | null;
  focusedRoom: EditorRoom | null;
  viewMode: ViewMode;
  selection: EditorSelection;
  shadowCastingLightLimit: number;
  setSelection: (selection: EditorSelection) => void;
  focusRoom: (roomKey: string | null) => void;
  changeViewMode: (mode: ViewMode) => void;
  updateRoom: (roomKey: string, changeRoom: (room: EditorRoom) => EditorRoom) => void;
}

interface StudioViewportProps {
  editor: StudioViewportController;
  onImportFloorPlan?: () => void;
  /** The client's share viewer: look around only, nothing can be picked or moved. */
  isReadOnly?: boolean;
}

/** The 3D canvas. The Three.js scene lives in a ref, outside React renders, and is disposed on unmount. */
export const StudioViewport = ({ editor, onImportFloorPlan, isReadOnly = false }: StudioViewportProps) => {
  const containerReference = useRef<HTMLDivElement | null>(null);
  const sceneReference = useRef<StudioScene | null>(null);
  const pickHandlerReference = useRef<(pickTarget: PickTarget | null) => void>(() => undefined);
  const moveHandlerReference = useRef<(roomKey: string, reference: FurnishingReference, placement: ObjectPlacement) => void>(() => undefined);
  const [hasWebGlFailed, setHasWebGlFailed] = useState(false);
  const [isCapturing, setIsCapturing] = useState(false);
  const [areLabelsVisible, setAreLabelsVisible] = useState(true);
  const [areControlsVisible, setAreControlsVisible] = useState(true);

  // Kept here, not in the editor's view mode, so the editing scene never sees a new mode and works as before.
  const [isRealistic, setIsRealistic] = useState(false);

  // const updateCount = useRef(0);

  const toggleLabels = () => {
    const next = !areLabelsVisible;
    setAreLabelsVisible(next);
    sceneReference.current?.setLabelsVisible(next);
  };


  const savePanoramaPhoto = async () => {
    const scene = sceneReference.current;
    if (!scene || isCapturing) return;
    setIsCapturing(true);
    try {
      const photo = await scene.capturePanorama(4096);
      const url = URL.createObjectURL(photo);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${(editor.draft?.quoteName ?? "studio").replace(/[^A-Za-z0-9]+/g, "-")}-${(editor.focusedRoom?.name ?? "room").replace(/[^A-Za-z0-9]+/g, "-")}-360.jpg`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 2000);
      notifyStudioSuccess("360° photo saved", "Send it on WhatsApp or upload to Google Photos / Facebook; it opens as a 360° photo.");
    } catch (captureError) {
      notifyStudioError(captureError, "Could not make the 360° photo");
    } finally {
      setIsCapturing(false);
    }
  };

  // The scene calls the latest handler, so it never holds on to stale editor state.
  useEffect(() => {
    pickHandlerReference.current = (pickTarget) => {
      if (!pickTarget) {
        editor.setSelection(null);
        return;
      }
      if (editor.focusedRoomKey !== pickTarget.roomKey) {
        // First click on a room in the whole-floor view opens that room.
        editor.focusRoom(pickTarget.roomKey);
        return;
      }
      if (isReadOnly) return;
      if (pickTarget.part === "furniture") editor.setSelection({ kind: "furniture", clientKey: pickTarget.furnitureKey });
      else if (pickTarget.part === "decor") editor.setSelection({ kind: "decor", clientKey: pickTarget.decorKey });
      else if (pickTarget.part === "light") editor.setSelection({ kind: "light", clientKey: pickTarget.lightKey });
      else if (pickTarget.part === "electricalPoint") editor.setSelection({ kind: "electricalPoint", clientKey: pickTarget.pointKey });
      else if (pickTarget.part === "wall") editor.setSelection({ kind: "wall", wallLabel: pickTarget.wallLabel });
      else if (pickTarget.part === "opening") editor.setSelection({ kind: "opening", openingKey: pickTarget.openingKey });
      else if (pickTarget.part === "floor" || pickTarget.part === "ceiling") editor.setSelection({ kind: pickTarget.part });
    };
    // A drag that ended where the item fits: the same rule the panel uses decides, so 3D and panel always agree.
    moveHandlerReference.current = (roomKey, reference, placement) => {
      const room = editor.draft?.rooms.find((candidate) => candidate.clientKey === roomKey);
      if (!room) return;
      const result = placeFurnishing(room, reference, placement);
      if (!result.isApplied) {
        notifyStudioError(new Error(result.message), "Cannot place it there");
        return;
      }
      editor.updateRoom(roomKey, () => result.room);
      editor.setSelection({ kind: reference.kind, clientKey: reference.clientKey });
    };
  }, [editor, isReadOnly]);

  
  useEffect(() => {
    const container = containerReference.current;
    if (!container) return;
    try {
      sceneReference.current = new StudioScene(container, {
        onPick: (pickTarget) => pickHandlerReference.current(pickTarget),
        onFurnishingMoved: (roomKey, reference, placement) => moveHandlerReference.current(roomKey, reference, placement),
        onFurnishingMoveRefused: (message) => notifyStudioError(new Error(message), "Cannot place it there"),
      });
    } catch (sceneError) {
      setHasWebGlFailed(true);
      notifyStudioError(sceneError, "3D is not available in this browser");
    }
    return () => {
      sceneReference.current?.dispose();
      sceneReference.current = null;
    };
  }, []);

  const rooms = editor.draft?.rooms;
  const shadowCastingLightLimit = editor.shadowCastingLightLimit;
  const focusedRoom = editor.focusedRoom;
  const conflictKeys = useMemo(() => (focusedRoom ? listRoomConflicts(focusedRoom).map((entry) => entry.clientKey) : []), [focusedRoom]);
  useEffect(() => {
    if (!rooms) return;
    // console.log("scene.update #", ++updateCount.current, { viewMode: editor.viewMode, selection: editor.selection });
    sceneReference.current?.update({ rooms, focusedRoomKey: editor.focusedRoomKey, viewMode: editor.viewMode, selection: editor.selection, conflictKeys: isReadOnly ? [] : conflictKeys, shadowCastingLightLimit, allowsDragging: !isReadOnly });
  //////////////////////////////CHANGES STARTED////////////////////////////
  // }, [rooms, editor.focusedRoomKey, editor.viewMode, editor.selection, conflictKeys, shadowCastingLightLimit, isReadOnly]);
  // Also when a 3D view (re)starts, so it gets the rooms at once.
  }, [rooms, editor.focusedRoomKey, editor.viewMode, editor.selection, conflictKeys, shadowCastingLightLimit, isReadOnly]);
  ///////////////////////////////CHAGNES ENDED////////////////////////////////////

  const activeMode = VIEW_MODES.find((viewMode) => viewMode.mode === editor.viewMode) ?? VIEW_MODES[0];
  const hasRooms = (rooms?.length ?? 0) > 0;

  return (
    <div className="relative h-full min-h-[320px] w-full overflow-hidden bg-[#E8EBF1]">
      <div ref={containerReference} className="absolute inset-0" />


      {isRealistic && hasRooms && rooms && <RealisticViewport rooms={rooms} initialRoomKey={editor.focusedRoomKey} quoteName={editor.draft?.quoteName ?? ""} />}
      
     
      {hasRooms && (
        <div className="absolute left-3 top-3 flex items-center gap-2">
          {areControlsVisible && (
            <div className="inline-flex rounded-xl bg-white/90 p-1 shadow-md backdrop-blur" role="group" aria-label="View">
              {VIEW_MODES.map(({ mode, label, icon: Icon, hint }) => (
                <button
                  key={mode}
                  type="button"
                  // Any of these modes closes the realistic view; the mode itself works exactly as before.
                  onClick={() => {
                    setIsRealistic(false);
                    editor.changeViewMode(mode);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${!isRealistic && editor.viewMode === mode ? "bg-slate-900 text-white" : "text-text-main hover:bg-slate-100"}`}
                  aria-pressed={!isRealistic && editor.viewMode === mode}

                  // onClick={() => editor.changeViewMode(mode)}
                  // className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${editor.viewMode === mode ? "bg-slate-900 text-white" : "text-text-main hover:bg-slate-100"}`}
                  // aria-pressed={editor.viewMode === mode}
                  title={hint}
                >
                  <Icon size={14} aria-hidden="true" /> <span className="hidden sm:inline">{label}</span>
                </button>
              ))}
              <button
                type="button"
                onClick={() => setIsRealistic(true)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${isRealistic ? "bg-gradient-to-r from-amber-500 to-rose-500 text-white" : "text-text-main hover:bg-slate-100"}`}
                aria-pressed={isRealistic}
                title="Realistic: a photo-like render of the room with real light, soft shadows and reflections (view only)"
              >
                <Sparkles size={14} aria-hidden="true" /> <span className="hidden sm:inline">Realistic</span>
              </button>
            </div>
          )}
          {/* {areControlsVisible && (    */}

          {/* Fit view, labels and 360° photo work on the editing scene, so they are hidden while Realistic is open. */}
          {areControlsVisible && !isRealistic && (

            <button type="button" onClick={() => sceneReference.current?.frameView()} className="rounded-xl bg-white/90 p-2 text-text-main shadow-md backdrop-blur hover:bg-white" title="Fit the view" aria-label="Fit the view">
              <Maximize2 size={15} aria-hidden="true" />
            </button>
          )}
          {/* {areControlsVisible && editor.viewMode === "plan" && ( */}
          {areControlsVisible && !isRealistic && editor.viewMode === "plan" && (

            <button
              type="button"
              onClick={toggleLabels}
              className={`rounded-xl p-2 shadow-md backdrop-blur ${areLabelsVisible ? "bg-slate-900 text-white hover:bg-slate-800" : "bg-white/90 text-text-main hover:bg-white"}`}
              title={areLabelsVisible ? "Hide room and furniture labels" : "Show room and furniture labels"}
              aria-label={areLabelsVisible ? "Hide labels" : "Show labels"}
              aria-pressed={areLabelsVisible}
            >
              <Tag size={15} aria-hidden="true" />
            </button>
          )}
          {/* {editor.focusedRoom && ( */}

          {editor.focusedRoom && !isRealistic && (

            <button type="button" onClick={() => void savePanoramaPhoto()} disabled={isCapturing} className="inline-flex items-center gap-1.5 rounded-xl bg-white/90 px-2.5 py-2 text-xs font-semibold text-text-main shadow-md backdrop-blur hover:bg-white" title="Save a 360° photo of this room (opens as 360° in Google Photos, Facebook and WhatsApp viewers)">
              {isCapturing ? <Loader2 size={15} className="animate-spin" aria-hidden="true" /> : <Camera size={15} aria-hidden="true" />} <span className="hidden sm:inline">360° photo</span>
            </button>
          )}
        </div>
      )
      }

      {
        hasRooms && (
          <button
            type="button"
            onClick={() => setAreControlsVisible((visible) => !visible)}
            className="absolute right-3 top-3 rounded-xl bg-white/90 p-2 text-text-main shadow-md backdrop-blur hover:bg-white"
            title={areControlsVisible ? "Hide view controls" : "Show view controls"}
            aria-label={areControlsVisible ? "Hide view controls" : "Show view controls"}
            aria-pressed={!areControlsVisible}
          >
            {areControlsVisible ? <EyeOff size={15} aria-hidden="true" /> : <Eye size={15} aria-hidden="true" />}
          </button>
        )
      }

      {/* {hasRooms && ( */}
      
{
  hasRooms && !isRealistic && (
          <p className="pointer-events-none absolute bottom-3 left-3 max-w-[80%] rounded-lg bg-slate-900/70 px-2.5 py-1 text-[11px] text-white backdrop-blur">
            {editor.focusedRoom ? `${editor.focusedRoom.name} · ` : "Whole floor · "}
            {activeMode.hint}
            {!editor.focusedRoom && editor.viewMode !== "plan" ? " · click a room to open it" : editor.focusedRoom && !isReadOnly ? " · click a wall, floor, door, window, unit or light to edit it" : ""}
          </p>
        )
      }

      {
        !hasRooms && rooms && onImportFloorPlan && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center">
            <FileUp size={40} className="text-action-primary" aria-hidden="true" />
            <p className="text-lg font-bold text-text-strong">No rooms yet</p>
            <p className="max-w-sm text-sm text-text-muted">Import the CAD floor plan. Room names, sizes, doors and windows are read from the PDF, and each room starts with a colourful look for its type.</p>
            <button type="button" onClick={onImportFloorPlan} className="inline-flex items-center gap-2 rounded-lg bg-action-primary px-4 py-2.5 text-sm font-semibold text-white shadow hover:bg-action-primary-hover">
              <FileUp size={18} aria-hidden="true" /> Import floor plan
            </button>
          </div>
        )
      }

      {
         hasWebGlFailed && (
          <div className="absolute inset-0 flex items-center justify-center bg-white/90 p-6 text-center text-sm text-text-main">
            3D needs WebGL, which this browser or computer has turned off. Try Chrome or Edge with hardware acceleration on.
          </div>
        ) 
      }
    </div >
  );
};
