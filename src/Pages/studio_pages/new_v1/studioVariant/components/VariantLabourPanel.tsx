// import { useEffect, useMemo } from "react";
// import { useGetLabourRateConfigCategories, useGetSingleLabourSqftCost } from "../../../../../apiList/Quote Api/RateConfig Api/labourRateconfigApi";
// import type { EditorRoom } from "../../editor/editorModel";
// import { formatIndianRupees } from "../../utils/studioFormatters";
// import { roundCurrency } from "../../pricing/studioPricing";
// import { furnitureLabourArea, SURFACE_BILLED_BUILDS } from "../../formula/labourFormula";
// import { FURNITURE_CATALOG } from "../../catalog/furnitureCatalog";

// // const SQ_MM_PER_SQ_FT = 92903.04;
// const field = "w-full rounded-lg border border-gray-300 bg-white p-2.5 text-sm outline-none focus:ring-2 focus:ring-action-primary";
// type Category = { _id: string; categoryName?: string; name?: string };

// // const LabourRow = ({ organizationId, row, categories, onChange, onRemove }: {
// //   organizationId: string; row: StudioLabourCosts; categories: Category[];
// //   onChange: (patch: Partial<StudioLabourCosts>) => void; onRemove: () => void;
// // }) => {
// //   const { data: rate, isFetching } = useGetSingleLabourSqftCost({ organizationId, categoryId: row.categoryId ?? "" });
// //   useEffect(() => {
// //     const value = Number(rate);
// //     if (row.categoryId && Number.isFinite(value) && value !== row.ratePerSquareFoot) onChange({ ratePerSquareFoot: value });
// //   }, [rate]);

// //   return (
// //     <div className="flex flex-col gap-2 rounded-xl border border-ash-light bg-white p-3">
// //       <select className={field} value={row.categoryId ?? ""}
// //         onChange={(e) => {
// //           const picked = categories.find((c) => c._id === e.target.value);
// //           onChange({ categoryId: picked?._id ?? null, categoryName: picked ? picked.categoryName ?? picked.name ?? "" : null, ratePerSquareFoot: 0 });
// //         }}>
// //         <option value="">Choose labour category</option>
// //         {categories.map((c) => <option key={c._id} value={c._id}>{c.categoryName ?? c.name}</option>)}
// //       </select>
// //       <div className="flex items-center justify-between text-xs text-text-muted">
// //         <span>{!row.categoryId ? "No category chosen" : isFetching ? "Loading rate…" : `${formatIndianRupees(row.ratePerSquareFoot)} per sq ft`}</span>
// //         <button type="button" onClick={onRemove} className="font-semibold text-action-danger hover:underline">Remove</button>
// //       </div>
// //     </div>
// //   );
// // };


// // export const VariantLabourPanel = ({ organizationId, rooms, labour, onChange, labourRooms }: {




// //   organizationId: string; rooms: EditorRoom[]; labour: StudioLabourCosts[]; onChange: (rows: StudioLabourCosts[]) => void; labourRooms: LabourRoomLine[];
// // }) => {
// //   const { data: categories = [] } = useGetLabourRateConfigCategories(organizationId);
// //   const area = rooms.reduce((sum, r) => sum + (r.width * r.depth) / SQ_MM_PER_SQ_FT, 0);
// //   const total = labour.reduce((sum, r) => sum + r.ratePerSquareFoot * area, 0);
// //   const patch = (index: number, p: Partial<StudioLabourCosts>) => onChange(labour.map((r, i) => (i === index ? { ...r, ...p } : r)));
// //   return (
// //     <div className="flex flex-col gap-3">
// //       <p className="text-xs text-text-muted">Total floor area of all rooms: <b>{area.toFixed(1)} sq ft</b> (walls not included)</p>
// //       {labour.map((row, i) => (
// //         <LabourRow key={row._id ?? i} organizationId={organizationId} row={row} categories={categories as Category[]}
// //           onChange={(p) => patch(i, p)} onRemove={() => onChange(labour.filter((_, j) => j !== i))} />
// //       ))}
// //       <button type="button" onClick={() => onChange([...labour, { categoryId: null, categoryName: null, ratePerSquareFoot: 0, totalSquareFeet: 0, totalCost: 0 }])}
// //         className="rounded-lg border border-ash-light bg-white px-3 py-2 text-sm font-semibold hover:bg-ash-lighter">+ Add labour</button>
// //       {labour.length > 0 && (
// //         <div className="rounded-xl border border-ash-light bg-white p-3">
// //           <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-text-muted">Room-wise labour</p>
// //           <ul className="space-y-1">
// //             {labourRooms.map((line) => (
// //               <li key={line.roomKey} className="flex justify-between gap-2 text-xs text-text-main">
// //                 <span>{line.roomName} · {line.squareFeet.toFixed(1)} sq ft</span>
// //                 <span className="tabular-nums font-semibold">{formatIndianRupees(line.amount)}</span>
// //               </li>
// //             ))}
// //           </ul>
// //         </div>
// //       )}
// //       <p className="flex justify-between text-sm font-bold"><span>Labour total</span><span>{formatIndianRupees(total)}</span></p>
// //     </div>
// //   );
// // };


// // const toFeetInches = (mm: number): string => {
// //   const totalInches = mm / 25.4;
// //   const feet = Math.floor(totalInches / 12);
// //   const inches = Math.round(totalInches % 12);
// //   return `${feet}'${inches}"`;
// // };

