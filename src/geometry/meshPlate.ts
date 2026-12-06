import * as THREE from 'three';
import type { FilterParams } from '../types';
import { frameWallThickness } from './frame';

/** Above this, extrusion triangulates long enough to freeze the tab. */
export const MAX_HOLES = 20000;

export interface MeshPlateResult {
  geometry: THREE.BufferGeometry;
  holeCount: number;
}

export interface Rect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** Opening inside the outer frame, shared by every tile so the pattern stays continuous. */
export function globalOpening(params: FilterParams): Rect {
  const wall = frameWallThickness(params);
  return {
    x0: wall,
    y0: wall,
    x1: params.width - wall,
    y1: params.length - wall,
  };
}

export function layoutHoles(params: FilterParams): { x: number; y: number }[] {
  const hole = Math.max(0.2, params.holeSize);
  const wall = Math.max(0.15, params.wallSize);
  const opening = globalOpening(params);
  const w = opening.x1 - opening.x0;
  const l = opening.y1 - opening.y0;
  if (w < hole || l < hole) return [];
  return holeCenters(params.pattern, opening.x0, opening.y0, w, l, hole, wall);
}

export function buildMeshPlateGeometry(
  params: FilterParams,
  solid: Rect,
  holeClip: Rect,
  zBottom: number,
  centers: { x: number; y: number }[],
): MeshPlateResult {
  const hole = Math.max(0.2, params.holeSize);
  const thickness = Math.max(0.2, params.meshThickness);
  const width = solid.x1 - solid.x0;
  const length = solid.y1 - solid.y0;
  if (width < 0.4 || length < 0.4) {
    throw new Error('Mesh opening is too small. Reduce the frame wall or increase the filter size.');
  }

  const kept = centers.filter((c) => holeFits(params.pattern, c, hole, holeClip));

  const shape = new THREE.Shape();
  shape.moveTo(solid.x0, solid.y0);
  shape.lineTo(solid.x1, solid.y0);
  shape.lineTo(solid.x1, solid.y1);
  shape.lineTo(solid.x0, solid.y1);
  shape.closePath();
  for (const c of kept) shape.holes.push(holePath(params.pattern, c.x, c.y, hole));

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: false,
    curveSegments: params.pattern === 'circle' ? 10 : 1,
  });
  geometry.translate(0, 0, zBottom);
  return { geometry, holeCount: kept.length };
}

function holeFits(
  pattern: FilterParams['pattern'],
  c: { x: number; y: number },
  hole: number,
  rect: Rect,
): boolean {
  const hx = hole / 2;
  const hy = pattern === 'hexagon' ? hole / Math.sqrt(3) : hole / 2;
  return c.x - hx >= rect.x0 && c.x + hx <= rect.x1 && c.y - hy >= rect.y0 && c.y + hy <= rect.y1;
}

function holeCenters(
  pattern: FilterParams['pattern'],
  x0: number,
  y0: number,
  w: number,
  l: number,
  hole: number,
  wall: number,
): { x: number; y: number }[] {
  if (pattern === 'hexagon') return hexCenters(x0, y0, w, l, hole, wall);
  const xs = axisCenters(x0, w, hole, wall);
  const ys = axisCenters(y0, l, hole, wall);
  const pts: { x: number; y: number }[] = [];
  for (const x of xs) {
    for (const y of ys) pts.push({ x, y });
  }
  return pts;
}

/** Centers for one axis, pattern centered, with at least `wall` of material at each edge. */
function axisCenters(origin: number, size: number, hole: number, wall: number): number[] {
  const pitch = hole + wall;
  const n = Math.floor((size - wall) / pitch + 1e-9);
  if (n < 1) return [];
  const used = n * hole + (n + 1) * wall;
  const start = origin + (size - used) / 2 + wall + hole / 2;
  const out: number[] = [];
  for (let i = 0; i < n; i++) out.push(start + i * pitch);
  return out;
}

function hexCenters(
  x0: number,
  y0: number,
  w: number,
  l: number,
  hole: number,
  wall: number,
): { x: number; y: number }[] {
  const d = hole + wall;
  const rowH = (d * Math.sqrt(3)) / 2;
  const radius = hole / Math.sqrt(3);
  const minX = x0 + wall + hole / 2;
  const maxX = x0 + w - wall - hole / 2;
  const minY = y0 + wall + radius;
  const maxY = y0 + l - wall - radius;
  if (minX > maxX + 1e-6 || minY > maxY + 1e-6) return [];

  const nRows = Math.floor((maxY - minY) / rowH + 1e-6) + 1;
  const yStart = (minY + maxY) / 2 - ((nRows - 1) * rowH) / 2;
  const nCols = Math.floor((maxX - minX) / d + 1e-6) + 1;
  const evenStart = (minX + maxX) / 2 - ((nCols - 1) * d) / 2;

  const pts: { x: number; y: number }[] = [];
  for (let row = 0; row < nRows; row++) {
    const cy = yStart + row * rowH;
    const shift = row % 2 === 0 ? 0 : d / 2;
    for (let col = -1; col <= nCols; col++) {
      const cx = evenStart + shift + col * d;
      if (cx >= minX - 1e-4 && cx <= maxX + 1e-4) pts.push({ x: cx, y: cy });
    }
  }
  return pts;
}

function holePath(
  pattern: FilterParams['pattern'],
  cx: number,
  cy: number,
  hole: number,
): THREE.Path {
  const path = new THREE.Path();
  if (pattern === 'circle') {
    path.absarc(cx, cy, hole / 2, 0, Math.PI * 2, true);
    return path;
  }
  if (pattern === 'hexagon') {
    const radius = hole / Math.sqrt(3);
    for (let i = 0; i < 6; i++) {
      const a = Math.PI / 2 - i * (Math.PI / 3);
      const x = cx + radius * Math.cos(a);
      const y = cy + radius * Math.sin(a);
      if (i === 0) path.moveTo(x, y);
      else path.lineTo(x, y);
    }
    path.closePath();
    return path;
  }
  const h = hole / 2;
  path.moveTo(cx - h, cy - h);
  path.lineTo(cx + h, cy - h);
  path.lineTo(cx + h, cy + h);
  path.lineTo(cx - h, cy + h);
  path.closePath();
  return path;
}