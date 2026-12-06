import * as THREE from 'three';

/**
 * Binary STL writer for BufferGeometry (triangles only).
 */
export function geometryToStlBlob(geometry: THREE.BufferGeometry, name = 'filter'): Blob {
  const geo = geometry.index ? geometry.toNonIndexed() : geometry.clone();
  geo.computeVertexNormals();

  const pos = geo.getAttribute('position');
  const triCount = pos.count / 3;
  const bufferLength = 84 + triCount * 50;
  const buffer = new ArrayBuffer(bufferLength);
  const view = new DataView(buffer);
  const encoder = new TextEncoder();

  const header = encoder.encode(name.padEnd(80, ' ').slice(0, 80));
  new Uint8Array(buffer, 0, 80).set(header);
  view.setUint32(80, triCount, true);

  let offset = 84;
  const vA = new THREE.Vector3();
  const vB = new THREE.Vector3();
  const vC = new THREE.Vector3();
  const cb = new THREE.Vector3();
  const ab = new THREE.Vector3();

  for (let i = 0; i < triCount; i++) {
    const i3 = i * 9;
    vA.fromArray(pos.array, i3);
    vB.fromArray(pos.array, i3 + 3);
    vC.fromArray(pos.array, i3 + 6);
    cb.subVectors(vC, vB);
    ab.subVectors(vA, vB);
    cb.cross(ab).normalize();

    view.setFloat32(offset, cb.x, true);
    view.setFloat32(offset + 4, cb.y, true);
    view.setFloat32(offset + 8, cb.z, true);
    offset += 12;

    for (let v = 0; v < 3; v++) {
      const base = i3 + v * 3;
      view.setFloat32(offset, pos.array[base], true);
      view.setFloat32(offset + 4, pos.array[base + 1], true);
      view.setFloat32(offset + 8, pos.array[base + 2], true);
      offset += 12;
    }

    view.setUint16(offset, 0, true);
    offset += 2;
  }

  return new Blob([buffer], { type: 'application/octet-stream' });
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}