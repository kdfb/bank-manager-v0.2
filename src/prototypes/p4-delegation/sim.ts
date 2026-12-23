import { SeededRng } from '../../core/engine/prng.ts';
import type { CharacterArchetype } from '../../core/render/sprites.ts';

export type TicketType = 'deposit' | 'loan' | 'vip';
export type RouteRule = 'any' | 'deposit' | 'loan' | 'vip';
export type StaffRole = 'teller' | 'runner';

export interface StaffProfile {
  id: string;
  name: string;
  title: string;
  role: StaffRole;
  kind: CharacterArchetype;
  hireCost: number;
  wage: number; // charged every WAGE_INTERVAL_SEC
  speed: number; // 1..5
  trust: number; // 1..5
  grit: number; // 1..5
  blurb: string;
}

export const STAFF_ROSTER: readonly StaffProfile[] = [
  {
    id: 'nell',
    name: 'Nell',
    title: 'Apprentice Clerk',
    role: 'teller',
    kind: 'rancher',
    hireCost: 45,
    wage: 8,
    speed: 3,
    trust: 3,
    grit: 3,
    blurb: 'Eager, cheap wage, quick study on any line.',
  },
  {
    id: 'tobias',
    name: 'Tobias',
    title: 'Speed Counter',
    role: 'teller',
    kind: 'prospector',
    hireCost: 65,
    wage: 12,
    speed: 5,
    trust: 2,
    grit: 2,
    blurb: 'Flies through Deposits. Best on fast cash lanes.',
  },
  {
    id: 'maeve',
    name: 'Maeve',
    title: 'Senior Teller',
    role: 'teller',
    kind: 'lady',
    hireCost: 85,
    wage: 15,
    speed: 3,
    trust: 5,
    grit: 4,
    blurb: 'Town favorite. Keeps VIPs & Loans smiling.',
  },
  {
    id: 'caleb',
    name: 'Caleb',
    title: 'Veteran Clerk',
    role: 'teller',
    kind: 'banker',
    hireCost: 95,
    wage: 16,
    speed: 4,
    trust: 4,
    grit: 5,
    blurb: 'Iron nerves. Rarely tires during rush waves.',
  },
  {
    id: 'hattie',
    name: 'Hattie',
    title: 'Vault Runner',
    role: 'runner',
    kind: 'sheriff',
    hireCost: 60,
    wage: 10,
    speed: 5,
    trust: 3,
    grit: 5,
    blurb: 'Auto-refills empty drawers straight from the Vault.',
  },
];

export const ROUTE_ORDER: readonly RouteRule[] = ['any', 'deposit', 'loan', 'vip'];
export const ROUTE_LABELS: Record<RouteRule, string> = {
  any: 'ANY',
  deposit: 'DEP',
  loan: 'LOAN',
  vip: 'VIP',
};

export const WAGE_INTERVAL_SEC = 18;
export const STARTING_CASH = 260;

export interface WindowStation {
  id: number; // 0, 1, 2
  label: string;
  x: number;
  y: number; // counter front Y
  rule: RouteRule;
  staffId: string | null; // null = manual (W1) or empty
  cash: number;
  maxCash: number;
  busyTimer: number;
  busyDuration: number;
  activePatronId: number | null;
  energy: number; // 0..100
  resting: boolean;
  servedTotal: number;
  busyAccum: number; // for utilization %
  utilizationPct: number;
}

export interface RunnerAgent {
  hired: boolean;
  autoRestock: boolean;
  state: 'idle' | 'toVault' | 'scooping' | 'toWindow';
  x: number;
  y: number;
  targetWindowId: number | null;
  timer: number;
  tripsCompleted: number;
}

export interface QueuePatron {
  id: number;
  kind: CharacterArchetype;
  ticket: TicketType;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  assignedWindowId: number | null;
  state: 'entering' | 'queued' | 'serving' | 'leaving';
  patience: number;
  maxPatience: number;
  waitElapsed: number;
  payout: number;
  happy: boolean;
  facingBack: boolean;
  stepTimer: number;
}

