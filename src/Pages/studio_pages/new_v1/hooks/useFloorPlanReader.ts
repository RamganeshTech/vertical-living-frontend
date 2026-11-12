import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { analyseFloorPlanPage } from "../planReader/floorPlanAnalysis";
import { parseTypedLength } from "../planReader/lengthParsing";
import type { LengthDisplayUnit } from "../planReader/lengthParsing";
import { assignOpeningsToRooms } from "../planReader/openingReader";
import { openPdfDocument, renderPdfPage } from "../planReader/pdfPageReader";
import type { AssignedOpening, DetectedRoom, OpeningSchedule, OpeningTag, PixelBox, PlanPixelMap } from "../planReader/planReader.types";
import { roomBoxOnPage } from "../planReader/wallFitting";

export type FloorPlanReaderPhase = "waitingForFile" | "reading" | "ready" | "failed";

export interface FloorPlanReaderStatus {
  phase: FloorPlanReaderPhase;
  tone: "neutral" | "success" | "warning" | "danger";
  message: string;
}

export interface RenderedPageDetails {
  pageNumber: number;
  renderScale: number;
  widthInPixels: number;
  heightInPixels: number;
}

const MAXIMUM_PDF_SIZE_IN_BYTES = 25 * 1024 * 1024;
const MINIMUM_DRAWN_BOX_PIXELS = 8;

const isPdfFile = (file: File): boolean => file.type === "application/pdf" || /\.pdf$/i.test(file.name);

/**
 * Everything the floor-plan review popup needs: reading the PDF, the detected rooms and openings,
 * and the user's edits. The canvas element is owned by the popup and passed in through `canvasReference`.
 */
