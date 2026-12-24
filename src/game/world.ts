import type { CharacterId, PortraitMood } from './art32.ts';

export type WorldZone = 'bank' | 'town';
export type RelationshipStage = 'stranger' | 'acquaintance' | 'client' | 'ally';
export type GamePhase = 'playing' | 'eveningSummary';

export interface FactField {
  known: boolean;
  label: string;
  hint: string;
}

export interface LoanOfferDef {
  id: string;
  title: string;
  amount: number;
  termDays: number;
  interest: number;
  purpose: string;
  collateral: string;
  collateralValue: number;
  outcomeType: 'solid' | 'tight' | 'risky';
  outcomeNoteRepay: string;
  outcomeNoteTrouble: string;
}

export interface RoutineStop {
  until: number; // 0..1 day progress (0 = 9:00 AM, 1 = 5:00 PM)
  zone: WorldZone;
  x: number;
  y: number;
  activity: string;
}

export interface ConversationChoice {
  id: string;
  label: string;
  kind: 'talk' | 'gossip' | 'invite' | 'project' | 'loan';
  disabled?: boolean;
}

export interface ResidentProfile {
  id: Exclude<CharacterId, 'banker'>;
  name: string;
  role: string;
  homeLabel: string;
  townX: number;
  townY: number;
  bankSpotX: number;
  bankSpotY: number;
  locationZone: WorldZone;
  activityLabel: string;
  facingBack: boolean;
  walkPhase: number;
  isMoving: boolean;
  introQuote: string;
  chatLines: string[];
  chatCursor: number;
  inviteReadyQuote: string;
  inviteTooSoonQuote: string;
  standing: string;
  income: FactField;
  assets: FactField;
  debts: FactField;
  secretNote: string;
  rapport: number; // 0..100
  stage: RelationshipStage;
  isClient: boolean;
  accountBalance: number;
  depositWeekly: number;
  met: boolean;
  chattedToday: boolean;
  visitingBank: boolean;
  visitReason: 'none' | 'deposit' | 'loan';
  loanReadyToVisit: boolean; // set when rapport high enough for them to come into branch
  loanVisited: boolean; // true once formally reviewed at the branch
  journal: string[];
  loanOffer: LoanOfferDef | null;
  loanDeclined: boolean;
  communityProject?: {
    title: string;
    cost: number;
    desc: string;
    funded: boolean;
  };
  mood: PortraitMood;
}

export interface ActiveLoan {
  id: number;
  residentId: string;
  residentName: string;
  title: string;
  principal: number;
  interest: number;
  secured: boolean;
  collateral: string;
  collateralValue: number;
  dueDay: number;
  outcomeType: 'solid' | 'tight' | 'risky';
  outcomeNoteRepay: string;
  outcomeNoteTrouble: string;
}

export interface DayRumor {
  day: number;
  headline: string;
  body: string;
}

export interface EveningLogEntry {
  heading: string;
  detail: string;
  cashDelta?: number;
}

export interface TownBuildingRect {
  id: string;
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
  doorX: number;
  doorY: number;
  roofColor: string;
  roofShade: string;
  wallColor: string;
  wallShade: string;
  trimColor: string;
}

// Logical world space is 640×360; renderer renders at 1.5× = 960×540 true 32-bit HD resolution!
export const WORLD_LOGICAL_W = 640;
export const WORLD_LOGICAL_H = 360;
export const RENDER_SCALE = 1.5;
export const HD_WIDTH = 960;
export const HD_HEIGHT = 540;

export const DAY_LENGTH_SEC = 140; // Calm ~2.3 min day (9:00 AM to 5:00 PM)
export const START_HOUR = 9;
export const END_HOUR = 17;
export const STARTING_CAPITAL = 650;

export const TOWN_BUILDINGS: readonly TownBuildingRect[] = [
  {
    id: 'bank',
    name: 'SILVER CREEK BANK',
    x: 256,
    y: 48,
    w: 128,
    h: 86,
    doorX: 320,
    doorY: 134,
    roofColor: '#543525',
    roofShade: '#362116',
    wallColor: '#e8d7b9',
    wallShade: '#cbb490',
    trimColor: '#d4af55',
  },
  {
    id: 'goods',
    name: 'BOONE DRY GOODS',
    x: 34,
    y: 62,
    w: 108,
    h: 72,
    doorX: 88,
    doorY: 134,
    roofColor: '#7c3a2d',
    roofShade: '#52221a',
    wallColor: '#cca67a',
    wallShade: '#a68259',
    trimColor: '#4e3324',
  },
  {
    id: 'assay',
    name: 'GORGE ASSAY',
    x: 152,
    y: 68,
    w: 92,
    h: 66,
    doorX: 198,
    doorY: 134,
    roofColor: '#5e564e',
    roofShade: '#3d3732',
    wallColor: '#b59674',
    wallShade: '#8c7053',
    trimColor: '#3f2c20',
  },
  {
    id: 'gazette',
    name: 'CREEK GAZETTE',
    x: 398,
    y: 66,
    w: 98,
    h: 68,
    doorX: 447,
    doorY: 134,
    roofColor: '#38516b',
    roofShade: '#233547',
    wallColor: '#ded0b6',
    wallShade: '#baa98c',
    trimColor: '#4d3a2c',
  },
  {
    id: 'sheriff',
    name: 'SHERIFF OFFICE',
    x: 506,
    y: 64,
    w: 96,
    h: 70,
    doorX: 554,
    doorY: 134,
    roofColor: '#4d443c',
    roofShade: '#302924',
    wallColor: '#bd976f',
    wallShade: '#967450',
    trimColor: '#d4af55',
  },
  {
    id: 'ranch',
    name: 'CALDWELL BARN',
    x: 48,
    y: 254,
    w: 112,
    h: 74,
    doorX: 104,
    doorY: 254,
    roofColor: '#822d30',
    roofShade: '#541a1d',
    wallColor: '#b37b4d',
    wallShade: '#875832',
    trimColor: '#f2e6cf',
  },
];

