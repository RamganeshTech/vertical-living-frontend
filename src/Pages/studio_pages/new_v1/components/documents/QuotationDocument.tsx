



// //  md sir version

// //////////////////CHANGES STARTED //////////////////////////
// // (now used in pricing/clientQuotation.ts)
// // import { FURNITURE_CATALOG } from "../../catalog/furnitureCatalog";
// // import { isShutterFinishKind, SHUTTER_FINISHES } from "../../catalog/furnitureFinishCatalog";
// /////////////////////////CHGNES ENDED/////////////////////////
// import { PRICE_UNIT_LABELS } from "../../catalog/rateCatalog";
// import type { EditorRoom } from "../../editor/editorModel";
// import type { StudioCompanyDetails } from "../../integration/companyDetails";
// //////////////////CHANGES STARTED //////////////////////////
// // import type { QuoteLine, StudioQuote } from "../../pricing/studioPricing";
// import type { StudioQuote } from "../../pricing/studioPricing";
// /////////////////////////CHGNES ENDED/////////////////////////
// import type { StudioDocument } from "../../types/studioApi.types";
// //////////////////CHANGES STARTED //////////////////////////
// // import type { ClientDetails, PriceUnit } from "../../types/studio.types";
// import type { ClientDetails } from "../../types/studio.types";
// /////////////////////////CHGNES ENDED/////////////////////////
// import { rupeesInWords } from "../../utils/rupeesInWords";
// import { formatIndianRupees, formatShortDate } from "../../utils/studioFormatters";
// //////////////////CHANGES STARTED //////////////////////////
// import { useState } from "react";
// import type { LabourPlan } from "../../labourEngine/labourEngineTypes";
// import { buildClientQuotation } from "../../pricing/clientQuotation";
// import type { ClientQuotationRow } from "../../pricing/clientQuotation";

// /** The breakdown under a row: material, fabrication and labour, each with what is added on it. */
// const BreakdownRows = ({ row, showsRates }: { row: ClientQuotationRow; showsRates: boolean }) => {
//   const breakdown = row.breakdown;
//   const parts: { label: string; working: string; amount: number }[] = [];
//   if (breakdown.materialCost > 0) {
//     parts.push({ label: "Material", working: breakdown.materialMargin > 0 ? `${formatIndianRupees(breakdown.materialCost)} + margin ${breakdown.marginPercentage}% ${formatIndianRupees(breakdown.materialMargin)}` : `${formatIndianRupees(breakdown.materialCost)}`, amount: breakdown.materialCost + breakdown.materialMargin });
//   }
//   if (breakdown.fabricationCost > 0) {
//     parts.push({ label: "Factory fabrication", working: `${breakdown.fabricationWorking} = ${formatIndianRupees(breakdown.fabricationCost)} + margin ${formatIndianRupees(breakdown.fabricationMargin)}`, amount: breakdown.fabricationCost + breakdown.fabricationMargin });
//   }
//   if (breakdown.labourCost > 0 || breakdown.labourExtra > 0) {
//     parts.push({ label: `Labour${breakdown.labourWorking ? ` (${breakdown.labourWorking})` : ""}`, working: `${formatIndianRupees(breakdown.labourCost)} + hub & margin ${formatIndianRupees(breakdown.labourExtra)}`, amount: breakdown.labourCost + breakdown.labourExtra });
//   }
//   if (parts.length === 0) return null;
//   return (
//     <>
//       {parts.map((part) => (
//         <tr key={`${row.rowKey}-${part.label}`} className="text-[10px] text-slate-600">
//           <td className="py-0 pl-3 pr-2">↳ <span className="font-semibold">{part.label}</span>: {part.working}</td>
//           {showsRates && <td />}
//           {showsRates && <td />}
//           <td className="whitespace-nowrap py-0 text-right tabular-nums">{formatIndianRupees(Math.round(part.amount * 100) / 100)}</td>
//         </tr>
//       ))}
//     </>
//   );
// };

// /** One quotation row and, when asked, its breakdown rows. */
// const FragmentRows = ({ row, showsRates, showsBreakdown }: { row: ClientQuotationRow; showsRates: boolean; showsBreakdown: boolean }) => (
//   <>
//     <tr className="border-t border-slate-100 align-top">
//       <td className="py-1 pr-2">
//         <span className="font-medium">{row.description}</span>
//         {row.detail && <span className="block text-[10.5px] text-slate-500">{row.detail}</span>}
//       </td>
//       {showsRates && <td className="whitespace-nowrap py-1 pr-2 text-right tabular-nums">{formatQuantity(row.quantity)} {PRICE_UNIT_LABELS[row.unit]}</td>}
//       {showsRates && <td className="whitespace-nowrap py-1 pr-2 text-right tabular-nums">{formatIndianRupees(row.rate)}</td>}
//       <td className="whitespace-nowrap py-1 text-right font-semibold tabular-nums">{formatIndianRupees(row.amount)}</td>
//     </tr>
//     {showsBreakdown && <BreakdownRows row={row} showsRates={showsRates} />}
//   </>
// );
// /////////////////////////CHGNES ENDED/////////////////////////

// //////////////////CHANGES STARTED //////////////////////////
// // interface QuotationRow {
// //   rowKey: string;
// //   description: string;
// //   detail: string;
// //   quantity: number;
// //   unit: PriceUnit;
// //   rate: number;
// //   amount: number;
// // }
// /////////////////////////CHGNES ENDED/////////////////////////

// const formatQuantity = (quantity: number) => quantity.toLocaleString("en-IN", { maximumFractionDigits: 2 });

