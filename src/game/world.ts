import type { CharacterArchetype } from '../core/render/sprites.ts';

export type WorldZone = 'bank' | 'town';
export type RelationshipStage = 'stranger' | 'acquaintance' | 'client' | 'ally';
export type StoryPhase = 'ny-rush' | 'ny-robbery' | 'westbound' | 'playing' | 'eveningSummary';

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
  until: number;
  zone: WorldZone;
  x: number;
  y: number;
  activity: string;
}

export interface ConversationChoice {
  id: string;
  label: string;
  kind: 'talk' | 'work' | 'gossip' | 'truth' | 'invite' | 'project' | 'loan';
  disabled?: boolean;
}

export interface ResidentProfile {
  id: 'clara' | 'gus' | 'martha' | 'evie' | 'cole' | 'silas';
  name: string;
  role: string;
  homeLabel: string;
  kind: CharacterArchetype;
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
  rapport: number;
  stage: RelationshipStage;
  isClient: boolean;
  accountBalance: number;
  depositWeekly: number;
  met: boolean;
  chattedToday: boolean;
  helpedToday: boolean;
  oddJob?: { label: string; pay: number; reply: string };
  visitingBank: boolean;
  visitReason: 'none' | 'deposit' | 'loan';
  loanReadyToVisit: boolean;
  journal: string[];
  loanOffer: LoanOfferDef | null;
  loanDeclined: boolean;
  communityProject?: {
    title: string;
    cost: number;
    desc: string;
    funded: boolean;
  };
}

export interface NyPatron {
  id: number;
  kind: CharacterArchetype;
  windowIdx: 0 | 1;
  x: number;
  y: number;
  targetY: number;
  amount: number;
  patience: number;
  maxPatience: number;
  leaving: boolean;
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
  wallColor: string;
}

export interface RobberyBeat {
  speaker: string;
  role: string;
  kind: CharacterArchetype;
  text: string;
  button: string;
}

export const ROBBERY_BEATS: readonly RobberyBeat[] = [
  {
    speaker: 'Masked Outlaw',
    role: 'Holdup Leader',
    kind: 'prospector',
    text: '"Nobody breathe! Closing bell is over — every sack of today’s Manhattan deposits comes out of that vault right now!"',
    button: 'Watch closely...',
  },
  {
    speaker: 'You (Junior Clerk)',
    role: 'Teller Cage 1',
    kind: 'banker',
    text: 'Wait... from behind the brass bars you see Mr. Hargrove quietly slip the spare Vault key into the lead robber’s palm. It is an inside job!',
    button: 'Confront Hargrove',
  },
  {
    speaker: 'Mr. Hargrove',
    role: 'Branch Manager · First Mercantile',
    kind: 'banker',
    text: '"Watch Captain! Arrest this clerk! He left the iron vault unlatched while tallying drawers — I caught him hiding the deposit slips!"',
    button: 'Try to defend yourself',
  },
  {
    speaker: 'Watch Captain',
    role: 'Manhattan Precinct',
    kind: 'sheriff',
    text: '"Mr. Hargrove’s name is on the charter and yours isn’t, son. Pack your coat. You are fired, blacklisted on Wall Street, and lucky to leave town with train fare."',
    button: 'Take the train west',
  },
];

export const NY_SHIFT_SEC = 34; // Brisk playable corporate day rush before 5:00 PM robbery!
export const DAY_LENGTH_SEC = 140; // Calm ~2.3 min day in Silver Creek
export const START_HOUR = 9;
export const END_HOUR = 17;
export const WESTERN_START_CASH = 35; // Almost no money to rub together!
export const CHARTER_CASH_GOAL = 250;
export const CHARTER_CLIENT_GOAL = 2;

export const TOWN_BUILDINGS: readonly TownBuildingRect[] = [
  { id: 'bank', name: 'OLD BANK SHACK', x: 256, y: 52, w: 128, h: 82, doorX: 320, doorY: 134, roofColor: '#4e3324', wallColor: '#bfa481' },
  { id: 'goods', name: 'BOONE DRY GOODS', x: 34, y: 66, w: 108, h: 68, doorX: 88, doorY: 134, roofColor: '#6d392e', wallColor: '#c9a67d' },
  { id: 'assay', name: 'GORGE ASSAY', x: 152, y: 72, w: 92, h: 62, doorX: 198, doorY: 134, roofColor: '#595149', wallColor: '#b39574' },
  { id: 'gazette', name: 'CREEK GAZETTE', x: 398, y: 70, w: 98, h: 64, doorX: 447, doorY: 134, roofColor: '#364d63', wallColor: '#d9cbb3' },
  { id: 'sheriff', name: 'SHERIFF OFFICE', x: 506, y: 68, w: 96, h: 66, doorX: 554, doorY: 134, roofColor: '#4a433d', wallColor: '#b8946e' },
  { id: 'ranch', name: 'CALDWELL BARN', x: 48, y: 254, w: 112, h: 72, doorX: 104, doorY: 254, roofColor: '#7a2c30', wallColor: '#ad784c' },
];

