import type { AxiosInstance } from "axios";
import useGetRole from "../../Hooks/useGetRole";
import { getApiForRole } from "../../utils/roleCheck";
import { useMutation, useQuery } from "@tanstack/react-query";
import { queryClient } from "../../QueryClient/queryClient";

export interface IHub {
    _id: string;
    organizationId: string;
    city: string;
    latitude: number | null;
    longitude: number | null;
    startingPincode: string | null;
    endingPincode: string | null;
    materialPercentage: number;
    labourPercentage: number;
    isActive: boolean;
    createdAt?: string;
    updatedAt?: string;
}

export interface IHubPayload {
    city: string;
    latitude: number | null;
    longitude: number | null;
    startingPincode: string | null;
    endingPincode: string | null;
    materialPercentage: number;
    labourPercentage: number;
}

const allowedRoles = ["owner", "staff", "CTO"];

// ---------------- API Functions ----------------

const getHubs = async ({
    organizationId,
    api
}: {
    organizationId: string;
    api: AxiosInstance;
}): Promise<IHub[]> => {
    const { data } = await api.get(`/hubs/organization/${organizationId}`);
    if (!data.ok) throw new Error(data.message);
    return data.data;
};

const getHubById = async ({
    hubId,
    api
}: {
    hubId: string;
    api: AxiosInstance;
}): Promise<IHub> => {
    const { data } = await api.get(`/hubs/${hubId}`);
    if (!data.ok) throw new Error(data.message);
    return data.data;
};

const createHub = async ({
    organizationId,
    payload,
    api
}: {
    organizationId: string;
    payload: IHubPayload;
    api: AxiosInstance;
}): Promise<IHub> => {
    const { data } = await api.post(`/hubs`, { organizationId, ...payload });
    if (!data.ok) throw new Error(data.message);
    return data.data;
};

const updateHub = async ({
    hubId,
    payload,
    api
}: {
    hubId: string;
    payload: Partial<IHubPayload>;
    api: AxiosInstance;
}): Promise<IHub> => {
    const { data } = await api.put(`/hubs/${hubId}`, payload);
    if (!data.ok) throw new Error(data.message);
    return data.data;
};

const deleteHub = async ({
    hubId,
    api
}: {
    hubId: string;
    api: AxiosInstance;
}): Promise<IHub> => {
    const { data } = await api.delete(`/hubs/${hubId}`);
    if (!data.ok) throw new Error(data.message);
    return data.data;
};

const toggleHubStatus = async ({
    hubId,
    api
}: {
    hubId: string;
    api: AxiosInstance;
}): Promise<IHub> => {
    const { data } = await api.patch(`/hubs/${hubId}/toggle-status`);
    if (!data.ok) throw new Error(data.message);
    return data.data;
};

// ---------------- Hooks ----------------

export const useGetAllHubs = (organizationId: string) => {
    const { role } = useGetRole();
    const api = getApiForRole(role!);

    return useQuery({
        queryKey: ["hubs", organizationId],
        queryFn: async () => {
            if (!role || !allowedRoles.includes(role)) throw new Error("not allowed to make this api call");
            if (!api) throw new Error("API instance not found for role");
            return await getHubs({ organizationId, api });
        },
        enabled: !!organizationId,
        retry: false,
        refetchOnWindowFocus: false,
    });
};

export const useGetHubById = (hubId?: string) => {
    const { role } = useGetRole();
    const api = getApiForRole(role!);

    return useQuery({
        queryKey: ["hubs", "single", hubId],
        queryFn: async () => {
            if (!role || !allowedRoles.includes(role)) throw new Error("not allowed to make this api call");
            if (!api) throw new Error("API instance not found for role");
            return await getHubById({ hubId: hubId!, api });
        },
        enabled: !!hubId,
        retry: false,
        refetchOnWindowFocus: false,
    });
};

export const useCreateHub = () => {
    const { role } = useGetRole();
    const api = getApiForRole(role!);

    return useMutation({
        mutationFn: async ({
            organizationId,
            payload
        }: {
            organizationId: string;
            payload: IHubPayload;
        }) => {
            if (!role || !allowedRoles.includes(role)) throw new Error("not allowed to make this api call");
            if (!api) throw new Error("API instance not found for role");
            return await createHub({ organizationId, payload, api });
        },
        onSuccess: (_, { organizationId }) => {
            queryClient.invalidateQueries({ queryKey: ["hubs", organizationId] });
        }
    });
};

