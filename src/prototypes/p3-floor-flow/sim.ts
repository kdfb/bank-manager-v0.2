import { SeededRng } from '../../core/engine/prng.ts';
import type { CharacterArchetype } from '../../core/render/sprites.ts';
import { TILE_SIZE } from '../../core/theme/palette.ts';

export const GRID_COLS = 26;
export const GRID_ROWS = 13;
export const GRID_ORIGIN_X = 112;
export const GRID_ORIGIN_Y = 92;

export const DOOR_TILES: readonly GridPoint[] = [
  { col: 12, row: GRID_ROWS - 1 },
  { col: 13, row: GRID_ROWS - 1 },
];

export const STARTING_BUDGET = 950;

export type FixtureType = 'teller' | 'safe' | 'bench' | 'stove' | 'stanchion' | 'guard';
export type BuildTool = FixtureType | 'demolish';
export type PresetId = 'starter' | 'vault-back' | 'bottleneck' | 'fortress';

export interface GridPoint {
  col: number;
  row: number;
}

export interface FixtureSpec {
  type: FixtureType;
  label: string;
  shortLabel: string;
  w: number;
  h: number;
  cost: number;
  refund: number;
  solid: boolean;
  blocksSight: boolean;
  hotkey: string;
  accent: string;
}

export const FIXTURE_SPECS: Record<FixtureType, FixtureSpec> = {
  teller: {
    type: 'teller',
    label: 'Teller Desk',
    shortLabel: 'Teller',
    w: 2,
    h: 1,
    cost: 180,
    refund: 135,
    solid: true,
    blocksSight: true,
    hotkey: '1',
    accent: '#7a4e36',
  },
  safe: {
    type: 'safe',
    label: 'Iron Safe',
    shortLabel: 'Safe',
    w: 2,
    h: 1,
    cost: 240,
    refund: 180,
    solid: true,
    blocksSight: true,
    hotkey: '2',
    accent: '#464d54',
  },
  bench: {
    type: 'bench',
    label: 'Waiting Bench',
    shortLabel: 'Bench',
    w: 2,
    h: 1,
    cost: 60,
    refund: 45,
    solid: true,
    blocksSight: false,
    hotkey: '3',
    accent: '#8a3236',
  },
  stove: {
    type: 'stove',
    label: 'Potbelly Stove',
    shortLabel: 'Stove',
    w: 1,
    h: 1,
    cost: 90,
    refund: 65,
    solid: true,
    blocksSight: true,
    hotkey: '4',
    accent: '#b33d1e',
  },
  stanchion: {
    type: 'stanchion',
    label: 'Rope Post',
    shortLabel: 'Rope',
    w: 1,
    h: 1,
    cost: 25,
    refund: 20,
    solid: true,
    blocksSight: false,
    hotkey: '5',
    accent: '#b88a2e',
  },
  guard: {
    type: 'guard',
    label: 'Guard Post',
    shortLabel: 'Guard',
    w: 1,
    h: 1,
    cost: 150,
    refund: 110,
    solid: false,
    blocksSight: false,
    hotkey: '6',
    accent: '#456082',
  },
};

export const TOOL_ORDER: readonly BuildTool[] = [
  'teller',
  'safe',
  'bench',
  'stove',
  'stanchion',
  'guard',
  'demolish',
];

export interface PlacedFixture {
  id: number;
  type: FixtureType;
  col: number;
  row: number;
  // Runtime state for teller counters
  cashPips?: number;
  maxCashPips?: number;
  runnerState?: 'atDesk' | 'toSafe' | 'refilling' | 'toDesk';
  runnerX?: number;
  runnerY?: number;
  runnerPath?: GridPoint[];
  runnerWaitTimer?: number;
  runnerTargetSafeId?: number | null;
  serveTimer?: number;
  activePatronId?: number | null;
  // Runtime state for guards
  guardLookLeft?: boolean;
}

export interface PatronAgent {
  id: number;
  kind: CharacterArchetype;
  x: number;
  y: number;
  state: 'walkingToTeller' | 'waiting' | 'beingServed' | 'leaving';
  path: GridPoint[];
  targetTellerId: number | null;
  patience: number;
  maxPatience: number;
  payout: number;
  waitElapsed: number;
  stepTimer: number;
  facingBack: boolean;
  happy: boolean;
  comfortBoost: number;
}

export interface RoutePreview {
  from: GridPoint;
  to: GridPoint;
  points: GridPoint[];
  length: number;
}

export interface FloorFlowMetrics {
  tellerCount: number;
  safeCount: number;
  guardCount: number;
  reachableTellers: number;
  avgVaultTrip: number; // round-trip tiles
  avgEntranceDist: number;
  safetyPct: number;
  coveredTargets: number;
  totalTargets: number;
  throughputPerHour: number;
  avgWaitSec: number;
  bottleneckNote: string;
}

export interface PresetLayout {
  id: PresetId;
  label: string;
  description: string;
  fixtures: Array<{ type: FixtureType; col: number; row: number }>;
}

