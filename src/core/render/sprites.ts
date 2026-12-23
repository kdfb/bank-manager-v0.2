import { PALETTE } from '../theme/palette.ts';

export type CharacterArchetype = 'banker' | 'prospector' | 'rancher' | 'lady' | 'sheriff';

export interface CharacterLook {
  skin: string;
  hair: string;
  shirt: string;
  vest: string;
  pants: string;
  hat?: string;
  hatBand?: string;
  hatStyle?: 'bowler' | 'wide' | 'none' | 'bonnet' | 'sheriff';
  beard?: string;
  badge?: boolean;
}

const LOOKS: Record<CharacterArchetype, CharacterLook> = {
  banker: {
    skin: PALETTE.skinWarm,
    hair: PALETTE.hairDark,
    shirt: PALETTE.parchment,
    vest: PALETTE.sageDark,
    pants: PALETTE.walnutDark,
    hat: PALETTE.walnutDark,
    hatBand: PALETTE.brassLight,
    hatStyle: 'bowler',
  },
  prospector: {
    skin: PALETTE.skinTan,
    hair: PALETTE.hairGrey,
    shirt: PALETTE.burgundyMid,
    vest: PALETTE.pineDark,
    pants: PALETTE.denimDark,
    hat: PALETTE.stoneMid,
    hatBand: PALETTE.walnutDark,
    hatStyle: 'wide',
    beard: PALETTE.hairGrey,
  },
  rancher: {
    skin: PALETTE.skinWarm,
    hair: PALETTE.hairBlond,
    shirt: PALETTE.plasterMid,
    vest: PALETTE.denimMid,
    pants: PALETTE.denimDark,
    hat: PALETTE.pineLight,
    hatBand: PALETTE.burgundyDark,
    hatStyle: 'wide',
  },
  lady: {
    skin: PALETTE.skinDeep,
    hair: PALETTE.hairDark,
    shirt: PALETTE.burgundyLight,
    vest: PALETTE.burgundyDark,
    pants: PALETTE.burgundyDark,
    hat: PALETTE.parchment,
    hatBand: PALETTE.sageMid,
    hatStyle: 'bonnet',
  },
  sheriff: {
    skin: PALETTE.skinTan,
    hair: PALETTE.hairAuburn,
    shirt: PALETTE.denimLight,
    vest: PALETTE.walnutMid,
    pants: PALETTE.walnutDark,
    hat: PALETTE.walnutDark,
    hatBand: PALETTE.brassMid,
    hatStyle: 'sheriff',
    badge: true,
  },
};

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return [c, ctx];
}

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

/**
 * Generates a crisp 16×24 Stardew-style 3/4 top-down character frame.
 */
