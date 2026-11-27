import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ChevronLeft, ChevronRight, FileText, Layers, RefreshCw, Search } from "lucide-react";
import type { StudioListFilters } from "../../types/studioApi.types";
import { useGetProjects } from "../../../../../apiList/projectApi";
import { useStudioList } from "../../hooks/useStudioApi";
import type { StudioProjectOption } from "../../integration/crmAdapters";
import SearchSelectNew from "../../../../../components/ui/SearchSelectNew";
import { STUDIO_STATUSES } from "../../types/studioEnums";
import { formatIndianRupees, formatShortDate, STUDIO_STATUS_LABELS } from "../../utils/studioFormatters";
import { StudioStatusBadge } from "../../components/StudioStatusBadge";
import type { StudioStatus } from "../../types/studio.types";
// import { SearchSelectNew, useGetProjects } from "../integration/crmAdapters";
// import type { StudioProjectOption } from "../integration/crmAdapters";
// import { StudioStatusBadge } from "../components/StudioStatusBadge";
// import { useStudioList } from "../hooks/useStudioApi";
// import { STUDIO_STATUSES } from "../types/studioEnums";
// import type { StudioStatus } from "../types/studio.types";
// import type { StudioListFilters } from "../types/studioApi.types";
// import { formatIndianRupees, formatShortDate, STUDIO_STATUS_LABELS } from "../utils/studioFormatters";

const PAGE_SIZE = 20;
const SEARCH_DELAY_MILLISECONDS = 300;

