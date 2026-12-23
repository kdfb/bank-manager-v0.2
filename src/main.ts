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
  const sfx = new SfxPlayer();
  const app = new PrototypeLabApp({ surface, input, sfx });

  const loop = new FixedLoop({
    update: (dt) => app.update(dt),
    render: () => app.render(loop.fps),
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
