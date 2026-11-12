import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Loader2, RefreshCw } from "lucide-react";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { FloorPlanImportDialog } from "../components/floorPlan/FloorPlanImportDialog";
import { DesignPanel } from "../components/viewer/DesignPanel";
import { StudioViewport } from "../components/viewer/StudioViewport";
// import { QuoteTab } from "../components/viewer/QuoteTab";
// import { RatesTab } from "../components/viewer/RatesTab";
import { ShareDialog } from "../components/viewer/ShareDialog";
import { RoomChips, ViewerTopBar } from "../components/viewer/ViewerChrome";
import { useStudio } from "../hooks/useStudioApi";
import { useStudioEditor } from "../hooks/useStudioEditor";
import { useViewerLayout } from "../hooks/useViewerLayout";
// import { notifyStudioError } from "../utils/studioNotifications";

// type PanelTab = "design" | "quote" | "rates";
type PanelTab = "design" 

/**
 * Route "studio/single/:id": the 3D viewer, inside the CRM layout or expanded to the whole window (not a popup). Top bar, room chips, the 3D view with
 * its view modes, and the right-hand panel (Design and Quote tabs). Edits are kept in a draft until saved.
 */
export const StudioSinglePage = () => {
  const { organizationId = "", id: studioId = "" } = useParams<{ organizationId: string; id: string }>();
  const navigate = useNavigate();
  const studioQuery = useStudio(organizationId, studioId);
  // const editor = useStudioEditor(organizationId, studioQuery.data);
  const editor = useStudioEditor(organizationId, studioQuery.data, { materialOnly: true });
  const [panelTab, setPanelTab] = useState<PanelTab>("design");
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [isFloorPlanDialogOpen, setIsFloorPlanDialogOpen] = useState(false);
  const [isLeaveConfirmOpen, setIsLeaveConfirmOpen] = useState(false);
  const { isDirty, save } = editor;
  const layout = useViewerLayout();

  // Warn before closing the tab with unsaved edits; Ctrl/Cmd + S saves.
  useEffect(() => {
    const warnBeforeUnload = (unloadEvent: BeforeUnloadEvent) => {
      if (!isDirty) return;
      unloadEvent.preventDefault();
    };
    const saveOnShortcut = (keyboardEvent: KeyboardEvent) => {
      if ((keyboardEvent.ctrlKey || keyboardEvent.metaKey) && keyboardEvent.key.toLowerCase() === "s") {
        keyboardEvent.preventDefault();
        save();
      }
    };
    window.addEventListener("beforeunload", warnBeforeUnload);
    window.addEventListener("keydown", saveOnShortcut);
    return () => {
      window.removeEventListener("beforeunload", warnBeforeUnload);
      window.removeEventListener("keydown", saveOnShortcut);
    };
  }, [isDirty, save]);

  const goBack = () => navigate("../../main", { relative: "path" });
  const requestBack = () => (isDirty ? setIsLeaveConfirmOpen(true) : goBack());

  if (studioQuery.isPending) {
    return (
      <div className={`${layout.containerClassName} items-center justify-center gap-2 text-text-muted`}>
        <Loader2 size={20} className="animate-spin" aria-hidden="true" /> Loading the studio…
      </div>
    );
  }

  if (studioQuery.isError) {
    return (
      <div className={`${layout.containerClassName} items-center justify-center gap-3 p-6 text-center`}>
        <p className="font-semibold text-action-danger">{studioQuery.error.message}</p>
        <div className="flex gap-2">
          <button type="button" onClick={() => void studioQuery.refetch()} className="inline-flex items-center gap-2 rounded-lg border border-ash-light bg-white px-3 py-2 text-sm font-semibold text-text-main hover:bg-ash-lighter">
            <RefreshCw size={16} aria-hidden="true" /> Try again
          </button>
          <button type="button" onClick={goBack} className="rounded-lg bg-action-primary px-3 py-2 text-sm font-semibold text-white hover:bg-action-primary-hover">
            Back to studio quotes
          </button>
        </div>
      </div>
    );
  }

  const studio = studioQuery.data;

  return (
    <div className={layout.containerClassName}>
      <ViewerTopBar editor={editor} studio={studio} isExpanded={layout.isExpanded} onToggleExpanded={layout.toggle} onBack={requestBack}
      //  onShare={() => setIsShareOpen(true)} 
      // onOpenDocuments={() => (editor.canSave ? notifyStudioError(new Error("Save your changes first; documents show the saved design."), "Unsaved changes") : navigate(`../../documents/${studio._id}`, { relative: "path" }))}
        />
      <RoomChips editor={editor} />
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto lg:flex-row lg:overflow-hidden">
        <main className="h-[55vh] shrink-0 lg:h-auto lg:min-w-0 lg:flex-1">
          <StudioViewport editor={editor} onImportFloorPlan={() => setIsFloorPlanDialogOpen(true)} />
        </main>
        <aside className="flex flex-col border-t border-ash-light bg-slate-50 lg:w-[380px] lg:shrink-0 lg:border-l lg:border-t-0">
          <div className="flex items-center gap-1 border-b border-ash-light bg-white px-3 py-2">
            {/* {(["design", "quote", "rates"] as const).map((tab) => ( */}
            {(["design"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setPanelTab(tab)}
                className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${panelTab === tab ? "bg-slate-900 text-white" : "text-text-muted hover:bg-slate-100 hover:text-text-strong"}`}
                aria-pressed={panelTab === tab}
              >
                {tab === "design" ? "Design" : tab === "quote" ? "Quote" : "Rates"}
              </button>
            ))}
            <div className="ml-auto inline-flex rounded-lg border border-ash-light p-0.5 text-xs font-semibold" role="group" aria-label="Length units">
              {(["feetInches", "millimetre"] as const).map((unit) => (
                <button key={unit} type="button" onClick={() => editor.setDisplayUnit(unit)} className={`rounded-md px-2 py-0.5 ${editor.displayUnit === unit ? "bg-action-primary text-white" : "text-text-muted"}`} aria-pressed={editor.displayUnit === unit}>
                  {unit === "feetInches" ? "Feet" : "mm"}
                </button>
              ))}
            </div>
          </div>
          <div className="p-3 lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
            {panelTab === "design" ? 
            <DesignPanel editor={editor} studio={studio} onImportFloorPlan={() => setIsFloorPlanDialogOpen(true)} /> 
            // : panelTab === "quote" ?
            //  <QuoteTab studio={studio} editor={editor} /> : <RatesTab editor={editor} />
             : null
             }
          </div>
        </aside>
      </div>

      {isShareOpen && <ShareDialog organizationId={organizationId} studio={studio} onClose={() => setIsShareOpen(false)} />}
      {isFloorPlanDialogOpen && <FloorPlanImportDialog organizationId={organizationId} studio={studio} onClose={() => setIsFloorPlanDialogOpen(false)} />}
      <ConfirmDialog
        isOpen={isLeaveConfirmOpen}
        title="Leave without saving?"
        message="Your changes to this studio have not been saved. They will be lost if you leave now."
        confirmLabel="Leave without saving"
        isWorking={false}
        onConfirm={goBack}
        onCancel={() => setIsLeaveConfirmOpen(false)}
      />
    </div>
  );
};

export default StudioSinglePage;
