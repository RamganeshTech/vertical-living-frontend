// import { useRef, useState } from "react";
// import type { PointerEvent as ReactPointerEvent } from "react";
// import { openingSpecificationFor } from "../../planReader/openingReader";
// import type { PixelBox, PlanPoint } from "../../planReader/planReader.types";
// import type { FloorPlanReader } from "../../hooks/useFloorPlanReader";

// /** Colours from the spec: detected rooms blue, drawn rooms orange, doors orange squares, windows blue squares. */
// const DETECTED_ROOM_COLOUR = "#2563EB";
// const DRAWN_ROOM_COLOUR = "#F97316";
// const EXCLUDED_ROOM_COLOUR = "#94A3B8";
// const DOOR_COLOUR = "#F97316";
// const WINDOW_COLOUR = "#2563EB";

// interface FloorPlanCanvasProps {
//   reader: FloorPlanReader;
//   zoomPercentage: number;
//   onRoomPicked: (reviewKey: number) => void;
// }

// type DragState =
//   | { mode: "drawing"; startPoint: PlanPoint; currentPoint: PlanPoint }
//   | { mode: "moving"; reviewKey: number; startPoint: PlanPoint; startBox: PixelBox };

// const boxFromPoints = (firstPoint: PlanPoint, secondPoint: PlanPoint): PixelBox => ({
//   left: Math.min(firstPoint.x, secondPoint.x),
//   top: Math.min(firstPoint.y, secondPoint.y),
//   right: Math.max(firstPoint.x, secondPoint.x),
//   bottom: Math.max(firstPoint.y, secondPoint.y),
// });

// /** The rendered PDF page with an SVG layer on top for room boxes, opening tags and drawing. */
// export const FloorPlanCanvas = ({ reader, zoomPercentage, onRoomPicked }: FloorPlanCanvasProps) => {
//   const overlayReference = useRef<SVGSVGElement | null>(null);
//   const [dragState, setDragState] = useState<DragState | null>(null);
//   const { renderedPage, rooms, openingTags, openingSchedule, isDrawingMode, selectedReviewKey } = reader;
//   const markerScale = renderedPage ? Math.max(renderedPage.widthInPixels, renderedPage.heightInPixels) / 1000 : 1;

//   const pointOnPage = (pointerEvent: ReactPointerEvent<SVGSVGElement>): PlanPoint => {
//     const overlay = overlayReference.current;
//     if (!overlay || !renderedPage) return { x: 0, y: 0 };
//     const bounds = overlay.getBoundingClientRect();
//     return {
//       x: ((pointerEvent.clientX - bounds.left) / bounds.width) * renderedPage.widthInPixels,
//       y: ((pointerEvent.clientY - bounds.top) / bounds.height) * renderedPage.heightInPixels,
//     };
//   };

//   const handlePointerDown = (pointerEvent: ReactPointerEvent<SVGSVGElement>) => {
//     if (!renderedPage) return;
//     const startPoint = pointOnPage(pointerEvent);
//     if (isDrawingMode) {
//       setDragState({ mode: "drawing", startPoint, currentPoint: startPoint });
//     } else {
//       const roomElement = (pointerEvent.target as Element).closest("[data-review-key]");
//       if (!roomElement) return;
//       const reviewKey = Number(roomElement.getAttribute("data-review-key"));
//       const room = rooms.find((candidate) => candidate.reviewKey === reviewKey);
//       const box = room ? reader.boxForRoom(room) : null;
//       onRoomPicked(reviewKey);
//       if (!box) return;
//       setDragState({ mode: "moving", reviewKey, startPoint, startBox: box });
//     }
//     pointerEvent.currentTarget.setPointerCapture(pointerEvent.pointerId);
//     pointerEvent.preventDefault();
//   };

//   const handlePointerMove = (pointerEvent: ReactPointerEvent<SVGSVGElement>) => {
//     if (!dragState) return;
//     const currentPoint = pointOnPage(pointerEvent);
//     if (dragState.mode === "drawing") {
//       setDragState({ ...dragState, currentPoint });
//       return;
//     }
//     const offsetX = currentPoint.x - dragState.startPoint.x;
//     const offsetY = currentPoint.y - dragState.startPoint.y;
//     const { startBox } = dragState;
//     reader.moveRoomBox(dragState.reviewKey, {
//       left: startBox.left + offsetX,
//       top: startBox.top + offsetY,
//       right: startBox.right + offsetX,
//       bottom: startBox.bottom + offsetY,
//     });
//   };

//   const finishDrag = (pointerEvent: ReactPointerEvent<SVGSVGElement>) => {
//     if (dragState?.mode === "drawing") reader.addDrawnRoom(boxFromPoints(dragState.startPoint, pointOnPage(pointerEvent)));
//     setDragState(null);
//   };

