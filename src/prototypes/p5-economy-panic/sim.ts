import { SeededRng } from '../../core/engine/prng.ts';
import type { CharacterArchetype } from '../../core/render/sprites.ts';

export type BeatId = 'calm' | 'boom' | 'run' | 'robbery';
export type GamePhase = 'active' | 'beatReport' | 'summary';

export interface SecurityTier {
  level: number;
  label: string;
  cost: number; // per beat upkeep
  etaSec: number; // sheriff arrival time during robbery
  lootSlow: number; // multiplier on bandit loot rate (lower = slower)
}

export const SECURITY_TIERS: readonly SecurityTier[] = [
  { level: 0, label: 'None', cost: 0, etaSec: 16, lootSlow: 1.0 },
  { level: 1, label: 'Watchman', cost: 20, etaSec: 11.5, lootSlow: 0.78 },
  { level: 2, label: 'Deputy', cost: 45, etaSec: 7.5, lootSlow: 0.56 },
  { level: 3, label: 'Iron Guard', cost: 75, etaSec: 4.8, lootSlow: 0.36 },
];

export interface LobbyActor {
  id: number;
  kind: CharacterArchetype;
  role: 'patron' | 'ally' | 'bandit' | 'sheriff';
  label: string;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  speed: number;
  hp?: number; // bandits pushed back when clicked
  facingBack: boolean;
  stepTimer: number;
  leaving: boolean;
}

export interface BeatSummary {
  beat: Exclude<BeatId, 'calm'>;
  title: string;
  survived: boolean;
  headline: string;
  cashDelta: number;
  trustDelta: number;
  detail: string;
}

export interface P5Snapshot {
  version: 1;
  seed: number;
  phase: GamePhase;
  beat: BeatId;
  beatTimer: number;
  beatDuration: number;
  vaultCash: number;
  deposits: number;
  lentOut: number;
  trust: number;
  panic: number;
  interestRate: number;
  targetReservePct: number;
  securityLevel: number;
  alliesAvailable: number;
  completedBeats: Array<Exclude<BeatId, 'calm'>>;
  totalLootLost: number;
  lastSummary: BeatSummary | null;
  paused: boolean;
  alarmRung: boolean;
  sheriffEta: number;
  shutterTimer: number;
  decoyCooldown: number;
  callCooldown: number;
  rallyCooldown: number;
}

export const BELL_POS = { x: 112, y: 72 };
export const VAULT_POS = { x: 528, y: 112 };
export const DOOR_POS = { x: 320, y: 316 };

const ALLY_NAMES = ['CLARA', 'GUS', 'EVIE'] as const;
const ALLY_KINDS: readonly CharacterArchetype[] = ['lady', 'prospector', 'rancher'];
const PATRON_KINDS: readonly CharacterArchetype[] = ['prospector', 'rancher', 'lady'];

/**
 * Pure TypeScript simulation for Prototype 5: Panic & Robbery.
 * Interactive economy levers (Interest Rate, Reserve Ratio, Security Spend)
 * tested across three distinct, recoverable Silver Creek tension beats:
 * Gold Rush Boom, Bank Run Panic, and Branch Robbery.
 */
export class EconomyPanicSim {
  seed = 1855;
  private rng = new SeededRng(1855);

  phase: GamePhase = 'active';
  beat: BeatId = 'calm';
  beatTimer = 0;
  beatDuration = 16;
  paused = false;

  // Economy balance sheet
  vaultCash = 420;
  deposits = 800;
  lentOut = 380;
  trust = 74;
  panic = 10; // 0..100
  rumorHeat = 12; // builds if rate high & reserve thin

  // Player policy levers
  interestRate = 6; // 2..12 %
  targetReservePct = 45; // 15..75 %
  securityLevel = 1; // 0..3

  // Beat-specific interactive states
  alliesAvailable = 3;
  alarmRung = false;
  sheriffEta = 0;
  shutterTimer = 0;
  decoyCooldown = 0;
  callCooldown = 0;
  rallyCooldown = 0;
  lootTakenThisBeat = 0;
  totalLootLost = 0;
  beatStartCash = 420;
  beatStartTrust = 74;
  completedBeats: Array<Exclude<BeatId, 'calm'>> = [];
  lastSummary: BeatSummary | null = null;
  statusBanner = 'Tune Rate, Reserve & Security — or launch any tension beat!';
  graceTimer = 0; // recovery window if vault runs dry during a run