export interface DelegationMetrics {
  throughputPerHour: number;
  avgWaitSec: number;
  bottleneck: string;
  bottleneckLevel: 'ok' | 'warn' | 'risk';
  waveLabel: string;
  sparkline: number[]; // recent throughput snapshots
  wagesPerCycle: number;
}

export interface DelegationSnapshot {
  version: 1;
  seed: number;
  cash: number;
  trust: number;
  servedCount: number;
  walkoutCount: number;
  wagesPaid: number;
  manualClicks: number;
  elapsedSimSec: number;
  paused: boolean;
  speed: 1 | 2;
  hiredIds: string[];
  autoRestock: boolean;
  stations: Array<{ id: number; rule: RouteRule; staffId: string | null; cash: number; servedTotal: number }>;
}

const PATRON_KINDS: readonly CharacterArchetype[] = ['prospector', 'rancher', 'lady', 'sheriff'];

export const VAULT_POS = { x: 548, y: 122 };
export const DOOR_POS = { x: 320, y: 318 };

export function getStaffProfile(id: string | null): StaffProfile | null {
  if (!id) return null;
  return STAFF_ROSTER.find((s) => s.id === id) ?? null;
}

function makeInitialStations(): WindowStation[] {
  return [
    {
      id: 0,
      label: 'W1',
      x: 158,
      y: 162,
      rule: 'any',
      staffId: null,
      cash: 4,
      maxCash: 4,
      busyTimer: 0,
      busyDuration: 1,
      activePatronId: null,
      energy: 100,
      resting: false,
      servedTotal: 0,
      busyAccum: 0,
      utilizationPct: 0,
    },
    {
      id: 1,
      label: 'W2',
      x: 286,
      y: 162,
      rule: 'deposit',
      staffId: null,
      cash: 4,
      maxCash: 4,
      busyTimer: 0,
      busyDuration: 1,
      activePatronId: null,
      energy: 100,
      resting: false,
      servedTotal: 0,
      busyAccum: 0,
      utilizationPct: 0,
    },
    {
      id: 2,
      label: 'W3',
      x: 414,
      y: 162,
      rule: 'vip',
      staffId: null,
      cash: 4,
      maxCash: 4,
      busyTimer: 0,
      busyDuration: 1,
      activePatronId: null,
      energy: 100,
      resting: false,
      servedTotal: 0,
      busyAccum: 0,
      utilizationPct: 0,
    },
  ];
}

/**
 * Pure TypeScript simulation for Prototype 4: Delegation Lab.
 * Showcases shifting from hands-on clicking to automated staff routing & Factorio-like flow.
 */
export class DelegationSim {
  seed = 1855;
  private rng = new SeededRng(1855);

  cash = STARTING_CASH;
  trust = 72;
  servedCount = 0;
  walkoutCount = 0;
  wagesPaid = 0;
  manualClicks = 0;
  elapsedSimSec = 0;
  paused = false;
  speed: 1 | 2 = 1;

  hiredIds: string[] = [];
  stations: WindowStation[] = makeInitialStations();
  runner: RunnerAgent = {
    hired: false,
    autoRestock: true,
    state: 'idle',
    x: 526,
    y: 138,
    targetWindowId: null,
    timer: 0,
    tripsCompleted: 0,
  };
  patrons: QueuePatron[] = [];
  metrics: DelegationMetrics = {
    throughputPerHour: 0,
    avgWaitSec: 0,
    bottleneck: 'Click patrons or hire staff!',
    bottleneckLevel: 'warn',
    waveLabel: 'Morning',
    sparkline: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    wagesPerCycle: 0,
  };

  private nextPatronId = 1;
  private spawnTimer = 0.8;
  private wageTimer = WAGE_INTERVAL_SEC;
  private sampleTimer = 0;
  private serveTimes: number[] = [];
  private waitSamples: number[] = [];

