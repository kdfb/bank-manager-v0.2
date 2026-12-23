import { drawPixelText } from '../../core/render/pixelFont.ts';
import { getSprites } from '../../core/render/sprites.ts';
import { PALETTE, TILE_SIZE, VIRTUAL_HEIGHT, VIRTUAL_WIDTH } from '../../core/theme/palette.ts';
import {
  DOOR_TILES,
  FIXTURE_SPECS,
  GRID_COLS,
  GRID_ORIGIN_X,
  GRID_ORIGIN_Y,
  GRID_ROWS,
  gridToWorldCenter,
  type BuildTool,
  type FloorFlowSim,
  type GridPoint,
  type PlacedFixture,
} from './sim.ts';

export interface OverlayFlags {
  grid: boolean;
  flow: boolean;
  safety: boolean;
  comfort: boolean;
}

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

function drawFixture(
  ctx: CanvasRenderingContext2D,
  fx: PlacedFixture,
  sim: FloorFlowSim,
  time: number,
  showSafety: boolean,
): void {
  const x = GRID_ORIGIN_X + fx.col * TILE_SIZE;
  const y = GRID_ORIGIN_Y + fx.row * TILE_SIZE;

  if (fx.type === 'teller') {
    // Ground shadow
    px(ctx, x - 1, y + 14, 34, 4, PALETTE.shadowWarm);
    // Mahogany counter body (3/4 overhang)
    px(ctx, x - 1, y - 5, 34, 21, PALETTE.ink);
    px(ctx, x, y - 4, 32, 6, PALETTE.walnutLight);
    px(ctx, x, y + 2, 32, 13, PALETTE.walnutMid);
    // Front recessed panels
    px(ctx, x + 2, y + 5, 12, 8, PALETTE.walnutDark);
    px(ctx, x + 18, y + 5, 12, 8, PALETTE.walnutDark);
    px(ctx, x + 3, y + 6, 10, 1, PALETTE.walnutLight);
    px(ctx, x + 19, y + 6, 10, 1, PALETTE.walnutLight);
    // Green blotter + brass teller bars
    px(ctx, x + 8, y - 3, 16, 4, PALETTE.sageMid);
    for (let bx = x + 3; bx <= x + 27; bx += 6) {
      px(ctx, bx, y - 8, 2, 6, PALETTE.brassMid);
      px(ctx, bx, y - 8, 1, 5, PALETTE.brassLight);
    }
    px(ctx, x + 2, y - 9, 28, 2, PALETTE.brassDark);
    px(ctx, x + 3, y - 9, 26, 1, PALETTE.brassLight);
    // Brass bell
    px(ctx, x + 26, y - 4, 3, 2, PALETTE.goldShine);
    // Cash pips gauge on front lip
    const maxPips = fx.maxCashPips ?? 3;
    const curPips = fx.cashPips ?? 0;
    for (let i = 0; i < maxPips; i += 1) {
      const pipX = x + 9 + i * 5;
      px(ctx, pipX, y + 10, 4, 3, PALETTE.ink);
      px(ctx, pipX + 1, y + 11, 2, 1, i < curPips ? PALETTE.goldShine : PALETTE.burgundyDark);
    }
  } else if (fx.type === 'safe') {
    px(ctx, x - 1, y + 14, 34, 4, PALETTE.shadowWarm);
    px(ctx, x, y - 10, 32, 26, PALETTE.ink);
    px(ctx, x + 1, y - 9, 30, 24, PALETTE.ironDark);
    px(ctx, x + 2, y - 8, 28, 21, PALETTE.ironMid);
    // Highlight top edge
    px(ctx, x + 2, y - 8, 28, 2, PALETTE.ironLight);
    px(ctx, x + 4, y - 6, 24, 17, PALETTE.ironDark);
    px(ctx, x + 5, y - 5, 22, 15, PALETTE.ironMid);
    // Rivets
    for (let rx = x + 3; rx <= x + 27; rx += 6) {
      px(ctx, rx, y - 7, 1, 1, PALETTE.ironHighlight);
      px(ctx, rx, y + 11, 1, 1, PALETTE.ironHighlight);
    }
    // Brass combination wheel & handle
    px(ctx, x + 13, y - 1, 6, 6, PALETTE.brassDark);
    px(ctx, x + 14, y, 4, 4, PALETTE.brassLight);
    px(ctx, x + 15, y + 1, 2, 2, PALETTE.goldShine);
    px(ctx, x + 22, y - 2, 2, 7, PALETTE.brassMid);
    px(ctx, x + 22, y - 2, 1, 7, PALETTE.brassLight);
    // Hinges
    px(ctx, x + 4, y - 3, 2, 4, PALETTE.ironHighlight);
    px(ctx, x + 4, y + 5, 2, 4, PALETTE.ironHighlight);
    // Tiny label plate
    px(ctx, x + 10, y - 12, 12, 4, PALETTE.brassDark);
    px(ctx, x + 11, y - 11, 10, 2, PALETTE.brassLight);
  } else if (fx.type === 'bench') {
    px(ctx, x, y + 13, 32, 4, PALETTE.shadowWarm);
    px(ctx, x + 1, y - 1, 30, 15, PALETTE.ink);
    // Backrest
    px(ctx, x + 2, y, 28, 5, PALETTE.walnutLight);
    px(ctx, x + 3, y + 1, 26, 2, PALETTE.pineMid);
    // Burgundy velvet cushion seat
    px(ctx, x + 2, y + 5, 28, 6, PALETTE.burgundyMid);
    px(ctx, x + 3, y + 6, 26, 2, PALETTE.burgundyLight);
    // Legs
    px(ctx, x + 2, y + 11, 4, 3, PALETTE.walnutDark);
    px(ctx, x + 26, y + 11, 4, 3, PALETTE.walnutDark);
  } else if (fx.type === 'stove') {
    const flicker = 0.5 + 0.5 * Math.sin(time * 9 + fx.id);
    // Cozy warm floor glow
    ctx.fillStyle = `rgba(255, 168, 66, ${(0.1 + flicker * 0.08).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(x + 8, y + 8, 22 + flicker * 3, 0, Math.PI * 2);
    ctx.fill();
    // Iron body
    px(ctx, x + 2, y + 13, 12, 3, PALETTE.shadowWarm);
    px(ctx, x + 6, y - 12, 4, 10, PALETTE.ironDark); // chimney pipe
    px(ctx, x + 7, y - 12, 1, 10, PALETTE.ironMid);
    px(ctx, x + 2, y - 3, 12, 16, PALETTE.ink);
    px(ctx, x + 3, y - 2, 10, 14, PALETTE.ironDark);
    px(ctx, x + 4, y - 1, 8, 12, PALETTE.ironMid);
    // Fire grate
    px(ctx, x + 5, y + 4, 6, 5, PALETTE.ink);
    px(ctx, x + 6, y + 5, 4, 3, flicker > 0.45 ? PALETTE.emberBright : PALETTE.emberMid);
    px(ctx, x + 6, y + 7, 4, 1, PALETTE.emberDeep);
    // Legs
    px(ctx, x + 3, y + 12, 2, 2, PALETTE.ironDark);
    px(ctx, x + 11, y + 12, 2, 2, PALETTE.ironDark);
  } else if (fx.type === 'stanchion') {
    const hasRight = sim.fixtures.some((f) => f.type === 'stanchion' && f.col === fx.col + 1 && f.row === fx.row);
    const hasDown = sim.fixtures.some((f) => f.type === 'stanchion' && f.col === fx.col && f.row === fx.row + 1);
    // Auto-tiling velvet ropes to orthogonal neighbors
    if (hasRight) {
      px(ctx, x + 8, y + 4, 16, 4, PALETTE.ink);
      px(ctx, x + 8, y + 5, 16, 2, PALETTE.burgundyLight);
      px(ctx, x + 8, y + 6, 16, 1, PALETTE.burgundyDark);
    }
    if (hasDown) {
      px(ctx, x + 6, y + 6, 4, 16, PALETTE.ink);
      px(ctx, x + 7, y + 6, 2, 16, PALETTE.burgundyLight);
    }
    // Brass post
    px(ctx, x + 5, y + 11, 6, 4, PALETTE.shadowWarm);
    px(ctx, x + 5, y + 10, 6, 4, PALETTE.ink);
    px(ctx, x + 6, y + 11, 4, 2, PALETTE.brassMid);
    px(ctx, x + 6, y + 2, 4, 10, PALETTE.ink);
    px(ctx, x + 7, y + 3, 2, 8, PALETTE.brassLight);
    px(ctx, x + 6, y, 4, 4, PALETTE.ink);
    px(ctx, x + 7, y + 1, 2, 2, PALETTE.goldShine);
  } else if (fx.type === 'guard') {
    // Sentry rug post
    px(ctx, x, y + 1, 16, 14, PALETTE.ink);
    px(ctx, x + 1, y + 2, 14, 12, PALETTE.denimDark);
    px(ctx, x + 2, y + 3, 12, 10, PALETTE.denimMid);
    px(ctx, x + 3, y + 4, 10, 8, PALETTE.denimDark);
    px(ctx, x + 6, y + 6, 4, 4, PALETTE.brassLight);
    px(ctx, x + 7, y + 7, 2, 2, PALETTE.goldShine);
  }

  // Safety target shield badge when overlay is active
  if (showSafety && (fx.type === 'safe' || fx.type === 'teller')) {
    const uncovered = sim.uncoveredTargetIds.has(`fx-${fx.id}`);
    const sx = x + FIXTURE_SPECS[fx.type].w * TILE_SIZE * 0.5;
    const sy = y - 16 + Math.sin(time * 4 + fx.id) * 1.5;
    px(ctx, sx - 5, sy - 4, 10, 8, PALETTE.ink);
    px(ctx, sx - 4, sy - 3, 8, 6, uncovered ? PALETTE.danger : PALETTE.ok);
    drawPixelText(ctx, uncovered ? '!' : 'OK', sx, sy - 2, { color: PALETTE.parchment, align: 'center' });
  }
}

function drawDashedRoute(
  ctx: CanvasRenderingContext2D,
  points: GridPoint[],
  color: string,
  time: number,
  width = 2,
): void {
  if (points.length < 2) return;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.setLineDash([4, 4]);
  ctx.lineDashOffset = -time * 18;
  ctx.beginPath();
  points.forEach((pt, idx) => {
    const w = gridToWorldCenter(pt.col, pt.row);
    if (idx === 0) ctx.moveTo(Math.round(w.x), Math.round(w.y));
    else ctx.lineTo(Math.round(w.x), Math.round(w.y));
  });
  ctx.stroke();
  ctx.restore();
}

export class FloorFlowRenderer {
  private time = 0;
  private popups: FloatingPopup[] = [];

  pushPopup(text: string, x: number, y: number, color: string): void {
    this.popups.push({ text, x, y, color, life: 1.25, maxLife: 1.25 });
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

  render(
    ctx: CanvasRenderingContext2D,
    sim: FloorFlowSim,
    overlays: OverlayFlags,
    hoverTile: GridPoint | null,
    selectedTool: BuildTool,
  ): void {
    const sprites = getSprites();
    ctx.imageSmoothingEnabled = false;

    // Deep walnut exterior surround
    px(ctx, 0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT, PALETTE.shadowDeep);
    // Subtle blueprint frame outside bank walls
    const floorW = GRID_COLS * TILE_SIZE;
    const floorH = GRID_ROWS * TILE_SIZE;
    px(ctx, GRID_ORIGIN_X - 10, 22, floorW + 20, GRID_ORIGIN_Y + floorH - 12, PALETTE.ink);
    px(ctx, GRID_ORIGIN_X - 8, 24, floorW + 16, GRID_ORIGIN_Y + floorH - 16, PALETTE.walnutDark);

    // Upper plaster back wall
    px(ctx, GRID_ORIGIN_X, 34, floorW, 42, PALETTE.plasterMid);
    px(ctx, GRID_ORIGIN_X, 34, floorW, 5, PALETTE.plasterShadow);
    // Wainscoting strip
    px(ctx, GRID_ORIGIN_X, 74, floorW, 18, PALETTE.walnutMid);
    px(ctx, GRID_ORIGIN_X, 73, floorW, 2, PALETTE.walnutLight);
    px(ctx, GRID_ORIGIN_X, 90, floorW, 2, PALETTE.ink);
    for (let wx = GRID_ORIGIN_X + 6; wx < GRID_ORIGIN_X + floorW - 14; wx += 28) {
      px(ctx, wx, 77, 20, 11, PALETTE.walnutDark);
      px(ctx, wx + 1, 78, 18, 1, PALETTE.walnutLight);
    }

    // Back wall sunlit windows (flanking the centered plaque)
    const winXs = [GRID_ORIGIN_X + 44, GRID_ORIGIN_X + 336];
    for (const winX of winXs) {
      px(ctx, winX - 2, 40, 38, 28, PALETTE.ink);
      px(ctx, winX, 42, 34, 24, PALETTE.walnutMid);
      px(ctx, winX + 3, 45, 28, 18, PALETTE.skyDay);
      px(ctx, winX + 3, 56, 28, 7, PALETTE.skyHorizon);
      px(ctx, winX + 16, 45, 2, 18, PALETTE.walnutMid);
      px(ctx, winX + 3, 53, 28, 2, PALETTE.walnutMid);
      px(ctx, winX - 2, 66, 38, 3, PALETTE.walnutLight);
    }

    // Hanging brass-rimmed wall plaque header
    px(ctx, GRID_ORIGIN_X + 111, 41, 194, 14, PALETTE.ink);
    px(ctx, GRID_ORIGIN_X + 112, 42, 192, 12, PALETTE.brassDark);
    px(ctx, GRID_ORIGIN_X + 113, 43, 190, 10, PALETTE.walnutDark);
    drawPixelText(ctx, 'FLOOR BLUEPRINT - 1855', GRID_ORIGIN_X + floorW * 0.5, 46, {
      color: PALETTE.brassLight,
      align: 'center',
    });

    // Playable staggered pine floorboards inside the 26×13 grid
    for (let r = 0; r < GRID_ROWS; r += 1) {
      const y = GRID_ORIGIN_Y + r * TILE_SIZE;
      px(ctx, GRID_ORIGIN_X, y, floorW, TILE_SIZE, r % 2 === 0 ? PALETTE.pineMid : '#a36f45');
      px(ctx, GRID_ORIGIN_X, y + 1, floorW, 1, PALETTE.pineLight);
      px(ctx, GRID_ORIGIN_X, y + 15, floorW, 1, PALETTE.walnutDark);
      const offset = (r % 2) * 20;
      for (let sx = GRID_ORIGIN_X + offset; sx < GRID_ORIGIN_X + floorW; sx += 40) {
        px(ctx, sx, y + 2, 1, 13, PALETTE.walnutDark);
        px(ctx, sx + 2, y + 4, 1, 1, PALETTE.ink);
        px(ctx, sx + 2, y + 12, 1, 1, PALETTE.ink);
      }
    }

    // Entrance carpet & double doors on bottom wall
    const doorX = GRID_ORIGIN_X + DOOR_TILES[0]!.col * TILE_SIZE;
    const doorY = GRID_ORIGIN_Y + (GRID_ROWS - 1) * TILE_SIZE;
    px(ctx, doorX - 2, doorY - 2, 36, 18, PALETTE.burgundyDark);
    px(ctx, doorX, doorY, 32, 14, PALETTE.burgundyMid);
    px(ctx, doorX + 1, doorY + 1, 30, 1, PALETTE.brassLight);
    drawPixelText(ctx, 'DOOR', doorX + 16, doorY + 5, { color: PALETTE.parchment, align: 'center' });
    // Lower wall sill
    px(ctx, GRID_ORIGIN_X, GRID_ORIGIN_Y + floorH, doorX - GRID_ORIGIN_X, 6, PALETTE.walnutMid);
    px(ctx, doorX + 32, GRID_ORIGIN_Y + floorH, GRID_ORIGIN_X + floorW - (doorX + 32), 6, PALETTE.walnutMid);
    px(ctx, doorX, GRID_ORIGIN_Y + floorH, 32, 6, PALETTE.brassDark);
    px(ctx, doorX + 1, GRID_ORIGIN_Y + floorH + 1, 30, 3, PALETTE.pineLight);

    // Subtle sunlit shafts across the lobby floor
    ctx.fillStyle = PALETTE.sunbeam;
    for (const winX of winXs) {
      ctx.beginPath();
      ctx.moveTo(winX + 3, 66);
      ctx.lineTo(winX + 31, 66);
      ctx.lineTo(winX + 74, 210);
      ctx.lineTo(winX + 18, 210);
      ctx.closePath();
      ctx.fill();
    }

    // Overlays on floor tiles (Comfort / Safety / Flow Heatmap / Grid)
    for (let r = 0; r < GRID_ROWS; r += 1) {
      for (let c = 0; c < GRID_COLS; c += 1) {
        const idx = r * GRID_COLS + c;
        const tx = GRID_ORIGIN_X + c * TILE_SIZE;
        const ty = GRID_ORIGIN_Y + r * TILE_SIZE;

        if (overlays.comfort && (sim.comfortField[idx] ?? 0) > 0.04) {
          const a = Math.min(0.36, (sim.comfortField[idx] ?? 0) * 0.48);
          ctx.fillStyle = `rgba(255, 198, 92, ${a.toFixed(3)})`;
          ctx.fillRect(tx, ty, TILE_SIZE, TILE_SIZE);
        }

        if (overlays.safety && sim.sightCovered[idx]) {
          ctx.fillStyle = 'rgba(92, 168, 224, 0.24)';
          ctx.fillRect(tx, ty, TILE_SIZE, TILE_SIZE);
        }

        if (overlays.flow && (sim.queueHeat[idx] ?? 0) > 0.05) {
          const h = sim.queueHeat[idx]!;
          ctx.fillStyle = h > 0.55 ? `rgba(184, 60, 53, ${(h * 0.48).toFixed(3)})` : `rgba(209, 138, 46, ${(h * 0.42).toFixed(3)})`;
          ctx.fillRect(tx, ty, TILE_SIZE, TILE_SIZE);
        }
      }
    }

    // Blueprint 16×16 grid overlay
    if (overlays.grid) {
      ctx.strokeStyle = 'rgba(250, 226, 138, 0.22)';
      ctx.lineWidth = 1;
      for (let c = 0; c <= GRID_COLS; c += 1) {
        const gx = GRID_ORIGIN_X + c * TILE_SIZE + 0.5;
        ctx.beginPath();
        ctx.moveTo(gx, GRID_ORIGIN_Y);
        ctx.lineTo(gx, GRID_ORIGIN_Y + floorH);
        ctx.stroke();
      }
      for (let r = 0; r <= GRID_ROWS; r += 1) {
        const gy = GRID_ORIGIN_Y + r * TILE_SIZE + 0.5;
        ctx.beginPath();
        ctx.moveTo(GRID_ORIGIN_X, gy);
        ctx.lineTo(GRID_ORIGIN_X + floorW, gy);
        ctx.stroke();
      }
    }

    // Animated BFS Flow & Vault trip paths
    if (overlays.flow) {
      for (const route of sim.entranceRoutes) {
        drawDashedRoute(ctx, route.points, 'rgba(108, 178, 232, 0.85)', this.time, 2);
      }
      for (const route of sim.vaultRoutes) {
        const col = route.length <= 14 ? '#63d68b' : route.length <= 24 ? '#f5c258' : '#f26a63';
        drawDashedRoute(ctx, route.points, col, this.time * 1.25, 2.5);
        const mid = route.points[Math.floor(route.points.length * 0.5)];
        if (mid) {
          const mp = gridToWorldCenter(mid.col, mid.row);
          px(ctx, mp.x - 10, mp.y - 5, 20, 9, PALETTE.ink);
          drawPixelText(ctx, `${route.length}T`, mp.x, mp.y - 3, { color: col, align: 'center' });
        }
      }
    }

    // Uncovered entrance warning badge when safety overlay active
    if (overlays.safety && sim.uncoveredTargetIds.has('door')) {
      const sy = doorY - 6 + Math.sin(this.time * 4) * 1.5;
      px(ctx, doorX + 10, sy - 4, 12, 8, PALETTE.ink);
      px(ctx, doorX + 11, sy - 3, 10, 6, PALETTE.danger);
      drawPixelText(ctx, '!', doorX + 16, sy - 2, { color: PALETTE.parchment, align: 'center' });
    }

    // Depth-sorted draw list (fixtures, teller runners, guards, patrons)
    type DrawItem = { sortY: number; draw: () => void };
    const drawList: DrawItem[] = [];

    for (const fx of sim.fixtures) {
      const bottomY = GRID_ORIGIN_Y + (fx.row + FIXTURE_SPECS[fx.type].h) * TILE_SIZE;
      drawList.push({
        sortY: bottomY - (fx.type === 'guard' ? 12 : 0),
        draw: () => drawFixture(ctx, fx, sim, this.time, overlays.safety),
      });

      if (fx.type === 'teller' && fx.runnerX !== undefined && fx.runnerY !== undefined) {
        const walking = fx.runnerState === 'toSafe' || fx.runnerState === 'toDesk';
        const frame = walking ? Math.floor(this.time * 9) % 3 : 0;
        const sprite = sprites.characters.banker.front[frame]!;
        const rx = fx.runnerX;
        const ry = fx.runnerY;
        drawList.push({
          sortY: ry + 4,
          draw: () => {
            px(ctx, rx - 5, ry + 5, 10, 3, PALETTE.shadowWarm);
            ctx.drawImage(sprite, Math.round(rx - 8), Math.round(ry - 16));
            if (fx.runnerState === 'toSafe' || fx.runnerState === 'refilling') {
              px(ctx, rx - 4, ry - 21, 8, 5, PALETTE.ink);
              drawPixelText(ctx, '$', rx, ry - 20, { color: PALETTE.goldShine, align: 'center' });
            }
          },
        });
      }

      if (fx.type === 'guard') {
        const gw = gridToWorldCenter(fx.col, fx.row);
        const sprite = sprites.characters.sheriff.front[0]!;
        drawList.push({
          sortY: gw.y + 4,
          draw: () => {
            ctx.save();
            ctx.translate(Math.round(gw.x), Math.round(gw.y));
            if (fx.guardLookLeft) ctx.scale(-1, 1);
            ctx.drawImage(sprite, -8, -16);
            ctx.restore();
          },
        });
      }
    }

    for (const p of sim.patrons) {
      const moving = p.state === 'walkingToTeller' || p.state === 'leaving';
      const frame = moving ? Math.floor(p.stepTimer) % 3 : 0;
      const bank = sprites.characters[p.kind];
      const sprite = (p.facingBack ? bank.back[frame] : bank.front[frame])!;
      drawList.push({
        sortY: p.y + 4,
        draw: () => {
          px(ctx, p.x - 5, p.y + 5, 10, 3, PALETTE.shadowWarm);
          ctx.drawImage(sprite, Math.round(p.x - 8), Math.round(p.y - 16));
          if (p.state === 'waiting') {
            const ratio = Math.max(0, Math.min(1, p.patience / p.maxPatience));
            px(ctx, p.x - 7, p.y - 20, 14, 4, PALETTE.ink);
            px(
              ctx,
              p.x - 6,
              p.y - 19,
              Math.round(12 * ratio),
              2,
              ratio > 0.55 ? PALETTE.ok : ratio > 0.28 ? PALETTE.warn : PALETTE.danger,
            );
            if (p.comfortBoost > 0.08) {
              px(ctx, p.x + 8, p.y - 20, 2, 2, PALETTE.emberBright);
            }
          }
        },
      });
    }

    drawList.sort((a, b) => a.sortY - b.sortY);
    for (const item of drawList) item.draw();

    // Hover placement / demolish ghost preview
    if (hoverTile) {
      const gx = GRID_ORIGIN_X + hoverTile.col * TILE_SIZE;
      const gy = GRID_ORIGIN_Y + hoverTile.row * TILE_SIZE;
      if (selectedTool === 'demolish') {
        const hit = sim.getFixtureAt(hoverTile.col, hoverTile.row);
        if (hit) {
          const spec = FIXTURE_SPECS[hit.type];
          const hx = GRID_ORIGIN_X + hit.col * TILE_SIZE;
          const hy = GRID_ORIGIN_Y + hit.row * TILE_SIZE;
          ctx.fillStyle = 'rgba(223, 186, 89, 0.34)';
          ctx.fillRect(hx, hy, spec.w * TILE_SIZE, spec.h * TILE_SIZE);
          ctx.strokeStyle = PALETTE.goldShine;
          ctx.lineWidth = 2;
          ctx.strokeRect(hx + 1, hy + 1, spec.w * TILE_SIZE - 2, spec.h * TILE_SIZE - 2);
          px(ctx, hx, hy - 12, spec.w * TILE_SIZE, 9, PALETTE.ink);
          drawPixelText(ctx, `+$${spec.refund}`, hx + spec.w * TILE_SIZE * 0.5, hy - 10, { color: PALETTE.goldShine, align: 'center' });
        } else {
          ctx.strokeStyle = 'rgba(245, 235, 214, 0.45)';
          ctx.lineWidth = 1;
          ctx.strokeRect(gx + 0.5, gy + 0.5, TILE_SIZE - 1, TILE_SIZE - 1);
        }
      } else {
        const spec = FIXTURE_SPECS[selectedTool];
        const check = sim.canPlace(selectedTool, hoverTile.col, hoverTile.row);
        const w = spec.w * TILE_SIZE;
        const h = spec.h * TILE_SIZE;
        ctx.fillStyle = check.ok ? 'rgba(74, 143, 92, 0.38)' : 'rgba(184, 60, 53, 0.42)';
        ctx.fillRect(gx, gy, w, h);
        ctx.strokeStyle = check.ok ? '#8ef5a8' : '#ff8c85';
        ctx.lineWidth = 2;
        ctx.strokeRect(gx + 1, gy + 1, w - 2, h - 2);
      }
    }

    // Floating feedback popups
    for (const pop of this.popups) {
      ctx.globalAlpha = Math.max(0, Math.min(1, pop.life / pop.maxLife));
      drawPixelText(ctx, pop.text, pop.x + 1, pop.y + 1, { color: PALETTE.ink, align: 'center' });
      drawPixelText(ctx, pop.text, pop.x, pop.y, { color: pop.color, align: 'center' });
    }
    ctx.globalAlpha = 1;

    // Paused stamp / speed badge inside canvas top-right corner
    if (sim.paused) {
      px(ctx, GRID_ORIGIN_X + floorW - 58, 38, 52, 13, PALETTE.ink);
      px(ctx, GRID_ORIGIN_X + floorW - 57, 39, 50, 11, PALETTE.burgundyMid);
      drawPixelText(ctx, 'PAUSED', GRID_ORIGIN_X + floorW - 32, 42, { color: PALETTE.parchment, align: 'center' });
    } else if (sim.speed === 2) {
      px(ctx, GRID_ORIGIN_X + floorW - 30, 38, 24, 13, PALETTE.ink);
      px(ctx, GRID_ORIGIN_X + floorW - 29, 39, 22, 11, PALETTE.brassMid);
      drawPixelText(ctx, '2X', GRID_ORIGIN_X + floorW - 18, 42, { color: PALETTE.ink, align: 'center' });
    }
  }
}
