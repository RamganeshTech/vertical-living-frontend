// import type { ImportResult } from "./FloorPlanImport";
// import type { RoomOpening, Wall } from "./planReader";

// export const WALL_T = 100;   // wall thickness in mm (walls are drawn inside the room box)
// export const CEILING = 3000; // mm

// export interface SceneObject {
//   id: string;
//   category: string;
//   label: string;
//   wall?: Wall;
//   x: number; z: number; // top-left of the footprint inside the room, mm
//   w: number; d: number; // footprint size along x and z, mm
//   h: number;            // height, mm
//   color: string;
// }

// export interface SceneRoom {
//   index: number;
//   name: string;
//   kind: string;
//   w: number; d: number; // mm
//   x: number; z: number; // top-left of the room on the floor, mm
//   height: number;
//   openings: RoomOpening[];
//   objects: SceneObject[];
// }

// /* ---------- simple rule-based furniture ---------- */

// interface Tpl {
//   category: string; label: string;
//   a: number; b: number; h: number; // a = length along the wall, b = depth out from it, h = height (mm)
//   color: string;
//   place?: "wall" | "center";
//   opposite?: string; // try the wall facing the item with this category first
// }

// const KIND_ITEMS: Record<string, Tpl[]> = {
//   bedroom: [
//     { category: "bed", label: "Bed", a: 1800, b: 2000, h: 450, color: "#b08968" },
//     { category: "wardrobe", label: "Wardrobe", a: 1800, b: 600, h: 2100, color: "#8d6e63" },
//   ],
//   kids: [
//     { category: "bed", label: "Bed", a: 1000, b: 2000, h: 450, color: "#c08457" },
//     { category: "wardrobe", label: "Wardrobe", a: 1200, b: 600, h: 2100, color: "#8d6e63" },
//     { category: "desk", label: "Study table", a: 1200, b: 600, h: 750, color: "#a1887f" },
//   ],
//   kitchen: [
//     { category: "counter", label: "Kitchen counter", a: 2700, b: 600, h: 900, color: "#b0bec5" },
//     { category: "fridge", label: "Refrigerator", a: 700, b: 700, h: 1800, color: "#e0e0e0" },
//   ],
//   living: [
//     { category: "sofa", label: "Sofa", a: 2100, b: 900, h: 800, color: "#6d7a8c" },
//     { category: "tv_unit", label: "TV unit", a: 1500, b: 400, h: 500, color: "#4b4b4b", opposite: "sofa" },
//   ],
//   dining: [{ category: "dining_table", label: "Dining table", a: 1600, b: 900, h: 750, color: "#a1887f", place: "center" }],
//   bath: [
//     { category: "wc", label: "WC", a: 400, b: 700, h: 400, color: "#f5f5f5" },
//     { category: "basin", label: "Wash basin", a: 500, b: 400, h: 850, color: "#eceff1" },
//   ],
//   study: [
//     { category: "desk", label: "Desk", a: 1400, b: 650, h: 750, color: "#a1887f" },
//     { category: "bookshelf", label: "Bookshelf", a: 1200, b: 350, h: 1800, color: "#8d6e63" },
//   ],
//   pooja: [{ category: "pooja_unit", label: "Pooja unit", a: 900, b: 400, h: 1200, color: "#d4a017" }],
// };

// interface Rect { x: number; z: number; w: number; d: number }
// const OPP: Record<Wall, Wall> = { A: "C", C: "A", B: "D", D: "B" };
// const wallLen = (wall: Wall, W: number, D: number) => (wall === "A" || wall === "C" ? W : D);
// const hit = (p: Rect, q: Rect, gap: number) =>
//   p.x < q.x + q.width + gap && p.x + p.width + gap > q.x && p.z < q.z + q.depth + gap && p.z + p.depth + gap > q.z;

// /** footprint of something standing against `wall`, starting `s` mm along it (a = along, b = out from the wall) */
// function footprint(wall: Wall, s: number, a: number, b: number, W: number, D: number): Rect {
//   switch (wall) {
//     case "A": return { x: s, z: WALL_T, w: a, d: b };
//     case "C": return { x: s, z: D - WALL_T - b, w: a, d: b };
//     case "B": return { x: WALL_T, z: s, w: b, d: a };
//     default: return { x: W - WALL_T - b, z: s, w: b, d: a };
//   }
// }

