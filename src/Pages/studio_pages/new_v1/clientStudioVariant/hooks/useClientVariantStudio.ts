import { useCallback, useMemo, useState } from "react";
import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";
import type { StudioApiError } from "../../api/studioApi";
import type { StudioViewportController } from "../../components/viewer/StudioViewport";
import { mapStudioToEditorModel } from "../../editor/editorModel";
import { requireApi, useStudioApiClient } from "../../hooks/useStudioApi";
import type { EditorSelection, ViewMode } from "../../hooks/useStudioEditor";
import type { DeletedStudioVariantResult, SharedStudioVariantView, StudioVariantDocument, StudioVariantList, StudioVariantListFilters, StudioVariantShareLinkRequest, UpdateStudioVariantRequest } from "../../studioVariant/types/studioVariant.types";
import { studioVariantQueryKeys } from "../../studioVariant/hooks/useStudioVariantApi";
import { createStudioVariantShareLinkRequest, deleteStudioVariantRequest, getSharedStudioVariantRequest, getStudioVariantRequest, listStudioVariantsRequest, revokeStudioVariantShareLinkRequest, updateStudioVariantRequest } from "../api/clientVariantStudioApi";
import { queryClient } from "../../../../../QueryClient/queryClient";
import { studioPublicApi } from "../../integration/publicApi";
import type { AxiosInstance } from "axios";
// import type { StudioVariantDocument, StudioVariantList, StudioVariantListFilters } from "../types/studioVariant.types";

export const useStudioVariantList = (organizationId: string, filters: StudioVariantListFilters) => {
  const api = useStudioApiClient();
  return useQuery<StudioVariantList, StudioApiError>({
    queryKey: [...studioVariantQueryKeys.all(organizationId), "list", filters],
    queryFn: () => listStudioVariantsRequest(requireApi(api), organizationId, filters),
    enabled: Boolean(api && organizationId),
    placeholderData: keepPreviousData,
    refetchOnWindowFocus: false,
  });
};

export const useStudioVariant = (organizationId: string, variantId: string) => {
  const api = useStudioApiClient();
  return useQuery<StudioVariantDocument, StudioApiError>({
    queryKey: studioVariantQueryKeys.detail(organizationId, variantId),
    queryFn: () => getStudioVariantRequest(requireApi(api), organizationId, variantId),
    enabled: Boolean(api && organizationId && variantId),
    refetchOnWindowFocus: false,
    retry: false,
  });
};

/** A look-only controller for the 3D viewport: which room is open, the view mode and the pick. No edits, no saving. */
export const useVariantViewer = (variant: StudioVariantDocument | undefined): StudioViewportController => {
  const draft = useMemo(() => (variant ? mapStudioToEditorModel(variant) : null), [variant]);
  const [focusedRoomKey, setFocusedRoomKey] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>("orbit");
  const [selection, setSelection] = useState<EditorSelection>(null);
  const focusedRoom = useMemo(() => (draft && focusedRoomKey ? draft.rooms.find((room) => room.clientKey === focusedRoomKey) ?? null : null), [draft, focusedRoomKey]);

  const focusRoom = useCallback((roomKey: string | null) => {
    setFocusedRoomKey(roomKey);
    setSelection(null);
    if (roomKey === null) setViewMode((currentMode) => (currentMode === "eyeLevel" || currentMode === "panorama" ? "orbit" : currentMode));
  }, []);

  const changeViewMode = useCallback(
    (mode: ViewMode) => {
      setViewMode(mode);
      if ((mode === "eyeLevel" || mode === "panorama") && !focusedRoomKey && draft && draft.rooms.length > 0) setFocusedRoomKey(draft.rooms[0].clientKey);
    },
    [draft, focusedRoomKey]
  );

  return {
    draft,
    focusedRoomKey,
    focusedRoom,
    viewMode,
    selection,
    shadowCastingLightLimit: draft?.viewerSettings.shadowCastingLightLimit ?? 4,
    setSelection,
    focusRoom,
    changeViewMode,
    updateRoom: () => undefined,
  };
};


export const useUpdateStudioVariant = (organizationId: string, variantId: string) => {
  const api = useStudioApiClient();
  return useMutation<StudioVariantDocument, StudioApiError, UpdateStudioVariantRequest>({
    mutationFn: (payload) => updateStudioVariantRequest(requireApi(api), organizationId, variantId, payload),
    onSuccess: (savedVariant) => {
      queryClient.setQueryData(studioVariantQueryKeys.detail(organizationId, variantId), savedVariant);
      void queryClient.invalidateQueries({ queryKey: [...studioVariantQueryKeys.all(organizationId), "list"] });
    },
    onError: (saveError) => {
      if (saveError.isVersionConflict) void queryClient.invalidateQueries({ queryKey: studioVariantQueryKeys.detail(organizationId, variantId) });
    },
  });
};

export const useDeleteStudioVariant = (organizationId: string) => {
  const api = useStudioApiClient();
  return useMutation<DeletedStudioVariantResult, StudioApiError, string>({
    mutationFn: (variantId) => deleteStudioVariantRequest(requireApi(api), organizationId, variantId),
    onSuccess: (deletedVariant) => {
      queryClient.removeQueries({ queryKey: studioVariantQueryKeys.detail(organizationId, deletedVariant.variantId) });
      void queryClient.invalidateQueries({ queryKey: [...studioVariantQueryKeys.all(organizationId), "list"] });
    },
  });
};


/** Public share page: no login. */
export const useSharedStudioVariant = (token: string) =>
  useQuery<SharedStudioVariantView, StudioApiError>({
    queryKey: ["studioVariant", "shared", token],
    queryFn: () => getSharedStudioVariantRequest(studioPublicApi, token),
    enabled: Boolean(token),
    retry: false,
    refetchOnWindowFocus: false,
  });


const useVariantDocumentMutation = <Variables,>(
  organizationId: string,
  variantId: string,
  request: (api: AxiosInstance, variables: Variables) => Promise<StudioVariantDocument>
) => {
  const api = useStudioApiClient();

  return useMutation<StudioVariantDocument, StudioApiError, Variables>({
    mutationFn: (variables) => request(requireApi(api), variables),
    onSuccess: (savedVariant) => {
      queryClient.setQueryData(
        studioVariantQueryKeys.detail(organizationId, variantId),
        savedVariant
      );
    },
  });
};

export const useCreateStudioVariantShareLink = (organizationId: string, variantId: string) =>
  useVariantDocumentMutation<StudioVariantShareLinkRequest>(organizationId, variantId, (api, payload) => createStudioVariantShareLinkRequest(api, organizationId, variantId, payload));

export const useRevokeStudioVariantShareLink = (organizationId: string, variantId: string) =>
  useVariantDocumentMutation<string>(organizationId, variantId, (api, shareLinkId) => revokeStudioVariantShareLinkRequest(api, organizationId, variantId, shareLinkId));