// Daily hour-by-hour town routines (0.0 = 9:00 AM, 0.25 = 11:00 AM, 0.5 = 1:00 PM, 0.75 = 3:00 PM, 1.0 = 5:00 PM)
export const ROUTINE_SCHEDULES: Record<Exclude<CharacterId, 'banker'>, readonly RoutineStop[]> = {
  clara: [
    { until: 0.22, zone: 'town', x: 88, y: 162, activity: 'Opening Dry Goods' },
    { until: 0.38, zone: 'town', x: 168, y: 174, activity: 'Checking freight crates' },
    { until: 0.56, zone: 'town', x: 432, y: 166, activity: 'Trading news with Evie' },
    { until: 0.76, zone: 'town', x: 96, y: 162, activity: 'Tending store counter' },
    { until: 1.0, zone: 'town', x: 120, y: 184, activity: 'Sweeping the boardwalk' },
  ],
  gus: [
    { until: 0.2, zone: 'town', x: 198, y: 162, activity: 'Checking assay scales' },
    { until: 0.4, zone: 'town', x: 118, y: 170, activity: 'Pricing blasting powder' },
    { until: 0.65, zone: 'town', x: 562, y: 248, activity: 'Panning Silver Creek' },
    { until: 0.85, zone: 'town', x: 526, y: 176, activity: 'Chatting near Sheriff Office' },
    { until: 1.0, zone: 'town', x: 204, y: 164, activity: 'Heading back to Assay' },
  ],
  martha: [
    { until: 0.24, zone: 'town', x: 126, y: 232, activity: 'Checking morning chores' },
    { until: 0.46, zone: 'town', x: 102, y: 176, activity: 'Dropping butter at Dry Goods' },
    { until: 0.66, zone: 'town', x: 356, y: 206, activity: 'Strolling Main Street' },
    { until: 0.86, zone: 'town', x: 492, y: 238, activity: 'Walking by the creek meadow' },
    { until: 1.0, zone: 'town', x: 122, y: 232, activity: 'Closing the barn gate' },
  ],
  evie: [
    { until: 0.28, zone: 'town', x: 446, y: 162, activity: 'Setting morning type' },
    { until: 0.48, zone: 'town', x: 280, y: 174, activity: 'Gathering Main Street news' },
    { until: 0.68, zone: 'town', x: 538, y: 168, activity: 'Checking Sheriff docket' },
    { until: 0.88, zone: 'town', x: 446, y: 162, activity: 'Editing tomorrow’s edition' },
    { until: 1.0, zone: 'town', x: 568, y: 222, activity: 'Evening walk by the creek' },
  ],
  cole: [
    { until: 0.25, zone: 'town', x: 552, y: 162, activity: 'Reading wanted bills' },
    { until: 0.5, zone: 'town', x: 300, y: 186, activity: 'Patrolling Main Street' },
    { until: 0.72, zone: 'town', x: 458, y: 176, activity: 'Checking in at Gazette' },
    { until: 0.88, zone: 'town', x: 212, y: 224, activity: 'Checking south barn road' },
    { until: 1.0, zone: 'town', x: 342, y: 164, activity: 'Watching the bank front' },
  ],
  silas: [
    { until: 0.2, zone: 'town', x: 492, y: 204, activity: 'Stepping off the stage road' },
    { until: 0.44, zone: 'town', x: 342, y: 166, activity: 'Waiting outside the Bank' },
    { until: 0.66, zone: 'town', x: 430, y: 196, activity: 'Talking up rail plots' },
    { until: 0.86, zone: 'town', x: 244, y: 216, activity: 'Walking the boardwalk' },
    { until: 1.0, zone: 'town', x: 518, y: 206, activity: 'Heading toward the inn' },
  ],
};

const DAILY_RUMORS: readonly DayRumor[] = [
  {
    day: 1,
    headline: 'First Ledger Open in Silver Creek',
    body: 'Townsfolk still keep coins tucked in floorboard tins. Walk Main Street, visit with neighbors, and earn their trust naturally.',
  },
  {
    day: 2,
    headline: 'Freight Wagons Late Over the Pass',
    body: 'Storekeepers are waiting on flour shipments; keep some cash liquid in the Vault just in case neighbors drop in needing short coin.',
  },
  {
    day: 3,
    headline: 'Thin Quartz Vein Reported at Red Gorge',
    body: 'Prospectors are loud about strikes, yet Sheriff Cole reminds lenders to check unpaid store tabs before handing out cash.',
  },
  {
    day: 4,
    headline: 'Rail Surveyors Seen Near Creek Bend',
    body: 'Silas Vance is talking up quick railroad stakes. Drop by the Gazette or Sheriff Office to hear what county books actually say.',
  },
  {
    day: 5,
    headline: 'Strong Autumn Cattle Prices',
    body: 'Buyers from Carson City are paying fair silver on the hoof. Homestead ranches with sturdy corrals look steady.',
  },
];

