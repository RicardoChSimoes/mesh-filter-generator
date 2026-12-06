import * as THREE from 'three';
import type { FilterParams } from '../types';
import { boxGeometry, mergeParts } from './brushes';
import type { TileSpec } from './split';

export interface OuterEdges {
  minX: boolean;
  maxX: boolean;
  minY: boolean;
  maxY: boolean;
}

export function outerEdges(tile: TileSpec): OuterEdges {
  return {
    minX: tile.col === 0,
    maxX: tile.col === tile.cols - 1,
    minY: tile.row === 0,
    maxY: tile.row === tile.rows - 1,
  };
}

export function frameWallThickness(params: FilterParams): number {
  return params.hasFrame ? Math.max(0.4, params.frameWall) : 0;
}

export function buildFrameGeometry(
  params: FilterParams,
  tile: TileSpec,
): THREE.BufferGeometry | null {
  if (!params.hasFrame) return null;

  const height = Math.max(0.4, params.frameHeight);
  const wall = frameWallThickness(params);
  const edges = outerEdges(tile);
  if (!edges.minX && !edges.maxX && !edges.minY && !edges.maxY) return null;

  const x0 = tile.originX;
  const y0 = tile.originY;
  const x1 = tile.originX + tile.width;
  const y1 = tile.originY + tile.length;
  const allSides = edges.minX && edges.maxX && edges.minY && edges.maxY;

  if (allSides && tile.width > wall * 2 + 0.2 && tile.length > wall * 2 + 0.2) {
    const shape = new THREE.Shape();
    shape.moveTo(x0, y0);
    shape.lineTo(x1, y0);
    shape.lineTo(x1, y1);
    shape.lineTo(x0, y1);
    shape.closePath();
    const opening = new THREE.Path();
    opening.moveTo(x0 + wall, y0 + wall);
    opening.lineTo(x1 - wall, y0 + wall);
    opening.lineTo(x1 - wall, y1 - wall);
    opening.lineTo(x0 + wall, y1 - wall);
    opening.closePath();
    shape.holes.push(opening);
    return new THREE.ExtrudeGeometry(shape, {
      depth: height,
      bevelEnabled: false,
      curveSegments: 1,
    });
  }

  const parts: THREE.BufferGeometry[] = [];
  const cz = height / 2;
  if (edges.minY) {
    parts.push(boxGeometry(tile.width, wall, height, (x0 + x1) / 2, y0 + wall / 2, cz));
  }
  if (edges.maxY) {
    parts.push(boxGeometry(tile.width, wall, height, (x0 + x1) / 2, y1 - wall / 2, cz));
  }

  const overlap = 0.2;
  const sideY0 = y0 + (edges.minY ? wall - overlap : 0);
  const sideY1 = y1 - (edges.maxY ? wall - overlap : 0);
  const sideLen = sideY1 - sideY0;
  if (sideLen > 0.2) {
    if (edges.minX) {
      parts.push(boxGeometry(wall, sideLen, height, x0 + wall / 2, (sideY0 + sideY1) / 2, cz));
    }
    if (edges.maxX) {
      parts.push(boxGeometry(wall, sideLen, height, x1 - wall / 2, (sideY0 + sideY1) / 2, cz));
    }
  }

  if (parts.length === 0) return null;
  return mergeParts(parts);
}

/** Z of the mesh bottom. 1 = flush with the top of the frame (prints last, bridges the opening). */
export function meshZBottom(params: FilterParams): number {
  const { hasFrame, frameHeight, meshThickness, meshVerticalPosition } = params;
  if (!hasFrame) return 0;
  const travel = Math.max(0, frameHeight - Math.max(0.2, meshThickness));
  return travel * THREE.MathUtils.clamp(meshVerticalPosition, 0, 1);
}