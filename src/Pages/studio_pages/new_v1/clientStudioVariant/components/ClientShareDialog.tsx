// import { useState } from "react";
// import { Copy, Link2, Loader2, X } from "lucide-react";
// import { notifyStudioError, notifyStudioSuccess } from "../../utils/studioNotifications";
// import { formatShortDate } from "../../utils/studioFormatters";
// import { useCreateStudioVariantShareLink, useRevokeStudioVariantShareLink } from "../hooks/useClientVariantStudio";
// import type { StudioVariantDocument } from "../../studioVariant/types/studioVariant.types";

// /** The public page path (outside the CRM layout). Keep it the same as the route. */
// export const CLIENT_SHARE_PATH = "/studio-view";

// export const ClientShareDialog = ({ organizationId, variant, onClose }: { organizationId: string; variant: StudioVariantDocument; onClose: () => void }) => {
//   const [showsPrices, setShowsPrices] = useState(false);
//   const [expiresInDays, setExpiresInDays] = useState(30);
//   const createMutation = useCreateStudioVariantShareLink(organizationId, variant._id);
//   const revokeMutation = useRevokeStudioVariantShareLink(organizationId, variant._id);
//   const now = Date.now();
//   const activeLinks = variant.shareLinks.filter((link) => !link.isRevoked && new Date(link.expiresAt).getTime() > now);
//   const linkUrl = (token: string) => `${window.location.origin}${CLIENT_SHARE_PATH}/${token}`;

//   const copyLink = async (token: string) => {
//     try {
//       await navigator.clipboard.writeText(linkUrl(token));
//       notifyStudioSuccess("Copied", "The link is copied");
//     } catch (copyError) {
//       notifyStudioError(copyError, "Could not copy the link");
//     }
//   };

//   return (
//     <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true" aria-label="Share with the client">
//       <div className="w-full max-w-lg rounded-xl bg-white p-5 shadow-xl">
//         <div className="flex items-start justify-between">
//           <div>
//             <h2 className="text-lg font-bold text-text-strong">Share with the client</h2>
//             <p className="mt-1 text-sm text-text-muted">Anyone with the link can look at this variation in 3D without logging in. They cannot change anything.</p>
//           </div>
//           <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-text-muted hover:bg-ash-lighter" aria-label="Close"><X size={18} aria-hidden="true" /></button>
//         </div>

//         <div className="mt-4 flex flex-wrap items-end gap-3">
//           <label className="flex items-center gap-2 text-sm text-text-main">
//             <input type="checkbox" checked={showsPrices} onChange={(changeEvent) => setShowsPrices(changeEvent.target.checked)} /> Show prices
//           </label>
//           <label className="flex items-center gap-2 text-sm text-text-main">Valid for
//             <input type="number" min={1} max={90} value={expiresInDays} onChange={(changeEvent) => setExpiresInDays(Math.min(90, Math.max(1, Number(changeEvent.target.value) || 1)))} className="w-16 rounded-md border border-gray-300 px-2 py-1 text-sm" /> days
//           </label>
//           <button
//             type="button"
//             disabled={createMutation.isPending}
//             onClick={() => createMutation.mutate({ showsPrices, expiresInDays }, { onError: (createError) => notifyStudioError(createError, "Could not create the link") })}
//             className="ml-auto inline-flex items-center gap-2 rounded-lg bg-action-primary px-3 py-2 text-sm font-semibold text-white hover:bg-action-primary-hover disabled:opacity-50"
//           >
//             {createMutation.isPending ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <Link2 size={16} aria-hidden="true" />} Create link
//           </button>
//         </div>

//         <ul className="mt-4 flex max-h-64 flex-col gap-2 overflow-y-auto">
//           {activeLinks.length === 0 && <li className="text-sm text-text-muted">No active links yet.</li>}
//           {activeLinks.map((link) => (
//             <li key={link._id} className="flex items-center justify-between gap-2 rounded-lg border border-ash-light p-2 text-xs">
//               <span className="min-w-0">
//                 <span className="block truncate font-mono text-text-main">{linkUrl(link.token)}</span>
//                 <span className="block text-text-muted">{link.showsPrices ? "With prices" : "No prices"} · until {formatShortDate(link.expiresAt)} · {link.viewCount} views</span>
//               </span>
//               <span className="flex shrink-0 items-center gap-1">
//                 <button type="button" onClick={() => void copyLink(link.token)} className="rounded-lg border border-ash-light p-1.5 hover:bg-ash-lighter" aria-label="Copy the link" title="Copy"><Copy size={14} aria-hidden="true" /></button>
//                 <button
//                   type="button"
//                   disabled={revokeMutation.isPending}
//                   onClick={() => revokeMutation.mutate(link._id, { onError: (revokeError) => notifyStudioError(revokeError, "Could not turn off the link") })}
//                   className="rounded-lg px-2 py-1.5 font-semibold text-action-danger hover:bg-action-danger/10"
//                 >
//                   Turn off
//                 </button>
//               </span>
//             </li>
//           ))}
//         </ul>
//       </div>
//     </div>
//   );
// };