export const LAYOUT_PRESETS: readonly PresetLayout[] = [
  {
    id: 'starter',
    label: 'Starter',
    description: 'Balanced 1855 Silver Creek lobby with one safe off to the right.',
    fixtures: [
      { type: 'teller', col: 7, row: 4 },
      { type: 'teller', col: 14, row: 4 },
      { type: 'safe', col: 21, row: 2 },
      { type: 'bench', col: 3, row: 8 },
      { type: 'bench', col: 20, row: 8 },
      { type: 'stove', col: 2, row: 3 },
      { type: 'guard', col: 12, row: 9 },
    ],
  },
  {
    id: 'vault-back',
    label: 'Vault Back',
    description: 'Tight safe behind center counters cuts runner trip distance sharply.',
    fixtures: [
      { type: 'teller', col: 9, row: 4 },
      { type: 'teller', col: 15, row: 4 },
      { type: 'safe', col: 12, row: 1 },
      { type: 'stanchion', col: 10, row: 7 },
      { type: 'stanchion', col: 15, row: 7 },
      { type: 'bench', col: 5, row: 8 },
      { type: 'bench', col: 19, row: 8 },
      { type: 'stove', col: 4, row: 5 },
      { type: 'guard', col: 12, row: 9 },
    ],
  },
  {
    id: 'bottleneck',
    label: 'Bottleneck',
    description: 'Far safe & tight ropes show queue spillover and long refill trips.',
    fixtures: [
      { type: 'teller', col: 3, row: 4 },
      { type: 'safe', col: 23, row: 10 },
      { type: 'stanchion', col: 8, row: 6 },
      { type: 'stanchion', col: 9, row: 6 },
      { type: 'stanchion', col: 10, row: 6 },
      { type: 'stanchion', col: 11, row: 6 },
      { type: 'stanchion', col: 12, row: 6 },
      { type: 'stanchion', col: 13, row: 6 },
      { type: 'stanchion', col: 14, row: 6 },
      { type: 'stanchion', col: 15, row: 6 },
      { type: 'stanchion', col: 16, row: 6 },
      { type: 'bench', col: 18, row: 3 },
    ],
  },
  {
    id: 'fortress',
    label: 'Fortress',
    description: 'Twin guards, dual safes behind 3 tellers, warm hearth & rope lanes.',
    fixtures: [
      { type: 'teller', col: 6, row: 4 },
      { type: 'teller', col: 12, row: 4 },
      { type: 'teller', col: 18, row: 4 },
      { type: 'safe', col: 8, row: 1 },
      { type: 'safe', col: 16, row: 1 },
      { type: 'guard', col: 5, row: 8 },
      { type: 'guard', col: 20, row: 8 },
      { type: 'stanchion', col: 10, row: 7 },
      { type: 'stanchion', col: 15, row: 7 },
      { type: 'bench', col: 2, row: 9 },
      { type: 'bench', col: 22, row: 9 },
      { type: 'stove', col: 12, row: 9 },
    ],
  },
];

export interface FloorFlowSnapshot {
  version: 1;
  seed: number;
  cash: number;
  servedCount: number;
  walkoutCount: number;
  presetId: PresetId;
  paused: boolean;
  speed: 1 | 2;
  fixtures: Array<{ type: FixtureType; col: number; row: number }>;
}

const PATRON_KINDS: readonly CharacterArchetype[] = ['prospector', 'rancher', 'lady', 'sheriff'];
const DIRS: readonly GridPoint[] = [
  { col: 1, row: 0 },
  { col: -1, row: 0 },
  { col: 0, row: 1 },
  { col: 0, row: -1 },
];

export function gridToWorldCenter(col: number, row: number): { x: number; y: number } {
  return {
    x: GRID_ORIGIN_X + col * TILE_SIZE + TILE_SIZE * 0.5,
    y: GRID_ORIGIN_Y + row * TILE_SIZE + TILE_SIZE * 0.5,
  };
}

export function worldToGrid(wx: number, wy: number): GridPoint | null {
  const col = Math.floor((wx - GRID_ORIGIN_X) / TILE_SIZE);
  const row = Math.floor((wy - GRID_ORIGIN_Y) / TILE_SIZE);
  if (col < 0 || col >= GRID_COLS || row < 0 || row >= GRID_ROWS) return null;
  return { col, row };
}

function tileKey(col: number, row: number): number {
  return row * GRID_COLS + col;
}

/**
 * Pure TypeScript simulation for Prototype 3: Blueprint & Floor Flow.
 * Features real grid-snapping placement, 4-way BFS pathfinding, live teller-to-safe
 * cash refill runners, queue comfort auras, and raycasted guard sightline coverage.
 */
export class FloorFlowSim {
  seed = 1855;
  private rng = new SeededRng(1855);

  cash = STARTING_BUDGET;
  servedCount = 0;
  walkoutCount = 0;
  elapsedSimSec = 0;
  paused = false;
  speed: 1 | 2 = 1;
  activePreset: PresetId = 'starter';

  fixtures: PlacedFixture[] = [];
  patrons: PatronAgent[] = [];
  private nextFixtureId = 1;
  private nextPatronId = 1;
  private spawnTimer = 0.8;
  private waitSamples: number[] = [];
  private serveTimestamps: number[] = [];

  // Recomputed whenever layout changes
  blocked: boolean[] = new Array(GRID_COLS * GRID_ROWS).fill(false);
  sightBlocked: boolean[] = new Array(GRID_COLS * GRID_ROWS).fill(false);
  sightCovered: boolean[] = new Array(GRID_COLS * GRID_ROWS).fill(false);
  comfortField: number[] = new Array(GRID_COLS * GRID_ROWS).fill(0);
  queueHeat: number[] = new Array(GRID_COLS * GRID_ROWS).fill(0);
  entranceDist: number[] = new Array(GRID_COLS * GRID_ROWS).fill(-1);
  vaultRoutes: RoutePreview[] = [];
  entranceRoutes: RoutePreview[] = [];
  uncoveredTargetIds: Set<string> = new Set();
  metrics: FloorFlowMetrics;

