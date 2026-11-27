
// MY VERSION

import { useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { ArrowLeft, FileText, Printer, Ruler, Scissors, UserRound } from "lucide-react";
import type { LucideIcon } from "lucide-react";
/////////////////////////////CHANGES STARTED/////////////////////////////////////
import type { StudioEditor } from "../hooks/useStudioEditor";
//////////////////////////////CHAGNES ENDED////////////////////////////////////////
import type { StudioDocument } from "../types/studioApi.types";
import { CutListDocument } from "../components/documents/CutListDocument";
import { CeilingPlanDrawing, FloorPlanDrawing, WallElevationDrawing } from "../components/documents/Drawings";
import { QuotationDetailsEditor } from "../components/documents/QuotationDetailsEditor";
import { QuotationDocument } from "../components/documents/QuotationDocument";
import { ServicesDocument } from "../components/documents/ServicesDocument";
import { quoteLabourBase } from "../pricing/clientQuotation";
import { useCrmClientProfile } from "../integration/crmProfiles";
import { mapStudioToEditorModel, WALL_LABEL_ORDER } from "../editor/editorModel";
import { useStudioSettings } from "../hooks/useStudioApi";
import { useStudioCompanyDetails } from "../integration/companyDetails";
import { useStudioRateConfiguration } from "../integration/rateConfiguration";
import type { LengthDisplayUnit } from "../planReader/lengthParsing";
import { collectSavedPrices, createRateResolver, priceStudio } from "../pricing/studioPricing";
import { furnitureLabourCostOf } from "../pricing/studioPricing";
import { buildCutList, DEFAULT_IN_HOUSE_SHUTTER_FINISHES } from "../production/cutList";
import { Modular2DPanel } from "../components/documents/Modular2D";
import { BOQDocument } from "../components/documents/BOQDocument";
import { ProjectCostDocument } from "../components/documents/Projectcostdocument";
import { useLabourEngineConfig } from "../labourEngine/labourEngineApi";
import { labourSettingsOf } from "../labourEngine/labourEngineCore";
import { routeForFurniture } from "../labourEngine/labourEngineCore";

import { LabourDaysSummary, LabourPlanSection } from "../labourEngine/LabourPlanSection";
import { useLabourPlan } from "../labourEngine/useLabourPlan";

type DocumentTab = "quotation" | "drawings" | "cutList" | "modular2d" | "boq" | "projectCost" | "services"

const TABS: { tab: DocumentTab; label: string; icon: LucideIcon }[] = [
  { tab: "quotation", label: "Quotation", icon: FileText },
  { tab: "drawings", label: "Drawings", icon: Ruler },
  { tab: "cutList", label: "Factory cut list", icon: Scissors },
  { tab: "modular2d", label: "Modular 2D", icon: Scissors },
  { tab: "boq", label: "BOQ", icon: Scissors },
  { tab: "projectCost", label: "Project cost", icon: Scissors },
  { tab: "services", label: "AC and fire", icon: Scissors },
];

/**
 * Printable documents of the saved studio: the client quotation, the drawings (floor plan, wall elevations with
 * electrical points, ceiling plan) and the factory cut list. "Print / PDF" uses the browser's print dialog (Save as PDF).
 */
// export const StudioDocumentsPage = () => {
/////////////////////////////CHANGES STARTED/////////////////////////////////////
// export const StudioDocumentsPage = ({ studio, onClose }: { studio: StudioDocument; onClose: () => void }) => {
// editor: the studio being edited. When given, every document is worked out from the unsaved changes on screen
// (the same pricing the Save button sends), so nothing changes when the user saves.
// export const StudioDocumentsPage = ({ studio, onClose, editor }: { studio: StudioDocument; onClose: () => void; editor?: StudioEditor }) => {
// isReadOnly: look only (client studio single page, a saved variation). The "Client, terms and schedule" editor is
// hidden: it saves to the studio, and a variation's quote data is not changed from that page.
export const StudioDocumentsPage = ({ studio, onClose, editor, isReadOnly = false }: { studio: StudioDocument; onClose: () => void; editor?: StudioEditor; isReadOnly?: boolean }) => {
//////////////////////////////CHAGNES ENDED////////////////////////////////////////

  const { organizationId = "", } = useParams<{ organizationId: string; }>();
  // const navigate = useNavigate();
  // const studioQuery = useStudio(organizationId, studioId);
  const company = useStudioCompanyDetails(organizationId);
  const rateConfiguration = useStudioRateConfiguration(organizationId);
  const [tab, setTab] = useState<DocumentTab>("quotation");
  const [showsRates, setShowsRates] = useState(true);
  const [isEditingDetails, setIsEditingDetails] = useState(false);
  const settings = useStudioSettings(organizationId).data;
  const inHouseFinishes = settings?.production.inHouseShutterFinishes ?? DEFAULT_IN_HOUSE_SHUTTER_FINISHES;
  const [displayUnit, setDisplayUnit] = useState<LengthDisplayUnit>("millimetre");
  // const studio = studioQuery.data;
  const crmClient = useCrmClientProfile(organizationId, studio?.projectId ?? null);

  // Labour Engine settings first: the documents need each unit's build route and the factory fabrication rates.
  const labourEngineConfig = useLabourEngineConfig(organizationId);
  const labourSettings = useMemo(() => labourSettingsOf(studio.labourPlan), [studio.labourPlan]);
  // The saved prices are printed as saved: every line keeps its stored price (the engine runs "locked" against itself).
/////////////////////////////CHANGES STARTED/////////////////////////////////////
  // const documents = useMemo(() => {
  // The saved studio (when the page is opened without the editor).
  const savedDocuments = useMemo(() => {
//////////////////////////////CHAGNES ENDED////////////////////////////////////////
    // if (!studio) return null;
    const editorStudio = mapStudioToEditorModel(studio);
    const priced = priceStudio(editorStudio.rooms, {
      resolveRate: createRateResolver(editorStudio.studioRates, rateConfiguration.items),
      settings: editorStudio.pricingSettings,
      isLocked: true,
      savedPrices: collectSavedPrices(studio.rooms),
      // Printed as saved: each module keeps the labour stored in its price (Labour Engine or the earlier sq ft rate).
      // moduleLabourCost: (item) => item.labourCost ?? 0,

      moduleLabourCost: (item) => furnitureLabourCostOf(item), // read from the labour object
      // moduleLabourCost: (item) => item.labourCost ?? 0,
      labourPlanBase: studio.labourPlan?.latestRecord?.labourCost ?? null,
      hubMaterialPercentage: studio.hub?.materialPercentage ?? 0,
      hubLabourPercentage: studio.hub?.labourPercentage ?? 0,
      // Sheets from the cut list, and factory fabrication (saved rate while the prices are locked).
      inHouseShutterFinishes: inHouseFinishes,
      factoryFabrication: labourEngineConfig.config.factoryFabrication ?? null,
      routeOf: (item) => routeForFurniture(item, labourEngineConfig.config, labourSettings),
      //////////////////////////CHAGNES STARTED//////////////////////////
      // Quote tab switch off: no factory fabrication in the cut list, BOQ, project cost or quotation.
      isFabricationCostEnabled: editorStudio.isFabricationCostEnabled,
      /////////////////////////////CHANGES ENDED//////////////////////////
    });
    return { rooms: priced.rooms, quote: priced.quote, cutList: buildCutList(priced.rooms, inHouseFinishes) };
  // }, [studio, rateConfiguration.items, inHouseFinishes]);
  }, [studio, rateConfiguration.items, inHouseFinishes, labourEngineConfig.config, labourSettings]);

  // if (studioQuery.isLoading || !studio || !documents) {
  //   return (
  //     <div className="flex min-h-[60vh] items-center justify-center text-sm text-text-muted">
  //       {studioQuery.isError ? "Could not load this studio." : <Loader2 size={22} className="animate-spin" aria-label="Loading" />}
  //     </div>
  //   );
  // }

  // Labour Engine plan of the saved design, for Project cost and the BOQ.
  // (moved above the documents)
  // const labourEngineConfig = useLabourEngineConfig(organizationId);
  // const labourSettings = useMemo(() => labourSettingsOf(studio.labourPlan), [studio.labourPlan]);
/////////////////////////////CHANGES STARTED/////////////////////////////////////
  // Live: the editor's priced draft, quote, Labour Engine plan and labour cost; else the saved studio.
  const livePricing = editor?.draft && editor.pricing ? editor.pricing : null;
  const liveDocuments = useMemo(
    () => (livePricing ? { rooms: livePricing.rooms, quote: livePricing.quote, cutList: buildCutList(livePricing.rooms, inHouseFinishes) } : null),
    [livePricing, inHouseFinishes],
  );
  const documents = liveDocuments ?? savedDocuments;
  // Quotation and project cost read margin, GST and hub % from the studio: the draft's when live.
  const documentStudio: StudioDocument = editor?.draft && liveDocuments
    ? { ...studio, pricingSettings: editor.draft.pricingSettings, hub: editor.draft.hub ?? studio.hub }
    : studio;
//////////////////////////////CHAGNES ENDED////////////////////////////////////////
  const savedLabourPlanResult = useLabourPlan(savedDocuments.rooms, labourEngineConfig.config, labourSettings);
  /////////////////////////////CHANGES STARTED/////////////////////////////////////
  // const labourPlanResult = useLabourPlan(documents.rooms, labourEngineConfig.config, labourSettings);
  const labourPlanResult = liveDocuments && editor ? { plan: editor.labour.plan, error: editor.labour.error } : savedLabourPlanResult;
  //////////////////////////////CHAGNES ENDED////////////////////////////////////////
  // The labour cost the quote was priced with (saved Labour Engine cost, else the furniture labour).
/////////////////////////////CHANGES STARTED/////////////////////////////////////
  // const labourBase = quoteLabourBase(documents.rooms, studio.labourPlan?.latestRecord?.labourCost);
  const labourBase = liveDocuments && editor ? editor.labourBase : quoteLabourBase(documents.rooms, studio.labourPlan?.latestRecord?.labourCost);
//////////////////////////////CHAGNES ENDED////////////////////////////////////////
  const isLabourFrozen = Boolean(studio.priceLock?.isLocked || studio.labourPlan?.isFrozen || studio.clientApproved);

  return (
    // <div className="min-h-screen bg-slate-100 print:bg-white">
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto bg-slate-100 print:bg-white">
      {/* <div className="flex min-h-0 flex-1 flex-col overflow-y-auto bg-slate-100 print:static print:block print:h-auto print:max-h-none print:overflow-visible print:bg-white">
       <div className="flex min-h-0 flex-1 flex-col overflow-y-auto bg-slate-100 print:bg-white"></div> */}
      {/* <style>{"@media print { @page { size: A4; margin: 12mm; } .drawing-sheet { page-break-inside: avoid; } }"}</style> */}
      {/*
      <style>{`
        @media print {
          @page { size: A4; margin: 12mm; }
          .drawing-sheet { page-break-inside: avoid; }

          /* app.css pins #quote-page with position:absolute, which pulls it out of
             document flow so the app-shell's fixed viewport height clips everything
             past one page. Override with higher specificity (not editing app.css). * /
          html body #quote-page {
            position: static !important;
            left: auto !important;
            top: auto !important;
            overflow: visible !important;
          }
          html, body {
            height: auto !important;
            overflow: visible !important;
          }
        }
      `}</style>
      */}
      {/*
        Print / save as PDF printed only the first page. The documents sit inside the studio screen, whose boxes
        are one screen high and scroll (overflow auto / hidden, flex, sticky). The printer gets the box, not the
        scrolled content, so everything after the first page was cut off.
        This style is only on this page (app.css is not touched). While printing:
          1. every box that CONTAINS the documents grows to its full length and stops clipping;
          2. everything beside the documents (top bars, room chips, 3D view, side panels) is not printed and takes
             no room, so the documents start at the top of page 1;
          3. #quote-page flows normally (app.css makes it position:absolute for the CRM quote page).
      */}
      <style>{`
        @media print {
          @page { size: A4; margin: 12mm; }
          .drawing-sheet { page-break-inside: avoid; }
          html, body {
            height: auto !important;
            min-height: 0 !important;
            max-height: none !important;
            overflow: visible !important;
          }
          body *:has(#quote-page) {
            display: block !important;
            position: static !important;
            height: auto !important;
            min-height: 0 !important;
            max-height: none !important;
            overflow: visible !important;
            transform: none !important;
            contain: none !important;
          }
          body *:not(:has(#quote-page)):not(#quote-page):not(#quote-page *) {
            display: none !important;
          }
          html body #quote-page {
            position: static !important;
            left: auto !important;
            top: auto !important;
            width: auto !important;
            height: auto !important;
            overflow: visible !important;
            visibility: visible !important;
          }
          #quote-page tr, #quote-page .break-inside-avoid { break-inside: avoid; }
        }
      `}</style>
      <header className="sticky top-0 z-10 flex flex-wrap items-center gap-2 bg-gradient-to-r from-slate-950 to-indigo-950 px-3 py-2 text-white print:hidden">
        {/* <button type="button" onClick={() => navigate(`../../single/${studio._id}`, { relative: "path" })} className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-1.5 text-sm font-semibold hover:bg-white/20">
          <ArrowLeft size={16} aria-hidden="true" /> Studio */}
        <button type="button" onClick={onClose} className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-1.5 text-sm font-semibold hover:bg-white/20">
          <ArrowLeft size={16} aria-hidden="true" /> Studio
        </button>
        <span className="font-mono text-xs font-bold text-white/70">{studio.quoteNo}</span>
        <nav className="inline-flex rounded-xl bg-white/10 p-1" aria-label="Document">
          {TABS.map(({ tab: tabName, label, icon: Icon }) => (
            <button key={tabName} type="button" onClick={() => setTab(tabName)} aria-pressed={tab === tabName} className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold ${tab === tabName ? "bg-white text-slate-900" : "text-white/80 hover:bg-white/10"}`}>
              <Icon size={14} aria-hidden="true" /> {label}
            </button>
          ))}
        </nav>
        {/* {tab === "quotation" && ( */}
        {tab === "quotation" && !isReadOnly && (

          <button type="button" onClick={() => setIsEditingDetails(!isEditingDetails)} aria-pressed={isEditingDetails} className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-1 text-xs font-semibold hover:bg-white/20">
            <UserRound size={14} aria-hidden="true" /> Client, terms and schedule
          </button>
        )}
        {tab === "quotation" && (
          <label className="flex items-center gap-1.5 text-xs">
            <input type="checkbox" checked={showsRates} onChange={(changeEvent) => setShowsRates(changeEvent.target.checked)} /> Show quantities and rates
          </label>
        )}
        {tab === "drawings" && (
          <label className="flex items-center gap-1.5 text-xs">
            <input type="checkbox" checked={displayUnit === "feetInches"} onChange={(changeEvent) => setDisplayUnit(changeEvent.target.checked ? "feetInches" : "millimetre")} /> Feet and inches too
          </label>
        )}
        <button type="button" onClick={() => window.print()} className="ml-auto inline-flex items-center gap-1.5 rounded-lg bg-orange-500 px-3 py-1.5 text-sm font-semibold hover:bg-orange-600">
          <Printer size={15} aria-hidden="true" /> Print / save as PDF
        </button>
      </header>
      <main id="quote-page" className="p-3 print:p-0">
        {/* {tab === "quotation" && isEditingDetails && <QuotationDetailsEditor organizationId={organizationId} studio={studio} company={company} crmClient={crmClient} onClose={() => setIsEditingDetails(false)} />} */}
        {tab === "quotation" && isEditingDetails && !isReadOnly && <QuotationDetailsEditor organizationId={organizationId} studio={studio} company={company} crmClient={crmClient} onClose={() => setIsEditingDetails(false)} />}
       
        {tab === "quotation" && <QuotationDocument studio={documentStudio} rooms={documents.rooms} quote={documents.quote} company={company} showsRates={showsRates} crmClient={crmClient} labourPlan={labourPlanResult.plan} labourBase={labourBase} />}
        {/* //////////////////////////////CHAGNES ENDED//////////////////////////////////////// */}
        {tab === "drawings" && (
          // <div className="mx-auto max-w-[210mm] space-y-3">
          <div className="mx-auto max-w-xl space-y-3 print:max-w-[210mm]">
            {documents.rooms.map((room) => (
              <section key={room.clientKey} className="space-y-3">
                <FloorPlanDrawing room={room} displayUnit={displayUnit} />
                <CeilingPlanDrawing room={room} displayUnit={displayUnit} />
                {WALL_LABEL_ORDER.map((wallLabel) => <WallElevationDrawing key={wallLabel} room={room} displayUnit={displayUnit} wallLabel={wallLabel} />)}
              </section>
            ))}
          </div>
        )}
        {/* {tab === "modular2d" && (
          <div className="mx-auto max-w-[210mm] space-y-3">
            {documents.rooms.map((room) =>
              room.furniture.map((unit) => <ModularUnitDrawing key={unit.clientKey} room={room} unit={unit} displayUnit={displayUnit} />)
            )}
          </div>
        )} */}

        {/* {tab === "modular2d" && <Modular2DPanel rooms={documents.rooms} displayUnit={displayUnit} />} */}
        {tab === "modular2d" && <Modular2DPanel rooms={documents.rooms} displayUnit={displayUnit} studio={studio} company={company} crmClient={crmClient} />}
        {tab === "cutList" && <CutListDocument cutList={documents.cutList} quoteNo={studio.quoteNo} />}
        {tab === "boq" && <BOQDocument rooms={documents.rooms} quote={documents.quote} cutList={documents.cutList} quoteNo={studio.quoteNo} />}
        {tab === "boq" && <LabourDaysSummary plan={labourPlanResult.plan} />}
        {/* {tab === "projectCost" && <ProjectCostDocument rooms={documents.rooms} quote={documents.quote} quoteNo={studio.quoteNo} moduleLabour={labourPlanResult.plan?.moduleLabour} />} */}
        {tab === "projectCost" && (
          <ProjectCostDocument rooms={documents.rooms} quote={documents.quote} quoteNo={studio.quoteNo} moduleLabour={labourPlanResult.plan?.moduleLabour}
            /////////////////////////////CHANGES STARTED/////////////////////////////////////
            // labourPlan={labourPlanResult.plan} labourBase={labourBase} hubLabourPercentage={studio.hub?.labourPercentage ?? 0} pricingSettings={studio.pricingSettings} />
            labourPlan={labourPlanResult.plan} labourBase={labourBase} hubLabourPercentage={documentStudio.hub?.labourPercentage ?? 0} pricingSettings={documentStudio.pricingSettings}
            //////////////////////////////CHAGNES ENDED////////////////////////////////////////
          />
        )}
        {tab === "projectCost" && <LabourPlanSection plan={labourPlanResult.plan} error={labourPlanResult.error} savedPlan={studio.labourPlan ?? null} isFrozen={isLabourFrozen} />}
        {/* The "AC and fire" tab had no page: it now lists the AC and fire items, or says none are installed. */}
        {tab === "services" && <ServicesDocument rooms={documents.rooms} quoteNo={studio.quoteNo} />}
      </main>
    </div>
  );
};


