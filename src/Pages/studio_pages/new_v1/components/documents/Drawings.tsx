import type { ReactNode } from "react";
import { ELECTRICAL_CATALOG } from "../../catalog/electricalCatalog";
import { CEILING_LABELS, FLOOR_FINISHES, WALL_FINISHES } from "../../catalog/finishCatalog";
import { FURNITURE_CATALOG } from "../../catalog/furnitureCatalog";
import { COLOUR_TEMPERATURE_LABELS, LIGHT_CATALOG } from "../../catalog/lightingCatalog";
import type { EditorRoom } from "../../editor/editorModel";
import { wallLength } from "../../editor/editorModel";
import { boxOfShape } from "../../editor/furnitureLayout";
import { ceilingLevelOf, pointOnWallInRoom } from "../../editor/lightingModel";
import type { LengthDisplayUnit } from "../../planReader/lengthParsing";
import { formatLength } from "../../planReader/lengthParsing";
import type { WallLabel } from "../../types/studio.types";

/**
 * Print-ready drawings in millimetres (SVG viewBox in mm): floor plan, wall elevations with electrical points,
 * and the reflected ceiling plan with a light schedule. They are drawn from the saved studio, so they always match the quote.
 */

export const INK = "#1E293B";
const ACCENT = "#E11D48";
const ELECTRIC = "#1D4ED8";
const LIGHT = "#D97706";
const FONT = "system-ui, -apple-system, Segoe UI, Roboto, sans-serif";

interface DrawingProps {
  room: EditorRoom;
  displayUnit: LengthDisplayUnit;
}

const dimensionText = (length: number, displayUnit: LengthDisplayUnit) => (displayUnit === "millimetre" ? `${Math.round(length)}` : `${formatLength(length, displayUnit)} (${Math.round(length)})`);

/** A dimension line with ticks and the length written above it. */
export const Dimension = ({ x1, y1, x2, y2, label, offset, fontSize }: { x1: number; y1: number; x2: number; y2: number; label: string; offset: number; fontSize: number }) => {
  const isHorizontal = Math.abs(y2 - y1) < Math.abs(x2 - x1);
  const ox = isHorizontal ? 0 : offset;
  const oy = isHorizontal ? offset : 0;
  const tick = fontSize * 0.45;
  const middleX = (x1 + x2) / 2 + ox;
  const middleY = (y1 + y2) / 2 + oy;
  return (
    <g stroke={INK} strokeWidth={fontSize * 0.06} fill={INK}>
      <line x1={x1 + ox} y1={y1 + oy} x2={x2 + ox} y2={y2 + oy} />
      <line x1={x1 + ox - tick} y1={y1 + oy + tick} x2={x1 + ox + tick} y2={y1 + oy - tick} />
      <line x1={x2 + ox - tick} y1={y2 + oy + tick} x2={x2 + ox + tick} y2={y2 + oy - tick} />
      <text x={middleX} y={middleY - fontSize * 0.35} textAnchor="middle" fontSize={fontSize} fontFamily={FONT} stroke="none" transform={isHorizontal ? undefined : `rotate(-90 ${middleX} ${middleY})`}>
        {label}
      </text>
    </g>
  );
};

export const DrawingSheet = ({ title, subtitle, children, viewBox, ariaLabel }: { title: string; subtitle: string; children: ReactNode; viewBox: string; ariaLabel: string }) => (
  <figure className="drawing-sheet break-inside-avoid rounded-xl border border-slate-300 bg-white p-3">
    <figcaption className="mb-2 flex items-baseline justify-between gap-2 border-b border-slate-200 pb-1.5">
      <span className="text-sm font-extrabold text-slate-900">{title}</span>
      <span className="text-[11px] text-slate-500">{subtitle}</span>
    </figcaption>
    <svg viewBox={viewBox} className="h-auto w-full" role="img" aria-label={ariaLabel}>
      {children}
    </svg>
  </figure>
);

/* ------------------------------------------------------------------ */
/* Floor plan                                                          */
/* ------------------------------------------------------------------ */

