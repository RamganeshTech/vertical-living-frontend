

// //  md sir version


// import { Download } from "lucide-react";
// import type { CutList, SheetLayout } from "../../production/cutList";
// import { cutListToCsv, SHEET_LENGTH, SHEET_WIDTH } from "../../production/cutList";

// const SHEET_COLOURS = ["#FDE68A", "#BFDBFE", "#FBCFE8", "#BBF7D0", "#DDD6FE", "#FED7AA"];

// /** One sheet, drawn to scale with each piece labelled. */
// const SheetDiagram = ({ sheet, sheetNumber }: { sheet: SheetLayout; sheetNumber: number }) => (
//   <figure className="break-inside-avoid">
//     <svg viewBox={`0 0 ${SHEET_LENGTH} ${SHEET_WIDTH}`} className="h-auto w-full rounded border border-slate-400 bg-slate-100" role="img" aria-label={`Sheet ${sheetNumber} layout`}>
//       {sheet.pieces.map((piece, index) => (
//         <g key={`${piece.label}-${index}`}>
//           <rect x={piece.x} y={piece.y} width={piece.length} height={piece.width} fill={SHEET_COLOURS[index % SHEET_COLOURS.length]} stroke="#334155" strokeWidth={4} />
//           {piece.length > 260 && piece.width > 90 && (
//             <text x={piece.x + piece.length / 2} y={piece.y + piece.width / 2 + 18} textAnchor="middle" fontSize={Math.min(54, piece.width / 2.4)} fontFamily="system-ui, sans-serif" fill="#0F172A">
//               {`${piece.label} ${Math.round(piece.length)}×${Math.round(piece.width)}`}
//             </text>
//           )}
//         </g>
//       ))}
//     </svg>
//     <figcaption className="mt-0.5 text-[10px] text-slate-500">Sheet {sheetNumber} · {Math.round((sheet.usedArea / (SHEET_LENGTH * SHEET_WIDTH)) * 100)}% used</figcaption>
//   </figure>
// );

// /** The factory pack: boards and sheets, panel list, shutters for the finish vendor, hardware. */
// export const CutListDocument = ({ cutList, quoteNo }: { cutList: CutList; quoteNo: string }) => {
//   const downloadCsv = () => {
//     const url = URL.createObjectURL(new Blob([cutListToCsv(cutList)], { type: "text/csv" }));
//     const link = document.createElement("a");
//     link.href = url;
//     link.download = `${quoteNo}-cut-list.csv`;
//     link.click();
//     URL.revokeObjectURL(url);
//   };
//   if (cutList.panels.length === 0) return <p className="rounded-lg bg-white p-4 text-sm text-slate-600">No modular units in this studio yet.</p>;
//   return (
//     <article className="mx-auto max-w-[210mm] space-y-4 bg-white p-6 text-[12px] text-slate-900 print:p-0">
//       <header className="flex items-center justify-between border-b-4 border-emerald-500 pb-2">
//         <div>
//           <h1 className="text-lg font-black">Factory cut list · {quoteNo}</h1>
//           <p className="text-[11px] text-slate-600">{cutList.panels.reduce((total, panel) => total + panel.quantity, 0)} panels · {cutList.totalSheets} sheets of 2440 × 1220 mm · sizes in mm</p>
//         </div>
//         <button type="button" onClick={downloadCsv} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 print:hidden">
//           <Download size={14} aria-hidden="true" /> CSV for the panel saw
//         </button>
//       </header>

//       <section>
//         <h2 className="mb-1 text-sm font-extrabold">Boards</h2>
//         <table className="w-full border-collapse">
//           <thead><tr className="text-left text-[10px] uppercase text-slate-500"><th className="py-1">Board</th><th className="py-1 text-right">Panels</th><th className="py-1 text-right">Sheets</th><th className="py-1 text-right">Yield</th><th className="py-1 text-right">Edge band</th></tr></thead>
//           <tbody>
//             {cutList.boards.map((board) => (
//               <tr key={board.materialName} className="border-t border-slate-100">
//                 <td className="py-1 font-medium">{board.materialName}</td>
//                 <td className="py-1 text-right tabular-nums">{board.panelCount}</td>
//                 <td className="py-1 text-right font-bold tabular-nums">{board.sheets.length}</td>
//                 <td className="py-1 text-right tabular-nums">{Math.round(board.yield * 100)}%</td>
//                 <td className="py-1 text-right tabular-nums">{board.edgeBandingMetres} m</td>
//               </tr>
//             ))}
//           </tbody>
//         </table>
//         {/* <p className="mt-1 text-[10.5px] text-slate-500">Strip nesting with 4 mm saw cut and 10 mm trim; a CNC optimiser usually needs a little less. Add your usual spare.</p> */}
//         {/* ///////////////////CHAGNES STARTED////////////////////////////////// */}
//         <p className="mt-1 text-[10.5px] text-slate-500">Each furniture is nested on its own sheets (strip nesting, 4 mm saw cut, 10 mm trim) and the whole sheets are added up, wastage included. The same sheet counts are used in the BOQ, project cost and quote.</p>
//         {/* /////////////////////CHAGNES ENDED/////////////////////////////////// */}
//       </section>

