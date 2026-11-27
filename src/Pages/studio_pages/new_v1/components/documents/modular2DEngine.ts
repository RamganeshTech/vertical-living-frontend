import type { EditorRoom } from "../../editor/editorModel";
import { FURNITURE_CATALOG } from "../../catalog/furnitureCatalog";
import type { LengthDisplayUnit } from "../../planReader/lengthParsing";

export type ModularFurnitureItem = EditorRoom["furniture"][number];

export interface SheetOptions { boardThickness: number; backPanel: number; setback: number; depthIncludesShutter: boolean; paper: "A3" | "A4"; }
export const DEFAULT_SHEET_OPTIONS: SheetOptions = { boardThickness: 18, backPanel: 8, setback: 20, depthIncludesShutter: true, paper: "A3" };

export interface SheetProject { code: string; name: string; client: string; company: string; room: string; unitCode: string; rev: string; drawn: string; checked: string; }

interface Bay { cw: number; x: number; shelves?: number; drawers?: number; drawerH?: number; trays?: number; trayH?: number; rod?: boolean; hang?: number; sink?: boolean; fillDrawers?: boolean; comps: Comp[]; boards: number[]; }
interface Comp { y0: number; h: number; kind: "drawer" | "tray" | "hang" | "comp" | "sink"; }
interface Shutter { x: number; w: number; y: number; h: number; hinge?: "L" | "R"; glass?: boolean; slide?: boolean; k?: number; drawer?: boolean; }

function fmt(mm: number, displayUnit: LengthDisplayUnit) {
    const rounded = Math.round(mm);
    if (displayUnit !== "feetInches") return String(rounded);
    const inch = Math.round((rounded / 25.4) * 4) / 4;
    const ft = Math.floor(inch / 12);
    const rest = inch - ft * 12, whole = Math.floor(rest), frac = rest - whole;
    const fractionLabel = frac === 0 ? "" : frac === 0.25 ? "¼" : frac === 0.5 ? "½" : "¾";
    return `${ft ? `${ft}'-` : ""}${whole}${fractionLabel}"`;
}
const esc = (t: string) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c] as string));

function autoBays(unit: ModularFurnitureItem, build: string, W: number, H: number): Bay[] {
    const shelfCount = unit.shelfCount ?? 0, drawerCount = unit.drawerCount ?? 0, hasRod = !!unit.hasHangingRod;
    const empty = (): Bay => ({ cw: 0, x: 0, comps: [], boards: [] });
    if (build === "drawers") return [{ ...empty(), drawers: Math.max(1, drawerCount), fillDrawers: true }];
    if (build === "sink") return [{ ...empty(), shelves: 0, sink: true }];
    //   if (build === "lockers") { const nc = Math.max(1, Math.round(W / 450)); return Array.from({ length: nc }, () => ({ ...empty(), shelves: shelfCount })); }
       //////////////////////////////CHANGES STARTED////////////////////////////
    // Swing: one open seat box, no dividers or shelves.
    if (build === "swing") return [{ ...empty(), shelves: 0 }];
    ///////////////////////////////CHAGNES ENDED////////////////////////////////////
    if (hasRod) {
        if (W >= 900 && shelfCount > 0) return [{ ...empty(), rod: true, hang: Math.min(1400, H - 600), shelves: 1 }, { ...empty(), shelves: shelfCount, drawers: drawerCount, drawerH: 200 }];
        return [{ ...empty(), rod: true, hang: Math.min(1400, H - 500), shelves: Math.max(1, Math.min(shelfCount, 1)), drawers: drawerCount }];
    }
    if (W > 900) { const nb = Math.ceil(W / 900); return Array.from({ length: nb }, (_, i) => ({ ...empty(), shelves: shelfCount, drawers: i === 0 ? drawerCount : 0 })); }
    return [{ ...empty(), shelves: shelfCount, drawers: drawerCount }];
}

export interface UnitGeometry {
    W: number; H: number; D: number; t: number; plinth: number; mount: number; top: number; sh: string;
    carcD: number; track: number; shelfD: number; bays: Bay[]; shutters: Shutter[];
    warnings: string[]; errors: string[]; chk: [string, number, number][]; ok: boolean;
    lower: boolean; back: number; swing: number; build: string;
}