function createInitialResidents(): ResidentProfile[] {
  return [
    {
      id: 'clara',
      name: 'Clara Boone',
      role: 'Dry Goods & Mill Owner',
      homeLabel: 'Boone Dry Goods',
      townX: 88,
      townY: 162,
      bankSpotX: 256,
      bankSpotY: 196,
      locationZone: 'town',
      activityLabel: 'Opening Dry Goods',
      facingBack: false,
      walkPhase: 0,
      isMoving: false,
      introQuote: 'Morning, banker. Silver Creek has seen two fast-talking money men come and go. Let us see if you actually stick around.',
      chatLines: [
        'People buy flour, nails, and coffee whether gold shines or not. Slow and steady keeps the roof patched.',
        'Truth is, I keep a small wholesale note open in Carson City for spring flour — nothing I cannot meet by harvest.',
        'If freight wagons ever get rained out before the shed goes up, folks will feel it all down Main Street.',
      ],
      chatCursor: 0,
      inviteReadyQuote: 'You have shown up and listened like a real neighbor. I will bring the shop drawer down to your vault.',
      inviteTooSoonQuote: 'Let us get to know each other a bit first. A shopkeeper does not hand her till to a stranger on day one.',
      standing: 'Respected pillar · Pays suppliers promptly',
      income: { known: false, label: '$105–$130 / week (staples)', hint: 'Learn through conversation' },
      assets: { known: true, label: 'Timber shop, stock & freight wagon (~$620)', hint: '' },
      debts: { known: false, label: '$90 wholesale flour note (current)', hint: 'Ask Clara or Evie Hart' },
      secretNote: 'Clara keeps six months of roof repairs saved privately; rarely late on a bill.',
      rapport: 28,
      stage: 'stranger',
      isClient: false,
      accountBalance: 0,
      depositWeekly: 65,
      met: false,
      chattedToday: false,
      visitingBank: false,
      visitReason: 'none',
      loanReadyToVisit: false,
      loanVisited: false,
      journal: [],
      loanOffer: {
        id: 'clara-shed',
        title: 'Dry Goods Storage Shed',
        amount: 180,
        termDays: 2,
        interest: 32,
        purpose: 'Raise a covered pine shed so rain never ruins incoming grain sacks.',
        collateral: 'Freight wagon & mill stock',
        collateralValue: 180,
        outcomeType: 'solid',
        outcomeNoteRepay: 'Rain held off and winter grain sold briskly — Clara paid back in full with warm thanks.',
        outcomeNoteTrouble: 'Unexpected freight delay slowed settlement slightly.',
      },
      loanDeclined: false,
      communityProject: {
        title: 'Town Grain Awning',
        cost: 120,
        desc: 'Shared dry-goods awning helps every freight wagon unload smoothly across Main Street.',
        funded: false,
      },
      mood: 'neutral',
    },
    {
      id: 'gus',
      name: 'Gus Miller',
      role: 'Red Gorge Prospector',
      homeLabel: 'Gorge Assay',
      townX: 198,
      townY: 162,
      bankSpotX: 320,
      bankSpotY: 196,
      locationZone: 'town',
      activityLabel: 'Checking assay scales',
      facingBack: false,
      walkPhase: 0,
      isMoving: false,
      introQuote: 'Name is Gus! Folks say I talk loud, sure, but I know every gravel bar from here to Red Gorge.',
      chatLines: [
        'One week you pan a fistful of bright flake, next week your boots fill with freezing mud. Keeps a man humble.',
        'Got my eye on a granite shelf north of the bend — one clean charge of powder could set me up till winter.',
        'Old Clara keeps teasing me about my store tab, bless her heart. I always mean to clear it once the creek drops.',
      ],
      chatCursor: 0,
      inviteReadyQuote: 'All right, friend — beats stuffing gold dust beneath a hollow pine stump!',
      inviteTooSoonQuote: 'My dust stays tied to my belt till I know you will not freeze me out after a dry week.',
      standing: 'Liked dreamer · Uneven paydays',
      income: { known: false, label: 'Wild swings ($10–$160 / week)', hint: 'Chat with Gus at the creek or assay' },
      assets: { known: true, label: 'Creek claim lease, mule & ore cart (~$180)', hint: '' },
      debts: { known: false, label: '$140 unpaid tab at Boone Dry Goods', hint: 'Ask Sheriff Cole or Clara' },
      secretNote: 'Sheriff Cole notes Gus already owes Clara $140 for powder & beans from last month.',
      rapport: 22,
      stage: 'stranger',
      isClient: false,
      accountBalance: 0,
      depositWeekly: 35,
      met: false,
      chattedToday: false,
      visitingBank: false,
      visitReason: 'none',
      loanReadyToVisit: false,
      loanVisited: false,
      journal: [],
      loanOffer: {
        id: 'gus-powder',
        title: 'Red Gorge Blasting Kit',
        amount: 160,
        termDays: 2,
        interest: 42,
        purpose: 'Clear one stubborn granite shelf above the creek where quartz peeks out.',
        collateral: 'Mule & ore cart lien',
        collateralValue: 95,
        outcomeType: 'tight',
        outcomeNoteRepay: 'Gus hit a modest pocket of flake gold and repaid the bank ahead of Clara’s note.',
        outcomeNoteTrouble: 'The granite shelf ran barren. Gus could not cover cash interest — secured lien recovers part.',
      },
      loanDeclined: false,
      mood: 'excited',
    },
    {
      id: 'martha',
      name: 'Martha Caldwell',
      role: 'Homestead Rancher',
      homeLabel: 'Caldwell Barn',
      townX: 126,
      townY: 232,
      bankSpotX: 384,
      bankSpotY: 196,
      locationZone: 'town',
      activityLabel: 'Checking morning chores',
      facingBack: false,
      walkPhase: 0,
      isMoving: false,
      introQuote: 'Do not mistake quiet for idle. If you walked down from Main Street to shake hands, I am listening.',
      chatLines: [
        'Eighteen head of cattle keep a woman busy before sunrise. Fence holds, herd holds — simple rule.',
        'Land is paid free and clear since my father staked the meadow. I do not owe a merchant in the valley.',
        'Carson buyers come every autumn. Good split-rail pasture means I can double my herd next spring.',
      ],
      chatCursor: 0,
      inviteReadyQuote: 'Fair dealing earns loyalty. I will bring my ranch receipts to Silver Creek Bank.',
      inviteTooSoonQuote: 'Keep tending town steady. I move my silver only after watching how a banker treats neighbors.',
      standing: 'Quiet & dependable · Long family roots',
      income: { known: false, label: '$140–$170 / week (seasonal beef/hay)', hint: 'Chat with Martha near the barn' },
      assets: { known: false, label: '40 fenced acres, barn & 18 cattle (~$950)', hint: 'Ask Martha about her spread' },
      debts: { known: true, label: '$0 — owns land outright', hint: '' },
      secretNote: 'Owns her spread free and clear with zero county liens.',
      rapport: 24,
      stage: 'stranger',
      isClient: false,
      accountBalance: 0,
      depositWeekly: 85,
      met: false,
      chattedToday: false,
      visitingBank: false,
      visitReason: 'none',
      loanReadyToVisit: false,
      loanVisited: false,
      journal: [],
      loanOffer: {
        id: 'martha-corral',
        title: 'Creekside Corral Fence',
        amount: 220,
        termDays: 3,
        interest: 38,
        purpose: 'Split-rail timber to widen winter pasture and double next season’s herd.',
        collateral: '40-acre deeded pasture',
        collateralValue: 220,
        outcomeType: 'solid',
        outcomeNoteRepay: 'Sturdy rails kept the herd safe and Martha settled promptly after market day.',
        outcomeNoteTrouble: 'Autumn buyers lagged by a day before paying out.',
      },
      loanDeclined: false,
      mood: 'guarded',
    },
    {
      id: 'evie',
      name: 'Evie Hart',
      role: 'Gazette Editor & Postmaster',
      homeLabel: 'Creek Gazette',
      townX: 446,
      townY: 162,
      bankSpotX: 288,
      bankSpotY: 196,
      locationZone: 'town',
      activityLabel: 'Setting morning type',
      facingBack: false,
      walkPhase: 0,
      isMoving: false,
      introQuote: 'Every letter, deed, and whisper crosses my printing desk. Ask kindly and I share what belongs on the public record.',
      chatLines: [
        'People trust a banker who reads more than coin totals. Drop by whenever you want to hear what is stirring.',
        'My subscription ledger is small, maybe steady — half the county relies on the Tuesday paper.',
        'Keep your eyes sharp when newcomers talk railroad stakes. Good ink beats loud promises.',
      ],
      chatCursor: 0,
      inviteReadyQuote: 'A small town paper needs a safe iron box for subscription silver. Count me in.',
      inviteTooSoonQuote: 'Win me over with straight dealings first, and I will gladly bank the press receipts.',
      standing: 'Well-connected · Sharp memory',
      income: { known: true, label: '$75 / week (press & post office)', hint: '' },
      assets: { known: true, label: 'Cast-iron press & leased office (~$310)', hint: '' },
      debts: { known: true, label: '$40 paper-stock balance (current)', hint: '' },
      secretNote: 'Evie keeps clippings on Virginia City drafts and local merchant notes.',
      rapport: 32,
      stage: 'stranger',
      isClient: false,
      accountBalance: 0,
      depositWeekly: 45,
      met: false,
      chattedToday: false,
      visitingBank: false,
      visitReason: 'none',
      loanReadyToVisit: false,
      loanVisited: false,
      journal: [],
      loanOffer: null,
      loanDeclined: false,
      mood: 'warm',
    },
    {
      id: 'cole',
      name: 'Sheriff Cole',
      role: 'Town Marshal',
      homeLabel: 'Sheriff Office',
      townX: 552,
      townY: 162,
      bankSpotX: 416,
      bankSpotY: 196,
      locationZone: 'town',
      activityLabel: 'Reading wanted bills',
      facingBack: false,
      walkPhase: 0,
      isMoving: false,
      introQuote: 'Keep your doors bolted at dusk and your ledger honest. I watch strangers drifting off the eastern stage.',
      chatLines: [
        'Fair lending keeps half my fights off Main Street. Bad debt turns neighbors sour fast.',
        'If anyone asks you for big sums on stamped maps alone, make sure the county book actually lists a deed.',
        'Stop by before dark if you ever need a watchman walking past your bank door.',
      ],
      chatCursor: 0,
      inviteReadyQuote: 'Town tax stipend can sit in your iron vault if you keep honest reserves.',
      inviteTooSoonQuote: 'Show me your vault stays steady when rumors fly, then we will talk county funds.',
      standing: 'Stern & fair · County authority',
      income: { known: true, label: '$80 / week (county marshal stipend)', hint: '' },
      assets: { known: true, label: 'Horse, saddle & modest cottage (~$280)', hint: '' },
      debts: { known: true, label: '$0', hint: '' },
      secretNote: 'Tracks unpaid store tabs and county deeds.',
      rapport: 30,
      stage: 'stranger',
      isClient: false,
      accountBalance: 0,
      depositWeekly: 50,
      met: false,
      chattedToday: false,
      visitingBank: false,
      visitReason: 'none',
      loanReadyToVisit: false,
      loanVisited: false,
      journal: [],
      loanOffer: null,
      loanDeclined: false,
      mood: 'neutral',
    },
    {
      id: 'silas',
      name: 'Silas Vance',
      role: 'Railroad Land Speculator',
      homeLabel: 'Main Street Boardwalk',
      townX: 492,
      townY: 204,
      bankSpotX: 352,
      bankSpotY: 196,
      locationZone: 'town',
      activityLabel: 'Stepping off the stage road',
      facingBack: false,
      walkPhase: 0,
      isMoving: false,
      introQuote: 'Ah, a fellow man of vision! Silver Creek sits smack on the future spur — fortunes favor bold credit.',
      chatLines: [
        'Paperwork slows progress, friend. Between us, eastern syndicates never wait around for county clerks.',
        'Just a short bridge advance locks prime survey stakes before dusk. Think of the reputation you would build!',
        'Of course my references are back in Virginia City — telegraph line is forever down over the pass.',
      ],
      chatCursor: 0,
      inviteReadyQuote: 'Gladly! I move large drafts through town now and then.',
      inviteTooSoonQuote: 'Think bigger, banker. Reach back out when you are ready to move serious sums.',
      standing: 'Flashy newcomer · Unverified references',
      income: { known: false, label: 'Irregular broker commissions (unverified)', hint: 'Ask Evie or Sheriff Cole' },
      assets: { known: false, label: 'No deed recorded in Silver Creek county book', hint: 'Check with Sheriff Cole' },
      debts: { known: false, label: '$420 unpaid drafts in Virginia City', hint: 'Ask Evie at the Gazette' },
      secretNote: 'County records show NO land deed under Silas Vance and unpaid drafts back east.',
      rapport: 22,
      stage: 'stranger',
      isClient: false,
      accountBalance: 0,
      depositWeekly: 20,
      met: false,
      chattedToday: false,
      visitingBank: false,
      visitReason: 'none',
      loanReadyToVisit: true, // Silas eagerly drops by the bank to pitch his bond!
      loanVisited: false,
      journal: [],
      loanOffer: {
        id: 'silas-bond',
        title: '“Priority” Rail Right-of-Way',
        amount: 280,
        termDays: 2,
        interest: 95,
        purpose: 'Short bridge advance to lock survey stakes ahead of the eastern syndicate.',
        collateral: 'Unstamped survey map (paper)',
        collateralValue: 40,
        outcomeType: 'risky',
        outcomeNoteRepay: 'By rare luck, a real buyer bought his option.',
        outcomeNoteTrouble: 'The survey stakes had no county deed. Silas caught the morning stage east, leaving an unpaid note.',
      },
      loanDeclined: false,
      mood: 'excited',
    },
  ];
}