// function suggestFurniture(r: { index: number; name: string; kind: string; w: number; d: number; openings: RoomOpening[] }): SceneObject[] {
//   const tpls = [...(KIND_ITEMS[r.kind] ?? [])];
//   if (r.kind === "living" && /dining/i.test(r.name)) tpls.push(...KIND_ITEMS.dining);

//   // door swings stay free; objects get added as they are placed
//   const taken: Rect[] = [];
//   for (const o of r.openings) if (o.t === "door" || o.t === "slide") taken.push(footprint(o.wall, o.x, o.width, o.width, r.width, r.depth));

//   const out: SceneObject[] = [];
//   const wallOf = new Map<string, Wall>();
//   const walls = (["A", "B", "C", "D"] as Wall[]).sort(
//     (p, q) =>
//       wallLen(q, r.width, r.depth) - wallLen(p, r.width, r.depth) ||
//       r.openings.filter((o) => o.wall === p).length - r.openings.filter((o) => o.wall === q).length,
//   );

//   const findSpot = (wall: Wall, a: number, b: number, h: number): number | null => {
//     const L = wallLen(wall, r.width, r.depth);
//     for (let s = WALL_T + 50; s + a <= L - WALL_T - 50; s += 50) {
//       const blockedByOpening = r.openings.some((o) => {
//         if (o.wall !== wall) return false;
//         if ((o.t === "window" || o.t === "vent") && h <= o.sill) return false; // low items fit under it
//         return s < o.x + o.width + 100 && s + a > o.x - 100;
//       });
//       if (blockedByOpening) continue;
//       const f = footprint(wall, s, a, b, r.width, r.depth);
//       if (taken.some((t) => hit(f, t, 100))) continue;
//       return s;
//     }
//     return null;
//   };

//   const push = (t: Tpl, rect: Rect, wall?: Wall) => {
//     taken.push(rect);
//     if (wall) wallOf.set(t.category, wall);
//     out.push({ id: `${r.index}-${out.length}`, category: t.category, label: t.label, wall, x: rect.x, z: rect.z, w: rect.width, d: rect.depth, h: t.h, color: t.color });
//   };

//   for (const t of tpls) {
//     if (t.place === "center") {
//       const rect = { x: (r.width - t.a) / 2, z: (r.depth - t.b) / 2, w: t.a, d: t.b };
//       const roomy = r.width >= t.a + 2 * (WALL_T + 600) && r.depth >= t.b + 2 * (WALL_T + 600);
//       if (roomy && !taken.some((q) => hit(rect, q, 300))) push(t, rect);
//       continue;
//     }
//     let order = walls;
//     const ref = t.opposite ? wallOf.get(t.opposite) : undefined;
//     if (ref) order = [OPP[ref], ...walls.filter((w) => w !== OPP[ref])];

//     let placed = false;
//     for (const wall of order) {
//       const across = wall === "A" || wall === "C" ? r.depth : r.width;
//       if (across - 2 * WALL_T < t.b + 900) continue; // keep a walkway
//       for (let a = t.a; a >= t.a * 0.6 && !placed; a -= 300) { // trimmed to fit
//         const s = findSpot(wall, a, t.b, t.h);
//         if (s === null) continue;
//         push(t, footprint(wall, s, a, t.b, r.width, r.depth), wall);
//         placed = true;
//       }
//       if (placed) break;
//     }
//   }
//   return out;
// }

// /* ---------- the whole floor ---------- */

// export function buildScene(data: ImportResult) {
//   const { rooms: src, mmPerPixel } = data;
//   let pos: { x: number; z: number }[];

//   if (mmPerPixel > 0 && src.every((r) => r.bbox)) {
//     // place every room where its box is on the plan
//     const xs = src.map((r) => r.bbox![0] * mmPerPixel);
//     const zs = src.map((r) => r.bbox![1] * mmPerPixel);
//     const minX = Math.min(...xs), minZ = Math.min(...zs);
//     pos = src.map((_, i) => ({ x: xs[i] - minX, z: zs[i] - minZ }));
//   } else {
//     // no plan scale: line the rooms up in rows
//     let x = 0, z = 0, rowD = 0;
//     pos = src.map((r) => {
//       if (x > 0 && x + r.width > 20000) { x = 0; z += rowD + 600; rowD = 0; }
//       const p = { x, z };
//       x += r.width + 600;
//       rowD = Math.max(rowD, r.depth);
//       return p;
//     });
//   }

