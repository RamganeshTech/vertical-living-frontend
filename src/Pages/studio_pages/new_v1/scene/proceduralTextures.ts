import { CanvasTexture, NoColorSpace, RepeatWrapping, SRGBColorSpace } from "three";
import type { WallpaperPattern } from "../types/studio.types";

/**
 * Textures drawn in the browser, so the module needs no image files. Every set has a colour map and, where the
 * surface has relief, a normal map and a roughness map. `worldWidth`/`worldHeight` give the size in mm that one
 * repeat of the texture covers; geometry UVs are in mm, so tiles and planks come out at their real size.
 */
export interface TextureSet {
  map: CanvasTexture;
  normalMap: CanvasTexture | null;
  roughnessMap: CanvasTexture | null;
  worldWidth: number;
  worldHeight: number;
}

/* ------------------------------------------------------------------ */
/* Small helpers                                                       */
/* ------------------------------------------------------------------ */

interface RedGreenBlue {
  red: number;
  green: number;
  blue: number;
}

export const hexToRedGreenBlue = (hexColour: string): RedGreenBlue => {
  const cleaned = hexColour.replace("#", "");
  const fullHex = cleaned.length === 3 ? cleaned.split("").map((character) => character + character).join("") : cleaned.padEnd(6, "0");
  const value = Number.parseInt(fullHex.slice(0, 6), 16);
  return { red: (value >> 16) & 255, green: (value >> 8) & 255, blue: value & 255 };
};

const clampByte = (value: number): number => Math.max(0, Math.min(255, Math.round(value)));

/** Lightens (amount > 0) or darkens (amount < 0) a colour; amount from -1 to 1. */
export const shadeColour = (hexColour: string, amount: number): string => {
  const { red, green, blue } = hexToRedGreenBlue(hexColour);
  const target = amount >= 0 ? 255 : 0;
  const weight = Math.abs(amount);
  const mix = (channel: number) => clampByte(channel + (target - channel) * weight);
  return `rgb(${mix(red)}, ${mix(green)}, ${mix(blue)})`;
};

export const relativeLuminance = (hexColour: string): number => {
  const { red, green, blue } = hexToRedGreenBlue(hexColour);
  return (0.2126 * red + 0.7152 * green + 0.0722 * blue) / 255;
};

/** Deterministic random numbers, so a texture looks the same every time it is drawn. */
const createRandom = (seed: number): (() => number) => {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
};

const noiseFieldCache = new Map<string, Float32Array>();

/**
 * Layered value noise (0..1) over a square of `size` pixels that tiles seamlessly. Each octave repeats every
 * `period` lattice cells. Fields are cached: every colour of a finish reuses the same relief.
 * `stretchY` below 1 makes the noise finer across rows (wood grain); 1 / stretch must be a whole number to stay seamless.
 */
const fractalNoiseField = (size: number, basePeriod: number, octaves: number, seed: number, stretchX = 1, stretchY = 1): Float32Array => {
  const cacheKey = `${size}:${basePeriod}:${octaves}:${seed}:${stretchX}:${stretchY}`;
  const cached = noiseFieldCache.get(cacheKey);
  if (cached) return cached;
  const field = new Float32Array(size * size);
  let totalWeight = 0;
  for (let octave = 0; octave < octaves; octave += 1) {
    const period = basePeriod * 2 ** octave;
    const weight = 0.5 ** octave;
    totalWeight += weight;
    const random = createRandom(seed + octave * 101);
    const lattice = new Float32Array(period * period);
    for (let cell = 0; cell < lattice.length; cell += 1) lattice[cell] = random();
    const stepX = period / size / stretchX;
    const stepY = period / size / stretchY;
    for (let y = 0; y < size; y += 1) {
      const latticeY = y * stepY;
      const row = Math.floor(latticeY);
      const rawFractionY = latticeY - row;
      const fractionY = rawFractionY * rawFractionY * (3 - 2 * rawFractionY);
      const rowOffset = (row % period) * period;
      const nextRowOffset = ((row + 1) % period) * period;
      const fieldRow = y * size;
      for (let x = 0; x < size; x += 1) {
        const latticeX = x * stepX;
        const column = Math.floor(latticeX);
        const rawFractionX = latticeX - column;
        const fractionX = rawFractionX * rawFractionX * (3 - 2 * rawFractionX);
        const wrappedColumn = column % period;
        const nextColumn = (column + 1) % period;
        const topLeft = lattice[rowOffset + wrappedColumn];
        const bottomLeft = lattice[nextRowOffset + wrappedColumn];
        const top = topLeft + (lattice[rowOffset + nextColumn] - topLeft) * fractionX;
        const bottom = bottomLeft + (lattice[nextRowOffset + nextColumn] - bottomLeft) * fractionX;
        field[fieldRow + x] += (top + (bottom - top) * fractionY) * weight;
      }
    }
  }
  for (let pixel = 0; pixel < field.length; pixel += 1) field[pixel] /= totalWeight;
  noiseFieldCache.set(cacheKey, field);
  return field;
};

