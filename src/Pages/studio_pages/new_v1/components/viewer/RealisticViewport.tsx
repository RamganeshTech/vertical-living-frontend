import { useEffect, useRef, useState } from "react";
import { Download, Loader2, Moon, Sparkles, Sun, SunDim, SwitchCamera } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { EditorRoom } from "../../editor/editorModel";
import { RealisticScene } from "../../scene/realisticScene";
import type { RealisticLighting, RealisticProgress } from "../../scene/realisticScene";
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from "lucide-react";
import type { RealisticMoveDirection } from "../../scene/realisticScene";
//////////////////////////////CHANGES STARTED////////////////////////////
import { Gem } from "lucide-react";
///////////////////////////////CHAGNES ENDED////////////////////////////////////
import { notifyStudioError, notifyStudioSuccess } from "../../utils/studioNotifications";

const LIGHTING_OPTIONS: { lighting: RealisticLighting; label: string; icon: LucideIcon }[] = [
  { lighting: "day", label: "Day", icon: Sun },
  { lighting: "lightsOn", label: "Evening", icon: SunDim },
  { lighting: "night", label: "Night", icon: Moon },
];

const WHOLE_FLOOR = "__wholeFloor__";

/** The on-screen arrow pad: inside a room it walks (like W A S D), on the whole floor it turns and zooms. */
const MOVE_BUTTONS: { direction: RealisticMoveDirection; icon: LucideIcon; gridArea: string; roomLabel: string; floorLabel: string }[] = [
  { direction: "forward", icon: ChevronUp, gridArea: "1 / 2", roomLabel: "Walk forward", floorLabel: "Zoom in" },
  { direction: "left", icon: ChevronLeft, gridArea: "2 / 1", roomLabel: "Step left", floorLabel: "Turn left" },
  { direction: "right", icon: ChevronRight, gridArea: "2 / 3", roomLabel: "Step right", floorLabel: "Turn right" },
  { direction: "back", icon: ChevronDown, gridArea: "3 / 2", roomLabel: "Walk back", floorLabel: "Zoom out" },
];

interface RealisticViewportProps {
  rooms: EditorRoom[];
  /** The room open in the studio when Realistic was chosen; null = whole floor. */
  initialRoomKey: string | null;
  quoteName: string;
}

/**
 * REALISTIC MODE: view only. Its own renderer (scene/realisticScene.ts) sits over the studio's 3D canvas; the
 * editing scene underneath is left exactly as it was. Nothing can be clicked or moved here, and the choices on
 * this bar (room, light, brightness) are for viewing only — they are not saved and do not change the design.
 */
