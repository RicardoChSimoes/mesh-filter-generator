import type { FilterParams, MeshPattern } from './types';

type ParamKey = keyof FilterParams;

export interface UiBindings {
  root: HTMLElement;
  onChange: () => void;
  onExport: () => void;
  onExportAll: () => void;
}

export function buildUi(bindings: UiBindings, initial: FilterParams): {
  getParams: () => FilterParams;
  setOpenArea: (text: string, percent: number) => void;
  setStatus: (text: string) => void;
  setSplitInfo: (text: string) => void;
} {
  const state = { ...initial };
  const inputs = new Map<ParamKey, HTMLInputElement | HTMLSelectElement>();

  bindings.root.innerHTML = `
    <aside class="panel">
      <header class="panel__head">
        <h1>Mesh Filter Generator</h1>
        <p>Parametric dust filters for FDM — export STL, split for your bed.</p>
      </header>

      <section class="block">
        <h2>Overall size <span class="unit">mm</span></h2>
        ${numRow('width', 'Width', state.width)}
        ${numRow('length', 'Length', state.length)}
        ${numRow('meshThickness', 'Mesh thickness', state.meshThickness)}
      </section>

      <section class="block">
        <h2>Mesh pattern</h2>
        <label class="field">
          <span>Shape</span>
          <select data-key="pattern">
            <option value="square">Square grid</option>
            <option value="hexagon">Honeycomb</option>
            <option value="circle">Round holes</option>
          </select>
        </label>
        ${numRow('holeSize', 'Hole size', state.holeSize, 'Flat-to-flat for hex')}
        ${numRow('wallSize', 'Wall / strut', state.wallSize)}
        <div class="open-area" id="open-area">
          <span class="open-area__label">Open area</span>
          <strong class="open-area__value" id="open-pct">—</strong>
          <p class="open-area__detail" id="open-detail"></p>
        </div>
      </section>

      <section class="block">
        <h2>Frame</h2>
        <label class="field checkbox">
          <input type="checkbox" data-key="hasFrame" ${state.hasFrame ? 'checked' : ''} />
          <span>Include frame</span>
        </label>
        <div id="frame-fields">
          ${numRow('frameHeight', 'Frame height', state.frameHeight)}
          ${numRow('frameWall', 'Frame wall', state.frameWall)}
          <label class="field">
            <span>Mesh height in frame</span>
            <input type="range" data-key="meshVerticalPosition" min="0" max="1" step="0.05" value="${state.meshVerticalPosition}" />
            <small>Top (1) = mesh sits high in frame — print frame on bed, mesh bridges upward with minimal support.</small>
          </label>
        </div>
      </section>

      <section class="block">
        <h2>Ribs</h2>
        ${numRow('ribCount', 'Number of ribs', state.ribCount, '0 = none, evenly spaced along width')}
        ${numRow('ribWidth', 'Rib width', state.ribWidth)}
        ${numRow('ribHeight', 'Rib height', state.ribHeight, 'Below mesh underside')}
      </section>

      <section class="block">
        <h2>Split for print bed</h2>
        <label class="field checkbox">
          <input type="checkbox" data-key="splitEnabled" ${state.splitEnabled ? 'checked' : ''} />
          <span>Split into tiles</span>
        </label>
        <div id="split-fields">
          ${numRow('bedWidth', 'Bed width', state.bedWidth)}
          ${numRow('bedLength', 'Bed length', state.bedLength)}
          <p class="hint" id="split-info"></p>
        </div>
      </section>

      <section class="block actions">
        <button type="button" class="btn primary" id="btn-export">Export STL</button>
        <button type="button" class="btn" id="btn-export-all">Export all parts</button>
        <p class="status" id="status">Ready</p>
      </section>

      <footer class="panel__foot">
        <p>Print tip: place the <strong>frame flange on the bed</strong>. With mesh at the top of the pocket, holes stay vertical through the mesh thickness.</p>
      </footer>
    </aside>
  `;

  bindings.root.querySelectorAll('[data-key]').forEach((el) => {
    const key = (el as HTMLElement).dataset.key as ParamKey;
    if (el instanceof HTMLInputElement) {
      if (el.type === 'checkbox') {
        el.addEventListener('change', () => {
          (state as Record<string, unknown>)[key] = el.checked;
          updateVisibility();
          bindings.onChange();
        });
      } else if (el.type === 'range') {
        inputs.set(key, el);
        el.addEventListener('input', () => {
          (state as Record<string, unknown>)[key] = parseFloat(el.value);
          bindings.onChange();
        });
      } else {
        inputs.set(key, el);
        el.addEventListener('change', () => {
          (state as Record<string, unknown>)[key] = parseFloat(el.value);
          bindings.onChange();
        });
      }
    } else if (el instanceof HTMLSelectElement) {
      inputs.set(key, el);
      el.addEventListener('change', () => {
        state.pattern = el.value as MeshPattern;
        bindings.onChange();
      });
    }
  });

  (bindings.root.querySelector('#btn-export') as HTMLButtonElement).onclick =
    () => bindings.onExport();
  (bindings.root.querySelector('#btn-export-all') as HTMLButtonElement).onclick =
    () => bindings.onExportAll();

  function updateVisibility(): void {
    const frame = bindings.root.querySelector('#frame-fields') as HTMLElement;
    frame.style.opacity = state.hasFrame ? '1' : '0.4';
    frame.style.pointerEvents = state.hasFrame ? 'auto' : 'none';
    const split = bindings.root.querySelector('#split-fields') as HTMLElement;
    split.style.opacity = state.splitEnabled ? '1' : '0.4';
  }
  updateVisibility();

  return {
    getParams: () => ({ ...state }),
    setOpenArea: (detail, percent) => {
      const pct = bindings.root.querySelector('#open-pct')!;
      const det = bindings.root.querySelector('#open-detail')!;
      pct.textContent = `${percent.toFixed(1)}%`;
      det.textContent = detail;
    },
    setStatus: (text) => {
      (bindings.root.querySelector('#status') as HTMLElement).textContent = text;
    },
    setSplitInfo: (text) => {
      (bindings.root.querySelector('#split-info') as HTMLElement).textContent = text;
    },
  };

  function numRow(
    key: ParamKey,
    label: string,
    value: number,
    hint?: string,
  ): string {
    return `
      <label class="field">
        <span>${label}</span>
        <input type="number" data-key="${key}" min="0" step="0.1" value="${value}" />
        ${hint ? `<small>${hint}</small>` : ''}
      </label>
    `;
  }
}
