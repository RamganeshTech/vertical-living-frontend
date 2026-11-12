//studioApi.ts 
import { isAxiosError } from "axios";
import type { AxiosInstance } from "axios";
import type {
  ApiErrorBody,
  ApiSuccessBody,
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
import type { StudioSettings } from "../types/studio.types";

/** Base path of the Studio routes. TODO (check imports only): match where the router is mounted. */
export const STUDIO_API_BASE_PATH = "/studios";

/** An API failure with the server message, validation errors and, for conflicts, the current version. */
export class StudioApiError extends Error {
  readonly statusCode: number;
  readonly validationErrors: string[];
  readonly currentVersion: number | null;

  constructor(message: string, statusCode: number, validationErrors: string[], currentVersion: number | null) {
    super(message);
    this.name = "StudioApiError";
    this.statusCode = statusCode;
    this.validationErrors = validationErrors;
    this.currentVersion = currentVersion;
  }

  get isVersionConflict(): boolean {
    return this.statusCode === 409;
  }
}

const isErrorBody = (candidate: unknown): candidate is ApiErrorBody =>
  typeof candidate === "object" && candidate !== null && (candidate as { ok?: unknown }).ok === false;

const toStudioApiError = (error: unknown, fallbackMessage: string): StudioApiError => {
  if (isAxiosError(error)) {
    const responseBody: unknown = error.response?.data;
    if (isErrorBody(responseBody)) {
      return new StudioApiError(
        responseBody.message,
        error.response?.status ?? 0,
        responseBody.errors ?? [],
        responseBody.currentVersion ?? null
      );
    }
    return new StudioApiError(error.message || fallbackMessage, error.response?.status ?? 0, [], null);
  }
  return new StudioApiError(error instanceof Error ? error.message : fallbackMessage, 0, [], null);
};

export const unwrap = async <ResponseData>(request: Promise<{ data: ApiSuccessBody<ResponseData> | ApiErrorBody }>, fallbackMessage: string) => {
  try {
    const { data: responseBody } = await request;
    if (!responseBody.ok) throw new StudioApiError(responseBody.message, 200, responseBody.errors ?? [], null);
    return responseBody.data;
  } catch (error) {
    if (error instanceof StudioApiError) throw error;
    throw toStudioApiError(error, fallbackMessage);
  }
};

export const createStudioRequest = (api: AxiosInstance, organizationId: string, payload: CreateStudioRequest) =>
  unwrap<StudioDocument>(api.post(`${STUDIO_API_BASE_PATH}/${organizationId}/create`, payload), "Could not create the studio");

export const getStudioRequest = (api: AxiosInstance, organizationId: string, studioId: string) =>
  unwrap<StudioDocument>(api.get(`${STUDIO_API_BASE_PATH}/${organizationId}/${studioId}`), "Could not load the studio");

export const listStudiosRequest = (api: AxiosInstance, organizationId: string, filters: StudioListFilters) =>
  unwrap<StudioList>(
    api.get(`${STUDIO_API_BASE_PATH}/${organizationId}`, {
      params: {
        page: filters.page,
        pageSize: filters.pageSize,
        ...(filters.projectId ? { projectId: filters.projectId } : {}),
        ...(filters.status ? { status: filters.status } : {}),
        ...(filters.searchText.trim() ? { search: filters.searchText.trim() } : {}),
      },
    }),
    "Could not load the studios"
  );

export const updateStudioRequest = (api: AxiosInstance, organizationId: string, studioId: string, payload: UpdateStudioRequest) =>
  unwrap<StudioDocument>(api.put(`${STUDIO_API_BASE_PATH}/${organizationId}/${studioId}`, payload), "Could not save the studio");

export const deleteStudioRequest = (api: AxiosInstance, organizationId: string, studioId: string) =>
  unwrap<DeletedStudioResult>(api.delete(`${STUDIO_API_BASE_PATH}/${organizationId}/${studioId}`), "Could not delete the studio");

export const createShareLinkRequest = (api: AxiosInstance, organizationId: string, studioId: string, payload: ShareLinkRequest) =>
  unwrap<StudioDocument>(api.post(`${STUDIO_API_BASE_PATH}/${organizationId}/${studioId}/share-links`, payload), "Could not create the share link");

export const revokeShareLinkRequest = (api: AxiosInstance, organizationId: string, studioId: string, shareLinkId: string) =>
  unwrap<StudioDocument>(api.delete(`${STUDIO_API_BASE_PATH}/${organizationId}/${studioId}/share-links/${shareLinkId}`), "Could not turn off the share link");

/** Public: no sign-in. Uses the public client from integration/publicApi.ts. */
export const getSharedStudioRequest = (api: AxiosInstance, shareToken: string) =>
  unwrap<SharedStudioView>(api.get(`${STUDIO_API_BASE_PATH}/shared/${encodeURIComponent(shareToken)}`), "Could not open this link");

export const getStudioSettingsRequest = (api: AxiosInstance, organizationId: string) =>
  unwrap<StudioSettings>(api.get(`${STUDIO_API_BASE_PATH}/${organizationId}/settings`), "Could not load the Studio settings");

export const saveStudioSettingsRequest = (api: AxiosInstance, organizationId: string, payload: StudioSettingsForSave) =>
  unwrap<StudioSettings>(api.put(`${STUDIO_API_BASE_PATH}/${organizationId}/settings`, payload), "Could not save the Studio settings");

export const setPriceLockRequest = (api: AxiosInstance, organizationId: string, studioId: string, payload: PriceLockRequest) =>
  unwrap<StudioDocument>(api.put(`${STUDIO_API_BASE_PATH}/${organizationId}/${studioId}/price-lock`, payload), "Could not change the price lock");

export const uploadPriceListRequest = (api: AxiosInstance, organizationId: string, studioId: string, payload: PriceListUploadRequest) => {
  const formData = new FormData();
  formData.append("file", payload.file);
  formData.append("version", String(payload.version));
  formData.append("rowCount", String(payload.rowCount));
  formData.append("studioRates", JSON.stringify(payload.studioRates));
  return unwrap<StudioDocument>(
    api.put(`${STUDIO_API_BASE_PATH}/${organizationId}/${studioId}/upload-price-list`, formData, { headers: { "Content-Type": "multipart/form-data" } }),
    "Could not save the price list"
  );
};

export const uploadFloorPlanRequest = (
  api: AxiosInstance,
  organizationId: string,
  studioId: string,
  payload: FloorPlanUploadRequest,
  onUploadProgress?: (uploadedPercentage: number) => void
) => {
  const formData = new FormData();
  formData.append("file", payload.file);
  formData.append("version", String(payload.version));
  formData.append("importMode", payload.importMode);
  formData.append("addOpenings", String(payload.addOpenings));
  formData.append("addSuggestedFurniture", String(payload.addSuggestedFurniture));
  formData.append("extraction", JSON.stringify(payload.extraction));
  formData.append("rooms", JSON.stringify(payload.rooms));
  return unwrap<StudioDocument>(
    api.put(`${STUDIO_API_BASE_PATH}/${organizationId}/${studioId}/upload-floor-plan`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
      onUploadProgress: (progressEvent) => {
        if (onUploadProgress && progressEvent.total) {
          onUploadProgress(Math.round((progressEvent.loaded / progressEvent.total) * 100));
        }
      },
    }),
    "Could not upload the floor plan"
  );
};
