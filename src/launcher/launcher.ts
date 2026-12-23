import type { SfxPlayer } from '../core/audio/sfx.ts';
import type { InputManager } from '../core/engine/input.ts';
import type { PrototypeDefinition, PrototypeHandle } from '../core/engine/types.ts';
import type { PixelCanvas } from '../core/render/canvas.ts';
import { LobbyScene } from '../core/render/lobbyScene.ts';
import { PROTOTYPES } from '../prototypes/registry.ts';

export interface AppControllerDeps {
  surface: PixelCanvas;
  input: InputManager;
  sfx: SfxPlayer;
}

const ACTIVE_PROTO_KEY = 'bm_v02_active_proto';
const SELECTED_PROTO_KEY = 'bm_v02_selected_proto';

function readStorage(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string | null): void {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // Ignore storage errors.
  }
}

/**
 * Hosts the Prototype Lab menu over the living Silver Creek bank lobby
 * and swaps cleanly into any active prototype module.
 */
export class PrototypeLabApp {
  private readonly surface: PixelCanvas;
  private readonly input: InputManager;
  private readonly sfx: SfxPlayer;
  private readonly uiLayer: HTMLElement;
  private readonly ambientScene = new LobbyScene();

  private activeHandle: PrototypeHandle | null = null;
  private overlayEl: HTMLElement | null = null;
  private zoomDockEl: HTMLElement | null = null;
  private offZoomChange: (() => void) | null = null;
  private selectedId: string =
    PROTOTYPES[5]?.meta.id ??
    PROTOTYPES[4]?.meta.id ??
    PROTOTYPES[3]?.meta.id ??
    PROTOTYPES[2]?.meta.id ??
    PROTOTYPES[1]?.meta.id ??
    PROTOTYPES[0]!.meta.id;
  private offMenuKey: (() => void) | null = null;

  constructor(deps: AppControllerDeps) {
    this.surface = deps.surface;
    this.input = deps.input;
    this.sfx = deps.sfx;
    const uiLayer = document.getElementById('ui-layer');
    if (!uiLayer) throw new Error('Missing #ui-layer container.');
    this.uiLayer = uiLayer;

    const savedSelected = readStorage(SELECTED_PROTO_KEY);
    if (savedSelected && PROTOTYPES.some((p) => p.meta.id === savedSelected)) {
      this.selectedId = savedSelected;
    }

    const savedActive = readStorage(ACTIVE_PROTO_KEY);
    const activeDef = savedActive ? PROTOTYPES.find((p) => p.meta.id === savedActive && p.mount) : undefined;
    if (activeDef) {
      this.selectedId = activeDef.meta.id;
      this.launchPrototype(activeDef);
    } else {
      this.showLauncher();
    }
  }

  private getSelected(): PrototypeDefinition {
    return PROTOTYPES.find((p) => p.meta.id === this.selectedId) ?? PROTOTYPES[0]!;
  }

  private showLauncher(): void {
    writeStorage(ACTIVE_PROTO_KEY, null);
    this.teardownActive();
    this.surface.resetView();
    this.input.setZoomKeysEnabled(false);
    this.uiLayer.innerHTML = '';
    document.getElementById('app')?.classList.add('launcher-open');

    const overlay = document.createElement('section');
    overlay.className = 'launcher-overlay';
    overlay.setAttribute('aria-label', 'Prototype Lab Launcher');
    this.overlayEl = overlay;
    this.uiLayer.appendChild(overlay);

    this.renderLauncherContents();

    this.offMenuKey = this.input.onKeyPress((code) => {
      if (this.activeHandle) return;
      if (code === 'Enter' || code === 'Space') {
        const current = this.getSelected();
        if (current.mount) {
          this.sfx.playClick();
          this.launchPrototype(current);
        }
      }
      const numMatch = /^Digit([0-5])$/.exec(code);
      if (numMatch) {
        const idx = Number(numMatch[1]);
        const target = PROTOTYPES[idx];
        if (target) {
          this.selectedId = target.meta.id;
          writeStorage(SELECTED_PROTO_KEY, this.selectedId);
          this.sfx.playClick();
          this.renderLauncherContents();
        }
      }
    });
  }

