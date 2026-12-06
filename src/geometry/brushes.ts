import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export function boxGeometry(
  sx: number,
  sy: number,
  sz: number,
  cx = 0,
  cy = 0,
  cz = 0,
): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(Math.max(sx, 0.01), Math.max(sy, 0.01), Math.max(sz, 0.01));
  g.translate(cx, cy, cz);
  return g;
}

/**
 * BoxGeometry is indexed; extruded meshes are not. Merge only works when
 * every part has the same attributes, so reduce each solid to raw triangles.
 */
function toTriangles(geometry: THREE.BufferGeometry): THREE.BufferGeometry {
  const source = geometry.index ? geometry.toNonIndexed() : geometry;
  const triangles = new THREE.BufferGeometry();
  triangles.setAttribute('position', source.getAttribute('position').clone());
  if (source !== geometry) source.dispose();
  geometry.dispose();
  return triangles;
}

/** Merge solid parts into one triangle mesh. */
export function mergeParts(geoms: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const prepared = geoms.filter((g) => g).map(toTriangles);
  if (prepared.length === 0) throw new Error('Nothing to merge');
  const merged = prepared.length === 1 ? prepared[0] : mergeGeometries(prepared, false);
  if (!merged) throw new Error('Failed to merge geometries');
  for (const geometry of prepared) {
    if (geometry !== merged) geometry.dispose();
  }
  merged.computeVertexNormals();
  return merged;
}