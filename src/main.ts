import './launcher/style.css';
import { SfxPlayer } from './core/audio/sfx.ts';
import { InputManager } from './core/engine/input.ts';
import { FixedLoop } from './core/engine/loop.ts';
import { PixelCanvas } from './core/render/canvas.ts';
import { PrototypeLabApp } from './launcher/launcher.ts';

function bootstrap(): void {
  const canvas = document.getElementById('game-canvas');
  const stageWrap = document.getElementById('stage-wrap');
  if (!(canvas instanceof HTMLCanvasElement) || !(stageWrap instanceof HTMLElement)) {
    throw new Error('Missing #game-canvas or #stage-wrap element.');
  }

  const surface = new PixelCanvas(canvas, stageWrap);
  const input = new InputManager(canvas);
  input.attachSurface(surface);
  const sfx = new SfxPlayer();
  const app = new PrototypeLabApp({ surface, input, sfx });

  let showedError = false;
  const showError = (err: unknown): void => {
    if (showedError) return;
    showedError = true;
    const msg = err instanceof Error ? err.message : String(err);
    const banner = document.createElement('div');
    banner.className = 'sandbox-hint';
    banner.style.position = 'fixed';
    banner.style.left = '12px';
    banner.style.right = '12px';
    banner.style.bottom = '48px';
    banner.style.zIndex = '999';
    banner.textContent = `Render error: ${msg}`;
    document.body.appendChild(banner);
  };

  const loop = new FixedLoop({
    update: (dt) => {
      try {
        app.update(dt);
      } catch (err) {
        showError(err);
      }
    },
    render: () => {
      try {
        app.render(loop.fps);
      } catch (err) {
        showError(err);
      }
    },
  });
  loop.start();

  window.addEventListener('beforeunload', () => {
    loop.stop();
    app.destroy();
    input.destroy();
    surface.destroy();
  });
}

bootstrap();
