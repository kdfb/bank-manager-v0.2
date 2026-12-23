import type { PrototypeContext, PrototypeDefinition, PrototypeHandle } from '../../core/engine/types.ts';
import { PALETTE, TILE_SIZE, VIRTUAL_HEIGHT, VIRTUAL_WIDTH } from '../../core/theme/palette.ts';
import { FloorFlowRenderer, type OverlayFlags } from './renderer.ts';
import {
  FIXTURE_SPECS,
  GRID_ORIGIN_X,
  GRID_ORIGIN_Y,
  LAYOUT_PRESETS,
  TOOL_ORDER,
  FloorFlowSim,
  worldToGrid,
  type BuildTool,
  type GridPoint,
  type PresetId,
} from './sim.ts';

const P3_STATE_KEY = 'bm_v02_p3_state';

interface StoredP3State {
  sim?: unknown;
  tool?: BuildTool;
  overlays?: Partial<OverlayFlags>;
}

function saveP3State(sim: FloorFlowSim, tool: BuildTool, overlays: OverlayFlags): void {
  try {
    localStorage.setItem(P3_STATE_KEY, JSON.stringify({ sim: sim.toSnapshot(), tool, overlays }));
  } catch {
    // Ignore storage errors.
  }
}

function loadP3State(sim: FloorFlowSim): { tool: BuildTool; overlays: OverlayFlags } {
  const defaults: { tool: BuildTool; overlays: OverlayFlags } = {
    tool: 'teller',
    overlays: { grid: true, flow: true, safety: false, comfort: false },
  };
  try {
    const raw = localStorage.getItem(P3_STATE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as StoredP3State;
    if (parsed.sim) sim.loadSnapshot(parsed.sim);
    const tool = parsed.tool && TOOL_ORDER.includes(parsed.tool) ? parsed.tool : defaults.tool;
    const overlays: OverlayFlags = {
      grid: typeof parsed.overlays?.grid === 'boolean' ? parsed.overlays.grid : defaults.overlays.grid,
      flow: typeof parsed.overlays?.flow === 'boolean' ? parsed.overlays.flow : defaults.overlays.flow,
      safety: typeof parsed.overlays?.safety === 'boolean' ? parsed.overlays.safety : defaults.overlays.safety,
      comfort: typeof parsed.overlays?.comfort === 'boolean' ? parsed.overlays.comfort : defaults.overlays.comfort,
    };
    return { tool, overlays };
  } catch {
    return defaults;
  }
}

function mountFloorFlow(context: PrototypeContext): PrototypeHandle {
  const { surface, input, sfx, onExit } = context;
  const sim = new FloorFlowSim(1855);
  const restored = loadP3State(sim);
  const renderer = new FloorFlowRenderer();
  const uiLayer = document.getElementById('ui-layer');

  let selectedTool: BuildTool = restored.tool;
  const overlays: OverlayFlags = { ...restored.overlays };
  let showPresets = false;
  let hoverTile: GridPoint | null = null;
  let hudRefreshTimer = 0;

  const hud = document.createElement('div');
  hud.className = 'sandbox-hud p3-hud';

  const presetWrap = document.createElement('div');
  presetWrap.className = 'p3-preset-wrap';

  const dock = document.createElement('div');
  dock.className = 'p3-dock';

  sim.onEvent = (ev) => {
    if (ev.kind === 'serve') {
      sfx.playCoin();
      renderer.pushPopup(ev.text, ev.x, ev.y, PALETTE.goldShine);
    } else if (ev.kind === 'walkout') {
      sfx.playGrumble();
      renderer.pushPopup(ev.text, ev.x, ev.y, '#f28b82');
    } else if (ev.kind === 'refill') {
      sfx.playVault();
      renderer.pushPopup(ev.text, ev.x, ev.y, '#9ae6b4');
    }
  };

  const persist = (): void => {
    saveP3State(sim, selectedTool, overlays);
  };

  const renderHud = (): void => {
    const m = sim.metrics;
    const tripLabel = m.safeCount === 0 ? '--' : `${m.avgVaultTrip}t`;
    const safetyClass = m.safetyPct >= 80 ? 'p3-good' : m.safetyPct >= 50 ? 'p3-mid' : 'p3-risk';

    hud.innerHTML = `
      <div class="hud-left">
        <button type="button" class="wood-btn" id="p3-back-btn">Lab Menu</button>
        <div class="hud-stat"><span>Cash</span><strong id="p3-cash">$${sim.cash}</strong></div>
        <div class="hud-stat"><span>Flow</span><strong id="p3-flow">${m.throughputPerHour}/hr</strong></div>
        <div class="hud-stat"><span>Trip</span><strong id="p3-trip">${tripLabel}</strong></div>
        <div class="hud-stat"><span>Safe</span><strong id="p3-safe" class="${safetyClass}">${m.safetyPct}%</strong></div>
      </div>
      <div class="hud-right">
        <button type="button" class="wood-btn" id="p3-pause-btn" aria-pressed="${sim.paused}">${sim.paused ? 'Play' : 'Pause'}</button>
        <button type="button" class="wood-btn" id="p3-speed-btn" aria-pressed="${sim.speed === 2}">${sim.speed}×</button>
        <button type="button" class="wood-btn" id="p3-presets-btn" aria-pressed="${showPresets}">Presets</button>
      </div>
    `;

    hud.querySelector('#p3-back-btn')?.addEventListener('click', () => {
      sfx.playClick();
      onExit();
    });
    hud.querySelector('#p3-pause-btn')?.addEventListener('click', () => {
      sfx.playClick();
      sim.paused = !sim.paused;
      persist();
      renderHud();
    });
    hud.querySelector('#p3-speed-btn')?.addEventListener('click', () => {
      sfx.playClick();
      sim.speed = sim.speed === 1 ? 2 : 1;
      persist();
      renderHud();
    });
    hud.querySelector('#p3-presets-btn')?.addEventListener('click', () => {
      sfx.playClick();
      showPresets = !showPresets;
      renderPresets();
      renderHud();
    });
  };

  const renderPresets = (): void => {
    if (!showPresets) {
      presetWrap.innerHTML = '';
      presetWrap.style.display = 'none';
      return;
    }
    presetWrap.style.display = 'flex';
    presetWrap.innerHTML = `
      <section class="parchment-panel p3-preset-card" aria-label="Floor Layout Presets">
        <div class="dossier-title-row">
          <h2 class="dossier-title">Blueprint Presets</h2>
          <button type="button" class="wood-btn" id="p3-close-presets">Close</button>
        </div>
        <div class="p3-preset-grid">
          ${LAYOUT_PRESETS.map(
            (p) => `
            <button type="button" class="proto-slot${sim.activePreset === p.id ? ' selected' : ''}" data-preset="${p.id}">
              <div class="proto-title">${p.label}</div>
              <div class="proto-pillar">${p.description}</div>
            </button>
          `,
          ).join('')}
        </div>
        <div class="summary-actions" style="margin-top:8px;">
          <button type="button" class="wood-btn" id="p3-reset-cash">Reset Current ($950)</button>
        </div>
      </section>
    `;

    presetWrap.querySelector('#p3-close-presets')?.addEventListener('click', () => {
      sfx.playClick();
      showPresets = false;
      renderPresets();
      renderHud();
    });
    presetWrap.querySelector('#p3-reset-cash')?.addEventListener('click', () => {
      sfx.playBell();
      renderer.clearPopups();
      sim.applyPreset(sim.activePreset, true);
      showPresets = false;
      persist();
      renderPresets();
      renderAll();
    });
    presetWrap.querySelectorAll<HTMLButtonElement>('[data-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.preset as PresetId;
        sfx.playBell();
        renderer.clearPopups();
        sim.applyPreset(id, true);
        showPresets = false;
        persist();
        renderPresets();
        renderAll();
      });
    });
  };

  const renderDock = (): void => {
    const m = sim.metrics;
    dock.innerHTML = `
      <div class="p3-status-strip">
        <span id="p3-note">${m.bottleneckNote}</span>
        <span class="p3-counts" id="p3-counts">Served ${sim.servedCount} · Left ${sim.walkoutCount}</span>
      </div>
      <div class="p3-bar-row">
        <div class="p3-tool-strip" role="toolbar" aria-label="Build tools">
          ${TOOL_ORDER.map((tool) => {
            if (tool === 'demolish') {
              return `
                <button type="button" class="wood-btn p3-tool-btn p3-tool-del" data-tool="demolish" aria-pressed="${selectedTool === 'demolish'}" title="Demolish & refund (X)">
                  <span>Remove</span>
                  <small>~75%</small>
                </button>
              `;
            }
            const spec = FIXTURE_SPECS[tool];
            return `
              <button type="button" class="wood-btn p3-tool-btn" data-tool="${tool}" aria-pressed="${selectedTool === tool}" title="${spec.label} (${spec.hotkey})">
                <span>${spec.shortLabel}</span>
                <small>$${spec.cost}</small>
              </button>
            `;
          }).join('')}
        </div>
        <div class="p3-overlay-strip" role="group" aria-label="Blueprint overlays">
          <button type="button" class="wood-btn p3-ov-btn" data-ov="grid" aria-pressed="${overlays.grid}" title="Grid (G)">Grid</button>
          <button type="button" class="wood-btn p3-ov-btn" data-ov="flow" aria-pressed="${overlays.flow}" title="Flow & paths (F)">Flow</button>
          <button type="button" class="wood-btn p3-ov-btn" data-ov="safety" aria-pressed="${overlays.safety}" title="Guard sightlines (S)">Safe</button>
          <button type="button" class="wood-btn p3-ov-btn" data-ov="comfort" aria-pressed="${overlays.comfort}" title="Warmth & comfort (C)">Warm</button>
        </div>
      </div>
    `;

    dock.querySelectorAll<HTMLButtonElement>('[data-tool]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const t = btn.dataset.tool as BuildTool;
        selectedTool = t;
        sfx.playClick();
        persist();
        renderDock();
      });
    });

    dock.querySelectorAll<HTMLButtonElement>('[data-ov]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.ov as keyof OverlayFlags;
        overlays[key] = !overlays[key];
        sfx.playClick();
        persist();
        renderDock();
      });
    });
  };

  const renderAll = (): void => {
    renderHud();
    renderPresets();
    renderDock();
  };

  const syncFastMetrics = (): void => {
    const cashEl = hud.querySelector('#p3-cash');
    const flowEl = hud.querySelector('#p3-flow');
    const tripEl = hud.querySelector('#p3-trip');
    const safeEl = hud.querySelector('#p3-safe');
    const noteEl = dock.querySelector('#p3-note');
    const cntEl = dock.querySelector('#p3-counts');
    const m = sim.metrics;
    if (cashEl) cashEl.textContent = `$${sim.cash}`;
    if (flowEl) flowEl.textContent = `${m.throughputPerHour}/hr`;
    if (tripEl) tripEl.textContent = m.safeCount === 0 ? '--' : `${m.avgVaultTrip}t`;
    if (safeEl) {
      safeEl.textContent = `${m.safetyPct}%`;
      safeEl.className = m.safetyPct >= 80 ? 'p3-good' : m.safetyPct >= 50 ? 'p3-mid' : 'p3-risk';
    }
    if (noteEl) noteEl.textContent = m.bottleneckNote;
    if (cntEl) cntEl.textContent = `Served ${sim.servedCount} · Left ${sim.walkoutCount}`;
  };

  const handleTileAction = (col: number, row: number, forceDemolish = false): void => {
    const wx = GRID_ORIGIN_X + col * TILE_SIZE + TILE_SIZE * 0.5;
    const wy = GRID_ORIGIN_Y + row * TILE_SIZE;

    if (forceDemolish || selectedTool === 'demolish') {
      const res = sim.demolishAt(col, row);
      if (res.ok) {
        sfx.playCoin();
        renderer.pushPopup(res.note, wx, wy, PALETTE.goldShine);
        persist();
        syncFastMetrics();
      } else {
        sfx.playClick();
      }
      return;
    }

    const res = sim.placeFixture(selectedTool, col, row);
    if (res.ok) {
      sfx.playVault();
      renderer.pushPopup(res.note, wx, wy, '#8ef5a8');
      persist();
      syncFastMetrics();
    } else {
      sfx.playGrumble();
      renderer.pushPopup(res.note, wx, wy, '#ff9a94');
    }
  };

  const offClick = input.onClick((wx, wy) => {
    if (showPresets) return;
    const tile = worldToGrid(wx, wy);
    if (!tile) return;
    handleTileAction(tile.col, tile.row, false);
  });

  const canvas = surface.displayCanvas;
  const onPointerMove = (e: PointerEvent): void => {
    if (e.pointerType !== 'mouse') return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const wx = ((e.clientX - rect.left) / rect.width) * VIRTUAL_WIDTH;
    const wy = ((e.clientY - rect.top) / rect.height) * VIRTUAL_HEIGHT;
    hoverTile = worldToGrid(wx, wy);
  };
  const onPointerLeave = (): void => {
    hoverTile = null;
  };
  const onContextMenu = (e: MouseEvent): void => {
    e.preventDefault();
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const wx = ((e.clientX - rect.left) / rect.width) * VIRTUAL_WIDTH;
    const wy = ((e.clientY - rect.top) / rect.height) * VIRTUAL_HEIGHT;
    const tile = worldToGrid(wx, wy);
    if (tile) handleTileAction(tile.col, tile.row, true);
  };

  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerleave', onPointerLeave);
  canvas.addEventListener('contextmenu', onContextMenu);

  const offKey = input.onKeyPress((code) => {
    if (code === 'Escape') {
      if (showPresets) {
        showPresets = false;
        sfx.playClick();
        renderPresets();
        renderHud();
      } else {
        sfx.playClick();
        onExit();
      }
      return;
    }
    if (code === 'Digit1') selectedTool = 'teller';
    else if (code === 'Digit2') selectedTool = 'safe';
    else if (code === 'Digit3') selectedTool = 'bench';
    else if (code === 'Digit4') selectedTool = 'stove';
    else if (code === 'Digit5') selectedTool = 'stanchion';
    else if (code === 'Digit6') selectedTool = 'guard';
    else if (code === 'Digit7' || code === 'KeyX' || code === 'Backspace') selectedTool = 'demolish';
    else if (code === 'KeyG') overlays.grid = !overlays.grid;
    else if (code === 'KeyF') overlays.flow = !overlays.flow;
    else if (code === 'KeyS') overlays.safety = !overlays.safety;
    else if (code === 'KeyC') overlays.comfort = !overlays.comfort;
    else if (code === 'Space' || code === 'KeyP') {
      sim.paused = !sim.paused;
      sfx.playClick();
      persist();
      renderHud();
      return;
    } else return;

    sfx.playClick();
    persist();
    renderDock();
  });

  uiLayer?.appendChild(hud);
  uiLayer?.appendChild(presetWrap);
  uiLayer?.appendChild(dock);
  renderAll();

  return {
    update(dt: number): void {
      sim.update(dt);
      renderer.update(dt);
      hudRefreshTimer += dt;
      if (hudRefreshTimer >= 0.35) {
        hudRefreshTimer = 0;
        syncFastMetrics();
      }
    },
    render(ctx: CanvasRenderingContext2D): void {
      renderer.render(ctx, sim, overlays, hoverTile, selectedTool);
    },
    destroy(): void {
      sim.onEvent = null;
      offClick();
      offKey();
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      canvas.removeEventListener('contextmenu', onContextMenu);
      hud.remove();
      presetWrap.remove();
      dock.remove();
    },
  };
}

export const p3FloorFlow: PrototypeDefinition = {
  meta: {
    id: 'p3-floor-flow',
    code: 'P3',
    title: 'Blueprint & Flow',
    pillar: 'Spatial Layout',
    question: 'Does moving the safe, benches, and counters visibly reshape throughput and robbery safety?',
    scope: [
      'Grid-snapping placement, demolish/refund, and walkable pathfinding',
      'Live overlays for queue spillover, vault trip time, and guard sightlines',
      'Placeable tellers, benches, stove, safe, stanchions, and guard post',
    ],
    status: 'ready',
    accent: '#456082',
  },
  mount: mountFloorFlow,
};
