import type { CharacterArchetype } from '../core/render/sprites.ts';

export type WorldZone = 'bank' | 'town';
export type RelationshipStage = 'stranger' | 'acquaintance' | 'client' | 'ally';
export type GamePhase = 'playing' | 'eveningSummary';

export interface FactField {
  known: boolean;
  label: string;
  hint: string; // shown while unknown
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

export interface ResidentProfile {
  id: string;
  name: string;
  role: string;
  locationLabel: string;
  kind: CharacterArchetype;
  townX: number;
  townY: number;
  bankSpotX: number;
  bankSpotY: number;
  introQuote: string;
  chatQuote: string;
  inviteReadyQuote: string;
  inviteTooSoonQuote: string;
  standing: string; // qualitative reputation (no fake % odds!)
  income: FactField;
  assets: FactField;
  debts: FactField;
  secretNote: string;
  secretRevealed: boolean;
  rapport: number; // 0..100 (earned through town visits, honesty & backing)
  stage: RelationshipStage;
  isClient: boolean;
  accountBalance: number;
  depositWeekly: number;
  met: boolean;
  chattedToday: boolean;
  visitingBank: boolean;
  visitReason: 'none' | 'deposit' | 'withdraw' | 'loan';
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
  effect: 'calm' | 'dry' | 'stagecoach' | 'harvest' | 'rumor';
}

export interface EveningLogEntry {
  heading: string;
  detail: string;
  cashDelta?: number;
}

export interface BankBuildingRect {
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

export const DAY_LENGTH_SEC = 120; // Calm ~2-minute day (9:00 AM to 5:00 PM)
export const START_HOUR = 9;
export const END_HOUR = 17;
export const STARTING_CAPITAL = 650;

export const TOWN_BUILDINGS: readonly BankBuildingRect[] = [
  {
    id: 'bank',
    name: 'SILVER CREEK BANK',
    x: 256,
    y: 52,
    w: 128,
    h: 82,
    doorX: 320,
    doorY: 134,
    roofColor: '#4e3324',
    wallColor: '#e5d4b6',
  },
  {
    id: 'goods',
    name: 'BOONE DRY GOODS',
    x: 34,
    y: 66,
    w: 108,
    h: 68,
    doorX: 88,
    doorY: 134,
    roofColor: '#6d392e',
    wallColor: '#c9a67d',
  },
  {
    id: 'assay',
    name: 'GORGE ASSAY',
    x: 152,
    y: 72,
    w: 92,
    h: 62,
    doorX: 198,
    doorY: 134,
    roofColor: '#595149',
    wallColor: '#b39574',
  },
  {
    id: 'gazette',
    name: 'CREEK GAZETTE',
    x: 398,
    y: 70,
    w: 98,
    h: 64,
    doorX: 447,
    doorY: 134,
    roofColor: '#364d63',
    wallColor: '#d9cbb3',
  },
  {
    id: 'sheriff',
    name: 'SHERIFF OFFICE',
    x: 506,
    y: 68,
    w: 96,
    h: 66,
    doorX: 554,
    doorY: 134,
    roofColor: '#4a433d',
    wallColor: '#b8946e',
  },
  {
    id: 'ranch',
    name: 'CALDWELL BARN',
    x: 48,
    y: 254,
    w: 112,
    h: 72,
    doorX: 104,
    doorY: 254,
    roofColor: '#7a2c30',
    wallColor: '#ad784c',
  },
];

const DAILY_RUMORS: readonly DayRumor[] = [
  {
    day: 1,
    headline: 'First Ledger Open in Silver Creek',
    body: 'Townsfolk still keep coins in floorboard tins. Walk Main Street, listen before pitching, and earn trust the honest way.',
    effect: 'calm',
  },
  {
    day: 2,
    headline: 'Freight Wagons Late Over the Pass',
    body: 'Storekeepers are waiting on flour shipments; keep some cash liquid in the Vault in case depositors need short-term coin.',
    effect: 'stagecoach',
  },
  {
    day: 3,
    headline: 'Thin Quartz Vein Reported at Red Gorge',
    body: 'Prospectors are noisy about strikes, yet Sheriff Cole reminds lenders to check unpaid store tabs before advancing cash.',
    effect: 'dry',
  },
  {
    day: 4,
    headline: 'Rail Surveyors Seen Near Creek Bend',
    body: 'A well-dressed agent named Silas Vance is touting quick bonds. Stop by the Gazette or Sheriff Office to inspect county records.',
    effect: 'rumor',
  },
  {
    day: 5,
    headline: 'Strong Autumn Cattle Prices',
    body: 'Buyers from Carson City are paying fair silver on the hoof. Homestead ranches with sturdy corrals look steady.',
    effect: 'harvest',
  },
];

function createInitialResidents(): ResidentProfile[] {
  return [
    {
      id: 'clara',
      name: 'Clara Boone',
      role: 'Dry Goods & Mill Owner',
      locationLabel: 'Boone Dry Goods',
      kind: 'lady',
      townX: 90,
      townY: 162,
      bankSpotX: 256,
      bankSpotY: 196,
      introQuote: 'Morning, banker. Silver Creek has seen two fast-talking money men come and go. Prove you care about the town first.',
      chatQuote: 'My dry goods counter moves steady staples — flour, nails, coffee. Winters test anyone who keeps thin shelves.',
      inviteReadyQuote: 'You have shown up and listened. I will move my shop drawer over to your vault.',
      inviteTooSoonQuote: 'Let us talk a little longer first. A shopkeeper does not hand over her till to a stranger.',
      standing: 'Respected pillar · Pays suppliers promptly',
      income: { known: false, label: '$105–$130 / week (staples)', hint: 'Chat with Clara to learn shop receipts' },
      assets: { known: true, label: 'Timber shop, stock & freight wagon (~$620)', hint: '' },
      debts: { known: false, label: '$90 wholesale flour note (current)', hint: 'Ask Clara or check with Evie' },
      secretNote: 'Clara keeps six months of roof repairs saved privately; rarely late on a single bill.',
      secretRevealed: false,
      rapport: 28,
      stage: 'stranger',
      isClient: false,
      accountBalance: 0,
      depositWeekly: 65,
      met: false,
      chattedToday: false,
      visitingBank: false,
      visitReason: 'none',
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
        desc: 'Shared dry-goods awning helps every freight wagon unload smoothly (+trust across Main Street).',
        funded: false,
      },
    },
    {
      id: 'gus',
      name: 'Gus Miller',
      role: 'Red Gorge Prospector',
      locationLabel: 'Gorge Assay',
      kind: 'prospector',
      townX: 198,
      townY: 162,
      bankSpotX: 320,
      bankSpotY: 196,
      introQuote: 'Name is Gus! Folks call me loud, sure, but I know every creek bed north of the ridge.',
      chatQuote: 'Sometimes I hit $140 of dust in a week, sometimes just blisters and river mud. That is mining life.',
      inviteReadyQuote: 'All right, friend — I would rather stash my nuggets in iron than under a pine stump.',
      inviteTooSoonQuote: 'My dust stays in my saddlebag till I know you will not freeze me out on a dry week.',
      standing: 'Liked dreamer · Uneven paydays',
      income: { known: false, label: 'Wild swings ($10–$160 / week)', hint: 'Chat with Gus about assay yields' },
      assets: { known: true, label: 'Creek claim lease, mule & ore cart (~$180)', hint: '' },
      debts: { known: false, label: '$140 unpaid tab at Boone Dry Goods', hint: 'Ask Sheriff Cole or Clara about his credit' },
      secretNote: 'Sheriff Cole notes Gus already owes Clara $140 for powder & beans from last month.',
      secretRevealed: false,
      rapport: 22,
      stage: 'stranger',
      isClient: false,
      accountBalance: 0,
      depositWeekly: 35,
      met: false,
      chattedToday: false,
      visitingBank: false,
      visitReason: 'none',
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
    },
    {
      id: 'martha',
      name: 'Martha Caldwell',
      role: 'Homestead Rancher',
      locationLabel: 'Caldwell Barn',
      kind: 'rancher',
      townX: 112,
      townY: 232,
      bankSpotX: 384,
      bankSpotY: 196,
      introQuote: 'Do not mistake quiet for idle. If you walked down from Main Street to shake hands, I am listening.',
      chatQuote: 'Eighteen head of cattle need sturdy fence before first frost. I sell straight to Carson buyers every autumn.',
      inviteReadyQuote: 'Fair dealing earns loyalty. I will bring my ranch receipts to Silver Creek Bank.',
      inviteTooSoonQuote: 'Keep tending town steady. I move my silver after I see how you treat neighbors.',
      standing: 'Quiet & dependable · Long family roots',
      income: { known: false, label: '$140–$170 / week (seasonal beef/hay)', hint: 'Chat with Martha near the barn' },
      assets: { known: false, label: '40 fenced acres, barn & 18 cattle (~$950)', hint: 'Ask Martha about her homestead' },
      debts: { known: true, label: '$0 — owns land outright', hint: '' },
      secretNote: 'Owns her spread free and clear with zero county liens; conservative borrower.',
      secretRevealed: false,
      rapport: 24,
      stage: 'stranger',
      isClient: false,
      accountBalance: 0,
      depositWeekly: 85,
      met: false,
      chattedToday: false,
      visitingBank: false,
      visitReason: 'none',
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
    },
    {
      id: 'evie',
      name: 'Evie Hart',
      role: 'Gazette Editor & Postmaster',
      locationLabel: 'Creek Gazette',
      kind: 'lady',
      townX: 446,
      townY: 162,
      bankSpotX: 288,
      bankSpotY: 196,
      introQuote: 'Every letter, deed, and rumor passes across my printing desk. Ask kindly and I share what is public record.',
      chatQuote: 'Folks trust a banker who reads more than coin stacks. Want to check county news on any neighbor?',
      inviteReadyQuote: 'A small town paper needs a safe place for subscription silver. Count me in.',
      inviteTooSoonQuote: 'Win me over with straight dealings first, and I will gladly bank the press receipts.',
      standing: 'Well-connected · Sharp memory',
      income: { known: true, label: '$75 / week (press & post office)', hint: '' },
      assets: { known: true, label: 'Cast-iron press & leased office (~$310)', hint: '' },
      debts: { known: true, label: '$40 paper-stock balance (current)', hint: '' },
      secretNote: 'Evie can reveal hidden debts on Gus and unrecorded liens on Silas when you ask around.',
      secretRevealed: false,
      rapport: 32,
      stage: 'stranger',
      isClient: false,
      accountBalance: 0,
      depositWeekly: 45,
      met: false,
      chattedToday: false,
      visitingBank: false,
      visitReason: 'none',
      journal: [],
      loanOffer: null,
      loanDeclined: false,
    },
    {
      id: 'cole',
      name: 'Sheriff Cole',
      role: 'Town Marshal',
      locationLabel: 'Sheriff Office',
      kind: 'sheriff',
      townX: 552,
      townY: 162,
      bankSpotX: 416,
      bankSpotY: 196,
      introQuote: 'Keep your doors bolted at dusk and your ledger honest. I keep an eye on strangers drifting off the stage.',
      chatQuote: 'Good banking keeps half my fights off Main Street. Let me know if you want county liens checked.',
      inviteReadyQuote: 'Town tax stipend can sit in your iron vault if you keep honest reserves.',
      inviteTooSoonQuote: 'Show me your vault stays funded when rumors fly, then we will talk county funds.',
      standing: 'Stern & fair · County authority',
      income: { known: true, label: '$80 / week (county marshal stipend)', hint: '' },
      assets: { known: true, label: 'Horse, saddle & modest cottage (~$280)', hint: '' },
      debts: { known: true, label: '$0', hint: '' },
      secretNote: 'Cole tracks unpaid store tabs and keeps county watch on traveling rail speculators.',
      secretRevealed: false,
      rapport: 30,
      stage: 'stranger',
      isClient: false,
      accountBalance: 0,
      depositWeekly: 50,
      met: false,
      chattedToday: false,
      visitingBank: false,
      visitReason: 'none',
      journal: [],
      loanOffer: null,
      loanDeclined: false,
    },
    {
      id: 'silas',
      name: 'Silas Vance',
      role: 'Railroad Land Speculator',
      locationLabel: 'Main Street Boardwalk',
      kind: 'banker',
      townX: 392,
      townY: 228,
      bankSpotX: 352,
      bankSpotY: 196,
      introQuote: 'Ah, a fellow man of vision! Silver Creek sits smack on the future spur — fortunes await bold credit.',
      chatQuote: 'Paperwork slows progress, friend. Between us, big money never waits on county clerks.',
      inviteReadyQuote: 'Gladly! I move large drafts through town now and then.',
      inviteTooSoonQuote: 'Think bigger, banker. Reach back out once you are ready to move real sums.',
      standing: 'Flashy newcomer · Unverified references',
      income: { known: false, label: 'Irregular broker commissions (unverified)', hint: 'Ask Evie or Sheriff Cole about Silas' },
      assets: { known: false, label: 'No deed recorded in Silver Creek county book', hint: 'Check with Sheriff Cole before lending!' },
      debts: { known: false, label: '$420 unpaid drafts in Virginia City', hint: 'Ask Evie at the Creek Gazette!' },
      secretNote: 'County records show NO land deed under Silas Vance and unpaid drafts back east.',
      secretRevealed: false,
      rapport: 18,
      stage: 'stranger',
      isClient: false,
      accountBalance: 0,
      depositWeekly: 20,
      met: false,
      chattedToday: false,
      visitingBank: false,
      visitReason: 'none',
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
    },
  ];
}

export interface GameSnapshot {
  version: 1;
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
 * Pure TypeScript core state for the synthesized Silver Creek vertical slice.
 * Combines P0's walkable banker feel, P1's day timer with pause-on-menu/decision,
 * P2's deep human-profile lending (zero fake % odds!), and quiet background economy/security.
 */
export class SilverCreekGame {
  zone: WorldZone = 'bank';
  phase: GamePhase = 'playing';
  day = 1;
  clockSec = 0; // 0..DAY_LENGTH_SEC