  // Actors on the floor
  actors: LobbyActor[] = [];
  private nextActorId = 1;
  private spawnTimer = 0.8;
  private econTimer = 0;
  private robberyProgress = 0; // 0..100 loot stolen meter

  onEvent: ((ev: { kind: 'coin' | 'alarm' | 'grumble' | 'rally' | 'vault' | 'bell'; x: number; y: number; text: string }) => void) | null =
    null;

  constructor(seed = 1855) {
    this.reset(seed);
  }

  reset(seed = this.seed): void {
    this.seed = seed;
    this.rng = new SeededRng(seed);
    this.phase = 'active';
    this.beat = 'calm';
    this.beatTimer = 0;
    this.beatDuration = 16;
    this.paused = false;

    this.vaultCash = 420;
    this.deposits = 800;
    this.lentOut = 380;
    this.trust = 74;
    this.panic = 10;
    this.rumorHeat = 12;

    this.interestRate = 6;
    this.targetReservePct = 45;
    this.securityLevel = 1;

    this.alliesAvailable = 3;
    this.alarmRung = false;
    this.sheriffEta = 0;
    this.shutterTimer = 0;
    this.decoyCooldown = 0;
    this.callCooldown = 0;
    this.rallyCooldown = 0;
    this.lootTakenThisBeat = 0;
    this.totalLootLost = 0;
    this.beatStartCash = this.vaultCash;
    this.beatStartTrust = this.trust;
    this.completedBeats = [];
    this.lastSummary = null;
    this.statusBanner = 'Tune Rate, Reserve & Security — or launch Boom, Run, or Robbery!';
    this.graceTimer = 0;

    this.actors = [];
    this.nextActorId = 1;
    this.spawnTimer = 0.6;
    this.econTimer = 0;
    this.robberyProgress = 0;
  }

  getSecurityTier(): SecurityTier {
    return SECURITY_TIERS[Math.max(0, Math.min(SECURITY_TIERS.length - 1, this.securityLevel))]!;
  }

  getActualReservePct(): number {
    if (this.deposits <= 0) return 100;
    return Math.min(100, Math.round((this.vaultCash / this.deposits) * 100));
  }

  getRobberyProgress(): number {
    return Math.round(this.robberyProgress);
  }

  setInterestRate(next: number): void {
    this.interestRate = Math.max(2, Math.min(12, Math.round(next)));
  }

  setReserveRatio(next: number): void {
    this.targetReservePct = Math.max(15, Math.min(75, Math.round(next / 5) * 5));
    // Rebalance vaultCash vs lentOut slightly when calm or boom (slow liquidity shift)
    if (this.beat === 'calm' || this.beat === 'boom') {
      const desiredVault = Math.round((this.deposits * this.targetReservePct) / 100);
      const totalAssets = this.vaultCash + this.lentOut;
      this.vaultCash = Math.max(40, Math.min(totalAssets - 40, desiredVault));
      this.lentOut = Math.max(0, totalAssets - this.vaultCash);
    }
  }

  setSecurityLevel(level: number): void {
    this.securityLevel = Math.max(0, Math.min(SECURITY_TIERS.length - 1, Math.round(level)));
    if (this.beat === 'robbery' && this.alarmRung) {
      const tier = this.getSecurityTier();
      this.sheriffEta = Math.min(this.sheriffEta, tier.etaSec);
    }
  }

