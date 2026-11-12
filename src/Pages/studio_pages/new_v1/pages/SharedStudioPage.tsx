import { useCallback, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { Layers, Loader2, Moon, Sun, SunDim } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { StudioViewport } from "../components/viewer/StudioViewport";
import type { StudioViewportController } from "../components/viewer/StudioViewport";
import type { EditorRoom } from "../editor/editorModel";
import { mapStudioToEditorModel } from "../editor/editorModel";
import type { EditorSelection, ViewMode } from "../hooks/useStudioEditor";
import { useSharedStudio } from "../hooks/useStudioApi";
import type { SharedStudioView, StudioDocument } from "../types/studioApi.types";
import type { LightingMode } from "../types/studio.types";
import { formatIndianRupees, formatShortDate } from "../utils/studioFormatters";

const MODES: { mode: LightingMode; label: string; icon: LucideIcon }[] = [
  { mode: "day", label: "Day", icon: Sun },
  { mode: "lightsOn", label: "Evening", icon: SunDim },
  { mode: "night", label: "Night", icon: Moon },
];

/** The shared design as rooms the viewport understands; nothing is saved from here. */
const roomsOf = (view: SharedStudioView): EditorRoom[] =>
  mapStudioToEditorModel({ _id: "shared", version: 1, quoteName: view.quoteName, status: "sentToClient", viewerSettings: view.viewerSettings, rooms: view.rooms } as unknown as StudioDocument).rooms;

const useSharedViewerController = (view: SharedStudioView | undefined): StudioViewportController | null => {
  const [rooms, setRooms] = useState<EditorRoom[] | null>(null);
  const [focusedRoomKey, setFocusedRoomKey] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>("orbit");
  const [selection, setSelection] = useState<EditorSelection>(null);
  if (view && rooms === null) setRooms(roomsOf(view));
  const focusRoom = useCallback((roomKey: string | null) => {
    setFocusedRoomKey(roomKey);
    if (roomKey === null) setViewMode((current) => (current === "eyeLevel" || current === "panorama" ? "orbit" : current));
  }, []);
  // Only the lighting mode can change here, and only on this screen.
  const updateRoom = useCallback((roomKey: string, changeRoom: (room: EditorRoom) => EditorRoom) => setRooms((current) => current?.map((room) => (room.clientKey === roomKey ? changeRoom(room) : room)) ?? current), []);
  const changeViewMode = useCallback(
    (mode: ViewMode) => {
      setViewMode(mode);
      if ((mode === "eyeLevel" || mode === "panorama") && !focusedRoomKey && rooms && rooms.length > 0) setFocusedRoomKey(rooms[0].clientKey);
    },
    [focusedRoomKey, rooms]
  );
  return useMemo(() => {
    if (!view || !rooms) return null;
    return {
      draft: { rooms, quoteName: view.quoteName },
      focusedRoomKey,
      focusedRoom: rooms.find((room) => room.clientKey === focusedRoomKey) ?? null,
      viewMode,
      selection,
      shadowCastingLightLimit: view.viewerSettings?.shadowCastingLightLimit ?? 4,
      setSelection,
      focusRoom,
      changeViewMode,
      updateRoom,
    };
  }, [view, rooms, focusedRoomKey, viewMode, selection, focusRoom, changeViewMode, updateRoom]);
};

/**
 * PUBLIC PAGE (no sign-in): the client's read-only 3D and 360° view of a shared studio.
 * Mount `studioPublicRoutes` outside the signed-in part of the app (see routes/studioRoutes.tsx).
 */
export const SharedStudioPage = () => {
  const { shareToken = "" } = useParams<{ shareToken: string }>();
  const sharedQuery = useSharedStudio(shareToken);
  const view = sharedQuery.data;
  const controller = useSharedViewerController(view);

  if (sharedQuery.isError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 p-6 text-center text-white">
        <div>
          <p className="text-lg font-bold">This link is not available</p>
          <p className="mt-1 text-sm text-white/70">{sharedQuery.error.message}</p>
        </div>
      </div>
    );
  }
  if (!view || !controller) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 text-white">
        <Loader2 size={26} className="animate-spin" aria-label="Loading" />
      </div>
    );
  }
  const rooms = controller.draft?.rooms ?? [];
  const focusedRoom = controller.focusedRoom;
  return (
    <div className="fixed inset-0 flex flex-col bg-slate-950">
      <header className="flex flex-wrap items-center gap-2 bg-gradient-to-r from-slate-950 via-indigo-950 to-fuchsia-950 px-3 py-2 text-white">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold">{view.quoteName}</p>
          <p className="text-[11px] text-white/60">{view.quoteNo} · 3D view, link works until {formatShortDate(view.expiresAt)}</p>
        </div>
        {view.showsPrices && view.totals && (
          <div className="text-right">
            <span className="block text-[10px] font-bold uppercase tracking-widest text-white/55">Total incl. GST</span>
            <span className="text-lg font-extrabold tabular-nums text-orange-400">{formatIndianRupees(view.totals.grandTotal)}</span>
          </div>
        )}
      </header>
      <nav className="flex gap-1.5 overflow-x-auto bg-slate-900 px-3 py-2" aria-label="Rooms">
        <button type="button" onClick={() => controller.focusRoom(null)} aria-pressed={!focusedRoom} className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${!focusedRoom ? "bg-white text-slate-900" : "bg-white/10 text-white"}`}>
          <Layers size={13} aria-hidden="true" /> Whole home
        </button>
        {rooms.map((room) => (
          <button key={room.clientKey} type="button" onClick={() => controller.focusRoom(room.clientKey)} aria-pressed={focusedRoom?.clientKey === room.clientKey} className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${focusedRoom?.clientKey === room.clientKey ? "bg-white text-slate-900" : "bg-white/10 text-white"}`}>
            {room.name}
          </button>
        ))}
        {focusedRoom && (
          <div className="ml-auto inline-flex shrink-0 rounded-full bg-white/10 p-0.5" role="radiogroup" aria-label="Lighting">
            {MODES.map(({ mode, label, icon: Icon }) => (
              <button key={mode} type="button" role="radio" aria-checked={focusedRoom.lightingMode === mode} onClick={() => controller.updateRoom(focusedRoom.clientKey, (room) => ({ ...room, lightingMode: mode }))} className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${focusedRoom.lightingMode === mode ? "bg-amber-400 text-slate-900" : "text-white"}`}>
                <Icon size={13} aria-hidden="true" /> {label}
              </button>
            ))}
          </div>
        )}
      </nav>
      <main className="min-h-0 flex-1">
        <StudioViewport editor={controller} isReadOnly />
      </main>
    </div>
  );
};
