import type { StudioStatus } from "../types/studio.types";
import { STUDIO_STATUS_LABELS } from "../utils/studioFormatters";

const STATUS_CLASS_NAMES: Record<StudioStatus, string> = {
  draft: "bg-ash-lighter text-text-main",
  inReview: "bg-action-warning/15 text-action-warning",
  sentToClient: "bg-action-primary/15 text-action-primary",
  approved: "bg-action-success/15 text-action-success",
  archived: "bg-ash-light text-text-muted",
};

interface StudioStatusBadgeProps {
  status: StudioStatus;
}

export const StudioStatusBadge = ({ status }: StudioStatusBadgeProps) => (
  <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${STATUS_CLASS_NAMES[status]}`}>
    {STUDIO_STATUS_LABELS[status]}
  </span>
);
