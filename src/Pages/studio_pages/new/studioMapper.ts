// // new/studioMapper.ts
// import type { Accessory, EditRoom, Item, Opening, RoomWall, WallLayer } from "./studioCatalog";

// /* ---------- saved shape, as the API returns it (Mongoose toJSON) ---------- */
// type SavedId = { _id?: unknown; id?: string };
// type Saved<T> = T & SavedId;

// export interface SavedStudio extends SavedId {
//     name: string;
//     rooms: SavedRoom[];
// }
// export interface SavedRoom extends SavedId {
//     name: string; kind: string; width: number; depth: number; height: number;
//     floorX: number; floorZ: number;
//     walls: Saved<SavedWall>[];
//     openings: Saved<Opening>[];
//     items: Saved<SavedItem>[];
//     carcass: string; finish: string; furnitureColor: string;
//     countertop: string; floorFinish: string; floorColor: string;
// }
// export interface SavedWall extends SavedId {
//     label: "A" | "B" | "C" | "D";
//     layers: Saved<WallLayer>[];
// }
// export interface SavedItem extends Omit<Item, "id" | "accessories"> {
//     accessories: Saved<Accessory>[];
// }

// const WALL_LABELS = ["A", "B", "C", "D"] as const;

// /* the id the frontend uses: `id` from the JSON if present, else `_id` */
// const idOf = (x: SavedId) => String(x.id ?? x._id);

// /* copies a saved sub-document, dropping `_id` and giving it `id` */
// function withId<T extends SavedId>(x: T): Omit<T, "_id" | "id"> & { id: string } {
//     const { _id, ...rest } = x;
//     return { ...rest, id: idOf(x) } as Omit<T, "_id" | "id"> & { id: string };
// }

// /* ---------- pieces ---------- */
// function wallsOf(room: SavedRoom): RoomWall[] {
//     // always A, B, C and D, so the viewer can rely on all four
//     return WALL_LABELS.map((label) => {
//         const saved = room.walls.find((w) => w.label === label);
//         return {
//             id: saved ? idOf(saved) : `new-wall-${label}`,
//             label,
//             layers: (saved?.layers ?? []).map((layer) => withId(layer)),
//         };
//     });
// }

// function itemOf(item: Saved<SavedItem>): Item {
//     return {
//         ...withId(item),
//         accessories: (item.accessories ?? []).map((a) => withId(a)),
//     } as unknown as Item;
// }

// /* ---------- room ---------- */
// function roomOf(room: SavedRoom): EditRoom {
//     return {
//         id: idOf(room),
//         name: room.name,
//         kind: room.kind,
//         width: room.width,
//         depth: room.depth,
//         height: room.height,
//         floorX: room.floorX,
//         floorZ: room.floorZ,
//         walls: wallsOf(room),
//         openings: room.openings.map((o) => withId(o)) as unknown as Opening[],
//         items: room.items.map(itemOf),
//         carcass: room.carcass,
//         finish: room.finish,
//         furnitureColor: room.furnitureColor,
//         countertop: room.countertop,
//         floorFinish: room.floorFinish,
//         floorColor: room.floorColor,
//     } as EditRoom;
// }

// /* ---------- entry point ---------- */
// export function studioToEditRooms(studio: SavedStudio): EditRoom[] {
//     return (studio.rooms ?? []).map(roomOf);
// }

// new/studioMapper.ts
import type { Studio, StudioRoom, SavedWall, SavedItem } from "../StudioTypes";
import type { EditRoom, Item, Opening, RoomWall, WallLayer } from "./studioCatalog";

const WALL_LABELS = ["A", "B", "C", "D"] as const;

/* copies a saved sub-document, renaming `_id` to `id` (the viewer selects things by `id`) */
const withId = <T extends { _id: string }>(saved: T) => {
    const { _id, ...rest } = saved;
    return { ...rest, id: _id };
};

/* always A, B, C and D, so the viewer can rely on all four walls */
function wallsOf(room: StudioRoom): RoomWall[] {
    return WALL_LABELS.map((label) => {
        const saved: SavedWall | undefined = room.walls.find((w) => w.label === label);
        return {
            id: saved?._id ?? `new-wall-${label}`,
            label,
            layers: (saved?.layers ?? []).map((layer): WallLayer => withId(layer)),
        };
    });
}

function itemOf(saved: SavedItem): Item {
    return {
        ...withId(saved),
        accessories: saved.accessories.map((accessory) => withId(accessory)),
    };
}

function roomOf(room: StudioRoom): EditRoom {
    return {
        id: room._id,
        name: room.name,
        kind: room.kind,
        width: room.width,
        depth: room.depth,
        height: room.height,
        floorX: room.floorX,
        floorZ: room.floorZ,
        walls: wallsOf(room),
        openings: room.openings.map((opening): Opening => withId(opening)),
        items: room.items.map(itemOf),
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
}

export function studioToEditRooms(studio: Studio): EditRoom[] {
    return studio.rooms.map(roomOf);
}