/** Frees the cached noise fields (called when the last studio scene is disposed). */
export const clearTextureNoiseCache = (): void => noiseFieldCache.clear();

const createCanvas = (width: number, height: number): { canvas: HTMLCanvasElement; context: CanvasRenderingContext2D } => {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("This browser cannot draw textures");
  return { canvas, context };
};

const toTexture = (canvas: HTMLCanvasElement, isColour: boolean): CanvasTexture => {
  const texture = new CanvasTexture(canvas);
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.colorSpace = isColour ? SRGBColorSpace : NoColorSpace;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
};

/** Normal map from a height field (0..1), with seamless wrapping at the edges. */
const normalMapFromHeights = (heights: Float32Array, width: number, height: number, strength: number): HTMLCanvasElement => {
  const { canvas, context } = createCanvas(width, height);
  const image = context.createImageData(width, height);
  const heightAt = (x: number, y: number) => heights[((y + height) % height) * width + ((x + width) % width)];
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const slopeX = (heightAt(x - 1, y) - heightAt(x + 1, y)) * strength;
      const slopeY = (heightAt(x, y - 1) - heightAt(x, y + 1)) * strength;
      const length = Math.hypot(slopeX, slopeY, 1);
      const index = (y * width + x) * 4;
      image.data[index] = clampByte(((slopeX / length) * 0.5 + 0.5) * 255);
      image.data[index + 1] = clampByte(((-slopeY / length) * 0.5 + 0.5) * 255);
      image.data[index + 2] = clampByte(((1 / length) * 0.5 + 0.5) * 255);
      image.data[index + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);
  return canvas;
};

/** Greyscale roughness map (three.js reads the green channel). */
const roughnessMapFromValues = (values: Float32Array, width: number, height: number): HTMLCanvasElement => {
  const { canvas, context } = createCanvas(width, height);
  const image = context.createImageData(width, height);
  for (let pixel = 0; pixel < width * height; pixel += 1) {
    const value = clampByte(values[pixel] * 255);
    image.data[pixel * 4] = value;
    image.data[pixel * 4 + 1] = value;
    image.data[pixel * 4 + 2] = value;
    image.data[pixel * 4 + 3] = 255;
  }
  context.putImageData(image, 0, 0);
  return canvas;
};

/** Paints a height field as colour: base colour, lighter on peaks and darker in hollows. */
const colourFromHeights = (heights: Float32Array, width: number, height: number, baseColour: string, contrast: number): HTMLCanvasElement => {
  const { canvas, context } = createCanvas(width, height);
  const image = context.createImageData(width, height);
  const { red, green, blue } = hexToRedGreenBlue(baseColour);
  for (let pixel = 0; pixel < width * height; pixel += 1) {
    const factor = 1 + (heights[pixel] - 0.5) * contrast;
    image.data[pixel * 4] = clampByte(red * factor);
    image.data[pixel * 4 + 1] = clampByte(green * factor);
    image.data[pixel * 4 + 2] = clampByte(blue * factor);
    image.data[pixel * 4 + 3] = 255;
  }
  context.putImageData(image, 0, 0);
  return canvas;
};

const textureSet = (
  colourCanvas: HTMLCanvasElement,
  normalCanvas: HTMLCanvasElement | null,
  roughnessCanvas: HTMLCanvasElement | null,
  worldWidth: number,
  worldHeight: number
): TextureSet => ({
  map: toTexture(colourCanvas, true),
  normalMap: normalCanvas ? toTexture(normalCanvas, false) : null,
  roughnessMap: roughnessCanvas ? toTexture(roughnessCanvas, false) : null,
  worldWidth,
  worldHeight,
});

/* ------------------------------------------------------------------ */
/* Walls                                                               */
/* ------------------------------------------------------------------ */