export const RealisticViewport = ({ rooms, initialRoomKey, quoteName }: RealisticViewportProps) => {
  const containerReference = useRef<HTMLDivElement | null>(null);
  const sceneReference = useRef<RealisticScene | null>(null);
  const [roomKey, setRoomKey] = useState<string | null>(() => initialRoomKey ?? rooms[0]?.clientKey ?? null);
  const [lighting, setLighting] = useState<RealisticLighting>(() => rooms.find((room) => room.clientKey === (initialRoomKey ?? rooms[0]?.clientKey))?.lightingMode ?? "day");
  const [brightness, setBrightness] = useState(1);
  //////////////////////////////CHANGES STARTED////////////////////////////
  // const [progress, setProgress] = useState<RealisticProgress>({ samples: 0, targetSamples: 1, isBuilding: true, isContextLost: false });
  const [progress, setProgress] = useState<RealisticProgress>({ samples: 0, targetSamples: 1, isBuilding: true, isContextLost: false, areReflectionsPaused: false });
  /** Reflections (SSR) on by default, for the best picture; one click turns them off at once (view only, not saved). */
  const [isReflectionsOn, setIsReflectionsOn] = useState(true);
  ///////////////////////////////CHAGNES ENDED////////////////////////////////////
  /** Room + light combinations already shown finished once; a new one is shown only when its picture is complete. */
  const [finishedViews, setFinishedViews] = useState<Set<string>>(() => new Set());
  const [hasWebGlFailed, setHasWebGlFailed] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const container = containerReference.current;
    if (!container) return;
    try {
      sceneReference.current = new RealisticScene(container, setProgress);
    } catch (sceneError) {
      setHasWebGlFailed(true);
      notifyStudioError(sceneError, "Realistic view is not available in this browser");
    }
    return () => {
      sceneReference.current?.dispose();
      sceneReference.current = null;
    };
  }, []);

  useEffect(() => {
    sceneReference.current?.setRooms(rooms);
  }, [rooms]);

  // A finger or mouse let go outside the arrow (or the window lost focus): stop moving, never keep walking.
  useEffect(() => {
    const releaseAll = () => sceneReference.current?.releaseHeldDirections();
    window.addEventListener("pointerup", releaseAll);
    window.addEventListener("pointercancel", releaseAll);
    window.addEventListener("blur", releaseAll);
    return () => {
      window.removeEventListener("pointerup", releaseAll);
      window.removeEventListener("pointercancel", releaseAll);
      window.removeEventListener("blur", releaseAll);
    };
  }, []);

  // A room that was deleted while open: fall back to the whole floor.
  const shownRoomKey = roomKey !== null && rooms.some((room) => room.clientKey === roomKey) ? roomKey : null;
  useEffect(() => {
    sceneReference.current?.setRoom(shownRoomKey);
  }, [shownRoomKey]);

  useEffect(() => {
    sceneReference.current?.setLighting(lighting);
  }, [lighting]);

  useEffect(() => {
    sceneReference.current?.setExposure(brightness);
  }, [brightness]);

  //////////////////////////////CHANGES STARTED////////////////////////////
  useEffect(() => {
    sceneReference.current?.setReflections(isReflectionsOn);
  }, [isReflectionsOn]);
  const areReflectionsShown = isReflectionsOn && !progress.areReflectionsPaused;
  const reflectionsLabel = !isReflectionsOn ? "Reflections off" : progress.areReflectionsPaused ? "Reflections paused" : "Reflections on";
  const reflectionsTitle = !isReflectionsOn
    ? "Reflections are off. Click to show what glossy floors, tiles and shutters reflect (drawn once the view is still)"
    : progress.areReflectionsPaused
      ? "Reflections were paused because this computer drew them too slowly. Click to switch them off"
      : "Glossy floors, tiles and shutters reflect the room. Drawn only while the view is still, never while you move. Click to switch off";
  ///////////////////////////////CHAGNES ENDED////////////////////////////////////

  const shownRoom = rooms.find((room) => room.clientKey === shownRoomKey) ?? null;

  const saveImage = async () => {
    const scene = sceneReference.current;
    if (!scene || isSaving) return;
    setIsSaving(true);
    try {
      const image = await scene.captureImage(2560);
      const url = URL.createObjectURL(image);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${(quoteName || "studio").replace(/[^A-Za-z0-9]+/g, "-")}-${(shownRoom?.name ?? "floor").replace(/[^A-Za-z0-9]+/g, "-")}-realistic.jpg`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 2000);
      notifyStudioSuccess("Realistic image saved", "A finished, full-quality render of this view.");
    } catch (saveError) {
      notifyStudioError(saveError, "Could not save the image");
    } finally {
      setIsSaving(false);
    }
  };

  const isFinished = progress.samples >= progress.targetSamples && !progress.isBuilding;
  const percentage = Math.round((Math.min(progress.samples, progress.targetSamples) / progress.targetSamples) * 100);
  // The first time a room (or a light) is chosen, the half-done picture stays behind a veil and appears finished.
  // Turning the view afterwards shows the live picture, which finishes again in about a second.
  const viewKey = `${shownRoomKey ?? WHOLE_FLOOR}|${lighting}`;
  const isVeiled = !finishedViews.has(viewKey) && !progress.isContextLost;
  const lastViewKeyReference = useRef(viewKey);
  useEffect(() => {
    // Just switched room or light: the progress on hand still belongs to the old view, so it must not count.
    if (lastViewKeyReference.current !== viewKey) {
      lastViewKeyReference.current = viewKey;
      setProgress((current) => ({ ...current, samples: 0 }));
      return;
    }
    if (!isFinished) return;
    setFinishedViews((current) => (current.has(viewKey) ? current : new Set(current).add(viewKey)));
  }, [isFinished, viewKey]);
  const statusText = progress.isContextLost ? "Graphics paused" : progress.isBuilding ? "Loading the room…" : isFinished ? "Render finished" : `Rendering ${percentage}%`;

  return (
    <div className="absolute inset-0 bg-[#1B1F27]">
      <div ref={containerReference} className="absolute inset-0" />

      {/* First view of a room or light: the picture is prepared behind this veil and appears finished. Clicks are held
          here too, so a drag cannot restart the picture while it is being prepared. */}
      <div
        className={`absolute inset-0 flex items-center justify-center bg-slate-950/55 backdrop-blur-md transition-opacity duration-500 ${isVeiled ? "opacity-100" : "pointer-events-none opacity-0"}`}
        aria-hidden={!isVeiled}
      >
        <div className="w-64 rounded-2xl bg-white/95 px-5 py-4 text-center shadow-2xl">
          <p className="flex items-center justify-center gap-2 text-sm font-bold text-text-strong">
            <Sparkles size={16} aria-hidden="true" className="text-amber-500" /> Preparing the realistic view
          </p>
          <p className="mt-1 text-xs text-text-muted">{progress.isBuilding ? "Loading furniture, materials and lights…" : "Rendering light, shadows and reflections…"}</p>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-200">
            <div className={`h-full rounded-full bg-gradient-to-r from-amber-500 to-rose-500 transition-[width] duration-300 ${progress.isBuilding ? "w-1/4 animate-pulse" : ""}`} style={progress.isBuilding ? undefined : { width: `${Math.max(4, percentage)}%` }} />
          </div>
        </div>
      </div>

      {/* Arrow pad, bottom left: press and hold to move (tablets and laptops). Hidden while the first picture is prepared. */}
      {!isVeiled && !progress.isContextLost && (
        <div className="absolute bottom-3 left-3 grid select-none gap-1.5" style={{ gridTemplateColumns: "repeat(3, 2.75rem)", gridTemplateRows: "repeat(3, 2.75rem)" }} role="group" aria-label="Move the view">
          {MOVE_BUTTONS.map(({ direction, icon: Icon, gridArea, roomLabel, floorLabel }) => {
            const label = shownRoomKey ? roomLabel : floorLabel;
            const release = () => sceneReference.current?.setHeldDirection(direction, false);
            return (
              <button
                key={direction}
                type="button"
                style={{ gridArea, touchAction: "none" }}
                onPointerDown={(pointerEvent) => {
                  pointerEvent.preventDefault();
                  sceneReference.current?.setHeldDirection(direction, true);
                }}
                onPointerUp={release}
                onPointerLeave={release}
                onPointerCancel={release}
                onContextMenu={(menuEvent) => menuEvent.preventDefault()}
                className="flex items-center justify-center rounded-xl bg-white/90 text-text-main shadow-md backdrop-blur transition-colors hover:bg-white active:bg-slate-900 active:text-white"
                title={`${label} (hold)`}
                aria-label={label}
              >
                <Icon size={22} aria-hidden="true" />
              </button>
            );
          })}
        </div>
      )}

      <div className="absolute right-14 top-3 flex items-center gap-1.5 rounded-xl bg-slate-900/80 px-2.5 py-1.5 text-[11px] font-semibold text-white shadow-md backdrop-blur" aria-live="polite">
        {isFinished ? <Sparkles size={13} aria-hidden="true" className="text-amber-300" /> : <Loader2 size={13} aria-hidden="true" className="animate-spin" />}
        {statusText}
      </div>

      {/* Room picker on its own row, right side, above Save image, so the help text never covers it. */}
      <div className="absolute bottom-3 right-3 flex max-w-[calc(100%-1.5rem)] flex-col items-end gap-2">
        <select
          value={shownRoomKey ?? WHOLE_FLOOR}
          onChange={(changeEvent) => setRoomKey(changeEvent.target.value === WHOLE_FLOOR ? null : changeEvent.target.value)}
          className="max-w-[14rem] rounded-xl border-0 bg-white/95 px-2.5 py-2 text-xs font-semibold text-text-main shadow-md"
          aria-label="Room to view"
          title="Room to view"
        >
          <option value={WHOLE_FLOOR}>Whole floor</option>
          {rooms.map((room) => (
            <option key={room.clientKey} value={room.clientKey}>
              {room.name}
            </option>
          ))}
        </select>

        <div className="flex flex-wrap items-center justify-end gap-2">
        <div className="inline-flex rounded-xl bg-white/95 p-1 shadow-md" role="group" aria-label="Light">
          {LIGHTING_OPTIONS.map(({ lighting: option, label, icon: Icon }) => (
            <button
              key={option}
              type="button"
              onClick={() => setLighting(option)}
              className={`inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold transition-colors ${lighting === option ? "bg-slate-900 text-white" : "text-text-main hover:bg-slate-100"}`}
              aria-pressed={lighting === option}
              title={`${label} light (view only, not saved)`}
            >
              <Icon size={14} aria-hidden="true" /> <span className="hidden md:inline">{label}</span>
            </button>
          ))}
        </div>

        <label className="inline-flex items-center gap-2 rounded-xl bg-white/95 px-2.5 py-2 text-xs font-semibold text-text-main shadow-md" title="Brightness (view only)">
          <Sun size={14} aria-hidden="true" />
          <input type="range" min={0.5} max={1.8} step={0.05} value={brightness} onChange={(changeEvent) => setBrightness(Number(changeEvent.target.value))} className="w-20 accent-slate-900" aria-label="Brightness" />
        </label>

        {/*//////////////////////////////CHANGES STARTED//////////////////////////// */}
        <button
          type="button"
          onClick={() => setIsReflectionsOn((current) => !current)}
          className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-semibold shadow-md transition-colors ${areReflectionsShown ? "bg-slate-900 text-white hover:bg-slate-800" : progress.areReflectionsPaused && isReflectionsOn ? "bg-amber-100 text-amber-900 hover:bg-amber-200" : "bg-white/95 text-text-main hover:bg-white"}`}
          aria-pressed={areReflectionsShown}
          title={reflectionsTitle}
        >
          <Gem size={14} aria-hidden="true" /> <span className="hidden md:inline">{reflectionsLabel}</span>
        </button>
        {/*///////////////////////////////CHAGNES ENDED//////////////////////////////////// */}

        <button type="button" onClick={() => sceneReference.current?.nextViewpoint()} className="inline-flex items-center gap-1.5 rounded-xl bg-white/95 px-2.5 py-2 text-xs font-semibold text-text-main shadow-md hover:bg-white" title={shownRoom ? "Look from the next corner of the room" : "Look from the next side of the floor"}>
          <SwitchCamera size={14} aria-hidden="true" /> <span className="hidden md:inline">Next view</span>
        </button>

        <button type="button" onClick={() => void saveImage()} disabled={isSaving} className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-2.5 py-2 text-xs font-semibold text-white shadow-md hover:bg-slate-800 disabled:opacity-60" title="Save this view as a finished, high-resolution image">
          {isSaving ? <Loader2 size={14} className="animate-spin" aria-hidden="true" /> : <Download size={14} aria-hidden="true" />} <span className="hidden md:inline">{isSaving ? "Rendering…" : "Save image"}</span>
        </button>
        </div>
      </div>

      {/* Help text at the top left, under the view buttons, away from the room picker and the bar. */}
      <p className="pointer-events-none absolute left-3 top-16 hidden max-w-[45%] rounded-lg bg-slate-900/70 px-2.5 py-1 text-[11px] text-white backdrop-blur lg:block">
        {shownRoom ? `${shownRoom.name} · Realistic (view only) · drag to look around, scroll to zoom, hold the arrows (or W A S D / arrow keys) to walk · hold still for the finished picture` : "Whole floor · Realistic (view only) · drag to turn, scroll to zoom, right-drag to move · hold the arrows to turn and zoom · choose a room to stand inside"}
      </p>

      {progress.isContextLost && (
        <div className="absolute inset-0 flex items-center justify-center bg-white/90 p-6 text-center text-sm text-text-main">
          The graphics card ran short of memory and paused the realistic view. Close other heavy tabs; it carries on by itself, or open Realistic again.
        </div>
      )}

      {hasWebGlFailed && (
        <div className="absolute inset-0 flex items-center justify-center bg-white/90 p-6 text-center text-sm text-text-main">
          The realistic view needs WebGL 2 with hardware acceleration. Try Chrome or Edge with hardware acceleration on.
        </div>
      )}
    </div>
  );
};
