import type { PrototypeContext, PrototypeDefinition, PrototypeHandle } from '../../core/engine/types.ts';
import { LobbyScene } from '../../core/render/lobbyScene.ts';

function mountSandbox(context: PrototypeContext): PrototypeHandle {
  const { input, sfx, onExit } = context;
  const scene = new LobbyScene();
  scene.interactive = true;

  // Compact diegetic HUD bar inside the UI layer while P0 is running
  const uiLayer = document.getElementById('ui-layer');
  const hud = document.createElement('div');
  hud.className = 'sandbox-hud';
  hud.innerHTML = `
    <div class="hud-left">
      <button type="button" class="wood-btn" id="p0-back-btn">Lab Menu</button>
      <div class="hud-stat"><span>Cash</span><strong id="p0-cash">$1,250</strong></div>
      <div class="hud-stat"><span>Served</span><strong id="p0-served">0</strong></div>
      <div class="hud-stat"><span>Waiting</span><strong id="p0-waiting">0</strong></div>
    </div>
    <div class="hud-right">
      <button type="button" class="wood-btn" id="p0-bell-btn" title="Space">Ring Bell</button>
      <button type="button" class="wood-btn" id="p0-grid-btn" aria-pressed="false" title="G">Grid</button>
      <button type="button" class="wood-btn" id="p0-debug-btn" aria-pressed="false" title="F">Debug</button>
    </div>
  `;
  const hint = document.createElement('div');
  hint.className = 'sandbox-hint';
  hint.textContent = 'WASD / Arrows / Click floor to walk · Click patrons or Space to serve · Esc for menu';

  uiLayer?.appendChild(hud);
  uiLayer?.appendChild(hint);

  const cashEl = hud.querySelector<HTMLElement>('#p0-cash');
  const servedEl = hud.querySelector<HTMLElement>('#p0-served');
  const waitingEl = hud.querySelector<HTMLElement>('#p0-waiting');
  const gridBtn = hud.querySelector<HTMLButtonElement>('#p0-grid-btn');
  const debugBtn = hud.querySelector<HTMLButtonElement>('#p0-debug-btn');

  const toggleGrid = (): void => {
    scene.showGrid = !scene.showGrid;
    gridBtn?.setAttribute('aria-pressed', String(scene.showGrid));
    sfx.playClick();
  };

  const toggleDebug = (): void => {
    scene.showDebug = !scene.showDebug;
    debugBtn?.setAttribute('aria-pressed', String(scene.showDebug));
    sfx.playClick();
  };

  hud.querySelector('#p0-back-btn')?.addEventListener('click', () => {
    sfx.playClick();
    onExit();
  });
  hud.querySelector('#p0-bell-btn')?.addEventListener('click', () => scene.ringBell(sfx));
  gridBtn?.addEventListener('click', toggleGrid);
  debugBtn?.addEventListener('click', toggleDebug);

  const offClick = input.onClick((x, y) => {
    scene.handleClick(x, y, sfx);
  });

  const offKey = input.onKeyPress((code) => {
    if (code === 'Space') scene.ringBell(sfx);
    else if (code === 'KeyG') toggleGrid();
    else if (code === 'KeyF') toggleDebug();
    else if (code === 'Escape') {
      sfx.playClick();
      onExit();
    }
  });

  let hudTimer = 0;

  return {
    update(dt: number): void {
      scene.update(dt, input.getMoveVector(), sfx);
      hudTimer -= dt;
      if (hudTimer <= 0) {
        hudTimer = 0.12;
        const stats = scene.getStats();
        if (cashEl) cashEl.textContent = `$${stats.cashTotal.toLocaleString()}`;
        if (servedEl) servedEl.textContent = String(stats.servedCount);
        if (waitingEl) waitingEl.textContent = String(stats.waitingCount);
      }
    },
    render(ctx: CanvasRenderingContext2D, fps: number): void {
      scene.render(ctx, fps);
    },
    destroy(): void {
      offClick();
      offKey();
      hud.remove();
      hint.remove();
    },
  };
}

export const p0Sandbox: PrototypeDefinition = {
  meta: {
    id: 'p0-sandbox',
    code: 'P0',
    title: 'Floor Sandbox',
    pillar: 'Engine & Pixel Feel',
    question: 'Does the 640×360 Stardew-style bank floor look crisp and respond warmly on desktop and landscape phone?',
    scope: [
      'Walk the banker around with WASD, Arrow keys, or click-to-walk',
      'Ring the brass teller bell or click waiting Silver Creek patrons',
      'Toggle the 16×16 tile grid (G) and FPS/position debug overlay (F)',
    ],
    status: 'ready',
    accent: '#4a7056',
  },
  mount: mountSandbox,
};
