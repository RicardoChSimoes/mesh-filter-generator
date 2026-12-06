export interface TileSpec {
  index: number;
  col: number;
  row: number;
  cols: number;
  rows: number;
  originX: number;
  originY: number;
  width: number;
  length: number;
  label: string;
}

export function computeTiles(
  totalW: number,
  totalL: number,
  bedW: number,
  bedL: number,
  enabled: boolean,
): TileSpec[] {
  if (!enabled || bedW <= 0 || bedL <= 0) {
    return [
      {
        index: 0,
        col: 0,
        row: 0,
        cols: 1,
        rows: 1,
        originX: 0,
        originY: 0,
        width: totalW,
        length: totalL,
        label: 'full',
      },
    ];
  }

  const cols = Math.max(1, Math.ceil(totalW / bedW));
  const rows = Math.max(1, Math.ceil(totalL / bedL));
  const tileW = totalW / cols;
  const tileL = totalL / rows;
  const tiles: TileSpec[] = [];
  let index = 0;
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      tiles.push({
        index,
        col,
        row,
        cols,
        rows,
        originX: col * tileW,
        originY: row * tileL,
        width: tileW,
        length: tileL,
        label: `part_${col + 1}x${row + 1}_of_${cols}x${rows}`,
      });
      index++;
    }
  }
  return tiles;
}