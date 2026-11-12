import { useParams } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { ClientStudioView } from "../components/ClientStudioView";
import { useSharedStudioVariant } from "../hooks/useClientVariantStudio";
import type { StudioVariantDocument } from "../../studioVariant/types/studioVariant.types";

/** Public route "/studio-view/:token": a variation for the client, without login. */
export const SharedStudioVariantPage = () => {
  const { token = "" } = useParams<{ token: string }>();
  const sharedQuery = useSharedStudioVariant(token);

  if (sharedQuery.isPending) {
    return (
      <div className="flex h-screen items-center justify-center gap-2 text-text-muted">
        <Loader2 size={20} className="animate-spin" aria-hidden="true" /> Opening the studio…
      </div>
    );
  }

  if (sharedQuery.isError) {
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-2 p-6 text-center">
        <p className="text-lg font-bold text-text-strong">This link is not valid or has expired</p>
        <p className="text-sm text-text-muted">Please ask for a new link.</p>
      </div>
    );
  }

  const shared = sharedQuery.data;
  return (
    <ClientStudioView
      // The viewer fills in what was removed for sharing (rates, settings) with empty defaults.
      variant={shared as unknown as StudioVariantDocument}
      showsPrices={shared.showsPrices}
      containerClassName="flex h-screen w-full flex-col bg-white"
      isPublic
    />
  );
};

export default SharedStudioVariantPage;