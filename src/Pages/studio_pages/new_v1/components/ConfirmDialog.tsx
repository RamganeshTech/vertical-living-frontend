import { useEffect, useRef } from "react";
import { AlertTriangle, X } from "lucide-react";

interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  isWorking: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/** A small confirmation dialog for destructive actions. */
export const ConfirmDialog = ({ isOpen, title, message, confirmLabel, isWorking, onConfirm, onCancel }: ConfirmDialogProps) => {
  const cancelButtonReference = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    cancelButtonReference.current?.focus();
    const closeOnEscape = (keyboardEvent: KeyboardEvent) => {
      if (keyboardEvent.key === "Escape" && !isWorking) onCancel();
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [isOpen, isWorking, onCancel]);

  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true" aria-labelledby="studio-confirm-title">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-action-danger/10 text-action-danger">
            <AlertTriangle size={20} aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 id="studio-confirm-title" className="text-lg font-bold text-text-strong">{title}</h2>
            <p className="mt-1 text-sm text-text-muted">{message}</p>
          </div>
          <button type="button" onClick={onCancel} disabled={isWorking}
            //////////////////CHANGES STARTED //////////////////////////
            title={(isWorking) ? "Please wait: deleting" : undefined}
            /////////////////////////CHGNES ENDED/////////////////////////
            className="rounded-lg p-1 text-text-soft hover:bg-ash-lighter" aria-label="Close">
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <button ref={cancelButtonReference} type="button" onClick={onCancel} disabled={isWorking}
            //////////////////CHANGES STARTED //////////////////////////
            title={(isWorking) ? "Please wait: deleting" : undefined}
            /////////////////////////CHGNES ENDED/////////////////////////
            className="rounded-lg border border-ash-light px-4 py-2 text-sm font-semibold text-text-main hover:bg-ash-lighter">
            Cancel
          </button>
          <button type="button" onClick={onConfirm} disabled={isWorking}
            //////////////////CHANGES STARTED //////////////////////////
            title={(isWorking) ? "Please wait: deleting" : undefined}
            /////////////////////////CHGNES ENDED/////////////////////////
            className="rounded-lg bg-action-danger px-4 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60">
            {isWorking ? "Deleting…" : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
