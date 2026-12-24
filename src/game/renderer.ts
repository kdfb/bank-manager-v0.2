import { drawPixelText } from '../core/render/pixelFont.ts';
import { getSprites } from '../core/render/sprites.ts';
import { PALETTE, VIRTUAL_HEIGHT, VIRTUAL_WIDTH } from '../core/theme/palette.ts';
import { TOWN_BUILDINGS, type SilverCreekGame } from './world.ts';

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function drawPineTree(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  px(ctx, x - 6, y + 6, 12, 4, PALETTE.shadowWarm);
  px(ctx, x - 2, y, 4, 8, PALETTE.walnutDark);
  px(ctx, x - 11, y - 8, 22, 10, PALETTE.sageDark);
  px(ctx, x - 9, y - 16, 18, 10, PALETTE.sageMid);
  px(ctx, x - 6, y - 24, 12, 9, PALETTE.sageLight);
  px(ctx, x - 3, y - 28, 6, 5, PALETTE.sageLight);
}

export class SilverCreekRenderer {
  private time = 0;

  update(dt: number): void {
    this.time += dt;
  }

  render(ctx: CanvasRenderingContext2D, game: SilverCreekGame): void {
    ctx.imageSmoothingEnabled = false;

    if (game.zone === 'bank') {
      this.renderBankInterior(ctx, game);
    } else {
      this.renderTownStreet(ctx, game);
    }

    // Subtle day-timer lighting shift toward golden hour (9 AM -> 5 PM)
    const prog = game.getDayProgress();
    if (prog > 0.55) {
      const amber = (prog - 0.55) / 0.45;
      ctx.fillStyle = `rgba(226, 146, 56, ${(amber * 0.16).toFixed(3)})`;
      ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
    }

    // Soft walk target marker for touch/click-to-walk
    if (game.walkTarget && !game.uiPaused && game.phase === 'playing') {
      const pulse = 3 + Math.sin(this.time * 8) * 1.5;
      ctx.strokeStyle = 'rgba(250, 226, 138, 0.72)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(game.walkTarget.x, game.walkTarget.y, pulse, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  private renderBankInterior(ctx: CanvasRenderingContext2D, game: SilverCreekGame): void {
    const sprites = getSprites();
    px(ctx, 0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT, PALETTE.shadowDeep);

    // Outer walnut wall shell
    px(ctx, 76, 26, 488, 294, PALETTE.ink);
    px(ctx, 78, 28, 484, 290, PALETTE.walnutDark);

    // Upper plaster back wall
    px(ctx, 88, 38, 464, 52, PALETTE.plasterMid);
    px(ctx, 88, 38, 464, 6, PALETTE.plasterShadow);

    // Wainscoting
    px(ctx, 88, 88, 464, 22, PALETTE.walnutMid);
    px(ctx, 88, 86, 464, 2, PALETTE.walnutLight);
    px(ctx, 88, 108, 464, 2, PALETTE.ink);
    for (let wx = 96; wx < 538; wx += 34) {
      px(ctx, wx, 92, 24, 13, PALETTE.walnutDark);
      px(ctx, wx + 1, 93, 22, 1, PALETTE.walnutLight);
    }

    // Flanking sunlit windows (clear of plaque)
    const winXs = [118, 480];
    for (const winX of winXs) {
      px(ctx, winX - 2, 46, 42, 32, PALETTE.ink);
      px(ctx, winX, 48, 38, 28, PALETTE.walnutMid);
      px(ctx, winX + 3, 51, 32, 22, PALETTE.skyDay);
      px(ctx, winX + 3, 64, 32, 9, PALETTE.skyHorizon);
      px(ctx, winX + 18, 51, 2, 22, PALETTE.walnutMid);
      px(ctx, winX + 3, 61, 32, 2, PALETTE.walnutMid);
      px(ctx, winX - 2, 76, 42, 3, PALETTE.walnutLight);
    }

    // Centered brass-rimmed wall plaque
    px(ctx, 210, 47, 220, 16, PALETTE.ink);
    px(ctx, 211, 48, 218, 14, PALETTE.brassDark);
    px(ctx, 212, 49, 216, 12, PALETTE.walnutDark);
    drawPixelText(ctx, 'SILVER CREEK BANK - 1855', 320, 53, { color: PALETTE.brassLight, align: 'center' });

    // Staggered horizontal pine floorboards
    for (let r = 0; r < 12; r += 1) {
      const y = 110 + r * 16;
      px(ctx, 88, y, 464, 16, r % 2 === 0 ? PALETTE.pineMid : '#a36f45');
      px(ctx, 88, y + 1, 464, 1, PALETTE.pineLight);
      px(ctx, 88, y + 15, 464, 1, PALETTE.walnutDark);
      const offset = (r % 2) * 24;
      for (let sx = 88 + offset; sx < 552; sx += 48) {
        px(ctx, sx, y + 2, 1, 13, PALETTE.walnutDark);
        px(ctx, sx + 2, y + 4, 1, 1, PALETTE.ink);
        px(ctx, sx + 2, y + 12, 1, 1, PALETTE.ink);
      }
    }

    // Cozy sunlit shafts
    ctx.fillStyle = PALETTE.sunbeam;
    for (const winX of winXs) {
      ctx.beginPath();
      ctx.moveTo(winX + 3, 78);
      ctx.lineTo(winX + 35, 78);
      ctx.lineTo(winX + 82, 236);
      ctx.lineTo(winX + 18, 236);
      ctx.closePath();
      ctx.fill();
    }

    // Burgundy welcome runner
    px(ctx, 234, 182, 172, 118, PALETTE.burgundyDark);
    px(ctx, 238, 186, 164, 110, PALETTE.burgundyMid);
    px(ctx, 240, 188, 160, 1, PALETTE.brassLight);
    px(ctx, 240, 293, 160, 1, PALETTE.brassLight);

    // Manager's Ledger Desk (left)
    px(ctx, 112, 138, 72, 34, PALETTE.ink);
    px(ctx, 114, 140, 68, 10, PALETTE.walnutLight);
    px(ctx, 114, 150, 68, 20, PALETTE.walnutMid);
    px(ctx, 128, 142, 24, 10, PALETTE.parchment); // open ledger book
    px(ctx, 139, 142, 2, 10, PALETTE.walnutDark);
    px(ctx, 116, 124, 64, 11, PALETTE.ink);
    px(ctx, 117, 125, 62, 9, PALETTE.walnutDark);
    drawPixelText(ctx, 'LEDGER', 148, 127, { color: PALETTE.brassLight, align: 'center' });

    // Iron Vault (right)
    px(ctx, 458, 92, 72, 68, PALETTE.ink);
    px(ctx, 460, 94, 68, 64, PALETTE.ironDark);
    px(ctx, 464, 98, 60, 56, PALETTE.ironMid);
    px(ctx, 488, 120, 12, 12, PALETTE.brassDark);
    px(ctx, 490, 122, 8, 8, PALETTE.brassLight);
    px(ctx, 492, 124, 4, 4, PALETTE.goldShine);
    px(ctx, 470, 80, 48, 11, PALETTE.ink);
    px(ctx, 471, 81, 46, 9, PALETTE.brassDark);
    drawPixelText(ctx, 'VAULT', 494, 83, { color: PALETTE.goldShine, align: 'center' });

    // Main Teller Counter (center)
    px(ctx, 212, 142, 216, 28, PALETTE.ink);
    px(ctx, 214, 144, 212, 7, PALETTE.walnutLight);
    px(ctx, 214, 151, 212, 17, PALETTE.walnutMid);
    px(ctx, 224, 155, 56, 9, PALETTE.walnutDark);
    px(ctx, 292, 155, 56, 9, PALETTE.walnutDark);
    px(ctx, 360, 155, 56, 9, PALETTE.walnutDark);
    px(ctx, 298, 145, 44, 5, PALETTE.sageMid);
    for (let bx = 224; bx <= 416; bx += 12) {
      px(ctx, bx, 134, 2, 10, PALETTE.brassMid);
      px(ctx, bx, 134, 1, 9, PALETTE.brassLight);
    }
    px(ctx, 220, 133, 200, 2, PALETTE.brassDark);
    px(ctx, 221, 133, 198, 1, PALETTE.brassLight);

    // Cozy potbelly stove lower-left corner
    const flicker = 0.5 + 0.5 * Math.sin(this.time * 8);
    ctx.fillStyle = `rgba(255, 168, 66, ${(0.12 + flicker * 0.08).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(116, 268, 22, 0, Math.PI * 2);
    ctx.fill();
    px(ctx, 108, 256, 16, 20, PALETTE.ink);
    px(ctx, 110, 258, 12, 16, PALETTE.ironMid);
    px(ctx, 112, 264, 8, 5, flicker > 0.45 ? PALETTE.emberBright : PALETTE.emberMid);

    // South entrance doorway mat -> Main Street
    px(ctx, 286, 294, 68, 16, PALETTE.burgundyDark);
    px(ctx, 288, 296, 64, 12, PALETTE.burgundyMid);
    drawPixelText(ctx, 'TO TOWN', 320, 300, { color: PALETTE.goldShine, align: 'center' });

    // Depth-sorted characters (visiting clients + player banker)
    const drawables: Array<{ y: number; draw: () => void }> = [];

    for (const r of game.residents) {
      if (!r.visitingBank) continue;
      const spr = sprites.characters[r.kind].back[0]!;
      drawables.push({
        y: r.bankSpotY,
        draw: () => {
          px(ctx, r.bankSpotX - 5, r.bankSpotY + 5, 10, 3, PALETTE.shadowWarm);
          ctx.drawImage(spr, Math.round(r.bankSpotX - 8), Math.round(r.bankSpotY - 16));
          drawPixelText(ctx, r.name.split(' ')[0]!, r.bankSpotX, r.bankSpotY - 24, {
            color: PALETTE.goldShine,
            shadow: PALETTE.ink,
            align: 'center',
          });
        },
      });
    }

    const pMoving = game.walkTarget !== null || this.isMovingVisual(game);
    const pFrame = pMoving ? Math.floor(game.playerStep) % 3 : 0;
    const pSpr = (game.playerFacingBack ? sprites.characters.banker.back[pFrame] : sprites.characters.banker.front[pFrame])!;
    drawables.push({
      y: game.playerY,
      draw: () => {
        px(ctx, game.playerX - 5, game.playerY + 5, 10, 3, PALETTE.shadowWarm);
        ctx.drawImage(pSpr, Math.round(game.playerX - 8), Math.round(game.playerY - 16));
      },
    });

    drawables.sort((a, b) => a.y - b.y);
    for (const d of drawables) d.draw();

    // Subtle proximity prompt tag above player
    const nearPrompt = this.getBankPrompt(game);
    if (nearPrompt && !game.uiPaused) {
      const pw = Math.max(46, nearPrompt.length * 4 + 10);
      px(ctx, game.playerX - pw * 0.5, game.playerY - 30, pw, 9, PALETTE.ink);
      drawPixelText(ctx, nearPrompt, game.playerX, game.playerY - 28, { color: PALETTE.goldShine, align: 'center' });
    }
  }

  private renderTownStreet(ctx: CanvasRenderingContext2D, game: SilverCreekGame): void {
    const sprites = getSprites();

    // Distant frontier hills & sky strip
    px(ctx, 0, 0, VIRTUAL_WIDTH, 76, PALETTE.skyDay);
    px(ctx, 0, 48, VIRTUAL_WIDTH, 28, PALETTE.skyHorizon);
    // Rolling pine ridges
    ctx.fillStyle = '#557557';
    ctx.beginPath();
    ctx.moveTo(0, 76);
    ctx.lineTo(110, 46);
    ctx.lineTo(240, 66);
    ctx.lineTo(390, 42);
    ctx.lineTo(540, 62);
    ctx.lineTo(640, 48);
    ctx.lineTo(640, 76);
    ctx.closePath();
    ctx.fill();

    // Warm frontier meadow ground
    px(ctx, 0, 76, VIRTUAL_WIDTH, VIRTUAL_HEIGHT - 76, '#6f8d53');
    // Subtle grass tufts
    for (let i = 0; i < 40; i += 1) {
      const gx = (i * 53) % 620;
      const gy = 250 + ((i * 29) % 90);
      px(ctx, gx, gy, 3, 2, '#5c7843');
    }

    // Main Street packed dirt road
    px(ctx, 0, 152, VIRTUAL_WIDTH, 88, '#b88f64');
    px(ctx, 0, 152, VIRTUAL_WIDTH, 4, '#9b744d');
    px(ctx, 0, 236, VIRTUAL_WIDTH, 4, '#9b744d');
    // Wagon wheel ruts
    px(ctx, 0, 182, VIRTUAL_WIDTH, 2, '#a37b52');
    px(ctx, 0, 206, VIRTUAL_WIDTH, 2, '#a37b52');

    // North wooden boardwalk along storefronts
    px(ctx, 24, 134, 592, 18, PALETTE.walnutDark);
    px(ctx, 26, 136, 588, 14, PALETTE.pineMid);
    for (let bx = 30; bx < 610; bx += 16) {
      px(ctx, bx, 136, 1, 14, PALETTE.walnutDark);
    }

    // Shimmering Silver Creek along the far-right meadow bend
    px(ctx, 596, 238, 44, 122, '#4a7f9c');
    px(ctx, 600, 238, 36, 122, '#5c96b3');
    const shimmer = Math.floor(this.time * 4) % 2;
    for (let sy = 248; sy < 350; sy += 18) {
      px(ctx, 608 + (shimmer ? 4 : 0), sy, 12, 2, '#a9d6e5');
    }

    // Buildings
    for (const b of TOWN_BUILDINGS) {
      // Shadow
      px(ctx, b.x - 2, b.y + b.h - 4, b.w + 4, 8, PALETTE.shadowWarm);
      // Main wall
      px(ctx, b.x, b.y + 18, b.w, b.h - 18, PALETTE.ink);
      px(ctx, b.x + 2, b.y + 20, b.w - 4, b.h - 22, b.wallColor);
      // Roof
      px(ctx, b.x - 4, b.y, b.w + 8, 22, PALETTE.ink);
      px(ctx, b.x - 2, b.y + 2, b.w + 4, 18, b.roofColor);
      px(ctx, b.x, b.y + 4, b.w, 3, 'rgba(255,240,210,0.2)');
      // Door
      px(ctx, b.doorX - 10, b.y + b.h - 26, 20, 26, PALETTE.ink);
      px(ctx, b.doorX - 8, b.y + b.h - 24, 16, 24, b.id === 'bank' ? PALETTE.sageDark : PALETTE.walnutDark);
      px(ctx, b.doorX + 4, b.y + b.h - 12, 2, 2, PALETTE.goldShine);
      // Windows
      px(ctx, b.x + 10, b.y + 34, 16, 14, PALETTE.ink);
      px(ctx, b.x + 12, b.y + 36, 12, 10, PALETTE.skyDay);
      px(ctx, b.x + b.w - 26, b.y + 34, 16, 14, PALETTE.ink);
      px(ctx, b.x + b.w - 24, b.y + 36, 12, 10, PALETTE.skyDay);
      // Crisp storefront sign
      const signW = Math.min(b.w - 4, b.name.length * 4 + 8);
      px(ctx, b.x + b.w * 0.5 - signW * 0.5, b.y + 20, signW, 10, PALETTE.ink);
      px(ctx, b.x + b.w * 0.5 - signW * 0.5 + 1, b.y + 21, signW - 2, 8, PALETTE.walnutDark);
      drawPixelText(ctx, b.name, b.x + b.w * 0.5, b.y + 23, {
        color: b.id === 'bank' ? PALETTE.goldShine : PALETTE.parchment,
        align: 'center',
      });
    }

    // Flanking frontier pines
    for (const [tx, ty] of [
      [18, 128],
      [624, 128],
      [212, 286],
      [300, 304],
      [482, 294],
      [548, 318],
    ] as const) {
      drawPineTree(ctx, tx, ty);
    }

    // Depth-sorted townsfolk + player banker
    const drawables: Array<{ y: number; draw: () => void }> = [];

    for (const r of game.residents) {
      const spr = sprites.characters[r.kind].front[0]!;
      drawables.push({
        y: r.townY,
        draw: () => {
          px(ctx, r.townX - 5, r.townY + 5, 10, 3, PALETTE.shadowWarm);
          ctx.drawImage(spr, Math.round(r.townX - 8), Math.round(r.townY - 16));
          const first = r.name.split(' ')[0]!;
          const badgeColor = r.isClient ? PALETTE.sageLight : !r.met ? PALETTE.goldShine : PALETTE.parchment;
          drawPixelText(ctx, first, r.townX, r.townY - 24, {
            color: badgeColor,
            shadow: PALETTE.ink,
            align: 'center',
          });
          // Small indicator dot if resident has a loan proposal or hasn't been met yet
          if (!r.met || (r.loanOffer && !r.loanDeclined && r.rapport >= 35)) {
            const by = r.townY - 31 + Math.sin(this.time * 5 + r.townX) * 1.5;
            px(ctx, r.townX - 3, by, 6, 6, PALETTE.ink);
            px(ctx, r.townX - 2, by + 1, 4, 4, r.loanOffer && r.met ? PALETTE.emberBright : PALETTE.goldShine);
          }
        },
      });
    }

    const pMoving = game.walkTarget !== null || this.isMovingVisual(game);
    const pFrame = pMoving ? Math.floor(game.playerStep) % 3 : 0;
    const pSpr = (game.playerFacingBack ? sprites.characters.banker.back[pFrame] : sprites.characters.banker.front[pFrame])!;
    drawables.push({
      y: game.playerY,
      draw: () => {
        px(ctx, game.playerX - 5, game.playerY + 5, 10, 3, PALETTE.shadowWarm);
        ctx.drawImage(pSpr, Math.round(game.playerX - 8), Math.round(game.playerY - 16));
      },
    });

    drawables.sort((a, b) => a.y - b.y);
    for (const d of drawables) d.draw();

    // Subtle proximity interact hint
    const nearest = game.residents.find((r) => Math.hypot(r.townX - game.playerX, r.townY - game.playerY) <= 44);
    if (nearest && !game.uiPaused) {
      const label = `TALK: ${nearest.name.split(' ')[0]}`;
      const lw = label.length * 4 + 10;
      px(ctx, game.playerX - lw * 0.5, game.playerY - 31, lw, 9, PALETTE.ink);
      drawPixelText(ctx, label, game.playerX, game.playerY - 29, { color: PALETTE.goldShine, align: 'center' });
    } else if (game.playerY <= 158 && Math.abs(game.playerX - 320) <= 36 && !game.uiPaused) {
      px(ctx, 290, 122, 60, 9, PALETTE.ink);
      drawPixelText(ctx, 'ENTER BANK', 320, 124, { color: PALETTE.goldShine, align: 'center' });
    }
  }

  private getBankPrompt(game: SilverCreekGame): string | null {
    if (Math.hypot(game.playerX - 148, game.playerY - 178) <= 42) return 'LEDGER (E)';
    if (Math.hypot(game.playerX - 494, game.playerY - 178) <= 42) return 'VAULT (E)';
    if (game.playerY >= 274 && Math.abs(game.playerX - 320) <= 38) return 'TO TOWN (E)';
    const visitor = game.residents.find(
      (r) => r.visitingBank && Math.hypot(game.playerX - r.bankSpotX, game.playerY - r.bankSpotY) <= 42,
    );
    if (visitor) return `GREET ${visitor.name.split(' ')[0]}`;
    return null;
  }

  private isMovingVisual(game: SilverCreekGame): boolean {
    return game.walkTarget !== null;
  }
}
