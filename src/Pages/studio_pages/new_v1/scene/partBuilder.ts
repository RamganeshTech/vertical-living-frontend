// partBuilder.ts 
import { CylinderGeometry, Euler, Group, Matrix4, Mesh, Quaternion, SphereGeometry, Vector3 } from "three";
import type { BufferGeometry, Material } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { GeometryCollector, METRES_PER_MILLIMETRE, wallFrameFor } from "./wallGeometry";

/** A frame where "along" is x, "inward" is z and the origin is 0: boxes in mm become geometry in metres with mm UVs. */
const LOCAL_FRAME = wallFrameFor("A", 0, 0);

/**
 * Builds one object from boxes, cylinders and spheres given in millimetres (x right, y up, z towards the front),
 * then merges everything into one mesh per material. Boxes get UVs in mm, so textured finishes show at real size.
 */
export class PartBuilder {
  private readonly boxes = new Map<Material, GeometryCollector>();
  private readonly shapes = new Map<Material, BufferGeometry[]>();
  private readonly seeThrough = new Set<Material>();

  /** An axis-aligned box from (x0, y0, z0) to (x1, y1, z1), in mm. */
  box(material: Material, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): void {
    if (x1 - x0 <= 0 || y1 - y0 <= 0 || z1 - z0 <= 0) return;
    const collector = this.boxes.get(material) ?? new GeometryCollector();
    collector.addWallBox(LOCAL_FRAME, x0, x1, y0, y1, z0, z1);
    this.boxes.set(material, collector);
  }

  /** A flat face facing +z at depth z (glass, mirrors, screens). */
  frontFace(material: Material, x0: number, x1: number, y0: number, y1: number, z: number): void {
    const collector = this.boxes.get(material) ?? new GeometryCollector();
    collector.addWallFace(LOCAL_FRAME, x0, x1, y0, y1, z);
    this.boxes.set(material, collector);
    if (material.transparent) this.seeThrough.add(material);
  }

  private addShape(material: Material, geometry: BufferGeometry, centre: [number, number, number], rotation: [number, number, number], scale: [number, number, number]): void {
    const matrix = new Matrix4().compose(
      new Vector3(centre[0] * METRES_PER_MILLIMETRE, centre[1] * METRES_PER_MILLIMETRE, centre[2] * METRES_PER_MILLIMETRE),
      new Quaternion().setFromEuler(new Euler(rotation[0], rotation[1], rotation[2])),
      new Vector3(scale[0], scale[1], scale[2])
    );
    geometry.applyMatrix4(matrix);
    const list = this.shapes.get(material) ?? [];
    list.push(geometry);
    this.shapes.set(material, list);
  }

  /** A cylinder (or cone) standing along y, centred at `centre` (mm). `rotation` in radians turns it. */
  cylinder(material: Material, radiusTop: number, radiusBottom: number, height: number, centre: [number, number, number], rotation: [number, number, number] = [0, 0, 0], segments = 20): void {
    const geometry = new CylinderGeometry(radiusTop * METRES_PER_MILLIMETRE, radiusBottom * METRES_PER_MILLIMETRE, height * METRES_PER_MILLIMETRE, segments, 1);
    this.addShape(material, geometry, centre, rotation, [1, 1, 1]);
  }

  /** An ellipsoid with radii (mm) along x, y, z, optionally turned (radians). */
  ellipsoid(material: Material, radii: [number, number, number], centre: [number, number, number], segments = 16, rotation: [number, number, number] = [0, 0, 0]): void {
    const geometry = new SphereGeometry(METRES_PER_MILLIMETRE, segments, Math.max(8, Math.round(segments * 0.75)));
    this.addShape(material, geometry, centre, rotation, radii);
  }

  /** One mesh per material; geometry is merged, so a furnished room stays light to draw. */
  build(castsShadow = true): Group {
    const group = new Group();
    const allMaterials = new Set<Material>([...this.boxes.keys(), ...this.shapes.keys()]);
    for (const material of allMaterials) {
      const pieces: BufferGeometry[] = [];
      const collector = this.boxes.get(material);
      if (collector && !collector.isEmpty) pieces.push(collector.build());
      pieces.push(...(this.shapes.get(material) ?? []));
      if (pieces.length === 0) continue;
      let merged: BufferGeometry | null = pieces[0];
      if (pieces.length > 1) {
        // mergeGeometries needs every piece indexed the same way, so all are made non-indexed first.
        const flatPieces = pieces.map((piece) => (piece.index ? piece.toNonIndexed() : piece));
        merged = mergeGeometries(flatPieces, false);
        for (const piece of new Set([...pieces, ...flatPieces])) piece.dispose();
      }
      if (!merged) continue;
      const mesh = new Mesh(merged, material);
      const isSeeThrough = this.seeThrough.has(material) || material.transparent;
      mesh.castShadow = castsShadow && !isSeeThrough;
      mesh.receiveShadow = !isSeeThrough;
      group.add(mesh);
    }
    return group;
  }
}
