import { SeededRng } from '../../core/engine/prng.ts';
import type { CharacterArchetype } from '../../core/render/sprites.ts';

export type DecisionType = 'approve' | 'counter' | 'reject';
export type RelationshipTier = 'slighted' | 'neutral' | 'warm' | 'trusted';
export type DeskPhase = 'appointment' | 'dayReport' | 'summary';

export interface Townsperson {
  id: string;
  name: string;
  role: string;
  kind: CharacterArchetype;
  trust: number; // -2 to +3
  loansApproved: number;
  loansRepaid: number;
  loansDefaulted: number;
  timesRejected: number;
  lastMemory: string;
  allied: boolean;
}

export interface LoanOffer {
  id: number;
  day: number;
  personId: string;
  title: string;
  pitch: string;
  amount: number;
  termDays: number;
  rate: number; // e.g. 0.15 = 15%
  counterRate: number;
  collateralLabel: string;
  collateralValue: number;
  baseOdds: number; // 0..1 chance to repay on standard terms
  counterOdds: number; // improved odds when backed by collateral/terms
  trustBonusIfApproved: number;
  trustLossIfRejected: number;
  memoryApprove: string;
  memoryCounter: string;
  memoryReject: string;
  memoryRepaid: string;
  memoryDefault: string;
  isFollowup?: boolean;
}

export interface ActiveLoan {
  id: number;
  personId: string;
  personName: string;
  title: string;
  principal: number;
  interest: number;
  dueDay: number;
  repayOdds: number;
  collateralLabel: string;
  collateralValue: number;
  secured: boolean; // true if countered
  memoryRepaid: string;
  memoryDefault: string;
}

export interface DayEvent {
  type: 'repaid' | 'default' | 'collateral' | 'deposit' | 'rumor';
  personName: string;
  personId: string;
  amountDelta: number;
  text: string;
}

export const TOTAL_DAYS = 5;
export const STARTING_CASH = 1000;

export function getRelationshipTier(trust: number): RelationshipTier {
  if (trust <= -1) return 'slighted';
  if (trust === 0) return 'neutral';
  if (trust === 1) return 'warm';
  return 'trusted';
}

export function getRelationshipLabel(trust: number): string {
  const tier = getRelationshipTier(trust);
  switch (tier) {
    case 'slighted':
      return 'Slighted';
    case 'neutral':
      return 'Neutral';
    case 'warm':
      return 'Warm';
    case 'trusted':
      return 'Trusted Ally';
  }
}

function createRoster(): Townsperson[] {
  return [
    {
      id: 'gus',
      name: 'Gus Miller',
      role: 'Prospector',
      kind: 'prospector',
      trust: 0,
      loansApproved: 0,
      loansRepaid: 0,
      loansDefaulted: 0,
      timesRejected: 0,
      lastMemory: 'New in Silver Creek.',
      allied: false,
    },
    {
      id: 'clara',
      name: 'Clara Boone',
      role: 'Rancher',
      kind: 'rancher',
      trust: 1,
      loansApproved: 0,
      loansRepaid: 0,
      loansDefaulted: 0,
      timesRejected: 0,
      lastMemory: 'Kept a small savings tin here.',
      allied: false,
    },
    {
      id: 'evie',
      name: 'Evie Shaw',
      role: 'Boarding House',
      kind: 'lady',
      trust: 0,
      loansApproved: 0,
      loansRepaid: 0,
      loansDefaulted: 0,
      timesRejected: 0,
      lastMemory: 'Knows every rumor in town.',
      allied: false,
    },
    {
      id: 'halvorsen',
      name: 'Marshal Halvorsen',
      role: 'Sheriff',
      kind: 'sheriff',
      trust: 1,
      loansApproved: 0,
      loansRepaid: 0,
      loansDefaulted: 0,
      timesRejected: 0,
      lastMemory: 'Keeps an eye on Main Street.',
      allied: false,
    },
    {
      id: 'silas',
      name: 'Silas Crow',
      role: 'Drifter',
      kind: 'rancher',
      trust: -1,
      loansApproved: 0,
      loansRepaid: 0,
      loansDefaulted: 0,
      timesRejected: 0,
      lastMemory: 'Just rolled off the stagecoach.',
      allied: false,
    },
    {
      id: 'martha',
      name: 'Martha Caldwell',
      role: 'Storekeeper',
      kind: 'lady',
      trust: 0,
      loansApproved: 0,
      loansRepaid: 0,
      loansDefaulted: 0,
      timesRejected: 0,
      lastMemory: 'Supplies the mining camp.',
      allied: false,
    },
  ];
}