  onEvent: ((ev: { kind: 'serve' | 'walkout' | 'refill' | 'wage' | 'rest' | 'hire'; x: number; y: number; text: string }) => void) | null =
    null;

  constructor(seed = 1855) {
    this.reset(seed);
  }

  reset(seed = this.seed): void {
    this.seed = seed;
    this.rng = new SeededRng(seed);
    this.cash = STARTING_CASH;
    this.trust = 72;
    this.servedCount = 0;
    this.walkoutCount = 0;
    this.wagesPaid = 0;
    this.manualClicks = 0;
    this.elapsedSimSec = 0;
    this.paused = false;
    this.speed = 1;
    this.hiredIds = [];
    this.stations = makeInitialStations();
    this.runner = {
      hired: false,
      autoRestock: true,
      state: 'idle',
      x: 526,
      y: 138,
      targetWindowId: null,
      timer: 0,
      tripsCompleted: 0,
    };
    this.patrons = [];
    this.nextPatronId = 1;
    this.spawnTimer = 0.5;
    this.wageTimer = WAGE_INTERVAL_SEC;
    this.sampleTimer = 0;
    this.serveTimes = [];
    this.waitSamples = [];
    this.metrics = {
      throughputPerHour: 0,
      avgWaitSec: 0,
      bottleneck: 'Click patrons or hire a clerk!',
      bottleneckLevel: 'warn',
      waveLabel: 'Morning',
      sparkline: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      wagesPerCycle: 0,
    };
  }

  isHired(id: string): boolean {
    return this.hiredIds.includes(id);
  }

  getWageTotal(): number {
    return this.hiredIds.reduce((sum, id) => sum + (getStaffProfile(id)?.wage ?? 0), 0);
  }

  hireStaff(staffId: string): { ok: boolean; note: string } {
    const profile = getStaffProfile(staffId);
    if (!profile) return { ok: false, note: 'Unknown applicant' };
    if (this.isHired(staffId)) return { ok: false, note: `${profile.name} already hired` };
    if (this.cash < profile.hireCost) return { ok: false, note: `Need $${profile.hireCost}` };

    this.cash -= profile.hireCost;
    this.hiredIds.push(staffId);

    if (profile.role === 'runner') {
      this.runner.hired = true;
      this.runner.autoRestock = true;
      this.onEvent?.({ kind: 'hire', x: 526, y: 120, text: `${profile.name} READY!` });
      return { ok: true, note: `Hired ${profile.name} (Runner)` };
    }

    // Auto-assign to first unstaffed station
    const open = this.stations.find((st) => st.staffId === null);
    if (open) {
      open.staffId = staffId;
      open.resting = false;
      open.energy = 100;
      this.onEvent?.({ kind: 'hire', x: open.x, y: 124, text: `${profile.name} -> ${open.label}` });
      return { ok: true, note: `${profile.name} assigned to ${open.label}` };
    }
    return { ok: true, note: `Hired ${profile.name} (Bench)` };
  }

  dismissStaff(staffId: string): { ok: boolean; note: string } {
    if (!this.isHired(staffId)) return { ok: false, note: 'Not hired' };
    this.hiredIds = this.hiredIds.filter((id) => id !== staffId);
    if (staffId === 'hattie') {
      this.runner.hired = false;
      this.runner.state = 'idle';
      this.runner.targetWindowId = null;
    }
    for (const st of this.stations) {
      if (st.staffId === staffId) {
        st.staffId = null;
      }
    }
    const name = getStaffProfile(staffId)?.name ?? 'Staff';
    return { ok: true, note: `Dismissed ${name}` };
  }

  cycleStationStaff(windowId: number): void {
    const st = this.stations.find((s) => s.id === windowId);
    if (!st) return;
    const tellers = this.hiredIds.filter((id) => getStaffProfile(id)?.role === 'teller');
    const pool: Array<string | null> = [null, ...tellers];
    const currentIdx = pool.indexOf(st.staffId);
    const nextStaff = pool[(currentIdx + 1) % pool.length] ?? null;

    // Move off previous station if already assigned elsewhere
    if (nextStaff) {
      for (const other of this.stations) {
        if (other.id !== st.id && other.staffId === nextStaff) other.staffId = null;
      }
    }
    st.staffId = nextStaff;
    st.resting = false;
    st.energy = 100;
  }

