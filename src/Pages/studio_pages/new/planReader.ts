import type { PlanTextItem } from "./readPlanPage";

export type Box = [number, number, number, number]; // x1, y1, x2, y2 in canvas pixels

export interface PlanRoom {
  name: string;
  kind: string;
  width: number; // mm, 0 when the plan has no size for it
  depth: number;
  unit: "ft" | "m" | "mm";
  labelPoint: { x: number; y: number };
  boundingBox?: Box;
  sizeSource: "text" | "name" | "est" | "typed";
  origin: "detected" | "drawn";
  fitScore?: number; // how well the box sits on walls, below 0.45 means unsure
  selected: boolean;
}



const FR: Record<string, number> = { "½": 0.5, "¼": 0.25, "¾": 0.75 };
const FTIN = String.raw`(\d{1,3})\s*['’′]\s*-?\s*(?:(\d{1,2}(?:\.\d+)?)\s*([½¼¾])?\s*(?:"|”|″|'')?)?`;
const RE_FT = new RegExp(FTIN + String.raw`\s*[xX×*]\s*` + FTIN);
const RE_MM = /(\d{3,5}(?:\.\d+)?)\s*(mm)?\s*[xX×*]\s*(\d{3,5}(?:\.\d+)?)\s*(mm)?\b/;
const RE_M = /(\d{1,2}\.\d{1,3})\s*m?\s*[xX×*]\s*(\d{1,2}\.\d{1,3})\s*m\b/i;
const SKIP = /\b(size|qty|s\.?no|lift|ots|shaft|duct|corridor|stair|staircase|slab|wide|lintel|sill|scale|loft|note|legend|ventilator|grill|joinery|parking|setback|road|plot|site|fire)\b/i;
const OPEN = /\b(door|window|vent|opening|french|sliding|upvc|frame)\b/i;

const ftin = (f?: string, i?: string, fr?: string) =>
  Math.round(((+(f ?? 0)) * 12 + (+(i ?? 0)) + (FR[fr ?? ""] ?? 0)) * 25.4);

export function parseDim(s: string) {
  let m = s.match(RE_FT);
  if (m) return { a: ftin(m[1], m[2], m[3]), b: ftin(m[4], m[5], m[6]), u: "ft" as const, raw: m[0] };
  m = s.match(RE_M);
  if (m) return { a: Math.round(+m[1] * 1000), b: Math.round(+m[2] * 1000), u: "m" as const, raw: m[0] };
  m = s.match(RE_MM);
  if (m && +m[1] >= 600 && +m[3] >= 600) return { a: Math.round(+m[1]), b: Math.round(+m[3]), u: "mm" as const, raw: m[0] };
  return null;
}

export function kindOf(n: string): string {
  n = n.toLowerCase();
  if (/kitchen|pantry/.test(n)) return "kitchen";
  if (/kid|child|nursery/.test(n)) return "kids";
  if (/bed|guest|master/.test(n)) return "bedroom";
  if (/toilet|bath|wash\s*room|\bwc\b|powder|restroom/.test(n)) return "bath";
  if (/balcon|sit\s*out|deck|terrace|verandah|veranda|portico/.test(n)) return "balcony";
  if (/utility|wash\s*area|service|laundry|store/.test(n)) return "utility";
  if (/pooja|puja|prayer|mandir/.test(n)) return "pooja";
  if (/living|hall|lounge|family|drawing/.test(n)) return "living";
  if (/dining/.test(n)) return "dining";
  if (/foyer|lobby|entrance|entry|passage/.test(n)) return "foyer";
  if (/study|office|work|library/.test(n)) return "study";
  return "other";
}

export function cleanName(raw: string): string {
  let n = raw.replace(/\s+/g, " ").trim().replace(/[:\-–]+$/, "").trim().replace(/\s*[-–]\s*0*(\d+)$/, " $1");
  const map: [RegExp, string][] = [
    [/^m\.?\s*bed(room)?(\s+\d)?$/i, "Master bedroom"],
    [/^c\.?\s*toilet$/i, "Common toilet"],
    [/^m\.?\s*toilet$/i, "Master toilet"],
    [/^bed\s*-?\s*(\d)$/i, "Bedroom $1"],
    [/^bedroom\s*-?\s*(\d)$/i, "Bedroom $1"],
    [/^living\s*\/\s*dining$/i, "Living / dining"],
    [/^dress$/i, "Dress room"],
  ];
  for (const [re, t] of map) if (re.test(n)) return n.replace(re, t);
  n = n.toLowerCase().replace(/\s*\/\s*/g, " / ");
  return (n.charAt(0).toUpperCase() + n.slice(1)).slice(0, 40);
}

