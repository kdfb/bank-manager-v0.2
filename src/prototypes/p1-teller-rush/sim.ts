import { SeededRng } from '../../core/engine/prng.ts';
import type { CharacterArchetype } from '../../core/render/sprites.ts';

export type PacingMode = 'timed' | 'pauseable';
export type ShiftPhase = 'playing' | 'summary';
export type TransactionType = 'deposit' | 'withdrawal';

export interface SimEvent {
  type: 'serve' | 'tip' | 'pickup' | 'refill' | 'walkout' | 'lowCash' | 'closing' | 'step' | 'bell';
  x: number;
  y: number;
  text?: string;
}

export interface ScheduledArrival {
  time: number;
  kind: CharacterArchetype;
  tx: TransactionType;
  amount: number;
  patience: number;
  windowHint: 0 | 1 | -1;
}

export interface TellerWindow {
  id: 0 | 1;
  x: number;
  tellerY: number;
  queueFrontY: number;
  cash: number;
  maxCash: number;
  servingPatronId: number | null;
  serveProgress: number;
  serveDuration: number;
}

export interface RushPatron {
  id: number;
  kind: CharacterArchetype;
  tx: TransactionType;
  amount: number;
  windowId: 0 | 1;
  x: number;
  y: number;
  state: 'entering' | 'waiting' | 'leaving';
  patience: number;
  maxPatience: number;
  waitedSeconds: number;
  walkPhase: number;
  facingBack: boolean;
  happyLeave: boolean;
}

export interface BankerState {
  x: number;
  y: number;
  targetX: number | null;
  targetY: number | null;
  pendingAction:
    | null
    | { kind: 'serve'; windowId: 0 | 1 }
    | { kind: 'pickupVault'; thenRefill?: 0 | 1 }
    | { kind: 'refill'; windowId: 0 | 1 };
  carryingGold: number;
  walkPhase: number;
  facingBack: boolean;
  speed: number;
  stepTimer: number;
}

export const SHIFT_DURATION = 90; // 90s real-time = 9:00 AM to 5:00 PM
export const SATCHEL_AMOUNT = 120;
export const VAULT_POS = { x: 506, y: 128 };
export const DOOR_POS = { x: 260, y: 340 };

export const ROOM_BOUNDS = {
  left: 48,
  right: 592,
  top: 112,
  bottom: 326,
  counterMinX: 128,
  counterMaxX: 384,
  counterMinY: 148,
  counterMaxY: 180,
};

const PATRON_NAMES: Record<CharacterArchetype, string> = {
  banker: 'Banker',
  prospector: 'Prospector',
  rancher: 'Rancher',
  lady: 'Townsfolk',
  sheriff: 'Sheriff',
};

export function getArchetypeLabel(kind: CharacterArchetype): string {
  return PATRON_NAMES[kind];
}

function buildSeededArrivals(seed: number): ScheduledArrival[] {
  const rng = new SeededRng(seed);
  const kinds: CharacterArchetype[] = ['prospector', 'rancher', 'lady', 'sheriff'];
  const list: ScheduledArrival[] = [];

  // 1. Morning trickle (warm intro)
  list.push(
    { time: 0.6, kind: 'prospector', tx: 'deposit', amount: 55, patience: 22, windowHint: 0 },
    { time: 3.5, kind: 'lady', tx: 'withdrawal', amount: 60, patience: 22, windowHint: 1 },
    { time: 8.5, kind: 'rancher', tx: 'withdrawal', amount: 65, patience: 20, windowHint: 1 },
    { time: 13.5, kind: 'sheriff', tx: 'deposit', amount: 70, patience: 21, windowHint: 0 },
  );

  // 2. Midday rush (24s – 58s): tighter cadence, mixed withdrawals force vault refills
  let t = 19.5;
  while (t < 60) {
    const isRush = t >= 28 && t <= 56;
    const tx: TransactionType = rng.chance(isRush ? 0.56 : 0.45) ? 'withdrawal' : 'deposit';
    const amount = tx === 'withdrawal' ? rng.int(4, 9) * 10 : rng.int(4, 11) * 10;
    list.push({
      time: t,
      kind: rng.pick(kinds),
      tx,
      amount,
      patience: isRush ? rng.range(16, 21) : rng.range(19, 24),
      windowHint: -1,
    });
    t += isRush ? rng.range(3.6, 5.2) : rng.range(5.4, 7.2);
  }

  // 3. Afternoon settle (60s – 82s)
  let late = 63;
  while (late < 81) {
    const tx: TransactionType = rng.chance(0.45) ? 'withdrawal' : 'deposit';
    const amount = tx === 'withdrawal' ? rng.int(4, 8) * 10 : rng.int(5, 12) * 10;
    list.push({
      time: late,
      kind: rng.pick(kinds),
      tx,
      amount,
      patience: rng.range(18, 24),
      windowHint: -1,
    });
    late += rng.range(4.8, 6.8);
  }

  return list.sort((a, b) => a.time - b.time);
}