export interface GameSnapshot {
  version: 2;
  zone: WorldZone;
  phase: GamePhase;
  day: number;
  clockSec: number;
  playerX: number;
  playerY: number;
  vaultCash: number;
  deposits: number;
  lentOut: number;
  targetReservePct: number;
  securityLevel: number;
  townTrust: number;
  townProsperity: number;
  residents: ResidentProfile[];
  activeLoans: ActiveLoan[];
  eveningLog: EveningLogEntry[];
  nextLoanId: number;
}

/**
 * Pure TypeScript simulation for Silver Creek (32-bit synthesized vertical slice).
 * Features hour-by-hour town routines, conversation-first interactions (assets/debts
 * stay hidden until a resident actually visits the Bank for a loan inquiry!),
 * auto-pausing day timer, and deterministic outcomes.
 */
export class SilverCreekGame {
  zone: WorldZone = 'town'; // Start right on Main Street so player immediately sees live town routines!
  phase: GamePhase = 'playing';
  day = 1;
  clockSec = 0;

  playerX = 320;
  playerY = 200;
  playerFacingBack = false;
  playerStep = 0;
  playerMoving = false;
  walkTarget: { x: number; y: number } | null = null;

  vaultCash = STARTING_CAPITAL;
  deposits = 0;
  lentOut = 0;
  targetReservePct = 40;
  securityLevel = 0;
  townTrust = 52;
  townProsperity = 10;

