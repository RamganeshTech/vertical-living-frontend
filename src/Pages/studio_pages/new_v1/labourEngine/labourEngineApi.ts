
//  md sir version


// labourEngineApi.ts
/**
 * Reading and saving the firm's Labour Engine settings (one set for the whole firm).
 * Routes: /studios/:organizationId/labour-engine (GET, PUT), /history, /history/:version.
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AxiosInstance } from "axios";
import { STUDIO_API_BASE_PATH, unwrap } from "../api/studioApi";
import type { StudioApiError } from "../api/studioApi";
import { requireApi, useStudioApiClient } from "../hooks/useStudioApi";
import { DEFAULT_LABOUR_ENGINE_CONFIG } from "./labourEngineDefaults";
import type { LabourEngineConfig } from "./labourEngineTypes";

export interface SavedLabourEngineSettings {
  /** 0 when nothing is saved yet. */
  version: number;
  config: LabourEngineConfig | null;
  updatedAt: string | null;
  updatedBy: string | null;
}

export interface LabourEngineHistoryEntry {
  version: number;
  changedAt: string;
  changedBy: string | null;
  changedByRole: string;
  summary: string;
}

export interface SaveLabourEngineRequest {
  baseVersion: number;
  summary: string;
  config: LabourEngineConfig;
}

const labourEnginePath = (organizationId: string) => `${STUDIO_API_BASE_PATH}/${organizationId}/labour-engine`;

export const labourEngineQueryKeys = {
  settings: (organizationId: string) => ["labourEngine", organizationId, "settings"] as const,
  history: (organizationId: string) => ["labourEngine", organizationId, "history"] as const,
};

export const getLabourEngineSettingsRequest = (api: AxiosInstance, organizationId: string) =>
  unwrap<SavedLabourEngineSettings>(api.get(labourEnginePath(organizationId)), "Could not load the Labour Engine settings");

export const saveLabourEngineSettingsRequest = (api: AxiosInstance, organizationId: string, payload: SaveLabourEngineRequest) =>
  unwrap<SavedLabourEngineSettings>(api.put(labourEnginePath(organizationId), payload), "Could not save the Labour Engine settings");

export const getLabourEngineHistoryRequest = (api: AxiosInstance, organizationId: string) =>
  unwrap<LabourEngineHistoryEntry[]>(api.get(`${labourEnginePath(organizationId)}/history`), "Could not load the Labour Engine history");

export const getLabourEngineVersionRequest = (api: AxiosInstance, organizationId: string, version: number) =>
  unwrap<LabourEngineHistoryEntry & { config: LabourEngineConfig }>(api.get(`${labourEnginePath(organizationId)}/history/${version}`), "Could not load that version");

/** True when a settings object from the server has what the engine needs. Anything else falls back to the defaults. */
export const isUsableLabourEngineConfig = (candidate: unknown): candidate is LabourEngineConfig => {
  if (typeof candidate !== "object" || candidate === null) return false;
  const config = candidate as Partial<LabourEngineConfig>;
  return config.schema === "vl.labourEngine.config"
    && Array.isArray(config.trades) && config.trades.length > 0
    && Array.isArray(config.norms) && Array.isArray(config.rules) && Array.isArray(config.stages)
    && typeof config.hoursPerDay === "number";
};

