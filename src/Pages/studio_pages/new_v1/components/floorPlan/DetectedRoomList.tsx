import { useEffect, useRef } from "react";
import type { KeyboardEvent as ReactKeyboardEvent } from "react";
import { ArrowLeftRight, Trash2 } from "lucide-react";
import { formatLength, millimetresToSquareFeet } from "../../planReader/lengthParsing";
import type { DetectedRoom, DetectedRoomSource } from "../../planReader/planReader.types";
import { MINIMUM_IMPORTED_ROOM_SIDE } from "../../planReader/roomPayloadBuilder";
import type { FloorPlanReader } from "../../hooks/useFloorPlanReader";
import { ROOM_KINDS } from "../../types/studioEnums";
import type { RoomKind } from "../../types/studio.types";
import { ROOM_KIND_LABELS } from "../../utils/studioFormatters";
import { notifyStudioError } from "../../utils/studioNotifications";

const SOURCE_LABELS: Record<DetectedRoomSource, string> = {
  drawingText: "Size from drawing text",
  nameOnly: "Name only — type its size",
  estimatedFromScale: "Estimated from the drawing scale",
  drawnByUser: "Drawn by you",
  editedByUser: "Size typed by you",
};

interface RoomSizeInputProps {
  room: DetectedRoom;
  sizeField: "width" | "depth";
  reader: FloorPlanReader;
}

/** Width or depth box. Accepts 12'6", 12', 3810, 3.81m; reverts with a message when the text is not a length. */
const RoomSizeInput = ({ room, sizeField, reader }: RoomSizeInputProps) => {
  const formattedValue = formatLength(room[sizeField], reader.displayUnit);
  const commitTypedValue = (inputElement: HTMLInputElement) => {
    const typedText = inputElement.value.trim();
    if (typedText === formattedValue) return;
    if (!typedText || !reader.commitRoomSize(room.reviewKey, sizeField, typedText)) {
      notifyStudioError(new Error(`Type the ${sizeField} like 12'6" or 3810`), "Invalid size");
      inputElement.value = formattedValue;
    }
  };
  const handleKeyDown = (keyboardEvent: ReactKeyboardEvent<HTMLInputElement>) => {
    if (keyboardEvent.key === "Enter") keyboardEvent.currentTarget.blur();
  };
  const isTooSmall = room[sizeField] > 0 && room[sizeField] < MINIMUM_IMPORTED_ROOM_SIDE;
  return (
    <label className="flex min-w-0 flex-1 flex-col gap-0.5">
      <span className="text-[10px] font-semibold uppercase tracking-wide text-text-soft">{sizeField === "width" ? "Width" : "Depth"}</span>
      <input
        key={`${formattedValue}-${reader.displayUnit}`}
        defaultValue={formattedValue}
        placeholder={reader.displayUnit === "feetInches" ? `e.g. 12'6"` : "e.g. 3810"}
        onBlur={(focusEvent) => commitTypedValue(focusEvent.currentTarget)}
        onKeyDown={handleKeyDown}
        className={`w-full rounded-md border px-2 py-1.5 text-sm tabular-nums text-text-main outline-none focus:ring-2 focus:ring-action-primary ${
          isTooSmall || (!room[sizeField] && room.isSelected) ? "border-action-danger" : "border-gray-300"
        }`}
        aria-label={`${room.name} ${sizeField}`}
      />
    </label>
  );
};

interface DetectedRoomListProps {
  reader: FloorPlanReader;
}