/**
 * Pure TypeScript simulation for Prototype 1 (Teller Rush & Shift Pacing).
 * Zero DOM dependencies so it stays testable and desktop-ready.
 */
export class TellerRushSim {
  readonly seed = 1855;
  mode: PacingMode = 'timed';
  phase: ShiftPhase = 'playing';
  paused = false;
  speed: 1 | 2 = 1;

  elapsed = 0;
  vaultCash = 900;
  startingNetCash = 1110; // 900 vault + 120 W1 + 90 W2
  tipsEarned = 0;
  servedCount = 0;
  walkedAwayCount = 0;
  trust = 75;
  peakWait = 0;
  volumeHandled = 0;

  windows: [TellerWindow, TellerWindow] = [
    { id: 0, x: 196, tellerY: 138, queueFrontY: 210, cash: 120, maxCash: 200, servingPatronId: null, serveProgress: 0, serveDuration: 0.8 },
    { id: 1, x: 324, tellerY: 138, queueFrontY: 210, cash: 90, maxCash: 200, servingPatronId: null, serveProgress: 0, serveDuration: 0.8 },
  ];

  banker: BankerState = {
    x: 260,
    y: 138,
    targetX: null,
    targetY: null,
    pendingAction: null,
    carryingGold: 0,
    walkPhase: 0,
    facingBack: false,
    speed: 108,
    stepTimer: 0,
  };

  patrons: RushPatron[] = [];
  private arrivals: ScheduledArrival[] = [];
  private nextArrivalIdx = 0;
  private nextPatronId = 1;
  private events: SimEvent[] = [];

  constructor(initialMode: PacingMode = 'timed') {
    this.reset(initialMode);
  }

  reset(mode: PacingMode): void {
    this.mode = mode;
    this.phase = 'playing';
    this.paused = false;
    this.speed = 1;
    this.elapsed = 0;
    this.vaultCash = 900;
    this.tipsEarned = 0;
    this.servedCount = 0;
    this.walkedAwayCount = 0;
    this.trust = 75;
    this.peakWait = 0;
    this.volumeHandled = 0;
    this.events = [];

    this.windows = [
      { id: 0, x: 196, tellerY: 138, queueFrontY: 210, cash: 120, maxCash: 200, servingPatronId: null, serveProgress: 0, serveDuration: 0.8 },
      { id: 1, x: 324, tellerY: 138, queueFrontY: 210, cash: 90, maxCash: 200, servingPatronId: null, serveProgress: 0, serveDuration: 0.8 },
    ];
    this.startingNetCash = this.vaultCash + this.windows[0].cash + this.windows[1].cash;

    this.banker = {
      x: 260,
      y: 138,
      targetX: null,
      targetY: null,
      pendingAction: null,
      carryingGold: 0,
      walkPhase: 0,
      facingBack: false,
      speed: 108,
      stepTimer: 0,
    };

    this.patrons = [];
    this.arrivals = buildSeededArrivals(this.seed);
    this.nextArrivalIdx = 0;
    this.nextPatronId = 1;
  }

  togglePause(): boolean {
    if (this.mode !== 'pauseable' || this.phase !== 'playing') return false;
    this.paused = !this.paused;
    return this.paused;
  }

