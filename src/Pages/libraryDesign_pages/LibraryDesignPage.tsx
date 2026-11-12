import { useState, useRef, useEffect, useCallback } from "react";
import { useParams } from "react-router-dom";
import { Button } from "../../components/ui/Button";
// import Breadcrumb from "../../components/Breadcrumb"; // ADJUST path
// import ImageGalleryExample from "../../components/ImageGallery/ImageGallery"; // ADJUST path
import { toast } from "../../utils/toast";
import {
    useGetAllLibraryDesigns,
    useUploadLibraryDesigns,
    useDeleteLibraryDesign,
} from "../../apiList/libraryDesign_api/librarydesignApi";
// import { Breadcrumb } from "../Department Pages/Breadcrumb";
import ImageGalleryExample from "../../shared/ImageGallery/ImageGalleryMain";



export default function LibraryDesignPage() {
    const { organizationId } = useParams() as { organizationId: string };

    const [filters, setFilters] = useState({
        brandName: "",
        catalogueName: "",
        search: "",
    });

    const [uploadBrandName, setUploadBrandName] = useState("");
    const [uploadCatalogueName, setUploadCatalogueName] = useState("");
    const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
    const [isUploadOpen, setIsUploadOpen] = useState(false);

    const scrollContainerRef = useRef<HTMLDivElement>(null);
    const loadMoreRef = useRef<HTMLDivElement>(null);

    const {
        data,
        isLoading,
        isError,
        error,
        refetch,
        fetchNextPage,
        hasNextPage,
        isFetchingNextPage,
    } = useGetAllLibraryDesigns({
        organizationId,
        brandName: filters.brandName || undefined,
        catalogueName: filters.catalogueName || undefined,
        search: filters.search || undefined,
        limit: 30,
    });

    const { mutateAsync: uploadDesigns, isPending: isUploading } = useUploadLibraryDesigns();
    const { mutateAsync: deleteDesign } = useDeleteLibraryDesign();

    // Flatten paginated designs into the shape ImageGalleryExample expects.
    //   const designs = (data?.pages ?? []).flatMap((page) => page.data);
    const designs = (data?.pages ?? []).flatMap((page) => page.data.designs);
    const imageFiles = designs.map((design: any) => ({
        _id: design._id,
        url: design.thumbnailUrl || design.imageUrl,
        originalName: design.designCode || design.name,
    }));

    const activeFiltersCount = Object.values(filters).filter(Boolean).length;
    const clearFilters = () => setFilters({ brandName: "", catalogueName: "", search: "" });

    // Infinite scroll: watch a sentinel element inside the scroll container.
    useEffect(() => {
        const sentinel = loadMoreRef.current;
        const root = scrollContainerRef.current;
        if (!sentinel || !root) return;

        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0].isIntersecting && hasNextPage && !isFetchingNextPage) {
                    fetchNextPage();
                }
            },
            { root, rootMargin: "200px" }
        );

        observer.observe(sentinel);
        return () => observer.disconnect();
    }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

    const handleFilesSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) setSelectedFiles(Array.from(e.target.files));
    };

    const handleUpload = async () => {
        if (!uploadBrandName.trim()) {
            toast({ title: "Error", description: "Brand name is required", variant: "destructive" });
            return;
        }
        if (selectedFiles.length === 0) {
            toast({ title: "Error", description: "Select at least one image", variant: "destructive" });
            return;
        }
        try {
            await uploadDesigns({
                organizationId,
                brandName: uploadBrandName.trim(),
                catalogueName: uploadCatalogueName.trim() || undefined,
                files: selectedFiles,
            });
            toast({ title: "Success", description: "images uploaded successfully" });
            setSelectedFiles([]);
            setUploadBrandName("");
            setUploadCatalogueName("");
            setIsUploadOpen(false);
        } catch (err: any) {
            toast({ title: "Error", description: err?.message || "Upload failed", variant: "destructive" });
        }
    };

    const handleDeleteDesign = useCallback(
        async (designId: string) => {
            try {
                await deleteDesign({ organizationId, designId });
                toast({ title: "Success", description: "image removed" });
            } catch (err: any) {
                toast({ title: "Error", description: err?.message || "Delete failed", variant: "destructive" });
            }
        },
        [deleteDesign, organizationId]
    );

    return (
        <div className="space-y-0 h-full bg-brand-surface">
            {/* Header */}
            <header className="flex flex-col sm:flex-row justify-between sm:items-center gap-3 p-4 sm:p-0">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-bold text-text-main flex items-center">
                        <i className="fas fa-swatchbook mr-3 text-text-muted"></i>
                        Material Library
                    </h1>
                    {/* <Breadcrumb paths={[{ label: "Studio", path: ".." }, { label: "Material Library", path: "." }]} /> */}
                </div>

                <div className="flex gap-2">
                    <Button
                        variant="dark"
                        onClick={() => setIsUploadOpen(true)}
                        className="w-full sm:w-auto"
                    >
                        <i className="fas fa-plus mr-2" />
                        Upload Images
                    </Button>
                </div>
            </header>

            {/* Loading State */}
            {isLoading ? (
                <div className="flex justify-center items-center py-12">
                    <i className="fas fa-spinner fa-spin text-action-primary text-4xl"></i>
                </div>
            ) : isError ? (
                <div className="max-w-xl sm:min-w-[80%] mx-auto mt-4 p-4 bg-brand-surface border border-action-danger rounded-lg shadow text-center">
                    <div className="text-text-main font-semibold mb-2 text-xl sm:text-3xl">⚠️ Error Occurred</div>
                    <p className="text-text-muted mb-4 text-lg sm:text-xl">
                        {(error as any)?.message || "Failed to load the material library"}
                    </p>
                    <Button onClick={() => refetch()} className="bg-action-danger text-brand-surface px-4 py-2">
                        Retry
                    </Button>
                </div>
            ) : (
                <main className="flex flex-col xl:flex-row gap-2 !max-h-[90%] p-2 sm:p-0">
                    {/* Filters Sidebar — becomes a top bar on mobile */}
                    <div className="xl:w-80 flex-shrink-0 !max-h-[100%] xl:overflow-y-auto">
                        <div className="bg-brand-surface rounded-xl shadow-sm p-4 sm:p-6 border border-ash-lighter">
                            <div className="flex items-center justify-between mb-4 sm:mb-6">
                                <h3 className="text-lg font-semibold text-text-strong flex items-center">
                                    <i className="fas fa-filter mr-2 text-action-primary"></i>
                                    Filters
                                </h3>
                                {activeFiltersCount > 0 && (
                                    <button onClick={clearFilters} className="text-sm text-action-primary hover:text-text-strong font-medium">
                                        Clear All ({activeFiltersCount})
                                    </button>
                                )}
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 xl:grid-cols-1 gap-4 sm:gap-6">
                                <div>
                                    <label className="block text-sm font-medium text-text-main mb-2">
                                        <i className="fas fa-search text-text-soft mr-2"></i>
                                        Search
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="Design code, finish, name..."
                                        value={filters.search}
                                        onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
                                        className="w-full px-3 py-2 bg-brand-surface border border-ash-medium text-text-main placeholder-text-soft rounded-lg focus:ring-2 focus:ring-action-primary focus:border-transparent"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-text-main mb-2">
                                        <i className="fas fa-tag mr-2 text-text-soft"></i>
                                        Brand
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="Brand name..."
                                        value={filters.brandName}
                                        onChange={(e) => setFilters((f) => ({ ...f, brandName: e.target.value }))}
                                        className="w-full px-3 py-2 bg-brand-surface border border-ash-medium text-text-main placeholder-text-soft rounded-lg focus:ring-2 focus:ring-action-primary focus:border-transparent outline-none transition-shadow"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-text-main mb-2">
                                        <i className="fas fa-book mr-2 text-text-soft"></i>
                                        Catalogue
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="Catalogue name..."
                                        value={filters.catalogueName}
                                        onChange={(e) => setFilters((f) => ({ ...f, catalogueName: e.target.value }))}
                                        className="w-full px-3 py-2 bg-brand-surface border border-ash-medium text-text-main placeholder-text-soft rounded-lg focus:ring-2 focus:ring-action-primary focus:border-transparent outline-none transition-shadow"
                                    />
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Gallery */}
                    {imageFiles.length === 0 ? (
                        <div className="flex flex-col items-center justify-center min-h-[300px] w-full bg-brand-surface border border-ash-light rounded-xl text-center p-6">
                            <i className="fas fa-swatchbook text-5xl text-text-soft mb-4" />
                            <h3 className="text-lg font-semibold text-text-strong mb-1">No Swatches Found</h3>
                            <p className="text-sm text-text-muted">
                                {activeFiltersCount > 0 ? "Try adjusting your filters." : "Upload a catalogue to get started."}
                                <br />
                                Click on <strong>Upload Images</strong> to get started 🚀
                            </p>
                        </div>
                    ) : (
                        <div
                            ref={scrollContainerRef}
                            className="flex-1 !max-h-[100%] overflow-y-auto bg-brand-surface rounded-xl border border-ash-medium p-3 sm:p-4"
                        >
                            <ImageGalleryExample
                                imageFiles={imageFiles}
                                height={160}
                                minWidth={110}
                                maxWidth={160}
                                handleDeleteFile={handleDeleteDesign}
                                refetch={refetch}
                            />

                            {/* Sentinel for infinite scroll */}
                            <div ref={loadMoreRef} />

                            {isFetchingNextPage && (
                                <div className="flex justify-center py-8">
                                    <div className="flex items-center gap-2 text-action-primary">
                                        <i className="fas fa-spinner fa-spin text-2xl"></i>
                                        <span className="text-sm font-medium">Loading more images...</span>
                                    </div>
                                </div>
                            )}

                            {!hasNextPage && imageFiles.length > 0 && (
                                <div className="flex justify-center py-6">
                                    <p className="text-text-muted text-sm font-medium">
                                        <i className="fas fa-check-circle mr-2"></i>
                                        You've reached the end of the list
                                    </p>
                                </div>
                            )}
                        </div>
                    )}
                </main>
            )}

            {/* Upload Modal */}
            {isUploadOpen && (
                <div
                    className="fixed inset-0 z-[9999] bg-black/70 flex items-center justify-center p-4"
                    onClick={() => !isUploading && setIsUploadOpen(false)}
                >
                    <div
                        className="bg-brand-surface rounded-xl shadow-lg w-full max-w-md max-h-[90vh] overflow-y-auto p-5 sm:p-6"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="text-lg font-semibold text-text-strong">Upload Images</h3>
                            <button onClick={() => setIsUploadOpen(false)} className="text-text-muted hover:text-text-main">
                                <i className="fas fa-times text-xl"></i>
                            </button>
                        </div>

                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-text-main mb-2">Brand Name *</label>
                                <input
                                    type="text"
                                    value={uploadBrandName}
                                    onChange={(e) => setUploadBrandName(e.target.value)}
                                    placeholder="e.g. Greenlam"
                                    className="w-full px-3 py-2 bg-brand-surface border border-ash-medium text-text-main placeholder-text-soft rounded-lg focus:ring-2 focus:ring-action-primary focus:border-transparent outline-none"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-text-main mb-2">Catalogue Name</label>
                                <input
                                    type="text"
                                    value={uploadCatalogueName}
                                    onChange={(e) => setUploadCatalogueName(e.target.value)}
                                    placeholder="Optional"
                                    className="w-full px-3 py-2 bg-brand-surface border border-ash-medium text-text-main placeholder-text-soft rounded-lg focus:ring-2 focus:ring-action-primary focus:border-transparent outline-none"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-text-main mb-2">Images *</label>
                                <input
                                    type="file"
                                    accept="image/*"
                                    multiple
                                    onChange={handleFilesSelected}
                                    className="w-full text-sm text-text-muted file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-brand-ash file:text-text-strong hover:file:bg-ash-light file:cursor-pointer"
                                />
                                {selectedFiles.length > 0 && (
                                    <p className="text-xs text-text-muted mt-2">{selectedFiles.length} file(s) selected</p>
                                )}
                            </div>

                            <Button
                                variant="dark"
                                onClick={handleUpload}
                                disabled={isUploading}
                                className="w-full"
                            >
                                {isUploading ? (
                                    <>
                                        <i className="fas fa-spinner fa-spin mr-2" /> Uploading...
                                    </>
                                ) : (
                                    <>
                                        <i className="fas fa-upload mr-2" /> Upload
                                    </>
                                )}
                            </Button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}