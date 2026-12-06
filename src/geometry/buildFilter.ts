import * as THREE from 'three';
import type { FilterParams } from '../types';
import { mergeParts } from './brushes';
import { buildFrameGeometry, frameWallThickness, meshZBottom, outerEdges } from './frame';
import { buildMeshPlateGeometry, globalOpening, layoutHoles, MAX_HOLES, type Rect } from './meshPlate';
import { buildRibsGeometry } from './ribs';
import type { TileSpec } from './split';

export interface BuildResult {
  geometry: THREE.BufferGeometry;
  holeCount: number;
}

/** Mesh bites into the frame so the two volumes connect in the slicer. */
const FRAME_BITE = 0.25;

let cachedKey = '';
let cachedCenters: { x: number; y: number }[] = [];

function holeCentersFor(params: FilterParams): { x: number; y: number }[] {
  const key = [
    params.pattern,
    params.holeSize,
    params.wallSize,
    params.width,
    params.length,
    params.hasFrame,
    params.frameWall,
  ].join('|');
  if (key !== cachedKey) {
    cachedKey = key;
    cachedCenters = layoutHoles(params);
  }
  return cachedCenters;
}

export function buildTileGeometry(params: FilterParams, tile: TileSpec): BuildResult {
  const parts: THREE.BufferGeometry[] = [];
  const edges = outerEdges(tile);
  const wall = frameWallThickness(params);
  const seam = Math.max(0.15, params.wallSize) / 2;

  const inner: Rect = {
    x0: tile.originX + (edges.minX ? wall : 0),
    x1: tile.originX + tile.width - (edges.maxX ? wall : 0),
    y0: tile.originY + (edges.minY ? wall : 0),
    y1: tile.originY + tile.length - (edges.maxY ? wall : 0),
  };
  const holeClip: Rect = {
    x0: inner.x0 + (edges.minX ? 0 : seam),
    x1: inner.x1 - (edges.maxX ? 0 : seam),
    y0: inner.y0 + (edges.minY ? 0 : seam),
    y1: inner.y1 - (edges.maxY ? 0 : seam),
  };
  const solid: Rect = {
    x0: tile.originX + (edges.minX ? Math.max(0, wall - FRAME_BITE) : 0),
    x1: tile.originX + tile.width - (edges.maxX ? Math.max(0, wall - FRAME_BITE) : 0),
    y0: tile.originY + (edges.minY ? Math.max(0, wall - FRAME_BITE) : 0),
    y1: tile.originY + tile.length - (edges.maxY ? Math.max(0, wall - FRAME_BITE) : 0),
  };

  const centers = holeCentersFor(params);
  if (centers.length > MAX_HOLES) {
    throw new Error(
      `Too many holes (${centers.length}). Increase hole size or wall, or reduce the filter size. Limit is ${MAX_HOLES}.`,
    );
  }

  const frame = buildFrameGeometry(params, tile);
  if (frame) parts.push(frame);

  let holeCount = 0;
  const opening = globalOpening(params);
  const openingW = opening.x1 - opening.x0;
  const openingL = opening.y1 - opening.y0;
  if (openingW > 1 && openingL > 1 && solid.x1 - solid.x0 > 1 && solid.y1 - solid.y0 > 1) {
    const mesh = buildMeshPlateGeometry(
      params,
      solid,
      holeClip,
      meshZBottom(params),
      centers,
    );
    parts.push(mesh.geometry);
    holeCount = mesh.holeCount;

    const ribs = buildRibsGeometry(params, solid);
    if (ribs) parts.push(ribs);
  }

  if (parts.length === 0) {
    throw new Error('Filter has no solid volume. Check width, length, and frame wall.');
  }

  const geometry = mergeParts(parts);
  geometry.computeBoundingBox();
  return { geometry, holeCount };
}

export function seatOnBed(geometry: THREE.BufferGeometry): THREE.BufferGeometry {
  geometry.computeBoundingBox();
  const bb = geometry.boundingBox;
  if (!bb) return geometry;
  geometry.translate(-bb.min.x, -bb.min.y, -bb.min.z);
  return geometry;
}