export const useUpdateHub = () => {
    const { role } = useGetRole();
    const api = getApiForRole(role!);

    return useMutation({
        mutationFn: async ({
            hubId,
            payload
        }: {
            hubId: string;
            organizationId: string;
            payload: Partial<IHubPayload>;
        }) => {
            if (!role || !allowedRoles.includes(role)) throw new Error("not allowed to make this api call");
            if (!api) throw new Error("API instance not found for role");
            return await updateHub({ hubId, payload, api });
        },
        onSuccess: (_, { organizationId, hubId }) => {
            queryClient.invalidateQueries({ queryKey: ["hubs", organizationId] });
            queryClient.invalidateQueries({ queryKey: ["hubs", "single", hubId] });
        }
    });
};

export const useDeleteHub = () => {
    const { role } = useGetRole();
    const api = getApiForRole(role!);

    return useMutation({
        mutationFn: async ({
            hubId,
        }: {
            hubId: string;
            organizationId: string;
        }) => {
            if (!role || !allowedRoles.includes(role)) throw new Error("not allowed to make this api call");
            if (!api) throw new Error("API instance not found for role");
            return await deleteHub({ hubId, api });
        },
        onSuccess: (_, { organizationId }) => {
            queryClient.invalidateQueries({ queryKey: ["hubs", organizationId] });
        }
    });
};

export const useToggleHubStatus = () => {
    const { role } = useGetRole();
    const api = getApiForRole(role!);

    return useMutation({
        mutationFn: async ({
            hubId,
        }: {
            hubId: string;
            organizationId: string;
        }) => {
            if (!role || !allowedRoles.includes(role)) throw new Error("not allowed to make this api call");
            if (!api) throw new Error("API instance not found for role");
            return await toggleHubStatus({ hubId, api });
        },
        onSuccess: (_, { organizationId }) => {
            queryClient.invalidateQueries({ queryKey: ["hubs", organizationId] });
        }
    });
};



export interface IFindHubParams {
    organizationId: string;
    city?: string;
    pincode?: string | number;
    latitude?: number;
    longitude?: number;
}

// ---------------- API Function ----------------

const findHubByLocation = async ({
    params,
    api
}: {
    params: IFindHubParams;
    api: AxiosInstance;
}): Promise<IHub> => {
    const { data } = await api.get(`/hubs/find`, {
        params: {
            organizationId: params.organizationId,
            city: params.city || undefined,
            pincode: params.pincode || undefined,
            latitude: params.latitude || undefined,
            longitude: params.longitude || undefined,
        }
    });
    if (!data.ok) throw new Error(data.message);
    return data.data;
};

// ---------------- Hook ----------------

export const useFindHubByLocation = (params: IFindHubParams) => {
    const { role } = useGetRole();
    const api = getApiForRole(role!);

    const hasSearchCriteria =
        !!params.city || !!params.pincode || (!!params.latitude && !!params.longitude);

    return useQuery({
        queryKey: [
            "hubs",
            "find",
            params.organizationId,
            params.city,
            params.pincode,
            params.latitude,
            params.longitude,
        ],
        queryFn: async () => {
            if (!role || !allowedRoles.includes(role)) throw new Error("not allowed to make this api call");
            if (!api) throw new Error("API instance not found for role");
            return await findHubByLocation({ params, api });
        },
        enabled: !!params.organizationId && hasSearchCriteria,
        retry: false,
        refetchOnWindowFocus: false,
    });
};



//  import the data to the hub

export interface IHubImportError {
    row: number;
    reason: string;
}

export interface IHubImportResult {
    insertedCount: number;
    failedCount: number;
    inserted: IHub[];
    errors: IHubImportError[];
}

// ---------------- API Function ----------------

const importHubsFromExcel = async ({
    organizationId,
    file,
    api
}: {
    organizationId: string;
    file: File;
    api: AxiosInstance;
}): Promise<IHubImportResult> => {
    const formData = new FormData();
    formData.append("file", file);

    const { data } = await api.post(
        `/hubs/organization/${organizationId}/import`,
        formData,
        { headers: { "Content-Type": "multipart/form-data" } }
    );

    if (!data.ok) throw new Error(data.message);
    return data.data;
};

// ---------------- Hook ----------------

export const useImportHubsFromExcel = () => {
    const { role } = useGetRole();
    const api = getApiForRole(role!);

    return useMutation({
        mutationFn: async ({
            organizationId,
            file
        }: {
            organizationId: string;
            file: File;
        }) => {
            if (!role || !allowedRoles.includes(role)) throw new Error("not allowed to make this api call");
            if (!api) throw new Error("API instance not found for role");
            return await importHubsFromExcel({ organizationId, file, api });
        },
        onSuccess: (_, { organizationId }) => {
            queryClient.invalidateQueries({ queryKey: ["hubs", organizationId] });
        }
    });
};