export const ROUTINE_SCHEDULES: Record<ResidentProfile['id'], readonly RoutineStop[]> = {
  clara: [
    { until: 0.22, zone: 'town', x: 88, y: 162, activity: 'Opening Dry Goods' },
    { until: 0.38, zone: 'town', x: 168, y: 174, activity: 'Checking freight crates' },
    { until: 0.56, zone: 'town', x: 432, y: 166, activity: 'Trading news with Evie' },
    { until: 0.76, zone: 'town', x: 96, y: 162, activity: 'Tending store counter' },
    { until: 1.0, zone: 'town', x: 120, y: 184, activity: 'Sweeping boardwalk' },
  ],
  gus: [
    { until: 0.2, zone: 'town', x: 198, y: 162, activity: 'Checking assay scales' },
    { until: 0.4, zone: 'town', x: 118, y: 170, activity: 'Pricing blasting powder' },
    { until: 0.65, zone: 'town', x: 554, y: 248, activity: 'Panning Silver Creek' },
    { until: 0.85, zone: 'town', x: 526, y: 176, activity: 'Chatting near Sheriff' },
    { until: 1.0, zone: 'town', x: 204, y: 164, activity: 'Returning to Assay' },
  ],
  martha: [
    { until: 0.24, zone: 'town', x: 126, y: 232, activity: 'Morning barn chores' },
    { until: 0.46, zone: 'town', x: 102, y: 176, activity: 'Delivering butter' },
    { until: 0.66, zone: 'town', x: 356, y: 206, activity: 'Walking Main Street' },
    { until: 0.86, zone: 'town', x: 492, y: 238, activity: 'Checking creek meadow' },
    { until: 1.0, zone: 'town', x: 122, y: 232, activity: 'Closing barn gate' },
  ],
  evie: [
    { until: 0.28, zone: 'town', x: 446, y: 162, activity: 'Setting morning type' },
    { until: 0.48, zone: 'town', x: 280, y: 174, activity: 'Gathering town news' },
    { until: 0.68, zone: 'town', x: 538, y: 168, activity: 'Reading Sheriff docket' },
    { until: 0.88, zone: 'town', x: 446, y: 162, activity: 'Editing Gazette' },
    { until: 1.0, zone: 'town', x: 556, y: 222, activity: 'Walking by creek' },
  ],
  cole: [
    { until: 0.25, zone: 'town', x: 552, y: 162, activity: 'Reading wanted bills' },
    { until: 0.5, zone: 'town', x: 300, y: 186, activity: 'Patrolling Main Street' },
    { until: 0.72, zone: 'town', x: 458, y: 176, activity: 'Checking at Gazette' },
    { until: 0.88, zone: 'town', x: 212, y: 224, activity: 'Checking barn road' },
    { until: 1.0, zone: 'town', x: 342, y: 164, activity: 'Watching bank door' },
  ],
  silas: [
    { until: 0.2, zone: 'town', x: 492, y: 204, activity: 'Off the stage road' },
    { until: 0.44, zone: 'town', x: 342, y: 166, activity: 'Sizing up old bank' },
    { until: 0.66, zone: 'town', x: 430, y: 196, activity: 'Pushing rail plots' },
    { until: 0.86, zone: 'town', x: 244, y: 216, activity: 'Walking boardwalk' },
    { until: 1.0, zone: 'town', x: 518, y: 206, activity: 'Heading to the inn' },
  ],
};

const DAILY_RUMORS: readonly DayRumor[] = [
  {
    day: 1,
    headline: 'Stranded Clerk Reopens Old Bank Shack',
    body: 'Word is a fired Manhattan clerk arrived off the stage with barely $35. Neighbors are curious — and cautious.',
  },
  {
    day: 2,
    headline: 'New York Telegraph Mentions Mercantile Heist',
    body: 'Evie Hart received a brief wire naming First Mercantile Trust. Honest talk on Main Street goes a long way.',
  },
  {
    day: 3,
    headline: 'Freight Wagons Late Over the Pass',
    body: 'Storekeepers want steady hands and liquid coin if rain holds back deliveries.',
  },
  {
    day: 4,
    headline: 'Eastern Rail Agent Draws Eyebrows',
    body: 'Silas Vance carries flashy letters from New York — ask Evie or Sheriff Cole before extending a dime.',
  },
  {
    day: 5,
    headline: 'Strong Autumn Cattle Prices',
    body: 'Carson City buyers are paying fair silver. Steady homestead ranches anchor the valley.',
  },
];