//   const rooms: SceneRoom[] = src.map((r, i) => {
//     const base = { index: i, name: r.name, kind: r.kind, w: r.width, d: r.depth, openings: r.openings };
//     return {
//       ...base,
//       x: pos[i].x, z: pos[i].z, height: CEILING,
//       objects: data.addFurniture ? suggestFurniture(base) : [],
//     };
//   });

//   return {
//     rooms,
//     width: Math.max(...rooms.map((r) => r.x + r.width)),
//     depth: Math.max(...rooms.map((r) => r.z + r.depth)),
//   };
// }



//  SECOND VERSION


import type { ImportResult } from "./FloorPlanImport";
import type { Wall } from "./planReader";
// import { DEC, DEF_W, TYPES, WINCOL, dimsOf, eff, type EditRoom, type Item, type WallFin } from "./studioCatalog";
import { ACC, DEC, DEF_W, TYPES, WINCOL, dimsOf, eff, type Accessory, type EditRoom, type Item, type WallLayer } from "./studioCatalog";

export const WALL_T = 100;   // wall thickness, mm (walls are drawn inside the room box)
export const CEILING = 3000; // mm
export const WALL_ROT: Record<Wall, number> = { A: 0, B: 90, C: 180, D: 270 };
const WALLS: Wall[] = ["A", "B", "C", "D"];
const OPP: Record<Wall, Wall> = { A: "C", C: "A", B: "D", D: "B" };
const round10 = (n: number) => Math.round(n / 10) * 10;
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

let counter = 0;
export const uid = () => `i${Date.now().toString(36)}${counter++}`;
export const makeAccessory = (key: string): Accessory => ({ id: uid(), key, name: ACC[key]?.[0] });
export const wallLen = (r: { width: number; depth: number }, wall: Wall) => (wall === "A" || wall === "C" ? r.width : r.depth);
export const alongOf = (wall: Wall, px: number, pz: number) => (wall === "A" || wall === "C" ? px : pz);

/* ---------- geometry ---------- */
export interface Rect { x: number; z: number; width: number; depth: number }
const hit = (p: Rect, q: Rect, gap: number) => p.x < q.x + q.width + gap && p.x + p.width + gap > q.x && p.z < q.z + q.depth + gap && p.z + p.depth + gap > q.z;

/** footprint of something against `wall`, starting `s` mm along it (a = along the wall, b = out from it) */
export function footprint(wall: Wall, s: number, a: number, b: number, W: number, D: number): Rect {
    switch (wall) {
        case "A": return { x: s, z: WALL_T, width: a, depth: b };
        case "C": return { x: s, z: D - WALL_T - b, width: a, depth: b };
        case "B": return { x: WALL_T, z: s, width: b, depth: a };
        default: return { x: W - WALL_T - b, z: s, width: b, depth: a };
    }
}

/** where an item stands: centre, turn, and footprint size along x and z */
export function poseOf(room: { width: number; depth: number }, it: Item) {
    const { a, b } = dimsOf(it);
    if (it.wall === "F") {
        const q = it.rotation % 180 === 90;
        return { cx: it.freeX, cz: it.freeZ, rot: it.rotation, fw: q ? b : a, fd: q ? a : b };
    }
    const r = footprint(it.wall, it.offsetAlongWall, a, b, room.width, room.depth);
    return { cx: r.x + r.width / 2, cz: r.z + r.depth / 2, rot: WALL_ROT[it.wall], fw: r.width, fd: r.depth };
}

export const rectOf = (room: { width: number; depth: number }, it: Item): Rect => {
    const p = poseOf(room, it);
    return { x: p.cx - p.fw / 2, z: p.cz - p.fd / 2, width: p.fw, depth: p.fd };
};

/** upper units and wall-mounted decor never collide with floor items */
export const layerOf = (it: Item): "floor" | "up" => (it.category === "unit" ? (eff(it).row === "U" ? "up" : "floor") : DEC[it.type].wallMounted ? "up" : "floor");
export const canFree = (it: Item) => (it.category === "unit" ? eff(it).row === "L" : !DEC[it.type].wallMounted);

export function clash(room: EditRoom, it: Item): boolean {
    const r = rectOf(room, it), L = layerOf(it);
    return room.items.some((o) => o.id !== it.id && layerOf(o) === L && hit(r, rectOf(room, o), 0));
}

