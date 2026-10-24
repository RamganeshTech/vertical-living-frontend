import React, { useEffect, useMemo, useRef, useState } from "react";
import { Outlet, useLocation, useNavigate, useParams } from "react-router-dom";
import { useDeleteStudio, useInfiniteStudios } from "../../apiList/studios_api/studiosApi";
import type { StudioStatus } from "./StudioTypes";
import { toast } from "../../utils/toast";
import { Button } from "../../components/ui/Button";
import { TableContainer, THead, Th, TBody, Tr, Td } from "../../components/ui/TableLayout";
import { useDebounce } from "../../Hooks/useDebounce";
import { dateFormate, formatTime } from "../../utils/dateFormator";
import StudioCreateModal from "./new/StudioCreateModal";
// ADJUST these paths and hook names to match your project
// import { toast } from "../../../utils/toast";
// import { Button } from "../../../components/ui/Button";
// import { TableContainer, THead, Th, TBody, Tr, Td } from "../../../components/ui/Table";

/* -------------------------------------------------------------------------- */
/*  Config                                                                     */
/* -------------------------------------------------------------------------- */

const PAGE_SIZE = 15;
const SEARCH_DEBOUNCE_MS = 400;

// ADJUST: where a row click goes, and where "New floor plan" goes
// const studioDetailPath = (organizationId: string, studioId: string) => `/${organizationId}/studios/${studioId}`;
// const extractPagePath = (organizationId: string) => `/${organizationId}/studios/extract`;

const STATUS_OPTIONS = [
    { value: "", label: "All" },
    { value: "draft", label: "Draft" },
    { value: "in_review", label: "In review" },
    { value: "confirmed", label: "Confirmed" },
    { value: "archived", label: "Archived" },
] as const;

const STATUS_STYLES: Record<string, string> = {
    draft: "bg-gray-100 text-gray-700",
    in_review: "bg-amber-100 text-amber-800",
    confirmed: "bg-green-100 text-green-800",
    archived: "bg-slate-200 text-slate-600",
};

interface StudioListItem {
    _id: string;
    quoteName: string;
    quoteNo: string;
    status: string;
    projectId?: string;
    floorPlan?: { url?: string; originalName?: string };
    roomCount: number;
    includedRoomCount: number;
    warningCount: number;
    createdAt: string;
}

const getApiErrorMessage = (err: any): string =>
    err?.response?.data?.message || err?.message || "Something went wrong.";

/* -------------------------------------------------------------------------- */
/*  Component                                                                  */
/* -------------------------------------------------------------------------- */