  residents: ResidentProfile[] = createInitialResidents();
  activeLoans: ActiveLoan[] = [];
  eveningLog: EveningLogEntry[] = [];
  private nextLoanId = 1;

  uiPaused = false;
  toastText = 'Good morning! Walk Main Street and chat with neighbors as they go about their day.';
  toastTimer = 6.5;

  getCurrentRumor(): DayRumor {
    const idx = Math.min(DAILY_RUMORS.length - 1, Math.max(0, this.day - 1));
    return DAILY_RUMORS[idx]!;
  }

  getClockLabel(): string {
    const progress = Math.max(0, Math.min(1, this.clockSec / DAY_LENGTH_SEC));
    const totalMins = Math.floor(progress * (END_HOUR - START_HOUR) * 60);
    const roundedMins = Math.floor(totalMins / 5) * 5;
    const hour24 = START_HOUR + Math.floor(roundedMins / 60);
    const mins = roundedMins % 60;
    const suffix = hour24 >= 12 ? 'PM' : 'AM';
    const hour12 = hour24 > 12 ? hour24 - 12 : hour24;
    return `${hour12}:${String(mins).padStart(2, '0')} ${suffix}`;
  }

  getDayProgress(): number {
    return Math.max(0, Math.min(1, this.clockSec / DAY_LENGTH_SEC));
  }

  getClientsCount(): number {
    return this.residents.filter((r) => r.isClient).length;
  }

  getBankVisitors(): ResidentProfile[] {
    return this.residents.filter((r) => r.locationZone === 'bank' && r.visitingBank);
  }

  getActualReservePct(): number {
    if (this.deposits <= 0) return 100;
    return Math.min(100, Math.round((this.vaultCash / this.deposits) * 100));
  }

  getResident(id: string): ResidentProfile | null {
    return this.residents.find((r) => r.id === id) ?? null;
  }

  setToast(text: string, seconds = 4.6): void {
    this.toastText = text;
    this.toastTimer = seconds;
  }

  reset(): void {
    this.zone = 'town';
    this.phase = 'playing';
    this.day = 1;
    this.clockSec = 0;
    this.playerX = 320;
    this.playerY = 200;
    this.playerFacingBack = false;
    this.walkTarget = null;
    this.vaultCash = STARTING_CAPITAL;
    this.deposits = 0;
    this.lentOut = 0;
    this.targetReservePct = 40;
    this.securityLevel = 0;
    this.townTrust = 52;
    this.townProsperity = 10;
    this.residents = createInitialResidents();
    this.activeLoans = [];
    this.eveningLog = [];
    this.nextLoanId = 1;
    this.uiPaused = false;
    this.setToast('Good morning! Walk Main Street and chat with neighbors going about their day.', 6);
  }

  enterZone(next: WorldZone): void {
    this.zone = next;
    this.walkTarget = null;
    if (next === 'town') {
      this.playerX = 320;
      this.playerY = 158;
      this.playerFacingBack = false;
      this.setToast('Main Street — tap any resident to chat as they follow their daily routine.');
    } else {
      this.playerX = 320;
      this.playerY = 274;
      this.playerFacingBack = true;
      const visitors = this.getBankVisitors();
      if (visitors.length > 0) {
        this.setToast(`${visitors[0]!.name} is waiting at the counter!`);
      } else {
        this.setToast('Silver Creek Bank — check the Ledger, Vault, or step out to Main Street.');
      }
    }
  }

  /** Computes conversational choices — financial loan sheet ONLY appears if they came to the bank! */
  getConversationChoices(r: ResidentProfile): ConversationChoice[] {
    const choices: ConversationChoice[] = [
      { id: 'talk', label: r.met ? 'Keep chatting' : 'Introduce yourself', kind: 'talk' },
    ];

    if (r.id === 'evie') {
      choices.push({ id: 'gossip-silas', label: 'Ask about Silas Vance', kind: 'gossip' });
      choices.push({ id: 'gossip-clara', label: 'Ask about town news', kind: 'gossip' });
    } else if (r.id === 'cole') {
      choices.push({ id: 'gossip-gus', label: 'Ask about Gus Miller', kind: 'gossip' });
      choices.push({ id: 'gossip-deeds', label: 'Check county deed book', kind: 'gossip' });
    }

    if (!r.isClient && r.met) {
      choices.push({ id: 'invite', label: 'Invite to bank with us', kind: 'invite' });
    }

    if (r.communityProject && !r.communityProject.funded && r.met) {
      choices.push({
        id: 'project',
        label: `Help build ${r.communityProject.title} ($${r.communityProject.cost})`,
        kind: 'project',
        disabled: this.vaultCash < r.communityProject.cost,
      });
    }

    // ONLY show the formal loan financial sheet when they are actually visiting the bank for a loan!
    if (r.loanOffer && !r.loanDeclined && r.locationZone === 'bank' && r.visitReason === 'loan') {
      choices.push({ id: 'loan', label: 'Sit down — review loan papers', kind: 'loan' });
    }

    return choices;
  }

