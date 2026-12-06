import './style.css';
import { buildTileGeometry, seatOnBed } from './geometry/buildFilter';
import { mergeParts } from './geometry/brushes';
import { computeTiles } from './geometry/split';
import { computeOpenArea } from './openArea';
import { defaultParams } from './types';
import { downloadBlob, geometryToStlBlob } from './export/stl';
import { buildUi } from './ui';
import { Viewport } from './viewport';

const app = document.querySelector<HTMLDivElement>('#app')!;
const panelHost = document.createElement('div');
const viewportHost = document.createElement('div');
viewportHost.className = 'viewport-wrap';
viewportHost.innerHTML = '<div class="viewport-badge">Drag to orbit · scroll to zoom</div>';
app.append(panelHost, viewportHost);

const viewport = new Viewport(viewportHost);

let rebuildTimer = 0;
let building = false;
let pending = false;

const ui = buildUi(
  {
    root: panelHost,
    onChange: scheduleRebuild,
    onExport: () => void exportTiles(false),
    onExportAll: () => void exportTiles(true),
  },
  defaultParams,
);

function scheduleRebuild(): void {
  updateMeta();
  clearTimeout(rebuildTimer);
  rebuildTimer = window.setTimeout(() => void rebuild(), 180);
}

function updateMeta(): void {
  const params = ui.getParams();
  const open = computeOpenArea(params);
  ui.setOpenArea(open.description, open.percent);
  const tiles = computeTiles(
    params.width,
    params.length,
    params.bedWidth,
    params.bedLength,
    params.splitEnabled,
  );
  if (params.splitEnabled) {
    ui.setSplitInfo(
      `${tiles.length} parts (${tiles[0].cols}×${tiles[0].rows} grid). Each tile ≈ ${tiles[0].width.toFixed(1)}×${tiles[0].length.toFixed(1)} mm.`,
    );
  } else {
    ui.setSplitInfo('Single STL covering full filter.');
  }
}

async function rebuild(): Promise<void> {
  if (building) {
    pending = true;
    return;
  }
  building = true;
  const params = ui.getParams();
  ui.setStatus('Building mesh…');
  await new Promise((resolve) => {
    requestAnimationFrame(() => resolve(undefined));
  });

  const tiles = computeTiles(
    params.width,
    params.length,
    params.bedWidth,
    params.bedLength,
    params.splitEnabled,
  );

  try {
    const started = performance.now();
    const previewGeoms: import('three').BufferGeometry[] = [];
    let holeCount = 0;
    const gap = params.splitEnabled && tiles.length > 1 ? 8 : 0;
    for (const tile of tiles) {
      const built = buildTileGeometry(params, tile);
      if (gap) built.geometry.translate(tile.col * gap, tile.row * gap, 0);
      previewGeoms.push(built.geometry);
      holeCount += built.holeCount;
    }
    const merged = mergeParts(previewGeoms);
    viewport.setGeometry(merged);
    const ms = Math.round(performance.now() - started);
    const open = computeOpenArea(params);
    const holeArea = areaOfOneHole(params);
    const footprint = Math.max(0.01, params.width * params.length);
    const actual = (100 * holeCount * holeArea) / footprint;
    ui.setOpenArea(
      `${open.description} · ${holeCount} holes · ${actual.toFixed(1)}% of footprint`,
      open.percent,
    );
    ui.setStatus(`Ready · ${tiles.length} part(s) · ${ms} ms`);
  } catch (e) {
    console.error(e);
    const message = e instanceof Error ? e.message : 'Build failed';
    ui.setStatus(message);
    viewport.setGeometry(null);
  }

  building = false;
  if (pending) {
    pending = false;
    void rebuild();
  }
}

async function exportTiles(allParts: boolean): Promise<void> {
  try {
    await exportTilesUnchecked(allParts);
  } catch (e) {
    console.error(e);
    ui.setStatus(e instanceof Error ? e.message : 'Export failed');
  }
}

async function exportTilesUnchecked(allParts: boolean): Promise<void> {
  const params = ui.getParams();
  const fullTile = computeTiles(
    params.width,
    params.length,
    params.bedWidth,
    params.bedLength,
    false,
  )[0];
  const splitTiles = computeTiles(
    params.width,
    params.length,
    params.bedWidth,
    params.bedLength,
    true,
  );

  if (!params.splitEnabled || !allParts) {
    ui.setStatus('Exporting STL…');
    const { geometry } = buildTileGeometry(params, fullTile);
    seatOnBed(geometry);
    const blob = geometryToStlBlob(geometry, 'dust-filter');
    downloadBlob(blob, 'dust-filter.stl');
    ui.setStatus('Downloaded dust-filter.stl');
    return;
  }

  ui.setStatus(`Exporting ${splitTiles.length} STL file(s)…`);
  for (const tile of splitTiles) {
    const { geometry } = buildTileGeometry(params, tile);
    seatOnBed(geometry);
    const blob = geometryToStlBlob(geometry, tile.label);
    downloadBlob(blob, `dust-filter_${tile.label}.stl`);
    await new Promise((r) => setTimeout(r, 120));
  }
  ui.setStatus(`Downloaded ${splitTiles.length} file(s).`);
}

function areaOfOneHole(params: { pattern: string; holeSize: number }): number {
  const hole = Math.max(0.2, params.holeSize);
  if (params.pattern === 'circle') return Math.PI * (hole / 2) * (hole / 2);
  if (params.pattern === 'hexagon') return (Math.sqrt(3) / 2) * hole * hole;
  return hole * hole;
}

updateMeta();
void rebuild();