//       {/* ///////////////////CHAGNES STARTED////////////////////////////////// */}
//       <section className="break-inside-avoid">
//         <h2 className="mb-1 text-sm font-extrabold">Sheets per furniture</h2>
//         <table className="w-full border-collapse text-[11px]">
//           <thead><tr className="text-left text-[10px] uppercase text-slate-500"><th className="py-1">Furniture</th><th className="py-1">Board</th><th className="py-1 text-right">Panels sqft</th><th className="py-1 text-right">Sheets</th><th className="py-1 text-right">Sheet sqft</th></tr></thead>
//           <tbody>
//             {cutList.units.map((unit) => (
//               <tr key={`${unit.itemKey}-${unit.boardRole}-${unit.materialName}`} className="border-t border-slate-100">
//                 <td className="py-0.5"><span className="font-semibold">{unit.roomName} {unit.unitCode}</span> {unit.unitName}</td>
//                 <td className="py-0.5">{unit.materialName}<span className="block text-[10px] text-slate-500">{unit.boardRole === "backPanel" ? "Back panel" : "Carcass"} · {unit.thickness} mm</span></td>
//                 <td className="py-0.5 text-right tabular-nums">{unit.panelSquareFeet}</td>
//                 <td className="py-0.5 text-right font-bold tabular-nums">{unit.sheetCount}</td>
//                 <td className="py-0.5 text-right tabular-nums">{unit.sheetSquareFeet}</td>
//               </tr>
//             ))}
//             <tr className="border-t-2 border-slate-300 font-bold">
//               <td className="py-1" colSpan={3}>Whole house</td>
//               <td className="py-1 text-right tabular-nums">{cutList.units.reduce((total, unit) => total + unit.sheetCount, 0)}</td>
//               <td className="py-1 text-right tabular-nums">{cutList.units.reduce((total, unit) => total + unit.sheetSquareFeet, 0)}</td>
//             </tr>
//           </tbody>
//         </table>
//       </section>
//       {/* /////////////////////CHAGNES ENDED/////////////////////////////////// */}

//       {cutList.boards.map((board) => (
//         <section key={`${board.materialName}-sheets`} className="break-inside-avoid">
//           <h3 className="mb-1 text-xs font-bold">{board.materialName}</h3>
//           <div className="grid grid-cols-2 gap-2">{board.sheets.map((sheet, index) => <SheetDiagram key={index} sheet={sheet} sheetNumber={index + 1} />)}</div>
//         </section>
//       ))}

//       <section>
//         <h2 className="mb-1 text-sm font-extrabold">Panels</h2>
//         <table className="w-full border-collapse text-[11px]">
//           <thead><tr className="text-left text-[10px] uppercase text-slate-500"><th className="py-1">Unit · part</th><th className="py-1 text-right">L × W × T</th><th className="py-1 text-right">Qty</th><th className="py-1 text-right">Band</th></tr></thead>
//           <tbody>
//             {cutList.panels.map((panel, index) => (
//               <tr key={index} className="border-t border-slate-100">
//                 <td className="py-0.5"><span className="font-semibold">{panel.roomName} {panel.unitCode}</span> {panel.partName}<span className="block text-[10px] text-slate-500">{panel.materialName}</span></td>
//                 <td className="whitespace-nowrap py-0.5 text-right tabular-nums">{panel.length} × {panel.width} × {panel.thickness}</td>
//                 <td className="py-0.5 text-right tabular-nums">{panel.quantity}</td>
//                 <td className="whitespace-nowrap py-0.5 text-right tabular-nums">{panel.bandedLongEdges}L {panel.bandedShortEdges}S</td>
//               </tr>
//             ))}
//           </tbody>
//         </table>
//       </section>