  // Event hook for SFX & floating popups
  onEvent: ((ev: { kind: 'serve' | 'walkout' | 'refill'; x: number; y: number; text: string }) => void) | null = null;

  constructor(seed = 1855) {
    this.seed = seed;
    this.metrics = {
      tellerCount: 0,
      safeCount: 0,
      guardCount: 0,
      reachableTellers: 0,
      avgVaultTrip: 0,
      avgEntranceDist: 0,
      safetyPct: 0,
      coveredTargets: 0,
      totalTargets: 1,
      throughputPerHour: 0,
      avgWaitSec: 0,
      bottleneckNote: '',
    };
    this.applyPreset('starter', true);
  }

  applyPreset(presetId: PresetId, resetBudget = true): void {
    const preset = LAYOUT_PRESETS.find((p) => p.id === presetId) ?? LAYOUT_PRESETS[0]!;
    this.activePreset = preset.id;
    this.rng = new SeededRng(this.seed);
    this.fixtures = [];
    this.patrons = [];
    this.nextFixtureId = 1;
    this.nextPatronId = 1;
    this.spawnTimer = 0.6;
    this.waitSamples = [];
    this.serveTimestamps = [];
    this.elapsedSimSec = 0;
    this.queueHeat.fill(0);

    if (resetBudget) {
      this.cash = STARTING_BUDGET;
      this.servedCount = 0;
      this.walkoutCount = 0;
    }

    for (const item of preset.fixtures) {
      this.insertFixtureRaw(item.type, item.col, item.row);
    }
    this.recomputeAnalysis();
  }

  private insertFixtureRaw(type: FixtureType, col: number, row: number): PlacedFixture {
    const fx: PlacedFixture = {
      id: this.nextFixtureId++,
      type,
      col,
      row,
    };
    if (type === 'teller') {
      const seat = gridToWorldCenter(col + 0.5, row - 0.6);
      fx.cashPips = 3;
      fx.maxCashPips = 3;
      fx.runnerState = 'atDesk';
      fx.runnerX = seat.x;
      fx.runnerY = seat.y;
      fx.runnerPath = [];
      fx.runnerWaitTimer = 0;
      fx.runnerTargetSafeId = null;
      fx.serveTimer = 0;
      fx.activePatronId = null;
    } else if (type === 'guard') {
      fx.guardLookLeft = false;
    }
    this.fixtures.push(fx);
    return fx;
  }

  private isDoorZone(col: number, row: number): boolean {
    return row >= GRID_ROWS - 2 && col >= 11 && col <= 14;
  }

  getFixtureAt(col: number, row: number): PlacedFixture | null {
    for (const fx of this.fixtures) {
      const spec = FIXTURE_SPECS[fx.type];
      if (col >= fx.col && col < fx.col + spec.w && row >= fx.row && row < fx.row + spec.h) {
        return fx;
      }
    }
    return null;
  }

  canPlace(type: FixtureType, col: number, row: number): { ok: boolean; reason: string } {
    const spec = FIXTURE_SPECS[type];
    if (col < 0 || row < 0 || col + spec.w > GRID_COLS || row + spec.h > GRID_ROWS) {
      return { ok: false, reason: 'Out of bounds' };
    }
    // Keep top row reserved behind counters only for safe/stove/stanchion/guard (teller needs runner room above)
    if (type === 'teller' && row < 1) {
      return { ok: false, reason: 'Leave space behind desk' };
    }
    for (let r = row; r < row + spec.h; r += 1) {
      for (let c = col; c < col + spec.w; c += 1) {
        if (this.isDoorZone(c, r)) {
          return { ok: false, reason: 'Keep entrance clear' };
        }
        if (this.getFixtureAt(c, r)) {
          return { ok: false, reason: 'Tile occupied' };
        }
      }
    }
    if (this.cash < spec.cost) {
      return { ok: false, reason: `Need $${spec.cost}` };
    }
    return { ok: true, reason: `Place ${spec.shortLabel} (-$${spec.cost})` };
  }

  placeFixture(type: FixtureType, col: number, row: number): { ok: boolean; note: string; cost: number } {
    const check = this.canPlace(type, col, row);
    if (!check.ok) return { ok: false, note: check.reason, cost: 0 };
    const spec = FIXTURE_SPECS[type];
    this.cash -= spec.cost;
    this.insertFixtureRaw(type, col, row);
    this.rerouteAfterLayoutChange();
    return { ok: true, note: `-$${spec.cost} ${spec.shortLabel}`, cost: spec.cost };
  }

  demolishAt(col: number, row: number): { ok: boolean; note: string; refund: number; type?: FixtureType } {
    const fx = this.getFixtureAt(col, row);
    if (!fx) return { ok: false, note: 'Nothing here', refund: 0 };
    const spec = FIXTURE_SPECS[fx.type];
    this.fixtures = this.fixtures.filter((f) => f.id !== fx.id);
    this.cash += spec.refund;

    // Release any patrons waiting on this teller
    if (fx.type === 'teller') {
      for (const p of this.patrons) {
        if (p.targetTellerId === fx.id) {
          p.targetTellerId = null;
          p.state = 'leaving';
          p.path = this.findPath(this.agentTile(p.x, p.y), DOOR_TILES[0]!) ?? [];
        }
      }
    }

    this.rerouteAfterLayoutChange();
    return { ok: true, note: `+$${spec.refund} refund`, refund: spec.refund, type: fx.type };
  }

