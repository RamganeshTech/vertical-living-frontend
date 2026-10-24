import {type  AxiosInstance } from "axios";



import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import useGetRole from "../../../Hooks/useGetRole";
import { getApiForRole } from "../../../utils/roleCheck";

const allowedRoles = ["owner", "CTO", "staff"];

export interface MetaAdAccountPayload {
  id?: string;
  organizationId?: string;
  accountName?: string;
  facebookPageId?: string | null;
  metaAdAccountId?: string | null;
  metaDatasetId?: string | null;
  metaAccessToken?: string | null;
  metaVerifyToken?: string | null;
  metaDatasetToken?: string | null;
}

export interface MetaAdAccountResponse {
  _id: string;
  organizationId: string;
  accountName:string
  facebookPageId?: string | null;
  metaAdAccountId?: string | null;
  metaDatasetId?: string | null;
  hasAccessToken: boolean;
  hasVerifyToken: boolean;
  hasDatasetToken: boolean;
  createdAt?: string;
  updatedAt?: string;
}

const BASE_URL = "/v1/lead/meta-setting";

// GET /v1/lead/meta-setting
export const fetchAllMetaAdAccounts = async ({
  api,
}: {
  api: AxiosInstance;
}): Promise<MetaAdAccountResponse[]> => {
  const { data } = await api.get(BASE_URL);
  if (!data.ok) throw new Error(data.message || "Failed to fetch Meta ad accounts");
  return data.data;
};

// GET /v1/lead/meta-setting/:id
export const fetchMetaAdAccountById = async ({
  api,
  id,
}: {
  api: AxiosInstance;
  id: string;
}): Promise<MetaAdAccountResponse> => {
  const { data } = await api.get(`${BASE_URL}/${id}`);
  if (!data.ok) throw new Error(data.message || "Failed to fetch Meta ad account");
  return data.data;
};

// GET /v1/lead/meta-setting/get-by-org/:organizationId
export const fetchMetaAdAccountsByOrgId = async ({
  api,
  organizationId,
}: {
  api: AxiosInstance;
  organizationId: string;
}): Promise<MetaAdAccountResponse[]> => {
  const { data } = await api.get(
    `${BASE_URL}/get-by-org/${organizationId}`
  );

  if (!data.ok) {
    throw new Error(data.message || "Failed to fetch Meta ad accounts");
  }

  // The backend should return an array because an organization can have
  // two Meta ad accounts.
  return data.data;
};

// DELETE /v1/lead/meta-setting/delete-by-org/:organizationId/:id
export const deleteMetaAdAccountByOrgIdApi = async ({
  api,
  organizationId,
  id,
}: {
  api: AxiosInstance;
  organizationId: string;
  id: string;
}): Promise<{ message: string }> => {
  const { data } = await api.delete(
    `${BASE_URL}/delete-by-org/${organizationId}/${id}`
  );

  if (!data.ok) {
    throw new Error(data.message || "Failed to delete Meta ad account");
  }

  return data;
};

// PUT /v1/lead/meta-setting (upsert by metaAdAccountId) OR PUT /v1/lead/meta-setting/:id (update specific record)
export const upsertMetaAdAccountApi = async ({
  api,
  payload,
  id,
}: {
  api: AxiosInstance;
  payload: MetaAdAccountPayload;
  id?: string;
}): Promise<MetaAdAccountResponse> => {
  const url = id ? `${BASE_URL}/${id}` : BASE_URL;
  const { data } = await api.put(url, payload);
  if (!data.ok) throw new Error(data.message || "Failed to save Meta ad account");
  return data.data;
};

// DELETE /v1/lead/meta-setting/:id
export const deleteMetaAdAccountApi = async ({
  api,
  id,
}: {
  api: AxiosInstance;
  id: string;
}): Promise<{ message: string }> => {
  const { data } = await api.delete(`${BASE_URL}/${id}`);
  if (!data.ok) throw new Error(data.message || "Failed to delete Meta ad account");
  return data;
};

