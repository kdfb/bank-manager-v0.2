/** Virtual resolution: exact 16:9 multiple for crisp integer scaling across 720p/1080p/1440p/4K. */
export const VIRTUAL_WIDTH = 640;
export const VIRTUAL_HEIGHT = 360;
export const TILE_SIZE = 16;

/** Warm 1855 Silver Creek frontier pixel-art palette (inspired by Stardew Valley warmth & brass ledgers). */
export const PALETTE = {
  // Deep shadows & ink (never pure flat black)
  ink: '#241813',
  shadowDeep: '#1a110d',
  shadowWarm: 'rgba(36, 24, 19, 0.34)',

  // Wood tones (floorboards, counters, beams, wainscoting)
  walnutDark: '#3f281c',
  walnutMid: '#5b3a29',
  walnutLight: '#7a4e36',
  pineDark: '#8b5e3c',
  pineMid: '#ad784c',
  pineLight: '#c79563',
  pineSunlit: '#dfb27d',

  // Plaster & parchment
  plasterShadow: '#c7b59a',
  plasterMid: '#dfd0b5',
  plasterLight: '#efe3cb',
  parchment: '#f5ebd6',
  parchmentEdge: '#ccb488',

  // Brass & gold
  brassDark: '#7a581c',
  brassMid: '#b88a2e',
  brassLight: '#dfba59',
  goldShine: '#fae28a',

  // Vault iron & stone
  ironDark: '#2c3035',
  ironMid: '#464d54',
  ironLight: '#6c757d',
  ironHighlight: '#96a0a8',
  stoneDark: '#595149',
  stoneMid: '#7c7267',
  stoneLight: '#a69c8f',

  // Frontier textiles (rugs, vests, banners)
  burgundyDark: '#5c2024',
  burgundyMid: '#8a3236',
  burgundyLight: '#b34b4c',
  sageDark: '#2f4b39',
  sageMid: '#4a7056',
  sageLight: '#729c79',
  denimDark: '#2d3f57',
  denimMid: '#456082',
  denimLight: '#6c8eb3',

  // Warm daylight & hearth light
  skyDay: '#9ac6d4',
  skyHorizon: '#e9d8b5',
  emberDeep: '#b33d1e',
  emberMid: '#e8732c',
  emberBright: '#ffcb5c',
  sunbeam: 'rgba(255, 238, 178, 0.14)',
  lanternGlow: 'rgba(255, 198, 92, 0.22)',

  // Skin tones & hair
  skinWarm: '#f0c39a',
  skinTan: '#d1986e',
  skinDeep: '#8f5f40',
  hairDark: '#362319',
  hairAuburn: '#7c3f26',
  hairGrey: '#9e978e',
  hairBlond: '#d4a652',

  // UI semantic accents
  ok: '#4a8f5c',
  warn: '#d18a2e',
  danger: '#b83c35',
} as const;
