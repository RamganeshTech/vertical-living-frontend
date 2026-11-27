

// //  my VERSION
// import { useState } from "react";
// import { useNavigate, useParams } from "react-router-dom";
// import { Loader2, Maximize2, Minimize2, RefreshCw, Share2 } from "lucide-react";
// import { useViewerLayout } from "../../hooks/useViewerLayout";
// import { ClientShareDialog } from "../components/ClientShareDialog";
// import { ClientStudioView } from "../components/ClientStudioView";
// import { useStudioVariant } from "../hooks/useClientVariantStudio";

// /** Route "studio/client/single/:id": one saved variation, for looking at only. Nothing can be changed or saved. */
// export const ClientStudioSinglePage = () => {
//   const { organizationId = "", id: variantId = "" } = useParams<{ organizationId: string; id: string }>();
//   const navigate = useNavigate();
//   const variantQuery = useStudioVariant(organizationId, variantId);
//   const layout = useViewerLayout();
//   const [isShareOpen, setIsShareOpen] = useState(false);

//   const goBack = () => navigate("../../main", { relative: "path" });

//   if (variantQuery.isPending) {
//     return (
//       <div className={`${layout.containerClassName} items-center justify-center gap-2 text-text-muted`}>
//         <Loader2 size={20} className="animate-spin" aria-hidden="true" /> Loading the studio…
//       </div>
//     );
//   }

//   if (variantQuery.isError) {
//     return (
//       <div className={`${layout.containerClassName} items-center justify-center gap-3 p-6 text-center`}>
//         <p className="font-semibold text-action-danger">{variantQuery.error.message}</p>
//         <div className="flex gap-2">
//           <button type="button" onClick={() => void variantQuery.refetch()} className="inline-flex items-center gap-2 rounded-lg border border-ash-light bg-white px-3 py-2 text-sm font-semibold text-text-main hover:bg-ash-lighter">
//             <RefreshCw size={16} aria-hidden="true" /> Try again
//           </button>
//           <button type="button" onClick={goBack} className="rounded-lg bg-action-primary px-3 py-2 text-sm font-semibold text-white hover:bg-action-primary-hover">Back</button>
//         </div>
//       </div>
//     );
//   }

//   const variant = variantQuery.data;

//   return (
//     <>
//       <ClientStudioView
//         variant={variant}
//         showsPrices
//         containerClassName={layout.containerClassName}
//         onBack={goBack}
//         actions={
//           <>
//             <button type="button" onClick={() => setIsShareOpen(true)} className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-2 text-sm font-semibold hover:bg-white/20">
//               <Share2 size={16} aria-hidden="true" /> Share
//             </button>
//             <button type="button" onClick={layout.toggle} className="rounded-lg bg-white/10 p-2 hover:bg-white/20" aria-label={layout.isExpanded ? "CRM layout" : "Expand"} title={layout.isExpanded ? "CRM layout" : "Expand"}>
//               {layout.isExpanded ? <Minimize2 size={16} aria-hidden="true" /> : <Maximize2 size={16} aria-hidden="true" />}
//             </button>
//           </>
//         }
//       />
//       {isShareOpen && <ClientShareDialog organizationId={organizationId} variant={variant} onClose={() => setIsShareOpen(false)} />}
//     </>
//   );
// };

// export default ClientStudioSinglePage;





//  SECOND VERSION

import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
// import { Loader2, Maximize2, Minimize2, RefreshCw, Share2 } from "lucide-react";
//////////////////////////////CHANGES STARTED////////////////////////////
import { FileText, Loader2, Maximize2, Minimize2, RefreshCw, Share2 } from "lucide-react";
import { ConvertToInternalQuoteButton } from "../../components/viewer/ConvertToInternalQuoteButton";
import { StudioDocumentsPage } from "../../pages/StudioDocumentsPage";
///////////////////////////////CHAGNES ENDED////////////////////////////////////
import { useViewerLayout } from "../../hooks/useViewerLayout";
import { ClientShareDialog } from "../components/ClientShareDialog";
import { ClientStudioView } from "../components/ClientStudioView";
import { useStudioVariant } from "../hooks/useClientVariantStudio";