  cycleStationRule(windowId: number): void {
    const st = this.stations.find((s) => s.id === windowId);
    if (!st) return;
    const idx = ROUTE_ORDER.indexOf(st.rule);
    st.rule = ROUTE_ORDER[(idx + 1) % ROUTE_ORDER.length]!;
  }

  toggleAutoRestock(): void {
    this.runner.autoRestock = !this.runner.autoRestock;
  }

  manualRefillAllOrWindow(windowId?: number): boolean {
    const target =
      windowId !== undefined
        ? this.stations.find((s) => s.id === windowId)
        : this.stations.find((s) => s.cash < s.maxCash);
    if (!target) return false;
    target.cash = target.maxCash;
    this.onEvent?.({ kind: 'refill', x: target.x, y: 126, text: 'REFILL!' });
    return true;
  }

  /** Hands-on click/tap serving for the early manual phase or emergency backup! */
  handleCanvasClick(wx: number, wy: number): boolean {
    // Click Vault to refill lowest drawer immediately
    if (wx >= 505 && wx <= 595 && wy >= 84 && wy <= 158) {
      const lowest = [...this.stations].sort((a, b) => a.cash - b.cash)[0];
      if (lowest && lowest.cash < lowest.maxCash) {
        this.manualClicks += 1;
        this.manualRefillAllOrWindow(lowest.id);
        return true;
      }
      return false;
    }

    // Click a queued patron directly
    for (const p of this.patrons) {
      if (p.state !== 'queued') continue;
      if (Math.hypot(wx - p.x, wy - (p.y - 8)) <= 22) {
        const st = this.stations.find((s) => s.id === p.assignedWindowId);
        if (st) return this.manualServeAtWindow(st, p);
      }
    }

    // Click a window counter to serve its front queued patron (or refill if empty)
    for (const st of this.stations) {
      if (Math.abs(wx - st.x) <= 44 && wy >= 118 && wy <= 205) {
        if (st.cash <= 0) {
          this.manualClicks += 1;
          this.manualRefillAllOrWindow(st.id);
          return true;
        }
        const front = this.getFrontPatronForWindow(st.id);
        if (front) {
          return this.manualServeAtWindow(st, front);
        }
      }
    }

    return false;
  }

  private manualServeAtWindow(st: WindowStation, patron: QueuePatron): boolean {
    if (st.cash <= 0) {
      this.onEvent?.({ kind: 'walkout', x: st.x, y: 126, text: 'EMPTY!' });
      return false;
    }
    this.manualClicks += 1;
    this.finishPatron(st, patron, 1.0);
    return true;
  }

  private getFrontPatronForWindow(windowId: number): QueuePatron | null {
    const line = this.patrons
      .filter((p) => p.assignedWindowId === windowId && p.state === 'queued')
      .sort((a, b) => a.y - b.y);
    return line[0] ?? null;
  }

  private finishPatron(st: WindowStation, patron: QueuePatron, trustBonusScale: number): void {
    if (st.activePatronId === patron.id) st.activePatronId = null;
    st.cash = Math.max(0, st.cash - 1);
    st.servedTotal += 1;
    this.cash += patron.payout;
    this.servedCount += 1;
    const trustGain = patron.ticket === 'vip' ? 2 * trustBonusScale : patron.ticket === 'loan' ? 1 * trustBonusScale : 0.5;
    this.trust = Math.min(100, Math.round(this.trust + trustGain));
    this.serveTimes.push(this.elapsedSimSec);
    this.waitSamples.push(patron.waitElapsed);
    if (this.waitSamples.length > 24) this.waitSamples.shift();

    patron.happy = true;
    patron.state = 'leaving';
    patron.facingBack = false;
    patron.targetX = DOOR_POS.x + this.rng.range(-10, 10);
    patron.targetY = DOOR_POS.y + 8;
    this.onEvent?.({
      kind: 'serve',
      x: patron.x,
      y: patron.y - 20,
      text: `+$${patron.payout}${patron.ticket === 'vip' ? '!' : ''}`,
    });
  }