  setSpeed(next: 1 | 2): void {
    if (this.mode !== 'pauseable') return;
    this.speed = next;
  }

  drainEvents(): SimEvent[] {
    if (!this.events.length) return [];
    const copy = this.events;
    this.events = [];
    return copy;
  }

  getClockLabel(): string {
    const progress = Math.max(0, Math.min(1, this.elapsed / SHIFT_DURATION));
    const totalMinutes = Math.floor(9 * 60 + progress * 8 * 60); // 9:00 AM - 5:00 PM
    const hour24 = Math.floor(totalMinutes / 60);
    const minute = Math.floor((totalMinutes % 60) / 5) * 5;
    const suffix = hour24 >= 12 ? 'PM' : 'AM';
    const hour12 = hour24 > 12 ? hour24 - 12 : hour24;
    return `${hour12}:${String(minute).padStart(2, '0')} ${suffix}`;
  }

  getWaveLabel(): 'MORNING' | 'RUSH HOUR' | 'AFTERNOON' {
    if (this.elapsed < 26) return 'MORNING';
    if (this.elapsed < 58) return 'RUSH HOUR';
    return 'AFTERNOON';
  }

  getNetCash(): number {
    return this.vaultCash + this.windows[0].cash + this.windows[1].cash + this.banker.carryingGold;
  }

  getQueue(windowId: 0 | 1): RushPatron[] {
    return this.patrons
      .filter((p) => p.windowId === windowId && p.state !== 'leaving')
      .sort((a, b) => a.id - b.id);
  }

  commandClick(vx: number, vy: number): void {
    if (this.phase !== 'playing') return;

    // 1. Clicked the Vault door / recess
    if (vx >= 460 && vx <= 552 && vy >= 44 && vy <= 146) {
      this.commandVaultRefill();
      return;
    }

    // 2. Clicked a teller window or its queue lane
    for (const win of this.windows) {
      if (Math.abs(vx - win.x) <= 40 && vy >= 118 && vy <= 276) {
        this.commandWindow(win.id);
        return;
      }
    }

    // 3. Free walk on the bank floor
    this.banker.pendingAction = null;
    this.banker.targetX = this.clampX(vx);
    this.banker.targetY = this.clampY(vy);
  }

  commandWindow(windowId: 0 | 1): void {
    if (this.phase !== 'playing') return;
    const win = this.windows[windowId];
    const queue = this.getQueue(windowId);
    const front = queue[0];

    // If carrying gold and drawer has room, deposit satchel first
    if (this.banker.carryingGold > 0 && win.cash < win.maxCash) {
      this.banker.targetX = win.x;
      this.banker.targetY = win.tellerY;
      this.banker.pendingAction = { kind: 'refill', windowId };
      return;
    }

    // If front patron needs more cash than drawer has, auto-dispatch a Vault refill!
    if (front && front.state === 'waiting' && front.tx === 'withdrawal' && win.cash < front.amount) {
      if (this.vaultCash > 0) {
        this.banker.targetX = VAULT_POS.x;
        this.banker.targetY = VAULT_POS.y;
        this.banker.pendingAction = { kind: 'pickupVault', thenRefill: windowId };
        this.events.push({ type: 'lowCash', x: win.x, y: 128, text: 'FETCHING!' });
      } else {
        this.events.push({ type: 'lowCash', x: win.x, y: 128, text: 'EMPTY VAULT' });
      }
      return;
    }

    this.banker.targetX = win.x;
    this.banker.targetY = win.tellerY;
    this.banker.pendingAction = { kind: 'serve', windowId };
  }

  commandVaultRefill(targetWindowId?: 0 | 1): void {
    if (this.phase !== 'playing') return;
    const lowest: 0 | 1 =
      targetWindowId ?? (this.windows[0].cash <= this.windows[1].cash ? 0 : 1);

    if (this.banker.carryingGold > 0) {
      this.banker.targetX = this.windows[lowest].x;
      this.banker.targetY = this.windows[lowest].tellerY;
      this.banker.pendingAction = { kind: 'refill', windowId: lowest };
      return;
    }

    if (this.vaultCash <= 0) {
      this.events.push({ type: 'lowCash', x: VAULT_POS.x, y: 100, text: 'VAULT EMPTY' });
      return;
    }

    this.banker.targetX = VAULT_POS.x;
    this.banker.targetY = VAULT_POS.y;
    this.banker.pendingAction = { kind: 'pickupVault', thenRefill: lowest };
  }

