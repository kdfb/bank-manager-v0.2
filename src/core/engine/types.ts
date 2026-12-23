import type { SfxPlayer } from '../audio/sfx.ts';
import type { PixelCanvas } from '../render/canvas.ts';
import type { InputManager } from './input.ts';

export type ScaleMode = 'integer' | 'fit';
export type PrototypeStatus = 'ready' | 'planned';

export interface PrototypeMeta {
  id: string;
  code: string;
  title: string;
  pillar: string;
  question: string;
  scope: readonly string[];
  status: PrototypeStatus;
  accent: string;
}

export interface PrototypeContext {
  surface: PixelCanvas;
  input: InputManager;
  sfx: SfxPlayer;
  onExit: () => void;
}

export interface PrototypeHandle {
  update: (dt: number) => void;
  render: (ctx: CanvasRenderingContext2D, fps: number) => void;
  destroy: () => void;
}

export interface PrototypeDefinition {
  meta: PrototypeMeta;
  mount?: (context: PrototypeContext) => PrototypeHandle;
}