  private pickWindowForTicket(ticket: TicketType): number {
    // Prefer stations whose routing rule explicitly matches this ticket
    const exact = this.stations.filter((s) => s.rule === ticket);
    const any = this.stations.filter((s) => s.rule === 'any');
    const candidates = exact.length > 0 ? exact : any.length > 0 ? any : this.stations;

    const scored = candidates.map((s) => {
      const load = this.patrons.filter((p) => p.assignedWindowId === s.id && p.state !== 'leaving').length;
      const staffBonus = s.staffId ? -1.4 : 0.6;
      return { id: s.id, score: load * 2 + staffBonus };
    });
    scored.sort((a, b) => a.score - b.score);
    return scored[0]!.id;
  }

  private getWaveInfo(): { label: string; spawnGap: number; vipChance: number; loanChance: number } {
    const cycle = this.elapsedSimSec % 90;
    if (cycle < 28) return { label: 'Morning', spawnGap: 2.35, vipChance: 0.14, loanChance: 0.3 };
    if (cycle < 62) return { label: 'Noon Rush', spawnGap: 1.45, vipChance: 0.24, loanChance: 0.34 };
    return { label: 'Stagecoach', spawnGap: 1.9, vipChance: 0.42, loanChance: 0.28 };
  }

  private spawnPatron(): void {
    const wave = this.getWaveInfo();
    const r = this.rng.next();
    let ticket: TicketType = 'deposit';
    let payout = this.rng.int(16, 24);
    let maxPatience = 13.5;

    if (r < wave.vipChance) {
      ticket = 'vip';
      payout = this.rng.int(40, 56);
      maxPatience = 10.2;
    } else if (r < wave.vipChance + wave.loanChance) {
      ticket = 'loan';
      payout = this.rng.int(28, 42);
      maxPatience = 14.5;
    }

    const winId = this.pickWindowForTicket(ticket);
    const st = this.stations.find((s) => s.id === winId)!;
    const queueIdx = this.patrons.filter((p) => p.assignedWindowId === winId && p.state !== 'leaving').length;

    this.patrons.push({
      id: this.nextPatronId++,
      kind: ticket === 'vip' ? 'lady' : this.rng.pick(PATRON_KINDS),
      ticket,
      x: DOOR_POS.x + this.rng.range(-12, 12),
      y: DOOR_POS.y,
      targetX: st.x,
      targetY: st.y + 22 + queueIdx * 24,
      assignedWindowId: winId,
      state: 'entering',
      patience: maxPatience,
      maxPatience,
      waitElapsed: 0,
      payout,
      happy: true,
      facingBack: true,
      stepTimer: this.rng.range(0, 5),
    });
  }

  private updateQueueTargets(): void {
    for (const st of this.stations) {
      const line = this.patrons
        .filter((p) => p.assignedWindowId === st.id && (p.state === 'entering' || p.state === 'queued' || p.state === 'serving'))
        .sort((a, b) => a.id - b.id);
      line.forEach((p, idx) => {
        p.targetX = st.x;
        p.targetY = st.y + 22 + idx * 24;
      });
    }
  }