  private rerouteAfterLayoutChange(): void {
    this.recomputeAnalysis();
    for (const p of this.patrons) {
      const start = this.agentTile(p.x, p.y);
      if (p.state === 'leaving') {
        p.path = this.findPath(start, DOOR_TILES[0]!) ?? [];
      } else if (p.state === 'walkingToTeller' && p.targetTellerId !== null) {
        const teller = this.fixtures.find((f) => f.id === p.targetTellerId);
        const stand = teller ? this.getTellerFrontTile(teller) : null;
        if (stand) {
          p.path = this.findPath(start, stand) ?? [];
        } else {
          p.state = 'leaving';
          p.path = this.findPath(start, DOOR_TILES[0]!) ?? [];
        }
      }
    }
    for (const fx of this.fixtures) {
      if (fx.type !== 'teller') continue;
      if (fx.runnerState === 'toSafe') {
        const safe = this.findNearestSafeForTeller(fx);
        if (safe) {
          fx.runnerPath = safe.points;
          fx.runnerTargetSafeId = safe.safeId;
        } else {
          fx.runnerState = 'toDesk';
          fx.runnerPath = this.findPath(this.agentTile(fx.runnerX ?? 0, fx.runnerY ?? 0), this.getTellerBackTile(fx)!) ?? [];
        }
      } else if (fx.runnerState === 'toDesk') {
        const back = this.getTellerBackTile(fx);
        fx.runnerPath = back ? (this.findPath(this.agentTile(fx.runnerX ?? 0, fx.runnerY ?? 0), back) ?? []) : [];
      }
    }
  }

  private isWalkable(col: number, row: number): boolean {
    if (col < 0 || col >= GRID_COLS || row < 0 || row >= GRID_ROWS) return false;
    return !this.blocked[tileKey(col, row)];
  }

  private getAdjacentWalkable(fx: PlacedFixture, preferRows: number[]): GridPoint[] {
    const spec = FIXTURE_SPECS[fx.type];
    const pts: GridPoint[] = [];
    for (const rOff of preferRows) {
      const r = fx.row + rOff;
      for (let c = fx.col; c < fx.col + spec.w; c += 1) {
        if (this.isWalkable(c, r)) pts.push({ col: c, row: r });
      }
    }
    if (pts.length > 0) return pts;
    // Fallback: any orthogonal neighbor
    for (let r = fx.row - 1; r <= fx.row + spec.h; r += 1) {
      for (let c = fx.col - 1; c <= fx.col + spec.w; c += 1) {
        const onCorner = (r === fx.row - 1 || r === fx.row + spec.h) && (c === fx.col - 1 || c === fx.col + spec.w);
        if (onCorner) continue;
        if (this.isWalkable(c, r)) pts.push({ col: c, row: r });
      }
    }
    return pts;
  }

  getTellerFrontTile(fx: PlacedFixture): GridPoint | null {
    const opts = this.getAdjacentWalkable(fx, [1]);
    return opts[0] ?? null;
  }

  getTellerBackTile(fx: PlacedFixture): GridPoint | null {
    const opts = this.getAdjacentWalkable(fx, [-1]);
    return opts[0] ?? null;
  }

  getSafeAccessTiles(fx: PlacedFixture): GridPoint[] {
    return this.getAdjacentWalkable(fx, [1, -1]);
  }

  private agentTile(wx: number, wy: number): GridPoint {
    const col = Math.max(0, Math.min(GRID_COLS - 1, Math.floor((wx - GRID_ORIGIN_X) / TILE_SIZE)));
    const row = Math.max(0, Math.min(GRID_ROWS - 1, Math.floor((wy - GRID_ORIGIN_Y) / TILE_SIZE)));
    return { col, row };
  }

  findPath(start: GridPoint, goal: GridPoint): GridPoint[] | null {
    if (start.col === goal.col && start.row === goal.row) return [goal];
    if (!this.isWalkable(goal.col, goal.row)) return null;

    const total = GRID_COLS * GRID_ROWS;
    const prev = new Int32Array(total).fill(-1);
    const startIdx = tileKey(start.col, start.row);
    const goalIdx = tileKey(goal.col, goal.row);
    const queue: number[] = [startIdx];
    prev[startIdx] = startIdx;

    let head = 0;
    while (head < queue.length) {
      const curr = queue[head++]!;
      if (curr === goalIdx) break;
      const c = curr % GRID_COLS;
      const r = Math.floor(curr / GRID_COLS);
      for (const d of DIRS) {
        const nc = c + d.col;
        const nr = r + d.row;
        if (!this.isWalkable(nc, nr)) continue;
        const nIdx = tileKey(nc, nr);
        if (prev[nIdx] !== -1) continue;
        prev[nIdx] = curr;
        queue.push(nIdx);
      }
    }

    if (prev[goalIdx] === -1) return null;
    const path: GridPoint[] = [];
    let cur = goalIdx;
    while (cur !== startIdx) {
      path.push({ col: cur % GRID_COLS, row: Math.floor(cur / GRID_COLS) });
      cur = prev[cur]!;
    }
    path.reverse();
    return path;
  }

  private findNearestSafeForTeller(teller: PlacedFixture): { safeId: number; points: GridPoint[]; length: number } | null {
    const back = this.getTellerBackTile(teller);
    if (!back) return null;
    let best: { safeId: number; points: GridPoint[]; length: number } | null = null;
    for (const fx of this.fixtures) {
      if (fx.type !== 'safe') continue;
      for (const access of this.getSafeAccessTiles(fx)) {
        const p = this.findPath(back, access);
        if (!p) continue;
        if (!best || p.length < best.length) {
          best = { safeId: fx.id, points: p, length: p.length };
        }
      }
    }
    return best;
  }

