


// SECOND VERSION


// import { useEffect, useRef, useState, type ChangeEvent, type PointerEvent as RPointerEvent } from "react";
// import { FiPlus, FiRepeat, FiX } from "react-icons/fi";
// import { readPlanPage } from "./readPlanPage";
// import { darkGrid, fitRooms, parseLen, roomsFromText, scaleFromPins, type Box, type PlanRoom, type Unit } from "./planReader";
// import { formatLength, humanize } from "../StudioTypes";

// interface Props {
//   onClose: () => void;
//   onConfirm: (rooms: PlanRoom[], mmPerPixel: number) => void;
// }

// const BLUE = { stroke: "#2563eb", fill: "rgba(37,99,235,0.12)" };
// const ORANGE = { stroke: "#f97316", fill: "rgba(249,115,22,0.18)" };
// const KINDS = ["bedroom", "kids", "kitchen", "bath", "living", "dining", "foyer", "balcony", "utility", "pooja", "study", "other"];

// const fmt = (mm: number, unit: Unit) => (!mm ? "" : unit === "mm" ? String(Math.round(mm)) : formatLength(mm, "ft"));

// const sourceText = (r: PlanRoom) => {
//   const parts: string[] = [];
//   if (r.origin === "drawn") parts.push("Drawn by you");
//   if (r.src === "text") parts.push("from drawing text");
//   else if (r.src === "est") parts.push("size est. from scale");
//   else if (r.src === "typed") parts.push("size typed");
//   else parts.push("name only, add size");
//   if (r.fit !== undefined && r.fit < 0.45) parts.push("position unsure");
//   return parts.join(" · ");
// };

// /* a size input that keeps what you type until you leave the field or press Enter */
// function LenInput({ label, mm, unit, onCommit }: { label: string; mm: number; unit: Unit; onCommit: (mm: number) => void }) {
//   const [draft, setDraft] = useState<string | null>(null);
//   const commit = () => {
//     if (draft === null) return;
//     const v = parseLen(draft, unit);
//     setDraft(null);
//     if (v) onCommit(v);
//   };
//   return (
//     <label className="flex min-w-0 flex-1 items-center gap-1.5 rounded-md border border-gray-300 bg-white px-2 focus-within:border-blue-500">
//       <span className="text-[11px] font-bold text-gray-400">{label}</span>
//       <input
//         value={draft ?? fmt(mm, unit)}
//         placeholder={unit === "ft" ? "12'6\"" : "3810"}
//         onChange={(e) => setDraft(e.target.value)}
//         onBlur={commit}
//         onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
//         className="w-full min-w-0 py-1 text-sm focus:outline-none"
//       />
//     </label>
//   );
// }

// type Drag = { mode: "draw"; p0: { x: number; y: number } } | { mode: "move"; p0: { x: number; y: number }; b0: Box; i: number };

// export default function FloorPlanImport({ onClose, onConfirm }: Props) {
//   const canvasRef = useRef<HTMLCanvasElement>(null);
//   const svgRef = useRef<SVGSVGElement>(null);
//   const dragRef = useRef<Drag | null>(null);

//   const [fileName, setFileName] = useState("");
//   const [size, setSize] = useState<{ w: number; h: number } | null>(null);
//   const [rooms, setRooms] = useState<PlanRoom[]>([]);
//   const [mmpp, setMmpp] = useState(0); // mm per canvas pixel, 0 when unknown
//   const [unit, setUnit] = useState<Unit>("ft");
//   const [selected, setSelected] = useState(-1);
//   const [draw, setDraw] = useState(false);
//   const [draft, setDraft] = useState<Box | null>(null);
//   const [busy, setBusy] = useState(false);
//   const [fitting, setFitting] = useState(false);
//   const [note, setNote] = useState("");
//   const [error, setError] = useState("");

//   useEffect(() => {
//     const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
//     window.addEventListener("keydown", onKey);
//     return () => window.removeEventListener("keydown", onKey);
//   }, [onClose]);

//   const handleFile = async (file: File) => {
//     setBusy(true);
//     setError("");
//     setNote("");
//     setRooms([]);
//     setSelected(-1);
//     setMmpp(0);
//     setDraw(false);
//     setFileName(file.name);
//     try {
//       const { items, width, height, canvas } = await readPlanPage(file);
//       const target = canvasRef.current!;
//       target.width = width;
//       target.height = height;
//       target.getContext("2d")!.drawImage(canvas, 0, 0);
//       setSize({ w: width, h: height });

//       const found = roomsFromText(items);
//       const sized = found.filter((r) => r.w).length;
//       if (sized < 2) {
//         setRooms(found);
//         setError("No readable room text found in this PDF. It may be a scan. Use Draw a room and type the sizes.");
//         return;
//       }
//       setUnit(found.find((r) => r.w)?.unit === "ft" ? "ft" : "mm");
//       setRooms(found.map((r) => ({ ...r }))); // show pins straight away

//       setFitting(true);
//       await new Promise((res) => setTimeout(res, 30)); // let the pins paint before the heavy part
//       const f = fitRooms(darkGrid(target), found, scaleFromPins(found), 0.15, 0.45);
//       setMmpp(f.mmpp);
//       setRooms(found);
//       setNote(`${sized} rooms read from the drawing text. Sizes are exactly as written on the plan. Check each box sits in its room, drag any that are off.`);
//     } catch (e) {
//       setError(e instanceof Error ? e.message : "Could not read the PDF");
//     } finally {
//       setBusy(false);
//       setFitting(false);
//     }
//   };

//   const boxOf = (r: PlanRoom): Box | null => {
//     if (r.bbox) return r.bbox;
//     if (mmpp && r.w && r.d) {
//       const w = r.w / mmpp, h = r.d / mmpp;
//       return [r.pin.x - w / 2, r.pin.y - h / 2, r.pin.x + w / 2, r.pin.y + h / 2];
//     }
//     return null;
//   };

