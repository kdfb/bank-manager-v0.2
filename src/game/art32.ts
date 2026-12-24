export type CharacterId = 'banker' | 'clara' | 'gus' | 'martha' | 'evie' | 'cole' | 'silas';
export type PortraitMood = 'neutral' | 'warm' | 'guarded' | 'excited';

interface CharacterDesign {
  skin: string;
  skinShade: string;
  cheek: string;
  hair: string;
  hairLight: string;
  coat: string;
  coatShade: string;
  shirt: string;
  accent: string;
  pants: string;
  boot: string;
  hatColor?: string;
  hatBand?: string;
  hatStyle: 'bowler' | 'stetson' | 'slouch' | 'bonnet' | 'tophat' | 'none';
  outfit: 'banker' | 'apron' | 'suspenders' | 'shawl' | 'blouse' | 'marshal' | 'suit';
  beard?: string;
  mustache?: string;
  bun?: boolean;
  glasses?: boolean;
}

const DESIGNS: Record<CharacterId, CharacterDesign> = {
  banker: {
    skin: '#f2c8a2',
    skinShade: '#d9a47c',
    cheek: '#e69882',
    hair: '#3e271c',
    hairLight: '#634130',
    coat: '#2e5942',
    coatShade: '#1d3a2a',
    shirt: '#f7efe0',
    accent: '#d8b04c',
    pants: '#3a2b24',
    boot: '#231813',
    hatColor: '#2f221c',
    hatBand: '#dfba59',
    hatStyle: 'bowler',
    outfit: 'banker',
  },
  clara: {
    skin: '#efbe98',
    skinShade: '#d29872',
    cheek: '#e48d83',
    hair: '#5c3322',
    hairLight: '#854d36',
    coat: '#7d3439',
    coatShade: '#542024',
    shirt: '#f5ebd6',
    accent: '#5c8468',
    pants: '#5d262b',
    boot: '#2b1b16',
    hatColor: '#f0e2c6',
    hatBand: '#4e785a',
    hatStyle: 'bonnet',
    outfit: 'apron',
    bun: true,
  },
  gus: {
    skin: '#d9a176',
    skinShade: '#b87f58',
    cheek: '#cf7d65',
    hair: '#a39c93',
    hairLight: '#c7c1b8',
    coat: '#8f472c',
    coatShade: '#612d1a',
    shirt: '#c79563',
    accent: '#d6a449',
    pants: '#35485f',
    boot: '#302018',
    hatColor: '#665b50',
    hatBand: '#3f281c',
    hatStyle: 'slouch',
    outfit: 'suspenders',
    beard: '#9c958c',
  },
  martha: {
    skin: '#c78c64',
    skinShade: '#a16b48',
    cheek: '#ba7359',
    hair: '#3b2820',
    hairLight: '#593d32',
    coat: '#496853',
    coatShade: '#2e4435',
    shirt: '#e8dcc4',
    accent: '#a9483b',
    pants: '#3e332c',
    boot: '#271b15',
    hatColor: '#b58d59',
    hatBand: '#7a2c30',
    hatStyle: 'slouch',
    outfit: 'shawl',
    bun: true,
  },
  evie: {
    skin: '#f4ccb0',
    skinShade: '#d9a888',
    cheek: '#e6978d',
    hair: '#7e3f25',
    hairLight: '#ad5e3c',
    coat: '#345270',
    coatShade: '#20364c',
    shirt: '#f7f0e2',
    accent: '#c99438',
    pants: '#2c3d4f',
    boot: '#241813',
    hatStyle: 'none',
    outfit: 'blouse',
    bun: true,
    glasses: true,
  },
  cole: {
    skin: '#d49d73',
    skinShade: '#b37a52',
    cheek: '#c4795d',
    hair: '#4a3328',
    hairLight: '#6e4d3c',
    coat: '#4b372c',
    coatShade: '#2e2019',
    shirt: '#6988a6',
    accent: '#f2c95c',
    pants: '#2f2926',
    boot: '#1e1612',
    hatColor: '#3d2c22',
    hatBand: '#b88a2e',
    hatStyle: 'stetson',
    outfit: 'marshal',
    mustache: '#473025',
  },
  silas: {
    skin: '#edd0b6',
    skinShade: '#cfa888',
    cheek: '#e09b88',
    hair: '#241d1a',
    hairLight: '#473a35',
    coat: '#34262f',
    coatShade: '#1d141a',
    shirt: '#fbf6ec',
    accent: '#b83c35',
    pants: '#262124',
    boot: '#161214',
    hatColor: '#251e22',
    hatBand: '#b83c35',
    hatStyle: 'tophat',
    outfit: 'suit',
    mustache: '#261e1a',
  },
};

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/**
 * Draws a rich 32-bit shaded frontier character centered on foot position (x, y).
 * Logical height ~48px on the 960×540 canvas (drawn at 1.0 logical -> 1.5x world scale).
 */