  private hasLineOfSight(a: GridPoint, b: GridPoint): boolean {
    const dx = b.col - a.col;
    const dy = b.row - a.row;
    const steps = Math.max(Math.abs(dx), Math.abs(dy)) * 3;
    if (steps === 0) return true;
    for (let i = 1; i < steps; i += 1) {
      const t = i / steps;
      const c = Math.round(a.col + dx * t);
      const r = Math.round(a.row + dy * t);
      if (c === a.col && r === a.row) continue;
      if (c === b.col && r === b.row) continue;
      if (c < 0 || c >= GRID_COLS || r < 0 || r >= GRID_ROWS) return false;
      if (this.sightBlocked[tileKey(c, r)]) return false;
    }
    return true;
  }

  recomputeAnalysis(): void {
    this.blocked.fill(false);
    this.sightBlocked.fill(false);
    this.sightCovered.fill(false);
    this.comfortField.fill(0);
    this.entranceDist.fill(-1);
    this.vaultRoutes = [];
    this.entranceRoutes = [];
    this.uncoveredTargetIds = new Set();

    for (const fx of this.fixtures) {
      const spec = FIXTURE_SPECS[fx.type];
      for (let r = fx.row; r < fx.row + spec.h; r += 1) {
        for (let c = fx.col; c < fx.col + spec.w; c += 1) {
          if (spec.solid) this.blocked[tileKey(c, r)] = true;
          if (spec.blocksSight) this.sightBlocked[tileKey(c, r)] = true;
        }
      }
    }

    // BFS distance field from entrance
    const q: number[] = [];
    for (const d of DOOR_TILES) {
      const idx = tileKey(d.col, d.row);
      this.entranceDist[idx] = 0;
      q.push(idx);
    }
    let head = 0;
    while (head < q.length) {
      const curr = q[head++]!;
      const c = curr % GRID_COLS;
      const r = Math.floor(curr / GRID_COLS);
      const nextDist = this.entranceDist[curr]! + 1;
      for (const dir of DIRS) {
        const nc = c + dir.col;
        const nr = r + dir.row;
        if (!this.isWalkable(nc, nr)) continue;
        const nIdx = tileKey(nc, nr);
        if (this.entranceDist[nIdx] !== -1) continue;
        this.entranceDist[nIdx] = nextDist;
        q.push(nIdx);
      }
    }

    // Comfort aura field (stoves + benches)
    for (const fx of this.fixtures) {
      if (fx.type !== 'stove' && fx.type !== 'bench') continue;
      const cx = fx.col + (FIXTURE_SPECS[fx.type].w - 1) * 0.5;
      const cy = fx.row + (FIXTURE_SPECS[fx.type].h - 1) * 0.5;
      const radius = fx.type === 'stove' ? 4.4 : 3.2;
      const power = fx.type === 'stove' ? 0.45 : 0.35;
      for (let r = 0; r < GRID_ROWS; r += 1) {
        for (let c = 0; c < GRID_COLS; c += 1) {
          const dist = Math.hypot(c - cx, r - cy);
          if (dist <= radius) {
            const idx = tileKey(c, r);
            this.comfortField[idx] = Math.min(0.85, (this.comfortField[idx] ?? 0) + power * (1 - dist / (radius + 0.8)));
          }
        }
      }
    }

    // Guard raycasted sightline coverage (radius 9.5 tiles)
    const guards = this.fixtures.filter((f) => f.type === 'guard');
    for (const g of guards) {
      for (let r = 0; r < GRID_ROWS; r += 1) {
        for (let c = 0; c < GRID_COLS; c += 1) {
          const dist = Math.hypot(c - g.col, r - g.row);
          if (dist <= 9.5 && this.hasLineOfSight(g, { col: c, row: r })) {
            this.sightCovered[tileKey(c, r)] = true;
          }
        }
      }
    }

    // Safety target checks: entrance + every safe + every teller
    let coveredTargets = 0;
    let totalTargets = 1; // entrance
    const doorCheck = DOOR_TILES.some((d) => this.sightCovered[tileKey(d.col, d.row)]);
    if (doorCheck) coveredTargets += 1;
    else this.uncoveredTargetIds.add('door');

    const safes = this.fixtures.filter((f) => f.type === 'safe');
    const tellers = this.fixtures.filter((f) => f.type === 'teller');

    for (const fx of [...safes, ...tellers]) {
      totalTargets += 1;
      const spec = FIXTURE_SPECS[fx.type];
      let visible = false;
      for (let r = fx.row; r < fx.row + spec.h; r += 1) {
        for (let c = fx.col; c < fx.col + spec.w; c += 1) {
          if (this.sightCovered[tileKey(c, r)]) visible = true;
          // Also accept direct neighbor visibility for solid safes/counters facing a guard
          for (const d of DIRS) {
            const nc = c + d.col;
            const nr = r + d.row;
            if (nc >= 0 && nc < GRID_COLS && nr >= 0 && nr < GRID_ROWS && this.sightCovered[tileKey(nc, nr)]) {
              if (guards.some((g) => Math.hypot(nc - g.col, nr - g.row) <= 9.5 && this.hasLineOfSight(g, { col: nc, row: nr }))) {
                visible = true;
              }
            }
          }
        }
      }
      if (visible) coveredTargets += 1;
      else this.uncoveredTargetIds.add(`fx-${fx.id}`);
    }

    // Vault & entrance route previews
    let vaultSum = 0;
    let vaultCount = 0;
    let entSum = 0;
    let reachableTellers = 0;
    for (const t of tellers) {
      const front = this.getTellerFrontTile(t);
      if (front) {
        const entPath = this.findPath(DOOR_TILES[0]!, front);
        if (entPath) {
          reachableTellers += 1;
          entSum += entPath.length;
          this.entranceRoutes.push({ from: DOOR_TILES[0]!, to: front, points: entPath, length: entPath.length });
        }
      }
      const bestSafe = this.findNearestSafeForTeller(t);
      const back = this.getTellerBackTile(t);
      if (bestSafe && back) {
        vaultSum += bestSafe.length * 2;
        vaultCount += 1;
        this.vaultRoutes.push({
          from: back,
          to: bestSafe.points[bestSafe.points.length - 1] ?? back,
          points: bestSafe.points,
          length: bestSafe.length * 2,
        });
      }
    }

    const avgVaultTrip = vaultCount > 0 ? Math.round((vaultSum / vaultCount) * 10) / 10 : 0;
    const avgEntranceDist = reachableTellers > 0 ? Math.round((entSum / reachableTellers) * 10) / 10 : 0;
    const safetyPct = Math.round((coveredTargets / Math.max(1, totalTargets)) * 100);

    // Projected theoretical throughput (patrons / hr) blends reachable tellers + safe round-trip
    const refillPenalty = safes.length === 0 ? 4.5 : Math.min(3.5, avgVaultTrip / 12);
    const theoreticalHr = reachableTellers === 0 ? 0 : Math.round(reachableTellers * (36 / (1.35 + refillPenalty * 0.45)));
    const rollingHr = this.computeRollingThroughput();
    const throughputPerHour = this.serveTimestamps.length >= 3 ? Math.round(rollingHr * 0.65 + theoreticalHr * 0.35) : theoreticalHr;

    const avgWaitSec =
      this.waitSamples.length > 0
        ? Math.round((this.waitSamples.reduce((a, b) => a + b, 0) / this.waitSamples.length) * 10) / 10
        : 0;

    let bottleneckNote = 'Flow looks balanced.';
    if (tellers.length === 0) bottleneckNote = 'Place a Teller Desk to open service.';
    else if (reachableTellers === 0) bottleneckNote = 'Blocked! Clear a path from Entrance to Teller.';
    else if (safes.length === 0) bottleneckNote = 'No Iron Safe! Tellers cannot refill cash.';
    else if (avgVaultTrip > 24) bottleneckNote = 'Long vault walk — move Safe closer behind Tellers.';
    else if (safetyPct < 55) bottleneckNote = 'Blind spot! Add or reposition a Guard Post.';
    else if (guards.length > 0 && safetyPct >= 90 && avgVaultTrip <= 14) bottleneckNote = 'Clockwork! Fast vault loop & tight sightlines.';

    this.metrics = {
      tellerCount: tellers.length,
      safeCount: safes.length,
      guardCount: guards.length,
      reachableTellers,
      avgVaultTrip,
      avgEntranceDist,
      safetyPct,
      coveredTargets,
      totalTargets,
      throughputPerHour,
      avgWaitSec,
      bottleneckNote,
    };
  }