/** Route "studio/client/single/:id": one saved variation, for looking at only. Nothing can be changed or saved. */
export const ClientStudioSinglePage = () => {
  const { organizationId = "", id: variantId = "" } = useParams<{ organizationId: string; id: string }>();
  const navigate = useNavigate();
  const variantQuery = useStudioVariant(organizationId, variantId);
  const layout = useViewerLayout();
  const [isShareOpen, setIsShareOpen] = useState(false);
  //////////////////////////////CHANGES STARTED////////////////////////////
  // Documents of the saved variation (quotation, drawings, cut list, BOQ, project cost…), look only.
  const [isDocumentsOpen, setIsDocumentsOpen] = useState(false);
  ///////////////////////////////CHAGNES ENDED////////////////////////////////////

  const goBack = () => navigate("../../main", { relative: "path" });

  if (variantQuery.isPending) {
    return (
      <div className={`${layout.containerClassName} items-center justify-center gap-2 text-text-muted`}>
        <Loader2 size={20} className="animate-spin" aria-hidden="true" /> Loading the studio…
      </div>
    );
  }

  if (variantQuery.isError) {
    return (
      <div className={`${layout.containerClassName} items-center justify-center gap-3 p-6 text-center`}>
        <p className="font-semibold text-action-danger">{variantQuery.error.message}</p>
        <div className="flex gap-2">
          <button type="button" onClick={() => void variantQuery.refetch()} className="inline-flex items-center gap-2 rounded-lg border border-ash-light bg-white px-3 py-2 text-sm font-semibold text-text-main hover:bg-ash-lighter">
            <RefreshCw size={16} aria-hidden="true" /> Try again
          </button>
          <button type="button" onClick={goBack} className="rounded-lg bg-action-primary px-3 py-2 text-sm font-semibold text-white hover:bg-action-primary-hover">Back</button>
        </div>
      </div>
    );
  }

  const variant = variantQuery.data;

  //////////////////////////////CHANGES STARTED////////////////////////////
  // Same documents as the studio variant single page, from the saved variation. Nothing is edited or saved here.
  if (isDocumentsOpen) {
    return (
      <div className={layout.containerClassName}>
        <StudioDocumentsPage studio={variant} onClose={() => setIsDocumentsOpen(false)} isReadOnly />
      </div>
    );
  }
  ///////////////////////////////CHAGNES ENDED////////////////////////////////////

  return (
    <>
      <ClientStudioView
        variant={variant}
        showsPrices
        containerClassName={layout.containerClassName}
        onBack={goBack}
        //////////////////////////////CHANGES STARTED////////////////////////////
        // Convert the saved variation (its saved rooms and rates, as they are) into a new internal quote.
        panelTop={<ConvertToInternalQuoteButton studioId={String(variant._id)} quoteNo={variant.quoteNo} hasUnsavedChanges={false} source="variant" />}
        ///////////////////////////////CHAGNES ENDED////////////////////////////////////
        actions={
          <>
            {/* //////////////////////////////CHANGES STARTED//////////////////////////// */}
            <button type="button" onClick={() => setIsDocumentsOpen(true)} className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-2 text-sm font-semibold hover:bg-white/20" title="Quotation PDF, drawings, cut list, BOQ and project cost of this variation">
              <FileText size={16} aria-hidden="true" /> Documents
            </button>
            {/* ///////////////////////////////CHAGNES ENDED//////////////////////////////////// */}
            <button type="button" onClick={() => setIsShareOpen(true)} className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-2 text-sm font-semibold hover:bg-white/20">
              <Share2 size={16} aria-hidden="true" /> Share
            </button>
            <button type="button" onClick={layout.toggle} className="rounded-lg bg-white/10 p-2 hover:bg-white/20" aria-label={layout.isExpanded ? "CRM layout" : "Expand"} title={layout.isExpanded ? "CRM layout" : "Expand"}>
              {layout.isExpanded ? <Minimize2 size={16} aria-hidden="true" /> : <Maximize2 size={16} aria-hidden="true" />}
            </button>
          </>
        }
      />
      {isShareOpen && <ClientShareDialog organizationId={organizationId} variant={variant} onClose={() => setIsShareOpen(false)} />}
    </>
  );
};

export default ClientStudioSinglePage;