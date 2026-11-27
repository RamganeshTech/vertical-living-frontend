// // import { createWorker } from "tesseract.js";
// // import type { PlanTextItem } from "./planReader.types";

// // /**
// //  * Last-resort reader for PDFs with no usable embedded text (outlined/flattened text, or scans).
// //  * Runs OCR on the already-rendered page pixels and returns the same shape roomsFromText expects.
// //  */
// // export const recognizePlanText = async (pixels: ImageData): Promise<PlanTextItem[]> => {
// //   const canvas = document.createElement("canvas");
// //   canvas.width = pixels.width;
// //   canvas.height = pixels.height;
// //   canvas.getContext("2d")!.putImageData(pixels, 0, 0);

// //   const worker = await createWorker("eng");
// //   try {
// //     const { data } = await worker.recognize(canvas);
// //     return (data.words ?? [])
// //       .filter((word) => word.text.trim().length > 0)
// //       .map((word) => ({
// //         text: word.text.trim(),
// //         centreX: (word.bbox.x0 + word.bbox.x1) / 2,
// //         centreY: (word.bbox.y0 + word.bbox.y1) / 2,
// //         fontSize: word.bbox.y1 - word.bbox.y0,
// //         angleDegrees: 0, // OCR only reads horizontal/near-horizontal text reliably
// //         isUsedForRoom: false,
// //       }));
// //   } finally {
// //     await worker.terminate();
// //   }
// // };



// import { createWorker } from "tesseract.js";
// import type { PlanTextItem } from "./planReader.types";

// /**
//  * Last-resort reader for PDFs with no usable embedded text (outlined/flattened text, or scans).
//  * Runs OCR on the already-rendered page pixels and returns the same shape roomsFromText expects.
//  */
// export const recognizePlanText = async (pixels: ImageData): Promise<PlanTextItem[]> => {
//   const canvas = document.createElement("canvas");
//   canvas.width = pixels.width;
//   canvas.height = pixels.height;
//   canvas.getContext("2d")!.putImageData(pixels, 0, 0);

//   const worker = await createWorker("eng");
//   try {
//     const { data } = await worker.recognize(canvas, {}, { blocks: true });
//     const words = (data.blocks ?? []).flatMap((block) =>
//       block.paragraphs.flatMap((paragraph) => paragraph.lines.flatMap((line) => line.words))
//     );
//     return words
//       .filter((word) => word.text.trim().length > 0)
//       .map((word) => ({
//         text: word.text.trim(),
//         centreX: (word.bbox.x0 + word.bbox.x1) / 2,
//         centreY: (word.bbox.y0 + word.bbox.y1) / 2,
//         fontSize: word.bbox.y1 - word.bbox.y0,
//         angleDegrees: 0, // OCR only reads horizontal/near-horizontal text reliably
//         isUsedForRoom: false,
//       }));
//   } finally {
//     await worker.terminate();
//   }
// };