function buildDayOffers(day: number, roster: Townsperson[]): LoanOffer[] {
  const byId = (id: string): Townsperson => roster.find((p) => p.id === id)!;

  if (day === 1) {
    return [
      {
        id: 101,
        day: 1,
        personId: 'clara',
        title: 'Winter Feed & Hay',
        pitch: 'Need feed before the pass freezes. Herd goes to market in two days.',
        amount: 200,
        termDays: 2,
        rate: 0.15,
        counterRate: 0.22,
        collateralLabel: 'Cattle Brand',
        collateralValue: 140,
        baseOdds: 0.88,
        counterOdds: 0.94,
        trustBonusIfApproved: 1,
        trustLossIfRejected: 1,
        memoryApprove: 'You kept my herd fed through frost.',
        memoryCounter: 'Fair terms — I signed the brand lien.',
        memoryReject: 'Had to buy hay on costly store credit.',
        memoryRepaid: 'Cattle sold high! I owe you one.',
        memoryDefault: 'Snow caught two steers; came up short.',
      },
      {
        id: 102,
        day: 1,
        personId: 'gus',
        title: 'New Pick & Blasting Powder',
        pitch: 'Saw bright quartz up Red Gorge. Give me two days and I will pay double pride!',
        amount: 160,
        termDays: 2,
        rate: 0.25,
        counterRate: 0.32,
        collateralLabel: 'Mule & Cart',
        collateralValue: 110,
        baseOdds: 0.62,
        counterOdds: 0.78,
        trustBonusIfApproved: 2,
        trustLossIfRejected: 1,
        memoryApprove: 'You believed in Gus when nobody did!',
        memoryCounter: 'Tough bargain, keeping my mule safe.',
        memoryReject: 'Nobody lends a prospector a dime anymore.',
        memoryRepaid: 'Struck a sweet pocket of silver dust!',
        memoryDefault: 'Dry seam up the gorge. Sorry, banker.',
      },
      {
        id: 103,
        day: 1,
        personId: 'halvorsen',
        title: 'Strongbox Wagon Escort',
        pitch: 'Hiring two sworn deputies for the Friday stage. Town warrant pays me back fast.',
        amount: 180,
        termDays: 1,
        rate: 0.1,
        counterRate: 0.16,
        collateralLabel: 'County Warrant',
        collateralValue: 160,
        baseOdds: 0.95,
        counterOdds: 0.98,
        trustBonusIfApproved: 1,
        trustLossIfRejected: 1,
        memoryApprove: 'Bank is first on my patrol route now.',
        memoryCounter: 'Paperwork slows the law, but done.',
        memoryReject: 'Hope those stage bandits skip your doors.',
        memoryRepaid: 'County warrant cleared right on time.',
        memoryDefault: 'Clerk delayed the warrant payout.',
      },
    ];
  }

  if (day === 2) {
    const gus = byId('gus');
    return [
      {
        id: 201,
        day: 2,
        personId: 'martha',
        title: 'Dry Goods Freight',
        pitch: 'Freight wagon is waiting at the creek. Boots and flour will sell out by Friday.',
        amount: 260,
        termDays: 2,
        rate: 0.18,
        counterRate: 0.24,
        collateralLabel: 'Shelf Stock',
        collateralValue: 180,
        baseOdds: 0.85,
        counterOdds: 0.92,
        trustBonusIfApproved: 1,
        trustLossIfRejected: 1,
        memoryApprove: 'My regulars will hear you backed the store.',
        memoryCounter: 'Pledged the crates as fair security.',
        memoryReject: 'Shelves will stay bare this week.',
        memoryRepaid: 'Sold every boot in Silver Creek!',
        memoryDefault: 'Axle broke; half the flour got soaked.',
      },
      {
        id: 202,
        day: 2,
        personId: 'silas',
        title: 'Telegraph Shares Tip',
        pitch: 'Big line hits town next week. Big interest for a banker who moves fast.',
        amount: 240,
        termDays: 2,
        rate: 0.4,
        counterRate: 0.35,
        collateralLabel: 'Gold Watch',
        collateralValue: 150,
        baseOdds: 0.38,
        counterOdds: 0.65,
        trustBonusIfApproved: 1,
        trustLossIfRejected: 0,
        memoryApprove: 'A bold lender! Pleasure doing business.',
        memoryCounter: 'Watch is on the desk. Don’t pawn it yet.',
        memoryReject: 'Your loss — I will ask at the saloon.',
        memoryRepaid: 'Line deal closed! Smooth as silk.',
        memoryDefault: 'Silas skipped town before sunrise.',
      },
      {
        id: 203,
        day: 2,
        personId: 'evie',
        title: 'Boarding House Roof',
        pitch: 'Two crews of miners arrive tomorrow. Fix the roof and rooms stay full.',
        amount: 220,
        termDays: 2,
        rate: 0.16,
        counterRate: 0.22,
        collateralLabel: 'House Deed',
        collateralValue: 200,
        baseOdds: 0.8,
        counterOdds: 0.9,
        trustBonusIfApproved: 2,
        trustLossIfRejected: 2,
        memoryApprove: 'You just earned the warmest word in town.',
        memoryCounter: 'Stiff lien, though I understand caution.',
        memoryReject: 'Folks talk over supper, you know.',
        memoryRepaid: 'Full house all week! Here is your coin.',
        memoryDefault: 'Timber crew walked off mid-job.',
      },
      ...(gus.loansApproved > 0
        ? [
            {
              id: 204,
              day: 2,
              personId: 'gus',
              title: 'Sluice Box Timber',
              pitch: 'Remember that first stake? Need one tiny bridge loan to wash the claim!',
              amount: 120,
              termDays: 1,
              rate: 0.22,
              counterRate: 0.28,
              collateralLabel: 'Claim Map',
              collateralValue: 95,
              baseOdds: gus.loansRepaid > 0 ? 0.9 : 0.72,
              counterOdds: 0.88,
              trustBonusIfApproved: 1,
              trustLossIfRejected: 1,
              memoryApprove: 'Two-time partner! Never forget it.',
              memoryCounter: 'Fair enough — claim map is yours if I slip.',
              memoryReject: 'Tough break so close to paydirt.',
              memoryRepaid: 'Sluice ran yellow all afternoon!',
              memoryDefault: 'Creek ran dry before payday.',
              isFollowup: true,
            } satisfies LoanOffer,
          ]
        : []),
    ];
  }

  if (day === 3) {
    const evie = byId('evie');
    return [
      {
        id: 301,
        day: 3,
        personId: 'clara',
        title: 'Corral Expansion',
        pitch: 'Double the herd before summer buyers ride in. Steady coin for the vault.',
        amount: 300,
        termDays: 2,
        rate: 0.16,
        counterRate: 0.23,
        collateralLabel: 'South Pasture',
        collateralValue: 220,
        baseOdds: claraOddsBoost(byId('clara')),
        counterOdds: 0.94,
        trustBonusIfApproved: 1,
        trustLossIfRejected: 1,
        memoryApprove: 'Silver Creek grows right beside your bank.',
        memoryCounter: 'Signed the pasture deed without fuss.',
        memoryReject: 'Guess we keep the ranch small a bit longer.',
        memoryRepaid: 'Buyers paid silver on the barrelhead!',
        memoryDefault: 'Fence gave out; lost a day rounding calves.',
      },
      {
        id: 302,
        day: 3,
        personId: 'evie',
        title: 'Silver Creek Rumor Control',
        pitch:
          evie.trust >= 1
            ? 'Drifters whisper of a bank run. Back a grand supper and I will quiet the talk!'
            : 'Need credit for extra lamps and whiskey. Crowd is getting restless tonight.',
        amount: evie.trust >= 1 ? 150 : 210,
        termDays: 1,
        rate: evie.trust >= 1 ? 0.14 : 0.24,
        counterRate: 0.28,
        collateralLabel: 'Piano & Bar',
        collateralValue: 160,
        baseOdds: evie.trust >= 1 ? 0.9 : 0.7,
        counterOdds: 0.86,
        trustBonusIfApproved: 2,
        trustLossIfRejected: 2,
        memoryApprove: 'Not a bad rumor left by morning!',
        memoryCounter: 'Bar is safe, though my toast was cooler.',
        memoryReject: 'Well, do not blame me for the whispers.',
        memoryRepaid: 'Packed parlor and calm depositors.',
        memoryDefault: 'Rowdy night cut the till short.',
        isFollowup: evie.loansApproved > 0,
      },
      {
        id: 303,
        day: 3,
        personId: 'martha',
        title: 'Assayer’s Brass Scale',
        pitch: 'Prospectors want honest gold weights right here on Main Street.',
        amount: 220,
        termDays: 1,
        rate: 0.18,
        counterRate: 0.25,
        collateralLabel: 'Scale Receipt',
        collateralValue: 170,
        baseOdds: 0.86,
        counterOdds: 0.93,
        trustBonusIfApproved: 1,
        trustLossIfRejected: 1,
        memoryApprove: 'Honest scales bring honest deposits!',
        memoryCounter: 'Fair security — scale stays in plain sight.',
        memoryReject: 'Miners will weigh their dust one town over.',
        memoryRepaid: 'Every miner loves the new scale!',
        memoryDefault: 'Shipping fee jumped at the depot.',
      },
    ];
  }

  // Day 4: final lending wave before Day 5 final settlement
  const gus = byId('gus');
  return [
    {
      id: 401,
      day: 4,
      personId: 'gus',
      title: 'Deep Vein Timbering',
      pitch:
        gus.loansRepaid > 0
          ? 'The mother lode is right past that granite! Back your old friend one last time.'
          : 'Last chance to shore up Red Gorge before autumn rains.',
      amount: 280,
      termDays: 1,
      rate: 0.28,
      counterRate: 0.34,
      collateralLabel: 'Deed to Claim',
      collateralValue: 210,
      baseOdds: gus.loansRepaid > 0 ? 0.86 : 0.56,
      counterOdds: 0.8,
      trustBonusIfApproved: 2,
      trustLossIfRejected: 1,
      memoryApprove: 'You have the nerve of a frontier legend!',
      memoryCounter: 'Claim deed on the table — watch her shine!',
      memoryReject: 'Had to cap the shaft with heavy heart.',
      memoryRepaid: 'WE STRUCK SILVER! Whole town cheered!',
      memoryDefault: 'Seepage flooded the lower drift.',
      isFollowup: gus.loansApproved > 0,
    },
    {
      id: 402,
      day: 4,
      personId: 'halvorsen',
      title: 'Iron Jail Door & Rifles',
      pitch: 'Word is the Red Mesa gang is scouting Silver Creek. Fund town defense today.',
      amount: 240,
      termDays: 1,
      rate: 0.12,
      counterRate: 0.18,
      collateralLabel: 'Town Tax Note',
      collateralValue: 220,
      baseOdds: 0.94,
      counterOdds: 0.98,
      trustBonusIfApproved: 2,
      trustLossIfRejected: 2,
      memoryApprove: 'Sheriff stands shoulder to shoulder with you.',
      memoryCounter: 'Tax note signed. Still glad you helped.',
      memoryReject: 'Lock your vault tight tonight, banker.',
      memoryRepaid: 'Tax cleared and bandits turned away!',
      memoryDefault: 'Town council split the vote on funding.',
    },
    {
      id: 403,
      day: 4,
      personId: 'silas',
      title: '“Guaranteed” Rail Bond',
      pitch: 'One day turnaround! Sign before noon and clear forty percent by sundown.',
      amount: 320,
      termDays: 1,
      rate: 0.42,
      counterRate: 0.36,
      collateralLabel: 'Signed Deed',
      collateralValue: 190,
      baseOdds: 0.34,
      counterOdds: 0.62,
      trustBonusIfApproved: 1,
      trustLossIfRejected: 0,
      memoryApprove: 'Fortune favors the brave, friend.',
      memoryCounter: 'Deed on file — you drive a sharp nail.',
      memoryReject: 'Smart banker… or too cautious?',
      memoryRepaid: 'Rail surveyors bought the bond outright!',
      memoryDefault: 'Turned out the rail map was ink on paper.',
    },
  ];
}

