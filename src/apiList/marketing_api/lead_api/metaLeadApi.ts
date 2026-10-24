// api/metaLead.api.ts
import { type AxiosInstance } from 'axios';

// Fetch all Meta Ads Leads
export const fetchMetaAdLeads = async ({ api, organizationId }: { api: AxiosInstance, organizationId: string }) => {
    // Matches: MetaRoutes.get('/all-leads')
    const { data } = await api.get('/v1/lead/meta/all-leads', {
        params: { organizationId }
    });
    if (!data.ok) throw new Error(data.message);
    return data.data;
};



export interface FetchMetaAdLeadsV1Params {
    api: AxiosInstance;
    organizationId: string;
    sync?: boolean;
}

// Fetch Meta Ads Leads (v1)
export const fetchMetaAdLeadsV1 = async ({
    api,
    organizationId,
    sync = false,
}: FetchMetaAdLeadsV1Params) => {
    // Matches: MetaRoutes.get('/v1/all-leads') (mounted under your lead/meta base route)
    const { data } = await api.get("/v1/lead/meta/v1/all-leads", {
        params: {
            organizationId,
            ...(sync ? { sync: "true" } : {}),
        },
    });

    if (!data.ok) {
        throw new Error(data.message || "Failed to fetch Meta leads");
    }

    return data.data;
};




export interface FetchMetaFormsV2Params {
    api: AxiosInstance;
    organizationId: string;
}

export interface FetchMetaFormLeadsV2Params {
    api: AxiosInstance;
    organizationId: string;
    formId: string;
}

export const fetchMetaFormsV2 = async ({
    api,
    organizationId,
}: FetchMetaFormsV2Params) => {
    const { data } = await api.get(
        `/v1/lead/meta/v2/forms/${organizationId}`
    );

    if (!data.ok) {
        throw new Error(data.message || "Failed to fetch Meta forms");
    }

    return data.data;
};

export const fetchMetaFormLeadsV2 = async ({
    api,
    organizationId,
    formId,
}: FetchMetaFormLeadsV2Params) => {
    const { data } = await api.get(
        `/v1/lead/meta/v1/form-leads/${organizationId}`,
        {
            params: {
                formId,
            },
        }
    );

    if (!data.ok) {
        throw new Error(
            data.message || "Failed to fetch Meta form leads"
        );
    }

    return data.data;
};


// Update Lead Status (Triggers Conversions API on backend)
export const updateMetaLeadStatusApi = async ({
    api,
    id,
    newStatus
}: {
    api: AxiosInstance;
    id: string;
    newStatus: string;
}) => {
    // Matches: MetaRoutes.put('/update-status')
    // Passes 'id' and 'newStatus' exactly as the backend expects
    const { data } = await api.put('/v1/lead/meta/update-status', { id, newStatus });
    if (!data.ok) throw new Error(data.message);
    return data.data;
};



// hooks/useMetaLeads.ts
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import useGetRole from '../../../Hooks/useGetRole';
import { getApiForRole } from '../../../utils/roleCheck';

const allowedRoles = ["owner", "CTO", "staff"];

// Hook 1: Fetch Meta Leads for the Kanban/Table
export const useGetMetaAdLeads = ({
    organizationId,
}: { organizationId: string }) => {
    const { role } = useGetRole();
    const api = getApiForRole(role!);

    return useQuery({
        queryKey: ["metaAdLeads"],
        queryFn: async () => {
            if (!role || !allowedRoles.includes(role)) throw new Error("Not allowed to make this API call");
            if (!api) throw new Error("API instance not found for role");

            return await fetchMetaAdLeads({ api, organizationId });
        },
        // Only run the query if the API and role are ready
        enabled: !!api && !!role && allowedRoles.includes(role),
    });
};



interface UseGetMetaAdLeadsV1Props {
    organizationId: string;
    sync?: boolean;
}

export const useGetMetaAdLeadsV1 = ({
    organizationId,
    sync = false, 
}: UseGetMetaAdLeadsV1Props) => {
    const { role } = useGetRole();
    const api = getApiForRole(role!);

    return useQuery({
        // Include organizationId and sync in queryKey so cache invalidates appropriately
        queryKey: ["metaAdLeadsV1", organizationId, sync],
        queryFn: async () => {
            if (!role || !allowedRoles.includes(role)) {
                throw new Error("Not allowed to make this API call");
            }
            if (!api) {
                throw new Error("API instance not found for role");
            }

            return await fetchMetaAdLeadsV1({ api, organizationId, sync });
        },
        // Only run if organizationId exists, api is initialized, and role is allowed
        enabled: !!api && !!role && allowedRoles.includes(role) && !!organizationId,
    });
};



export interface UseGetMetaFormsV2Props {
    organizationId: string;
}

export const useGetMetaFormsV2 = ({
    organizationId,
}: UseGetMetaFormsV2Props) => {
    const { role } = useGetRole();
    const api = getApiForRole(role!);

    return useQuery({
        queryKey: ["metaFormsV2", organizationId],
        queryFn: async () => {
            if (!role || !allowedRoles.includes(role)) {
                throw new Error("Not allowed to make this API call");
            }

            if (!api) {
                throw new Error("API instance not found for role");
            }

            return await fetchMetaFormsV2({
                api,
                organizationId,
            });
        },
        enabled:
            !!api &&
            !!role &&
            allowedRoles.includes(role) &&
            !!organizationId,
    });
};

export interface UseGetMetaFormLeadsV2Props {
    organizationId: string;
    formId: string;
}

export const useGetMetaFormLeadsV2 = ({
    organizationId,
    formId,
}: UseGetMetaFormLeadsV2Props) => {
    const { role } = useGetRole();
    const api = getApiForRole(role!);

    return useQuery({
        queryKey: [
            "metaFormLeadsV2",
            organizationId,
            formId,
        ],
        queryFn: async () => {
            if (!role || !allowedRoles.includes(role)) {
                throw new Error("Not allowed to make this API call");
            }

            if (!api) {
                throw new Error("API instance not found for role");
            }

            return await fetchMetaFormLeadsV2({
                api,
                organizationId,
                formId,
            });
        },
        enabled:
            !!api &&
            !!role &&
            allowedRoles.includes(role) &&
            !!organizationId &&
            !!formId,
    });
};

// Hook 2: Update Status (Drag and Drop in Kanban)
export const useUpdateMetaLeadStatus = () => {
    const queryClient = useQueryClient();
    const { role } = useGetRole();
    const api = getApiForRole(role!);

    return useMutation({
        mutationFn: async ({ id, newStatus }: { id: string; newStatus: string }) => {
            if (!role || !allowedRoles.includes(role)) throw new Error("Not allowed to make this API call");
            if (!api) throw new Error("API instance not found for role");

            return await updateMetaLeadStatusApi({ api, id, newStatus });
        },
        onSuccess: (_, variables) => {
            // Invalidate the main list to refresh the Kanban board
            queryClient.invalidateQueries({ queryKey: ["metaAdLeads"] });

            // Invalidate the specific lead if it's currently open in a modal
            queryClient.invalidateQueries({ queryKey: ["metaAdLead", variables.id] });
        }
    });
};