//   const draftBox = dragState?.mode === "drawing" ? boxFromPoints(dragState.startPoint, dragState.currentPoint) : null;

//   return (
//     <div className="relative" style={{ width: `${zoomPercentage}%` }}>
//       <canvas ref={reader.canvasReference} className={`block h-auto w-full bg-white ${renderedPage ? "" : "hidden"}`} aria-label="Floor plan page" />
//       {renderedPage && (
//         <svg
//           ref={overlayReference}
//           viewBox={`0 0 ${renderedPage.widthInPixels} ${renderedPage.heightInPixels}`}
//           className={`absolute inset-0 h-full w-full touch-none select-none ${isDrawingMode ? "cursor-crosshair" : ""}`}
//           onPointerDown={handlePointerDown}
//           onPointerMove={handlePointerMove}
//           onPointerUp={finishDrag}
//           onPointerCancel={() => setDragState(null)}
//           role="presentation"
//         >
//           {rooms.map((room, roomIndex) => {
//             const box = reader.boxForRoom(room);
//             const isSelected = room.reviewKey === selectedReviewKey;
//             const colour = !room.isSelected ? EXCLUDED_ROOM_COLOUR : room.source === "drawnByUser" ? DRAWN_ROOM_COLOUR : DETECTED_ROOM_COLOUR;
//             if (!box) {
//               return room.labelPosition ? (
//                 <circle key={room.reviewKey} cx={room.labelPosition.x} cy={room.labelPosition.y} r={9 * markerScale} fill={EXCLUDED_ROOM_COLOUR} fillOpacity={0.6} />
//               ) : null;
//             }
//             const badgeRadius = 11 * markerScale;
//             return (
//               <g key={room.reviewKey} data-review-key={room.reviewKey} className={isDrawingMode ? "" : "cursor-move"}>
//                 <rect
//                   x={box.left}
//                   y={box.top}
//                   width={box.right - box.left}
//                   height={box.bottom - box.top}
//                   fill={colour}
//                   fillOpacity={isSelected ? 0.2 : 0.08}
//                   stroke={colour}
//                   strokeWidth={(isSelected ? 5 : 3) * markerScale}
//                   strokeDasharray={room.isSelected ? undefined : `${8 * markerScale} ${6 * markerScale}`}
//                 />
//                 <circle cx={box.left + badgeRadius + 3 * markerScale} cy={box.top + badgeRadius + 3 * markerScale} r={badgeRadius} fill={colour} />
//                 <text
//                   x={box.left + badgeRadius + 3 * markerScale}
//                   y={box.top + badgeRadius + 7 * markerScale}
//                   fontSize={12 * markerScale}
//                   fontWeight={700}
//                   textAnchor="middle"
//                   fill="#FFFFFF"
//                 >
//                   {roomIndex + 1}
//                 </text>
//               </g>
//             );
//           })}

//           {openingTags.map((tag, tagIndex) => {
//             const specification = openingSpecificationFor(tag.code, openingSchedule);
//             const isWindow = specification.openingType === "window" || specification.openingType === "ventilator";
//             const halfSize = 7 * markerScale;
//             return (
//               <rect
//                 key={`${tag.code}-${tagIndex}`}
//                 x={tag.centreX - halfSize}
//                 y={tag.centreY - halfSize}
//                 width={halfSize * 2}
//                 height={halfSize * 2}
//                 rx={2 * markerScale}
//                 fill={isWindow ? WINDOW_COLOUR : DOOR_COLOUR}
//                 fillOpacity={0.35}
//                 stroke={isWindow ? WINDOW_COLOUR : DOOR_COLOUR}
//                 strokeWidth={2 * markerScale}
//                 pointerEvents="none"
//               >
//                 <title>{`${tag.code} · ${specification.width} × ${specification.height} mm`}</title>
//               </rect>
//             );
//           })}

//           {draftBox && (
//             <rect
//               x={draftBox.left}
//               y={draftBox.top}
//               width={draftBox.right - draftBox.left}
//               height={draftBox.bottom - draftBox.top}
//               fill={DRAWN_ROOM_COLOUR}
//               fillOpacity={0.12}
//               stroke={DRAWN_ROOM_COLOUR}
//               strokeWidth={3 * markerScale}
//               strokeDasharray={`${8 * markerScale} ${6 * markerScale}`}
//             />
//           )}
//         </svg>
//       )}
//     </div>
//   );
// };



//  md sir version


import { useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { openingSpecificationFor } from "../../planReader/openingReader";
import type { PixelBox, PlanPoint } from "../../planReader/planReader.types";
import type { FloorPlanReader } from "../../hooks/useFloorPlanReader";

/** Colours from the spec: detected rooms blue, drawn rooms orange, doors orange squares, windows blue squares. */
const DETECTED_ROOM_COLOUR = "#2563EB";
const DRAWN_ROOM_COLOUR = "#F97316";
const EXCLUDED_ROOM_COLOUR = "#94A3B8";
const DOOR_COLOUR = "#F97316";
const WINDOW_COLOUR = "#2563EB";
////////////////////////////////CHANGES STARTED/////////////////////////////////////////
const FURNITURE_COLOUR = "#059669";
///////////////////////////////CHANGES ENDED////////////////////////////////////////////////

interface FloorPlanCanvasProps {
  reader: FloorPlanReader;
  zoomPercentage: number;
  onRoomPicked: (reviewKey: number) => void;
}

type DragState =
  | { mode: "drawing"; startPoint: PlanPoint; currentPoint: PlanPoint }
  | { mode: "moving"; reviewKey: number; startPoint: PlanPoint; startBox: PixelBox };

const boxFromPoints = (firstPoint: PlanPoint, secondPoint: PlanPoint): PixelBox => ({
  left: Math.min(firstPoint.x, secondPoint.x),
  top: Math.min(firstPoint.y, secondPoint.y),
  right: Math.max(firstPoint.x, secondPoint.x),
  bottom: Math.max(firstPoint.y, secondPoint.y),
});

/** The rendered PDF page with an SVG layer on top for room boxes, opening tags and drawing. */
export const FloorPlanCanvas = ({ reader, zoomPercentage, onRoomPicked }: FloorPlanCanvasProps) => {
  const overlayReference = useRef<SVGSVGElement | null>(null);
  const [dragState, setDragState] = useState<DragState | null>(null);
  const { renderedPage, rooms, openingTags, openingSchedule, isDrawingMode, selectedReviewKey } = reader;
  const markerScale = renderedPage ? Math.max(renderedPage.widthInPixels, renderedPage.heightInPixels) / 1000 : 1;

  const pointOnPage = (pointerEvent: ReactPointerEvent<SVGSVGElement>): PlanPoint => {
    const overlay = overlayReference.current;
    if (!overlay || !renderedPage) return { x: 0, y: 0 };
    const bounds = overlay.getBoundingClientRect();
    return {
      x: ((pointerEvent.clientX - bounds.left) / bounds.width) * renderedPage.widthInPixels,
      y: ((pointerEvent.clientY - bounds.top) / bounds.height) * renderedPage.heightInPixels,
    };
  };

  const handlePointerDown = (pointerEvent: ReactPointerEvent<SVGSVGElement>) => {
    if (!renderedPage) return;
    const startPoint = pointOnPage(pointerEvent);
    if (isDrawingMode) {
      setDragState({ mode: "drawing", startPoint, currentPoint: startPoint });
    } else {
      const roomElement = (pointerEvent.target as Element).closest("[data-review-key]");
      if (!roomElement) return;
      const reviewKey = Number(roomElement.getAttribute("data-review-key"));
      const room = rooms.find((candidate) => candidate.reviewKey === reviewKey);
      const box = room ? reader.boxForRoom(room) : null;
      onRoomPicked(reviewKey);
      if (!box) return;
      setDragState({ mode: "moving", reviewKey, startPoint, startBox: box });
    }
    pointerEvent.currentTarget.setPointerCapture(pointerEvent.pointerId);
    pointerEvent.preventDefault();
  };

  const handlePointerMove = (pointerEvent: ReactPointerEvent<SVGSVGElement>) => {
    if (!dragState) return;
    const currentPoint = pointOnPage(pointerEvent);
    if (dragState.mode === "drawing") {
      setDragState({ ...dragState, currentPoint });
      return;
    }
    const offsetX = currentPoint.x - dragState.startPoint.x;
    const offsetY = currentPoint.y - dragState.startPoint.y;
    const { startBox } = dragState;
    reader.moveRoomBox(dragState.reviewKey, {
      left: startBox.left + offsetX,
      top: startBox.top + offsetY,
      right: startBox.right + offsetX,
      bottom: startBox.bottom + offsetY,
    });
  };

  const finishDrag = (pointerEvent: ReactPointerEvent<SVGSVGElement>) => {
    if (dragState?.mode === "drawing") reader.addDrawnRoom(boxFromPoints(dragState.startPoint, pointOnPage(pointerEvent)));
    setDragState(null);
  };

  const draftBox = dragState?.mode === "drawing" ? boxFromPoints(dragState.startPoint, dragState.currentPoint) : null;

  return (
    <div className="relative" style={{ width: `${zoomPercentage}%` }}>
      <canvas ref={reader.canvasReference} className={`block h-auto w-full bg-white ${renderedPage ? "" : "hidden"}`} aria-label="Floor plan page" />
      {renderedPage && (
        <svg
          ref={overlayReference}
          viewBox={`0 0 ${renderedPage.widthInPixels} ${renderedPage.heightInPixels}`}
          className={`absolute inset-0 h-full w-full touch-none select-none ${isDrawingMode ? "cursor-crosshair" : ""}`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishDrag}
          onPointerCancel={() => setDragState(null)}
          role="presentation"
        >
          {rooms.map((room, roomIndex) => {
            const box = reader.boxForRoom(room);
            const isSelected = room.reviewKey === selectedReviewKey;
            const colour = !room.isSelected ? EXCLUDED_ROOM_COLOUR : room.source === "drawnByUser" ? DRAWN_ROOM_COLOUR : DETECTED_ROOM_COLOUR;
            if (!box) {
              return room.labelPosition ? (
                <circle key={room.reviewKey} cx={room.labelPosition.x} cy={room.labelPosition.y} r={9 * markerScale} fill={EXCLUDED_ROOM_COLOUR} fillOpacity={0.6} />
              ) : null;
            }
            const badgeRadius = 11 * markerScale;
            return (
              <g key={room.reviewKey} data-review-key={room.reviewKey} className={isDrawingMode ? "" : "cursor-move"}>
                <rect
                  x={box.left}
                  y={box.top}
                  width={box.right - box.left}
                  height={box.bottom - box.top}
                  fill={colour}
                  fillOpacity={isSelected ? 0.2 : 0.08}
                  stroke={colour}
                  strokeWidth={(isSelected ? 5 : 3) * markerScale}
                  strokeDasharray={room.isSelected ? undefined : `${8 * markerScale} ${6 * markerScale}`}
                />
                <circle cx={box.left + badgeRadius + 3 * markerScale} cy={box.top + badgeRadius + 3 * markerScale} r={badgeRadius} fill={colour} />
                <text
                  x={box.left + badgeRadius + 3 * markerScale}
                  y={box.top + badgeRadius + 7 * markerScale}
                  fontSize={12 * markerScale}
                  fontWeight={700}
                  textAnchor="middle"
                  fill="#FFFFFF"
                >
                  {roomIndex + 1}
                </text>
              </g>
            );
          })}

          {openingTags.map((tag, tagIndex) => {
            const specification = openingSpecificationFor(tag.code, openingSchedule);
            const isWindow = specification.openingType === "window" || specification.openingType === "ventilator";
            const halfSize = 7 * markerScale;
            return (
              <rect
                key={`${tag.code}-${tagIndex}`}
                x={tag.centreX - halfSize}
                y={tag.centreY - halfSize}
                width={halfSize * 2}
                height={halfSize * 2}
                rx={2 * markerScale}
                fill={isWindow ? WINDOW_COLOUR : DOOR_COLOUR}
                fillOpacity={0.35}
                stroke={isWindow ? WINDOW_COLOUR : DOOR_COLOUR}
                strokeWidth={2 * markerScale}
                pointerEvents="none"
              >
                <title>{`${tag.code} · ${specification.width} × ${specification.height} mm`}</title>
              </rect>
            );
          })}

          {/* ////////////////////////////////CHANGES STARTED///////////////////////////////////////// */}
          {reader.furniture.map((item) => {
            if (!item.position) return null;
            const halfSize = 4 * markerScale;
            return (
              <rect
                key={`furniture-${item.furnitureKey}`}
                x={item.position.x - halfSize}
                y={item.position.y - halfSize}
                width={halfSize * 2}
                height={halfSize * 2}
                transform={`rotate(45 ${item.position.x} ${item.position.y})`}
                fill={FURNITURE_COLOUR}
                fillOpacity={0.3}
                stroke={FURNITURE_COLOUR}
                strokeWidth={1.5 * markerScale}
                pointerEvents="none"
              >
                <title>{item.label}</title>
              </rect>
            );
          })}
          {/* ///////////////////////////////CHANGES ENDED//////////////////////////////////////////////// */}
          {draftBox && (
            <rect
              x={draftBox.left}
              y={draftBox.top}
              width={draftBox.right - draftBox.left}
              height={draftBox.bottom - draftBox.top}
              fill={DRAWN_ROOM_COLOUR}
              fillOpacity={0.12}
              stroke={DRAWN_ROOM_COLOUR}
              strokeWidth={3 * markerScale}
              strokeDasharray={`${8 * markerScale} ${6 * markerScale}`}
            />
          )}
        </svg>
      )}
    </div>
  );
};
