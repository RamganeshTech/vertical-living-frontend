import { type AxiosInstance } from "axios";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import useGetRole from "../../Hooks/useGetRole";
import { getApiForRole } from "../../utils/roleCheck";
import type {  Studio, StudioRoom, StudioStatus } from "../../Pages/studio_pages/StudioTypes";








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



// removes `_id` at every nesting level (walls > layers, items > accessories, ...)
// type StripId<T> = T extends (infer U)[]
//   ? StripId<U>[]
//   : T extends object
//   ? { [K in keyof T as K extends "_id" ? never : K]: StripId<T[K]> }
//   : T;

type WithOptionalId<T> = T extends (infer U)[]
  ? WithOptionalId<U>[]
  : T extends object
  ? { [K in keyof T as K extends "_id" ? never : K]: WithOptionalId<T[K]> } &
      ("_id" extends keyof T ? { _id?: string } : unknown)
  : T;


export type StudioRoomPayload = WithOptionalId<Omit<StudioRoom, "attributes">> & {
  attributes?: StudioRoom["attributes"];
};


// // what the client sends: the saved shape minus what the server creates or fills in
// export type StudioRoomPayload = Omit<
//   StudioRoom,
//   "_id" | "rawText" | "notes" | "attributes" | "walls" | "openings" | "items"
// > & {
//   attributes?: StudioRoom["attributes"];
//   walls: Omit<SavedWall, "_id">[];
//   openings: Omit<SavedOpening, "_id">[];
//   items: Omit<SavedItem, "_id">[];
// };


export interface UploadfloorAndExtractStudioPayload {
  mmPerPixel?: number;
  importOptions?: { addOpenings?: boolean; addFurniture?: boolean };
  rooms?: StudioRoomPayload[];
}

export interface UploadfloorAndExtractStudioApiParams {
  file: File;
  organizationId: string;
  studioId: string;
  payload: UploadfloorAndExtractStudioPayload;
  fieldName?: string; // Multer expects "file" by default
  api: AxiosInstance;
  onUploadProgress?: (progressEvent: any) => void;
}

export const uploadFloorAndExtractStudioApi = async ({
  file,
  organizationId,
  studioId,
  payload,
  fieldName = "file",
  api,
  onUploadProgress,
}: UploadfloorAndExtractStudioApiParams) => {
  const formData = new FormData();
  formData.append(fieldName, file);
  // Backend expects `req.body.payload` to be a valid JSON string
  formData.append("payload", JSON.stringify(payload));

  const { data } = await api.put(
    `/studios/${organizationId}/${studioId}/upload-floor-plan`,
    formData,
    { onUploadProgress }
  );

  if (!data.ok) {
    throw new Error(data.message || "Failed to save the floor plan");
  }

  return data.data;
};

export interface UseUploadFloorAndExtractStudioParams {
  file: File;
  organizationId: string;
  studioId: string;
  payload: UploadfloorAndExtractStudioPayload;
  fieldName?: string;
  onUploadProgress?: (progressEvent: any) => void;
}

export const useUploadFloorAndExtractStudio = () => {
  const queryClient = useQueryClient();
  const { role } = useGetRole();
  const api = getApiForRole(role!);

  return useMutation({
    mutationFn: async ({
      file,
      organizationId,
      studioId,
      payload,
      fieldName = "file",
      onUploadProgress,
    }: UseUploadFloorAndExtractStudioParams) => {
      if (!role || !ALLOWED_STUDIO_ROLES.includes(role)) {
        throw new Error("Not allowed to make this API call");
      }
      if (!api) {
        throw new Error("API instance not found for role");
      }

      return await uploadFloorAndExtractStudioApi({
        file,
        organizationId,
        studioId,
        payload,
        fieldName,
        api,
        onUploadProgress,
      });
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["studios", "list",  variables.organizationId] });
      queryClient.invalidateQueries({ queryKey: ["studios", "detail", variables.organizationId,  variables.studioId] });
      // add your single-studio query key here too if it differs, e.g.:
    },
  });
};


interface CreateStudioPayload {
  organizationId: string;
  projectId?: string;
  quoteName: string;
  api: AxiosInstance;
}

export const createStudioApi = async ({
  organizationId,
  projectId,
  quoteName,
  api,
}: CreateStudioPayload) => {
  const { data } = await api.post(
    `/studios/${organizationId}/create`,
    {
      ...(projectId && { projectId }),
      quoteName,
    }
  );

  if (!data.ok) {
    throw new Error(data.message || "Failed to create studio");
  }

  return data.data;
};