/** Direct port of vl2d-module.js geom(): TPL defaults are replaced by FURNITURE_CATALOG + unit.placement.wallRow. */
export function computeUnitGeometry(unit: ModularFurnitureItem, options: SheetOptions): UnitGeometry {
    const entry = FURNITURE_CATALOG[unit.furnitureType];
    const lower = unit.placement?.wallRow !== "upper";
    const build = entry?.build ?? "storage";
    const t = options.boardThickness;
    const W = unit.width, H = unit.height, D = unit.depth;
    const warnings: string[] = [], errors: string[] = [];
    const plinth = lower ? unit.heightFromFloor : 0;
    const mount = lower ? 0 : unit.heightFromFloor;
    const top = 0; // countertop slab not derivable from the catalog yet — follow-up
    const sh = build === "drawers" ? "standard" : unit.shutterType || "standard";
    const carcD = options.depthIncludesShutter && sh !== "open" ? D - t : D;
    const track = 0;
    const shelfD = Math.round(carcD - options.backPanel - track - (sh === "open" ? 0 : options.setback));

    const bays = autoBays(unit, build, W, H);
    const nb = bays.length, insideWidth = W - (nb + 1) * t, each = insideWidth / nb;
    let x = t;
    bays.forEach((bay, i) => { bay.cw = i === nb - 1 ? insideWidth - each * (nb - 1) : each; bay.x = x; x += bay.cw + t; if (bay.cw < 150) errors.push(`Bay ${i + 1} is only ${Math.round(bay.cw)} mm wide.`); });

    bays.forEach((bay, bi) => {
        const comps: Comp[] = [], boards: number[] = [];
        let y = t;
        const innerHeight = H - t;
        const trayCount = bay.trays ?? 0, drawerCount = bay.drawers ?? 0;
        if (bay.fillDrawers && drawerCount) {
            const each2 = (innerHeight - t) / drawerCount;
            for (let k = 0; k < drawerCount; k++) { const h = k === drawerCount - 1 ? innerHeight - y : Math.round(each2); comps.push({ y0: y, h, kind: "drawer" }); y += h; }
            bay.comps = comps; bay.boards = boards; return;
        }
        for (let k = 0; k < trayCount; k++) { const h = bay.trayH ?? 150; comps.push({ y0: y, h, kind: "tray" }); y += h; }
        for (let k = 0; k < drawerCount; k++) { const h = bay.drawerH ?? 200; comps.push({ y0: y, h, kind: "drawer" }); y += h; }
        if (trayCount + drawerCount > 0) { boards.push(y); y += t; }
        if (bay.rod) {
            let hang = bay.hang ?? Math.min(1400, Math.round((innerHeight - y) * 0.7));
            if (y + hang > innerHeight) { errors.push(`Bay ${bi + 1}: hanging space ${hang} mm does not fit.`); hang = innerHeight - y; }
            comps.push({ y0: y, h: hang, kind: "hang" }); y += hang;
            if (innerHeight - y > t + 60) { boards.push(y); y += t; } else { comps[comps.length - 1].h += innerHeight - y; y = innerHeight; }
            if (hang < 900) warnings.push(`Bay ${bi + 1}: hanging space ${hang} mm is short for shirts (about 1000 mm) and long clothes (about 1500 mm).`);
        }
        const remaining = innerHeight - y, shelfCount = bay.shelves ?? 0;
        if (remaining > 1) {
            const each3 = (remaining - shelfCount * t) / (shelfCount + 1);
            if (each3 < 0) errors.push(`Bay ${bi + 1}: ${shelfCount} shelves do not fit in ${Math.round(remaining)} mm.`);
            let yy = y;
            for (let k = 0; k <= shelfCount; k++) { const h = k === shelfCount ? innerHeight - yy : Math.round(each3); comps.push({ y0: yy, h, kind: bay.sink ? "sink" : "comp" }); yy += h; if (k < shelfCount) { boards.push(yy); yy += t; } }
        }
        comps.filter((c) => c.kind === "comp" && c.h < 150).forEach((c) => warnings.push(`Bay ${bi + 1}: a ${Math.round(c.h)} mm compartment is very tight.`));
        if (bay.cw > 900 && shelfCount > 0) warnings.push(`Bay ${bi + 1}: shelves ${Math.round(bay.cw)} mm wide may sag; keep 16 mm ply shelves within about 900 mm or add a support.`);
        if (drawerCount && bay.cw > 900) warnings.push(`Bay ${bi + 1}: drawers over 900 mm wide need heavy-duty channels.`);
        bay.comps = comps; bay.boards = boards;
    });

    const shutters: Shutter[] = [];
    const gap = 3;
    if (build === "drawers") bays.forEach((bay) => bay.comps.forEach((c, k) => shutters.push({ x: gap / 2, w: W - gap, y: (k === 0 ? 0 : c.y0) + gap / 2, h: (k === 0 ? c.y0 + c.h : k === bay.comps.length - 1 ? H - c.y0 : c.h) - gap, drawer: true })));
    else if (sh !== "open") { const shutterCount = W <= 600 ? 1 : Math.max(2, Math.ceil(W / 600)); const shutterWidth = (W - gap * shutterCount) / shutterCount; for (let k = 0; k < shutterCount; k++) shutters.push({ x: gap / 2 + k * (shutterWidth + gap), w: shutterWidth, y: gap / 2, h: H - gap, hinge: shutterCount === 1 ? "L" : k < shutterCount / 2 ? "L" : "R", glass: sh === "glass" }); }
    if (sh !== "open" && build === "storage") { const sw = shutters[0]?.w; if (sw && sw > 600) warnings.push(`Shutters are ${Math.round(sw)} mm wide; above about 600 mm they tend to sag.`); }
    const chainW = t * (nb + 1) + bays.reduce((s, b) => s + b.cw, 0);
    const chk: [string, number, number][] = [["Width chain", chainW, W]];
    bays.forEach((bay, i) => { const sum = 2 * t + bay.comps.reduce((s, c) => s + c.h, 0) + bay.boards.length * t; chk.push([`Bay ${i + 1} height chain`, sum, H]); });
    const ok = chk.every((c) => Math.abs(c[1] - c[2]) < 0.6);
    // const swing = sh !== "open" && sh !== "sliding" && build === "storage" ? Math.max(0, ...shutters.map((p) => p.w)) : 0;
      const swing = sh !== "open" && build === "storage" ? Math.max(0, ...shutters.map((p) => p.w)) : 0;

    return { W, H, D, t, plinth, mount, top, sh, carcD, track, shelfD, bays, shutters, warnings, errors, chk, ok, lower, back: options.backPanel, swing, build };
}

