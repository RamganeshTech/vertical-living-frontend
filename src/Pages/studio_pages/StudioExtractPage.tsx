

// import { useMemo, useState } from "react";
// import { useNavigate, useParams } from "react-router-dom";
// import { useGetStudioById } from "../../apiList/studios_api/studiosApi";
// import FloorPlanImport, { type ImportResult } from "./new/FloorPlanImport";
// import StudioViewer from "./new/StudioViewer";
// import { buildScene } from "./new/studioScene";
// import { studioToEditRooms } from "./new/studioMapper";
// // import { studioToEditRooms } from "./new/studioMapper"; // new file, see section 3

// export default function StudioExtractPage() {
//     const { id, organizationId } = useParams();
//     const navigate = useNavigate();
//     const isSingle = !!id;

//     const [imported, setImported] = useState<ImportResult | null>(null);

//     // only fetches when there is an id
//     const { data: savedStudio, isLoading, isError } = useGetStudioById({ organizationId, studioId: id });

//     const savedRooms = useMemo(() => (savedStudio ? studioToEditRooms(savedStudio) : null), [savedStudio]);
//     const importedRooms = useMemo(() => (imported ? buildScene(imported) : null), [imported]);

//     // view / edit mode: straight to the viewer, no import screen
//     if (isSingle) {
//         if (isLoading) return <div className="p-6 text-sm text-gray-500">Loading studio...</div>;
//         if (isError || !savedRooms) return <div className="p-6 text-sm text-red-600">Studio not found</div>;
//         return <StudioViewer initialRooms={savedRooms} backLabel="Back" onBack={() => navigate(-1)} />;
//     }

//     // create mode: import screen first, then the viewer
//     return (
//         <>
//             <div style={{ display: importedRooms ? "none" : undefined }}>
//                 <FloorPlanImport
//                     onClose={() => { if (!imported) navigate(-1); }}
//                     onConfirm={setImported}
//                 />
//             </div>
//             {importedRooms && imported && (
//                 <StudioViewer
//                     initialRooms={importedRooms}
//                     furnitureWasOff={!imported.addFurniture}
//                     backLabel="Back to import"
//                     onBack={() => setImported(null)}
//                 />
//             )}
//         </>
//     );
// }


// StudioExtractPage.tsx
import React, { useMemo, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import FloorPlanImport from "./new/FloorPlanImport";
import StudioViewer from "./new/StudioViewer";
import { studioToEditRooms } from "./new/studioMapper";
import { useGetStudioById, useUpdateStudioContent, useUploadFloorAndExtractStudio, type StudioRoomPayload } from "../../apiList/studios_api/studiosApi";
import { toast } from "../../utils/toast";
import type { Studio } from "./StudioTypes";

const StudioExtractPage: React.FC = () => {
    // const { id: studioId } = useParams<{ id: string }>();
    const navigate = useNavigate();

    const { id: studioId, organizationId } = useParams();

    const versionRef = useRef<number | undefined>(undefined); // newest version we know about, so two quick saves never conflict with each other


    const {
        data: studio,
        isLoading,
        isError,
        refetch
    } = useGetStudioById({ organizationId, studioId: studioId! }); // CHECK: argument order
    const uploadFloorPlanMutation = useUploadFloorAndExtractStudio(); // CHECK
    const updateStudioMutation = useUpdateStudioContent();


    // Must stay above the early returns (hooks order).
    const editRooms = useMemo(
        () => (studio && studio.floorPlan ? studioToEditRooms(studio) : []),
        [studio]
    );

    // goes back to the studio list (parent route)
    const goBackToList = () => navigate("..");

    const handleImportConfirmed = async (importResult: any /* CHECK: type of what onConfirm gives */) => {
        try {
            await uploadFloorPlanMutation.mutateAsync({
                organizationId: organizationId!,
                studioId: studioId!,
                // CHECK: pass the file and the extracted payload the way your hook expects
                ...importResult,
            });
            toast({ title: "Success", description: "Floor plan uploaded successfully" });
            await refetch(); // studio.floorPlan is now set, so the viewer shows
        } catch (error: any) {
            toast({
                title: "Error",
                description:
                    error?.response?.data?.message ||
                    error?.message ||
                    "Failed to upload the floor plan",
                variant: "destructive",
            });
        }
    };


    const handleSave = async (rooms: StudioRoomPayload[]): Promise<Studio | null> => {
        try {
            const saved = await updateStudioMutation.mutateAsync({
                organizationId: organizationId!,
                studioId: studioId!,
                payload: { rooms, version: versionRef.current ?? studio?.version },
            });
            versionRef.current = saved.version;
            toast({ title: "Saved", description: "Studio saved successfully" });
            return saved as Studio;
        } catch (error: any) {
            const conflict = error?.response?.status === 409;
            toast({
                title: conflict ? "Changed somewhere else" : "Error",
                description: conflict
                    ? "Someone else saved this studio. Reload the page to get their changes before saving."
                    : error?.response?.data?.message || error?.message || "Failed to save the studio",
                variant: "destructive",
            });
            return null;
        }
    };

    if (isLoading) {
        return (
            <div className="flex h-full items-center justify-center text-gray-500">
                <i className="fas fa-spinner fa-spin mr-2"></i>
                Loading studio...
            </div>
        );
    }

    if (isError || !studio) {
        return (
            <div className="flex h-full items-center justify-center text-gray-500">
                Studio not found
            </div>
        );
    }

    // floorPlan is null until the file has been uploaded
    if (!studio.floorPlan) {
        return (
            <FloorPlanImport
                onClose={goBackToList}
                onConfirm={handleImportConfirmed}
            />
        );
    }

    return (
        <StudioViewer
            initialRooms={editRooms}
            onBack={goBackToList}
            backLabel="Back to studios"
            onSave={handleSave}
        />
    );
};

export default StudioExtractPage;