const StudiosMain: React.FC = () => {
    const { organizationId } = useParams();
    const navigate = useNavigate();
    const location = useLocation();

    const [searchInput, setSearchInput] = useState("");
    const search = useDebounce(searchInput.trim(), SEARCH_DEBOUNCE_MS);
    const [status, setStatus] = useState<StudioStatus | "">("");
    const [showFilters, setShowFilters] = useState(false);
    const [toDelete, setToDelete] = useState<StudioListItem | null>(null);
    const sentinelRef = useRef<HTMLDivElement>(null);

    const [isStudioModalOpen, setIsStudioModalOpen] = useState(false)


    const {
        data, isLoading, isFetching, isFetchingNextPage,
        isError, error, refetch, fetchNextPage, hasNextPage,
    } = useInfiniteStudios({
        organizationId,
        limit: PAGE_SIZE,
        status: (status || undefined) as StudioStatus | undefined,
        search: search || undefined,
    });

    const items: StudioListItem[] = useMemo(
        () => data?.pages.flatMap((p: any) => p.studios) ?? [],
        [data]
    );
    const total = data?.pages[0]?.pagination.total ?? 0;

    const { mutateAsync: deleteStudio, isPending: isDeleting } = useDeleteStudio();

    const hasActiveFilters = Boolean(searchInput || status);
    const resetFilters = () => { setSearchInput(""); setStatus(""); };

    // then your observer effect and confirmDelete exactly as you have them
    /* --------------------------- Infinite scrolling -------------------------- */

    useEffect(() => {
        const el = sentinelRef.current;
        if (!el) return;
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting && hasNextPage && !isFetchingNextPage) fetchNextPage();
            },
            { rootMargin: "300px" }
        );
        observer.observe(el);
        return () => observer.disconnect();
    }, [hasNextPage, isFetchingNextPage, fetchNextPage, items.length]);

    /* ------------------------------- Delete ---------------------------------- */

    const confirmDelete = async () => {
        if (!toDelete || !organizationId) return;
        try {
            await deleteStudio({ organizationId, studioId: toDelete._id });
            await refetch();   // skip this if useDeleteStudio already invalidates ["studios", "list"]
            toast({ title: "Studio deleted", description: `${toDelete.quoteName} was removed.` });
            setToDelete(null);
        } catch (err: any) {
            toast({ variant: "destructive", title: "Delete failed", description: getApiErrorMessage(err) });
        }
    };


    const onNavigate = (id: string) => navigate(`single/${id}`)
    // const onCreate = () => navigate(`create`)
    const onCreate = () => setIsStudioModalOpen(true)



    const isChild = location.pathname.includes("single") || location.pathname.includes("create")


    if (isChild) return <Outlet />
    /* -------------------------------- UI ------------------------------------- */

    return (
        <div className="w-full h-full bg-brand-surface flex flex-col p-2 sm:p-4 space-y-4 font-sans">
            {/* Header */}
            <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 shrink-0 px-2 pb-2 border-b border-ash-medium">
                <div>
                    <h1 className="text-xl sm:text-2xl font-bold text-text-main flex items-center gap-3">
                        <i className="fas fa-drafting-compass"></i>
                        Studios
                    </h1>
                    <p className="text-sm text-text-muted mt-1 font-normal">
                        {total > 0 ? `${total} studio${total > 1 ? "s" : ""}` : "Floor plans extracted into 3D-ready studios."}
                    </p>
                </div>

                <div className="flex gap-2 w-full sm:w-auto">
                    <Button variant="outline" className="lg:hidden flex-1 sm:flex-none" onClick={() => setShowFilters((v) => !v)}>
                        <span className="flex items-center gap-2">
                            <i className="fas fa-filter text-sm"></i>
                            Filters
                        </span>
                    </Button>
                    <Button
                        variant="dark"
                        className="flex-1 sm:flex-none"
                        onClick={() => onCreate()}
                    >
                        <span className="flex items-center gap-2">
                            <i className="fas fa-plus text-sm"></i>
                            New floor plan
                        </span>
                    </Button>
                </div>
            </header>

            {/* Body: filters on the left (about 28%), table fills the rest. They stack on small screens. */}
            <div className="flex-1 min-h-0 flex flex-col lg:flex-row gap-4">
                {/* Filters */}
                <aside
                    className={`${showFilters ? "block" : "hidden"} lg:block w-full lg:w-[28%] lg:max-w-xs shrink-0 lg:self-start`}
                >
                    <div className="bg-white rounded-xl border border-ash-medium p-4 space-y-5">
                        <div className="flex items-center justify-between">
                            <h2 className="text-sm font-semibold text-text-main">Filters</h2>
                            {hasActiveFilters && (
                                <button onClick={resetFilters} className="text-xs text-text-muted hover:text-text-main underline">
                                    Reset
                                </button>
                            )}
                        </div>

                        <div className="space-y-1.5">
                            <label htmlFor="studio-search" className="text-xs font-medium text-text-muted uppercase tracking-wider">
                                Search
                            </label>
                            <div className="relative">
                                <i className="fas fa-search absolute left-3 top-1/2 -translate-y-1/2 text-text-muted text-xs"></i>
                                <input
                                    id="studio-search"
                                    type="text"
                                    value={searchInput}
                                    onChange={(e) => setSearchInput(e.target.value)}
                                    placeholder="Studio name"
                                    className="w-full pl-8 pr-3 py-2 text-sm border border-ash-medium rounded-lg bg-white text-text-main focus:outline-none focus:border-text-main"
                                />
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <p className="text-xs font-medium text-text-muted uppercase tracking-wider">Status</p>
                            <div className="flex flex-wrap lg:flex-col gap-2">
                                {STATUS_OPTIONS.map((option) => {
                                    const active = status === option.value;
                                    return (
                                        <button
                                            key={option.value || "all"}
                                            onClick={() => !active && setStatus(option.value as StudioStatus | "")}
                                            className={`px-3 py-1.5 rounded-lg text-sm text-left border transition-colors ${active
                                                ? "bg-text-main text-white border-text-main"
                                                : "bg-white text-text-main border-ash-medium hover:border-text-main/50"
                                                }`}
                                        >
                                            {option.label}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                </aside>

                {/* Table */}
                <section className="flex-1 min-w-0 flex flex-col">
                    <div className="flex-1 min-h-0 max-h-[70vh] lg:max-h-none overflow-y-auto">
                        {/* <TableContainer>
                            <THead>
                                <tr>
                                    <Th>Studio</Th>
                                    <Th>Status</Th>
                                    <Th>Rooms</Th>
                                    <Th>Warnings</Th>
                                    <Th>Floor plan</Th>
                                    <Th>Created</Th>
                                    <Th className="text-right">Actions</Th>
                                </tr>
                            </THead>
                            <TBody>
                                {items.map((studio) => (
                                    <Tr
                                        key={studio._id}
                                        onClick={() => organizationId && navigate(studioDetailPath(organizationId, studio._id))}
                                    >
                                        <Td>
                                            <p className="font-medium text-text-main max-w-[240px] truncate">{studio.name}</p>
                                        </Td>
                                        <Td>
                                            <span
                                                className={`inline-block px-2.5 py-1 rounded-full text-xs font-medium ${STATUS_STYLES[studio.status] ?? "bg-gray-100 text-gray-700"
                                                    }`}
                                            >
                                                {STATUS_OPTIONS.find((o) => o.value === studio.status)?.label ?? studio.status}
                                            </span>
                                        </Td>
                                        <Td>
                                            {studio.includedRoomCount}
                                            <span className="text-text-muted"> / {studio.roomCount}</span>
                                        </Td>
                                        <Td>
                                            {studio.warningCount > 0 ? (
                                                <span className="inline-block px-2 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800">
                                                    {studio.warningCount}
                                                </span>
                                            ) : (
                                                <span className="text-text-muted">0</span>
                                            )}
                                        </Td>
                                        <Td>
                                            {studio.floorPlan?.url ? (
                                                <a
                                                    href={studio.floorPlan.url}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    onClick={(e) => e.stopPropagation()}
                                                    className="inline-flex items-center gap-2 text-text-main hover:underline max-w-[200px]"
                                                >
                                                    <i className="fas fa-file-pdf text-red-500"></i>
                                                    <span className="truncate">{studio.floorPlan.originalName || "View plan"}</span>
                                                </a>
                                            ) : (
                                                <span className="text-text-muted">-</span>
                                            )}
                                        </Td>
                                        <Td>{formatDate(studio.createdAt)}</Td>
                                        <Td className="text-right">
                                            <button
                                                aria-label={`Delete ${studio.name}`}
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    setToDelete(studio);
                                                }}
                                                className="p-2 text-text-muted hover:text-red-500 transition-colors"
                                            >
                                                <i className="fas fa-trash"></i>
                                            </button>
                                        </Td>
                                    </Tr>
                                ))}
                            </TBody>
                        </TableContainer> */}


                        <TableContainer>
                            <THead>
                                <Tr>
                                    <Th>S.No</Th>
                                    <Th>Name</Th>
                                    <Th>Quote No</Th>
                                    <Th>Status</Th>
                                    {/* <Th>Rooms</Th> */}
                                    {/* <Th>Warnings</Th> */}
                                    <Th>Created By</Th>
                                    <Th>Created</Th>
                                    <Th className="text-right">Actions</Th>
                                </Tr>
                            </THead>
                            <TBody>
                                {items.map((studio, index) => (
                                    <Tr
                                        className="group hover:bg-brand-surface-hover transition-colors border-b border-ash-light last:border-0"
                                        key={studio._id}
                                        // onClick={() => organizationId && navigate(studioDetailPath(organizationId, studio._id))}
                                        onClick={() => organizationId && onNavigate(studio._id)}
                                    >
                                        <Td>{index + 1}</Td>
                                        <Td>
                                            <p className="font-medium text-text-main max-w-[240px] truncate">{studio?.quoteName}</p>
                                        </Td>
                                        <Td>
                                            <p className="font-medium text-text-main max-w-[240px] truncate">{studio?.quoteNo}</p>
                                        </Td>
                                        <Td>
                                            <span
                                                className={`inline-block px-2.5 py-1 rounded-full text-xs font-medium ${STATUS_STYLES[studio.status] ?? "bg-gray-100 text-gray-700"
                                                    }`}
                                            >
                                                {STATUS_OPTIONS.find((o) => o.value === studio.status)?.label ?? studio.status}
                                            </span>
                                        </Td>
                                        {/* <Td>
                                            {studio.includedRoomCount}
                                            <span className="text-text-muted"> / {studio.roomCount}</span>
                                        </Td> */}
                                        {/* <Td>
                                            {studio.warningCount > 0 ? (
                                                <span className="inline-block px-2 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800">
                                                    {studio.warningCount}
                                                </span>
                                            ) : (
                                                <span className="text-text-muted">0</span>
                                            )}
                                        </Td> */}
                                        <Td>
                                            <p className="text-text-main">{dateFormate(studio.createdAt)}</p>
                                        </Td>
                                        <Td>
                                            <p className="text-text-main">{dateFormate(studio.createdAt)}</p>
                                            <p className="text-xs text-text-muted">{formatTime(studio.createdAt)}</p>
                                        </Td>
                                        <Td className="text-right">
                                            <button
                                                aria-label={`Delete ${studio.quoteName}`}
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    setToDelete(studio);
                                                }}
                                                className="p-2 text-text-muted hover:text-red-500 transition-colors"
                                            >
                                                <i className="fas fa-trash"></i>
                                            </button>
                                        </Td>
                                    </Tr>
                                ))}
                            </TBody>
                        </TableContainer>
                        {/* States under the table */}
                        {isLoading && <p className="py-10 text-center text-sm text-text-muted">Loading studios...</p>}

                        {isError && (
                            <div className="py-10 text-center space-y-3">
                                <p className="text-sm text-red-600">{getApiErrorMessage(error)}</p>
                                <Button variant="outline" onClick={() => refetch()}>
                                    Try again
                                </Button>
                            </div>
                        )}

                        {!isFetching && !isError && items.length === 0 && (
                            <div className="py-12 text-center space-y-1">
                                <p className="text-base font-semibold text-text-main">No studios found</p>
                                <p className="text-sm text-text-muted">
                                    {hasActiveFilters ? "Try changing or resetting the filters." : "Upload a floor plan to create your first studio."}
                                </p>
                            </div>
                        )}

                        {isFetching && !isLoading && items.length > 0 && (
                            <p className="py-4 text-center text-xs text-text-muted">
                                <i className="fas fa-spinner fa-spin mr-2"></i>Loading more...
                            </p>
                        )}

                        {!hasNextPage && items.length > 0 && !isFetching && (
                            <p className="py-4 text-center text-xs text-text-muted">That is all of them.</p>
                        )}

                        {/* Scrolling this into view loads the next page */}
                        <div ref={sentinelRef} className="h-1" />
                    </div>
                </section>
            </div>

            {/* Delete confirmation */}
            {toDelete && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => !isDeleting && setToDelete(null)}>
                    <div
                        role="dialog"
                        aria-modal="true"
                        className="w-full max-w-sm bg-white rounded-xl border border-ash-medium p-5 space-y-4"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="space-y-1">
                            <h3 className="text-base font-semibold text-text-main">Delete this studio?</h3>
                            <p className="text-sm text-text-muted">
                                <span className="font-medium text-text-main">{toDelete.quoteName}</span> and its uploaded floor plan will be
                                permanently removed. This cannot be undone.
                            </p>
                        </div>
                        <div className="flex justify-end gap-2">
                            <Button variant="outline" onClick={() => setToDelete(null)} disabled={isDeleting}>
                                Cancel
                            </Button>
                            <button
                                onClick={confirmDelete}
                                disabled={isDeleting}
                                className="px-4 py-2 text-sm font-medium rounded-lg bg-red-600 text-white hover:bg-red-700 disabled:opacity-60"
                            >
                                {isDeleting ? "Deleting..." : "Delete"}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {isStudioModalOpen && (
                <StudioCreateModal
                    organizationId={organizationId!}
                    mode="create"
                    onClose={() => setIsStudioModalOpen(false)


                    }
                    onCreated={(studioId) => navigate(`single/${studioId}`)}
                />
            )}


            {/*  for editing  */}
            {/* <StudioCreateModal
    organizationId={organizationId}
    mode="edit"
    existingStudio={{ _id: studio._id, name: studio.name, projectId: studio.projectId }}
    onClose={() => setEditOpen(false)}
/> */}
        </div>
    );
};

export default StudiosMain;