import { useRef, useState } from "react";
import type { FormEvent } from "react";
import { Loader2, Sparkles, X } from "lucide-react";
import { notifyStudioError, notifyStudioSuccess } from "../utils/studioNotifications";
import type { StudioProjectOption } from "../integration/crmAdapters";
import { useCreateStudio } from "../hooks/useStudioApi";
import type { StudioDocument } from "../types/studioApi.types";
import { useGetProjects } from "../../../../apiList/projectApi";
import { Label } from "recharts";
import SearchSelectNew from "../../../../components/ui/SearchSelectNew";

interface CreateStudioDialogProps {
  organizationId: string;
  onClose: () => void;
  onCreated: (createdStudio: StudioDocument) => void;
}

/** Step 1 of the flow: quote name (required) and an optional project. Render it only while open, so it starts empty each time. */
export const CreateStudioDialog = ({ organizationId, onClose, onCreated }: CreateStudioDialogProps) => {
  const [quoteName, setQuoteName] = useState("");
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [quoteNameError, setQuoteNameError] = useState("");
  const quoteNameInputReference = useRef<HTMLInputElement>(null);
  const { data: projectsData = [] } = useGetProjects(organizationId);
  const createStudioMutation = useCreateStudio(organizationId);

  const projectOptions = (projectsData as StudioProjectOption[]).map((project) => ({ value: project._id, label: project.projectName }));

  const submitForm = (formEvent: FormEvent<HTMLFormElement>) => {
    formEvent.preventDefault();
    const trimmedQuoteName = quoteName.trim();
    if (!trimmedQuoteName) {
      setQuoteNameError("Enter a quote name");
      quoteNameInputReference.current?.focus();
      return;
    }
    createStudioMutation.mutate(
      { quoteName: trimmedQuoteName, projectId: selectedProjectId },
      {
        onSuccess: (createdStudio) => {
          notifyStudioSuccess("Created", `${createdStudio.quoteNo} created successfully`);
          onCreated(createdStudio);
        },
        onError: (creationError) => notifyStudioError(creationError, "Failed to create the studio"),
      }
    );
  };

  const isSaving = createStudioMutation.isPending;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true" aria-labelledby="studio-create-title">
      <form onSubmit={submitForm} className="w-full max-w-lg rounded-2xl bg-white shadow-xl" noValidate>
        <div className="flex items-center justify-between gap-3 border-b border-ash-light px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-action-primary/10 text-action-primary">
              <Sparkles size={20} aria-hidden="true" />
            </span>
            <div>
              <h2 id="studio-create-title" className="text-lg font-bold text-text-strong">New studio quote</h2>
              <p className="text-xs text-text-muted">Next you will upload the floor plan.</p>
            </div>
          </div>
          <button type="button" onClick={onClose} disabled={isSaving}
            //////////////////CHANGES STARTED //////////////////////////
            title={(isSaving) ? "Please wait: the studio is being created" : undefined}
            /////////////////////////CHGNES ENDED/////////////////////////
            className="rounded-lg p-1.5 text-text-soft hover:bg-ash-lighter" aria-label="Close">
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-5 px-6 py-5">
          <div className="space-y-1.5">
            <Label  className="text-[10px] font-bold text-text-main">Quote name</Label>
            <input
              id="studio-quote-name"
              ref={quoteNameInputReference}
              autoFocus
              value={quoteName}
              maxLength={200}
              onChange={(changeEvent) => {
                setQuoteName(changeEvent.target.value);
                if (quoteNameError) setQuoteNameError("");
              }}
              placeholder="e.g. Mr. Kumar · 3BHK, Anna Nagar"
              aria-invalid={Boolean(quoteNameError)}
              aria-describedby={quoteNameError ? "studio-quote-name-error" : undefined}
              className={`w-full rounded-lg border p-3 text-sm text-text-main outline-none focus:ring-2 focus:ring-action-primary ${quoteNameError ? "border-action-danger" : "border-gray-300"}`}
            />
            {quoteNameError && (
              <p id="studio-quote-name-error" className="text-xs font-medium text-action-danger">{quoteNameError}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label className="text-[10px] font-bold text-text-main">Project (optional)</Label>
            <SearchSelectNew
              options={projectOptions}
              placeholder="Select Project..."
              value={selectedProjectId || ""}
              onValueChange={(value: string | null) => setSelectedProjectId(value)}
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t border-ash-light px-6 py-4">
          <button type="button" onClick={onClose} disabled={isSaving}
            //////////////////CHANGES STARTED //////////////////////////
            title={(isSaving) ? "Please wait: the studio is being created" : undefined}
            /////////////////////////CHGNES ENDED/////////////////////////
            className="rounded-lg border border-ash-light px-4 py-2 text-sm font-semibold text-text-main hover:bg-ash-lighter">
            Cancel
          </button>
          <button type="submit" disabled={isSaving}
            //////////////////CHANGES STARTED //////////////////////////
            title={(isSaving) ? "Please wait: the studio is being created" : undefined}
            /////////////////////////CHGNES ENDED/////////////////////////
            className="inline-flex items-center gap-2 rounded-lg bg-action-primary px-4 py-2 text-sm font-semibold text-white hover:bg-action-primary-hover disabled:opacity-60">
            {isSaving && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
            {isSaving ? "Creating…" : "Create and continue"}
          </button>
        </div>
      </form>
    </div>
  );
};
