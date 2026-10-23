// import { useLayoutEffect, useMemo } from "react";
// import * as THREE from "three";
// import { Canvas, useThree, type ThreeEvent } from "@react-three/fiber";
// import { Edges, Html, OrbitControls } from "@react-three/drei";
// import type { Wall } from "./planReader";
// import { WALL_T, type SceneRoom } from "./studioScene";

// const S = 0.001; // mm to metres
// type V3 = [number, number, number];

// const FLOOR: Record<string, string> = {
//   bedroom: "#e6dccd", kids: "#e8dcc8", kitchen: "#dfe3e6", living: "#e5e1d8", dining: "#e5e1d8",
//   bath: "#d7e3ea", balcony: "#d9e2d3", foyer: "#e5e1d8",
// };

// /* one box, given by its two corners in mm */
// function Block(props: {
//   min: V3; max: V3; color: string; opacity?: number; ghost?: boolean; highlight?: boolean;
//   onClick?: (e: ThreeEvent<MouseEvent>) => void;
// }) {
//   const { min, max, color, opacity = 1, ghost, highlight, onClick } = props;
//   const size: V3 = [(max[0] - min[0]) * S, (max[1] - min[1]) * S, (max[2] - min[2]) * S];
//   const pos: V3 = [((min[0] + max[0]) / 2) * S, ((min[1] + max[1]) / 2) * S, ((min[2] + max[2]) / 2) * S];
//   return (
//     <mesh position={pos} onClick={onClick} raycast={ghost ? () => null : undefined}>
//       <boxGeometry args={size} />
//       <meshStandardMaterial color={color} transparent={opacity < 1} opacity={opacity} depthWrite={opacity >= 1} />
//       {highlight && <Edges color="#ff4a1c" />}
//     </mesh>
//   );
// }

// /* where a wall sits: `at` gives the box for a piece of that wall (s along the wall, y up, t depth into the room) */
// function wallAt(label: Wall, w: number, d: number) {
//   const T = WALL_T;
//   switch (label) {
//     case "A": return { len: w, at: (s0: number, s1: number, y0: number, y1: number, t0 = 0, t1 = T) => ({ min: [s0, y0, t0] as V3, max: [s1, y1, t1] as V3 }) };
//     case "C": return { len: w, at: (s0: number, s1: number, y0: number, y1: number, t0 = 0, t1 = T) => ({ min: [s0, y0, d - t1] as V3, max: [s1, y1, d - t0] as V3 }) };
//     case "B": return { len: d, at: (s0: number, s1: number, y0: number, y1: number, t0 = 0, t1 = T) => ({ min: [t0, y0, s0] as V3, max: [t1, y1, s1] as V3 }) };
//     default: return { len: d, at: (s0: number, s1: number, y0: number, y1: number, t0 = 0, t1 = T) => ({ min: [w - t1, y0, s0] as V3, max: [w - t0, y1, s1] as V3 }) };
//   }
// }

// /* a wall as solid pieces around its door and window holes */
// function wallPieces(room: SceneRoom, label: Wall) {
//   const f = wallAt(label, room.w, room.d);
//   const H = room.height;
//   const ops = room.openings.filter((o) => o.wall === label).sort((p, q) => p.x - q.x);
//   const pieces: { min: V3; max: V3 }[] = [];
//   let cur = 0;
//   for (const o of ops) {
//     const s0 = Math.max(cur, o.x), s1 = Math.min(f.len, o.x + o.w);
//     if (s1 <= s0) continue;
//     if (s0 > cur) pieces.push(f.at(cur, s0, 0, H));
//     const top = Math.min(H, o.sill + o.h);
//     if (o.sill > 0) pieces.push(f.at(s0, s1, 0, o.sill));
//     if (top < H) pieces.push(f.at(s0, s1, top, H));
//     cur = s1;
//   }
//   if (cur < f.len) pieces.push(f.at(cur, f.len, 0, H));
//   return pieces;
// }

// interface RoomMeshProps {
//   room: SceneRoom;
//   detail: boolean; // true: this room alone, false: part of the whole floor
//   selectedId: string | null;
//   onSelect: (id: string | null) => void;
//   onOpenRoom: (index: number) => void;
// }

