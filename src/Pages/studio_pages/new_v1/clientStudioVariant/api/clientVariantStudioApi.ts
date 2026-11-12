import type { AxiosInstance } from "axios";
import { unwrap } from "../../api/studioApi";
import type { DeletedStudioVariantResult, SharedStudioVariantView, StudioVariantDocument, StudioVariantList, StudioVariantListFilters, StudioVariantShareLinkRequest, UpdateStudioVariantRequest } from "../../studioVariant/types/studioVariant.types";
import { STUDIO_VARIANT_API_BASE_PATH } from "../../studioVariant/api/studioVariantApi";

export const listStudioVariantsRequest = (api: AxiosInstance, organizationId: string, filters: StudioVariantListFilters) =>
  unwrap<StudioVariantList>(
    api.get(`${STUDIO_VARIANT_API_BASE_PATH}/${organizationId}`, {
      params: {
        page: filters.page,
        pageSize: filters.pageSize,
        ...(filters.studioId ? { studioId: filters.studioId } : {}),
        ...(filters.projectId ? { projectId: filters.projectId } : {}),
        ...(filters.status ? { status: filters.status } : {}),
        ...(filters.searchText.trim() ? { search: filters.searchText.trim() } : {}),
      },
    }),
    "Could not load the variations"
  );

export const getStudioVariantRequest = (api: AxiosInstance, organizationId: string, variantId: string) =>
  unwrap<StudioVariantDocument>(api.get(`${STUDIO_VARIANT_API_BASE_PATH}/${organizationId}/${variantId}`), "Could not load the variation");




export const updateStudioVariantRequest = (api: AxiosInstance, organizationId: string, variantId: string, payload: UpdateStudioVariantRequest) =>
  unwrap<StudioVariantDocument>(api.put(`${STUDIO_VARIANT_API_BASE_PATH}/${organizationId}/${variantId}`, payload), "Could not save the variation");

export const deleteStudioVariantRequest = (api: AxiosInstance, organizationId: string, variantId: string) =>
  unwrap<DeletedStudioVariantResult>(api.delete(`${STUDIO_VARIANT_API_BASE_PATH}/${organizationId}/${variantId}`), "Could not delete the variation");



export const getSharedStudioVariantRequest = (api: AxiosInstance, token: string) =>
  unwrap<SharedStudioVariantView>(api.get(`${STUDIO_VARIANT_API_BASE_PATH}/shared/${encodeURIComponent(token)}`), "Could not open this link");

export const createStudioVariantShareLinkRequest = (api: AxiosInstance, organizationId: string, variantId: string, payload: StudioVariantShareLinkRequest) =>
  unwrap<StudioVariantDocument>(api.post(`${STUDIO_VARIANT_API_BASE_PATH}/${organizationId}/${variantId}/share-links`, payload), "Could not create the share link");

export const revokeStudioVariantShareLinkRequest = (api: AxiosInstance, organizationId: string, variantId: string, shareLinkId: string) =>
  unwrap<StudioVariantDocument>(api.delete(`${STUDIO_VARIANT_API_BASE_PATH}/${organizationId}/${variantId}/share-links/${shareLinkId}`), "Could not turn off the share link");