/** Emulsion paint: nearly flat, with the faint roller mottle real walls have. */
export const createPaintTextures = (colour: string): TextureSet => {
  const size = 256;
  const heights = fractalNoiseField(size, 8, 4, 11);
  return textureSet(colourFromHeights(heights, size, size, colour, 0.05), normalMapFromHeights(heights, size, size, 0.6), null, 900, 900);
};

/** Sand-finish texture paint: deep relief that catches light. */
export const createTexturePaintTextures = (colour: string): TextureSet => {
  const size = 512;
  const heights = fractalNoiseField(size, 16, 5, 23);
  const sharpened = heights.map((value) => Math.min(1, Math.max(0, (value - 0.5) * 1.8 + 0.5)));
  const roughness = sharpened.map((value) => 0.95 - value * 0.15);
  return textureSet(colourFromHeights(sharpened, size, size, colour, 0.32), normalMapFromHeights(sharpened, size, size, 9), roughnessMapFromValues(roughness, size, size), 600, 600);
};

/** Wallpaper with one of four printed designs; the motif colour is worked out from the background. */
export const createWallpaperTextures = (colour: string, pattern: WallpaperPattern): TextureSet => {
  const size = 512;
  const { canvas, context } = createCanvas(size, size);
  const isDark = relativeLuminance(colour) < 0.45;
  const motifColour = isDark ? shadeColour(colour, 0.35) : shadeColour(colour, -0.28);
  const accentColour = isDark ? "rgb(214, 182, 112)" : "rgb(176, 141, 72)";
  context.fillStyle = colour;
  context.fillRect(0, 0, size, size);
  const random = createRandom(pattern.length * 97);
  const drawWrapped = (drawAt: (offsetX: number, offsetY: number) => void) => {
    for (const offsetX of [-size, 0, size]) for (const offsetY of [-size, 0, size]) drawAt(offsetX, offsetY);
  };

  if (pattern === "stripes") {
    const stripeWidths = [64, 22, 40, 22];
    let x = 0;
    stripeWidths.forEach((stripeWidth, stripeIndex) => {
      context.fillStyle = stripeIndex % 2 === 0 ? colour : motifColour;
      context.fillRect(x, 0, stripeWidth * 2, size);
      x += stripeWidth * 2;
    });
    context.fillStyle = accentColour;
    for (let pinX = 126; pinX < size; pinX += 256) context.fillRect(pinX, 0, 3, size);
  } else if (pattern === "geometric") {
    context.strokeStyle = motifColour;
    context.lineWidth = 7;
    const cell = 128;
    for (let row = -1; row <= size / cell; row += 1) {
      for (let column = -1; column <= size / cell; column += 1) {
        const centreX = column * cell + (row % 2 === 0 ? 0 : cell / 2);
        const centreY = row * cell * 0.87;
        context.beginPath();
        for (let corner = 0; corner <= 6; corner += 1) {
          const angle = (Math.PI / 3) * corner + Math.PI / 6;
          const pointX = centreX + Math.cos(angle) * cell * 0.5;
          const pointY = centreY + Math.sin(angle) * cell * 0.5;
          if (corner === 0) context.moveTo(pointX, pointY);
          else context.lineTo(pointX, pointY);
        }
        context.stroke();
      }
    }
    context.fillStyle = accentColour;
    for (let row = 0; row < 5; row += 1) for (let column = 0; column < 5; column += 1) context.fillRect(column * 128 + 60, row * 111 + 52, 8, 8);
  } else if (pattern === "botanical") {
    const leaves = Array.from({ length: 26 }, () => ({ x: random() * size, y: random() * size, angle: random() * Math.PI * 2, length: 38 + random() * 34, isAccent: random() < 0.22 }));
    for (const leaf of leaves) {
      drawWrapped((offsetX, offsetY) => {
        context.save();
        context.translate(leaf.x + offsetX, leaf.y + offsetY);
        context.rotate(leaf.angle);
        context.fillStyle = leaf.isAccent ? accentColour : motifColour;
        context.beginPath();
        context.moveTo(0, 0);
        context.quadraticCurveTo(leaf.length * 0.5, -leaf.length * 0.32, leaf.length, 0);
        context.quadraticCurveTo(leaf.length * 0.5, leaf.length * 0.32, 0, 0);
        context.fill();
        context.strokeStyle = shadeColour(colour, isDark ? 0.15 : -0.1);
        context.lineWidth = 2;
        context.beginPath();
        context.moveTo(-leaf.length * 0.35, 0);
        context.lineTo(leaf.length * 0.9, 0);
        context.stroke();
        context.restore();
      });
    }
  } else {
    // Damask: mirrored ornament on a half-drop repeat.
    const drawOrnament = (centreX: number, centreY: number, scale: number) => {
      context.save();
      context.translate(centreX, centreY);
      context.scale(scale, scale);
      for (const mirror of [1, -1]) {
        context.save();
        context.scale(mirror, 1);
        context.fillStyle = motifColour;
        context.beginPath();
        context.moveTo(0, -90);
        context.bezierCurveTo(40, -70, 55, -30, 20, -10);
        context.bezierCurveTo(60, 0, 62, 50, 0, 90);
        context.bezierCurveTo(10, 40, 4, 10, 0, 0);
        context.fill();
        context.beginPath();
        context.ellipse(34, -48, 10, 22, -0.6, 0, Math.PI * 2);
        context.fill();
        context.restore();
      }
      context.fillStyle = accentColour;
      context.beginPath();
      context.arc(0, 0, 9, 0, Math.PI * 2);
      context.fill();
      context.restore();
    };
    drawWrapped((offsetX, offsetY) => {
      drawOrnament(128 + offsetX, 128 + offsetY, 1);
      drawOrnament(384 + offsetX, 384 + offsetY, 1);
    });
  }

  // Paper grain on top of the print.
  const grain = fractalNoiseField(size, 32, 3, 71);
  const image = context.getImageData(0, 0, size, size);
  for (let pixel = 0; pixel < size * size; pixel += 1) {
    const factor = 0.97 + grain[pixel] * 0.06;
    image.data[pixel * 4] = clampByte(image.data[pixel * 4] * factor);
    image.data[pixel * 4 + 1] = clampByte(image.data[pixel * 4 + 1] * factor);
    image.data[pixel * 4 + 2] = clampByte(image.data[pixel * 4 + 2] * factor);
  }
  context.putImageData(image, 0, 0);
  return textureSet(canvas, normalMapFromHeights(grain, size, size, 1.2), null, 530, 530);
};

