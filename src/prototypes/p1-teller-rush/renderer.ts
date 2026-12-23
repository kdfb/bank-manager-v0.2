import { drawPixelText } from '../../core/render/pixelFont.ts';
import { getSprites } from '../../core/render/sprites.ts';
import { PALETTE, TILE_SIZE, VIRTUAL_HEIGHT, VIRTUAL_WIDTH } from '../../core/theme/palette.ts';
import {
  DOOR_POS,
  ROOM_BOUNDS,
  SHIFT_DURATION,
  VAULT_POS,
  type TellerRushSim,
} from './sim.ts';

interface Popup {
  text: string;
  x: number;
  y: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
}

/**
 * Crisp 640×360 pixel-art renderer for Prototype 1 (Teller Rush & Shift Pacing).
 */
export class TellerRushRenderer {
  private readonly sprites = getSprites();
  private popups: Popup[] = [];
  private time = 0;

  pushPopup(text: string, x: number, y: number, color: string): void {
    this.popups.push({ text, x, y, vy: -20, life: 1.15, maxLife: 1.15, color });
  }

  clearPopups(): void {
    this.popups = [];
  }

  update(dt: number): void {
    this.time += dt;
    for (const p of this.popups) {
      p.y += p.vy * dt;
      p.life -= dt;
    }
    this.popups = this.popups.filter((p) => p.life > 0);
  }