//   /* ---------- list actions ---------- */
//   const update = (i: number, patch: Partial<PlanRoom>) =>
//     setRooms((list) => list.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));

//   const remove = (i: number) => {
//     setRooms((list) => list.filter((_, idx) => idx !== i));
//     setSelected(-1);
//   };

//   const swap = (i: number) =>
//     setRooms((list) =>
//       list.map((r, idx) => {
//         if (idx !== i) return r;
//         const n: PlanRoom = { ...r, w: r.d, d: r.w };
//         if (r.bbox) {
//           const b = r.bbox;
//           const cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2;
//           const hw = (b[3] - b[1]) / 2, hh = (b[2] - b[0]) / 2;
//           n.bbox = [cx - hw, cy - hh, cx + hw, cy + hh];
//         }
//         return n;
//       }),
//     );

//   const editSize = (i: number, field: "w" | "d", v: number) => {
//     let scale = mmpp;
//     let next = rooms.map((r, idx) =>
//       idx !== i ? r : field === "w" ? { ...r, w: v, src: "typed" as const } : { ...r, d: v, src: "typed" as const },
//     );
//     const r = next[i];
//     // no scale yet: the first typed size gives it, other drawn boxes get estimates from it
//     if (!scale && r.bbox && r.w) {
//       scale = r.w / (r.bbox[2] - r.bbox[0]);
//       const s = scale;
//       next = next.map((q, idx) =>
//         idx !== i && q.bbox && !q.w
//           ? {
//               ...q,
//               w: Math.round(((q.bbox[2] - q.bbox[0]) * s) / 10) * 10,
//               d: Math.round(((q.bbox[3] - q.bbox[1]) * s) / 10) * 10,
//               src: "est" as const,
//             }
//           : q,
//       );
//       setMmpp(scale);
//     }
//     const e = next[i];
//     if (scale && e.bbox && e.w && e.d) {
//       const b = e.bbox;
//       next[i] = { ...e, bbox: [b[0], b[1], b[0] + e.w / scale, b[1] + e.d / scale], on: true };
//     }
//     setRooms(next);
//   };

//   /* ---------- plan overlay: draw a room, or drag a box ---------- */
//   const toPlan = (e: RPointerEvent<SVGSVGElement>) => {
//     const rect = svgRef.current!.getBoundingClientRect();
//     return { x: ((e.clientX - rect.left) / rect.width) * size!.w, y: ((e.clientY - rect.top) / rect.height) * size!.h };
//   };

//   const onDown = (e: RPointerEvent<SVGSVGElement>) => {
//     if (!size) return;
//     const p = toPlan(e);
//     const g = (e.target as Element).closest("[data-i]");
//     if (draw) {
//       dragRef.current = { mode: "draw", p0: p };
//     } else if (g) {
//       const i = Number(g.getAttribute("data-i"));
//       setSelected(i);
//       const b = boxOf(rooms[i]);
//       if (!b) return;
//       dragRef.current = { mode: "move", p0: p, b0: b, i };
//     } else {
//       return;
//     }
//     e.currentTarget.setPointerCapture(e.pointerId);
//     e.preventDefault();
//   };

//   const onMove = (e: RPointerEvent<SVGSVGElement>) => {
//     const d = dragRef.current;
//     if (!d) return;
//     const p = toPlan(e);
//     if (d.mode === "move") {
//       const dx = p.x - d.p0.x, dy = p.y - d.p0.y, b = d.b0;
//       update(d.i, { bbox: [b[0] + dx, b[1] + dy, b[2] + dx, b[3] + dy] });
//     } else {
//       setDraft([d.p0.x, d.p0.y, p.x, p.y]);
//     }
//   };

//   const onUp = (e: RPointerEvent<SVGSVGElement>) => {
//     const d = dragRef.current;
//     dragRef.current = null;
//     if (!d || d.mode !== "draw") return;
//     const p = toPlan(e);
//     const b: Box = [Math.min(d.p0.x, p.x), Math.min(d.p0.y, p.y), Math.max(d.p0.x, p.x), Math.max(d.p0.y, p.y)];
//     setDraft(null);
//     setDraw(false);
//     if (b[2] - b[0] <= 8 || b[3] - b[1] <= 8) return;
//     const hasScale = mmpp > 0;
//     const room: PlanRoom = {
//       name: `Room ${rooms.length + 1}`,
//       kind: "other",
//       w: hasScale ? Math.round(((b[2] - b[0]) * mmpp) / 10) * 10 : 0,
//       d: hasScale ? Math.round(((b[3] - b[1]) * mmpp) / 10) * 10 : 0,
//       unit,
//       pin: { x: (b[0] + b[2]) / 2, y: (b[1] + b[3]) / 2 },
//       bbox: b,
//       src: hasScale ? "est" : "name",
//       origin: "drawn",
//       on: hasScale,
//     };
//     setRooms((list) => [...list, room]);
//     setSelected(rooms.length);
//   };

//   const chosen = rooms.filter((r) => r.on && r.w >= 900 && r.d >= 900);
//   const k = size ? Math.max(size.w, size.h) / 1000 : 1;

//   return (
//     <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
//       <div className="flex h-[90vh] w-full max-w-7xl flex-col overflow-hidden rounded-xl bg-white shadow-xl">
//         {/* header */}
//         <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3">
//           <div className="flex items-center gap-3">
//             <h2 className="text-base font-semibold text-gray-900">Import floor plan</h2>
//             {fileName && <span className="text-xs text-gray-500">{fileName}</span>}
//           </div>
//           <div className="flex items-center gap-2">
//             <label className="cursor-pointer rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50">
//               {fileName ? "Open another plan" : "Choose PDF"}
//               <input
//                 type="file"
//                 accept="application/pdf"
//                 className="hidden"
//                 onChange={(e: ChangeEvent<HTMLInputElement>) => {
//                   const f = e.target.files?.[0];
//                   if (f) handleFile(f);
//                   e.target.value = "";
//                 }}
//               />
//             </label>
//             <button type="button" onClick={onClose} className="rounded-lg p-2 text-gray-500 hover:bg-gray-100">
//               <FiX />
//             </button>
//           </div>
//         </div>

