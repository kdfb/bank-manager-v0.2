import type { PrototypeDefinition } from '../core/engine/types.ts';
import { p0Sandbox } from './p0-sandbox/index.ts';
import { p1TellerRush } from './p1-teller-rush/index.ts';

export const PROTOTYPES: readonly PrototypeDefinition[] = [
  p0Sandbox,
  p1TellerRush,
  {
    meta: {
      id: 'p2-loan-desk',
      code: 'P2',
      title: 'Loan Officer Desk',
      pillar: 'Risk & Memory',
      question: 'How punchy should recurring Silver Creek pitches feel so townsfolk stay memorable?',
      scope: [
        '6–8 frontier townsfolk with portrait cards, collateral, and repayment odds',
        'Approve, counter-offer, or reject with fast tactile feedback',
        'Choices ripple forward: loyalty, defaults, rumors, and bank-run defense',
      ],
      status: 'planned',
      accent: '#8a3236',
    },
  },
  {
    meta: {
      id: 'p3-floor-flow',
      code: 'P3',
      title: 'Blueprint & Flow',
      pillar: 'Spatial Layout',
      question: 'Does moving the safe, benches, and counters visibly reshape throughput and robbery safety?',
      scope: [
        'Grid-snapping placement, demolish/refund, and walkable pathfinding',
        'Live overlays for queue spillover, vault trip time, and guard sightlines',
        'Placeable tellers, benches, stove, safe, stanchions, and guard post',
      ],
      status: 'planned',
      accent: '#456082',
    },
  },
  {
    meta: {
      id: 'p4-delegation',
      code: 'P4',
      title: 'Delegation Lab',
      pillar: 'Factorio Depth',
      question: 'What makes shifting from clicking patrons to watching staff run clockwork feel deeply rewarding?',
      scope: [
        'Hireable tellers & runners with Speed, Trust, Grit, and Wage traits',
        'Simple queue routing rules (Deposits, Loans, VIPs, Auto-Restock)',
        'Optional throughput overlay: patrons/hr, wait times, bottleneck alerts',
      ],
      status: 'planned',
      accent: '#4a7056',
    },
  },
  {
    meta: {
      id: 'p5-economy-panic',
      code: 'P5',
      title: 'Panic & Robbery',
      pillar: 'Tension Beats',
      question: 'How do we make reserves, bank runs, and hold-ups thrilling yet fair and recoverable?',
      scope: [
        'Interactive controls for interest rates, reserve ratio, and security spend',
        'Three playable beats: Gold Rush Boom, Bank Run Panic, and Branch Robbery',
        'Survive through visual cues, sheriff signal, and loyal townsfolk',
      ],
      status: 'planned',
      accent: '#9a4c2e',
    },
  },
];