function createInitialResidents(): ResidentProfile[] {
  return [
    {
      id: 'clara',
      name: 'Clara Boone',
      role: 'Dry Goods & Mill Owner',
      homeLabel: 'Boone Dry Goods',
      kind: 'lady',
      townX: 88,
      townY: 162,
      bankSpotX: 256,
      bankSpotY: 196,
      locationZone: 'town',
      activityLabel: 'Opening Dry Goods',
      facingBack: false,
      walkPhase: 0,
      isMoving: false,
      introQuote: 'You look dusty off the stage, stranger. Heard the old bank shack has a new tenant with empty pockets.',
      chatLines: [
        'People buy flour, nails, and coffee whether gold shines or not. Honest work buys trust faster than fancy boots.',
        'I keep a modest wholesale flour note open in Carson City — never missed a single payment.',
        'If rain ruins the incoming grain before a shed goes up, all of Main Street feels it.',
      ],
      chatCursor: 0,
      inviteReadyQuote: 'You put your back into honest work and never spun tall tales. I will trust you with my shop drawer.',
      inviteTooSoonQuote: 'Easy now. Help out around town and let us see who you really are before I move my till.',
      standing: 'Respected pillar · Pays suppliers promptly',
      income: { known: false, label: '$105-$130 / week (staples)', hint: 'Learn through chatting' },
      assets: { known: true, label: 'Timber shop, stock & wagon (~$620)', hint: '' },
      debts: { known: false, label: '$90 wholesale flour note (current)', hint: 'Ask Clara or Evie' },
      rapport: 22,
      stage: 'stranger',
      isClient: false,
      accountBalance: 0,
      depositWeekly: 65,
      met: false,
      chattedToday: false,
      helpedToday: false,
      oddJob: {
        label: 'Unload flour crates (+$25)',
        pay: 25,
        reply: 'Good strong hands for a city clerk! Here is $25 honest wage — stop back anytime.',
      },
      visitingBank: false,
      visitReason: 'none',
      loanReadyToVisit: false,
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
        outcomeNoteRepay: 'Winter grain sold briskly — Clara paid back in full with warm thanks.',
        outcomeNoteTrouble: 'Unexpected freight delay slowed settlement slightly.',
      },
      loanDeclined: false,
      communityProject: {
        title: 'Town Grain Awning',
        cost: 120,
        desc: 'Shared awning keeps freight dry across Main Street.',
        funded: false,
      },
    },
    {
      id: 'gus',
      name: 'Gus Miller',
      role: 'Red Gorge Prospector',
      homeLabel: 'Gorge Assay',
      kind: 'prospector',
      townX: 198,
      townY: 162,
      bankSpotX: 320,
      bankSpotY: 196,
      locationZone: 'town',
      activityLabel: 'Checking assay scales',
      facingBack: false,
      walkPhase: 0,
      isMoving: false,
      introQuote: 'Name is Gus! Another fella starting broke? Pull up a barrel — half Silver Creek began with sore boots and grit.',
      chatLines: [
        'One week you pan bright flake, next week freezing mud. Keeps a man humble.',
        'Got my eye on a granite shelf north of the bend — one clean blast could set me up till winter.',
        'Clara keeps teasing me about my store tab. I always mean to square it once the creek drops.',
      ],
      chatCursor: 0,
      inviteReadyQuote: 'All right, partner — beats stuffing gold dust beneath a hollow pine stump!',
      inviteTooSoonQuote: 'My dust stays tied to my belt till I know you will not freeze me out on a dry week.',
      standing: 'Liked dreamer · Uneven paydays',
      income: { known: false, label: 'Wild swings ($10-$160 / week)', hint: 'Chat with Gus' },
      assets: { known: true, label: 'Creek claim, mule & cart (~$180)', hint: '' },
      debts: { known: false, label: '$140 unpaid tab at Boone Dry Goods', hint: 'Ask Sheriff Cole' },
      rapport: 24,
      stage: 'stranger',
      isClient: false,
      accountBalance: 0,
      depositWeekly: 35,
      met: false,
      chattedToday: false,
      helpedToday: false,
      oddJob: {
        label: 'Sort ore sample sacks (+$20)',
        pay: 20,
        reply: 'Obliged! Here is $20 silver — my back thanks you kindly.',
      },
      visitingBank: false,
      visitReason: 'none',
      loanReadyToVisit: false,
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
        outcomeNoteRepay: 'Gus hit a modest pocket of flake gold and repaid the bank ahead of schedule.',
        outcomeNoteTrouble: 'The shelf ran barren. Secured lien recovers part of the loss.',
      },
      loanDeclined: false,
    },
    {
      id: 'martha',
      name: 'Martha Caldwell',
      role: 'Homestead Rancher',
      homeLabel: 'Caldwell Barn',
      kind: 'rancher',
      townX: 126,
      townY: 232,
      bankSpotX: 384,
      bankSpotY: 196,
      locationZone: 'town',
      activityLabel: 'Morning barn chores',
      facingBack: false,
      walkPhase: 0,
      isMoving: false,
      introQuote: 'Do not mistake quiet for idle. If you walked down here looking for honest work, I have fence posts to set.',
      chatLines: [
        'Eighteen head of cattle keep a woman busy before sunrise. Fence holds, herd holds.',
        'Land is paid free and clear since my father staked it. I do not owe a merchant in the valley.',
        'Sturdy corral rails mean I can double the herd before Carson buyers arrive.',
      ],
      chatCursor: 0,
      inviteReadyQuote: 'Fair dealing earns loyalty. I will bring my ranch receipts to your vault.',
      inviteTooSoonQuote: 'Keep working steady. I move my silver after watching how you treat neighbors.',
      standing: 'Quiet & dependable · Long family roots',
      income: { known: false, label: '$140-$170 / week (beef/hay)', hint: 'Chat with Martha' },
      assets: { known: false, label: '40 fenced acres, barn & 18 cattle (~$950)', hint: 'Ask Martha' },
      debts: { known: true, label: '$0 — owns land outright', hint: '' },
      rapport: 20,
      stage: 'stranger',
      isClient: false,
      accountBalance: 0,
      depositWeekly: 85,
      met: false,
      chattedToday: false,
      helpedToday: false,
      oddJob: {
        label: 'Mend corral fence (+$30)',
        pay: 30,
        reply: 'Clean nail work. Here is $30 straight from the ranch jar.',
      },
      visitingBank: false,
      visitReason: 'none',
      loanReadyToVisit: false,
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
        outcomeNoteTrouble: 'Autumn buyers lagged by a day.',
      },
      loanDeclined: false,
    },
    {
      id: 'evie',
      name: 'Evie Hart',
      role: 'Gazette Editor & Postmaster',
      homeLabel: 'Creek Gazette',
      kind: 'lady',
      townX: 446,
      townY: 162,
      bankSpotX: 288,
      bankSpotY: 196,
      locationZone: 'town',
      activityLabel: 'Setting morning type',
      facingBack: false,
      walkPhase: 0,
      isMoving: false,
      introQuote: 'Hold on — I recognize that handwriting! A brief wire came in from New York mentioning First Mercantile Trust.',
      chatLines: [
        'People trust a banker who tells the truth even when it stings. Drop by whenever you want town news.',
        'My subscription ledger is small but steady — half the valley reads the Tuesday paper.',
        'Careful with Silas Vance. That smile smells straight like eastern syndicates.',
      ],
      chatCursor: 0,
      inviteReadyQuote: 'I believe you about Hargrove. A small-town paper needs an honest vault for subscription silver.',
      inviteTooSoonQuote: 'Level with me about New York first, and let us earn each other’s trust.',
      standing: 'Well-connected · Sharp memory',
      income: { known: true, label: '$75 / week (press & post)', hint: '' },
      assets: { known: true, label: 'Cast-iron press & office (~$310)', hint: '' },
      debts: { known: true, label: '$40 paper-stock note', hint: '' },
      rapport: 28,
      stage: 'stranger',
      isClient: false,
      accountBalance: 0,
      depositWeekly: 45,
      met: false,
      chattedToday: false,
      helpedToday: false,
      visitingBank: false,
      visitReason: 'none',
      loanReadyToVisit: false,
      journal: [],
      loanOffer: null,
      loanDeclined: false,
    },
    {
      id: 'cole',
      name: 'Sheriff Cole',
      role: 'Town Marshal',
      homeLabel: 'Sheriff Office',
      kind: 'sheriff',
      townX: 552,
      townY: 162,
      bankSpotX: 416,
      bankSpotY: 196,
      locationZone: 'town',
      activityLabel: 'Reading wanted bills',
      facingBack: false,
      walkPhase: 0,
      isMoving: false,
      introQuote: 'Saw a telegraph bill about a robbed Manhattan branch. Give me one reason to keep you off the evening stage.',
      chatLines: [
        'Fair lending keeps half my fights off Main Street. Bad debt turns neighbors sour fast.',
        'Keep county deeds in sight before you hand out cash on stamped maps alone.',
        'Watch Silas Vance. Funny how he stopped asking questions once I mentioned New York warrants.',
      ],
      chatCursor: 0,
      inviteReadyQuote: 'Town tax stipend can sit in your vault once you keep honest books.',
      inviteTooSoonQuote: 'Earn Main Street’s trust first, clerk. Then we talk county money.',
      standing: 'Stern & fair · County authority',
      income: { known: true, label: '$80 / week (marshal stipend)', hint: '' },
      assets: { known: true, label: 'Horse, saddle & cottage (~$280)', hint: '' },
      debts: { known: true, label: '$0', hint: '' },
      rapport: 22,
      stage: 'stranger',
      isClient: false,
      accountBalance: 0,
      depositWeekly: 50,
      met: false,
      chattedToday: false,
      helpedToday: false,
      visitingBank: false,
      visitReason: 'none',
      loanReadyToVisit: false,
      journal: [],
      loanOffer: null,
      loanDeclined: false,
    },
    {
      id: 'silas',
      name: 'Silas Vance',
      role: 'Eastern Rail Agent',
      homeLabel: 'Main Street Boardwalk',
      kind: 'banker',
      townX: 492,
      townY: 204,
      bankSpotX: 352,
      bankSpotY: 196,
      locationZone: 'town',
      activityLabel: 'Off the stage road',
      facingBack: false,
      walkPhase: 0,
      isMoving: false,
      introQuote: 'Well now! A face from First Mercantile Trust! Small world, friend — let us keep old New York rumors quiet, eh?',
      chatLines: [
        'Hargrove always said you were too stiff for big business. Out west, bold credit moves faster.',
        'Just one short advance locks prime rail stakes. Think how quickly you could clear your name.',
        'Naturally my references are back in New York — I never carry county paperwork in my coat.',
      ],
      chatCursor: 0,
      inviteReadyQuote: 'Gladly — I move large drafts now and then.',
      inviteTooSoonQuote: 'Let me know once you actually have coin in that iron box.',
      standing: 'Flashy newcomer · Ties to Hargrove’s circle',
      income: { known: false, label: 'Unverified broker commissions', hint: 'Ask Evie or Sheriff Cole' },
      assets: { known: false, label: 'No deed recorded in township book', hint: 'Check with Sheriff Cole' },
      debts: { known: false, label: '$420 unpaid drafts (linked to Hargrove)', hint: 'Ask Evie at Gazette' },
      rapport: 20,
      stage: 'stranger',
      isClient: false,
      accountBalance: 0,
      depositWeekly: 20,
      met: false,
      chattedToday: false,
      helpedToday: false,
      visitingBank: false,
      visitReason: 'none',
      loanReadyToVisit: true,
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
        outcomeNoteTrouble: 'The survey stakes had no county deed. Silas caught the stage east — tied straight back to Hargrove!',
      },
      loanDeclined: false,
    },
  ];
}

