import * as XLSX from 'xlsx';
import { useState, useMemo, useRef } from 'react';
import { useParams } from 'react-router-dom';

import { useGetAllHubs, useDeleteHub, useToggleHubStatus, type IHub, useImportHubsFromExcel } from '../../apiList/hub_api/hubApi';
import { useDebounce } from '../../Hooks/useDebounce';
import { toast } from '../../utils/toast';
import { Button } from '../../components/ui/Button';
import { TableContainer, TBody, Td, Th, THead, Tr } from "../../components/ui/TableLayout";
import HubPanel from './HubPanel';

export default function HubsMain() {
    const { organizationId } = useParams() as { organizationId: string };

    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
    const debouncedSearch = useDebounce(search, 400);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const [isPanelOpen, setIsPanelOpen] = useState(false);
    const [selectedHubId, setSelectedHubId] = useState<string | undefined>(undefined);

    const canCreate = true;
    const canDelete = true;

    const { data: hubs = [], isLoading, isError } = useGetAllHubs(organizationId!);

    const { mutateAsync: deleteHub, isPending: isDeleting, variables: deleteVariable } = useDeleteHub();
    const { mutateAsync: toggleStatus, isPending: isToggling } = useToggleHubStatus();
    const { mutateAsync: importHubs, isPending: isImporting } = useImportHubsFromExcel();

    const filteredHubs = useMemo(() => {
        return hubs.filter((hub: IHub) => {
            const matchesSearch = debouncedSearch
                ? hub.city.toLowerCase().includes(debouncedSearch.toLowerCase())
                : true;
            const matchesStatus =
                statusFilter === 'all' ? true : statusFilter === 'active' ? hub.isActive : !hub.isActive;
            return matchesSearch && matchesStatus;
        });
    }, [hubs, debouncedSearch, statusFilter]);

    const handleImportClick = () => {
        fileInputRef.current?.click();
    };


    const handleDownloadTemplate = () => {
        const headers = [
            "city",
            "latitude",
            "longitude",
            "startingPincode",
            "endingPincode",
            "materialPercentage",
            "labourPercentage",
            "isActive",
        ];

        // Sample row so users understand the expected format — they should replace/delete this
        const sampleRow = [
            "Chennai",
            13.0827,
            80.2707,
            "600001",
            "600100",
            10,
            5,
            "TRUE",
        ];

        const worksheet = XLSX.utils.aoa_to_sheet([headers, sampleRow]);

        // Set reasonable column widths so headers aren't cut off
        worksheet["!cols"] = headers.map(() => ({ wch: 18 }));

        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Hubs");

        XLSX.writeFile(workbook, "hub_import_template.xlsx");
    };

    const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        try {
            const result = await importHubs({ organizationId: organizationId!, file });

            if (result.failedCount > 0) {
                toast({
                    variant: "destructive",
                    title: `Imported ${result.insertedCount}, Failed ${result.failedCount}`,
                    description: result.errors.map(err => `Row ${err.row}: ${err.reason}`).join(" | "),
                });
            } else {
                toast({ title: "Success", description: `${result.insertedCount} hubs imported successfully` });
            }
        } catch (error: any) {
            toast({ variant: "destructive", title: "Error", description: error?.message || "Failed to import hubs" });
        } finally {
            e.target.value = ""; // reset so the same file can be re-selected if needed
        }
    };

    const openCreatePanel = () => {
        setSelectedHubId(undefined);
        setIsPanelOpen(true);
    };

    const openViewPanel = (hubId: string) => {
        setSelectedHubId(hubId);
        setIsPanelOpen(true);
    };

    const handleDelete = async (hubId: string, city: string) => {
        if (window.confirm(`Are you sure you want to delete the hub for "${city}"?`)) {
            try {
                await deleteHub({ hubId, organizationId: organizationId! });
                toast({ title: "Success", description: "Hub deleted successfully" });
            } catch (error: any) {
                toast({ variant: "destructive", title: "Error", description: error?.message || "Failed to delete hub" });
            }
        }
    };

    const handleToggleStatus = async (hubId: string) => {
        try {
            await toggleStatus({ hubId, organizationId: organizationId! });
            toast({ title: "Success", description: "Hub status updated" });
        } catch (error: any) {
            toast({ variant: "destructive", title: "Error", description: error?.message || "Failed to update status" });
        }
    };

    return (
        <div className="w-full h-full bg-brand-surface flex flex-col p-2 sm:p-4 space-y-4 font-sans">

            {/* --- Header --- */}
            <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shrink-0 px-2 pb-2 border-b border-ash-medium">
                <div>
                    <h1 className="text-xl sm:text-2xl font-bold text-text-main flex items-center gap-3">
                        <i className="fas fa-warehouse text-text-main"></i>
                        Hubs
                    </h1>
                    <p className="text-sm text-text-muted mt-1 font-normal">
                        Manage city hubs, pincode coverage, and pricing percentages.
                    </p>
                </div>



                {canCreate && (
                    <div className="flex gap-2 w-full sm:w-auto">
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept=".xlsx,.xls"
                            className="hidden"
                            onChange={handleFileSelected}
                        />
                        <Button
                            onClick={handleImportClick}
                            variant="outline"
                            disabled={isImporting}
                            className="w-full sm:w-auto font-medium border-ash-medium whitespace-nowrap"
                        >
                            {isImporting ? (
                                <><i className="fas fa-spinner fa-spin mr-2"></i> Importing...</>
                            ) : (
                                <><span className='hidden md:inline'>Import Excel</span><span className='inline md:hidden'>Import</span></>
                            )}
                        </Button>

                        <Button
                            onClick={handleDownloadTemplate}
                            variant="outline"
                            className="w-full sm:w-auto font-medium border-ash-medium whitespace-nowrap"
                        >
                            <span className='hidden md:inline'>Download Template</span>
                            <span className='inline md:hidden'>Template</span>
                        </Button>

                        <Button
                            onClick={openCreatePanel}
                            variant="dark"
                            className="w-full sm:w-auto font-medium whitespace-nowrap"
                        >
                            <span className='hidden md:inline'>Add Hub</span>
                            <span className='inline md:hidden'>Add</span>
                        </Button>
                    </div>
                )}
            </header>

            {/* --- Filters Row --- */}
            <div className="flex flex-col sm:flex-row gap-3 shrink-0 px-2">
                <div className="relative flex-1 sm:max-w-xs">
                    <i className="fas fa-search absolute left-3 top-1/2 -translate-y-1/2 text-text-muted text-xs"></i>
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search by city..."
                        className="w-full pl-8 pr-3 py-2 rounded-md border border-ash-medium bg-background text-sm focus:outline-none focus:border-ash-dark transition-colors"
                    />
                </div>

                <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value as 'all' | 'active' | 'inactive')}
                    className="w-full sm:w-40 px-3 py-2 rounded-md border border-ash-medium bg-background text-sm focus:outline-none focus:border-ash-dark transition-colors"
                >
                    <option value="all">All Status</option>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                </select>
            </div>

            {/* --- Table --- */}
            <div className="flex-1 bg-surface border border-ash-medium rounded-lg shadow-sm flex flex-col overflow-hidden">
                <TableContainer className="h-full overflow-y-auto">
                    <THead className="sticky top-0 z-10 after:absolute after:bottom-0 after:left-0 after:right-0 after:border-b after:border-ash-medium">
                        <tr>
                            <Th className="text-center font-bold">S.No</Th>
                            <Th className="font-bold">City</Th>
                            <Th className="font-bold hidden sm:table-cell">Pincode Range</Th>
                            <Th className="font-bold hidden md:table-cell">Material % / Labour %</Th>
                            <Th className="text-center font-bold">Status</Th>
                            <Th className="text-center font-bold w-28">Actions</Th>
                        </tr>
                    </THead>
                    <TBody>
                        {isLoading ? (
                            <tr>
                                <td colSpan={6} className="py-20 text-center">
                                    <div className="flex flex-col items-center justify-center">
                                        <i className="fas fa-circle-notch fa-spin text-text-main text-2xl mb-3"></i>
                                        <p className="text-text-muted text-sm font-medium">Loading hubs...</p>
                                    </div>
                                </td>
                            </tr>
                        ) : isError ? (
                            <tr>
                                <td colSpan={6} className="py-20 text-center">
                                    <div className="bg-action-danger/10 border border-action-danger/20 rounded-lg p-5 mx-auto max-w-sm">
                                        <p className="text-action-danger font-medium text-sm">Failed to load hubs. Please try again.</p>
                                    </div>
                                </td>
                            </tr>
                        ) : filteredHubs.length > 0 ? (
                            filteredHubs.map((hub: IHub, index: number) => (
                                <Tr key={hub._id} className="group hover:bg-brand-surface-hover transition-colors border-b border-ash-light last:border-0">

                                    <Td className="text-center font-medium text-text-muted text-[13px]">
                                        {index + 1}
                                    </Td>

                                    <Td>
                                        <div className="flex items-center gap-2">
                                            <div className="w-6 h-6 rounded bg-primary-soft/30 flex items-center justify-center text-text-main text-xs shrink-0">
                                                <i className="fas fa-city"></i>
                                            </div>
                                            <div>
                                                <p className="font-medium text-text-main text-[14px]">{hub.city}</p>
                                                {(hub.latitude != null && hub.longitude != null) && (
                                                    <p className="text-[11px] text-text-muted">
                                                        {hub.latitude.toFixed(3)}, {hub.longitude.toFixed(3)}
                                                    </p>
                                                )}
                                            </div>
                                        </div>
                                    </Td>

                                    <Td className="hidden sm:table-cell">
                                        <span className="text-[13px] text-text-main">
                                            {hub.startingPincode && hub.endingPincode
                                                ? `${hub.startingPincode} - ${hub.endingPincode}`
                                                : <span className="text-text-muted italic">Not set</span>}
                                        </span>
                                    </Td>

                                    <Td className="hidden md:table-cell">
                                        <span className="text-[13px] text-text-main">
                                            {hub.materialPercentage}% / {hub.labourPercentage}%
                                        </span>
                                    </Td>

                                    <Td className="text-center">
                                        <button
                                            onClick={() => handleToggleStatus(hub._id)}
                                            disabled={isToggling}
                                            className={`text-[11px] font-medium px-2 py-1 rounded-full transition-colors ${hub.isActive
                                                ? 'bg-green-100 text-green-700 hover:bg-green-200'
                                                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                                                }`}
                                        >
                                            {hub.isActive ? 'Active' : 'Inactive'}
                                        </button>
                                    </Td>

                                    <Td className="text-center">
                                        <div className="flex items-center justify-center gap-1">
                                            <Button
                                                variant="ghost"
                                                className="h-8 w-8 p-0 text-text-main hover:text-text-main hover:bg-brand-surface-hover rounded-md"
                                                onClick={() => openViewPanel(hub._id)}
                                                title="View / Edit Hub"
                                            >
                                                <i className="fas fa-pen text-xs"></i>
                                            </Button>
                                            {canDelete && (
                                                <Button
                                                    variant="danger"
                                                    className="h-8 w-8 p-0 text-action-danger hover:bg-action-danger/10 rounded-md"
                                                    onClick={() => handleDelete(hub._id, hub.city)}
                                                    isLoading={isDeleting && deleteVariable?.hubId === hub._id}
                                                    title="Delete Hub"
                                                >
                                                    <i className="fas fa-trash-alt text-xs"></i>
                                                </Button>
                                            )}
                                        </div>
                                    </Td>
                                </Tr>
                            ))
                        ) : (
                            <tr>
                                <td colSpan={6} className="py-24 text-center">
                                    <div className="flex flex-col items-center justify-center">
                                        <div className="w-14 h-14 rounded-full bg-background border border-ash-medium flex items-center justify-center mb-4 text-text-soft text-xl shadow-sm">
                                            <i className="fas fa-warehouse"></i>
                                        </div>
                                        <h3 className="text-[15px] font-medium text-text-main mb-1">No Hubs Found</h3>
                                        <p className="text-text-muted text-[13px] max-w-sm">
                                            Adjust your filters or add a new hub to get started.
                                        </p>
                                    </div>
                                </td>
                            </tr>
                        )}
                    </TBody>
                </TableContainer>
            </div>

            <HubPanel
                isOpen={isPanelOpen}
                onClose={() => {
                    setIsPanelOpen(false);
                    setSelectedHubId(undefined);
                }}
                hubId={selectedHubId}
                organizationId={organizationId!}
            />
        </div>
    );
}