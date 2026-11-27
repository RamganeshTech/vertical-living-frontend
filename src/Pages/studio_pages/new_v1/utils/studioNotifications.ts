import type { StudioToastOptions } from "../integration/crmAdapters";
import { StudioApiError } from "../api/studioApi";
import { toast } from "../../../../utils/toast";

/** Green toast in the CRM format: toast({ title, description }). */
export const notifyStudioSuccess = (title: string, description: string): void => {
  const options: StudioToastOptions = { title, description };
  toast(options);
};

/**
 * Red toast in the CRM format. A 409 version conflict gets its own title,
 * because the studio has already been reloaded with the other person's changes.
 */
export const notifyStudioError = (error: unknown, fallbackDescription: string): void => {
  const isConflict = error instanceof StudioApiError && error.isVersionConflict;
  const description = isConflict
    ? "Someone else saved this studio. Their changes are now loaded — apply your change again."
    : error instanceof Error && error.message
      ? error.message
      : fallbackDescription;
  const options: StudioToastOptions = { title: isConflict ? "Changed somewhere else" : "Error", description, variant: "destructive" };
  toast(options);
};



/** Amber toast for non-blocking notices — e.g. "not available here, do it elsewhere". */
export const notifyStudioWarning = (title: string, description: string): void => {
  const options: StudioToastOptions = { title, description, variant: "warning" };
  toast(options);
};
