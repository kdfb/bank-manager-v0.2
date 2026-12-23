import { drawPixelText } from '../../core/render/pixelFont.ts';
import { getSprites, type CharacterArchetype } from '../../core/render/sprites.ts';
import { PALETTE, VIRTUAL_HEIGHT, VIRTUAL_WIDTH } from '../../core/theme/palette.ts';
import type { LoanDeskSim } from './sim.ts';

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
 * Cozy 1855 private study / Loan Officer's Desk scene rendered at 640×360.
 * Framed on the left/center so the parchment Appointment Card rests cleanly beside it.
 */
export class LoanDeskRenderer {
  private readonly sprites = getSprites();
  private time = 0;
  private visitorX = 320;
  private lastOfferId: number | null = null;
  private popups: Popup[] = [];

  pushPopup(text: string, x: number, y: number, color: string): void {
    this.popups.push({ text, x, y, vy: -18, life: 1.25, maxLife: 1.25, color });
  }

  update(dt: number, sim: LoanDeskSim): void {
    this.time += dt;
    const offer = sim.getCurrentOffer();

    if (offer && offer.id !== this.lastOfferId) {
      this.lastOfferId = offer.id;
      this.visitorX = 318; // Enter from doorway on the right side of the study
    } else if (!offer) {
      this.lastOfferId = null;
    }

    const targetX = offer ? 236 : 326;
    const dx = targetX - this.visitorX;
    if (Math.abs(dx) > 1.5) {
      this.visitorX += Math.sign(dx) * Math.min(Math.abs(dx), 96 * dt);
    }

    for (const p of this.popups) {
      p.y += p.vy * dt;
      p.life -= dt;
    }
    this.popups = this.popups.filter((p) => p.life > 0);
  }