export const FloorPlanDrawing = ({ room, displayUnit }: DrawingProps) => {
  const { width, depth } = room;
  const wall = 115;
  const fontSize = Math.max(90, Math.min(width, depth) / 28);
  const margin = fontSize * 5;
  return (
    <DrawingSheet title={`${room.name}: floor plan`} subtitle={`${FLOOR_FINISHES[room.floor.finishType]?.displayName ?? room.floor.finishType} floor · all sizes in mm`} viewBox={`${-margin} ${-margin} ${width + 2 * margin} ${depth + 2 * margin}`} ariaLabel={`Floor plan of ${room.name}`}>
      <rect x={-wall} y={-wall} width={width + 2 * wall} height={depth + 2 * wall} fill={INK} />
      <rect x={0} y={0} width={width} height={depth} fill="#FFFFFF" />
      {room.openings.map((opening) => {
        const start = pointOnWallInRoom(room, opening.wallLabel, opening.positionAlongWall);
        const end = pointOnWallInRoom(room, opening.wallLabel, opening.positionAlongWall + opening.width);
        const isAlongX = opening.wallLabel === "A" || opening.wallLabel === "C";
        const inward = opening.wallLabel === "A" ? 1 : opening.wallLabel === "C" ? -1 : opening.wallLabel === "B" ? 1 : -1;
        const gap = isAlongX ? { x: Math.min(start.x, end.x), y: start.z - (inward > 0 ? wall : 0), w: opening.width, h: wall } : { x: start.x - (inward > 0 ? wall : 0), y: Math.min(start.z, end.z), w: wall, h: opening.width };
        const isDoor = opening.openingType === "door";
        const swing = isDoor ? (isAlongX ? `M${start.x} ${start.z} L${start.x} ${start.z + inward * opening.width} A${opening.width} ${opening.width} 0 0 ${inward > 0 ? 0 : 1} ${end.x} ${end.z}` : `M${start.x} ${start.z} L${start.x + inward * opening.width} ${start.z} A${opening.width} ${opening.width} 0 0 ${inward > 0 ? 1 : 0} ${end.x} ${end.z}`) : "";
        return (
          <g key={opening.clientKey}>
            <rect x={gap.x} y={gap.y} width={gap.w} height={gap.h} fill="#FFFFFF" />
            {!isDoor && opening.openingType !== "openArch" && <line x1={start.x} y1={start.z - inward * wall / 2} x2={end.x} y2={end.z - inward * wall / 2} stroke="#0891B2" strokeWidth={30} />}
            {isDoor && <path d={swing} fill="none" stroke={INK} strokeWidth={14} strokeDasharray="40 30" />}
            <text x={(start.x + end.x) / 2 + (isAlongX ? 0 : inward * fontSize * 1.4)} y={(start.z + end.z) / 2 + (isAlongX ? inward * fontSize * 1.6 : 0)} textAnchor="middle" fontSize={fontSize * 0.8} fontFamily={FONT} fill="#0E7490" fontWeight={700}>
              {opening.code || opening.openingType}
            </text>
          </g>
        );
      })}
      {room.decorItems.map((item) => {
        const box = boxOfShape(room, item);
        return <rect key={item.clientKey} x={box.minimumX} y={box.minimumZ} width={box.maximumX - box.minimumX} height={box.maximumZ - box.minimumZ} fill="none" stroke="#94A3B8" strokeWidth={10} strokeDasharray="30 20" />;
      })}
      {room.furniture.map((item) => {
        const box = boxOfShape(room, item);
        const isUpper = item.placement.wallRow === "upper";
        return (
          <g key={item.clientKey}>
            <rect x={box.minimumX} y={box.minimumZ} width={box.maximumX - box.minimumX} height={box.maximumZ - box.minimumZ} fill={isUpper ? "none" : "#FDE7EC"} stroke={ACCENT} strokeWidth={isUpper ? 10 : 16} strokeDasharray={isUpper ? "50 30" : undefined} />
            <text x={(box.minimumX + box.maximumX) / 2} y={(box.minimumZ + box.maximumZ) / 2 + fontSize * 0.35} textAnchor="middle" fontSize={fontSize * 0.85} fontFamily={FONT} fill={ACCENT} fontWeight={800}>
              {item.code}
            </text>
          </g>
        );
      })}
      {(["A", "B", "C", "D"] as WallLabel[]).map((wallLabel) => {
        const middle = pointOnWallInRoom(room, wallLabel, wallLength(room, wallLabel) / 2);
        const push = wall + fontSize * 1.2;
        return (
          <text key={wallLabel} x={middle.x + (wallLabel === "B" ? -push : wallLabel === "D" ? push : 0)} y={middle.z + (wallLabel === "A" ? -push : wallLabel === "C" ? push + fontSize : 0) + fontSize * 0.35} textAnchor="middle" fontSize={fontSize} fontFamily={FONT} fontWeight={800} fill="#64748B">
            {wallLabel}
          </text>
        );
      })}
      <Dimension x1={0} y1={0} x2={width} y2={0} offset={-wall - fontSize * 2.6} label={dimensionText(width, displayUnit)} fontSize={fontSize} />
      <Dimension x1={0} y1={0} x2={0} y2={depth} offset={-wall - fontSize * 2.6} label={dimensionText(depth, displayUnit)} fontSize={fontSize} />
    </DrawingSheet>
  );
};