interface UseCreateStudioParams {
  organizationId: string;
  projectId?: string;
  quoteName: string;
}

//  used for the first time so we have ot use this 
export const useCreateStudio = () => {
  const queryClient = useQueryClient();
  const { role } = useGetRole();
  const api = getApiForRole(role!);

  return useMutation({
    mutationFn: async ({
      organizationId,
      projectId,
      quoteName,
    }: UseCreateStudioParams) => {
      if (!role || !ALLOWED_STUDIO_ROLES.includes(role)) {
        throw new Error("Not allowed to make this API call");
      }

      if (!api) {
        throw new Error("API instance not found for role");
      }

      return await createStudioApi({
        organizationId,
        projectId,
        quoteName,
        api,
      });
    },

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["studios"],
      });
    },
  });
};


interface UpdateStudioPayload {
  organizationId: string;
  studioId: string;
  name?: string;
  projectId?: string | null;
  api: AxiosInstance;
}

export const updateStudioApi = async ({
  organizationId,
  studioId,
  name,
  projectId,
  api,
}: UpdateStudioPayload) => {
  const { data } = await api.patch(
    `/studios/${organizationId}/${studioId}`,
    {
      ...(name !== undefined && { name }),
      ...(projectId !== undefined && { projectId }),
    }
  );

  if (!data.ok) {
    throw new Error(data.message || "Failed to update studio");
  }

  return data.data;
};


interface UseUpdateStudioParams {
  organizationId: string;
  studioId: string;
  name?: string;
  projectId?: string | null;
}

export const useUpdateStudio = () => {
  const queryClient = useQueryClient();
  const { role } = useGetRole();
  const api = getApiForRole(role!);

  return useMutation({
    mutationFn: async ({
      organizationId,
      studioId,
      name,
      projectId,
    }: UseUpdateStudioParams) => {
      if (!role || !ALLOWED_STUDIO_ROLES.includes(role)) {
        throw new Error("Not allowed to make this API call");
      }

      if (!api) {
        throw new Error("API instance not found for role");
      }

      if (name === undefined && projectId === undefined) {
        throw new Error("Provide name or projectId to update");
      }

      return await updateStudioApi({
        organizationId,
        studioId,
        name,
        projectId,
        api,
      });
    },

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["studios"],
      });
    },
  });
};




//  UPDATE ALL THE STUDIO DATA HOOK

export interface UpdateStudioContentPayload {
  rooms: StudioRoomPayload[];             // the complete rooms array, every time
  defaults?: { ceilingHeight?: number };
  version?: number;                       // the studio.version the editor loaded
}

export interface UpdateStudioContentApiParams {
  organizationId: string;
  studioId: string;
  payload: UpdateStudioContentPayload;
  api: AxiosInstance;
}

export const updateStudioContentApi = async ({ organizationId, studioId, payload, api }: UpdateStudioContentApiParams) => {
  const { data } = await api.put(`/studios/${organizationId}/${studioId}/update`, payload);

  if (!data.ok) {
    throw new Error(data.message || "Failed to save the studio");
  }

  return data.data; // the saved studio, including the new version
};

export interface UseUpdateStudioContentParams {
  organizationId: string;
  studioId: string;
  payload: UpdateStudioContentPayload;
}

export const useUpdateStudioContent = () => {
  const queryClient = useQueryClient();
  const { role } = useGetRole();
  const api = getApiForRole(role!);

  return useMutation({
    mutationFn: async ({ organizationId, studioId, payload }: UseUpdateStudioContentParams) => {
      if (!role || !ALLOWED_STUDIO_ROLES.includes(role)) {
        throw new Error("Not allowed to make this API call");
      }
      if (!api) {
        throw new Error("API instance not found for role");
      }

      return await updateStudioContentApi({ organizationId, studioId, payload, api });
    },
    onSuccess: (saved, variables) => {
      // put the saved studio straight into the cache so `version` is current for the next save.
      // Not invalidating the detail query on purpose: a refetch would rebuild the editor and reset the camera and selection.
      queryClient.setQueryData(["studios", "detail", variables.organizationId, variables.studioId], saved);
      queryClient.invalidateQueries({ queryKey: ["studios", "list", variables.organizationId] });
    },
  });
};