// //////////////////CHANGES STARTED //////////////////////////
// // Now built in pricing/clientQuotation.ts (labour and fabrication inside each row).
// // /** Groups equal lines (same label and rate), so 8 downlights print as one row of 8. */
// // const groupLines = (lines: QuoteLine[], prefix: string): QuotationRow[] => {
// //   const grouped = new Map<string, QuotationRow>();
// //   for (const line of lines) {
// //     if (!line.isIncluded || line.amount <= 0) continue;
// //     const key = `${line.label}|${line.unitPrice}|${line.unit}`;
// //     const existing = grouped.get(key);
// //     if (existing) {
// //       existing.quantity = Math.round((existing.quantity + line.quantity) * 100) / 100;
// //       existing.amount = Math.round((existing.amount + line.amount) * 100) / 100;
// //     } else grouped.set(key, { rowKey: `${prefix}-${line.lineKey}`, description: line.label, detail: line.working, quantity: line.quantity, unit: line.unit, rate: line.unitPrice, amount: line.amount });
// //   }
// //   return [...grouped.values()];
// // };
// //
// // /** One row per modular unit: size, finish and its full price (material, labour, installation and margin). */
// // const furnitureRows = (room: EditorRoom): QuotationRow[] =>
// //   room.furniture
// //     .filter((item) => item.totalPrice > 0)
// //     .map((item) => {
// //       const entry = FURNITURE_CATALOG[item.furnitureType];
// //       const selection = item.shutterFinishOverride ?? room.furnitureMaterials.shutterFinish;
// //       const finishKind = isShutterFinishKind(selection.materialType) ? selection.materialType : room.roomKind === "kitchen" ? "acrylic" : "laminateMatt";
// //       const finish = SHUTTER_FINISHES[finishKind].displayName;
// //       const accessories = item.accessories.map((accessory) => accessory.label).filter(Boolean).join(", ");
// //       ///////////////////CHAGNES STARTED//////////////////////////////////
// //       // Whole sheets from the cut list (the same counts as the BOQ and project cost).
// //       const sheetsOf = (isRole: (rateKey: string) => boolean) => item.priceBreakdown.filter((line) => isRole(line.rateKey)).reduce((total, line) => total + (line.sheetsRequired ?? 0), 0);
// //       const plywoodSheets = sheetsOf((rateKey) => rateKey.startsWith("carcass."));
// //       const backPanelSheets = sheetsOf((rateKey) => rateKey === "backPanel");
// //       const laminateSheets = sheetsOf((rateKey) => rateKey.startsWith("shutter."));
// //       const sheets = [plywoodSheets ? `plywood ${plywoodSheets} pc` : "", backPanelSheets ? `back panel ${backPanelSheets} pc` : "", laminateSheets ? `laminate ${laminateSheets} pc` : ""].filter(Boolean).join(", ");
// //       /////////////////////CHAGNES ENDED///////////////////////////////////
// //       return {
// //         rowKey: item.clientKey,
// //         description: `${item.code} ${entry?.displayName ?? item.furnitureType}`,
// //         ///////////////////CHAGNES STARTED//////////////////////////////////
// //         // detail: [`${Math.round(item.width)} W × ${Math.round(item.height)} H × ${Math.round(item.depth)} D mm`, finish && item.shutterType !== "open" ? `${finish}${selection.productName  ? ` (${selection.productName })` : ""} shutters` : "", accessories].filter(Boolean).join(" · "),
// //         /////////////////////CHAGNES ENDED///////////////////////////////////
// //         detail: [`${Math.round(item.width)} W × ${Math.round(item.height)} H × ${Math.round(item.depth)} D mm`, finish && item.shutterType !== "open" ? `${finish}${selection.productName  ? ` (${selection.productName })` : ""} shutters` : "", accessories,
// //           ///////////////////CHAGNES STARTED//////////////////////////////////
// //           sheets ? `Sheets (8 × 4 ft): ${sheets}` : "",
// //           /////////////////////CHAGNES ENDED///////////////////////////////////
// //         ].filter(Boolean).join(" · "),
// //         quantity: 1,
// //         unit: "piece",
// //         rate: item.totalPrice,
// //         amount: item.totalPrice,
// //       };
// //     });
// /////////////////////////CHGNES ENDED/////////////////////////

// interface QuotationDocumentProps {
//   studio: StudioDocument;
//   rooms: EditorRoom[];
//   quote: StudioQuote;
//   company: StudioCompanyDetails;
//   showsRates: boolean;
//   /** The CRM client of the studio's project, used where this quote has no client details of its own. */
//   crmClient: Partial<ClientDetails> | null;
//   //////////////////CHANGES STARTED //////////////////////////
//   /** Labour Engine plan: splits the labour into each item's rate. */
//   labourPlan?: LabourPlan | null;
//   /** The labour cost the quote was priced with (before hub and margin). */
//   labourBase?: number;
//   /////////////////////////CHGNES ENDED/////////////////////////
// }

