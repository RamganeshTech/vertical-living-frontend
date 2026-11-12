import { Mesh } from "three";
import type { Material, Object3D } from "three";
import type { EditorOpening } from "../editor/editorModel";
import type { MaterialLibrary } from "./finishMaterials";
import { GeometryCollector, WALL_THICKNESS_MILLIMETRES } from "./wallGeometry";
import type { WallFrame } from "./wallGeometry";

const FRAME_WIDTH = 50;
const HALF_WALL = WALL_THICKNESS_MILLIMETRES / 2;

/** Collects geometry per material, then makes one mesh per material. */
class PartsByMaterial {
  private readonly parts = new Map<Material, GeometryCollector>();

  collector(material: Material): GeometryCollector {
    const existing = this.parts.get(material);
    if (existing) return existing;
    const created = new GeometryCollector();
    this.parts.set(material, created);
    return created;
  }

  toMeshes(castsShadow: boolean): Mesh[] {
    const meshes: Mesh[] = [];
    for (const [material, collector] of this.parts) {
      if (collector.isEmpty) continue;
      const mesh = new Mesh(collector.build(), material);
      const isSeeThrough = material.transparent;
      mesh.castShadow = castsShadow && !isSeeThrough;
      mesh.receiveShadow = !isSeeThrough;
      meshes.push(mesh);
    }
    return meshes;
  }
}

/** Frame round three sides (doors) or four sides (windows), set in the wall. */
const addFrame = (parts: GeometryCollector, frame: WallFrame, start: number, end: number, bottom: number, top: number, withBottom: boolean, inwardStart: number, inwardEnd: number) => {
  parts.addWallBox(frame, start, start + FRAME_WIDTH, bottom, top, inwardStart, inwardEnd);
  parts.addWallBox(frame, end - FRAME_WIDTH, end, bottom, top, inwardStart, inwardEnd);
  parts.addWallBox(frame, start + FRAME_WIDTH, end - FRAME_WIDTH, top - FRAME_WIDTH, top, inwardStart, inwardEnd);
  if (withBottom) parts.addWallBox(frame, start + FRAME_WIDTH, end - FRAME_WIDTH, bottom, bottom + FRAME_WIDTH, inwardStart, inwardEnd);
};

/**
 * Builds one door, window, sliding door, ventilator or arch in its wall hole. Products change the look:
 * veneer doors show grain, uPVC is white, aluminium is slim and dark; mesh and grill are added when ticked.
 */
