
// export interface PlanTextItem {
    //     str: string;
    //     x: number;   // centre of the text, in canvas pixels
    //     y: number;
    //     fs: number;  // font size in pixels
    //     ang: number; // rotation in degrees
    //       _room?: boolean; // set when this text is a room size, so the door/window reader skips it
    
    // }

    // readPlanPage.ts
    import { pdfjsLib } from "./pdfSetup";
export interface PlanTextItem {
    text: string;
    centerX: number;   // centre of the text, in canvas pixels
    centerY: number;
    fontSize: number;  // font size in pixels
    rotationDeg: number; // rotation in degrees
    isRoomSize?: boolean; // set when this text is a room size, so the door/window reader skips it
}

export async function readPlanPage(file: File, pageNo = 1) {
    const canvas = document.createElement("canvas");

    const data = await file.arrayBuffer();
    const doc = await pdfjsLib.getDocument({ data }).promise;
    const page = await doc.getPage(pageNo);

    // draw the page, at most ~2200px on the long side
    const baseViewport = page.getViewport({ scale: 1 });
    const scale = Math.min(3, 2200 / Math.max(baseViewport.width, baseViewport.height));
    const viewport = page.getViewport({ scale });
    canvas.width = Math.round(viewport.width);
    canvas.height = Math.round(viewport.height);
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport }).promise;

    // read every text string with its position, same maths as the HTML
    const textContent = await page.getTextContent();
    const items: PlanTextItem[] = [];
    for (const textItem of textContent.items) {
        if (!("str" in textItem) || !textItem.str.trim()) continue;
        const matrix = pdfjsLib.Util.transform(viewport.transform, textItem.transform);
        const fontSize = Math.hypot(matrix[2], matrix[3]);
        const dirLength = Math.hypot(matrix[0], matrix[1]);
        if (!fontSize || !dirLength) continue;
        const dirX = matrix[0] / dirLength, dirY = matrix[1] / dirLength;
        const upX = -matrix[2] / fontSize, upY = -matrix[3] / fontSize;
        const textWidth = textItem.width * scale;
        items.push({
            text: textItem.str,
            centerX: matrix[4] + (dirX * textWidth) / 2 + upX * fontSize * 0.35,
            centerY: matrix[5] + (dirY * textWidth) / 2 + upY * fontSize * 0.35,
            fontSize,
            rotationDeg: Math.round((Math.atan2(dirY, dirX) * 180) / Math.PI),
        });
    }
    return { items, width: canvas.width, height: canvas.height, canvas };

}