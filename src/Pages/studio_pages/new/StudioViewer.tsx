// import { useMemo, useState, type ReactNode } from "react";
// import { FiArrowLeft } from "react-icons/fi";
// import type { ImportResult } from "./FloorPlanImport";
// import StudioScene3D from "./StudioScene3D";
// import { buildScene } from "./studioScene";
// import { formatLength, humanize } from "../StudioTypes";

// const OP_NAME: Record<string, string> = { door: "Door", window: "Window", slide: "Sliding door", vent: "Ventilator", arch: "Opening" };
// const WALL_SIDE: Record<string, string> = { A: "top", B: "left", C: "bottom", D: "right" };

// const Chip = ({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) => (
//   <button
//     type="button"
//     onClick={onClick}
//     className={`shrink-0 rounded-full border px-3 py-1 text-sm font-medium transition ${
//       active ? "border-blue-600 bg-blue-600 text-white" : "border-gray-300 bg-white text-gray-700 hover:border-gray-400"
//     }`}
//   >
//     {children}
//   </button>
// );

// const Segmented = <T extends string>({ value, options, onChange }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) => (
//   <div className="inline-flex rounded-lg bg-gray-100 p-0.5 text-xs font-medium">
//     {options.map((o) => (
//       <button
//         key={o.value}
//         type="button"
//         onClick={() => onChange(o.value)}
//         className={`rounded-md px-3 py-1 ${value === o.value ? "bg-white text-gray-900 shadow-sm" : "text-gray-500"}`}
//       >
//         {o.label}
//       </button>
//     ))}
//   </div>
// );

// const rowCls = (on: boolean) =>
//   `flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-sm ${on ? "border-blue-500 bg-blue-50" : "border-gray-200 hover:border-gray-300"}`;

// export default function StudioViewer({ data, onBack }: { data: ImportResult; onBack: () => void }) {
//   const scene = useMemo(() => buildScene(data), [data]);
//   const [openIndex, setOpenIndex] = useState<number | null>(null); // null = whole floor
//   const [selectedId, setSelectedId] = useState<string | null>(null);
//   const [view, setView] = useState<"3d" | "top">("3d");
//   const [unit, setUnit] = useState<"ft" | "mm">("ft");

//   const size = (mm: number) => formatLength(mm, unit);
//   const openRoom = (i: number | null) => {
//     setOpenIndex(i);
//     setSelectedId(null);
//   };

//   const room = openIndex === null ? null : scene.rooms[openIndex];
//   const selObject = room && selectedId?.startsWith("object:") ? room.objects.find((o) => `object:${o.id}` === selectedId) : undefined;
//   const totalSqFt = Math.round(scene.rooms.reduce((n, r) => n + (r.w * r.d) / 1e6, 0) * 10.764);

//   return (
//     <div className="fixed inset-0 z-50 flex flex-col bg-white">
//       {/* top bar */}
//       <div className="flex items-center justify-between gap-3 border-b border-gray-200 px-4 py-2">
//         <button type="button" onClick={onBack} className="inline-flex items-center gap-2 rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50">
//           <FiArrowLeft /> Back to import
//         </button>
//         <div className="flex items-center gap-3">
//           <Segmented value={view} onChange={setView} options={[{ value: "3d", label: "3D" }, { value: "top", label: "Top view" }]} />
//           <Segmented value={unit} onChange={setUnit} options={[{ value: "ft", label: "ft-in" }, { value: "mm", label: "mm" }]} />
//         </div>
//       </div>

//       {/* room chips */}
//       <div className="flex gap-2 overflow-x-auto border-b border-gray-200 px-4 py-2">
//         <Chip active={openIndex === null} onClick={() => openRoom(null)}>Whole floor</Chip>
//         {scene.rooms.map((r) => (
//           <Chip key={r.index} active={openIndex === r.index} onClick={() => openRoom(r.index)}>{r.name}</Chip>
//         ))}
//       </div>

//       <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px]">
//         <div className="relative min-h-0 bg-gray-100">
//           <StudioScene3D
//             rooms={scene.rooms} width={scene.width} depth={scene.depth}
//             openIndex={openIndex} view={view} selectedId={selectedId}
//             onSelect={setSelectedId} onOpenRoom={openRoom}
//           />
//           <p className="pointer-events-none absolute bottom-3 left-3 rounded bg-white/85 px-2 py-1 text-xs text-gray-600">
//             {room ? "Drag to rotate, scroll to zoom, click an object to select it" : "Click a room to open it"}
//           </p>
//         </div>

//         {/* details */}
//         <div className="min-h-0 space-y-4 overflow-y-auto border-l border-gray-200 p-3">
//           {!room ? (
//             <>
//               <div className="rounded-lg bg-gray-50 p-3 text-sm">
//                 <p className="font-medium text-gray-900">{scene.rooms.length} rooms</p>
//                 <p className="mt-1 text-gray-600">About {totalSqFt} sq ft in total</p>
//               </div>
//               <div className="space-y-1">
//                 {scene.rooms.map((r) => (
//                   <button key={r.index} type="button" onClick={() => openRoom(r.index)} className={rowCls(false)}>
//                     <span className="min-w-0">
//                       <span className="block truncate font-medium text-gray-900">{r.name}</span>
//                       <span className="block text-xs text-gray-500">{humanize(r.kind)} · {size(r.w)} × {size(r.d)}</span>
//                     </span>
//                   </button>
//                 ))}
//               </div>
//             </>
//           ) : (
//             <>
//               <div className="rounded-lg bg-gray-50 p-3 text-sm">
//                 <p className="font-medium text-gray-900">{room.name}</p>
//                 <p className="mt-1 text-gray-600">{humanize(room.kind)} · {size(room.w)} × {size(room.d)}</p>
//               </div>

//               <section>
//                 <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">Walls</p>
//                 <div className="space-y-1">
//                   {(["A", "B", "C", "D"] as const).map((label) => (
//                     <button key={label} type="button" onClick={() => setSelectedId(`wall:${label}`)} className={rowCls(selectedId === `wall:${label}`)}>
//                       <span className="font-medium text-gray-900">Wall {label} <span className="font-normal text-gray-400">({WALL_SIDE[label]})</span></span>
//                       <span className="text-gray-600">{size(label === "A" || label === "C" ? room.w : room.d)}</span>
//                     </button>
//                   ))}
//                 </div>
//               </section>

