import type { SfxPlayer } from '../audio/sfx.ts';
import { SeededRng } from '../engine/prng.ts';
import { PALETTE, TILE_SIZE, VIRTUAL_HEIGHT, VIRTUAL_WIDTH } from '../theme/palette.ts';
import { drawPixelText } from './pixelFont.ts';
import { getSprites, type CharacterArchetype } from './sprites.ts';

interface Patron {
  id: number;
  kind: CharacterArchetype;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  state: 'entering' | 'waiting' | 'leaving';
  waitTimer: number;
  walkPhase: number;
  facingBack: boolean;
  slot: number;
}

interface FloatingPopup {
  text: string;
  x: number;
  y: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
}

interface DustMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
}

const TELLER_SLOTS = [
  { x: 184, y: 196 },
  { x: 256, y: 196 },
  { x: 328, y: 196 },
];

const BELL_POS = { x: 214, y: 162 };

const FLOOR_TOP = 112;
const FLOOR_BOTTOM = 326;
const FLOOR_LEFT = 48;
const FLOOR_RIGHT = 592;

const COUNTER_Y_MIN = 148;
const COUNTER_Y_MAX = 180;
const COUNTER_X_MIN = 128;
const COUNTER_X_MAX = 384;

const DOOR_POS = { x: 320, y: 342 };

/**
 * Living sunlit 1855 Silver Creek bank interior rendered at 640×360.
 * Serves both as the animated launcher backdrop and as the interactive P0 Floor Sandbox.
 */
export class LobbyScene {
  private readonly rng = new SeededRng(1855);
  private readonly sprites = getSprites();
  private time = 0;
  private patrons: Patron[] = [];
  private popups: FloatingPopup[] = [];
  private dust: DustMote[] = [];
  private spawnTimer = 1.2;
  private nextPatronId = 1;
  private servedCount = 0;
  private cashTotal = 1250;
  private bellRingTimer = 0;
  private stepTimer = 0;

  // Player banker sprite (interactive in P0 sandbox mode)
  readonly player = {
    x: 224,
    y: 138,
    targetX: null as number | null,
    targetY: null as number | null,
    walkPhase: 0,
    facingBack: false,
    speed: 88,
  };

  showGrid = false;
  showDebug = false;
  interactive = false;

  constructor() {
    for (let i = 0; i < 24; i++) {
      this.dust.push({
        x: this.rng.range(60, 580),
        y: this.rng.range(48, 300),
        vx: this.rng.range(3, 9),
        vy: this.rng.range(2, 6),
        size: this.rng.chance(0.3) ? 2 : 1,
        alpha: this.rng.range(0.18, 0.55),
      });
    }
    // Seed the lobby with a couple of initial patrons so it feels warm and alive right away.
    this.spawnPatron(0, true);
    this.spawnPatron(2, true);
  }

  private spawnPatron(preferredSlot?: number, alreadyInside = false): void {
    const used = new Set(this.patrons.filter((p) => p.state !== 'leaving').map((p) => p.slot));
    const slotIdx =
      preferredSlot !== undefined && !used.has(preferredSlot)
        ? preferredSlot
        : TELLER_SLOTS.findIndex((_, idx) => !used.has(idx));
    if (slotIdx === -1) return;

    const kinds: CharacterArchetype[] = ['prospector', 'rancher', 'lady', 'sheriff'];
    const slot = TELLER_SLOTS[slotIdx]!;
    this.patrons.push({
      id: this.nextPatronId++,
      kind: this.rng.pick(kinds),
      x: alreadyInside ? slot.x : DOOR_POS.x + this.rng.range(-10, 10),
      y: alreadyInside ? slot.y + this.rng.range(24, 52) : DOOR_POS.y,
      targetX: slot.x,
      targetY: slot.y,
      state: 'entering',
      waitTimer: this.rng.range(3.5, 6.5),
      walkPhase: this.rng.range(0, 6),
      facingBack: true,
      slot: slotIdx,
    });
  }

