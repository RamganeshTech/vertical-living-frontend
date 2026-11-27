import { useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent } from "react";
// import { ArrowLeft, Check, 
//   // FileText,
//   // Link2, 
//    Layers,
//     Loader2, Maximize, Minimize, Pencil, RotateCcw, Save } from "lucide-react";

import { ArrowLeft, Check, FileText, Layers, Loader2, Maximize, Minimize, Pencil, RotateCcw, Save } from "lucide-react";
import type { StudioEditor } from "../../hooks/useStudioEditor";
import { millimetresToSquareFeet } from "../../planReader/lengthParsing";
import type { StudioDocument } from "../../types/studioApi.types";
import { formatIndianRupees, ROOM_KIND_LABELS } from "../../utils/studioFormatters";

const ROOM_CHIP_COLOURS: Record<string, string> = {
  living: "bg-amber-500",
  dining: "bg-lime-600",
  kitchen: "bg-red-600",
  bedroom: "bg-violet-600",
  kidsRoom: "bg-sky-500",
  study: "bg-teal-600",
  pooja: "bg-orange-500",
  foyer: "bg-yellow-600",
  utility: "bg-emerald-600",
  bathroom: "bg-blue-600",
  balcony: "bg-rose-500",
  other: "bg-slate-500",
};

interface ViewerTopBarProps {
  editor: StudioEditor;
  studio: StudioDocument;
  onBack: () => void;
  // onShare: () => void;
  // onOpenDocuments: () => void;
  onOpenDocuments?: () => void;
  isExpanded: boolean;
  onToggleExpanded: () => void;
}

/** Back, quote name (editable), live total including GST, and save state. */
// export const ViewerTopBar = ({ editor, studio, onBack,
//   //  onShare, onOpenDocuments,
//     isExpanded, onToggleExpanded }: ViewerTopBarProps) => {