function claraOddsBoost(person: Townsperson): number {
  return Math.min(0.95, 0.84 + (person.loansRepaid > 0 ? 0.08 : 0));
}

/**
 * Pure TypeScript simulation for Prototype 2 (The Loan Officer's Desk).
 * Demonstrates fast, memorable frontier lending pitches and cross-day town memory.
 */
export class LoanDeskSim {
  seed = 1855;
  private rng = new SeededRng(1855);
  day = 1;
  phase: DeskPhase = 'appointment';

  cash = STARTING_CASH;
  trust = 65;
  repaidCount = 0;
  defaultCount = 0;
  rejectedCount = 0;
  counterCount = 0;
  interestEarned = 0;

  roster: Townsperson[] = [];
  queue: LoanOffer[] = [];
  currentIndex = 0;
  activeLoans: ActiveLoan[] = [];
  lastDayEvents: DayEvent[] = [];
  private nextLoanId = 1;

  constructor(seed = 1855) {
    this.reset(seed);
  }

  reset(seed = this.seed): void {
    this.seed = seed;
    this.rng = new SeededRng(seed);
    this.day = 1;
    this.phase = 'appointment';
    this.cash = STARTING_CASH;
    this.trust = 65;
    this.repaidCount = 0;
    this.defaultCount = 0;
    this.rejectedCount = 0;
    this.counterCount = 0;
    this.interestEarned = 0;
    this.activeLoans = [];
    this.lastDayEvents = [];
    this.nextLoanId = 1;
    this.roster = createRoster();
    this.queue = buildDayOffers(1, this.roster);
    this.currentIndex = 0;
  }

