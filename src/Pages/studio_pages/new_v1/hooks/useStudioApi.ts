//  my version
// useStudioApi.ts
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AxiosInstance } from "axios";
import { studioPublicApi } from "../integration/publicApi";
import {
  createStudioRequest,
  deleteStudioRequest,
  getStudioRequest,
  listStudiosRequest,
  createShareLinkRequest,
  getStudioSettingsRequest,
  saveStudioSettingsRequest,
  getSharedStudioRequest,
  revokeShareLinkRequest,
  setPriceLockRequest,
  updateStudioRequest,
  uploadFloorPlanRequest,
  uploadPriceListRequest,
  previewInternalQuoteRequest,
  createInternalQuoteRequest,

// } from "../api/studioApi";

////////////////////////////////CHANGES STARTED/////////////////////////////////////////
  readFloorPlanWithAiRequest,
  ///////////////////////////////CHANGES ENDED////////////////////////////////////////////////
} from "../api/studioApi";
////////////////////////////////CHANGES STARTED/////////////////////////////////////////
import type { AiFloorPlanResult } from "../planReader/aiPlanReader";
///////////////////////////////CHANGES ENDED////////////////////////////////////////////////

import { STUDIO_API_BASE_PATH } from "../api/studioApi";
import { STUDIO_VARIANT_API_BASE_PATH } from "../studioVariant/api/studioVariantApi";

import type { StudioApiError, StudioInternalQuoteResult } from "../api/studioApi";
import type { StudioSettings } from "../types/studio.types";
import type {
  CreateStudioRequest,
  DeletedStudioResult,
  FloorPlanUploadRequest,
  PriceListUploadRequest,
  PriceLockRequest,
  SharedStudioView,
  ShareLinkRequest,
  StudioSettingsForSave,
  StudioDocument,
  StudioList,
  StudioListFilters,
  UpdateStudioRequest,
} from "../types/studioApi.types";
import useGetRole from "../../../../Hooks/useGetRole";
import { getApiForRole } from "../../../../utils/roleCheck";

/** Query keys for the Studio module, scoped by organisation. */
export const studioQueryKeys = {
  all: (organizationId: string) => ["studio", organizationId] as const,
  list: (organizationId: string, filters: StudioListFilters) => ["studio", organizationId, "list", filters] as const,
  detail: (organizationId: string, studioId: string) => ["studio", organizationId, "detail", studioId] as const,
};

/** The axios instance for the signed-in role, the same way other CRM hooks get it. */
export const useStudioApiClient = (): AxiosInstance | null => {
  const { role } = useGetRole();
  if (!role) return null;
  return getApiForRole(role) ?? null;
};

export const requireApi = (api: AxiosInstance | null): AxiosInstance => {
  if (!api) throw new Error("You do not have access to the Studio");
  return api;
};

export const useStudioList = (organizationId: string, filters: StudioListFilters) => {
  const api = useStudioApiClient();
  return useQuery<StudioList, StudioApiError>({
    queryKey: studioQueryKeys.list(organizationId, filters),
    queryFn: () => listStudiosRequest(requireApi(api), organizationId, filters),
    enabled: Boolean(api && organizationId),
    placeholderData: keepPreviousData,
    refetchOnWindowFocus: false,
  });
};

export const useStudio = (organizationId: string, studioId: string) => {
  const api = useStudioApiClient();
  return useQuery<StudioDocument, StudioApiError>({
    queryKey: studioQueryKeys.detail(organizationId, studioId),
    queryFn: () => getStudioRequest(requireApi(api), organizationId, studioId),
    enabled: Boolean(api && organizationId && studioId),
    refetchOnWindowFocus: false,
    retry: false,
  });
};

export const useCreateStudio = (organizationId: string) => {
  const api = useStudioApiClient();
  const queryClient = useQueryClient();
  return useMutation<StudioDocument, StudioApiError, CreateStudioRequest>({
    mutationFn: (payload) => createStudioRequest(requireApi(api), organizationId, payload),
    onSuccess: (createdStudio) => {
      queryClient.setQueryData(studioQueryKeys.detail(organizationId, createdStudio._id), createdStudio);
      void queryClient.invalidateQueries({ queryKey: [...studioQueryKeys.all(organizationId), "list"] });
    },
  });
};

export const useUpdateStudio = (organizationId: string, studioId: string) => {
  const api = useStudioApiClient();
  const queryClient = useQueryClient();
  return useMutation<StudioDocument, StudioApiError, UpdateStudioRequest>({
    mutationFn: (payload) => updateStudioRequest(requireApi(api), organizationId, studioId, payload),
    onSuccess: (savedStudio) => {
      queryClient.setQueryData(studioQueryKeys.detail(organizationId, studioId), savedStudio);
      void queryClient.invalidateQueries({ queryKey: [...studioQueryKeys.all(organizationId), "list"] });
    },
    onError: (saveError) => {
      // Someone else saved first: fetch their version so "Reload" shows it.
      if (saveError.isVersionConflict) void queryClient.invalidateQueries({ queryKey: studioQueryKeys.detail(organizationId, studioId) });
    },
  });
};