  startBeat(beat: Exclude<BeatId, 'calm'>): void {
    this.phase = 'active';
    this.beat = beat;
    this.beatTimer = 0;
    this.beatStartCash = this.vaultCash;
    this.beatStartTrust = this.trust;
    this.lootTakenThisBeat = 0;
    this.graceTimer = 0;
    this.alarmRung = false;
    this.sheriffEta = 0;
    this.shutterTimer = 0;
    this.robberyProgress = 0;
    this.actors = this.actors.filter((a) => a.role === 'ally');

    // Charge security upkeep at the start of a beat
    const sec = this.getSecurityTier();
    if (sec.cost > 0) {
      const paid = Math.min(this.vaultCash, sec.cost);
      this.vaultCash -= paid;
    }

    if (beat === 'boom') {
      this.beatDuration = 16;
      this.panic = Math.max(0, this.panic - 15);
      this.statusBanner = 'GOLD RUSH BOOM! Deposits pouring in — manage reserves before rumors heat up.';
      this.onEvent?.({ kind: 'bell', x: 320, y: 112, text: 'GOLD RUSH!' });
    } else if (beat === 'run') {
      this.beatDuration = 20;
      this.panic = Math.max(this.panic, Math.min(82, 48 + Math.round(this.rumorHeat * 0.45) - Math.round(this.getActualReservePct() * 0.28)));
      this.statusBanner = 'BANK RUN! Pay withdrawals, Call Loans, or Rally Loyal Townsfolk to cool panic!';
      this.onEvent?.({ kind: 'alarm', x: 320, y: 112, text: 'BANK RUN!' });
      for (let i = 0; i < 4; i += 1) this.spawnPatron('patron', true);
    } else {
      this.beatDuration = 24;
      this.robberyProgress = 0;
      this.statusBanner = 'HOLD-UP! Ring the Sheriff Bell (B), lock the Shutter, or tap Bandits to stall!';
      this.onEvent?.({ kind: 'alarm', x: 320, y: 112, text: 'HOLD-UP!' });
      this.spawnBandits();
    }
  }

  private spawnBandits(): void {
    const spots = [
      { x: 244, y: 196 },
      { x: 396, y: 196 },
    ];
    spots.forEach((spot, idx) => {
      this.actors.push({
        id: this.nextActorId++,
        kind: idx === 0 ? 'prospector' : 'rancher',
        role: 'bandit',
        label: idx === 0 ? 'BANDIT' : 'OUTLAW',
        x: DOOR_POS.x + (idx === 0 ? -24 : 24),
        y: DOOR_POS.y,
        targetX: spot.x,
        targetY: spot.y,
        speed: 62,
        hp: 3,
        facingBack: true,
        stepTimer: idx * 1.4,
        leaving: false,
      });
    });
  }

  private spawnPatron(role: 'patron' | 'ally', rush = false): void {
    const xTargets = [196, 260, 320, 380, 444];
    const tx = this.rng.pick(xTargets) + this.rng.range(-12, 12);
    const ty = rush ? this.rng.range(180, 224) : this.rng.range(190, 240);
    const idx = Math.min(2, Math.max(0, 3 - this.alliesAvailable));
    this.actors.push({
      id: this.nextActorId++,
      kind: role === 'ally' ? ALLY_KINDS[idx]! : this.rng.pick(PATRON_KINDS),
      role,
      label: role === 'ally' ? ALLY_NAMES[idx]! : '',
      x: DOOR_POS.x + this.rng.range(-26, 26),
      y: DOOR_POS.y,
      targetX: tx,
      targetY: ty,
      speed: rush ? 68 : 48,
      facingBack: true,
      stepTimer: this.rng.range(0, 5),
      leaving: false,
    });
  }

  /** Emergency action: recall maturing loans to inject liquid Vault Cash immediately. */
  callLoanNotes(): boolean {
    if (this.callCooldown > 0 || this.lentOut <= 40) return false;
    const recalled = Math.min(this.lentOut, 150);
    this.lentOut -= recalled;
    this.vaultCash += recalled;
    this.trust = Math.max(0, this.trust - 3);
    this.callCooldown = 3.5;
    this.graceTimer = 0;
    this.onEvent?.({ kind: 'vault', x: VAULT_POS.x, y: 120, text: `+$${recalled} CALL` });
    return true;
  }

  /** Rally loyal Silver Creek townsfolk to deposit cash and cool a bank run! */
  rallyAllies(): boolean {
    if (this.rallyCooldown > 0 || this.alliesAvailable <= 0) return false;
    this.alliesAvailable -= 1;
    this.rallyCooldown = 4.0;
    const boost = 110 + Math.round(this.trust * 0.6);
    this.vaultCash += boost;
    this.deposits += Math.round(boost * 0.6);
    this.trust = Math.min(100, this.trust + 6);
    this.panic = Math.max(0, this.panic - 26);
    this.graceTimer = 0;
    this.spawnPatron('ally', true);
    this.onEvent?.({ kind: 'rally', x: 320, y: 158, text: `ALLY +$${boost}!` });
    return true;
  }

