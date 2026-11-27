

//  usefloorplanreader.ts 
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
////////////////////////////////CHANGES STARTED/////////////////////////////////////////
// import { recognizePlanText } from "../planReader/ocrTextReader";   (OCR removed: tesseract.js can be uninstalled)
// import { analyseAiFloorPlan } from "../planReader/aiPlanReader";

// import type { AiFloorPlanResult } from "../planReader/aiPlanReader";

import type { FloorPlanAnalysis } from "../planReader/floorPlanAnalysis";
import { standardFurnitureWidth } from "../planReader/furnitureTextReader";
import { FURNITURE_CATALOG } from "../catalog/furnitureCatalog";
///////////////////////////////CHANGES ENDED////////////////////////////////////////////////
import type { PDFDocumentProxy } from "pdfjs-dist";
import { analyseFloorPlanPage } from "../planReader/floorPlanAnalysis";
import { parseTypedLength } from "../planReader/lengthParsing";
import type { LengthDisplayUnit } from "../planReader/lengthParsing";
import { assignOpeningsToRooms } from "../planReader/openingReader";
import { openPdfDocument, renderPdfPage } from "../planReader/pdfPageReader";
////////////////////////////////CHANGES STARTED/////////////////////////////////////////
import type { AssignedOpening, DetectedFurniture, DetectedRoom, OpeningSchedule, OpeningTag, PixelBox, PlanPixelMap, PlanTextItem } from "../planReader/planReader.types";
///////////////////////////////CHANGES ENDED////////////////////////////////////////////////
import { roomBoxOnPage } from "../planReader/wallFitting";
import { analyseAiFloorPlan, type AiFloorPlanResult } from "../planReader/aiPlanReader";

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

////////////////////////////////CHANGES STARTED/////////////////////////////////////////
/** How the rooms on screen were read: "normal" = pdf.js text of the PDF, "ai" = Gemini through the backend. */
export type FloorPlanReadMethod = "normal" | "ai";

export interface FloorPlanReaderOptions {
  /** Sends the page image to the backend and returns Gemini's answer ("Extract with AI"). */
  readWithAi?: (pageImage: Blob, pageNumber: number) => Promise<AiFloorPlanResult>;
}

/** The page as it was read, kept so "Normal extract" and "Extract with AI" can read it again without re-rendering. */
interface LastReadPage {
  pageNumber: number;
  textItems: PlanTextItem[];
  pixels: ImageData;
}

/** A copy of a text item with its "used" flag cleared, so the page can be read again from the start. */
const freshTextItem = (item: PlanTextItem): PlanTextItem => ({ ...item, isUsedForRoom: false });

/** The page pixels as a JPEG for the AI (smaller than PNG; the plan stays sharp enough at 2200 px). */
const pageImageOf = (pixels: ImageData): Promise<Blob> =>
  new Promise((resolve, reject) => {
    const canvas = document.createElement("canvas");
    canvas.width = pixels.width;
    canvas.height = pixels.height;
    const context = canvas.getContext("2d");
    if (!context) return reject(new Error("This browser cannot prepare the plan image"));
    context.putImageData(pixels, 0, 0);
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Could not prepare the plan image"))), "image/jpeg", 0.88);
  });
///////////////////////////////CHANGES ENDED////////////////////////////////////////////////

/**
 * Everything the floor-plan review popup needs: reading the PDF, the detected rooms and openings,
 * and the user's edits. The canvas element is owned by the popup and passed in through `canvasReference`.
 */
