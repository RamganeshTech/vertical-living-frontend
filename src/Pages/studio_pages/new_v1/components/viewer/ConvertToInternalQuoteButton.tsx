// my version



// ConvertToInternalQuoteButton.tsx  (NEW FILE)
/**
 * "Convert to internal quote": shows what the internal quote will hold (preview from the backend), then creates it.
 * It reads the SAVED studio, so the button waits until there are no unsaved changes.
 */
import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { AlertTriangle, CheckCircle2, FileOutput, Loader2, X } from "lucide-react";
import { useCreateInternalQuote, useInternalQuotePreview } from "../../hooks/useStudioApi";
import type { InternalQuoteSource } from "../../hooks/useStudioApi";

import type { StudioInternalQuoteResult } from "../../api/studioApi";

import { formatIndianRupees } from "../../utils/studioFormatters";
import { notifyStudioError, notifyStudioSuccess } from "../../utils/studioNotifications";
// The same carpenter rate the internal quote page uses (labour rate configuration, category "plywood").
import { useGetSingleLabourCostByCategoryName } from "../../../../../apiList/Quote Api/RateConfig Api/labourRateconfigApi";


const QUOTE_CATEGORIES = [
  { value: "residential", label: "Residential" },
  { value: "commercial", label: "Commercial" },
] as const;

interface ConvertToInternalQuoteButtonProps {
  studioId: string;
  quoteNo: string;
  hasUnsavedChanges: boolean;
  /** "variant": studioId is a saved variation's id (client studio single page). Default "studio". */
  source?: InternalQuoteSource;
}

