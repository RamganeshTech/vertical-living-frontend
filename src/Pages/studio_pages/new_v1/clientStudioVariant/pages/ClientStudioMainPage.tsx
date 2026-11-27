import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ChevronLeft, ChevronRight, FileText, Layers, RefreshCw, Search, Trash2 } from "lucide-react";
import type { StudioProjectOption } from "../../integration/crmAdapters";
import { ConfirmDialog } from "../../components/ConfirmDialog";
import { StudioStatusBadge } from "../../components/StudioStatusBadge";
import { STUDIO_STATUSES } from "../../types/studioEnums";
import type { StudioStatus } from "../../types/studio.types";
import { formatIndianRupees, formatShortDate, STUDIO_STATUS_LABELS } from "../../utils/studioFormatters";
import { notifyStudioError, notifyStudioSuccess } from "../../utils/studioNotifications";
import { useDeleteStudioVariant, useStudioVariantList } from "../hooks/useClientVariantStudio";
import type { StudioVariantListFilters, StudioVariantListItem } from "../../studioVariant/types/studioVariant.types";
import { useGetProjects } from "../../../../../apiList/projectApi";
import SearchSelectNew from "../../../../../components/ui/SearchSelectNew";

const PAGE_SIZE = 20;
const SEARCH_DELAY_MILLISECONDS = 300;