/**
 * A 2 × 2 block of tiles with grout joints. Each tile varies a little in tone; joints are recessed (normal map)
 * and rough, the glaze is glossy (roughness map). Used for wall tiles and every tiled floor.
 */
const createTiledTextures = (
  colour: string,
  tileWidth: number,
  tileHeight: number,
  options: { jointWidth: number; jointColour: string; tileRoughness: number; surface: "plain" | "speckled" | "veined" | "grainy"; seed: number }
): TextureSet => {
  const worldWidth = tileWidth * 2;
  const worldHeight = tileHeight * 2;
  const longestSide = 1024;
  const pixelsPerMillimetre = longestSide / Math.max(worldWidth, worldHeight);
  const width = Math.max(64, Math.round(worldWidth * pixelsPerMillimetre));
  const height = Math.max(64, Math.round(worldHeight * pixelsPerMillimetre));
  const { canvas, context } = createCanvas(width, height);
  const noiseSize = 512;
  const noise = options.surface === "plain" ? null : fractalNoiseField(noiseSize, options.surface === "grainy" ? 48 : 8, 5, options.seed);
  const veinNoise = options.surface === "veined" ? fractalNoiseField(noiseSize, 4, 5, options.seed + 7) : null;
  const noiseIndex = (x: number, y: number) => Math.floor((y / height) * (noiseSize - 1)) * noiseSize + Math.floor((x / width) * (noiseSize - 1));
  const image = context.createImageData(width, height);
  const heights = new Float32Array(width * height);
  const roughness = new Float32Array(width * height);
  const base = hexToRedGreenBlue(colour);
  const joint = hexToRedGreenBlue(options.jointColour);
  const isDark = relativeLuminance(colour) < 0.4;
  const jointPixels = Math.max(1, options.jointWidth * pixelsPerMillimetre);
  const tileShade = [1.0, 0.975, 0.985, 1.012];
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const pixel = y * width + x;
      const localX = x % (width / 2);
      const localY = y % (height / 2);
      const isJoint = localX < jointPixels / 2 || localX > width / 2 - jointPixels / 2 || localY < jointPixels / 2 || localY > height / 2 - jointPixels / 2;
      const tileIndex = (y < height / 2 ? 0 : 2) + (x < width / 2 ? 0 : 1);
      let factor = tileShade[tileIndex];
      let red = base.red;
      let green = base.green;
      let blue = base.blue;
      const noiseValue = noise ? noise[noiseIndex(x, y)] : 0.5;
      if (options.surface === "speckled") factor *= 0.94 + noiseValue * 0.12;
      if (options.surface === "grainy") factor *= 0.9 + noiseValue * 0.2;
      if (veinNoise) {
        const turbulence = veinNoise[noiseIndex(x, y)];
        const vein = Math.abs(Math.sin((x / width) * 6 + (y / height) * 3 + turbulence * 9 + tileIndex));
        const veinStrength = Math.max(0, 1 - vein * 3.2) * 0.75 + Math.max(0, 1 - vein * 12) * 0.2;
        const veinTarget = isDark ? 235 : 120;
        red += (veinTarget - red) * veinStrength;
        green += (veinTarget - green) * veinStrength;
        blue += (veinTarget - blue) * veinStrength;
        factor *= 0.97 + noiseValue * 0.06;
      }
      if (isJoint) {
        red = joint.red;
        green = joint.green;
        blue = joint.blue;
        factor = 1;
      }
      image.data[pixel * 4] = clampByte(red * factor);
      image.data[pixel * 4 + 1] = clampByte(green * factor);
      image.data[pixel * 4 + 2] = clampByte(blue * factor);
      image.data[pixel * 4 + 3] = 255;
      heights[pixel] = isJoint ? 0 : options.surface === "grainy" ? 0.6 + noiseValue * 0.4 : 1;
      roughness[pixel] = isJoint ? 0.95 : options.surface === "grainy" ? Math.min(1, options.tileRoughness + noiseValue * 0.15) : options.tileRoughness;
    }
  }
  context.putImageData(image, 0, 0);
  return textureSet(canvas, normalMapFromHeights(heights, width, height, options.surface === "grainy" ? 6 : 3), roughnessMapFromValues(roughness, width, height), worldWidth, worldHeight);
};

