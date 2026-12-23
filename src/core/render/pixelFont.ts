import { PALETTE } from '../theme/palette.ts';

/**
 * Tiny crisp bitmap-style text helper drawn directly at integer virtual coordinates.
 * Uses a clean 3×5 glyph table so floating popups, signs, and debug overlays stay razor-sharp.
 */
const GLYPHS: Record<string, string[]> = {
  A: ['010', '101', '111', '101', '101'],
  B: ['110', '101', '110', '101', '110'],
  C: ['011', '100', '100', '100', '011'],
  D: ['110', '101', '101', '101', '110'],
  E: ['111', '100', '110', '100', '111'],
  F: ['111', '100', '110', '100', '100'],
  G: ['011', '100', '101', '101', '011'],
  H: ['101', '101', '111', '101', '101'],
  I: ['111', '010', '010', '010', '111'],
  J: ['001', '001', '001', '101', '010'],
  K: ['101', '101', '110', '101', '101'],
  L: ['100', '100', '100', '100', '111'],
  M: ['101', '111', '111', '101', '101'],
  N: ['110', '101', '101', '101', '101'],
  O: ['010', '101', '101', '101', '010'],
  P: ['110', '101', '110', '100', '100'],
  Q: ['010', '101', '101', '111', '011'],
  R: ['110', '101', '110', '101', '101'],
  S: ['011', '100', '010', '001', '110'],
  T: ['111', '010', '010', '010', '010'],
  U: ['101', '101', '101', '101', '111'],
  V: ['101', '101', '101', '101', '010'],
  W: ['101', '101', '111', '111', '101'],
  X: ['101', '101', '010', '101', '101'],
  Y: ['101', '101', '010', '010', '010'],
  Z: ['111', '001', '010', '100', '111'],
  '0': ['111', '101', '101', '101', '111'],
  '1': ['010', '110', '010', '010', '111'],
  '2': ['110', '001', '010', '100', '111'],
  '3': ['110', '001', '010', '001', '110'],
  '4': ['101', '101', '111', '001', '001'],
  '5': ['111', '100', '110', '001', '110'],
  '6': ['011', '100', '111', '101', '111'],
  '7': ['111', '001', '010', '010', '010'],
  '8': ['111', '101', '111', '101', '111'],
  '9': ['111', '101', '111', '001', '001'],
  '+': ['000', '010', '111', '010', '000'],
  '-': ['000', '000', '111', '000', '000'],
  '.': ['000', '000', '000', '000', '010'],
  ',': ['000', '000', '000', '010', '100'],
  ':': ['000', '010', '000', '010', '000'],
  '!': ['010', '010', '010', '000', '010'],
  '$': ['010', '111', '110', '011', '111'],
  '/': ['001', '001', '010', '100', '100'],
  ' ': ['000', '000', '000', '000', '000'],
};

export function measurePixelText(text: string, scale = 1): number {
  if (!text.length) return 0;
  return text.length * 4 * scale - scale;
}

export function drawPixelText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  options: { color?: string; shadow?: string; scale?: number; align?: 'left' | 'center' | 'right' } = {},
): void {
  const scale = Math.max(1, Math.round(options.scale ?? 1));
  const color = options.color ?? PALETTE.parchment;
  const shadow = options.shadow;
  const upper = text.toUpperCase();
  const width = measurePixelText(upper, scale);

  let startX = Math.round(x);
  if (options.align === 'center') startX = Math.round(x - width / 2);
  else if (options.align === 'right') startX = Math.round(x - width);
  const startY = Math.round(y);

  const renderPass = (ox: number, oy: number, fill: string): void => {
    ctx.fillStyle = fill;
    let cx = startX + ox;
    for (const ch of upper) {
      const glyph = GLYPHS[ch] ?? GLYPHS[' ']!;
      for (let r = 0; r < 5; r++) {
        const row = glyph[r]!;
        for (let c = 0; c < 3; c++) {
          if (row[c] === '1') {
            ctx.fillRect(cx + c * scale, startY + oy + r * scale, scale, scale);
          }
        }
      }
      cx += 4 * scale;
    }
  };

  if (shadow) renderPass(scale, scale, shadow);
  renderPass(0, 0, color);
}
