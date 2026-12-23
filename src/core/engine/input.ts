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

/**
 * Normalizes mouse, touch, and keyboard input into virtual 640×360 pixel coordinates.
 */
export class InputManager {
  readonly pointer: PointerState = { x: VIRTUAL_WIDTH / 2, y: VIRTUAL_HEIGHT / 2, down: false, inside: false };
  private readonly keysDown = new Set<string>();
  private readonly clickHandlers = new Set<PointerClickHandler>();
  private readonly keyDownHandlers = new Set<KeyHandler>();
  private readonly canvas: HTMLCanvasElement;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    canvas.addEventListener('pointermove', this.onPointerMove);
    canvas.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointerup', this.onPointerUp);
    canvas.addEventListener('pointerleave', this.onPointerLeave);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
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
    const nx = rect.width > 0 ? (clientX - rect.left) / rect.width : 0;
    const ny = rect.height > 0 ? (clientY - rect.top) / rect.height : 0;
    return {
      x: Math.max(0, Math.min(VIRTUAL_WIDTH, nx * VIRTUAL_WIDTH)),
      y: Math.max(0, Math.min(VIRTUAL_HEIGHT, ny * VIRTUAL_HEIGHT)),
    };
  }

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
    for (const handler of this.clickHandlers) {
      handler(pos.x, pos.y, e.button);
    }
  };

  private onPointerUp = (): void => {
    this.pointer.down = false;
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
  };

  destroy(): void {
    this.canvas.removeEventListener('pointermove', this.onPointerMove);
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointerup', this.onPointerUp);
    this.canvas.removeEventListener('pointerleave', this.onPointerLeave);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    this.clickHandlers.clear();
    this.keyDownHandlers.clear();
  }
}
