// wallfittings.ts 
import type { DarkPixelGrid, DetectedRoom, PixelBox, PlanPixelMap, WallFitResult } from "./planReader.types";

/** The pixel data of a rendered page (an ImageData, or the same shape in tests). */
export interface RenderedPagePixels {
  width: number;
  height: number;
  data: Uint8ClampedArray;
}

const DARKNESS_THRESHOLD = 140;
const MAXIMUM_GRID_SIDE = 1400;
const EDGE_SAMPLE_COUNT = 20;

const isDarkPixel = (pixels: RenderedPagePixels, pixelIndex: number): boolean => {
  const byteIndex = pixelIndex * 4;
  return pixels.data[byteIndex] * 0.3 + pixels.data[byteIndex + 1] * 0.59 + pixels.data[byteIndex + 2] * 0.11 < DARKNESS_THRESHOLD;
};

/** 1 for every dark pixel of the page; used to find the gap in a wall where a door or window is. */
export const buildPlanPixelMap = (pixels: RenderedPagePixels): PlanPixelMap => {
  const darkPixels = new Uint8Array(pixels.width * pixels.height);
  for (let pixelIndex = 0; pixelIndex < darkPixels.length; pixelIndex += 1) {
    if (isDarkPixel(pixels, pixelIndex)) darkPixels[pixelIndex] = 1;
  }
  return { width: pixels.width, height: pixels.height, darkPixels };
};

/** Dark pixels on a grid of at most ~1400 cells a side, thickened by one cell so thin wall lines are found. */
export const buildDarkPixelGrid = (pixelMap: PlanPixelMap): DarkPixelGrid => {
  const cellSize = Math.max(1, Math.ceil(Math.max(pixelMap.width, pixelMap.height) / MAXIMUM_GRID_SIDE));
  const columnCount = Math.floor(pixelMap.width / cellSize);
  const rowCount = Math.floor(pixelMap.height / cellSize);
  const rawCells = new Uint8Array(columnCount * rowCount);
  for (let pixelY = 0; pixelY < rowCount * cellSize; pixelY += 1) {
    const gridRowStart = Math.floor(pixelY / cellSize) * columnCount;
    for (let pixelX = 0; pixelX < columnCount * cellSize; pixelX += 1) {
      if (pixelMap.darkPixels[pixelY * pixelMap.width + pixelX]) rawCells[gridRowStart + Math.floor(pixelX / cellSize)] = 1;
    }
  }
  const darkCells = new Uint8Array(columnCount * rowCount);
  for (let row = 0; row < rowCount; row += 1) {
    for (let column = 0; column < columnCount; column += 1) {
      if (!rawCells[row * columnCount + column]) continue;
      for (let rowOffset = -1; rowOffset <= 1; rowOffset += 1) {
        const neighbourRow = row + rowOffset;
        if (neighbourRow < 0 || neighbourRow >= rowCount) continue;
        for (let columnOffset = -1; columnOffset <= 1; columnOffset += 1) {
          const neighbourColumn = column + columnOffset;
          if (neighbourColumn >= 0 && neighbourColumn < columnCount) darkCells[neighbourRow * columnCount + neighbourColumn] = 1;
        }
      }
    }
  }
  return { cellSize, columnCount, rowCount, darkCells };
};

const isDarkCell = (grid: DarkPixelGrid, column: number, row: number): number =>
  column >= 0 && column < grid.columnCount && row >= 0 && row < grid.rowCount ? grid.darkCells[row * grid.columnCount + column] : 0;

