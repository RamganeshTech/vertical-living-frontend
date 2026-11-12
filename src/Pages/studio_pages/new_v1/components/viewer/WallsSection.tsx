import { PaintRoller } from "lucide-react";
import { WALL_FINISHES, WALL_TILE_HEIGHTS, WALL_TILE_SIZES, WALLPAPER_PATTERN_LABELS } from "../../catalog/finishCatalog";
import { DEFAULT_PAINT_COLOUR } from "../../catalog/roomThemes";
import type { WallFinishChoice } from "../../catalog/roomThemes";
import { applyWallFinish, readWallFinish, WALL_LABEL_ORDER, wallLength } from "../../editor/editorModel";
import type { EditorRoom } from "../../editor/editorModel";
import type { StudioEditor } from "../../hooks/useStudioEditor";
import { formatLength } from "../../planReader/lengthParsing";
import { WALL_LAYER_TYPES, WALLPAPER_PATTERNS } from "../../types/studioEnums";
import type { WallLabel, WallLayerType, WallpaperPattern } from "../../types/studio.types";
import { ChoiceGrid, ColourSwatches, FieldLabel, PanelSection, SelectField } from "./panelControls";

interface WallsSectionProps {
  editor: StudioEditor;
  room: EditorRoom;
  wallTarget: WallLabel | "all";
  onWallTargetChange: (wallTarget: WallLabel | "all") => void;
  isOpen: boolean;
  onToggle: () => void;
}

const WALL_POSITION_NAMES: Record<WallLabel, string> = { A: "top", B: "left", C: "bottom", D: "right" };