/** Route "studio/variations/main": the studios (base 3D models) to pick materials and rates for. */
export const StudioVariantMainPage = () => {
  const { organizationId = "" } = useParams<{ organizationId: string }>();
  const navigate = useNavigate();
  const [searchInput, setSearchInput] = useState("");
  const [filters, setFilters] = useState<StudioListFilters>({ projectId: null, status: null, searchText: "", page: 1, pageSize: PAGE_SIZE });

  const { data: projectsData = [] } = useGetProjects(organizationId);
  const studioListQuery = useStudioList(organizationId, filters);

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

  const openStudio = (studioId: string) => navigate(`../single/${studioId}`, { relative: "path" });

  const studios = studioListQuery.data?.items ?? [];
  const totalCount = studioListQuery.data?.totalCount ?? 0;
  const firstRowNumber = totalCount === 0 ? 0 : (filters.page - 1) * filters.pageSize + 1;
  const lastRowNumber = Math.min(filters.page * filters.pageSize, totalCount);
  const hasFilters = Boolean(filters.projectId || filters.status || filters.searchText);

  return (
    <div className="flex flex-col gap-5 p-4 md:p-6">
      <header className="flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-action-primary to-indigo-600 text-white shadow-sm">
          <Layers size={22} aria-hidden="true" />
        </span>
        <div>
          <h1 className="text-xl font-bold text-text-strong">Studio variations</h1>
          <p className="text-sm text-text-muted">Pick a studio, choose materials and rates, and save each choice as a variation.</p>
        </div>
      </header>

      <section className="grid gap-3 rounded-xl border border-ash-light bg-white p-3 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,0.8fr)]">
        <label className="relative flex items-center">
          <span className="sr-only">Search quotes</span>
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
          onChange={(changeEvent) =>
            setFilters((currentFilters) => ({ ...currentFilters, status: (changeEvent.target.value || null) as StudioStatus | null, page: 1 }))
          }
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
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-ash-lighter text-[11px] font-bold uppercase tracking-wide text-text-muted">
              <tr>
                <th className="px-4 py-3">S.No</th>
                <th className="px-4 py-3">Quote no.</th>
                <th className="px-4 py-3">Quote name</th>
                <th className="px-4 py-3">Project</th>
                <th className="px-4 py-3 text-right">Rooms</th>
                <th className="px-4 py-3 text-right">Total incl. GST</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Updated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ash-light">
              {studioListQuery.isPending &&
                Array.from({ length: 5 }, (_unused, skeletonRowNumber) => (
                  <tr key={`skeleton-${skeletonRowNumber}`}>
                    <td colSpan={8} className="px-4 py-4"><div className="h-4 w-full animate-pulse rounded bg-ash-lighter" /></td>
                  </tr>
                ))}

              {studioListQuery.isError && (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center">
                    <p className="font-semibold text-action-danger">{studioListQuery.error.message}</p>
                    <button type="button" onClick={() => void studioListQuery.refetch()} className="mt-3 inline-flex items-center gap-2 rounded-lg border border-ash-light px-3 py-2 text-sm font-semibold text-text-main hover:bg-ash-lighter">
                      <RefreshCw size={16} aria-hidden="true" /> Try again
                    </button>
                  </td>
                </tr>
              )}

              {studioListQuery.isSuccess && studios.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-14 text-center">
                    <FileText size={32} className="mx-auto text-text-soft" aria-hidden="true" />
                    <p className="mt-3 font-semibold text-text-main">{hasFilters ? "No studios match these filters" : "No studios yet. Create one in Studio quotes first."}</p>
                  </td>
                </tr>
              )}

              {studios.map((studio, idx) => (
                <tr key={studio._id} onClick={() => openStudio(studio._id)} className="cursor-pointer hover:bg-brand-surface-hover">
                  <td className="px-4 py-3 font-mono text-xs font-bold text-text-main">{idx + 1}</td>
                  <td className="px-4 py-3 font-mono text-xs font-bold text-text-main">{studio.quoteNo}</td>
                  <td className="px-4 py-3 font-semibold text-text-strong">{studio.quoteName}</td>
                  <td className="px-4 py-3 text-text-muted">{studio.projectName || "—"}</td>
                  <td className="px-4 py-3 text-right tabular-nums text-text-main">{studio.roomCount}</td>
                  <td className="px-4 py-3 text-right font-semibold tabular-nums text-text-strong">{formatIndianRupees(studio.grandTotal)}</td>
                  <td className="px-4 py-3"><StudioStatusBadge status={studio.status} /></td>
                  <td className="px-4 py-3 whitespace-nowrap text-text-muted">{formatShortDate(studio.updatedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {totalCount > 0 && (
          <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-ash-light px-4 py-3 text-sm text-text-muted">
            <span>Showing {firstRowNumber}–{lastRowNumber} of {totalCount}</span>
            <div className="flex items-center gap-2">
              {/* <button type="button" disabled={filters.page === 1 || studioListQuery.isFetching} onClick={() => setFilters((currentFilters) => ({ ...currentFilters, page: currentFilters.page - 1 }))} className="inline-flex items-center gap-1 rounded-lg border border-ash-light px-3 py-1.5 font-semibold text-text-main hover:bg-ash-lighter disabled:opacity-40">
                <ChevronLeft size={16} aria-hidden="true" /> Previous
              </button>
              <button type="button" disabled={lastRowNumber >= totalCount || studioListQuery.isFetching} onClick={() => setFilters((currentFilters) => ({ ...currentFilters, page: currentFilters.page + 1 }))} className="inline-flex items-center gap-1 rounded-lg border border-ash-light px-3 py-1.5 font-semibold text-text-main hover:bg-ash-lighter disabled:opacity-40">
                Next <ChevronRight size={16} aria-hidden="true" />
              </button> */}

              <button type="button" disabled={filters.page === 1 || studioListQuery.isFetching}
                //////////////////CHANGES STARTED //////////////////////////
                title={(filters.page === 1 || studioListQuery.isFetching) ? filters.page === 1 ? "You are on the first page" : "Loading…" : undefined}
                /////////////////////////CHGNES ENDED/////////////////////////
                onClick={() => setFilters((currentFilters) => ({ ...currentFilters, page: currentFilters.page - 1 }))} className="inline-flex items-center gap-1 rounded-lg border border-ash-light px-3 py-1.5 font-semibold text-text-main hover:bg-ash-lighter disabled:opacity-40">
                <ChevronLeft size={16} aria-hidden="true" /> Previous
              </button>
              <button type="button" disabled={lastRowNumber >= totalCount || studioListQuery.isFetching}
                //////////////////CHANGES STARTED //////////////////////////
                title={(lastRowNumber >= totalCount || studioListQuery.isFetching) ? lastRowNumber >= totalCount ? "This is the last page" : "Loading…" : undefined}
                /////////////////////////CHGNES ENDED/////////////////////////
                onClick={() => setFilters((currentFilters) => ({ ...currentFilters, page: currentFilters.page + 1 }))} className="inline-flex items-center gap-1 rounded-lg border border-ash-light px-3 py-1.5 font-semibold text-text-main hover:bg-ash-lighter disabled:opacity-40">
                Next <ChevronRight size={16} aria-hidden="true" />
              </button>
            </div>
          </footer>
        )}
      </section>
    </div>
  );
};

export default StudioVariantMainPage;