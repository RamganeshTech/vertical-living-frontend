//////////////////////////////CHANGES STARTED////////////////////////////
// FurnitureVariantPicker.tsx
// The "Design" cards of a modular unit in the Furniture panel: one front-view drawing per design variation, drawn at
// the unit's own size and shutter colour, so the user sees how it will look before picking. The 3D view uses the
// same front plan (planStorageFronts), so the card and the 3D unit match.
import type { ReactElement } from "react";
import { Check, LayoutTemplate } from "lucide-react";
import { FURNITURE_CATALOG } from "../../catalog/furnitureCatalog";
import { planStorageFronts, variantOf, variantsFor } from "../../catalog/furnitureVariants";
import type { FurnitureDesignVariant, HandlePlacement, PlannedFront } from "../../catalog/furnitureVariants";
import type { EditorFurniture, EditorRoom } from "../../editor/editorModel";
import type { ShutterType } from "../../types/studio.types";

const GAP = 3;
const OUTLINE = "#1E293B";
const HANDLE = "#334155";
const INSIDE = "#D9D2C5";
const GLASS = "#BFE6FA";
const BOOKS = ["#E11D48", "#2563EB", "#059669", "#F59E0B", "#7C3AED", "#0EA5E9"];

interface PreviewUnit {
  furnitureType: string;
  designVariant?: string | null;
  width: number;
  height: number;
  shutterType: ShutterType;
  shelfCount: number;
  drawerCount: number;
}

/** The unit as it would be with this variation picked (its options applied where the type offers them). */
const previewUnitFor = (item: EditorFurniture, variant: FurnitureDesignVariant): PreviewUnit => {
  const catalogEntry = FURNITURE_CATALOG[item.furnitureType];
  const options = variant.options ?? {};
  return {
    furnitureType: item.furnitureType,
    designVariant: variant.variantKey,
    width: item.width,
    height: item.height,
    shutterType: options.shutterType && catalogEntry?.shutterOptions.includes(options.shutterType) ? options.shutterType : item.shutterType,
    shelfCount: options.shelfCount ?? item.shelfCount,
    drawerCount: options.drawerCount ?? item.drawerCount,
  };
};

/** A handle mark on a front, in drawing units (y down). */
const HandleMark = ({ front, toY, stroke, placement }: { front: Pick<PlannedFront, "x0" | "x1" | "y0" | "y1">; toY: (y: number) => number; stroke: number; placement: HandlePlacement }) => {
  const length = Math.min(160, Math.max(60, (front.x1 - front.x0) * 0.35));
  const size = stroke * 2.4;
  if (placement === "leftEdge" || placement === "rightEdge" || placement === "slideLeft" || placement === "slideRight") {
    const x = placement === "leftEdge" || placement === "slideLeft" ? front.x0 + 40 : front.x1 - 40;
    const centre = Math.min((front.y0 + front.y1) / 2, front.y0 + 1050);
    const half = placement.startsWith("slide") ? (front.y1 - front.y0) * 0.3 : Math.min(150, (front.y1 - front.y0) * 0.2);
    return <rect x={x - size / 2} y={toY(centre + half)} width={size} height={2 * half} rx={size / 2} fill={HANDLE} />;
  }
  const y = placement === "nearTop" ? front.y1 - 55 : placement === "nearBottom" ? front.y0 + 55 : (front.y0 + front.y1) / 2;
  const centreX = (front.x0 + front.x1) / 2;
  return <rect x={centreX - length / 2} y={toY(y) - size / 2} width={length} height={size} rx={size / 2} fill={HANDLE} />;
};