  private computeRollingThroughput(): number {
    if (this.serveTimestamps.length === 0) return 0;
    const windowSec = 25;
    const cutoff = this.elapsedSimSec - windowSec;
    const recent = this.serveTimestamps.filter((t) => t >= cutoff).length;
    const denom = Math.max(8, Math.min(windowSec, this.elapsedSimSec));
    // Scale 1 simulated second as ~3.6 real lobby seconds => patrons/hr
    return Math.round((recent / denom) * 90);
  }

  private moveAlongPath(
    x: number,
    y: number,
    path: GridPoint[],
    speedPx: number,
    dt: number,
  ): { x: number; y: number; arrived: boolean; moved: boolean } {
    if (path.length === 0) return { x, y, arrived: true, moved: false };
    const next = path[0]!;
    const target = gridToWorldCenter(next.col, next.row);
    const dx = target.x - x;
    const dy = target.y - y;
    const dist = Math.hypot(dx, dy);
    const step = speedPx * dt;
    if (dist <= step) {
      path.shift();
      return { x: target.x, y: target.y, arrived: path.length === 0, moved: true };
    }
    return {
      x: x + (dx / dist) * step,
      y: y + (dy / dist) * step,
      arrived: false,
      moved: true,
    };
  }

  update(rawDt: number): void {
    if (this.paused) return;
    const dt = rawDt * this.speed;
    this.elapsedSimSec += dt;

    // Slowly fade queue heatmap
    for (let i = 0; i < this.queueHeat.length; i += 1) {
      this.queueHeat[i] = Math.max(0, this.queueHeat[i]! - dt * 0.22);
    }

    const tellers = this.fixtures.filter((f) => f.type === 'teller');
    const safes = this.fixtures.filter((f) => f.type === 'safe');

    // Update teller runners (refill trips + service)
    for (const t of tellers) {
      const seat = gridToWorldCenter(t.col + 0.5, t.row - 0.55);
      if (t.runnerX === undefined || t.runnerY === undefined) {
        t.runnerX = seat.x;
        t.runnerY = seat.y;
      }

      if (t.runnerState === 'toSafe') {
        const res = this.moveAlongPath(t.runnerX, t.runnerY, t.runnerPath ?? [], 56, dt);
        t.runnerX = res.x;
        t.runnerY = res.y;
        if (res.arrived) {
          t.runnerState = 'refilling';
          t.runnerWaitTimer = 0.7;
        }
      } else if (t.runnerState === 'refilling') {
        t.runnerWaitTimer = (t.runnerWaitTimer ?? 0) - dt;
        if (t.runnerWaitTimer <= 0) {
          t.cashPips = t.maxCashPips ?? 3;
          this.onEvent?.({ kind: 'refill', x: t.runnerX, y: t.runnerY - 14, text: 'REFILL!' });
          const back = this.getTellerBackTile(t);
          t.runnerState = 'toDesk';
          t.runnerPath = back ? (this.findPath(this.agentTile(t.runnerX, t.runnerY), back) ?? []) : [];
        }
      } else if (t.runnerState === 'toDesk') {
        const res = this.moveAlongPath(t.runnerX, t.runnerY, t.runnerPath ?? [], 56, dt);
        t.runnerX = res.x;
        t.runnerY = res.y;
        if (res.arrived) {
          t.runnerState = 'atDesk';
          t.runnerX = seat.x;
          t.runnerY = seat.y;
        }
      } else {
        // At desk
        t.runnerX = seat.x;
        t.runnerY = seat.y;
        if ((t.cashPips ?? 0) <= 0 && safes.length > 0) {
          const safeRoute = this.findNearestSafeForTeller(t);
          if (safeRoute) {
            t.runnerState = 'toSafe';
            t.runnerPath = safeRoute.points;
            t.runnerTargetSafeId = safeRoute.safeId;
          }
        }
      }
    }

    // Spawn patrons scaled gently by teller count so bottlenecks become visible
    const targetCap = Math.min(12, Math.max(3, tellers.length * 4));
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0 && this.patrons.length < targetCap && this.metrics.reachableTellers > 0) {
      this.spawnPatron();
      this.spawnTimer = this.rng.range(1.65, 2.8) / Math.max(1, tellers.length * 0.62);
    }