  // Walkable player banker
  playerX = 320;
  playerY = 212;
  playerFacingBack = false;
  playerStep = 0;
  walkTarget: { x: number; y: number } | null = null;

  // Bank ledger (calm, transparent — no arcade spam!)
  vaultCash = STARTING_CAPITAL;
  deposits = 0;
  lentOut = 0;
  targetReservePct = 40;
  securityLevel = 0; // 0 = Door Bolt, 1 = Watchman ($20/day), 2 = Deputy ($40/day)
  townTrust = 52;
  townProsperity = 10;

  residents: ResidentProfile[] = createInitialResidents();
  activeLoans: ActiveLoan[] = [];
  eveningLog: EveningLogEntry[] = [];
  private nextLoanId = 1;

  // Auto-pause flag set cleanly whenever any dossier or ledger UI is open
  uiPaused = false;

  toastText = 'Walk to the South Door (or tap Go Town) to meet Silver Creek residents!';
  toastTimer = 6.0;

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

  getActualReservePct(): number {
    if (this.deposits <= 0) return 100;
    return Math.min(100, Math.round((this.vaultCash / this.deposits) * 100));
  }

  getResident(id: string): ResidentProfile | null {
    return this.residents.find((r) => r.id === id) ?? null;
  }

  setToast(text: string, seconds = 4.2): void {
    this.toastText = text;
    this.toastTimer = seconds;
  }