//       <section className="break-inside-avoid">
//         <h2 className="mb-1 text-sm font-extrabold">Shutters and drawer fronts</h2>
//         <p className="mb-1 text-[10.5px] text-slate-500">In-house ones are already in the panels and sheets above; vendor ones are to be ordered. Which finishes are made in-house is set in Studio settings.</p>
//         <table className="w-full border-collapse text-[11px]">
//           <thead><tr className="text-left text-[10px] uppercase text-slate-500"><th className="py-1">Unit</th><th className="py-1">Finish</th><th className="py-1">By</th><th className="py-1 text-right">H × W</th><th className="py-1 text-right">Qty</th></tr></thead>
//           <tbody>
//             {cutList.shutters.map((line, index) => (
//               <tr key={index} className="border-t border-slate-100">
//                 <td className="py-0.5 font-semibold">{line.roomName} {line.unitCode}</td>
//                 <td className="py-0.5"><span className="mr-1 inline-block h-2.5 w-2.5 rounded-sm border border-black/20 align-middle" style={{ backgroundColor: line.colour }} />{line.finishName}{line.brandName ? ` · ${line.brandName}` : ""}{line.kind === "drawerFront" ? " (drawer front)" : ""}</td>
//                 <td className={`py-0.5 font-semibold ${line.madeBy === "inHouse" ? "text-emerald-700" : "text-sky-700"}`}>{line.madeBy === "inHouse" ? "In-house" : "Vendor"}</td>
//                 <td className="whitespace-nowrap py-0.5 text-right tabular-nums">{line.height} × {line.width}</td>
//                 <td className="py-0.5 text-right tabular-nums">{line.quantity}</td>
//               </tr>
//             ))}
//           </tbody>
//         </table>
//       </section>

//       <section className="break-inside-avoid">
//         <h2 className="mb-1 text-sm font-extrabold">Hardware and accessories</h2>
//         <table className="w-full border-collapse text-[11px]">
//           <tbody>
//             {cutList.hardware.map((line) => (
//               <tr key={line.itemName} className="border-t border-slate-100">
//                 <td className="py-0.5 font-medium">{line.itemName}<span className="block text-[10px] text-slate-500">{line.usedIn.join(", ")}</span></td>
//                 <td className="whitespace-nowrap py-0.5 text-right font-bold tabular-nums">{line.quantity} {line.unitName}</td>
//               </tr>
//             ))}
//           </tbody>
//         </table>
//       </section>
//     </article>
//   );
// };






//  md sir version


import { Download } from "lucide-react";
import type { CutList, SheetLayout } from "../../production/cutList";
import { cutListToCsv, SHEET_LENGTH, SHEET_WIDTH } from "../../production/cutList";

const SHEET_COLOURS = ["#FDE68A", "#BFDBFE", "#FBCFE8", "#BBF7D0", "#DDD6FE", "#FED7AA"];

/** One sheet, drawn to scale with each piece labelled. */
const SheetDiagram = ({ sheet, sheetNumber }: { sheet: SheetLayout; sheetNumber: number }) => (
  <figure className="break-inside-avoid">
    <svg viewBox={`0 0 ${SHEET_LENGTH} ${SHEET_WIDTH}`} className="h-auto w-full rounded border border-slate-400 bg-slate-100" role="img" aria-label={`Sheet ${sheetNumber} layout`}>
      {sheet.pieces.map((piece, index) => (
        <g key={`${piece.label}-${index}`}>
          <rect x={piece.x} y={piece.y} width={piece.length} height={piece.width} fill={SHEET_COLOURS[index % SHEET_COLOURS.length]} stroke="#334155" strokeWidth={4} />
          {piece.length > 260 && piece.width > 90 && (
            <text x={piece.x + piece.length / 2} y={piece.y + piece.width / 2 + 18} textAnchor="middle" fontSize={Math.min(54, piece.width / 2.4)} fontFamily="system-ui, sans-serif" fill="#0F172A">
              {`${piece.label} ${Math.round(piece.length)}×${Math.round(piece.width)}`}
            </text>
          )}
        </g>
      ))}
    </svg>
    <figcaption className="mt-0.5 text-[10px] text-slate-500">Sheet {sheetNumber} · {Math.round((sheet.usedArea / (SHEET_LENGTH * SHEET_WIDTH)) * 100)}% used</figcaption>
  </figure>
);