function buildCharacterFrame(look: CharacterLook, step: number, facingBack: boolean): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(16, 24);
  const bob = step === 1 ? -1 : 0;

  // Boots / legs
  const leftLegY = step === 1 ? 18 : 19;
  const rightLegY = step === 2 ? 18 : 19;
  px(ctx, 4, leftLegY, 3, 4, PALETTE.ink);
  px(ctx, 5, leftLegY, 2, 2, look.pants);
  px(ctx, 5, leftLegY + 2, 2, 1, PALETTE.walnutDark);

  px(ctx, 9, rightLegY, 3, 4, PALETTE.ink);
  px(ctx, 9, rightLegY, 2, 2, look.pants);
  px(ctx, 9, rightLegY + 2, 2, 1, PALETTE.walnutDark);

  // Torso outline & clothes
  px(ctx, 3, 12 + bob, 10, 8, PALETTE.ink);
  px(ctx, 4, 13 + bob, 8, 6, look.shirt);
  // Vest or skirt
  if (look.hatStyle === 'bonnet') {
    px(ctx, 3, 15 + bob, 10, 5, PALETTE.ink);
    px(ctx, 4, 15 + bob, 8, 4, look.vest);
    px(ctx, 5, 16 + bob, 6, 3, look.shirt);
    px(ctx, 4, 14 + bob, 8, 1, PALETTE.parchment);
  } else {
    px(ctx, 4, 13 + bob, 2, 5, look.vest);
    px(ctx, 10, 13 + bob, 2, 5, look.vest);
    px(ctx, 6, 17 + bob, 4, 1, PALETTE.walnutDark); // belt
    px(ctx, 7, 17 + bob, 2, 1, PALETTE.brassLight); // buckle
    if (!facingBack && look.badge) {
      px(ctx, 10, 14 + bob, 2, 2, PALETTE.goldShine);
    }
    if (!facingBack) {
      px(ctx, 7, 13 + bob, 2, 1, PALETTE.burgundyDark); // tie / cravat
    }
  }

  // Arms
  px(ctx, 2, 13 + bob, 2, 4, PALETTE.ink);
  px(ctx, 3, 13 + bob, 1, 3, look.shirt);
  px(ctx, 3, 16 + bob, 1, 1, look.skin);
  px(ctx, 12, 13 + bob, 2, 4, PALETTE.ink);
  px(ctx, 12, 13 + bob, 1, 3, look.shirt);
  px(ctx, 12, 16 + bob, 1, 1, look.skin);

  // Head
  px(ctx, 3, 5 + bob, 10, 8, PALETTE.ink);
  px(ctx, 4, 6 + bob, 8, 6, facingBack ? look.hair : look.skin);

  if (!facingBack) {
    // Hair fringe & sideburns
    px(ctx, 4, 6 + bob, 8, 2, look.hair);
    px(ctx, 4, 8 + bob, 1, 2, look.hair);
    px(ctx, 11, 8 + bob, 1, 2, look.hair);
    // Eyes
    px(ctx, 5, 9 + bob, 1, 2, PALETTE.ink);
    px(ctx, 10, 9 + bob, 1, 2, PALETTE.ink);
    // Blush / warm cheeks
    px(ctx, 4, 10 + bob, 1, 1, 'rgba(180, 90, 75, 0.45)');
    px(ctx, 11, 10 + bob, 1, 1, 'rgba(180, 90, 75, 0.45)');
    // Beard for prospector
    if (look.beard) {
      px(ctx, 4, 11 + bob, 8, 2, look.beard);
      px(ctx, 5, 13 + bob, 6, 1, look.beard);
    }
  } else {
    px(ctx, 4, 6 + bob, 8, 5, look.hair);
  }

  // Hat
  if (look.hat && look.hatStyle === 'bowler') {
    px(ctx, 3, 5 + bob, 10, 2, PALETTE.ink);
    px(ctx, 4, 2 + bob, 8, 4, PALETTE.ink);
    px(ctx, 5, 3 + bob, 6, 2, look.hat);
    px(ctx, 4, 5 + bob, 8, 1, look.hat);
    px(ctx, 5, 4 + bob, 6, 1, look.hatBand ?? PALETTE.brassLight);
  } else if (look.hat && (look.hatStyle === 'wide' || look.hatStyle === 'sheriff')) {
    px(ctx, 1, 5 + bob, 14, 2, PALETTE.ink);
    px(ctx, 2, 5 + bob, 12, 1, look.hat);
    px(ctx, 4, 2 + bob, 8, 4, PALETTE.ink);
    px(ctx, 5, 3 + bob, 6, 2, look.hat);
    px(ctx, 5, 4 + bob, 6, 1, look.hatBand ?? PALETTE.walnutDark);
    if (look.hatStyle === 'sheriff' && !facingBack) {
      px(ctx, 7, 3 + bob, 2, 1, PALETTE.goldShine);
    }
  } else if (look.hat && look.hatStyle === 'bonnet') {
    px(ctx, 3, 3 + bob, 10, 4, PALETTE.ink);
    px(ctx, 4, 4 + bob, 8, 2, look.hat);
    px(ctx, 4, 6 + bob, 8, 1, look.hatBand ?? PALETTE.sageMid);
  }

  return c;
}

export interface SpriteBank {
  characters: Record<CharacterArchetype, { front: HTMLCanvasElement[]; back: HTMLCanvasElement[] }>;
  pottedFern: HTMLCanvasElement;
  bench: HTMLCanvasElement;
  potbellyStove: HTMLCanvasElement[];
  vaultDoor: HTMLCanvasElement;
  bankerLamp: HTMLCanvasElement;
  charter: HTMLCanvasElement;
  lantern: HTMLCanvasElement;
  serviceBell: HTMLCanvasElement;
  ledgerBook: HTMLCanvasElement;
}

function buildPottedFern(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(16, 24);
  // Terracotta pot
  px(ctx, 4, 15, 8, 7, PALETTE.ink);
  px(ctx, 5, 16, 6, 5, PALETTE.burgundyMid);
  px(ctx, 5, 16, 2, 5, PALETTE.burgundyLight);
  px(ctx, 3, 14, 10, 2, PALETTE.ink);
  px(ctx, 4, 14, 8, 1, PALETTE.burgundyLight);
  px(ctx, 5, 14, 6, 1, PALETTE.walnutDark); // soil
  // Fern fronds
  px(ctx, 7, 7, 2, 7, PALETTE.sageDark);
  px(ctx, 4, 9, 4, 2, PALETTE.sageMid);
  px(ctx, 8, 8, 4, 2, PALETTE.sageMid);
  px(ctx, 2, 10, 3, 2, PALETTE.sageLight);
  px(ctx, 11, 10, 3, 2, PALETTE.sageLight);
  px(ctx, 5, 6, 6, 2, PALETTE.sageLight);
  px(ctx, 6, 4, 4, 2, PALETTE.sageMid);
  return c;
}

