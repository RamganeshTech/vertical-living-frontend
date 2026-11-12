// import { useState } from "react";
// import { useNavigate, useParams } from "react-router-dom";
// import { ArrowLeft, Loader2, Maximize2, Minimize2, RefreshCw } from "lucide-react";
// import { StudioStatusBadge } from "../../components/StudioStatusBadge";
// import { StudioViewport } from "../../components/viewer/StudioViewport";
// import type { EditorRoom } from "../../editor/editorModel";
// import { useViewerLayout } from "../../hooks/useViewerLayout";
// import { formatLength, millimetresToSquareFeet } from "../../planReader/lengthParsing";
// import type { LengthDisplayUnit } from "../../planReader/lengthParsing";
// import type { FurnitureMaterials } from "../../types/studio.types";
// import { formatIndianRupees, ROOM_KIND_LABELS } from "../../utils/studioFormatters";
// import { useStudioVariant, useVariantViewer } from "../hooks/useClientVariantStudio";

// const CATEGORY_TOTALS = [
//   ["furnitureTotal", "Modular furniture"], ["wallsTotal", "Walls"], ["floorTotal", "Floor and skirting"], ["ceilingTotal", "Ceiling"],
//   ["openingsTotal", "Doors and windows"], ["lightingTotal", "Lighting"], ["electricalTotal", "Electrical"], ["decorTotal", "Loose items"],
// ] as const;

// const materialName = (room: EditorRoom, item: EditorRoom["furniture"][number], role: keyof FurnitureMaterials): string => {
//   const override = item.materialOverrides?.[role];
//   const selection = override?.rateConfigurationItemId ? override : room.furnitureMaterials[role];
//   return selection.rateConfigurationItemId ? selection.productName || selection.rateConfigurationItemName : "";
// };

// /** Route "studio/client/single/:id": one saved variation, for looking at only (3D, rooms, chosen materials and totals). Nothing can be changed or saved. */
// export const ClientStudioSinglePage = () => {
//   const { organizationId = "", id: variantId = "" } = useParams<{ organizationId: string; id: string }>();
//   const navigate = useNavigate();
//   const variantQuery = useStudioVariant(organizationId, variantId);
//   const viewer = useVariantViewer(variantQuery.data);
//   const layout = useViewerLayout();
//   const [displayUnit, setDisplayUnit] = useState<LengthDisplayUnit>("feetInches");

//   const goBack = () => navigate("../../main", { relative: "path" });

//   if (variantQuery.isPending) {
//     return (
//       <div className={`${layout.containerClassName} items-center justify-center gap-2 text-text-muted`}>
//         <Loader2 size={20} className="animate-spin" aria-hidden="true" /> Loading the studio…
//       </div>
//     );
//   }

//   if (variantQuery.isError) {
//     return (
//       <div className={`${layout.containerClassName} items-center justify-center gap-3 p-6 text-center`}>
//         <p className="font-semibold text-action-danger">{variantQuery.error.message}</p>
//         <div className="flex gap-2">
//           <button type="button" onClick={() => void variantQuery.refetch()} className="inline-flex items-center gap-2 rounded-lg border border-ash-light bg-white px-3 py-2 text-sm font-semibold text-text-main hover:bg-ash-lighter">
//             <RefreshCw size={16} aria-hidden="true" /> Try again
//           </button>
//           <button type="button" onClick={goBack} className="rounded-lg bg-action-primary px-3 py-2 text-sm font-semibold text-white hover:bg-action-primary-hover">Back</button>
//         </div>
//       </div>
//     );
//   }

//   const variant = variantQuery.data;
//   const rooms = viewer.draft?.rooms ?? [];
//   const room = viewer.focusedRoom;

//   return (
//     <div className={layout.containerClassName}>
//       <header className="flex flex-wrap items-center justify-between gap-3 bg-slate-900 px-4 py-3 text-white">
//         <div className="flex items-center gap-3">
//           <button type="button" onClick={goBack} className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-2 text-sm font-semibold hover:bg-white/20">
//             <ArrowLeft size={16} aria-hidden="true" /> Back
//           </button>
//           <div>
//             <p className="font-mono text-[10px] font-bold tracking-widest text-slate-300">{variant.quoteNo}</p>
//             <h1 className="text-base font-bold">{variant.quoteName}</h1>
//           </div>
//         </div>
//         <div className="flex items-center gap-3">
//           <div className="text-right">
//             <p className="text-[10px] font-bold uppercase tracking-wide text-slate-300">Total incl. GST</p>
//             <p className="text-lg font-bold tabular-nums">{formatIndianRupees(variant.totals.grandTotal)}</p>
//           </div>
//           <button type="button" onClick={layout.toggle} className="rounded-lg bg-white/10 p-2 hover:bg-white/20" aria-label={layout.isExpanded ? "CRM layout" : "Expand"} title={layout.isExpanded ? "CRM layout" : "Expand"}>
//             {layout.isExpanded ? <Minimize2 size={16} aria-hidden="true" /> : <Maximize2 size={16} aria-hidden="true" />}
//           </button>
//         </div>
//       </header>

