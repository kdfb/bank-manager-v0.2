import { drawPixelText } from '../core/render/pixelFont.ts';
import { getSprites } from '../core/render/sprites.ts';
import { PALETTE, VIRTUAL_HEIGHT, VIRTUAL_WIDTH } from '../core/theme/palette.ts';
import { TOWN_BUILDINGS, type SilverCreekGame } from './world.ts';

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function drawPine16(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  px(ctx, x - 6, y + 6, 12, 4, PALETTE.shadowWarm);
  px(ctx, x - 2, y, 4, 8, PALETTE.walnutDark);
  px(ctx, x - 11, y - 8, 22, 10, PALETTE.sageDark);
  px(ctx, x - 9, y - 16, 18, 10, PALETTE.sageMid);
  px(ctx, x - 6, y - 24, 12, 9, PALETTE.sageLight);
  px(ctx, x - 3, y - 28, 6, 5, PALETTE.sageLight);
}

/**
 * Crisp 16-bit 640×360 pixel-art renderer for the complete Silver Creek story arc:
 * New York corporate rush -> Inside-job robbery -> Westbound stagecoach -> Silver Creek town & bank.
 */
export class SilverCreekRenderer {
  private time = 0;

  update(dt: number): void {
    this.time += dt;
  }

  render(ctx: CanvasRenderingContext2D, game: SilverCreekGame): void {
    ctx.imageSmoothingEnabled = false;

    if (game.phase === 'ny-rush' || game.phase === 'ny-robbery') {
      this.renderNewYorkBranch(ctx, game);
      return;
    }

    if (game.phase === 'westbound') {
      this.renderWestbound(ctx);
      return;
    }

    if (game.zone === 'bank') {
      this.renderSilverCreekBank(ctx, game);
    } else {
      this.renderSilverCreekTown(ctx, game);
    }

    // Subtle 16-bit golden-hour tint (9:00 AM -> 5:00 PM)
    const prog = game.getDayProgress();
    if (prog > 0.55) {
      const amber = (prog - 0.55) / 0.45;
      ctx.fillStyle = `rgba(226, 146, 56, ${(amber * 0.16).toFixed(3)})`;
      ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
    }

    if (game.walkTarget && !game.uiPaused && game.phase === 'playing') {
      const pulse = 3 + Math.sin(this.time * 8) * 1.5;
      ctx.strokeStyle = 'rgba(250, 226, 138, 0.8)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(Math.round(game.walkTarget.x), Math.round(game.walkTarget.y), Math.round(pulse), 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  /** Grand cold marble corporate branch in Manhattan, 1855. */
  private renderNewYorkBranch(ctx: CanvasRenderingContext2D, game: SilverCreekGame): void {
    const sprites = getSprites();
    const isRobbery = game.phase === 'ny-robbery';

    px(ctx, 0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT, '#14171c');
    // Outer stone shell
    px(ctx, 56, 22, 528, 312, '#22262e');
    px(ctx, 58, 24, 524, 308, '#363d47');

    // Tall marble back wall
    px(ctx, 68, 34, 504, 62, '#c8ccd1');
    px(ctx, 68, 34, 504, 8, '#aeb4bd');
    px(ctx, 68, 92, 504, 16, '#4c382c'); // dark mahogany wainscot
    px(ctx, 68, 90, 504, 2, '#b88a2e'); // gold molding

    // Tall corporate arched windows (flanking title plaque)
    for (const wx of [96, 504]) {
      px(ctx, wx - 2, 42, 42, 42, '#22262e');
      px(ctx, wx, 44, 38, 38, isRobbery ? '#2e334a' : '#7b9cb5');
      px(ctx, wx, 64, 38, 18, isRobbery ? '#1c2030' : '#a8bcc9');
      px(ctx, wx + 18, 44, 2, 38, '#2b313a');
      px(ctx, wx, 62, 38, 2, '#2b313a');
    }

    // Gilded Manhattan branch sign
    px(ctx, 186, 42, 268, 18, PALETTE.ink);
    px(ctx, 187, 43, 266, 16, PALETTE.brassDark);
    px(ctx, 188, 44, 264, 14, '#242933');
    drawPixelText(ctx, 'FIRST MERCANTILE TRUST - NY', 320, 49, { color: PALETTE.brassLight, align: 'center' });

    // Checkered corporate marble floor
    for (let r = 0; r < 14; r += 1) {
      for (let c = 0; c < 31; c += 1) {
        const x = 68 + c * 16;
        const y = 108 + r * 16;
        const light = (r + c) % 2 === 0;
        px(ctx, x, y, 16, 16, light ? '#d8d8d4' : '#9ca2a8');
      }
    }

    // Red-and-gold lobby runner
    px(ctx, 192, 184, 48, 134, '#5c2024');
    px(ctx, 196, 184, 40, 134, '#7a2c30');
    px(ctx, 336, 184, 48, 134, '#5c2024');
    px(ctx, 340, 184, 40, 134, '#7a2c30');

    // Back-right Vault cage (clickable to refill slips)
    px(ctx, 474, 86, 86, 68, PALETTE.ink);
    px(ctx, 476, 88, 82, 64, PALETTE.ironDark);
    px(ctx, 480, 92, 74, 56, PALETTE.ironMid);
    // Open door cue during robbery inside job
    if (isRobbery && game.robberyBeatIdx >= 1) {
      px(ctx, 486, 98, 62, 44, '#1b1d21');
      px(ctx, 492, 126, 20, 10, PALETTE.brassDark);
      px(ctx, 494, 128, 16, 6, PALETTE.goldShine);
    } else {
      px(ctx, 509, 114, 16, 16, PALETTE.brassDark);
      px(ctx, 511, 116, 12, 12, PALETTE.brassLight);
      px(ctx, 514, 119, 6, 6, PALETTE.goldShine);
    }
    px(ctx, 492, 74, 50, 11, PALETTE.ink);
    drawPixelText(ctx, 'VAULT', 517, 77, { color: PALETTE.goldShine, align: 'center' });

    // Manager Hargrove's elevated desk (upper-left corner)
    px(ctx, 88, 116, 62, 22, PALETTE.ink);
    px(ctx, 90, 118, 58, 18, PALETTE.walnutMid);
    px(ctx, 94, 122, 50, 6, PALETTE.sageDark);
    const hargroveX = isRobbery && game.robberyBeatIdx === 1 ? 454 : isRobbery && game.robberyBeatIdx >= 2 ? 320 : 119;
    const hargroveY = isRobbery && game.robberyBeatIdx === 1 ? 158 : isRobbery && game.robberyBeatIdx >= 2 ? 198 : 112;
    const mgrSpr = sprites.characters.banker.front[0]!;
    ctx.drawImage(mgrSpr, Math.round(hargroveX - 8), Math.round(hargroveY - 16));
    drawPixelText(ctx, 'HARGROVE', hargroveX, hargroveY - 24, {
      color: isRobbery ? '#ff9a94' : PALETTE.brassLight,
      shadow: PALETTE.ink,
      align: 'center',
    });

    // Two grand brass teller cages (W1 & W2)
    const centers = [216, 360];
    centers.forEach((cx, idx) => {
      // You (Junior Clerk) at Window 1
      if (idx === 0) {
        const you = sprites.characters.banker.front[0]!;
        ctx.drawImage(you, Math.round(cx - 8), Math.round(134));
      } else {
        const coworker = sprites.characters.rancher.front[0]!;
        ctx.drawImage(coworker, Math.round(cx - 8), Math.round(134));
      }
      px(ctx, cx - 44, 152, 88, 28, PALETTE.ink);
      px(ctx, cx - 42, 154, 84, 7, PALETTE.walnutLight);
      px(ctx, cx - 42, 161, 84, 17, PALETTE.walnutMid);
      px(ctx, cx - 18, 155, 36, 5, PALETTE.sageMid);
      for (let bx = cx - 36; bx <= cx + 36; bx += 12) {
        px(ctx, bx, 142, 2, 12, PALETTE.brassMid);
        px(ctx, bx, 142, 1, 11, PALETTE.brassLight);
      }
      px(ctx, cx - 40, 141, 80, 2, PALETTE.brassDark);
      drawPixelText(ctx, `W${idx + 1}`, cx, 165, { color: PALETTE.parchment, align: 'center' });

      // Cash slip pips
      const pips = game.nyDrawers[idx] ?? 0;
      for (let p = 0; p < 3; p += 1) {
        px(ctx, cx - 11 + p * 8, 172, 6, 4, PALETTE.ink);
        px(ctx, cx - 10 + p * 8, 173, 4, 2, p < pips ? PALETTE.goldShine : PALETTE.burgundyDark);
      }
    });

    // Depositors during Act I Rush
    if (!isRobbery) {
      const sorted = [...game.nyPatrons].sort((a, b) => a.y - b.y);
      for (const p of sorted) {
        const spr = sprites.characters[p.kind][p.leaving ? 'front' : 'back'][0]!;
        px(ctx, p.x - 5, p.y + 5, 10, 3, PALETTE.shadowWarm);
        ctx.drawImage(spr, Math.round(p.x - 8), Math.round(p.y - 16));
        if (!p.leaving) {
          px(ctx, p.x - 14, p.y - 25, 28, 8, PALETTE.ink);
          px(ctx, p.x - 13, p.y - 24, 26, 6, PALETTE.sageMid);
          drawPixelText(ctx, `+$${p.amount}`, p.x, p.y - 23, { color: PALETTE.goldShine, align: 'center' });
        }
      }
    } else {
      // Moody indigo standoff lighting
      ctx.fillStyle = 'rgba(16, 20, 38, 0.36)';
      ctx.fillRect(68, 34, 504, 288);

      // Masked robbers on beats 0-1
      if (game.robberyBeatIdx <= 1) {
        const rSpots = [
          { x: 248, y: 204 },
          { x: 432, y: 184 },
        ];
        rSpots.forEach((s, i) => {
          const spr = sprites.characters[i === 0 ? 'prospector' : 'rancher'].back[0]!;
          ctx.drawImage(spr, Math.round(s.x - 8), Math.round(s.y - 16));
          px(ctx, s.x - 5, s.y - 13, 10, 3, PALETTE.ink); // mask
          px(ctx, s.x - 4, s.y - 24, 8, 8, PALETTE.ink);
          px(ctx, s.x - 3, s.y - 23, 6, 6, PALETTE.danger);
          drawPixelText(ctx, '!', s.x, s.y - 22, { color: PALETTE.parchment, align: 'center' });
        });
        if (game.robberyBeatIdx === 1) {
          // Glinting brass key sliding from Hargrove to robber!
          px(ctx, 441, 168, 8, 4, PALETTE.ink);
          px(ctx, 442, 169, 6, 2, PALETTE.goldShine);
        }
      } else {
        // Watch Captain confronting player
        const cop = sprites.characters.sheriff.front[0]!;
        ctx.drawImage(cop, 210, 188);
        drawPixelText(ctx, 'WATCH', 218, 180, { color: PALETTE.skyDay, shadow: PALETTE.ink, align: 'center' });
      }
    }

    // Entrance door mat
    px(ctx, 284, 304, 72, 16, '#363d47');
    drawPixelText(ctx, 'BROADWAY', 320, 310, { color: PALETTE.parchment, align: 'center' });
  }

  /** Atmospheric 16-bit sunset stagecoach interlude heading west to Silver Creek. */
  private renderWestbound(ctx: CanvasRenderingContext2D): void {
    // Banded 16-bit sunset sky
    px(ctx, 0, 0, VIRTUAL_WIDTH, 70, '#3e2d52');
    px(ctx, 0, 70, VIRTUAL_WIDTH, 50, '#7c3f49');
    px(ctx, 0, 120, VIRTUAL_WIDTH, 48, '#c96f43');
    px(ctx, 0, 168, VIRTUAL_WIDTH, 38, '#f0b85b');

    // Setting sun
    px(ctx, 286, 118, 68, 68, '#ffde8a');
    px(ctx, 294, 126, 52, 52, '#fff1b8');

    // Distant frontier silhouettes
    ctx.fillStyle = '#332026';
    ctx.beginPath();
    ctx.moveTo(0, 206);
    ctx.lineTo(90, 168);
    ctx.lineTo(188, 194);
    ctx.lineTo(312, 178);
    ctx.lineTo(446, 158);
    ctx.lineTo(548, 188);
    ctx.lineTo(640, 164);
    ctx.lineTo(640, 206);
    ctx.closePath();
    ctx.fill();

    // Rolling prairie ground & dusty road
    px(ctx, 0, 206, VIRTUAL_WIDTH, 154, '#3d2c1e');
    px(ctx, 0, 226, VIRTUAL_WIDTH, 40, '#694a30');
    px(ctx, 0, 232, VIRTUAL_WIDTH, 4, '#876242');

    // Rolling 16-bit Stagecoach silhouette
    const sx = ((this.time * 42) % 720) - 80;
    const bob = Math.floor(this.time * 8) % 2;
    px(ctx, sx, 204 - bob, 56, 26, '#1a110d');
    px(ctx, sx + 4, 208 - bob, 48, 12, '#7a2c30');
    px(ctx, sx + 10, 210 - bob, 12, 8, '#f5d487');
    px(ctx, sx + 28, 210 - bob, 12, 8, '#f5d487');
    // Wheels
    px(ctx, sx + 6, 226, 14, 14, '#1a110d');
    px(ctx, sx + 10, 230, 6, 6, '#ad784c');
    px(ctx, sx + 38, 226, 14, 14, '#1a110d');
    px(ctx, sx + 42, 230, 6, 6, '#ad784c');
    // Dust puffs behind wheels
    const dOff = Math.floor(this.time * 6) % 3;
    px(ctx, sx - 10 - dOff * 4, 234, 8, 6, 'rgba(205, 166, 122, 0.55)');
    px(ctx, sx - 20 - dOff * 4, 230, 6, 6, 'rgba(205, 166, 122, 0.35)');
  }

  private renderSilverCreekBank(ctx: CanvasRenderingContext2D, game: SilverCreekGame): void {
    const sprites = getSprites();
    px(ctx, 0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT, PALETTE.shadowDeep);

    // Outer walnut wall shell
    px(ctx, 76, 26, 488, 294, PALETTE.ink);
    px(ctx, 78, 28, 484, 290, PALETTE.walnutDark);

    // Upper plaster back wall (dustier/plainer until officially chartered!)
    px(ctx, 88, 38, 464, 52, game.chartered ? PALETTE.plasterMid : '#bfa98d');
    px(ctx, 88, 38, 464, 6, PALETTE.plasterShadow);

    // Wainscoting
    px(ctx, 88, 88, 464, 22, PALETTE.walnutMid);
    px(ctx, 88, 86, 464, 2, PALETTE.walnutLight);
    px(ctx, 88, 108, 464, 2, PALETTE.ink);
    for (let wx = 96; wx < 538; wx += 34) {
      px(ctx, wx, 92, 24, 13, PALETTE.walnutDark);
      px(ctx, wx + 1, 93, 22, 1, PALETTE.walnutLight);
    }

    // Flanking sunlit windows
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

    // Wall plaque upgrades once chartered!
    const title = game.chartered ? 'SILVER CREEK BANK - 1855' : 'OLD BANK SHACK - UNCHARTERED';
    px(ctx, 198, 47, 244, 16, PALETTE.ink);
    px(ctx, 199, 48, 242, 14, game.chartered ? PALETTE.brassDark : PALETTE.walnutMid);
    px(ctx, 200, 49, 240, 12, PALETTE.walnutDark);
    drawPixelText(ctx, title, 320, 53, { color: game.chartered ? PALETTE.brassLight : PALETTE.parchment, align: 'center' });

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

    // Sunbeams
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

    // Welcome runner rug (brightens once chartered!)
    if (game.chartered) {
      px(ctx, 234, 182, 172, 118, PALETTE.burgundyDark);
      px(ctx, 238, 186, 164, 110, PALETTE.burgundyMid);
      px(ctx, 240, 188, 160, 1, PALETTE.brassLight);
      px(ctx, 240, 293, 160, 1, PALETTE.brassLight);
    }

    // Manager's Ledger Desk (left)
    px(ctx, 112, 138, 72, 34, PALETTE.ink);
    px(ctx, 114, 140, 68, 10, PALETTE.walnutLight);
    px(ctx, 114, 150, 68, 20, PALETTE.walnutMid);
    px(ctx, 128, 142, 24, 10, PALETTE.parchment);
    px(ctx, 139, 142, 2, 10, PALETTE.walnutDark);
    px(ctx, 116, 124, 64, 11, PALETTE.ink);
    drawPixelText(ctx, 'JOURNAL', 148, 127, { color: PALETTE.brassLight, align: 'center' });

    // Iron Lockbox / Vault (right)
    px(ctx, 458, 92, 72, 68, PALETTE.ink);
    px(ctx, 460, 94, 68, 64, PALETTE.ironDark);
    px(ctx, 464, 98, 60, 56, PALETTE.ironMid);
    px(ctx, 488, 120, 12, 12, PALETTE.brassDark);
    px(ctx, 490, 122, 8, 8, PALETTE.brassLight);
    px(ctx, 492, 124, 4, 4, PALETTE.goldShine);
    px(ctx, 470, 80, 48, 11, PALETTE.ink);
    drawPixelText(ctx, game.chartered ? 'VAULT' : 'LOCKBOX', 494, 83, { color: PALETTE.goldShine, align: 'center' });

    // Main Teller Counter
    px(ctx, 212, 142, 216, 28, PALETTE.ink);
    px(ctx, 214, 144, 212, 7, PALETTE.walnutLight);
    px(ctx, 214, 151, 212, 17, PALETTE.walnutMid);
    px(ctx, 298, 145, 44, 5, PALETTE.sageMid);
    for (let bx = 224; bx <= 416; bx += 12) {
      px(ctx, bx, 134, 2, 10, PALETTE.brassMid);
      px(ctx, bx, 134, 1, 9, PALETTE.brassLight);
    }
    px(ctx, 220, 133, 200, 2, PALETTE.brassDark);

    // Stove
    const flicker = 0.5 + 0.5 * Math.sin(this.time * 8);
    ctx.fillStyle = `rgba(255, 168, 66, ${(0.12 + flicker * 0.08).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(116, 268, 22, 0, Math.PI * 2);
    ctx.fill();
    px(ctx, 108, 256, 16, 20, PALETTE.ink);
    px(ctx, 110, 258, 12, 16, PALETTE.ironMid);
    px(ctx, 112, 264, 8, 5, flicker > 0.45 ? PALETTE.emberBright : PALETTE.emberMid);

    // South door mat
    px(ctx, 286, 294, 68, 16, PALETTE.burgundyDark);
    px(ctx, 288, 296, 64, 12, PALETTE.burgundyMid);
    drawPixelText(ctx, 'TO TOWN', 320, 300, { color: PALETTE.goldShine, align: 'center' });

    // Depth-sorted visitors + player
    const drawables: Array<{ y: number; draw: () => void }> = [];

    for (const r of game.getBankVisitors()) {
      const spr = sprites.characters[r.kind].back[0]!;
      drawables.push({
        y: r.bankSpotY,
        draw: () => {
          px(ctx, r.bankSpotX - 5, r.bankSpotY + 5, 10, 3, PALETTE.shadowWarm);
          ctx.drawImage(spr, Math.round(r.bankSpotX - 8), Math.round(r.bankSpotY - 16));
          drawPixelText(ctx, r.visitReason === 'loan' ? `${r.name.split(' ')[0]} LOAN` : r.name.split(' ')[0]!, r.bankSpotX, r.bankSpotY - 24, {
            color: r.visitReason === 'loan' ? PALETTE.goldShine : PALETTE.parchment,
            shadow: PALETTE.ink,
            align: 'center',
          });
        },
      });
    }

    const pFrame = game.playerMoving ? Math.floor(game.playerStep) % 3 : 0;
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

    const nearVisitor = game
      .getBankVisitors()
      .find((r) => Math.hypot(game.playerX - r.bankSpotX, game.playerY - r.bankSpotY) <= 44);
    const prompt = nearVisitor
      ? `TALK: ${nearVisitor.name.split(' ')[0]}`
      : Math.hypot(game.playerX - 148, game.playerY - 178) <= 44
        ? 'JOURNAL (E)'
        : Math.hypot(game.playerX - 494, game.playerY - 178) <= 44
          ? 'LOCKBOX (E)'
          : game.playerY >= 274 && Math.abs(game.playerX - 320) <= 38
            ? 'TO TOWN (E)'
            : null;
    if (prompt && !game.uiPaused) {
      const pw = Math.max(46, prompt.length * 4 + 10);
      px(ctx, game.playerX - pw * 0.5, game.playerY - 30, pw, 9, PALETTE.ink);
      drawPixelText(ctx, prompt, game.playerX, game.playerY - 28, { color: PALETTE.goldShine, align: 'center' });
    }
  }

  private renderSilverCreekTown(ctx: CanvasRenderingContext2D, game: SilverCreekGame): void {
    const sprites = getSprites();

    // Crisp 16-bit sky & mountain ridge
    px(ctx, 0, 0, VIRTUAL_WIDTH, 76, PALETTE.skyDay);
    px(ctx, 0, 48, VIRTUAL_WIDTH, 28, PALETTE.skyHorizon);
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

    // Meadow ground
    px(ctx, 0, 76, VIRTUAL_WIDTH, VIRTUAL_HEIGHT - 76, '#6f8d53');
    for (let i = 0; i < 40; i += 1) {
      px(ctx, (i * 53) % 620, 250 + ((i * 29) % 90), 3, 2, '#5c7843');
    }

    // Dirt Main Street
    px(ctx, 0, 152, VIRTUAL_WIDTH, 88, '#b88f64');
    px(ctx, 0, 152, VIRTUAL_WIDTH, 4, '#9b744d');
    px(ctx, 0, 236, VIRTUAL_WIDTH, 4, '#9b744d');
    px(ctx, 0, 182, VIRTUAL_WIDTH, 2, '#a37b52');
    px(ctx, 0, 206, VIRTUAL_WIDTH, 2, '#a37b52');

    // Boardwalk
    px(ctx, 24, 134, 592, 18, PALETTE.walnutDark);
    px(ctx, 26, 136, 588, 14, PALETTE.pineMid);
    for (let bx = 30; bx < 610; bx += 16) px(ctx, bx, 136, 1, 14, PALETTE.walnutDark);

    // Silver Creek water bend
    px(ctx, 596, 238, 44, 122, '#4a7f9c');
    px(ctx, 600, 238, 36, 122, '#5c96b3');
    const shimmer = Math.floor(this.time * 4) % 2;
    for (let sy = 248; sy < 350; sy += 18) px(ctx, 608 + (shimmer ? 4 : 0), sy, 12, 2, '#a9d6e5');

    // Buildings
    for (const b of TOWN_BUILDINGS) {
      const displayName = b.id === 'bank' && game.chartered ? 'SILVER CREEK BANK' : b.name;
      px(ctx, b.x - 2, b.y + b.h - 4, b.w + 4, 8, PALETTE.shadowWarm);
      px(ctx, b.x, b.y + 18, b.w, b.h - 18, PALETTE.ink);
      px(ctx, b.x + 2, b.y + 20, b.w - 4, b.h - 22, b.id === 'bank' && game.chartered ? '#e5d4b6' : b.wallColor);
      px(ctx, b.x - 4, b.y, b.w + 8, 22, PALETTE.ink);
      px(ctx, b.x - 2, b.y + 2, b.w + 4, 18, b.roofColor);
      px(ctx, b.doorX - 10, b.y + b.h - 26, 20, 26, PALETTE.ink);
      px(ctx, b.doorX - 8, b.y + b.h - 24, 16, 24, b.id === 'bank' ? PALETTE.sageDark : PALETTE.walnutDark);
      px(ctx, b.doorX + 4, b.y + b.h - 12, 2, 2, PALETTE.goldShine);
      px(ctx, b.x + 10, b.y + 34, 16, 14, PALETTE.ink);
      px(ctx, b.x + 12, b.y + 36, 12, 10, PALETTE.skyDay);
      px(ctx, b.x + b.w - 26, b.y + 34, 16, 14, PALETTE.ink);
      px(ctx, b.x + b.w - 24, b.y + 36, 12, 10, PALETTE.skyDay);
      const signW = Math.min(b.w - 4, displayName.length * 4 + 8);
      px(ctx, b.x + b.w * 0.5 - signW * 0.5, b.y + 20, signW, 10, PALETTE.ink);
      px(ctx, b.x + b.w * 0.5 - signW * 0.5 + 1, b.y + 21, signW - 2, 8, PALETTE.walnutDark);
      drawPixelText(ctx, displayName, b.x + b.w * 0.5, b.y + 23, {
        color: b.id === 'bank' && game.chartered ? PALETTE.goldShine : PALETTE.parchment,
        align: 'center',
      });
    }

    // Pines
    for (const [tx, ty] of [
      [18, 128],
      [624, 128],
      [212, 286],
      [300, 304],
      [482, 294],
      [548, 318],
    ] as const) {
      drawPine16(ctx, tx, ty);
    }

    // Depth-sorted townsfolk following daily routines + player
    const drawables: Array<{ y: number; draw: () => void }> = [];

    for (const r of game.residents) {
      if (r.locationZone !== 'town') continue;
      const frame = r.isMoving ? Math.floor(r.walkPhase) % 3 : 0;
      const spr = (r.facingBack ? sprites.characters[r.kind].back[frame] : sprites.characters[r.kind].front[frame])!;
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
          if (!r.met) {
            const by = r.townY - 31 + Math.sin(this.time * 5 + r.townX) * 1.5;
            px(ctx, r.townX - 3, by, 6, 6, PALETTE.ink);
            px(ctx, r.townX - 2, by + 1, 4, 4, PALETTE.goldShine);
          }
        },
      });
    }

    const pFrame = game.playerMoving ? Math.floor(game.playerStep) % 3 : 0;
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

    const near = game.residents.find(
      (r) => r.locationZone === 'town' && Math.hypot(r.townX - game.playerX, r.townY - game.playerY) <= 46,
    );
    if (near && !game.uiPaused) {
      const label = `TALK: ${near.name.split(' ')[0]}`;
      const lw = label.length * 4 + 10;
      px(ctx, game.playerX - lw * 0.5, game.playerY - 31, lw, 9, PALETTE.ink);
      drawPixelText(ctx, label, game.playerX, game.playerY - 29, { color: PALETTE.goldShine, align: 'center' });
    } else if (game.playerY <= 158 && Math.abs(game.playerX - 320) <= 36 && !game.uiPaused) {
      px(ctx, 290, 122, 60, 9, PALETTE.ink);
      drawPixelText(ctx, 'ENTER BANK', 320, 124, { color: PALETTE.goldShine, align: 'center' });
    }
  }
}
