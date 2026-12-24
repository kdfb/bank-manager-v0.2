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

## Playable Build & Prototype Lab

Playtest feedback from the six isolated `src/prototypes/` experiments has been synthesized into **[`docs/synthesis-gdd.md`](docs/synthesis-gdd.md)** and the first combined playable vertical slice in **`src/game/`**.

| ID | Module | Pillar | Status |
|---|---|---|---|
| **GAME** | Silver Creek v0.3 (`src/game/`) | 16-bit Story Arc: NY rush, inside-job robbery, broke start west ($35), routines & chartering | Ready |
| **P0** | Silver Creek Floor Sandbox | Engine, Stardew 3/4 pixels, input, audio | Ready |
| **P1** | Teller Rush & Shift Pacing | Real-time floor + Timed Day vs. Pauseable RT toggle | Ready |
| **P2** | The Loan Officer's Desk | Loan risk, reputation & customer memory | Ready |
| **P3** | Blueprint & Floor Flow | Grid placement, pathfinding & vault distance | Ready |
| **P4** | Delegation & Throughput | Staff hiring, queue routing & optional metrics | Ready |
| **P5** | Panic & Ledger | Reserves, interest rates, bank run & robbery beats | Ready |

## Locked Technical Decisions

- **Perspective:** Top-down 3/4 view *(Stardew Valley / Game Dev Story)*
- **Renderer:** Pure HTML5 2D Canvas (`640×360` direct pixel-crisp surface, nearest-neighbor scaling)
- **Simulation:** Fixed 60 Hz timestep (`src/core/engine/loop.ts`), decoupled from DOM for save/load & future desktop packaging.
- **Audio:** Procedural Web Audio API synthesizer (`src/core/audio/sfx.ts`).