export const buildOpeningMeshes = (opening: EditorOpening, frame: WallFrame, library: MaterialLibrary): Object3D[] => {
  const parts = new PartsByMaterial();
  const start = opening.positionAlongWall;
  const end = start + opening.width;
  const bottom = opening.sillHeight;
  const top = bottom + opening.height;
  const frameMaterial = library.frame(opening.frameColour);
  const glassMaterial = library.glass();
  const metalMaterial = library.metal();

  switch (opening.openingType) {
    case "door": {
      addFrame(parts.collector(frameMaterial), frame, start, end, bottom, top, false, -WALL_THICKNESS_MILLIMETRES - 10, 18);
      const leaf = library.doorLeaf(opening.productType, opening.frameColour).material;
      parts.collector(leaf).addWallBox(frame, start + FRAME_WIDTH, end - FRAME_WIDTH, bottom + 8, top - FRAME_WIDTH, -38, -3);
      const handleAt = end - FRAME_WIDTH - 90;
      parts.collector(metalMaterial).addWallBox(frame, handleAt - 120, handleAt, 1000, 1022, -3, 45);
      parts.collector(metalMaterial).addWallBox(frame, handleAt - 22, handleAt, 960, 1060, -3, 12);
      break;
    }
    case "slidingDoor": {
      const isAluminium = opening.productType === "aluminiumSlidingDoor";
      const panelFrame = isAluminium ? library.frame("#2B2C30") : frameMaterial;
      addFrame(parts.collector(panelFrame), frame, start, end, bottom, top, true, -HALF_WALL - 45, -HALF_WALL + 45);
      const middle = (start + end) / 2;
      const overlap = 40;
      for (const [panelStart, panelEnd, depthCentre] of [
        [start + FRAME_WIDTH, middle + overlap, -HALF_WALL - 18],
        [middle - overlap, end - FRAME_WIDTH, -HALF_WALL + 18],
      ] as const) {
        const profile = isAluminium ? 28 : 55;
        const panelParts = parts.collector(panelFrame);
        panelParts.addWallBox(frame, panelStart, panelStart + profile, bottom + FRAME_WIDTH, top - FRAME_WIDTH, depthCentre - 14, depthCentre + 14);
        panelParts.addWallBox(frame, panelEnd - profile, panelEnd, bottom + FRAME_WIDTH, top - FRAME_WIDTH, depthCentre - 14, depthCentre + 14);
        panelParts.addWallBox(frame, panelStart + profile, panelEnd - profile, top - FRAME_WIDTH - profile, top - FRAME_WIDTH, depthCentre - 14, depthCentre + 14);
        panelParts.addWallBox(frame, panelStart + profile, panelEnd - profile, bottom + FRAME_WIDTH, bottom + FRAME_WIDTH + profile, depthCentre - 14, depthCentre + 14);
        parts.collector(glassMaterial).addWallFace(frame, panelStart + profile, panelEnd - profile, bottom + FRAME_WIDTH + profile, top - FRAME_WIDTH - profile, depthCentre);
      }
      break;
    }
    case "window":
    case "ventilator": {
      const isVentilator = opening.openingType === "ventilator";
      const isAluminium = opening.productType === "aluminiumSliding";
      const windowFrame = isAluminium ? library.frame("#2B2C30") : frameMaterial;
      addFrame(parts.collector(windowFrame), frame, start, end, bottom, top, true, -HALF_WALL - 35, -HALF_WALL + 35);
      // Granite sill inside, projecting into the room.
      parts.collector(library.floor({ finishType: "granite", colour: "#1D1D1F", tileWidth: 600, tileHeight: 1200 }).material).addWallBox(frame, start - 40, end + 40, bottom - 25, bottom, -HALF_WALL, 40);
      if (isVentilator) {
        const slatCount = Math.max(3, Math.round((opening.height - 2 * FRAME_WIDTH) / 90));
        const slatSpacing = (opening.height - 2 * FRAME_WIDTH) / slatCount;
        for (let slat = 0; slat < slatCount; slat += 1) {
          const slatBottom = bottom + FRAME_WIDTH + slat * slatSpacing + slatSpacing * 0.2;
          parts.collector(glassMaterial).addWallBox(frame, start + FRAME_WIDTH, end - FRAME_WIDTH, slatBottom, slatBottom + slatSpacing * 0.65, -HALF_WALL - 4, -HALF_WALL + 4);
        }
      } else {
        const middle = (start + end) / 2;
        parts.collector(windowFrame).addWallBox(frame, middle - 20, middle + 20, bottom + FRAME_WIDTH, top - FRAME_WIDTH, -HALF_WALL - 25, -HALF_WALL + 25);
        parts.collector(glassMaterial).addWallFace(frame, start + FRAME_WIDTH, middle - 20, bottom + FRAME_WIDTH, top - FRAME_WIDTH, -HALF_WALL);
        parts.collector(glassMaterial).addWallFace(frame, middle + 20, end - FRAME_WIDTH, bottom + FRAME_WIDTH, top - FRAME_WIDTH, -HALF_WALL);
      }
      if (opening.hasMosquitoMesh) parts.collector(library.mosquitoMesh()).addWallFace(frame, start + FRAME_WIDTH, end - FRAME_WIDTH, bottom + FRAME_WIDTH, top - FRAME_WIDTH, -HALF_WALL - 30);
      if (opening.hasGrill) {
        const grillMaterial = library.metal("#3A3B3F");
        const barCount = Math.max(2, Math.floor((opening.width - 2 * FRAME_WIDTH) / 120));
        const barSpacing = (opening.width - 2 * FRAME_WIDTH) / (barCount + 1);
        for (let bar = 1; bar <= barCount; bar += 1) {
          const barCentre = start + FRAME_WIDTH + bar * barSpacing;
          parts.collector(grillMaterial).addWallBox(frame, barCentre - 7, barCentre + 7, bottom + FRAME_WIDTH, top - FRAME_WIDTH, -HALF_WALL + 32, -HALF_WALL + 46);
        }
        const railHeight = (bottom + top) / 2;
        parts.collector(grillMaterial).addWallBox(frame, start + FRAME_WIDTH, end - FRAME_WIDTH, railHeight - 10, railHeight + 10, -HALF_WALL + 30, -HALF_WALL + 48);
      }
      break;
    }
    default: {
      // Open arch: a plain plastered opening, or a wooden frame when chosen.
      if (opening.productType === "woodenFrameArch") addFrame(parts.collector(frameMaterial), frame, start, end, bottom, top, false, -WALL_THICKNESS_MILLIMETRES - 10, 18);
    }
  }
  return parts.toMeshes(true);
};

export { PartsByMaterial };