// /** The client quotation, laid out for A4 printing (browser Print → Save as PDF). */
// //////////////////CHANGES STARTED //////////////////////////
// // export const QuotationDocument = ({ studio, rooms, quote, company, showsRates, crmClient }: QuotationDocumentProps) => {
// export const QuotationDocument = ({ studio, rooms, quote, company, showsRates, crmClient, labourPlan, labourBase = 0 }: QuotationDocumentProps) => {
//   // Labour (carpentry, painting …) and fabrication inside each item's rate, so the rows add up to the subtotal.
//   const clientQuotation = buildClientQuotation(rooms, quote, { plan: labourPlan, labourBase, marginPercentage: studio.pricingSettings.marginPercentage });
//   // "Show breakdown": material, fabrication and labour under every item, on screen and in the print.
//   const [showsBreakdown, setShowsBreakdown] = useState(false);
//   const additionalCharges = Math.round((quote.grandTotal - quote.taxableAmount - quote.gstAmount) * 100) / 100;
// /////////////////////////CHGNES ENDED/////////////////////////
//   const details = studio.quotationDetails;
//   // Per client: this quote's own terms and schedule, or the firm's defaults from Studio settings.
//   const usesDefaults = details?.usesOrganisationDefaults !== false;
//   const terms = usesDefaults ? company.terms : details.terms;
//   const paymentSchedule = usesDefaults ? company.paymentSchedule : details.paymentSchedule;
//   const validityDays = usesDefaults ? company.validityDays : details.validityDays;
//   const notes = (!usesDefaults && details.notes) || company.notes;
//   const client: ClientDetails = {
//     name: details?.client.name || crmClient?.name || studio.quoteName,
//     phone: details?.client.phone || crmClient?.phone || "",
//     email: details?.client.email || crmClient?.email || "",
//     address: details?.client.address || crmClient?.address || "",
//     gstin: details?.client.gstin || crmClient?.gstin || "",
//   };
//   const quoteDate = new Date(studio.updatedAt);
//   const validUntil = new Date(quoteDate.getTime() + validityDays * 24 * 60 * 60 * 1000);
//   return (
//     <article className="quotation mx-auto max-w-[210mm] bg-white p-6 text-[12px] leading-snug text-slate-900 shadow-sm print:p-0 print:shadow-none">
//       {/* //////////////////CHANGES STARTED ////////////////////////// */}
//       <div className="mb-2 flex items-center justify-end gap-2 print:hidden">
//         <span className="text-[11px] text-slate-500">{showsBreakdown ? "The breakdown is shown and will be printed." : "Breakdown hidden (not printed)."}</span>
//         <button type="button" onClick={() => setShowsBreakdown((current) => !current)} aria-pressed={showsBreakdown}
//           className={`rounded-lg px-3 py-1.5 text-xs font-bold ${showsBreakdown ? "bg-orange-600 text-white" : "border border-orange-300 text-orange-700 hover:bg-orange-50"}`}>
//           {showsBreakdown ? "Hide breakdown" : "Show breakdown"}
//         </button>
//       </div>
//       {/* /////////////////////////CHGNES ENDED///////////////////////// */}
//       <header className="flex items-start justify-between gap-4 border-b-4 border-orange-500 pb-3">
//         <div className="flex items-center gap-3">
//           {company.logoUrl && <img src={company.logoUrl} alt="" className="h-12 w-auto" crossOrigin="anonymous" />}
//           <div>
//             <h1 className="text-xl font-black tracking-tight text-slate-950">{company.companyName}</h1>
//             {company.tagline && <p className="text-[11px] text-slate-500">{company.tagline}</p>}
//             <p className="text-[11px] text-slate-600">{[...company.addressLines, company.phone, company.email, company.website].filter(Boolean).join(" · ")}</p>
//             {company.gstin && <p className="text-[11px] font-semibold text-slate-700">GSTIN {company.gstin}</p>}
//           </div>
//         </div>
//         <div className="text-right">
//           <p className="text-lg font-black uppercase tracking-widest text-orange-600">Quotation</p>
//           <p className="font-mono text-sm font-bold">{studio.quoteNo}</p>
//           <p className="text-[11px] text-slate-600">Date {formatShortDate(quoteDate.toISOString())}</p>
//           <p className="text-[11px] text-slate-600">Valid until {formatShortDate(validUntil.toISOString())}</p>
//         </div>
//       </header>
//       <section className="mt-3 grid gap-3 rounded-lg bg-slate-50 px-3 py-2 sm:grid-cols-2">
//         <div>
//           <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">To</p>
//           <p className="text-sm font-bold">{client.name}</p>
//           {client.address && <p className="whitespace-pre-line text-[11px] text-slate-600">{client.address}</p>}
//           <p className="text-[11px] text-slate-600">{[client.phone, client.email].filter(Boolean).join(" · ")}</p>
//           {client.gstin && <p className="text-[11px] font-semibold text-slate-700">GSTIN {client.gstin}</p>}
//         </div>
//         <div className="sm:text-right">
//           <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Project</p>
//           <p className="text-sm font-bold">{studio.quoteName}</p>
//         </div>
//       </section>

