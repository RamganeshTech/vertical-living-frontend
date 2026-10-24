import React, { useState, type ChangeEvent } from 'react'

import { toast } from '../../../utils/toast'
import { Button } from '../../../components/ui/Button'
import { useGetProjects } from '../../../apiList/projectApi'
import { useCreateStudio, useUpdateStudio } from '../../../apiList/studios_api/studiosApi'
import { Label } from 'recharts'
import { Input } from '../../../components/ui/Input'
import SearchSelectNew from '../../../components/ui/SearchSelectNew'

export interface StudioModalStudio {
    _id: string
    name: string
    projectId?: string | null
}

interface StudioCreateModalProps {
    organizationId: string
    mode: 'create' | 'edit'
    /** Required when mode is "edit" */
    existingStudio?: StudioModalStudio
    onClose: () => void
    /** Called after a successful create, with the new studio id */
    onCreated?: (studioId: string) => void
    /** Called after a successful update */
    onUpdated?: () => void
}

const StudioCreateModal: React.FC<StudioCreateModalProps> = ({
    organizationId,
    mode,
    existingStudio,
    onClose,
    onCreated,
    onUpdated,
}) => {
    const isEditing = mode === 'edit'

    const [quoteName, setQuoteName] = useState(existingStudio?.name ?? '')
    const [selectedProjectId, setSelectedProjectId] = useState<string | null>(
        existingStudio?.projectId ?? null
    )

    const { data: projectsData = [] } = useGetProjects(organizationId)
    const createStudioMutation = useCreateStudio()
    const updateStudioMutation = useUpdateStudio()

    const isSubmitting =
        createStudioMutation.isPending || updateStudioMutation.isPending

    const handleSubmit = async () => {
        const trimmedQuoteName = quoteName.trim()

        if (!trimmedQuoteName) {
            toast({ title: "warning", variant: "destructive", description: 'Please enter the quote name', })
            return
        }

        try {
            if (isEditing) {
                if (!existingStudio) {
                    throw new Error('Studio to update was not provided')
                }

                const originalProjectId = existingStudio.projectId ?? ''
                const isNameChanged = trimmedQuoteName !== existingStudio.name
                const isProjectChanged = selectedProjectId !== originalProjectId

                if (!isNameChanged && !isProjectChanged) {
                    onClose()
                    return
                }

                await updateStudioMutation.mutateAsync({
                    organizationId,
                    studioId: existingStudio._id,
                    // send only what changed
                    name: isNameChanged ? trimmedQuoteName : undefined,
                    // null = remove the project link
                    projectId: isProjectChanged
                        ? selectedProjectId || null
                        : undefined,
                })

                // toast.success('Studio updated')
                toast({ title: "Success", description: 'Studio updated', })

                onUpdated?.()
                onClose()
                return
            }

            const createdStudio = await createStudioMutation.mutateAsync({
                organizationId,
                quoteName: trimmedQuoteName,
                projectId: selectedProjectId || undefined,
            })

            // toast.success('Studio created. Now upload the floor plan')
            toast({ title: "Success", description: 'Studio created. Now upload the floor plan', })

            onCreated?.(createdStudio._id)
            onClose()
        } catch (error: any) {

            toast({
                title: "Error",
                description: error?.response?.data?.message
                    || error?.message || 'Something went wrong',
                variant: "destructive"
            })
        }
    }

        return (
            <div className="fixed inset-0 z-120 flex items-center justify-center bg-black/50 backdrop-blur-sm">
                <div className="bg-brand-surface rounded-2xl p-8 w-full max-w-md shadow-2xl">
                    <header className="mb-6">
                        <h2 className="text-xl font-bold flex items-center gap-2">
                            <i className="fas fa-cube text-text-main"></i>
                            {isEditing ? 'Update Studio Details' : 'New Floor Plan'}
                        </h2>
                        {!isEditing && (
                            <p className="text-sm text-text-muted mt-1">
                                Name this work first, then upload the floor plan.
                            </p>
                        )}
                    </header>

                    <div className="space-y-4">
                        <div className="space-y-2">
                            <Label className="text-[10px] font-bold text-text-main">
                                Quote Name
                            </Label>
                            <Input
                                className="w-full p-3  rounded-xl outline-none  bg-brand-surface border-2 !border-ash-medium"
                                value={quoteName}
                                onChange={(e: ChangeEvent<HTMLInputElement>) => setQuoteName(e.target.value)}
                                placeholder="e.g. 2BHK Interiors, Phase 1"
                                autoFocus
                            />
                        </div>

                        <div className="space-y-2">
                            <Label className="text-[10px] font-bold text-text-main">
                                Project (optional)
                            </Label>
                            <SearchSelectNew
                                options={projectsData.map((project: any) => ({
                                    value: project._id,
                                    label: project.projectName,
                                }))}
                                placeholder="Select Project..."
                                value={selectedProjectId || ""}
                                onValueChange={(value) => setSelectedProjectId(value)}
                            />
                        </div>
                    </div>

                    <div className="flex gap-3 mt-8">
                        <Button
                            variant="outline"
                            className="flex-1"
                            onClick={onClose}
                            disabled={isSubmitting}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="button"
                            variant="dark"
                            isLoading={isSubmitting}
                            className="flex-1"
                            onClick={handleSubmit}
                        >
                            {isEditing ? 'Update' : 'Continue'}
                        </Button>
                    </div>
                </div>
            </div>
        )
    }

    export default StudioCreateModal