//       <div className="flex gap-2 overflow-x-auto border-b border-ash-light bg-white px-3 py-2">
//         {[{ key: null as string | null, name: "Whole floor" }, ...rooms.map((entry) => ({ key: entry.clientKey as string | null, name: entry.name }))].map((chip) => (
//           <button
//             key={chip.key ?? "whole-floor"}
//             type="button"
//             onClick={() => viewer.focusRoom(chip.key)}
//             aria-pressed={viewer.focusedRoomKey === chip.key}
//             className={`shrink-0 rounded-full border px-3 py-1.5 text-sm font-semibold ${viewer.focusedRoomKey === chip.key ? "border-slate-900 bg-slate-900 text-white" : "border-ash-light bg-white text-text-main hover:bg-slate-100"}`}
//           >
//             {chip.name}
//           </button>
//         ))}
//       </div>

//       <div className="flex min-h-0 flex-1 flex-col overflow-y-auto lg:flex-row lg:overflow-hidden">
//         <main className="h-[55vh] shrink-0 lg:h-auto lg:min-w-0 lg:flex-1">
//           <StudioViewport editor={viewer} isReadOnly />
//         </main>
//         <aside className="flex flex-col border-t border-ash-light bg-slate-50 lg:w-[380px] lg:shrink-0 lg:border-l lg:border-t-0">
//           <div className="flex items-center justify-between border-b border-ash-light bg-white px-3 py-2">
//             <StudioStatusBadge status={variant.status} />
//             <div className="inline-flex rounded-lg border border-ash-light p-0.5 text-xs font-semibold" role="group" aria-label="Length units">
//               {(["feetInches", "millimetre"] as const).map((unit) => (
//                 <button key={unit} type="button" onClick={() => setDisplayUnit(unit)} aria-pressed={displayUnit === unit} className={`rounded-md px-2 py-0.5 ${displayUnit === unit ? "bg-action-primary text-white" : "text-text-muted"}`}>
//                   {unit === "feetInches" ? "Feet" : "mm"}
//                 </button>
//               ))}
//             </div>
//           </div>
//           <div className="flex flex-col gap-3 p-3 lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
//             {!room ? (
//               <>
//                 <section className="rounded-xl border border-ash-light bg-white p-3 text-sm">
//                   <h2 className="mb-2 text-sm font-bold text-text-strong">Totals</h2>
//                   {[["Subtotal", variant.totals.subtotal], ["Adjustment", variant.totals.adjustmentAmount], ["GST", variant.totals.gstAmount]].map(([label, amount]) => (
//                     <p key={label as string} className="flex justify-between py-0.5 text-text-muted"><span>{label}</span><span className="tabular-nums">{formatIndianRupees(amount as number)}</span></p>
//                   ))}
//                   <p className="mt-1 flex justify-between border-t border-ash-light pt-1 font-bold text-text-strong"><span>Total incl. GST</span><span className="tabular-nums">{formatIndianRupees(variant.totals.grandTotal)}</span></p>
//                 </section>
//                 <section className="rounded-xl border border-ash-light bg-white p-3">
//                   <h2 className="mb-2 text-sm font-bold text-text-strong">Rooms ({rooms.length})</h2>
//                   <ul className="flex flex-col gap-1">
//                     {rooms.map((entry) => (
//                       <li key={entry.clientKey}>
//                         <button type="button" onClick={() => viewer.focusRoom(entry.clientKey)} className="flex w-full items-center justify-between gap-2 rounded-lg border border-ash-light px-2.5 py-2 text-left text-sm hover:border-blue-400 hover:bg-blue-50">
//                           <span className="min-w-0"><span className="block truncate font-semibold text-text-strong">{entry.name}</span><span className="block text-[11px] text-text-muted">{ROOM_KIND_LABELS[entry.roomKind]}</span></span>
//                           <span className="shrink-0 text-right text-xs tabular-nums text-text-muted">{formatLength(entry.width, displayUnit)} × {formatLength(entry.depth, displayUnit)}<span className="block">{formatIndianRupees(entry.pricing.subtotal)}</span></span>
//                         </button>
//                       </li>
//                     ))}
//                   </ul>
//                 </section>
//               </>
//             ) : (
//               <>
//                 <section className="rounded-xl border border-ash-light bg-white p-3 text-sm">
//                   <h2 className="text-base font-bold text-text-strong">{room.name}</h2>
//                   <p className="text-xs text-text-muted">{ROOM_KIND_LABELS[room.roomKind]} · {formatLength(room.width, displayUnit)} × {formatLength(room.depth, displayUnit)} · {millimetresToSquareFeet(room.width, room.depth)} sqft · height {formatLength(room.wallHeight, displayUnit)}</p>
//                 </section>
//                 <section className="rounded-xl border border-ash-light bg-white p-3 text-sm">
//                   <h3 className="mb-2 text-sm font-bold text-text-strong">Room cost</h3>
//                   {CATEGORY_TOTALS.filter(([key]) => room.pricing[key] > 0).map(([key, label]) => (
//                     <p key={key} className="flex justify-between py-0.5 text-text-muted"><span>{label}</span><span className="tabular-nums">{formatIndianRupees(room.pricing[key])}</span></p>
//                   ))}
//                   <p className="mt-1 flex justify-between border-t border-ash-light pt-1 font-bold text-text-strong"><span>Room subtotal</span><span className="tabular-nums">{formatIndianRupees(room.pricing.subtotal)}</span></p>
//                 </section>
//                 {room.furniture.length > 0 && (
//                   <section className="rounded-xl border border-ash-light bg-white p-3 text-sm">
//                     <h3 className="mb-2 text-sm font-bold text-text-strong">Furniture</h3>
//                     <ul className="flex flex-col gap-2">
//                       {room.furniture.map((item) => (
//                         <li key={item.clientKey} className="flex items-start justify-between gap-2">
//                           <span className="min-w-0">
//                             <span className="block font-semibold text-text-strong">{item.code} {item.furnitureType}</span>
//                             <span className="block text-xs text-text-muted">
//                               {formatLength(item.width, displayUnit)} × {formatLength(item.height, displayUnit)} × {formatLength(item.depth, displayUnit)}
//                               {" · "}{[materialName(room, item, "carcassBoard"), materialName(room, item, "shutterFinish")].filter(Boolean).join(" · ") || "Materials not chosen"}
//                             </span>
//                           </span>
//                           <span className="shrink-0 font-semibold tabular-nums text-text-strong">{formatIndianRupees(item.totalPrice)}</span>
//                         </li>
//                       ))}
//                     </ul>
//                   </section>
//                 )}
//               </>
//             )}
//           </div>
//         </aside>
//       </div>
//     </div>
//   );
// };

