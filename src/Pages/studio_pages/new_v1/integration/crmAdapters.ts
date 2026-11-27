/**
 * The only file in the frontend Studio module that imports from the rest of the CRM.
 * TODO (check imports only): point these paths at the real files in your frontend.
 *
 * Expected shapes (from the CRM code you shared):
 *   SearchSelectNew  – props { options, placeholder, value, onValueChange(value: string | null) }
 *   Label            – <label> with a className
 *   useGetProjects   – useGetProjects(organizationId) → React Query result whose data is Project[]
 *   useGetRole       – () => { role }
 *   getApiForRole    – (role) => AxiosInstance | undefined
 *   toast            – toast({ title, description, variant?: "destructive" }); used only through utils/studioNotifications.ts
 */
// export { default as SearchSelectNew } from "../../../components/SearchSelect";
// export { Label } from "../../../components/ui/Label";
// export { useGetProjects } from "../../../apiList/projectApi";
// export { useGetRole } from "../../../hooks/useGetRole";
// export { getApiForRole } from "../../../utils/roleApi";
// The team imports toast from `src/utils/toast` (as `../../utils/toast` from a file two folders deep).
// This file is three folders deep (src/modules/studio/integration), so the same file is `../../../utils/toast`.
// export { toast } from "../../../utils/toast";

/** The options the CRM toast accepts, as used by the Studio module. */
export interface StudioToastOptions {
  title: string;
  description: string;
  variant?: "destructive" | "warning";
}

/** The two Project fields the Studio module reads. */
export interface StudioProjectOption {
  _id: string;
  projectName: string;
}
