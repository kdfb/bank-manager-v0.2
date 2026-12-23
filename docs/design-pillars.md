# Design Pillars — Silver Creek (1855)

## Core Vision
- **Setting:** Historical frontier boomtown, 1855 (Silver Creek).
- **Tone:** Mostly cozy, warm, and forgiving — punctuated by dramatic tension beats (bank runs, stagecoach/branch robberies, rush hours, tough loan defaults).
- **Depth:** Accessible core loop with **optional** *Factorio*-style optimization (floor flow, delegation, throughput overlays, reserve/rate math).
- **Perspective & Art:** Top-down 3/4 crisp pixel art (*Stardew Valley* / *Game Dev Story* warmth), `640×360` virtual resolution (`40×22.5` tiles at `16×16` px).
- **Targets:** Web (desktop + landscape mobile) → Steam desktop (Tauri or Electron wrapper).

## 3-Layer Coexistence Model
1. **Morning Bell (Calm Prep):** Layout, upgrades, staffing, rates, rumored events.
2. **Banking Hours (Live Shift):** Customers walk in, queue, get served, trigger chats or tension beats.
3. **Closing Bell (Review):** Short daily tally with an optional deep ledger tab.

## Pacing Experiment (To Resolve in P1)
- Compare **Fixed Timed Days** vs. **Pauseable Real-Time** on the exact same Silver Creek shift scenario before locking the final pacing model.