/* ---------------- SVG sheet (direct port of sheet()/notes()/iso()/titleBlock()) ---------------- */
const DIM = "#1d4ed8", INK = "#0b1430", FONT = "Arial, Helvetica, sans-serif";
const arrow = (x: number, y: number, ang: number) => { const L = 2.2, Wd = 0.75, c = Math.cos(ang), s = Math.sin(ang); return `<path d="M${x} ${y}L${x - L * c + Wd * s} ${y - L * s - Wd * c}L${x - L * c - Wd * s} ${y - L * s + Wd * c}Z" fill="${DIM}"/>`; };
const txt = (x: number, y: number, s: string, o: { fs?: number; c?: string; a?: string; rot?: number; w?: string } = {}) => `<text x="${x}" y="${y}" font-family="${FONT}" font-size="${o.fs || 2.5}" fill="${o.c || DIM}" text-anchor="${o.a || "middle"}" ${o.rot ? `transform="rotate(${o.rot} ${x} ${y})"` : ""} ${o.w ? `font-weight="${o.w}"` : ""}>${esc(s)}</text>`;
const rect = (x: number, y: number, w: number, h: number, f?: string, st?: string, sw?: number, da?: string) => `<rect x="${x}" y="${y}" width="${Math.max(0, w)}" height="${Math.max(0, h)}" fill="${f || "none"}" stroke="${st || INK}" stroke-width="${sw || 0.3}" ${da ? `stroke-dasharray="${da}"` : ""}/>`;
const line = (x1: number, y1: number, x2: number, y2: number, st?: string, sw?: number, da?: string) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${st || INK}" stroke-width="${sw || 0.3}" ${da ? `stroke-dasharray="${da}"` : ""}/>`;
function dimH(x1: number, x2: number, yd: number, yo1: number | null, yo2: number | null, val: number, displayUnit: LengthDisplayUnit, o: { fs?: number; w?: string } = {}) {
    if (Math.abs(x2 - x1) < 0.3) return "";
    const ext = (x: number, yo: number | null) => { if (yo == null) return ""; const dir = Math.sign(yd - yo) || 1; return line(x, yo + dir * 0.8, x, yd + dir * 1.5, DIM, 0.18); };
    let s = ext(x1, yo1) + ext(x2, yo2) + line(x1, yd, x2, yd, DIM, 0.25) + arrow(x2, yd, 0) + arrow(x1, yd, Math.PI);
    const label = fmt(val, displayUnit), tw = label.length * 1.45, span = Math.abs(x2 - x1);
    s += span > tw + 3 ? txt((x1 + x2) / 2, yd - 0.9, label, o) : txt(Math.max(x1, x2) + 1.2, yd - 0.9, label, { ...o, a: "start" });
    return s;
}
function dimV(y1: number, y2: number, xd: number, xo1: number | null, xo2: number | null, val: number, displayUnit: LengthDisplayUnit, o: { fs?: number; w?: string } = {}) {
    if (Math.abs(y2 - y1) < 0.3) return "";
    const ext = (y: number, xo: number | null) => { if (xo == null) return ""; const dir = Math.sign(xd - xo) || 1; return line(xo + dir * 0.8, y, xd + dir * 1.5, y, DIM, 0.18); };
    let s = ext(y1, xo1) + ext(y2, xo2) + line(xd, y1, xd, y2, DIM, 0.25) + arrow(xd, Math.max(y1, y2), Math.PI / 2) + arrow(xd, Math.min(y1, y2), -Math.PI / 2);
    const label = fmt(val, displayUnit), tw = label.length * 1.45, span = Math.abs(y2 - y1);
    s += span > tw + 3 ? txt(xd - 0.9, (y1 + y2) / 2, label, { ...o, rot: -90 }) : txt(xd - 0.9, Math.min(y1, y2) - 1.2, label, { ...o, rot: -90, a: "start" });
    return s;
}
const SCALES = [5, 10, 15, 20, 25, 30, 40, 50];
function pickScale(G: UnitGeometry) {
    const Ht = G.H + G.plinth + G.top;
    for (const s of SCALES) if (G.W / s + 44 <= 136 && Ht / s + 34 <= 205 && G.W / s + 34 <= 116 && G.D / s + 36 <= 128 && Ht / s + 30 + ((G.D + G.swing) / s + 28) <= 205 && G.W / s + 30 <= 128) return s;
    return 50;
}
function viewTitle(x: number, y: number, n: string, t: string, s: number) {
    return `<circle cx="${x - t.length * 0.9 - 4}" cy="${y - 1}" r="2.4" fill="none" stroke="${INK}" stroke-width="0.3"/>${txt(x - t.length * 0.9 - 4, y - 0.1, n, { c: INK, fs: 2.4, w: "bold" })}${txt(x + 1, y, t, { c: INK, fs: 2.8, w: "bold" })}${line(x - t.length * 0.9, y + 0.9, x + t.length * 0.9 + 2, y + 0.9, INK, 0.3)}${txt(x + t.length * 0.9 + 4, y, `1:${s}`, { c: INK, fs: 2.2, a: "start" })}`;
}
function notes(G: UnitGeometry, options: SheetOptions, displayUnit: LengthDisplayUnit) {
    const x = 14, y = 230;
    let s = txt(x, y, "KEY SIZES", { c: INK, fs: 2.6, w: "bold", a: "start" });
    const rows: [string, string][] = [["Overall W × H × D", `${fmt(G.W, displayUnit)} × ${fmt(G.H + G.plinth + G.top, displayUnit)} × ${fmt(G.D, displayUnit)}`], ["Carcass height", fmt(G.H, displayUnit) + (G.plinth ? ` + plinth ${fmt(G.plinth, displayUnit)}` : "")], ["Carcass depth / shelf depth", `${fmt(G.carcD, displayUnit)} / ${fmt(G.shelfD, displayUnit)}`]];
    G.bays.forEach((b, i) => rows.push([`Bay ${i + 1} clear width`, `${fmt(b.cw, displayUnit)} · ${b.comps.length} spaces`]));
    rows.slice(0, 6).forEach((r, i) => { s += txt(x, y + 4.2 + i * 3.6, r[0], { c: "#55627c", fs: 2.2, a: "start" }) + txt(x + 50, y + 4.2 + i * 3.6, r[1], { c: INK, fs: 2.2, a: "start", w: "bold" }); });
    s += txt(x + 96, y, "NOTES", { c: INK, fs: 2.6, w: "bold", a: "start" });
    const N = [`All sizes in ${displayUnit === "feetInches" ? "feet-inches" : "mm"}. Do not scale; use written sizes only.`, "Overall = outside sizes. Inside arrows = clear space between boards.", `Boards ${options.boardThickness} mm. Back ${options.backPanel} mm.`, G.mount ? `Fix bottom of unit at ${fmt(G.mount, displayUnit)} from finished floor.` : "Check wall plumb, floor level and site sizes before cutting.", G.ok ? "Dimension chains checked: they add up to overall sizes." : "DIMENSION CHAINS DO NOT ADD UP: fix before cutting."];
    N.forEach((n, i) => (s += txt(x + 96, y + 4.2 + i * 3.6, `${i + 1}. ${n}`, { c: i === 4 && !G.ok ? "#d1006e" : INK, fs: 2.05, a: "start" })));
    [...G.errors, ...G.warnings].slice(0, 2).forEach((w, i) => (s += txt(x, y + 4.2 + 6 * 3.6 + i * 3.2, "⚠ " + w, { c: "#d1006e", fs: 2, a: "start" })));
    return s;
}
function iso(G: UnitGeometry, x: number, y: number, w: number, h: number) {
    const c = Math.cos(Math.PI / 6), sn = Math.sin(Math.PI / 6), Wt = G.W, Ht = G.H, Dt = G.D * 0.6;
    const sc = Math.min((w - 18) / (Wt + Dt * c), (h - 16) / (Ht + Dt * sn));
    const ox = x + 8 + (w - 18 - (Wt + Dt * c) * sc) / 2, oy = y + h - 9;
    const P = (a: number, b: number, d: number): [number, number] => [ox + (a + d * c) * sc, oy - (b + d * sn) * sc];
    const pl = (pts: [number, number][]) => pts.map((p) => p.join(",")).join(" ");
    let s = `<polygon points="${pl([P(0, Ht, 0), P(Wt, Ht, 0), P(Wt, Ht, Dt), P(0, Ht, Dt)])}" fill="#f1f4f9" stroke="${INK}" stroke-width="0.3"/>`;
    s += `<polygon points="${pl([P(Wt, 0, 0), P(Wt, 0, Dt), P(Wt, Ht, Dt), P(Wt, Ht, 0)])}" fill="#e3e8f1" stroke="${INK}" stroke-width="0.3"/>`;
    s += `<polygon points="${pl([P(0, 0, 0), P(Wt, 0, 0), P(Wt, Ht, 0), P(0, Ht, 0)])}" fill="#fff" stroke="${INK}" stroke-width="0.35"/>`;
    s += txt(x + w / 2, y + 3.5, "3D VIEW · NOT TO SCALE", { c: INK, fs: 2.4, w: "bold" });
    return s;
}
function titleBlock(G: UnitGeometry, unit: ModularFurnitureItem, project: SheetProject, scale: number, pageNo: number, pages: number) {
    const x = 272, y = 226, w = 138, h = 57;
    let o = rect(x, y, w, h, "#fff", INK, 0.4);
    o += `<rect x="${x}" y="${y}" width="${w}" height="11" fill="#0f2a44"/>` + txt(x + 3, y + 5, "VERTICAL", { c: "#31A5B2", fs: 3.6, w: "bold", a: "start" }) + txt(x + 22.5, y + 5, "LIVING", { c: "#F1A722", fs: 3.6, w: "bold", a: "start" }) + txt(x + w - 3, y + 7, "MODULAR UNIT DRAWING", { c: "#fff", fs: 2.6, w: "bold", a: "end" });
    const cell = (cx: number, cy: number, cw: number, lab: string, val: string, big?: boolean) => rect(cx, cy, cw, 8.3, "none", INK, 0.2) + txt(cx + 1.2, cy + 2.6, lab, { c: "#6a7594", fs: 1.6, a: "start" }) + txt(cx + 1.2, cy + 6.6, val, { c: INK, fs: big ? 3 : 2.3, a: "start", w: "bold" });
    const r1 = y + 11, c1 = w * 0.6;
    o += cell(x, r1, c1, "PROJECT", project.name) + cell(x + c1, r1, w - c1, "CLIENT", project.client);
    o += cell(x, r1 + 8.3, c1, "ROOM", project.room) + cell(x + c1, r1 + 8.3, w - c1, "UNIT CODE", project.unitCode, true);
    o += cell(x, r1 + 16.6, w, "UNIT", `${FURNITURE_CATALOG[unit.furnitureType]?.displayName ?? unit.furnitureType} · ${G.sh} shutters`);
    const q = w / 4;
    o += cell(x, r1 + 24.9, q, "DRAWING NO.", `${project.code}/${project.unitCode}`) + cell(x + q, r1 + 24.9, q, "SCALE", `1:${scale} @ A3`) + cell(x + 2 * q, r1 + 24.9, q, "REV / DATE", `${project.rev} · ${new Date().toLocaleDateString("en-IN")}`) + cell(x + 3 * q, r1 + 24.9, q, "SHEET", `${pageNo} of ${pages}`);
    o += cell(x, r1 + 33.2, w / 3, "DRAWN", project.drawn) + cell(x + w / 3, r1 + 33.2, w / 3, "CHECKED", project.checked) + cell(x + (2 * w) / 3, r1 + 33.2, w / 3, "CLIENT SIGN", "");
    o += txt(x + w / 2, y + h + 2.9, "For production planning · verify site sizes before cutting", { c: "#6a7594", fs: 1.8 });
    return o;
}