  /** Ring the Sheriff Alarm Bell during a robbery! */
  ringSheriffBell(): boolean {
    if (this.beat !== 'robbery') return false;
    if (this.alarmRung) {
      // Shouting hurries the sheriff slightly
      this.sheriffEta = Math.max(0.5, this.sheriffEta - 0.6);
      this.onEvent?.({ kind: 'bell', x: BELL_POS.x, y: BELL_POS.y, text: 'HURRY!' });
      return true;
    }
    this.alarmRung = true;
    this.sheriffEta = this.getSecurityTier().etaSec;
    this.onEvent?.({ kind: 'alarm', x: BELL_POS.x, y: BELL_POS.y, text: `SHERIFF ${this.sheriffEta.toFixed(1)}S` });
    return true;
  }

  /** Drop the iron shutter over the vault temporarily. */
  lockVaultShutter(): boolean {
    if (this.beat !== 'robbery' || this.shutterTimer > 0) return false;
    this.shutterTimer = 4.5;
    this.onEvent?.({ kind: 'vault', x: VAULT_POS.x, y: 112, text: 'LOCKED!' });
    return true;
  }

  /** Toss a $40 decoy satchel to distract bandits and push loot progress back. */
  tossDecoyBag(): boolean {
    if (this.beat !== 'robbery' || this.decoyCooldown > 0 || this.vaultCash < 40) return false;
    this.vaultCash -= 40;
    this.decoyCooldown = 4.5;
    this.robberyProgress = Math.max(0, this.robberyProgress - 22);
    this.onEvent?.({ kind: 'coin', x: 320, y: 184, text: 'DECOY -$40' });
    return true;
  }

  /** Direct canvas interaction: ring bell, tap vault, or push back bandits! */
  handleCanvasClick(wx: number, wy: number): boolean {
    if (this.phase !== 'active') return false;

    // Alarm bell top-left
    if (Math.hypot(wx - BELL_POS.x, wy - BELL_POS.y) <= 28) {
      if (this.beat === 'robbery') return this.ringSheriffBell();
      this.onEvent?.({ kind: 'bell', x: BELL_POS.x, y: BELL_POS.y, text: 'TEST BELL' });
      return true;
    }

    // Vault door top-right
    if (wx >= 488 && wx <= 568 && wy >= 82 && wy <= 156) {
      if (this.beat === 'robbery') return this.lockVaultShutter();
      return this.callLoanNotes();
    }

    // Click bandits to rattle & slow them down
    if (this.beat === 'robbery') {
      for (const a of this.actors) {
        if (a.role !== 'bandit' || a.leaving) continue;
        if (Math.hypot(wx - a.x, wy - (a.y - 10)) <= 26) {
          this.robberyProgress = Math.max(0, this.robberyProgress - 7);
          a.y = Math.min(280, a.y + 18);
          a.targetY = 196;
          this.onEvent?.({ kind: 'grumble', x: a.x, y: a.y - 18, text: 'STALLED!' });
          return true;
        }
      }
    }

    // Click patrons during boom/run to calm/greet them
    for (const a of this.actors) {
      if (a.role !== 'patron' || a.leaving) continue;
      if (Math.hypot(wx - a.x, wy - (a.y - 10)) <= 22) {
        if (this.beat === 'run') {
          this.panic = Math.max(0, this.panic - 6);
          this.trust = Math.min(100, this.trust + 1);
          a.leaving = true;
          a.targetX = DOOR_POS.x;
          a.targetY = DOOR_POS.y + 8;
          this.onEvent?.({ kind: 'rally', x: a.x, y: a.y - 18, text: 'CALMED!' });
          return true;
        }
        if (this.beat === 'boom') {
          const tip = 14 + this.interestRate * 2;
          this.vaultCash += tip;
          this.deposits += tip;
          a.leaving = true;
          a.targetX = DOOR_POS.x;
          a.targetY = DOOR_POS.y + 8;
          this.onEvent?.({ kind: 'coin', x: a.x, y: a.y - 18, text: `+$${tip}` });
          return true;
        }
      }
    }

    return false;
  }