/** Front view (elevation) of one unit in one variation. Units are mm; y is drawn upward from the unit's bottom. */
const VariantDrawing = ({ unit, shutterColour, carcassColour }: { unit: PreviewUnit; shutterColour: string; carcassColour: string }) => {
  const catalogEntry = FURNITURE_CATALOG[unit.furnitureType];
  const build = catalogEntry?.build ?? "storage";
  const layout = variantOf(unit)?.layout ?? {};
  const width = Math.max(200, unit.width);
  const height = Math.max(150, unit.height);
  const isHutch = build === "table" && layout.table === "hutch";
  const totalHeight = isHutch ? height + 450 + 380 : height;
  const pad = Math.max(width, totalHeight) * 0.06;
  const stroke = Math.max(width, totalHeight) / 160;
  const toY = (y: number) => totalHeight - y;
  const box = (x0: number, x1: number, y0: number, y1: number, fill: string, key: string, extra: Record<string, unknown> = {}) => (
    <rect key={key} x={x0} y={toY(y1)} width={Math.max(0, x1 - x0)} height={Math.max(0, y1 - y0)} fill={fill} stroke={OUTLINE} strokeWidth={stroke} {...extra} />
  );
  const shapes: ReactElement[] = [];

  const addOpenArea = (x0: number, x1: number, y0: number, y1: number, key: string, withBooks: boolean) => {
    shapes.push(box(x0, x1, y0, y1, INSIDE, `${key}-inside`));
    const shelves = Math.max(1, Math.min(6, Math.round((y1 - y0) / 350)));
    for (let shelf = 1; shelf < shelves; shelf += 1) {
      const y = y0 + ((y1 - y0) * shelf) / shelves;
      shapes.push(<line key={`${key}-shelf-${shelf}`} x1={x0} x2={x1} y1={toY(y)} y2={toY(y)} stroke={OUTLINE} strokeWidth={stroke} />);
    }
    if (!withBooks) return;
    for (let shelf = 0; shelf < shelves; shelf += 1) {
      const shelfBottom = y0 + ((y1 - y0) * shelf) / shelves;
      const bookHeight = Math.min(220, ((y1 - y0) / shelves) * 0.7);
      let x = x0 + 30;
      let index = shelf;
      while (x + 40 < x1 - 30 && x < x0 + (x1 - x0) * 0.75) {
        shapes.push(<rect key={`${key}-book-${shelf}-${index}`} x={x} y={toY(shelfBottom + bookHeight * (0.75 + (index % 3) * 0.12))} width={34} height={bookHeight * (0.75 + (index % 3) * 0.12)} fill={BOOKS[index % BOOKS.length]} />);
        x += 40;
        index += 1;
      }
    }
  };

  if (build === "table") {
    const topThickness = 30;
    const underTop = height - topThickness;
    const style = layout.table ?? "classic";
    shapes.push(box(0, width, underTop, height, shutterColour, "top"));
    if (style === "floating") {
      shapes.push(<line key="wall" x1={-pad} x2={width + pad} y1={toY(height + 120)} y2={toY(height + 120)} stroke={OUTLINE} strokeWidth={stroke} strokeDasharray={`${stroke * 4} ${stroke * 3}`} />);
      for (const bracketX of [80, width - 80]) shapes.push(box(bracketX - 20, bracketX + 20, underTop - 60, underTop, "#475569", `bracket-${bracketX}`));
    } else {
      shapes.push(box(0, 30, 0, underTop, shutterColour, "panel-leg"));
    }
    if (style === "pedestal") {
      const pedestalWidth = Math.min(450, Math.max(350, width * 0.33));
      const drawers = Math.max(1, unit.drawerCount);
      const frontHeight = (underTop - 60) / drawers;
      for (let drawer = 0; drawer < drawers; drawer += 1) {
        const front = { x0: width - pedestalWidth, x1: width, y0: 60 + drawer * frontHeight, y1: 60 + (drawer + 1) * frontHeight - GAP * 4 };
        shapes.push(box(front.x0, front.x1, front.y0, front.y1, shutterColour, `ped-${drawer}`));
        shapes.push(<HandleMark key={`ped-h-${drawer}`} front={front} toY={toY} stroke={stroke} placement="middle" />);
      }
      shapes.push(box(width - pedestalWidth, width, 0, 60, "#475569", "ped-plinth"));
    } else {
      if (style !== "floating") shapes.push(box(width - 60, width - 30, 0, underTop, "#475569", "metal-leg"));
      if (unit.drawerCount > 0) {
        const front = { x0: width - 520, x1: width - 70, y0: underTop - 150, y1: underTop - GAP };
        shapes.push(box(front.x0, front.x1, front.y0, front.y1, shutterColour, "drawer"));
        shapes.push(<HandleMark key="drawer-h" front={front} toY={toY} stroke={stroke} placement="middle" />);
      }
    }
    if (isHutch) {
      const hutchBottom = height + 450;
      shapes.push(box(0, width, hutchBottom, hutchBottom + 380, shutterColour, "hutch"));
      addOpenArea(30, width - 30, hutchBottom + 30, hutchBottom + 350, "hutch-open", true);
    }
  } else if (build === "drawers" || build === "bench") {
    shapes.push(box(0, width, 0, height, carcassColour, "carcass"));
    const nicheHeight = layout.openNiche ? Math.max(120, Math.min(280, height * 0.35)) : 0;
    if (nicheHeight > 0) addOpenArea(25, width - 25, height - nicheHeight, height - 25, "niche", false);
    const drawers = Math.max(1, unit.drawerCount);
    const frontHeight = (height - nicheHeight - GAP * (drawers + 1)) / drawers;
    for (let drawer = 0; drawer < drawers; drawer += 1) {
      const front = { x0: GAP, x1: width - GAP, y0: GAP + drawer * (frontHeight + GAP), y1: GAP + drawer * (frontHeight + GAP) + frontHeight };
      shapes.push(box(front.x0, front.x1, front.y0, front.y1, shutterColour, `drawer-${drawer}`));
      shapes.push(<HandleMark key={`drawer-h-${drawer}`} front={front} toY={toY} stroke={stroke} placement="middle" />);
    }
  } else {
    // Cabinets (storage, sink, TV unit): the same front plan as the 3D builder.
    const isOpen = unit.shutterType === "open" || (catalogEntry?.shutterOptions.length ?? 1) === 0;
    const plan = planStorageFronts({ width, bottom: 0, top: height, shutterType: unit.shutterType, isOpen, layout, wallRow: catalogEntry?.wallRow, gap: GAP * 4 });
    shapes.push(box(0, width, 0, height, carcassColour, "carcass"));
    const showsBooks = unit.furnitureType === "bookshelf" || plan.dividers.length > 0;
    plan.openZones.forEach((zone, index) => addOpenArea(zone.x0 + 18, zone.x1 - 18, zone.y0 + 18, zone.y1 - 18, `open-${index}`, showsBooks));
    for (const boardY of plan.boards) shapes.push(<line key={`board-${boardY}`} x1={plan.closedLeft} x2={plan.closedRight} y1={toY(boardY)} y2={toY(boardY)} stroke={OUTLINE} strokeWidth={stroke * 1.5} />);
    const ordered = [...plan.fronts].sort((first, second) => first.layer - second.layer);
    ordered.forEach((front, index) => {
      const key = `front-${index}`;
      if (front.kind === "glass") {
        shapes.push(box(front.x0, front.x1, front.y0, front.y1, shutterColour, key));
        shapes.push(box(front.x0 + 45, front.x1 - 45, front.y0 + 45, front.y1 - 45, GLASS, `${key}-glass`, { fillOpacity: 0.85 }));
      } else if (front.kind === "louvred") {
        shapes.push(box(front.x0, front.x1, front.y0, front.y1, shutterColour, key));
        for (let slatY = front.y0 + 70; slatY < front.y1 - 55; slatY += 55) {
          shapes.push(<line key={`${key}-slat-${slatY}`} x1={front.x0 + 55} x2={front.x1 - 55} y1={toY(slatY)} y2={toY(slatY)} stroke={OUTLINE} strokeWidth={stroke * 0.8} />);
        }
      } else {
        const extra = front.kind === "slidingPanel" && front.layer === 1 ? { filter: "drop-shadow(-3px 0 2px rgba(15,23,42,0.35))" } : {};
        shapes.push(box(front.x0, front.x1, front.y0, front.y1, shutterColour, key, extra));
        if (front.kind === "tiltFlap") shapes.push(<line key={`${key}-tilt`} x1={front.x0} x2={front.x1} y1={toY(front.y1 - 25)} y2={toY(front.y1 - 25)} stroke={OUTLINE} strokeWidth={stroke * 0.8} />);
      }
      shapes.push(<HandleMark key={`${key}-handle`} front={front} toY={toY} stroke={stroke} placement={front.handle} />);
    });
    if (plan.isSliding) {
      shapes.push(box(0, width, height - 25, height, "#64748B", "track-top"));
      shapes.push(box(0, width, 0, 15, "#64748B", "track-bottom"));
    }
  }

  return (
    <svg viewBox={`${-pad} ${-pad} ${width + 2 * pad} ${totalHeight + 2 * pad}`} preserveAspectRatio="xMidYMid meet" className="h-20 w-full" aria-hidden="true">
      {shapes}
    </svg>
  );
};

