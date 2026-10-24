// new/wallTextures.ts
import * as THREE from "three";

export interface WallLook {
    color: string; // multiplies the texture, so textures that carry their own colour use white
    roughness: number;
    map?: THREE.Texture;
    bumpMap?: THREE.Texture;
    bumpScale?: number;
}

const cache = new Map<string, WallLook>();

const seeded = (seed: number) => () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** amount > 0 mixes the colour toward white, amount < 0 toward black */
const shade = (hex: string, amount: number) => {
    const value = parseInt(hex.replace("#", ""), 16);
    const target = amount > 0 ? 255 : 0, strength = Math.abs(amount);
    const mix = (channel: number) => Math.round(channel + (target - channel) * strength);
    return `rgb(${mix((value >> 16) & 255)},${mix((value >> 8) & 255)},${mix(value & 255)})`;
};

const makeCanvas = (width: number, height: number) => {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    return { canvas, ctx: canvas.getContext("2d")! };
};

/** one repeat of the canvas covers tileWidthMm x tileHeightMm on the wall */
const toTexture = (canvas: HTMLCanvasElement, tileWidthMm: number, tileHeightMm: number, holdsColor: boolean) => {
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(1000 / tileWidthMm, 1000 / tileHeightMm); // wall UVs are in metres
    texture.anisotropy = 8;
    if (holdsColor) texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
};

const noiseCanvas = (size: number, cells: number, random: () => number) => {
    const small = makeCanvas(cells, cells);
    const image = small.ctx.createImageData(cells, cells);
    for (let i = 0; i < image.data.length; i += 4) {
        image.data[i] = image.data[i + 1] = image.data[i + 2] = 90 + random() * 120;
        image.data[i + 3] = 255;
    }
    small.ctx.putImageData(image, 0, 0);
    const { canvas, ctx } = makeCanvas(size, size);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(small.canvas, 0, 0, size, size);
    return canvas;
};

/* ---------- texture paint: soft stucco ---------- */
function texturePaint(color: string): WallLook {
    const size = 256;
    const noise = noiseCanvas(size, 64, seeded(11));
    const { canvas, ctx } = makeCanvas(size, size);
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, size, size);
    ctx.globalCompositeOperation = "overlay";
    ctx.globalAlpha = 0.45;
    ctx.drawImage(noise, 0, 0);
    return { color: "#ffffff", roughness: 0.95, map: toTexture(canvas, 400, 400, true), bumpMap: toTexture(noise, 400, 400, false), bumpScale: 2 };
}