  render(ctx: CanvasRenderingContext2D, sim: TellerRushSim): void {
    const progress = Math.max(0, Math.min(1, sim.elapsed / SHIFT_DURATION));
    const wave = sim.getWaveLabel();
    const needsVault = sim.windows.some((win) => {
      const front = sim.getQueue(win.id)[0];
      return front && front.state === 'waiting' && front.tx === 'withdrawal' && win.cash < front.amount;
    });

    // 1. Cutaway walnut framing
    ctx.fillStyle = PALETTE.shadowDeep;
    ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
    ctx.fillStyle = PALETTE.walnutDark;
    ctx.fillRect(32, 24, 576, 316);
    ctx.fillStyle = PALETTE.walnutMid;
    ctx.fillRect(36, 28, 568, 308);

    // 2. Plaster back wall & wainscoting
    ctx.fillStyle = PALETTE.plasterMid;
    ctx.fillRect(48, 40, 544, 72);
    ctx.fillStyle = PALETTE.plasterShadow;
    ctx.fillRect(48, 40, 544, 8);
    ctx.fillStyle = PALETTE.plasterLight;
    ctx.fillRect(48, 48, 544, 4);
    ctx.fillStyle = PALETTE.walnutMid;
    ctx.fillRect(48, 86, 544, 26);
    ctx.fillStyle = PALETTE.pineMid;
    ctx.fillRect(48, 84, 544, 3);
    for (let x = 56; x < 584; x += 32) {
      ctx.fillStyle = PALETTE.walnutDark;
      ctx.fillRect(x, 90, 24, 18);
      ctx.fillStyle = PALETTE.walnutLight;
      ctx.fillRect(x + 2, 92, 20, 14);
    }

    // 3. Windows (sky transitions gently toward warm amber afternoon as 5 PM nears)
    this.drawWindow(ctx, 96, 48, progress);
    this.drawWindow(ctx, 248, 48, progress);

    ctx.drawImage(this.sprites.charter, 186, 54);
    ctx.drawImage(this.sprites.charter, 344, 54);
    ctx.drawImage(this.sprites.lantern, 158, 52);
    ctx.drawImage(this.sprites.lantern, 402, 52);

    // Vault recess & door
    ctx.fillStyle = PALETTE.stoneDark;
    ctx.fillRect(468, 48, 76, 68);
    ctx.drawImage(this.sprites.vaultDoor, 478, 56);
    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(VAULT_POS.x - 31, 36, 62, 11);
    ctx.fillStyle = PALETTE.brassDark;
    ctx.fillRect(VAULT_POS.x - 30, 37, 60, 1);
    ctx.fillRect(VAULT_POS.x - 30, 45, 60, 1);
    drawPixelText(ctx, `VAULT $${sim.vaultCash}`, VAULT_POS.x, 39, {
      color: needsVault ? PALETTE.emberBright : PALETTE.goldShine,
      align: 'center',
    });

    // Pulsing brass beacon when a patron needs cash from the vault
    if (needsVault && sim.banker.carryingGold === 0) {
      const bob = Math.round(Math.sin(this.time * 8) * 2);
      ctx.fillStyle = PALETTE.ink;
      ctx.fillRect(VAULT_POS.x - 19, 118 + bob, 38, 10);
      ctx.fillStyle = PALETTE.emberMid;
      ctx.fillRect(VAULT_POS.x - 18, 119 + bob, 36, 8);
      drawPixelText(ctx, 'REFILL', VAULT_POS.x, 121 + bob, {
        color: PALETTE.parchment,
        align: 'center',
      });
    }

    // 4. Staggered horizontal pine floorboards
    for (let row = 0; row < 14; row++) {
      const y = ROOM_BOUNDS.top + row * TILE_SIZE;
      const h = Math.min(TILE_SIZE, ROOM_BOUNDS.bottom - y);
      if (h <= 0) break;
      const rowOffset = (row * 19) % 48;
      for (let sub = 0; sub < 2; sub++) {
        const py = y + sub * 8;
        const ph = Math.min(8, ROOM_BOUNDS.bottom - py);
        if (ph <= 0) break;
        const tone = (row + sub) % 3 === 0 ? PALETTE.pineMid : (row + sub) % 2 === 0 ? '#b98555' : PALETTE.pineLight;
        ctx.fillStyle = tone;
        ctx.fillRect(ROOM_BOUNDS.left, py, ROOM_BOUNDS.right - ROOM_BOUNDS.left, ph);
        ctx.fillStyle = 'rgba(255, 232, 186, 0.14)';
        ctx.fillRect(ROOM_BOUNDS.left, py, ROOM_BOUNDS.right - ROOM_BOUNDS.left, 1);
        ctx.fillStyle = PALETTE.pineDark;
        ctx.fillRect(ROOM_BOUNDS.left, py + ph - 1, ROOM_BOUNDS.right - ROOM_BOUNDS.left, 1);
        const shift = (rowOffset + sub * 24) % 48;
        for (let x = ROOM_BOUNDS.left + shift; x < ROOM_BOUNDS.right; x += 48) {
          ctx.fillStyle = PALETTE.pineDark;
          ctx.fillRect(x, py, 1, ph);
        }
      }
    }

    // Side trims & wall shadow
    ctx.fillStyle = PALETTE.walnutDark;
    ctx.fillRect(ROOM_BOUNDS.left - 4, ROOM_BOUNDS.top, 4, ROOM_BOUNDS.bottom - ROOM_BOUNDS.top);
    ctx.fillRect(ROOM_BOUNDS.right, ROOM_BOUNDS.top, 4, ROOM_BOUNDS.bottom - ROOM_BOUNDS.top);
    ctx.fillStyle = PALETTE.shadowWarm;
    ctx.fillRect(ROOM_BOUNDS.left, ROOM_BOUNDS.top, ROOM_BOUNDS.right - ROOM_BOUNDS.left, 8);

    // 5. Dual queue runner rugs leading from entrance to Window 1 & Window 2
    this.drawQueueRug(ctx, sim.windows[0].x, 190, 96);
    this.drawQueueRug(ctx, sim.windows[1].x, 190, 96);
    // Connecting foyer carpet
    ctx.fillStyle = PALETTE.burgundyDark;
    ctx.fillRect(168, 266, 184, 24);
    ctx.fillStyle = PALETTE.burgundyMid;
    ctx.fillRect(172, 270, 176, 16);
    ctx.fillStyle = PALETTE.burgundyDark;
    ctx.fillRect(DOOR_POS.x - 28, 286, 56, 40);
    ctx.fillStyle = PALETTE.burgundyMid;
    ctx.fillRect(DOOR_POS.x - 24, 286, 48, 40);

    // Entrance threshold
    ctx.fillStyle = PALETTE.walnutDark;
    ctx.fillRect(DOOR_POS.x - 34, 326, 68, 12);
    ctx.fillStyle = PALETTE.pineSunlit;
    ctx.fillRect(DOOR_POS.x - 28, 326, 56, 4);
    ctx.fillStyle = PALETTE.skyHorizon;
    ctx.fillRect(DOOR_POS.x - 24, 330, 48, 8);

    // Brass stanchion posts separating queue lanes
    for (const px of [244, 276]) {
      ctx.fillStyle = PALETTE.ink;
      ctx.fillRect(px - 2, 198, 5, 16);
      ctx.fillStyle = PALETTE.brassMid;
      ctx.fillRect(px - 1, 199, 3, 14);
      ctx.fillStyle = PALETTE.goldShine;
      ctx.fillRect(px - 1, 197, 3, 2);
    }

    // 6. Y-sorted entities
    const drawList: Array<{ y: number; draw: () => void }> = [];

    const stoveFrame = Math.floor(this.time * 5) % 3;
    drawList.push({
      y: 138,
      draw: () => {
        ctx.drawImage(this.sprites.potbellyStove[stoveFrame]!, 64, 102);
        const flicker = 0.14 + Math.sin(this.time * 9) * 0.03;
        ctx.fillStyle = `rgba(255, 168, 72, ${flicker.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(76, 132, 34, 0, Math.PI * 2);
        ctx.fill();
      },
    });

    drawList.push({ y: 132, draw: () => ctx.drawImage(this.sprites.pottedFern, 560, 108) });
    drawList.push({ y: 318, draw: () => ctx.drawImage(this.sprites.pottedFern, 62, 294) });
    drawList.push({ y: 318, draw: () => ctx.drawImage(this.sprites.pottedFern, 562, 294) });
    drawList.push({ y: 278, draw: () => ctx.drawImage(this.sprites.bench, 74, 258) });
    drawList.push({ y: 278, draw: () => ctx.drawImage(this.sprites.bench, 514, 258) });

    drawList.push({
      y: 174,
      draw: () => this.drawCounter(ctx, sim),
    });

    // Patrons
    for (const p of sim.patrons) {
      drawList.push({
        y: p.y,
        draw: () => {
          const frame = p.walkPhase === 0 ? 0 : Math.floor(p.walkPhase) % 2 === 0 ? 1 : 2;
          const sheet = this.sprites.characters[p.kind];
          const sprite = p.facingBack ? sheet.back[frame]! : sheet.front[frame]!;
          const px = Math.round(p.x - 8);
          const py = Math.round(p.y - 22);

          ctx.fillStyle = PALETTE.shadowWarm;
          ctx.fillRect(px + 3, py + 20, 10, 3);
          ctx.drawImage(sprite, px, py);

          if (p.state === 'waiting') {
            const win = sim.windows[p.windowId];
            const isFront = sim.getQueue(win.id)[0]?.id === p.id;
            const lowCash = p.tx === 'withdrawal' && win.cash < p.amount;
            const isDeposit = p.tx === 'deposit';
            const bob = Math.round(Math.sin(this.time * 4 + p.id) * 1);

            if (isFront) {
              // Crisp transaction bubble with deposit/withdrawal color cue
              const bx = px - 9;
              const by = py - 15 + bob;
              ctx.fillStyle = PALETTE.ink;
              ctx.fillRect(bx, by, 34, 12);
              ctx.fillStyle = lowCash ? PALETTE.danger : isDeposit ? PALETTE.sageDark : PALETTE.burgundyMid;
              ctx.fillRect(bx + 1, by + 1, 32, 10);
              const label = `${isDeposit ? '+' : '-'}$${p.amount}`;
              drawPixelText(ctx, label, bx + 17, by + 3, {
                color: PALETTE.parchment,
                align: 'center',
              });
            }

            // Patience bar directly above patron (or under bubble)
            const ratio = Math.max(0, Math.min(1, p.patience / p.maxPatience));
            const barY = isFront ? py - 2 + bob : py - 5;
            ctx.fillStyle = PALETTE.ink;
            ctx.fillRect(px + 1, barY, 14, 3);
            ctx.fillStyle = ratio > 0.55 ? PALETTE.ok : ratio > 0.28 ? PALETTE.warn : PALETTE.danger;
            ctx.fillRect(px + 2, barY + 1, Math.round(12 * ratio), 1);
          }
        },
      });
    }

    // Banker sprite + carried gold satchel
    drawList.push({
      y: sim.banker.y,
      draw: () => {
        const b = sim.banker;
        const frame = b.walkPhase === 0 ? 0 : Math.floor(b.walkPhase) % 2 === 0 ? 1 : 2;
        const sheet = this.sprites.characters.banker;
        const sprite = b.facingBack ? sheet.back[frame]! : sheet.front[frame]!;
        const px = Math.round(b.x - 8);
        const py = Math.round(b.y - 22);
        ctx.fillStyle = PALETTE.shadowWarm;
        ctx.fillRect(px + 2, py + 20, 12, 3);
        ctx.drawImage(sprite, px, py);

        if (b.carryingGold > 0) {
          // Draw crisp gold satchel held on the banker's right side
          ctx.fillStyle = PALETTE.ink;
          ctx.fillRect(px + 12, py + 11, 8, 9);
          ctx.fillStyle = PALETTE.brassDark;
          ctx.fillRect(px + 13, py + 12, 6, 7);
          ctx.fillStyle = PALETTE.goldShine;
          ctx.fillRect(px + 14, py + 13, 4, 3);
          drawPixelText(ctx, `$${b.carryingGold}`, px + 16, py + 2, {
            color: PALETTE.goldShine,
            shadow: PALETTE.ink,
            align: 'center',
          });
        }
      },
    });

    drawList.sort((a, b) => a.y - b.y);
    for (const item of drawList) item.draw();

    // 7. Sunbeams & golden-hour evening tint
    this.drawSunbeam(ctx, 96, 62, 124, progress);
    this.drawSunbeam(ctx, 248, 62, 134, progress);

    if (progress > 0.62) {
      const dusk = Math.min(0.2, (progress - 0.62) * 0.52);
      ctx.fillStyle = `rgba(220, 130, 52, ${dusk.toFixed(3)})`;
      ctx.fillRect(48, 40, 544, 286);
    }

    // Lantern glow pools
    ctx.fillStyle = PALETTE.lanternGlow;
    ctx.beginPath();
    ctx.arc(163, 61, 22, 0, Math.PI * 2);
    ctx.arc(407, 61, 22, 0, Math.PI * 2);
    ctx.fill();

    // 8. Top diegetic clock & day progress ribbon
    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(216, 29, 208, 9);
    ctx.fillStyle = PALETTE.walnutDark;
    ctx.fillRect(217, 30, 206, 7);
    ctx.fillStyle = wave === 'RUSH HOUR' ? PALETTE.emberMid : PALETTE.brassLight;
    ctx.fillRect(218, 31, Math.round(204 * progress), 5);
    drawPixelText(ctx, `${sim.getClockLabel()} - ${wave}`, 320, 20, {
      color: wave === 'RUSH HOUR' ? PALETTE.emberBright : PALETTE.goldShine,
      shadow: PALETTE.ink,
      align: 'center',
    });

    // Compact PAUSED stamp in lower lobby so drawers & queues remain readable while inspecting
    if (sim.mode === 'pauseable' && sim.paused && sim.phase === 'playing') {
      ctx.fillStyle = 'rgba(24, 16, 12, 0.24)';
      ctx.fillRect(48, 40, 544, 286);
      ctx.fillStyle = PALETTE.ink;
      ctx.fillRect(460, 294, 118, 22);
      ctx.fillStyle = PALETTE.parchment;
      ctx.fillRect(462, 296, 114, 18);
      drawPixelText(ctx, 'PAUSED', 519, 300, {
        color: PALETTE.walnutDark,
        scale: 2,
        align: 'center',
      });
    }

    // 9. Floating popups
    for (const pop of this.popups) {
      const alpha = Math.min(1, pop.life / (pop.maxLife * 0.45));
      ctx.save();
      ctx.globalAlpha = alpha;
      drawPixelText(ctx, pop.text, Math.round(pop.x), Math.round(pop.y), {
        color: pop.color,
        shadow: PALETTE.ink,
        align: 'center',
      });
      ctx.restore();
    }
  }

  private drawQueueRug(ctx: CanvasRenderingContext2D, centerX: number, topY: number, height: number): void {
    ctx.fillStyle = PALETTE.burgundyDark;
    ctx.fillRect(centerX - 24, topY, 48, height);
    ctx.fillStyle = PALETTE.burgundyMid;
    ctx.fillRect(centerX - 20, topY + 3, 40, height - 6);
    ctx.fillStyle = PALETTE.brassMid;
    ctx.fillRect(centerX - 18, topY + 5, 36, 1);
    ctx.fillRect(centerX - 18, topY + height - 6, 36, 1);
  }

  private drawCounter(ctx: CanvasRenderingContext2D, sim: TellerRushSim): void {
    const { counterMinX, counterMaxX } = ROOM_BOUNDS;
    ctx.fillStyle = PALETTE.shadowWarm;
    ctx.fillRect(counterMinX - 2, 174, counterMaxX - counterMinX + 4, 8);

    // Walnut front facade
    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(counterMinX, 158, counterMaxX - counterMinX, 18);
    ctx.fillStyle = PALETTE.walnutMid;
    ctx.fillRect(counterMinX + 2, 160, counterMaxX - counterMinX - 4, 14);
    for (let x = counterMinX + 8; x < counterMaxX - 12; x += 28) {
      ctx.fillStyle = PALETTE.walnutDark;
      ctx.fillRect(x, 163, 20, 9);
      ctx.fillStyle = PALETTE.walnutLight;
      ctx.fillRect(x + 1, 164, 18, 7);
    }

    // Polished pine top
    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(counterMinX - 2, 151, counterMaxX - counterMinX + 4, 8);
    ctx.fillStyle = PALETTE.pineLight;
    ctx.fillRect(counterMinX, 153, counterMaxX - counterMinX, 4);
    ctx.fillStyle = PALETTE.pineSunlit;
    ctx.fillRect(counterMinX, 153, counterMaxX - counterMinX, 1);

    // Two brass teller windows with live cash drawer gauges & service progress bars
    for (const win of sim.windows) {
      const wx = win.x - 28;
      ctx.fillStyle = PALETTE.brassDark;
      ctx.fillRect(wx, 134, 3, 19);
      ctx.fillRect(wx + 53, 134, 3, 19);
      ctx.fillRect(wx, 134, 56, 3);
      ctx.fillStyle = PALETTE.brassLight;
      ctx.fillRect(wx + 1, 135, 1, 17);
      ctx.fillRect(wx + 54, 135, 1, 17);
      ctx.fillRect(wx + 1, 135, 54, 1);

      for (const bx of [wx + 8, wx + 13, wx + 43, wx + 48]) {
        ctx.fillStyle = PALETTE.brassMid;
        ctx.fillRect(bx, 137, 1, 15);
      }

      // Cash drawer badge built onto counter front
      const ratio = Math.max(0, Math.min(1, win.cash / win.maxCash));
      const barColor = ratio > 0.45 ? PALETTE.ok : ratio > 0.2 ? PALETTE.warn : PALETTE.danger;
      ctx.fillStyle = PALETTE.ink;
      ctx.fillRect(win.x - 20, 160, 40, 14);
      ctx.fillStyle = PALETTE.parchment;
      ctx.fillRect(win.x - 19, 161, 38, 12);
      drawPixelText(ctx, `$${win.cash}`, win.x, 163, { color: PALETTE.ink, align: 'center' });
      ctx.fillStyle = PALETTE.walnutDark;
      ctx.fillRect(win.x - 16, 169, 32, 3);
      ctx.fillStyle = barColor;
      ctx.fillRect(win.x - 16, 169, Math.round(32 * ratio), 3);

      // Active service ring/progress bar above brass window
      if (win.servingPatronId !== null) {
        const sp = Math.max(0, Math.min(1, win.serveProgress));
        ctx.fillStyle = PALETTE.ink;
        ctx.fillRect(win.x - 18, 125, 36, 6);
        ctx.fillStyle = PALETTE.walnutDark;
        ctx.fillRect(win.x - 17, 126, 34, 4);
        ctx.fillStyle = PALETTE.goldShine;
        ctx.fillRect(win.x - 17, 126, Math.round(34 * sp), 4);
      } else {
        drawPixelText(ctx, `W${win.id + 1}`, win.x, 126, {
          color: PALETTE.brassLight,
          shadow: PALETTE.ink,
          align: 'center',
        });
      }
    }

    ctx.drawImage(this.sprites.bankerLamp, 140, 140);
    ctx.drawImage(this.sprites.ledgerBook, 253, 147);
    ctx.drawImage(this.sprites.serviceBell, 256, 138);
  }

  private drawWindow(ctx: CanvasRenderingContext2D, x: number, y: number, progress: number): void {
    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(x - 2, y - 2, 48, 38);
    ctx.fillStyle = PALETTE.walnutMid;
    ctx.fillRect(x, y, 44, 34);
    ctx.fillStyle = progress > 0.65 ? '#d9a47e' : PALETTE.skyDay;
    ctx.fillRect(x + 3, y + 3, 38, 18);
    ctx.fillStyle = progress > 0.65 ? '#f2c179' : PALETTE.skyHorizon;
    ctx.fillRect(x + 3, y + 21, 38, 9);
    ctx.fillStyle = PALETTE.sageDark;
    for (let i = 0; i < 6; i++) {
      const px = x + 4 + i * 6;
      const h = 4 + (i % 3) * 3;
      ctx.fillRect(px, y + 24 - h, 5, h + 6);
    }
    ctx.fillStyle = PALETTE.walnutMid;
    ctx.fillRect(x + 21, y + 3, 2, 28);
    ctx.fillRect(x + 3, y + 16, 38, 2);
    ctx.fillStyle = PALETTE.pineLight;
    ctx.fillRect(x - 2, y + 32, 48, 4);
  }

  private drawSunbeam(ctx: CanvasRenderingContext2D, x: number, y: number, height: number, progress: number): void {
    const shift = Math.round(progress * 28);
    ctx.fillStyle = progress > 0.65 ? 'rgba(255, 198, 118, 0.14)' : PALETTE.sunbeam;
    ctx.beginPath();
    ctx.moveTo(x + 3, y + 18);
    ctx.lineTo(x + 41, y + 18);
    ctx.lineTo(x + 86 + shift, y + height);
    ctx.lineTo(x + 30 + shift, y + height);
    ctx.closePath();
    ctx.fill();
  }
}