const isName = (s: string) => {
  const t = s.trim();
  return (
    t.length >= 3 && t.length <= 28 && /[A-Za-z]{3}/.test(t) && !/\d['’]/.test(t) &&
    !SKIP.test(t) && !OPEN.test(t) &&
    !/^[A-Z]{1,3}\d+(\.\d+)?[\s'*]*(-|$)/.test(t) && !/^[A-Z]{1,2}[\s'*]*(-|$)/.test(t) &&
    !/^\d+\s*[.)]/.test(t) && !/^(up|dn|down|tm|ib)$/i.test(t)
  );
};

export function roomsFromText(items: PlanTextItem[]): PlanRoom[] {
  type Dim = { it: PlanTextItem; d: NonNullable<ReturnType<typeof parseDim>>; inl: string; name?: { text: string; centerX: number; centerY: number; fontSize: number } };
  const dims: Dim[] = [];
  const names: PlanTextItem[] = [];
  for (const it of items) {
    const d = parseDim(it.text);
    if (d) dims.push({ it, d, inl: it.text.replace(d.raw, "").trim() });
    else if (isName(it.text)) names.push(it);
  }

  const used = new Set<PlanTextItem>();
  const pairs: { x: Dim; n: PlanTextItem; sc: number }[] = [];
  for (const x of dims) {
    // if (x.inl && isName(x.inl)) { x.name = { str: x.inl, x: x.it.x, y: x.it.y, fs: x.it.fs }; continue; }
    if (x.inl && isName(x.inl)) { x.name = { text: x.inl, centerX: x.it.centerX, centerY: x.it.centerY, fontSize: x.it.fontSize }; continue; }
    for (const n of names) {
      if (Math.abs(((n.rotationDeg - x.it.rotationDeg + 540) % 360) - 180) > 10) continue;
      const fs = Math.max(n.fontSize, x.it.fontSize);
      const dd = Math.hypot(n.centerX - x.it.centerX, n.centerY - x.it.centerY);
      if (dd > fs * 3.6) continue;
      const a = (x.it.rotationDeg * Math.PI) / 180;
      const up = -(n.centerX - x.it.centerX) * Math.sin(a) + (n.centerY - x.it.centerY) * Math.cos(a);
      pairs.push({ x, n, sc: dd * (kindOf(n.text) === "other" ? 1.8 : 1) * (up < 0 ? 1 : 1.4) });
    }
  }
  pairs.sort((a, b) => a.sc - b.sc);
  for (const p of pairs) {
    if (p.x.name || used.has(p.n)) continue;
    p.x.name = p.n;
    used.add(p.n);
  }

  // for (const x of dims) if (x.name) x.it._room = true;
  for (const x of dims) if (x.name) x.it.isRoomSize = true;

  const rooms: PlanRoom[] = [];
  for (const x of dims) {
    const nm = x.name;
    if (!nm || SKIP.test(nm.text) || OPEN.test(nm.text)) continue;
    const { a, b } = x.d;
    if (a < 600 || b < 600 || a > 20000 || b > 20000) continue;
   

    const vert = Math.abs(Math.sin((x.it.rotationDeg * Math.PI) / 180)) > 0.7;
    rooms.push({
      origin: "detected",
      name: cleanName(nm.text), kind: kindOf(nm.text),
      width: vert ? b : a, depth: vert ? a : b, unit: x.d.u,
      labelPoint: { x: (nm.centerX + x.it.centerX) / 2, y: (nm.centerY + x.it.centerY) / 2 }, sizeSource: "text", selected: true,
    });
  }
  // names with no size on the plan (balcony, service...) come in unchecked
  for (const n of names) {
    if (used.has(n)) continue;
    const k = kindOf(n.text);
    if (k === "other") continue;
    if (rooms.some((r) => Math.hypot(r.labelPoint.x - n.centerX, r.labelPoint.y - n.centerY) < n.fontSize * (r.kind === k ? 9 : 2))) continue;
    rooms.push({ origin: "detected", name: cleanName(n.text), kind: k, width: 0, depth: 0, unit: "ft", labelPoint: { x: n.centerX, y: n.centerY }, sizeSource: "name", selected: false });
  }
  return rooms;
}