/** "Design" cards for the selected unit; hidden for types with a single design. */
export const FurnitureVariantPicker = ({ item, room, onPick }: { item: EditorFurniture; room: EditorRoom; onPick: (variantKey: string) => void }) => {
  const variants = variantsFor(item.furnitureType);
  if (variants.length < 2) return null;
  const current = variantOf(item);
  const shutterColour = item.shutterFinishOverride?.colour || item.materialOverrides?.shutterFinish?.colour || room.furnitureMaterials.shutterFinish.colour || "#E9E4DA";
  const carcassColour = room.furnitureMaterials.carcassBoard.colour || "#EDEBE6";
  return (
    <div>
      <p className="mb-1 flex items-center gap-1 text-[11px] font-bold uppercase tracking-wide text-indigo-700">
        <LayoutTemplate size={13} aria-hidden="true" /> Design · {current?.label}
      </p>
      <div className="grid grid-cols-2 gap-1.5">
        {variants.map((variant) => {
          const isSelected = current?.variantKey === variant.variantKey;
          return (
            <button
              key={variant.variantKey}
              type="button"
              onClick={() => onPick(variant.variantKey)}
              aria-pressed={isSelected}
              title={variant.description}
              className={`relative flex flex-col overflow-hidden rounded-xl border-2 bg-white text-left transition-all hover:-translate-y-0.5 hover:shadow-md ${isSelected ? "border-indigo-600 shadow-md ring-2 ring-indigo-200" : "border-ash-light hover:border-indigo-300"}`}
            >
              <span className={`block px-1.5 pt-1.5 ${isSelected ? "bg-gradient-to-b from-indigo-50 to-white" : "bg-slate-50"}`}>
                <VariantDrawing unit={previewUnitFor(item, variant)} shutterColour={shutterColour} carcassColour={carcassColour} />
              </span>
              <span className="px-1.5 pb-1.5 pt-1">
                <span className="block text-[11.5px] font-bold leading-tight text-text-strong">{variant.label}</span>
                <span className="block text-[10px] leading-snug text-text-muted">{variant.description}</span>
              </span>
              {isSelected && (
                <span className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-indigo-600 text-white shadow">
                  <Check size={12} aria-hidden="true" />
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
///////////////////////////////CHAGNES ENDED////////////////////////////////////
