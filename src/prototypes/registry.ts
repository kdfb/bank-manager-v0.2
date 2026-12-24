import type { PrototypeDefinition } from '../core/engine/types.ts';
import { silverCreekGame } from '../game/index.ts';
import { p0Sandbox } from './p0-sandbox/index.ts';
import { p1TellerRush } from './p1-teller-rush/index.ts';
import { p2LoanDesk } from './p2-loan-desk/index.ts';
import { p3FloorFlow } from './p3-floor-flow/index.ts';
import { p4Delegation } from './p4-delegation/index.ts';
import { p5EconomyPanic } from './p5-economy-panic/index.ts';

export const PROTOTYPES: readonly PrototypeDefinition[] = [
  silverCreekGame,
  p0Sandbox,
  p1TellerRush,
  p2LoanDesk,
  p3FloorFlow,
  p4Delegation,
  p5EconomyPanic,
];