////////////////////////////////CHANGES STARTED/////////////////////////////////////////
export const useFloorPlanReader = (options: FloorPlanReaderOptions = {}) => {
  const { readWithAi } = options;
///////////////////////////////CHANGES ENDED////////////////////////////////////////////////
  const canvasReference = useRef<HTMLCanvasElement | null>(null);
  const pdfDocumentReference = useRef<PDFDocumentProxy | null>(null);
  const nextReviewKeyReference = useRef(1);
  ////////////////////////////////CHANGES STARTED/////////////////////////////////////////
  const nextFurnitureKeyReference = useRef(1);
  const lastPageReference = useRef<LastReadPage | null>(null);
  const [furniture, setFurniture] = useState<DetectedFurniture[]>([]);
  const [readMethod, setReadMethod] = useState<FloorPlanReadMethod>("normal");
  ///////////////////////////////CHANGES ENDED////////////////////////////////////////////////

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

  ////////////////////////////////CHANGES STARTED/////////////////////////////////////////
  /** Puts one reading of the page (normal or AI) on screen. */
  const applyAnalysis = useCallback((analysis: FloorPlanAnalysis, method: FloorPlanReadMethod) => {
    nextReviewKeyReference.current = analysis.rooms.reduce((highest, room) => Math.max(highest, room.reviewKey), 0) + 1;
    nextFurnitureKeyReference.current = analysis.furniture.reduce((highest, item) => Math.max(highest, item.furnitureKey), 0) + 1;
    setRooms(analysis.rooms);
    setFurniture(analysis.furniture);
    setOpeningTags(analysis.openingTags);
    setOpeningSchedule(analysis.openingSchedule);
    setPixelMap(analysis.pixelMap);
    setMillimetresPerPixel(analysis.millimetresPerPixel);
    setDetectedLengthUnit(analysis.lengthUnit);
    setDisplayUnit(analysis.lengthUnit);
    setWarnings(analysis.warnings);
    setReadMethod(method);
    setSelectedReviewKey(null);
    const roomsWithSizes = analysis.rooms.filter((room) => room.width > 0).length;
    const furnitureText = analysis.furniture.length > 0 ? ` ${analysis.furniture.length} furniture found inside the rooms.` : " No furniture labels found; add furniture under each room if needed.";
    const methodText = method === "ai" ? "with AI" : "from the PDF text";
    setStatus(
      analysis.status === "roomsRead"
        ? {
          phase: "ready",
          tone: "success",
          message: `${roomsWithSizes} rooms read ${methodText}.${furnitureText} Check each box sits in its room and fix anything off. If rooms are missing or wrong, try ${method === "ai" ? "Normal extract" : "Extract with AI"}.`,
        }
        : {
          phase: "ready",
          tone: "warning",
          message: method === "ai"
            ? "The AI could not read room sizes on this page. Try Normal extract, or use “Draw a room”, drag over each room, then type its width and depth."
            : "No readable room sizes in this PDF's text (it may be a scan or the text may be drawn as lines). Click “Extract with AI”, or use “Draw a room”.",
        }
    );
  }, []);

  /** "Normal extract": reads the page again from the PDF text (pdf.js), with no AI. */
  const extractNormally = useCallback(() => {
    const lastPage = lastPageReference.current;
    if (!lastPage) return;
    applyAnalysis(analyseFloorPlanPage(lastPage.textItems.map(freshTextItem), lastPage.pixels), "normal");
  }, [applyAnalysis]);

  /** "Extract with AI": sends the page image to the backend (Gemini) and shows its rooms and furniture for review. */
  const extractWithAi = useCallback(async () => {
    const lastPage = lastPageReference.current;
    if (!lastPage || !readWithAi) return;
    setStatus({ phase: "reading", tone: "neutral", message: "Reading the plan with AI… this can take up to a minute." });
    try {
      const aiResult = await readWithAi(await pageImageOf(lastPage.pixels), lastPage.pageNumber);
      applyAnalysis(analyseAiFloorPlan(aiResult, lastPage.textItems.map(freshTextItem), lastPage.pixels, 1, 1), "ai");
    } catch (aiError) {
      setStatus({
        phase: "ready",
        tone: "danger",
        message: `${aiError instanceof Error ? aiError.message : "AI extraction failed"}. The rooms on screen are unchanged; try again or use Normal extract.`,
      });
    }
  }, [applyAnalysis, readWithAi]);
  ///////////////////////////////CHANGES ENDED////////////////////////////////////////////////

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
      ////////////////////////////////CHANGES STARTED/////////////////////////////////////////
      // OCR (tesseract.js) is removed: a plan with no text is read with "Extract with AI" instead.
      lastPageReference.current = { pageNumber, textItems: page.textItems, pixels: page.pixels };
      setRenderedPage({ pageNumber, renderScale: page.renderScale, widthInPixels: page.pageWidthInPixels, heightInPixels: page.pageHeightInPixels });
      applyAnalysis(analyseFloorPlanPage(page.textItems.map(freshTextItem), page.pixels), "normal");
      ///////////////////////////////CHANGES ENDED////////////////////////////////////////////////
    } catch (readError) {
      setStatus({ phase: "failed", tone: "danger", message: `Could not read page ${pageNumber}: ${readError instanceof Error ? readError.message : "unknown error"}` });
    }
  ////////////////////////////////CHANGES STARTED/////////////////////////////////////////
  }, [applyAnalysis]);
  ///////////////////////////////CHANGES ENDED////////////////////////////////////////////////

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
      ////////////////////////////////CHANGES STARTED/////////////////////////////////////////
      setFurniture([]);
      lastPageReference.current = null;
      ///////////////////////////////CHANGES ENDED////////////////////////////////////////////////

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
    ////////////////////////////////CHANGES STARTED/////////////////////////////////////////
    setFurniture((currentFurniture) => currentFurniture.filter((item) => item.roomReviewKey !== reviewKey));
    ///////////////////////////////CHANGES ENDED////////////////////////////////////////////////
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
    ////////////////////////////////CHANGES STARTED/////////////////////////////////////////
    setFurniture([]);
    lastPageReference.current = null;
    ///////////////////////////////CHANGES ENDED////////////////////////////////////////////////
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

  ////////////////////////////////CHANGES STARTED/////////////////////////////////////////
  /** Adds a furniture to a room by hand (standard size; the plan gives no furniture sizes). */
  const addFurniture = useCallback((roomReviewKey: number, furnitureType: string) => {
    const catalogEntry = FURNITURE_CATALOG[furnitureType];
    if (!catalogEntry) return;
    const furnitureKey = nextFurnitureKeyReference.current;
    nextFurnitureKeyReference.current += 1;
    setFurniture((currentFurniture) => [
      ...currentFurniture,
      { furnitureKey, roomReviewKey, furnitureType, label: catalogEntry.displayName, position: null, width: standardFurnitureWidth(furnitureType), source: "addedByUser" },
    ]);
  }, []);

  const removeFurniture = useCallback((furnitureKey: number) => {
    setFurniture((currentFurniture) => currentFurniture.filter((item) => item.furnitureKey !== furnitureKey));
  }, []);

  /** Changes what a found label is (e.g. "BED" read as a queen bed → king bed). */
  const changeFurnitureType = useCallback((furnitureKey: number, furnitureType: string) => {
    if (!FURNITURE_CATALOG[furnitureType]) return;
    setFurniture((currentFurniture) => currentFurniture.map((item) => (item.furnitureKey === furnitureKey ? { ...item, furnitureType, width: standardFurnitureWidth(furnitureType) } : item)));
  }, []);

  const furnitureByRoom: Map<number, DetectedFurniture[]> = useMemo(() => {
    const byRoom = new Map<number, DetectedFurniture[]>();
    for (const item of furniture) byRoom.set(item.roomReviewKey, [...(byRoom.get(item.roomReviewKey) ?? []), item]);
    return byRoom;
  }, [furniture]);
  ///////////////////////////////CHANGES ENDED////////////////////////////////////////////////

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
    ////////////////////////////////CHANGES STARTED/////////////////////////////////////////
    furniture,
    furnitureByRoom,
    addFurniture,
    removeFurniture,
    changeFurnitureType,
    readMethod,
    canReadWithAi: Boolean(readWithAi),
    extractNormally,
    extractWithAi,
    ///////////////////////////////CHANGES ENDED////////////////////////////////////////////////

    setDisplayUnit,
    setIsDrawingMode,
    setSelectedReviewKey,
  };
};

export type FloorPlanReader = ReturnType<typeof useFloorPlanReader>;