//       {/* //////////////////CHANGES STARTED ////////////////////////// */}
//       {/* Before: furniture and lines at their priced amounts; the labour total was not in any row. */}
//       {/*
//       {quote.rooms.map((roomQuote) => {
//         const room = rooms.find((candidate) => candidate.clientKey === roomQuote.roomKey);
//         if (!room || roomQuote.subtotal <= 0) return null;
//         const rows = [...furnitureRows(room), ...groupLines(roomQuote.lines.filter((line) => line.category !== "furniture"), room.clientKey)];
//         return (
//           <section key={roomQuote.roomKey} className="mt-4 break-inside-avoid">
//             <h2 className="mb-1 flex items-baseline justify-between border-b border-slate-300 pb-0.5 text-sm font-extrabold text-slate-950">
//               <span>{roomQuote.roomName}</span>
//               <span className="tabular-nums">{formatIndianRupees(roomQuote.subtotal)}</span>
//             </h2>
//             <table className="w-full border-collapse">
//               <thead>
//                 <tr className="text-left text-[10px] uppercase tracking-wide text-slate-500">
//                   <th className="py-1 pr-2 font-semibold">Item</th>
//                   {showsRates && <th className="py-1 pr-2 text-right font-semibold">Qty</th>}
//                   {showsRates && <th className="py-1 pr-2 text-right font-semibold">Rate</th>}
//                   <th className="py-1 text-right font-semibold">Amount</th>
//                 </tr>
//               </thead>
//               <tbody>
//                 {rows.map((row) => (
//                   <tr key={row.rowKey} className="border-t border-slate-100 align-top">
//                     <td className="py-1 pr-2">
//                       <span className="font-medium">{row.description}</span>
//                       {row.detail && <span className="block text-[10.5px] text-slate-500">{row.detail}</span>}
//                     </td>
//                     {showsRates && <td className="whitespace-nowrap py-1 pr-2 text-right tabular-nums">{formatQuantity(row.quantity)} {PRICE_UNIT_LABELS[row.unit]}</td>}
//                     {showsRates && <td className="whitespace-nowrap py-1 pr-2 text-right tabular-nums">{formatIndianRupees(row.rate)}</td>}
//                     <td className="whitespace-nowrap py-1 text-right font-semibold tabular-nums">{formatIndianRupees(row.amount)}</td>
//                   </tr>
//                 ))}
//               </tbody>
//             </table>
//           </section>
//         );
//       })}
//       */}
//       {clientQuotation.rooms.map((clientRoom) => (
//         <section key={clientRoom.roomKey} className="mt-4 break-inside-avoid">
//           <h2 className="mb-1 flex items-baseline justify-between border-b border-slate-300 pb-0.5 text-sm font-extrabold text-slate-950">
//             <span>{clientRoom.roomName}</span>
//             <span className="tabular-nums">{formatIndianRupees(clientRoom.subtotal)}</span>
//           </h2>
//           <table className="w-full border-collapse">
//             <thead>
//               <tr className="text-left text-[10px] uppercase tracking-wide text-slate-500">
//                 <th className="py-1 pr-2 font-semibold">Item</th>
//                 {showsRates && <th className="py-1 pr-2 text-right font-semibold">Qty</th>}
//                 {showsRates && <th className="py-1 pr-2 text-right font-semibold">Rate</th>}
//                 <th className="py-1 text-right font-semibold">Amount</th>
//               </tr>
//             </thead>
//             <tbody>
//               {clientRoom.rows.map((row) => (
//                 <FragmentRows key={row.rowKey} row={row} showsRates={showsRates} showsBreakdown={showsBreakdown} />
//               ))}
//             </tbody>
//           </table>
//         </section>
//       ))}
//       {clientQuotation.siteRows.length > 0 && (
//         <section className="mt-4 break-inside-avoid">
//           <h2 className="mb-1 border-b border-slate-300 pb-0.5 text-sm font-extrabold text-slate-950">Site work</h2>
//           <table className="w-full border-collapse"><tbody>
//             {clientQuotation.siteRows.map((row) => <FragmentRows key={row.rowKey} row={row} showsRates={showsRates} showsBreakdown={showsBreakdown} />)}
//           </tbody></table>
//         </section>
//       )}
//       {showsBreakdown && (
//         <p className="mt-2 text-[10.5px] text-slate-600">
//           Factory fabrication in this quote: {formatIndianRupees(clientQuotation.fabricationTotal)} at cost · labour (all trades): {formatIndianRupees(clientQuotation.labourCost)} at cost, {formatIndianRupees(clientQuotation.labourTotal)} with hub and margin. Both are inside the item rates above.
//         </p>
//       )}
//       {/* /////////////////////////CHGNES ENDED///////////////////////// */}
//       <section className="mt-5 break-inside-avoid rounded-lg border-2 border-slate-900">
//         <div className="flex justify-between px-3 py-1.5"><span>Subtotal</span><span className="tabular-nums">{formatIndianRupees(quote.subtotal)}</span></div>
//         {quote.adjustmentAmount !== 0 && <div className="flex justify-between px-3 py-1.5"><span>{quote.adjustmentAmount < 0 ? "Special discount" : "Project adjustment"} ({studio.pricingSettings.projectAdjustmentPercentage}%)</span><span className="tabular-nums">{formatIndianRupees(quote.adjustmentAmount)}</span></div>}
//         <div className="flex justify-between px-3 py-1.5"><span>GST {studio.pricingSettings.gstPercentage}%</span><span className="tabular-nums">{formatIndianRupees(quote.gstAmount)}</span></div>
//         {/* //////////////////CHANGES STARTED ////////////////////////// */}
//         {/* Additional charges were in the total but had no line. */}
//         {additionalCharges > 0.5 && <div className="flex justify-between px-3 py-1.5"><span>Additional charges</span><span className="tabular-nums">{formatIndianRupees(additionalCharges)}</span></div>}
//         {/* /////////////////////////CHGNES ENDED///////////////////////// */}
//         <div className="flex justify-between bg-slate-900 px-3 py-2 text-base font-black text-white"><span>Total</span><span className="tabular-nums text-orange-400">{formatIndianRupees(quote.grandTotal)}</span></div>
//         <p className="px-3 py-1.5 text-[11px] font-semibold text-slate-700">{rupeesInWords(quote.grandTotal)}</p>
//       </section>

//       {notes && <p className="mt-2 text-[11px] text-slate-700">{notes}</p>}
//       {paymentSchedule.length > 0 && (
//         <section className="mt-4 break-inside-avoid">
//           <h2 className="mb-1 text-xs font-extrabold uppercase tracking-wide text-slate-700">Payment schedule</h2>
//           <table className="w-full border-collapse text-[11px]">
//             <tbody>
//               {paymentSchedule.map((stage, index) => (
//                 <tr key={`${stage.label}-${index}`} className="border-t border-slate-100">
//                   <td className="py-1">{index + 1}. {stage.label}</td>
//                   <td className="py-1 text-right tabular-nums">{stage.percentage}%</td>
//                   <td className="py-1 text-right font-semibold tabular-nums">{formatIndianRupees(Math.round(quote.grandTotal * stage.percentage) / 100)}</td>
//                 </tr>
//               ))}
//             </tbody>
//           </table>
//         </section>
//       )}
//       {terms.length > 0 && (
//         <section className="mt-4 break-inside-avoid">
//           <h2 className="mb-1 text-xs font-extrabold uppercase tracking-wide text-slate-700">Terms</h2>
//           <ol className="list-decimal space-y-0.5 pl-4 text-[11px] text-slate-700">{terms.map((term) => <li key={term}>{term}</li>)}</ol>
//         </section>
//       )}
//       {company.bankDetails.length > 0 && <p className="mt-3 text-[11px] text-slate-700">{company.bankDetails.join(" · ")}</p>}
//       <footer className="mt-8 flex justify-between text-[11px] text-slate-600">
//         <span>Client acceptance: ____________________</span>
//         <span>For {company.companyName}: ____________________</span>
//       </footer>
//     </article>
//   );
// };





