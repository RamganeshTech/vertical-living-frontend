import { FURNITURE_CATALOG } from "../../catalog/furnitureCatalog";
import type { EditorRoom } from "../../editor/editorModel";
import type { LengthDisplayUnit } from "../../planReader/lengthParsing";
import { formatLength } from "../../planReader/lengthParsing";
import { DrawingSheet, Dimension, INK } from "./Drawings";
import { useState } from "react";
// import { buildModularSheet, DEFAULT_SHEET_OPTIONS } from "./modular2DEngine";
import { buildModularSheet, computeUnitGeometry, DEFAULT_SHEET_OPTIONS } from "./modular2DEngine";
import { COMPANY_DETAILS } from "../../../../../constants/constants";
import type { StudioDocument } from "../../types/studioApi.types";
import type { ClientDetails } from "../../types/studio.types";

const FONT = "system-ui, -apple-system, Segoe UI, Roboto, sans-serif";
const BOARD = 18;

type FurnitureItem = EditorRoom["furniture"][number];

const dimensionText = (length: number, displayUnit: LengthDisplayUnit) =>
    displayUnit === "millimetre" ? `${Math.round(length)}` : `${formatLength(length, displayUnit)} (${Math.round(length)})`;

type Compartment = { y0: number; h: number; kind: "drawer" | "hang" | "shelf" };

/** Single bay, stacked bottom-up: drawers, then hanging rod, then shelves fill the rest. */
function buildStack(unit: FurnitureItem): Compartment[] {
    const H = unit.height;
    const shelfCount = unit.shelfCount ?? 0;
    const drawerCount = unit.drawerCount ?? 0;
    const hasRod = !!unit.hasHangingRod;
    const comps: Compartment[] = [];
    let y = BOARD;
    for (let k = 0; k < drawerCount; k++) {
        comps.push({ y0: y, h: 200, kind: "drawer" });
        y += 200 + BOARD;
    }
    if (hasRod) {
        const left = H - BOARD - y;
        const hang = Math.min(1400, Math.max(600, shelfCount > 0 ? left * 0.6 : left));
        comps.push({ y0: y, h: hang, kind: "hang" });
        y += hang + BOARD;
    }
    const left = H - BOARD - y;
    if (left > 0) {
        if (shelfCount > 0) {
            const each = left / shelfCount;
            for (let k = 0; k < shelfCount; k++) {
                comps.push({ y0: y, h: each, kind: "shelf" });
                y += each + BOARD;
            }
        } else {
            comps.push({ y0: y, h: left, kind: "shelf" });
        }
    }
    return comps;
}

export const ModularUnitDrawing = ({ room, unit, displayUnit }: { room: EditorRoom; unit: FurnitureItem; displayUnit: LengthDisplayUnit }) => {
    const entry = FURNITURE_CATALOG[unit.furnitureType];
    const { width: W, height: H } = unit;
    const fontSize = Math.max(70, Math.max(W, H) / 32);
    const margin = fontSize * 5;
    const comps = buildStack(unit);
    const toY = (y: number) => H - y;

    return (
        <DrawingSheet
            title={`${unit.code}: ${entry?.displayName ?? unit.furnitureType}`}
            subtitle={`${room.name} · ${Math.round(W)} × ${Math.round(unit.depth)} × ${Math.round(H)} mm · ${unit.shutterType ?? "standard"} shutters`}
            viewBox={`${-margin} ${-margin} ${W + 2 * margin} ${H + 2 * margin}`}
            ariaLabel={`Modular unit drawing of ${unit.code}`}
        >
            <rect x={0} y={0} width={W} height={H} fill="none" stroke={INK} strokeWidth={fontSize * 0.25} />
            <rect x={0} y={toY(BOARD)} width={W} height={BOARD} fill="#EEF2F8" stroke={INK} strokeWidth={fontSize * 0.06} />
            {comps.map((c, i) => (
                <g key={i}>
                    <rect x={0} y={toY(c.y0 + c.h + BOARD)} width={W} height={BOARD} fill="#EEF2F8" stroke={INK} strokeWidth={fontSize * 0.06} />
                    {c.kind === "drawer" && (
                        <>
                            <rect x={fontSize * 0.3} y={toY(c.y0 + c.h) + fontSize * 0.3} width={W - fontSize * 0.6} height={c.h - fontSize * 0.6} fill="#FAFBFD" stroke={INK} strokeWidth={fontSize * 0.08} />
                            <line x1={W * 0.35} y1={toY(c.y0 + c.h * 0.7)} x2={W * 0.65} y2={toY(c.y0 + c.h * 0.7)} stroke={INK} strokeWidth={fontSize * 0.1} />
                        </>
                    )}
                    {c.kind === "hang" && (
                        <>
                            <line x1={fontSize * 0.6} y1={toY(c.y0 + c.h - 60)} x2={W - fontSize * 0.6} y2={toY(c.y0 + c.h - 60)} stroke={INK} strokeWidth={fontSize * 0.1} />
                            <text x={W / 2} y={toY(c.y0 + c.h - 60) - fontSize * 0.6} textAnchor="middle" fontSize={fontSize * 0.6} fontFamily={FONT} fill="#55627C">HANGING ROD</text>
                        </>
                    )}
                    <Dimension x1={W * 0.84} y1={toY(c.y0)} x2={W * 0.84} y2={toY(c.y0 + c.h)} offset={0} label={dimensionText(c.h, displayUnit)} fontSize={fontSize * 0.75} />
                </g>
            ))}
            <Dimension x1={0} y1={H} x2={W} y2={H} offset={fontSize * 2.6} label={dimensionText(W, displayUnit)} fontSize={fontSize} />
            <Dimension x1={0} y1={0} x2={0} y2={H} offset={-fontSize * 2.6} label={dimensionText(H, displayUnit)} fontSize={fontSize} />
        </DrawingSheet>
    );
};