//         <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[minmax(0,1fr)_400px]">
//           {/* left: the plan with room boxes on top */}
//           <div className="relative min-h-0 overflow-auto bg-gray-100 p-3">
//             {!size && !busy && (
//               <div className="flex h-full items-center justify-center text-sm text-gray-500">Choose a CAD-exported floor plan PDF</div>
//             )}
//             {busy && <div className="p-4 text-sm text-gray-500">Reading the plan...</div>}
//             <div className="relative max-w-full" style={{ display: size ? "inline-block" : "none" }}>
//               <canvas ref={canvasRef} className="block h-auto max-w-full bg-white" />
//               {size && (
//                 <svg
//                   ref={svgRef}
//                   viewBox={`0 0 ${size.w} ${size.h}`}
//                   className={`absolute inset-0 h-full w-full ${draw ? "cursor-crosshair" : ""}`}
//                   onPointerDown={onDown}
//                   onPointerMove={onMove}
//                   onPointerUp={onUp}
//                   onPointerCancel={() => {
//                     dragRef.current = null;
//                     setDraft(null);
//                   }}
//                 >
//                   {rooms.map((r, i) => {
//                     const b = boxOf(r);
//                     if (!b) return <circle key={i} cx={r.pin.x} cy={r.pin.y} r={9 * k} fill="#9ca3af" />;
//                     const c = r.origin === "drawn" ? ORANGE : BLUE;
//                     return (
//                       <g key={i} data-i={i} opacity={r.on ? 1 : 0.45} className={draw ? "" : "cursor-move"}>
//                         <rect
//                           x={b[0]}
//                           y={b[1]}
//                           width={b[2] - b[0]}
//                           height={b[3] - b[1]}
//                           fill={c.fill}
//                           stroke={c.stroke}
//                           strokeWidth={(i === selected ? 5 : 3) * k}
//                           strokeDasharray={r.on ? undefined : `${8 * k} ${6 * k}`}
//                         />
//                         <circle cx={b[0] + 14 * k} cy={b[1] + 14 * k} r={11 * k} fill={c.stroke} />
//                         <text x={b[0] + 14 * k} y={b[1] + 18 * k} fontSize={12 * k} fontWeight={700} textAnchor="middle" fill="#fff" pointerEvents="none">
//                           {i + 1}
//                         </text>
//                       </g>
//                     );
//                   })}
//                   {draft && (
//                     <rect
//                       x={Math.min(draft[0], draft[2])}
//                       y={Math.min(draft[1], draft[3])}
//                       width={Math.abs(draft[2] - draft[0])}
//                       height={Math.abs(draft[3] - draft[1])}
//                       fill={ORANGE.fill}
//                       stroke={ORANGE.stroke}
//                       strokeWidth={3 * k}
//                       strokeDasharray={`${8 * k} ${6 * k}`}
//                     />
//                   )}
//                 </svg>
//               )}
//             </div>
//           </div>

//           {/* right: extracted rooms */}
//           <div className="flex min-h-0 flex-col border-l border-gray-200">
//             <div className="flex items-center justify-between gap-2 border-b border-gray-200 p-3">
//               <button
//                 type="button"
//                 disabled={!size}
//                 onClick={() => setDraw((v) => !v)}
//                 className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium disabled:opacity-40 ${
//                   draw ? "bg-orange-500 text-white" : "border border-orange-300 text-orange-700 hover:bg-orange-50"
//                 }`}
//               >
//                 <FiPlus /> {draw ? "Drag over a room..." : "Draw a room"}
//               </button>
//               <div className="inline-flex rounded-lg bg-gray-100 p-0.5 text-xs font-medium">
//                 {(["ft", "mm"] as Unit[]).map((u) => (
//                   <button
//                     key={u}
//                     type="button"
//                     onClick={() => setUnit(u)}
//                     className={`rounded-md px-3 py-1 ${unit === u ? "bg-white text-gray-900 shadow-sm" : "text-gray-500"}`}
//                   >
//                     {u === "ft" ? "ft-in" : "mm"}
//                   </button>
//                 ))}
//               </div>
//             </div>

//             <div className="flex items-center gap-4 px-3 pt-2 text-[11px] text-gray-500">
//               <span className="inline-flex items-center gap-1">
//                 <span className="h-2.5 w-2.5 rounded-sm border-2 border-blue-600" /> Found on the plan
//               </span>
//               <span className="inline-flex items-center gap-1">
//                 <span className="h-2.5 w-2.5 rounded-sm border-2 border-orange-500" /> Drawn by you
//               </span>
//             </div>

//             <div className="min-h-0 flex-1 space-y-2 overflow-y-auto p-3">
//               {error && <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">{error}</p>}
//               {fitting && <p className="rounded-lg bg-blue-50 p-3 text-sm text-blue-800">Fitting rooms to the walls...</p>}
//               {note && !fitting && <p className="rounded-lg bg-green-50 p-3 text-sm text-green-800">{note}</p>}
//               {size && rooms.length === 0 && !error && (
//                 <p className="text-sm text-gray-500">No rooms yet. Use Draw a room and drag over a room on the plan.</p>
//               )}

