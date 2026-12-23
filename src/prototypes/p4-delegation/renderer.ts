import { drawPixelText } from '../../core/render/pixelFont.ts';
import { getSprites } from '../../core/render/sprites.ts';
import { PALETTE, VIRTUAL_HEIGHT, VIRTUAL_WIDTH } from '../../core/theme/palette.ts';
import {
  DOOR_POS,
  ROUTE_LABELS,
  VAULT_POS,
  getStaffProfile,
  type DelegationSim,
  type RouteRule,
  type TicketType,
} from './sim.ts';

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

function ruleColor(rule: RouteRule): string {
  if (rule === 'deposit') return PALETTE.sageMid;
  if (rule === 'loan') return PALETTE.brassMid;
  if (rule === 'vip') return PALETTE.burgundyMid;
  return PALETTE.denimMid;
}

function ticketBadge(ctx: CanvasRenderingContext2D, x: number, y: number, ticket: TicketType): void {
  if (ticket === 'deposit') {
    px(ctx, x - 6, y - 5, 12, 8, PALETTE.ink);
    px(ctx, x - 5, y - 4, 10, 6, PALETTE.sageMid);
    drawPixelText(ctx, '$', x, y - 3, { color: PALETTE.parchment, align: 'center' });
  } else if (ticket === 'loan') {
    px(ctx, x - 6, y - 5, 12, 8, PALETTE.ink);
    px(ctx, x - 5, y - 4, 10, 6, PALETTE.brassMid);
    drawPixelText(ctx, 'L', x, y - 3, { color: PALETTE.ink, align: 'center' });
  } else {
    px(ctx, x - 9, y - 5, 18, 8, PALETTE.ink);
    px(ctx, x - 8, y - 4, 16, 6, PALETTE.burgundyMid);
    // Tiny pixel gold crown/diamond dot
    px(ctx, x - 6, y - 2, 2, 2, PALETTE.goldShine);
    drawPixelText(ctx, 'VIP', x + 2, y - 3, { color: PALETTE.goldShine, align: 'center' });
  }
}

export class DelegationRenderer {
  private time = 0;
  private popups: FloatingPopup[] = [];