/** in front of a door, or in the way of a door or window on the same wall */
function blocked(room: EditRoom, it: Item): boolean {
    const { a, h, y } = dimsOf(it);
    const r = rectOf(room, it);
    const floor = layerOf(it) === "floor";
    for (const o of room.openings) {

        if (o.kind === "door" && floor && hit(r, footprint(o.wall, o.offset, o.width, o.width, room.width, room.depth), 0)) return true;
        if (it.wall !== o.wall) continue;
        if (!(it.offsetAlongWall < o.offset + o.width + 50 && it.offsetAlongWall + a > o.offset - 50)) continue;
        if (o.kind === "door" || o.kind === "slide" || o.kind === "arch") { if (y < o.sillHeight + o.height) return true; }
        else if (y + h > o.sillHeight && y < o.sillHeight + o.height) return true;
    }
    return false;
}



export function makeItem(category: "unit" | "decor", type: string, width?: number): Item {
    const base = { id: uid(), category, type, wall: "A" as Wall | "F", offsetAlongWall: WALL_T, freeX: 0, freeZ: 0, rotation: 0 };
    if (category === "unit") {
        const def = TYPES[type].defaults ?? {};
        // return { ...base, width: width ?? DEF_W[type] ?? 600, shutter: def.shutter ?? "std", accessories: [...(def.accessories ?? [])] };
        return { ...base, width: width ?? DEF_W[type] ?? 600, shutter: def.shutter ?? "std", accessories: (def.accessories ?? []).map(makeAccessory) };

    }
    const D = DEC[type];
    // return { ...base, width: width ?? D.width, color: D.colors[0][1], heightFromFloor: D.heightFromFloor ?? D.liftHeight ?? 0 };
    return { ...base, width: width ?? D.width, color: D.colors[0][1], heightFromFloor: D.heightFromFloor ?? D.liftHeight ?? 0, accessories: [] };
}

/** first free spot on a wall (the preferred one first), else the middle of the room */
export function autoPlace(room: EditRoom, it: Item, prefer?: Wall): Item {
    const { a, b } = dimsOf(it);
    const order = [...WALLS].sort((p, q) => wallLen(room, q) - wallLen(room, p));
    for (const wall of prefer ? [prefer, ...order.filter((w) => w !== prefer)] : order) {
        const across = wall === "A" || wall === "C" ? room.depth : room.width;
        if (across - 2 * WALL_T < b + 300) continue;
        for (let s = WALL_T; s + a <= wallLen(room, wall) - WALL_T; s += 50) {
            // const cand: Item = { ...it, wall, s };
            const cand: Item = { ...it, wall, offsetAlongWall: s };
            if (!clash(room, cand) && !blocked(room, cand)) return cand;
        }
    }

    if (canFree(it)) return { ...it, wall: "F", freeX: round10(room.width / 2), freeZ: round10(room.depth / 2), rotation: 0 };
    return { ...it, wall: prefer ?? "A", offsetAlongWall: WALL_T };
}

export const toFree = (room: EditRoom, id: string): EditRoom => ({
    ...room,
    items: room.items.map((x) => (x.id === id ? { ...x, wall: "F" as const, freeX: round10(room.width / 2), freeZ: round10(room.depth / 2), rotation: 0 } : x)),
});

export function toWall(room: EditRoom, id: string): EditRoom {
    const it = room.items.find((x) => x.id === id);
    if (!it) return room;
    const wall = (WALLS.find((w) => WALL_ROT[w] === it.rotation) ?? "A") as Wall;
    return { ...room, items: room.items.map((x) => (x.id === id ? autoPlace(room, { ...it, wall, offsetAlongWall: WALL_T }, wall) : x)) };
}

/** swap with the neighbour on the same wall and row */
export function moveNeighbor(room: EditRoom, id: string, dir: -1 | 1): EditRoom {
    const it = room.items.find((x) => x.id === id);
    if (!it || it.wall === "F") return room;
    const L = layerOf(it);
    const row = room.items.filter((x) => x.wall === it.wall && layerOf(x) === L).sort((p, q) => p.offsetAlongWall - q.offsetAlongWall);
    const i = row.findIndex((x) => x.id === id), j = i + dir;
    if (j < 0 || j >= row.length) return room;
    const [p, q] = i < j ? [row[i], row[j]] : [row[j], row[i]];

    const gap = Math.max(0, q.offsetAlongWall - (p.offsetAlongWall + dimsOf(p).a));
    const qs = p.offsetAlongWall, ps = p.offsetAlongWall + dimsOf(q).a + gap;
    return { ...room, items: room.items.map((x) => (x.id === q.id ? { ...x, offsetAlongWall: qs } : x.id === p.id ? { ...x, offsetAlongWall: ps } : x)) };
}

