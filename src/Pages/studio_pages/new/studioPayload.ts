// new/studioPayload.ts
import type {  StudioRoomPayload , UploadfloorAndExtractStudioPayload } from "../../../apiList/studios_api/studiosApi";
import type { ImportResult } from "./FloorPlanImport";
import type { EditRoom } from "./studioCatalog";
// import type { CreateStudioPayload } from "../../../apiList/studios_api/studiosApi"; // adjust to where the hook file is

const clampToUnit = (value: number) => Math.min(1, Math.max(0, value));

export function buildCreatePayload(imported: ImportResult, scene: EditRoom[]): UploadfloorAndExtractStudioPayload {
    const scale = imported.mmPerPixel > 0 ? imported.mmPerPixel : undefined;

    const rooms = scene.map((room, index): StudioRoomPayload  => {
        const detected = imported.rooms[index];
        const box = detected.boundingBox;

        return {
            name: room.name,
            kind: room.kind,
            zone: "room",
            include: true,
            width: room.width,
            depth: room.depth,
            height: room.height,
            floorX: room.floorX,
            floorZ: room.floorZ,
            planBox: box
                ? { page: 1, x: box[0], y: box[1], width: box[2] - box[0], height: box[3] - box[1], scale }
                : undefined,
            source: detected.origin === "drawn" ? "manual" : detected.sizeSource === "typed" ? "edited" : "extracted",
            estimated: detected.sizeSource === "est" || detected.sizeSource === "name",
            confidence: detected.fitScore === undefined ? undefined : clampToUnit(detected.fitScore),
            walls: room.walls,
            openings: room.openings.map((opening, openingIndex) => ({
                ...opening,
                source: "extracted",
                estimated: !detected.openings[openingIndex]?.snapped,
            })),
            items: room.items,
            carcass: room.carcass,
            finish: room.finish,
            furnitureColor: room.furnitureColor,
            furnitureMaterial: room.furnitureMaterial,
            countertop: room.countertop,
            countertopMaterial: room.countertopMaterial,
            floorFinish: room.floorFinish,
            floorColor: room.floorColor,
            floorMaterial: room.floorMaterial,
        };
    });

    return {
        mmPerPixel: scale,
        importOptions: { addOpenings: imported.addOpenings, addFurniture: imported.addFurniture },
        rooms,
    };
}