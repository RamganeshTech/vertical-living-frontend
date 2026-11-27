import { useState } from "react";
import { FileUp, Loader2, X } from "lucide-react";
import { PRICE_UNIT_LABELS, RATE_DEFINITION_BY_KEY, RATE_DEFINITIONS, RATE_GROUPS } from "../../catalog/rateCatalog";
import type { StudioEditor } from "../../hooks/useStudioEditor";
import { readPriceListFile } from "../../pricing/priceListReader";
import type { PriceListRow } from "../../pricing/priceListReader";
import type { StudioRateForSave } from "../../types/studioApi.types";
import { formatIndianRupees } from "../../utils/studioFormatters";
import { notifyStudioError } from "../../utils/studioNotifications";

interface MatchedRow extends PriceListRow {
  rateKey: string;
  isApplied: boolean;
}

/**
 * Reads a vendor price list in the browser, suggests a Studio rate for each priced row, and lets the designer
 * confirm. Applying stores the file (CRM S3 upload) and the chosen rates as this studio's rates.
 */
export const PriceListImportDialog = ({ editor, onClose }: { editor: StudioEditor; onClose: () => void }) => {
  const [file, setFile] = useState<File | null>(null);
  const [rows, setRows] = useState<MatchedRow[]>([]);
  const [warning, setWarning] = useState("");
  const [isReading, setIsReading] = useState(false);

  const readFile = async (chosenFile: File) => {
    setFile(chosenFile);
    setIsReading(true);
    setWarning("");
    try {
      const result = await readPriceListFile(chosenFile);
      setRows(result.rows.map((row) => ({ ...row, rateKey: row.suggestedRateKey ?? "", isApplied: row.suggestedRateKey !== null })));
      setWarning(result.warning);
    } catch (readError) {
      notifyStudioError(readError, "Could not read this file");
      setRows([]);
    } finally {
      setIsReading(false);
    }
  };

  const chosen = rows.filter((row) => row.isApplied && row.rateKey);
  // One rate per key: when two rows point at the same rate, the later row wins (as listed).
  const ratesToApply: StudioRateForSave[] = [...new Map(chosen.map((row) => [row.rateKey, row])).values()].map((row) => ({
    rateKey: row.rateKey,
    rateConfigurationItemId: null,
    rateConfigurationItemName: `${file?.name ?? "Price list"}: ${row.itemName}`.slice(0, 200),
    unitPrice: row.unitPrice,
    unit: RATE_DEFINITION_BY_KEY.get(row.rateKey)?.unit ?? "piece",
    source: "priceList",
  }));
  const updateRow = (rowNumber: number, changes: Partial<MatchedRow>) => setRows((current) => current.map((row) => (row.rowNumber === rowNumber ? { ...row, ...changes } : row)));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3" role="dialog" aria-modal="true" aria-label="Read a price list">
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <header className="flex items-center justify-between bg-gradient-to-r from-emerald-600 to-teal-600 px-4 py-3 text-white">
          <h2 className="text-base font-bold">Read a vendor price list</h2>
          <button type="button" onClick={onClose} className="rounded-lg p-1 hover:bg-white/20" aria-label="Close"><X size={18} aria-hidden="true" /></button>
        </header>
        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
          <label className="flex cursor-pointer flex-col items-center gap-1.5 rounded-xl border-2 border-dashed border-emerald-300 bg-emerald-50/50 px-4 py-5 text-center hover:bg-emerald-50">
            <FileUp size={26} className="text-emerald-600" aria-hidden="true" />
            <span className="text-sm font-semibold text-text-strong">{file ? file.name : "Choose an Excel, CSV or PDF price list"}</span>
            <span className="text-[11px] text-text-muted">Excel (.xlsx), CSV or a PDF with text. Old .xls: save as .xlsx first. Scanned PDFs cannot be read.</span>
            <input type="file" accept=".xlsx,.xls,.csv,.tsv,.txt,.pdf,text/csv,application/pdf,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" className="sr-only" onChange={(changeEvent) => { const chosenFile = changeEvent.target.files?.[0]; if (chosenFile) void readFile(chosenFile); }} />
          </label>
          {isReading && <p className="flex items-center gap-2 text-sm text-text-muted"><Loader2 size={16} className="animate-spin" aria-hidden="true" /> Reading…</p>}
          {warning && <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">{warning}</p>}
          {rows.length > 0 && (
            <>
              <p className="text-xs text-text-muted">{rows.length} priced rows found, {rows.filter((row) => row.suggestedRateKey).length} matched automatically. Check each match; untick rows you do not want.</p>
              <ul className="space-y-1.5">
                {rows.map((row) => (
                  <li key={row.rowNumber} className={`rounded-lg border px-2.5 py-2 ${row.isApplied && row.rateKey ? "border-emerald-300 bg-emerald-50/40" : "border-ash-light"}`}>
                    <div className="flex items-start gap-2">
                      <input type="checkbox" className="mt-1" checked={row.isApplied} onChange={(changeEvent) => updateRow(row.rowNumber, { isApplied: changeEvent.target.checked })} aria-label={`Use row ${row.rowNumber}`} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2 text-xs">
                          <span className="font-medium text-text-main">{row.itemName}{row.sheetName ? <span className="ml-1 text-[10px] font-normal text-text-soft">({row.sheetName})</span> : null}</span>
                          <span className="shrink-0 font-semibold tabular-nums">{formatIndianRupees(row.unitPrice)}{row.unit ? `/${PRICE_UNIT_LABELS[row.unit]}` : ""}</span>
                        </div>
                        <select value={row.rateKey} onChange={(changeEvent) => updateRow(row.rowNumber, { rateKey: changeEvent.target.value, isApplied: changeEvent.target.value !== "" })} className="mt-1 w-full rounded-md border border-gray-300 px-1.5 py-1 text-[11px]" aria-label={`Studio rate for ${row.itemName}`}>
                          <option value="">Not used</option>
                          {RATE_GROUPS.map((group) => (
                            <optgroup key={group} label={group}>
                              {RATE_DEFINITIONS.filter((definition) => definition.group === group).map((definition) => (
                                <option key={definition.rateKey} value={definition.rateKey}>{definition.label} (/{PRICE_UNIT_LABELS[definition.unit]})</option>
                              ))}
                            </optgroup>
                          ))}
                        </select>
                        {row.rateKey && row.unit && RATE_DEFINITION_BY_KEY.get(row.rateKey)?.unit !== row.unit && <p className="mt-0.5 text-[10.5px] font-semibold text-amber-800">The list says per {PRICE_UNIT_LABELS[row.unit]}; this rate is per {PRICE_UNIT_LABELS[RATE_DEFINITION_BY_KEY.get(row.rateKey)?.unit ?? "piece"]}. Check before applying.</p>}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
        <footer className="flex items-center justify-between gap-2 border-t border-ash-light px-4 py-3">
          <span className="text-xs text-text-muted">{ratesToApply.length} rates will be set for this studio</span>
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="rounded-lg px-3 py-1.5 text-sm font-semibold text-text-muted hover:bg-ash-lighter">Cancel</button>
            <button
              type="button"
              disabled={!file || ratesToApply.length === 0 || editor.isApplyingPriceList}
              //////////////////CHANGES STARTED //////////////////////////
              title={(!file || ratesToApply.length === 0 || editor.isApplyingPriceList) ? !file ? "Choose a price list file first" : ratesToApply.length === 0 ? "No rates in this file to apply" : "Please wait: the rates are being applied" : undefined}
              /////////////////////////CHGNES ENDED/////////////////////////
              onClick={() => {
                if (!file) return;
                editor.applyPriceList(file, rows.length, ratesToApply);
                onClose();
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              {editor.isApplyingPriceList && <Loader2 size={14} className="animate-spin" aria-hidden="true" />} Apply {ratesToApply.length} rates
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
};