  commandInteractNearby(): void {
    if (this.phase !== 'playing') return;
    // Near vault?
    if (Math.hypot(this.banker.x - VAULT_POS.x, this.banker.y - VAULT_POS.y) <= 44) {
      this.commandVaultRefill();
      return;
    }
    // Nearest window?
    const d0 = Math.hypot(this.banker.x - this.windows[0].x, this.banker.y - this.windows[0].tellerY);
    const d1 = Math.hypot(this.banker.x - this.windows[1].x, this.banker.y - this.windows[1].tellerY);
    const target: 0 | 1 = d0 <= d1 ? 0 : 1;
    this.commandWindow(target);
  }

  update(rawDt: number, moveInput: { dx: number; dy: number }): void {
    if (this.phase !== 'playing') return;
    if (this.mode === 'pauseable' && this.paused) return;

    const dt = rawDt * (this.mode === 'pauseable' ? this.speed : 1);
    this.elapsed += dt;

    // 1. Spawn scheduled patrons
    while (this.nextArrivalIdx < this.arrivals.length && this.elapsed >= this.arrivals[this.nextArrivalIdx]!.time) {
      this.spawnArrival(this.arrivals[this.nextArrivalIdx]!);
      this.nextArrivalIdx += 1;
    }

    // 2. Move banker (manual keys override click target)
    this.updateBanker(dt, moveInput);

    // 3. Advance active window service bars
    this.updateWindows(dt);

    // 4. Advance patron queues & patience
    this.updatePatrons(dt);

    // 5. Closing Bell at 5:00 PM
    if (this.elapsed >= SHIFT_DURATION) {
      this.elapsed = SHIFT_DURATION;
      this.phase = 'summary';
      this.paused = false;
      this.events.push({ type: 'closing', x: 320, y: 120, text: 'CLOSING BELL!' });
    }
  }

  private spawnArrival(a: ScheduledArrival): void {
    const q0 = this.getQueue(0).length;
    const q1 = this.getQueue(1).length;
    if (q0 >= 3 && q1 >= 3) return; // Room full — skip overflow softly

    let winId: 0 | 1;
    if (a.windowHint !== -1 && this.getQueue(a.windowHint).length < 3) {
      winId = a.windowHint;
    } else {
      winId = q0 <= q1 ? 0 : 1;
    }

    this.patrons.push({
      id: this.nextPatronId++,
      kind: a.kind,
      tx: a.tx,
      amount: a.amount,
      windowId: winId,
      x: DOOR_POS.x + (winId === 0 ? -12 : 12),
      y: DOOR_POS.y,
      state: 'entering',
      patience: a.patience,
      maxPatience: a.patience,
      waitedSeconds: 0,
      walkPhase: 0,
      facingBack: true,
      happyLeave: false,
    });
  }

  private updateBanker(dt: number, moveInput: { dx: number; dy: number }): void {
    let vx = 0;
    let vy = 0;

    if (moveInput.dx !== 0 || moveInput.dy !== 0) {
      vx = moveInput.dx * this.banker.speed;
      vy = moveInput.dy * this.banker.speed;
      this.banker.targetX = null;
      this.banker.targetY = null;
      this.banker.pendingAction = null;
    } else if (this.banker.targetX !== null && this.banker.targetY !== null) {
      const dx = this.banker.targetX - this.banker.x;
      const dy = this.banker.targetY - this.banker.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 3) {
        vx = (dx / dist) * this.banker.speed;
        vy = (dy / dist) * this.banker.speed;
      } else {
        this.banker.x = this.banker.targetX;
        this.banker.y = this.banker.targetY;
        this.banker.targetX = null;
        this.banker.targetY = null;
        this.completePendingAction();
      }
    }

