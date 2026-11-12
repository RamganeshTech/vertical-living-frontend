import { useMutation, useQueryClient } from "@tanstack/react-query";
import { requireApi, useStudioApiClient } from "../../hooks/useStudioApi";
import type { StudioApiError } from "../../api/studioApi";
import { createStudioVariantRequest } from "../api/studioVariantApi";
import type { CreateStudioVariantPayload, StudioVariantDocument } from "../types/studioVariant.types";
// import type { StudioApiError } from "../api/studioApi";
// import { createStudioVariantRequest } from "../api/studioVariantApi";
// import type { CreateStudioVariantPayload } from "../api/studioVariantApi";
// import type { StudioVariantDocument } from "../types/studioVariant.types";
// import { requireApi, useStudioApiClient } from "./useStudioApi";

export const studioVariantQueryKeys = {
  all: (organizationId: string) => ["studioVariant", organizationId] as const,
  detail: (organizationId: string, variantId: string) => ["studioVariant", organizationId, "detail", variantId] as const,
};

export const useCreateStudioVariant = (organizationId: string, studioId: string) => {
  const api = useStudioApiClient();
  const queryClient = useQueryClient();
  return useMutation<StudioVariantDocument, StudioApiError, CreateStudioVariantPayload>({
    mutationFn: (payload) => createStudioVariantRequest(requireApi(api), organizationId, studioId, payload),
    onSuccess: (createdVariant) => {
      queryClient.setQueryData(studioVariantQueryKeys.detail(organizationId, createdVariant._id), createdVariant);
      void queryClient.invalidateQueries({ queryKey: [...studioVariantQueryKeys.all(organizationId), "list"] });
    },
  });
};