// function RoomMesh({ room, detail, selectedId, onSelect, onOpenRoom }: RoomMeshProps) {
//   const { w, d, height: H } = room;
//   // on the whole floor any click opens the room, in the room view it selects the thing you clicked
//   const click = (id: string) => (e: ThreeEvent<MouseEvent>) => {
//     e.stopPropagation();
//     if (detail) onSelect(id);
//     else onOpenRoom(room.index);
//   };
//   const origin: V3 = detail ? [0, 0, 0] : [room.x * S, 0, room.z * S];

//   return (
//     <group position={origin}>
//       <Block min={[0, -40, 0]} max={[w, 0, d]} color={FLOOR[room.kind] ?? "#e5e1d8"} onClick={detail ? undefined : click("floor")} />

//       {(["A", "B", "C", "D"] as Wall[]).map((label) => {
//         const fade = detail && (label === "C" || label === "D"); // the two walls nearest the camera
//         return wallPieces(room, label).map((p, n) => (
//           <Block
//             key={`${label}${n}`} min={p.min} max={p.max} color="#f4f1ea"
//             opacity={fade ? 0.15 : 1} ghost={fade}
//             highlight={selectedId === `wall:${label}`}
//             onClick={click(`wall:${label}`)}
//           />
//         ));
//       })}

//       {room.openings.map((o, n) => {
//         if (o.t === "arch") return null;
//         const f = wallAt(o.wall, w, d);
//         const s1 = Math.min(f.len, o.x + o.w);
//         const top = Math.min(H, o.sill + o.h);
//         const glass = o.t === "window" || o.t === "slide";
//         const b = glass ? f.at(o.x, s1, o.sill, top, 35, 65) : f.at(o.x, s1, o.sill, top, 30, 70);
//         return (
//           <Block
//             key={`op${n}`} min={b.min} max={b.max}
//             color={glass ? "#9fd4ff" : o.t === "door" ? "#7a4a2b" : "#5b6177"}
//             opacity={glass ? 0.35 : 1}
//             highlight={selectedId === `opening:${n}`}
//             onClick={click(`opening:${n}`)}
//           />
//         );
//       })}

//       {room.objects.map((obj) => (
//         <Block
//           key={obj.id} min={[obj.x, 0, obj.z]} max={[obj.x + obj.w, obj.h, obj.z + obj.d]} color={obj.color}
//           highlight={selectedId === `object:${obj.id}`} onClick={click(`object:${obj.id}`)}
//         />
//       ))}

//       {!detail && (
//         <Html position={[(w * S) / 2, 0.05, (d * S) / 2]} center zIndexRange={[10, 0]} style={{ pointerEvents: "none" }}>
//           <span className="whitespace-nowrap rounded bg-white/85 px-1.5 py-0.5 text-[11px] font-semibold text-gray-800 shadow-sm">{room.name}</span>
//         </Html>
//       )}
//     </group>
//   );
// }

// /* puts the camera back whenever the room or the view changes */
// function CameraRig({ center, span, view, resetKey }: { center: V3; span: number; view: "3d" | "top"; resetKey: string }) {
//   const camera = useThree((s) => s.camera);
//   const controls = useThree((s) => s.controls) as unknown as { target: THREE.Vector3; update: () => void } | null;
//   useLayoutEffect(() => {
//     const dist = span * 1.5 + 2;
//     const dir = (view === "top" ? new THREE.Vector3(0, 1, 0.001) : new THREE.Vector3(0.55, 0.75, 0.9)).normalize();
//     camera.position.set(center[0] + dir.x * dist, center[1] + dir.y * dist, center[2] + dir.z * dist);
//     camera.lookAt(center[0], center[1], center[2]);
//     if (controls) {
//       controls.target.set(center[0], center[1], center[2]);
//       controls.update();
//     }
//   }, [resetKey, controls]);
//   return null;
// }

// interface Props {
//   rooms: SceneRoom[];
//   width: number;
//   depth: number;
//   openIndex: number | null; // null = whole floor
//   view: "3d" | "top";
//   selectedId: string | null;
//   onSelect: (id: string | null) => void;
//   onOpenRoom: (index: number) => void;
// }

// export default function StudioScene3D({ rooms, width, depth, openIndex, view, selectedId, onSelect, onOpenRoom }: Props) {
//   const room = openIndex === null ? null : rooms[openIndex];
//   const center = useMemo<V3>(
//     () => (room ? [(room.w * S) / 2, room.height * S * 0.3, (room.d * S) / 2] : [(width * S) / 2, 0, (depth * S) / 2]),
//     [room, width, depth],
//   );
//   const span = room ? Math.max(room.w, room.d) * S : Math.max(width, depth) * S;

