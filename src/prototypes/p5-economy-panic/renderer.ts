import { drawPixelText } from '../../core/render/pixelFont.ts';
import { getSprites } from '../../core/render/sprites.ts';
import { PALETTE, VIRTUAL_HEIGHT, VIRTUAL_WIDTH } from '../../core/theme/palette.ts';
import { BELL_POS, DOOR_POS, VAULT_POS, type EconomyPanicSim } from './sim.ts';

interface FloatingPopup {
  text: string;
  x: number;
  y: number;
  color: string;
  life: number;
  maxLife: number;
}

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

export class EconomyPanicRenderer {
  private time = 0;
  private popups: FloatingPopup[] = [];

  pushPopup(text: string, x: number, y: number, color: string): void {
    this.popups.push({ text, x, y, color, life: 1.4, maxLife: 1.4 });
  }

  clearPopups(): void {
    this.popups = [];
  }

  update(dt: number): void {
    this.time += dt;
    this.popups = this.popups.filter((p) => {
      p.life -= dt;
      p.y -= dt * 18;
      return p.life > 0;
    });
  }

  render(ctx: CanvasRenderingContext2D, sim: EconomyPanicSim): void {
    const sprites = getSprites();
    ctx.imageSmoothingEnabled = false;

    const pulse = 0.5 + 0.5 * Math.sin(this.time * 7);

    // Deep exterior surround
    px(ctx, 0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT, PALETTE.shadowDeep);

    // Bank frame
    px(ctx, 44, 22, 552, 310, PALETTE.ink);
    px(ctx, 46, 24, 548, 306, PALETTE.walnutDark);

    // Upper plaster back wall
    px(ctx, 56, 34, 528, 52, PALETTE.plasterMid);
    px(ctx, 56, 34, 528, 6, PALETTE.plasterShadow);

    // Wainscoting
    px(ctx, 56, 84, 528, 22, PALETTE.walnutMid);
    px(ctx, 56, 82, 528, 2, PALETTE.walnutLight);
    px(ctx, 56, 104, 528, 2, PALETTE.ink);
    for (let wx = 66; wx < 570; wx += 32) {
      px(ctx, wx, 88, 24, 13, PALETTE.walnutDark);
      px(ctx, wx + 1, 89, 22, 1, PALETTE.walnutLight);
    }

    // Flanking sunlit windows (clear of centered plaque)
    const skyTop =
      sim.beat === 'robbery' ? '#2c3654' : sim.beat === 'run' ? '#9e533e' : sim.beat === 'boom' ? '#f5cf76' : PALETTE.skyDay;
    const skyLow =
      sim.beat === 'robbery' ? '#4a4e6b' : sim.beat === 'run' ? '#d98c54' : sim.beat === 'boom' ? '#fff0a8' : PALETTE.skyHorizon;
    const winXs = [152, 448];
    for (const winX of winXs) {
      px(ctx, winX - 2, 40, 42, 32, PALETTE.ink);
      px(ctx, winX, 42, 38, 28, PALETTE.walnutMid);
      px(ctx, winX + 3, 45, 32, 22, skyTop);
      px(ctx, winX + 3, 58, 32, 9, skyLow);
      px(ctx, winX + 18, 45, 2, 22, PALETTE.walnutMid);
      px(ctx, winX + 3, 55, 32, 2, PALETTE.walnutMid);
      px(ctx, winX - 2, 70, 42, 3, PALETTE.walnutLight);
    }

    // Centered brass-rimmed wall plaque (dynamic beat title)
    const plaqueText =
      sim.beat === 'boom'
        ? 'GOLD RUSH BOOM'
        : sim.beat === 'run'
          ? 'BANK RUN PANIC'
          : sim.beat === 'robbery'
            ? 'HOLD-UP ALARM'
            : 'PANIC + ROBBERY';
    const plaqueBg =
      sim.beat === 'robbery'
        ? PALETTE.burgundyDark
        : sim.beat === 'run'
          ? '#7c341d'
          : sim.beat === 'boom'
            ? '#6e5014'
            : PALETTE.walnutDark;
    px(ctx, 218, 41, 204, 16, PALETTE.ink);
    px(ctx, 219, 42, 202, 14, PALETTE.brassDark);
    px(ctx, 220, 43, 200, 12, plaqueBg);
    drawPixelText(ctx, plaqueText, 320, 47, { color: PALETTE.brassLight, align: 'center' });

    // Sheriff Alarm Bell on left back wall (clickable!)
    const bx = BELL_POS.x;
    const by = BELL_POS.y;
    const bellAlert = sim.beat === 'robbery' && !sim.alarmRung && pulse > 0.45;
    if (sim.beat === 'robbery') {
      ctx.fillStyle = sim.alarmRung
        ? `rgba(108, 178, 232, ${(0.22 + pulse * 0.14).toFixed(3)})`
        : `rgba(220, 62, 54, ${(0.25 + pulse * 0.25).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(bx, by, 22, 0, Math.PI * 2);
      ctx.fill();
    }
    px(ctx, bx - 10, by - 12, 20, 22, PALETTE.ink);
    px(ctx, bx - 9, by - 11, 18, 20, PALETTE.walnutDark);
    px(ctx, bx - 6, by - 7, 12, 10, bellAlert ? '#ff6961' : PALETTE.brassMid);
    px(ctx, bx - 5, by - 6, 10, 6, bellAlert ? PALETTE.goldShine : PALETTE.brassLight);
    px(ctx, bx - 2, by + 3, 4, 3, PALETTE.ink);
    drawPixelText(ctx, 'BELL', bx, by + 13, {
      color: sim.beat === 'robbery' ? PALETTE.goldShine : PALETTE.parchment,
      shadow: PALETTE.ink,
      align: 'center',
    });

    // Staggered pine floorboards
    for (let row = 0; row < 14; row += 1) {
      const y = 106 + row * 16;
      px(ctx, 56, y, 528, 16, row % 2 === 0 ? PALETTE.pineMid : '#a36f45');
      px(ctx, 56, y + 1, 528, 1, PALETTE.pineLight);
      px(ctx, 56, y + 15, 528, 1, PALETTE.walnutDark);
      const offset = (row % 2) * 24;
      for (let sx = 56 + offset; sx < 584; sx += 48) {
        px(ctx, sx, y + 2, 1, 13, PALETTE.walnutDark);
        px(ctx, sx + 2, y + 4, 1, 1, PALETTE.ink);
        px(ctx, sx + 2, y + 12, 1, 1, PALETTE.ink);
      }
    }

    // Center grand burgundy carpet
    px(ctx, 210, 184, 220, 118, PALETTE.burgundyDark);
    px(ctx, 214, 188, 212, 110, PALETTE.burgundyMid);
    px(ctx, 216, 190, 208, 1, PALETTE.brassLight);
    px(ctx, 216, 295, 208, 1, PALETTE.brassLight);

    // Entrance mat
    px(ctx, DOOR_POS.x - 36, 306, 72, 20, PALETTE.burgundyDark);
    px(ctx, DOOR_POS.x - 34, 308, 68, 16, PALETTE.burgundyMid);
    px(ctx, DOOR_POS.x - 32, 309, 64, 1, PALETTE.brassLight);
    drawPixelText(ctx, 'DOOR', DOOR_POS.x, 314, { color: PALETTE.parchment, align: 'center' });

    // Iron Vault on rear right
    const vx = VAULT_POS.x - 34;
    const vy = 84;
    px(ctx, vx - 2, vy - 2, 72, 66, PALETTE.ink);
    px(ctx, vx, vy, 68, 62, PALETTE.ironDark);
    px(ctx, vx + 3, vy + 3, 62, 56, PALETTE.ironMid);
    px(ctx, vx + 6, vy + 6, 56, 50, PALETTE.ironDark);
    px(ctx, vx + 8, vy + 8, 52, 46, PALETTE.ironMid);
    px(ctx, vx + 28, vy + 24, 12, 12, PALETTE.brassDark);
    px(ctx, vx + 30, vy + 26, 8, 8, PALETTE.brassLight);
    px(ctx, vx + 32, vy + 28, 4, 4, PALETTE.goldShine);

    // Iron Shutter overlay when locked during robbery
    if (sim.shutterTimer > 0) {
      for (let sy = vy + 6; sy < vy + 56; sy += 6) {
        px(ctx, vx + 6, sy, 56, 3, PALETTE.ironDark);
        px(ctx, vx + 6, sy + 1, 56, 1, PALETTE.ironHighlight);
      }
      drawPixelText(ctx, 'LOCKED', vx + 34, vy + 56, {
        color: PALETTE.skyDay,
        shadow: PALETTE.ink,
        align: 'center',
      });
    }

    // Security tier visual upgrades: Watchman lantern / Deputy / Iron bars
    if (sim.securityLevel >= 3) {
      for (const barX of [vx - 8, vx + 74]) {
        px(ctx, barX, vy + 4, 4, 56, PALETTE.ink);
        px(ctx, barX + 1, vy + 5, 2, 54, PALETTE.ironHighlight);
      }
    }
    if (sim.securityLevel >= 1) {
      // Warm brass watchman lantern glow
      ctx.fillStyle = PALETTE.lanternGlow;
      ctx.beginPath();
      ctx.arc(vx - 16, 114, 18, 0, Math.PI * 2);
      ctx.fill();
      px(ctx, vx - 19, 108, 6, 9, PALETTE.ink);
      px(ctx, vx - 18, 109, 4, 7, PALETTE.emberBright);
    }

    // Main double teller counter
    const counterX = 166;
    const counterY = 148;
    const counterW = 292;
    px(ctx, counterX - 2, counterY + 25, counterW + 4, 5, PALETTE.shadowWarm);
    // Banker behind desk
    const bankerSpr = sprites.characters.banker.front[0]!;
    ctx.drawImage(bankerSpr, Math.round(312), Math.round(counterY - 22));
    // Deputy standing guard if Security >= 2
    if (sim.securityLevel >= 2) {
      const depSpr = sprites.characters.sheriff.front[0]!;
      px(ctx, 476 - 5, 162, 10, 3, PALETTE.shadowWarm);
      ctx.drawImage(depSpr, 468, 140);
      drawPixelText(ctx, 'DEPUTY', 476, 134, { color: PALETTE.skyDay, shadow: PALETTE.ink, align: 'center' });
    }

    px(ctx, counterX - 2, counterY, counterW + 4, 26, PALETTE.ink);
    px(ctx, counterX, counterY + 1, counterW, 6, PALETTE.walnutLight);
    px(ctx, counterX, counterY + 7, counterW, 18, PALETTE.walnutMid);
    px(ctx, counterX + 10, counterY + 11, 80, 10, PALETTE.walnutDark);
    px(ctx, counterX + 106, counterY + 11, 80, 10, PALETTE.walnutDark);
    px(ctx, counterX + 202, counterY + 11, 80, 10, PALETTE.walnutDark);
    // Brass grille bars across counter
    for (let bx2 = counterX + 10; bx2 < counterX + counterW - 10; bx2 += 12) {
      px(ctx, bx2, counterY - 9, 2, 11, PALETTE.brassMid);
      px(ctx, bx2, counterY - 9, 1, 10, PALETTE.brassLight);
    }
    px(ctx, counterX + 6, counterY - 10, counterW - 12, 2, PALETTE.brassDark);
    px(ctx, counterX + 7, counterY - 10, counterW - 14, 1, PALETTE.brassLight);

    // Reserve vault plaque + bar
    px(ctx, vx + 12, vy - 12, 44, 10, PALETTE.ink);
    px(ctx, vx + 13, vy - 11, 42, 8, PALETTE.brassDark);
    drawPixelText(ctx, 'VAULT', vx + 34, vy - 9, { color: PALETTE.goldShine, align: 'center' });

    // Depth-sorted actors (patrons, allies, bandits, sheriff)
    const sorted = [...sim.actors].sort((a, b) => a.y - b.y);
    for (const a of sorted) {
      const moving = Math.hypot(a.targetX - a.x, a.targetY - a.y) > 2;
      const frame = moving ? Math.floor(a.stepTimer) % 3 : 0;
      const bank = sprites.characters[a.kind];
      const spr = (a.facingBack ? bank.back[frame] : bank.front[frame])!;
      px(ctx, a.x - 5, a.y + 5, 10, 3, PALETTE.shadowWarm);
      ctx.drawImage(spr, Math.round(a.x - 8), Math.round(a.y - 16));

      if (a.role === 'bandit') {
        px(ctx, a.x - 5, a.y - 14, 10, 3, PALETTE.ink); // bandit mask band
        px(ctx, a.x - 4, a.y - 24, 8, 8, PALETTE.ink);
        px(ctx, a.x - 3, a.y - 23, 6, 6, PALETTE.danger);
        drawPixelText(ctx, '!', a.x, a.y - 22, { color: PALETTE.parchment, align: 'center' });
      } else if (a.role === 'ally') {
        px(ctx, a.x - 16, a.y - 24, 32, 8, PALETTE.ink);
        px(ctx, a.x - 15, a.y - 23, 30, 6, PALETTE.sageMid);
        drawPixelText(ctx, a.label, a.x, a.y - 22, { color: PALETTE.parchment, align: 'center' });
      } else if (a.role === 'sheriff') {
        px(ctx, a.x - 20, a.y - 24, 40, 8, PALETTE.ink);
        px(ctx, a.x - 19, a.y - 23, 38, 6, PALETTE.denimMid);
        drawPixelText(ctx, 'SHERIFF', a.x, a.y - 22, { color: PALETTE.goldShine, align: 'center' });
      }
    }

    // Dynamic beat lighting wash
    if (sim.beat === 'boom') {
      ctx.fillStyle = 'rgba(255, 224, 118, 0.12)';
      ctx.fillRect(56, 34, 528, 290);
      // Twinkling gold dust motes
      ctx.fillStyle = PALETTE.goldShine;
      for (let i = 0; i < 14; i += 1) {
        const mx = 70 + ((i * 39 + this.time * 12) % 500);
        const my = 50 + ((i * 29 + this.time * 22) % 240);
        ctx.fillRect(Math.round(mx), Math.round(my), 2, 2);
      }
    } else if (sim.beat === 'run') {
      ctx.fillStyle = `rgba(184, 60, 53, ${(0.08 + pulse * 0.08).toFixed(3)})`;
      ctx.fillRect(56, 34, 528, 290);
    } else if (sim.beat === 'robbery') {
      ctx.fillStyle = 'rgba(22, 28, 52, 0.30)';
      ctx.fillRect(56, 34, 528, 290);
      // Soft lantern pools around bell and counter
      ctx.fillStyle = 'rgba(255, 198, 92, 0.16)';
      ctx.beginPath();
      ctx.arc(312, 148, 86, 0, Math.PI * 2);
      ctx.fill();
    }

    // Active Beat Progress / Meter Bar centered right below plaque
    if (sim.beat !== 'calm' && sim.phase === 'active') {
      const mx = 220;
      const my = 62;
      const mw = 200;
      px(ctx, mx, my, mw, 13, PALETTE.ink);
      if (sim.beat === 'boom') {
        const pct = Math.max(0, Math.min(1, sim.beatTimer / sim.beatDuration));
        px(ctx, mx + 2, my + 2, Math.round((mw - 4) * pct), 9, PALETTE.brassLight);
        drawPixelText(ctx, `BOOM ${Math.ceil(sim.beatDuration - sim.beatTimer)}S`, 320, my + 4, {
          color: PALETTE.ink,
          align: 'center',
        });
      } else if (sim.beat === 'run') {
        const pct = Math.max(0, Math.min(1, sim.panic / 100));
        px(ctx, mx + 2, my + 2, Math.round((mw - 4) * pct), 9, pct > 0.5 ? PALETTE.danger : PALETTE.warn);
        drawPixelText(ctx, `PANIC ${Math.round(sim.panic)}%`, 320, my + 4, {
          color: PALETTE.parchment,
          shadow: PALETTE.ink,
          align: 'center',
        });
      } else {
        const pct = Math.max(0, Math.min(1, sim.getRobberyProgress() / 100));
        px(ctx, mx + 2, my + 2, Math.round((mw - 4) * pct), 9, PALETTE.danger);
        const label = sim.alarmRung ? `SHERIFF ${Math.max(0, sim.sheriffEta).toFixed(1)}S` : `LOOT ${sim.getRobberyProgress()}%`;
        drawPixelText(ctx, label, 320, my + 4, {
          color: PALETTE.parchment,
          shadow: PALETTE.ink,
          align: 'center',
        });
      }
    }

    // Balance-sheet visual liquidity gauge on far left floor (no overlap with counter!)
    const gx = 64;
    const gy = 178;
    const gw = 84;
    const gh = 92;
    ctx.fillStyle = 'rgba(26, 17, 13, 0.85)';
    ctx.fillRect(gx, gy, gw, gh);
    ctx.strokeStyle = PALETTE.brassMid;
    ctx.lineWidth = 1;
    ctx.strokeRect(gx + 0.5, gy + 0.5, gw - 1, gh - 1);

    const resPct = sim.getActualReservePct();
    drawPixelText(ctx, 'RESERVES', gx + gw * 0.5, gy + 6, { color: PALETTE.brassLight, align: 'center' });
    px(ctx, gx + 10, gy + 18, gw - 20, 46, '#1f1612');
    const barH = Math.round(44 * (resPct / 100));
    px(
      ctx,
      gx + 11,
      gy + 63 - barH,
      gw - 22,
      barH,
      resPct >= 40 ? PALETTE.sageLight : resPct >= 25 ? PALETTE.warn : PALETTE.danger,
    );
    // Target reserve dashed line
    const targetY = Math.round(gy + 63 - 44 * (sim.targetReservePct / 100));
    px(ctx, gx + 8, targetY, gw - 16, 1, PALETTE.goldShine);

    drawPixelText(ctx, `${resPct}%`, gx + gw * 0.5, gy + 68, { color: PALETTE.parchment, align: 'center' });
    drawPixelText(ctx, `LENT $${sim.lentOut}`, gx + gw * 0.5, gy + 80, { color: PALETTE.skyDay, align: 'center' });

    // Floating feedback popups
    for (const pop of this.popups) {
      ctx.globalAlpha = Math.max(0, Math.min(1, pop.life / pop.maxLife));
      drawPixelText(ctx, pop.text, pop.x, pop.y, { color: pop.color, shadow: PALETTE.ink, align: 'center' });
    }
    ctx.globalAlpha = 1;

    // Paused stamp clear of windows
    if (sim.paused) {
      px(ctx, 294, 114, 52, 13, PALETTE.ink);
      px(ctx, 295, 115, 50, 11, PALETTE.burgundyMid);
      drawPixelText(ctx, 'PAUSED', 320, 118, { color: PALETTE.parchment, align: 'center' });
    }
  }
}