  reset(): void {
    this.zone = 'bank';
    this.phase = 'playing';
    this.day = 1;
    this.clockSec = 0;
    this.playerX = 320;
    this.playerY = 212;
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
    this.setToast('Welcome to Silver Creek Bank. Step outside to meet your neighbors!', 5.5);
  }

  enterZone(next: WorldZone): void {
    this.zone = next;
    this.walkTarget = null;
    if (next === 'town') {
      this.playerX = 320;
      this.playerY = 152;
      this.playerFacingBack = false;
      this.setToast('Main Street — tap or walk up to any neighbor to talk & learn their story.');
    } else {
      this.playerX = 320;
      this.playerY = 278;
      this.playerFacingBack = true;
      this.setToast('Silver Creek Bank — check the Ledger, Vault, or visiting clients.');
    }
  }

  /** Deep chat interaction: reveals real facts about the resident — and Evie/Cole reveal neighbor records! */
  chatWith(residentId: string): string {
    const r = this.getResident(residentId);
    if (!r) return '';
    r.met = true;

    const notes: string[] = [];
    if (!r.chattedToday) {
      r.chattedToday = true;
      r.rapport = Math.min(100, r.rapport + 18);
      if (r.stage === 'stranger' && r.rapport >= 38) r.stage = 'acquaintance';
      this.townTrust = Math.min(100, this.townTrust + 1);
    }

    // Reveal one unknown personal field on every sincere chat
    if (!r.income.known) {
      r.income.known = true;
      notes.push(`Learned income: ${r.income.label}.`);
    } else if (!r.assets.known) {
      r.assets.known = true;
      notes.push(`Verified assets: ${r.assets.label}.`);
    } else if (!r.debts.known) {
      r.debts.known = true;
      notes.push(`Learned debts: ${r.debts.label}.`);
    }

    // Evie Hart & Sheriff Cole share county/town facts about neighbors!
    if (r.id === 'evie') {
      const silas = this.getResident('silas');
      if (silas && !silas.debts.known) {
        silas.debts.known = true;
        silas.secretRevealed = true;
        silas.journal.push('Evie’s Gazette clip: $420 unpaid drafts in Virginia City.');
        notes.push('Evie slipped you a Virginia City clipping about Silas Vance’s unpaid drafts!');
      } else {
        const clara = this.getResident('clara');
        if (clara && !clara.debts.known) {
          clara.debts.known = true;
          clara.journal.push('Evie confirmed Clara’s $90 flour note is paid on schedule.');
          notes.push('Evie confirms Clara Boone pays every supplier note on time.');
        } else {
          notes.push(`Today’s Gazette note: ${this.getCurrentRumor().headline}.`);
        }
      }
    }

    if (r.id === 'cole') {
      const gus = this.getResident('gus');
      const silas = this.getResident('silas');
      if (gus && !gus.debts.known) {
        gus.debts.known = true;
        gus.secretRevealed = true;
        gus.journal.push('Sheriff Cole warned Gus owes $140 at Boone Dry Goods.');
        notes.push('Cole mentioned Gus Miller still carries a $140 unpaid tab at Boone Dry Goods.');
      } else if (silas && !silas.assets.known) {
        silas.assets.known = true;
        silas.secretRevealed = true;
        silas.journal.push('County clerk check: NO land deed recorded for Silas Vance.');
        notes.push('Cole checked the county deed book: Silas Vance owns NO land in Silver Creek!');
      } else {
        notes.push('Cole nods: "Main Street looks calm. Watch your reserve ratio if rumors pick up."');
      }
    }

    if (notes.length === 0) {
      notes.push(r.chatQuote);
    }

    const summary = notes.join(' ');
    r.journal.push(`Day ${this.day}: ${summary}`);
    if (r.journal.length > 5) r.journal.shift();
    return summary;
  }

