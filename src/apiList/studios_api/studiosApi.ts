import { type AxiosInstance } from "axios";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import useGetRole from "../../Hooks/useGetRole";
import { getApiForRole } from "../../utils/roleCheck";
import type { Studio, StudioStatus } from "../../Pages/studio_pages/StudioTypes";

interface ExtractFloorPlanPayload {
  file: File;
  organizationId: string;
  fieldName?: string; // Defaults to "file" or custom field like "floorPlan"
  api: AxiosInstance;
  onUploadProgress?: (progressEvent: any) => void;
}

export const extractFloorPlanApi = async ({
  file,
  organizationId,
  fieldName = "file",
  api,
  onUploadProgress,
}: ExtractFloorPlanPayload) => {
  const formData = new FormData();
  formData.append(fieldName, file);

  const { data } = await api.post(`/studios/${organizationId}/save`, formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
    onUploadProgress,
  });

  if (!data.ok) {
    throw new Error(data.message || "Failed to extract floor plan");
  }

  return data.data;
};




export interface GetAllStudiosParams {
  organizationId: string;
  page?: number;
  limit?: number;
  status?: StudioStatus;
  projectId?: string;
  search?: string;
  api: AxiosInstance;
}

export interface StudioListItem {
  _id: string;
  name: string;
  status: StudioStatus;
  projectId?: string;
  floorPlan?: {
    _id: string;
    type: "image" | "pdf";
    url: string;
    originalName?: string;
    uploadedAt: string;
  };
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
  roomCount: number;
  includedRoomCount: number;
  warningCount: number;
}

export interface GetAllStudiosResponse {
  studios: StudioListItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

// 1. GET all studios (paginated)
export const getAllStudiosApi = async ({
  organizationId,
  page = 1,
  limit = 10,
  status,
  projectId,
  search,
  api,
}: GetAllStudiosParams): Promise<GetAllStudiosResponse> => {
  const { data } = await api.get(`/studios/${organizationId}`, {
    params: {
      page,
      limit,
      ...(status && { status }),
      ...(projectId && { projectId }),
      ...(search && { search }),
    },
  });

  if (!data.ok) {
    throw new Error(data.message || "Could not fetch studios");
  }

  return data.data;
};

// 2. GET single studio by ID
export const getStudioByIdApi = async ({
  organizationId,
  studioId,
  api,
}: {
  organizationId: string;
  studioId: string;
  api: AxiosInstance;
}) => {
  const { data } = await api.get(`/studios/${organizationId}/${studioId}`);

  if (!data.ok) {
    throw new Error(data.message || "Could not fetch the studio");
  }

  return data.data as Studio;
};

// 3. DELETE studio
export const deleteStudioApi = async ({
  organizationId,
  studioId,
  api,
}: {
  organizationId: string;
  studioId: string;
  api: AxiosInstance;
}) => {
  const { data } = await api.delete(`/studios/${organizationId}/${studioId}`);

  if (!data.ok) {
    throw new Error(data.message || "Could not delete the studio");
  }

  return data;
};




const ALLOWED_STUDIO_ROLES = ["owner", "staff", "CTO"];

interface UseExtractFloorPlanParams {
  file: File;
  organizationId: string
  fieldName?: string;
  onUploadProgress?: (progressEvent: any) => void;
}

export const useExtractFloorPlan = () => {
  const queryClient = useQueryClient();
  const { role } = useGetRole();
  const api = getApiForRole(role!);

  return useMutation({
    mutationFn: async ({
      file,
      organizationId,
      fieldName = "file",
      onUploadProgress,
    }: UseExtractFloorPlanParams) => {
      if (!role || !ALLOWED_STUDIO_ROLES.includes(role)) {
        throw new Error("Not allowed to make this API call");
      }
      if (!api) {
        throw new Error("API instance not found for role");
      }

      return await extractFloorPlanApi({
        file,
        organizationId,
        fieldName,
        api,
        onUploadProgress,
      });
    },
    onSuccess: (_data) => {
      // Invalidate relevant studio queries if applicable
      queryClient.invalidateQueries({
        queryKey: ["studios", "floorPlans"],
      });
    },
  });
};




interface UseInfiniteStudiosOptions {
  organizationId?: string;
  limit?: number;
  status?: StudioStatus | undefined;
  projectId?: string;
  search?: string;
}

// 1. Infinite Query Hook for Studio Listing
export const useInfiniteStudios = ({
  organizationId,
  limit = 10,
  status,
  projectId,
  search,
}: UseInfiniteStudiosOptions) => {
  const { role } = useGetRole();
  const api = getApiForRole(role!);

  return useInfiniteQuery<GetAllStudiosResponse, Error>({
    queryKey: ["studios", "list", organizationId, { status, projectId, search, limit }],
    queryFn: async ({ pageParam = 1 }) => {
      if (!role || !ALLOWED_STUDIO_ROLES.includes(role)) {
        throw new Error("Not allowed to make this API call");
      }
      if (!api) {
        throw new Error("API instance not found for role");
      }
      if (!organizationId) {
        throw new Error("Organization ID is required");
      }

      return await getAllStudiosApi({
        organizationId,
        page: pageParam as number,
        limit,
        status,
        projectId,
        search,
        api,
      });
    },
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
      return lastPage.pagination.hasNext
        ? lastPage.pagination.page + 1
        : undefined;
    },
    getPreviousPageParam: (firstPage) => {
      return firstPage.pagination.hasPrev
        ? firstPage.pagination.page - 1
        : undefined;
    },
    enabled: Boolean(organizationId && role && ALLOWED_STUDIO_ROLES.includes(role) && api),
  });
};