//   return (
//     <Canvas camera={{ fov: 40, near: 0.05, far: 500, position: [10, 10, 10] }} onPointerMissed={() => onSelect(null)}>
//       <color attach="background" args={["#eef0f3"]} />
//       <ambientLight intensity={0.8} />
//       <directionalLight position={[8, 14, 6]} intensity={1.1} />
//       <CameraRig center={center} span={span} view={view} resetKey={`${openIndex ?? "floor"}-${view}`} />
//       <OrbitControls makeDefault target={center} />
//       {room ? (
//         <RoomMesh room={room} detail selectedId={selectedId} onSelect={onSelect} onOpenRoom={onOpenRoom} />
//       ) : (
//         rooms.map((r) => <RoomMesh key={r.index} room={r} detail={false} selectedId={null} onSelect={onSelect} onOpenRoom={onOpenRoom} />)
//       )}
//     </Canvas>
//   );
// }



// SECOND VERSION

import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { Canvas, useThree, type ThreeEvent } from "@react-three/fiber";
import { Edges, Html, OrbitControls } from "@react-three/drei";
import type { Wall } from "./planReader";
import { DEC, FINISH_LOOK, doorCount, eff, type EditRoom, type Item } from "./studioCatalog";
import { WALL_T, floorExtent, poseOf } from "./studioScene";

const S = 0.001; // mm to metres

let grabbing = false; // true while an item is being dragged
const setCursor = (c: string) => { if (!grabbing) document.body.style.cursor = c; };

type V3 = [number, number, number];
const KIND_FLOOR: Record<string, string> = { bedroom: "#e6dccd", kids: "#e8dcc8", kitchen: "#dfe3e6", living: "#e5e1d8", dining: "#e5e1d8", bath: "#d7e3ea", balcony: "#d9e2d3", foyer: "#e5e1d8" };

/* ---------- materials and boxes ---------- */
type MatKind = "fin" | "carc" | "glass" | "top" | "steel" | "dark" | "mirror" | "tv" | "color";
interface Look { finish: string; color: string; top: string }
interface PP { x: number; y: number; z: number; w: number; h: number; d: number; kind: MatKind; color?: string; cyl?: boolean } // x,z = centre, y = bottom (mm)

function Mat({ kind, look, color }: { kind: MatKind; look: Look; color?: string }) {
    switch (kind) {
        // case "fin": { const L = FINISH_LOOK[look.finish] ?? FINISH_LOOK.f_lam; return <meshPhysicalMaterial color={look.color} roughness={L.rough} clearcoat={L.clear} clearcoatRoughness={0.06} metalness={L.metal ?? 0} />; }
        case "fin": { const L = FINISH_LOOK[look.finish] ?? FINISH_LOOK.f_lam; return <meshPhysicalMaterial color={look.color} roughness={L.roughness} clearcoat={L.clearcoat} clearcoatRoughness={0.06} metalness={L.metalness ?? 0} />; }
        case "carc": return <meshStandardMaterial color="#ece6da" roughness={0.75} />;
        case "glass": return <meshPhysicalMaterial color="#d9eef3" transparent opacity={0.28} roughness={0.04} depthWrite={false} />;
        case "top": return <meshStandardMaterial color={look.top === "top_qz" ? "#ece9e3" : "#2a2a2e"} roughness={0.25} />;
        case "steel": return <meshStandardMaterial color="#a3a9b1" metalness={0.9} roughness={0.22} />;
        case "dark": return <meshStandardMaterial color="#2f323b" roughness={0.6} />;
        case "mirror": return <meshStandardMaterial color="#dde8ee" metalness={0.35} roughness={0.04} />;
        case "tv": return <meshStandardMaterial color="#0b0c10" roughness={0.2} />;
        default: return <meshStandardMaterial color={color ?? "#cccccc"} roughness={0.7} />;
    }
}

function Part({ p, look }: { p: PP; look: Look }) {
    return (
        <mesh position={[p.x * S, (p.y + p.h / 2) * S, p.z * S]}>
            {p.cyl ? <cylinderGeometry args={[(p.w / 2) * S, (p.w / 2) * S, p.h * S, 24]} /> : <boxGeometry args={[p.w * S, p.h * S, p.d * S]} />}
            <Mat kind={p.kind} look={look} color={p.color} />
        </mesh>
    );
}

/* a box given by two corners in mm (floor, walls, openings) */