/* ---------- wallpaper: damask, botanical, geometric, stripes ---------- */
function wallpaper(color: string, pattern: string): WallLook {
    const size = 512;
    const { canvas, ctx } = makeCanvas(size, size);
    const motif = shade(color, 0.24), line = shade(color, -0.2);
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, size, size);

    // draws a shape at the tile and at all eight neighbours, so the repeat has no seams
    const around = (draw: (dx: number, dy: number) => void) => {
        for (const dx of [-size, 0, size]) for (const dy of [-size, 0, size]) draw(dx, dy);
    };
    const dot = (x: number, y: number, radius: number) => { ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.fill(); };
    let tileMm = 500;

    if (pattern === "stripes") {
        tileMm = 200;
        ctx.fillStyle = shade(color, -0.07);
        ctx.fillRect(0, 0, size / 2, size);
        ctx.fillStyle = motif;
        ctx.fillRect(size / 2 - 6, 0, 12, size);
        ctx.fillRect(0, 0, 6, size);
        ctx.fillRect(size - 6, 0, 6, size);
    } else if (pattern === "geometric") {
        tileMm = 400;
        ctx.strokeStyle = line;
        ctx.lineWidth = 6;
        ctx.fillStyle = motif;
        ctx.beginPath();
        ctx.moveTo(size / 2, 0); ctx.lineTo(size, size / 2); ctx.lineTo(size / 2, size); ctx.lineTo(0, size / 2);
        ctx.closePath();
        ctx.stroke();
        const inner = 90;
        ctx.beginPath();
        ctx.moveTo(size / 2, size / 2 - inner); ctx.lineTo(size / 2 + inner, size / 2); ctx.lineTo(size / 2, size / 2 + inner); ctx.lineTo(size / 2 - inner, size / 2);
        ctx.closePath();
        ctx.fill();
        around((dx, dy) => dot(dx, dy, 20));
    } else if (pattern === "botanical") {
        ctx.strokeStyle = line;
        ctx.lineWidth = 5;
        ctx.fillStyle = motif;
        const leaf = (x: number, y: number, angle: number, length: number) => {
            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(angle);
            ctx.beginPath();
            ctx.ellipse(length / 2, 0, length / 2, length / 5, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
        };
        around((dx, dy) => {
            for (const stemX of [140, 396]) {
                ctx.beginPath();
                ctx.moveTo(stemX + dx, dy);
                ctx.lineTo(stemX + dx, size + dy);
                ctx.stroke();
                for (let i = 0; i < 5; i++) {
                    const y = 50 + i * 100 + (stemX > 200 ? 50 : 0);
                    leaf(stemX + dx, y + dy, i % 2 ? -0.9 : -2.25, 90);
                }
            }
        });
    } else {
        // damask: a teardrop with two side scrolls, with a smaller copy at the tile corners
        ctx.fillStyle = motif;
        ctx.strokeStyle = line;
        ctx.lineWidth = 4;
        const damask = (cx: number, cy: number, scale: number) => {
            ctx.beginPath();
            ctx.moveTo(cx, cy - 150 * scale);
            ctx.bezierCurveTo(cx + 70 * scale, cy - 60 * scale, cx + 60 * scale, cy + 80 * scale, cx, cy + 150 * scale);
            ctx.bezierCurveTo(cx - 60 * scale, cy + 80 * scale, cx - 70 * scale, cy - 60 * scale, cx, cy - 150 * scale);
            ctx.fill();
            ctx.stroke();
            for (const side of [-1, 1]) {
                ctx.beginPath();
                ctx.ellipse(cx + side * 85 * scale, cy + 30 * scale, 28 * scale, 75 * scale, side * 0.5, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
            }
            dot(cx, cy - 175 * scale, 14 * scale);
        };
        around((dx, dy) => { damask(size / 2 + dx, size / 2 + dy, 1); damask(dx, dy, 0.8); });
    }
    return { color: "#ffffff", roughness: 0.85, map: toTexture(canvas, tileMm, tileMm, true) };
}

/* ---------- wall tiles: tile size comes from the pattern key, for example "t300x600" ---------- */
function wallTile(color: string, pattern?: string): WallLook {
    const match = /t(\d+)x(\d+)/.exec(pattern ?? "");
    const tileWidth = match ? +match[1] : 300, tileHeight = match ? +match[2] : 600;
    const width = Math.round(tileWidth * 0.8), height = Math.round(tileHeight * 0.8), grout = 4;
    const random = seeded(3);
    const { canvas, ctx } = makeCanvas(width, height);
    const bump = makeCanvas(width, height);

    const glaze = ctx.createLinearGradient(0, 0, width, height);
    glaze.addColorStop(0, shade(color, 0.07));
    glaze.addColorStop(1, shade(color, -0.06));
    ctx.fillStyle = glaze;
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = shade(color, -0.12);
    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.25;
    for (let vein = 0; vein < 4; vein++) {
        ctx.beginPath();
        ctx.moveTo(random() * width, 0);
        ctx.bezierCurveTo(random() * width, height * 0.3, random() * width, height * 0.7, random() * width, height);
        ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = "#cfcbc3"; // grout
    ctx.lineWidth = grout;
    ctx.strokeRect(0, 0, width, height);

    bump.ctx.fillStyle = "#fff";
    bump.ctx.fillRect(0, 0, width, height);
    bump.ctx.strokeStyle = "#000"; // grout sits lower than the tile face
    bump.ctx.lineWidth = grout;
    bump.ctx.strokeRect(0, 0, width, height);

    return { color: "#ffffff", roughness: 0.22, map: toTexture(canvas, tileWidth, tileHeight, true), bumpMap: toTexture(bump.canvas, tileWidth, tileHeight, false), bumpScale: 3 };
}

/* ---------- fluted panel: vertical rounded ribs ---------- */
function flutedPanel(color: string): WallLook {
    const flutes = 4, flute = 64, width = flutes * flute, height = 64;
    const { canvas, ctx } = makeCanvas(width, height);
    const bump = makeCanvas(width, height);
    for (let i = 0; i < flutes; i++) {
        const x = i * flute;
        const fill = (target: CanvasRenderingContext2D, stops: [number, string][]) => {
            const gradient = target.createLinearGradient(x, 0, x + flute, 0);
            stops.forEach(([at, stopColor]) => gradient.addColorStop(at, stopColor));
            target.fillStyle = gradient;
            target.fillRect(x, 0, flute, height);
        };
        fill(ctx, [[0, shade(color, -0.3)], [0.35, shade(color, 0.1)], [0.6, shade(color, 0.06)], [1, shade(color, -0.32)]]);
        fill(bump.ctx, [[0, "#000"], [0.5, "#fff"], [1, "#000"]]);
    }
    return { color: "#ffffff", roughness: 0.5, map: toTexture(canvas, 120, 120, true), bumpMap: toTexture(bump.canvas, 120, 120, false), bumpScale: 3 };
}

/* ---------- wood panelling: vertical planks with grain, knots and gaps ---------- */
function woodPanelling(color: string): WallLook {
    const random = seeded(7), size = 512, planks = 4, plankWidth = size / planks;
    const { canvas, ctx } = makeCanvas(size, size);
    const bump = makeCanvas(size, size);
    bump.ctx.fillStyle = "#fff";
    bump.ctx.fillRect(0, 0, size, size);

    for (let plank = 0; plank < planks; plank++) {
        const left = plank * plankWidth;
        ctx.fillStyle = shade(color, (random() - 0.5) * 0.18);
        ctx.fillRect(left, 0, plankWidth, size);

        for (let grain = 0; grain < 26; grain++) {
            const startX = left + 6 + random() * (plankWidth - 12);
            const cycles = 1 + Math.floor(random() * 3), phase = random() * Math.PI * 2;
            ctx.strokeStyle = shade(color, -0.3);
            ctx.globalAlpha = 0.1 + random() * 0.18;
            ctx.lineWidth = 1 + random();
            ctx.beginPath();
            for (let y = 0; y <= size; y += 8) {
                const x = startX + 3 * Math.sin((2 * Math.PI * cycles * y) / size + phase);
                if (y === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
            }
            ctx.stroke();
        }
        ctx.globalAlpha = 1;

        if (random() > 0.4) {
            const knotX = left + 30 + random() * (plankWidth - 60), knotY = 100 + random() * 300;
            for (let ring = 3; ring >= 1; ring--) {
                ctx.fillStyle = shade(color, -0.1 * (4 - ring));
                ctx.beginPath();
                ctx.ellipse(knotX, knotY, 5 * ring, 11 * ring, 0, 0, Math.PI * 2);
                ctx.fill();
            }
        }
        ctx.fillStyle = shade(color, -0.6); // gap between planks
        ctx.fillRect(left, 0, 3, size);
        bump.ctx.fillStyle = "#000";
        bump.ctx.fillRect(left, 0, 3, size);
    }
    return { color: "#ffffff", roughness: 0.55, map: toTexture(canvas, 480, 480, true), bumpMap: toTexture(bump.canvas, 480, 480, false), bumpScale: 1.5 };
}

/** the look for one wall layer. Textures are built once per type, pattern and colour, then reused. */
export function wallLook(layerType: string, color: string, pattern?: string): WallLook {
    const key = `${layerType}|${pattern ?? ""}|${color}`;
    const cached = cache.get(key);
    if (cached) return cached;

    let look: WallLook;
    switch (layerType) {
        case "texture": look = texturePaint(color); break;
        case "wallpaper": look = wallpaper(color, pattern ?? "damask"); break;
        case "tile": look = wallTile(color, pattern); break;
        case "fluted": look = flutedPanel(color); break;
        case "wood": look = woodPanelling(color); break;
        default: look = { color, roughness: 0.92 }; // paint: flat colour
    }
    cache.set(key, look);
    return look;
}