//               {rooms.map((r, i) => {
//                 const drawn = r.origin === "drawn";
//                 const accent = drawn ? "border-l-orange-500" : "border-l-blue-600";
//                 const ring = i === selected ? (drawn ? "ring-2 ring-orange-300" : "ring-2 ring-blue-300") : "";
//                 return (
//                   <div
//                     key={i}
//                     onClick={() => setSelected(i)}
//                     className={`rounded-lg border border-l-4 border-gray-200 p-3 ${accent} ${ring} ${r.on ? "" : "opacity-60"}`}
//                   >
//                     <div className="flex items-center gap-2">
//                       <input type="checkbox" checked={r.on} onChange={(e) => update(i, { on: e.target.checked })} />
//                       <span
//                         className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white ${
//                           drawn ? "bg-orange-500" : "bg-blue-600"
//                         }`}
//                       >
//                         {i + 1}
//                       </span>
//                       <input
//                         value={r.name}
//                         onChange={(e) => update(i, { name: e.target.value })}
//                         className="min-w-0 flex-1 rounded border border-transparent px-1 text-sm font-medium text-gray-900 hover:border-gray-300 focus:border-blue-500 focus:outline-none"
//                       />
//                       <select
//                         value={r.kind}
//                         onChange={(e) => update(i, { kind: e.target.value })}
//                         className="rounded border border-gray-300 bg-white py-1 text-xs"
//                       >
//                         {KINDS.map((kind) => (
//                           <option key={kind} value={kind}>
//                             {humanize(kind)}
//                           </option>
//                         ))}
//                       </select>
//                     </div>

//                     <div className="mt-2 flex items-center gap-1.5 pl-7">
//                       <LenInput label="W" mm={r.w} unit={unit} onCommit={(v) => editSize(i, "w", v)} />
//                       <span className="text-sm text-gray-400">x</span>
//                       <LenInput label="H" mm={r.d} unit={unit} onCommit={(v) => editSize(i, "d", v)} />
//                       <button
//                         type="button"
//                         title="Swap width and height"
//                         onClick={(e) => {
//                           e.stopPropagation();
//                           swap(i);
//                         }}
//                         className="rounded-md border border-gray-300 p-1.5 text-gray-600 hover:bg-gray-50"
//                       >
//                         <FiRepeat />
//                       </button>
//                       <button
//                         type="button"
//                         title="Remove this room"
//                         onClick={(e) => {
//                           e.stopPropagation();
//                           remove(i);
//                         }}
//                         className="rounded-md border border-gray-300 p-1.5 text-gray-600 hover:border-red-300 hover:text-red-600"
//                       >
//                         <FiX />
//                       </button>
//                     </div>

//                     <p className="mt-1.5 pl-7 text-[11px] text-gray-500">{sourceText(r)}</p>
//                   </div>
//                 );
//               })}
//             </div>

//             <div className="border-t border-gray-200 p-3">
//               <button
//                 type="button"
//                 disabled={chosen.length === 0}
//                 onClick={() => onConfirm(chosen, mmpp)}
//                 className="w-full rounded-lg bg-orange-500 py-2.5 text-sm font-semibold text-white disabled:opacity-40"
//               >
//                 Create {chosen.length} room{chosen.length === 1 ? "" : "s"}
//               </button>
//             </div>
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// }


//  thoird version


import { useDeferredValue, useEffect, useMemo, useRef, useState, type ChangeEvent, type PointerEvent as RPointerEvent } from "react";
import { FiPlus, FiRepeat, FiX } from "react-icons/fi";
import { readPlanPage } from "./readPlanPage";
import {
  assignOpenings, darkGrid, fitRooms, openingsFromText, opSpec, parseLen, readPix, roomsFromText, scaleFromPins,
  type Box, type OpKind, type OpLegend, type OpTag, type PlanRoom, type RoomOpening, type Unit,
} from "./planReader";
import { formatLength,  humanize } from "../StudioTypes";

// import { useParams } from "react-router-dom";
import { buildCreatePayload } from "./studioPayload";
import { buildScene } from "./studioScene";
import type { UploadfloorAndExtractStudioPayload } from "../../../apiList/studios_api/studiosApi";
// import { toast } from "../../../utils/toast";
// import { useUploadFloorAndExtractStudio } from "../../../apiList/studios_api/studiosApi";

export interface ImportRoom extends PlanRoom {
  openings: RoomOpening[]; // empty when "Add doors and windows" is unchecked
}

export interface ImportResult {
  rooms: ImportRoom[];    // only the checked rooms
  mmPerPixel: number;
  addOpenings: boolean;
  addFurniture: boolean;
}

/** what onConfirm hands to the upload hook */
export interface ImportSubmit {
  file: File;
  payload: UploadfloorAndExtractStudioPayload
}

interface Props {
  onClose: () => void;
  onConfirm: (result: ImportSubmit) => void | Promise<void>;
}

const BLUE = { stroke: "#2563eb", fill: "rgba(37,99,235,0.12)" };
const ORANGE = { stroke: "#f97316", fill: "rgba(249,115,22,0.18)" };
const TAG_COLOR: Record<OpKind, string> = { door: "#FF4A1C", window: "#00A3FF", slide: "#8B3DFF", vent: "#5B6177", arch: "#14A44D" };
const TAG_NAME: Record<OpKind, string> = { door: "Door", window: "Window", slide: "Sliding door", vent: "Ventilator", arch: "Opening" };
const KINDS = ["bedroom", "kids", "kitchen", "bath", "living", "dining", "foyer", "balcony", "utility", "pooja", "study", "other"];

const fmt = (mm: number, unit: Unit) => (!mm ? "" : unit === "mm" ? String(Math.round(mm)) : formatLength(mm, "ft"));

const roomBox = (r: PlanRoom, mmpp: number): Box | null => {
  // if (r.bbox) return r.bbox;
  // if (mmpp && r.w && r.d) {
  //   const w = r.w / mmpp, h = r.d / mmpp;
  //   return [r.pin.x - w / 2, r.pin.y - h / 2, r.pin.x + w / 2, r.pin.y + h / 2];
  // }
  if (r.boundingBox) return r.boundingBox;
  if (mmpp && r.width && r.depth) {
    const w = r.width / mmpp, h = r.depth / mmpp;
    return [r.labelPoint.x - w / 2, r.labelPoint.y - h / 2, r.labelPoint.x + w / 2, r.labelPoint.y + h / 2];
  }
  return null;
};