  private renderLauncherContents(): void {
    const overlay = this.overlayEl;
    if (!overlay) return;

    const selected = this.getSelected();
    const scaleLabel = this.surface.getScaleMode() === 'integer' ? 'Integer' : 'Fit';
    const scaleVal = `${this.surface.getCurrentScale().toFixed(this.surface.getScaleMode() === 'integer' ? 0 : 1)}×`;
    const muteLabel = this.sfx.isMuted() ? 'Audio Off' : 'Audio On';

    overlay.innerHTML = `
      <header class="launcher-header">
        <div class="brand-plaque">
          <h1>Bank Manager v0.2</h1>
          <div class="brand-sub">Silver Creek · 1855 · Prototype Lab</div>
        </div>
        <div class="header-controls">
          <button type="button" class="wood-btn" id="btn-scale" title="Toggle pixel scaling">Scale: ${scaleLabel}</button>
          <button type="button" class="wood-btn" id="btn-audio">${muteLabel}</button>
          <button type="button" class="wood-btn primary" id="btn-quick-enter">Enter Floor</button>
        </div>
      </header>

      <div class="launcher-deck">
        <div class="parchment-panel">
          <div class="panel-heading">
            <h2>Prototype Shelf</h2>
            <span>Keys 0–5</span>
          </div>
          <div class="proto-grid">
            ${PROTOTYPES.map((p) => {
              const isSelected = p.meta.id === selected.meta.id;
              const isReady = p.meta.status === 'ready';
              return `
                <button
                  type="button"
                  class="proto-slot${isSelected ? ' selected' : ''}"
                  data-proto-id="${p.meta.id}"
                  id="slot-${p.meta.id}"
                >
                  <div class="proto-slot-top">
                    <span class="proto-code" style="background:${p.meta.accent}">${p.meta.code}</span>
                    <span class="proto-state${isReady ? ' ready' : ''}">${isReady ? 'Ready' : 'Next'}</span>
                  </div>
                  <div class="proto-title">${p.meta.title}</div>
                  <div class="proto-pillar">${p.meta.pillar}</div>
                </button>
              `;
            }).join('')}
          </div>
        </div>

        <aside class="parchment-panel" aria-live="polite">
          <div class="dossier-title-row">
            <h2 class="dossier-title">${selected.meta.code} · ${selected.meta.title}</h2>
            <span class="proto-code" style="background:${selected.meta.accent}">${selected.meta.pillar}</span>
          </div>
          <p class="dossier-question">${selected.meta.question}</p>
          <ul class="dossier-scope">
            ${selected.meta.scope.map((item) => `<li>${item}</li>`).join('')}
          </ul>
          <div class="dossier-actions">
            <span class="scale-readout">640×360 buffer · ${scaleVal}</span>
            <button
              type="button"
              class="wood-btn primary"
              id="btn-launch-selected"
              ${selected.mount ? '' : 'disabled'}
            >
              ${selected.mount ? `Play ${selected.meta.code}` : 'Up Next'}
            </button>
          </div>
        </aside>
      </div>
    `;

    overlay.querySelector('#btn-scale')?.addEventListener('click', () => {
      this.surface.toggleScaleMode();
      this.sfx.playClick();
      this.renderLauncherContents();
    });

    overlay.querySelector('#btn-audio')?.addEventListener('click', () => {
      this.sfx.toggleMute();
      this.renderLauncherContents();
    });

    overlay.querySelector('#btn-quick-enter')?.addEventListener('click', () => {
      const target = selected.mount ? selected : PROTOTYPES.find((p) => p.mount);
      if (target?.mount) {
        this.sfx.playBell();
        this.launchPrototype(target);
      }
    });

    overlay.querySelector('#btn-launch-selected')?.addEventListener('click', () => {
      if (selected.mount) {
        this.sfx.playBell();
        this.launchPrototype(selected);
      }
    });

    overlay.querySelectorAll<HTMLButtonElement>('[data-proto-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.protoId;
        if (!id) return;
        this.selectedId = id;
        writeStorage(SELECTED_PROTO_KEY, id);
        this.sfx.playClick();
        this.renderLauncherContents();
      });
    });
  }

  private mountZoomDock(): void {
    this.unmountZoomDock();
    const dock = document.createElement('div');
    dock.className = 'zoom-dock';
    dock.setAttribute('aria-label', 'Zoom controls');
    dock.innerHTML = `
      <button type="button" class="wood-btn zoom-btn" id="btn-zoom-out" title="Zoom out (-)" aria-label="Zoom out">-</button>
      <button type="button" class="wood-btn zoom-readout" id="btn-zoom-reset" title="Reset zoom (0)">100%</button>
      <button type="button" class="wood-btn zoom-btn" id="btn-zoom-in" title="Zoom in (+)" aria-label="Zoom in">+</button>
    `;
    document.getElementById('app')?.appendChild(dock);
    this.zoomDockEl = dock;

    const readout = dock.querySelector<HTMLButtonElement>('#btn-zoom-reset');
    const syncLabel = (zoom: number): void => {
      if (readout) readout.textContent = `${Math.round(zoom * 100)}%`;
    };
    syncLabel(this.surface.getZoom());

    this.offZoomChange = this.surface.onZoomChange(syncLabel);

    dock.querySelector('#btn-zoom-out')?.addEventListener('click', () => {
      this.sfx.playClick();
      this.surface.zoomBy(-0.25);
    });
    dock.querySelector('#btn-zoom-in')?.addEventListener('click', () => {
      this.sfx.playClick();
      this.surface.zoomBy(0.25);
    });
    readout?.addEventListener('click', () => {
      this.sfx.playClick();
      this.surface.resetView();
    });
  }

  private unmountZoomDock(): void {
    this.offZoomChange?.();
    this.offZoomChange = null;
    this.zoomDockEl?.remove();
    this.zoomDockEl = null;
  }

  private launchPrototype(definition: PrototypeDefinition): void {
    if (!definition.mount) return;
    this.teardownLauncher();
    writeStorage(SELECTED_PROTO_KEY, definition.meta.id);
    writeStorage(ACTIVE_PROTO_KEY, definition.meta.id);
    this.input.setZoomKeysEnabled(true);
    this.activeHandle = definition.mount({
      surface: this.surface,
      input: this.input,
      sfx: this.sfx,
      onExit: () => this.showLauncher(),
    });
    this.mountZoomDock();
  }

  private teardownLauncher(): void {
    this.offMenuKey?.();
    this.offMenuKey = null;
    this.overlayEl?.remove();
    this.overlayEl = null;
    document.getElementById('app')?.classList.remove('launcher-open');
  }

  private teardownActive(): void {
    this.unmountZoomDock();
    this.activeHandle?.destroy();
    this.activeHandle = null;
  }

  update(dt: number): void {
    if (this.activeHandle) {
      this.activeHandle.update(dt);
    } else {
      this.ambientScene.update(dt, { dx: 0, dy: 0 });
    }
  }

  render(fps: number): void {
    const ctx = this.surface.ctx;
    ctx.imageSmoothingEnabled = false;
    if (this.activeHandle) {
      this.activeHandle.render(ctx, fps);
    } else {
      this.ambientScene.render(ctx, fps);
    }
    this.surface.present();
  }

  destroy(): void {
    this.teardownLauncher();
    this.teardownActive();
  }
}