/** Fills settings saved before a field existed with the default value, so older saved settings keep working. */
const withDefaultsFilledIn = (config: LabourEngineConfig): LabourEngineConfig => ({
  ...config,
  carpentrySizeMethod: config.carpentrySizeMethod ?? DEFAULT_LABOUR_ENGINE_CONFIG.carpentrySizeMethod,
//////////////////CHANGES STARTED //////////////////////////
  // defaultFurnitureRoute: config.defaultFurnitureRoute ?? DEFAULT_LABOUR_ENGINE_CONFIG.defaultFurnitureRoute,
  // Everything is factory-built now: settings saved before this change move to "factory" once
  // (factoryDefaultApplied). A unit or the default can still be set to "Made at site" afterwards.
  defaultFurnitureRoute: config.factoryDefaultApplied ? config.defaultFurnitureRoute ?? "factory" : "factory",
  factoryDefaultApplied: true,
/////////////////////////CHGNES ENDED/////////////////////////
  alwaysFittedTypes: config.alwaysFittedTypes ?? DEFAULT_LABOUR_ENGINE_CONFIG.alwaysFittedTypes,
  factoryFabrication: config.factoryFabrication ?? DEFAULT_LABOUR_ENGINE_CONFIG.factoryFabrication,
   //////////////////////////////CHANGES STARTED////////////////////////////
  // Norms added to the defaults after the firm saved its settings (swing): added once to the saved settings,
  // so the swing gets its own labour instead of "Any other unit". Saved norms are never changed.
  norms: [
    ...config.norms,
    ...DEFAULT_LABOUR_ENGINE_CONFIG.norms.filter((norm) => NORMS_ADDED_LATER.includes(norm.key) && !config.norms.some((saved) => saved.key === norm.key)),
  ],
  ///////////////////////////////CHAGNES ENDED////////////////////////////////////
});

//////////////////////////////CHANGES STARTED////////////////////////////
/** Keys of norms added to the defaults after the first release; filled into older saved settings. */
const NORMS_ADDED_LATER = ["carp.swingUnit", "carp.accessory.swingChainSet"];
///////////////////////////////CHAGNES ENDED////////////////////////////////////



export interface ActiveLabourEngineConfig {
  config: LabourEngineConfig;
  /** Server version (0 = nothing saved yet, the first settings are in use). */
  savedVersion: number;
  isUsingDefaults: boolean;
  isLoading: boolean;
  /** Set when the server copy could not be loaded or used; the first settings are used meanwhile. */
  problem: string | null;
}

/** The settings the engine should use now: the server copy, or the first settings while loading or on a problem. */
export const useLabourEngineConfig = (organizationId: string): ActiveLabourEngineConfig => {
  const api = useStudioApiClient();
  const query = useQuery<SavedLabourEngineSettings, StudioApiError>({
    queryKey: labourEngineQueryKeys.settings(organizationId),
    queryFn: () => getLabourEngineSettingsRequest(requireApi(api), organizationId),
    enabled: Boolean(api && organizationId),
    refetchOnWindowFocus: false,
    staleTime: 60_000,
  });
  const saved = query.data;
  if (saved?.config && isUsableLabourEngineConfig(saved.config)) {
    return { config: withDefaultsFilledIn(saved.config), savedVersion: saved.version, isUsingDefaults: false, isLoading: false, problem: null };
  }
  const problem = query.isError
    ? `Labour Engine settings could not be loaded (${query.error?.message ?? "unknown error"}). The first settings are used.`
    : saved?.config ? "The saved Labour Engine settings are incomplete. The first settings are used until they are fixed." : null;
  return { config: DEFAULT_LABOUR_ENGINE_CONFIG, savedVersion: saved?.version ?? 0, isUsingDefaults: true, isLoading: query.isLoading, problem };
};

export const useSaveLabourEngineSettings = (organizationId: string) => {
  const api = useStudioApiClient();
  const queryClient = useQueryClient();
  return useMutation<SavedLabourEngineSettings, StudioApiError, SaveLabourEngineRequest>({
    mutationFn: (payload) => saveLabourEngineSettingsRequest(requireApi(api), organizationId, payload),
    onSuccess: (saved) => {
      queryClient.setQueryData(labourEngineQueryKeys.settings(organizationId), saved);
      void queryClient.invalidateQueries({ queryKey: labourEngineQueryKeys.history(organizationId) });
    },
  });
};

export const useLabourEngineHistory = (organizationId: string, isEnabled: boolean) => {
  const api = useStudioApiClient();
  return useQuery<LabourEngineHistoryEntry[], StudioApiError>({
    queryKey: labourEngineQueryKeys.history(organizationId),
    queryFn: () => getLabourEngineHistoryRequest(requireApi(api), organizationId),
    enabled: Boolean(api && organizationId && isEnabled),
    refetchOnWindowFocus: false,
  });
};