//  md sir version

// (now used in pricing/clientQuotation.ts)
// import { FURNITURE_CATALOG } from "../../catalog/furnitureCatalog";
// import { isShutterFinishKind, SHUTTER_FINISHES } from "../../catalog/furnitureFinishCatalog";
import { PRICE_UNIT_LABELS } from "../../catalog/rateCatalog";
import type { EditorRoom } from "../../editor/editorModel";
import type { StudioCompanyDetails } from "../../integration/companyDetails";
// import type { QuoteLine, StudioQuote } from "../../pricing/studioPricing";
import type { StudioQuote } from "../../pricing/studioPricing";
import type { StudioDocument } from "../../types/studioApi.types";
// import type { ClientDetails, PriceUnit } from "../../types/studio.types";
import type { ClientDetails } from "../../types/studio.types";
import { rupeesInWords } from "../../utils/rupeesInWords";
import { formatIndianRupees, formatShortDate } from "../../utils/studioFormatters";
import { useState } from "react";
import type { LabourPlan } from "../../labourEngine/labourEngineTypes";
import { buildClientQuotation } from "../../pricing/clientQuotation";
import type { ClientQuotationRow } from "../../pricing/clientQuotation";

/** The breakdown under a row: material, fabrication and labour, each with what is added on it. */
const BreakdownRows = ({ row, showsRates }: { row: ClientQuotationRow; showsRates: boolean }) => {
  const breakdown = row.breakdown;
  const parts: { label: string; working: string; amount: number }[] = [];
  if (breakdown.materialCost > 0) {
    parts.push({ label: "Material", working: breakdown.materialMargin > 0 ? `${formatIndianRupees(breakdown.materialCost)} + margin ${breakdown.marginPercentage}% ${formatIndianRupees(breakdown.materialMargin)}` : `${formatIndianRupees(breakdown.materialCost)}`, amount: breakdown.materialCost + breakdown.materialMargin });
  }
  if (breakdown.fabricationCost > 0) {
    parts.push({ label: "Factory fabrication", working: `${breakdown.fabricationWorking} = ${formatIndianRupees(breakdown.fabricationCost)} + margin ${formatIndianRupees(breakdown.fabricationMargin)}`, amount: breakdown.fabricationCost + breakdown.fabricationMargin });
  }
  if (breakdown.labourCost > 0 || breakdown.labourExtra > 0) {
    parts.push({ label: `Labour${breakdown.labourWorking ? ` (${breakdown.labourWorking})` : ""}`, working: `${formatIndianRupees(breakdown.labourCost)} + hub & margin ${formatIndianRupees(breakdown.labourExtra)}`, amount: breakdown.labourCost + breakdown.labourExtra });
  }
  if (parts.length === 0) return null;
  return (
    <>
      {parts.map((part) => (
        <tr key={`${row.rowKey}-${part.label}`} className="text-[10px] text-slate-600">
          <td className="py-0 pl-3 pr-2">↳ <span className="font-semibold">{part.label}</span>: {part.working}</td>
          {showsRates && <td />}
          {showsRates && <td />}
          <td className="whitespace-nowrap py-0 text-right tabular-nums">{formatIndianRupees(Math.round(part.amount * 100) / 100)}</td>
        </tr>
      ))}
    </>
  );
};

/** One quotation row and, when asked, its breakdown rows. */
const FragmentRows = ({ row, showsRates, showsBreakdown }: { row: ClientQuotationRow; showsRates: boolean; showsBreakdown: boolean }) => (
  <>
    <tr className="border-t border-slate-100 align-top">
      <td className="py-1 pr-2">
        <span className="font-medium">{row.description}</span>
        {row.detail && <span className="block text-[10.5px] text-slate-500">{row.detail}</span>}
      </td>
      {showsRates && <td className="whitespace-nowrap py-1 pr-2 text-right tabular-nums">{formatQuantity(row.quantity)} {PRICE_UNIT_LABELS[row.unit]}</td>}
      {showsRates && <td className="whitespace-nowrap py-1 pr-2 text-right tabular-nums">{formatIndianRupees(row.rate)}</td>}
      <td className="whitespace-nowrap py-1 text-right font-semibold tabular-nums">{formatIndianRupees(row.amount)}</td>
    </tr>
    {showsBreakdown && <BreakdownRows row={row} showsRates={showsRates} />}
  </>
);

// interface QuotationRow {
//   rowKey: string;
//   description: string;
//   detail: string;
//   quantity: number;
//   unit: PriceUnit;
//   rate: number;
//   amount: number;
// }

const formatQuantity = (quantity: number) => quantity.toLocaleString("en-IN", { maximumFractionDigits: 2 });

