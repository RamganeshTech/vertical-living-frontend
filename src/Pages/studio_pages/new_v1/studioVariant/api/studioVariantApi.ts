import type { AxiosInstance } from "axios";
// import type { CreateStudioVariantPayload, StudioVariantDocument } from "../types/studioVariant.types";
import { unwrap } from "../../api/studioApi";
import type { CreateStudioVariantPayload, StudioVariantDocument } from "../types/studioVariant.types";

export const STUDIO_VARIANT_API_BASE_PATH = "/studio-variants";

export const createStudioVariantRequest = (api: AxiosInstance, organizationId: string, studioId: string, payload: CreateStudioVariantPayload) =>
  unwrap<StudioVariantDocument>(
    api.post(`${STUDIO_VARIANT_API_BASE_PATH}/${organizationId}/${studioId}/create`, payload),
    "Could not create the variation"
  );