export function duplicateItem(room: EditRoom, id: string): { room: EditRoom; id: string } {
    const it = room.items.find((x) => x.id === id)!;
    const { a } = dimsOf(it);
    // let copy: Item = { ...it, id: uid(), accessories: it.accessories ? [...it.accessories] : undefined };
    let copy: Item = { ...it, id: uid(), accessories: it?.accessories?.map((a) => ({ ...a, id: uid() })) };
    copy = it.wall === "F"
        ? { ...copy, freeX: Math.min(room.width - 200, it.freeX + a + 50) }
        : { ...copy, offsetAlongWall: Math.min(wallLen(room, it.wall) - WALL_T - a, it.offsetAlongWall + a) };

    if (clash(room, copy)) copy = autoPlace(room, copy, it.wall === "F" ? undefined : it.wall);
    return { room: { ...room, items: [...room.items, copy] }, id: copy.id };
}

/* ---------- dragging ---------- */
export type Drop = { wall: Wall; s: number } | { free: true; fx: number; fz: number; rot: number };

/** where an item lands when dragged to the point (px, pz) in the room, in mm: along a wall, or free in the room */
export function dropTarget(room: EditRoom, it: Item, px: number, pz: number, grab: number | null): Drop | null {
    const { a, b } = dimsOf(it);
    let best: { w: Wall; al: number; di: number; L: number } | null = null;
    for (const w of WALLS) {
        const al = alongOf(w, px, pz);
        const di = w === "A" ? pz - WALL_T : w === "C" ? room.depth - WALL_T - pz : w === "B" ? px - WALL_T : room.width - WALL_T - px;
        const L = wallLen(room, w);
        if (al < -400 || al > L + 400) continue;
        if (!best || di < best.di) best = { w, al, di, L };
    }
    if (canFree(it) && (!best || best.di > b + 250)) {
        const rot = it.wall === "F" ? it.rotation : best ? WALL_ROT[best.w] : 0;
        return { free: true, fx: round10(clamp(px, 200, room.width - 200)), fz: round10(clamp(pz, 200, room.depth - 200)), rot };
    }
    if (!best) return null;
    const lo = WALL_T, hi = best.L - WALL_T;
    let st = round10(best.al - (grab != null && it.wall === best.w ? grab : a / 2));
    st = Math.max(lo, Math.min(hi - a, st));
    const layer = layerOf(it);
    for (const q of room.items) {
        if (q.id === it.id || q.wall !== best.w || layerOf(q) !== layer) continue;
        for (const e of [q.offsetAlongWall - a, q.offsetAlongWall + dimsOf(q).a]) if (Math.abs(st - e) < 90) st = e;
    }
    if (Math.abs(st - lo) < 90) st = lo;
    if (Math.abs(hi - a - st) < 90) st = hi - a;
    return { wall: best.w, s: Math.max(lo, st) };
}
export const applyDrop = (it: Item, t: Drop): Item =>
    "free" in t ? { ...it, wall: "F", freeX: t.fx, freeZ: t.fz, rotation: t.rot } : { ...it, wall: t.wall, offsetAlongWall: t.s };

/* ---------- room size: width moves walls A and C, depth moves walls B and D ---------- */
export function resizeRoom(r: EditRoom, patch: Partial<Pick<EditRoom, "width" | "depth" | "height">>): EditRoom {
    const next = { ...r, ...patch };
    const items = next.items.map((it) => {
        if (it.wall === "F") return { ...it, freeX: clamp(it.freeX, 200, next.width - 200), freeZ: clamp(it.freeZ, 200, next.depth - 200) };
        return { ...it, offsetAlongWall: Math.max(WALL_T, Math.min(wallLen(next, it.wall) - WALL_T - dimsOf(it).a, it.offsetAlongWall)) };
    });
    return { ...next, items };
}