function Block(props: { min: V3; max: V3; color: string; opacity?: number; ghost?: boolean; highlight?: boolean; onClick?: (e: ThreeEvent<MouseEvent>) => void }) {
    const { min, max, color, opacity = 1, ghost, highlight, onClick } = props;
    return (
        <mesh
            position={[((min[0] + max[0]) / 2) * S, ((min[1] + max[1]) / 2) * S, ((min[2] + max[2]) / 2) * S]}
            onClick={onClick} raycast={ghost ? () => null : undefined}
            onPointerOver={onClick ? () => setCursor("pointer") : undefined}
            onPointerOut={onClick ? () => setCursor("") : undefined}
        >
            <boxGeometry args={[(max[0] - min[0]) * S, (max[1] - min[1]) * S, (max[2] - min[2]) * S]} />
            <meshStandardMaterial color={color} transparent={opacity < 1} opacity={opacity} depthWrite={opacity >= 1} />
            {highlight && <Edges color="#ff4a1c" />}
        </mesh>
    );
}



/* ---------- furniture shapes, drawn from the same flags the options use ---------- */
const T18 = 18;
function unitParts(it: Item, hasTop: boolean): PP[] {
    
    const T = eff(it), a = it.width, b = T.depth, h = T.height, y0 = T.heightFromFloor, out: PP[] = [];
    if (T.unitKind === "bed") {
        out.push({ x: 0, y: 0, z: 0, w: a, h: T.height, d: b, kind: "fin" });
        out.push({ x: 0, y: T.height, z: 100, w: a - 80, h: 200, d: b - 260, kind: "color", color: "#f2f0ea" });
        out.push({ x: 0, y: 0, z: -b / 2 + 30, w: a + 40, h: T.headboardHeight ?? 1000, d: 60, kind: "fin" });
        return out;
    }
    if (T.unitKind === "study") {
        out.push({ x: 0, y: h - 30, z: 0, w: a, h: 30, d: b, kind: "fin" });
        out.push({ x: -a / 2 + T18 / 2, y: 0, z: 0, w: T18, h: h - 30, d: b, kind: "fin" });
        out.push({ x: a / 2 - T18 / 2, y: 0, z: 0, w: T18, h: h - 30, d: b, kind: "fin" });
        out.push({ x: 0, y: 300, z: -b / 2 + 9, w: a - 2 * T18, h: Math.max(50, h - 330), d: 18, kind: "fin" });
        return out;
    }
    if (T.unitKind === "mirror") return [{ x: 0, y: y0, z: 0, w: a, h, d: T.depth, kind: "mirror" }];

    if (T.row === "L" && y0 > 0 && y0 <= 150) out.push({ x: 0, y: 0, z: -30, w: a - 20, h: y0, d: b - 60, kind: "dark" }); // plinth
    out.push({ x: 0, y: y0, z: -b / 2 + 4, w: a, h, d: 8, kind: "carc" });
    out.push({ x: -a / 2 + T18 / 2, y: y0, z: 0, w: T18, h, d: b, kind: "carc" });
    out.push({ x: a / 2 - T18 / 2, y: y0, z: 0, w: T18, h, d: b, kind: "carc" });
    out.push({ x: 0, y: y0 + h - T18, z: 0, w: a - 2 * T18, h: T18, d: b, kind: "carc" });
    out.push({ x: 0, y: y0, z: 0, w: a - 2 * T18, h: T18, d: b, kind: "carc" });
    const ns = T.drawerCount ? 0 : T.shelfCount ?? 0;

    for (let i = 1; i <= ns; i++) out.push({ x: 0, y: y0 + (h * i) / (ns + 1), z: 0, w: a - 2 * T18, h: T18, d: b - 20, kind: "carc" });
    if (T.hasHangingRod) out.push({ x: 0, y: y0 + h - 250, z: 0, w: a - 2 * T18, h: 20, d: 20, kind: "steel" });

    const fz = b / 2 - 9;
    if (T.drawerCount) { // drawer units: drawer fronts, no shutters
        const n = T.drawerCount, fh = (h - 3 * (n + 1)) / n;
        for (let i = 0; i < n; i++) {
            const y = y0 + 3 + i * (fh + 3);
            out.push({ x: 0, y, z: fz, w: a - 6, h: fh, d: 18, kind: "fin" });
            out.push({ x: 0, y: y + fh - 40, z: fz + 12, w: Math.min(160, a * 0.5), h: 8, d: 10, kind: "steel" });
        }
    } else {
        const n = doorCount(it), dw = a / Math.max(1, n);
        for (let i = 0; i < n; i++) {
            const x = -a / 2 + dw * (i + 0.5);
            out.push({ x, y: y0 + 3, z: fz, w: dw - 4, h: h - 6, d: 18, kind: it.shutter === "glass" ? "glass" : "fin" });
            out.push({ x: x + (i % 2 === 0 ? dw / 2 - 40 : -dw / 2 + 40), y: y0 + h / 2 - 60, z: fz + 12, w: 8, h: 120, d: 10, kind: "steel" });
        }
    }
    if (T.hasCountertop && hasTop) out.push({ x: 0, y: y0 + h, z: 10, w: a + 4, h: 40, d: b + 20, kind: "top" });
    if (T.hasSink && hasTop) out.push({ x: 0, y: y0 + h + 40, z: 0, w: Math.max(200, a - 300), h: 6, d: Math.max(200, b - 200), kind: "steel" });
    if (T.hasTvPanel) out.push({ x: 0, y: y0 + h + 120, z: -b / 2 + 40, w: Math.min(1400, a * 0.9), h: 700, d: 40, kind: "tv" });
    return out;
}

