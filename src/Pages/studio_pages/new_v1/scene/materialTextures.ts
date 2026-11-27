// materialTextures.ts
//  used to show the textues in the furnitures for different plywood and laminate selection

import * as THREE from "three";

const MAX_TILE_SIDE = 1024;
const CROP_FRACTION = 0.88; // drops the border and label edges of a product photo
const cache = new Map<string, Promise<THREE.CanvasTexture | null>>();

//////////////////////////////CHANGES STARTED////////////////////////////
// Tiles that have finished loading (null = the picture could not be loaded), so a rebuild can use them at once
// instead of waiting for a promise.
const loadedTiles = new Map<string, THREE.CanvasTexture | null>();

/** The tile for a picture URL if it has already loaded; undefined while it is still loading or not asked for yet. */
export const getLoadedMaterialTexture = (url: string): THREE.CanvasTexture | null | undefined => (url ? loadedTiles.get(url) : null);
///////////////////////////////CHAGNES ENDED////////////////////////////////////




// const loadImage = (url: string): Promise<HTMLImageElement> =>
//   new Promise((resolve, reject) => {
//     const image = new Image();
//     image.crossOrigin = "anonymous"; // the image host must allow this (CORS), or WebGL cannot use the picture
//     image.onload = () => resolve(image);
//     image.onerror = () => reject(new Error("Could not load the texture image"));
//     image.src = url;
//   });


// const loadImage = (url: string): Promise<HTMLImageElement> =>
//   new Promise((resolve, reject) => {
//     const image = new Image();
//     image.crossOrigin = "anonymous";
//     image.onload = () => {
//       console.log("✅ Image loaded successfully:", url);
//       resolve(image);
//     };
//     image.onerror = (event) => {
//       console.error("❌ Image load failed:", url, event);
//       reject(new Error("Could not load the texture image"));
//     };
//     image.src = url;
//   });



const loadImage = (url: string): Promise<HTMLImageElement> =>
  fetch(url, { mode: "cors" })
    .then((response) => {
      console.log("load image is getting called ")
      if (!response.ok) {
        throw new Error(`Texture fetch failed: ${response.status} ${url}`);
      }
      return response.blob();
    })
    .then(
      (blob) =>
        new Promise<HTMLImageElement>((resolve, reject) => {
          const objectUrl = URL.createObjectURL(blob);
          const image = new Image();
          image.onload = () => {
            console.log("✅ Image loaded successfully:", url);
            URL.revokeObjectURL(objectUrl);
            resolve(image);
          };
          image.onerror = (event) => {
            console.error("❌ Image load failed:", url, event);
            URL.revokeObjectURL(objectUrl);
            reject(new Error("Could not load the texture image"));
          };
          image.src = objectUrl;
        })
    )
    .catch((err) => {
      console.error("❌ Image load failed:", url, err);
      throw err;
    });

/** Centre-cropped, shrunk and mirrored 2×2, so the tile always repeats without a visible seam. */
const makeSeamlessTile = (image: HTMLImageElement): HTMLCanvasElement => {
  const side = Math.min(image.naturalWidth, image.naturalHeight) * CROP_FRACTION;
  const sourceX = (image.naturalWidth - side) / 2;
  const sourceY = (image.naturalHeight - side) / 2;
  const half = Math.min(MAX_TILE_SIDE / 2, Math.floor(side));
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = half * 2;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas is not available");
  const drawQuarter = (flipX: boolean, flipY: boolean) => {
    context.save();
    context.translate(flipX ? half * 2 : 0, flipY ? half * 2 : 0);
    context.scale(flipX ? -1 : 1, flipY ? -1 : 1);
    context.drawImage(image, sourceX, sourceY, side, side, 0, 0, half, half);
    context.restore();
  };
  drawQuarter(false, false);
  drawQuarter(true, false);
  drawQuarter(false, true);
  drawQuarter(true, true);
  return canvas;
};

/** The prepared tile for a picture URL (cached). Resolves to null when the picture cannot be loaded, so the plain colour is used. */
export const loadMaterialTexture = (url: string): Promise<THREE.CanvasTexture | null> => {
  if (!url) return Promise.resolve(null);
  let pending = cache.get(url);
  if (!pending) {
    pending = loadImage(url)
      .then((image) => {
        const texture = new THREE.CanvasTexture(makeSeamlessTile(image));
        texture.colorSpace = THREE.SRGBColorSpace; // on three older than r152 use texture.encoding = THREE.sRGBEncoding
        texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
        texture.anisotropy = 8;
        //////////////////////////////CHANGES STARTED////////////////////////////
        loadedTiles.set(url, texture);
///////////////////////////////CHAGNES ENDED////////////////////////////////////

        return texture;
      })
      //////////////////////////////CHANGES STARTED////////////////////////////
      // .catch(() => null);
      .catch(() => {
        loadedTiles.set(url, null);
        return null;
      });
///////////////////////////////CHAGNES ENDED////////////////////////////////////
    cache.set(url, pending);
  }
  return pending;
};

/** A small fixed "random" number from text, so a panel keeps the same look on every redraw. */
const seededUnit = (key: string, salt: number): number => {
  let hash = 2166136261 ^ salt;
  for (let index = 0; index < key.length; index += 1) {
    hash ^= key.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return ((hash >>> 0) % 10000) / 10000;
};

export interface PanelTextureOptions {
  widthMm: number;
  heightMm: number;
  /** Any stable text for this panel (item id + face), used for its own offset. */
  key: string;
  /** How much real board one tile picture covers. */
  sampleSizeMm?: number;
}

/** One copy of the tile for one panel: real-world scale, grain along the long side, its own offset. */
// export const texturePanel = (tile: THREE.Texture, options: PanelTextureOptions): THREE.Texture => {
//   const texture = tile.clone();
//   const sample = options.sampleSizeMm ?? 600;
//   const isTall = options.heightMm > options.widthMm;
//   texture.center.set(0.5, 0.5);
//   texture.rotation = isTall ? Math.PI / 2 : 0; // assumes the grain in the picture runs left to right
//   texture.repeat.set((isTall ? options.heightMm : options.widthMm) / sample, (isTall ? options.widthMm : options.heightMm) / sample);
//   texture.offset.set(seededUnit(options.key, 1), seededUnit(options.key, 2));
//   texture.needsUpdate = true;
//   return texture;
// };


export const texturePanel = (tile: THREE.Texture, options: PanelTextureOptions): THREE.Texture => {
  const texture = tile.clone();
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  const sample = options.sampleSizeMm ?? 600;
  const isTall = options.heightMm > options.widthMm;
  texture.center.set(0.5, 0.5);
  texture.rotation = isTall ? Math.PI / 2 : 0;
  texture.repeat.set((isTall ? options.heightMm : options.widthMm) / sample, (isTall ? options.widthMm : options.heightMm) / sample);
  texture.offset.set(seededUnit(options.key, 1), seededUnit(options.key, 2));
  texture.needsUpdate = true;
  return texture;
};

export const disposeMaterialTextures = () => {
  cache.forEach((pending) => void pending.then((texture) => texture?.dispose()));
  cache.clear();
  //////////////////////////////CHANGES STARTED////////////////////////////
  loadedTiles.clear();
///////////////////////////////CHAGNES ENDED////////////////////////////////////
};