function buildBench(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(48, 20);
  // Shadow
  px(ctx, 2, 16, 44, 3, PALETTE.shadowWarm);
  // Legs
  px(ctx, 4, 13, 4, 5, PALETTE.ink);
  px(ctx, 5, 13, 2, 4, PALETTE.walnutDark);
  px(ctx, 40, 13, 4, 5, PALETTE.ink);
  px(ctx, 41, 13, 2, 4, PALETTE.walnutDark);
  // Backrest
  px(ctx, 2, 2, 44, 7, PALETTE.ink);
  px(ctx, 3, 3, 42, 5, PALETTE.walnutMid);
  px(ctx, 3, 3, 42, 1, PALETTE.pineMid);
  px(ctx, 15, 3, 2, 5, PALETTE.walnutDark);
  px(ctx, 31, 3, 2, 5, PALETTE.walnutDark);
  // Velvet cushion seat
  px(ctx, 1, 9, 46, 6, PALETTE.ink);
  px(ctx, 2, 10, 44, 4, PALETTE.burgundyMid);
  px(ctx, 2, 10, 44, 1, PALETTE.burgundyLight);
  px(ctx, 15, 11, 1, 1, PALETTE.brassLight);
  px(ctx, 32, 11, 1, 1, PALETTE.brassLight);
  return c;
}

function buildStove(frame: number): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(24, 36);
  // Flue pipe rising up
  px(ctx, 9, 0, 6, 15, PALETTE.ink);
  px(ctx, 10, 0, 4, 15, PALETTE.ironDark);
  px(ctx, 11, 0, 1, 15, PALETTE.ironLight);
  // Hearth brick base
  px(ctx, 2, 28, 20, 7, PALETTE.ink);
  px(ctx, 3, 29, 18, 5, PALETTE.stoneMid);
  px(ctx, 3, 29, 18, 1, PALETTE.stoneLight);
  // Stove iron legs
  px(ctx, 5, 25, 3, 5, PALETTE.ironDark);
  px(ctx, 16, 25, 3, 5, PALETTE.ironDark);
  // Rounded belly
  px(ctx, 4, 13, 16, 14, PALETTE.ink);
  px(ctx, 5, 14, 14, 12, PALETTE.ironDark);
  px(ctx, 6, 15, 3, 10, PALETTE.ironMid);
  px(ctx, 3, 17, 18, 2, PALETTE.ironMid); // brass/iron rim
  // Ember grate
  px(ctx, 8, 19, 8, 5, PALETTE.ink);
  px(ctx, 9, 20, 6, 3, PALETTE.emberDeep);
  px(ctx, 9 + (frame % 2), 21, 4, 2, PALETTE.emberMid);
  px(ctx, 10 + ((frame + 1) % 2), 21, 2, 1, PALETTE.emberBright);
  return c;
}

function buildVaultDoor(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(56, 56);
  // Heavy stone arch frame
  px(ctx, 0, 0, 56, 56, PALETTE.ink);
  px(ctx, 2, 2, 52, 52, PALETTE.stoneDark);
  for (let y = 4; y < 52; y += 8) {
    const offset = (y / 8) % 2 === 0 ? 0 : 6;
    for (let x = 3; x < 53; x += 12) {
      px(ctx, Math.max(3, x - offset), y, 10, 6, PALETTE.stoneMid);
      px(ctx, Math.max(3, x - offset), y, 10, 1, PALETTE.stoneLight);
    }
  }
  // Iron inner door
  px(ctx, 8, 6, 40, 48, PALETTE.ink);
  px(ctx, 10, 8, 36, 44, PALETTE.ironDark);
  px(ctx, 12, 10, 32, 40, PALETTE.ironMid);
  px(ctx, 12, 10, 32, 2, PALETTE.ironLight);
  px(ctx, 12, 10, 2, 40, PALETTE.ironLight);
  // Brass rivets
  for (let ry = 13; ry <= 47; ry += 8) {
    px(ctx, 13, ry, 2, 2, PALETTE.brassLight);
    px(ctx, 41, ry, 2, 2, PALETTE.brassLight);
  }
  // Hinges on left
  px(ctx, 7, 15, 5, 6, PALETTE.brassDark);
  px(ctx, 8, 16, 3, 4, PALETTE.brassMid);
  px(ctx, 7, 37, 5, 6, PALETTE.brassDark);
  px(ctx, 8, 38, 3, 4, PALETTE.brassMid);
  // Central brass spoked wheel
  px(ctx, 23, 24, 10, 10, PALETTE.ink);
  px(ctx, 24, 25, 8, 8, PALETTE.brassDark);
  px(ctx, 25, 26, 6, 6, PALETTE.brassMid);
  px(ctx, 27, 25, 2, 8, PALETTE.brassLight);
  px(ctx, 24, 28, 8, 2, PALETTE.brassLight);
  px(ctx, 27, 28, 2, 2, PALETTE.goldShine);
  // Gold plate label
  px(ctx, 20, 13, 16, 4, PALETTE.brassDark);
  px(ctx, 21, 14, 14, 2, PALETTE.brassLight);
  return c;
}