export type Unit = "ft" | "mm";

export function parseLen(s: string, unit: Unit): number {
  s = s.trim();
  if (!s) return 0;
  let m = s.match(/^(\d{1,3})\s*['’′]\s*-?\s*(\d{1,2}(?:\.\d+)?)?\s*([½¼¾])?/);
  if (m) return ftin(m[1], m[2], m[3]);
  m = s.match(/^(\d+(?:\.\d+)?)\s*m$/i);
  if (m) return Math.round(+m[1] * 1000);
  m = s.match(/^(\d+(?:\.\d+)?)\s*(mm)?$/i);
  if (m) {
    const v = +m[1];
    if (m[2] || unit === "mm") return v >= 100 ? Math.round(v) : 0;
    return v >= 300 ? Math.round(v) : v <= 60 ? Math.round(v * 304.8) : 0; // bare 12 means 12 ft
  }
  return 0;
}

/* first guess of mm per pixel from neighbouring labels */
export function scaleFromPins(rooms: PlanRoom[]): number {
  // const R = rooms.filter((r) => r.w && r.d);
  const R = rooms.filter((r) => r.width && r.depth);
  const c: number[] = [];
  for (const r of R) {
    const nb = R.filter((q) => q !== r)
      .map((q) => ({ q, dx: q.labelPoint.x - r.labelPoint.x, dy: q.labelPoint.y - r.labelPoint.y }))
      .sort((a, b) => Math.hypot(a.dx, a.dy) - Math.hypot(b.dx, b.dy))
      .slice(0, 3);
    for (const { q, dx, dy } of nb) {
      if (Math.abs(dx) > Math.abs(dy) * 1.6 && Math.abs(dx) > 4) c.push((r.width + q.width) / 2 / Math.abs(dx));
      else if (Math.abs(dy) > Math.abs(dx) * 1.6 && Math.abs(dy) > 4) c.push((r.depth + q.depth) / 2 / Math.abs(dy));
    }
  }
  if (!c.length) return 0;
  const L = c.map(Math.log).sort((a, b) => a - b);
  let best = 0, bn = 0;
  for (const v of L) {
    const n = L.filter((u) => Math.abs(u - v) < 0.12).length;
    if (n > bn) { bn = n; best = v; }
  }
  const near = L.filter((u) => Math.abs(u - best) < 0.12);
  return Math.exp(near[Math.floor(near.length / 2)]);
}

/* wall map: dark pixels, thickened by one cell */
export interface DarkGrid { g: number; W: number; H: number; D: Uint8Array }

export function darkGrid(cv: HTMLCanvasElement): DarkGrid {
  const g = Math.max(1, Math.ceil(Math.max(cv.width, cv.height) / 1400));
  const W = Math.floor(cv.width / g), H = Math.floor(cv.height / g);
  const d = cv.getContext("2d")!.getImageData(0, 0, cv.width, cv.height).data;
  const CW = cv.width;
  const raw = new Uint8Array(W * H), D = new Uint8Array(W * H);
  for (let y = 0; y < H * g; y++) {
    const gy = ((y / g) | 0) * W;
    for (let x = 0; x < W * g; x++) {
      const i = (y * CW + x) * 4;
      if (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11 < 140) raw[gy + ((x / g) | 0)] = 1;
    }
  }
  for (let y = 0; y < H; y++)
    for (let x0 = 0; x0 < W; x0++) {
      if (!raw[y * W + x0]) continue;
      for (let dy = -1; dy <= 1; dy++) {
        const yy = y + dy;
        if (yy < 0 || yy >= H) continue;
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x0 + dx;
          if (xx >= 0 && xx < W) D[yy * W + xx] = 1;
        }
      }
    }
  return { g, W, H, D };
}

function edgeScore(G: DarkGrid, cx: number, cy: number, w: number, h: number): number {
  const n = 20, l = cx - w / 2, t = cy - h / 2;
  const { W, H, D } = G;
  const s = [0, 0, 0, 0];
  for (let i = 0; i < n; i++) {
    const f = i / (n - 1);
    const X = Math.round(l + f * w), Y = Math.round(t + f * h);
    const L = Math.round(l), R = Math.round(l + w), T = Math.round(t), B = Math.round(t + h);
    if (X >= 0 && X < W) {
      if (T >= 0 && T < H) s[0] += D[T * W + X];
      if (B >= 0 && B < H) s[1] += D[B * W + X];
    }
    if (Y >= 0 && Y < H) {
      if (L >= 0 && L < W) s[2] += D[Y * W + L];
      if (R >= 0 && R < W) s[3] += D[Y * W + R];
    }
  }
  const v = s.map((x) => x / n);
  return ((v[0] + v[1] + v[2] + v[3]) / 4) * 0.6 + Math.min(...v) * 0.4;
}

type Fit = { sc: number; x: number; y: number; w: number; h: number; sw: number };

/* moves each room (also tries it turned) until its outline sits on walls; tunes the scale too.
   Mutates the rooms it is given: sets bbox and fit, and swaps w/d when a room is turned. */
export function fitRooms(G: DarkGrid, rooms: PlanRoom[], mm0: number, spread: number, reach: number) {
  const R = rooms.filter((r) => r.width && r.depth);
  if (!R.length || !mm0) return { mmpp: mm0, score: 0 };

  const one = (r: PlanRoom, sg: number, step: number, c0?: { x: number; y: number; sw: number }, taken?: Fit[]): Fit => {
    let best: Fit = { sc: -1, x: 0, y: 0, w: 0, h: 0, sw: 0 };
    const p = c0 ?? { x: r.labelPoint.x / G.g, y: r.labelPoint.y / G.g };
    for (const sw of c0 ? [c0.sw] : [0, 1]) {
      const w = (sw ? r.depth : r.width) / sg, h = (sw ? r.width : r.depth) / sg;
      const rx = c0 ? 3 : w * reach, ry = c0 ? 3 : h * reach;
      for (let dx = -rx; dx <= rx; dx += step)
        for (let dy = -ry; dy <= ry; dy += step) {
          const cx = p.x + dx, cy = p.y + dy;
          let sc = edgeScore(G, cx, cy, w, h) * (sw ? 0.97 : 1);
          if (taken?.length) {
            let ov = 0;
            for (const q of taken) {
              const ox = Math.min(cx + w / 2, q.x + q.w / 2) - Math.max(cx - w / 2, q.x - q.w / 2);
              const oy = Math.min(cy + h / 2, q.y + q.h / 2) - Math.max(cy - h / 2, q.y - q.h / 2);
              if (ox > 0 && oy > 0) ov += ox * oy;
            }
            sc -= (0.9 * ov) / (w * h);
          }
          if (sc > best.sc) best = { sc, x: cx, y: cy, w, h, sw };
        }
    }
    return best;
  };

  let top: { tot: number; m: number; res: Fit[] } | null = null;
  for (let m = 1 - spread; m <= 1 + spread + 1e-9; m += spread / 5) {
    const sg = mm0 * m * G.g;
    let tot = 0;
    const res = R.map((r) => { const b = one(r, sg, 2); tot += b.sc; return b; });
    if (!top || tot > top.tot) top = { tot, m, res };
  }
  if (!top) return { mmpp: mm0, score: 0 };

  const best = top;
  const sg = mm0 * best.m * G.g;
  const taken: Fit[] = [];
  const order = R.map((_, i) => i).sort((i, j) => best.res[j].sc - best.res[i].sc);
  for (const i of order) {
    const r = R[i];
    let b = one(r, sg, 2, undefined, taken);
    const f = one(r, sg, 1, { x: b.x, y: b.y, sw: b.sw }, taken);
    if (f.sc >= b.sc) b = f;
    taken.push(b);
    if (b.sw) { const t = r.width; r.width = r.depth; r.depth = t; }
    r.fitScore = +b.sc.toFixed(2);
    r.boundingBox = [(b.x - b.w / 2) * G.g, (b.y - b.h / 2) * G.g, (b.x + b.w / 2) * G.g, (b.y + b.h / 2) * G.g];
  }
  return { mmpp: mm0 * best.m, score: best.tot / R.length };
}





/* ---------- doors and windows: tags on the plan + the plan's schedule table ---------- */

export type OpKind = "door" | "window" | "slide" | "vent" | "arch";
export type Wall = "A" | "B" | "C" | "D"; // plan view: A top, B left, C bottom, D right

export interface OpTag { code: string; centerX: number; centerY: number; fontSize: number }
export type OpLegend = Record<string, { width: number; height: number; kind: OpKind; description: string }>;
export interface OpSpec { kind: OpKind; width: number; height: number; sillHeight: number; source: "legend" | "default" }

export interface RoomOpening {
  wall: Wall;
  kind: OpKind;
  offset: number;      // mm from the start of that wall (A and C: from the left, B and D: from the top)
  width: number;      // mm
  height: number;      // mm
  sillHeight: number;   // mm above the floor
  code: string;   // D1, W2, KW...
  snapped: boolean; // true when the gap in the wall lines was found on the drawing
  specSource: "legend" | "default";
}

const OPC = /^(MD|PD|VD|SD|FD|FW|KW|SW|KV|D|W|V)(\d{1,2}(?:\.\d)?)?[*'’]*$/;
const OPC_LEG = /^((?:MD|PD|VD|SD|FD|FW|KW|SW|KV|D|W|V)(?:\d{1,2}(?:\.\d)?)?)[*'’]*\s*[-–:=]\s*(.+)$/;
const OP_PRE: Record<string, [OpKind, number, number]> = {
  MD: ["door", 1050, 2100], PD: ["door", 750, 2100], VD: ["door", 600, 2100], D: ["door", 900, 2100],
  SD: ["slide", 1800, 2100], FD: ["slide", 1800, 2100], FW: ["slide", 1500, 2100],
  W: ["window", 1200, 1200], SW: ["window", 1200, 1200], KW: ["window", 1200, 1000],
  V: ["vent", 600, 450], KV: ["vent", 600, 450],
};

const opNorm = (c: string) => c.toUpperCase().replace(/[*'’\s]/g, "");
const ovl = (a0: number, a1: number, b0: number, b1: number) => Math.min(a1, b1) - Math.max(a0, b0);

function opTypeFromDesc(d: string, fallback: OpKind): OpKind {
  d = d.toLowerCase();
  if (/sliding door|french|patio/.test(d)) return "slide";
  if (/ventilator door/.test(d)) return "door";
  if (/door/.test(d)) return "door";
  if (/vent|exhaust|louver|louvre/.test(d)) return "vent";
  if (/window/.test(d)) return "window";
  if (/arch|opening|passage/.test(d)) return "arch";
  return fallback;
}

function opSill(t: OpKind, h: number): number {
  if (t === "door" || t === "slide" || t === "arch") return 0;
  if (t === "vent") return Math.max(0, 2100 - h);
  return h >= 1700 ? Math.max(0, 2100 - h) : h + 900 > 2250 ? Math.max(0, 2100 - h) : 900;
}

function opDefault(code: string) {
  const pre = opNorm(code).replace(/[\d.]+$/, "");
  const d = OP_PRE[pre] ?? OP_PRE.D;
  return { t: d[0], w: d[1], h: d[2] };
}

export function opSpec(code: string, legend: OpLegend): OpSpec {
  const c = opNorm(code), L = legend[c], d = opDefault(c);
  // if (L) {
  //   const t = L.t || d.t;
  //   return { t, w: L.w, h: L.h, sill: opSill(t, L.h), src: "legend" };
  // }
  // return { t: d.t, w: d.w, h: d.h, sill: opSill(d.t, d.h), src: "default" };

  if (L) {
    const kind = L.kind || d.t;
    return { kind, width: L.width, height: L.height, sillHeight: opSill(kind, L.height), source: "legend" };
  }
  return { kind: d.t, width: d.w, height: d.h, sillHeight: opSill(d.t, d.h), source: "default" };
}

/* call AFTER roomsFromText, which marks the room-size texts so they are skipped here */
export function openingsFromText(items: PlanTextItem[]) {
  const legend: OpLegend = {};
  const tags: OpTag[] = [];
  const line = (a: PlanTextItem, b: PlanTextItem) => {
    const r = (a.rotationDeg * Math.PI) / 180, dx = b.centerX - a.centerX, dy = b.centerY - a.centerY;
    return { along: dx * Math.cos(r) + dy * Math.sin(r), perp: -dx * Math.sin(r) + dy * Math.cos(r) };
  };

  const same = (a: PlanTextItem, b: PlanTextItem) => Math.abs(((a.rotationDeg - b.rotationDeg + 540) % 360) - 180) <= 10;
  const dims = items.filter((it) => !it.isRoomSize && parseDim(it.text));

  for (const it of items) {
    // const s = it.str.trim();
    const s = it.text.trim();

    // "W1 - 8'0" X 6'0"" in one text: this is a schedule line
    const m = s.match(OPC_LEG);
    if (m) {
      const d = parseDim(m[2]);
      if (d) {
        const c = opNorm(m[1]);
        legend[c] = { width: d.a, height: d.b, kind: opTypeFromDesc(m[2], opDefault(c).t), description: m[2].replace(d.raw, "").trim() };
        continue;
      }
    }
    if (!OPC.test(s)) continue;
    const c = opNorm(s);

    // a code with a size on the same line is a schedule row split into several texts
    let best: { d: PlanTextItem; L: { along: number; perp: number } } | null = null;
    for (const d of dims) {
      if (d === it || !same(it, d)) continue;
      // const L = line(it, d), fs = Math.max(it.fs, d.fs);
      const L = line(it, d), fs = Math.max(it.fontSize, d.fontSize);
      if (Math.abs(L.perp) < fs * 0.7 && L.along > 0 && L.along < fs * 45 && (!best || L.along < best.L.along)) best = { d, L };
    }
    if (best) {
      const b = best;
      const desc = items
       
        .filter((o) => o !== it && o !== b.d && same(it, o) && !parseDim(o.text) && /[A-Za-z]{3}/.test(o.text))
        .filter((o) => {
          const L = line(it, o);
          return Math.abs(L.perp) < Math.max(it.fontSize, o.fontSize) * 0.7 && L.along > 0 && L.along < b.L.along;
        })
        .map((o) => o.text.trim())
        .join(" ");
      if (desc) {
       
        const dd = parseDim(b.d.text)!;
        legend[c] = { width: dd.a, height: dd.b, kind: opTypeFromDesc(desc, opDefault(c).t), description: desc };
        continue;
      }
    }
    // tags.push({ code: c, x: it.x, y: it.y, fs: it.fs });
    tags.push({ code: c, centerX: it.centerX, centerY: it.centerY, fontSize: it.fontSize });
  }
  return { tags, legend };
}

/* ---------- finding the gap in the wall lines near a tag ---------- */

export interface Pix { W: number; H: number; d: Uint8ClampedArray }

export function readPix(cv: HTMLCanvasElement): Pix {
  return { W: cv.width, H: cv.height, d: cv.getContext("2d")!.getImageData(0, 0, cv.width, cv.height).data };
}

const isDark = (P: Pix, x: number, y: number) => {
  x = Math.round(x);
  y = Math.round(y);
  if (x < 0 || y < 0 || x >= P.W || y >= P.H) return 0;
  const i = (y * P.W + x) * 4;
  return P.d[i] * 0.3 + P.d[i + 1] * 0.59 + P.d[i + 2] * 0.11 < 140 ? 1 : 0;
};

function snapGap(P: Pix, b: Box, edge: Wall, c0: number, w: number, k: number) {
  const t = Math.max(3, 250 / k), inn = Math.max(1, 30 / k);
  const len = edge === "A" || edge === "C" ? b[2] - b[0] : b[3] - b[1];
  const prof: number[] = [];
  for (let s = 0; s <= len; s += 1) {
    let n = 0, tot = 0;
    for (let q = -t; q <= inn; q += 1) {
      let x: number, y: number;
      if (edge === "A") { x = b[0] + s; y = b[1] + q; }
      else if (edge === "C") { x = b[0] + s; y = b[3] - q; }
      else if (edge === "B") { x = b[0] + q; y = b[1] + s; }
      else { x = b[2] - q; y = b[1] + s; }
      n += isDark(P, x, y);
      tot++;
    }
    prof.push(n / tot);
  }
  const sorted = prof.slice().sort((p, q) => p - q);
  const lvl = sorted[Math.floor(sorted.length * 0.6)];
  if (lvl < 0.06) return null;
  const runs: [number, number][] = [];
  let st = -1;
  for (let s = 0; s <= prof.length; s++) {
    const low = s < prof.length && prof[s] < lvl * 0.3;
    if (low && st < 0) st = s;
    if (!low && st >= 0) { runs.push([st, s]); st = -1; }
  }
  const want = w / k, c = c0 / k;
  let best: { dist: number; m: number; L: number } | null = null;
  for (const [a, e] of runs) {
    const L = e - a, m = (a + e) / 2;
    if (L < want * 0.55 || L > want * 1.8) continue;
    const dist = Math.abs(m - c);
    if (dist > want / 2 + 900 / k) continue;
    if (!best || dist < best.dist) best = { dist, m: m * k, L: L * k };
  }
  return best;
}

/* which room wall each tag sits on. Returns openings per room, keyed by the room's index in `rooms`. */
export function assignOpenings(
  rooms: PlanRoom[],
  boxOf: (r: PlanRoom) => Box | null,
  mmpp: number,
  tags: OpTag[],
  legend: OpLegend,
  P: Pix | null,
): Map<number, RoomOpening[]> {
  const out = new Map<number, RoomOpening[]>();
  const k = mmpp;
  if (!k || !tags.length) return out;
  const tol = 520 / k, mg = 100 / k, band = 350 / k;

  const items = rooms
    .map((r, i) => ({ r, i, b: boxOf(r) }))
    .filter((x): x is { r: PlanRoom; i: number; b: Box } => x.r.selected && x.r.width >= 900 && x.r.depth >= 900 && !!x.b);

  type Edge = { r: PlanRoom; i: number; b: Box; wall: Wall; h: 0 | 1; coord: number; dist: number; along: number };
  const edgesOf = (tg: OpTag) => {
    const E: Edge[] = [];
    for (const { r, i, b } of items) {
      const inX = tg.centerX >= b[0] - mg && tg.centerX <= b[2] + mg;
      const inY = tg.centerY >= b[1] - mg && tg.centerY <= b[3] + mg;
      if (inX) {
        E.push({ r, i, b, wall: "A", h: 1, coord: b[1], dist: Math.abs(tg.centerY - b[1]), along: tg.centerX - b[0] });
        E.push({ r, i, b, wall: "C", h: 1, coord: b[3], dist: Math.abs(tg.centerY - b[3]), along: tg.centerX - b[0] });
      }
      if (inY) {
        E.push({ r, i, b, wall: "B", h: 0, coord: b[0], dist: Math.abs(tg.centerX - b[0]), along: tg.centerY - b[1] });
        E.push({ r, i, b, wall: "D", h: 0, coord: b[2], dist: Math.abs(tg.centerX - b[2]), along: tg.centerY - b[1] });
      }
    }
    return E;
  };

  // a tag on a shared wall belongs to the rooms on both sides of it
  const jobs: { tg: OpTag; e: Edge; d: number }[] = [];
  for (const tg of tags) {
    const E = edgesOf(tg);
    if (!E.length) continue;
    const best = E.reduce((a, e) => (e.dist < a.dist ? e : a));
    if (best.dist > tol) continue;
    const seen = new Set<PlanRoom>();
    for (const e of E) {
      if (e.h !== best.h || Math.abs(e.coord - best.coord) > band || seen.has(e.r)) continue;
      seen.add(e.r);
      jobs.push({ tg, e, d: best.dist });
    }
  }
  jobs.sort((a, b) => a.d - b.d);

  for (const { tg, e } of jobs) {
    const sp = opSpec(tg.code, legend);
    const { r, b, wall } = e;
    const len = wall === "A" || wall === "C" ? r.width : r.depth;
    let w = Math.min(sp.width, len - 100);
    let mid = Math.max(0, e.along * k);
    let snapped = false;
    const g = P ? snapGap(P, b, wall, mid, w, k) : null;
    if (g) {
      mid = g.m;
      snapped = true;
      if (sp.source === "default" && (sp.kind === "door" || sp.kind === "arch")) w = Math.min(len - 100, Math.round(g.L / 50) * 50);
    }
    const x = Math.round(Math.max(0, Math.min(len - w, mid - w / 2)) / 10) * 10;
    const list = out.get(e.i) ?? [];
    out.set(e.i, list);
    if (list.some((o) => o.wall === wall && ovl(o.offset, o.offset + o.width, x, x + w) > 0)) continue;
    list.push({ wall, kind: sp.kind, offset: x, width: Math.round(w), height: sp.height, sillHeight: sp.sillHeight, code: tg.code, snapped, specSource: sp.source });
  }
  return out;
}