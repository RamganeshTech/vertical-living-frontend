// pdfpagereader.ts
import { getDocument, GlobalWorkerOptions } from "pdfjs-dist";
import type { PDFDocumentProxy } from "pdfjs-dist";
// import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import PdfWorker from "pdfjs-dist/build/pdf.worker.min.mjs?worker";

import type { PlanTextItem } from "./planReader.types";
import { toPlanTextItems } from "./planTextItems";

// GlobalWorkerOptions.workerSrc = pdfWorkerUrl;



// Bundled by Vite as a worker chunk (.js), so no separate .mjs file is requested in production.
// workerPort can only be set once, so guard against a second assignment.
if (!GlobalWorkerOptions.workerPort) {
  GlobalWorkerOptions.workerPort = new PdfWorker();
}

/** Longest side of the rendered page in pixels; enough detail for wall scanning without using too much memory. */
const RENDERED_LONGEST_SIDE = 2200;
const MAXIMUM_RENDER_SCALE = 3;

export interface RenderedPdfPage {
  pageNumber: number;
  renderScale: number;
  pageWidthInPixels: number;
  pageHeightInPixels: number;
  textItems: PlanTextItem[];
  pixels: ImageData;
}

export const openPdfDocument = async (file: File): Promise<PDFDocumentProxy> => {
  const fileBytes = new Uint8Array(await file.arrayBuffer());
  return getDocument({ data: fileBytes }).promise;
};

/**
 * Draws one page on the canvas (white background) and returns its text with positions in canvas pixels.
 * Each text position is the centre of the text, and its angle tells horizontal from vertical labels.
 */
export const renderPdfPage = async (pdfDocument: PDFDocumentProxy, pageNumber: number, canvas: HTMLCanvasElement): Promise<RenderedPdfPage> => {
  const page = await pdfDocument.getPage(pageNumber);
  try {
    const unscaledViewport = page.getViewport({ scale: 1 });
    const renderScale = Math.min(MAXIMUM_RENDER_SCALE, RENDERED_LONGEST_SIDE / Math.max(unscaledViewport.width, unscaledViewport.height));
    const viewport = page.getViewport({ scale: renderScale });
    canvas.width = Math.round(viewport.width);
    canvas.height = Math.round(viewport.height);
    const drawingContext = canvas.getContext("2d", { willReadFrequently: true });
    if (!drawingContext) throw new Error("This browser cannot draw the floor plan");
    drawingContext.fillStyle = "#ffffff";
    drawingContext.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: drawingContext, viewport }).promise;

    const textContent = await page.getTextContent();
    const textItems: PlanTextItem[] = toPlanTextItems(textContent.items, viewport.transform, renderScale);
    return {
      pageNumber,
      renderScale,
      pageWidthInPixels: canvas.width,
      pageHeightInPixels: canvas.height,
      textItems,
      pixels: drawingContext.getImageData(0, 0, canvas.width, canvas.height),
    };
  } finally {
    page.cleanup();
  }
};