    if (vx !== 0 || vy !== 0) {
      const nx = this.clampX(this.banker.x + vx * dt);
      const ny = this.clampY(this.banker.y + vy * dt);
      const hitsCounter = (cx: number, cy: number): boolean =>
        cx > ROOM_BOUNDS.counterMinX - 8 &&
        cx < ROOM_BOUNDS.counterMaxX + 8 &&
        cy > ROOM_BOUNDS.counterMinY &&
        cy < ROOM_BOUNDS.counterMaxY;

      if (!hitsCounter(nx, this.banker.y)) this.banker.x = nx;
      if (!hitsCounter(this.banker.x, ny)) this.banker.y = ny;

      this.banker.facingBack = vy < -4;
      this.banker.walkPhase += dt * 11;
      this.banker.stepTimer -= dt;
      if (this.banker.stepTimer <= 0) {
        this.banker.stepTimer = 0.25;
        this.events.push({ type: 'step', x: this.banker.x, y: this.banker.y });
      }
    } else {
      this.banker.walkPhase = 0;
    }
  }

  private completePendingAction(): void {
    const action = this.banker.pendingAction;
    this.banker.pendingAction = null;
    if (!action) return;

    if (action.kind === 'pickupVault') {
      const take = Math.min(SATCHEL_AMOUNT, this.vaultCash);
      if (take > 0) {
        this.vaultCash -= take;
        this.banker.carryingGold += take;
        this.events.push({ type: 'pickup', x: VAULT_POS.x, y: 102, text: `+$${take} BAG` });
        if (action.thenRefill !== undefined) {
          this.banker.targetX = this.windows[action.thenRefill].x;
          this.banker.targetY = this.windows[action.thenRefill].tellerY;
          this.banker.pendingAction = { kind: 'refill', windowId: action.thenRefill };
        }
      }
      return;
    }

    if (action.kind === 'refill') {
      this.depositSatchelIntoWindow(action.windowId);
      return;
    }

    if (action.kind === 'serve') {
      this.tryStartService(action.windowId);
    }
  }

  private depositSatchelIntoWindow(windowId: 0 | 1): void {
    if (this.banker.carryingGold <= 0) return;
    const win = this.windows[windowId];
    const space = win.maxCash - win.cash;
    const moved = Math.min(space, this.banker.carryingGold);
    if (moved > 0) {
      win.cash += moved;
      this.banker.carryingGold -= moved;
      this.events.push({ type: 'refill', x: win.x, y: 128, text: `DRAWER +$${moved}` });
    }
    // Any leftover gold returns cleanly to Vault if drawer is full
    if (this.banker.carryingGold > 0) {
      this.vaultCash += this.banker.carryingGold;
      this.banker.carryingGold = 0;
    }
    // Immediately start serving if a patron is waiting at this window
    this.tryStartService(windowId);
  }

  private tryStartService(windowId: 0 | 1): void {
    const win = this.windows[windowId];
    if (win.servingPatronId !== null) return;
    const front = this.getQueue(windowId)[0];
    if (!front || front.state !== 'waiting') return;

    if (front.tx === 'withdrawal' && win.cash < front.amount) {
      this.events.push({ type: 'lowCash', x: win.x, y: 126, text: `NEED $${front.amount}!` });
      return;
    }

    win.servingPatronId = front.id;
    win.serveProgress = 0;
    this.events.push({ type: 'bell', x: win.x, y: 146 });
  }

  private updateWindows(dt: number): void {
    for (const win of this.windows) {
      // Auto-start serving when banker stands right behind a window
      const bankerNear =
        Math.abs(this.banker.x - win.x) <= 24 && Math.abs(this.banker.y - win.tellerY) <= 18;

      if (bankerNear && this.banker.carryingGold > 0 && win.cash < win.maxCash && !this.banker.pendingAction) {
        this.depositSatchelIntoWindow(win.id);
      }

      if (win.servingPatronId === null) {
        if (bankerNear && !this.banker.pendingAction) {
          this.tryStartService(win.id);
        }
        continue;
      }

      // Advance service bar while banker is attending
      if (bankerNear) {
        win.serveProgress += dt / win.serveDuration;
      }

      const patron = this.patrons.find((p) => p.id === win.servingPatronId);
      if (!patron || patron.state === 'leaving') {
        win.servingPatronId = null;
        win.serveProgress = 0;
        continue;
      }

      if (win.serveProgress >= 1) {
        this.finishService(win, patron);
      }
    }
  }

  private finishService(win: TellerWindow, patron: RushPatron): void {
    win.servingPatronId = null;
    win.serveProgress = 0;

    if (patron.tx === 'deposit') {
      win.cash += patron.amount;
      if (win.cash > win.maxCash) {
        const overflow = win.cash - win.maxCash;
        win.cash = win.maxCash;
        this.vaultCash += overflow;
      }
    } else {
      win.cash = Math.max(0, win.cash - patron.amount);
    }

    const patienceRatio = patron.patience / patron.maxPatience;
    const fastTip = patienceRatio >= 0.58 ? 5 : 0;
    if (fastTip > 0) {
      this.tipsEarned += fastTip;
      this.vaultCash += fastTip;
      this.trust = Math.min(100, this.trust + 2);
      this.events.push({ type: 'tip', x: patron.x, y: patron.y - 34, text: `TIP +$${fastTip}!` });
    } else {
      this.trust = Math.min(100, this.trust + 1);
    }

    this.servedCount += 1;
    this.volumeHandled += patron.amount;
    this.peakWait = Math.max(this.peakWait, patron.waitedSeconds);

    patron.state = 'leaving';
    patron.happyLeave = true;
    patron.facingBack = false;
    patron.walkPhase = 0;

    const sign = patron.tx === 'deposit' ? '+' : '-';
    this.events.push({ type: 'serve', x: patron.x, y: patron.y - 24, text: `${sign}$${patron.amount}` });
  }

  private updatePatrons(dt: number): void {
    for (const win of this.windows) {
      const queue = this.getQueue(win.id);
      queue.forEach((p, idx) => {
        const targetX = win.x;
        const targetY = win.queueFrontY + idx * 24;
        const dx = targetX - p.x;
        const dy = targetY - p.y;
        const dist = Math.hypot(dx, dy);

        if (dist > 2) {
          const speed = p.state === 'entering' ? 46 : 36;
          p.x += (dx / dist) * speed * dt;
          p.y += (dy / dist) * speed * dt;
          p.walkPhase += dt * 7;
          p.facingBack = dy <= 0;
        } else {
          p.x = targetX;
          p.y = targetY;
          p.state = 'waiting';
          p.facingBack = true;
          p.walkPhase = 0;
        }

        if (p.state === 'waiting') {
          const beingServed = win.servingPatronId === p.id;
          if (!beingServed) {
            p.waitedSeconds += dt;
            p.patience -= dt;
          }
          if (p.patience <= 0) {
            p.state = 'leaving';
            p.happyLeave = false;
            p.facingBack = false;
            this.walkedAwayCount += 1;
            this.trust = Math.max(0, this.trust - 4);
            this.peakWait = Math.max(this.peakWait, p.waitedSeconds);
            this.events.push({ type: 'walkout', x: p.x, y: p.y - 24, text: 'TOO SLOW!' });
          }
        }
      });
    }

    for (const p of this.patrons) {
      if (p.state === 'leaving') {
        const dx = DOOR_POS.x - p.x;
        const dy = DOOR_POS.y + 8 - p.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 2) {
          const speed = p.happyLeave ? 50 : 62;
          p.x += (dx / dist) * speed * dt;
          p.y += (dy / dist) * speed * dt;
          p.walkPhase += dt * 8;
          p.facingBack = false;
        }
      }
    }

    this.patrons = this.patrons.filter((p) => !(p.state === 'leaving' && p.y >= DOOR_POS.y + 4));
  }

  private clampX(x: number): number {
    return Math.max(ROOM_BOUNDS.left + 12, Math.min(ROOM_BOUNDS.right - 12, x));
  }

  private clampY(y: number): number {
    return Math.max(ROOM_BOUNDS.top + 12, Math.min(ROOM_BOUNDS.bottom - 6, y));
  }
}