  render(ctx: CanvasRenderingContext2D, sim: LoanDeskSim): void {
    // 1. Deep walnut cutaway frame
    ctx.fillStyle = PALETTE.shadowDeep;
    ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
    ctx.fillStyle = PALETTE.walnutDark;
    ctx.fillRect(24, 24, 592, 316);
    ctx.fillStyle = PALETTE.walnutMid;
    ctx.fillRect(28, 28, 584, 308);

    // 2. Study plaster walls + tall wainscoting
    ctx.fillStyle = '#d8c5a3';
    ctx.fillRect(40, 42, 560, 86);
    ctx.fillStyle = PALETTE.plasterShadow;
    ctx.fillRect(40, 42, 560, 10);
    ctx.fillStyle = PALETTE.walnutDark;
    ctx.fillRect(40, 96, 560, 32);
    ctx.fillStyle = PALETTE.pineMid;
    ctx.fillRect(40, 94, 560, 3);
    for (let x = 48; x < 584; x += 36) {
      ctx.fillStyle = PALETTE.walnutMid;
      ctx.fillRect(x, 101, 28, 22);
      ctx.fillStyle = PALETTE.walnutLight;
      ctx.fillRect(x + 2, 103, 24, 18);
    }

    // 3. Tall sunlit study window + framed charter + ledger bookshelf
    this.drawWindow(ctx, 74, 48, sim.day);
    ctx.drawImage(this.sprites.charter, 152, 54);
    this.drawBookshelf(ctx, 206, 46);
    ctx.drawImage(this.sprites.lantern, 302, 52);
    this.drawBookshelf(ctx, 336, 46);
    this.drawWindow(ctx, 434, 48, sim.day);
    ctx.drawImage(this.sprites.vaultDoor, 522, 68);

    // 4. Warm wood floorboards
    for (let row = 0; row < 12; row++) {
      const py = 128 + row * 16;
      const h = Math.min(16, 324 - py);
      if (h <= 0) break;
      for (let sub = 0; sub < 2; sub++) {
        const y = py + sub * 8;
        const sh = Math.min(8, 324 - y);
        if (sh <= 0) break;
        ctx.fillStyle = (row + sub) % 2 === 0 ? PALETTE.pineDark : '#986942';
        ctx.fillRect(40, y, 560, sh);
        ctx.fillStyle = 'rgba(255, 224, 170, 0.1)';
        ctx.fillRect(40, y, 560, 1);
        ctx.fillStyle = PALETTE.walnutDark;
        ctx.fillRect(40, y + sh - 1, 560, 1);
      }
    }

    // Large cozy study carpet (burgundy + brass border)
    ctx.fillStyle = PALETTE.burgundyDark;
    ctx.fillRect(72, 168, 260, 128);
    ctx.fillStyle = PALETTE.burgundyMid;
    ctx.fillRect(78, 174, 248, 116);
    ctx.fillStyle = PALETTE.brassMid;
    ctx.fillRect(82, 178, 240, 2);
    ctx.fillRect(82, 284, 240, 2);
    ctx.fillRect(82, 178, 2, 108);
    ctx.fillRect(320, 178, 2, 108);

    // Study sign on top beam
    drawPixelText(ctx, `LOAN OFFICE - DAY ${Math.min(sim.day, 5)} OF 5`, 320, 30, {
      color: PALETTE.goldShine,
      shadow: PALETTE.ink,
      align: 'center',
    });

    // Potted ferns & stove warmth
    const stoveFrame = Math.floor(this.time * 5) % 3;
    ctx.drawImage(this.sprites.potbellyStove[stoveFrame]!, 52, 108);
    const flicker = 0.16 + Math.sin(this.time * 8) * 0.03;
    ctx.fillStyle = `rgba(255, 168, 72, ${flicker.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(64, 140, 36, 0, Math.PI * 2);
    ctx.fill();
    ctx.drawImage(this.sprites.pottedFern, 560, 288);
    ctx.drawImage(this.sprites.pottedFern, 52, 288);

    // 5. Banker seated behind the grand green-felt mahogany desk
    const banker = this.sprites.characters.banker.front[0]!;
    ctx.fillStyle = PALETTE.shadowWarm;
    ctx.fillRect(114, 198, 20, 5);
    ctx.drawImage(banker, 114, 170, 24, 36);

    // Mahogany Loan Officer's Desk with sage-green felt blotter
    ctx.fillStyle = PALETTE.shadowWarm;
    ctx.fillRect(82, 224, 126, 10);
    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(80, 194, 126, 34);
    ctx.fillStyle = PALETTE.walnutDark;
    ctx.fillRect(82, 208, 122, 18);
    ctx.fillStyle = PALETTE.walnutMid;
    ctx.fillRect(84, 210, 56, 14);
    ctx.fillRect(144, 210, 58, 14);
    // Brass drawer pulls
    ctx.fillStyle = PALETTE.brassLight;
    ctx.fillRect(108, 216, 8, 2);
    ctx.fillRect(169, 216, 8, 2);
    // Desk top & green felt blotter
    ctx.fillStyle = PALETTE.pineMid;
    ctx.fillRect(82, 196, 122, 12);
    ctx.fillStyle = PALETTE.sageDark;
    ctx.fillRect(98, 198, 66, 8);
    ctx.fillStyle = PALETTE.sageMid;
    ctx.fillRect(100, 199, 62, 6);
    // Banker lamp, open ledger, gold coin stack on desk
    ctx.drawImage(this.sprites.bankerLamp, 86, 182);
    ctx.drawImage(this.sprites.ledgerBook, 120, 196);
    ctx.drawImage(this.sprites.serviceBell, 184, 189);

    // 6. Visitor chair & arriving townsperson
    const offer = sim.getCurrentOffer();
    // Wooden visitor chair
    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(236, 194, 24, 26);
    ctx.fillStyle = PALETTE.walnutLight;
    ctx.fillRect(238, 196, 20, 12);
    ctx.fillStyle = PALETTE.burgundyMid;
    ctx.fillRect(238, 208, 20, 8);

    if (offer) {
      const person = sim.getPerson(offer.personId);
      const bob = Math.round(Math.sin(this.time * 3.5) * 1);
      const sprite = this.sprites.characters[person.kind as CharacterArchetype].front[0]!;
      const vx = Math.round(this.visitorX);
      ctx.fillStyle = PALETTE.shadowWarm;
      ctx.fillRect(vx + 2, 224, 20, 5);
      ctx.drawImage(sprite, vx, 190 + bob, 24, 36);

      // Small name plaque above visitor in world space
      const label = person.name.split(' ')[0]!.toUpperCase();
      ctx.fillStyle = PALETTE.ink;
      ctx.fillRect(vx - 10, 174 + bob, 44, 11);
      ctx.fillStyle = person.allied ? PALETTE.sageDark : PALETTE.walnutDark;
      ctx.fillRect(vx - 9, 175 + bob, 42, 9);
      drawPixelText(ctx, label, vx + 12, 177 + bob, {
        color: person.allied ? PALETTE.goldShine : PALETTE.parchment,
        align: 'center',
      });
    }

    // 7. Sunbeams & golden lantern glows
    this.drawSunbeam(ctx, 74, 62, 150, sim.day);
    ctx.fillStyle = PALETTE.lanternGlow;
    ctx.beginPath();
    ctx.arc(307, 62, 26, 0, Math.PI * 2);
    ctx.arc(92, 190, 24, 0, Math.PI * 2);
    ctx.fill();

    // 8. Floating decision feedback popups
    for (const pop of this.popups) {
      const alpha = Math.min(1, pop.life / (pop.maxLife * 0.45));
      ctx.save();
      ctx.globalAlpha = alpha;
      drawPixelText(ctx, pop.text, Math.round(pop.x), Math.round(pop.y), {
        color: pop.color,
        shadow: PALETTE.ink,
        scale: 1,
        align: 'center',
      });
      ctx.restore();
    }
  }

  private drawWindow(ctx: CanvasRenderingContext2D, x: number, y: number, day: number): void {
    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(x - 2, y - 2, 48, 42);
    ctx.fillStyle = PALETTE.walnutMid;
    ctx.fillRect(x, y, 44, 38);
    ctx.fillStyle = day >= 4 ? '#d9a47e' : PALETTE.skyDay;
    ctx.fillRect(x + 3, y + 3, 38, 22);
    ctx.fillStyle = day >= 4 ? '#f2c179' : PALETTE.skyHorizon;
    ctx.fillRect(x + 3, y + 25, 38, 9);
    ctx.fillStyle = PALETTE.sageDark;
    for (let i = 0; i < 6; i++) {
      const px = x + 4 + i * 6;
      const h = 4 + (i % 3) * 3;
      ctx.fillRect(px, y + 28 - h, 5, h + 6);
    }
    ctx.fillStyle = PALETTE.walnutMid;
    ctx.fillRect(x + 21, y + 3, 2, 32);
    ctx.fillRect(x + 3, y + 18, 38, 2);
    ctx.fillStyle = PALETTE.pineLight;
    ctx.fillRect(x - 2, y + 36, 48, 4);
  }

  private drawBookshelf(ctx: CanvasRenderingContext2D, x: number, y: number): void {
    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(x, y, 64, 52);
    ctx.fillStyle = PALETTE.walnutDark;
    ctx.fillRect(x + 2, y + 2, 60, 48);
    const colors = [PALETTE.burgundyMid, PALETTE.sageDark, PALETTE.denimMid, PALETTE.brassDark, PALETTE.walnutLight];
    for (let shelf = 0; shelf < 3; shelf++) {
      const sy = y + 4 + shelf * 15;
      ctx.fillStyle = PALETTE.shadowDeep;
      ctx.fillRect(x + 4, sy, 56, 11);
      for (let bx = 0; bx < 9; bx++) {
        const bh = 8 + ((bx + shelf) % 3);
        ctx.fillStyle = colors[(bx + shelf * 2) % colors.length]!;
        ctx.fillRect(x + 5 + bx * 6, sy + 11 - bh, 5, bh);
        ctx.fillStyle = PALETTE.goldShine;
        ctx.fillRect(x + 6 + bx * 6, sy + 12 - bh, 3, 1);
      }
      ctx.fillStyle = PALETTE.pineMid;
      ctx.fillRect(x + 2, sy + 11, 60, 2);
    }
  }

  private drawSunbeam(ctx: CanvasRenderingContext2D, x: number, y: number, height: number, day: number): void {
    ctx.fillStyle = day >= 4 ? 'rgba(255, 198, 118, 0.14)' : PALETTE.sunbeam;
    ctx.beginPath();
    ctx.moveTo(x + 3, y + 18);
    ctx.lineTo(x + 41, y + 18);
    ctx.lineTo(x + 96, y + height);
    ctx.lineTo(x + 34, y + height);
    ctx.closePath();
    ctx.fill();
  }
}