// 2. Query Hook for Single Studio
export const useGetStudioById = ({
  organizationId,
  studioId,
}: {
  organizationId?: string;
  studioId?: string;
}) => {
  const { role } = useGetRole();
  const api = getApiForRole(role!);

  return useQuery({
    queryKey: ["studios", "detail", organizationId, studioId],
    queryFn: async () => {
      if (!role || !ALLOWED_STUDIO_ROLES.includes(role)) {
        throw new Error("Not allowed to make this API call");
      }
      if (!api) {
        throw new Error("API instance not found for role");
      }
      if (!organizationId || !studioId) {
        throw new Error("Organization ID and Studio ID are required");
      }

      return await getStudioByIdApi({
        organizationId,
        studioId,
        api,
      });
    },
    enabled: Boolean(
      organizationId &&
      studioId &&
      role &&
      ALLOWED_STUDIO_ROLES.includes(role) &&
      api
    ),
  });
};

// 3. Mutation Hook for Delete Studio
export const useDeleteStudio = () => {
  const queryClient = useQueryClient();
  const { role } = useGetRole();
  const api = getApiForRole(role!);

  return useMutation({
    mutationFn: async ({
      organizationId,
      studioId,
    }: {
      organizationId: string;
      studioId: string;
    }) => {
      if (!role || !ALLOWED_STUDIO_ROLES.includes(role)) {
        throw new Error("Not allowed to make this API call");
      }
      if (!api) {
        throw new Error("API instance not found for role");
      }

      return await deleteStudioApi({
        organizationId,
        studioId,
        api,
      });
    },
    onSuccess: (_, variables) => {
      // Invalidate infinite studio lists scoped to this organization
      queryClient.invalidateQueries({
        queryKey: ["studios", "list", variables.organizationId],
      });
      // Invalidate the deleted studio's detail cache
      queryClient.invalidateQueries({
        queryKey: ["studios", "detail", variables.organizationId, variables.studioId],
      });
    },
  });
};



export interface CreateStudioPayload {
  name?: string;
  projectId?: string;
  mmPerPixel?: number;
  importOptions?: { addOpenings?: boolean; addFurniture?: boolean };
  rooms?: unknown;
}

export interface CreateStudioApiParams {
  file: File;
  organizationId: string;
  payload: CreateStudioPayload;
  fieldName?: string; // Multer expects "file" by default
  api: AxiosInstance;
  onUploadProgress?: (progressEvent: any) => void;
}

export const createStudioApi = async ({
  file,
  organizationId,
  payload,
  fieldName = "file",
  api,
  onUploadProgress,
}: CreateStudioApiParams) => {
  const formData = new FormData();
  formData.append(fieldName, file);
  // Backend expects `req.body.payload` to be a valid JSON string
  formData.append("payload", JSON.stringify(payload));

  // const { data } = await api.post(`/studios/${organizationId}/create`, formData, {
  //   headers: {
  //     "Content-Type": "multipart/form-data",
  //   },
  //   onUploadProgress,
  // });

  const { data } = await api.post(`/studios/${organizationId}/create`, formData, { onUploadProgress });

  if (!data.ok) {
    throw new Error(data.message || "Failed to create studio");
  }

  return data.data;
};

export interface UseCreateStudioParams {
  file: File;
  organizationId: string;
  payload: CreateStudioPayload;
  fieldName?: string;
  onUploadProgress?: (progressEvent: any) => void;
}

export const useCreateStudio = () => {
  const queryClient = useQueryClient();
  const { role } = useGetRole();
  const api = getApiForRole(role!);

  return useMutation({
    mutationFn: async ({
      file,
      organizationId,
      payload,
      fieldName = "file",
      onUploadProgress,
    }: UseCreateStudioParams) => {
      if (!role || !ALLOWED_STUDIO_ROLES.includes(role)) {
        throw new Error("Not allowed to make this API call");
      }
      if (!api) {
        throw new Error("API instance not found for role");
      }

      return await createStudioApi({
        file,
        organizationId,
        payload,
        fieldName,
        api,
        onUploadProgress,
      });
    },
    onSuccess: (_data, variables) => {
      // Invalidate studio caches for the organization
      queryClient.invalidateQueries({
        queryKey: ["studios", variables.organizationId],
      });
      queryClient.invalidateQueries({
        queryKey: ["studios"],
      });
    },
  });
};