  private completeBeat(survived: boolean, headline: string, detail: string): void {
    const finished = this.beat;
    if (finished === 'calm') return;

    if (!this.completedBeats.includes(finished)) {
      this.completedBeats.push(finished);
    }

    const cashDelta = this.vaultCash - this.beatStartCash;
    const trustDelta = this.trust - this.beatStartTrust;
    this.lastSummary = {
      beat: finished,
      title:
        finished === 'boom'
          ? 'Gold Rush Boom'
          : finished === 'run'
            ? 'Bank Run Panic'
            : 'Branch Robbery',
      survived,
      headline,
      cashDelta,
      trustDelta,
      detail,
    };

    // Clear hostile actors smoothly
    this.actors = this.actors.filter((a) => a.role === 'ally');
    this.beat = 'calm';
    this.phase = this.completedBeats.length >= 3 ? 'summary' : 'beatReport';
    this.onEvent?.({
      kind: survived ? 'rally' : 'grumble',
      x: 320,
      y: 120,
      text: survived ? 'BEAT CLEARED!' : 'RECOVERED!',
    });
  }

  continueFromReport(): void {
    if (this.phase === 'beatReport') {
      this.phase = 'active';
      // Queue next unplayed beat hint
      const next = (['boom', 'run', 'robbery'] as const).find((b) => !this.completedBeats.includes(b));
      this.statusBanner = next
        ? `Ready for ${next === 'boom' ? 'Gold Rush Boom' : next === 'run' ? 'Bank Run Panic' : 'Branch Robbery'} — adjust levers or launch!`
        : 'All 3 tension beats tested! Replay any beat or review your ledger.';
    }
  }

  getNextSuggestedBeat(): Exclude<BeatId, 'calm'> {
    return (['boom', 'run', 'robbery'] as const).find((b) => !this.completedBeats.includes(b)) ?? 'boom';
  }

  update(rawDt: number): void {
    if (this.paused || this.phase !== 'active') return;
    const dt = Math.min(0.05, rawDt);

    this.decoyCooldown = Math.max(0, this.decoyCooldown - dt);
    this.callCooldown = Math.max(0, this.callCooldown - dt);
    this.rallyCooldown = Math.max(0, this.rallyCooldown - dt);
    this.shutterTimer = Math.max(0, this.shutterTimer - dt);

    // Move lobby actors
    const nextActors: LobbyActor[] = [];
    for (const a of this.actors) {
      a.stepTimer += dt * 7;
      const dx = a.targetX - a.x;
      const dy = a.targetY - a.y;
      const dist = Math.hypot(dx, dy);
      const step = a.speed * dt;
      if (dist <= step) {
        a.x = a.targetX;
        a.y = a.targetY;
        if (a.leaving) continue;
        a.facingBack = a.role !== 'sheriff';
      } else {
        a.x += (dx / dist) * step;
        a.y += (dy / dist) * step;
        a.facingBack = dy < 0;
      }
      nextActors.push(a);
    }
    this.actors = nextActors;

    // Gentle economy tick every 1.2s
    this.econTimer += dt;
    if (this.econTimer >= 1.2) {
      this.econTimer = 0;
      const reserve = this.getActualReservePct();

      if (this.beat === 'calm') {
        const yieldGain = Math.round((this.lentOut * (this.interestRate / 100)) * 0.14);
        this.vaultCash += Math.max(2, yieldGain);
        if (reserve < 28) this.rumorHeat = Math.min(100, this.rumorHeat + 4);
        else this.rumorHeat = Math.max(8, this.rumorHeat - 2);
      } else if (this.beat === 'boom') {
        const inflow = Math.round(22 + this.interestRate * 3.8 + this.trust * 0.2);
        const toVault = Math.round((inflow * this.targetReservePct) / 100);
        this.deposits += inflow;
        this.vaultCash += toVault;
        this.lentOut += inflow - toVault;
        this.trust = Math.min(100, this.trust + 1);
        if (this.interestRate >= 9 || this.targetReservePct <= 25) {
          this.rumorHeat = Math.min(100, this.rumorHeat + 7);
        } else {
          this.rumorHeat = Math.max(10, this.rumorHeat - 2);
        }
        this.onEvent?.({ kind: 'coin', x: 320 + this.rng.range(-90, 90), y: 158, text: `+$${toVault}` });
      } else if (this.beat === 'run') {
        // Withdrawals driven by panic minus trust cushion
        const pressure = Math.max(12, Math.round(this.panic * 0.85 + (this.interestRate - 5) * 3 - this.trust * 0.2));
        const paid = Math.min(this.vaultCash, pressure);
        this.vaultCash -= paid;
        this.deposits = Math.max(180, this.deposits - paid);

        if (this.vaultCash > 0) {
          // Paying promptly cools panic!
          const coolRate = reserve >= 38 ? 6.5 : 3.2;
          this.panic = Math.max(0, this.panic - coolRate);
          this.graceTimer = 0;
        } else {
          this.panic = Math.min(100, this.panic + 6);
          this.trust = Math.max(0, this.trust - 3);
          this.graceTimer += 1.2;
        }
      }
    }

    // Spawn ambient / beat crowd
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0 && this.actors.length < 10) {
      if (this.beat === 'boom') {
        this.spawnPatron('patron', false);
        this.spawnTimer = 1.6;
      } else if (this.beat === 'run') {
        this.spawnPatron('patron', true);
        this.spawnTimer = 1.4;
      } else if (this.beat === 'calm') {
        if (this.actors.length < 3) this.spawnPatron('patron', false);
        this.spawnTimer = 3.8;
      }
    }