  /** Ask a townsperson to open an account — earned through real rapport, never instant! */
  inviteToBank(residentId: string): { ok: boolean; note: string } {
    const r = this.getResident(residentId);
    if (!r) return { ok: false, note: 'Resident not found.' };
    if (r.isClient) return { ok: false, note: `${r.name} already banks with you.` };

    const needed = r.id === 'silas' ? 28 : r.id === 'martha' ? 50 : 42;
    if (r.rapport < needed) {
      r.journal.push(`Day ${this.day}: Declined invite — asked to build trust first.`);
      return { ok: false, note: r.inviteTooSoonQuote };
    }

    r.isClient = true;
    r.stage = 'client';
    const opening = r.depositWeekly;
    r.accountBalance += opening;
    this.deposits += opening;
    this.vaultCash += opening;
    this.townTrust = Math.min(100, this.townTrust + 3);
    r.visitingBank = true;
    r.visitReason = 'deposit';
    r.journal.push(`Day ${this.day}: Opened account (+$${opening} opening deposit).`);
    return { ok: true, note: `${r.inviteReadyQuote} (+$${opening} opening deposit!)` };
  }

  /** Approve or counter-secure a resident’s loan based purely on human & financial fundamentals. */
  decideLoan(residentId: string, mode: 'approve' | 'secured' | 'decline'): { ok: boolean; note: string } {
    const r = this.getResident(residentId);
    if (!r || !r.loanOffer) return { ok: false, note: 'No open loan proposal.' };
    const offer = r.loanOffer;

    if (mode === 'decline') {
      r.loanDeclined = true;
      r.rapport = Math.max(0, r.rapport - (offer.outcomeType === 'risky' ? 2 : 10));
      r.journal.push(`Day ${this.day}: Declined "${offer.title}".`);
      return { ok: true, note: `Declined "${offer.title}". Your vault cash stays protected.` };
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
    if (r.rapport >= 78) r.stage = 'ally';
    r.loanOffer = null;
    r.journal.push(
      `Day ${this.day}: ${mode === 'secured' ? 'Issued secured' : 'Issued'} $${offer.amount} for "${offer.title}" (due Day ${this.day + offer.termDays}).`,
    );
    return {
      ok: true,
      note: `Extended $${offer.amount} to ${r.name} (${mode === 'secured' ? `collateralized by ${offer.collateral}` : 'unsecured handshake'}).`,
    };
  }

  fundCommunityProject(residentId: string): { ok: boolean; note: string } {
    const r = this.getResident(residentId);
    if (!r || !r.communityProject || r.communityProject.funded) return { ok: false, note: 'Project unavailable.' };
    if (this.vaultCash < r.communityProject.cost) return { ok: false, note: `Need $${r.communityProject.cost} in Vault.` };

    this.vaultCash -= r.communityProject.cost;
    r.communityProject.funded = true;
    this.townProsperity += 18;
    this.townTrust = Math.min(100, this.townTrust + 9);
    for (const neighbor of this.residents) {
      neighbor.rapport = Math.min(100, neighbor.rapport + 10);
    }
    r.journal.push(`Day ${this.day}: Backed "${r.communityProject.title}" ($${r.communityProject.cost}).`);
    return { ok: true, note: `Funded "${r.communityProject.title}"! Silver Creek neighbors appreciate your investment.` };
  }

  /** Advance movement & calm day clock (auto-pauses when uiPaused is true!). */
  update(dt: number, moveDx: number, moveDy: number): void {
    if (this.toastTimer > 0) this.toastTimer = Math.max(0, this.toastTimer - dt);
    if (this.phase !== 'playing' || this.uiPaused) return;

    // Day timer ticks steadily only while actively playing (no order-queuing pause cheese)
    this.clockSec += dt;
    if (this.clockSec >= DAY_LENGTH_SEC) {
      this.endDay();
      return;
    }

    // Player movement: keyboard cancels click-to-walk target
    let dx = moveDx;
    let dy = moveDy;
    if (dx !== 0 || dy !== 0) {
      this.walkTarget = null;
    } else if (this.walkTarget) {
      const tx = this.walkTarget.x - this.playerX;
      const ty = this.walkTarget.y - this.playerY;
      const dist = Math.hypot(tx, ty);
      if (dist <= 6) {
        this.walkTarget = null;
      } else {
        dx = tx / dist;
        dy = ty / dist;
      }
    }

    if (dx !== 0 || dy !== 0) {
      const speed = 112;
      let nx = this.playerX + dx * speed * dt;
      let ny = this.playerY + dy * speed * dt;

      if (this.zone === 'bank') {
        nx = Math.max(96, Math.min(544, nx));
        ny = Math.max(174, Math.min(296, ny));
      } else {
        nx = Math.max(30, Math.min(610, nx));
        ny = Math.max(140, Math.min(266, ny));
      }

      this.playerFacingBack = dy < -0.15;
      this.playerX = nx;
      this.playerY = ny;
      this.playerStep += dt * 9;

      // Walking right into the bank doorway transitions naturally
      if (this.zone === 'bank' && this.playerY >= 290 && Math.abs(this.playerX - 320) <= 28 && dy > 0.2) {
        this.enterZone('town');
      } else if (this.zone === 'town' && this.playerY <= 144 && Math.abs(this.playerX - 320) <= 26 && dy < -0.2) {
        this.enterZone('bank');
      }
    }
  }

  endDay(): void {
    const log: EveningLogEntry[] = [];
    const nextDay = this.day + 1;

    // 1. Security upkeep
    const secCost = this.securityLevel === 2 ? 40 : this.securityLevel === 1 ? 20 : 0;
    if (secCost > 0) {
      const paid = Math.min(this.vaultCash, secCost);
      this.vaultCash -= paid;
      log.push({ heading: 'Watch & Security', detail: `Paid town watch upkeep.`, cashDelta: -paid });
    }

    // 2. Client deposits (steady rewards for earning real accounts!)
    let depSum = 0;
    for (const r of this.residents) {
      r.chattedToday = false;
      r.visitingBank = false;
      r.visitReason = 'none';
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
        detail: 'No residents hold accounts yet. Build trust out on Main Street to earn steady deposits.',
      });
    }