  getCurrentOffer(): LoanOffer | null {
    if (this.phase !== 'appointment') return null;
    return this.queue[this.currentIndex] ?? null;
  }

  getPerson(id: string): Townsperson {
    return this.roster.find((p) => p.id === id) ?? this.roster[0]!;
  }

  getAlliesCount(): number {
    return this.roster.filter((p) => p.allied).length;
  }

  getOutstandingPrincipal(): number {
    return this.activeLoans.reduce((sum, l) => sum + l.principal, 0);
  }

  canAfford(offer: LoanOffer): boolean {
    return this.cash >= offer.amount;
  }

  decide(decision: DecisionType): { ok: boolean; note: string } {
    const offer = this.getCurrentOffer();
    if (!offer) return { ok: false, note: 'No active appointment.' };

    const person = this.getPerson(offer.personId);
    let note = '';

    if (decision === 'reject') {
      this.rejectedCount += 1;
      person.timesRejected += 1;
      person.trust = Math.max(-2, person.trust - offer.trustLossIfRejected);
      person.lastMemory = offer.memoryReject;
      this.trust = Math.max(0, this.trust - offer.trustLossIfRejected * 4);
      note = `${person.name}: "${offer.memoryReject}"`;
    } else {
      if (!this.canAfford(offer)) {
        return { ok: false, note: 'Not enough cash in vault!' };
      }

      const isCounter = decision === 'counter';
      const rate = isCounter ? offer.counterRate : offer.rate;
      const odds = Math.min(0.98, (isCounter ? offer.counterOdds : offer.baseOdds) + Math.max(0, person.trust) * 0.04);
      const interest = Math.round(offer.amount * rate);

      this.cash -= offer.amount;
      person.loansApproved += 1;
      if (isCounter) {
        this.counterCount += 1;
        person.lastMemory = offer.memoryCounter;
        person.trust = Math.min(3, person.trust + (offer.trustBonusIfApproved >= 2 ? 1 : 0));
        this.trust = Math.min(100, this.trust + 2);
        note = `Countered: $${offer.amount} @ ${Math.round(rate * 100)}% (${offer.collateralLabel})`;
      } else {
        person.lastMemory = offer.memoryApprove;
        person.trust = Math.min(3, person.trust + offer.trustBonusIfApproved);
        if (person.trust >= 2) person.allied = true;
        this.trust = Math.min(100, this.trust + offer.trustBonusIfApproved * 4);
        note = `Approved: $${offer.amount} @ ${Math.round(rate * 100)}%`;
      }

      this.activeLoans.push({
        id: this.nextLoanId++,
        personId: person.id,
        personName: person.name,
        title: offer.title,
        principal: offer.amount,
        interest,
        dueDay: Math.min(TOTAL_DAYS, this.day + offer.termDays),
        repayOdds: odds,
        collateralLabel: offer.collateralLabel,
        collateralValue: offer.collateralValue,
        secured: isCounter,
        memoryRepaid: offer.memoryRepaid,
        memoryDefault: offer.memoryDefault,
      });
    }

    this.currentIndex += 1;
    if (this.currentIndex >= this.queue.length) {
      this.endDay();
    }

    return { ok: true, note };
  }