//               <section>
//                 <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">Doors &amp; windows ({room.openings.length})</p>
//                 <div className="space-y-1">
//                   {room.openings.length === 0 && <p className="text-sm text-gray-400">None</p>}
//                   {room.openings.map((o, n) => (
//                     <button key={n} type="button" onClick={() => setSelectedId(`opening:${n}`)} className={rowCls(selectedId === `opening:${n}`)}>
//                       <span className="min-w-0">
//                         <span className="block truncate font-medium text-gray-900">{o.code} · {OP_NAME[o.t]}</span>
//                         <span className="block text-xs text-gray-500">{size(o.w)} × {size(o.h)} · wall {o.wall}{o.sill ? ` · sill ${size(o.sill)}` : ""}</span>
//                       </span>
//                     </button>
//                   ))}
//                 </div>
//               </section>

//               <section>
//                 <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">Objects ({room.objects.length})</p>
//                 <div className="space-y-1">
//                   {room.objects.length === 0 && (
//                     <p className="text-sm text-gray-400">{data.addFurniture ? "No suggested furniture for this room" : "Furniture was turned off at import"}</p>
//                   )}
//                   {room.objects.map((o) => (
//                     <button key={o.id} type="button" onClick={() => setSelectedId(`object:${o.id}`)} className={rowCls(selectedId === `object:${o.id}`)}>
//                       <span className="flex min-w-0 items-center gap-2">
//                         <span className="h-3 w-3 shrink-0 rounded-sm border border-gray-300" style={{ background: o.color }} />
//                         <span className="truncate font-medium text-gray-900">{o.label}</span>
//                       </span>
//                       <span className="text-xs text-gray-500">{size(o.w)} × {size(o.d)}</span>
//                     </button>
//                   ))}
//                 </div>
//               </section>

//               {selObject && (
//                 <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm">
//                   <p className="font-medium text-gray-900">{selObject.label}</p>
//                   <p className="mt-1 text-gray-600">Width {size(selObject.w)} · Depth {size(selObject.d)} · Height {size(selObject.h)}</p>
//                   {selObject.wall && <p className="text-gray-600">Against wall {selObject.wall}</p>}
//                 </div>
//               )}
//             </>
//           )}
//         </div>
//       </div>
//     </div>
//   );
// }



//  SECOND VERSION

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { FiArrowLeft } from "react-icons/fi";
// import type { ImportResult } from "./FloorPlanImport";
import type { OpKind, Wall } from "./planReader";
import StudioScene3D from "./StudioScene3D";
import {
    WALL_T, alongOf, applyDrop, autoPlace, canFree, clash, dropTarget, duplicateItem, makeAccessory, makeItem, moveNeighbor,
    resizeRoom, toFree, toWall, uid, wallLen,
} from "./studioScene";
import {
    CARCASS, COLORS, DCOL, DEC, FINISH, FLOORS, KIND_GROUP, OPT, SHUT, TCOL, TOPS, TYPES, WCOL, WFIN, WINCOL, WOODS, WPAT, WTILE,
    decorGroups, dimsOf, eff, fcList, unitRules, unitTypeGroups,
    type EditRoom, type Item, type Opening,
    type WallLayer,
} from "./studioCatalog";
import { formatLength, humanize, type Studio } from "../StudioTypes";
import type { StudioRoomPayload } from "../../../apiList/studios_api/studiosApi";
import { editRoomsToPayload, studioToEditRooms } from "./studioMapper";

type SetRoom = (fn: (r: EditRoom) => EditRoom) => void;
type Swatch = [string, string];