export interface GameSnapshot {
  version: 3;
  phase: StoryPhase;
  zone: WorldZone;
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
  chartered: boolean;
  toldTruthToEvie: boolean;
  toldTruthToCole: boolean;
  robberyBeatIdx: number;
  nyDepositsTaken: number;
  nyServed: number;
  residents: ResidentProfile[];
  activeLoans: ActiveLoan[];
  eveningLog: EveningLogEntry[];
  nextLoanId: number;
}

/**
 * Pure TypeScript 16-bit story-driven Silver Creek simulation:
 * Act I: Playable New York corporate rush (First Mercantile Trust)
 * Act II: Closing-bell robbery inside job — framed & fired by Mr. Hargrove
 * Act III: Westbound with $35 to Silver Creek — routines, odd jobs, truth,
 *          conversation-first profiles, chartering your own bank, and bank-only loan papers!
 */
export class SilverCreekGame {
  phase: StoryPhase = 'ny-rush';
  zone: WorldZone = 'town';
  day = 1;
  clockSec = 0;

  // Act I (New York corporate rush)
  nyTimer = 0;
  nyServed = 0;
  nyDepositsTaken = 0;
  nyDrawers: [number, number] = [3, 3];
  nyPatrons: NyPatron[] = [];
  private nySpawnTimer = 0.6;
  private nyNextId = 1;

  // Act II (Inside-job robbery scene)
  robberyBeatIdx = 0;

  // Act III (Silver Creek walkable world)
  playerX = 320;
  playerY = 200;
  playerFacingBack = false;
  playerStep = 0;
  playerMoving = false;
  walkTarget: { x: number; y: number } | null = null;

  vaultCash = WESTERN_START_CASH;
  deposits = 0;
  lentOut = 0;
  targetReservePct = 40;
  securityLevel = 0;
  townTrust = 38;
  townProsperity = 6;
  chartered = false;
  toldTruthToEvie = false;
  toldTruthToCole = false;

