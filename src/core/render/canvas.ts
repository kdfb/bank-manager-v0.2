import type { ScaleMode } from '../engine/types.ts';
import { VIRTUAL_HEIGHT, VIRTUAL_WIDTH } from '../theme/palette.ts';

const SCALE_KEY = 'bm_v02_scale_mode';
export const MIN_ZOOM = 0.5;
export const MAX_ZOOM = 3.5;

export type ZoomChangeHandler = (zoom: number) => void;

/**
 * Pixel-crisp 640×360 HTML5 Canvas surface.
 * Renders directly onto the single visible 640×360 canvas and lets CSS scale it cleanly,
 * avoiding offscreen-blit and `{ alpha: false }` compositor bugs on mobile WebViews.
 */
export class PixelCanvas {
  readonly displayCanvas: HTMLCanvasElement;
  readonly ctx: CanvasRenderingContext2D;
  readonly container: HTMLElement;
  private readonly resizeObserver: ResizeObserver | null;
  private readonly zoomListeners = new Set<ZoomChangeHandler>();
  virtualWidth = VIRTUAL_WIDTH;
  virtualHeight = VIRTUAL_HEIGHT;
  private scaleMode: ScaleMode;
  private baseScale = 1;
  private currentScale = 1;
  private zoom = 1;
  private panX = 0;
  private panY = 0;

  constructor(canvas: HTMLCanvasElement, container: HTMLElement) {
    this.displayCanvas = canvas;
    this.container = container;

    this.displayCanvas.width = this.virtualWidth;
    this.displayCanvas.height = this.virtualHeight;

    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not initialize 2D canvas context.');
    this.ctx = ctx;
    this.ctx.imageSmoothingEnabled = false;

    try {
      const saved = localStorage.getItem(SCALE_KEY);
      this.scaleMode = saved === 'integer' ? 'integer' : 'fit';
    } catch {
      this.scaleMode = 'fit';
    }

    window.addEventListener('resize', this.resize);
    window.addEventListener('orientationchange', this.resize);
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.resize());
      this.resizeObserver.observe(container);
    } else {
      this.resizeObserver = null;
    }

    this.resize();
    window.setTimeout(this.resize, 0);
  }

  setVirtualSize(width: number, height: number, smooth = false): void {
    if (this.virtualWidth === width && this.virtualHeight === height) {
      this.ctx.imageSmoothingEnabled = smooth;
      return;
    }
    this.virtualWidth = width;
    this.virtualHeight = height;
    this.displayCanvas.width = width;
    this.displayCanvas.height = height;
    this.ctx.imageSmoothingEnabled = smooth;
    this.resize();
  }

  getScaleMode(): ScaleMode {
    return this.scaleMode;
  }

  getCurrentScale(): number {
    return this.currentScale;
  }

  getZoom(): number {
    return this.zoom;
  }

  onZoomChange(handler: ZoomChangeHandler): () => void {
    this.zoomListeners.add(handler);
    return () => this.zoomListeners.delete(handler);
  }

  setZoom(nextZoom: number): number {
    const clamped = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Math.round(nextZoom * 100) / 100));
    if (Math.abs(clamped - this.zoom) < 0.001) return this.zoom;
    this.zoom = clamped;
    if (this.zoom <= 1) {
      this.panX = 0;
      this.panY = 0;
    }
    this.applyTransform();
    for (const listener of this.zoomListeners) listener(this.zoom);
    return this.zoom;
  }

  zoomBy(delta: number): number {
    return this.setZoom(this.zoom + delta);
  }

  panBy(dx: number, dy: number): void {
    if (this.zoom <= 1.01) return;
    this.panX += dx;
    this.panY += dy;
    this.applyTransform();
  }

  resetView(): void {
    const changed = this.zoom !== 1;
    this.zoom = 1;
    this.panX = 0;
    this.panY = 0;
    this.applyTransform();
    if (changed) {
      for (const listener of this.zoomListeners) listener(this.zoom);
    }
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
    const rect = this.container.getBoundingClientRect();
    const availW = Math.max(240, (rect.width || window.innerWidth || this.virtualWidth) - 12);
    const availH = Math.max(135, (rect.height || window.innerHeight || this.virtualHeight) - 12);
    const fitScale = Math.min(availW / this.virtualWidth, availH / this.virtualHeight);

    if (this.scaleMode === 'integer' && fitScale >= 1) {
      this.baseScale = Math.floor(fitScale);
    } else {
      this.baseScale = fitScale;
    }
    this.applyTransform();
  };

  private applyTransform(): void {
    const rect = this.container.getBoundingClientRect();
    const viewW = rect.width || window.innerWidth || this.virtualWidth;
    const viewH = rect.height || window.innerHeight || this.virtualHeight;

    this.currentScale = this.baseScale * this.zoom;
    const cssW = Math.max(160, Math.floor(this.virtualWidth * this.currentScale));
    const cssH = Math.max(90, Math.floor(this.virtualHeight * this.currentScale));

    // Clamp panning so the bank stays comfortably within reach when zoomed in
    const maxPanX = Math.max(0, (cssW - viewW) * 0.5 + 48);
    const maxPanY = Math.max(0, (cssH - viewH) * 0.5 + 48);
    this.panX = Math.max(-maxPanX, Math.min(maxPanX, this.panX));
    this.panY = Math.max(-maxPanY, Math.min(maxPanY, this.panY));

    this.displayCanvas.style.width = `${cssW}px`;
    this.displayCanvas.style.height = `${cssH}px`;
    this.displayCanvas.style.transform =
      this.panX !== 0 || this.panY !== 0
        ? `translate3d(${Math.round(this.panX)}px, ${Math.round(this.panY)}px, 0)`
        : 'none';
  }

  present(): void {
    // Rendering already targets the visible 640×360 canvas directly.
  }

  destroy(): void {
    window.removeEventListener('resize', this.resize);
    window.removeEventListener('orientationchange', this.resize);
    this.resizeObserver?.disconnect();
    this.zoomListeners.clear();
  }
}