    if (this.beat === 'calm') return;

    this.beatTimer += dt;

    if (this.beat === 'boom') {
      if (this.beatTimer >= this.beatDuration) {
        const risky = this.rumorHeat >= 45;
        this.completeBeat(
          true,
          risky ? 'Big boom — rumors brewing!' : 'Prosperous Gold Rush!',
          risky
            ? `Vault grew smoothly, though high rate / thin reserve pushed rumor heat to ${this.rumorHeat}%.`
            : `Balanced reserves kept depositors confident while gold flowed into Silver Creek.`,
        );
      }
    } else if (this.beat === 'run') {
      if (this.panic <= 0 || this.beatTimer >= this.beatDuration) {
        const survived = this.panic <= 35 || this.vaultCash > 0;
        this.completeBeat(
          survived,
          survived ? 'Panic Broken! Doors Stay Open.' : 'Liquidity Crunch — Recoverable Pause.',
          survived
            ? `Kept honoring withdrawals with ${this.getActualReservePct()}% reserves and loyal townsfolk backing you.`
            : `Vault dipped empty — higher Reserve Ratio or calling loan notes early keeps the line calm.`,
        );
      } else if (this.graceTimer >= 5.0) {
        this.trust = Math.max(0, this.trust - 8);
        this.completeBeat(
          false,
          'Coin Suspended — County Stabilizer Step-In',
          'Town council backed emergency scrip so you survive to rebuild. Next time raise Reserve % or Rally Allies sooner.',
        );
      }
    } else if (this.beat === 'robbery') {
      const sec = this.getSecurityTier();
      const shutterMult = this.shutterTimer > 0 ? 0.22 : 1.0;
      const stealRate = 8.4 * sec.lootSlow * shutterMult;
      this.robberyProgress = Math.min(100, this.robberyProgress + stealRate * dt);

      if (this.alarmRung) {
        this.sheriffEta -= dt;
        if (this.sheriffEta <= 0) {
          // Sheriff bursts in!
          this.actors.push({
            id: this.nextActorId++,
            kind: 'sheriff',
            role: 'sheriff',
            label: 'SHERIFF',
            x: DOOR_POS.x,
            y: DOOR_POS.y,
            targetX: 320,
            targetY: 210,
            speed: 130,
            facingBack: true,
            stepTimer: 0,
            leaving: false,
          });
          const stolen = Math.round((this.robberyProgress / 100) * Math.min(260, this.vaultCash * 0.45));
          const insuredBack = Math.round(stolen * (0.25 + this.securityLevel * 0.12));
          const netLoss = Math.max(0, stolen - insuredBack);
          this.vaultCash = Math.max(0, this.vaultCash - netLoss);
          this.lootTakenThisBeat = netLoss;
          this.totalLootLost += netLoss;
          this.trust = Math.min(100, this.trust + (netLoss < 60 ? 5 : -2));
          this.completeBeat(
            true,
            netLoss < 40 ? 'Foiled! Sheriff Arrived Fast.' : `Bandits Scattered (-$${netLoss} net).`,
            `${sec.label} security brought Sheriff in ${sec.etaSec.toFixed(1)}s. Deputy recovery reclaimed $${insuredBack}.`,
          );
          return;
        }
      }

      if (this.robberyProgress >= 100 || this.beatTimer >= this.beatDuration) {
        const stolen = Math.min(this.vaultCash, Math.round(140 + this.robberyProgress * 1.1));
        const insuredBack = Math.round(stolen * 0.3);
        const netLoss = stolen - insuredBack;
        this.vaultCash = Math.max(0, this.vaultCash - netLoss);
        this.totalLootLost += netLoss;
        this.trust = Math.max(0, this.trust - 8);
        this.completeBeat(
          false,
          `Outlaws Escaped (-$${netLoss} after recovery)`,
          `Insurance returned $${insuredBack}. Ring the Sheriff Bell immediately & upgrade Security to cut ETA!`,
        );
      }
    }
  }

  toSnapshot(): P5Snapshot {
    return {
      version: 1,
      seed: this.seed,
      phase: this.phase,
      beat: this.beat,
      beatTimer: this.beatTimer,
      beatDuration: this.beatDuration,
      vaultCash: this.vaultCash,
      deposits: this.deposits,
      lentOut: this.lentOut,
      trust: this.trust,
      panic: this.panic,
      interestRate: this.interestRate,
      targetReservePct: this.targetReservePct,
      securityLevel: this.securityLevel,
      alliesAvailable: this.alliesAvailable,
      completedBeats: [...this.completedBeats],
      totalLootLost: this.totalLootLost,
      lastSummary: this.lastSummary ? { ...this.lastSummary } : null,
      paused: this.paused,
      alarmRung: this.alarmRung,
      sheriffEta: this.sheriffEta,
      shutterTimer: this.shutterTimer,
      decoyCooldown: this.decoyCooldown,
      callCooldown: this.callCooldown,
      rallyCooldown: this.rallyCooldown,
    };
  }

  loadSnapshot(raw: unknown): boolean {
    if (!raw || typeof raw !== 'object') return false;
    const s = raw as Partial<P5Snapshot>;
    if (s.version !== 1 || typeof s.vaultCash !== 'number') return false;
    this.seed = typeof s.seed === 'number' ? s.seed : 1855;
    this.rng = new SeededRng(this.seed);
    this.phase = s.phase === 'beatReport' || s.phase === 'summary' ? s.phase : 'active';
    this.beat = s.beat === 'boom' || s.beat === 'run' || s.beat === 'robbery' ? s.beat : 'calm';
    this.beatTimer = typeof s.beatTimer === 'number' ? s.beatTimer : 0;
    this.beatDuration = typeof s.beatDuration === 'number' ? s.beatDuration : 16;
    this.vaultCash = s.vaultCash;
    this.deposits = typeof s.deposits === 'number' ? s.deposits : 800;
    this.lentOut = typeof s.lentOut === 'number' ? s.lentOut : 380;
    this.trust = typeof s.trust === 'number' ? s.trust : 74;
    this.panic = typeof s.panic === 'number' ? s.panic : 10;
    this.interestRate = typeof s.interestRate === 'number' ? s.interestRate : 6;
    this.targetReservePct = typeof s.targetReservePct === 'number' ? s.targetReservePct : 45;
    this.securityLevel = typeof s.securityLevel === 'number' ? s.securityLevel : 1;
    this.alliesAvailable = typeof s.alliesAvailable === 'number' ? s.alliesAvailable : 3;
    this.completedBeats = Array.isArray(s.completedBeats) ? s.completedBeats : [];
    this.totalLootLost = typeof s.totalLootLost === 'number' ? s.totalLootLost : 0;
    this.lastSummary = s.lastSummary ?? null;
    this.paused = Boolean(s.paused);
    this.alarmRung = Boolean(s.alarmRung);
    this.sheriffEta = typeof s.sheriffEta === 'number' ? s.sheriffEta : 0;
    this.shutterTimer = typeof s.shutterTimer === 'number' ? s.shutterTimer : 0;
    this.actors = [];
    if (this.beat === 'robbery') this.spawnBandits();
    return true;
  }
}