/** The factory pack: boards and sheets, panel list, shutters for the finish vendor, hardware. */
export const CutListDocument = ({ cutList, quoteNo }: { cutList: CutList; quoteNo: string }) => {
  const downloadCsv = () => {
    const url = URL.createObjectURL(new Blob([cutListToCsv(cutList)], { type: "text/csv" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `${quoteNo}-cut-list.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };
  if (cutList.panels.length === 0) return <p className="rounded-lg bg-white p-4 text-sm text-slate-600">No modular units in this studio yet.</p>;
  return (
    <article className="mx-auto max-w-[210mm] space-y-4 bg-white p-6 text-[12px] text-slate-900 print:p-0">
      <header className="flex items-center justify-between border-b-4 border-emerald-500 pb-2">
        <div>
          <h1 className="text-lg font-black">Factory cut list · {quoteNo}</h1>
          <p className="text-[11px] text-slate-600">{cutList.panels.reduce((total, panel) => total + panel.quantity, 0)} panels · {cutList.totalSheets} sheets of 2440 × 1220 mm · sizes in mm</p>
        </div>
        <button type="button" onClick={downloadCsv} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 print:hidden">
          <Download size={14} aria-hidden="true" /> CSV for the panel saw
        </button>
      </header>

      <section>
        <h2 className="mb-1 text-sm font-extrabold">Boards</h2>
        <table className="w-full border-collapse">
          <thead><tr className="text-left text-[10px] uppercase text-slate-500"><th className="py-1">Board</th><th className="py-1 text-right">Panels</th><th className="py-1 text-right">Sheets</th><th className="py-1 text-right">Yield</th><th className="py-1 text-right">Edge band</th></tr></thead>
          <tbody>
            {cutList.boards.map((board) => (
              <tr key={board.materialName} className="border-t border-slate-100">
                <td className="py-1 font-medium">{board.materialName}</td>
                <td className="py-1 text-right tabular-nums">{board.panelCount}</td>
                {/* /////////////////////////////CHANGES STARTED///////////////////////////////////// */}
                {/* <td className="py-1 text-right font-bold tabular-nums">{board.sheets.length}</td> */}
                <td className="py-1 text-right font-bold tabular-nums">{board.sheetCount}</td>
                {/* //////////////////////////////CHAGNES ENDED//////////////////////////////////////// */}
                <td className="py-1 text-right tabular-nums">{Math.round(board.yield * 100)}%</td>
                <td className="py-1 text-right tabular-nums">{board.edgeBandingMetres} m</td>
              </tr>
            ))}
          </tbody>
        </table>
        {/* <p className="mt-1 text-[10.5px] text-slate-500">Strip nesting with 4 mm saw cut and 10 mm trim; a CNC optimiser usually needs a little less. Add your usual spare.</p> */}
        <p className="mt-1 text-[10.5px] text-slate-500">Each furniture is nested on its own sheets (strip nesting, 4 mm saw cut, 10 mm trim) and the whole sheets are added up, wastage included. The same sheet counts are used in the BOQ, project cost and quote.</p>
      </section>

      <section className="break-inside-avoid">
        <h2 className="mb-1 text-sm font-extrabold">Sheets per furniture</h2>
        <table className="w-full border-collapse text-[11px]">
          <thead><tr className="text-left text-[10px] uppercase text-slate-500"><th className="py-1">Furniture</th><th className="py-1">Board</th><th className="py-1 text-right">Panels sqft</th><th className="py-1 text-right">Sheets</th><th className="py-1 text-right">Sheet sqft</th></tr></thead>
          <tbody>
            {cutList.units.map((unit) => (
              <tr key={`${unit.itemKey}-${unit.boardRole}-${unit.materialName}`} className="border-t border-slate-100">
                <td className="py-0.5"><span className="font-semibold">{unit.roomName} {unit.unitCode}</span> {unit.unitName}</td>
                <td className="py-0.5">{unit.materialName}<span className="block text-[10px] text-slate-500">{unit.boardRole === "backPanel" ? "Back panel" : "Carcass"} · {unit.thickness} mm</span></td>
                <td className="py-0.5 text-right tabular-nums">{unit.panelSquareFeet}</td>
                {/* /////////////////////////////CHANGES STARTED///////////////////////////////////// */}
                {/* <td className="py-0.5 text-right font-bold tabular-nums">{unit.sheetCount}</td> */}
                <td className="py-0.5 text-right font-bold tabular-nums">{unit.sheetCount}{unit.isTyped && <span className="block text-[10px] font-semibold text-orange-700">typed by hand · nesting needs {unit.calculatedSheetCount}</span>}</td>
                {/* //////////////////////////////CHAGNES ENDED//////////////////////////////////////// */}
                <td className="py-0.5 text-right tabular-nums">{unit.sheetSquareFeet}</td>
              </tr>
            ))}
            <tr className="border-t-2 border-slate-300 font-bold">
              <td className="py-1" colSpan={3}>Whole house</td>
              <td className="py-1 text-right tabular-nums">{cutList.units.reduce((total, unit) => total + unit.sheetCount, 0)}</td>
              <td className="py-1 text-right tabular-nums">{cutList.units.reduce((total, unit) => total + unit.sheetSquareFeet, 0)}</td>
            </tr>
          </tbody>
        </table>
      </section>

      {cutList.boards.map((board) => (
        <section key={`${board.materialName}-sheets`} className="break-inside-avoid">
          <h3 className="mb-1 text-xs font-bold">{board.materialName}</h3>
          <div className="grid grid-cols-2 gap-2">{board.sheets.map((sheet, index) => <SheetDiagram key={index} sheet={sheet} sheetNumber={index + 1} />)}</div>
        </section>
      ))}

      <section>
        <h2 className="mb-1 text-sm font-extrabold">Panels</h2>
        <table className="w-full border-collapse text-[11px]">
          <thead><tr className="text-left text-[10px] uppercase text-slate-500"><th className="py-1">Unit · part</th><th className="py-1 text-right">L × W × T</th><th className="py-1 text-right">Qty</th><th className="py-1 text-right">Band</th></tr></thead>
          <tbody>
            {cutList.panels.map((panel, index) => (
              <tr key={index} className="border-t border-slate-100">
                <td className="py-0.5"><span className="font-semibold">{panel.roomName} {panel.unitCode}</span> {panel.partName}<span className="block text-[10px] text-slate-500">{panel.materialName}</span></td>
                <td className="whitespace-nowrap py-0.5 text-right tabular-nums">{panel.length} × {panel.width} × {panel.thickness}</td>
                <td className="py-0.5 text-right tabular-nums">{panel.quantity}</td>
                <td className="whitespace-nowrap py-0.5 text-right tabular-nums">{panel.bandedLongEdges}L {panel.bandedShortEdges}S</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="break-inside-avoid">
        <h2 className="mb-1 text-sm font-extrabold">Shutters and drawer fronts</h2>
        <p className="mb-1 text-[10.5px] text-slate-500">In-house ones are already in the panels and sheets above; vendor ones are to be ordered. Which finishes are made in-house is set in Studio settings.</p>
        <table className="w-full border-collapse text-[11px]">
          <thead><tr className="text-left text-[10px] uppercase text-slate-500"><th className="py-1">Unit</th><th className="py-1">Finish</th><th className="py-1">By</th><th className="py-1 text-right">H × W</th><th className="py-1 text-right">Qty</th></tr></thead>
          <tbody>
            {cutList.shutters.map((line, index) => (
              <tr key={index} className="border-t border-slate-100">
                <td className="py-0.5 font-semibold">{line.roomName} {line.unitCode}</td>
                <td className="py-0.5"><span className="mr-1 inline-block h-2.5 w-2.5 rounded-sm border border-black/20 align-middle" style={{ backgroundColor: line.colour }} />{line.finishName}{line.brandName ? ` · ${line.brandName}` : ""}{line.kind === "drawerFront" ? " (drawer front)" : ""}</td>
                <td className={`py-0.5 font-semibold ${line.madeBy === "inHouse" ? "text-emerald-700" : "text-sky-700"}`}>{line.madeBy === "inHouse" ? "In-house" : "Vendor"}</td>
                <td className="whitespace-nowrap py-0.5 text-right tabular-nums">{line.height} × {line.width}</td>
                <td className="py-0.5 text-right tabular-nums">{line.quantity}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="break-inside-avoid">
        <h2 className="mb-1 text-sm font-extrabold">Hardware and accessories</h2>
        <table className="w-full border-collapse text-[11px]">
          <tbody>
            {cutList.hardware.map((line) => (
              <tr key={line.itemName} className="border-t border-slate-100">
                <td className="py-0.5 font-medium">{line.itemName}<span className="block text-[10px] text-slate-500">{line.usedIn.join(", ")}</span></td>
                <td className="whitespace-nowrap py-0.5 text-right font-bold tabular-nums">{line.quantity} {line.unitName}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </article>
  );
};


