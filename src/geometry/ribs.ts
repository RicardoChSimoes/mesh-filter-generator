import * as THREE from 'three';
import type { FilterParams } from '../types';
import { boxGeometry, mergeParts } from './brushes';
import { meshZBottom } from './frame';
import { globalOpening, type Rect } from './meshPlate';

const BITE = 0.2;

export function buildRibsGeometry(
  params: FilterParams,
  meshSolid: Rect,
): THREE.BufferGeometry | null {
  const { ribCount, ribWidth, ribHeight, meshThickness } = params;
  if (ribCount <= 0 || ribHeight <= 0 || ribWidth <= 0) return null;

  const opening = globalOpening(params);
  const openingW = opening.x1 - opening.x0;
  if (openingW < 1) return null;

  const zMesh = meshZBottom(params);
  const thickness = Math.max(0.2, meshThickness);
  const gapBelow = zMesh;
  const bite = Math.min(BITE, thickness * 0.4);

  let zBottom: number;
  let height: number;
  if (gapBelow >= 0.4) {
    const drop = Math.min(ribHeight, gapBelow);
    zBottom = zMesh - drop;
    height = drop + bite;
  } else {
    zBottom = zMesh + thickness - bite;
    height = ribHeight + bite;
  }

  const width = Math.min(ribWidth, openingW);
  const span = Math.max(0, openingW - width);
  const meshLen = meshSolid.y1 - meshSolid.y0;
  const boxes: THREE.BufferGeometry[] = [];

  for (let i = 0; i < ribCount; i++) {
    const t = ribCount === 1 ? 0.5 : i / (ribCount - 1);
    const cx = opening.x0 + width / 2 + span * t;
    const clipX0 = Math.max(cx - width / 2, meshSolid.x0);
    const clipX1 = Math.min(cx + width / 2, meshSolid.x1);
    const clipped = clipX1 - clipX0;
    if (clipped < 0.2 || meshLen < 0.2) continue;
    boxes.push(
      boxGeometry(
        clipped,
        meshLen,
        height,
        (clipX0 + clipX1) / 2,
        (meshSolid.y0 + meshSolid.y1) / 2,
        zBottom + height / 2,
      ),
    );
  }

  if (boxes.length === 0) return null;
  return mergeParts(boxes);
}