  talkWith(residentId: string, choiceId: string): { reply: string; mood: PortraitMood; openLoanSheet?: boolean } {
    const r = this.getResident(residentId);
    if (!r) return { reply: '', mood: 'neutral' };

    if (!r.met) {
      r.met = true;
      r.rapport = Math.min(100, r.rapport + 14);
      if (r.stage === 'stranger' && r.rapport >= 36) r.stage = 'acquaintance';
      r.journal.push(`Day ${this.day}: Met ${r.name} (${r.activityLabel.toLowerCase()}).`);
      r.mood = 'warm';
      return { reply: r.introQuote, mood: 'warm' };
    }

    if (choiceId === 'talk') {
      if (!r.chattedToday) {
        r.chattedToday = true;
        r.rapport = Math.min(100, r.rapport + 16);
        this.townTrust = Math.min(100, this.townTrust + 1);
      }
      if (r.stage === 'stranger' && r.rapport >= 36) r.stage = 'acquaintance';

      const line = r.chatLines[r.chatCursor % r.chatLines.length]!;
      r.chatCursor += 1;

      // Unlock background facts organically through conversation (saved quietly until a loan visit!)
      if (r.chatCursor === 1 && !r.income.known) {
        r.income.known = true;
        r.journal.push(`Day ${this.day}: Learned about ${r.name}’s livelihood.`);
      } else if (r.chatCursor === 2 && !r.assets.known) {
        r.assets.known = true;
        r.journal.push(`Day ${this.day}: Learned what property ${r.name} keeps.`);
      } else if (r.chatCursor === 3 && !r.debts.known) {
        r.debts.known = true;
        r.journal.push(`Day ${this.day}: Heard about ${r.name}’s existing notes.`);
      }

      // If rapport is earned, schedule them to walk into the Bank for a loan inquiry!
      if (r.loanOffer && !r.loanDeclined && !r.loanReadyToVisit && r.rapport >= 42) {
        r.loanReadyToVisit = true;
        r.visitingBank = true;
        r.visitReason = 'loan';
        r.locationZone = 'bank';
        r.activityLabel = 'Waiting inside the Bank';
        r.journal.push(`Day ${this.day}: Heading to the Bank to ask about "${r.loanOffer.title}".`);
        this.setToast(`${r.name} headed into Silver Creek Bank to discuss a loan!`, 5.5);
        r.mood = 'excited';
        return {
          reply: `${line} Actually — mind if I step over to your bank desk when you have a quiet minute? I have a project I would like to put before you.`,
          mood: 'excited',
        };
      }

      r.mood = r.id === 'silas' ? 'excited' : 'warm';
      return { reply: line, mood: r.mood };
    }

    if (choiceId === 'gossip-silas') {
      const silas = this.getResident('silas');
      if (silas) {
        silas.debts.known = true;
        silas.journal.push('Evie’s clipping: unpaid drafts back in Virginia City.');
      }
      r.mood = 'guarded';
      return {
        reply: 'Keep this under your hat, banker, but the Virginia City exchange sent me a query last Tuesday. Silas Vance left two unpaid drafts sitting on their desk back east.',
        mood: 'guarded',
      };
    }

    if (choiceId === 'gossip-clara') {
      const clara = this.getResident('clara');
      if (clara) {
        clara.debts.known = true;
        clara.journal.push('Evie says Clara keeps her flour note spotless.');
      }
      const rumor = this.getCurrentRumor();
      r.mood = 'warm';
      return {
        reply: `Folks speak well of Clara Boone — never missed a flour bill. As for tomorrow’s paper: “${rumor.headline}.” ${rumor.body}`,
        mood: 'warm',
      };
    }

    if (choiceId === 'gossip-gus') {
      const gus = this.getResident('gus');
      if (gus) {
        gus.debts.known = true;
        gus.journal.push('Sheriff Cole mentioned Gus owes $140 at Boone Dry Goods.');
      }
      r.mood = 'guarded';
      return {
        reply: 'Gus is a decent soul, just careless with chalk lines. He still owes Clara Boone $140 for blasting powder and beans from last month.',
        mood: 'guarded',
      };
    }

    if (choiceId === 'gossip-deeds') {
      const silas = this.getResident('silas');
      if (silas) {
        silas.assets.known = true;
        silas.journal.push('Sheriff checked county book: NO deed recorded for Silas Vance.');
      }
      r.mood = 'neutral';
      return {
        reply: 'Checked the county book this morning myself. Martha owns her forty acres clean — and Silas Vance does not hold a single acre in this township.',
        mood: 'neutral',
      };
    }

    if (choiceId === 'invite') {
      const res = this.inviteToBank(r.id);
      r.mood = res.ok ? 'excited' : 'guarded';
      return { reply: res.note, mood: r.mood };
    }

    if (choiceId === 'project') {
      const res = this.fundCommunityProject(r.id);
      r.mood = res.ok ? 'excited' : 'guarded';
      return { reply: res.note, mood: r.mood };
    }

    if (choiceId === 'loan') {
      r.loanVisited = true;
      return {
        reply: 'Appreciate you taking a quiet minute at the desk. Here are my honest papers for you to look over.',
        mood: 'neutral',
        openLoanSheet: true,
      };
    }

    return { reply: r.chatLines[0]!, mood: 'neutral' };
  }

  inviteToBank(residentId: string): { ok: boolean; note: string } {
    const r = this.getResident(residentId);
    if (!r) return { ok: false, note: 'Resident not found.' };
    if (r.isClient) return { ok: false, note: `${r.name} already banks with you.` };

    const needed = r.id === 'silas' ? 28 : r.id === 'martha' ? 46 : 38;
    if (r.rapport < needed) {
      r.journal.push(`Day ${this.day}: Asked for business — too soon.`);
      return { ok: false, note: r.inviteTooSoonQuote };
    }

    r.isClient = true;
    r.stage = 'client';
    const opening = r.depositWeekly;
    r.accountBalance += opening;
    this.deposits += opening;
    this.vaultCash += opening;
    this.townTrust = Math.min(100, this.townTrust + 3);
    r.journal.push(`Day ${this.day}: Opened an account with Silver Creek Bank.`);
    return { ok: true, note: `${r.inviteReadyQuote}` };
  }