// export const ConvertToInternalQuoteButton = ({ studioId, quoteNo, hasUnsavedChanges }: ConvertToInternalQuoteButtonProps) => {
export const ConvertToInternalQuoteButton = ({ studioId, quoteNo, hasUnsavedChanges, source = "studio" }: ConvertToInternalQuoteButtonProps) => {
  const sourceName = source === "variant" ? "variation" : "studio";
  // The organisation is always read from the route, the same as the other studio pages.
  const { organizationId = "" } = useParams<{ organizationId: string }>();
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [quoteCategory, setQuoteCategory] = useState<string>("residential");
  const [created, setCreated] = useState<StudioInternalQuoteResult | null>(null);
  // const preview = useInternalQuotePreview(organizationId, studioId, isOpen && !created);
  // No rate is written in the code: it is read from the rate configuration and sent to the backend.
  const { data: carpenterDayRateData, isLoading: isLoadingCarpenterRate } = useGetSingleLabourCostByCategoryName({ organizationId, categoryName: "plywood" });
  const carpenterDayRate = Number(carpenterDayRateData) || 0;
  // const preview = useInternalQuotePreview(organizationId, studioId, isOpen && !created && !isLoadingCarpenterRate, carpenterDayRate);

  // const createMutation = useCreateInternalQuote(organizationId, studioId);

  const preview = useInternalQuotePreview(organizationId, studioId, isOpen && !created && !isLoadingCarpenterRate, carpenterDayRate, source);
  const createMutation = useCreateInternalQuote(organizationId, studioId, source);

  const isWorking = createMutation.isPending;

  const close = () => {
    if (isWorking) return;
    setIsOpen(false);
    // setCreated(null);
  };

  useEffect(() => {
    if (!isOpen) return;
    const closeOnEscape = (keyboardEvent: KeyboardEvent) => {
      if (keyboardEvent.key === "Escape" && !isWorking) {
        setIsOpen(false);
        //  setCreated(null);
      }
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [isOpen, isWorking]);

  const navigateToInternalQuote = () => {
    const internalQuoteId = created?.quote?._id;

    if (!organizationId || !internalQuoteId) {
      notifyStudioError(
        new Error("Internal quote ID is missing"),
        "Could not open the internal quote"
      );
      return;
    }

    // navigate(
    //   `/organizations/${organizationId}/projects/internalquote/single/${internalQuoteId}/basic`
    // );

    navigate(
      `/organizations/${organizationId}/projects/quotevariant/single/${internalQuoteId}`
    );
  };

  const create = () => {
    if (isWorking) return;
    // createMutation.mutate({ quoteCategory }, {
    createMutation.mutate({ quoteCategory, carpenterDayRate }, {

      onSuccess: (result) => {
        setCreated(result);
        notifyStudioSuccess("Internal quote created", `${result.quote.quoteNo ?? "Internal quote"} created from ${quoteNo}`);
      },
      onError: (createError) => notifyStudioError(createError, "Could not create the internal quote"),
    });
  };

  const shown = created ?? preview.data ?? null;
  const summary = shown?.summary;
  const rows: Array<[string, string]> = summary ? [
    [`Furniture (${summary.furnitureCount} units)`, formatIndianRupees(summary.furnitureTotal)],
    ["Wall finishes", formatIndianRupees(summary.wallsTotal)],
    ["Flooring", formatIndianRupees(summary.floorTotal)],
    ["False ceiling", formatIndianRupees(summary.ceilingTotal)],
    ["Doors and windows", formatIndianRupees(summary.openingsTotal)],
    ["Lighting", formatIndianRupees(summary.lightingTotal)],
    ["Electrical points", formatIndianRupees(summary.electricalTotal)],
    ["Decor", formatIndianRupees(summary.decorTotal)],
    ["Labour of other trades", formatIndianRupees(summary.siteLabourTotal)],
    // [`Profit on common materials${summary.commonProfitPercentage > 0 ? ` (${summary.commonProfitPercentage}%)` : ""}`, formatIndianRupees(summary.commonProfitAmount)],
    //////////////////////////CHAGNES STARTED//////////////////////////
    // Screen-shared with the client: no "profit" or margin % in this label (toggle or not).
    // [`Profit on common materials${summary.commonProfitPercentage > 0 ? ` (${summary.commonProfitPercentage}%)` : ""}`, formatIndianRupees(summary.commonProfitAmount)],
    ["Common materials", formatIndianRupees(summary.commonProfitAmount)],
    /////////////////////////////CHANGES ENDED//////////////////////////
  ] : [];
  // What is left of the difference after the profit on common materials (which the studio does not add): rounding only.
  const unexplainedDifference = summary ? summary.differenceFromStudio - summary.commonMaterialProfitNotInStudio : 0;

  return (
    <>
      <section className="rounded-xl border border-ash-light bg-white p-3">
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          disabled={hasUnsavedChanges}
          //////////////////CHANGES STARTED //////////////////////////
          title={(hasUnsavedChanges) ? "Save the studio first: the internal quote is made from the saved studio" : undefined}
          /////////////////////////CHGNES ENDED/////////////////////////
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-action-primary px-3 py-2 text-sm font-semibold text-white hover:bg-action-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
        >
          <FileOutput size={16} aria-hidden="true" /> Convert to internal quote
        </button>
        {/* <p className="mt-1.5 text-xs text-text-muted">
          {hasUnsavedChanges ? "Save your changes first. The internal quote is made from the saved studio." : "Copies the furniture of this saved studio into a new internal quote. Wall, floor, ceiling, door, window, light, electrical and decor materials and the other trades' labour go to its common materials."}
        </p> */}

        <p className="mt-1.5 text-xs text-text-muted">
          {hasUnsavedChanges ? "Save your changes first. The internal quote is made from the saved studio." : `Copies the furniture of this saved ${sourceName} into a new internal quote. Wall, floor, ceiling, door, window, light, electrical and decor materials and the other trades' labour go to its common materials.`}
        </p>
      </section>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true" aria-labelledby="studio-internal-quote-title">
          <div className="flex max-h-[90vh] w-full max-w-lg flex-col rounded-2xl bg-white shadow-xl">
            <div className="flex items-start gap-3 border-b border-ash-light p-5">
              <div className="min-w-0 flex-1">
                <h2 id="studio-internal-quote-title" className="text-lg font-bold text-text-strong">
                  {created ? `Internal quote ${created.quote.quoteNo ?? ""} created` : "Convert to internal quote"}
                </h2>
                <p className="mt-0.5 text-sm text-text-muted">
                  {/* {created ? `Made from studio ${quoteNo}. You can find it in Internal quotes.` : `From the saved studio ${quoteNo}. The studio itself is not changed.`} */}
                  {/* //////////////////////////////CHANGES STARTED//////////////////////////// */}
                  {created ? `Made from ${sourceName} ${quoteNo}. You can find it in Internal quotes.` : `From the saved ${sourceName} ${quoteNo}. The ${sourceName} itself is not changed.`}
                  {/* ///////////////////////////////CHAGNES ENDED//////////////////////////////////// */}

                </p>
              </div>
              <button type="button" onClick={close} disabled={isWorking}
                //////////////////CHANGES STARTED //////////////////////////
                title={(isWorking) ? "Please wait: the internal quote is being created" : undefined}
                /////////////////////////CHGNES ENDED/////////////////////////
                className="rounded-lg p-1 text-text-soft hover:bg-ash-lighter" aria-label="Close">
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-5 text-sm">
              {!shown && preview.isLoading && (
                <p className="flex items-center gap-2 text-text-muted"><Loader2 size={16} className="animate-spin" aria-hidden="true" /> Preparing the internal quote…</p>
              )}
              {!shown && preview.isError && (
                <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-red-800">{preview.error?.message || "Could not prepare the internal quote."}</p>
              )}

              {created && (
                <p className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 font-semibold text-emerald-900">
                  <CheckCircle2 size={16} aria-hidden="true" /> Saved as {created.quote.quoteNo ?? "a new internal quote"}
                </p>
              )}

              {summary && (
                <>
                  <ul className="divide-y divide-ash-light rounded-lg border border-ash-light">
                    {rows.map(([label, amount]) => (
                      <li key={label} className="flex justify-between gap-3 px-3 py-1.5">
                        <span className="text-text-main">{label}</span>
                        <span className="tabular-nums text-text-strong">{amount}</span>
                      </li>
                    ))}
                    <li className="flex justify-between gap-3 bg-ash-lighter px-3 py-2 font-bold text-text-strong">
                      <span>Internal quote total (before GST)</span>
                      <span className="tabular-nums">{formatIndianRupees(summary.grandTotal)}</span>
                    </li>

                    {summary.gstPercent > 0 && (
                      <>
                        <li className="flex justify-between gap-3 px-3 py-1.5">
                          <span className="text-text-main">GST ({summary.gstPercent}%)</span>
                          <span className="tabular-nums text-text-strong">{formatIndianRupees(summary.gstAmount)}</span>
                        </li>
                        <li className="flex justify-between gap-3 bg-emerald-50 px-3 py-2 font-bold text-emerald-900">
                          <span>Grand total (with GST)</span>
                          <span className="tabular-nums">{formatIndianRupees(summary.grandTotalWithGst)}</span>
                        </li>
                      </>
                    )}
                    
                  </ul>

                  <p className="text-xs text-text-muted">
                    Plywood {summary.plywoodSheets} sheets · laminate {summary.laminateSheets} sheets · furniture carpentry {summary.carpenterDays} carpenter-days.
                  </p>
                  <p className="text-xs text-text-muted">
                    Studio total before GST: {formatIndianRupees(summary.studioSubtotal)}.
                    {/* {summary.commonMaterialProfitNotInStudio > 0 ? ` The internal quote is higher by ${formatIndianRupees(summary.commonMaterialProfitNotInStudio)}: profit on wall, floor, ceiling, door, window, light, electrical and decor materials, which the studio price does not add.` : ""} */}

                    {/* //////////////////////////CHAGNES STARTED////////////////////////// */}
                    {/* {summary.commonMaterialProfitNotInStudio > 0 ? ` The internal quote is higher by ${formatIndianRupees(summary.commonMaterialProfitNotInStudio)}: profit on wall, floor, ceiling, door, window, light, electrical and decor materials, which the studio price does not add.` : ""} */}
                    {summary.commonMaterialProfitNotInStudio > 0 ? ` The internal quote is higher by ${formatIndianRupees(summary.commonMaterialProfitNotInStudio)} on the common materials (wall, floor, ceiling, door, window, light, electrical and decor), which the studio price does not add.` : ""}
                    {/* /////////////////////////////CHANGES ENDED////////////////////////// */}

                    {Math.abs(unexplainedDifference) > 50 ? ` Other difference from the studio: ${formatIndianRupees(unexplainedDifference)}.` : ""}
                  </p>
                </>
              )}

              {shown && shown.warnings.length > 0 && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                  <p className="flex items-center gap-1.5 font-semibold"><AlertTriangle size={14} aria-hidden="true" /> Please check</p>
                  <ul className="mt-1 list-disc space-y-0.5 pl-5">
                    {shown.warnings.map((warning) => <li key={warning}>{warning}</li>)}
                  </ul>
                </div>
              )}

              {!created && shown && (
                <label className="block">
                  <span className="text-xs font-semibold text-text-main">Quote category</span>
                  <select value={quoteCategory} onChange={(changeEvent) => setQuoteCategory(changeEvent.currentTarget.value)} disabled={isWorking} className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-sm">
                    {QUOTE_CATEGORIES.map((category) => <option key={category.value} value={category.value}>{category.label}</option>)}
                  </select>
                </label>
              )}
            </div>

            {/* <div className="flex items-center justify-between gap-2 border-t border-ash-light p-4">
              <p className="text-xs text-text-muted">{created ? "" : "Every click on Create makes a new internal quote."}</p>
              <div className="flex gap-2">
                <button type="button" onClick={close} disabled={isWorking}
                  //////////////////CHANGES STARTED //////////////////////////
                  title={(isWorking) ? "Please wait: the internal quote is being created" : undefined}
                  /////////////////////////CHGNES ENDED/////////////////////////
                  className="rounded-lg border border-ash-light px-4 py-2 text-sm font-semibold text-text-main hover:bg-ash-lighter">
                  {created ? "Close" : "Cancel"}
                </button>
                {!created && (
                  <button type="button" onClick={create} disabled={isWorking || !preview.data || preview.data.summary.furnitureCount === 0}
                    //////////////////CHANGES STARTED //////////////////////////
                    title={(isWorking || !preview.data || preview.data.summary.furnitureCount === 0) ? isWorking ? "Please wait: the internal quote is being created" : !preview.data ? "Loading the preview…" : "This studio has no furniture to convert" : undefined}
                    /////////////////////////CHGNES ENDED/////////////////////////
                    className="inline-flex items-center gap-1.5 rounded-lg bg-action-primary px-4 py-2 text-sm font-semibold text-white hover:bg-action-primary-hover disabled:opacity-60">
                    {isWorking && <Loader2 size={14} className="animate-spin" aria-hidden="true" />}
                    {isWorking ? "Creating…" : "Create internal quote"}
                  </button>
                )}
              </div>
            </div> */}


            <div className="flex items-center justify-between gap-2 border-t border-ash-light p-4">
              <p className="text-xs text-text-muted">
                {created
                  ? "Your internal quote is ready."
                  : "Every click on Create makes a new internal quote."}
              </p>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={close}
                  disabled={isWorking}
                  //////////////////CHANGES STARTED //////////////////////////
                  title={(isWorking) ? "Please wait: the internal quote is being created" : undefined}
                  /////////////////////////CHGNES ENDED/////////////////////////
                  className="rounded-lg border border-ash-light px-4 py-2 text-sm font-semibold text-text-main hover:bg-ash-lighter"
                >
                  {created ? "Close" : "Cancel"}
                </button>

                {created ? (
                  <button
                    type="button"
                    onClick={navigateToInternalQuote}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-action-primary px-4 py-2 text-sm font-semibold text-white hover:bg-action-primary-hover"
                  >
                    Open In Quote Variant
                    <FileOutput size={16} aria-hidden="true" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={create}
                    disabled={
                      isWorking ||
                      !preview.data ||
                      preview.data.summary.furnitureCount === 0
                    }
                    //////////////////CHANGES STARTED //////////////////////////
                    title={(isWorking || !preview.data || preview.data.summary.furnitureCount === 0) ? isWorking ? "Please wait: the internal quote is being created" : !preview.data ? "Loading the preview…" : "This studio has no furniture to convert" : undefined}
                    /////////////////////////CHGNES ENDED/////////////////////////
                    className="inline-flex items-center gap-1.5 rounded-lg bg-action-primary px-4 py-2 text-sm font-semibold text-white hover:bg-action-primary-hover disabled:opacity-60"
                  >
                    {isWorking && (
                      <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                    )}
                    {isWorking ? "Creating…" : "Create internal quote"}
                  </button>
                )}
              </div>
            </div>

          </div>
        </div>
      )}
    </>
  );
};