export function buildModularSheet(unit: ModularFurnitureItem, _room: EditorRoom, project: SheetProject, options: SheetOptions, displayUnit: LengthDisplayUnit, pageNo: number, pages: number): string {
    const G = computeUnitGeometry(unit, options);
    const scale = pickScale(G), k = 1 / scale;
    let o = `<svg class="sheet-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 297" width="420mm" height="297mm" role="img" aria-label="2D drawing of ${esc(unit.code)}">`;
    const HB = "url(#hb-pattern)", BOARD = "#eef2f8";
    o += `<defs><pattern id="hb-pattern" width="1.2" height="1.2" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="1.2" height="1.2" fill="#fff"/><line x1="0" y1="0" x2="0" y2="1.2" stroke="#8a93a8" stroke-width="0.25"/></pattern></defs>`;
    o += rect(0, 0, 420, 297, "#fff", "none") + rect(8, 8, 404, 281, "none", INK, 0.6) + rect(10, 10, 400, 277, "none", INK, 0.25);

    // VIEW 1: inside elevation
    const v1 = { x: 16, y: 14, w: 136, h: 205 };
    const Ht = G.H + G.plinth + G.top, blockH = Ht * k + 34 + (G.mount ? 12 : 0);
    const ox = v1.x + 24 + (v1.w - 28 - G.W * k) / 2, oyB = v1.y + (v1.h - blockH) / 2 + 12 + Ht * k, titleY = oyB + 20 + (G.mount ? 12 : 0);
    const X = (v: number) => ox + v * k, Y = (v: number) => oyB - (v + G.plinth) * k;
    let e = "";
    if (G.lower && G.plinth > 0) e += rect(X(30), Y(-G.plinth), G.W * k - 60 * k, G.plinth * k, HB, INK, 0.25);
    if (G.lower) e += line(X(-150), Y(-G.plinth), X(G.W + 150), Y(-G.plinth), INK, 0.5) + txt(X(-150), Y(-G.plinth) + 3, "FFL", { c: INK, a: "start", fs: 2.2 });
    e += rect(X(0), Y(G.H), G.W * k, G.H * k, "#fff", INK, 0.45);
    e += rect(X(0), Y(G.H), G.t * k, G.H * k, BOARD, INK, 0.3) + rect(X(G.W - G.t), Y(G.H), G.t * k, G.H * k, BOARD, INK, 0.3) + rect(X(0), Y(G.H), G.W * k, G.t * k, BOARD, INK, 0.3) + rect(X(0), Y(G.t), G.W * k, G.t * k, BOARD, INK, 0.3);
    G.bays.forEach((b, i) => {
        if (i < G.bays.length - 1) e += rect(X(b.x + b.cw), Y(G.H - G.t), G.t * k, (G.H - 2 * G.t) * k, BOARD, INK, 0.3);
        b.boards.forEach((y) => (e += rect(X(b.x), Y(y + G.t), b.cw * k, G.t * k, BOARD, INK, 0.3)));
        b.comps.forEach((c) => {
            const x0 = X(b.x), w = b.cw * k, y0 = Y(c.y0 + c.h), h = c.h * k;
            if (c.kind === "drawer") e += rect(x0 + 0.4, y0 + 0.4, w - 0.8, h - 0.8, "#fbfcfe", INK, 0.3) + line(x0 + w * 0.35, y0 + Math.min(h * 0.3, 2.5), x0 + w * 0.65, y0 + Math.min(h * 0.3, 2.5), INK, 0.6);
            if (c.kind === "tray") e += rect(x0 + 0.8, y0 + h * 0.45, w - 1.6, h * 0.55 - 0.6, "none", INK, 0.25, "1 0.6") + txt(x0 + w / 2, y0 + h * 0.45 - 0.6, "PULL-OUT TRAY", { c: "#55627c", fs: 1.6 });
            if (c.kind === "hang") {
                const ry = y0 + 60 * k;
                e += line(x0 + 0.6, ry, x0 + w - 0.6, ry, INK, 0.7) + `<circle cx="${x0 + 0.9}" cy="${ry}" r="0.6" fill="${INK}"/><circle cx="${x0 + w - 0.9}" cy="${ry}" r="0.6" fill="${INK}"/>`;
                e += txt(x0 + w / 2, ry - 1.2, "HANGING ROD", { c: "#55627c", fs: 1.6 });
            }
            if (c.kind === "sink") e += txt(x0 + w / 2, y0 + h / 2, "SINK + PLUMBING SPACE", { c: "#55627c", fs: 1.8 });
        });
    });
    G.bays.forEach((b) => {
        const x0 = X(b.x), w = b.cw * k;
        let big: Comp | null = null;
        b.comps.forEach((c) => {
            const y0 = Y(c.y0 + c.h), y1 = Y(c.y0), h = c.h * k;
            if (c.kind !== "drawer" && c.kind !== "tray" && (!big || c.h > big.h)) big = c;
            if (h >= 5) { const xd = x0 + w * (c.kind === "hang" ? 0.82 : 0.78); e += dimV(y1, y0, xd, null, null, c.h, displayUnit, { fs: 2.3 }); }
            else if (c.kind === "drawer" && h >= 3) e += txt(x0 + w * 0.85, (y0 + y1) / 2 + 0.8, fmt(c.h, displayUnit), { fs: 1.9 });
        });
        if (big) { const yb = Y((big as Comp).y0 + (big as Comp).h * 0.35); e += dimH(x0, x0 + w, yb, null, null, b.cw, displayUnit, { fs: 2.3 }); }
    });
    const topY = Y(G.H + G.top);
    e += dimH(X(0), X(G.W), topY - 7, topY, topY, G.W, displayUnit, { w: "bold" });
    const botY = G.lower ? Y(-G.plinth) : Y(0), chainY = botY + 6;
    e += dimH(X(0), X(G.t), chainY, Y(0), Y(0), G.t, displayUnit, { fs: 2 });
    G.bays.forEach((b) => (e += dimH(X(b.x), X(b.x + b.cw), chainY, Y(0), Y(0), b.cw, displayUnit, { fs: 2.2 }) + dimH(X(b.x + b.cw), X(b.x + b.cw + G.t), chainY, Y(0), Y(0), G.t, displayUnit, { fs: 2 })));
    const lx = X(0) - 6;
    const segs: [number, number][] = [];
    if (G.lower && G.plinth) segs.push([-G.plinth, 0]);
    segs.push([0, G.H]);
    segs.forEach(([a, b2]) => (e += dimV(Y(a), Y(b2), lx, X(0), X(0), b2 - a, displayUnit, { fs: 2.2 })));
    if (segs.length > 1) e += dimV(Y(segs[0][0]), Y(segs[segs.length - 1][1]), lx - 6, X(0), X(0), Ht, displayUnit, { w: "bold" });
    o += e + viewTitle(v1.x + v1.w / 2, titleY, "1", "FRONT ELEVATION · INSIDE (SHUTTERS REMOVED)", scale);

    // VIEW 2: closed elevation
    const v2 = { x: 156, y: 14, w: 116, h: 205 };
    const ox2 = v2.x + 20 + (v2.w - 24 - G.W * k) / 2, oy2 = oyB;
    const X2 = (v: number) => ox2 + v * k, Y2 = (v: number) => oy2 - (v + G.plinth) * k;
    let f = "";
    if (G.lower && G.plinth > 0) f += rect(X2(30), Y2(-G.plinth), G.W * k - 60 * k, G.plinth * k, HB, INK, 0.25);
    if (G.lower) f += line(X2(-120), Y2(-G.plinth), X2(G.W + 120), Y2(-G.plinth), INK, 0.5);
    f += rect(X2(0), Y2(G.H), G.W * k, G.H * k, "#fff", INK, 0.45);
    G.shutters.forEach((p) => {
        const x0 = X2(p.x), y0 = Y2(p.y + p.h), w = p.w * k, h = p.h * k;
        if (p.slide) { f += rect(x0 + ((p.k ?? 0) % 2 ? 0 : 0.3), y0, w, h, (p.k ?? 0) % 2 ? "rgba(220,230,245,.55)" : "rgba(240,244,250,.6)", INK, 0.35); }
        else {
            f += rect(x0, y0, w, h, p.glass ? "#eaf5ff" : "#fafbfd", INK, 0.35);
            if (p.drawer) f += line(x0 + w * 0.35, y0 + Math.min(h * 0.25, 2.5), x0 + w * 0.65, y0 + Math.min(h * 0.25, 2.5), INK, 0.7);
            else { const hx = p.hinge === "L" ? x0 : x0 + w, ox_ = p.hinge === "L" ? x0 + w : x0; f += `<path d="M${ox_} ${y0}L${hx} ${y0 + h / 2}L${ox_} ${y0 + h}" fill="none" stroke="#9aa6c0" stroke-width="0.22" stroke-dasharray="1.4 0.8"/>`; }
        }
    });
    const topY2 = Y2(G.H + G.top);
    f += dimH(X2(0), X2(G.W), topY2 - 7, topY2, topY2, G.W, displayUnit, { w: "bold" });
    f += dimV(Y2(G.lower ? -G.plinth : 0), Y2(G.H + G.top), X2(0) - 6, X2(0), X2(0), Ht, displayUnit, { w: "bold" });
    o += f + viewTitle(v2.x + v2.w / 2, titleY, "2", "FRONT ELEVATION · SHUTTERS CLOSED", scale);

    // VIEW 3: side section
    const colH = Ht * k + 30 + ((G.D + G.swing) * k + 28), c0 = 14 + (205 - colH) / 2;
    const v3 = { x: 276, y: c0, w: 128, h: Ht * k + 30 };
    const sx = v3.x + 14 + (v3.w - 24 - G.D * k) / 2, syB = v3.y + 10 + Ht * k;
    const XS = (v: number) => sx + v * k, YS = (v: number) => syB - (v + G.plinth) * k;
    let g = "";
    const fr = G.D - G.carcD;
    if (G.lower) g += line(XS(-100), YS(-G.plinth), XS(G.D + 100), YS(-G.plinth), INK, 0.5);
    g += rect(XS(fr), YS(G.H), G.carcD * k, G.H * k, "#fff", INK, 0.25, "1.2 0.6");
    g += rect(XS(G.D - G.back), YS(G.H - G.t), G.back * k, (G.H - 2 * G.t) * k, HB, INK, 0.3);
    const ty3 = YS(G.H + G.top) - 6;
    g += dimH(XS(0), XS(G.D), ty3, YS(G.H + G.top), YS(G.H + G.top), G.D, displayUnit, { w: "bold" });
    g += dimV(YS(G.lower ? -G.plinth : 0), YS(G.H + G.top), XS(G.D) + 5, XS(G.D), XS(G.D), Ht, displayUnit, { fs: 2.2 });
    o += g + viewTitle(v3.x + v3.w / 2, syB + 17, "3", "SIDE SECTION A-A", scale);

    // VIEW 4: top plan
    const v4 = { x: 276, y: c0 + Ht * k + 30, w: 128, h: (G.D + G.swing) * k + 28 };
    const px0 = v4.x + (v4.w - G.W * k) / 2 - 3, py0 = v4.y + 8 + G.swing * k;
    const XP = (v: number) => px0 + v * k, YP = (v: number) => py0 + v * k;
    let h4 = rect(XP(0), YP(fr), G.W * k, G.carcD * k, "#fff", INK, 0.4);
    h4 += dimH(XP(0), XP(G.W), YP(G.D) + 5, YP(G.D), YP(G.D), G.W, displayUnit, { fs: 2.2 }) + dimV(YP(0), YP(G.D), XP(G.W) + 5, XP(G.W), XP(G.W), G.D, displayUnit, { fs: 2.2 });
    o += h4 + viewTitle(v4.x + v4.w / 2, py0 + G.D * k + 15, "4", "TOP PLAN", scale);

    o += line(10, 224, 410, 224, INK, 0.3);
    o += notes(G, options, displayUnit) + iso(G, 200, 226, 70, 59) + titleBlock(G, unit, project, scale, pageNo, pages);
    o += `</svg>`;
    return o;
}