// 1. Fetch all accounts for current org
export const useGetAllMetaAdAccounts = () => {
  const { role } = useGetRole();
  const api = getApiForRole(role!);

  return useQuery({
    queryKey: ["metaAdAccounts"],
    queryFn: async () => {
      if (!role || !allowedRoles.includes(role)) throw new Error("Not allowed to make this API call");
      if (!api) throw new Error("API instance not found for role");

      return await fetchAllMetaAdAccounts({ api });
    },
    enabled: !!api && !!role && allowedRoles.includes(role),
  });
};

// 2. Fetch single account by DB _id
export const useGetMetaAdAccountById = (id?: string) => {
  const { role } = useGetRole();
  const api = getApiForRole(role!);

  return useQuery({
    queryKey: ["metaAdAccount", id],
    queryFn: async () => {
      if (!role || !allowedRoles.includes(role)) throw new Error("Not allowed to make this API call");
      if (!api) throw new Error("API instance not found for role");
      if (!id) throw new Error("Account ID is required");

      return await fetchMetaAdAccountById({ api, id });
    },
    enabled: !!api && !!role && allowedRoles.includes(role) && !!id,
  });
};

// 3. Upsert (Create, match by accountId, or update by doc ID)
export const useUpsertMetaAdAccount = () => {
  const queryClient = useQueryClient();
  const { role } = useGetRole();
  const api = getApiForRole(role!);

  return useMutation({
    mutationFn: async ({
      payload,
      id,
    }: {
      payload: MetaAdAccountPayload;
      id?: string;
    }) => {
      if (!role || !allowedRoles.includes(role)) throw new Error("Not allowed to make this API call");
      if (!api) throw new Error("API instance not found for role");

      return await upsertMetaAdAccountApi({ api, payload, id });
    },
    onSuccess: (data, variables) => {
      // Refresh list
      queryClient.invalidateQueries({ queryKey: ["metaAdAccounts"] });

      // Refresh specific entry cache if target id is present
      const targetId = variables.id || data?._id;
      if (targetId) {
        queryClient.invalidateQueries({ queryKey: ["metaAdAccount", targetId] });
      }
    },
  });
};


export const useGetMetaAdAccountsByOrgId = (organizationId?: string) => {
  const { role } = useGetRole();
  const api = getApiForRole(role!);

  return useQuery({
    queryKey: ["metaAdAccounts", organizationId],
    queryFn: async () => {
      if (!role || !allowedRoles.includes(role)) {
        throw new Error("Not allowed to make this API call");
      }

      if (!api) {
        throw new Error("API instance not found for role");
      }

      if (!organizationId) {
        throw new Error("Organization ID is required");
      }

      return fetchMetaAdAccountsByOrgId({ api, organizationId });
    },
    enabled:
      !!api &&
      !!role &&
      allowedRoles.includes(role) &&
      !!organizationId,
  });
};

export const useDeleteMetaAdAccountByOrgId = (
  organizationId: string
) => {
  const queryClient = useQueryClient();
  const { role } = useGetRole();
  const api = getApiForRole(role!);

  return useMutation({
    mutationFn: async ({ id }: { id: string }) => {
      if (!role || !allowedRoles.includes(role)) {
        throw new Error("Not allowed to make this API call");
      }

      if (!api) {
        throw new Error("API instance not found for role");
      }

      return deleteMetaAdAccountByOrgIdApi({
        api,
        organizationId,
        id,
      });
    },
    onSuccess: async (_, variables) => {
      await queryClient.invalidateQueries({
        queryKey: ["metaAdAccounts"],
      });

      queryClient.removeQueries({
        queryKey: ["metaAdAccount", variables.id],
      });
    },
  });
};

// 4. Delete account by DB _id
export const useDeleteMetaAdAccount = () => {
  const queryClient = useQueryClient();
  const { role } = useGetRole();
  const api = getApiForRole(role!);

  return useMutation({
    mutationFn: async ({ id }: { id: string }) => {
      if (!role || !allowedRoles.includes(role)) throw new Error("Not allowed to make this API call");
      if (!api) throw new Error("API instance not found for role");

      return await deleteMetaAdAccountApi({ api, id });
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["metaAdAccounts"] });
      queryClient.removeQueries({ queryKey: ["metaAdAccount", variables.id] });
    },
  });
};