/* ---------- first suggestions ---------- */
type Tpl = { cls: "unit" | "decor"; type: string; w?: number; center?: boolean; opposite?: string; follow?: boolean };
const un = (type: string, w: number, o: Partial<Tpl> = {}): Tpl => ({ cls: "unit", type, w, ...o });
const dec = (type: string, o: Partial<Tpl> = {}): Tpl => ({ cls: "decor", type, ...o });
const SUGGEST: Record<string, Tpl[]> = {
    bedroom: [un("bed_q", 1650), un("robe", 1800)],
    kids: [un("bed_s", 1000), un("robe", 1200), un("study", 1200)],
    kitchen: [un("sink", 900), un("drawer", 600, { follow: true }), un("base", 600, { follow: true }), un("base", 600, { follow: true }), dec("fridge_sd")],
    living: [dec("sofa3"), un("tv", 1500, { opposite: "sofa3" })],
    dining: [dec("dining4", { center: true })],
    bath: [dec("wc"), dec("basin")],
    study: [un("study", 1400), un("book", 1200)],
    pooja: [un("pooja", 900)],
};

function suggestFurniture(room: EditRoom): Item[] {
    const tpls = [...(SUGGEST[room.kind] ?? [])];
    if (room.kind === "living" && /dining/i.test(room.name)) tpls.push(dec("dining4", { center: true }));
    let cur: EditRoom = { ...room, items: [] };
    const wallOf = new Map<string, Wall>();
    let lastWall: Wall | undefined;
    const walls = [...WALLS].sort(
        (p, q) => wallLen(room, q) - wallLen(room, p) || room.openings.filter((o) => o.wall === p).length - room.openings.filter((o) => o.wall === q).length,
    );

    for (const t of tpls) {
        const base = makeItem(t.cls, t.type, t.w);
        const { b } = dimsOf(base);
        if (t.center) {

            const free: Item = { ...base, wall: "F", freeX: round10(room.width / 2), freeZ: round10(room.depth / 2), rotation: 0 };
            const r = rectOf(cur, free);
            const roomy = room.width >= r.width + 2 * (WALL_T + 600) && room.depth >= r.depth + 2 * (WALL_T + 600);

            if (roomy && !clash(cur, free) && !blocked(cur, free)) cur = { ...cur, items: [...cur.items, free] };
            continue;
        }
        const first = t.follow ? lastWall : t.opposite && wallOf.has(t.opposite) ? OPP[wallOf.get(t.opposite)!] : undefined;
        const order = first ? [first, ...walls.filter((w) => w !== first)] : walls;
        let done = false;
        for (const wall of order) {
            if (done) break;
            const across = wall === "A" || wall === "C" ? room.depth : room.width;
            if (across - 2 * WALL_T < b + 900) continue; // keep a walkway
            const L = wallLen(room, wall);
            for (const k of t.cls === "unit" ? [1, 0.8, 0.6] : [1]) { // units are trimmed to fit

                const w = t.cls === "unit" ? Math.max(150, Math.round((base.width * k) / 50) * 50) : base.width;
                for (let s = WALL_T; s + w <= L - WALL_T && !done; s += 50) {
                    const cand: Item = { ...base, wall, offsetAlongWall: s, width: w };

                    if (clash(cur, cand) || blocked(cur, cand)) continue;
                    cur = { ...cur, items: [...cur.items, cand] };
                    wallOf.set(t.type, wall);
                    lastWall = wall;
                    done = true;
                }
                if (done) break;
            }
        }
    }
    return cur.items;
}