  residents: ResidentProfile[] = createInitialResidents();
  activeLoans: ActiveLoan[] = [];
  eveningLog: EveningLogEntry[] = [];
  private nextLoanId = 1;

  uiPaused = false;
  toastText = 'New York, 1855 — Serve Manhattan depositors before closing bell!';
  toastTimer = 6.0;

  onSfx: ((kind: 'coin' | 'vault' | 'bell' | 'closing' | 'grumble' | 'click') => void) | null = null;

  getCurrentRumor(): DayRumor {
    const idx = Math.min(DAILY_RUMORS.length - 1, Math.max(0, this.day - 1));
    return DAILY_RUMORS[idx]!;
  }

  getClockLabel(): string {
    const len = this.phase === 'ny-rush' ? NY_SHIFT_SEC : DAY_LENGTH_SEC;
    const sec = this.phase === 'ny-rush' ? this.nyTimer : this.clockSec;
    const progress = Math.max(0, Math.min(1, sec / len));
    const totalMins = Math.floor(progress * (END_HOUR - START_HOUR) * 60);
    const roundedMins = Math.floor(totalMins / 5) * 5;
    const hour24 = START_HOUR + Math.floor(roundedMins / 60);
    const mins = roundedMins % 60;
    const suffix = hour24 >= 12 ? 'PM' : 'AM';
    const hour12 = hour24 > 12 ? hour24 - 12 : hour24;
    return `${hour12}:${String(mins).padStart(2, '0')} ${suffix}`;
  }

