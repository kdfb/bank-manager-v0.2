# Bank Manager v0.2 — Silver Creek (1855)

A cozy-with-tension pixel-art banking management sim set in the 1855 frontier town of **Silver Creek**. Built with pure **TypeScript + Vite + HTML5 2D Canvas** at a crisp `640×360` virtual resolution, targeting **web** first (desktop & landscape mobile) with a future **Steam** desktop launch via Tauri or Electron.

> This is a ground-up rebuild (`v0.2`). The earlier prototype remains untouched in [`kdfb/bank-manager`](https://github.com/kdfb/bank-manager) for reference.

## Quick Start

```bash
npm install
npm run dev       # Start local Vite dev server
npm run typecheck # Run strict TypeScript check
npm run build     # Typecheck + production bundle to dist/
```

## Prototype Lab Approach

Instead of guessing how five distinct mechanics should blend, `src/prototypes/` houses isolated 2–5 minute mini-games built on a shared `src/core/` engine:

| ID | Prototype | Pillar | Status |
|---|---|---|---|
| **P0** | Silver Creek Floor Sandbox | Engine, Stardew 3/4 pixels, input, audio | Ready |
| **P1** | Teller Rush & Shift Pacing | Real-time floor + Timed Day vs. Pauseable RT toggle | Planned |
| **P2** | The Loan Officer's Desk | Loan risk, reputation & customer memory | Planned |
| **P3** | Blueprint & Floor Flow | Grid placement, pathfinding & vault distance | Planned |
| **P4** | Delegation & Throughput | Staff hiring, queue routing & optional metrics | Planned |
| **P5** | Panic & Ledger | Reserves, interest rates, bank run & robbery beats | Planned |

## Locked Technical Decisions

- **Perspective:** Top-down 3/4 view *(Stardew Valley / Game Dev Story)*
- **Renderer:** Pure HTML5 2D Canvas (`640×360` offscreen buffer, nearest-neighbor scaling)
- **Simulation:** Fixed 60 Hz timestep (`src/core/engine/loop.ts`) + seeded Mulberry32 PRNG, decoupled from the DOM for future save/load, testing, and desktop wrapping.
- **Audio:** Procedural Web Audio API synthesizer (`src/core/audio/sfx.ts`) during prototyping.
