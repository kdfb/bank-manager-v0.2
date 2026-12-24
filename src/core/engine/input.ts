import type { PixelCanvas } from '../render/canvas.ts';
import { VIRTUAL_HEIGHT, VIRTUAL_WIDTH } from '../theme/palette.ts';

export interface PointerState {
  /** Position in virtual 640×360 canvas coordinates. */
  x: number;
  y: number;
  down: boolean;
  inside: boolean;
}

export type PointerClickHandler = (x: number, y: number, button: number) => void;
export type KeyHandler = (code: string, event: KeyboardEvent) => void;

const DRAG_THRESHOLD_PX = 10;

/**
 * Normalizes mouse, touch, pinch-zoom, drag-pan, and keyboard input
 * into virtual 640×360 pixel coordinates.
 */
export class InputManager {
  readonly pointer: PointerState = { x: VIRTUAL_WIDTH / 2, y: VIRTUAL_HEIGHT / 2, down: false, inside: false };
  private readonly keysDown = new Set<string>();
  private readonly clickHandlers = new Set<PointerClickHandler>();
  private readonly keyDownHandlers = new Set<KeyHandler>();
  private readonly canvas: HTMLCanvasElement;
  private surface: PixelCanvas | null = null;
  private zoomKeysEnabled = false;

  // Single-pointer tap vs. pan tracking
  private activePointers = new Map<number, { x: number; y: number }>();
  private dragStart: { x: number; y: number; lastX: number; lastY: number; button: number; moved: boolean } | null =
    null;
  private pinchStartDist = 0;
  private pinchStartZoom = 1;
  private wasPinching = false;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    canvas.addEventListener('pointermove', this.onPointerMove);
    canvas.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onWindowPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);
    canvas.addEventListener('pointerleave', this.onPointerLeave);
    canvas.addEventListener('contextmenu', this.onContextMenu);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
  }

  attachSurface(surface: PixelCanvas): void {
    if (this.surface) {
      this.surface.container.removeEventListener('wheel', this.onWheel);
    }
    this.surface = surface;
    surface.container.addEventListener('wheel', this.onWheel, { passive: false });
  }

  setZoomKeysEnabled(enabled: boolean): void {
    this.zoomKeysEnabled = enabled;
  }

  isDown(code: string): boolean {
    return this.keysDown.has(code);
  }

  getMoveVector(): { dx: number; dy: number } {
    let dx = 0;
    let dy = 0;
    if (this.isDown('KeyA') || this.isDown('ArrowLeft')) dx -= 1;
    if (this.isDown('KeyD') || this.isDown('ArrowRight')) dx += 1;
    if (this.isDown('KeyW') || this.isDown('ArrowUp')) dy -= 1;
    if (this.isDown('KeyS') || this.isDown('ArrowDown')) dy += 1;
    if (dx !== 0 && dy !== 0) {
      const inv = 1 / Math.SQRT2;
      dx *= inv;
      dy *= inv;
    }
    return { dx, dy };
  }

  onClick(handler: PointerClickHandler): () => void {
    this.clickHandlers.add(handler);
    return () => this.clickHandlers.delete(handler);
  }

  onKeyPress(handler: KeyHandler): () => void {
    this.keyDownHandlers.add(handler);
    return () => this.keyDownHandlers.delete(handler);
  }

  private toVirtual(clientX: number, clientY: number): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    const vw = this.surface?.virtualWidth ?? VIRTUAL_WIDTH;
    const vh = this.surface?.virtualHeight ?? VIRTUAL_HEIGHT;
    const nx = rect.width > 0 ? (clientX - rect.left) / rect.width : 0;
    const ny = rect.height > 0 ? (clientY - rect.top) / rect.height : 0;
    return {
      x: Math.max(0, Math.min(vw, nx * vw)),
      y: Math.max(0, Math.min(vh, ny * vh)),
    };
  }

  private onContextMenu = (e: MouseEvent): void => {
    if (this.surface && this.surface.getZoom() > 1.01) {
      e.preventDefault();
    }
  };

  private onWheel = (e: WheelEvent): void => {
    if (!this.surface || !this.zoomKeysEnabled) return;
    e.preventDefault();
    const step = e.deltaY < 0 ? 0.2 : -0.2;
    this.surface.zoomBy(step);
  };

  private onPointerMove = (e: PointerEvent): void => {
    const pos = this.toVirtual(e.clientX, e.clientY);
    this.pointer.x = pos.x;
    this.pointer.y = pos.y;
    this.pointer.inside = true;
  };

  private onPointerDown = (e: PointerEvent): void => {
    const pos = this.toVirtual(e.clientX, e.clientY);
    this.pointer.x = pos.x;
    this.pointer.y = pos.y;
    this.pointer.down = true;
    this.pointer.inside = true;

    this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (this.activePointers.size === 2 && this.surface) {
      const pts = Array.from(this.activePointers.values());
      this.pinchStartDist = Math.hypot(pts[0]!.x - pts[1]!.x, pts[0]!.y - pts[1]!.y);
      this.pinchStartZoom = this.surface.getZoom();
      this.wasPinching = true;
      this.dragStart = null;
      return;
    }

    if (this.activePointers.size === 1) {
      this.wasPinching = false;
      this.dragStart = {
        x: e.clientX,
        y: e.clientY,
        lastX: e.clientX,
        lastY: e.clientY,
        button: e.button,
        moved: false,
      };
    }
  };

  private onWindowPointerMove = (e: PointerEvent): void => {
    if (!this.activePointers.has(e.pointerId)) return;
    this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    // 2-finger pinch zoom
    if (this.activePointers.size === 2 && this.surface && this.pinchStartDist > 10) {
      const pts = Array.from(this.activePointers.values());
      const dist = Math.hypot(pts[0]!.x - pts[1]!.x, pts[0]!.y - pts[1]!.y);
      const ratio = dist / this.pinchStartDist;
      this.surface.setZoom(this.pinchStartZoom * ratio);
      return;
    }

    // 1-finger or mouse drag pan when zoomed in
    if (this.dragStart && this.surface) {
      const totalDist = Math.hypot(e.clientX - this.dragStart.x, e.clientY - this.dragStart.y);
      const canPan = this.surface.getZoom() > 1.01;
      const dx = e.clientX - this.dragStart.lastX;
      const dy = e.clientY - this.dragStart.lastY;
      this.dragStart.lastX = e.clientX;
      this.dragStart.lastY = e.clientY;

      if (totalDist > DRAG_THRESHOLD_PX) {
        this.dragStart.moved = true;
      }
      if (canPan && (this.dragStart.moved || this.dragStart.button === 1 || this.dragStart.button === 2)) {
        this.surface.panBy(dx, dy);
      }
    }
  };

  private onPointerUp = (e: PointerEvent): void => {
    const hadPointer = this.activePointers.has(e.pointerId);
    this.activePointers.delete(e.pointerId);

    if (hadPointer && this.dragStart && !this.wasPinching && !this.dragStart.moved && this.dragStart.button === 0) {
      const pos = this.toVirtual(e.clientX, e.clientY);
      for (const handler of this.clickHandlers) {
        handler(pos.x, pos.y, 0);
      }
    }

    if (this.activePointers.size === 0) {
      this.pointer.down = false;
      this.dragStart = null;
      this.wasPinching = false;
    } else if (this.activePointers.size < 2) {
      this.pinchStartDist = 0;
    }
  };

  private onPointerLeave = (): void => {
    this.pointer.inside = false;
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    if (
      e.code === 'ArrowUp' ||
      e.code === 'ArrowDown' ||
      e.code === 'ArrowLeft' ||
      e.code === 'ArrowRight' ||
      e.code === 'Space'
    ) {
      e.preventDefault();
    }

    if (this.zoomKeysEnabled && this.surface) {
      if (e.code === 'Equal' || e.code === 'NumpadAdd') {
        e.preventDefault();
        this.surface.zoomBy(0.25);
        return;
      }
      if (e.code === 'Minus' || e.code === 'NumpadSubtract') {
        e.preventDefault();
        this.surface.zoomBy(-0.25);
        return;
      }
      if (e.code === 'Digit0') {
        e.preventDefault();
        this.surface.resetView();
        return;
      }
    }

    const fresh = !this.keysDown.has(e.code);
    this.keysDown.add(e.code);
    if (fresh) {
      for (const handler of this.keyDownHandlers) {
        handler(e.code, e);
      }
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keysDown.delete(e.code);
  };

  private onBlur = (): void => {
    this.keysDown.clear();
    this.pointer.down = false;
    this.activePointers.clear();
    this.dragStart = null;
    this.wasPinching = false;
  };

  destroy(): void {
    if (this.surface) {
      this.surface.container.removeEventListener('wheel', this.onWheel);
    }
    this.canvas.removeEventListener('pointermove', this.onPointerMove);
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onWindowPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);
    this.canvas.removeEventListener('pointerleave', this.onPointerLeave);
    this.canvas.removeEventListener('contextmenu', this.onContextMenu);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    this.clickHandlers.clear();
    this.keyDownHandlers.clear();
    this.activePointers.clear();
  }
}