  ringBell(sfx?: SfxPlayer): void {
    this.bellRingTimer = 0.55;
    sfx?.playBell();
    this.addPopup('DING!', BELL_POS.x + 5, BELL_POS.y - 10, PALETTE.goldShine);

    // Serve the closest waiting patron if any!
    const waiting = this.patrons.find((p) => p.state === 'waiting');
    if (waiting) {
      this.servePatron(waiting, sfx);
    }
  }

  handleClick(vx: number, vy: number, sfx?: SfxPlayer): void {
    if (!this.interactive) return;

    // Clicking the brass service bell rings it directly
    if (Math.hypot(vx - BELL_POS.x, vy - BELL_POS.y) <= 20) {
      this.ringBell(sfx);
      return;
    }

    // Clicking a waiting patron serves them immediately
    const patron = this.patrons.find(
      (p) => p.state === 'waiting' && Math.abs(vx - p.x) <= 14 && vy >= p.y - 26 && vy <= p.y + 4,
    );
    if (patron) {
      this.servePatron(patron, sfx);
      return;
    }

    // Otherwise walk the banker sprite toward the clicked tile
    this.player.targetX = this.clampPlayerX(vx);
    this.player.targetY = this.clampPlayerY(vy);
  }

  private servePatron(patron: Patron, sfx?: SfxPlayer): void {
    const amount = this.rng.int(12, 65);
    this.cashTotal += amount;
    this.servedCount += 1;
    patron.state = 'leaving';
    patron.targetX = DOOR_POS.x;
    patron.targetY = DOOR_POS.y + 8;
    patron.facingBack = false;
    sfx?.playCoin();
    this.addPopup(`+$${amount}`, patron.x, patron.y - 28, PALETTE.goldShine);
  }

  private addPopup(text: string, x: number, y: number, color: string): void {
    this.popups.push({ text, x, y, vy: -18, life: 1.15, maxLife: 1.15, color });
  }

  private clampPlayerX(x: number): number {
    return Math.max(FLOOR_LEFT + 12, Math.min(FLOOR_RIGHT - 12, x));
  }

  private clampPlayerY(y: number): number {
    return Math.max(FLOOR_TOP + 12, Math.min(FLOOR_BOTTOM - 6, y));
  }

  update(dt: number, moveInput: { dx: number; dy: number }, sfx?: SfxPlayer): void {
    this.time += dt;
    if (this.bellRingTimer > 0) this.bellRingTimer = Math.max(0, this.bellRingTimer - dt);

    // Move player banker in interactive mode
    if (this.interactive) {
      let vx = 0;
      let vy = 0;
      if (moveInput.dx !== 0 || moveInput.dy !== 0) {
        vx = moveInput.dx * this.player.speed;
        vy = moveInput.dy * this.player.speed;
        this.player.targetX = null;
        this.player.targetY = null;
      } else if (this.player.targetX !== null && this.player.targetY !== null) {
        const dx = this.player.targetX - this.player.x;
        const dy = this.player.targetY - this.player.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 3) {
          vx = (dx / dist) * this.player.speed;
          vy = (dy / dist) * this.player.speed;
        } else {
          this.player.targetX = null;
          this.player.targetY = null;
        }
      }

      if (vx !== 0 || vy !== 0) {
        const nextX = this.clampPlayerX(this.player.x + vx * dt);
        const nextY = this.clampPlayerY(this.player.y + vy * dt);

        // Simple counter collision so the banker walks neatly around the teller counter
        const hitsCounter = (cx: number, cy: number): boolean =>
          cx > COUNTER_X_MIN - 8 && cx < COUNTER_X_MAX + 8 && cy > COUNTER_Y_MIN && cy < COUNTER_Y_MAX;

        if (!hitsCounter(nextX, this.player.y)) this.player.x = nextX;
        if (!hitsCounter(this.player.x, nextY)) this.player.y = nextY;

        this.player.facingBack = vy < -4;
        this.player.walkPhase += dt * 10;
        this.stepTimer -= dt;
        if (this.stepTimer <= 0) {
          this.stepTimer = 0.28;
          sfx?.playStep();
        }
      } else {
        this.player.walkPhase = 0;
      }
    }