  getDayProgress(): number {
    if (this.phase === 'ny-rush') return Math.min(1, this.nyTimer / NY_SHIFT_SEC);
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

  canCharterBank(): boolean {
    return !this.chartered && this.vaultCash >= CHARTER_CASH_GOAL && this.getClientsCount() >= CHARTER_CLIENT_GOAL;
  }

  charterBank(): { ok: boolean; note: string } {
    if (!this.canCharterBank()) {
      return { ok: false, note: `Need $${CHARTER_CASH_GOAL} cash & ${CHARTER_CLIENT_GOAL} clients.` };
    }
    this.chartered = true;
    this.townTrust = Math.min(100, this.townTrust + 15);
    this.townProsperity += 14;
    this.setToast('Silver Creek Bank is officially chartered! You built this from nothing.', 6);
    this.onSfx?.('closing');
    return { ok: true, note: 'Charter sealed! Silver Creek Bank is officially yours.' };
  }

  getResident(id: string): ResidentProfile | null {
    return this.residents.find((r) => r.id === id) ?? null;
  }

  setToast(text: string, seconds = 4.6): void {
    this.toastText = text;
    this.toastTimer = seconds;
  }

  resetFullStory(): void {
    this.phase = 'ny-rush';
    this.zone = 'town';
    this.day = 1;
    this.clockSec = 0;
    this.nyTimer = 0;
    this.nyServed = 0;
    this.nyDepositsTaken = 0;
    this.nyDrawers = [3, 3];
    this.nyPatrons = [];
    this.nySpawnTimer = 0.5;
    this.robberyBeatIdx = 0;
    this.playerX = 320;
    this.playerY = 200;
    this.playerFacingBack = false;
    this.walkTarget = null;
    this.vaultCash = WESTERN_START_CASH;
    this.deposits = 0;
    this.lentOut = 0;
    this.targetReservePct = 40;
    this.securityLevel = 0;
    this.townTrust = 38;
    this.townProsperity = 6;
    this.chartered = false;
    this.toldTruthToEvie = false;
    this.toldTruthToCole = false;
    this.residents = createInitialResidents();
    this.activeLoans = [];
    this.eveningLog = [];
    this.nextLoanId = 1;
    this.uiPaused = false;
    this.setToast('New York, 1855 — Click patrons or W1/W2 to take deposits. R refills drawers.', 6);
  }

  triggerRobberyNow(): void {
    this.phase = 'ny-robbery';
    this.robberyBeatIdx = 0;
    this.nyPatrons = [];
    this.onSfx?.('closing');
  }

  advanceRobberyBeat(): void {
    if (this.phase !== 'ny-robbery') return;
    this.robberyBeatIdx += 1;
    if (this.robberyBeatIdx >= ROBBERY_BEATS.length) {
      this.phase = 'westbound';
      this.onSfx?.('bell');
    } else {
      this.onSfx?.('click');
    }
  }

  arriveInSilverCreek(): void {
    this.phase = 'playing';
    this.zone = 'town';
    this.day = 1;
    this.clockSec = 0;
    this.vaultCash = WESTERN_START_CASH;
    this.playerX = 320;
    this.playerY = 200;
    this.walkTarget = null;
    this.setToast('Silver Creek — Only $35 in your pocket. Meet neighbors & find honest work!', 6.5);
    this.onSfx?.('bell');
  }

  /** Click/tap action during Act I New York rush. */
  handleNyClick(wx: number, wy: number): boolean {
    if (this.phase !== 'ny-rush') return false;
    // Click vault cage top-right
    if (wx >= 470 && wx <= 566 && wy >= 82 && wy <= 162) {
      return this.refillNyDrawers();
    }
    // Click either teller window or patron standing there
    const winIdx: 0 | 1 | null = Math.abs(wx - 216) <= 68 && wy >= 116 && wy <= 310 ? 0 : Math.abs(wx - 360) <= 68 && wy >= 116 && wy <= 310 ? 1 : null;
    if (winIdx === null) return false;
    return this.serveNyWindow(winIdx);
  }

  serveNyWindow(winIdx: 0 | 1): boolean {
    if (this.phase !== 'ny-rush') return false;
    if (this.nyDrawers[winIdx]! <= 0) {
      this.onSfx?.('grumble');
      this.setToast(`Window ${winIdx + 1} slips empty — click Vault or press R!`, 2.5);
      return false;
    }
    const line = this.nyPatrons.filter((p) => p.windowIdx === winIdx && !p.leaving).sort((a, b) => a.y - b.y);
    const front = line[0];
    if (!front) return false;
    this.nyDrawers[winIdx]! -= 1;
    this.nyServed += 1;
    this.nyDepositsTaken += front.amount;
    front.leaving = true;
    front.targetY = 330;
    this.onSfx?.('coin');
    return true;
  }

  refillNyDrawers(): boolean {
    if (this.phase !== 'ny-rush') return false;
    this.nyDrawers = [3, 3];
    this.onSfx?.('vault');
    this.setToast('Deposit slips & coin restocked at W1 & W2!', 2);
    return true;
  }

  enterZone(next: WorldZone): void {
    this.zone = next;
    this.walkTarget = null;
    if (next === 'town') {
      this.playerX = 320;
      this.playerY = 158;
      this.playerFacingBack = false;
      this.setToast('Main Street — tap any neighbor to talk, earn wages, or build trust.');
    } else {
      this.playerX = 320;
      this.playerY = 274;
      this.playerFacingBack = true;
      const visitors = this.getBankVisitors();
      if (visitors.length > 0) this.setToast(`${visitors[0]!.name} is waiting inside!`);
      else this.setToast(this.chartered ? 'Silver Creek Bank — check your Ledger or Vault.' : 'Old Bank Shack — earn trust & $250 to charter it!');
    }
  }

  getConversationChoices(r: ResidentProfile): ConversationChoice[] {
    const choices: ConversationChoice[] = [
      { id: 'talk', label: r.met ? 'Keep chatting' : 'Introduce yourself', kind: 'talk' },
    ];

    if (r.id === 'evie' && !this.toldTruthToEvie && r.met) {
      choices.push({ id: 'truth-ny', label: 'Tell the truth about New York', kind: 'truth' });
    }
    if (r.id === 'cole' && !this.toldTruthToCole && r.met) {
      choices.push({ id: 'truth-ny', label: 'Explain Hargrove’s frame-up', kind: 'truth' });
    }

    if (r.id === 'evie') {
      choices.push({ id: 'gossip-silas', label: 'Ask about Silas Vance', kind: 'gossip' });
    } else if (r.id === 'cole') {
      choices.push({ id: 'gossip-gus', label: 'Ask about Gus Miller', kind: 'gossip' });
      choices.push({ id: 'gossip-deeds', label: 'Check county deed book', kind: 'gossip' });
    }

    if (r.oddJob && !r.helpedToday && r.met) {
      choices.push({ id: 'work', label: r.oddJob.label, kind: 'work' });
    }

    if (!r.isClient && r.met) {
      choices.push({ id: 'invite', label: 'Invite to bank with us', kind: 'invite' });
    }

    if (r.communityProject && !r.communityProject.funded && r.met) {
      choices.push({
        id: 'project',
        label: `Back ${r.communityProject.title} ($${r.communityProject.cost})`,
        kind: 'project',
        disabled: this.vaultCash < r.communityProject.cost,
      });
    }

    if (r.loanOffer && !r.loanDeclined && r.locationZone === 'bank' && r.visitReason === 'loan') {
      choices.push({ id: 'loan', label: 'Review loan papers', kind: 'loan' });
    }

    return choices;
  }

  talkWith(residentId: string, choiceId: string): { reply: string; openLoanSheet?: boolean } {
    const r = this.getResident(residentId);
    if (!r) return { reply: '' };

    if (!r.met) {
      r.met = true;
      r.rapport = Math.min(100, r.rapport + 12);
      if (r.stage === 'stranger' && r.rapport >= 36) r.stage = 'acquaintance';
      r.journal.push(`Day ${this.day}: Met ${r.name}.`);
      return { reply: r.introQuote };
    }

    if (choiceId === 'truth-ny') {
      if (r.id === 'evie') {
        this.toldTruthToEvie = true;
        r.rapport = Math.min(100, r.rapport + 28);
        r.stage = r.isClient ? 'client' : 'acquaintance';
        this.townTrust = Math.min(100, this.townTrust + 8);
        r.journal.push('Day ' + this.day + ': Believed your story about Hargrove.');
        const silas = this.getResident('silas');
        if (silas) {
          silas.debts.known = true;
          silas.journal.push('Evie confirms Silas worked with Hargrove’s Manhattan syndicate!');
        }
        return {
          reply:
            'Thank you for looking me in the eye. Hargrove pulled the same trick in Albany three years back — and watch Silas Vance, I saw his name on one of Hargrove’s drafts!',
        };
      }
      if (r.id === 'cole') {
        this.toldTruthToCole = true;
        r.rapport = Math.min(100, r.rapport + 26);
        r.stage = r.isClient ? 'client' : 'acquaintance';
        this.townTrust = Math.min(100, this.townTrust + 6);
        r.journal.push('Day ' + this.day + ': Noted you had no warrant issued.');
        return {
          reply:
            'I checked the wire twice — no actual warrant carries your name, only Hargrove’s accusation. Keep your nose clean here and Silver Creek will give you a fair shake.',
        };
      }
    }

    if (choiceId === 'work' && r.oddJob && !r.helpedToday) {
      r.helpedToday = true;
      this.vaultCash += r.oddJob.pay;
      r.rapport = Math.min(100, r.rapport + 14);
      if (r.stage === 'stranger' && r.rapport >= 36) r.stage = 'acquaintance';
      this.townTrust = Math.min(100, this.townTrust + 2);
      r.journal.push(`Day ${this.day}: Earned $${r.oddJob.pay} helping out.`);
      this.onSfx?.('coin');
      return { reply: r.oddJob.reply };
    }

    if (choiceId === 'talk') {
      if (!r.chattedToday) {
        r.chattedToday = true;
        r.rapport = Math.min(100, r.rapport + 14);
        this.townTrust = Math.min(100, this.townTrust + 1);
      }
      if (r.stage === 'stranger' && r.rapport >= 36) r.stage = 'acquaintance';

      const line = r.chatLines[r.chatCursor % r.chatLines.length]!;
      r.chatCursor += 1;

      if (r.chatCursor === 1 && !r.income.known) r.income.known = true;
      else if (r.chatCursor === 2 && !r.assets.known) r.assets.known = true;
      else if (r.chatCursor === 3 && !r.debts.known) r.debts.known = true;

      if (r.loanOffer && !r.loanDeclined && !r.loanReadyToVisit && r.rapport >= 44) {
        r.loanReadyToVisit = true;
        r.visitingBank = true;
        r.visitReason = 'loan';
        r.locationZone = 'bank';
        r.activityLabel = 'Waiting inside Bank';
        r.journal.push(`Day ${this.day}: Headed into Bank for "${r.loanOffer.title}".`);
        this.setToast(`${r.name} stepped into the Bank to discuss a loan!`, 5.5);
        return { reply: `${line} Mind if I step into your bank shack shortly? I would like to put a proposal before you.` };
      }
      return { reply: line };
    }

    if (choiceId === 'gossip-silas') {
      const silas = this.getResident('silas');
      if (silas) {
        silas.debts.known = true;
        silas.journal.push('Evie: $420 unpaid drafts tied to Hargrove’s circle.');
      }
      return {
        reply: 'Virginia City wired back: Silas Vance left $420 in unpaid drafts — and his co-signer was Mr. Hargrove of New York!',
      };
    }

    if (choiceId === 'gossip-gus') {
      const gus = this.getResident('gus');
      if (gus) {
        gus.debts.known = true;
        gus.journal.push('Cole: Gus owes $140 at Boone Dry Goods.');
      }
      return { reply: 'Gus is honest enough, just careless with chalk. He still owes Clara Boone $140 for powder and beans.' };
    }

    if (choiceId === 'gossip-deeds') {
      const silas = this.getResident('silas');
      if (silas) {
        silas.assets.known = true;
        silas.journal.push('Cole: NO land deed recorded for Silas Vance.');
      }
      return { reply: 'County book is plain: Martha holds 40 acres free and clear. Silas Vance owns zero acres in this township.' };
    }

    if (choiceId === 'invite') {
      const needed = r.id === 'silas' ? 28 : r.id === 'martha' ? 48 : 38;
      if (r.rapport < needed) {
        return { reply: r.inviteTooSoonQuote };
      }
      r.isClient = true;
      r.stage = 'client';
      const opening = r.depositWeekly;
      r.accountBalance += opening;
      this.deposits += opening;
      this.vaultCash += opening;
      this.townTrust = Math.min(100, this.townTrust + 4);
      r.journal.push(`Day ${this.day}: Opened account (+$${opening}).`);
      this.onSfx?.('coin');
      return { reply: r.inviteReadyQuote };
    }

    if (choiceId === 'project' && r.communityProject && !r.communityProject.funded) {
      if (this.vaultCash < r.communityProject.cost) return { reply: `Need $${r.communityProject.cost} in your vault.` };
      this.vaultCash -= r.communityProject.cost;
      r.communityProject.funded = true;
      this.townProsperity += 18;
      this.townTrust = Math.min(100, this.townTrust + 10);
      for (const n of this.residents) n.rapport = Math.min(100, n.rapport + 10);
      this.onSfx?.('bell');
      return { reply: 'Bless you! Main Street will remember you investing what little you had in Silver Creek.' };
    }

    if (choiceId === 'loan') {
      return { reply: 'Here are my honest papers for you to read over.', openLoanSheet: true };
    }

    return { reply: r.chatLines[0]! };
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
      return { ok: true, note: 'Understood. A cautious banker keeps his vault intact.' };
    }

    if (this.vaultCash < offer.amount) {
      return { ok: false, note: `Short on vault cash (need $${offer.amount}).` };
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
    this.onSfx?.(mode === 'secured' ? 'vault' : 'coin');
    r.journal.push(`Day ${this.day}: Issued ${mode === 'secured' ? 'secured ' : ''}$${offer.amount} note.`);
    return {
      ok: true,
      note:
        mode === 'secured'
          ? `Putting ${offer.collateral.toLowerCase()} on record keeps everything square.`
          : 'You have my word on it, friend.',
    };
  }

  update(dt: number, moveDx: number, moveDy: number): void {
    if (this.toastTimer > 0) this.toastTimer = Math.max(0, this.toastTimer - dt);

    // Act I: Brisk playable New York City corporate rush!
    if (this.phase === 'ny-rush') {
      if (this.uiPaused) return;
      this.nyTimer += dt;
      this.nySpawnTimer -= dt;
      if (this.nySpawnTimer <= 0 && this.nyPatrons.filter((p) => !p.leaving).length < 6) {
        const w: 0 | 1 = this.nyPatrons.filter((p) => p.windowIdx === 0 && !p.leaving).length <=
          this.nyPatrons.filter((p) => p.windowIdx === 1 && !p.leaving).length
          ? 0
          : 1;
        const lineLen = this.nyPatrons.filter((p) => p.windowIdx === w && !p.leaving).length;
        const kinds: CharacterArchetype[] = ['prospector', 'rancher', 'lady', 'banker'];
        this.nyPatrons.push({
          id: this.nyNextId++,
          kind: kinds[this.nyNextId % kinds.length]!,
          windowIdx: w,
          x: w === 0 ? 216 : 360,
          y: 320,
          targetY: 204 + lineLen * 32,
          amount: 45 + (this.nyNextId % 4) * 15,
          patience: 10,
          maxPatience: 10,
          leaving: false,
        });
        this.nySpawnTimer = 2.0;
      }

      const next: NyPatron[] = [];
      for (const p of this.nyPatrons) {
        const dy = p.targetY - p.y;
        const speed = p.leaving ? 105 : 75;
        if (Math.abs(dy) <= speed * dt) p.y = p.targetY;
        else p.y += Math.sign(dy) * speed * dt;
        if (p.leaving && p.y >= 324) continue;
        next.push(p);
      }
      this.nyPatrons = next;

      // Update queue spacing
      for (const w of [0, 1] as const) {
        const line = this.nyPatrons.filter((p) => p.windowIdx === w && !p.leaving);
        line.forEach((p, idx) => {
          p.targetY = 204 + idx * 32;
        });
      }

      if (this.nyTimer >= NY_SHIFT_SEC) {
        this.triggerRobberyNow();
      }
      return;
    }

    if (this.phase !== 'playing' || this.uiPaused) return;

    this.clockSec += dt;
    if (this.clockSec >= DAY_LENGTH_SEC) {
      this.endDay();
      return;
    }

    const progress = this.getDayProgress();

    // Silas visits the shack midday to tempt you with a quick bond!
    const silas = this.getResident('silas');
    if (silas && silas.loanOffer && !silas.loanDeclined && !silas.visitingBank && progress >= 0.3 && progress <= 0.72) {
      silas.visitingBank = true;
      silas.visitReason = 'loan';
      silas.locationZone = 'bank';
      silas.activityLabel = 'Waiting inside Bank';
      this.setToast('Silas Vance stepped into your bank shack with a pitch!', 5.5);
    }

    // Move townsfolk along their daily schedules
    for (const r of this.residents) {
      if (r.locationZone === 'bank' && r.visitingBank) {
        r.isMoving = false;
        r.facingBack = true;
        continue;
      }
      const sched = ROUTINE_SCHEDULES[r.id];
      const stop = sched.find((s) => progress <= s.until) ?? sched[sched.length - 1]!;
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
      if (dist <= 5) this.walkTarget = null;
      else {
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
      r.helpedToday = false;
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
        detail: `${this.getClientsCount()} neighbor${this.getClientsCount() === 1 ? '' : 's'} brought silver to your vault.`,
        cashDelta: depSum,
      });
    } else {
      log.push({
        heading: 'Empty Vault Box',
        detail: 'Help neighbors on Main Street to earn coin and win your first accounts.',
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
          r.journal.push(`Day ${nextDay}: Repaid "${loan.title}" (+$${payout}).`);
        }
        log.push({ heading: `${loan.residentName} Repaid`, detail: loan.outcomeNoteRepay, cashDelta: payout });
      } else {
        const recovered = loan.secured ? Math.min(loan.principal, loan.collateralValue) : 0;
        this.vaultCash += recovered;
        if (r) r.journal.push(`Day ${nextDay}: Trouble on "${loan.title}".`);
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
      version: 3,
      phase: this.phase,
      zone: this.zone,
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
      chartered: this.chartered,
      toldTruthToEvie: this.toldTruthToEvie,
      toldTruthToCole: this.toldTruthToCole,
      robberyBeatIdx: this.robberyBeatIdx,
      nyDepositsTaken: this.nyDepositsTaken,
      nyServed: this.nyServed,
      residents: this.residents.map((r) => ({
        ...r,
        income: { ...r.income },
        assets: { ...r.assets },
        debts: { ...r.debts },
        chatLines: [...r.chatLines],
        journal: [...r.journal],
        oddJob: r.oddJob ? { ...r.oddJob } : undefined,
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
    if (s.version !== 3 || !Array.isArray(s.residents) || s.residents.length === 0) return false;
    this.phase =
      s.phase === 'ny-rush' || s.phase === 'ny-robbery' || s.phase === 'westbound' || s.phase === 'eveningSummary'
        ? s.phase
        : 'playing';
    this.zone = s.zone === 'bank' ? 'bank' : 'town';
    this.day = typeof s.day === 'number' ? s.day : 1;
    this.clockSec = typeof s.clockSec === 'number' ? s.clockSec : 0;
    this.playerX = typeof s.playerX === 'number' ? s.playerX : 320;
    this.playerY = typeof s.playerY === 'number' ? s.playerY : 200;
    this.vaultCash = typeof s.vaultCash === 'number' ? s.vaultCash : WESTERN_START_CASH;
    this.deposits = typeof s.deposits === 'number' ? s.deposits : 0;
    this.lentOut = typeof s.lentOut === 'number' ? s.lentOut : 0;
    this.targetReservePct = typeof s.targetReservePct === 'number' ? s.targetReservePct : 40;
    this.securityLevel = typeof s.securityLevel === 'number' ? s.securityLevel : 0;
    this.townTrust = typeof s.townTrust === 'number' ? s.townTrust : 38;
    this.townProsperity = typeof s.townProsperity === 'number' ? s.townProsperity : 6;
    this.chartered = Boolean(s.chartered);
    this.toldTruthToEvie = Boolean(s.toldTruthToEvie);
    this.toldTruthToCole = Boolean(s.toldTruthToCole);
    this.robberyBeatIdx = typeof s.robberyBeatIdx === 'number' ? s.robberyBeatIdx : 0;
    this.nyDepositsTaken = typeof s.nyDepositsTaken === 'number' ? s.nyDepositsTaken : 0;
    this.nyServed = typeof s.nyServed === 'number' ? s.nyServed : 0;
    this.residents = s.residents;
    this.activeLoans = Array.isArray(s.activeLoans) ? s.activeLoans : [];
    this.eveningLog = Array.isArray(s.eveningLog) ? s.eveningLog : [];
    this.nextLoanId = typeof s.nextLoanId === 'number' ? s.nextLoanId : 1;
    this.toastTimer = 0;
    return true;
  }
}