/* ------------------------------------------------------------------ */
/* Wall elevation                                                      */
/* ------------------------------------------------------------------ */

/** Seen from inside the room, walls B and C read the other way round, so their positions are mirrored. */
const isMirroredFromInside = (wallLabel: WallLabel) => wallLabel === "B" || wallLabel === "C";

export const WallElevationDrawing = ({ room, displayUnit, wallLabel }: DrawingProps & { wallLabel: WallLabel }) => {
  const length = wallLength(room, wallLabel);
  const height = room.wallHeight;
  const fontSize = Math.max(70, Math.max(length, height) / 40);
  const margin = fontSize * 5;
  const toX = (along: number, itemWidth: number) => (isMirroredFromInside(wallLabel) ? length - along - itemWidth : along);
  const toY = (fromFloor: number) => height - fromFloor;
  const wall = room.walls.find((candidate) => candidate.label === wallLabel);
  const ceilingLevel = ceilingLevelOf(room);
  const openings = room.openings.filter((opening) => opening.wallLabel === wallLabel);
  const units = room.furniture.filter((item) => item.placement.placementType === "wall" && item.placement.wallLabel === wallLabel);
  const points = room.electricalPoints.filter((point) => point.wallLabel === wallLabel);
  const wallLights = room.lights.filter((light) => light.placement.placementType === "wall" && light.placement.wallLabel === wallLabel);
  const layerNote = (wall?.layers ?? []).map((layer) => `${WALL_FINISHES[layer.layerType]?.displayName ?? layer.layerType}${layer.layerType === "wallTiles" && layer.tileWidth ? ` ${layer.tileWidth}×${layer.tileHeight}` : ""} ${Math.round(layer.startHeight)}–${layer.endHeight > 0 ? Math.round(layer.endHeight) : "top"}`).join(" · ");
  return (
    <DrawingSheet title={`${room.name}: wall ${wallLabel} elevation`} subtitle={`Seen from inside · ${layerNote}`} viewBox={`${-margin} ${-margin} ${length + 2 * margin} ${height + 2 * margin}`} ariaLabel={`Elevation of wall ${wallLabel} in ${room.name}`}>
      {(wall?.layers ?? []).map((layer) => {
        const top = layer.endHeight > 0 ? layer.endHeight : height;
        return <rect key={layer._id ?? `${layer.layerType}-${layer.startHeight}`} x={0} y={toY(top)} width={length} height={top - layer.startHeight} fill={layer.colour} fillOpacity={0.35} />;
      })}
      <rect x={0} y={0} width={length} height={height} fill="none" stroke={INK} strokeWidth={fontSize * 0.25} />
      {room.ceiling.ceilingType !== "none" && <line x1={0} y1={toY(ceilingLevel)} x2={length} y2={toY(ceilingLevel)} stroke={INK} strokeWidth={fontSize * 0.08} strokeDasharray={`${fontSize} ${fontSize * 0.6}`} />}
      {room.ceiling.ceilingType !== "none" && <text x={fontSize * 0.4} y={toY(ceilingLevel) + fontSize * 1.1} fontSize={fontSize * 0.75} fontFamily={FONT} fill={INK}>False ceiling at {Math.round(ceilingLevel)}</text>}
      {openings.map((opening) => {
        const x = toX(opening.positionAlongWall, opening.width);
        return (
          <g key={opening.clientKey}>
            <rect x={x} y={toY(opening.sillHeight + opening.height)} width={opening.width} height={opening.height} fill="#ECFEFF" stroke="#0891B2" strokeWidth={fontSize * 0.12} />
            <text x={x + opening.width / 2} y={toY(opening.sillHeight + opening.height / 2)} textAnchor="middle" fontSize={fontSize * 0.85} fontFamily={FONT} fontWeight={700} fill="#0E7490">{opening.code || opening.openingType}</text>
            <text x={x + opening.width / 2} y={toY(opening.sillHeight + opening.height / 2) + fontSize * 1.1} textAnchor="middle" fontSize={fontSize * 0.65} fontFamily={FONT} fill="#0E7490">{`${Math.round(opening.width)} × ${Math.round(opening.height)}${opening.sillHeight > 0 ? `, sill ${Math.round(opening.sillHeight)}` : ""}`}</text>
          </g>
        );
      })}
      {units.map((item) => {
        const x = toX(item.placement.positionAlongWall, item.width);
        const entry = FURNITURE_CATALOG[item.furnitureType];
        const shutters = entry && entry.shutterOptions.length > 0 && item.shutterType !== "open" ? (entry.build === "drawers" ? Math.max(1, item.drawerCount) : Math.max(1, Math.round(item.width / 450))) : 0;
        const isDrawers = entry?.build === "drawers";
        return (
          <g key={item.clientKey}>
            <rect x={x} y={toY(item.heightFromFloor + item.height)} width={item.width} height={item.height} fill="#FFF1F2" stroke={ACCENT} strokeWidth={fontSize * 0.12} />
            {Array.from({ length: Math.max(0, shutters - 1) }, (_unused, index) =>
              isDrawers ? (
                <line key={index} x1={x} y1={toY(item.heightFromFloor + ((index + 1) * item.height) / shutters)} x2={x + item.width} y2={toY(item.heightFromFloor + ((index + 1) * item.height) / shutters)} stroke={ACCENT} strokeWidth={fontSize * 0.06} />
              ) : (
                <line key={index} x1={x + ((index + 1) * item.width) / shutters} y1={toY(item.heightFromFloor + item.height)} x2={x + ((index + 1) * item.width) / shutters} y2={toY(item.heightFromFloor)} stroke={ACCENT} strokeWidth={fontSize * 0.06} />
              )
            )}
            <text x={x + item.width / 2} y={toY(item.heightFromFloor + item.height / 2) + fontSize * 0.35} textAnchor="middle" fontSize={fontSize * 0.95} fontFamily={FONT} fontWeight={800} fill={ACCENT}>{item.code}</text>
            <text x={x + item.width / 2} y={toY(item.heightFromFloor) - fontSize * 0.4} textAnchor="middle" fontSize={fontSize * 0.6} fontFamily={FONT} fill={ACCENT}>{`${Math.round(item.width)}×${Math.round(item.height)}`}</text>
          </g>
        );
      })}
      {wallLights.map((light) => {
        const x = toX(light.placement.positionAlongWall, 0);
        const y = toY(light.height || LIGHT_CATALOG[light.lightType].defaultHeight);
        const lengthOnWall = LIGHT_CATALOG[light.lightType].hasLength ? light.lengthInRunningFeet * 304.8 : 0;
        return lengthOnWall > 0 ? (
          <rect key={light.clientKey} x={x - lengthOnWall / 2} y={y - fontSize * 0.2} width={lengthOnWall} height={fontSize * 0.4} fill={LIGHT} />
        ) : (
          <circle key={light.clientKey} cx={x} cy={y} r={fontSize * 0.6} fill="#FEF3C7" stroke={LIGHT} strokeWidth={fontSize * 0.12} />
        );
      })}
      {points.map((point) => {
        const entry = ELECTRICAL_CATALOG[point.pointType];
        const x = toX(point.positionAlongWall, 0);
        const y = toY(point.heightFromFloor);
        const box = Math.max(entry.plateWidth, fontSize * 1.6);
        return (
          <g key={point.clientKey}>
            <rect x={x - box / 2} y={y - fontSize * 0.7} width={box} height={fontSize * 1.4} rx={fontSize * 0.2} fill={ELECTRIC} />
            <text x={x} y={y + fontSize * 0.3} textAnchor="middle" fontSize={fontSize * 0.75} fontFamily={FONT} fontWeight={800} fill="#FFFFFF">{entry.symbol}</text>
            <line x1={x} y1={y + fontSize * 0.7} x2={x} y2={height} stroke={ELECTRIC} strokeWidth={fontSize * 0.04} strokeDasharray={`${fontSize * 0.3} ${fontSize * 0.3}`} />
            <text x={x + fontSize * 0.3} y={(y + height) / 2} fontSize={fontSize * 0.6} fontFamily={FONT} fill={ELECTRIC} transform={`rotate(-90 ${x + fontSize * 0.3} ${(y + height) / 2})`} textAnchor="middle">{Math.round(point.heightFromFloor)}</text>
          </g>
        );
      })}
      <Dimension x1={0} y1={height} x2={length} y2={height} offset={fontSize * 2.6} label={dimensionText(length, displayUnit)} fontSize={fontSize} />
      <Dimension x1={0} y1={0} x2={0} y2={height} offset={-fontSize * 2.6} label={dimensionText(height, displayUnit)} fontSize={fontSize} />
    </DrawingSheet>
  );
};