// export const VariantLabourPanel = ({ organizationId, rooms, onSetCarpenterRate }: {
//   organizationId: string;
//   rooms: EditorRoom[];
//   onSetCarpenterRate: (categoryId: string | null, categoryName: string | null, ratePerSquareFoot: number) => void;
// }) => {
//   const { data: categories = [] } = useGetLabourRateConfigCategories(organizationId);

//   // The same category/rate applies to every furniture item, so read the current choice off the first item that has one.
//   const current = useMemo(() => {
//     for (const room of rooms) {
//       for (const item of room.furniture) {
//         if (item.labourCategoryId) return { categoryId: item.labourCategoryId, categoryName: item.labourCategoryName, ratePerSquareFoot: item.labourRatePerSquareFoot };
//       }
//     }
//     return { categoryId: null as string | null, categoryName: null as string | null, ratePerSquareFoot: 0 };
//   }, [rooms]);

//   const { data: rate, isFetching } = useGetSingleLabourSqftCost({ organizationId, categoryId: current.categoryId ?? "" });

//   useEffect(() => {
//     const value = Number(rate);
//     if (current.categoryId && Number.isFinite(value) && value !== current.ratePerSquareFoot) {
//       onSetCarpenterRate(current.categoryId, current.categoryName, value);
//     }
//   }, [rate]);

//   const roomLines = useMemo(() => rooms.map((room) => ({
//     roomKey: room.clientKey,
//     roomName: room.name,
//     items: room.furniture,
//     total: roundCurrency(room.furniture.reduce((sum, item) => sum + item.labourCost, 0)),
//   })), [rooms]);

//   const grandTotal = roomLines.reduce((sum, row) => sum + row.total, 0);

//   return (
//     <div className="flex flex-col gap-3">
//       <select className={field} value={current.categoryId ?? ""}
//         onChange={(e) => {
//           const picked = categories.find((c: Category) => c._id === e.target.value);
//           onSetCarpenterRate(picked?._id ?? null, picked ? picked.categoryName ?? picked.name ?? "" : null, 0);
//         }}>
//         <option value="">Choose labour category</option>
//         {categories.map((c: Category) => <option key={c._id} value={c._id}>{c.categoryName ?? c.name}</option>)}
//       </select>
//       <p className="text-xs text-text-muted">{!current.categoryId ? "No category chosen" : isFetching ? "Loading rate…" : `${formatIndianRupees(current.ratePerSquareFoot)} per sq ft`}</p>
//       <p className="flex items-start gap-1.5 text-xs text-text-muted">
//         <i className="fa-solid fa-circle-info mt-0.5 shrink-0" aria-hidden="true" />
//         <span>Labour is currently costed on a <strong> per sq ft </strong> basis using the information available to us. This closely approximates a manual calculation and will be refined further as more data becomes available.</span>
//       </p>

//       {roomLines.map((room) => (
//         <details key={room.roomKey} className="rounded-xl border border-ash-light bg-white p-3">
//           <summary className="flex cursor-pointer justify-between text-sm font-semibold">
//             <span>{room.roomName}</span>
//             <span>{formatIndianRupees(room.total)}</span>
//           </summary>
//           <ul className="mt-2 space-y-1">
//             {/* {room.items.map((item) => (
//               <li key={item.clientKey} className="flex justify-between text-xs text-text-main">
//                 <span>{item.code || "Unit"} · {item.furnitureType}</span>
//                 <span className="tabular-nums font-semibold">{formatIndianRupees(item.labourCost)}</span>
//               </li>
//             ))} */}


//             {room.items.map((item) => {
//               const area = furnitureLabourArea(item.furnitureType, item.width, item.height, item.depth);
//               const usesDepth = SURFACE_BILLED_BUILDS.has(FURNITURE_CATALOG[item.furnitureType]?.build ?? "");
//               return (
//                 <li key={item.clientKey} className="flex justify-between text-xs text-text-main">
//                   <span>
//                     {item.code || "Unit"} · {item.furnitureType}
//                     {/* <span className="block text-[10px] text-text-muted">
//                       {item.width}×{usesDepth ? item.depth : item.height} mm · {area.toFixed(2)} sqft
//                     </span> */}
//                     {/* <span className="block text-[10px] text-text-muted">
//                       {item.width}×{usesDepth ? item.depth : item.height} mm
//                                             {" "}({(item.width / 304.8).toFixed(2)}×{((usesDepth ? item.depth : item.height) / 304.8).toFixed(2)} ft)
//                       {" "}· {area.toFixed(2)} sqft
//                     </span> */}

//                     {/* <span className="block text-[10px] text-text-muted">
//                       {toFeetInches(item.width)}×{toFeetInches(usesDepth ? item.depth : item.height)} · {area.toFixed(2)} sqft
//                     </span> */}

//                     <span className="block text-[10px] text-text-muted">
//                       {item.width}×{usesDepth ? item.depth : item.height} mm
//                       {" "}({(item.width / 304.8).toFixed(3)}×{((usesDepth ? item.depth : item.height) / 304.8).toFixed(3)} ft)
//                       {" "}· {area.toFixed(2)} sqft
//                     </span>

//                   </span>
//                   <span className="tabular-nums font-semibold">{formatIndianRupees(item.labourCost)}</span>
//                 </li>
//               );
//             })}
//           </ul>
//         </details>
//       ))}

//       <p className="flex justify-between text-sm font-bold"><span>Labour total</span><span>{formatIndianRupees(grandTotal)}</span></p>


//     </div>
//   );
// };