const Stat = ({ label, value }: { label: string; value: string | number }) => (
    <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
        {label} <b className="text-indigo-700">{value}</b>
    </span>
);

// export const Modular2DPanel = ({ rooms, displayUnit }: { rooms: EditorRoom[]; displayUnit: LengthDisplayUnit }) => {
// export const Modular2DPanel = ({ rooms, displayUnit, studio, company, crmClient }: { rooms: EditorRoom[]; displayUnit: LengthDisplayUnit; studio: StudioDocument; company: { companyName?: string } | undefined; crmClient: { name?: string } | undefined }) => {
export const Modular2DPanel = ({ rooms, displayUnit, studio, company, crmClient }: { rooms: EditorRoom[]; displayUnit: LengthDisplayUnit; studio: StudioDocument; company: { companyName?: string } | undefined; crmClient: Partial<ClientDetails> | null | undefined }) => {
    const allUnits = rooms.flatMap((room) => room.furniture.map((unit) => ({ room, unit })));
    const [selectedKey, setSelectedKey] = useState<string | null>(allUnits[0]?.unit.clientKey ?? null);
    const selected = allUnits.find((x) => x.unit.clientKey === selectedKey) ?? allUnits[0];

    // if (!selected) return <p className="p-6 text-center text-sm text-text-muted">No modular units in this design yet.</p>;
    if (!selected) return <p className="p-6 text-center text-sm text-text-muted">No modular units in this design yet.</p>;

    const geometry = computeUnitGeometry(selected.unit, DEFAULT_SHEET_OPTIONS);

    return (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-[260px_minmax(0,1fr)]">
            <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm lg:max-h-[calc(100vh-230px)] lg:overflow-y-auto">
                <h3 className="mb-2 text-xs font-black uppercase tracking-wide text-indigo-900">Units from 3D design</h3>
                {rooms.map((room) => (
                    <div key={room.clientKey}>
                        <p className="mb-1 mt-2 text-[11px] font-bold uppercase tracking-wide text-slate-500">{room.name}</p>
                        {room.furniture.map((unit) => (
                            <button
                                key={unit.clientKey}
                                type="button"
                                onClick={() => setSelectedKey(unit.clientKey)}
                                className={`mb-1 flex w-full items-center gap-2 rounded-xl border px-2 py-1.5 text-left ${unit.clientKey === selectedKey ? "border-indigo-400 bg-gradient-to-r from-indigo-50 to-fuchsia-50" : "border-transparent bg-slate-50 hover:border-indigo-200"
                                    }`}
                            >
                                <span className="rounded-lg bg-gradient-to-br from-teal-500 to-indigo-600 px-2 py-0.5 font-mono text-[11px] font-black text-white">{unit.code}</span>
                                <span className="flex-1 text-xs font-bold leading-tight text-slate-900">
                                    {FURNITURE_CATALOG[unit.furnitureType]?.displayName ?? unit.furnitureType}
                                    <span className="block font-mono text-[11px] font-medium text-slate-500">{Math.round(unit.width)} × {Math.round(unit.height)} × {Math.round(unit.depth)}</span>
                                </span>
                            </button>
                        ))}
                    </div>
                ))}
            </div>

            <div className="min-w-0">
                <div className="mb-2 flex flex-wrap gap-2">
                    <Stat label="W" value={Math.round(selected.unit.width)} />
                    <Stat label="H" value={Math.round(selected.unit.height)} />
                    <Stat label="D" value={Math.round(selected.unit.depth)} />
                    <Stat label="Plinth" value={Math.round(selected.unit.heightFromFloor)} />
                    <Stat label="Shutters" value={selected.unit.shutterType ?? "standard"} />
                    <Stat label="Shelves" value={selected.unit.shelfCount ?? 0} />
                    <Stat label="Drawers" value={selected.unit.drawerCount ?? 0} />
                    <Stat label="Rod" value={selected.unit.hasHangingRod ? "yes" : "no"} />
                </div>
                {/* <div className="rounded-2xl p-3" style={{ background: "repeating-linear-gradient(45deg, #e9edf5 0 10px, #f2f4f9 10px 20px)" }}>
          <div className="mx-auto max-w-3xl">
            <ModularUnitDrawing room={selected.room} unit={selected.unit} displayUnit={displayUnit} />
          </div>
        </div> */}

                <div className="rounded-2xl p-3" style={{ background: "repeating-linear-gradient(45deg, #e9edf5 0 10px, #f2f4f9 10px 20px)" }}>
                    <div
                        className="mx-auto max-w-2xl overflow-hidden rounded-md bg-white shadow-lg [&_svg]:block [&_svg]:h-auto [&_svg]:w-full"
                        dangerouslySetInnerHTML={{
                            __html: buildModularSheet(
                                selected.unit, selected.room,
                                { code: studio.quoteNo, name: studio.quoteName, client: crmClient?.name ?? "", company: company?.companyName ?? COMPANY_DETAILS.COMPANY_NAME, room: selected.room.name, unitCode: selected.unit.code, rev: "R0", drawn: "", checked: "" },
                                DEFAULT_SHEET_OPTIONS, displayUnit, allUnits.findIndex((x) => x.unit.clientKey === selected.unit.clientKey) + 1, allUnits.length,
                            ),
                        }}
                    />
                </div>


                <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-3">
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                        <h3 className="mb-2 text-xs font-black uppercase tracking-wide text-indigo-900">Inside layout</h3>
                        <div className="inline-flex rounded-lg bg-indigo-50 p-1">
                            <button type="button" className="rounded-md bg-indigo-600 px-3 py-1 text-xs font-bold text-white">Auto</button>
                            <button type="button" disabled className="rounded-md px-3 py-1 text-xs font-bold text-indigo-400">Custom bays</button>
                        </div>
                        <p className="mt-3 text-xs text-text-muted">Auto arranges shelves, drawers and the hanging rod from the counts in the 3D studio. Custom bays (editable per-unit layout) is a follow-up.</p>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                        <h3 className="mb-2 text-xs font-black uppercase tracking-wide text-indigo-900">Dimension check</h3>
                        <table className="w-full text-xs">
                            <thead>
                                <tr className="text-left text-[11px] uppercase text-slate-500">
                                    <th className="py-1">Chain</th><th className="py-1 text-right">Sum</th><th className="py-1 text-right">Overall</th><th></th>
                                </tr>
                            </thead>
                            <tbody>
                                {geometry.chk.map(([label, sum, overall]) => (
                                    <tr key={label} className="border-t border-slate-100">
                                        <td className="py-1">{label}</td>
                                        <td className="py-1 text-right font-mono">{Math.round(sum)}</td>
                                        <td className="py-1 text-right font-mono">{Math.round(overall)}</td>
                                        <td className="py-1 text-right">
                                            <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${Math.abs(sum - overall) < 0.6 ? "bg-green-100 text-green-700" : "bg-rose-100 text-rose-700"}`}>
                                                {Math.abs(sum - overall) < 0.6 ? "ADDS UP" : "MISMATCH"}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        {geometry.errors.length === 0 && geometry.warnings.length === 0 ? (
                            <p className="mt-2 text-xs font-semibold text-green-700">No issues found for this unit.</p>
                        ) : (
                            <ul className="mt-2 space-y-1 text-xs">
                                {geometry.errors.map((w) => <li key={w} className="font-semibold text-rose-600">{w}</li>)}
                                {geometry.warnings.map((w) => <li key={w} className="text-amber-700">{w}</li>)}
                            </ul>
                        )}
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                        <h3 className="mb-2 text-xs font-black uppercase tracking-wide text-indigo-900">Sheet settings</h3>
                        <div className="grid grid-cols-2 gap-2 text-xs">
                            <label className="block"><span className="mb-1 block font-semibold text-slate-600">Paper</span><input disabled defaultValue={DEFAULT_SHEET_OPTIONS.paper} className="w-full rounded-lg border border-slate-300 px-2 py-1" /></label>
                            <label className="block"><span className="mb-1 block font-semibold text-slate-600">Revision</span><input disabled defaultValue="R0" className="w-full rounded-lg border border-slate-300 px-2 py-1" /></label>
                            <label className="block"><span className="mb-1 block font-semibold text-slate-600">Board thickness (mm)</span><input disabled defaultValue={DEFAULT_SHEET_OPTIONS.boardThickness} className="w-full rounded-lg border border-slate-300 px-2 py-1" /></label>
                            <label className="block"><span className="mb-1 block font-semibold text-slate-600">Back panel (mm)</span><input disabled defaultValue={DEFAULT_SHEET_OPTIONS.backPanel} className="w-full rounded-lg border border-slate-300 px-2 py-1" /></label>
                            <label className="block"><span className="mb-1 block font-semibold text-slate-600">Shelf set-back (mm)</span><input disabled defaultValue={DEFAULT_SHEET_OPTIONS.setback} className="w-full rounded-lg border border-slate-300 px-2 py-1" /></label>
                            <label className="flex items-center gap-1.5 pt-5 font-semibold text-slate-600"><input type="checkbox" checked={DEFAULT_SHEET_OPTIONS.depthIncludesShutter} disabled /> Depth includes shutter</label>
                        </div>
                        <p className="mt-2 text-[11px] text-text-muted">Read-only for now.</p>
                    </div>
                </div>

            </div>
        </div>
    );
};