function buildBankerLamp(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(12, 14);
  px(ctx, 3, 11, 6, 2, PALETTE.brassDark);
  px(ctx, 4, 11, 4, 1, PALETTE.brassLight);
  px(ctx, 5, 6, 2, 5, PALETTE.brassMid);
  px(ctx, 1, 2, 10, 5, PALETTE.ink);
  px(ctx, 2, 3, 8, 3, PALETTE.sageMid);
  px(ctx, 3, 3, 6, 1, PALETTE.sageLight);
  px(ctx, 2, 6, 8, 1, PALETTE.emberBright);
  return c;
}

function buildCharter(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(24, 20);
  px(ctx, 0, 0, 24, 20, PALETTE.ink);
  px(ctx, 1, 1, 22, 18, PALETTE.walnutMid);
  px(ctx, 3, 3, 18, 14, PALETTE.parchment);
  px(ctx, 5, 5, 14, 1, PALETTE.walnutLight);
  px(ctx, 5, 7, 10, 1, PALETTE.stoneMid);
  px(ctx, 5, 9, 12, 1, PALETTE.stoneMid);
  px(ctx, 5, 11, 8, 1, PALETTE.stoneMid);
  // Red wax seal
  px(ctx, 16, 12, 3, 3, PALETTE.burgundyMid);
  px(ctx, 17, 13, 1, 1, PALETTE.brassLight);
  return c;
}

function buildLantern(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(10, 16);
  px(ctx, 4, 0, 2, 4, PALETTE.ironDark);
  px(ctx, 2, 4, 6, 2, PALETTE.brassDark);
  px(ctx, 2, 6, 6, 6, PALETTE.ink);
  px(ctx, 3, 7, 4, 4, PALETTE.emberBright);
  px(ctx, 4, 8, 2, 2, '#fff5cc');
  px(ctx, 2, 12, 6, 2, PALETTE.brassDark);
  return c;
}

function buildServiceBell(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(10, 9);
  px(ctx, 1, 6, 8, 2, PALETTE.ink);
  px(ctx, 2, 6, 6, 1, PALETTE.brassDark);
  px(ctx, 2, 3, 6, 3, PALETTE.ink);
  px(ctx, 3, 4, 4, 2, PALETTE.brassMid);
  px(ctx, 3, 3, 3, 1, PALETTE.goldShine);
  px(ctx, 4, 1, 2, 2, PALETTE.brassLight);
  return c;
}

function buildLedgerBook(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(14, 10);
  px(ctx, 0, 1, 14, 8, PALETTE.ink);
  px(ctx, 1, 2, 6, 6, PALETTE.parchment);
  px(ctx, 7, 2, 6, 6, PALETTE.parchmentEdge);
  px(ctx, 6, 1, 2, 8, PALETTE.burgundyDark);
  px(ctx, 2, 3, 4, 1, PALETTE.stoneMid);
  px(ctx, 2, 5, 3, 1, PALETTE.stoneMid);
  px(ctx, 8, 3, 4, 1, PALETTE.stoneDark);
  px(ctx, 8, 5, 4, 1, PALETTE.stoneDark);
  return c;
}

let cachedSprites: SpriteBank | null = null;

export function getSprites(): SpriteBank {
  if (cachedSprites) return cachedSprites;

  const archetypes: CharacterArchetype[] = ['banker', 'prospector', 'rancher', 'lady', 'sheriff'];
  const characters = {} as SpriteBank['characters'];
  for (const kind of archetypes) {
    const look = LOOKS[kind];
    characters[kind] = {
      front: [
        buildCharacterFrame(look, 0, false),
        buildCharacterFrame(look, 1, false),
        buildCharacterFrame(look, 2, false),
      ],
      back: [
        buildCharacterFrame(look, 0, true),
        buildCharacterFrame(look, 1, true),
        buildCharacterFrame(look, 2, true),
      ],
    };
  }

  cachedSprites = {
    characters,
    pottedFern: buildPottedFern(),
    bench: buildBench(),
    potbellyStove: [buildStove(0), buildStove(1), buildStove(2)],
    vaultDoor: buildVaultDoor(),
    bankerLamp: buildBankerLamp(),
    charter: buildCharter(),
    lantern: buildLantern(),
    serviceBell: buildServiceBell(),
    ledgerBook: buildLedgerBook(),
  };
  return cachedSprites;
}