    // Update patrons
    const surviving: PatronAgent[] = [];
    for (const p of this.patrons) {
      p.stepTimer += dt * 7;
      const curTile = this.agentTile(p.x, p.y);
      const comfort = this.comfortField[tileKey(curTile.col, curTile.row)] ?? 0;
      p.comfortBoost = comfort;

      if (p.state === 'waiting') {
        this.queueHeat[tileKey(curTile.col, curTile.row)] = Math.min(
          1,
          (this.queueHeat[tileKey(curTile.col, curTile.row)] ?? 0) + dt * 0.65,
        );
      }

      if (p.state === 'walkingToTeller') {
        const res = this.moveAlongPath(p.x, p.y, p.path, 48, dt);
        p.facingBack = res.y < p.y - 0.1;
        p.x = res.x;
        p.y = res.y;
        if (res.arrived) {
          p.state = 'waiting';
          p.facingBack = true;
        }
      } else if (p.state === 'waiting') {
        p.waitElapsed += dt;
        // Benches & stoves dramatically reduce patience drain!
        const decay = dt * (1 - comfort * 0.65);
        p.patience -= decay;

        const teller = this.fixtures.find((f) => f.id === p.targetTellerId);
        if (!teller) {
          p.state = 'leaving';
          p.path = this.findPath(curTile, DOOR_TILES[0]!) ?? [];
        } else {
          // Check if front of line & teller is ready
          const front = this.getTellerFrontTile(teller);
          const nearFront = front ? Math.hypot(curTile.col - front.col, curTile.row - front.row) <= 1.2 : false;
          if (nearFront && teller.runnerState === 'atDesk' && teller.activePatronId === null && (teller.cashPips ?? 0) > 0) {
            teller.activePatronId = p.id;
            teller.serveTimer = 1.15;
            p.state = 'beingServed';
          } else if (p.patience <= 0) {
            this.walkoutCount += 1;
            p.happy = false;
            p.state = 'leaving';
            p.path = this.findPath(curTile, DOOR_TILES[0]!) ?? [];
            this.onEvent?.({ kind: 'walkout', x: p.x, y: p.y - 16, text: 'LEFT!' });
          }
        }
      } else if (p.state === 'beingServed') {
        p.waitElapsed += dt * 0.2;
        const teller = this.fixtures.find((f) => f.id === p.targetTellerId);
        if (!teller) {
          p.state = 'leaving';
          p.path = this.findPath(curTile, DOOR_TILES[0]!) ?? [];
        } else {
          teller.serveTimer = (teller.serveTimer ?? 0) - dt;
          if (teller.serveTimer <= 0) {
            teller.activePatronId = null;
            teller.cashPips = Math.max(0, (teller.cashPips ?? 1) - 1);
            this.cash += p.payout;
            this.servedCount += 1;
            this.serveTimestamps.push(this.elapsedSimSec);
            this.waitSamples.push(p.waitElapsed);
            if (this.waitSamples.length > 20) this.waitSamples.shift();
            p.happy = true;
            p.state = 'leaving';
            p.facingBack = false;
            p.path = this.findPath(curTile, DOOR_TILES[0]!) ?? [];
            this.onEvent?.({ kind: 'serve', x: p.x, y: p.y - 18, text: `+$${p.payout}` });
          }
        }
      } else {
        const res = this.moveAlongPath(p.x, p.y, p.path, p.happy ? 52 : 60, dt);
        p.facingBack = false;
        p.x = res.x;
        p.y = res.y;
        if (res.arrived) {
          continue; // Exited bank
        }
      }

      surviving.push(p);
    }
    this.patrons = surviving;