/** How much of a rectangle's outline lies on dark (wall) cells. 0 to 1; the weakest side counts extra. */
export const scoreRectangleOnWalls = (grid: DarkPixelGrid, centreX: number, centreY: number, boxWidth: number, boxHeight: number): number => {
  const left = Math.round(centreX - boxWidth / 2);
  const right = Math.round(centreX + boxWidth / 2);
  const top = Math.round(centreY - boxHeight / 2);
  const bottom = Math.round(centreY + boxHeight / 2);
  const sideScores = [0, 0, 0, 0];
  for (let sampleIndex = 0; sampleIndex < EDGE_SAMPLE_COUNT; sampleIndex += 1) {
    const fraction = sampleIndex / (EDGE_SAMPLE_COUNT - 1);
    const sampleX = Math.round(centreX - boxWidth / 2 + fraction * boxWidth);
    const sampleY = Math.round(centreY - boxHeight / 2 + fraction * boxHeight);
    sideScores[0] += isDarkCell(grid, sampleX, top);
    sideScores[1] += isDarkCell(grid, sampleX, bottom);
    sideScores[2] += isDarkCell(grid, left, sampleY);
    sideScores[3] += isDarkCell(grid, right, sampleY);
  }
  const normalisedScores = sideScores.map((sideScore) => sideScore / EDGE_SAMPLE_COUNT);
  const averageScore = normalisedScores.reduce((total, sideScore) => total + sideScore, 0) / 4;
  return averageScore * 0.6 + Math.min(...normalisedScores) * 0.4;
};

interface GridPlacement {
  score: number;
  centreX: number;
  centreY: number;
  boxWidth: number;
  boxHeight: number;
  isTurned: boolean;
}

interface PlacementSearch {
  room: DetectedRoom;
  millimetresPerCell: number;
  stepInCells: number;
  fixedStart: { centreX: number; centreY: number; isTurned: boolean } | null;
  alreadyPlaced: GridPlacement[];
  searchReach: number;
}

const roomCentreInCells = (room: DetectedRoom, grid: DarkPixelGrid): { centreX: number; centreY: number } => {
  if (room.labelPosition) return { centreX: room.labelPosition.x / grid.cellSize, centreY: room.labelPosition.y / grid.cellSize };
  const box = room.box;
  if (!box) return { centreX: 0, centreY: 0 };
  return { centreX: (box.left + box.right) / 2 / grid.cellSize, centreY: (box.top + box.bottom) / 2 / grid.cellSize };
};

const findBestPlacement = (grid: DarkPixelGrid, search: PlacementSearch): GridPlacement => {
  const { room, millimetresPerCell, stepInCells, fixedStart, alreadyPlaced, searchReach } = search;
  const start = fixedStart ?? roomCentreInCells(room, grid);
  let bestPlacement: GridPlacement = { score: -1, centreX: start.centreX, centreY: start.centreY, boxWidth: 0, boxHeight: 0, isTurned: false };
  const turnOptions = fixedStart ? [fixedStart.isTurned] : [false, true];
  for (const isTurned of turnOptions) {
    const boxWidth = (isTurned ? room.depth : room.width) / millimetresPerCell;
    const boxHeight = (isTurned ? room.width : room.depth) / millimetresPerCell;
    const reachX = fixedStart ? 3 : boxWidth * searchReach;
    const reachY = fixedStart ? 3 : boxHeight * searchReach;
    for (let offsetX = -reachX; offsetX <= reachX; offsetX += stepInCells) {
      for (let offsetY = -reachY; offsetY <= reachY; offsetY += stepInCells) {
        const centreX = start.centreX + offsetX;
        const centreY = start.centreY + offsetY;
        let score = scoreRectangleOnWalls(grid, centreX, centreY, boxWidth, boxHeight) * (isTurned ? 0.97 : 1);
        if (alreadyPlaced.length > 0) {
          let overlapArea = 0;
          for (const placed of alreadyPlaced) {
            const overlapX = Math.min(centreX + boxWidth / 2, placed.centreX + placed.boxWidth / 2) - Math.max(centreX - boxWidth / 2, placed.centreX - placed.boxWidth / 2);
            const overlapY = Math.min(centreY + boxHeight / 2, placed.centreY + placed.boxHeight / 2) - Math.max(centreY - boxHeight / 2, placed.centreY - placed.boxHeight / 2);
            if (overlapX > 0 && overlapY > 0) overlapArea += overlapX * overlapY;
          }
          score -= (0.9 * overlapArea) / (boxWidth * boxHeight);
        }
        if (score > bestPlacement.score) bestPlacement = { score, centreX, centreY, boxWidth, boxHeight, isTurned };
      }
    }
  }
  return bestPlacement;
};

