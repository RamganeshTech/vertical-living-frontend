


//  MD SIR VERSION


import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Layers, Loader2, RefreshCw } from "lucide-react";
import { useCreateStudioVariant } from "../hooks/useStudioVariantApi";
import { buildVariantPayload } from "../utils/studioVariantSnapshot";
import { useViewerLayout } from "../../hooks/useViewerLayout";
import { notifyStudioError, notifyStudioSuccess, notifyStudioWarning } from "../../utils/studioNotifications";
import { useStudio } from "../../hooks/useStudioApi";
import { useStudioEditor } from "../../hooks/useStudioEditor";
import {
    VariantMaterialPanel,
    // type VariantEdit 
} from "../components/VariantMaterialPanel";
import { applyVariantEdit, type VariantEdit } from "../utils/variantEdits";
import { applyMasterMaterial } from "../utils/variantEdits";
import type { MasterMaterialKey, MaterialSelection } from "../../types/studio.types";


import { RoomChips, ViewerTopBar } from "../../components/viewer/ViewerChrome";
import { StudioViewport } from "../../components/viewer/StudioViewport";
import { QuoteTab } from "../../components/viewer/QuoteTab";
import { ConfirmDialog } from "../../components/ConfirmDialog";
import { DesignPanel } from "../../components/viewer/DesignPanel";
// import { VariantLabourPanel } from "../components/VariantLabourPanel";
import { StudioDocumentsPage } from "../../pages/StudioDocumentsPage";

type PanelTab = "materials" | "labour" | "quote" | "design";