  private updateRunner(dt: number): void {
    if (!this.runner.hired) {
      this.runner.state = 'idle';
      this.runner.x = 526;
      this.runner.y = 138;
      return;
    }

    const profile = getStaffProfile('hattie')!;
    const speedPx = 88 + profile.speed * 10;

    if (this.runner.state === 'idle') {
      if (!this.runner.autoRestock) return;
      // Find lowest drawer <= 1 cash pip
      const needy = this.stations
        .filter((s) => s.cash <= 1)
        .sort((a, b) => a.cash - b.cash)[0];
      if (needy) {
        this.runner.targetWindowId = needy.id;
        this.runner.state = 'toVault';
      }
      return;
    }

    if (this.runner.state === 'toVault') {
      if (this.moveRunnerToward(VAULT_POS.x - 16, VAULT_POS.y + 10, speedPx, dt)) {
        this.runner.state = 'scooping';
        this.runner.timer = 0.55;
      }
      return;
    }

    if (this.runner.state === 'scooping') {
      this.runner.timer -= dt;
      if (this.runner.timer <= 0) {
        this.runner.state = 'toWindow';
      }
      return;
    }

    if (this.runner.state === 'toWindow') {
      const target = this.stations.find((s) => s.id === this.runner.targetWindowId);
      if (!target) {
        this.runner.state = 'idle';
        return;
      }
      if (this.moveRunnerToward(target.x, 134, speedPx, dt)) {
        target.cash = target.maxCash;
        this.runner.tripsCompleted += 1;
        this.runner.state = 'idle';
        this.runner.targetWindowId = null;
        this.onEvent?.({ kind: 'refill', x: target.x, y: 122, text: 'AUTO!' });
      }
    }
  }

  private moveRunnerToward(tx: number, ty: number, speedPx: number, dt: number): boolean {
    const dx = tx - this.runner.x;
    const dy = ty - this.runner.y;
    const d = Math.hypot(dx, dy);
    const step = speedPx * dt;
    if (d <= step) {
      this.runner.x = tx;
      this.runner.y = ty;
      return true;
    }
    this.runner.x += (dx / d) * step;
    this.runner.y += (dy / d) * step;
    return false;
  }

  update(rawDt: number): void {
    if (this.paused) return;
    const dt = rawDt * this.speed;
    this.elapsedSimSec += dt;

    // Periodic wage upkeep once you hire staff
    const wageTotal = this.getWageTotal();
    if (wageTotal > 0) {
      this.wageTimer -= dt;
      if (this.wageTimer <= 0) {
        this.wageTimer = WAGE_INTERVAL_SEC;
        const paid = Math.min(this.cash, wageTotal);
        this.cash -= paid;
        this.wagesPaid += paid;
        this.onEvent?.({ kind: 'wage', x: 320, y: 108, text: `WAGES -$${paid}` });
      }
    } else {
      this.wageTimer = WAGE_INTERVAL_SEC;
    }

    // Spawn patrons according to wave rhythm
    const wave = this.getWaveInfo();
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0 && this.patrons.length < 15) {
      this.spawnPatron();
      this.spawnTimer = wave.spawnGap + this.rng.range(-0.2, 0.45);
    }

    this.updateQueueTargets();
    this.updateRunner(dt);

    // Update stations (automated serving + grit/energy)
    for (const st of this.stations) {
      const profile = getStaffProfile(st.staffId);
      if (!profile) {
        st.resting = false;
        st.energy = 100;
        st.activePatronId = null;
        continue;
      }

      if (st.resting) {
        st.energy = Math.min(100, st.energy + dt * 28);
        if (st.energy >= 95) st.resting = false;
        continue;
      }

      if (st.activePatronId !== null) {
        st.busyAccum += dt;
        st.busyTimer -= dt;
        st.energy = Math.max(0, st.energy - dt * (7.5 - profile.grit * 1.05));
        if (st.busyTimer <= 0) {
          const p = this.patrons.find((x) => x.id === st.activePatronId);
          if (p) {
            const trustScale = 0.8 + profile.trust * 0.16;
            this.finishPatron(st, p, trustScale);
          }
          st.activePatronId = null;
          if (st.energy <= 8) {
            st.resting = true;
            this.onEvent?.({ kind: 'rest', x: st.x, y: 122, text: 'BREATHER' });
          }
        }
      } else {
        st.energy = Math.min(100, st.energy + dt * 5);
        if (st.cash > 0) {
          const front = this.getFrontPatronForWindow(st.id);
          if (front) {
            st.activePatronId = front.id;
            const baseTime = front.ticket === 'loan' ? 2.5 : front.ticket === 'vip' ? 2.0 : 1.55;
            const speedMult = 1.32 - profile.speed * 0.14;
            const matchBonus = st.rule === front.ticket ? 0.82 : 1.0;
            st.busyDuration = Math.max(0.55, baseTime * speedMult * matchBonus);
            st.busyTimer = st.busyDuration;
            front.state = 'serving';
          }
        }
      }
    }