export const useFloorPlanReader = () => {
  const canvasReference = useRef<HTMLCanvasElement | null>(null);
  const pdfDocumentReference = useRef<PDFDocumentProxy | null>(null);
  const nextReviewKeyReference = useRef(1);

  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [renderedPage, setRenderedPage] = useState<RenderedPageDetails | null>(null);
  const [rooms, setRooms] = useState<DetectedRoom[]>([]);
  const [openingTags, setOpeningTags] = useState<OpeningTag[]>([]);
  const [openingSchedule, setOpeningSchedule] = useState<OpeningSchedule>({});
  const [pixelMap, setPixelMap] = useState<PlanPixelMap | null>(null);
  const [millimetresPerPixel, setMillimetresPerPixel] = useState(0);
  const [displayUnit, setDisplayUnit] = useState<LengthDisplayUnit>("feetInches");
  const [detectedLengthUnit, setDetectedLengthUnit] = useState<"feetInches" | "millimetre">("feetInches");
  const [warnings, setWarnings] = useState<string[]>([]);
  const [isDrawingMode, setIsDrawingMode] = useState(false);
  const [selectedReviewKey, setSelectedReviewKey] = useState<number | null>(null);
  const [status, setStatus] = useState<FloorPlanReaderStatus>({
    phase: "waitingForFile",
    tone: "neutral",
    message: "Upload the architect's PDF exported from AutoCAD. Room names and sizes are read exactly as written on the plan.",
  });

  const destroyPdfDocument = useCallback(() => {
    const pdfDocument = pdfDocumentReference.current;
    pdfDocumentReference.current = null;
    if (pdfDocument) void pdfDocument.destroy();
  }, []);

  useEffect(() => destroyPdfDocument, [destroyPdfDocument]);

  const readPage = useCallback(async (pageNumber: number) => {
    const pdfDocument = pdfDocumentReference.current;
    const canvas = canvasReference.current;
    if (!pdfDocument || !canvas) return;
    setStatus({ phase: "reading", tone: "neutral", message: `Reading page ${pageNumber}…` });
    setSelectedReviewKey(null);
    setIsDrawingMode(false);
    try {
      const page = await renderPdfPage(pdfDocument, pageNumber, canvas);
      // Let the "Reading" message paint before the wall scan, which takes a moment on large plans.
      await new Promise((resolve) => window.setTimeout(resolve, 20));
      const analysis = analyseFloorPlanPage(page.textItems, page.pixels);
      const highestKey = analysis.rooms.reduce((highest, room) => Math.max(highest, room.reviewKey), 0);
      nextReviewKeyReference.current = highestKey + 1;
      setRenderedPage({ pageNumber, renderScale: page.renderScale, widthInPixels: page.pageWidthInPixels, heightInPixels: page.pageHeightInPixels });
      setRooms(analysis.rooms);
      setOpeningTags(analysis.openingTags);
      setOpeningSchedule(analysis.openingSchedule);
      setPixelMap(analysis.pixelMap);
      setMillimetresPerPixel(analysis.millimetresPerPixel);
      setDetectedLengthUnit(analysis.lengthUnit);
      setDisplayUnit(analysis.lengthUnit);
      setWarnings(analysis.warnings);
      const roomsWithSizes = analysis.rooms.filter((room) => room.width > 0).length;
      setStatus(
        analysis.status === "roomsRead"
          ? {
              phase: "ready",
              tone: "success",
              message: `${roomsWithSizes} rooms read from the drawing. Sizes are exactly as written; boxes are fitted to the walls. Check each box sits in its room, fix anything off, then create the rooms.`,
            }
          : {
              phase: "ready",
              tone: "warning",
              message: "This page has no readable room sizes (it may be a scan). Use “Draw a room”, drag over each room, then type its width and depth.",
            }
      );
    } catch (readError) {
      setStatus({ phase: "failed", tone: "danger", message: `Could not read page ${pageNumber}: ${readError instanceof Error ? readError.message : "unknown error"}` });
    }
  }, []);

  const loadFile = useCallback(
    async (selectedFile: File) => {
      if (!isPdfFile(selectedFile)) {
        setStatus({ phase: "failed", tone: "danger", message: "Only PDF floor plans are accepted. Export the plan from AutoCAD as a PDF." });
        return;
      }
      if (selectedFile.size > MAXIMUM_PDF_SIZE_IN_BYTES) {
        setStatus({ phase: "failed", tone: "danger", message: "This PDF is larger than 25 MB. Export only the floor plan sheet." });
        return;
      }
      destroyPdfDocument();
      setFile(selectedFile);
      setRooms([]);
      setRenderedPage(null);
      setStatus({ phase: "reading", tone: "neutral", message: "Opening the PDF…" });
      try {
        const pdfDocument = await openPdfDocument(selectedFile);
        pdfDocumentReference.current = pdfDocument;
        setPageCount(pdfDocument.numPages);
        await readPage(1);
      } catch (openError) {
        setStatus({
          phase: "failed",
          tone: "danger",
          message: `Could not open this PDF${openError instanceof Error && openError.message ? ` (${openError.message})` : ""}. Try exporting it again from AutoCAD.`,
        });
      }
    },
    [destroyPdfDocument, readPage]
  );

  const changePage = useCallback((pageNumber: number) => void readPage(pageNumber), [readPage]);

  const updateRoom = useCallback((reviewKey: number, changes: Partial<Pick<DetectedRoom, "name" | "roomKind" | "isSelected">>) => {
    setRooms((currentRooms) => currentRooms.map((room) => (room.reviewKey === reviewKey ? { ...room, ...changes } : room)));
  }, []);

  /**
   * Sets a typed width or depth. On a plan with no scale yet, the first drawn room with a typed size sets the
   * scale and every other drawn box gets an estimated size. Returns false when the text is not a length.
   */
  const commitRoomSize = useCallback(
    (reviewKey: number, sizeField: "width" | "depth", typedText: string): boolean => {
      const lengthInMillimetres = parseTypedLength(typedText);
      if (!lengthInMillimetres) return false;
      const editedRoom = rooms.find((room) => room.reviewKey === reviewKey);
      if (!editedRoom) return false;
      const isFirstScale = !millimetresPerPixel && editedRoom.box !== null && sizeField === "width";
      const scale = isFirstScale && editedRoom.box ? lengthInMillimetres / (editedRoom.box.right - editedRoom.box.left) : millimetresPerPixel;
      const nextRooms = rooms.map((room): DetectedRoom => {
        if (room.reviewKey === reviewKey) {
          const changedRoom: DetectedRoom = { ...room, [sizeField]: lengthInMillimetres };
          if (room.source === "nameOnly" || room.source === "estimatedFromScale") changedRoom.source = "editedByUser";
          if (scale && changedRoom.box && changedRoom.width && changedRoom.depth) {
            changedRoom.box = {
              left: changedRoom.box.left,
              top: changedRoom.box.top,
              right: changedRoom.box.left + changedRoom.width / scale,
              bottom: changedRoom.box.top + changedRoom.depth / scale,
            };
          }
          if (changedRoom.width && changedRoom.depth) changedRoom.isSelected = true;
          return changedRoom;
        }
        if (isFirstScale && room.box && !room.width) {
          return {
            ...room,
            width: Math.round(((room.box.right - room.box.left) * scale) / 10) * 10,
            depth: Math.round(((room.box.bottom - room.box.top) * scale) / 10) * 10,
            source: "estimatedFromScale",
            isSelected: true,
          };
        }
        return room;
      });
      setRooms(nextRooms);
      if (isFirstScale) setMillimetresPerPixel(scale);
      return true;
    },
    [rooms, millimetresPerPixel]
  );

  const swapRoomSize = useCallback((reviewKey: number) => {
    setRooms((currentRooms) =>
      currentRooms.map((room) => {
        if (room.reviewKey !== reviewKey) return room;
        const box = room.box;
        const turnedBox: PixelBox | null = box
          ? (() => {
              const centreX = (box.left + box.right) / 2;
              const centreY = (box.top + box.bottom) / 2;
              const halfWidth = (box.bottom - box.top) / 2;
              const halfHeight = (box.right - box.left) / 2;
              return { left: centreX - halfWidth, top: centreY - halfHeight, right: centreX + halfWidth, bottom: centreY + halfHeight };
            })()
          : null;
        return { ...room, width: room.depth, depth: room.width, box: turnedBox };
      })
    );
  }, []);

  const removeRoom = useCallback((reviewKey: number) => {
    setRooms((currentRooms) => currentRooms.filter((room) => room.reviewKey !== reviewKey));
    setSelectedReviewKey((currentKey) => (currentKey === reviewKey ? null : currentKey));
  }, []);

  /** Adds a room the user dragged on the plan. Its size is worked out from the scale when the scale is known. */
  const addDrawnRoom = useCallback(
    (box: PixelBox) => {
      setIsDrawingMode(false);
      if (box.right - box.left < MINIMUM_DRAWN_BOX_PIXELS || box.bottom - box.top < MINIMUM_DRAWN_BOX_PIXELS) return;
      const reviewKey = nextReviewKeyReference.current;
      nextReviewKeyReference.current += 1;
      setRooms((currentRooms) => [
        ...currentRooms,
        {
          reviewKey,
          name: `Room ${currentRooms.length + 1}`,
          roomKind: "other",
          width: millimetresPerPixel ? Math.round(((box.right - box.left) * millimetresPerPixel) / 10) * 10 : 0,
          depth: millimetresPerPixel ? Math.round(((box.bottom - box.top) * millimetresPerPixel) / 10) * 10 : 0,
          labelPosition: null,
          box,
          source: "drawnByUser",
          isSelected: millimetresPerPixel > 0,
          wallFitScore: null,
        },
      ]);
      setSelectedReviewKey(reviewKey);
    },
    [millimetresPerPixel]
  );

  const moveRoomBox = useCallback((reviewKey: number, box: PixelBox) => {
    setRooms((currentRooms) => currentRooms.map((room) => (room.reviewKey === reviewKey ? { ...room, box } : room)));
  }, []);

  const resetReader = useCallback(() => {
    destroyPdfDocument();
    setFile(null);
    setRooms([]);
    setRenderedPage(null);
    setPixelMap(null);
    setOpeningTags([]);
    setOpeningSchedule({});
    setMillimetresPerPixel(0);
    setWarnings([]);
    setStatus({ phase: "waitingForFile", tone: "neutral", message: "Upload the architect's PDF exported from AutoCAD." });
  }, [destroyPdfDocument]);

  const openingsByRoom: Map<number, AssignedOpening[]> = useMemo(
    () => assignOpeningsToRooms(rooms, openingTags, openingSchedule, millimetresPerPixel, pixelMap),
    [rooms, openingTags, openingSchedule, millimetresPerPixel, pixelMap]
  );

  const boxForRoom = useCallback((room: DetectedRoom) => roomBoxOnPage(room, millimetresPerPixel), [millimetresPerPixel]);

  return {
    canvasReference,
    file,
    pageCount,
    renderedPage,
    rooms,
    openingTags,
    openingSchedule,
    openingsByRoom,
    millimetresPerPixel,
    displayUnit,
    detectedLengthUnit,
    warnings,
    isDrawingMode,
    selectedReviewKey,
    status,
    loadFile,
    changePage,
    updateRoom,
    commitRoomSize,
    swapRoomSize,
    removeRoom,
    addDrawnRoom,
    moveRoomBox,
    resetReader,
    boxForRoom,
    setDisplayUnit,
    setIsDrawingMode,
    setSelectedReviewKey,
  };
};

export type FloorPlanReader = ReturnType<typeof useFloorPlanReader>;