export const useDeleteStudio = (organizationId: string) => {
  const api = useStudioApiClient();
  const queryClient = useQueryClient();
  return useMutation<DeletedStudioResult, StudioApiError, string>({
    mutationFn: (studioId) => deleteStudioRequest(requireApi(api), organizationId, studioId),
    onSuccess: (deletedStudio) => {
      queryClient.removeQueries({ queryKey: studioQueryKeys.detail(organizationId, deletedStudio.studioId) });
      void queryClient.invalidateQueries({ queryKey: [...studioQueryKeys.all(organizationId), "list"] });
    },
  });
};

export interface FloorPlanUploadVariables {
  payload: FloorPlanUploadRequest;
  onUploadProgress?: (uploadedPercentage: number) => void;
}

export const useUploadFloorPlan = (organizationId: string, studioId: string) => {
  const api = useStudioApiClient();
  const queryClient = useQueryClient();
  return useMutation<StudioDocument, StudioApiError, FloorPlanUploadVariables>({
    mutationFn: ({ payload, onUploadProgress }) =>
      uploadFloorPlanRequest(requireApi(api), organizationId, studioId, payload, onUploadProgress),
    onSuccess: (savedStudio) => {
      queryClient.setQueryData(studioQueryKeys.detail(organizationId, studioId), savedStudio);
      void queryClient.invalidateQueries({ queryKey: [...studioQueryKeys.all(organizationId), "list"] });
    },
    onError: (uploadError) => {
      // Someone else saved first: load their version so the next "Create rooms" sends the right version.
      if (uploadError.isVersionConflict) void queryClient.invalidateQueries({ queryKey: studioQueryKeys.detail(organizationId, studioId) });
    },
  });
};



////////////////////////////////CHANGES STARTED/////////////////////////////////////////
/** "Extract with AI" on the floor plan popup: returns Gemini's rooms and furniture; saves nothing. */
export const useReadFloorPlanWithAi = (organizationId: string, studioId: string) => {
  const api = useStudioApiClient();
  return useMutation<AiFloorPlanResult, StudioApiError, { pageImage: Blob; pageNumber: number }>({
    mutationFn: ({ pageImage, pageNumber }) => readFloorPlanWithAiRequest(requireApi(api), organizationId, studioId, pageImage, pageNumber),
  });
};
///////////////////////////////CHANGES ENDED////////////////////////////////////////////////


/** Shared shape of the studio mutations that return the saved studio and need the version check. */
const useStudioDocumentMutation = <Variables,>(organizationId: string, studioId: string, request: (api: AxiosInstance, variables: Variables) => Promise<StudioDocument>) => {
  const api = useStudioApiClient();
  const queryClient = useQueryClient();
  return useMutation<StudioDocument, StudioApiError, Variables>({
    mutationFn: (variables) => request(requireApi(api), variables),
    onSuccess: (savedStudio) => {
      queryClient.setQueryData(studioQueryKeys.detail(organizationId, studioId), savedStudio);
      void queryClient.invalidateQueries({ queryKey: [...studioQueryKeys.all(organizationId), "list"] });
    },
    onError: (mutationError) => {
      if (mutationError.isVersionConflict) void queryClient.invalidateQueries({ queryKey: studioQueryKeys.detail(organizationId, studioId) });
    },
  });
};

/** Locks or unlocks prices (owner and CTO). */
export const useSetPriceLock = (organizationId: string, studioId: string) =>
  useStudioDocumentMutation<PriceLockRequest>(organizationId, studioId, (api, payload) => setPriceLockRequest(api, organizationId, studioId, payload));

/** Stores a vendor price list and the rates matched from it. */
export const useUploadPriceList = (organizationId: string, studioId: string) =>
  useStudioDocumentMutation<PriceListUploadRequest>(organizationId, studioId, (api, payload) => uploadPriceListRequest(api, organizationId, studioId, payload));

export const useCreateShareLink = (organizationId: string, studioId: string) =>
  useStudioDocumentMutation<ShareLinkRequest>(organizationId, studioId, (api, payload) => createShareLinkRequest(api, organizationId, studioId, payload));

export const useRevokeShareLink = (organizationId: string, studioId: string) =>
  useStudioDocumentMutation<string>(organizationId, studioId, (api, shareLinkId) => revokeShareLinkRequest(api, organizationId, studioId, shareLinkId));