// Now built in pricing/clientQuotation.ts (labour and fabrication inside each row).
// /** Groups equal lines (same label and rate), so 8 downlights print as one row of 8. */
// const groupLines = (lines: QuoteLine[], prefix: string): QuotationRow[] => {
//   const grouped = new Map<string, QuotationRow>();
//   for (const line of lines) {
//     if (!line.isIncluded || line.amount <= 0) continue;
//     const key = `${line.label}|${line.unitPrice}|${line.unit}`;
//     const existing = grouped.get(key);
//     if (existing) {
//       existing.quantity = Math.round((existing.quantity + line.quantity) * 100) / 100;
//       existing.amount = Math.round((existing.amount + line.amount) * 100) / 100;
//     } else grouped.set(key, { rowKey: `${prefix}-${line.lineKey}`, description: line.label, detail: line.working, quantity: line.quantity, unit: line.unit, rate: line.unitPrice, amount: line.amount });
//   }
//   return [...grouped.values()];
// };
//
// /** One row per modular unit: size, finish and its full price (material, labour, installation and margin). */
// const furnitureRows = (room: EditorRoom): QuotationRow[] =>
//   room.furniture
//     .filter((item) => item.totalPrice > 0)
//     .map((item) => {
//       const entry = FURNITURE_CATALOG[item.furnitureType];
//       const selection = item.shutterFinishOverride ?? room.furnitureMaterials.shutterFinish;
//       const finishKind = isShutterFinishKind(selection.materialType) ? selection.materialType : room.roomKind === "kitchen" ? "acrylic" : "laminateMatt";
//       const finish = SHUTTER_FINISHES[finishKind].displayName;
//       const accessories = item.accessories.map((accessory) => accessory.label).filter(Boolean).join(", ");
//       ///////////////////CHAGNES STARTED//////////////////////////////////
//       // Whole sheets from the cut list (the same counts as the BOQ and project cost).
//       const sheetsOf = (isRole: (rateKey: string) => boolean) => item.priceBreakdown.filter((line) => isRole(line.rateKey)).reduce((total, line) => total + (line.sheetsRequired ?? 0), 0);
//       const plywoodSheets = sheetsOf((rateKey) => rateKey.startsWith("carcass."));
//       const backPanelSheets = sheetsOf((rateKey) => rateKey === "backPanel");
//       const laminateSheets = sheetsOf((rateKey) => rateKey.startsWith("shutter."));
//       const sheets = [plywoodSheets ? `plywood ${plywoodSheets} pc` : "", backPanelSheets ? `back panel ${backPanelSheets} pc` : "", laminateSheets ? `laminate ${laminateSheets} pc` : ""].filter(Boolean).join(", ");
//       /////////////////////CHAGNES ENDED///////////////////////////////////
//       return {
//         rowKey: item.clientKey,
//         description: `${item.code} ${entry?.displayName ?? item.furnitureType}`,
//         ///////////////////CHAGNES STARTED//////////////////////////////////
//         // detail: [`${Math.round(item.width)} W × ${Math.round(item.height)} H × ${Math.round(item.depth)} D mm`, finish && item.shutterType !== "open" ? `${finish}${selection.productName  ? ` (${selection.productName })` : ""} shutters` : "", accessories].filter(Boolean).join(" · "),
//         /////////////////////CHAGNES ENDED///////////////////////////////////
//         detail: [`${Math.round(item.width)} W × ${Math.round(item.height)} H × ${Math.round(item.depth)} D mm`, finish && item.shutterType !== "open" ? `${finish}${selection.productName  ? ` (${selection.productName })` : ""} shutters` : "", accessories,
//           ///////////////////CHAGNES STARTED//////////////////////////////////
//           sheets ? `Sheets (8 × 4 ft): ${sheets}` : "",
//           /////////////////////CHAGNES ENDED///////////////////////////////////
//         ].filter(Boolean).join(" · "),
//         quantity: 1,
//         unit: "piece",
//         rate: item.totalPrice,
//         amount: item.totalPrice,
//       };
//     });

interface QuotationDocumentProps {
  studio: StudioDocument;
  rooms: EditorRoom[];
  quote: StudioQuote;
  company: StudioCompanyDetails;
  showsRates: boolean;
  /** The CRM client of the studio's project, used where this quote has no client details of its own. */
  crmClient: Partial<ClientDetails> | null;
  /** Labour Engine plan: splits the labour into each item's rate. */
  labourPlan?: LabourPlan | null;
  /** The labour cost the quote was priced with (before hub and margin). */
  labourBase?: number;
}

