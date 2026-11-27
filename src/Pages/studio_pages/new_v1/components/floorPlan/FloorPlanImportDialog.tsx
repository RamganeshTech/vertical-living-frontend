//  md sir version
//  floorplanimportdialog.tsx 
import { useEffect, useMemo, useRef, useState } from "react";
import type { DragEvent as ReactDragEvent } from "react";
// import { AlertTriangle, CheckCircle2, FileText, FileUp, Info, Loader2, PenSquare, Sparkles, X, ZoomIn, ZoomOut } from "lucide-react";
import { AlertTriangle, CheckCircle2, FileText, FileUp, Info, Loader2, PenSquare, Sofa, Sparkles, X, ZoomIn, ZoomOut } from "lucide-react";
import { useFloorPlanReader } from "../../hooks/useFloorPlanReader";
import { useReadFloorPlanWithAi, useUploadFloorPlan } from "../../hooks/useStudioApi";
import { buildImportedRooms, isRoomReadyToCreate } from "../../planReader/roomPayloadBuilder";
import type { StudioDocument } from "../../types/studioApi.types";
import { notifyStudioError, notifyStudioSuccess } from "../../utils/studioNotifications";
import { DetectedRoomList } from "./DetectedRoomList";
import { FloorPlanCanvas } from "./FloorPlanCanvas";

//////////////////////////CHAGNES STARTED//////////////////////////
import { useLabourEngineConfig } from "../../labourEngine/labourEngineApi";
/////////////////////////////CHANGES ENDED//////////////////////////



interface FloorPlanImportDialogProps {
  organizationId: string;
  studio: StudioDocument;
  onClose: () => void;
}

const ZOOM_STEPS = [100, 150, 200, 300];

const STATUS_STYLES = {
  neutral: { icon: Info, className: "border-ash-light bg-ash-lighter text-text-main" },
  success: { icon: CheckCircle2, className: "border-emerald-200 bg-emerald-50 text-emerald-900" },
  warning: { icon: AlertTriangle, className: "border-amber-200 bg-amber-50 text-amber-900" },
  danger: { icon: AlertTriangle, className: "border-red-200 bg-red-50 text-red-900" },
} as const;

/**
 * Step 2 of the studio flow: read the CAD floor plan in the browser, let the designer review every room,
 * then upload the PDF and save the rooms in one request.
 */