  pushPopup(text: string, x: number, y: number, color: string): void {
    this.popups.push({ text, x, y, color, life: 1.35, maxLife: 1.35 });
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

  render(ctx: CanvasRenderingContext2D, sim: DelegationSim, showMetrics: boolean): void {
    const sprites = getSprites();
    ctx.imageSmoothingEnabled = false;

    // Deep walnut surround
    px(ctx, 0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT, PALETTE.shadowDeep);
    // Outer bank frame
    px(ctx, 36, 20, 568, 314, PALETTE.ink);
    px(ctx, 38, 22, 564, 310, PALETTE.walnutDark);

    // Upper plaster back wall
    px(ctx, 48, 32, 544, 52, PALETTE.plasterMid);
    px(ctx, 48, 32, 544, 6, PALETTE.plasterShadow);

    // Wainscoting strip
    px(ctx, 48, 82, 544, 22, PALETTE.walnutMid);
    px(ctx, 48, 80, 544, 2, PALETTE.walnutLight);
    px(ctx, 48, 102, 544, 2, PALETTE.ink);
    for (let wx = 56; wx < 576; wx += 32) {
      px(ctx, wx, 86, 24, 13, PALETTE.walnutDark);
      px(ctx, wx + 1, 87, 22, 1, PALETTE.walnutLight);
    }

    // Flanking sunlit windows (clear of centered plaque!)
    const winXs = [78, 522];
    for (const winX of winXs) {
      px(ctx, winX - 2, 40, 42, 32, PALETTE.ink);
      px(ctx, winX, 42, 38, 28, PALETTE.walnutMid);
      px(ctx, winX + 3, 45, 32, 22, PALETTE.skyDay);
      px(ctx, winX + 3, 58, 32, 9, PALETTE.skyHorizon);
      px(ctx, winX + 18, 45, 2, 22, PALETTE.walnutMid);
      px(ctx, winX + 3, 55, 32, 2, PALETTE.walnutMid);
      px(ctx, winX - 2, 70, 42, 3, PALETTE.walnutLight);
    }

    // Brass-rimmed title plaque
    px(ctx, 206, 40, 228, 16, PALETTE.ink);
    px(ctx, 207, 41, 226, 14, PALETTE.brassDark);
    px(ctx, 208, 42, 224, 12, PALETTE.walnutDark);
    drawPixelText(ctx, 'DELEGATION LAB - 1855', 320, 46, { color: PALETTE.brassLight, align: 'center' });

    // Staggered pine floorboards
    for (let row = 0; row < 14; row += 1) {
      const y = 104 + row * 16;
      px(ctx, 48, y, 544, 16, row % 2 === 0 ? PALETTE.pineMid : '#a36f45');
      px(ctx, 48, y + 1, 544, 1, PALETTE.pineLight);
      px(ctx, 48, y + 15, 544, 1, PALETTE.walnutDark);
      const offset = (row % 2) * 24;
      for (let sx = 48 + offset; sx < 592; sx += 48) {
        px(ctx, sx, y + 2, 1, 13, PALETTE.walnutDark);
        px(ctx, sx + 2, y + 4, 1, 1, PALETTE.ink);
        px(ctx, sx + 2, y + 12, 1, 1, PALETTE.ink);
      }
    }

    // Sunlit shafts across floorboards
    ctx.fillStyle = PALETTE.sunbeam;
    for (const winX of winXs) {
      ctx.beginPath();
      ctx.moveTo(winX + 3, 72);
      ctx.lineTo(winX + 35, 72);
      ctx.lineTo(winX + 86, 232);
      ctx.lineTo(winX + 18, 232);
      ctx.closePath();
      ctx.fill();
    }

    // Runner carpet strip behind counters to the Vault
    px(ctx, 110, 118, 438, 30, PALETTE.walnutDark);
    px(ctx, 112, 120, 434, 26, '#4d6052');
    px(ctx, 112, 121, 434, 1, PALETTE.sageLight);
    px(ctx, 112, 144, 434, 1, PALETTE.sageLight);

    // Queue runner rugs for W1, W2, W3
    for (const st of sim.stations) {
      px(ctx, st.x - 24, 184, 48, 116, PALETTE.burgundyDark);
      px(ctx, st.x - 22, 186, 44, 112, PALETTE.burgundyMid);
      px(ctx, st.x - 20, 188, 40, 1, PALETTE.brassLight);
      px(ctx, st.x - 20, 295, 40, 1, PALETTE.brassLight);
    }

    // Velvet stanchion lane dividers between stations
    for (const rx of [222, 350]) {
      for (const ry of [190, 236, 280]) {
        if (ry < 280) {
          px(ctx, rx - 1, ry + 5, 3, 46, PALETTE.ink);
          px(ctx, rx, ry + 5, 1, 46, PALETTE.burgundyLight);
        }
        px(ctx, rx - 3, ry, 7, 10, PALETTE.ink);
        px(ctx, rx - 2, ry + 1, 5, 8, PALETTE.brassMid);
        px(ctx, rx - 1, ry + 2, 3, 2, PALETTE.goldShine);
      }
    }

    // Entrance door mat
    px(ctx, DOOR_POS.x - 36, 308, 72, 20, PALETTE.burgundyDark);
    px(ctx, DOOR_POS.x - 34, 310, 68, 16, PALETTE.burgundyMid);
    px(ctx, DOOR_POS.x - 32, 311, 64, 1, PALETTE.brassLight);
    drawPixelText(ctx, 'ENTRANCE', DOOR_POS.x, 316, { color: PALETTE.parchment, align: 'center' });

    // Iron Vault on rear-right wall (clickable to refill lowest empty drawer)
    const vx = VAULT_POS.x - 30;
    const vy = 84;
    px(ctx, vx - 2, vy - 2, 64, 62, PALETTE.ink);
    px(ctx, vx, vy, 60, 58, PALETTE.ironDark);
    px(ctx, vx + 3, vy + 3, 54, 52, PALETTE.ironMid);
    px(ctx, vx + 6, vy + 6, 48, 46, PALETTE.ironDark);
    px(ctx, vx + 8, vy + 8, 44, 42, PALETTE.ironMid);
    // Brass dial & rivets
    px(ctx, vx + 24, vy + 24, 12, 12, PALETTE.brassDark);
    px(ctx, vx + 26, vy + 26, 8, 8, PALETTE.brassLight);
    px(ctx, vx + 28, vy + 28, 4, 4, PALETTE.goldShine);
    for (let ry = vy + 10; ry <= vy + 46; ry += 12) {
      px(ctx, vx + 9, ry, 2, 2, PALETTE.ironHighlight);
      px(ctx, vx + 49, ry, 2, 2, PALETTE.ironHighlight);
    }
    // VAULT brass plaque
    px(ctx, vx + 12, vy - 13, 36, 11, PALETTE.ink);
    px(ctx, vx + 13, vy - 12, 34, 9, PALETTE.brassDark);
    px(ctx, vx + 14, vy - 11, 32, 7, PALETTE.walnutDark);
    drawPixelText(ctx, 'VAULT', vx + 30, vy - 10, { color: PALETTE.goldShine, align: 'center' });

    // Teller Windows (W1, W2, W3) + assigned staff sprites + routing badges
    for (const st of sim.stations) {
      const profile = getStaffProfile(st.staffId);
      const sx = st.x - 42;
      const sy = st.y - 16;

      // Staff standing behind desk
      if (profile) {
        const bob = st.activePatronId !== null ? Math.floor(this.time * 8) % 2 : 0;
        const spr = sprites.characters[profile.kind].front[bob]!;
        px(ctx, st.x - 5, st.y - 16, 10, 3, PALETTE.shadowWarm);
        ctx.drawImage(spr, Math.round(st.x - 8), Math.round(st.y - 36 - bob));

        // Energy bar above staff head
        const er = Math.max(0, Math.min(1, st.energy / 100));
        px(ctx, st.x - 10, st.y - 42, 20, 4, PALETTE.ink);
        px(ctx, st.x - 9, st.y - 41, Math.round(18 * er), 2, st.resting ? PALETTE.warn : PALETTE.sageLight);
        if (st.resting) {
          drawPixelText(ctx, 'REST', st.x, st.y - 49, { color: PALETTE.emberBright, align: 'center' });
        }
      }

      // Mahogany counter
      px(ctx, sx - 1, sy + 27, 86, 5, PALETTE.shadowWarm);
      px(ctx, sx - 1, sy + 2, 86, 26, PALETTE.ink);
      px(ctx, sx, sy + 3, 84, 7, PALETTE.walnutLight);
      px(ctx, sx, sy + 10, 84, 17, PALETTE.walnutMid);
      px(ctx, sx + 4, sy + 13, 34, 11, PALETTE.walnutDark);
      px(ctx, sx + 46, sy + 13, 34, 11, PALETTE.walnutDark);
      // Green blotter
      px(ctx, st.x - 18, sy + 4, 36, 5, PALETTE.sageMid);
      // Brass teller grille bars
      for (let bx = sx + 6; bx < sx + 80; bx += 10) {
        px(ctx, bx, sy - 6, 2, 10, PALETTE.brassMid);
        px(ctx, bx, sy - 6, 1, 9, PALETTE.brassLight);
      }
      px(ctx, sx + 4, sy - 7, 76, 2, PALETTE.brassDark);
      px(ctx, sx + 5, sy - 7, 74, 1, PALETTE.brassLight);

      // Routing plaque mounted neatly on the front mahogany panel (leaves teller face clear)
      const rCol = ruleColor(st.rule);
      px(ctx, st.x - 24, sy + 10, 48, 9, PALETTE.ink);
      px(ctx, st.x - 23, sy + 11, 46, 7, rCol);
      drawPixelText(ctx, `${st.label}:${ROUTE_LABELS[st.rule]}`, st.x, sy + 12, {
        color: PALETTE.parchment,
        align: 'center',
      });

      // Cash drawer pips on front edge
      for (let i = 0; i < st.maxCash; i += 1) {
        const pipX = st.x - 15 + i * 8;
        px(ctx, pipX, sy + 20, 6, 4, PALETTE.ink);
        px(ctx, pipX + 1, sy + 21, 4, 2, i < st.cash ? PALETTE.goldShine : PALETTE.burgundyDark);
      }
      if (st.cash <= 0) {
        px(ctx, st.x - 18, sy + 1, 36, 8, PALETTE.ink);
        px(ctx, st.x - 17, sy + 2, 34, 6, PALETTE.danger);
        drawPixelText(ctx, 'EMPTY', st.x, sy + 3, { color: PALETTE.parchment, align: 'center' });
      }

      // Service progress bar
      if (st.activePatronId !== null && st.busyDuration > 0) {
        const pct = Math.max(0, Math.min(1, 1 - st.busyTimer / st.busyDuration));
        px(ctx, st.x - 20, sy + 28, 40, 4, PALETTE.ink);
        px(ctx, st.x - 19, sy + 29, Math.round(38 * pct), 2, PALETTE.goldShine);
      }

      // Staff nameplate or MANUAL badge
      const plateText = profile ? profile.name : 'MANUAL';
      drawPixelText(ctx, plateText, st.x, sy + 34, {
        color: profile ? PALETTE.parchment : PALETTE.brassLight,
        shadow: PALETTE.ink,
        align: 'center',
      });
    }

    // Runner agent (Hattie)
    if (sim.runner.hired) {
      const walking = sim.runner.state === 'toVault' || sim.runner.state === 'toWindow';
      const frame = walking ? Math.floor(this.time * 10) % 3 : 0;
      const spr = sprites.characters.sheriff.front[frame]!;
      const rx = sim.runner.x;
      const ry = sim.runner.y;
      px(ctx, rx - 5, ry + 5, 10, 3, PALETTE.shadowWarm);
      ctx.drawImage(spr, Math.round(rx - 8), Math.round(ry - 16));
      if (sim.runner.state === 'toWindow' || sim.runner.state === 'scooping') {
        px(ctx, rx - 4, ry - 22, 8, 6, PALETTE.ink);
        px(ctx, rx - 3, ry - 21, 6, 4, PALETTE.brassMid);
        drawPixelText(ctx, '$', rx, ry - 21, { color: PALETTE.goldShine, align: 'center' });
      } else {
        drawPixelText(ctx, 'RUN', rx, ry - 22, { color: PALETTE.skyDay, shadow: PALETTE.ink, align: 'center' });
      }
    }

    // Depth-sorted patrons
    const sorted = [...sim.patrons].sort((a, b) => a.y - b.y);
    for (const p of sorted) {
      const moving = p.state === 'entering' || p.state === 'leaving';
      const frame = moving ? Math.floor(p.stepTimer) % 3 : 0;
      const bank = sprites.characters[p.kind];
      const spr = (p.facingBack ? bank.back[frame] : bank.front[frame])!;
      px(ctx, p.x - 5, p.y + 5, 10, 3, PALETTE.shadowWarm);
      ctx.drawImage(spr, Math.round(p.x - 8), Math.round(p.y - 16));

      if (p.state === 'queued' || p.state === 'entering') {
        ticketBadge(ctx, p.x, p.y - 21, p.ticket);
      }
      if (p.state === 'queued') {
        const ratio = Math.max(0, Math.min(1, p.patience / p.maxPatience));
        px(ctx, p.x - 8, p.y - 14, 16, 3, PALETTE.ink);
        px(
          ctx,
          p.x - 7,
          p.y - 13,
          Math.round(14 * ratio),
          1,
          ratio > 0.55 ? PALETTE.ok : ratio > 0.28 ? PALETTE.warn : PALETTE.danger,
        );
      }
    }

    // Optional Factorio-style Throughput Overlay in the clear floor zone below the Vault
    if (showMetrics) {
      const mx = 470;
      const my = 178;
      const mw = 116;
      const mh = 104;
      ctx.fillStyle = 'rgba(26, 17, 13, 0.88)';
      ctx.fillRect(mx, my, mw, mh);
      ctx.strokeStyle = PALETTE.brassMid;
      ctx.lineWidth = 1;
      ctx.strokeRect(mx + 0.5, my + 0.5, mw - 1, mh - 1);

      drawPixelText(ctx, 'THROUGHPUT', mx + 6, my + 6, { color: PALETTE.brassLight });
      drawPixelText(ctx, `${sim.metrics.throughputPerHour}/HR`, mx + mw - 6, my + 6, {
        color: PALETTE.goldShine,
        align: 'right',
      });

      // Sparkline chart
      const sx = mx + 6;
      const sy = my + 16;
      const sw = mw - 12;
      const sh = 24;
      px(ctx, sx, sy, sw, sh, '#1f1612');
      const maxVal = Math.max(20, ...sim.metrics.sparkline);
      const pts = sim.metrics.sparkline;
      const step = sw / Math.max(1, pts.length - 1);
      ctx.strokeStyle = PALETTE.sageLight;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      pts.forEach((v, i) => {
        const pxX = sx + i * step;
        const pxY = sy + sh - 2 - (v / maxVal) * (sh - 4);
        if (i === 0) ctx.moveTo(pxX, pxY);
        else ctx.lineTo(pxX, pxY);
      });
      ctx.stroke();

      // Utilization bars
      let by = my + 46;
      for (const st of sim.stations) {
        drawPixelText(ctx, st.label, mx + 6, by + 1, { color: PALETTE.parchment });
        px(ctx, mx + 22, by + 1, 62, 6, '#1f1612');
        const fillW = Math.round(60 * (st.utilizationPct / 100));
        px(
          ctx,
          mx + 23,
          by + 2,
          fillW,
          4,
          st.utilizationPct > 85 ? PALETTE.danger : st.utilizationPct > 55 ? PALETTE.warn : PALETTE.sageLight,
        );
        drawPixelText(ctx, `${st.utilizationPct}%`, mx + mw - 6, by + 1, {
          color: PALETTE.parchment,
          align: 'right',
        });
        by += 11;
      }

      drawPixelText(ctx, `WAIT ${sim.metrics.avgWaitSec}S`, mx + 6, my + 82, { color: PALETTE.skyDay });
      drawPixelText(ctx, `RUN ${sim.runner.tripsCompleted}`, mx + mw - 6, my + 82, {
        color: PALETTE.brassLight,
        align: 'right',
      });
      drawPixelText(ctx, sim.metrics.waveLabel, mx + mw * 0.5, my + 93, {
        color: PALETTE.parchment,
        align: 'center',
      });
    }

    // Floating popups
    for (const pop of this.popups) {
      ctx.globalAlpha = Math.max(0, Math.min(1, pop.life / pop.maxLife));
      drawPixelText(ctx, pop.text, pop.x, pop.y, { color: pop.color, shadow: PALETTE.ink, align: 'center' });
    }
    ctx.globalAlpha = 1;

    // Paused / 2X badge (clear of right sunlit window)
    if (sim.paused) {
      px(ctx, 452, 42, 52, 13, PALETTE.ink);
      px(ctx, 453, 43, 50, 11, PALETTE.burgundyMid);
      drawPixelText(ctx, 'PAUSED', 478, 46, { color: PALETTE.parchment, align: 'center' });
    } else if (sim.speed === 2) {
      px(ctx, 466, 42, 26, 13, PALETTE.ink);
      px(ctx, 467, 43, 24, 11, PALETTE.brassMid);
      drawPixelText(ctx, '2X', 479, 46, { color: PALETTE.ink, align: 'center' });
    }
  }
}
