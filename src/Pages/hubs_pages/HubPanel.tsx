import { useEffect, useState } from 'react';
import { Button } from '../../components/ui/Button';
import { toast } from '../../utils/toast';
import { useCreateHub, useUpdateHub, useGetHubById, type IHubPayload } from '../../apiList/hub_api/hubApi';
import { SidePanel } from '../../shared/SidePanel/SidePanel';

interface HubPanelProps {
    isOpen: boolean;
    onClose: () => void;
    organizationId: string;
    hubId?: string;
}

const emptyForm: IHubPayload = {
    city: '',
    latitude: null,
    longitude: null,
    startingPincode: '',
    endingPincode: '',
    materialPercentage: 0,
    labourPercentage: 0,
};

export default function HubPanel({ isOpen, onClose, organizationId, hubId }: HubPanelProps) {
    const isCreateMode = !hubId;
    const [isEditMode, setIsEditMode] = useState(isCreateMode);
    const [formData, setFormData] = useState<IHubPayload>(emptyForm);

    const canEdit = true;

    const { data: hub, isLoading: isFetchingHub } = useGetHubById(hubId);
    const { mutateAsync: createHub, isPending: isCreating } = useCreateHub();
    const { mutateAsync: updateHub, isPending: isUpdating } = useUpdateHub();

    const isPending = isCreating || isUpdating;

    useEffect(() => {
        if (!isOpen) return;

        if (isCreateMode) {
            setFormData(emptyForm);
            setIsEditMode(true);
        } else if (hub) {
            setFormData({
                city: hub.city,
                latitude: hub.latitude,
                longitude: hub.longitude,
                startingPincode: hub.startingPincode,
                endingPincode: hub.endingPincode,
                materialPercentage: hub.materialPercentage,
                labourPercentage: hub.labourPercentage,
            });
            setIsEditMode(false);
        }
    }, [isOpen, isCreateMode, hub]);

    const handleChange = (key: keyof IHubPayload, value: any) => {
        setFormData((prev) => ({ ...prev, [key]: value }));
    };

    const handleCancel = () => {
        if (hub) {
            setFormData({
                city: hub.city,
                latitude: hub.latitude,
                longitude: hub.longitude,
                startingPincode: hub.startingPincode,
                endingPincode: hub.endingPincode,
                materialPercentage: hub.materialPercentage,
                labourPercentage: hub.labourPercentage,
            });
        }
        setIsEditMode(false);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!formData.city.trim()) {
            toast({ variant: "destructive", title: "Error", description: "City is required" });
            return;
        }

        if (
            formData.startingPincode &&
            formData.endingPincode &&
            Number(formData.startingPincode) > Number(formData.endingPincode)
        ) {
            toast({ variant: "destructive", title: "Error", description: "Starting pincode cannot be greater than ending pincode" });
            return;
        }

        try {
            if (isCreateMode) {
                await createHub({ organizationId, payload: formData });
                toast({ title: "Success", description: "Hub created successfully" });
            } else {
                await updateHub({ hubId: hubId!, organizationId, payload: formData });
                toast({ title: "Success", description: "Hub updated successfully" });
            }
            onClose();
        } catch (error: any) {
            toast({ variant: "destructive", title: "Error", description: error?.message || "Failed to save hub" });
        }
    };

    const title = isCreateMode ? "Add Hub" : (isEditMode ? "Edit Hub" : formData.city || "Hub Details");

    return (
        <SidePanel
            isOpen={isOpen}
            onClose={onClose}
            title={title}
            actions={
                (canEdit && !isCreateMode && !isEditMode && !isFetchingHub) ? (
                    <Button type="button" variant="dark" onClick={() => setIsEditMode(true)}>
                        Edit Details
                    </Button>
                ) : undefined
            }
        >
            {isFetchingHub ? (
                <div className="flex flex-col items-center justify-center h-full space-y-3">
                    <i className="fas fa-spinner fa-spin text-text-main text-3xl"></i>
                    <p className="text-text-muted text-sm font-medium">Fetching Hub Details...</p>
                </div>
            ) : (
                <form onSubmit={handleSubmit} className="flex flex-col h-full space-y-6">

                    <div className="space-y-6 overflow-y-auto custom-scrollbar pr-2 flex-1 pb-4 mt-2">

                        {/* --- Location Details --- */}
                        <div className="bg-brand-surface/50 p-5 rounded-xl border border-ash-dark/50 space-y-4">
                            <h4 className="text-sm font-semibold text-text-main border-b border-ash-dark pb-2 flex items-center gap-2">
                                <i className="fas fa-map-marker-alt text-text-muted"></i> Location Details
                            </h4>

                            <div>
                                <label className="text-[13px] font-medium text-text-main mb-1.5 block">
                                    City <span className="text-action-danger">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={formData.city}
                                    onChange={(e) => handleChange('city', e.target.value)}
                                    disabled={!isEditMode}
                                    required
                                    className="w-full px-3 py-2 rounded-md border border-ash-medium bg-background text-sm focus:outline-none focus:border-ash-dark transition-colors disabled:bg-brand-ash/40 disabled:text-text-muted"
                                    placeholder="e.g. Chennai"
                                />
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="text-[13px] font-medium text-text-main mb-1.5 block">Latitude</label>
                                    <input
                                        type="number"
                                        step="any"
                                        value={formData.latitude ?? ''}
                                        onChange={(e) => handleChange('latitude', e.target.value === '' ? null : Number(e.target.value))}
                                        disabled={!isEditMode}
                                        className="w-full px-3 py-2 rounded-md border border-ash-medium bg-background text-sm focus:outline-none focus:border-ash-dark transition-colors disabled:bg-brand-ash/40 disabled:text-text-muted"
                                        placeholder="e.g. 13.0827"
                                    />
                                </div>
                                <div>
                                    <label className="text-[13px] font-medium text-text-main mb-1.5 block">Longitude</label>
                                    <input
                                        type="number"
                                        step="any"
                                        value={formData.longitude ?? ''}
                                        onChange={(e) => handleChange('longitude', e.target.value === '' ? null : Number(e.target.value))}
                                        disabled={!isEditMode}
                                        className="w-full px-3 py-2 rounded-md border border-ash-medium bg-background text-sm focus:outline-none focus:border-ash-dark transition-colors disabled:bg-brand-ash/40 disabled:text-text-muted"
                                        placeholder="e.g. 80.2707"
                                    />
                                </div>
                            </div>
                        </div>

                        {/* --- Pincode Range --- */}
                        <div className="bg-brand-surface/50 p-5 rounded-xl border border-ash-dark/50 space-y-4">
                            <h4 className="text-sm font-semibold text-text-main border-b border-ash-dark pb-2 flex items-center gap-2">
                                <i className="fas fa-map-pin text-text-muted"></i> Pincode Coverage
                            </h4>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="text-[13px] font-medium text-text-main mb-1.5 block">Starting Pincode</label>
                                    <input
                                        type="text"
                                        value={formData.startingPincode ?? ''}
                                        onChange={(e) => handleChange('startingPincode', e.target.value)}
                                        disabled={!isEditMode}
                                        className="w-full px-3 py-2 rounded-md border border-ash-medium bg-background text-sm focus:outline-none focus:border-ash-dark transition-colors disabled:bg-brand-ash/40 disabled:text-text-muted"
                                        placeholder="e.g. 600001"
                                    />
                                </div>
                                <div>
                                    <label className="text-[13px] font-medium text-text-main mb-1.5 block">Ending Pincode</label>
                                    <input
                                        type="text"
                                        value={formData.endingPincode ?? ''}
                                        onChange={(e) => handleChange('endingPincode', e.target.value)}
                                        disabled={!isEditMode}
                                        className="w-full px-3 py-2 rounded-md border border-ash-medium bg-background text-sm focus:outline-none focus:border-ash-dark transition-colors disabled:bg-brand-ash/40 disabled:text-text-muted"
                                        placeholder="e.g. 600100"
                                    />
                                </div>
                            </div>
                        </div>

                        {/* --- Pricing Percentages --- */}
                        <div className="bg-brand-surface/50 p-5 rounded-xl border border-ash-dark/50 space-y-4">
                            <h4 className="text-sm font-semibold text-text-main border-b border-ash-dark pb-2 flex items-center gap-2">
                                <i className="fas fa-percent text-text-muted"></i> Pricing Percentages
                            </h4>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="text-[13px] font-medium text-text-main mb-1.5 block">Material %</label>
                                    <input
                                        type="number"
                                        min={0}
                                        max={100}
                                        value={formData.materialPercentage ?? 0}
                                        onChange={(e) => handleChange('materialPercentage', Number(e.target.value))}
                                        disabled={!isEditMode}
                                        className="w-full px-3 py-2 rounded-md border border-ash-medium bg-background text-sm focus:outline-none focus:border-ash-dark transition-colors disabled:bg-brand-ash/40 disabled:text-text-muted"
                                    />
                                </div>
                                <div>
                                    <label className="text-[13px] font-medium text-text-main mb-1.5 block">Labour %</label>
                                    <input
                                        type="number"
                                        min={0}
                                        max={100}
                                        value={formData.labourPercentage ?? 0}
                                        onChange={(e) => handleChange('labourPercentage', Number(e.target.value))}
                                        disabled={!isEditMode}
                                        className="w-full px-3 py-2 rounded-md border border-ash-medium bg-background text-sm focus:outline-none focus:border-ash-dark transition-colors disabled:bg-brand-ash/40 disabled:text-text-muted"
                                    />
                                </div>
                            </div>
                        </div>

                        {/* --- Status (view only; toggled from the table) --- */}
                        {!isCreateMode && hub && (
                            <div className="flex items-center gap-2 px-1">
                                <span className="text-[13px] text-text-muted">Status:</span>
                                <span className={`text-[11px] font-medium px-2 py-1 rounded-full ${
                                    hub.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'
                                }`}>
                                    {hub.isActive ? 'Active' : 'Inactive'}
                                </span>
                            </div>
                        )}
                    </div>

                    {/* Fixed Footer */}
                    <div className="mt-auto pt-4 flex flex-col-reverse sm:flex-row justify-end gap-3 border-t border-ash-dark shrink-0 bg-background">
                        <Button
                            type="button"
                            variant="white"
                            onClick={isEditMode && !isCreateMode ? handleCancel : onClose}
                            className="w-full sm:w-auto"
                        >
                            {isEditMode && !isCreateMode ? 'Cancel Edit' : 'Close'}
                        </Button>

                        {isEditMode && (
                            <Button
                                type="submit"
                                variant="dark"
                                isLoading={isPending}
                                className="w-full sm:w-auto"
                            >
                                {isCreateMode ? 'Create Hub' : 'Save Changes'}
                            </Button>
                        )}
                    </div>
                </form>
            )}
        </SidePanel>
    );
}