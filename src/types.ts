export type MeshPattern = 'square' | 'hexagon' | 'circle';

export interface FilterParams {
  width: number;
  length: number;
  meshThickness: number;

  pattern: MeshPattern;
  holeSize: number;
  wallSize: number;

  hasFrame: boolean;
  frameHeight: number;
  frameWall: number;
  /** 0 = mesh at bottom of frame pocket, 1 = mesh at top (prints with mesh elevated in frame) */
  meshVerticalPosition: number;

  ribCount: number;
  ribWidth: number;
  ribHeight: number;

  splitEnabled: boolean;
  bedWidth: number;
  bedLength: number;
}

export const defaultParams: FilterParams = {
  width: 120,
  length: 120,
  meshThickness: 1.2,
  pattern: 'square',
  holeSize: 3,
  wallSize: 1.2,
  hasFrame: true,
  frameHeight: 8,
  frameWall: 4,
  meshVerticalPosition: 1,
  ribCount: 0,
  ribWidth: 2,
  ribHeight: 3,
  splitEnabled: false,
  bedWidth: 220,
  bedLength: 220,
};