  private endDay(): void {
    const nextDay = this.day + 1;
    const events: DayEvent[] = [];

    // Resolve loans maturing on nextDay (or all remaining on Day 5 settlement)
    const dueNow = this.activeLoans.filter((l) => l.dueDay <= nextDay);
    this.activeLoans = this.activeLoans.filter((l) => l.dueDay > nextDay);

    for (const loan of dueNow) {
      const person = this.getPerson(loan.personId);
      const repaid = this.rng.chance(loan.repayOdds);
      if (repaid) {
        const payout = loan.principal + loan.interest;
        this.cash += payout;
        this.interestEarned += loan.interest;
        this.repaidCount += 1;
        person.loansRepaid += 1;
        person.trust = Math.min(3, person.trust + 1);
        person.lastMemory = loan.memoryRepaid;
        if (person.trust >= 2) person.allied = true;
        this.trust = Math.min(100, this.trust + 3);
        events.push({
          type: 'repaid',
          personId: person.id,
          personName: person.name,
          amountDelta: payout,
          text: `${loan.memoryRepaid} (+$${payout})`,
        });
      } else {
        this.defaultCount += 1;
        person.loansDefaulted += 1;
        person.lastMemory = loan.memoryDefault;
        this.trust = Math.max(0, this.trust - 6);
        if (loan.secured) {
          this.cash += loan.collateralValue;
          events.push({
            type: 'collateral',
            personId: person.id,
            personName: person.name,
            amountDelta: loan.collateralValue,
            text: `${loan.memoryDefault} Recovered $${loan.collateralValue} (${loan.collateralLabel}).`,
          });
        } else {
          events.push({
            type: 'default',
            personId: person.id,
            personName: person.name,
            amountDelta: -loan.principal,
            text: `${loan.memoryDefault} Unsecured loss.`,
          });
        }
      }
    }

    // Trusted allies drop cozy bonus deposits on morning bell!
    for (const person of this.roster) {
      if (person.allied && this.rng.chance(0.45)) {
        const gift = this.rng.int(25, 55);
        this.cash += gift;
        events.push({
          type: 'deposit',
          personId: person.id,
          personName: person.name,
          amountDelta: gift,
          text: `Loyal ally brought word-of-mouth fees (+$${gift}).`,
        });
      }
    }

    if (events.length === 0) {
      events.push({
        type: 'rumor',
        personId: 'evie',
        personName: 'Silver Creek',
        amountDelta: 0,
        text: 'Quiet evening on Main Street. Outstanding notes mature tomorrow.',
      });
    }

    this.lastDayEvents = events;
    this.day = nextDay;
    this.phase = nextDay >= TOTAL_DAYS ? 'summary' : 'dayReport';
  }