  decideLoan(residentId: string, mode: 'approve' | 'secured' | 'decline'): { ok: boolean; note: string } {
    const r = this.getResident(residentId);
    if (!r || !r.loanOffer) return { ok: false, note: 'No open loan proposal.' };
    const offer = r.loanOffer;

    if (mode === 'decline') {
      r.loanDeclined = true;
      r.visitingBank = false;
      r.visitReason = 'none';
      r.locationZone = 'town';
      r.rapport = Math.max(0, r.rapport - (offer.outcomeType === 'risky' ? 2 : 8));
      r.journal.push(`Day ${this.day}: Declined "${offer.title}".`);
      return { ok: true, note: `I understand, banker. A cautious ledger keeps everyone sleeping easy.` };
    }

    if (this.vaultCash < offer.amount) {
      return { ok: false, note: `Insufficient Vault Cash (need $${offer.amount}).` };
    }

    this.vaultCash -= offer.amount;
    this.lentOut += offer.amount;
    this.activeLoans.push({
      id: this.nextLoanId++,
      residentId: r.id,
      residentName: r.name,
      title: offer.title,
      principal: offer.amount,
      interest: mode === 'secured' ? Math.round(offer.interest * 0.9) : offer.interest,
      secured: mode === 'secured',
      collateral: offer.collateral,
      collateralValue: offer.collateralValue,
      dueDay: this.day + offer.termDays,
      outcomeType: offer.outcomeType,
      outcomeNoteRepay: offer.outcomeNoteRepay,
      outcomeNoteTrouble: offer.outcomeNoteTrouble,
    });
    r.rapport = Math.min(100, r.rapport + (mode === 'secured' ? 8 : 16));
    if (r.rapport >= 76) r.stage = 'ally';
    r.loanOffer = null;
    r.visitingBank = false;
    r.visitReason = 'none';
    r.locationZone = 'town';
    r.journal.push(`Day ${this.day}: Issued ${mode === 'secured' ? 'collateralized ' : ''}$${offer.amount} note for "${offer.title}".`);
    return {
      ok: true,
      note:
        mode === 'secured'
          ? `Fair enough — putting the ${offer.collateral.toLowerCase()} on record keeps things square.`
          : `You have my word on it, friend. Thank you for trusting me.`,
    };
  }

  fundCommunityProject(residentId: string): { ok: boolean; note: string } {
    const r = this.getResident(residentId);
    if (!r || !r.communityProject || r.communityProject.funded) return { ok: false, note: 'Already backed.' };
    if (this.vaultCash < r.communityProject.cost) return { ok: false, note: `Short on vault coin — need $${r.communityProject.cost}.` };

    this.vaultCash -= r.communityProject.cost;
    r.communityProject.funded = true;
    this.townProsperity += 18;
    this.townTrust = Math.min(100, this.townTrust + 9);
    for (const neighbor of this.residents) neighbor.rapport = Math.min(100, neighbor.rapport + 10);
    r.journal.push(`Day ${this.day}: Backed "${r.communityProject.title}".`);
    return { ok: true, note: `Bless you! Main Street will remember you putting pine and nails behind this town.` };
  }

  private getCurrentStop(r: ResidentProfile, progress: number): RoutineStop {
    const sched = ROUTINE_SCHEDULES[r.id];
    for (const stop of sched) {
      if (progress <= stop.until) return stop;
    }
    return sched[sched.length - 1]!;
  }

  update(dt: number, moveDx: number, moveDy: number): void {
    if (this.toastTimer > 0) this.toastTimer = Math.max(0, this.toastTimer - dt);
    if (this.phase !== 'playing' || this.uiPaused) return;

    this.clockSec += dt;
    if (this.clockSec >= DAY_LENGTH_SEC) {
      this.endDay();
      return;
    }

    const progress = this.getDayProgress();

    // Silas visits the Bank midday (11:15 AM - 3:00 PM) with his rail bond inquiry!
    const silas = this.getResident('silas');
    if (silas && silas.loanOffer && !silas.loanDeclined && !silas.visitingBank && progress >= 0.28 && progress <= 0.72) {
      silas.visitingBank = true;
      silas.visitReason = 'loan';
      silas.locationZone = 'bank';
      silas.activityLabel = 'Waiting inside the Bank';
      this.setToast('Silas Vance just stepped into Silver Creek Bank to pitch a loan!', 5.5);
    }

    // Update townspeople daily routines smoothly!
    for (const r of this.residents) {
      if (r.locationZone === 'bank' && r.visitingBank) {
        r.isMoving = false;
        r.facingBack = true;
        continue;
      }

      const stop = this.getCurrentStop(r, progress);
      r.activityLabel = stop.activity;
      const dx = stop.x - r.townX;
      const dy = stop.y - r.townY;
      const dist = Math.hypot(dx, dy);
      if (dist <= 3) {
        r.isMoving = false;
        r.facingBack = false;
      } else {
        const step = Math.min(dist, 34 * dt);
        r.townX += (dx / dist) * step;
        r.townY += (dy / dist) * step;
        r.facingBack = dy < -0.25;
        r.walkPhase += dt * 7.5;
        r.isMoving = true;
      }
    }

    // Player movement
    let dx = moveDx;
    let dy = moveDy;
    if (dx !== 0 || dy !== 0) {
      this.walkTarget = null;
    } else if (this.walkTarget) {
      const tx = this.walkTarget.x - this.playerX;
      const ty = this.walkTarget.y - this.playerY;
      const dist = Math.hypot(tx, ty);
      if (dist <= 5) {
        this.walkTarget = null;
      } else {
        dx = tx / dist;
        dy = ty / dist;
      }
    }

    if (dx !== 0 || dy !== 0) {
      const speed = 114;
      let nx = this.playerX + dx * speed * dt;
      let ny = this.playerY + dy * speed * dt;
      if (this.zone === 'bank') {
        nx = Math.max(96, Math.min(544, nx));
        ny = Math.max(176, Math.min(296, ny));
      } else {
        nx = Math.max(28, Math.min(600, nx));
        ny = Math.max(140, Math.min(268, ny));
      }
      this.playerFacingBack = dy < -0.15;
      this.playerX = nx;
      this.playerY = ny;
      this.playerStep += dt * 9.5;
      this.playerMoving = true;

      if (this.zone === 'bank' && this.playerY >= 290 && Math.abs(this.playerX - 320) <= 28 && dy > 0.2) {
        this.enterZone('town');
      } else if (this.zone === 'town' && this.playerY <= 144 && Math.abs(this.playerX - 320) <= 26 && dy < -0.2) {
        this.enterZone('bank');
      }
    } else {
      this.playerMoving = false;
    }
  }