export function drawCharacter32(
  ctx: CanvasRenderingContext2D,
  id: CharacterId,
  x: number,
  y: number,
  opts: { facingBack?: boolean; walkPhase?: number; moving?: boolean; time?: number; scale?: number } = {},
): void {
  const d = DESIGNS[id] ?? DESIGNS.banker;
  const facingBack = Boolean(opts.facingBack);
  const moving = Boolean(opts.moving);
  const wp = moving ? opts.walkPhase ?? 0 : 0;
  const t = opts.time ?? 0;
  const sc = opts.scale ?? 1;

  const swing = moving ? Math.sin(wp) * 3.2 : 0;
  const bob = moving ? Math.abs(Math.sin(wp)) * 2.2 : Math.sin(t * 2.2 + x * 0.05) * 0.6;
  const blinking = !facingBack && Math.sin(t * 1.15 + id.charCodeAt(0) * 1.7) > 0.982;

  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(sc, sc);

  // Soft translucent ground contact shadow
  ctx.fillStyle = 'rgba(28, 18, 12, 0.34)';
  ctx.beginPath();
  ctx.ellipse(0, 1, 10.5, 4.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Legs & shaded rounded boots
  const drawLeg = (lx: number, lift: number): void => {
    const topY = -12 + lift * 0.35;
    ctx.fillStyle = d.pants;
    roundRect(ctx, lx - 3, topY, 6, 9.5, 2.2);
    ctx.fill();
    ctx.fillStyle = d.boot;
    roundRect(ctx, lx - 3.3, topY + 7.5, 6.6, 4.2, 1.8);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,235,210,0.18)';
    ctx.fillRect(lx - 2, topY + 8.3, 2.4, 1.2);
  };

  const isDress = d.outfit === 'apron' || d.outfit === 'blouse' || d.outfit === 'shawl';
  if (!isDress) {
    drawLeg(-3.6, -swing * 0.55);
    drawLeg(3.6, swing * 0.55);
  } else {
    drawLeg(-3, -swing * 0.3);
    drawLeg(3, swing * 0.3);
  }

  // Torso / Coat / Skirt
  ctx.save();
  ctx.translate(0, -bob);

  // Subtle dark outline halo
  ctx.strokeStyle = '#1e140f';
  ctx.lineWidth = 1.6;

  if (isDress) {
    const dressGrad = ctx.createLinearGradient(-10, -24, 10, -4);
    dressGrad.addColorStop(0, d.coat);
    dressGrad.addColorStop(1, d.coatShade);
    ctx.fillStyle = dressGrad;
    ctx.beginPath();
    ctx.moveTo(-7.5, -24);
    ctx.lineTo(7.5, -24);
    ctx.lineTo(10.5, -4);
    ctx.lineTo(-10.5, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (d.outfit === 'apron' && !facingBack) {
      ctx.fillStyle = d.shirt;
      roundRect(ctx, -5.5, -20, 11, 15.5, 2);
      ctx.fill();
      ctx.fillStyle = d.accent;
      ctx.fillRect(-6, -18, 12, 2);
    } else if (d.outfit === 'shawl') {
      ctx.fillStyle = d.accent;
      ctx.beginPath();
      ctx.moveTo(-9, -24);
      ctx.lineTo(9, -24);
      ctx.lineTo(7, -15);
      ctx.lineTo(0, -12.5);
      ctx.lineTo(-7, -15);
      ctx.closePath();
      ctx.fill();
    } else if (!facingBack) {
      // Crisp collared blouse & brooch
      ctx.fillStyle = d.shirt;
      ctx.beginPath();
      ctx.moveTo(-3.5, -24);
      ctx.lineTo(3.5, -24);
      ctx.lineTo(0, -16.5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = d.accent;
      ctx.beginPath();
      ctx.arc(0, -19.5, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    const coatGrad = ctx.createLinearGradient(-9, -25, 9, -9);
    coatGrad.addColorStop(0, d.coat);
    coatGrad.addColorStop(1, d.coatShade);
    ctx.fillStyle = coatGrad;
    roundRect(ctx, -8.5, -25, 17, 16.5, 4);
    ctx.fill();
    ctx.stroke();

    if (!facingBack) {
      // Shirt front & lapel
      ctx.fillStyle = d.shirt;
      roundRect(ctx, -3.5, -24.5, 7, 12.5, 1.5);
      ctx.fill();

      if (d.outfit === 'suspenders') {
        ctx.fillStyle = d.accent;
        ctx.fillRect(-5.2, -24.5, 2.1, 14);
        ctx.fillRect(3.1, -24.5, 2.1, 14);
      } else if (d.outfit === 'suit') {
        // Crimson silk cravat + pocket watch chain
        ctx.fillStyle = d.accent;
        ctx.beginPath();
        ctx.moveTo(-2.5, -24);
        ctx.lineTo(2.5, -24);
        ctx.lineTo(1.2, -16);
        ctx.lineTo(-1.2, -16);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#dfba59';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(3.5, -14.5, 3, 0.2, Math.PI - 0.2);
        ctx.stroke();
      } else if (d.outfit === 'banker') {
        // Gold pocket chain & vest buttons
        ctx.fillStyle = d.accent;
        ctx.beginPath();
        ctx.arc(0, -21.5, 1, 0, Math.PI * 2);
        ctx.arc(0, -18, 1, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(-2.5, -23.8, 5, 1.8);
      } else if (d.outfit === 'marshal') {
        // Bright brass sheriff star
        ctx.fillStyle = d.accent;
        ctx.beginPath();
        ctx.arc(4.2, -19.5, 2.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff5b8';
        ctx.fillRect(3.5, -20.2, 1.4, 1.4);
      }

      // Leather belt & brass buckle
      ctx.fillStyle = '#2d1e17';
      ctx.fillRect(-8, -12, 16, 2.4);
      ctx.fillStyle = '#dfba59';
      ctx.fillRect(-2.2, -12.3, 4.4, 3);
    }
  }

  // Arms swinging softly
  const drawArm = (ax: number, amt: number): void => {
    ctx.fillStyle = d.coatShade;
    roundRect(ctx, ax - 2.4, -23.5 + amt * 0.35, 4.8, 11.5, 2.2);
    ctx.fill();
    ctx.fillStyle = d.skin;
    ctx.beginPath();
    ctx.arc(ax, -11.8 + amt * 0.35, 2.2, 0, Math.PI * 2);
    ctx.fill();
  };
  drawArm(-9.6, swing * 0.6);
  drawArm(9.6, -swing * 0.6);

  // Head with multi-tone warm shading
  const headY = -32.5;
  if (d.bun && facingBack) {
    ctx.fillStyle = d.hair;
    ctx.beginPath();
    ctx.arc(0, headY - 2.5, 5.2, 0, Math.PI * 2);
    ctx.fill();
  }

  const headGrad = ctx.createRadialGradient(-2, headY - 2.5, 1.5, 0, headY, 9.5);
  headGrad.addColorStop(0, d.skin);
  headGrad.addColorStop(1, d.skinShade);
  ctx.fillStyle = facingBack ? d.hair : headGrad;
  ctx.strokeStyle = '#1e140f';
  ctx.lineWidth = 1.5;
  roundRect(ctx, -7.8, headY - 7.8, 15.6, 15.2, 6.2);
  ctx.fill();
  ctx.stroke();

  // Hair cap / fringe
  if (!facingBack) {
    ctx.fillStyle = d.hair;
    ctx.beginPath();
    ctx.arc(0, headY - 2.8, 7.9, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = d.hairLight;
    ctx.fillRect(-5, headY - 6.6, 7.5, 1.8);

    // Expressive eyes + blink
    ctx.fillStyle = '#241813';
    if (blinking) {
      ctx.fillRect(-4.6, headY + 0.5, 3, 1.1);
      ctx.fillRect(1.6, headY + 0.5, 3, 1.1);
    } else {
      ctx.beginPath();
      ctx.arc(-3.1, headY + 0.2, 1.35, 0, Math.PI * 2);
      ctx.arc(3.1, headY + 0.2, 1.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff9ee';
      ctx.fillRect(-3.6, headY - 0.6, 0.9, 0.9);
      ctx.fillRect(2.6, headY - 0.6, 0.9, 0.9);
    }

    // Rosy cheeks
    ctx.globalAlpha = 0.28;
    ctx.fillStyle = d.cheek;
    ctx.beginPath();
    ctx.ellipse(-4.9, headY + 2.6, 2, 1.1, 0, 0, Math.PI * 2);
    ctx.ellipse(4.9, headY + 2.6, 2, 1.1, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Glasses for Evie
    if (d.glasses) {
      ctx.strokeStyle = '#c7a455';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.arc(-3.1, headY + 0.2, 2.5, 0, Math.PI * 2);
      ctx.arc(3.1, headY + 0.2, 2.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-0.7, headY + 0.1);
      ctx.lineTo(0.7, headY + 0.1);
      ctx.stroke();
    }

    // Beard / mustache / smile
    if (d.beard) {
      ctx.fillStyle = d.beard;
      ctx.beginPath();
      ctx.moveTo(-6.4, headY + 2.2);
      ctx.quadraticCurveTo(0, headY + 12.2, 6.4, headY + 2.2);
      ctx.lineTo(4.2, headY + 3.2);
      ctx.lineTo(-4.2, headY + 3.2);
      ctx.closePath();
      ctx.fill();
    } else if (d.mustache) {
      ctx.fillStyle = d.mustache;
      roundRect(ctx, -4.4, headY + 2.4, 8.8, 2.4, 1.1);
      ctx.fill();
    } else {
      ctx.strokeStyle = '#5c3428';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(0, headY + 2.8, 2.2, 0.2, Math.PI - 0.2);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = d.hairLight;
    ctx.fillRect(-4.5, headY - 5, 7, 2);
  }

  // Hats (multi-layered 32-bit shading)
  const hatTop = headY - 6.5;
  ctx.strokeStyle = '#1e140f';
  ctx.lineWidth = 1.4;
  if (d.hatStyle === 'bowler' && d.hatColor) {
    ctx.fillStyle = d.hatColor;
    roundRect(ctx, -10.5, hatTop - 1.5, 21, 3.2, 1.6);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, hatTop - 1.2, 7.2, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = d.hatBand ?? '#dfba59';
    ctx.fillRect(-7, hatTop - 3, 14, 1.8);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.ellipse(-2.5, hatTop - 5.5, 2.6, 1.2, -0.35, 0, Math.PI * 2);
    ctx.fill();
  } else if (d.hatStyle === 'tophat' && d.hatColor) {
    ctx.fillStyle = d.hatColor;
    roundRect(ctx, -11.5, hatTop - 1.5, 23, 3.1, 1.4);
    ctx.fill();
    ctx.stroke();
    roundRect(ctx, -7, hatTop - 13.5, 14, 12.6, 1.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = d.hatBand ?? '#b83c35';
    ctx.fillRect(-6.8, hatTop - 4.2, 13.6, 2.5);
    ctx.fillStyle = 'rgba(255,245,235,0.22)';
    ctx.fillRect(-4.5, hatTop - 12, 2.2, 7);
  } else if ((d.hatStyle === 'stetson' || d.hatStyle === 'slouch') && d.hatColor) {
    ctx.fillStyle = d.hatColor;
    ctx.beginPath();
    ctx.ellipse(0, hatTop, 13, 3.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    roundRect(ctx, -7.2, hatTop - 8, 14.4, 8, 3.2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = d.hatBand ?? '#b88a2e';
    ctx.fillRect(-7, hatTop - 2.4, 14, 2);
    ctx.fillStyle = 'rgba(255,240,210,0.18)';
    ctx.fillRect(-4.5, hatTop - 6.8, 5, 1.6);
  } else if (d.hatStyle === 'bonnet' && d.hatColor) {
    ctx.fillStyle = d.hatColor;
    ctx.beginPath();
    ctx.arc(0, headY - 4.2, 8.8, Math.PI * 1.02, Math.PI * 1.98);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = d.hatBand ?? '#4e785a';
    ctx.fillRect(-7.8, headY - 5.4, 15.6, 1.9);
  }

  ctx.restore(); // bob
  ctx.restore();
}

/**
 * Renders a lush 32-bit painted bust portrait onto a 96×144 (or any 2:3) canvas
 * for the Silver Creek conversation pane & formal loan desk sheet.
 */
export function paintPortrait32(canvas: HTMLCanvasElement, id: CharacterId, mood: PortraitMood = 'neutral'): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  const d = DESIGNS[id] ?? DESIGNS.banker;

  ctx.clearRect(0, 0, w, h);

  // Warm painted studio vignette background
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.34, w * 0.08, w * 0.5, h * 0.5, h * 0.72);
  if (mood === 'warm') {
    bg.addColorStop(0, '#f5e4bc');
    bg.addColorStop(1, '#a98558');
  } else if (mood === 'guarded') {
    bg.addColorStop(0, '#dfd4c4');
    bg.addColorStop(1, '#7c6b5c');
  } else if (mood === 'excited') {
    bg.addColorStop(0, '#f8e6aa');
    bg.addColorStop(1, '#b5843e');
  } else {
    bg.addColorStop(0, '#efe0bf');
    bg.addColorStop(1, '#9d7c56');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Soft sunlit diagonal halo
  ctx.fillStyle = 'rgba(255, 248, 224, 0.22)';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(w * 0.58, 0);
  ctx.lineTo(w * 0.28, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  ctx.save();
  ctx.translate(w * 0.5, h * 0.94);
  const scale = w / 36;
  ctx.scale(scale, scale);

  // Shoulders & coat
  const coatGrad = ctx.createLinearGradient(-16, -24, 16, 4);
  coatGrad.addColorStop(0, d.coat);
  coatGrad.addColorStop(1, d.coatShade);
  ctx.fillStyle = coatGrad;
  ctx.strokeStyle = '#1e140f';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-19, 4);
  ctx.quadraticCurveTo(-17, -18, -6, -19.5);
  ctx.lineTo(6, -19.5);
  ctx.quadraticCurveTo(17, -18, 19, 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Collar / Shirt / Vest details
  ctx.fillStyle = d.shirt;
  ctx.beginPath();
  ctx.moveTo(-5.5, -19.5);
  ctx.lineTo(5.5, -19.5);
  ctx.lineTo(3.2, 2);
  ctx.lineTo(-3.2, 2);
  ctx.closePath();
  ctx.fill();

  if (d.outfit === 'suit') {
    ctx.fillStyle = d.accent;
    ctx.beginPath();
    ctx.moveTo(-3.5, -18.5);
    ctx.lineTo(3.5, -18.5);
    ctx.lineTo(2, -4);
    ctx.lineTo(0, -1);
    ctx.lineTo(-2, -4);
    ctx.closePath();
    ctx.fill();
  } else if (d.outfit === 'shawl') {
    ctx.fillStyle = d.accent;
    ctx.beginPath();
    ctx.moveTo(-15, -11);
    ctx.quadraticCurveTo(0, -2, 15, -11);
    ctx.lineTo(13, -16);
    ctx.quadraticCurveTo(0, -9, -13, -16);
    ctx.closePath();
    ctx.fill();
  } else if (d.outfit === 'suspenders') {
    ctx.fillStyle = d.accent;
    ctx.fillRect(-8, -19.5, 3, 21);
    ctx.fillRect(5, -19.5, 3, 21);
  } else if (d.outfit === 'marshal') {
    ctx.fillStyle = d.accent;
    ctx.beginPath();
    ctx.arc(8.5, -10.5, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff5c2';
    ctx.fillRect(7.4, -11.6, 1.8, 1.8);
  } else if (d.outfit === 'blouse' || d.outfit === 'apron') {
    ctx.fillStyle = d.accent;
    ctx.beginPath();
    ctx.arc(0, -15, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Neck
  ctx.fillStyle = d.skinShade;
  ctx.fillRect(-4, -24, 8, 6.5);

  // Head
  const headY = -30.5;
  const hGrad = ctx.createRadialGradient(-3, headY - 3, 2, 0, headY, 12);
  hGrad.addColorStop(0, d.skin);
  hGrad.addColorStop(1, d.skinShade);
  ctx.fillStyle = hGrad;
  ctx.strokeStyle = '#1e140f';
  ctx.lineWidth = 1.2;
  roundRect(ctx, -9.8, headY - 9.8, 19.6, 19.4, 8);
  ctx.fill();
  ctx.stroke();

  // Ears
  ctx.fillStyle = d.skinShade;
  ctx.beginPath();
  ctx.arc(-9.8, headY + 0.5, 2.1, 0, Math.PI * 2);
  ctx.arc(9.8, headY + 0.5, 2.1, 0, Math.PI * 2);
  ctx.fill();

  // Hair fringe
  ctx.fillStyle = d.hair;
  ctx.beginPath();
  ctx.arc(0, headY - 3.6, 10, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = d.hairLight;
  ctx.fillRect(-6, headY - 8.2, 8.5, 2.2);

  // Eyes & eyebrows reflecting mood
  ctx.strokeStyle = d.hair;
  ctx.lineWidth = 1.3;
  const browTilt = mood === 'guarded' ? 1.2 : mood === 'warm' || mood === 'excited' ? -0.9 : 0;
  ctx.beginPath();
  ctx.moveTo(-6, headY - 2.6 + browTilt * 0.6);
  ctx.lineTo(-1.8, headY - 2.8 - browTilt * 0.4);
  ctx.moveTo(1.8, headY - 2.8 - browTilt * 0.4);
  ctx.lineTo(6, headY - 2.6 + browTilt * 0.6);
  ctx.stroke();

  ctx.fillStyle = '#241813';
  ctx.beginPath();
  ctx.arc(-3.8, headY + 0.2, 1.55, 0, Math.PI * 2);
  ctx.arc(3.8, headY + 0.2, 1.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff9ee';
  ctx.fillRect(-4.4, headY - 0.8, 1.1, 1.1);
  ctx.fillRect(3.2, headY - 0.8, 1.1, 1.1);

  // Cheeks
  ctx.globalAlpha = mood === 'warm' || mood === 'excited' ? 0.36 : 0.22;
  ctx.fillStyle = d.cheek;
  ctx.beginPath();
  ctx.ellipse(-6.2, headY + 3.4, 2.4, 1.4, 0, 0, Math.PI * 2);
  ctx.ellipse(6.2, headY + 3.4, 2.4, 1.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Nose shading
  ctx.strokeStyle = d.skinShade;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, headY - 0.2);
  ctx.lineTo(-0.8, headY + 2.8);
  ctx.lineTo(0.8, headY + 2.9);
  ctx.stroke();

  // Glasses
  if (d.glasses) {
    ctx.strokeStyle = '#d4af55';
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.arc(-3.8, headY + 0.2, 3.0, 0, Math.PI * 2);
    ctx.arc(3.8, headY + 0.2, 3.0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-0.8, headY + 0.1);
    ctx.lineTo(0.8, headY + 0.1);
    ctx.stroke();
  }

  // Beard / mustache / mouth
  if (d.beard) {
    ctx.fillStyle = d.beard;
    ctx.beginPath();
    ctx.moveTo(-8.2, headY + 3);
    ctx.quadraticCurveTo(0, headY + 15.5, 8.2, headY + 3);
    ctx.lineTo(5.2, headY + 4.2);
    ctx.lineTo(-5.2, headY + 4.2);
    ctx.closePath();
    ctx.fill();
  } else if (d.mustache) {
    ctx.fillStyle = d.mustache;
    roundRect(ctx, -5.6, headY + 3.5, 11.2, 3, 1.3);
    ctx.fill();
  } else {
    ctx.strokeStyle = '#62362a';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    if (mood === 'warm' || mood === 'excited') {
      ctx.arc(0, headY + 3.8, 3.3, 0.15, Math.PI - 0.15);
    } else if (mood === 'guarded') {
      ctx.moveTo(-2.6, headY + 5.6);
      ctx.lineTo(2.6, headY + 5.2);
    } else {
      ctx.arc(0, headY + 4.1, 2.4, 0.25, Math.PI - 0.25);
    }
    ctx.stroke();
  }

  // Bust hat
  const hatTop = headY - 8.4;
  ctx.strokeStyle = '#1e140f';
  ctx.lineWidth = 1.2;
  if (d.hatStyle === 'bowler' && d.hatColor) {
    ctx.fillStyle = d.hatColor;
    roundRect(ctx, -13, hatTop - 1.5, 26, 3.8, 1.8);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, hatTop - 1.2, 8.8, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = d.hatBand ?? '#dfba59';
    ctx.fillRect(-8.5, hatTop - 3.6, 17, 2.2);
  } else if (d.hatStyle === 'tophat' && d.hatColor) {
    ctx.fillStyle = d.hatColor;
    roundRect(ctx, -14.2, hatTop - 1.5, 28.4, 3.6, 1.5);
    ctx.fill();
    ctx.stroke();
    roundRect(ctx, -8.8, hatTop - 15.5, 17.6, 14.5, 1.8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = d.hatBand ?? '#b83c35';
    ctx.fillRect(-8.6, hatTop - 4.8, 17.2, 3);
  } else if ((d.hatStyle === 'stetson' || d.hatStyle === 'slouch') && d.hatColor) {
    ctx.fillStyle = d.hatColor;
    ctx.beginPath();
    ctx.ellipse(0, hatTop, 16, 4.1, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    roundRect(ctx, -9, hatTop - 9.8, 18, 9.6, 3.8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = d.hatBand ?? '#b88a2e';
    ctx.fillRect(-8.8, hatTop - 2.9, 17.6, 2.5);
  } else if (d.hatStyle === 'bonnet' && d.hatColor) {
    ctx.fillStyle = d.hatColor;
    ctx.beginPath();
    ctx.arc(0, headY - 5.4, 11.4, Math.PI * 1.02, Math.PI * 1.98);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = d.hatBand ?? '#4e785a';
    ctx.fillRect(-10.2, headY - 6.8, 20.4, 2.3);
  }

  ctx.restore();
}