/* ------------------------------------------------------------------ */
/* Reflected ceiling plan                                              */
/* ------------------------------------------------------------------ */

export const CeilingPlanDrawing = ({ room, displayUnit }: DrawingProps) => {
  const { width, depth, ceiling } = room;
  const fontSize = Math.max(90, Math.min(width, depth) / 28);
  const margin = fontSize * 5;
  const band = Math.max(300, Math.min(ceiling.bandWidth || 600, Math.min(width, depth) / 2 - 300));
  const schedule = new Map<string, { label: string; count: number }>();
  for (const light of room.lights) {
    const entry = LIGHT_CATALOG[light.lightType];
    const key = `${light.lightType}-${light.wattage}-${light.colourTemperature}`;
    const current = schedule.get(key) ?? { label: `${entry.displayName} ${light.wattage} W, ${COLOUR_TEMPERATURE_LABELS[light.colourTemperature]}`, count: 0 };
    schedule.set(key, { ...current, count: current.count + 1 });
  }
  return (
    <DrawingSheet title={`${room.name}: reflected ceiling plan`} subtitle={`${CEILING_LABELS[ceiling.ceilingType]?.displayName ?? ceiling.ceilingType}${ceiling.ceilingType !== "none" ? ` at ${Math.round(ceilingLevelOf(room))} from floor` : ""} · same way round as the floor plan`} viewBox={`${-margin} ${-margin} ${width + 2 * margin} ${depth + 2 * margin + schedule.size * fontSize * 1.5 + fontSize}`} ariaLabel={`Reflected ceiling plan of ${room.name}`}>
      <rect x={0} y={0} width={width} height={depth} fill="#FFFFFF" stroke={INK} strokeWidth={fontSize * 0.25} />
      {(ceiling.ceilingType === "peripheralCove" || ceiling.ceilingType === "floatingIslandCove") && (
        <rect x={band} y={band} width={width - 2 * band} height={depth - 2 * band} fill={ceiling.ceilingType === "floatingIslandCove" ? "#F1F5F9" : "none"} stroke={INK} strokeWidth={fontSize * 0.08} strokeDasharray={`${fontSize} ${fontSize * 0.5}`} />
      )}
      {ceiling.hasCoveLight && ceiling.ceilingType !== "none" && ceiling.ceilingType !== "flat" && <rect x={band - 40} y={band - 40} width={width - 2 * band + 80} height={depth - 2 * band + 80} fill="none" stroke={LIGHT} strokeWidth={fontSize * 0.12} />}
      {room.lights.map((light) => {
        const entry = LIGHT_CATALOG[light.lightType];
        const isOnWall = light.placement.placementType === "wall" && light.placement.wallLabel;
        const point = isOnWall && light.placement.wallLabel ? pointOnWallInRoom(room, light.placement.wallLabel, light.placement.positionAlongWall) : { x: light.placement.positionX, z: light.placement.positionZ };
        const radius = light.lightType === "ceilingFanWithLight" ? 600 : Math.max(fontSize * 0.6, entry.fittingSize / 2);
        return (
          <g key={light.clientKey}>
            <circle cx={point.x} cy={point.z} r={radius} fill={light.lightType === "ceilingFanWithLight" ? "none" : "#FEF3C7"} stroke={LIGHT} strokeWidth={fontSize * 0.12} strokeDasharray={light.lightType === "ceilingFanWithLight" ? `${fontSize * 0.6} ${fontSize * 0.4}` : undefined} />
            <circle cx={point.x} cy={point.z} r={fontSize * 0.25} fill={LIGHT} />
          </g>
        );
      })}
      <Dimension x1={0} y1={0} x2={width} y2={0} offset={-fontSize * 2.4} label={dimensionText(width, displayUnit)} fontSize={fontSize} />
      <Dimension x1={0} y1={0} x2={0} y2={depth} offset={-fontSize * 2.4} label={dimensionText(depth, displayUnit)} fontSize={fontSize} />
      {[...schedule.values()].map((line, index) => (
        <text key={line.label} x={0} y={depth + fontSize * 3 + index * fontSize * 1.5} fontSize={fontSize * 0.9} fontFamily={FONT} fill={INK}>
          {`${line.count} × ${line.label}`}
        </text>
      ))}
    </DrawingSheet>
  );
};