function decorParts(it: Item, H: number): PP[] {
   
    const D = DEC[it.type], a = it.width, b = D.depth, y0 = it.heightFromFloor ?? 0, c = it.color ?? D.colors[0][1];
    const h = it.type === "curtains" ? Math.max(1000, H - y0 - 120) : D.height;

    if (["sofa3", "sofa2", "armchair"].includes(it.type)) {
        return [
            { x: 0, y: y0, z: 0, w: a, h: Math.min(h, 450), d: b, kind: "color", color: c },
            { x: 0, y: y0 + 450, z: -b / 2 + 100, w: a, h: Math.max(50, h - 450), d: 200, kind: "color", color: c },
            { x: -a / 2 + 90, y: y0 + 450, z: 40, w: 180, h: 150, d: b - 160, kind: "color", color: c },
            { x: a / 2 - 90, y: y0 + 450, z: 40, w: 180, h: 150, d: b - 160, kind: "color", color: c },
        ];
    }
    if (D.isRound) { const r = Math.min(a, b); return [{ x: 0, y: y0, z: 0, w: r, h, d: r, kind: "color", color: c, cyl: true }]; }
    return [{ x: 0, y: y0, z: 0, w: a, h, d: b, kind: "color", color: c }];
}

function ItemMesh({ room, it, look, selected, onDown }: { room: EditRoom; it: Item; look: Look; selected: boolean; onDown?: (e: ThreeEvent<PointerEvent>) => void }) {
    const p = poseOf(room, it);
    const parts = it.category === "unit" ? unitParts(it, room.countertop !== "none") : decorParts(it, room.height);

    const y0 = Math.min(...parts.map((q) => q.y)), y1 = Math.max(...parts.map((q) => q.y + q.h));
    const a = it.width, b = it.category === "unit" ? eff(it).depth : DEC[it.type].depth;
    return (

        <group
            position={[p.cx * S, 0, p.cz * S]} rotation={[0, (p.rot * Math.PI) / 180, 0]}
            onPointerDown={onDown}
            onClick={onDown ? (e) => e.stopPropagation() : undefined}
            onPointerOver={onDown ? (e) => { e.stopPropagation(); setCursor("grab"); } : undefined}
            onPointerOut={onDown ? () => setCursor("") : undefined}
        >

            {parts.map((q, i) => <Part key={i} p={q} look={look} />)}
            {selected && (
                <mesh position={[0, ((y0 + y1) / 2) * S, 0]} raycast={() => null}>
                    <boxGeometry args={[(a + 20) * S, (y1 - y0 + 20) * S, (b + 20) * S]} />
                    <meshBasicMaterial transparent opacity={0} depthWrite={false} />
                    <Edges color="#ff4a1c" />
                </mesh>
            )}
        </group>
    );
}