export const FloorPlanImportDialog = ({ organizationId, studio, onClose }: FloorPlanImportDialogProps) => {
  const aiReadMutation = useReadFloorPlanWithAi(organizationId, studio._id);
  // "Extract with AI" sends the page image to the backend (Gemini); "Normal extract" reads the PDF text again.
  const reader = useFloorPlanReader({ readWithAi: (pageImage, pageNumber) => aiReadMutation.mutateAsync({ pageImage, pageNumber }) });
  const uploadMutation = useUploadFloorPlan(organizationId, studio._id);
  //////////////////////////CHAGNES STARTED//////////////////////////
  // Every trade of the Labour Engine (carpentry fittings & buffers included): all excluded after a fresh import.
  const labourEngineConfig = useLabourEngineConfig(organizationId);
  const allTradeKeys = labourEngineConfig.config.trades.map((trade) => trade.key);
  /////////////////////////////CHANGES ENDED//////////////////////////
  const fileInputReference = useRef<HTMLInputElement | null>(null);
  const [zoomPercentage, setZoomPercentage] = useState(100);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [addOpenings, setAddOpenings] = useState(true);
  // Furniture comes from the plan only (labels inside each room) or is added by hand under each room.
  const [addDetectedFurniture, setAddDetectedFurniture] = useState(true);
  const [importMode, setImportMode] = useState<"replace" | "append">("replace");
  const [uploadPercentage, setUploadPercentage] = useState(0);

  const existingRoomCount = studio.rooms.length;
  const roomsReadyCount = reader.rooms.filter(isRoomReadyToCreate).length;
  const openingCount = useMemo(() => {
    let totalOpenings = 0;
    reader.openingsByRoom.forEach((openings, reviewKey) => {
      const room = reader.rooms.find((candidate) => candidate.reviewKey === reviewKey);
      if (room && isRoomReadyToCreate(room)) totalOpenings += openings.length;
    });
    return totalOpenings;
  }, [reader.openingsByRoom, reader.rooms]);
  const scheduleCodeCount = Object.keys(reader.openingSchedule).length;
  const furnitureCount = reader.furniture.filter((item) => {
    const room = reader.rooms.find((candidate) => candidate.reviewKey === item.roomReviewKey);
    return room !== undefined && isRoomReadyToCreate(room);
  }).length;
  const isBusy = reader.status.phase === "reading" || uploadMutation.isPending;

  useEffect(() => {
    const closeOnEscape = (keyboardEvent: KeyboardEvent) => {
      if (keyboardEvent.key === "Escape" && !uploadMutation.isPending) onClose();
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [onClose, uploadMutation.isPending]);

  const pickFile = (selectedFile: File | undefined) => {
    if (selectedFile) void reader.loadFile(selectedFile);
  };

  const handleDrop = (dragEvent: ReactDragEvent<HTMLDivElement>) => {
    dragEvent.preventDefault();
    setIsDraggingFile(false);
    pickFile(dragEvent.dataTransfer.files[0]);
  };

  // const createRooms = () => {
  // furnitureMode "default": every room gets the standard furniture of its type ("Load studio with default furniture").
  const createRooms = (furnitureMode: "plan" | "default" = "plan") => {
    if (!reader.file || !reader.renderedPage || roomsReadyCount === 0) return;
    const rooms = buildImportedRooms(reader.rooms, {
      millimetresPerPixel: reader.millimetresPerPixel,
      openingsByRoom: reader.openingsByRoom,
      addOpenings,
      addDetectedFurniture,
      furnitureByRoom: reader.furnitureByRoom,
      furnitureMode,
    });
    const savedOpeningCount = rooms.reduce((total, room) => total + room.openings.length, 0);
    const savedFurnitureCount = rooms.reduce((total, room) => total + room.furniture.length, 0);
    setUploadPercentage(0);
    uploadMutation.mutate(
      {
        payload: {
          file: reader.file,
          version: studio.version,
          importMode: existingRoomCount > 0 ? importMode : "replace",
          //////////////////////////CHAGNES STARTED//////////////////////////
          // Labour starts at ₹0: no trade is ticked until the user picks it in the Labour panel (replace only).
          excludedTrades: existingRoomCount > 0 && importMode === "append" ? undefined : allTradeKeys,
          /////////////////////////////CHANGES ENDED//////////////////////////

          addOpenings,
          // The backend keeps this name; it now means "furniture from the plan was added".
          // addSuggestedFurniture: addDetectedFurniture,
          addSuggestedFurniture: addDetectedFurniture || furnitureMode === "default",
          extraction: {
            lengthUnit: reader.detectedLengthUnit,
            millimetresPerPixel: reader.millimetresPerPixel,
            pageNumber: reader.renderedPage.pageNumber,
            pageWidthInPixels: reader.renderedPage.widthInPixels,
            pageHeightInPixels: reader.renderedPage.heightInPixels,
            renderScale: reader.renderedPage.renderScale,
            detectedRoomCount: reader.rooms.length,
            detectedOpeningCount: reader.openingTags.length,
            warnings: reader.warnings,
          },
          rooms,
        },
        onUploadProgress: setUploadPercentage,
      },
      {
        onSuccess: () => {
          const details = [`${rooms.length} room${rooms.length === 1 ? "" : "s"}`];
          if (savedOpeningCount > 0) details.push(`${savedOpeningCount} doors and windows`);
          if (savedFurnitureCount > 0) details.push(`${savedFurnitureCount} furniture units`);
          notifyStudioSuccess("Rooms created", `${details.join(", ")} saved from the floor plan`);
          onClose();
        },
        onError: (uploadError) => notifyStudioError(uploadError, "Failed to upload the floor plan"),
      }
    );
  };

  const statusStyle = STATUS_STYLES[reader.status.tone];
  const StatusIcon = statusStyle.icon;
  const zoomIndex = ZOOM_STEPS.indexOf(zoomPercentage);

  return (
    <div className="fixed inset-0 z-50 flex items-stretch justify-center bg-slate-950/60 p-0 backdrop-blur-sm md:p-4" role="dialog" aria-modal="true" aria-labelledby="floor-plan-dialog-title">
      <div className="flex h-full w-full max-w-[1400px] flex-col overflow-hidden bg-white shadow-2xl md:rounded-2xl">
        <header className="flex items-center gap-3 border-b border-ash-light px-4 py-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-action-primary to-indigo-600 text-white">
            <FileUp size={20} aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 id="floor-plan-dialog-title" className="text-base font-bold text-text-strong">Import floor plan</h2>
            <p className="truncate text-xs text-text-muted">{reader.file ? reader.file.name : `${studio.quoteNo} · ${studio.quoteName}`}</p>
          </div>
          {reader.file && (
            <button type="button" disabled={isBusy}
              //////////////////CHANGES STARTED //////////////////////////
              title={(isBusy) ? "Please wait: the plan is being read or the rooms are being created" : undefined}
              /////////////////////////CHGNES ENDED/////////////////////////
              onClick={() => fileInputReference.current?.click()} className="hidden rounded-lg border border-ash-light px-3 py-2 text-sm font-semibold text-text-main hover:bg-ash-lighter disabled:opacity-50 sm:inline-flex">
              Choose another PDF
            </button>
          )}
          <button type="button" onClick={onClose} disabled={uploadMutation.isPending}
            //////////////////CHANGES STARTED //////////////////////////
            title={(uploadMutation.isPending) ? "Please wait: the rooms are being created" : undefined}
            /////////////////////////CHGNES ENDED/////////////////////////
            className="rounded-lg p-2 text-text-muted hover:bg-ash-lighter hover:text-text-strong disabled:opacity-40" aria-label="Close">
            <X size={20} aria-hidden="true" />
          </button>
          <input
            ref={fileInputReference}
            type="file"
            accept="application/pdf,.pdf"
            className="hidden"
            onChange={(changeEvent) => {
              pickFile(changeEvent.target.files?.[0]);
              changeEvent.target.value = "";
            }}
          />
        </header>

        <div className="grid min-h-0 flex-1 grid-cols-1 overflow-y-auto lg:grid-cols-[minmax(0,1fr)_420px] lg:overflow-hidden">
          <section className="flex h-[55vh] min-w-0 flex-col border-b border-ash-light lg:h-auto lg:min-h-0 lg:border-b-0 lg:border-r">
            {reader.file && (
              <div className="flex flex-wrap items-center gap-2 border-b border-ash-light px-3 py-2">
                <button
                  type="button"
                  disabled={!reader.renderedPage || isBusy}
                  //////////////////CHANGES STARTED //////////////////////////
                  title={(!reader.renderedPage || isBusy) ? !reader.renderedPage ? "Upload a floor plan PDF first" : "Please wait: the plan is being read" : undefined}
                  /////////////////////////CHGNES ENDED/////////////////////////
                  onClick={() => reader.setIsDrawingMode(!reader.isDrawingMode)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold disabled:opacity-50 ${reader.isDrawingMode ? "bg-orange-500 text-white" : "border border-ash-light text-text-main hover:bg-ash-lighter"
                    }`}
                  aria-pressed={reader.isDrawingMode}
                >
                  <PenSquare size={16} aria-hidden="true" /> {reader.isDrawingMode ? "Drag over a room…" : "Draw a room"}
                </button>
                <button
                  type="button"
                  disabled={!reader.renderedPage || isBusy || !reader.canReadWithAi}
                  onClick={() => void reader.extractWithAi()}
                  title="Read this page with AI (Gemini): for scans, messy plans, or when rooms are missing"
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold disabled:opacity-50 ${reader.readMethod === "ai" ? "bg-violet-600 text-white" : "border border-violet-300 text-violet-700 hover:bg-violet-50"
                    }`}
                  aria-pressed={reader.readMethod === "ai"}
                >
                  {aiReadMutation.isPending ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <Sparkles size={16} aria-hidden="true" />} Extract with AI
                </button>
                <button
                  type="button"
                  disabled={!reader.renderedPage || isBusy}
                  onClick={reader.extractNormally}
                  title="Read this page again from the PDF text, without AI"
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold disabled:opacity-50 ${reader.readMethod === "normal" ? "bg-action-primary text-white" : "border border-ash-light text-text-main hover:bg-ash-lighter"
                    }`}
                  aria-pressed={reader.readMethod === "normal"}
                >
                  <FileText size={16} aria-hidden="true" /> Normal extract
                </button>
                <button
                  type="button"
                  disabled={roomsReadyCount === 0 || isBusy}
                  onClick={() => createRooms("default")}
                  title="Creates the rooms with the standard furniture of each room type (living: TV unit, bookshelves, crockery; bedroom: bed, bedside tables, 3 wardrobes and 3 lofts …), whatever furniture the plan shows"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400 px-3 py-1.5 text-sm font-semibold text-emerald-800 hover:bg-emerald-50 disabled:opacity-50"
                >
                  <Sofa size={16} aria-hidden="true" /> No furniture found? Load studio with default furniture
                </button>
                {reader.pageCount > 1 && (
                  <select
                    value={reader.renderedPage?.pageNumber ?? 1}
                    disabled={isBusy}
                    onChange={(changeEvent) => reader.changePage(Number(changeEvent.target.value))}
                    className="rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-sm"
                    aria-label="PDF page"
                  >
                    {Array.from({ length: reader.pageCount }, (_unused, pageIndex) => (
                      <option key={pageIndex + 1} value={pageIndex + 1}>Page {pageIndex + 1}</option>
                    ))}
                  </select>
                )}
                <div className="ml-auto flex items-center gap-1">
                  <button type="button" disabled={zoomIndex <= 0}
                    //////////////////CHANGES STARTED //////////////////////////
                    title={(zoomIndex <= 0) ? "Already at the smallest zoom" : undefined}
                    /////////////////////////CHGNES ENDED/////////////////////////
                    onClick={() => setZoomPercentage(ZOOM_STEPS[Math.max(0, zoomIndex - 1)])} className="rounded-md p-1.5 text-text-muted hover:bg-ash-lighter disabled:opacity-40" aria-label="Zoom out">
                    <ZoomOut size={16} aria-hidden="true" />
                  </button>
                  <span className="w-11 text-center text-xs font-semibold tabular-nums text-text-muted">{zoomPercentage}%</span>
                  <button type="button" disabled={zoomIndex >= ZOOM_STEPS.length - 1}
                    //////////////////CHANGES STARTED //////////////////////////
                    title={(zoomIndex >= ZOOM_STEPS.length - 1) ? "Already at the largest zoom" : undefined}
                    /////////////////////////CHGNES ENDED/////////////////////////
                    onClick={() => setZoomPercentage(ZOOM_STEPS[Math.min(ZOOM_STEPS.length - 1, zoomIndex + 1)])} className="rounded-md p-1.5 text-text-muted hover:bg-ash-lighter disabled:opacity-40" aria-label="Zoom in">
                    <ZoomIn size={16} aria-hidden="true" />
                  </button>
                </div>
                <ul className="flex w-full flex-wrap gap-x-3 gap-y-1 text-[11px] text-text-muted" aria-label="Plan legend">
                  <li className="flex items-center gap-1"><span className="h-2.5 w-3.5 rounded-sm border-2 border-blue-600" /> Room read from plan</li>
                  <li className="flex items-center gap-1"><span className="h-2.5 w-3.5 rounded-sm border-2 border-orange-500" /> Room drawn by you</li>
                  <li className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-orange-500" /> Door</li>
                  <li className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-blue-600" /> Window / ventilator</li>
                  <li className="flex items-center gap-1"><span className="h-2.5 w-2.5 rotate-45 rounded-sm bg-emerald-600" /> Furniture label</li>
                </ul>
              </div>
            )}
            <div className="relative min-h-0 flex-1 overflow-auto bg-slate-100 p-3">
              {!reader.file && (
                <div
                  onDragOver={(dragEvent) => {
                    dragEvent.preventDefault();
                    setIsDraggingFile(true);
                  }}
                  onDragLeave={() => setIsDraggingFile(false)}
                  onDrop={handleDrop}
                  className={`flex h-full min-h-[280px] flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed px-6 text-center transition-colors ${isDraggingFile ? "border-action-primary bg-blue-50" : "border-slate-300 bg-white"
                    }`}
                >
                  <FileUp size={40} className="text-action-primary" aria-hidden="true" />
                  <p className="text-base font-bold text-text-strong">Drop the CAD floor plan PDF here</p>
                  <p className="max-w-md text-sm text-text-muted">Use the PDF exported from AutoCAD. Room names, sizes, furniture labels and the door/window schedule are read from its text. For a scan or a messy plan, use “Extract with AI” after it opens.</p>
                  <button type="button" onClick={() => fileInputReference.current?.click()} className="rounded-lg bg-action-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-action-primary-hover">
                    Choose PDF
                  </button>
                </div>
              )}
              <FloorPlanCanvas reader={reader} zoomPercentage={zoomPercentage} onRoomPicked={reader.setSelectedReviewKey} />
              {reader.status.phase === "reading" && (
                <div className="absolute inset-0 flex items-center justify-center bg-white/70">
                  <span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-text-main shadow">
                    <Loader2 size={16} className="animate-spin" aria-hidden="true" /> {reader.status.message}
                  </span>
                </div>
              )}
            </div>
          </section>

          <aside className="flex flex-col lg:min-h-0">
            <div className={`m-3 mb-0 flex gap-2 rounded-lg border px-3 py-2 text-xs leading-relaxed ${statusStyle.className}`} role="status">
              <StatusIcon size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>{reader.status.message}</span>
            </div>

            <div className="flex items-center justify-between px-3 pb-2 pt-3">
              <h3 className="text-sm font-bold uppercase tracking-wide text-text-muted">Rooms · {reader.rooms.length}</h3>
              <div className="inline-flex rounded-lg border border-ash-light p-0.5 text-xs font-semibold" role="group" aria-label="Units for all rooms">
                {(["feetInches", "millimetre"] as const).map((unit) => (
                  <button
                    key={unit}
                    type="button"
                    onClick={() => reader.setDisplayUnit(unit)}
                    className={`rounded-md px-2.5 py-1 ${reader.displayUnit === unit ? "bg-action-primary text-white" : "text-text-muted hover:text-text-strong"}`}
                    aria-pressed={reader.displayUnit === unit}
                  >
                    {unit === "feetInches" ? "Feet" : "mm"}
                  </button>
                ))}
              </div>
            </div>

            <div className="px-3 pb-3 lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
              <DetectedRoomList reader={reader} />
            </div>

            <div className="space-y-2 border-t border-ash-light px-3 py-3 text-sm">
              <label className="flex items-start gap-2">
                <input type="checkbox" checked={addOpenings} onChange={(changeEvent) => setAddOpenings(changeEvent.target.checked)} className="mt-0.5 h-4 w-4 accent-action-primary" />
                <span className="text-text-main">
                  Add doors and windows found on the plan{" "}
                  <span className="text-text-muted">
                    ({openingCount > 0 ? `${openingCount} found${scheduleCodeCount > 0 ? ", sizes from the plan's schedule" : ""}` : "none found"})
                  </span>
                </span>
              </label>
              <label className="flex items-start gap-2">
                <input type="checkbox" checked={addDetectedFurniture} onChange={(changeEvent) => setAddDetectedFurniture(changeEvent.target.checked)} className="mt-0.5 h-4 w-4 accent-action-primary" />
                <span className="text-text-main">
                  Add the furniture found on the plan{" "}
                  {/* <span className="text-text-muted">({furnitureCount > 0 ? `${furnitureCount} units, standard sizes; change them in the studio` : "none yet: add under each room"})</span> */}
                  <span className="text-text-muted">({furnitureCount > 0 ? `${furnitureCount} units, standard sizes; change them in the studio` : "none found"}; a room with none gets the standard furniture of its type)</span>
                </span>
              </label>
              {existingRoomCount > 0 && (
                <select
                  value={importMode}
                  onChange={(changeEvent) => setImportMode(changeEvent.target.value === "append" ? "append" : "replace")}
                  className="w-full rounded-lg border border-gray-300 bg-white px-2 py-2 text-sm"
                  aria-label="What to do with the existing rooms"
                >
                  <option value="replace">Replace the {existingRoomCount} room{existingRoomCount === 1 ? "" : "s"} now in this studio</option>
                  <option value="append">Add to the existing {existingRoomCount} room{existingRoomCount === 1 ? "" : "s"}</option>
                </select>
              )}
            </div>

            <footer className="sticky bottom-0 flex items-center gap-2 border-t border-ash-light bg-white px-3 py-3">
              {uploadMutation.isPending ? (
                <div className="flex flex-1 items-center gap-2 text-xs font-semibold text-text-muted" aria-live="polite">
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-ash-lighter">
                    <div className="h-full rounded-full bg-action-primary transition-all" style={{ width: `${uploadPercentage}%` }} />
                  </div>
                  {uploadPercentage < 100 ? `Uploading ${uploadPercentage}%` : "Saving rooms…"}
                </div>
              ) : (
                <button type="button" onClick={onClose} className="rounded-lg border border-ash-light px-4 py-2 text-sm font-semibold text-text-main hover:bg-ash-lighter">
                  Cancel
                </button>
              )}
              <button
                type="button"
                disabled={roomsReadyCount === 0 || isBusy}
                //////////////////CHANGES STARTED //////////////////////////
                title={(roomsReadyCount === 0 || isBusy) ? roomsReadyCount === 0 ? "No rooms are ready yet: read the plan (Extract with AI or Normal extract) or draw the rooms" : "Please wait: the plan is being read or the rooms are being created" : undefined}
                /////////////////////////CHGNES ENDED/////////////////////////
                // onClick={createRooms}
                onClick={() => createRooms("plan")}
                className="ml-auto inline-flex items-center gap-2 rounded-lg bg-action-primary px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-action-primary-hover disabled:opacity-50"
              >
                {uploadMutation.isPending && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
                {roomsReadyCount > 0 ? `Create ${roomsReadyCount} room${roomsReadyCount === 1 ? "" : "s"}` : "Create rooms"}
                {roomsReadyCount > 0 && existingRoomCount > 0 && importMode === "replace" ? ` (replaces ${existingRoomCount})` : ""}
              </button>
            </footer>
          </aside>
        </div>
      </div>
    </div>
  );
};