/** Wall look: finish type, colour, wallpaper design, tile size and tiled height, for one wall or all four. */
export const WallsSection = ({ editor, room, wallTarget, onWallTargetChange, isOpen, onToggle }: WallsSectionProps) => {
  const shownWall = room.walls.find((wall) => wall.label === (wallTarget === "all" ? "A" : wallTarget)) ?? room.walls[0];
  const finish = shownWall ? readWallFinish(shownWall) : null;
  const targetLabels: WallLabel[] = wallTarget === "all" ? WALL_LABEL_ORDER : [wallTarget];

  const applyChoice = (changes: Partial<WallFinishChoice>) => {
    if (!finish) return;
    const nextChoice: WallFinishChoice = { ...finish, ...changes };
    editor.updateRoom(room.clientKey, (currentRoom) => applyWallFinish(currentRoom, targetLabels, nextChoice));
  };

  const changeFinishType = (layerType: WallLayerType) => {
    if (!finish) return;
    const definition = WALL_FINISHES[layerType];
    const keepsColour = definition.colours.some((option) => option.colour.toLowerCase() === finish.colour.toLowerCase());
    applyChoice({
      layerType,
      colour: keepsColour ? finish.colour : definition.colours[0].colour,
      wallpaperPattern: layerType === "wallpaper" ? finish.wallpaperPattern ?? "damask" : null,
      tileWidth: layerType === "wallTiles" ? finish.tileWidth || 300 : 0,
      tileHeight: layerType === "wallTiles" ? finish.tileHeight || 600 : 0,
      tiledHeight: layerType === "wallTiles" ? (room.roomKind === "bathroom" ? 2100 : 1200) : 0,
      paintAboveColour: finish.paintAboveColour || DEFAULT_PAINT_COLOUR,
    });
  };

  const subtitle = WALL_LABEL_ORDER.map((wallLabel) => {
    const wall = room.walls.find((candidate) => candidate.label === wallLabel);
    return `${wallLabel}: ${wall ? WALL_FINISHES[readWallFinish(wall).layerType].displayName : "—"}`;
  }).join(" · ");

  return (
    <PanelSection sectionId="studio-section-walls" title="Walls" subtitle={subtitle} icon={PaintRoller} tint="walls" isOpen={isOpen} onToggle={onToggle}>
      <div>
        <FieldLabel>Which wall</FieldLabel>
        <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Which wall">
          {(["all", ...WALL_LABEL_ORDER] as const).map((label) => (
            <button
              key={label}
              type="button"
              role="radio"
              aria-checked={wallTarget === label}
              onClick={() => {
                onWallTargetChange(label);
                editor.setSelection(label === "all" ? null : { kind: "wall", wallLabel: label });
              }}
              className={`rounded-lg border px-2.5 py-1 text-xs font-semibold ${wallTarget === label ? "border-violet-600 bg-violet-600 text-white" : "border-ash-light bg-white text-text-main hover:border-gray-400"}`}
              title={label === "all" ? "Apply to all four walls" : `Wall ${label} (${WALL_POSITION_NAMES[label]} on the plan), ${formatLength(wallLength(room, label), editor.displayUnit)}`}
            >
              {label === "all" ? "All walls" : `Wall ${label}`}
            </button>
          ))}
        </div>
        {wallTarget !== "all" && (
          <p className="mt-1 text-[11px] text-text-muted">
            {WALL_POSITION_NAMES[wallTarget]} wall on the plan · {formatLength(wallLength(room, wallTarget), editor.displayUnit)} long · {room.openings.filter((opening) => opening.wallLabel === wallTarget).length} openings
          </p>
        )}
      </div>

      {finish && (
        <>
          <ChoiceGrid
            label="Finish"
            options={WALL_LAYER_TYPES.map((layerType) => ({ value: layerType, label: WALL_FINISHES[layerType].displayName, hint: WALL_FINISHES[layerType].description, swatch: WALL_FINISHES[layerType].colours[0].colour }))}
            selectedValue={finish.layerType}
            onSelect={changeFinishType}
          />
          <ColourSwatches label={`${WALL_FINISHES[finish.layerType].displayName} colour`} options={WALL_FINISHES[finish.layerType].colours} selectedColour={finish.colour} onSelect={(colour) => applyChoice({ colour })} />
          {finish.layerType === "wallpaper" && (
            <ChoiceGrid<WallpaperPattern>
              label="Wallpaper design"
              options={WALLPAPER_PATTERNS.map((pattern) => ({ value: pattern, label: WALLPAPER_PATTERN_LABELS[pattern] }))}
              selectedValue={finish.wallpaperPattern ?? "damask"}
              onSelect={(wallpaperPattern) => applyChoice({ wallpaperPattern })}
            />
          )}
          {finish.layerType === "wallTiles" && (
            <>
              <div className="flex gap-2">
                <SelectField
                  label="Tile size (mm)"
                  value={`${finish.tileWidth}x${finish.tileHeight}`}
                  options={WALL_TILE_SIZES.map((size) => ({ value: `${size.width}x${size.height}`, label: size.label }))}
                  onChange={(sizeKey) => {
                    const [tileWidth, tileHeight] = sizeKey.split("x").map(Number);
                    applyChoice({ tileWidth, tileHeight });
                  }}
                />
                <SelectField
                  label="Tiled height"
                  value={String(WALL_TILE_HEIGHTS.some((option) => option.height === finish.tiledHeight) ? finish.tiledHeight : 0)}
                  options={WALL_TILE_HEIGHTS.filter((option) => option.height < room.wallHeight).map((option) => ({ value: String(option.height), label: option.label }))}
                  onChange={(heightText) => applyChoice({ tiledHeight: Number(heightText) })}
                />
              </div>
              {finish.tiledHeight > 0 && finish.tiledHeight < room.wallHeight && (
                <ColourSwatches label="Paint above the tiles" options={WALL_FINISHES.paint.colours} selectedColour={finish.paintAboveColour} onSelect={(paintAboveColour) => applyChoice({ paintAboveColour })} />
              )}
            </>
          )}
          {wallTarget === "all" && <p className="text-[11px] text-text-muted">Changes apply to all four walls. Pick a wall (or click it in 3D) to give it its own look.</p>}
        </>
      )}
    </PanelSection>
  );
};