/** One row per room found on the plan: include, name, type, width × depth, swap and remove. */
export const DetectedRoomList = ({ reader }: DetectedRoomListProps) => {
  const listReference = useRef<HTMLOListElement | null>(null);
  const { rooms, selectedReviewKey, openingsByRoom } = reader;

  useEffect(() => {
    if (selectedReviewKey === null) return;
    const selectedRow = listReference.current?.querySelector(`[data-review-key="${selectedReviewKey}"]`);
    selectedRow?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [selectedReviewKey]);

  if (rooms.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-ash-light px-3 py-6 text-center text-sm text-text-muted">
        {reader.renderedPage ? "No rooms yet. Use “Draw a room” and drag over a room on the plan." : "Rooms found on the plan will be listed here."}
      </p>
    );
  }

  return (
    <ol ref={listReference} className="flex flex-col gap-2">
      {rooms.map((room, roomIndex) => {
        const roomOpenings = openingsByRoom.get(room.reviewKey) ?? [];
        const isPicked = room.reviewKey === selectedReviewKey;
        const isUnsure = room.wallFitScore !== null && room.wallFitScore < 0.45;
        return (
          <li
            key={room.reviewKey}
            data-review-key={room.reviewKey}
            onClick={() => reader.setSelectedReviewKey(room.reviewKey)}
            className={`rounded-lg border p-2.5 transition-colors ${isPicked ? "border-action-primary bg-brand-surface-hover" : "border-ash-light bg-white"} ${room.isSelected ? "" : "opacity-60"}`}
          >
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={room.isSelected}
                onChange={(changeEvent) => reader.updateRoom(room.reviewKey, { isSelected: changeEvent.target.checked })}
                className="h-4 w-4 shrink-0 accent-action-primary"
                aria-label={`Create ${room.name}`}
              />
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${room.source === "drawnByUser" ? "bg-orange-500" : "bg-blue-600"}`}
              >
                {roomIndex + 1}
              </span>
              <input
                key={room.name}
                defaultValue={room.name}
                onBlur={(focusEvent) => {
                  const newName = focusEvent.currentTarget.value.trim();
                  if (newName && newName !== room.name) reader.updateRoom(room.reviewKey, { name: newName.slice(0, 120) });
                  else focusEvent.currentTarget.value = room.name;
                }}
                className="min-w-0 flex-1 rounded-md border border-transparent px-1.5 py-1 text-sm font-semibold text-text-strong hover:border-gray-300 focus:border-gray-300 focus:outline-none focus:ring-2 focus:ring-action-primary"
                aria-label="Room name"
              />
              <select
                value={room.roomKind}
                onChange={(changeEvent) => reader.updateRoom(room.reviewKey, { roomKind: changeEvent.target.value as RoomKind })}
                className="w-32 shrink-0 rounded-md border border-gray-300 bg-white px-1.5 py-1 text-xs text-text-main"
                aria-label={`${room.name} type`}
              >
                {ROOM_KINDS.map((roomKind) => (
                  <option key={roomKind} value={roomKind}>{ROOM_KIND_LABELS[roomKind]}</option>
                ))}
              </select>
            </div>
            <div className="mt-2 flex items-end gap-2 pl-6">
              <RoomSizeInput room={room} sizeField="width" reader={reader} />
              <span className="pb-2 text-sm font-bold text-text-soft" aria-hidden="true">×</span>
              <RoomSizeInput room={room} sizeField="depth" reader={reader} />
              <button
                type="button"
                onClick={(clickEvent) => {
                  clickEvent.stopPropagation();
                  reader.swapRoomSize(room.reviewKey);
                }}
                className="mb-0.5 rounded-md p-2 text-text-muted hover:bg-ash-lighter hover:text-text-strong"
                title="Swap width and depth"
                aria-label={`Swap width and depth of ${room.name}`}
              >
                <ArrowLeftRight size={16} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={(clickEvent) => {
                  clickEvent.stopPropagation();
                  reader.removeRoom(room.reviewKey);
                }}
                className="mb-0.5 rounded-md p-2 text-text-muted hover:bg-action-danger/10 hover:text-action-danger"
                title="Remove room"
                aria-label={`Remove ${room.name}`}
              >
                <Trash2 size={16} aria-hidden="true" />
              </button>
            </div>
            <p className="mt-1.5 pl-6 text-[11px] leading-snug text-text-muted">
              {SOURCE_LABELS[room.source]}
              {room.width > 0 && room.depth > 0 ? ` · ${millimetresToSquareFeet(room.width, room.depth)} sqft` : ""}
              {isUnsure ? <span className="font-semibold text-action-warning"> · position unsure</span> : null}
              {roomOpenings.length > 0 ? ` · ${roomOpenings.length} opening${roomOpenings.length > 1 ? "s" : ""}: ${roomOpenings.map((opening) => opening.code).join(", ")}` : ""}
            </p>
          </li>
        );
      })}
    </ol>
  );
};
