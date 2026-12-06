import type { FilterParams, MeshPattern } from './types';

export interface OpenAreaResult {
  percent: number;
  pitch: number;
  description: string;
}

/** Open-area estimates for the repeating cell (ignores edge truncation). */
export function computeOpenArea(params: FilterParams): OpenAreaResult {
  const { pattern, holeSize, wallSize } = params;
  const hole = Math.max(0.01, holeSize);
  const wall = Math.max(0.01, wallSize);

  switch (pattern) {
    case 'square': {
      const pitch = hole + wall;
      const pct = (100 * (hole * hole)) / (pitch * pitch);
      return {
        percent: pct,
        pitch,
        description: `Square cells: ${hole.toFixed(2)} mm hole, ${wall.toFixed(2)} mm wall`,
      };
    }
    case 'circle': {
      const pitch = hole + wall;
      const r = hole / 2;
      const pct = (100 * Math.PI * r * r) / (pitch * pitch);
      return {
        percent: pct,
        pitch,
        description: `Round holes: Ø${hole.toFixed(2)} mm on ${pitch.toFixed(2)} mm pitch`,
      };
    }
    case 'hexagon': {
      // Flat-to-flat opening; strut is the gap between neighboring flats.
      // Hex area / cell area simplifies to hole² / pitch².
      const pitch = hole + wall;
      const pct = (100 * hole * hole) / (pitch * pitch);
      return {
        percent: pct,
        pitch,
        description: `Hex cells: ${hole.toFixed(2)} mm flat-to-flat, ${wall.toFixed(2)} mm wall`,
      };
    }
    default:
      return { percent: 0, pitch: 0, description: '' };
  }
}

export function formatPatternLabel(pattern: MeshPattern): string {
  switch (pattern) {
    case 'square':
      return 'Square grid';
    case 'hexagon':
      return 'Honeycomb';
    case 'circle':
      return 'Round holes';
  }
}