export const createWallTileTextures = (colour: string, tileWidth: number, tileHeight: number): TextureSet =>
  createTiledTextures(colour, tileWidth || 300, tileHeight || 600, { jointWidth: 3, jointColour: "#D9D6D0", tileRoughness: 0.12, surface: "plain", seed: 5 });

/** Wood planks with grain and V-grooves: wall panelling, laminate floors, SPC, door leaves and skirting. */
export const createPlankTextures = (colour: string, plankLength: number, plankWidth: number, options: { isVertical: boolean; grooveDepth: number; seed: number }): TextureSet => {
  const rowsPerTexture = 6;
  const worldAlong = plankLength * 2;
  const worldAcross = plankWidth * rowsPerTexture;
  const textureAlong = 1024;
  const textureAcross = Math.max(128, Math.round((worldAcross / worldAlong) * textureAlong));
  const { canvas, context } = createCanvas(options.isVertical ? textureAcross : textureAlong, options.isVertical ? textureAlong : textureAcross);
  const width = canvas.width;
  const height = canvas.height;
  const grainSize = 512;
  const grain = fractalNoiseField(grainSize, 4, 5, options.seed, 1, 1 / 12); // 12 × finer across the plank, still seamless
  const random = createRandom(options.seed);
  const plankTones = Array.from({ length: rowsPerTexture * 2 }, () => 0.86 + random() * 0.24);
  const rowOffsets = Array.from({ length: rowsPerTexture }, () => random());
  const base = hexToRedGreenBlue(colour);
  const image = context.createImageData(width, height);
  const heights = new Float32Array(width * height);
  const roughness = new Float32Array(width * height);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const along = options.isVertical ? y : x;
      const across = options.isVertical ? x : y;
      const alongLength = options.isVertical ? height : width;
      const acrossLength = options.isVertical ? width : height;
      const rowSize = acrossLength / rowsPerTexture;
      const row = Math.floor(across / rowSize);
      const shiftedAlong = (along + rowOffsets[row] * alongLength) % alongLength;
      const plankIndex = Math.floor(shiftedAlong / (alongLength / 2));
      const isSeam = across % rowSize < 1.5 || shiftedAlong % (alongLength / 2) < 1.5;
      const grainValue = grain[Math.floor((across / acrossLength) * (grainSize - 1)) * grainSize + Math.floor((shiftedAlong / alongLength) * (grainSize - 1))];
      const streak = 0.82 + grainValue * 0.32 + Math.sin(grainValue * 40 + row) * 0.03;
      const factor = isSeam ? 0.55 : streak * plankTones[row * 2 + plankIndex];
      const pixel = y * width + x;
      image.data[pixel * 4] = clampByte(base.red * factor);
      image.data[pixel * 4 + 1] = clampByte(base.green * factor);
      image.data[pixel * 4 + 2] = clampByte(base.blue * factor);
      image.data[pixel * 4 + 3] = 255;
      heights[pixel] = isSeam ? 0 : 0.85 + grainValue * 0.15;
      roughness[pixel] = isSeam ? 0.9 : 0.42 + grainValue * 0.18;
    }
  }
  context.putImageData(image, 0, 0);
  const worldWidth = options.isVertical ? worldAcross : worldAlong;
  const worldHeight = options.isVertical ? worldAlong : worldAcross;
  return textureSet(canvas, normalMapFromHeights(heights, width, height, options.grooveDepth), roughnessMapFromValues(roughness, width, height), worldWidth, worldHeight);
};