    // Update patrons
    const surviving: QueuePatron[] = [];
    for (const p of this.patrons) {
      p.stepTimer += dt * 7;
      if (p.state === 'entering') {
        const dx = p.targetX - p.x;
        const dy = p.targetY - p.y;
        const d = Math.hypot(dx, dy);
        const step = 76 * dt;
        if (d <= step) {
          p.x = p.targetX;
          p.y = p.targetY;
          p.state = 'queued';
          p.facingBack = true;
        } else {
          p.x += (dx / d) * step;
          p.y += (dy / d) * step;
        }
      } else if (p.state === 'queued') {
        // Drift smoothly forward as queue advances
        const dy = p.targetY - p.y;
        if (Math.abs(dy) > 1) {
          p.y += Math.sign(dy) * Math.min(Math.abs(dy), 68 * dt);
        }
        p.waitElapsed += dt;
        const st = this.stations.find((s) => s.id === p.assignedWindowId);
        const calmBonus = st?.staffId ? (getStaffProfile(st.staffId)?.trust ?? 2) * 0.05 : 0;
        p.patience -= dt * (1 - calmBonus);
        if (p.patience <= 0) {
          this.walkoutCount += 1;
          this.trust = Math.max(0, this.trust - (p.ticket === 'vip' ? 7 : 3));
          p.happy = false;
          p.state = 'leaving';
          p.facingBack = false;
          p.targetX = DOOR_POS.x + this.rng.range(-10, 10);
          p.targetY = DOOR_POS.y + 8;
          this.onEvent?.({ kind: 'walkout', x: p.x, y: p.y - 18, text: p.ticket === 'vip' ? 'VIP LOST!' : 'LEFT!' });
        }
      } else if (p.state === 'serving') {
        const dy = p.targetY - p.y;
        if (Math.abs(dy) > 1) p.y += Math.sign(dy) * Math.min(Math.abs(dy), 68 * dt);
      } else {
        const dx = p.targetX - p.x;
        const dy = p.targetY - p.y;
        const d = Math.hypot(dx, dy);
        const step = (p.happy ? 80 : 94) * dt;
        if (d <= step) continue;
        p.x += (dx / d) * step;
        p.y += (dy / d) * step;
      }
      surviving.push(p);
    }
    this.patrons = surviving;