/* ---------- walls with door and window holes ---------- */
function wallAt(label: Wall, w: number, d: number) {
    const T = WALL_T;
    switch (label) {
        case "A": return { len: w, at: (s0: number, s1: number, y0: number, y1: number, t0 = 0, t1 = T) => ({ min: [s0, y0, t0] as V3, max: [s1, y1, t1] as V3 }) };
        case "C": return { len: w, at: (s0: number, s1: number, y0: number, y1: number, t0 = 0, t1 = T) => ({ min: [s0, y0, d - t1] as V3, max: [s1, y1, d - t0] as V3 }) };
        case "B": return { len: d, at: (s0: number, s1: number, y0: number, y1: number, t0 = 0, t1 = T) => ({ min: [t0, y0, s0] as V3, max: [t1, y1, s1] as V3 }) };
        default: return { len: d, at: (s0: number, s1: number, y0: number, y1: number, t0 = 0, t1 = T) => ({ min: [w - t1, y0, s0] as V3, max: [w - t0, y1, s1] as V3 }) };
    }
}

/** a wall as solid pieces around its holes, coloured by the wall finish (tiles stop at the tiled height) */
// function wallBlocks(room: EditRoom, label: Wall) {
//     const f = wallAt(label, room.width, room.depth), H = room.height, fin = room.wallFinishes[label];
//     const plain = "#e4dfd6";
//     const low = fin.finishType === "none" ? plain : fin.color;
//     const tileTop = fin.finishType === "tile" && (fin.tiledHeight ?? 0) > 0 && (fin.tiledHeight ?? 0) < H ? (fin.tiledHeight as number) : H;
//     const high = fin.finishType === "tile" ? plain : low;

//     const pieces: { min: V3; max: V3 }[] = [];
//     let cur = 0;
//     for (const o of room.openings.filter((q) => q.wall === label).sort((p, q) => p.offset - q.offset)) {
//         const s0 = Math.max(cur, o.offset), s1 = Math.min(f.len, o.offset + o.width);
//         if (s1 <= s0) continue;
//         if (s0 > cur) pieces.push(f.at(cur, s0, 0, H));
//         const top = Math.min(H, o.sillHeight + o.height);
//         if (o.sillHeight > 0) pieces.push(f.at(s0, s1, 0, o.sillHeight));
//         if (top < H) pieces.push(f.at(s0, s1, top, H));
//         cur = s1;
//     }
//     if (cur < f.len) pieces.push(f.at(cur, f.len, 0, H));
//     const out: { min: V3; max: V3; color: string }[] = [];
//     for (const p of pieces) {
//         if (p.max[1] <= tileTop) out.push({ ...p, color: low });
//         else if (p.min[1] >= tileTop) out.push({ ...p, color: high });
//         else {
//             out.push({ min: p.min, max: [p.max[0], tileTop, p.max[2]], color: low });
//             out.push({ min: [p.min[0], tileTop, p.min[2]], max: p.max, color: high });
//         }
//     }
//     return out;
// }

/** a wall as solid pieces around its holes, coloured band by band from its layers (last layer wins) */
function wallBlocks(room: EditRoom, label: Wall) {
  const f = wallAt(label, room.width, room.depth), H = room.height;
  const plain = "#e4dfd6";

  const layers = room.walls.find((w) => w.label === label)?.layers ?? [];
  const spans = layers
    .map((l) => ({ from: Math.max(0, l.startHeight), to: l.endHeight > 0 ? Math.min(H, l.endHeight) : H, color: l.colorHex ?? plain }))
    .filter((s) => s.to > s.from);
  const cuts = Array.from(new Set([0, H, ...spans.flatMap((s) => [s.from, s.to])])).sort((a, b) => a - b);
  const bands: { y0: number; y1: number; color: string }[] = [];
  for (let i = 0; i < cuts.length - 1; i++) {
    const y0 = cuts[i], y1 = cuts[i + 1];
    const hit = [...spans].reverse().find((s) => s.from <= y0 && s.to >= y1);
    bands.push({ y0, y1, color: hit?.color ?? plain });
  }

  const pieces: { min: V3; max: V3 }[] = [];
  let cur = 0;
  for (const o of room.openings.filter((q) => q.wall === label).sort((p, q) => p.offset - q.offset)) {
    const s0 = Math.max(cur, o.offset), s1 = Math.min(f.len, o.offset + o.width);
    if (s1 <= s0) continue;
    if (s0 > cur) pieces.push(f.at(cur, s0, 0, H));
    const top = Math.min(H, o.sillHeight + o.height);
    if (o.sillHeight > 0) pieces.push(f.at(s0, s1, 0, o.sillHeight));
    if (top < H) pieces.push(f.at(s0, s1, top, H));
    cur = s1;
  }
  if (cur < f.len) pieces.push(f.at(cur, f.len, 0, H));

  const out: { min: V3; max: V3; color: string }[] = [];
  for (const p of pieces)
    for (const b of bands) {
      const lo = Math.max(p.min[1], b.y0), hi = Math.min(p.max[1], b.y1);
      if (hi > lo) out.push({ min: [p.min[0], lo, p.min[2]], max: [p.max[0], hi, p.max[2]], color: b.color });
    }
  return out;
}

