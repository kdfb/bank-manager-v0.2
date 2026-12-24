# Silver Creek — Synthesis Game Design Document (`v0.2`)

This document translates playtest feedback from Prototype Lab experiments **P0–P5** into the unified game architecture under `src/game/`.

## 1. Playtest Verdict (Keep / Change / Defer)

| Source | Feedback | Synthesis Decision |
|---|---|---|
| **P0** Floor Sandbox | Feel is good. Player character running around is good. Automation comes later. | **Keep:** Playable 3/4 top-down banker (`WASD`/Arrows + tap-to-walk on mobile) inside a warm, tactile Silver Creek bank. |
| **P1** Teller Rush | Day timer is good. Pause isn't for queuing orders — pause automatically when menus or key decisions open. | **Keep & Refine:** Calm `9:00 AM–5:00 PM` day timer with golden-hour light shift. Time **auto-pauses** whenever a person dossier, bank ledger, or evening summary opens. No order-queuing pause cheese. |
| **P2** Loan Desk | Most important pillar to nail. Replace `%` odds with real person profiles (assets, reputation, debts, income). Slow the pace — earning clients requires leaving the bank and exploring town. | **Core Redesign:** Two connected maps (**Bank Branch** ↔ **Silver Creek Main Street**). Six fleshed-out residents with hidden facts, real balance sheets (assets, income, debts, standing), gossip/corroboration via the Gazette & Sheriff, earned accounts, and unhurried relationship loans. **Zero `% chance` displays.** |
| **P3** Floor Flow | Dynamic pathing is nice, but hyper-optimized tight placement isn't the desired fantasy. | **Defer / Soften:** Keep gentle natural movement and cozy branch furnishings. Future branch upgrades will be spacious, aesthetic, and functional without punishing 1-tile optimization. |
| **P4** Delegation | Good systems, keep quietly in the background rather than front-and-center. | **Background Later:** Once the player actually grows town business past early solo days, hireable clerks & runners emerge naturally in the Ledger rather than crowding the starting HUD. |
| **P5** Panic & Robbery | Tension is valuable, but arcade "clicking heads" isn't engaging long-term. | **Evolve:** Replace whack-a-mole clicking with **read-the-room foresight & decisions** — Gazette rumors, liquidity/reserve choices, borrower follow-through, and relationship loyalty during hard weeks. |

## 2. Core Loop (Slow, Earned Frontier Banking)

1. **Morning Bell (9:00 AM):** Review any overnight Gazette rumor, maturing loan note, or scheduled client visit.
2. **Work the Branch & Walk Town:**
   - **Inside the Bank:** Welcome recruited clients who drop by for deposits or inquiries, check the Vault liquidity book, or review active ledgers.
   - **Out on Main Street:** Walk between the Dry Goods Store, Assay Shack, Homestead, Gazette, and Sheriff's Office. Talk with neighbors to learn **who they really are** (assets, income, hidden debts, seasonal outlook) before asking for their business or offering credit.
3. **Key Decisions (Auto-Paused):**
   - Invite a townsperson to open an account once you've earned rapport.
   - Approve, adjust terms (collateral/smaller sum), or decline a loan request strictly from their **human & financial profile** — never a fake probability number.
   - Back small community projects (mill shed, corral, creek bridge) that genuinely raise town prosperity and future deposits.
4. **Closing Bell (5:00 PM):** Calm evening summary reporting visits, cashflow, trust shifts, loan settlements (with narrative reasoning), and tomorrow's rumor.

## 3. Town Residents (Real Fundamentals, No Fake `%`)

Each resident has:
- **Known vs. Hidden Facts:** Players see surface info at first; chatting directly, reading **Evie's Gazette**, or checking with **Sheriff Cole** reveals assets, undeclared debts, and local standing.
- **Honest Financial Sheet:** Assets, steady/seasonal income, current debts, and collateral on hand.
- **Qualitative Standing:** Descriptive reputation (e.g., *"Trusted fixture"*, *"Ambitious, cash-tight"*, *"Smooth talker, transient"*) instead of numeric dice rolls.
- **Earned Business:** Nobody spawns endlessly in a conveyor queue. Getting someone to deposit at your bank — and later qualify for a loan — comes from showing up in Silver Creek.

## 4. Roadmap Beyond This Vertical Slice

1. **Expand Town & Interiors:** Walkable inside buildings (Dry Goods, Saloon, Assay Office, Sheriff's Office) with ambient life and seasonal shifts.
2. **Background Staff Graduation (from P4):** Unlockable first apprentice clerk once client count justifies a wage, keeping automation calm and diegetic.
3. **Non-Arcade Tension Events (from P5):** Multi-day regional shocks (Assay bust, stagecoach delay, timber fire) handled through liquidity planning, borrower workouts, and Sheriff coordination — zero click-spam.
4. **Steam Packaging:** Wrap the pure HTML5/TS build in Tauri or Electron with native fullscreen, crisp integer scale presets, and local save slots.