const sourceText = (r: PlanRoom, ops?: RoomOpening[]) => {
  const parts: string[] = [];
  if (r.origin === "drawn") parts.push("Drawn by you");
  // if (r.src === "text") parts.push("from drawing text");
  // else if (r.src === "est") parts.push("size est. from scale");
  // else if (r.src === "typed") parts.push("size typed");
  // else parts.push("name only, add size");
  // if (r.fit !== undefined && r.fit < 0.45) parts.push("position unsure");

  if (r.sizeSource === "text") parts.push("from drawing text");
  else if (r.sizeSource === "est") parts.push("size est. from scale");
  else if (r.sizeSource === "typed") parts.push("size typed");
  else parts.push("name only, add size");
  if (r.fitScore !== undefined && r.fitScore < 0.45) parts.push("position unsure");
  if (ops?.length) parts.push(`${ops.length} opening${ops.length > 1 ? "s" : ""}: ${ops.map((o) => o.code).join(", ")}`);
  return parts.join(" · ");
};

/* a size input that keeps what you type until you leave the field or press Enter */
function LenInput({ label, mm, unit, onCommit }: { label: string; mm: number; unit: Unit; onCommit: (mm: number) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => {
    if (draft === null) return;
    const v = parseLen(draft, unit);
    setDraft(null);
    if (v) onCommit(v);
  };
  return (
    <label className="flex min-w-0 flex-1 items-center gap-1.5 rounded-md border border-gray-300 bg-white px-2 focus-within:border-blue-500">
      <span className="text-[11px] font-bold text-gray-400">{label}</span>
      <input
        value={draft ?? fmt(mm, unit)}
        placeholder={unit === "ft" ? "12'6\"" : "3810"}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
        className="w-full min-w-0 py-1 text-sm focus:outline-none"
      />
    </label>
  );
}

type Drag = { mode: "draw"; p0: { x: number; y: number } } | { mode: "move"; p0: { x: number; y: number }; b0: Box; i: number };

export default function FloorPlanImport({ onClose, onConfirm }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const dragRef = useRef<Drag | null>(null);
  const pixRef = useRef<ReturnType<typeof readPix> | null>(null);
  const fileRef = useRef<File | null>(null);


  // const { mutateAsync: createStudio, isPending } = useUploadFloorAndExtractStudio();
  // const { organizationId } = useParams();
  const [submitting, setSubmitting] = useState(false);
  // const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const [fileName, setFileName] = useState("");
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [rooms, setRooms] = useState<PlanRoom[]>([]);
  const [tags, setTags] = useState<OpTag[]>([]);
  const [legend, setLegend] = useState<OpLegend>({});
  const [mmpp, setMmpp] = useState(0); // mm per canvas pixel, 0 when unknown
  const [unit, setUnit] = useState<Unit>("ft");
  const [selected, setSelected] = useState(-1);
  const [draw, setDraw] = useState(false);
  const [draft, setDraft] = useState<Box | null>(null);
  const [addOpenings, setAddOpenings] = useState(true);
  const [addFurniture, setAddFurniture] = useState(true);
  const [busy, setBusy] = useState(false);
  const [fitting, setFitting] = useState(false);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" &&  onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  // useEffect(() => {
  //   const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
  //   window.addEventListener("keydown", onKey);
  //   return () => window.removeEventListener("keydown", onKey);
  // }, [onClose]);

  // which wall of which room each door/window tag sits on (deferred so dragging a box stays smooth)
  const deferredRooms = useDeferredValue(rooms);
  const assigned = useMemo(
    () => assignOpenings(deferredRooms, (r) => roomBox(r, mmpp), mmpp, tags, legend, pixRef.current),
    [deferredRooms, mmpp, tags, legend],
  );
  const nOps = useMemo(() => {
    let n = 0;
    assigned.forEach((v) => (n += v.length));
    return n;
  }, [assigned]);

  const handleFile = async (file: File) => {
    setBusy(true);
    setError("");
    setNote("");
    setRooms([]);
    setTags([]);
    setLegend({});
    setSelected(-1);
    setMmpp(0);
    setDraw(false);
    pixRef.current = null;
    setFileName(file.name);
    // setSelectedFile(file);
    fileRef.current = file;
    try {
      const { items, width, height, canvas } = await readPlanPage(file);
      const target = canvasRef.current!;
      target.width = width;
      target.height = height;
      target.getContext("2d")!.drawImage(canvas, 0, 0);
      pixRef.current = readPix(target);
      setSize({ w: width, h: height });

      const found = roomsFromText(items);
      const ops = openingsFromText(items); // after roomsFromText, which marks the room-size texts
      setTags(ops.tags);
      setLegend(ops.legend);

      // const sized = found.filter((r) => r.w).length;
      const sized = found.filter((r) => r.width).length;

      if (sized < 2) {
        setRooms(found);
        setError("No readable room text found in this PDF. It may be a scan. Use Draw a room and type the sizes.");
        return;
      }
      // setUnit(found.find((r) => r.w)?.unit === "ft" ? "ft" : "mm");
      setUnit(found.find((r) => r.width)?.unit === "ft" ? "ft" : "mm");
      setRooms(found.map((r) => ({ ...r }))); // show pins straight away

      setFitting(true);
      await new Promise((res) => setTimeout(res, 30)); // let the pins paint before the heavy part
      const f = fitRooms(darkGrid(target), found, scaleFromPins(found), 0.15, 0.45);
      setMmpp(f.mmpp);
      setRooms(found);
      setNote(`${sized} rooms read from the drawing text. Sizes are exactly as written on the plan. Check each box sits in its room, drag any that are off.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not read the PDF");
    } finally {
      setBusy(false);
      setFitting(false);
    }
  };

  const boxOf = (r: PlanRoom) => roomBox(r, mmpp);

  /* ---------- list actions ---------- */
  const update = (i: number, patch: Partial<PlanRoom>) =>
    setRooms((list) => list.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));

  const remove = (i: number) => {
    setRooms((list) => list.filter((_, idx) => idx !== i));
    setSelected(-1);
  };

  const swap = (i: number) =>
    setRooms((list) =>
      list.map((r, idx) => {
        if (idx !== i) return r;
        const n: PlanRoom = { ...r, width: r.depth, depth: r.width };
        if (r.boundingBox) {
          const b = r.boundingBox;
          const cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2;
          const hw = (b[3] - b[1]) / 2, hh = (b[2] - b[0]) / 2;
          // n.bbox = [cx - hw, cy - hh, cx + hw, cy + hh];
          n.boundingBox = [cx - hw, cy - hh, cx + hw, cy + hh];

        }
        return n;
      }),
    );

  const editSize = (i: number, field: "width" | "depth", v: number) => {
    let scale = mmpp;
    let next = rooms.map((r, idx) =>
      idx !== i ? r : field === "width" ? { ...r, width: v, sizeSource: "typed" as const } : { ...r, depth: v, sizeSource: "typed" as const },
    );
    const r = next[i];
    if (!scale && r.boundingBox && r.width) {
      scale = r.width / (r.boundingBox[2] - r.boundingBox[0]);
      const s = scale;
      next = next.map((q, idx) =>
        idx !== i && q.boundingBox && !q.width
          ? {
            ...q,
            width: Math.round(((q.boundingBox[2] - q.boundingBox[0]) * s) / 10) * 10,
            depth: Math.round(((q.boundingBox[3] - q.boundingBox[1]) * s) / 10) * 10,
            sizeSource: "est" as const,
          }
          : q,
      );
      setMmpp(scale);
    }
    const e = next[i];
    if (scale && e.boundingBox && e.width && e.depth) {
      const b = e.boundingBox;
      next[i] = { ...e, boundingBox: [b[0], b[1], b[0] + e.width / scale, b[1] + e.depth / scale], selected: true };
    }
    setRooms(next);
  };


  /* ---------- plan overlay: draw a room, or drag a box ---------- */
  const toPlan = (e: RPointerEvent<SVGSVGElement>) => {
    const rect = svgRef.current!.getBoundingClientRect();
    return { x: ((e.clientX - rect.left) / rect.width) * size!.w, y: ((e.clientY - rect.top) / rect.height) * size!.h };
  };

  const onDown = (e: RPointerEvent<SVGSVGElement>) => {
    if (!size) return;
    const p = toPlan(e);
    const g = (e.target as Element).closest("[data-i]");
    if (draw) {
      dragRef.current = { mode: "draw", p0: p };
    } else if (g) {
      const i = Number(g.getAttribute("data-i"));
      setSelected(i);
      const b = boxOf(rooms[i]);
      if (!b) return;
      dragRef.current = { mode: "move", p0: p, b0: b, i };
    } else {
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    e.preventDefault();
  };

  const onMove = (e: RPointerEvent<SVGSVGElement>) => {
    const d = dragRef.current;
    if (!d) return;
    const p = toPlan(e);
    if (d.mode === "move") {
      const dx = p.x - d.p0.x, dy = p.y - d.p0.y, b = d.b0;
      // update(d.i, { bbox: [b[0] + dx, b[1] + dy, b[2] + dx, b[3] + dy] });
      update(d.i, { boundingBox: [b[0] + dx, b[1] + dy, b[2] + dx, b[3] + dy] });
    } else {
      setDraft([d.p0.x, d.p0.y, p.x, p.y]);
    }
  };

  const onUp = (e: RPointerEvent<SVGSVGElement>) => {
    const d = dragRef.current;
    dragRef.current = null;
    if (!d || d.mode !== "draw") return;
    const p = toPlan(e);
    const b: Box = [Math.min(d.p0.x, p.x), Math.min(d.p0.y, p.y), Math.max(d.p0.x, p.x), Math.max(d.p0.y, p.y)];
    setDraft(null);
    setDraw(false);
    if (b[2] - b[0] <= 8 || b[3] - b[1] <= 8) return;
    const hasScale = mmpp > 0;
    const room: PlanRoom = {
      name: `Room ${rooms.length + 1}`,
      kind: "other",
      width: hasScale ? Math.round(((b[2] - b[0]) * mmpp) / 10) * 10 : 0,
      depth: hasScale ? Math.round(((b[3] - b[1]) * mmpp) / 10) * 10 : 0,
      unit,
      labelPoint: { x: (b[0] + b[2]) / 2, y: (b[1] + b[3]) / 2 },
      boundingBox: b,
      sizeSource: hasScale ? "est" : "name",
      origin: "drawn",
      selected: hasScale,
    };
    setRooms((list) => [...list, room]);
    setSelected(rooms.length);
  };

  /* ---------- create ---------- */
  // const chosenCount = rooms.filter((r) => r.on && r.w >= 900 && r.d >= 900).length;
  const chosenCount = rooms.filter((r) => r.selected && r.width >= 900 && r.depth >= 900).length;




  const confirm = async () => {
  const file = fileRef.current;
  if (!file || submitting) return;

  const list: ImportRoom[] = rooms.flatMap((r, i) =>
    r.selected && r.width >= 900 && r.depth >= 900
      ? [{ ...r, openings: addOpenings ? assigned.get(i) ?? [] : [] }]
      : [],
  );

  const result: ImportResult = { rooms: list, mmPerPixel: mmpp, addOpenings, addFurniture };

  setSubmitting(true);
  try {
    await onConfirm({
      file,
      payload: buildCreatePayload(result, buildScene(result)), // same payload as the old create flow
    });
  } finally {
    setSubmitting(false);
  }
};

  const k = size ? Math.max(size.w, size.h) / 1000 : 1;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="flex h-[90vh] w-full max-w-7xl flex-col overflow-hidden rounded-xl bg-white shadow-xl">
        {/* header */}
        <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3">
          <div className="flex items-center gap-3">
            <h2 className="text-base font-semibold text-gray-900">Import floor plan</h2>
            {fileName && <span className="text-xs text-gray-500">{fileName}</span>}
          </div>
          <div className="flex items-center gap-2">
            <label className="cursor-pointer rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50">
              {fileName ? "Open another plan" : "Choose PDF"}
              <input
                type="file"
                accept="application/pdf"
                className="hidden"
                onChange={(e: ChangeEvent<HTMLInputElement>) => {
                  const f = e.target.files?.[0];
                  if (f) handleFile(f);
                  e.target.value = "";
                }}
              />
            </label>
            <button type="button" onClick={onClose} className="rounded-lg p-2 text-gray-500 hover:bg-gray-100">
              <FiX />
            </button>
          </div>
        </div>

        <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[minmax(0,1fr)_400px]">
          {/* left: the plan with room boxes and door/window squares on top */}
          <div className="relative min-h-0 overflow-auto bg-gray-100 p-3">
            {!size && !busy && (
              <div className="flex h-full items-center justify-center text-sm text-gray-500">Choose a CAD-exported floor plan PDF</div>
            )}
            {busy && <div className="p-4 text-sm text-gray-500">Reading the plan...</div>}
            <div className="relative max-w-full" style={{ display: size ? "inline-block" : "none" }}>
              <canvas ref={canvasRef} className="block h-auto max-w-full bg-white" />
              {size && (
                <svg
                  ref={svgRef}
                  viewBox={`0 0 ${size.w} ${size.h}`}
                  className={`absolute inset-0 h-full w-full ${draw ? "cursor-crosshair" : ""}`}
                  onPointerDown={onDown}
                  onPointerMove={onMove}
                  onPointerUp={onUp}
                  onPointerCancel={() => {
                    dragRef.current = null;
                    setDraft(null);
                  }}
                >
                  {rooms.map((r, i) => {
                    const b = boxOf(r);
                    // if (!b) return <circle key={i} cx={r.pin.x} cy={r.pin.y} r={9 * k} fill="#9ca3af" />;
                    if (!b) return <circle key={i} cx={r.labelPoint.x} cy={r.labelPoint.y} r={9 * k} fill="#9ca3af" />;

                    const c = r.origin === "drawn" ? ORANGE : BLUE;
                    return (
                      // <g key={i} data-i={i} opacity={r.on ? 1 : 0.45} className={draw ? "" : "cursor-move"}>
                      <g key={i} data-i={i} opacity={r.selected ? 1 : 0.45} className={draw ? "" : "cursor-move"}>


                        <rect
                          x={b[0]}
                          y={b[1]}
                          width={b[2] - b[0]}
                          height={b[3] - b[1]}
                          fill={c.fill}
                          stroke={c.stroke}
                          strokeWidth={(i === selected ? 5 : 3) * k}
                          // strokeDasharray={r.on ? undefined : `${8 * k} ${6 * k}`}
                          strokeDasharray={r.selected ? undefined : `${8 * k} ${6 * k}`}
                        />
                        <circle cx={b[0] + 14 * k} cy={b[1] + 14 * k} r={11 * k} fill={c.stroke} />
                        <text x={b[0] + 14 * k} y={b[1] + 18 * k} fontSize={12 * k} fontWeight={700} textAnchor="middle" fill="#fff" pointerEvents="none">
                          {i + 1}
                        </text>
                      </g>
                    );
                  })}

                  {/* doors (orange) and windows (blue) found on the plan */}
                  {tags.map((t, i) => {
                    const sp = opSpec(t.code, legend);
                    const z = 7 * k;
                    return (
                      <g key={`tag${i}`}>
                        <rect x={t.centerX - z} y={t.centerY - z} width={2 * z} height={2 * z} rx={2 * k} fill={TAG_COLOR[sp.kind]} stroke="#fff" strokeWidth={1.5 * k} />
                        <title>{`${t.code} · ${TAG_NAME[sp.kind]} ${fmt(sp.width, unit)} × ${fmt(sp.height, unit)}${unit === "mm" ? " mm" : ""}`}</title>
                      </g>
                    );
                  })}

                  {draft && (
                    <rect
                      x={Math.min(draft[0], draft[2])}
                      y={Math.min(draft[1], draft[3])}
                      width={Math.abs(draft[2] - draft[0])}
                      height={Math.abs(draft[3] - draft[1])}
                      fill={ORANGE.fill}
                      stroke={ORANGE.stroke}
                      strokeWidth={3 * k}
                      strokeDasharray={`${8 * k} ${6 * k}`}
                    />
                  )}
                </svg>
              )}
            </div>
          </div>

          {/* right: extracted rooms */}
          <div className="flex min-h-0 flex-col border-l border-gray-200">
            <div className="flex items-center justify-between gap-2 border-b border-gray-200 p-3">
              <button
                type="button"
                disabled={!size}
                onClick={() => setDraw((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium disabled:opacity-40 ${draw ? "bg-orange-500 text-white" : "border border-orange-300 text-orange-700 hover:bg-orange-50"
                  }`}
              >
                <FiPlus /> {draw ? "Drag over a room..." : "Draw a room"}
              </button>
              <div className="inline-flex rounded-lg bg-gray-100 p-0.5 text-xs font-medium">
                {(["ft", "mm"] as Unit[]).map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => setUnit(u)}
                    className={`rounded-md px-3 py-1 ${unit === u ? "bg-white text-gray-900 shadow-sm" : "text-gray-500"}`}
                  >
                    {u === "ft" ? "ft-in" : "mm"}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-3 pt-2 text-[11px] text-gray-500">
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-sm border-2 border-blue-600" /> Room on the plan
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-sm border-2 border-orange-500" /> Room you drew
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-sm" style={{ background: TAG_COLOR.door }} /> Door
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-sm" style={{ background: TAG_COLOR.window }} /> Window
              </span>
            </div>

            <div className="min-h-0 flex-1 space-y-2 overflow-y-auto p-3">
              {error && <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">{error}</p>}
              {fitting && <p className="rounded-lg bg-blue-50 p-3 text-sm text-blue-800">Fitting rooms to the walls...</p>}
              {note && !fitting && <p className="rounded-lg bg-green-50 p-3 text-sm text-green-800">{note}</p>}
              {size && rooms.length === 0 && !error && (
                <p className="text-sm text-gray-500">No rooms yet. Use Draw a room and drag over a room on the plan.</p>
              )}

              {rooms.map((r, i) => {
                const drawn = r.origin === "drawn";
                const accent = drawn ? "border-l-orange-500" : "border-l-blue-600";
                const ring = i === selected ? (drawn ? "ring-2 ring-orange-300" : "ring-2 ring-blue-300") : "";
                return (
                  <div
                    key={i}
                    onClick={() => setSelected(i)}
                    className={`rounded-lg border border-l-4 border-gray-200 p-3 ${accent} ${ring} ${r.selected ? "" : "opacity-60"}`}
                  >
                    <div className="flex items-center gap-2">
                      {/* <input type="checkbox" checked={r.on} onChange={(e) => update(i, { on: e.target.checked })} /> */}
                      <input type="checkbox" checked={r.selected} onChange={(e) => update(i, { selected: e.target.checked })} />

                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white ${drawn ? "bg-orange-500" : "bg-blue-600"
                          }`}
                      >
                        {i + 1}
                      </span>
                      <input
                        value={r.name}
                        onChange={(e) => update(i, { name: e.target.value })}
                        className="min-w-0 flex-1 rounded border border-transparent px-1 text-sm font-medium text-gray-900 hover:border-gray-300 focus:border-blue-500 focus:outline-none"
                      />
                      <select
                        value={r.kind}
                        onChange={(e) => update(i, { kind: e.target.value })}
                        className="rounded border border-gray-300 bg-white py-1 text-xs"
                      >
                        {KINDS.map((kind) => (
                          <option key={kind} value={kind}>
                            {humanize(kind)}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="mt-2 flex items-center gap-1.5 pl-7">
                      {/* <LenInput label="W" mm={r.w} unit={unit} onCommit={(v) => editSize(i, "w", v)} /> */}
                      <LenInput label="W" mm={r.width} unit={unit} onCommit={(v) => editSize(i, "width", v)} />

                      <span className="text-sm text-gray-400">x</span>
                      {/* <LenInput label="H" mm={r.d} unit={unit} onCommit={(v) => editSize(i, "d", v)} /> */}
                      <LenInput label="H" mm={r.depth} unit={unit} onCommit={(v) => editSize(i, "depth", v)} />
                      <button
                        type="button"
                        title="Swap width and height"
                        onClick={(e) => {
                          e.stopPropagation();
                          swap(i);
                        }}
                        className="rounded-md border border-gray-300 p-1.5 text-gray-600 hover:bg-gray-50"
                      >
                        <FiRepeat />
                      </button>
                      <button
                        type="button"
                        title="Remove this room"
                        onClick={(e) => {
                          e.stopPropagation();
                          remove(i);
                        }}
                        className="rounded-md border border-gray-300 p-1.5 text-gray-600 hover:border-red-300 hover:text-red-600"
                      >
                        <FiX />
                      </button>
                    </div>

                    <p className="mt-1.5 pl-7 text-[11px] text-gray-500">{sourceText(r, assigned.get(i))}</p>
                  </div>
                );
              })}
            </div>

            {/* options for the next phase, then create */}
            <div className="space-y-3 border-t border-gray-200 p-3">
              <label className={`flex items-start gap-2 text-sm text-gray-800 ${nOps === 0 ? "opacity-50" : ""}`}>
                <input
                  type="checkbox"
                  className="mt-1"
                  checked={addOpenings}
                  disabled={nOps === 0}
                  onChange={(e) => setAddOpenings(e.target.checked)}
                />
                <span>
                  Add doors and windows found on the plan{" "}
                  <span className="text-xs text-gray-500">
                    ({nOps ? `${nOps} found${Object.keys(legend).length ? ", sizes from the plan's schedule" : ""}` : "none found"})
                  </span>
                </span>
              </label>
              <label className="flex items-start gap-2 text-sm text-gray-800">
                <input type="checkbox" className="mt-1" checked={addFurniture} onChange={(e) => setAddFurniture(e.target.checked)} />
                <span>Start each room with suggested furniture, trimmed to fit</span>
              </label>
              {/* <button
                type="button"
                disabled={chosenCount === 0}
                onClick={confirm}
                className="w-full rounded-lg bg-orange-500 py-2.5 text-sm font-semibold text-white disabled:opacity-40"
              >
                Create {chosenCount} room{chosenCount === 1 ? "" : "s"}
              </button> */}

              {/* <button
                type="button"
                disabled={chosenCount === 0 || !selectedFile || isPending}
                onClick={confirm}
                className="w-full rounded-lg bg-orange-500 py-2.5 text-sm font-semibold text-white disabled:opacity-40"
              >
                {isPending ? "Saving..." : `Create ${chosenCount} room${chosenCount === 1 ? "" : "s"}`}
              </button> */}

              <button
                type="button"
                disabled={chosenCount === 0 || submitting}
                onClick={confirm}
                className="w-full rounded-lg bg-orange-500 py-2.5 text-sm font-semibold text-white disabled:opacity-40"
              >
                {submitting ? "Saving..." : `Create ${chosenCount} room${chosenCount === 1 ? "" : "s"}`}
              </button>

            </div>
          </div>
        </div>
      </div>
    </div>
  );
}