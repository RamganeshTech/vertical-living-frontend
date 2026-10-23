// import { useState } from "react";
// import FloorPlanUploader from "./FloorPlanStudioView";
// import StudioReview from "./StudioReview";
// import type { ExtractFloorPlanResult } from "./StudioTypes";
// import { useParams } from "react-router-dom";


// export default function StudioExtractPage() {
//     const {organizationId} = useParams()
//     const [result, setResult] = useState<ExtractFloorPlanResult | null>(null);

//     return result ? (
//         <StudioReview result={result} onReset={() => setResult(null)} />
//     ) : (
//         <FloorPlanUploader organizationId={organizationId} onExtracted={setResult} />
//     );
// }


//  SECOND VERSION


// import { useMemo, useState } from "react";
// import { useNavigate, useParams } from "react-router-dom";
// import FloorPlanUploader from "./FloorPlanStudioView";
// import StudioReview from "./StudioReview";
// import type { ExtractFloorPlanResult } from "./StudioTypes";
// import { useGetStudioById } from "../../apiList/studios_api/studiosApi";
// import FloorPlanImport from "./new/FloorPlanImport";

// export default function StudioExtractPage() {
//     const { id, organizationId } = useParams();
//     const navigate = useNavigate();
//     const isSingle = !!id; // single/:id has an id, create does not

//     // create mode: result comes from the uploader
//     const [result, setResult] = useState<ExtractFloorPlanResult | null>(null);




//     // single mode: result is built from the saved studio
//     const { data: savedStudio, isLoading, isError } = useGetStudioById({ organizationId, studioId: id }); // must be disabled when id is undefined

//     const savedResult = useMemo<ExtractFloorPlanResult | null>(() => {
//         if (!savedStudio) return null;
//         const rooms = savedStudio.rooms.filter((r) => r.zone === "room");
//         return {
//             studio: savedStudio,
//             summary: {
//                 rooms: rooms.length,
//                 nonRoomAreas: savedStudio.rooms.length - rooms.length,
//                 openings: rooms.reduce((n, r) => n + r.openings.length, 0),
//                 objects: rooms.reduce((n, r) => n + r.objects.length, 0),
//                 warnings: savedStudio.extraction?.warnings?.length ?? 0,
//             },
//         };
//     }, [savedStudio]);

//     if (isSingle) {
//         if (isLoading) return <div className="p-6 text-sm text-gray-500">Loading studio...</div>;
//         if (isError || !savedResult) return <div className="p-6 text-sm text-red-600">Studio not found</div>;
//         return <StudioReview result={savedResult} onReset={() => navigate("../create")} />;
//     }


//     // if (true) {
//     //     return <FloorPlanImport onClose={() => { }} onConfirm={(rooms) => console.log(rooms)} />
//     // }

//     return result ? (
//         <StudioReview result={result} onReset={() => setResult(null)} />
//     ) : (
//         <FloorPlanUploader organizationId={organizationId} onExtracted={setResult} />
//     );
// }


//  THIRD VERSION

// import { useMemo, useState } from "react";
// import { useNavigate, useParams } from "react-router-dom";
// import StudioReview from "./StudioReview";
// import type { ExtractFloorPlanResult } from "./StudioTypes";
// import { useGetStudioById } from "../../apiList/studios_api/studiosApi";
// import FloorPlanImport, { type ImportResult } from "./new/FloorPlanImport";
// import StudioViewer from "./new/StudioViewer";

// export default function StudioExtractPage() {
//     const { id, organizationId } = useParams();
//     const navigate = useNavigate();
//     const isSingle = !!id; // single/:id has an id, create does not

//     // create mode: what the import screen hands back after "Create rooms"
//     const [imported, setImported] = useState<ImportResult | null>(null);

//     // single mode: a saved studio loaded by id
//     const { data: savedStudio, isLoading, isError } = useGetStudioById({ organizationId, studioId: id });

//     const savedResult = useMemo<ExtractFloorPlanResult | null>(() => {
//         if (!savedStudio) return null;
//         const rooms = savedStudio.rooms.filter((r) => r.zone === "room");
//         return {
//             studio: savedStudio,
//             summary: {
//                 rooms: rooms.length,
//                 nonRoomAreas: savedStudio.rooms.length - rooms.length,
//                 openings: rooms.reduce((n, r) => n + r.openings.length, 0),
//                 objects: rooms.reduce((n, r) => n + r.objects.length, 0),
//                 warnings: savedStudio.extraction?.warnings?.length ?? 0,
//             },
//         };
//     }, [savedStudio]);

//     if (isSingle) {
//         if (isLoading) return <div className="p-6 text-sm text-gray-500">Loading studio...</div>;
//         if (isError || !savedResult) return <div className="p-6 text-sm text-red-600">Studio not found</div>;
//         return <StudioReview result={savedResult} onReset={() => navigate("../create")} />;
//     }

//     // create mode: import screen first, then the full-screen 3D viewer.
//     // The import screen stays mounted (just hidden) so "Back to import" keeps the uploaded plan.
//     return (
//         <>
//             <div style={{ display: imported ? "none" : undefined }}>
//                 <FloorPlanImport
//                     onClose={() => {
//                         if (!imported) navigate(-1); // Esc also fires this, so ignore it while the viewer is open
//                     }}
//                     onConfirm={setImported}
//                 />
//             </div>
//             {imported && <StudioViewer data={imported} onBack={() => setImported(null)} />}
//         </>
//     );
// }


import { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useGetStudioById } from "../../apiList/studios_api/studiosApi";
import FloorPlanImport, { type ImportResult } from "./new/FloorPlanImport";
import StudioViewer from "./new/StudioViewer";
import { buildScene } from "./new/studioScene";
import { studioToEditRooms } from "./new/studioMapper";
// import { studioToEditRooms } from "./new/studioMapper"; // new file, see section 3

export default function StudioExtractPage() {
    const { id, organizationId } = useParams();
    const navigate = useNavigate();
    const isSingle = !!id;

    const [imported, setImported] = useState<ImportResult | null>(null);

    // only fetches when there is an id
    const { data: savedStudio, isLoading, isError } = useGetStudioById({ organizationId, studioId: id });

    const savedRooms = useMemo(() => (savedStudio ? studioToEditRooms(savedStudio) : null), [savedStudio]);
    const importedRooms = useMemo(() => (imported ? buildScene(imported) : null), [imported]);

    // view / edit mode: straight to the viewer, no import screen
    if (isSingle) {
        if (isLoading) return <div className="p-6 text-sm text-gray-500">Loading studio...</div>;
        if (isError || !savedRooms) return <div className="p-6 text-sm text-red-600">Studio not found</div>;
        return <StudioViewer initialRooms={savedRooms} backLabel="Back" onBack={() => navigate(-1)} />;
    }

    // create mode: import screen first, then the viewer
    return (
        <>
            <div style={{ display: importedRooms ? "none" : undefined }}>
                <FloorPlanImport
                    onClose={() => { if (!imported) navigate(-1); }}
                    onConfirm={setImported}
                />
            </div>
            {importedRooms && imported && (
                <StudioViewer
                    initialRooms={importedRooms}
                    furnitureWasOff={!imported.addFurniture}
                    backLabel="Back to import"
                    onBack={() => setImported(null)}
                />
            )}
        </>
    );
}