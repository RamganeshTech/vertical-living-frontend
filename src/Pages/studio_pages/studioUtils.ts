// studioUtils.ts

// 1. Matches ROOM_TYPES from your backend Mongoose schema
export const ROOM_TYPES = [
  "living",
  "dining",
  "living_dining",
  "bedroom",
  "master_bedroom",
  "kids_bedroom",
  "guest_bedroom",
  "kitchen",
  "toilet",
  "balcony",
  "utility",
  "pooja",
  "study",
  "dress",
  "store_room",
  "passage",
  "staircase",
  "lift",
  "lobby",
  "corridor",
  "shaft",
  "other",
] as const;

export type RoomType = (typeof ROOM_TYPES)[number];

// 2. Matches ROOM_ZONES from your backend Mongoose schema
export const ROOM_ZONES = ["room", "non_room"] as const;
export type RoomZone = (typeof ROOM_ZONES)[number];

// 3. Fallback function: maps unrecognized values to "other"
export const sanitizeRoomType = (type?: string): RoomType => {
  if (!type) return "other";
  
  const normalized = type.toLowerCase().trim().replace(/[\s-]+/g, "_");
  
  if ((ROOM_TYPES as readonly string[]).includes(normalized)) {
    return normalized as RoomType;
  }
  
  return "other";
};