/* ---------- one room ---------- */
interface RoomMeshProps {
    room: EditRoom; index: number; detail: boolean; selectedId: string | null;
    onSelect: (id: string | null) => void; onOpenRoom: (i: number) => void; onItemDown: (id: string, pt: THREE.Vector3) => void;
}

function RoomMesh({ room, index, detail, selectedId, onSelect, onOpenRoom, onItemDown }: RoomMeshProps) {
    const { width: w, depth: d, height: H } = room;
    const look: Look = { finish: room.finish, color: room.furnitureColor, top: room.countertop };
    const click = (id: string) => (detail ? (e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); onSelect(id); } : undefined);
    const floorColor = room.floorFinish === "none" ? KIND_FLOOR[room.kind] ?? "#e5e1d8" : room.floorColor;

    return (
        <group
            position={detail ? [0, 0, 0] : [room.floorX * S, 0, room.floorZ * S]}
            onClick={detail ? undefined : (e) => { e.stopPropagation(); onOpenRoom(index); }}
            //  newly added 
            onPointerOver={detail ? undefined : () => setCursor("pointer")}
            onPointerOut={detail ? undefined : () => setCursor("")}
        >
            <Block min={[0, -40, 0]} max={[w, 0, d]} color={floorColor} onClick={detail ? (e) => { e.stopPropagation(); onSelect(null); } : undefined} />
            <Block min={[0, -40, 0]} max={[w, 0, d]} color={floorColor} />

            {detail && <Block min={[0, H, 0]} max={[w, H + 30, d]} color="#f6f4ef" opacity={0.18} ghost />}



            {(["A", "B", "C", "D"] as Wall[]).map((label) => {
                const fade = detail && (label === "C" || label === "D"); // the two walls nearest the camera
                return wallBlocks(room, label).map((p, n) => (
                    <Block key={`${label}${n}`} min={p.min} max={p.max} color={p.color} opacity={fade ? 0.15 : 1} ghost={fade}
                        highlight={selectedId === `wall:${label}`} onClick={click(`wall:${label}`)} />
                ));
            })}

            {room.openings.map((o) => {
                if (o.kind === "arch") return null;
                const f = wallAt(o.wall, w, d);
                const s0 = Math.max(0, o.offset), s1 = Math.min(f.len, o.offset + o.width);
                if (s1 <= s0) return null;
                const top = Math.min(H, o.sillHeight + o.height), sel = selectedId === `opening:${o.id}`, onC = click(`opening:${o.id}`);
                if (o.kind === "door" || o.kind === "vent") {
                    const b = f.at(s0, s1, o.sillHeight, top, 30, 70);
                    return <Block key={o.id} min={b.min} max={b.max} color={o.kind === "door" ? o.frameColor : "#5b6177"} highlight={sel} onClick={onC} />;
                }
                const g = f.at(s0, s1, o.sillHeight, top, 35, 65);
                const bars = [f.at(s0, s0 + 40, o.sillHeight, top, 25, 75), f.at(s1 - 40, s1, o.sillHeight, top, 25, 75), f.at(s0, s1, top - 40, top, 25, 75), f.at(s0, s1, o.sillHeight, o.sillHeight + 40, 25, 75)];

                return (
                    <group key={o.id}>
                        <Block min={g.min} max={g.max} color="#9fd4ff" opacity={0.35} highlight={sel} onClick={onC} />
                        {bars.map((b, n) => <Block key={n} min={b.min} max={b.max} color={o.frameColor} onClick={onC} />)}
                    </group>
                );
            })}

            {room.items.map((it) => (
                <ItemMesh key={it.id} room={room} it={it} look={look} selected={selectedId === `item:${it.id}`}
                    onDown={detail ? (e) => { e.stopPropagation(); onItemDown(it.id, e.point); } : undefined} />
            ))}

            {!detail && (
                <Html position={[(w * S) / 2, 0.05, (d * S) / 2]} center zIndexRange={[10, 0]} style={{ pointerEvents: "none" }}>
                    <span className="whitespace-nowrap rounded bg-white/85 px-1.5 py-0.5 text-[11px] font-semibold text-gray-800 shadow-sm">{room.name}</span>
                </Html>
            )}
        </group>
    );
}

