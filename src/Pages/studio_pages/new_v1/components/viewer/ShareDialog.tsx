import { useState } from "react";
import { Check, Copy, Link2, Loader2, MessageCircle, X } from "lucide-react";
import { useCreateShareLink, useRevokeShareLink } from "../../hooks/useStudioApi";
import { STUDIO_SHARE_PATH } from "../../routes/studioPaths";
import type { StudioDocument } from "../../types/studioApi.types";
import { formatShortDate } from "../../utils/studioFormatters";
import { notifyStudioError } from "../../utils/studioNotifications";

const EXPIRY_OPTIONS = [3, 7, 14, 30, 90];

export const shareUrlFor = (token: string): string => `${window.location.origin}${STUDIO_SHARE_PATH}/${token}`;

/** Make a read-only 3D / 360° link for the client, send it on WhatsApp, and turn old links off. */
export const ShareDialog = ({ organizationId, studio, onClose }: { organizationId: string; studio: StudioDocument; onClose: () => void }) => {
  const [expiresInDays, setExpiresInDays] = useState(14);
  const [showsPrices, setShowsPrices] = useState(false);
  const [copiedToken, setCopiedToken] = useState("");
  const createLink = useCreateShareLink(organizationId, studio._id);
  const revokeLink = useRevokeShareLink(organizationId, studio._id);
  const links = [...(studio.shareLinks ?? [])].sort((first, second) => second.createdAt.localeCompare(first.createdAt));
  const now = Date.now();

  const copy = async (token: string) => {
    try {
      await navigator.clipboard.writeText(shareUrlFor(token));
      setCopiedToken(token);
    } catch {
      window.prompt("Copy this link", shareUrlFor(token));
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3" role="dialog" aria-modal="true" aria-label="Share the 3D studio">
      <div className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <header className="flex items-center justify-between bg-gradient-to-r from-fuchsia-600 to-orange-500 px-4 py-3 text-white">
          <h2 className="flex items-center gap-2 text-base font-bold"><Link2 size={18} aria-hidden="true" /> Share the 3D and 360° view</h2>
          <button type="button" onClick={onClose} className="rounded-lg p-1 hover:bg-white/20" aria-label="Close"><X size={18} aria-hidden="true" /></button>
        </header>
        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4 text-sm">
          <p className="text-xs text-text-muted">The client opens the link on any phone or computer without signing in. They can walk round every room and look around in 360°, but cannot change anything. The link shows the last <b>saved</b> design.</p>
          <div className="flex flex-wrap items-end gap-3">
            <label className="block">
              <span className="mb-0.5 block text-[11px] font-semibold text-text-muted">Link works for</span>
              <select value={expiresInDays} onChange={(changeEvent) => setExpiresInDays(Number(changeEvent.target.value))} className="rounded-lg border border-gray-300 px-2 py-1.5 text-sm">
                {EXPIRY_OPTIONS.map((days) => <option key={days} value={days}>{days} days</option>)}
              </select>
            </label>
            <label className="flex items-center gap-2 pb-1.5 text-sm">
              <input type="checkbox" checked={showsPrices} onChange={(changeEvent) => setShowsPrices(changeEvent.target.checked)} /> Show the total price
            </label>
            <button
              type="button"
              disabled={createLink.isPending}
              //////////////////CHANGES STARTED //////////////////////////
              title={(createLink.isPending) ? "Please wait: the link is being created" : undefined}
              /////////////////////////CHGNES ENDED/////////////////////////
              onClick={() => createLink.mutate({ expiresInDays, showsPrices }, { onError: (createError) => notifyStudioError(createError, "Could not create the link") })}
              className="ml-auto inline-flex items-center gap-1.5 rounded-lg bg-fuchsia-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-fuchsia-700"
            >
              {createLink.isPending && <Loader2 size={14} className="animate-spin" aria-hidden="true" />} Create link
            </button>
          </div>
          {links.length > 0 && (
            <ul className="space-y-2">
              {links.map((shareLink) => {
                const isActive = !shareLink.isRevoked && new Date(shareLink.expiresAt).getTime() > now;
                const whatsAppText = encodeURIComponent(`Your ${studio.quoteName} design in 3D and 360°: ${shareUrlFor(shareLink.token)}`);
                return (
                  <li key={shareLink._id} className={`rounded-lg border px-3 py-2 ${isActive ? "border-fuchsia-200 bg-fuchsia-50/50" : "border-ash-light bg-slate-50 opacity-70"}`}>
                    <p className="truncate font-mono text-[11px] text-text-main">{shareUrlFor(shareLink.token)}</p>
                    <p className="text-[11px] text-text-muted">
                      {isActive ? `Works until ${formatShortDate(shareLink.expiresAt)}` : shareLink.isRevoked ? "Turned off" : "Expired"} · {shareLink.showsPrices ? "with price" : "no prices"} · opened {shareLink.viewCount} time{shareLink.viewCount === 1 ? "" : "s"}
                    </p>
                    {isActive && (
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        <button type="button" onClick={() => void copy(shareLink.token)} className="inline-flex items-center gap-1 rounded-md border border-ash-light bg-white px-2 py-1 text-xs font-semibold">
                          {copiedToken === shareLink.token ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />} {copiedToken === shareLink.token ? "Copied" : "Copy"}
                        </button>
                        <a href={`https://wa.me/?text=${whatsAppText}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-md bg-[#25D366] px-2 py-1 text-xs font-semibold text-white">
                          <MessageCircle size={13} aria-hidden="true" /> WhatsApp
                        </a>
                        <button type="button" disabled={revokeLink.isPending}
                          //////////////////CHANGES STARTED //////////////////////////
                          title={(revokeLink.isPending) ? "Please wait: the link is being removed" : undefined}
                          /////////////////////////CHGNES ENDED/////////////////////////
                          onClick={() => revokeLink.mutate(shareLink._id, { onError: (revokeError) => notifyStudioError(revokeError, "Could not turn the link off") })} className="ml-auto rounded-md px-2 py-1 text-xs font-semibold text-action-danger hover:bg-red-50">
                          Turn off
                        </button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};
