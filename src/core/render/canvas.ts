import type { ScaleMode } from '../engine/types.ts';
import { VIRTUAL_HEIGHT, VIRTUAL_WIDTH } from '../theme/palette.ts';

const SCALE_KEY = 'bm_v02_scale_mode';

/**
 * Pixel-crisp 640×360 HTML5 Canvas surface.
 * All simulation draws into a fixed offscreen buffer and blits with nearest-neighbor scaling.
 */
export class PixelCanvas {
  readonly displayCanvas: HTMLCanvasElement;
  readonly bufferCanvas: HTMLCanvasElement;
  readonly ctx: CanvasRenderingContext2D;
  private readonly displayCtx: CanvasRenderingContext2D;
  private readonly container: HTMLElement;
  private scaleMode: ScaleMode;
  private currentScale = 1;

  constructor(canvas: HTMLCanvasElement, container: HTMLElement) {
    this.displayCanvas = canvas;
    this.container = container;

    const displayCtx = canvas.getContext('2d', { alpha: false });
    if (!displayCtx) throw new Error('Could not initialize 2D display canvas context.');
    this.displayCtx = displayCtx;

    this.bufferCanvas = document.createElement('canvas');
    this.bufferCanvas.width = VIRTUAL_WIDTH;
    this.bufferCanvas.height = VIRTUAL_HEIGHT;
    const bufferCtx = this.bufferCanvas.getContext('2d', { alpha: false });
    if (!bufferCtx) throw new Error('Could not initialize 2D offscreen buffer context.');
    this.ctx = bufferCtx;
    this.ctx.imageSmoothingEnabled = false;

    try {
      const saved = localStorage.getItem(SCALE_KEY);
      this.scaleMode = saved === 'integer' ? 'integer' : 'fit';
    } catch {
      this.scaleMode = 'fit';
    }

    window.addEventListener('resize', this.resize);
    this.resize();
  }

  getScaleMode(): ScaleMode {
    return this.scaleMode;
  }

  getCurrentScale(): number {
    return this.currentScale;
  }

  toggleScaleMode(): ScaleMode {
    this.scaleMode = this.scaleMode === 'integer' ? 'fit' : 'integer';
    try {
      localStorage.setItem(SCALE_KEY, this.scaleMode);
    } catch {
      // Ignore storage errors.
    }
    this.resize();
    return this.scaleMode;
  }

  resize = (): void => {
    const availW = Math.max(320, this.container.clientWidth);
    const availH = Math.max(180, this.container.clientHeight);
    const fitScale = Math.min(availW / VIRTUAL_WIDTH, availH / VIRTUAL_HEIGHT);

    if (this.scaleMode === 'integer' && fitScale >= 1) {
      this.currentScale = Math.floor(fitScale);
    } else {
      this.currentScale = fitScale;
    }

    const cssW = Math.floor(VIRTUAL_WIDTH * this.currentScale);
    const cssH = Math.floor(VIRTUAL_HEIGHT * this.currentScale);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.displayCanvas.style.width = `${cssW}px`;
    this.displayCanvas.style.height = `${cssH}px`;
    this.displayCanvas.width = Math.max(VIRTUAL_WIDTH, Math.round(cssW * dpr));
    this.displayCanvas.height = Math.max(VIRTUAL_HEIGHT, Math.round(cssH * dpr));
    this.displayCtx.imageSmoothingEnabled = false;
  };

  present(): void {
    this.displayCtx.imageSmoothingEnabled = false;
    this.displayCtx.drawImage(
      this.bufferCanvas,
      0,
      0,
      VIRTUAL_WIDTH,
      VIRTUAL_HEIGHT,
      0,
      0,
      this.displayCanvas.width,
      this.displayCanvas.height,
    );
  }

  destroy(): void {
    window.removeEventListener('resize', this.resize);
  }
}