  endDay(): void {
    const log: EveningLogEntry[] = [];
    const nextDay = this.day + 1;

    const secCost = this.securityLevel === 2 ? 40 : this.securityLevel === 1 ? 20 : 0;
    if (secCost > 0) {
      const paid = Math.min(this.vaultCash, secCost);
      this.vaultCash -= paid;
      log.push({ heading: 'Watch & Security', detail: 'Paid town watch upkeep.', cashDelta: -paid });
    }

    let depSum = 0;
    for (const r of this.residents) {
      r.chattedToday = false;
      if (!r.loanReadyToVisit) {
        r.visitingBank = false;
        r.visitReason = 'none';
        r.locationZone = 'town';
      }
      if (r.isClient) {
        const gain = Math.round(r.depositWeekly * (0.45 + this.townProsperity * 0.008));
        r.accountBalance += gain;
        this.deposits += gain;
        this.vaultCash += gain;
        depSum += gain;
      }
    }
    if (depSum > 0) {
      log.push({
        heading: 'Client Deposits',
        detail: `${this.getClientsCount()} local account${this.getClientsCount() === 1 ? '' : 's'} brought silver to the vault.`,
        cashDelta: depSum,
      });
    } else {
      log.push({
        heading: 'Quiet Teller Window',
        detail: 'No residents hold accounts yet. Spend time chatting on Main Street to earn trust.',
      });
    }

    const dueNow = this.activeLoans.filter((l) => l.dueDay <= nextDay);
    this.activeLoans = this.activeLoans.filter((l) => l.dueDay > nextDay);
    for (const loan of dueNow) {
      const r = this.getResident(loan.residentId);
      const repays = loan.outcomeType === 'solid' || (loan.outcomeType === 'tight' && (this.townProsperity >= 22 || loan.secured));
      this.lentOut = Math.max(0, this.lentOut - loan.principal);

      if (repays) {
        const payout = loan.principal + loan.interest;
        this.vaultCash += payout;
        this.townTrust = Math.min(100, this.townTrust + 4);
        if (r) {
          r.rapport = Math.min(100, r.rapport + 12);
          if (r.rapport >= 75) r.stage = 'ally';
          r.journal.push(`Day ${nextDay}: Repaid "${loan.title}" in full (+$${payout}).`);
        }
        log.push({ heading: `${loan.residentName} Repaid`, detail: loan.outcomeNoteRepay, cashDelta: payout });
      } else {
        const recovered = loan.secured ? Math.min(loan.principal, loan.collateralValue) : 0;
        this.vaultCash += recovered;
        if (r) r.journal.push(`Day ${nextDay}: Trouble on "${loan.title}" (recovered $${recovered}).`);
        log.push({
          heading: `${loan.residentName} Default`,
          detail: `${loan.outcomeNoteTrouble}${recovered > 0 ? ` Collateral recovered $${recovered}.` : ' Unsecured loss.'}`,
          cashDelta: recovered - loan.principal,
        });
      }
    }

    this.eveningLog = log;
    this.day = nextDay;
    this.clockSec = 0;
    this.phase = 'eveningSummary';
  }

  startNextMorning(): void {
    this.phase = 'playing';
    this.zone = 'town';
    this.playerX = 320;
    this.playerY = 186;
    this.walkTarget = null;
    for (const r of this.residents) {
      const start = ROUTINE_SCHEDULES[r.id][0]!;
      r.townX = start.x;
      r.townY = start.y;
      r.activityLabel = start.activity;
      if (r.loanReadyToVisit && r.loanOffer && !r.loanDeclined) {
        r.visitingBank = true;
        r.visitReason = 'loan';
        r.locationZone = 'bank';
      }
    }
    this.setToast(`Day ${this.day}: ${this.getCurrentRumor().headline}`, 5.5);
  }

  toSnapshot(): GameSnapshot {
    return {
      version: 2,
      zone: this.zone,
      phase: this.phase,
      day: this.day,
      clockSec: this.clockSec,
      playerX: this.playerX,
      playerY: this.playerY,
      vaultCash: this.vaultCash,
      deposits: this.deposits,
      lentOut: this.lentOut,
      targetReservePct: this.targetReservePct,
      securityLevel: this.securityLevel,
      townTrust: this.townTrust,
      townProsperity: this.townProsperity,
      residents: this.residents.map((r) => ({
        ...r,
        income: { ...r.income },
        assets: { ...r.assets },
        debts: { ...r.debts },
        chatLines: [...r.chatLines],
        journal: [...r.journal],
        loanOffer: r.loanOffer ? { ...r.loanOffer } : null,
        communityProject: r.communityProject ? { ...r.communityProject } : undefined,
      })),
      activeLoans: this.activeLoans.map((l) => ({ ...l })),
      eveningLog: this.eveningLog.map((e) => ({ ...e })),
      nextLoanId: this.nextLoanId,
    };
  }

  loadSnapshot(raw: unknown): boolean {
    if (!raw || typeof raw !== 'object') return false;
    const s = raw as Partial<GameSnapshot>;
    if (s.version !== 2 || !Array.isArray(s.residents) || s.residents.length === 0) return false;
    this.zone = s.zone === 'bank' ? 'bank' : 'town';
    this.phase = s.phase === 'eveningSummary' ? 'eveningSummary' : 'playing';
    this.day = typeof s.day === 'number' ? s.day : 1;
    this.clockSec = typeof s.clockSec === 'number' ? s.clockSec : 0;
    this.playerX = typeof s.playerX === 'number' ? s.playerX : 320;
    this.playerY = typeof s.playerY === 'number' ? s.playerY : 200;
    this.vaultCash = typeof s.vaultCash === 'number' ? s.vaultCash : STARTING_CAPITAL;
    this.deposits = typeof s.deposits === 'number' ? s.deposits : 0;
    this.lentOut = typeof s.lentOut === 'number' ? s.lentOut : 0;
    this.targetReservePct = typeof s.targetReservePct === 'number' ? s.targetReservePct : 40;
    this.securityLevel = typeof s.securityLevel === 'number' ? s.securityLevel : 0;
    this.townTrust = typeof s.townTrust === 'number' ? s.townTrust : 52;
    this.townProsperity = typeof s.townProsperity === 'number' ? s.townProsperity : 10;
    this.residents = s.residents;
    this.activeLoans = Array.isArray(s.activeLoans) ? s.activeLoans : [];
    this.eveningLog = Array.isArray(s.eveningLog) ? s.eveningLog : [];
    this.nextLoanId = typeof s.nextLoanId === 'number' ? s.nextLoanId : 1;
    this.toastTimer = 0;
    return true;
  }
}