    // Guards gently glance left/right toward nearest patron
    for (const g of this.fixtures) {
      if (g.type !== 'guard') continue;
      if (this.patrons.length > 0) {
        const gWorld = gridToWorldCenter(g.col, g.row);
        const nearest = this.patrons[0]!;
        g.guardLookLeft = nearest.x < gWorld.x;
      }
    }

    // Periodically refresh rolling throughput
    if (Math.floor((this.elapsedSimSec - dt) * 2) !== Math.floor(this.elapsedSimSec * 2)) {
      this.recomputeThroughputOnly();
    }
  }

  private recomputeThroughputOnly(): void {
    const safes = this.fixtures.filter((f) => f.type === 'safe');
    const refillPenalty = safes.length === 0 ? 4.5 : Math.min(3.5, this.metrics.avgVaultTrip / 12);
    const theoreticalHr =
      this.metrics.reachableTellers === 0
        ? 0
        : Math.round(this.metrics.reachableTellers * (36 / (1.35 + refillPenalty * 0.45)));
    const rollingHr = this.computeRollingThroughput();
    this.metrics.throughputPerHour =
      this.serveTimestamps.length >= 3 ? Math.round(rollingHr * 0.65 + theoreticalHr * 0.35) : theoreticalHr;
    this.metrics.avgWaitSec =
      this.waitSamples.length > 0
        ? Math.round((this.waitSamples.reduce((a, b) => a + b, 0) / this.waitSamples.length) * 10) / 10
        : 0;
  }

  private spawnPatron(): void {
    const candidates: Array<{ teller: PlacedFixture; front: GridPoint; path: GridPoint[]; score: number }> = [];
    for (const fx of this.fixtures) {
      if (fx.type !== 'teller') continue;
      const front = this.getTellerFrontTile(fx);
      if (!front) continue;
      const spawnDoor = this.rng.pick(DOOR_TILES);
      const path = this.findPath(spawnDoor, front);
      if (!path) continue;
      const load = this.patrons.filter((p) => p.targetTellerId === fx.id && p.state !== 'leaving').length;
      candidates.push({ teller: fx, front, path, score: load * 6 + path.length * 0.3 });
    }
    if (candidates.length === 0) return;
    candidates.sort((a, b) => a.score - b.score);
    const chosen = candidates[0]!;
    const spawnPos = gridToWorldCenter(DOOR_TILES[0]!.col, DOOR_TILES[0]!.row);

    // Offset stop position slightly if others are queued at this teller
    const alreadyWaiting = this.patrons.filter((p) => p.targetTellerId === chosen.teller.id && p.state !== 'leaving').length;
    const queuePath = alreadyWaiting > 0 && chosen.path.length > alreadyWaiting ? chosen.path.slice(0, -Math.min(alreadyWaiting, 3)) : chosen.path;

    const maxPatience = this.rng.range(11, 15.5);
    this.patrons.push({
      id: this.nextPatronId++,
      kind: this.rng.pick(PATRON_KINDS),
      x: spawnPos.x + this.rng.range(-4, 4),
      y: spawnPos.y,
      state: 'walkingToTeller',
      path: queuePath,
      targetTellerId: chosen.teller.id,
      patience: maxPatience,
      maxPatience,
      payout: this.rng.int(18, 30),
      waitElapsed: 0,
      stepTimer: this.rng.range(0, 6),
      facingBack: true,
      happy: true,
      comfortBoost: 0,
    });
  }

  toSnapshot(): FloorFlowSnapshot {
    return {
      version: 1,
      seed: this.seed,
      cash: this.cash,
      servedCount: this.servedCount,
      walkoutCount: this.walkoutCount,
      presetId: this.activePreset,
      paused: this.paused,
      speed: this.speed,
      fixtures: this.fixtures.map((f) => ({ type: f.type, col: f.col, row: f.row })),
    };
  }

  loadSnapshot(raw: unknown): boolean {
    if (!raw || typeof raw !== 'object') return false;
    const s = raw as Partial<FloorFlowSnapshot>;
    if (s.version !== 1 || !Array.isArray(s.fixtures)) return false;
    if (typeof s.cash !== 'number' || typeof s.seed !== 'number') return false;

    this.seed = s.seed;
    this.rng = new SeededRng(this.seed);
    this.cash = s.cash;
    this.servedCount = typeof s.servedCount === 'number' ? s.servedCount : 0;
    this.walkoutCount = typeof s.walkoutCount === 'number' ? s.walkoutCount : 0;
    this.activePreset =
      s.presetId === 'starter' || s.presetId === 'vault-back' || s.presetId === 'bottleneck' || s.presetId === 'fortress'
        ? s.presetId
        : 'starter';
    this.paused = Boolean(s.paused);
    this.speed = s.speed === 2 ? 2 : 1;
    this.fixtures = [];
    this.patrons = [];
    this.nextFixtureId = 1;
    this.nextPatronId = 1;
    this.waitSamples = [];
    this.serveTimestamps = [];
    this.elapsedSimSec = 0;
    this.queueHeat.fill(0);

    for (const item of s.fixtures) {
      if (
        item &&
        typeof item.col === 'number' &&
        typeof item.row === 'number' &&
        item.type in FIXTURE_SPECS
      ) {
        this.insertFixtureRaw(item.type, item.col, item.row);
      }
    }
    this.recomputeAnalysis();
    return true;
  }
}