  continueToNextDay(): void {
    if (this.phase !== 'dayReport') return;
    this.queue = buildDayOffers(this.day, this.roster);
    this.currentIndex = 0;
    this.phase = 'appointment';
  }

  toSnapshot(): LoanDeskSnapshot {
    return {
      version: 1,
      seed: this.seed,
      rngState: this.rng.getState(),
      day: this.day,
      phase: this.phase,
      cash: this.cash,
      trust: this.trust,
      repaidCount: this.repaidCount,
      defaultCount: this.defaultCount,
      rejectedCount: this.rejectedCount,
      counterCount: this.counterCount,
      interestEarned: this.interestEarned,
      roster: this.roster.map((p) => ({ ...p })),
      queue: this.queue.map((q) => ({ ...q })),
      currentIndex: this.currentIndex,
      activeLoans: this.activeLoans.map((l) => ({ ...l })),
      lastDayEvents: this.lastDayEvents.map((e) => ({ ...e })),
      nextLoanId: this.nextLoanId,
    };
  }

  loadSnapshot(raw: unknown): boolean {
    if (!raw || typeof raw !== 'object') return false;
    const s = raw as Partial<LoanDeskSnapshot>;
    if (s.version !== 1) return false;
    if (typeof s.seed !== 'number' || typeof s.rngState !== 'number') return false;
    if (typeof s.day !== 'number' || typeof s.cash !== 'number' || typeof s.trust !== 'number') return false;
    if (s.phase !== 'appointment' && s.phase !== 'dayReport' && s.phase !== 'summary') return false;
    if (!Array.isArray(s.roster) || !Array.isArray(s.queue) || !Array.isArray(s.activeLoans) || !Array.isArray(s.lastDayEvents)) {
      return false;
    }
    if (s.roster.length === 0) return false;
    if (s.phase === 'appointment' && (typeof s.currentIndex !== 'number' || s.currentIndex < 0 || s.currentIndex >= s.queue.length)) {
      return false;
    }

    this.seed = s.seed;
    this.rng.setState(s.rngState);
    this.day = s.day;
    this.phase = s.phase;
    this.cash = s.cash;
    this.trust = s.trust;
    this.repaidCount = typeof s.repaidCount === 'number' ? s.repaidCount : 0;
    this.defaultCount = typeof s.defaultCount === 'number' ? s.defaultCount : 0;
    this.rejectedCount = typeof s.rejectedCount === 'number' ? s.rejectedCount : 0;
    this.counterCount = typeof s.counterCount === 'number' ? s.counterCount : 0;
    this.interestEarned = typeof s.interestEarned === 'number' ? s.interestEarned : 0;
    this.roster = s.roster.map((p) => ({ ...p }));
    this.queue = s.queue.map((q) => ({ ...q }));
    this.currentIndex = typeof s.currentIndex === 'number' ? s.currentIndex : 0;
    this.activeLoans = s.activeLoans.map((l) => ({ ...l }));
    this.lastDayEvents = s.lastDayEvents.map((e) => ({ ...e }));
    this.nextLoanId = typeof s.nextLoanId === 'number' ? s.nextLoanId : this.activeLoans.length + 1;
    return true;
  }
}

export interface LoanDeskSnapshot {
  version: 1;
  seed: number;
  rngState: number;
  day: number;
  phase: DeskPhase;
  cash: number;
  trust: number;
  repaidCount: number;
  defaultCount: number;
  rejectedCount: number;
  counterCount: number;
  interestEarned: number;
  roster: Townsperson[];
  queue: LoanOffer[];
  currentIndex: number;
  activeLoans: ActiveLoan[];
  lastDayEvents: DayEvent[];
  nextLoanId: number;
}
