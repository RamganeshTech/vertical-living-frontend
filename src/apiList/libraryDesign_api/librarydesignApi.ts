
import { useInfiniteQuery, useMutation, useQuery } from "@tanstack/react-query";
import { type AxiosInstance } from "axios";
import useGetRole from "../../Hooks/useGetRole";
import { getApiForRole } from "../../utils/roleCheck";
import { queryClient } from "../../QueryClient/queryClient";

// Route base from app.use('/api/library-desings', LibraryDesignRoutes)
const BASE = "/library-desings";

const getAllLibraryDesigns = async ({
    organizationId,
    brandName,
    catalogueName,
    search,
    page,
    limit,
    api,
}: {
    organizationId: string;
    brandName?: string;
    catalogueName?: string;
    search?: string;
    page?: number;
    limit?: number;
    api: AxiosInstance;
}) => {
    const params = new URLSearchParams();
    if (brandName) params.append("brandName", brandName);
    if (catalogueName) params.append("catalogueName", catalogueName);
    if (search) params.append("search", search);
    if (page) params.append("page", page.toString());
    if (limit) params.append("limit", limit.toString());

    const { data } = await api.get(`${BASE}/${organizationId}/library?${params.toString()}`);
    if (!data.ok) throw new Error(data.message);
    return data; // { ok, message, data: designs[], pagination: { page, limit, total, totalPages } }
};

const getLibraryDesignById = async ({
    organizationId,
    designId,
    api,
}: {
    organizationId: string;
    designId: string;
    api: AxiosInstance;
}) => {
    const { data } = await api.get(`${BASE}/${organizationId}/library/${designId}`);
    if (!data.ok) throw new Error(data.message);
    return data.data;
};

// 1. UPLOAD (Multipart)
const uploadLibraryDesignsApi = async ({
    organizationId,
    brandName,
    catalogueName,
    files,
    api,
}: {
    organizationId: string;
    brandName: string;
    catalogueName?: string;
    files: File[];
    api: AxiosInstance;
}) => {
    const formData = new FormData();
    formData.append("brandName", brandName);
    if (catalogueName) formData.append("catalogueName", catalogueName);
    files.forEach((file) => formData.append("files", file));

    const { data } = await api.post(`${BASE}/${organizationId}/library/upload`, formData);
    if (!data.ok) throw new Error(data.message);
    return data.data;
};

const deleteLibraryDesignApi = async ({
    organizationId,
    designId,
    api,
}: {
    organizationId: string;
    designId: string;
    api: AxiosInstance;
}) => {
    const { data } = await api.delete(`${BASE}/${organizationId}/library/${designId}`);
    if (!data.ok) throw new Error(data.message);
    return data.data;
};



const allowedRoles = ["owner", "staff", "CTO"];

// LIST (infinite)
export const useGetAllLibraryDesigns = ({
    organizationId,
    brandName,
    catalogueName,
    search,
    limit = 50,
}: {
    organizationId: string;
    brandName?: string;
    catalogueName?: string;
    search?: string;
    limit?: number;
}) => {
    const { role } = useGetRole();
    const api = getApiForRole(role!);

    return useInfiniteQuery({
        queryKey: ["library-designs", organizationId, brandName, catalogueName, search, limit],
        queryFn: async ({ pageParam = 1 }) => {
            if (!role || !allowedRoles.includes(role)) {
                throw new Error("Not allowed to make this API call");
            }
            if (!api) {
                throw new Error("API instance not found for role");
            }
            return await getAllLibraryDesigns({
                organizationId,
                brandName,
                catalogueName,
                search,
                page: pageParam,
                limit,
                api,
            });
        },
        // getNextPageParam: (lastPage) => {
        //     if (lastPage.pagination.page < lastPage.pagination.totalPages) {
        //         return lastPage.pagination.page + 1;
        //     }
        //     return undefined;
        // },
        // getPreviousPageParam: (firstPage) => {
        //     if (firstPage.pagination.page > 1) {
        //         return firstPage.pagination.page - 1;
        //     }
        //     return undefined;
        // },

        getNextPageParam: (lastPage) => {
            const { page, limit, total } = lastPage.data;
            const hasMore = page * limit < total;
            return hasMore ? page + 1 : undefined;
        },
        getPreviousPageParam: (firstPage) => {
            const { page } = firstPage.data;
            return page > 1 ? page - 1 : undefined;
        },
        initialPageParam: 1,

        enabled: !!role && allowedRoles.includes(role) && !!organizationId,
    });
};