type Theme = { finish: string; color: string; floor: string; fc: string; wall: string; top?: string; tile?: boolean };
const THEME: Record<string, Theme> = {
    kitchen: { finish: "f_acr", color: "#C8102E", floor: "vit", fc: "#A9A8A3", wall: "#F1ECE2", top: "top_qz" },
    bedroom: { finish: "f_lam", color: "#B98A55", floor: "wood", fc: "#B98A55", wall: "#B9C7B0" },
    kids: { finish: "f_lamg", color: "#1F4FD8", floor: "wood", fc: "#B98A55", wall: "#BFD0DE" },
    living: { finish: "f_ven", color: "#6B4429", floor: "marble", fc: "#E3D4BA", wall: "#CFC9BF" },
    dining: { finish: "f_pu", color: "#8FA98B", floor: "vit", fc: "#D8C7A9", wall: "#F1ECE2" },
    foyer: { finish: "f_lam", color: "#8A5A2B", floor: "vit", fc: "#D8C7A9", wall: "#F1ECE2" },
    pooja: { finish: "f_ven", color: "#8A5A2B", floor: "marble", fc: "#E3D4BA", wall: "#F1ECE2" },
    utility: { finish: "f_lam", color: "#8FA98B", floor: "anti", fc: "#AFBFA6", wall: "#ECE8E1", tile: true },
    study: { finish: "f_lam", color: "#2E3440", floor: "wood", fc: "#B98A55", wall: "#BFD0DE" },
    bath: { finish: "f_lam", color: "#B98A55", floor: "anti", fc: "#AFBFA6", wall: "#ECE8E1", tile: true },
    balcony: { finish: "f_lam", color: "#B98A55", floor: "anti", fc: "#AFBFA6", wall: "#F1ECE2" },
    other: { finish: "f_lam", color: "#B98A55", floor: "vit", fc: "#D8C7A9", wall: "#F1ECE2" },
};

export function buildScene(data: ImportResult): EditRoom[] {
    const { rooms: src, mmPerPixel } = data;
    let pos: { x: number; z: number }[];
    // if (mmPerPixel > 0 && src.every((r) => r.bbox)) {
    //     const xs = src.map((r) => r.bbox![0] * mmPerPixel), zs = src.map((r) => r.bbox![1] * mmPerPixel);

    if (mmPerPixel > 0 && src.every((r) => r.boundingBox)) {
        const xs = src.map((r) => r.boundingBox![0] * mmPerPixel), zs = src.map((r) => r.boundingBox![1] * mmPerPixel);
        const minX = Math.min(...xs), minZ = Math.min(...zs);
        pos = src.map((_, i) => ({ x: xs[i] - minX, z: zs[i] - minZ }));
    } else {
        let x = 0, z = 0, rowD = 0; // no plan scale: line the rooms up in rows
        pos = src.map((r) => {
            if (x > 0 && x + r.width > 20000) { x = 0; z += rowD + 600; rowD = 0; }
            const p = { x, z };
            x += r.width + 600;
            rowD = Math.max(rowD, r.depth);
            return p;
        });
    }


    return src.map((r, i) => {
        const th = THEME[r.kind] ?? THEME.other;
        // const fin = (): WallFin => (th.tile ? { t: "tile", c: th.wall, p: "t300x600", h: 2100 } : { t: "paint", c: th.wall });
        // const fin = (): WallFin => (th.tile
        //     ? { finishType: "tile", color: th.wall, pattern: "t300x600", tiledHeight: 2100 }
        //     : { finishType: "paint", color: th.wall });

        const makeLayers = (): WallLayer[] => [
            th.tile
                ? { id: uid(), layerType: "tile", startHeight: 0, endHeight: 2100, colorHex: th.wall, pattern: "t300x600" }
                : { id: uid(), layerType: "paint", startHeight: 0, endHeight: 0, colorHex: th.wall },
        ];
        const makeWalls = () => (["A", "B", "C", "D"] as Wall[]).map((label) => ({ id: uid(), label, layers: makeLayers() }));

        const room: EditRoom = {
            id: `r${i}`, name: r.name, kind: r.kind, width: r.width, depth: r.depth, height: CEILING, floorX: pos[i].x, floorZ: pos[i].z,
            openings: r.openings.map((o) => ({ id: uid(), wall: o.wall, kind: o.kind, offset: o.offset, width: o.width, height: o.height, sillHeight: o.sillHeight, code: o.code, frameColor: o.kind === "door" ? "#6B4429" : WINCOL[0][1] })),
            items: [],
            // wallFinishes: { A: fin(), B: fin(), C: fin(), D: fin() },
            walls: makeWalls(),
            carcass: "ply_bwp", finish: th.finish, furnitureColor: th.color, countertop: th.top ?? "none",
            floorFinish: th.floor, floorColor: th.fc
        };
        return data.addFurniture ? { ...room, items: suggestFurniture(room) } : room;
    });
}

export const floorExtent = (rooms: EditRoom[]) => ({
    width: Math.max(...rooms.map((r) => r.floorX + r.width)),
    depth: Math.max(...rooms.map((r) => r.floorZ + r.depth)),
});