    // 3. Settle maturing loans based on REAL borrower fundamentals (zero random coin flips!)
    const dueNow = this.activeLoans.filter((l) => l.dueDay <= nextDay);
    this.activeLoans = this.activeLoans.filter((l) => l.dueDay > nextDay);
    for (const loan of dueNow) {
      const r = this.getResident(loan.residentId);
      const prosperityHelps = this.townProsperity >= 22;
      const repays = loan.outcomeType === 'solid' || (loan.outcomeType === 'tight' && (prosperityHelps || loan.secured));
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

    // 4. Tomorrow’s client visits
    for (const r of this.residents) {
      if (r.isClient && !r.visitingBank && nextDay % 2 === 0) {
        r.visitingBank = true;
        r.visitReason = 'deposit';
      }
    }

    this.eveningLog = log;
    this.day = nextDay;
    this.clockSec = 0;
    this.phase = 'eveningSummary';
  }

  startNextMorning(): void {
    this.phase = 'playing';
    this.zone = 'bank';
    this.playerX = 320;
    this.playerY = 212;
    this.walkTarget = null;
    this.setToast(`Day ${this.day}: ${this.getCurrentRumor().headline}`, 5.5);
  }

  toSnapshot(): GameSnapshot {
    return {
      version: 1,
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
    if (s.version !== 1 || !Array.isArray(s.residents) || s.residents.length === 0) return false;
    this.zone = s.zone === 'town' ? 'town' : 'bank';
    this.phase = s.phase === 'eveningSummary' ? 'eveningSummary' : 'playing';
    this.day = typeof s.day === 'number' ? s.day : 1;
    this.clockSec = typeof s.clockSec === 'number' ? s.clockSec : 0;
    this.playerX = typeof s.playerX === 'number' ? s.playerX : 320;
    this.playerY = typeof s.playerY === 'number' ? s.playerY : 212;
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
