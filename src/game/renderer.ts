import { drawCharacter32 } from './art32.ts';
import {
  HD_HEIGHT,
  HD_WIDTH,
  RENDER_SCALE,
  TOWN_BUILDINGS,
  WORLD_LOGICAL_H,
  WORLD_LOGICAL_W,
  type SilverCreekGame,
  type TownBuildingRect,
} from './world.ts';

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number | number[]): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawTag(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  y: number,
  color = '#f8f0dc',
  bg = 'rgba(28, 19, 14, 0.84)',
  font = '700 8px "Georgia", serif',
): void {
  ctx.save();
  ctx.font = font;
  const w = Math.max(24, ctx.measureText(text).width + 10);
  const h = 12;
  ctx.fillStyle = bg;
  rr(ctx, cx - w * 0.5, y - h * 0.5, w, h, 3);
  ctx.fill();
  ctx.strokeStyle = 'rgba(212, 175, 85, 0.55)';
  ctx.lineWidth = 0.7;
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, cx, y + 0.4);
  ctx.restore();
}

function drawPine32(ctx: CanvasRenderingContext2D, x: number, y: number, scale = 1): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Ground shadow
  ctx.fillStyle = 'rgba(24, 34, 18, 0.34)';
  ctx.beginPath();
  ctx.ellipse(2, 6, 15, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Bark trunk
  const tGrad = ctx.createLinearGradient(-3, -4, 3, -4);
  tGrad.addColorStop(0, '#4f3322');
  tGrad.addColorStop(0.5, '#6e4931');
  tGrad.addColorStop(1, '#3b2416');
  ctx.fillStyle = tGrad;
  ctx.fillRect(-3.2, -5, 6.4, 11);

  // Layered pine boughs
  const layers = [
    { y: -4, w: 18, h: 15, c1: '#23422b', c2: '#355f3e' },
    { y: -14, w: 15, h: 14, c1: '#2d5235', c2: '#42734c' },
    { y: -23, w: 11.5, h: 13, c1: '#376641', c2: '#558c5e' },
    { y: -31, w: 7.5, h: 11, c1: '#497d51', c2: '#6ba870' },
  ];
  for (const l of layers) {
    const g = ctx.createLinearGradient(-l.w, l.y - l.h, l.w, l.y);
    g.addColorStop(0, l.c2);
    g.addColorStop(1, l.c1);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, l.y - l.h);
    ctx.lineTo(l.w, l.y);
    ctx.quadraticCurveTo(0, l.y + 3.5, -l.w, l.y);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawBuilding32(
  ctx: CanvasRenderingContext2D,
  b: TownBuildingRect,
  duskAmt: number,
  time: number,
): void {
  // Soft drop shadow on boardwalk/ground
  ctx.fillStyle = 'rgba(26, 18, 12, 0.34)';
  ctx.fillRect(b.x - 4, b.y + b.h - 4, b.w + 10, 10);

  // Chimney + gentle drifting smoke on Dry Goods & Bank
  if (b.id === 'goods' || b.id === 'bank') {
    const cx = b.x + 18;
    const cy = b.y - 10;
    ctx.fillStyle = '#5e453b';
    ctx.fillRect(cx, cy, 11, 14);
    ctx.fillStyle = '#3b2923';
    ctx.fillRect(cx - 1.5, cy - 2, 14, 3);
    for (let i = 0; i < 3; i += 1) {
      const p = ((time * 0.35 + i * 0.33) % 1);
      ctx.fillStyle = `rgba(244, 240, 232, ${(0.28 * (1 - p)).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(cx + 5 + p * 12 + Math.sin(time * 2 + i) * 2, cy - 4 - p * 18, 3.5 + p * 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Painted siding wall with shaded gradient
  const wGrad = ctx.createLinearGradient(b.x, b.y + 18, b.x, b.y + b.h);
  wGrad.addColorStop(0, b.wallColor);
  wGrad.addColorStop(1, b.wallShade);
  ctx.fillStyle = wGrad;
  ctx.fillRect(b.x, b.y + 18, b.w, b.h - 18);

  // Horizontal clapboard grooves
  ctx.strokeStyle = 'rgba(42, 26, 18, 0.14)';
  ctx.lineWidth = 0.6;
  for (let sy = b.y + 24; sy < b.y + b.h; sy += 6) {
    ctx.beginPath();
    ctx.moveTo(b.x, sy);
    ctx.lineTo(b.x + b.w, sy);
    ctx.stroke();
  }

  // Wall outline & corner trim beams
  ctx.strokeStyle = '#241813';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(b.x, b.y + 18, b.w, b.h - 18);
  ctx.fillStyle = b.trimColor;
  ctx.fillRect(b.x, b.y + 18, 4, b.h - 18);
  ctx.fillRect(b.x + b.w - 4, b.y + 18, 4, b.h - 18);

  // Shingled roof with bevel lighting
  const rGrad = ctx.createLinearGradient(b.x, b.y, b.x, b.y + 22);
  rGrad.addColorStop(0, b.roofColor);
  rGrad.addColorStop(1, b.roofShade);
  ctx.fillStyle = rGrad;
  rr(ctx, b.x - 5, b.y, b.w + 10, 22, 2.5);
  ctx.fill();
  ctx.strokeStyle = '#1e140f';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = 'rgba(255, 238, 200, 0.18)';
  ctx.fillRect(b.x - 3, b.y + 2.5, b.w + 6, 3);
  // Subtle shingle notches
  ctx.strokeStyle = 'rgba(18, 10, 6, 0.25)';
  ctx.lineWidth = 0.7;
  for (let ry = b.y + 8; ry < b.y + 20; ry += 5) {
    ctx.beginPath();
    ctx.moveTo(b.x - 4, ry);
    ctx.lineTo(b.x + b.w + 4, ry);
    ctx.stroke();
  }

  // Door with wood grain & brass knob
  const dGrad = ctx.createLinearGradient(b.doorX - 10, b.y + b.h - 28, b.doorX + 10, b.y + b.h);
  dGrad.addColorStop(0, b.id === 'bank' ? '#365e44' : '#633e2b');
  dGrad.addColorStop(1, b.id === 'bank' ? '#1f3827' : '#3a2217');
  ctx.fillStyle = dGrad;
  rr(ctx, b.doorX - 10, b.y + b.h - 28, 20, 28, [3, 3, 0, 0]);
  ctx.fill();
  ctx.strokeStyle = '#1e140f';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = '#dfba59';
  ctx.beginPath();
  ctx.arc(b.doorX + 5.5, b.y + b.h - 13, 1.5, 0, Math.PI * 2);
  ctx.fill();

  // Glass windows reflecting sky by day, warm oil lamp glow by dusk!
  for (const wx of [b.x + 12, b.x + b.w - 30]) {
    const wy = b.y + 38;
    const wg = ctx.createLinearGradient(wx, wy, wx, wy + 18);
    if (duskAmt > 0.25) {
      wg.addColorStop(0, '#ffd473');
      wg.addColorStop(1, '#d98834');
    } else {
      wg.addColorStop(0, '#7eb4cf');
      wg.addColorStop(1, '#d8e7eb');
    }
    ctx.fillStyle = wg;
    ctx.fillRect(wx, wy, 18, 16);
    if (duskAmt > 0.3) {
      ctx.fillStyle = `rgba(255, 204, 102, ${(duskAmt * 0.26).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(wx + 9, wy + 8, 16, 0, Math.PI * 2);
      ctx.fill();
    }
    // Mullions & sheen
    ctx.strokeStyle = '#2d1e17';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(wx, wy, 18, 16);
    ctx.fillStyle = '#3f281c';
    ctx.fillRect(wx + 8.3, wy, 1.4, 16);
    ctx.fillRect(wx, wy + 7.3, 18, 1.4);
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ctx.beginPath();
    ctx.moveTo(wx + 2, wy + 14);
    ctx.lineTo(wx + 7, wy + 2);
    ctx.lineTo(wx + 9, wy + 2);
    ctx.lineTo(wx + 4, wy + 14);
    ctx.closePath();
    ctx.fill();
  }

  // Crisp gold-rimmed wooden signboard
  ctx.save();
  ctx.font = b.id === 'bank' ? '700 8px "Georgia", serif' : '700 6.8px "Georgia", serif';
  const signW = Math.min(b.w - 6, Math.max(54, ctx.measureText(b.name).width + 12));
  const sx = b.x + b.w * 0.5 - signW * 0.5;
  const sy = b.y + 20.5;
  ctx.fillStyle = '#2e1e15';
  rr(ctx, sx, sy, signW, 12.5, 2);
  ctx.fill();
  ctx.strokeStyle = b.id === 'bank' ? '#dfba59' : '#a8844c';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = b.id === 'bank' ? '#fae28a' : '#f5ebd6';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(b.name, b.x + b.w * 0.5, sy + 6.5);
  ctx.restore();
}

export class SilverCreekRenderer {
  private time = 0;

  update(dt: number): void {
    this.time += dt;
  }

  render(ctx: CanvasRenderingContext2D, game: SilverCreekGame): void {
    ctx.imageSmoothingEnabled = true;
    ctx.save();
    ctx.clearRect(0, 0, HD_WIDTH, HD_HEIGHT);
    ctx.scale(RENDER_SCALE, RENDER_SCALE);

    const prog = game.getDayProgress();
    const duskAmt = Math.max(0, Math.min(1, (prog - 0.5) / 0.5));

    if (game.zone === 'bank') {
      this.renderBankInterior(ctx, game, duskAmt);
    } else {
      this.renderTownStreet(ctx, game, duskAmt);
    }

    // Smooth golden-hour atmosphere gradient (9 AM crisp daylight -> 5 PM warm sunset!)
    if (duskAmt > 0.02) {
      const wash = ctx.createLinearGradient(0, 0, 0, WORLD_LOGICAL_H);
      wash.addColorStop(0, `rgba(218, 120, 48, ${(duskAmt * 0.2).toFixed(3)})`);
      wash.addColorStop(1, `rgba(110, 52, 28, ${(duskAmt * 0.14).toFixed(3)})`);
      ctx.fillStyle = wash;
      ctx.fillRect(0, 0, WORLD_LOGICAL_W, WORLD_LOGICAL_H);
    }

    // Soft walk target ring for click/tap-to-walk
    if (game.walkTarget && !game.uiPaused && game.phase === 'playing') {
      const pulse = 4 + Math.sin(this.time * 7) * 1.8;
      ctx.strokeStyle = 'rgba(250, 226, 138, 0.85)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(game.walkTarget.x, game.walkTarget.y, pulse * 1.25, pulse * 0.6, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }

  private renderBankInterior(ctx: CanvasRenderingContext2D, game: SilverCreekGame, duskAmt: number): void {
    // Rich dark walnut surround
    const outer = ctx.createRadialGradient(320, 180, 100, 320, 180, 420);
    outer.addColorStop(0, '#2a1b14');
    outer.addColorStop(1, '#120b08');
    ctx.fillStyle = outer;
    ctx.fillRect(0, 0, WORLD_LOGICAL_W, WORLD_LOGICAL_H);

    // Bank shell shadow & frame
    ctx.fillStyle = '#0e0906';
    rr(ctx, 74, 24, 492, 298, 6);
    ctx.fill();
    ctx.fillStyle = '#3f281c';
    rr(ctx, 78, 28, 484, 290, 4);
    ctx.fill();

    // Warm cream plaster back wall gradient
    const plaster = ctx.createLinearGradient(0, 36, 0, 88);
    plaster.addColorStop(0, '#cab596');
    plaster.addColorStop(0.45, '#eadcc3');
    plaster.addColorStop(1, '#d8c5a6');
    ctx.fillStyle = plaster;
    ctx.fillRect(88, 36, 464, 54);

    // Beveled walnut wainscoting
    const wain = ctx.createLinearGradient(0, 86, 0, 110);
    wain.addColorStop(0, '#784d35');
    wain.addColorStop(1, '#4a2f21');
    ctx.fillStyle = wain;
    ctx.fillRect(88, 86, 464, 24);
    ctx.fillStyle = '#241813';
    ctx.fillRect(88, 108, 464, 2);
    for (let wx = 96; wx < 540; wx += 34) {
      ctx.fillStyle = '#3c2419';
      rr(ctx, wx, 91, 26, 14, 1.5);
      ctx.fill();
      ctx.strokeStyle = 'rgba(220, 175, 118, 0.25)';
      ctx.lineWidth = 0.7;
      ctx.stroke();
    }

    // Flanking tall glass windows with curtains & reflections
    const winXs = [116, 478];
    for (const winX of winXs) {
      ctx.fillStyle = '#2d1c14';
      rr(ctx, winX - 2, 43, 46, 36, 2);
      ctx.fill();
      const skyG = ctx.createLinearGradient(winX, 46, winX, 76);
      if (duskAmt > 0.35) {
        skyG.addColorStop(0, '#e39652');
        skyG.addColorStop(1, '#f7d588');
      } else {
        skyG.addColorStop(0, '#73b2cf');
        skyG.addColorStop(1, '#e8e0cc');
      }
      ctx.fillStyle = skyG;
      ctx.fillRect(winX + 2, 46, 38, 30);
      // Curtains
      ctx.fillStyle = '#7a2c30';
      ctx.fillRect(winX + 2, 46, 6, 30);
      ctx.fillRect(winX + 34, 46, 6, 30);
      ctx.fillStyle = '#5c3b29';
      ctx.fillRect(winX + 20, 46, 2, 30);
      ctx.fillRect(winX + 2, 60, 38, 2);
    }

    // Gold-leaf bank title plaque
    ctx.fillStyle = '#2b1c14';
    rr(ctx, 212, 46, 216, 20, 3);
    ctx.fill();
    ctx.strokeStyle = '#dfba59';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#fae28a';
    ctx.font = '700 10px "Georgia", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SILVER CREEK BANK · 1855', 320, 56.5);

    // Rich shaded oak floorboards with wood grain
    for (let r = 0; r < 12; r += 1) {
      const y = 110 + r * 16;
      const fg = ctx.createLinearGradient(0, y, 0, y + 16);
      fg.addColorStop(0, r % 2 === 0 ? '#c38e5c' : '#b58050');
      fg.addColorStop(1, r % 2 === 0 ? '#9c6c41' : '#8f6138');
      ctx.fillStyle = fg;
      ctx.fillRect(88, y, 464, 16);
      ctx.fillStyle = 'rgba(54, 34, 20, 0.45)';
      ctx.fillRect(88, y + 15, 464, 1);
      const off = (r % 2) * 28;
      for (let sx = 88 + off; sx < 552; sx += 56) {
        ctx.fillStyle = 'rgba(46, 28, 16, 0.4)';
        ctx.fillRect(sx, y, 1, 16);
        ctx.fillStyle = 'rgba(28, 18, 12, 0.55)';
        ctx.fillRect(sx + 3, y + 3, 1.5, 1.5);
        ctx.fillRect(sx + 3, y + 11, 1.5, 1.5);
      }
    }

    // Volumetric sunbeams + gently drifting dust motes
    for (const winX of winXs) {
      const beam = ctx.createLinearGradient(winX + 20, 76, winX + 52, 240);
      beam.addColorStop(0, `rgba(255, 232, 168, ${(0.22 - duskAmt * 0.08).toFixed(3)})`);
      beam.addColorStop(1, 'rgba(255, 232, 168, 0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(winX + 4, 76);
      ctx.lineTo(winX + 38, 76);
      ctx.lineTo(winX + 94, 244);
      ctx.lineTo(winX + 16, 244);
      ctx.closePath();
      ctx.fill();
    }

    ctx.fillStyle = 'rgba(255, 244, 198, 0.65)';
    for (let i = 0; i < 16; i += 1) {
      const mx = 128 + ((i * 37 + this.time * 5) % 388);
      const my = 86 + ((i * 29 + Math.sin(this.time + i) * 8) % 150);
      ctx.beginPath();
      ctx.arc(mx, my, 0.9, 0, Math.PI * 2);
      ctx.fill();
    }

    // Plush woven burgundy carpet with gold border & fringe
    ctx.fillStyle = '#4e1b1f';
    rr(ctx, 232, 180, 176, 120, 3);
    ctx.fill();
    const rugG = ctx.createLinearGradient(236, 184, 404, 296);
    rugG.addColorStop(0, '#96383d');
    rugG.addColorStop(1, '#702428');
    ctx.fillStyle = rugG;
    ctx.fillRect(237, 185, 166, 110);
    ctx.strokeStyle = '#dfba59';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(243, 191, 154, 98);

    // Manager's Ledger Desk (left)
    ctx.fillStyle = 'rgba(24,16,12,0.34)';
    ctx.fillRect(110, 168, 76, 7);
    const deskG = ctx.createLinearGradient(112, 138, 112, 170);
    deskG.addColorStop(0, '#7a4e36');
    deskG.addColorStop(1, '#482c1e');
    ctx.fillStyle = deskG;
    rr(ctx, 112, 138, 72, 32, 2);
    ctx.fill();
    ctx.strokeStyle = '#1e140f';
    ctx.lineWidth = 1.3;
    ctx.stroke();
    // Open cream ledger book
    ctx.fillStyle = '#f5ebd6';
    ctx.fillRect(128, 141, 28, 12);
    ctx.fillStyle = '#7a4e36';
    ctx.fillRect(141.5, 141, 1.4, 12);
    drawTag(ctx, 'LEDGER', 148, 126);

    // Ornate Iron Vault (right)
    ctx.fillStyle = 'rgba(20,14,12,0.42)';
    ctx.fillRect(454, 156, 78, 8);
    const vGrad = ctx.createLinearGradient(456, 92, 528, 160);
    vGrad.addColorStop(0, '#5a636c');
    vGrad.addColorStop(0.5, '#3b4147');
    vGrad.addColorStop(1, '#262a2e');
    ctx.fillStyle = vGrad;
    rr(ctx, 456, 92, 74, 68, 4);
    ctx.fill();
    ctx.strokeStyle = '#181c20';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.strokeStyle = '#8b96a0';
    ctx.lineWidth = 0.8;
    ctx.strokeRect(462, 98, 62, 56);
    // Brass combination wheel
    ctx.fillStyle = '#dfba59';
    ctx.beginPath();
    ctx.arc(493, 126, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#5c4212';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    drawTag(ctx, 'VAULT', 493, 81, '#fae28a');

    // Main Teller Counter (center) with warm glowing lamps
    ctx.fillStyle = 'rgba(24,16,12,0.36)';
    ctx.fillRect(210, 168, 220, 6);
    const cGrad = ctx.createLinearGradient(212, 142, 212, 170);
    cGrad.addColorStop(0, '#85563b');
    cGrad.addColorStop(1, '#472a1c');
    ctx.fillStyle = cGrad;
    rr(ctx, 212, 142, 216, 28, 2);
    ctx.fill();
    ctx.strokeStyle = '#1e140f';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    // Green baize blotter
    ctx.fillStyle = '#3f6a4d';
    ctx.fillRect(288, 144, 64, 7);
    // Brass grille bars
    for (let bx = 224; bx <= 416; bx += 14) {
      ctx.fillStyle = '#c99b38';
      ctx.fillRect(bx, 132, 2.2, 11);
      ctx.fillStyle = '#fae28a';
      ctx.fillRect(bx, 132, 0.8, 10);
    }
    ctx.fillStyle = '#8c641e';
    ctx.fillRect(220, 131, 200, 2.5);
    ctx.fillStyle = '#fae28a';
    ctx.fillRect(221, 131, 198, 1);

    // Warm bank desk lamp pools
    const glow = ctx.createRadialGradient(236, 144, 4, 236, 144, 46);
    glow.addColorStop(0, 'rgba(255, 204, 102, 0.35)');
    glow.addColorStop(1, 'rgba(255, 204, 102, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(236, 144, 46, 0, Math.PI * 2);
    ctx.fill();

    // Cozy potbelly stove lower-left corner
    const flick = 0.5 + 0.5 * Math.sin(this.time * 8);
    const hearth = ctx.createRadialGradient(116, 266, 2, 116, 266, 36 + flick * 4);
    hearth.addColorStop(0, `rgba(255, 162, 62, ${(0.28 + flick * 0.1).toFixed(3)})`);
    hearth.addColorStop(1, 'rgba(255, 162, 62, 0)');
    ctx.fillStyle = hearth;
    ctx.beginPath();
    ctx.arc(116, 266, 40, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#32383e';
    rr(ctx, 106, 252, 20, 24, 5);
    ctx.fill();
    ctx.fillStyle = flick > 0.45 ? '#ffd059' : '#e8732c';
    ctx.fillRect(111, 262, 10, 6);

    // South entrance door mat
    drawTag(ctx, 'TO MAIN STREET', 320, 300, '#fae28a', 'rgba(92, 32, 36, 0.92)');

    // Depth-sorted characters (visiting clients/loan applicants + player)
    const drawList: Array<{ y: number; draw: () => void }> = [];

    for (const r of game.getBankVisitors()) {
      drawList.push({
        y: r.bankSpotY,
        draw: () => {
          drawCharacter32(ctx, r.id, r.bankSpotX, r.bankSpotY, {
            facingBack: true,
            moving: false,
            time: this.time,
            scale: 1.02,
          });
          const label = r.visitReason === 'loan' ? `${r.name.split(' ')[0]} · LOAN` : r.name.split(' ')[0]!;
          drawTag(
            ctx,
            label,
            r.bankSpotX,
            r.bankSpotY - 52,
            r.visitReason === 'loan' ? '#fae28a' : '#f5ebd6',
            r.visitReason === 'loan' ? 'rgba(122, 44, 48, 0.92)' : 'rgba(28, 19, 14, 0.84)',
          );
        },
      });
    }

    drawList.push({
      y: game.playerY,
      draw: () => {
        drawCharacter32(ctx, 'banker', game.playerX, game.playerY, {
          facingBack: game.playerFacingBack,
          walkPhase: game.playerStep,
          moving: game.playerMoving,
          time: this.time,
          scale: 1.04,
        });
      },
    });

    drawList.sort((a, b) => a.y - b.y);
    for (const d of drawList) d.draw();

    const prompt = this.getBankPrompt(game);
    if (prompt && !game.uiPaused) {
      drawTag(ctx, prompt, game.playerX, game.playerY - 58, '#fae28a');
    }
  }

  private renderTownStreet(ctx: CanvasRenderingContext2D, game: SilverCreekGame, duskAmt: number): void {
    // Rich 32-bit gradient frontier sky
    const sky = ctx.createLinearGradient(0, 0, 0, 80);
    if (duskAmt > 0.3) {
      sky.addColorStop(0, '#5a6b8c');
      sky.addColorStop(0.6, '#d98f5c');
      sky.addColorStop(1, '#f5cc84');
    } else {
      sky.addColorStop(0, '#5ea1c4');
      sky.addColorStop(0.65, '#9ed0de');
      sky.addColorStop(1, '#ede0c0');
    }
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, WORLD_LOGICAL_W, 82);

    // Drifting soft clouds
    ctx.fillStyle = duskAmt > 0.35 ? 'rgba(255, 224, 186, 0.65)' : 'rgba(255, 252, 244, 0.72)';
    for (let i = 0; i < 4; i += 1) {
      const cx = ((i * 190 + this.time * (5 + i)) % 740) - 50;
      const cy = 18 + (i % 2) * 14;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 34, 9, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 18, cy - 5, 22, 8, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Far hazy mountain peaks + mid pine ridges
    ctx.fillStyle = duskAmt > 0.35 ? '#5d5f75' : '#6c8ea3';
    ctx.beginPath();
    ctx.moveTo(0, 80);
    ctx.lineTo(96, 36);
    ctx.lineTo(212, 62);
    ctx.lineTo(342, 28);
    ctx.lineTo(486, 56);
    ctx.lineTo(604, 34);
    ctx.lineTo(640, 52);
    ctx.lineTo(640, 80);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = duskAmt > 0.35 ? '#485947' : '#4f7350';
    ctx.beginPath();
    ctx.moveTo(0, 82);
    ctx.lineTo(130, 54);
    ctx.lineTo(260, 72);
    ctx.lineTo(420, 50);
    ctx.lineTo(560, 68);
    ctx.lineTo(640, 58);
    ctx.lineTo(640, 82);
    ctx.closePath();
    ctx.fill();

    // Lush frontier meadow grass gradient
    const grass = ctx.createLinearGradient(0, 78, 0, WORLD_LOGICAL_H);
    grass.addColorStop(0, '#749654');
    grass.addColorStop(0.5, '#698a4a');
    grass.addColorStop(1, '#527038');
    ctx.fillStyle = grass;
    ctx.fillRect(0, 78, WORLD_LOGICAL_W, WORLD_LOGICAL_H - 78);

    // Subtle wildflowers & sunlit meadow patches
    for (let i = 0; i < 45; i += 1) {
      const fx = (i * 47 + 15) % 610;
      const fy = 248 + ((i * 31) % 98);
      if (i % 5 === 0) {
        ctx.fillStyle = i % 10 === 0 ? '#fae28a' : '#f7f0e2';
        ctx.beginPath();
        ctx.arc(fx, fy, 1.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = 'rgba(42, 62, 26, 0.35)';
        ctx.fillRect(fx, fy, 2.5, 1.2);
      }
    }

    // Shimmering Silver Creek curving along the eastern meadow
    const waterG = ctx.createLinearGradient(582, 232, 640, 360);
    waterG.addColorStop(0, '#4d88a8');
    waterG.addColorStop(0.5, '#69a7c2');
    waterG.addColorStop(1, '#3c6f8c');
    ctx.fillStyle = waterG;
    ctx.beginPath();
    ctx.moveTo(576, 236);
    ctx.quadraticCurveTo(548, 294, 586, 360);
    ctx.lineTo(640, 360);
    ctx.lineTo(640, 236);
    ctx.closePath();
    ctx.fill();
    // Rippling water highlights
    ctx.strokeStyle = 'rgba(220, 244, 252, 0.55)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 6; i += 1) {
      const ry = 250 + ((i * 19 + this.time * 9) % 102);
      const rx = 584 + Math.sin(ry * 0.05) * 14;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx + 18, ry);
      ctx.stroke();
    }

    // Packed dirt Main Street road with soft curved shoulders & wheel ruts
    const roadG = ctx.createLinearGradient(0, 152, 0, 240);
    roadG.addColorStop(0, '#aa8156');
    roadG.addColorStop(0.2, '#c79b6c');
    roadG.addColorStop(0.8, '#bd9062');
    roadG.addColorStop(1, '#9c7349');
    ctx.fillStyle = roadG;
    ctx.fillRect(0, 152, WORLD_LOGICAL_W, 88);
    // Wagon tracks
    ctx.fillStyle = 'rgba(110, 76, 44, 0.35)';
    ctx.fillRect(0, 179, WORLD_LOGICAL_W, 3);
    ctx.fillRect(0, 207, WORLD_LOGICAL_W, 3);

    // North wooden boardwalk with shaded planks
    const bwG = ctx.createLinearGradient(0, 134, 0, 153);
    bwG.addColorStop(0, '#b88250');
    bwG.addColorStop(1, '#855832');
    ctx.fillStyle = bwG;
    ctx.fillRect(22, 134, 594, 19);
    ctx.fillStyle = '#3f281c';
    ctx.fillRect(22, 151, 594, 2.5);
    ctx.strokeStyle = 'rgba(54, 34, 20, 0.38)';
    ctx.lineWidth = 0.8;
    for (let bx = 26; bx < 614; bx += 14) {
      ctx.beginPath();
      ctx.moveTo(bx, 134);
      ctx.lineTo(bx, 151);
      ctx.stroke();
    }

    // Main street storefronts (north row first)
    for (const b of TOWN_BUILDINGS) {
      if (b.id !== 'ranch') drawBuilding32(ctx, b, duskAmt, this.time);
    }

    // Street props (oak barrels, hitching post, lanterns)
    for (const bx of [146, 246, 392]) {
      ctx.fillStyle = '#6e452d';
      rr(ctx, bx, 140, 8, 10, 2.5);
      ctx.fill();
      ctx.strokeStyle = '#241813';
      ctx.lineWidth = 0.9;
      ctx.stroke();
      ctx.fillStyle = '#2e2b29';
      ctx.fillRect(bx, 143, 8, 1.2);
      ctx.fillRect(bx, 147, 8, 1.2);
    }

    // Rear/south Barn
    const barn = TOWN_BUILDINGS.find((b) => b.id === 'ranch');
    if (barn) drawBuilding32(ctx, barn, duskAmt, this.time);

    // Depth-sorted pines, townsfolk (following daily routines!), and player
    const drawList: Array<{ y: number; draw: () => void }> = [];

    for (const [tx, ty, sc] of [
      [18, 134, 0.92],
      [622, 132, 0.95],
      [216, 294, 1.05],
      [304, 314, 1.1],
      [446, 296, 1.02],
      [526, 318, 0.96],
    ] as const) {
      drawList.push({ y: ty, draw: () => drawPine32(ctx, tx, ty, sc) });
    }

    for (const r of game.residents) {
      if (r.locationZone !== 'town') continue;
      drawList.push({
        y: r.townY,
        draw: () => {
          drawCharacter32(ctx, r.id, r.townX, r.townY, {
            facingBack: r.facingBack,
            walkPhase: r.walkPhase,
            moving: r.isMoving,
            time: this.time,
          });
          const first = r.name.split(' ')[0]!;
          const color = r.isClient ? '#8ef5a8' : !r.met ? '#fae28a' : '#f5ebd6';
          drawTag(ctx, first, r.townX, r.townY - 50, color);
          if (!r.met) {
            const by = r.townY - 62 + Math.sin(this.time * 4.5 + r.townX * 0.05) * 1.5;
            ctx.fillStyle = '#fae28a';
            ctx.strokeStyle = '#241813';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(r.townX, by, 4, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
        },
      });
    }

    drawList.push({
      y: game.playerY,
      draw: () => {
        drawCharacter32(ctx, 'banker', game.playerX, game.playerY, {
          facingBack: game.playerFacingBack,
          walkPhase: game.playerStep,
          moving: game.playerMoving,
          time: this.time,
          scale: 1.04,
        });
      },
    });

    drawList.sort((a, b) => a.y - b.y);
    for (const d of drawList) d.draw();

    // Subtle proximity prompt tag above player
    const near = game.residents.find(
      (r) => r.locationZone === 'town' && Math.hypot(r.townX - game.playerX, r.townY - game.playerY) <= 46,
    );
    if (near && !game.uiPaused) {
      drawTag(ctx, `TALK · ${near.name.split(' ')[0]}`, game.playerX, game.playerY - 58, '#fae28a');
    } else if (game.playerY <= 162 && Math.abs(game.playerX - 320) <= 36 && !game.uiPaused) {
      drawTag(ctx, 'ENTER BANK', 320, 118, '#fae28a', 'rgba(47, 75, 57, 0.92)');
    }
  }

  private getBankPrompt(game: SilverCreekGame): string | null {
    const visitor = game
      .getBankVisitors()
      .find((r) => Math.hypot(game.playerX - r.bankSpotX, game.playerY - r.bankSpotY) <= 46);
    if (visitor) {
      return visitor.visitReason === 'loan' ? `SPEAK: ${visitor.name.split(' ')[0]} (LOAN)` : `GREET: ${visitor.name.split(' ')[0]}`;
    }
    if (Math.hypot(game.playerX - 148, game.playerY - 178) <= 46) return 'LEDGER (E)';
    if (Math.hypot(game.playerX - 494, game.playerY - 178) <= 46) return 'VAULT (E)';
    if (game.playerY >= 274 && Math.abs(game.playerX - 320) <= 38) return 'TO TOWN (E)';
    return null;
  }
}