export const ViewerTopBar = ({ editor, studio, onBack, onOpenDocuments, isExpanded, onToggleExpanded }: ViewerTopBarProps) => {

  const [isEditingName, setIsEditingName] = useState(false);
  const quoteName = editor.draft?.quoteName ?? studio.quoteName;
  const finishEditing = (newName: string) => {
    setIsEditingName(false);
    if (newName.trim() && newName.trim() !== quoteName) editor.setQuoteName(newName);
  };
  const handleNameKey = (keyboardEvent: ReactKeyboardEvent<HTMLInputElement>) => {
    if (keyboardEvent.key === "Enter") finishEditing(keyboardEvent.currentTarget.value);
    if (keyboardEvent.key === "Escape") setIsEditingName(false);
  };
  return (
    <header className="flex flex-wrap items-center gap-2 bg-gradient-to-r from-slate-950 via-slate-900 to-indigo-950 px-3 py-2 text-white">
      <button type="button" onClick={onBack} className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-1.5 text-sm font-semibold hover:bg-white/20">
        <ArrowLeft size={16} aria-hidden="true" /> Back
      </button>
      <div className="min-w-[10rem] flex-1">
        <span className="block font-mono text-[10px] font-bold uppercase tracking-widest text-white/55">{studio.quoteNo}</span>
        {isEditingName ? (
          <div className="flex items-center gap-1.5">
            <input autoFocus defaultValue={quoteName} maxLength={200} onBlur={(focusEvent) => finishEditing(focusEvent.currentTarget.value)} onKeyDown={handleNameKey} className="w-full max-w-md rounded-md bg-white/10 px-2 py-0.5 text-sm font-bold outline-none ring-1 ring-white/30 focus:ring-white" aria-label="Quote name" />
            <Check size={15} aria-hidden="true" />
          </div>
        ) : (
          <button type="button" onClick={() => setIsEditingName(true)} className="group flex max-w-full items-center gap-1.5 text-left" title="Rename quote">
            <span className="truncate text-sm font-bold">{quoteName}</span>
            <Pencil size={13} className="shrink-0 opacity-50 group-hover:opacity-100" aria-hidden="true" />
          </button>
        )}
      </div>
      <div className="text-right">
        <span className="block text-[10px] font-bold uppercase tracking-widest text-white/55">Total incl. GST</span>
        <span className="text-lg font-extrabold tabular-nums text-orange-400" title={editor.canSave ? `Live total; saved total ${formatIndianRupees(studio.totals.grandTotal)}` : "Saved total"}>{formatIndianRupees(editor.quote?.grandTotal ?? studio.totals.grandTotal)}</span>
      </div>
      <div className="flex items-center gap-1.5">
        <button type="button" onClick={onToggleExpanded} className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2 py-1.5 text-xs font-semibold hover:bg-white/20" title={isExpanded ? "Back to the CRM layout (Esc)" : "Expand to the whole window"} aria-pressed={isExpanded}>
          {isExpanded ? <Minimize size={14} aria-hidden="true" /> : <Maximize size={14} aria-hidden="true" />} <span className="hidden md:inline">{isExpanded ? "CRM layout" : "Expand"}</span>
        </button>
        {/* <button type="button" onClick={onOpenDocuments} className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2 py-1.5 text-xs font-semibold hover:bg-white/20" title="Quotation PDF, drawings and factory cut list (saved design)">
          <FileText size={14} aria-hidden="true" /> <span className="hidden md:inline">Documents</span>
        </button> */}
        {/* <button type="button" onClick={onShare} className="inline-flex items-center gap-1 rounded-lg bg-gradient-to-r from-fuchsia-600 to-orange-500 px-2 py-1.5 text-xs font-semibold hover:opacity-95" title="Send the client a 3D / 360° link">
          <Link2 size={14} aria-hidden="true" /> <span className="hidden md:inline">Share 360°</span>
        </button> */}
       {onOpenDocuments && <button type="button" onClick={onOpenDocuments} className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2 py-1.5 text-xs font-semibold hover:bg-white/20" title="Quotation PDF, drawings and factory cut list (saved design)">
          <FileText size={14} aria-hidden="true" /> <span className="hidden md:inline">Documents</span>
        </button>}
        {editor.isDirty && !editor.isSaving && (
          <button type="button" onClick={editor.discardChanges} className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold text-white/80 hover:bg-white/10" title={editor.hasVersionConflict ? "Load the version saved by the other person (your unsaved changes are dropped)" : "Drop unsaved changes"}>
            <RotateCcw size={14} aria-hidden="true" /> {editor.hasVersionConflict ? "Reload their version" : "Discard"}
          </button>
        )}
        <button
          type="button"
          onClick={editor.save}
          disabled={!editor.canSave || editor.isSaving || !editor.labour.isReady}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors ${editor.canSave ? "bg-orange-500 text-white hover:bg-orange-600" : "bg-white/10 text-white/70"}`}
          title="Save (Ctrl + S)"
        >
          {editor.isSaving ? <Loader2 size={15} className="animate-spin" aria-hidden="true" /> : editor.canSave ? <Save size={15} aria-hidden="true" /> : <Check size={15} aria-hidden="true" />}
          {editor.isSaving ? "Saving…" : editor.isDirty ? "Save changes" : editor.hasPriceChanges ? "Save new prices" : "Saved"}
        </button>
      </div>
    </header>
  );
};

/** "Whole floor" plus one chip per room, across the top. */
export const RoomChips = ({ editor }: { editor: StudioEditor }) => {
  const rooms = editor.draft?.rooms ?? [];
  if (rooms.length === 0) return null;
  return (
    <nav className="flex gap-1.5 overflow-x-auto border-b border-ash-light bg-white px-3 py-2" aria-label="Rooms">
      <button
        type="button"
        onClick={() => editor.focusRoom(null)}
        className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${editor.focusedRoomKey === null ? "border-slate-900 bg-slate-900 text-white" : "border-ash-light text-text-main hover:border-gray-400"}`}
        aria-pressed={editor.focusedRoomKey === null}
      >
        <Layers size={13} aria-hidden="true" /> Whole floor
      </button>
      {rooms.map((room) => {
        const isFocused = room.clientKey === editor.focusedRoomKey;
        return (
          <button
            key={room.clientKey}
            type="button"
            onClick={() => editor.focusRoom(room.clientKey)}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${isFocused ? "border-slate-900 bg-slate-900 text-white" : "border-ash-light text-text-main hover:border-gray-400"}`}
            aria-pressed={isFocused}
            title={`${ROOM_KIND_LABELS[room.roomKind]} · ${millimetresToSquareFeet(room.width, room.depth)} sqft`}
          >
            <span className={`h-2 w-2 rounded-full ${ROOM_CHIP_COLOURS[room.roomKind] ?? "bg-slate-500"}`} aria-hidden="true" />
            {room.name}
          </button>
        );
      })}
    </nav>
  );
};
