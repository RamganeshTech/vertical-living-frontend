import type { OpeningType, RoomKind, StudioStatus } from "../types/studio.types";

const indianRupeeFormatter = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
const dateFormatter = new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", year: "numeric" });

/** ₹12,64,434 style, rounded to the rupee. */
export const formatIndianRupees = (amount: number): string => indianRupeeFormatter.format(Number.isFinite(amount) ? amount : 0);

export const formatShortDate = (isoDate: string): string => {
  const parsedDate = new Date(isoDate);
  return Number.isNaN(parsedDate.getTime()) ? "" : dateFormatter.format(parsedDate);
};

export const STUDIO_STATUS_LABELS: Record<StudioStatus, string> = {
  draft: "Draft",
  inReview: "In review",
  sentToClient: "Sent to client",
  approved: "Approved",
  archived: "Archived",
};

export const ROOM_KIND_LABELS: Record<RoomKind, string> = {
  kitchen: "Kitchen",
  bedroom: "Bedroom",
  kidsRoom: "Kids' room",
  living: "Living room",
  dining: "Dining",
  foyer: "Foyer",
  study: "Study",
  pooja: "Pooja room",
  utility: "Utility",
  bathroom: "Bathroom",
  balcony: "Balcony",
    lift: "Lift",

  other: "Other room",
};

export const OPENING_TYPE_LABELS: Record<OpeningType, string> = {
  door: "Door",
  window: "Window",
  slidingDoor: "Sliding door",
  ventilator: "Ventilator",
  openArch: "Open arch",
};