// SINGLE DESIGN (full-size photo)
export const useGetLibraryDesignById = ({
    organizationId,
    designId,
}: {
    organizationId: string;
    designId: string;
}) => {
    const { role } = useGetRole();
    const api = getApiForRole(role!);

    return useQuery({
        queryKey: ["library-design", organizationId, designId],
        queryFn: async () => {
            if (!role || !allowedRoles.includes(role)) {
                throw new Error("Not allowed to make this API call");
            }
            if (!api) {
                throw new Error("API instance not found for role");
            }
            return await getLibraryDesignById({ organizationId, designId, api });
        },
        enabled: !!role && allowedRoles.includes(role) && !!organizationId && !!designId,
    });
};

const getLibraryDesignsForDropdown = async ({
    organizationId,
    brandName,
    catalogueName,
    search,
    api,
}: {
    organizationId: string;
    brandName?: string;
    catalogueName?: string;
    search?: string;
    api: AxiosInstance;
}) => {
    const params = new URLSearchParams();
    if (brandName) params.append("brandName", brandName);
    if (catalogueName) params.append("catalogueName", catalogueName);
    if (search) params.append("search", search);

    const { data } = await api.get(`${BASE}/${organizationId}/library/dropdown?${params.toString()}`);
    if (!data.ok) throw new Error(data.message);
    return data.data; // LibraryDesign[] — _id, brandName, designCode, imageUrl, thumbnailUrl
};


export const useGetLibraryDesignsForDropdown = ({
    organizationId,
    brandName,
    catalogueName,
    search,
}: {
    organizationId: string;
    brandName?: string;
    catalogueName?: string;
    search?: string;
}) => {
    const { role } = useGetRole();
    const api = getApiForRole(role!);

    return useQuery({
        queryKey: ["library-designs-dropdown", organizationId, brandName, catalogueName, search],
        queryFn: async () => {
            if (!role || !allowedRoles.includes(role)) {
                throw new Error("Not allowed to make this API call");
            }
            if (!api) {
                throw new Error("API instance not found for role");
            }
            return await getLibraryDesignsForDropdown({ organizationId, brandName, catalogueName, search, api });
        },
        enabled: !!role && allowedRoles.includes(role) && !!organizationId,
        staleTime: 60_000, // dropdown lists change less often; avoid refetching on every open
    });
};


// UPLOAD (bulk, multipart)
export const useUploadLibraryDesigns = () => {
    const { role } = useGetRole();
    const api = getApiForRole(role!);

    return useMutation({
        mutationFn: async ({
            organizationId,
            brandName,
            catalogueName,
            files,
        }: {
            organizationId: string;
            brandName: string;
            catalogueName?: string;
            files: File[];
        }) => {
            if (!role || !allowedRoles.includes(role)) throw new Error("Not allowed to make this API call");
            if (!api) throw new Error("API instance not found for role");

            return await uploadLibraryDesignsApi({ organizationId, brandName, catalogueName, files, api });
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["library-designs"] });
        },
    });
};

// DELETE
export const useDeleteLibraryDesign = () => {
    const { role } = useGetRole();
    const api = getApiForRole(role!);

    return useMutation({
        mutationFn: async ({ organizationId, designId }: { organizationId: string; designId: string }) => {
            if (!role || !allowedRoles.includes(role)) throw new Error("Not allowed to make this API call");
            if (!api) throw new Error("API instance not found for role");

            return await deleteLibraryDesignApi({ organizationId, designId, api });
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["library-designs"] });
        },
    });
};