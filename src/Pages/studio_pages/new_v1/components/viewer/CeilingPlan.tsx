import { useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { ELECTRICAL_CATALOG } from "../../catalog/electricalCatalog";
import { colourOfTemperature, LIGHT_CATALOG } from "../../catalog/lightingCatalog";
import type { EditorElectricalPoint, EditorLight, EditorRoom } from "../../editor/editorModel";
import { boxOfShape } from "../../editor/furnitureLayout";
import { pointOnWallInRoom } from "../../editor/lightingModel";
import type { ObjectPlacement, WallLabel } from "../../types/studio.types";

interface CeilingPlanProps {
  room: EditorRoom;
  selectedKey: string | null;
  showsLights: boolean;
  showsPoints: boolean;
  onSelectLight: (clientKey: string) => void;
  onSelectPoint: (clientKey: string) => void;
  onMoveLight: (clientKey: string, placement: ObjectPlacement) => void;
  onMovePoint: (clientKey: string, positionAlongWall: number) => void;
}

interface DragTarget {
  kind: "light" | "point";
  clientKey: string;
  pointerId: number;
  x: number;
  z: number;
}

const PADDING = 260;
const SELECTED_COLOUR = "#059669";

/** Projects a plan point onto a wall: the distance along it, from its start. */
const alongWall = (wallLabel: WallLabel, x: number, z: number): number => (wallLabel === "A" || wallLabel === "C" ? x : z);

/**
 * Reflected ceiling plan (drawn the same way round as the floor plan), with the floor's furniture faint underneath. Lights and electrical
 * points can be picked and dragged; a drag snaps to 50 mm and is saved when the pointer is let go.
 */
export const CeilingPlan = ({ room, selectedKey, showsLights, showsPoints, onSelectLight, onSelectPoint, onMoveLight, onMovePoint }: CeilingPlanProps) => {
  const svgReference = useRef<SVGSVGElement | null>(null);
  const [drag, setDrag] = useState<DragTarget | null>(null);
  const { width, depth } = room;
  const minimumSide = Math.min(width, depth);
  const symbolScale = Math.max(1, minimumSide / 3000);

  const toPlan = (clientX: number, clientY: number): { x: number; z: number } => {
    const svg = svgReference.current;
    const matrix = svg?.getScreenCTM();
    if (!svg || !matrix) return { x: 0, z: 0 };
    const point = new DOMPoint(clientX, clientY).matrixTransform(matrix.inverse());
    return { x: point.x, z: point.y };
  };

  const startDrag = (pointerEvent: ReactPointerEvent<SVGGElement>, kind: DragTarget["kind"], clientKey: string) => {
    pointerEvent.stopPropagation();
    if (kind === "light") onSelectLight(clientKey);
    else onSelectPoint(clientKey);
    pointerEvent.currentTarget.setPointerCapture(pointerEvent.pointerId);
    const planPoint = toPlan(pointerEvent.clientX, pointerEvent.clientY);
    setDrag({ kind, clientKey, pointerId: pointerEvent.pointerId, ...planPoint });
  };

  const moveDrag = (pointerEvent: ReactPointerEvent<SVGGElement>) => {
    if (!drag || drag.pointerId !== pointerEvent.pointerId) return;
    const planPoint = toPlan(pointerEvent.clientX, pointerEvent.clientY);
    setDrag({ ...drag, x: Math.round(planPoint.x / 50) * 50, z: Math.round(planPoint.z / 50) * 50 });
  };

  const endDrag = (pointerEvent: ReactPointerEvent<SVGGElement>, light: EditorLight | null, point: EditorElectricalPoint | null) => {
    if (!drag || drag.pointerId !== pointerEvent.pointerId) return;
    if (pointerEvent.currentTarget.hasPointerCapture(pointerEvent.pointerId)) pointerEvent.currentTarget.releasePointerCapture(pointerEvent.pointerId);
    if (light) {
      const original = displayedLightPoint(light, null);
      if (Math.hypot(original.x - drag.x, original.z - drag.z) >= 25) {
        if (light.placement.placementType === "wall" && light.placement.wallLabel) onMoveLight(light.clientKey, { ...light.placement, positionAlongWall: alongWall(light.placement.wallLabel, drag.x, drag.z) });
        else onMoveLight(light.clientKey, { ...light.placement, positionX: drag.x, positionZ: drag.z });
      }
    }
    if (point) {
      const along = alongWall(point.wallLabel, drag.x, drag.z);
      if (Math.abs(along - point.positionAlongWall) >= 25) onMovePoint(point.clientKey, along);
    }
    setDrag(null);
  };

  /** Where a light shows on the plan (following the pointer while it is dragged; wall items stay on their wall). */
  const displayedLightPoint = (light: EditorLight, activeDrag: DragTarget | null): { x: number; z: number } => {
    const isDragged = activeDrag?.kind === "light" && activeDrag.clientKey === light.clientKey;
    if (light.placement.placementType === "wall" && light.placement.wallLabel) {
      const along = isDragged && activeDrag ? alongWall(light.placement.wallLabel, activeDrag.x, activeDrag.z) : light.placement.positionAlongWall;
      return pointOnWallInRoom(room, light.placement.wallLabel, Math.max(0, Math.min(along, light.placement.wallLabel === "A" || light.placement.wallLabel === "C" ? width : depth)));
    }
    if (isDragged && activeDrag) return { x: Math.max(150, Math.min(width - 150, activeDrag.x)), z: Math.max(150, Math.min(depth - 150, activeDrag.z)) };
    return { x: light.placement.positionX, z: light.placement.positionZ };
  };

  const lightSymbol = (light: EditorLight) => {
    const { x, z } = displayedLightPoint(light, drag);
    const isSelected = light.clientKey === selectedKey;
    const entry = LIGHT_CATALOG[light.lightType];
    const glow = light.isSwitchedOn ? colourOfTemperature(light.colourTemperature) : "#FFFFFF";
    const stroke = isSelected ? SELECTED_COLOUR : "#8A6D1F";
    const strokeWidth = (isSelected ? 40 : 18) * symbolScale;
    const radius = 70 * symbolScale;
    let shape;
    switch (light.lightType) {
      case "ceilingFanWithLight":
        shape = (
          <>
            <circle cx={x} cy={z} r={600} fill="none" stroke={stroke} strokeWidth={strokeWidth} strokeDasharray={`${60 * symbolScale} ${50 * symbolScale}`} />
            <circle cx={x} cy={z} r={radius * 1.3} fill={glow} stroke={stroke} strokeWidth={strokeWidth} />
          </>
        );
        break;
      case "chandelier":
        shape = (
          <>
            <circle cx={x} cy={z} r={entry.fittingSize / 2} fill="none" stroke={stroke} strokeWidth={strokeWidth} />
            {[0, 1, 2, 3, 4, 5].map((arm) => (
              <circle key={arm} cx={x + Math.cos((arm * Math.PI) / 3) * (entry.fittingSize / 2 - 60)} cy={z + Math.sin((arm * Math.PI) / 3) * (entry.fittingSize / 2 - 60)} r={radius * 0.6} fill={glow} stroke={stroke} strokeWidth={strokeWidth * 0.7} />
            ))}
          </>
        );
        break;
      case "trackLight":
      case "coveLedStrip": {
        const length = Math.max(300, light.lengthInRunningFeet * 304.8);
        const isAlongX = light.placement.placementType !== "wall" || light.placement.wallLabel === "A" || light.placement.wallLabel === "C";
        shape = isAlongX ? (
          <rect x={x - length / 2} y={z - radius * 0.6} width={length} height={radius * 1.2} rx={radius * 0.3} fill={glow} stroke={stroke} strokeWidth={strokeWidth} />
        ) : (
          <rect x={x - radius * 0.6} y={z - length / 2} width={radius * 1.2} height={length} rx={radius * 0.3} fill={glow} stroke={stroke} strokeWidth={strokeWidth} />
        );
        break;
      }
      case "pendant":
        shape = (
          <>
            <circle cx={x} cy={z} r={entry.fittingSize / 2} fill={glow} stroke={stroke} strokeWidth={strokeWidth} />
            <path d={`M${x - entry.fittingSize / 2} ${z}H${x + entry.fittingSize / 2}M${x} ${z - entry.fittingSize / 2}V${z + entry.fittingSize / 2}`} stroke={stroke} strokeWidth={strokeWidth * 0.7} />
          </>
        );
        break;
      case "wallLight":
        shape = <path d={`M${x - radius * 1.4} ${z} a${radius * 1.4} ${radius * 1.4} 0 1 0 ${radius * 2.8} 0z`} fill={glow} stroke={stroke} strokeWidth={strokeWidth} transform={`rotate(${light.placement.wallLabel === "A" ? 0 : light.placement.wallLabel === "C" ? 180 : light.placement.wallLabel === "B" ? -90 : 90} ${x} ${z})`} />;
        break;
      case "floorLamp":
      case "tableLamp":
        shape = (
          <>
            <circle cx={x} cy={z} r={entry.fittingSize / 2} fill={glow} stroke={stroke} strokeWidth={strokeWidth} />
            <circle cx={x} cy={z} r={radius * 0.5} fill={stroke} />
          </>
        );
        break;
      case "ledPanel":
        shape = <circle cx={x} cy={z} r={Math.max(entry.fittingSize / 2, radius)} fill={glow} stroke={stroke} strokeWidth={strokeWidth} />;
        break;
      default:
        shape = (
          <>
            <circle cx={x} cy={z} r={radius} fill={glow} stroke={stroke} strokeWidth={strokeWidth} />
            <circle cx={x} cy={z} r={radius * 0.35} fill={stroke} />
          </>
        );
    }
    return (
      <g
        key={light.clientKey}
        role="button"
        aria-label={`${entry.displayName}, ${light.wattage} W`}
        style={{ cursor: "grab", touchAction: "none" }}
        onPointerDown={(pointerEvent) => startDrag(pointerEvent, "light", light.clientKey)}
        onPointerMove={moveDrag}
        onPointerUp={(pointerEvent) => endDrag(pointerEvent, light, null)}
      >
        <circle cx={x} cy={z} r={Math.max(radius * 2.2, 160)} fill="transparent" />
        {shape}
      </g>
    );
  };

  const pointSymbol = (point: EditorElectricalPoint) => {
    const isDragged = drag?.kind === "point" && drag.clientKey === point.clientKey;
    const wallLength = point.wallLabel === "A" || point.wallLabel === "C" ? width : depth;
    const along = isDragged && drag ? Math.max(100, Math.min(wallLength - 100, alongWall(point.wallLabel, drag.x, drag.z))) : point.positionAlongWall;
    const onWall = pointOnWallInRoom(room, point.wallLabel, along);
    const inset = 110 * symbolScale;
    const x = onWall.x + (point.wallLabel === "B" ? inset : point.wallLabel === "D" ? -inset : 0);
    const z = onWall.z + (point.wallLabel === "A" ? inset : point.wallLabel === "C" ? -inset : 0);
    const entry = ELECTRICAL_CATALOG[point.pointType];
    const isSelected = point.clientKey === selectedKey;
    const size = 170 * symbolScale;
    return (
      <g
        key={point.clientKey}
        role="button"
        aria-label={`${entry.displayName} on wall ${point.wallLabel}`}
        style={{ cursor: "grab", touchAction: "none" }}
        onPointerDown={(pointerEvent) => startDrag(pointerEvent, "point", point.clientKey)}
        onPointerMove={moveDrag}
        onPointerUp={(pointerEvent) => endDrag(pointerEvent, null, point)}
      >
        <rect x={x - size / 2} y={z - size / 2} width={size} height={size} rx={size * 0.2} fill={isSelected ? SELECTED_COLOUR : "#1D4ED8"} />
        <text x={x} y={z + size * 0.16} textAnchor="middle" fontSize={entry.symbol.length > 2 ? size * 0.36 : size * 0.48} fontWeight={700} fill="#FFFFFF" fontFamily="system-ui, sans-serif">
          {entry.symbol}
        </text>
      </g>
    );
  };

  const wallThickness = 110 * symbolScale;
  return (
    <svg
      ref={svgReference}
      viewBox={`${-PADDING} ${-PADDING} ${width + PADDING * 2} ${depth + PADDING * 2}`}
      className="w-full rounded-lg border border-ash-light bg-[#FBFAF6]"
      style={{ maxHeight: 340, touchAction: "none" }}
      role="img"
      aria-label={`Ceiling plan of ${room.name} (drawn the same way round as the floor plan) with lights and electrical points`}
    >
      <rect x={-wallThickness} y={-wallThickness} width={width + wallThickness * 2} height={depth + wallThickness * 2} fill="#3A3D44" />
      <rect x={0} y={0} width={width} height={depth} fill="#FFFFFF" />
      {room.openings.map((opening) => {
        const start = pointOnWallInRoom(room, opening.wallLabel, opening.positionAlongWall);
        const end = pointOnWallInRoom(room, opening.wallLabel, opening.positionAlongWall + opening.width);
        const isDoor = opening.openingType === "door" || opening.openingType === "slidingDoor" || opening.openingType === "openArch";
        return <line key={opening.clientKey} x1={start.x} y1={start.z} x2={end.x} y2={end.z} stroke={isDoor ? "#93C5FD" : "#A5F3FC"} strokeWidth={wallThickness * 1.6} />;
      })}
      {[...room.furniture, ...room.decorItems].map((item) => {
        const box = boxOfShape(room, item);
        return <rect key={item.clientKey} x={box.minimumX} y={box.minimumZ} width={box.maximumX - box.minimumX} height={box.maximumZ - box.minimumZ} fill="#E7E5E0" stroke="#D4D1CA" strokeWidth={10} />;
      })}
      {(["A", "B", "C", "D"] as WallLabel[]).map((wallLabel) => {
        const middle = pointOnWallInRoom(room, wallLabel, (wallLabel === "A" || wallLabel === "C" ? width : depth) / 2);
        const offset = PADDING * 0.62;
        const x = middle.x + (wallLabel === "B" ? -offset : wallLabel === "D" ? offset : 0);
        const z = middle.z + (wallLabel === "A" ? -offset : wallLabel === "C" ? offset : 0) + 45;
        return (
          <text key={wallLabel} x={x} y={z} textAnchor="middle" fontSize={130} fontWeight={700} fill="#64748B" fontFamily="system-ui, sans-serif">
            {wallLabel}
          </text>
        );
      })}
      {showsLights && room.lights.map(lightSymbol)}
      {showsPoints && room.electricalPoints.map(pointSymbol)}
    </svg>
  );
};