/* ------------------------------------------------------------------ */
/* Floors                                                              */
/* ------------------------------------------------------------------ */

export const createVitrifiedTextures = (colour: string, tileWidth: number, tileHeight: number): TextureSet =>
  createTiledTextures(colour, tileWidth || 600, tileHeight || 600, { jointWidth: 2, jointColour: "#BDB8AE", tileRoughness: 0.1, surface: "speckled", seed: 13 });

export const createGlazedVitrifiedTextures = (colour: string, tileWidth: number, tileHeight: number): TextureSet =>
  createTiledTextures(colour, tileWidth || 600, tileHeight || 1200, { jointWidth: 2, jointColour: "#C9C4BA", tileRoughness: 0.06, surface: "veined", seed: 17 });

export const createLargeSlabTextures = (colour: string, slabWidth: number, slabHeight: number): TextureSet =>
  createTiledTextures(colour, slabWidth || 1200, slabHeight || 2400, { jointWidth: 1.5, jointColour: shadeColour(colour, -0.2), tileRoughness: 0.07, surface: "veined", seed: 29 });

export const createAntiSkidTextures = (colour: string, tileWidth: number, tileHeight: number): TextureSet =>
  createTiledTextures(colour, tileWidth || 300, tileHeight || 300, { jointWidth: 3, jointColour: "#8E8A84", tileRoughness: 0.82, surface: "grainy", seed: 31 });

export const createMarbleTextures = (colour: string, tileWidth: number, tileHeight: number): TextureSet =>
  createTiledTextures(colour, tileWidth || 600, tileHeight || 1200, { jointWidth: 1, jointColour: shadeColour(colour, -0.12), tileRoughness: 0.08, surface: "veined", seed: 41 });

/** Granite: crystals of four tones at two sizes, polished. */
export const createGraniteTextures = (colour: string, tileWidth: number, tileHeight: number): TextureSet => {
  const tiled = createTiledTextures(colour, tileWidth || 600, tileHeight || 1200, { jointWidth: 1, jointColour: shadeColour(colour, -0.25), tileRoughness: 0.1, surface: "speckled", seed: 43 });
  const canvas = tiled.map.image as HTMLCanvasElement;
  const context = canvas.getContext("2d");
  if (context) {
    const random = createRandom(43);
    const crystalColours = [shadeColour(colour, -0.55), shadeColour(colour, 0.5), shadeColour(colour, -0.25), "rgb(40, 38, 36)"];
    const crystalCount = Math.round((canvas.width * canvas.height) / 55);
    for (let crystal = 0; crystal < crystalCount; crystal += 1) {
      context.fillStyle = crystalColours[Math.floor(random() * crystalColours.length)];
      const crystalSize = random() < 0.85 ? 1 + random() * 1.5 : 2.5 + random() * 2.5;
      context.globalAlpha = 0.55 + random() * 0.45;
      context.fillRect(random() * canvas.width, random() * canvas.height, crystalSize, crystalSize * (0.6 + random() * 0.8));
    }
    context.globalAlpha = 1;
    tiled.map.needsUpdate = true;
  }
  return tiled;
};

/** Plain solid colour with a faint mottle (ceiling board, plaster, carcass laminate). */
export const createPlainTextures = (colour: string, mottle: number): TextureSet => {
  const size = 128;
  const heights = fractalNoiseField(size, 8, 3, 3);
  return textureSet(colourFromHeights(heights, size, size, colour, mottle), null, null, 800, 800);
};