/* ---------- small pieces ---------- */
const Chip = ({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) => (
    <button type="button" onClick={onClick}
        className={`shrink-0 rounded-full border px-3 py-1 text-sm font-medium transition ${active ? "border-blue-600 bg-blue-600 text-white" : "border-gray-300 bg-white text-gray-700 hover:border-gray-400"}`}>
        {children}
    </button>
);
const Segmented = <T extends string>({ value, options, onChange }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) => (
    <div className="inline-flex rounded-lg bg-gray-100 p-0.5 text-xs font-medium">
        {options.map((o) => (
            <button key={o.value} type="button" onClick={() => onChange(o.value)}
                className={`rounded-md px-3 py-1 ${value === o.value ? "bg-white text-gray-900 shadow-sm" : "text-gray-500"}`}>{o.label}</button>
        ))}
    </div>
);



type Tone = "blue" | "orange" | "green" | "violet" | "amber";
const TONE: Record<Tone, string> = {
    blue: "border-blue-200 bg-blue-50", orange: "border-orange-300 bg-orange-50", green: "border-emerald-200 bg-emerald-50",
    violet: "border-violet-200 bg-violet-50", amber: "border-amber-200 bg-amber-50",
};
const TTL: Record<Tone, string> = { blue: "text-blue-700", orange: "text-orange-700", green: "text-emerald-700", violet: "text-violet-700", amber: "text-amber-700" };
const Section = ({ title, tone = "blue", children }: { title: string; tone?: Tone; children: ReactNode }) => (
    <section className={`space-y-2 rounded-xl border p-3 shadow-sm ${TONE[tone]}`}>
        <p className={`text-xs font-bold uppercase tracking-wide ${TTL[tone]}`}>{title}</p>
        {children}
    </section>
);

const Btn = ({ onClick, children, danger }: { onClick: () => void; children: ReactNode; danger?: boolean }) => (
    <button type="button" onClick={onClick}
        className={`rounded-md border px-2.5 py-1 text-xs font-medium ${danger ? "border-red-300 text-red-600 hover:bg-red-50" : "border-gray-300 text-gray-700 hover:bg-gray-50"}`}>{children}</button>
);
const Sel = ({ label, value, onChange, children }: { label: string; value: string; onChange: (v: string) => void; children: ReactNode }) => (
    <label className="block text-xs text-gray-500">
        <span>{label}</span>
        <select value={value} onChange={(e) => onChange(e.target.value)} className="mt-0.5 w-full rounded-md border border-gray-300 bg-white px-2 py-1 text-sm text-gray-900">{children}</select>
    </label>
);
const opts = (o: Record<string, string>) => Object.entries(o).map(([k, l]) => <option key={k} value={k}>{l}</option>);
const Swatches = ({ list, cur, onPick }: { list: Swatch[]; cur: string; onPick: (c: string) => void }) => (
    <div className="flex flex-wrap gap-1.5">
        {list.map(([n, c]) => (
            <button key={c} type="button" title={n} aria-label={n} onClick={() => onPick(c)} style={{ background: c }}
                className={`h-6 w-6 rounded-full border ${cur === c ? "ring-2 ring-blue-500 ring-offset-1" : "border-gray-300"}`} />
        ))}
    </div>
);

/** number box in mm, applied when you leave the field or press Enter, kept inside min and max */
function NumField({ label, value, min, max, step = 10, onCommit }: { label: string; value: number; min: number; max: number; step?: number; onCommit: (v: number) => void }) {
    const [draft, setDraft] = useState<string | null>(null);
    const commit = () => {
        if (draft === null) return;
        const v = Math.round(+draft);
        const ok = draft.trim() !== "" && isFinite(v);
        setDraft(null);
        if (ok) onCommit(Math.max(min, Math.min(max, v)));
    };
    return (
        <label className="block text-xs text-gray-500">
            <span>{label}</span>
            <input type="number" step={step} min={min} max={max} value={draft ?? value}
                onChange={(e) => setDraft(e.target.value)} onBlur={commit} onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
                className="mt-0.5 w-full rounded-md border border-gray-300 px-2 py-1 text-sm text-gray-900 focus:border-blue-500 focus:outline-none" />
        </label>
    );
}

/* ---------- the selected furniture ---------- */
interface EP { room: EditRoom; it: Item; setRoom: SetRoom; onSelect: (id: string | null) => void }

function ItemEditor({ room, it, setRoom, onSelect }: EP) {
    const upd = (p: Partial<Item>) => setRoom((r) => ({ ...r, items: r.items.map((x) => (x.id === it.id ? { ...x, ...p } : x)) }));
    const remove = () => { setRoom((r) => ({ ...r, items: r.items.filter((x) => x.id !== it.id) })); onSelect(null); };
    const dup = () => { const res = duplicateItem(room, it.id); setRoom(() => res.room); onSelect(`item:${res.id}`); };
    const { a } = dimsOf(it);

    const actions = (
        <div className="flex flex-wrap gap-1.5">
            {it.wall === "F" ? (
                <>
                    <Btn onClick={() => upd({ rotation: (it.rotation + 90) % 360 })}>↻ Turn 90°</Btn>
                    <Btn onClick={() => setRoom((r) => toWall(r, it.id))}>Back to a wall</Btn>
                </>
            ) : (
                <>
                    <Btn onClick={() => setRoom((r) => moveNeighbor(r, it.id, -1))}>◀ Move</Btn>
                    <Btn onClick={() => setRoom((r) => moveNeighbor(r, it.id, 1))}>Move ▶</Btn>
                    {canFree(it) && <Btn onClick={() => setRoom((r) => toFree(r, it.id))}>Place in room</Btn>}
                </>
            )}
            <Btn onClick={dup}>Duplicate</Btn>
            <Btn danger onClick={remove}>Delete</Btn>
            <Btn onClick={() => onSelect(null)}>Done</Btn>
        </div>
    );
    const position = it.wall === "F"
        ? <p className="text-xs text-gray-500">Free-standing · centre {it.freeX} × {it.freeZ} mm · turned {it.rotation}°</p>
        : (
            <>
                <NumField label="From corner (mm)" value={it.offsetAlongWall} min={WALL_T} max={Math.max(WALL_T, wallLen(room, it.wall) - WALL_T - a)} onCommit={(v) => upd({ offsetAlongWall: v })} />
                <p className="text-xs text-gray-500">Wall {it.wall} · {it.category === "unit" ? (eff(it).row === "L" ? "lower" : "upper") + " row · " : ""}drag it in 3D to move it</p>
            </>
        );

    /* loose furniture: colour from its own palette, width only if resizable, height from floor only if wall-mounted */
    if (it.category === "decor") {
        const D = DEC[it.type];
        return (
            <Section title={D.name} tone="orange">
                <Swatches list={D.colors} cur={it.color ?? D.colors[0][1]} onPick={(c) => upd({ color: c })} />
                <div className="grid grid-cols-2 gap-2">
                    {D.resizableWidth && <NumField label="Width (mm)" value={it.width} min={300} max={5000} onCommit={(v) => upd({ width: v })} />}
                    {(D.wallMounted || D.liftHeight) && <NumField label="From floor (mm)" value={it.heightFromFloor ?? 0} min={0} max={2800} onCommit={(v) => upd({ heightFromFloor: v })} />}
                </div>
                {position}
                {actions}
            </Section>
        );
    }

    /* modular unit: every control below depends on the unit type's flags */
    const T = eff(it), base = TYPES[it.type], R = unitRules(it.type);
    const std: Record<string, number> = { height: base.height, depth: base.depth, heightFromFloor: base.heightFromFloor, headboardHeight: base.headboardHeight ?? 0, shelfCount: base.shelfCount ?? 0, drawerCount: base.drawerCount ?? 0, hangingRod: base.hasHangingRod ? 1 : 0 };
    const over = (k: "height" | "depth" | "heightFromFloor" | "headboardHeight" | "shelfCount" | "drawerCount" | "hangingRod", v: number) => upd({ [k]: v === std[k] ? undefined : v } as Partial<Item>);
    const custom = (["height", "depth", "heightFromFloor", "shelfCount", "drawerCount", "hangingRod", "headboardHeight"] as const).some((k) => it[k] != null);
    const bed = base.unitKind === "bed";
    const fieldDef = {
        height: { label: bed ? "Bed height (mm)" : "Height (mm)", min: bed ? 250 : 100, max: bed ? 700 : 2700, v: T.height },
        depth: { label: bed ? "Bed length (mm)" : "Depth (mm)", min: bed ? 1800 : 100, max: bed ? 2400 : 900, v: T.depth },
        heightFromFloor: { label: "From floor (mm)", min: 0, max: 2700, v: T.heightFromFloor },
        headboardHeight: { label: "Headboard (mm)", min: 600, max: 1800, v: T.headboardHeight ?? 0 },
    };
    const changeType = (type: string) =>
        upd({
            type, shutter: TYPES[type].defaults?.shutter ?? it.shutter,
            height: undefined, depth: undefined, heightFromFloor: undefined, shelfCount: undefined, drawerCount: undefined, hangingRod: undefined, headboardHeight: undefined,
            // accessories: (it.accessories ?? []).filter((k) => unitRules(type).accessories.some((x) => x.key === k)),
            accessories: it.accessories.filter((a) => unitRules(type).accessories.some((x) => x.key === a.key)),
        });

    return (
        <Section title={T.name} tone="orange">
            <div className="grid grid-cols-2 gap-2">
                <Sel label="Type" value={it.type} onChange={changeType}>
                    {unitTypeGroups(base.row, KIND_GROUP[room.kind]).map((g) => (
                        <optgroup key={g.g} label={g.g}>{g.items.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</optgroup>
                    ))}
                </Sel>
                <div>
                    <NumField label="Width (mm)" value={it.width} min={150} max={2400} step={50} onCommit={(v) => upd({ width: v })} />
                    <div className="mt-1 flex gap-1">
                        <Btn onClick={() => upd({ width: Math.max(150, it.width - 50) })}>− 50</Btn>
                        <Btn onClick={() => upd({ width: Math.min(2400, it.width + 50) })}>+ 50</Btn>
                    </div>
                </div>
            </div>

            {R.shutter && (
                <div className="text-xs text-gray-500">
                    <span>Shutter</span>
                    <div className="mt-0.5"><Segmented value={it.shutter ?? "std"} onChange={(sh) => upd({ shutter: sh })} options={(Object.keys(SHUT) as (keyof typeof SHUT)[]).map((k) => ({ value: k, label: SHUT[k] }))} /></div>
                </div>
            )}

            {R.accessories.length > 0 && (
                <div className="text-xs text-gray-500">
                    <span>Accessories</span>
                    <div className="mt-1 space-y-1">
                        {R.accessories.map((x) => (
                            <label key={x.key} className="flex items-center gap-2 text-sm text-gray-800">
                                {/* <input type="checkbox" checked={(it.accessories ?? []).includes(x.key)}
                                    onChange={(e) => upd({ accessories: e.target.checked ? [...(it.accessories ?? []), x.key] : (it.accessories ?? []).filter((k) => k !== x.key) })} /> */}
                                <input type="checkbox" checked={it.accessories.some((a) => a.key === x.key)}
                                    onChange={(e) => upd({ accessories: e.target.checked ? [...it.accessories, makeAccessory(x.key)] : it.accessories.filter((a) => a.key !== x.key) })} />
                                {x.label}
                            </label>
                        ))}
                    </div>
                </div>
            )}

            <div className="grid grid-cols-3 gap-2">
                {R.sizeFields.map((k) => <NumField key={k} label={fieldDef[k].label} value={fieldDef[k].v} min={fieldDef[k].min} max={fieldDef[k].max} onCommit={(v) => over(k, v)} />)}
                {R.count === "drawers" && <NumField label="Drawers" value={T.drawerCount ?? 1} min={1} max={6} step={1} onCommit={(v) => over("drawerCount", v)} />}
                {R.count === "shelves" && <NumField label="Shelves inside" value={T.shelfCount ?? 0} min={0} max={10} step={1} onCommit={(v) => over("shelfCount", v)} />}
                {R.rod && (
                    <Sel label="Hanging rod" value={T.hasHangingRod ? "1" : "0"} onChange={(v) => over("hangingRod", +v)}>
                        <option value="1">Yes</option><option value="0">No, shelves only</option>
                    </Sel>
                )}
            </div>
            {custom && (
                <div className="flex items-center justify-between rounded-md bg-amber-50 px-2 py-1 text-xs text-amber-800">
                    <span>Custom size. Standard: {bed ? `${base.depth} long, ${base.height} high` : `${base.height} high × ${base.depth} deep`}</span>
                    <Btn onClick={() => upd({ height: undefined, depth: undefined, heightFromFloor: undefined, shelfCount: undefined, drawerCount: undefined, hangingRod: undefined, headboardHeight: undefined })}>Reset</Btn>
                </div>
            )}
            {position}
            {actions}
        </Section>
    );
}

/* ---------- room, materials, floor ---------- */
const Row2 = ({ children }: { children: ReactNode }) => <div className="grid grid-cols-2 gap-2">{children}</div>;

function RoomSection({ room, setRoom }: { room: EditRoom; setRoom: SetRoom }) {
    return (
        <Section title="Room" tone="blue">
            <label className="block text-xs text-gray-500">
                <span>Room name</span>
                <input value={room.name} onChange={(e) => setRoom((r) => ({ ...r, name: e.target.value }))}
                    className="mt-0.5 w-full rounded-md border border-gray-300 px-2 py-1 text-sm text-gray-900" />
            </label>
            <Row2>
                <NumField label="Width, walls A and C (mm)" value={room.width} min={900} max={12000} step={50} onCommit={(v) => setRoom((r) => resizeRoom(r, { width: v }))} />
                <NumField label="Depth, walls B and D (mm)" value={room.depth} min={900} max={12000} step={50} onCommit={(v) => setRoom((r) => resizeRoom(r, { depth: v }))} />
                <NumField label="Ceiling height (mm)" value={room.height} min={2100} max={5000} step={50} onCommit={(v) => setRoom((r) => resizeRoom(r, { height: v }))} />
            </Row2>
        </Section>
    );
}

function MaterialsSection({ room, setRoom }: { room: EditRoom; setRoom: SetRoom }) {
    const set = (p: Partial<EditRoom>) => setRoom((r) => ({ ...r, ...p }));
    return (
        <Section title="Furniture materials and colour (all units in this room)" tone="violet">
            <div className="grid grid-cols-3 gap-2">
                <Sel label="Carcass" value={room.carcass} onChange={(carcass) => set({ carcass })}>{opts(CARCASS)}</Sel>
                <Sel label="Finish" value={room.finish} onChange={(finish) => set({ finish })}>{opts(FINISH)}</Sel>
                <Sel label="Countertop" value={room.countertop} onChange={(top) => set({ countertop: top })}>{opts(TOPS)}</Sel>
            </div>
            <Swatches list={COLORS} cur={room.furnitureColor} onPick={(color) => set({ furnitureColor: color })} />
            <p className="text-xs text-gray-500">{(COLORS.find((c) => c[1] === room.furnitureColor) ?? ["Custom"])[0]} · {FINISH[room.finish]}</p>
        </Section>
    );
}

function FloorSection({ room, setRoom }: { room: EditRoom; setRoom: SetRoom }) {
    const F = FLOORS[room.floorFinish];
    const change = (floor: string) => setRoom((r) => ({ ...r, floorFinish: floor, floorColor: fcList(floor).some((x) => x[1] === r.floorColor) ? r.floorColor : fcList(floor)[0][1] }))
    return (
        <Section title="Floor" tone="amber" >
            <Sel label="Floor finish" value={room.floorFinish} onChange={change}>
                {Object.entries(FLOORS).map(([k, v]) => <option key={k} value={k}>{v.name}</option>)}
            </Sel>
            {F.colorGroup && <Swatches list={fcList(room.floorFinish)} cur={room.floorColor} onPick={(fc) => setRoom((r) => ({ ...r, floorColor: fc }))} />}
        </Section>
    );
}

/* ---------- walls: finish, doors and windows ---------- */
interface WP { room: EditRoom; setRoom: SetRoom; openWalls: Set<Wall>; setOpenWalls: (fn: (s: Set<Wall>) => Set<Wall>) => void; selectedId: string | null; onSelect: (id: string | null) => void }
const SIDE: Record<Wall, string> = { A: "back", B: "left", C: "front", D: "right" };
const PREFIX: Record<OpKind, string> = { door: "D", window: "W", slide: "S", vent: "V", arch: "A" };

function WallsSection({ room, setRoom, openWalls, setOpenWalls, selectedId, onSelect }: WP) {
    // const setFin = (wall: Wall, p: Partial<WallFin>) => setRoom((r) => ({ ...r, wallFinishes: { ...r.wallFinishes, [wall]: { ...r.wallFinishes[wall], ...p } } }));

    const setOp = (id: string, p: Partial<Opening>) => setRoom((r) => ({ ...r, openings: r.openings.map((o) => (o.id === id ? { ...o, ...p } : o)) }));

    // const changeFinish = (wall: Wall, t: string) => {
    //     const f = room.wallFinishes[wall];
    //     let c = f.color;
    //     if (t === "wood") { if (!WOODS.some((x) => x[1] === c)) c = WOODS[0][1]; }
    //     else if (t === "tile") { if (!TCOL.some((x) => x[1] === c)) c = TCOL[0][1]; }
    //     else if (!WCOL.some((x) => x[1] === c)) c = WCOL[0][1];
    //     setFin(wall, {
    //         finishType: t, color: c,
    //         pattern: t === "tile" ? (WTILE[f.pattern ?? ""] ? f.pattern : "t300x600") : t === "wallpaper" ? (WPAT[f.pattern ?? ""] ? f.pattern : "damask") : f.pattern,
    //         tiledHeight: t === "tile" ? f.tiledHeight ?? (room.kind === "kitchen" ? 1200 : 0) : f.tiledHeight,
    //     });
    // };

    const setLayers = (wall: Wall, fn: (l: WallLayer[]) => WallLayer[]) =>
        setRoom((r) => ({ ...r, walls: r.walls.map((x) => (x.label === wall ? { ...x, layers: fn(x.layers) } : x)) }));
    const setLayer = (wall: Wall, id: string, p: Partial<WallLayer>) => setLayers(wall, (ls) => ls.map((l) => (l.id === id ? { ...l, ...p } : l)));
    const addLayer = (wall: Wall) =>
        setLayers(wall, (ls) => [...ls, { id: uid(), layerType: "paint", startHeight: 0, endHeight: 0, colorHex: WCOL[0][1] }]);
    const layerColors = (t: string) => (t === "wood" ? WOODS : t === "tile" ? TCOL : WCOL);
    const changeLayerType = (wall: Wall, l: WallLayer, t: string) => {
        const list = layerColors(t);
        setLayer(wall, l.id, {
            layerType: t,
            colorHex: list.some((x) => x[1] === l.colorHex) ? l.colorHex : list[0][1],
            pattern: t === "tile" ? (WTILE[l.pattern ?? ""] ? l.pattern : "t300x600") : t === "wallpaper" ? (WPAT[l.pattern ?? ""] ? l.pattern : "damask") : undefined,
            endHeight: t === "tile" ? l.endHeight || (room.kind === "kitchen" ? 1200 : 0) : l.endHeight,
        });
    };

    const addOpening = (wall: Wall, t: OpKind) =>
        setRoom((r) => {
            const o = OPT[t], L = wallLen(r, wall), w = Math.min(o.width, L - 200);
            const n = r.openings.filter((x) => PREFIX[x.kind] === o.codePrefix).length + 1;
            const op: Opening = { id: uid(), wall, kind: t, offset: Math.max(0, Math.round((L - w) / 2 / 50) * 50), width: w, height: o.height, sillHeight: o.sillHeight, code: o.codePrefix + n, frameColor: t === "door" ? "#6B4429" : WINCOL[0][1] };

            return { ...r, openings: [...r.openings, op] };
        });

    return (
        <Section title="Walls: finish, doors and windows" tone="green">
            {(["A", "B", "C", "D"] as Wall[]).map((w) => {
                // const f = room.wallFinishes[w], ops = room.openings.filter((o) => o.wall === w).sort((p, q) => p.offset - q.offset);
                const layers = room.walls.find((x) => x.label === w)?.layers ?? [];
                const ops = room.openings.filter((o) => o.wall === w).sort((p, q) => p.offset - q.offset);
                return (
                    <details key={w} open={openWalls.has(w)}
                        onToggle={(e) => {
                            const o = (e.currentTarget as HTMLDetailsElement).open;
                            setOpenWalls((s) => { if (s.has(w) === o) return s; const n = new Set(s); if (o) n.add(w); else n.delete(w); return n; });
                        }}
                        // className={`rounded-lg border ${selectedId === `wall:${w}` ? "border-blue-500" : "border-gray-200"} p-2`}>
                        className={`rounded-lg border bg-white ${selectedId === `wall:${w}` ? "border-blue-500" : "border-emerald-200"} p-2`}>
                        <summary className="flex cursor-pointer items-center justify-between text-sm font-medium text-gray-900" onClick={() => onSelect(`wall:${w}`)}>
                            <span>Wall {w} <span className="font-normal text-gray-400">({SIDE[w]})</span></span>
                            <span className="text-xs font-normal text-gray-500">{wallLen(room, w)} mm · {ops.length} opening{ops.length === 1 ? "" : "s"}</span>
                        </summary>
                        <div className="mt-2 space-y-2">
                            {/* <Row2>
                                <Sel label="Finish" value={f.finishType} onChange={(t) => changeFinish(w, t)}>{opts(WFIN)}</Sel>
                                {f.finishType === "wallpaper" && <Sel label="Pattern" value={f.finishType ?? "damask"} onChange={(p) => setFin(w, { pattern: p })}>{opts(WPAT)}</Sel>}
                                {f.finishType === "tile" && <Sel label="Tile size, mm" value={f.finishType ?? "t300x600"} onChange={(p) => setFin(w, { pattern: p })}>{opts(WTILE)}</Sel>}
                                {f.finishType === "tile" && <Sel label="Tiled height" value={String(f.tiledHeight ?? 0)} onChange={(h) => setFin(w, { tiledHeight: +h || 0 })}>{opts(TILEH)}</Sel>}
                            </Row2>
                            {f.finishType !== "none" && <Swatches list={f.finishType === "wood" ? WOODS : f.finishType === "tile" ? TCOL : WCOL} cur={f.color} onPick={(c) => setFin(w, { color: c })} />} */}

                            {layers.length === 0 && <p className="text-xs text-gray-400">Existing wall, nothing applied</p>}
                            {layers.map((l) => (
                                <div key={l.id} className="space-y-2 rounded-md border border-gray-200 p-2">
                                    <div className="flex items-center gap-2">
                                        <select value={l.layerType} onChange={(e) => changeLayerType(w, l, e.target.value)}
                                            className="min-w-0 flex-1 rounded-md border border-gray-300 bg-white px-2 py-1 text-sm">
                                            {Object.entries(WFIN).filter(([k]) => k !== "none").map(([k, n]) => <option key={k} value={k}>{n}</option>)}
                                        </select>
                                        <Btn danger onClick={() => setLayers(w, (ls) => ls.filter((x) => x.id !== l.id))}>✕</Btn>
                                    </div>
                                    {l.layerType === "wallpaper" && <Sel label="Pattern" value={l.pattern ?? "damask"} onChange={(pattern) => setLayer(w, l.id, { pattern })}>{opts(WPAT)}</Sel>}
                                    {l.layerType === "tile" && <Sel label="Tile size, mm" value={l.pattern ?? "t300x600"} onChange={(pattern) => setLayer(w, l.id, { pattern })}>{opts(WTILE)}</Sel>}
                                    <Swatches list={layerColors(l.layerType)} cur={l.colorHex ?? ""} onPick={(colorHex) => setLayer(w, l.id, { colorHex })} />
                                    <Row2>
                                        <NumField label="From height (mm)" value={l.startHeight} min={0} max={room.height} step={50} onCommit={(v) => setLayer(w, l.id, { startHeight: v })} />
                                        <NumField label="To height (mm, 0 = ceiling)" value={l.endHeight} min={0} max={room.height} step={50} onCommit={(v) => setLayer(w, l.id, { endHeight: v })} />
                                    </Row2>
                                </div>
                            ))}
                            <Btn onClick={() => addLayer(w)}>+ Add layer</Btn>

                            <p className="text-xs text-gray-500">Doors and windows · mm from the {w === "B" || w === "D" ? "back" : "left"} corner</p>
                            {ops.map((o) => (
                                <div key={o.id} onClick={() => onSelect(`opening:${o.id}`)}
                                    className={`space-y-2 rounded-md border p-2 ${selectedId === `opening:${o.id}` ? "border-blue-500 bg-blue-50" : "border-gray-200"}`}>
                                    <div className="flex items-center gap-2">
                                        <span className="rounded bg-gray-100 px-1.5 py-0.5 text-xs font-bold text-gray-700">{o.code}</span>
                                        {/* <select value={o.t} onChange={(e) => { const t = e.target.value as OpKind; setOp(o.id, { t, w: OPT[t].w, h: OPT[t].h, sill: OPT[t].sill, fc: t === "door" ? "#6B4429" : WINCOL[0][1] }); }} */}
                                        <select value={o.kind} onChange={(e) => { const t = e.target.value as OpKind; setOp(o.id, { kind: t, width: OPT[t].width, height: OPT[t].height, sillHeight: OPT[t].sillHeight, frameColor: t === "door" ? "#6B4429" : WINCOL[0][1] }); }}
                                            className="min-w-0 flex-1 rounded-md border border-gray-300 bg-white px-2 py-1 text-sm">
                                            {(Object.keys(OPT) as OpKind[]).map((k) => <option key={k} value={k}>{OPT[k].name}</option>)}
                                        </select>
                                        <Btn danger onClick={() => setRoom((r) => ({ ...r, openings: r.openings.filter((x) => x.id !== o.id) }))}>✕</Btn>
                                    </div>
                                    {/* {(o.t === "door" || o.t === "window" || o.t === "slide") && <Swatches list={o.t === "door" ? DCOL : WINCOL} cur={o.fc} onPick={(fc) => setOp(o.id, { fc })} />} */}
                                    {(o.kind === "door" || o.kind === "window" || o.kind === "slide") && <Swatches list={o.kind === "door" ? DCOL : WINCOL} cur={o.frameColor} onPick={(fc) => setOp(o.id, { frameColor: fc })} />}
                                    <div className="grid grid-cols-4 gap-1.5">
                                        <NumField label="From corner" value={o.offset} min={0} max={12000} step={50} onCommit={(x) => setOp(o.id, { offset: x })} />
                                        <NumField label="Width" value={o.width} min={100} max={6000} step={50} onCommit={(v) => setOp(o.id, { width: v })} />
                                        <NumField label="Height" value={o.height} min={100} max={3000} step={50} onCommit={(h) => setOp(o.id, { height: h })} />
                                        <NumField label="Sill" value={o.sillHeight} min={0} max={2800} step={50} onCommit={(sill) => setOp(o.id, { sillHeight: sill })} />
                                    </div>
                                </div>
                            ))}
                            <div className="flex flex-wrap gap-1.5">
                                {(["door", "window", "slide", "vent"] as OpKind[]).map((t) => <Btn key={t} onClick={() => addOpening(w, t)}>+ {t === "slide" ? "Sliding door" : humanize(t === "vent" ? "ventilator" : t)}</Btn>)}
                            </div>
                        </div>
                    </details>
                );
            })}
        </Section>
    );
}

/* ---------- add furniture ---------- */
function AddSection({ room, setRoom, onSelect }: { room: EditRoom; setRoom: SetRoom; onSelect: (id: string | null) => void }) {
    const [unit, setUnit] = useState("base");
    const [decor, setDecor] = useState("sofa3");
    const add = (cls: "unit" | "decor", type: string) => {
        const it = autoPlace(room, makeItem(cls, type));
        setRoom((r) => ({ ...r, items: [...r.items, it] }));
        onSelect(`item:${it.id}`);
    };
    return (
        <Section title="Add furniture" tone="orange">
            <div className="flex items-end gap-2">
                <div className="min-w-0 flex-1">
                    <Sel label="Unit (modular)" value={unit} onChange={setUnit}>
                        {unitTypeGroups(undefined, KIND_GROUP[room.kind]).map((g) => <optgroup key={g.g} label={g.g}>{g.items.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</optgroup>)}
                    </Sel>
                </div>
                <Btn onClick={() => add("unit", unit)}>+ Add</Btn>
            </div>
            <div className="flex items-end gap-2">
                <div className="min-w-0 flex-1">
                    <Sel label="Loose furniture and decor" value={decor} onChange={setDecor}>
                        {decorGroups().map((g) => <optgroup key={g.g} label={g.g}>{g.items.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</optgroup>)}
                    </Sel>
                </div>
                <Btn onClick={() => add("decor", decor)}>+ Add</Btn>
            </div>
        </Section>
    );
}

// interface ViewerProps {
//     initialRooms: EditRoom[];
//     furnitureWasOff?: boolean; // only used for the "Furniture was turned off at import" text
//     backLabel?: string;
//     onBack: () => void;
// }


interface ViewerProps {
    initialRooms: EditRoom[];
    furnitureWasOff?: boolean;
    backLabel?: string;
    onBack: () => void;
    onSave?: (rooms: StudioRoomPayload[]) => Promise<Studio | null>; // null = failed (the page shows the error)
}

const snapshot = (list: EditRoom[]) => new Map(list.map((r) => [r.id, JSON.stringify(r)]));

/* ---------- the page ---------- */
// export default function StudioViewer({ data, onBack }: { data: ImportResult; onBack: () => void }) {
export default function StudioViewer({ initialRooms, furnitureWasOff, backLabel = "Back", onBack, onSave }: ViewerProps) {

    // const [rooms, setRooms] = useState<EditRoom[]>(() => buildScene(data));
    const [rooms, setRooms] = useState<EditRoom[]>(initialRooms);
    const [openIndex, setOpenIndex] = useState<number | null>(null); // null = whole floor
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [view, setView] = useState<"3d" | "top">("3d");
    const [unit, setUnit] = useState<"ft" | "mm">("ft");
    const [openWalls, setOpenWalls] = useState<Set<Wall>>(new Set());
    const dragRef = useRef<{ id: string; grab: number | null } | null>(null);

    const [panorama, setPanorama] = useState(false);
    const [saving, setSaving] = useState(false);
    const baseline = useRef(snapshot(initialRooms)); // what the server has, per room

    const dirty = useMemo(
        () => rooms.length !== baseline.current.size || rooms.some((r) => baseline.current.get(r.id) !== JSON.stringify(r)),
        [rooms],
    );

    const save = async () => {
        if (!onSave || saving || !dirty) return;
        setSaving(true);
        try {
            const payload = editRoomsToPayload(rooms, (r) => baseline.current.get(r.id) !== JSON.stringify(r));
            const saved = await onSave(payload);
            if (!saved) return;
            // take the server's ids back (new walls, items and openings get real _ids on save)
            const fresh = studioToEditRooms(saved);
            baseline.current = snapshot(fresh);
            setRooms(fresh);
        } finally {
            setSaving(false);
        }
    };

    const back = () => {
        if (dirty && !window.confirm("You have unsaved changes. Leave without saving?")) return;
        onBack();
    };

    useEffect(() => {
        if (!dirty) return;
        const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); };
        window.addEventListener("beforeunload", warn);
        return () => window.removeEventListener("beforeunload", warn);
    }, [dirty]);


    const room = openIndex === null ? null : rooms[openIndex];
    const size = (mm: number) => formatLength(mm, unit);
    const setRoom: SetRoom = (fn) => {
        if (openIndex === null) return;
        setRooms((list) => list.map((r, i) => (i === openIndex ? fn(r) : r)));
    };

    const select = (id: string | null) => {
        setSelectedId(id);
        const wall = id?.startsWith("wall:") ? (id.slice(5) as Wall) : id?.startsWith("opening:") ? room?.openings.find((o) => `opening:${o.id}` === id)?.wall : undefined;
        if (wall) setOpenWalls((s) => new Set(s).add(wall));
    };
    // const openRoom = (i: number | null) => { setOpenIndex(i); setSelectedId(null); };
    const openRoom = (i: number | null) => { setOpenIndex(i); setSelectedId(null); setPanorama(false); };

    /* dragging a selected item across the floor */
    const onDragStart = (id: string, px: number, pz: number) => {
        const it = room?.items.find((x) => x.id === id);
        if (!it) return;
        // dragRef.current = { id, grab: it.wall === "F" ? null : alongOf(it.wall, px, pz) - it.offsetAlongWall };
        dragRef.current = { id, grab: it.wall === "F" ? null : alongOf(it.wall, px, pz) - it.offsetAlongWall };
    };
    const onDragMove = (px: number, pz: number) => {
        const d = dragRef.current;
        if (!d) return;
        setRoom((r) => {
            const it = r.items.find((x) => x.id === d.id);
            if (!it) return r;
            const t = dropTarget(r, it, px, pz, d.grab);
            if (!t) return r;
            const next = applyDrop(it, t);
            return clash(r, next) ? r : { ...r, items: r.items.map((x) => (x.id === it.id ? next : x)) }; // no landing on another piece
        });
    };

    const selItem = room && selectedId?.startsWith("item:") ? room.items.find((x) => `item:${x.id}` === selectedId) : undefined;
    const totalSqFt = Math.round(rooms.reduce((n, r) => n + (r.width * r.depth) / 1e6, 0) * 10.764);

    return (
        <div className="fixed inset-0 z-50 flex flex-col bg-white">
            <div className="flex items-center justify-between gap-3 border-b border-gray-200 px-4 py-2">
                <button type="button"
                    // onClick={onBack}
                    onClick={back}
                    className="inline-flex items-center gap-2 rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50">
                    <FiArrowLeft /> {backLabel}
                </button>
                <div className="flex items-center gap-3">
                    <div className="flex items-center gap-3">
                        <Segmented value={view} onChange={setView} options={[{ value: "3d", label: "3D" }, { value: "top", label: "Top view" }]} />
                        <Segmented value={unit} onChange={setUnit} options={[{ value: "ft", label: "ft-in" }, { value: "mm", label: "mm" }]} />
                    </div>
                    <button
                        type="button"
                        disabled={openIndex === null}
                        onClick={() => setPanorama((v) => !v)}
                        className={`inline-flex items-center rounded-lg border px-3 py-1.5 text-sm font-medium disabled:opacity-40 ${panorama ? "border-blue-600 bg-blue-600 text-white" : "border-gray-300 text-gray-700 hover:bg-gray-50"
                            }`}
                    >
                        360° view
                    </button>

                    {onSave && (
                        <button
                            type="button"
                            disabled={!dirty || saving}
                            onClick={save}
                            className="inline-flex items-center rounded-lg bg-orange-500 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-40"
                        >
                            {saving ? "Saving..." : dirty ? "Save changes" : "Saved"}
                        </button>
                    )}
                </div>

            </div>

            <div className="flex gap-2 overflow-x-auto border-b border-gray-200 px-4 py-2">
                <Chip active={openIndex === null} onClick={() => openRoom(null)}>Whole floor</Chip>
                {rooms.map((r, i) => <Chip key={r.id} active={openIndex === i} onClick={() => openRoom(i)}>{r.name}</Chip>)}
            </div>

            <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[minmax(0,1fr)_380px]">
                <div className="relative min-h-0 bg-gray-100">
                    <StudioScene3D
                        panorama={panorama}
                        rooms={rooms} openIndex={openIndex} view={view} selectedId={selectedId}
                        onSelect={select} onOpenRoom={openRoom}
                        onDragStart={onDragStart} onDragMove={onDragMove} onDragEnd={() => { dragRef.current = null; }}
                    />
                    <p className="pointer-events-none absolute bottom-3 left-3 rounded bg-white/85 px-2 py-1 text-xs text-gray-600">
                        {room ? "Drag furniture to move it · drag empty space to rotate · scroll to zoom" : "Click a room to open it"}
                    </p>
                </div>

                <div className="min-h-0 space-y-3 overflow-y-auto border-l border-gray-200 bg-slate-100 p-3">
                    {!room ? (
                        <>
                            <div className="rounded-lg bg-blue-50 p-3 text-sm">

                                <p className="font-medium text-gray-900">{rooms.length} rooms</p>
                                <p className="mt-1 text-gray-600">About {totalSqFt} sq ft in total</p>
                                <p className="mt-1 text-xs text-gray-500">Resizing a room moves its walls in the room view. On the whole floor, a bigger room can overlap its neighbour.</p>
                            </div>
                            {rooms.map((r, i) => (
                                <button key={r.id} type="button" onClick={() => openRoom(i)} className="flex w-full items-center justify-between rounded-lg border border-blue-200 bg-white px-3 py-2 text-left text-sm hover:border-blue-400">
                                    <span className="min-w-0">
                                        <span className="block truncate font-medium text-gray-900">{r.name}</span>
                                        <span className="block text-xs text-gray-500">{humanize(r.kind)} · {size(r.width)} × {size(r.depth)}</span>
                                    </span>
                                </button>
                            ))}
                        </>
                    ) : (
                        <>
                            {selItem && <ItemEditor room={room} it={selItem} setRoom={setRoom} onSelect={select} />}
                            <RoomSection room={room} setRoom={setRoom} />
                            <MaterialsSection room={room} setRoom={setRoom} />
                            <FloorSection room={room} setRoom={setRoom} />
                            <WallsSection room={room} setRoom={setRoom} openWalls={openWalls} setOpenWalls={setOpenWalls} selectedId={selectedId} onSelect={select} />
                            <Section title={`Furniture in this room (${room.items.length})`} tone="blue">
                                <div className="flex flex-wrap gap-1.5">
                                    {/* {room.items.length === 0 && <p className="text-sm text-gray-400">{data.addFurniture ? "Nothing here yet" : "Furniture was turned off at import. Add some below."}</p>} */}
                                    {room.items.length === 0 && <p className="text-sm text-gray-400">{furnitureWasOff ? "Furniture was turned off at import. Add some below." : "Nothing here yet"}</p>}
                                    {room.items.map((it) => (
                                        <Chip key={it.id} active={selectedId === `item:${it.id}`} onClick={() => select(`item:${it.id}`)}>
                                            {/* {it.category === "unit" ? TYPES[it.type].n.replace(/ \(.*\)| with storage| unit$/g, "") : DEC[it.type].n} <span className="opacity-70">{it.width}</span> */}
                                            {it.category === "unit" ? TYPES[it.type].name.replace(/ \(.*\)| with storage| unit$/g, "") : DEC[it.type].name} <span className="opacity-70">{it.width}</span>
                                        </Chip>
                                    ))}
                                </div>
                            </Section>
                            <AddSection room={room} setRoom={setRoom} onSelect={select} />
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}