/**
 * Moves each room box (and tries it turned 90°) until its outline sits on the walls, and fine-tunes the scale.
 * Rooms are changed in place: `box`, `wallFitScore`, and width/depth swapped when the turned box fits better.
 */
export const fitRoomsToWalls = (
  grid: DarkPixelGrid,
  rooms: DetectedRoom[],
  initialMillimetresPerPixel: number,
  scaleSpread: number,
  searchReach: number
): WallFitResult => {
  const roomsToFit = rooms.filter((room) => room.width > 0 && room.depth > 0 && (room.labelPosition !== null || room.box !== null));
  if (roomsToFit.length === 0 || !initialMillimetresPerPixel) return { millimetresPerPixel: initialMillimetresPerPixel, averageScore: 0 };

  let bestScale = { totalScore: -Infinity, scaleFactor: 1, placements: [] as GridPlacement[] };
  for (let scaleFactor = 1 - scaleSpread; scaleFactor <= 1 + scaleSpread + 1e-9; scaleFactor += scaleSpread / 5) {
    const millimetresPerCell = initialMillimetresPerPixel * scaleFactor * grid.cellSize;
    let totalScore = 0;
    const placements = roomsToFit.map((room) => {
      const placement = findBestPlacement(grid, { room, millimetresPerCell, stepInCells: 2, fixedStart: null, alreadyPlaced: [], searchReach });
      totalScore += placement.score;
      return placement;
    });
    if (totalScore > bestScale.totalScore) bestScale = { totalScore, scaleFactor, placements };
  }

  const millimetresPerCell = initialMillimetresPerPixel * bestScale.scaleFactor * grid.cellSize;
  const alreadyPlaced: GridPlacement[] = [];
  const fittingOrder = roomsToFit.map((_room, roomIndex) => roomIndex).sort((first, second) => bestScale.placements[second].score - bestScale.placements[first].score);
  for (const roomIndex of fittingOrder) {
    const room = roomsToFit[roomIndex];
    let placement = findBestPlacement(grid, { room, millimetresPerCell, stepInCells: 2, fixedStart: null, alreadyPlaced, searchReach });
    const refinedPlacement = findBestPlacement(grid, {
      room,
      millimetresPerCell,
      stepInCells: 1,
      fixedStart: { centreX: placement.centreX, centreY: placement.centreY, isTurned: placement.isTurned },
      alreadyPlaced,
      searchReach,
    });
    if (refinedPlacement.score >= placement.score) placement = refinedPlacement;
    alreadyPlaced.push(placement);
    if (placement.isTurned) {
      const originalWidth = room.width;
      room.width = room.depth;
      room.depth = originalWidth;
    }
    room.wallFitScore = Math.round(placement.score * 100) / 100;
    room.box = {
      left: (placement.centreX - placement.boxWidth / 2) * grid.cellSize,
      top: (placement.centreY - placement.boxHeight / 2) * grid.cellSize,
      right: (placement.centreX + placement.boxWidth / 2) * grid.cellSize,
      bottom: (placement.centreY + placement.boxHeight / 2) * grid.cellSize,
    };
  }
  return { millimetresPerPixel: initialMillimetresPerPixel * bestScale.scaleFactor, averageScore: bestScale.totalScore / roomsToFit.length };
};

/** The room's box on the page: its fitted box, or one drawn around its label from the scale. */
export const roomBoxOnPage = (room: DetectedRoom, millimetresPerPixel: number): PixelBox | null => {
  if (room.box) return room.box;
  if (room.labelPosition && millimetresPerPixel && room.width && room.depth) {
    const halfWidth = room.width / millimetresPerPixel / 2;
    const halfHeight = room.depth / millimetresPerPixel / 2;
    return {
      left: room.labelPosition.x - halfWidth,
      top: room.labelPosition.y - halfHeight,
      right: room.labelPosition.x + halfWidth,
      bottom: room.labelPosition.y + halfHeight,
    };
  }
  return null;
};