/** The client quotation, laid out for A4 printing (browser Print → Save as PDF). */
// export const QuotationDocument = ({ studio, rooms, quote, company, showsRates, crmClient }: QuotationDocumentProps) => {
export const QuotationDocument = ({ studio, rooms, quote, company, showsRates, crmClient, labourPlan, labourBase = 0 }: QuotationDocumentProps) => {
  // Labour (carpentry, painting …) and fabrication inside each item's rate, so the rows add up to the subtotal.
  const clientQuotation = buildClientQuotation(rooms, quote, { plan: labourPlan, labourBase, marginPercentage: studio.pricingSettings.marginPercentage });
  // "Show breakdown": material, fabrication and labour under every item, on screen and in the print.
  const [showsBreakdown, setShowsBreakdown] = useState(false);
/////////////////////////////CHANGES STARTED/////////////////////////////////////
  // const additionalCharges = Math.round((quote.grandTotal - quote.taxableAmount - quote.gstAmount) * 100) / 100;
  // Additional charges (with margin) are now before GST.
  const additionalCharges = quote.additionalChargesAmount ?? 0;
//////////////////////////////CHAGNES ENDED////////////////////////////////////////
  const details = studio.quotationDetails;
  // Per client: this quote's own terms and schedule, or the firm's defaults from Studio settings.
  const usesDefaults = details?.usesOrganisationDefaults !== false;
  const terms = usesDefaults ? company.terms : details.terms;
  const paymentSchedule = usesDefaults ? company.paymentSchedule : details.paymentSchedule;
  const validityDays = usesDefaults ? company.validityDays : details.validityDays;
  const notes = (!usesDefaults && details.notes) || company.notes;
  const client: ClientDetails = {
    name: details?.client.name || crmClient?.name || studio.quoteName,
    phone: details?.client.phone || crmClient?.phone || "",
    email: details?.client.email || crmClient?.email || "",
    address: details?.client.address || crmClient?.address || "",
    gstin: details?.client.gstin || crmClient?.gstin || "",
  };
  const quoteDate = new Date(studio.updatedAt);
  const validUntil = new Date(quoteDate.getTime() + validityDays * 24 * 60 * 60 * 1000);
  return (
    <article className="quotation mx-auto max-w-[210mm] bg-white p-6 text-[12px] leading-snug text-slate-900 shadow-sm print:p-0 print:shadow-none">
      <div className="mb-2 flex items-center justify-end gap-2 print:hidden">
        <span className="text-[11px] text-slate-500">{showsBreakdown ? "The breakdown is shown and will be printed." : "Breakdown hidden (not printed)."}</span>
        <button type="button" onClick={() => setShowsBreakdown((current) => !current)} aria-pressed={showsBreakdown}
          className={`rounded-lg px-3 py-1.5 text-xs font-bold ${showsBreakdown ? "bg-orange-600 text-white" : "border border-orange-300 text-orange-700 hover:bg-orange-50"}`}>
          {showsBreakdown ? "Hide breakdown" : "Show breakdown"}
        </button>
      </div>
      <header className="flex items-start justify-between gap-4 border-b-4 border-orange-500 pb-3">
        <div className="flex items-center gap-3">
          {company.logoUrl && <img src={company.logoUrl} alt="" className="h-12 w-auto" crossOrigin="anonymous" />}
          <div>
            <h1 className="text-xl font-black tracking-tight text-slate-950">{company.companyName}</h1>
            {company.tagline && <p className="text-[11px] text-slate-500">{company.tagline}</p>}
            <p className="text-[11px] text-slate-600">{[...company.addressLines, company.phone, company.email, company.website].filter(Boolean).join(" · ")}</p>
            {company.gstin && <p className="text-[11px] font-semibold text-slate-700">GSTIN {company.gstin}</p>}
          </div>
        </div>
        <div className="text-right">
          <p className="text-lg font-black uppercase tracking-widest text-orange-600">Quotation</p>
          <p className="font-mono text-sm font-bold">{studio.quoteNo}</p>
          <p className="text-[11px] text-slate-600">Date {formatShortDate(quoteDate.toISOString())}</p>
          <p className="text-[11px] text-slate-600">Valid until {formatShortDate(validUntil.toISOString())}</p>
        </div>
      </header>
      <section className="mt-3 grid gap-3 rounded-lg bg-slate-50 px-3 py-2 sm:grid-cols-2">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">To</p>
          <p className="text-sm font-bold">{client.name}</p>
          {client.address && <p className="whitespace-pre-line text-[11px] text-slate-600">{client.address}</p>}
          <p className="text-[11px] text-slate-600">{[client.phone, client.email].filter(Boolean).join(" · ")}</p>
          {client.gstin && <p className="text-[11px] font-semibold text-slate-700">GSTIN {client.gstin}</p>}
        </div>
        <div className="sm:text-right">
          <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Project</p>
          <p className="text-sm font-bold">{studio.quoteName}</p>
        </div>
      </section>

      {/* Before: furniture and lines at their priced amounts; the labour total was not in any row. */}
      {/*
      {quote.rooms.map((roomQuote) => {
        const room = rooms.find((candidate) => candidate.clientKey === roomQuote.roomKey);
        if (!room || roomQuote.subtotal <= 0) return null;
        const rows = [...furnitureRows(room), ...groupLines(roomQuote.lines.filter((line) => line.category !== "furniture"), room.clientKey)];
        return (
          <section key={roomQuote.roomKey} className="mt-4 break-inside-avoid">
            <h2 className="mb-1 flex items-baseline justify-between border-b border-slate-300 pb-0.5 text-sm font-extrabold text-slate-950">
              <span>{roomQuote.roomName}</span>
              <span className="tabular-nums">{formatIndianRupees(roomQuote.subtotal)}</span>
            </h2>
            <table className="w-full border-collapse">
              <thead>
                <tr className="text-left text-[10px] uppercase tracking-wide text-slate-500">
                  <th className="py-1 pr-2 font-semibold">Item</th>
                  {showsRates && <th className="py-1 pr-2 text-right font-semibold">Qty</th>}
                  {showsRates && <th className="py-1 pr-2 text-right font-semibold">Rate</th>}
                  <th className="py-1 text-right font-semibold">Amount</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.rowKey} className="border-t border-slate-100 align-top">
                    <td className="py-1 pr-2">
                      <span className="font-medium">{row.description}</span>
                      {row.detail && <span className="block text-[10.5px] text-slate-500">{row.detail}</span>}
                    </td>
                    {showsRates && <td className="whitespace-nowrap py-1 pr-2 text-right tabular-nums">{formatQuantity(row.quantity)} {PRICE_UNIT_LABELS[row.unit]}</td>}
                    {showsRates && <td className="whitespace-nowrap py-1 pr-2 text-right tabular-nums">{formatIndianRupees(row.rate)}</td>}
                    <td className="whitespace-nowrap py-1 text-right font-semibold tabular-nums">{formatIndianRupees(row.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        );
      })}
      */}
      {clientQuotation.rooms.map((clientRoom) => (
        <section key={clientRoom.roomKey} className="mt-4 break-inside-avoid">
          <h2 className="mb-1 flex items-baseline justify-between border-b border-slate-300 pb-0.5 text-sm font-extrabold text-slate-950">
            <span>{clientRoom.roomName}</span>
            <span className="tabular-nums">{formatIndianRupees(clientRoom.subtotal)}</span>
          </h2>
          <table className="w-full border-collapse">
            <thead>
              <tr className="text-left text-[10px] uppercase tracking-wide text-slate-500">
                <th className="py-1 pr-2 font-semibold">Item</th>
                {showsRates && <th className="py-1 pr-2 text-right font-semibold">Qty</th>}
                {showsRates && <th className="py-1 pr-2 text-right font-semibold">Rate</th>}
                <th className="py-1 text-right font-semibold">Amount</th>
              </tr>
            </thead>
            <tbody>
              {clientRoom.rows.map((row) => (
                <FragmentRows key={row.rowKey} row={row} showsRates={showsRates} showsBreakdown={showsBreakdown} />
              ))}
            </tbody>
          </table>
        </section>
      ))}
      {clientQuotation.siteRows.length > 0 && (
        <section className="mt-4 break-inside-avoid">
          <h2 className="mb-1 border-b border-slate-300 pb-0.5 text-sm font-extrabold text-slate-950">Site work</h2>
          <table className="w-full border-collapse"><tbody>
            {clientQuotation.siteRows.map((row) => <FragmentRows key={row.rowKey} row={row} showsRates={showsRates} showsBreakdown={showsBreakdown} />)}
          </tbody></table>
        </section>
      )}
      {showsBreakdown && (
        <p className="mt-2 text-[10.5px] text-slate-600">
          Factory fabrication in this quote: {formatIndianRupees(clientQuotation.fabricationTotal)} at cost · labour (all trades): {formatIndianRupees(clientQuotation.labourCost)} at cost, {formatIndianRupees(clientQuotation.labourTotal)} with hub and margin. Both are inside the item rates above.
        </p>
      )}
      <section className="mt-5 break-inside-avoid rounded-lg border-2 border-slate-900">
        {/* /////////////////////////////CHANGES STARTED///////////////////////////////////// */}
        {/* Before: subtotal, adjustment, GST, additional charges, total. */}
        {/*
        <div className="flex justify-between px-3 py-1.5"><span>Subtotal</span><span className="tabular-nums">{formatIndianRupees(quote.subtotal)}</span></div>
        {quote.adjustmentAmount !== 0 && <div className="flex justify-between px-3 py-1.5"><span>{quote.adjustmentAmount < 0 ? "Special discount" : "Project adjustment"} ({studio.pricingSettings.projectAdjustmentPercentage}%)</span><span className="tabular-nums">{formatIndianRupees(quote.adjustmentAmount)}</span></div>}
        <div className="flex justify-between px-3 py-1.5"><span>GST {studio.pricingSettings.gstPercentage}%</span><span className="tabular-nums">{formatIndianRupees(quote.gstAmount)}</span></div>
        {/ * Additional charges were in the total but had no line. * /}
        {additionalCharges > 0.5 && <div className="flex justify-between px-3 py-1.5"><span>Additional charges</span><span className="tabular-nums">{formatIndianRupees(additionalCharges)}</span></div>}
        */}
        <div className="flex justify-between px-3 py-1.5"><span>Materials and labour</span><span className="tabular-nums">{formatIndianRupees(quote.subtotal)}</span></div>
        {quote.adjustmentAmount !== 0 && <div className="flex justify-between px-3 py-1.5"><span>{quote.adjustmentAmount < 0 ? "Special discount" : "Project adjustment"} ({studio.pricingSettings.projectAdjustmentPercentage}%)</span><span className="tabular-nums">{formatIndianRupees(quote.adjustmentAmount)}</span></div>}
        {additionalCharges > 0 && <div className="flex justify-between px-3 py-1.5"><span>Additional charges</span><span className="tabular-nums">{formatIndianRupees(additionalCharges)}</span></div>}
        <div className="flex justify-between border-t border-slate-300 px-3 py-1.5 font-bold"><span>Total</span><span className="tabular-nums">{formatIndianRupees(quote.taxableAmount)}</span></div>
        <div className="flex justify-between px-3 py-1.5"><span>GST {studio.pricingSettings.gstPercentage}%</span><span className="tabular-nums">{formatIndianRupees(quote.gstAmount)}</span></div>
        {/* //////////////////////////////CHAGNES ENDED//////////////////////////////////////// */}
        {/* /////////////////////////////CHANGES STARTED///////////////////////////////////// */}
        {/* <div className="flex justify-between bg-slate-900 px-3 py-2 text-base font-black text-white"><span>Total</span><span className="tabular-nums text-orange-400">{formatIndianRupees(quote.grandTotal)}</span></div> */}
        <div className="flex justify-between bg-slate-900 px-3 py-2 text-base font-black text-white"><span>Total incl. GST</span><span className="tabular-nums text-orange-400">{formatIndianRupees(quote.grandTotal)}</span></div>
        {/* //////////////////////////////CHAGNES ENDED//////////////////////////////////////// */}
        <p className="px-3 py-1.5 text-[11px] font-semibold text-slate-700">{rupeesInWords(quote.grandTotal)}</p>
      </section>

      {notes && <p className="mt-2 text-[11px] text-slate-700">{notes}</p>}
      {paymentSchedule.length > 0 && (
        <section className="mt-4 break-inside-avoid">
          <h2 className="mb-1 text-xs font-extrabold uppercase tracking-wide text-slate-700">Payment schedule</h2>
          <table className="w-full border-collapse text-[11px]">
            <tbody>
              {paymentSchedule.map((stage, index) => (
                <tr key={`${stage.label}-${index}`} className="border-t border-slate-100">
                  <td className="py-1">{index + 1}. {stage.label}</td>
                  <td className="py-1 text-right tabular-nums">{stage.percentage}%</td>
                  <td className="py-1 text-right font-semibold tabular-nums">{formatIndianRupees(Math.round(quote.grandTotal * stage.percentage) / 100)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
      {terms.length > 0 && (
        <section className="mt-4 break-inside-avoid">
          <h2 className="mb-1 text-xs font-extrabold uppercase tracking-wide text-slate-700">Terms</h2>
          <ol className="list-decimal space-y-0.5 pl-4 text-[11px] text-slate-700">{terms.map((term) => <li key={term}>{term}</li>)}</ol>
        </section>
      )}
      {company.bankDetails.length > 0 && <p className="mt-3 text-[11px] text-slate-700">{company.bankDetails.join(" · ")}</p>}
      <footer className="mt-8 flex justify-between text-[11px] text-slate-600">
        <span>Client acceptance: ____________________</span>
        <span>For {company.companyName}: ____________________</span>
      </footer>
    </article>
  );
};