/** Route "studio/client/main": every saved variation of the organisation in a table. */
export const ClientStudioMainPage = () => {
  const { organizationId = "" } = useParams<{ organizationId: string }>();
  const navigate = useNavigate();
  const [searchInput, setSearchInput] = useState("");
  const [filters, setFilters] = useState<StudioVariantListFilters>({ studioId: null, projectId: null, status: null, searchText: "", page: 1, pageSize: PAGE_SIZE });
  const [variantPendingDelete, setVariantPendingDelete] = useState<StudioVariantListItem | null>(null);

  const { data: projectsData = [] } = useGetProjects(organizationId);
  const variantListQuery = useStudioVariantList(organizationId, filters);
  const deleteVariantMutation = useDeleteStudioVariant(organizationId);

  useEffect(() => {
    const searchTimer = window.setTimeout(() => {
      setFilters((currentFilters) =>
        currentFilters.searchText === searchInput ? currentFilters : { ...currentFilters, searchText: searchInput, page: 1 }
      );
    }, SEARCH_DELAY_MILLISECONDS);
    return () => window.clearTimeout(searchTimer);
  }, [searchInput]);

  const projectOptions = useMemo(
    () => (projectsData as StudioProjectOption[]).map((project) => ({ value: project._id, label: project.projectName })),
    [projectsData]
  );

  const openVariant = (variantId: string) => navigate(`../single/${variantId}`, { relative: "path" });

  const listResult = variantListQuery.data;
  const variants = listResult?.items ?? [];
  const totalCount = listResult?.totalCount ?? 0;
  const firstRowNumber = totalCount === 0 ? 0 : (filters.page - 1) * filters.pageSize + 1;
  const lastRowNumber = Math.min(filters.page * filters.pageSize, totalCount);
  const hasFilters = Boolean(filters.projectId || filters.status || filters.searchText);

  const confirmDelete = () => {
    if (!variantPendingDelete) return;
    deleteVariantMutation.mutate(variantPendingDelete._id, {
      onSuccess: (deletedVariant) => {
        notifyStudioSuccess("Deleted", `${deletedVariant.quoteNo} deleted successfully`);
        setVariantPendingDelete(null);
        // The last row of a later page was deleted: go back one page so the table is not empty.
        if (variants.length === 1 && filters.page > 1) setFilters((currentFilters) => ({ ...currentFilters, page: currentFilters.page - 1 }));
      },
      onError: (deleteError) => notifyStudioError(deleteError, "Failed to delete the variation"),
    });
  };

  return (
    <div className="flex flex-col gap-5 p-4 md:p-6">
      <header className="flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-action-primary to-indigo-600 text-white shadow-sm">
          <Layers size={22} aria-hidden="true" />
        </span>
        <div>
          <h1 className="text-xl font-bold text-text-strong">Client studios</h1>
          <p className="text-sm text-text-muted">Saved variations to show the client in 3D, with their materials and totals.</p>
        </div>
      </header>

      <section className="grid gap-3 rounded-xl border border-ash-light bg-white p-3 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,0.8fr)]">
        <label className="relative flex items-center">
          <span className="sr-only">Search variations</span>
          <Search size={16} className="pointer-events-none absolute left-3 text-text-soft" aria-hidden="true" />
          <input
            value={searchInput}
            onChange={(changeEvent) => setSearchInput(changeEvent.target.value)}
            placeholder="Search quote name or number"
            className="w-full rounded-lg border border-gray-300 py-3 pl-9 pr-3 text-sm text-text-main outline-none focus:ring-2 focus:ring-action-primary"
          />
        </label>
        <SearchSelectNew
          options={projectOptions}
          placeholder="All projects"
          value={filters.projectId || ""}
          onValueChange={(value: string | null) => setFilters((currentFilters) => ({ ...currentFilters, projectId: value, page: 1 }))}
        />
        <select
          value={filters.status ?? ""}
          onChange={(changeEvent) => setFilters((currentFilters) => ({ ...currentFilters, status: (changeEvent.target.value || null) as StudioStatus | null, page: 1 }))}
          className="w-full rounded-lg border border-gray-300 bg-white p-3 text-sm text-text-main outline-none focus:ring-2 focus:ring-action-primary"
          aria-label="Filter by status"
        >
          <option value="">All statuses</option>
          {STUDIO_STATUSES.map((status) => (
            <option key={status} value={status}>{STUDIO_STATUS_LABELS[status]}</option>
          ))}
        </select>
      </section>

      <section className="overflow-hidden rounded-xl border border-ash-light bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-left text-sm">
            <thead className="bg-ash-lighter text-[11px] font-bold uppercase tracking-wide text-text-muted">
              <tr>
                <th className="px-4 py-3">Quote no.</th>
                <th className="px-4 py-3">Quote name</th>
                {/* <th className="px-4 py-3">Project</th> */}
                <th className="px-4 py-3 text-right">Rooms</th>
                <th className="px-4 py-3 text-right">Total incl. GST</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Updated</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ash-light">
              {variantListQuery.isPending &&
                Array.from({ length: 5 }, (_unused, skeletonRowNumber) => (
                  <tr key={`skeleton-${skeletonRowNumber}`}>
                    <td colSpan={8} className="px-4 py-4"><div className="h-4 w-full animate-pulse rounded bg-ash-lighter" /></td>
                  </tr>
                ))}

              {variantListQuery.isError && (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center">
                    <p className="font-semibold text-action-danger">{variantListQuery.error.message}</p>
                    <button type="button" onClick={() => void variantListQuery.refetch()} className="mt-3 inline-flex items-center gap-2 rounded-lg border border-ash-light px-3 py-2 text-sm font-semibold text-text-main hover:bg-ash-lighter">
                      <RefreshCw size={16} aria-hidden="true" /> Try again
                    </button>
                  </td>
                </tr>
              )}

              {variantListQuery.isSuccess && variants.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-14 text-center">
                    <FileText size={32} className="mx-auto text-text-soft" aria-hidden="true" />
                    <p className="mt-3 font-semibold text-text-main">{hasFilters ? "No variations match these filters" : "No variations yet. Create one from 3D variations."}</p>
                  </td>
                </tr>
              )}

              {variants.map((variant) => (
                <tr key={variant._id} onClick={() => openVariant(variant._id)} className="cursor-pointer hover:bg-brand-surface-hover">
                  <td className="px-4 py-3 font-mono text-xs font-bold text-text-main">{variant.quoteNo}</td>
                  <td className="px-4 py-3 font-semibold text-text-strong">{variant.quoteName}</td>
                  {/* <td className="px-4 py-3 text-text-muted">{variant.projectName || "—"}</td> */}
                  <td className="px-4 py-3 text-right tabular-nums text-text-main">{variant.roomCount}</td>
                  <td className="px-4 py-3 text-right font-semibold tabular-nums text-text-strong">{formatIndianRupees(variant.grandTotal)}</td>
                  <td className="px-4 py-3"><StudioStatusBadge status={variant.status} /></td>
                  <td className="px-4 py-3 whitespace-nowrap text-text-muted">{formatShortDate(variant.updatedAt)}</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={(clickEvent) => {
                        clickEvent.stopPropagation();
                        setVariantPendingDelete(variant);
                      }}
                      className="rounded-lg p-2 text-text-soft hover:bg-action-danger/10 hover:text-action-danger"
                      aria-label={`Delete ${variant.quoteNo}`}
                      title="Delete"
                    >
                      <Trash2 size={16} aria-hidden="true" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {totalCount > 0 && (
          <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-ash-light px-4 py-3 text-sm text-text-muted">
            <span>Showing {firstRowNumber}–{lastRowNumber} of {totalCount}</span>
            <div className="flex items-center gap-2">
              <button type="button" disabled={filters.page === 1 || variantListQuery.isFetching}
                //////////////////CHANGES STARTED //////////////////////////
                title={(filters.page === 1 || variantListQuery.isFetching) ? filters.page === 1 ? "You are on the first page" : "Loading…" : undefined}
                /////////////////////////CHGNES ENDED/////////////////////////
                onClick={() => setFilters((currentFilters) => ({ ...currentFilters, page: currentFilters.page - 1 }))} className="inline-flex items-center gap-1 rounded-lg border border-ash-light px-3 py-1.5 font-semibold text-text-main hover:bg-ash-lighter disabled:opacity-40">
                <ChevronLeft size={16} aria-hidden="true" /> Previous
              </button>
              <button type="button" disabled={lastRowNumber >= totalCount || variantListQuery.isFetching}
                //////////////////CHANGES STARTED //////////////////////////
                title={(lastRowNumber >= totalCount || variantListQuery.isFetching) ? lastRowNumber >= totalCount ? "This is the last page" : "Loading…" : undefined}
                /////////////////////////CHGNES ENDED/////////////////////////
                onClick={() => setFilters((currentFilters) => ({ ...currentFilters, page: currentFilters.page + 1 }))} className="inline-flex items-center gap-1 rounded-lg border border-ash-light px-3 py-1.5 font-semibold text-text-main hover:bg-ash-lighter disabled:opacity-40">
                Next <ChevronRight size={16} aria-hidden="true" />
              </button>
            </div>
          </footer>
        )}
      </section>

      <ConfirmDialog
        isOpen={variantPendingDelete !== null}
        title={`Delete ${variantPendingDelete?.quoteNo ?? ""}?`}
        message={`"${variantPendingDelete?.quoteName ?? ""}" will be removed. The base studio stays as it is. This cannot be undone.`}
        confirmLabel="Delete"
        isWorking={deleteVariantMutation.isPending}
        onConfirm={confirmDelete}
        onCancel={() => setVariantPendingDelete(null)}
      />
    </div>
  );
};

export default ClientStudioMainPage;