/** Public share page: loads the shared studio without signing in. */
export const useSharedStudio = (shareToken: string) =>
  useQuery<SharedStudioView, StudioApiError>({
    queryKey: ["studio", "shared", shareToken],
    queryFn: () => getSharedStudioRequest(studioPublicApi, shareToken),
    enabled: Boolean(shareToken),
    retry: false,
    refetchOnWindowFocus: false,
  });

/** The organisation's Studio settings (defaults when none are saved yet). */
export const useStudioSettings = (organizationId: string) => {
  const api = useStudioApiClient();
  return useQuery<StudioSettings, StudioApiError>({
    queryKey: [...studioQueryKeys.all(organizationId), "settings"],
    queryFn: () => getStudioSettingsRequest(requireApi(api), organizationId),
    enabled: Boolean(api && organizationId),
    refetchOnWindowFocus: false,
    staleTime: 5 * 60 * 1000,
  });
};

export const useSaveStudioSettings = (organizationId: string) => {
  const api = useStudioApiClient();
  const queryClient = useQueryClient();
  return useMutation<StudioSettings, StudioApiError, StudioSettingsForSave>({
    mutationFn: (payload) => saveStudioSettingsRequest(requireApi(api), organizationId, payload),
    onSuccess: (savedSettings) => {
      queryClient.setQueryData([...studioQueryKeys.all(organizationId), "settings"], savedSettings);
    },
  });
};




/* ------------------------- Studio -> internal quote ------------------------- */

/** Preview of the internal quote for the saved studio; loaded only while the dialog is open. Never cached, so it always shows the latest save. */
// export const useInternalQuotePreview = (organizationId: string, studioId: string, isEnabled: boolean) => {
////////////////////////////////CHANGES STARTED/////////////////////////////////////////
/** Preview of the internal quote for the saved studio; loaded only while the dialog is open. Never cached, so it always shows the latest save. */
/** Made from a saved studio, or from a saved variation (client studio single page). */
export type InternalQuoteSource = "studio" | "variant";
const internalQuoteBasePath = (source: InternalQuoteSource) => (source === "variant" ? STUDIO_VARIANT_API_BASE_PATH : STUDIO_API_BASE_PATH);


// export const useInternalQuotePreview = (organizationId: string, studioId: string, isEnabled: boolean, carpenterDayRate = 0) => {
export const useInternalQuotePreview = (organizationId: string, studioId: string, isEnabled: boolean, carpenterDayRate = 0, source: InternalQuoteSource = "studio") => {
///////////////////////////////CHANGES ENDED////////////////////////////////////////////////
  const api = useStudioApiClient();
  return useQuery<StudioInternalQuoteResult, StudioApiError>({
    // queryKey: ["studio", organizationId, "internal-quote-preview", studioId],
    // queryFn: () => previewInternalQuoteRequest(requireApi(api), organizationId, studioId),
    ////////////////////////////////CHANGES STARTED/////////////////////////////////////////
    // queryKey: ["studio", organizationId, "internal-quote-preview", studioId, carpenterDayRate],
    // queryFn: () => previewInternalQuoteRequest(requireApi(api), organizationId, studioId, carpenterDayRate),

    queryKey: ["studio", organizationId, "internal-quote-preview", source, studioId, carpenterDayRate],
queryFn: () => previewInternalQuoteRequest(requireApi(api), organizationId, studioId, carpenterDayRate, internalQuoteBasePath(source)),

    ///////////////////////////////CHANGES ENDED////////////////////////////////////////////////

    enabled: Boolean(api && organizationId && studioId && isEnabled),
    gcTime: 0,
    staleTime: 0,
    refetchOnWindowFocus: false,
  });
};

/** Creates the internal quote from the saved studio. */
// export const useCreateInternalQuote = (organizationId: string, studioId: string) => {
//   const api = useStudioApiClient();
//   // return useMutation<StudioInternalQuoteResult, StudioApiError, { quoteCategory?: string }>({
//   ////////////////////////////////CHANGES STARTED/////////////////////////////////////////
//   return useMutation<StudioInternalQuoteResult, StudioApiError, { quoteCategory?: string; carpenterDayRate?: number }>({
//   ///////////////////////////////CHANGES ENDED////////////////////////////////////////////////

//     mutationFn: (payload) => createInternalQuoteRequest(requireApi(api), organizationId, studioId, payload),
//   });
// };


export const useCreateInternalQuote = (organizationId: string, studioId: string, source: InternalQuoteSource = "studio") => {
  const api = useStudioApiClient();
  return useMutation<StudioInternalQuoteResult, StudioApiError, { quoteCategory?: string; carpenterDayRate?: number }>({

    mutationFn: (payload) => createInternalQuoteRequest(requireApi(api), organizationId, studioId, payload, internalQuoteBasePath(source)),
  });
};