// export default ClientStudioSinglePage;




//  SECOND VERSION

import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Loader2, Maximize2, Minimize2, RefreshCw, Share2 } from "lucide-react";
import { useViewerLayout } from "../../hooks/useViewerLayout";
import { ClientShareDialog } from "../components/ClientShareDialog";
import { ClientStudioView } from "../components/ClientStudioView";
import { useStudioVariant } from "../hooks/useClientVariantStudio";

/** Route "studio/client/single/:id": one saved variation, for looking at only. Nothing can be changed or saved. */
export const ClientStudioSinglePage = () => {
  const { organizationId = "", id: variantId = "" } = useParams<{ organizationId: string; id: string }>();
  const navigate = useNavigate();
  const variantQuery = useStudioVariant(organizationId, variantId);
  const layout = useViewerLayout();
  const [isShareOpen, setIsShareOpen] = useState(false);

  const goBack = () => navigate("../../main", { relative: "path" });

  if (variantQuery.isPending) {
    return (
      <div className={`${layout.containerClassName} items-center justify-center gap-2 text-text-muted`}>
        <Loader2 size={20} className="animate-spin" aria-hidden="true" /> Loading the studio…
      </div>
    );
  }

  if (variantQuery.isError) {
    return (
      <div className={`${layout.containerClassName} items-center justify-center gap-3 p-6 text-center`}>
        <p className="font-semibold text-action-danger">{variantQuery.error.message}</p>
        <div className="flex gap-2">
          <button type="button" onClick={() => void variantQuery.refetch()} className="inline-flex items-center gap-2 rounded-lg border border-ash-light bg-white px-3 py-2 text-sm font-semibold text-text-main hover:bg-ash-lighter">
            <RefreshCw size={16} aria-hidden="true" /> Try again
          </button>
          <button type="button" onClick={goBack} className="rounded-lg bg-action-primary px-3 py-2 text-sm font-semibold text-white hover:bg-action-primary-hover">Back</button>
        </div>
      </div>
    );
  }

  const variant = variantQuery.data;

  return (
    <>
      <ClientStudioView
        variant={variant}
        showsPrices
        containerClassName={layout.containerClassName}
        onBack={goBack}
        actions={
          <>
            <button type="button" onClick={() => setIsShareOpen(true)} className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-2 text-sm font-semibold hover:bg-white/20">
              <Share2 size={16} aria-hidden="true" /> Share
            </button>
            <button type="button" onClick={layout.toggle} className="rounded-lg bg-white/10 p-2 hover:bg-white/20" aria-label={layout.isExpanded ? "CRM layout" : "Expand"} title={layout.isExpanded ? "CRM layout" : "Expand"}>
              {layout.isExpanded ? <Minimize2 size={16} aria-hidden="true" /> : <Maximize2 size={16} aria-hidden="true" />}
            </button>
          </>
        }
      />
      {isShareOpen && <ClientShareDialog organizationId={organizationId} variant={variant} onClose={() => setIsShareOpen(false)} />}
    </>
  );
};

export default ClientStudioSinglePage;