/** Route "studio/variations/single/:id": the saved 3D model (no floor plan upload) with material and labour choices; "Create variation" saves a copy. */
export const StudioVariantSinglePage = () => {
    const { organizationId = "", id: studioId = "" } = useParams<{ organizationId: string; id: string }>();
    const navigate = useNavigate();
    const studioQuery = useStudio(organizationId, studioId);
    // const editor = useStudioEditor(organizationId, studioQuery.data);
    const editor = useStudioEditor(organizationId, studioQuery.data, { materialOnly: true });
    const createVariantMutation = useCreateStudioVariant(organizationId, studioId);
    const layout = useViewerLayout();
    const [panelTab, setPanelTab] = useState<PanelTab>("design");
    const [isLeaveConfirmOpen, setIsLeaveConfirmOpen] = useState(false);
    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const [isDocumentsOpen, setIsDocumentsOpen] = useState(false);
    const [variantName, setVariantName] = useState("");
    const { isDirty, save } = editor;

    useEffect(() => {
        const warnBeforeUnload = (unloadEvent: BeforeUnloadEvent) => { if (isDirty) unloadEvent.preventDefault(); };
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


    const applyEdit = (edit: VariantEdit) => editor.updateRoom(edit.roomKey, (room) => applyVariantEdit(room, edit));
    // Whole-home plywood / laminate: saved on the studio, and applied to every furniture of every room
    // (furniture chosen by hand keep theirs unless replaceHandPicked).
    const applyMaster = (key: MasterMaterialKey, selection: MaterialSelection | null, replaceHandPicked: boolean) => {
        editor.setMasterMaterials({ [key]: selection });
        for (const room of editor.draft?.rooms ?? []) {
            editor.updateRoom(room.clientKey, (currentRoom) => applyMasterMaterial(currentRoom, key, selection, replaceHandPicked));
        }
    };


    const openCreateDialog = () => {
        if (editor.canSave) return notifyStudioError(new Error("Save your changes first; a variation copies the saved design."), "Unsaved changes");
        if (isDirty) return notifyStudioError(new Error("Save your changes first; a variation copies the saved design."), "Unsaved changes");
        setVariantName(`${studioQuery.data?.quoteName ?? ""} - variation`);
        setIsCreateOpen(true);
    };

    const createVariant = () => {
        if (!studioQuery.data) return;
        createVariantMutation.mutate(buildVariantPayload(studioQuery.data, variantName), {
            onSuccess: (createdVariant) => {
                notifyStudioSuccess("Variation created", `${createdVariant.quoteNo} saved`);
                setIsCreateOpen(false);
            },
            onError: (createError) => notifyStudioError(createError, "Could not create the variation"),
        });
    };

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
                    <button type="button" onClick={goBack} className="rounded-lg bg-action-primary px-3 py-2 text-sm font-semibold text-white hover:bg-action-primary-hover">Back</button>
                </div>
            </div>
        );
    }

    const studio = studioQuery.data;

    return (
        <div className={layout.containerClassName}>
            <ViewerTopBar
                editor={editor}
                studio={studio}
                isExpanded={layout.isExpanded}
                onToggleExpanded={layout.toggle}
                onBack={requestBack}
                // onShare={openCreateDialog}
                // onOpenDocuments={openCreateDialog}
                onOpenDocuments={() => setIsDocumentsOpen(true)}
            />
            <RoomChips editor={editor} />
            {isDocumentsOpen ? (
                <StudioDocumentsPage studio={studio} onClose={() => setIsDocumentsOpen(false)}
                    /////////////////////////////CHANGES STARTED/////////////////////////////////////
                    // The documents are worked out from the changes on screen (no need to save first).
                    editor={editor}
                //////////////////////////////CHAGNES ENDED////////////////////////////////////////
                />
            ) : (
                <div className="flex min-h-0 flex-1 flex-col overflow-y-auto lg:flex-row lg:overflow-hidden">
                    <main className="h-[55vh] shrink-0 lg:h-auto lg:min-w-0 lg:flex-1">
                        <StudioViewport editor={editor} onImportFloorPlan={() => undefined} />
                    </main>

                    <aside className="flex flex-col border-t border-ash-light bg-slate-50 lg:w-[380px] lg:shrink-0 lg:border-l lg:border-t-0">
                        <div className="flex items-center gap-1 border-b border-ash-light bg-white px-3 py-2">
                            {(["design", "materials", "quote"] as const).map((tab) => (
                                <button key={tab} type="button" onClick={() => setPanelTab(tab)} aria-pressed={panelTab === tab}
                                    className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${panelTab === tab ? "bg-slate-900 text-white" : "text-text-muted hover:bg-slate-100 hover:text-text-strong"}`}>
                                    {/* {tab === "design" ? "Design" : tab === "materials" ? "Materials" : "Quote"} */}
                                    {tab === "design" ? "Design" : tab === "materials" ? "Materials" :
                                        // tab === "labour" ? "Labour" : 
                                        "Quote"}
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
                        <div className="border-b border-ash-light bg-white px-3 py-2">
                            <button type="button" onClick={openCreateDialog} className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-action-primary px-3 py-1.5 text-xs font-semibold text-white hover:bg-action-primary-hover">
                                <Layers size={14} aria-hidden="true" /> Create variation
                            </button>
                        </div>
                        <div className="p-3 lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
                            {panelTab === "design" ? (
                                <DesignPanel
                                    editor={editor}
                                    studio={studio}
                                    // onImportFloorPlan={() =>
                                    //     notifyStudioError(new Error("Import floor plans in Studio quotes."), "Not available here")
                                    // }

                                    onImportFloorPlan={() =>
                                        notifyStudioWarning("Not available here", "Import floor plans in Studio quotes.")
                                    }
                                />
                            ) : panelTab === "materials" ? (
                                <VariantMaterialPanel
                                    organizationId={organizationId}
                                    rooms={editor.draft?.rooms ?? []}
                                    selectedRoomKey={editor.focusedRoomKey}
                                    onSelectRoom={editor.focusRoom}
                                    selection={editor.selection}
                                    onSelect={editor.setSelection}
                                    onApply={applyEdit}
                                    quote={editor.quote}
                                    masterMaterials={editor.draft?.masterMaterials}
                                    onPickMaster={applyMaster}

                                />
                            ) : panelTab === "labour" ? (

                                // <VariantLabourPanel organizationId={organizationId!} rooms={editor.pricing?.rooms ?? editor.draft?.rooms ?? []}
                                //     onSetCarpenterRate={editor.setCarpenterRate}
                                // />
                                <></>

                            ) : (
                                <QuoteTab studio={studio} editor={editor}
                                    additionalCharges={editor.draft?.additionalCharges ?? []}
                                    // onChangeAdditionalCharges={(next) => applyEdit({ kind: "additionalCharges", charges: next })}
                                    onChangeAdditionalCharges={editor.setAdditionalCharges}

                                />
                            )}
                        </div>
                    </aside>
                </div>
            )}

            {isCreateOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true" aria-label="Create variation">
                    <div className="w-full max-w-md rounded-xl bg-white p-5 shadow-xl">
                        <h2 className="text-lg font-bold text-text-strong">Create variation</h2>
                        <p className="mt-1 text-sm text-text-muted">The saved design and its material and labour choices are copied into a new variation.</p>
                        <input value={variantName} onChange={(changeEvent) => setVariantName(changeEvent.target.value)} className="mt-4 w-full rounded-lg border border-gray-300 p-3 text-sm outline-none focus:ring-2 focus:ring-action-primary" placeholder="Variation name" />
                        <div className="mt-5 flex justify-end gap-2">
                            {/* <button type="button" onClick={() => setIsCreateOpen(false)} disabled={createVariantMutation.isPending} className="rounded-lg border border-ash-light px-3 py-2 text-sm font-semibold text-text-main hover:bg-ash-lighter">Cancel</button>
                                <button type="button" onClick={createVariant} disabled={createVariantMutation.isPending || !variantName.trim()} className="inline-flex items-center gap-2 rounded-lg bg-action-primary px-4 py-2 text-sm font-semibold text-white hover:bg-action-primary-hover disabled:opacity-50">
                                    {createVariantMutation.isPending && <Loader2 size={16} className="animate-spin" aria-hidden="true" />} Create Variation
                                </button> */}

                            <button type="button" onClick={() => setIsCreateOpen(false)} disabled={createVariantMutation.isPending}
                                title={(createVariantMutation.isPending) ? "Please wait: the variation is being created" : undefined}
                                className="rounded-lg border border-ash-light px-3 py-2 text-sm font-semibold text-text-main hover:bg-ash-lighter">Cancel</button>
                            <button type="button" onClick={createVariant} disabled={createVariantMutation.isPending || !variantName.trim()}
                                title={(createVariantMutation.isPending || !variantName.trim()) ? createVariantMutation.isPending ? "Please wait: the variation is being created" : "Type a name for the variation first" : undefined}
                                className="inline-flex items-center gap-2 rounded-lg bg-action-primary px-4 py-2 text-sm font-semibold text-white hover:bg-action-primary-hover disabled:opacity-50">
                                {createVariantMutation.isPending && <Loader2 size={16} className="animate-spin" aria-hidden="true" />} Create Variation
                            </button>
                        </div>
                    </div>
                </div>
            )}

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

export default StudioVariantSinglePage;