/* puts the camera back whenever the room or the view changes */
function CameraRig({ center, span, view, resetKey }: { center: V3; span: number; view: "3d" | "top"; resetKey: string }) {
    const camera = useThree((s) => s.camera);
    const controls = useThree((s) => s.controls) as unknown as { target: THREE.Vector3; update: () => void } | null;
    useLayoutEffect(() => {
        const dist = span * 1.5 + 2;
        const dir = (view === "top" ? new THREE.Vector3(0, 1, 0.001) : new THREE.Vector3(0.55, 0.75, 0.9)).normalize();
        camera.position.set(center[0] + dir.x * dist, center[1] + dir.y * dist, center[2] + dir.z * dist);
        camera.lookAt(center[0], center[1], center[2]);
        if (controls) { controls.target.set(center[0], center[1], center[2]); controls.update(); }
    }, [resetKey, controls]);
    return null;
}

interface Props {
    rooms: EditRoom[]; openIndex: number | null; view: "3d" | "top"; selectedId: string | null;
    onSelect: (id: string | null) => void; onOpenRoom: (i: number) => void;
    onDragStart: (id: string, px: number, pz: number) => void; onDragMove: (px: number, pz: number) => void; onDragEnd: () => void;
}

export default function StudioScene3D({ rooms, openIndex, view, selectedId, onSelect, onOpenRoom, onDragStart, onDragMove, onDragEnd }: Props) {
    const room = openIndex === null ? null : rooms[openIndex];
    const { width, depth } = floorExtent(rooms);
    const [drag, setDrag] = useState<{ y: number } | null>(null);

    // const rw = room?.w, rd = room?.d, rh = room?.height;
    const rw = room?.width, rd = room?.depth, rh = room?.height;
    const center = useMemo<V3>(
        () => (rw && rd && rh ? [(rw * S) / 2, rh * S * 0.3, (rd * S) / 2] : [(width * S) / 2, 0, (depth * S) / 2]),
        [rw, rd, rh, width, depth],
    );
    const span = rw && rd ? Math.max(rw, rd) * S : Math.max(width, depth) * S;

    const endDrag = () => { setDrag(null); onDragEnd(); };
    useEffect(() => {
        if (!drag) return;
        window.addEventListener("pointerup", endDrag);
        return () => window.removeEventListener("pointerup", endDrag);
    }, [drag]);

    useEffect(() => {
        grabbing = !!drag;
        document.body.style.cursor = drag ? "grabbing" : "";
        return () => { grabbing = false; document.body.style.cursor = ""; };
    }, [drag]);

    const itemDown = (id: string, pt: THREE.Vector3) => {
        onSelect(`item:${id}`);
        setDrag({ y: pt.y }); // the drag plane sits at the height you grabbed, so the item follows the cursor
        onDragStart(id, pt.x / S, pt.z / S);
    };

    return (
        <Canvas camera={{ fov: 40, near: 0.05, far: 500, position: [10, 10, 10] }} onPointerMissed={() => onSelect(null)}>
            <color attach="background" args={["#eef0f3"]} />

            <ambientLight intensity={0.45} />
            <hemisphereLight args={["#ffffff", "#9aa3b8", 0.55]} />

            <directionalLight position={[8, 14, 6]} intensity={1.1} />
            <CameraRig center={center} span={span} view={view} resetKey={`${openIndex ?? "floor"}-${view}`} />
            <OrbitControls makeDefault enabled={!drag} target={center} />
            {room ? (
                <RoomMesh room={room} index={openIndex as number} detail selectedId={selectedId} onSelect={onSelect} onOpenRoom={onOpenRoom} onItemDown={itemDown} />
            ) : (
                rooms.map((r, i) => <RoomMesh key={r.id} room={r} index={i} detail={false} selectedId={null} onSelect={onSelect} onOpenRoom={onOpenRoom} onItemDown={itemDown} />)
            )}
            {room && drag && (
                <mesh position={[0, drag.y, 0]} rotation={[-Math.PI / 2, 0, 0]} onPointerMove={(e) => onDragMove(e.point.x / S, e.point.z / S)}>
                    <planeGeometry args={[100, 100]} />
                    <meshBasicMaterial transparent opacity={0} depthWrite={false} />
                </mesh>
            )}
        </Canvas>
    );
}