//  md sir version

import { useState } from "react";
import { Copy, Link2, Loader2, X } from "lucide-react";
import { notifyStudioError, notifyStudioSuccess } from "../../utils/studioNotifications";
import { formatShortDate } from "../../utils/studioFormatters";
import { useCreateStudioVariantShareLink, useRevokeStudioVariantShareLink } from "../hooks/useClientVariantStudio";
import type { StudioVariantDocument } from "../../studioVariant/types/studioVariant.types";

/** The public page path (outside the CRM layout). Keep it the same as the route. */
export const CLIENT_SHARE_PATH = "/studio-view";

export const ClientShareDialog = ({ organizationId, variant, onClose }: { organizationId: string; variant: StudioVariantDocument; onClose: () => void }) => {
  const [showsPrices, setShowsPrices] = useState(false);
  const [expiresInDays, setExpiresInDays] = useState(30);
  const createMutation = useCreateStudioVariantShareLink(organizationId, variant._id);
  const revokeMutation = useRevokeStudioVariantShareLink(organizationId, variant._id);
  const now = Date.now();
  const activeLinks = variant.shareLinks.filter((link) => !link.isRevoked && new Date(link.expiresAt).getTime() > now);
  const linkUrl = (token: string) => `${window.location.origin}${CLIENT_SHARE_PATH}/${token}`;

  const copyLink = async (token: string) => {
    try {
      await navigator.clipboard.writeText(linkUrl(token));
      notifyStudioSuccess("Copied", "The link is copied");
    } catch (copyError) {
      notifyStudioError(copyError, "Could not copy the link");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true" aria-label="Share with the client">
      <div className="w-full max-w-lg rounded-xl bg-white p-5 shadow-xl">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-lg font-bold text-text-strong">Share with the client</h2>
            <p className="mt-1 text-sm text-text-muted">Anyone with the link can look at this variation in 3D without logging in. They cannot change anything.</p>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-text-muted hover:bg-ash-lighter" aria-label="Close"><X size={18} aria-hidden="true" /></button>
        </div>

        <div className="mt-4 flex flex-wrap items-end gap-3">
          <label className="flex items-center gap-2 text-sm text-text-main">
            <input type="checkbox" checked={showsPrices} onChange={(changeEvent) => setShowsPrices(changeEvent.target.checked)} /> Show prices
          </label>
          <label className="flex items-center gap-2 text-sm text-text-main">Valid for
            <input type="number" min={1} max={90} value={expiresInDays} onChange={(changeEvent) => setExpiresInDays(Math.min(90, Math.max(1, Number(changeEvent.target.value) || 1)))} className="w-16 rounded-md border border-gray-300 px-2 py-1 text-sm" /> days
          </label>
          <button
            type="button"
            disabled={createMutation.isPending}
            //////////////////CHANGES STARTED //////////////////////////
            title={(createMutation.isPending) ? "Please wait: the link is being created" : undefined}
            /////////////////////////CHGNES ENDED/////////////////////////
            onClick={() => createMutation.mutate({ showsPrices, expiresInDays }, { onError: (createError) => notifyStudioError(createError, "Could not create the link") })}
            className="ml-auto inline-flex items-center gap-2 rounded-lg bg-action-primary px-3 py-2 text-sm font-semibold text-white hover:bg-action-primary-hover disabled:opacity-50"
          >
            {createMutation.isPending ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <Link2 size={16} aria-hidden="true" />} Create link
          </button>
        </div>

        <ul className="mt-4 flex max-h-64 flex-col gap-2 overflow-y-auto">
          {activeLinks.length === 0 && <li className="text-sm text-text-muted">No active links yet.</li>}
          {activeLinks.map((link) => (
            <li key={link._id} className="flex items-center justify-between gap-2 rounded-lg border border-ash-light p-2 text-xs">
              <span className="min-w-0">
                <span className="block truncate font-mono text-text-main">{linkUrl(link.token)}</span>
                <span className="block text-text-muted">{link.showsPrices ? "With prices" : "No prices"} · until {formatShortDate(link.expiresAt)} · {link.viewCount} views</span>
              </span>
              <span className="flex shrink-0 items-center gap-1">
                <button type="button" onClick={() => void copyLink(link.token)} className="rounded-lg border border-ash-light p-1.5 hover:bg-ash-lighter" aria-label="Copy the link" title="Copy"><Copy size={14} aria-hidden="true" /></button>
                <button
                  type="button"
                  disabled={revokeMutation.isPending}
                  //////////////////CHANGES STARTED //////////////////////////
                  title={(revokeMutation.isPending) ? "Please wait: the link is being removed" : undefined}
                  /////////////////////////CHGNES ENDED/////////////////////////
                  onClick={() => revokeMutation.mutate(link._id, { onError: (revokeError) => notifyStudioError(revokeError, "Could not turn off the link") })}
                  className="rounded-lg px-2 py-1.5 font-semibold text-action-danger hover:bg-action-danger/10"
                >
                  Turn off
                </button>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};