    // Update live Factorio-style throughput metrics every 1.2s
    this.sampleTimer += dt;
    if (this.sampleTimer >= 1.2) {
      const span = this.sampleTimer;
      this.sampleTimer = 0;

      for (const st of this.stations) {
        const pct = Math.min(100, Math.round((st.busyAccum / Math.max(0.01, span)) * 100));
        st.utilizationPct = Math.round(st.utilizationPct * 0.45 + pct * 0.55);
        st.busyAccum = 0;
      }

      const cutoff = this.elapsedSimSec - 24;
      const recent = this.serveTimes.filter((t) => t >= cutoff).length;
      const denom = Math.max(6, Math.min(24, this.elapsedSimSec));
      const throughput = Math.round((recent / denom) * 90);
      this.metrics.sparkline.push(throughput);
      if (this.metrics.sparkline.length > 14) this.metrics.sparkline.shift();

      const avgWait =
        this.waitSamples.length > 0
          ? Math.round((this.waitSamples.reduce((a, b) => a + b, 0) / this.waitSamples.length) * 10) / 10
          : 0;

      const staffed = this.stations.filter((s) => s.staffId !== null).length;
      const dryDesk = this.stations.find((s) => s.cash <= 0 && s.staffId !== null);
      const longLine = this.stations.find(
        (s) => this.patrons.filter((p) => p.assignedWindowId === s.id && p.state === 'queued').length >= 4,
      );

      let bottleneck = 'Clockwork! Smooth routing.';
      let level: 'ok' | 'warn' | 'risk' = 'ok';
      if (staffed === 0) {
        bottleneck = 'Manual mode — hire a clerk to automate!';
        level = 'warn';
      } else if (dryDesk) {
        bottleneck = `${dryDesk.label} cash empty! Click Vault or hire Hattie.`;
        level = 'risk';
      } else if (longLine) {
        bottleneck = `${longLine.label} queue backed up — rebalance rule!`;
        level = 'warn';
      } else if (!this.runner.hired && staffed >= 2) {
        bottleneck = 'Consider Hattie (Runner) for auto-restock.';
        level = 'warn';
      }

      this.metrics = {
        throughputPerHour: throughput,
        avgWaitSec: avgWait,
        bottleneck,
        bottleneckLevel: level,
        waveLabel: wave.label,
        sparkline: [...this.metrics.sparkline],
        wagesPerCycle: this.getWageTotal(),
      };
    }
  }

  toSnapshot(): DelegationSnapshot {
    return {
      version: 1,
      seed: this.seed,
      cash: this.cash,
      trust: this.trust,
      servedCount: this.servedCount,
      walkoutCount: this.walkoutCount,
      wagesPaid: this.wagesPaid,
      manualClicks: this.manualClicks,
      elapsedSimSec: this.elapsedSimSec,
      paused: this.paused,
      speed: this.speed,
      hiredIds: [...this.hiredIds],
      autoRestock: this.runner.autoRestock,
      stations: this.stations.map((s) => ({
        id: s.id,
        rule: s.rule,
        staffId: s.staffId,
        cash: s.cash,
        servedTotal: s.servedTotal,
      })),
    };
  }

  loadSnapshot(raw: unknown): boolean {
    if (!raw || typeof raw !== 'object') return false;
    const s = raw as Partial<DelegationSnapshot>;
    if (s.version !== 1 || !Array.isArray(s.stations) || !Array.isArray(s.hiredIds)) return false;
    if (typeof s.cash !== 'number' || typeof s.trust !== 'number') return false;

    this.seed = typeof s.seed === 'number' ? s.seed : 1855;
    this.rng = new SeededRng(this.seed);
    this.cash = s.cash;
    this.trust = s.trust;
    this.servedCount = typeof s.servedCount === 'number' ? s.servedCount : 0;
    this.walkoutCount = typeof s.walkoutCount === 'number' ? s.walkoutCount : 0;
    this.wagesPaid = typeof s.wagesPaid === 'number' ? s.wagesPaid : 0;
    this.manualClicks = typeof s.manualClicks === 'number' ? s.manualClicks : 0;
    this.elapsedSimSec = typeof s.elapsedSimSec === 'number' ? s.elapsedSimSec : 0;
    this.paused = Boolean(s.paused);
    this.speed = s.speed === 2 ? 2 : 1;
    this.hiredIds = s.hiredIds.filter((id) => getStaffProfile(id) !== null);
    this.runner.hired = this.hiredIds.includes('hattie');
    this.runner.autoRestock = typeof s.autoRestock === 'boolean' ? s.autoRestock : true;

    this.stations = makeInitialStations();
    for (const saved of s.stations) {
      const target = this.stations.find((x) => x.id === saved.id);
      if (!target) continue;
      if (ROUTE_ORDER.includes(saved.rule)) target.rule = saved.rule;
      target.staffId = saved.staffId && this.hiredIds.includes(saved.staffId) ? saved.staffId : null;
      target.cash = Math.max(0, Math.min(target.maxCash, Math.round(saved.cash ?? 4)));
      target.servedTotal = typeof saved.servedTotal === 'number' ? saved.servedTotal : 0;
    }
    this.patrons = [];
    this.metrics.wagesPerCycle = this.getWageTotal();
    return true;
  }
}