    // Update ambient dust motes drifting across sunlit beams
    for (const m of this.dust) {
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      if (m.x > 590 || m.y > 315) {
        m.x = this.rng.range(60, 420);
        m.y = this.rng.range(48, 130);
      }
    }

    // Spawn & advance patrons
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnPatron();
      this.spawnTimer = this.rng.range(2.6, 5.2);
    }

    for (const p of this.patrons) {
      const dx = p.targetX - p.x;
      const dy = p.targetY - p.y;
      const dist = Math.hypot(dx, dy);

      if (p.state === 'entering') {
        if (dist > 2) {
          const speed = 38;
          p.x += (dx / dist) * speed * dt;
          p.y += (dy / dist) * speed * dt;
          p.walkPhase += dt * 7;
          p.facingBack = dy <= 0;
        } else {
          p.state = 'waiting';
          p.facingBack = true;
          p.walkPhase = 0;
        }
      } else if (p.state === 'waiting') {
        p.waitTimer -= dt;
        if (p.waitTimer <= 0) {
          // In ambient mode auto-serve softly; in interactive mode let the player ring/click or auto-timeout
          if (!this.interactive) {
            this.servePatron(p);
          } else {
            p.state = 'leaving';
            p.targetX = DOOR_POS.x;
            p.targetY = DOOR_POS.y + 8;
            p.facingBack = false;
          }
        }
      } else {
        if (dist > 2) {
          const speed = 42;
          p.x += (dx / dist) * speed * dt;
          p.y += (dy / dist) * speed * dt;
          p.walkPhase += dt * 7;
          p.facingBack = false;
        }
      }
    }

    this.patrons = this.patrons.filter((p) => !(p.state === 'leaving' && p.y >= DOOR_POS.y + 4));

    // Update floating coin/bell popups
    for (const pop of this.popups) {
      pop.y += pop.vy * dt;
      pop.life -= dt;
    }
    this.popups = this.popups.filter((pop) => pop.life > 0);
  }

  getStats(): { cashTotal: number; servedCount: number; waitingCount: number } {
    return {
      cashTotal: this.cashTotal,
      servedCount: this.servedCount,
      waitingCount: this.patrons.filter((p) => p.state === 'waiting').length,
    };
  }

  render(ctx: CanvasRenderingContext2D, fps: number): void {
    // 1. Exterior deep frontier backdrop (warm walnut wall cutaway framing the bank room)
    ctx.fillStyle = PALETTE.shadowDeep;
    ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);

    // Subtle timber framing around the room cutaway
    ctx.fillStyle = PALETTE.walnutDark;
    ctx.fillRect(32, 24, 576, 316);
    ctx.fillStyle = PALETTE.walnutMid;
    ctx.fillRect(36, 28, 568, 308);

    // 2. Back wall (plaster + wainscoting + trim)
    ctx.fillStyle = PALETTE.plasterMid;
    ctx.fillRect(48, 40, 544, 72);
    // Soft upper wall shading
    ctx.fillStyle = PALETTE.plasterShadow;
    ctx.fillRect(48, 40, 544, 8);
    ctx.fillStyle = PALETTE.plasterLight;
    ctx.fillRect(48, 48, 544, 4);
    // Wainscoting panels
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

    // 3. Arched frontier windows on back wall
    this.drawWindow(ctx, 96, 48);
    this.drawWindow(ctx, 248, 48);

    // Wall Charter & brass lanterns
    ctx.drawImage(this.sprites.charter, 186, 54);
    ctx.drawImage(this.sprites.charter, 344, 54);
    ctx.drawImage(this.sprites.lantern, 158, 52);
    ctx.drawImage(this.sprites.lantern, 402, 52);

    // Vault recess & massive riveted iron safe door on the right rear wall
    ctx.fillStyle = PALETTE.stoneDark;
    ctx.fillRect(468, 48, 76, 68);
    ctx.drawImage(this.sprites.vaultDoor, 478, 56);
    drawPixelText(ctx, 'VAULT', 506, 41, { color: PALETTE.brassLight, shadow: PALETTE.ink, align: 'center' });

    // 4. Warm sunlit wooden floorboards (long horizontal 1855 pine planks)
    for (let row = 0; row < 14; row++) {
      const y = FLOOR_TOP + row * TILE_SIZE;
      const h = Math.min(TILE_SIZE, FLOOR_BOTTOM - y);
      if (h <= 0) break;
      const rowOffset = (row * 19) % 48;
      // Split each 16px tile band into two 8px planks for authentic cabin warmth
      for (let sub = 0; sub < 2; sub++) {
        const py = y + sub * 8;
        const ph = Math.min(8, FLOOR_BOTTOM - py);
        if (ph <= 0) break;
        const baseTone = (row + sub) % 3 === 0 ? PALETTE.pineMid : (row + sub) % 2 === 0 ? '#b98555' : PALETTE.pineLight;
        ctx.fillStyle = baseTone;
        ctx.fillRect(FLOOR_LEFT, py, FLOOR_RIGHT - FLOOR_LEFT, ph);
        // Subtle sunlit highlight edge along top of each plank
        ctx.fillStyle = 'rgba(255, 232, 186, 0.14)';
        ctx.fillRect(FLOOR_LEFT, py, FLOOR_RIGHT - FLOOR_LEFT, 1);
        // Dark seam between planks
        ctx.fillStyle = PALETTE.pineDark;
        ctx.fillRect(FLOOR_LEFT, py + ph - 1, FLOOR_RIGHT - FLOOR_LEFT, 1);
        // Staggered vertical plank joints + nailhead dots
        const jointShift = (rowOffset + sub * 24) % 48;
        for (let x = FLOOR_LEFT + jointShift; x < FLOOR_RIGHT; x += 48) {
          ctx.fillStyle = PALETTE.pineDark;
          ctx.fillRect(x, py, 1, ph);
          ctx.fillStyle = PALETTE.walnutDark;
          ctx.fillRect(x + 2, py + 2, 1, 1);
          ctx.fillRect(x - 3, py + 5, 1, 1);
        }
      }
    }

    // Room inner border trim (side walls)
    ctx.fillStyle = PALETTE.walnutDark;
    ctx.fillRect(FLOOR_LEFT - 4, FLOOR_TOP, 4, FLOOR_BOTTOM - FLOOR_TOP);
    ctx.fillRect(FLOOR_RIGHT, FLOOR_TOP, 4, FLOOR_BOTTOM - FLOOR_TOP);

    // Optional crisp tile grid overlay for P0 inspection
    if (this.showGrid) {
      ctx.fillStyle = 'rgba(250, 226, 138, 0.38)';
      for (let x = FLOOR_LEFT; x <= FLOOR_RIGHT; x += TILE_SIZE) {
        ctx.fillRect(x, FLOOR_TOP, 1, FLOOR_BOTTOM - FLOOR_TOP);
      }
      for (let y = FLOOR_TOP; y <= FLOOR_BOTTOM; y += TILE_SIZE) {
        ctx.fillRect(FLOOR_LEFT, y, FLOOR_RIGHT - FLOOR_LEFT, 1);
      }
    }

    // 5. Ornate burgundy lobby runner rug leading from the entrance to the teller windows
    ctx.fillStyle = PALETTE.burgundyDark;
    ctx.fillRect(284, 212, 72, 114);
    ctx.fillStyle = PALETTE.burgundyMid;
    ctx.fillRect(288, 216, 64, 108);
    ctx.fillStyle = PALETTE.brassLight;
    ctx.fillRect(291, 219, 58, 2);
    ctx.fillRect(291, 319, 58, 2);
    ctx.fillRect(291, 219, 2, 102);
    ctx.fillRect(347, 219, 2, 102);

    // Wide lobby rug in front of the counters
    ctx.fillStyle = PALETTE.burgundyDark;
    ctx.fillRect(154, 190, 206, 36);
    ctx.fillStyle = PALETTE.burgundyMid;
    ctx.fillRect(158, 194, 198, 28);
    ctx.fillStyle = PALETTE.brassMid;
    ctx.fillRect(162, 198, 190, 20);
    ctx.fillStyle = PALETTE.burgundyMid;
    ctx.fillRect(165, 201, 184, 14);

    // Entrance threshold mat & brass-framed doorway at bottom
    ctx.fillStyle = PALETTE.walnutDark;
    ctx.fillRect(286, 326, 68, 12);
    ctx.fillStyle = PALETTE.pineSunlit;
    ctx.fillRect(292, 326, 56, 4);
    ctx.fillStyle = PALETTE.skyHorizon;
    ctx.fillRect(296, 330, 48, 8);

    // 6. Wall-side soft shadow strip on floor
    ctx.fillStyle = PALETTE.shadowWarm;
    ctx.fillRect(FLOOR_LEFT, FLOOR_TOP, FLOOR_RIGHT - FLOOR_LEFT, 8);

    // 7. Y-sorted entities (counter, stove, benches, ferns, patrons, banker player)
    const drawList: Array<{ y: number; draw: () => void }> = [];

    // Potbelly stove on the left wall
    const stoveFrame = Math.floor(this.time * 5) % 3;
    drawList.push({
      y: 138,
      draw: () => {
        ctx.drawImage(this.sprites.potbellyStove[stoveFrame]!, 64, 102);
        // Subtle flickering hearth light pool
        const flicker = 0.14 + Math.sin(this.time * 9) * 0.03;
        ctx.fillStyle = `rgba(255, 168, 72, ${flicker.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(76, 132, 34, 0, Math.PI * 2);
        ctx.fill();
      },
    });

    // Potted ferns framing the bank interior
    drawList.push({ y: 132, draw: () => ctx.drawImage(this.sprites.pottedFern, 560, 108) });
    drawList.push({ y: 318, draw: () => ctx.drawImage(this.sprites.pottedFern, 62, 294) });
    drawList.push({ y: 318, draw: () => ctx.drawImage(this.sprites.pottedFern, 562, 294) });

    // Waiting benches on left and right sides
    drawList.push({ y: 278, draw: () => ctx.drawImage(this.sprites.bench, 74, 258) });
    drawList.push({ y: 278, draw: () => ctx.drawImage(this.sprites.bench, 514, 258) });

    // Wooden brass-barred teller counter
    drawList.push({
      y: 174,
      draw: () => this.drawTellerCounter(ctx),
    });

    // Patrons
    for (const p of this.patrons) {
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
            // Subtle floating coin bubble above waiting patrons
            const bob = Math.round(Math.sin(this.time * 4 + p.id) * 1.5);
            ctx.fillStyle = PALETTE.ink;
            ctx.fillRect(px + 3, py - 10 + bob, 10, 9);
            ctx.fillStyle = PALETTE.parchment;
            ctx.fillRect(px + 4, py - 9 + bob, 8, 7);
            drawPixelText(ctx, '$', px + 8, py - 8 + bob, { color: PALETTE.brassDark, align: 'center' });
          }
        },
      });
    }

    // Banker / Player character
    drawList.push({
      y: this.player.y,
      draw: () => {
        const frame = this.player.walkPhase === 0 ? 0 : Math.floor(this.player.walkPhase) % 2 === 0 ? 1 : 2;
        const sheet = this.sprites.characters.banker;
        const sprite = this.player.facingBack ? sheet.back[frame]! : sheet.front[frame]!;
        const px = Math.round(this.player.x - 8);
        const py = Math.round(this.player.y - 22);
        ctx.fillStyle = PALETTE.shadowWarm;
        ctx.fillRect(px + 2, py + 20, 12, 3);
        ctx.drawImage(sprite, px, py);
        if (this.interactive) {
          // Tiny brass marker dot above player in sandbox mode
          const bob = Math.round(Math.sin(this.time * 5) * 1);
          ctx.fillStyle = PALETTE.ink;
          ctx.fillRect(px + 6, py - 5 + bob, 4, 3);
          ctx.fillStyle = PALETTE.goldShine;
          ctx.fillRect(px + 7, py - 4 + bob, 2, 1);
        }
      },
    });

    drawList.sort((a, b) => a.y - b.y);
    for (const item of drawList) {
      item.draw();
    }

    // 8. Warm slanting daylight beams through arched windows
    this.drawSunbeam(ctx, 96, 62, 124);
    this.drawSunbeam(ctx, 248, 62, 134);

    // Floating dust motes inside the sunlight
    for (const m of this.dust) {
      ctx.fillStyle = `rgba(255, 244, 200, ${m.alpha.toFixed(2)})`;
      ctx.fillRect(Math.round(m.x), Math.round(m.y), m.size, m.size);
    }

    // Warm brass lantern glows
    ctx.fillStyle = PALETTE.lanternGlow;
    ctx.beginPath();
    ctx.arc(163, 61, 22, 0, Math.PI * 2);
    ctx.arc(407, 61, 22, 0, Math.PI * 2);
    ctx.fill();

    // 9. Floating coin/bell popups
    for (const pop of this.popups) {
      const alpha = Math.min(1, pop.life / (pop.maxLife * 0.5));
      ctx.save();
      ctx.globalAlpha = alpha;
      drawPixelText(ctx, pop.text, Math.round(pop.x), Math.round(pop.y), {
        color: pop.color,
        shadow: PALETTE.ink,
        align: 'center',
      });
      ctx.restore();
    }

    // 10. Optional debug strip in P0 Sandbox
    if (this.showDebug) {
      ctx.fillStyle = 'rgba(26, 17, 13, 0.78)';
      ctx.fillRect(52, 294, 152, 28);
      ctx.fillStyle = PALETTE.brassMid;
      ctx.fillRect(52, 294, 152, 1);
      drawPixelText(ctx, `FPS ${fps}  RES 640X360`, 58, 300, { color: PALETTE.goldShine });
      drawPixelText(
        ctx,
        `POS ${Math.round(this.player.x)},${Math.round(this.player.y)}`,
        58,
        310,
        { color: PALETTE.parchment },
      );
    }

    // Diegetic wooden sign over doorway
    drawPixelText(ctx, 'SILVER CREEK BANK - 1855', 320, 31, {
      color: PALETTE.goldShine,
      shadow: PALETTE.ink,
      align: 'center',
    });
  }

  private drawWindow(ctx: CanvasRenderingContext2D, x: number, y: number): void {
    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(x - 2, y - 2, 48, 38);
    ctx.fillStyle = PALETTE.walnutMid;
    ctx.fillRect(x, y, 44, 34);
    // Bright frontier sky
    ctx.fillStyle = PALETTE.skyDay;
    ctx.fillRect(x + 3, y + 3, 38, 18);
    ctx.fillStyle = PALETTE.skyHorizon;
    ctx.fillRect(x + 3, y + 21, 38, 9);
    // Distant pine ridge silhouette
    ctx.fillStyle = PALETTE.sageDark;
    for (let i = 0; i < 6; i++) {
      const px = x + 4 + i * 6;
      const h = 4 + (i % 3) * 3;
      ctx.fillRect(px, y + 24 - h, 5, h + 6);
    }
    // Mullion bars
    ctx.fillStyle = PALETTE.walnutMid;
    ctx.fillRect(x + 21, y + 3, 2, 28);
    ctx.fillRect(x + 3, y + 16, 38, 2);
    // Sill
    ctx.fillStyle = PALETTE.pineLight;
    ctx.fillRect(x - 2, y + 32, 48, 4);
  }

  private drawSunbeam(ctx: CanvasRenderingContext2D, x: number, y: number, height: number): void {
    ctx.fillStyle = PALETTE.sunbeam;
    ctx.beginPath();
    ctx.moveTo(x + 3, y + 18);
    ctx.lineTo(x + 41, y + 18);
    ctx.lineTo(x + 86, y + height);
    ctx.lineTo(x + 30, y + height);
    ctx.closePath();
    ctx.fill();
  }

  private drawTellerCounter(ctx: CanvasRenderingContext2D): void {
    // Shadow beneath counter
    ctx.fillStyle = PALETTE.shadowWarm;
    ctx.fillRect(COUNTER_X_MIN - 2, 174, COUNTER_X_MAX - COUNTER_X_MIN + 4, 8);

    // Front paneled walnut facade
    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(COUNTER_X_MIN, 158, COUNTER_X_MAX - COUNTER_X_MIN, 18);
    ctx.fillStyle = PALETTE.walnutMid;
    ctx.fillRect(COUNTER_X_MIN + 2, 160, COUNTER_X_MAX - COUNTER_X_MIN - 4, 14);
    for (let x = COUNTER_X_MIN + 8; x < COUNTER_X_MAX - 12; x += 28) {
      ctx.fillStyle = PALETTE.walnutDark;
      ctx.fillRect(x, 163, 20, 9);
      ctx.fillStyle = PALETTE.walnutLight;
      ctx.fillRect(x + 1, 164, 18, 7);
    }

    // Polished sunlit pine countertop
    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(COUNTER_X_MIN - 2, 151, COUNTER_X_MAX - COUNTER_X_MIN + 4, 8);
    ctx.fillStyle = PALETTE.pineLight;
    ctx.fillRect(COUNTER_X_MIN, 153, COUNTER_X_MAX - COUNTER_X_MIN, 4);
    ctx.fillStyle = PALETTE.pineSunlit;
    ctx.fillRect(COUNTER_X_MIN, 153, COUNTER_X_MAX - COUNTER_X_MIN, 1);

    // 3 Brass teller cage dividers / service windows
    for (const slot of TELLER_SLOTS) {
      const wx = slot.x - 24;
      ctx.fillStyle = PALETTE.brassDark;
      ctx.fillRect(wx, 134, 3, 19);
      ctx.fillRect(wx + 45, 134, 3, 19);
      ctx.fillRect(wx, 134, 48, 3);
      ctx.fillStyle = PALETTE.brassLight;
      ctx.fillRect(wx + 1, 135, 1, 17);
      ctx.fillRect(wx + 46, 135, 1, 17);
      ctx.fillRect(wx + 1, 135, 46, 1);
      // Thin vertical brass bars framing the sides (open in middle for smiling tellers!)
      for (const bx of [wx + 7, wx + 12, wx + 36, wx + 41]) {
        ctx.fillStyle = PALETTE.brassMid;
        ctx.fillRect(bx, 137, 1, 15);
      }
      // Small brass window plaque
      ctx.fillStyle = PALETTE.brassDark;
      ctx.fillRect(slot.x - 10, 128, 20, 6);
      ctx.fillStyle = PALETTE.brassLight;
      ctx.fillRect(slot.x - 9, 129, 18, 4);
    }

    // Green banker's lamp, open ledger, and clickable brass service bell
    ctx.drawImage(this.sprites.bankerLamp, 140, 140);
    ctx.drawImage(this.sprites.ledgerBook, 248, 147);
    ctx.drawImage(this.sprites.ledgerBook, 322, 147);
    const bellOffset = this.bellRingTimer > 0 ? Math.round(Math.sin(this.bellRingTimer * 50) * 1) : 0;
    ctx.drawImage(this.sprites.serviceBell, BELL_POS.x - 5 + bellOffset, BELL_POS.y - 12);

    if (this.bellRingTimer > 0) {
      ctx.fillStyle = PALETTE.goldShine;
      ctx.fillRect(BELL_POS.x - 8, BELL_POS.y - 14, 2, 2);
      ctx.fillRect(BELL_POS.x + 6, BELL_POS.y - 14, 2, 2);
    }
  }
}
