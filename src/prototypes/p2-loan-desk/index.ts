import type { PrototypeContext, PrototypeDefinition, PrototypeHandle } from '../../core/engine/types.ts';
import { getSprites, type CharacterArchetype } from '../../core/render/sprites.ts';
import { PALETTE } from '../../core/theme/palette.ts';
import { LoanDeskRenderer } from './renderer.ts';
import {
  LoanDeskSim,
  STARTING_CASH,
  TOTAL_DAYS,
  getRelationshipLabel,
  getRelationshipTier,
  type DecisionType,
} from './sim.ts';

function paintPortrait(canvas: HTMLCanvasElement, kind: CharacterArchetype): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const sprite = getSprites().characters[kind].front[0]!;
  ctx.drawImage(sprite, 0, 0, 16, 24, 0, 0, canvas.width, canvas.height);
}

const P2_STATE_KEY = 'bm_v02_p2_state';

function saveP2State(sim: LoanDeskSim, showMemory: boolean): void {
  try {
    localStorage.setItem(P2_STATE_KEY, JSON.stringify({ sim: sim.toSnapshot(), showMemory }));
  } catch {
    // Ignore storage errors (e.g. restricted sandbox).
  }
}

function loadP2State(sim: LoanDeskSim): boolean {
  try {
    const raw = localStorage.getItem(P2_STATE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as { sim?: unknown; showMemory?: boolean };
    if (sim.loadSnapshot(parsed?.sim)) {
      return Boolean(parsed.showMemory);
    }
  } catch {
    // Ignore corrupt or unavailable storage.
  }
  return false;
}

function mountLoanDesk(context: PrototypeContext): PrototypeHandle {
  const { input, sfx, onExit } = context;
  const sim = new LoanDeskSim(1855);
  let showMemory = loadP2State(sim);
  const renderer = new LoanDeskRenderer();
  const uiLayer = document.getElementById('ui-layer');

  const hud = document.createElement('div');
  hud.className = 'sandbox-hud';
  const stageOverlay = document.createElement('div');
  stageOverlay.className = 'loan-overlay';
  const hint = document.createElement('div');
  hint.className = 'sandbox-hint';

  const renderAll = (): void => {
    saveP2State(sim, showMemory);
    hud.innerHTML = `
      <div class="hud-left">
        <button type="button" class="wood-btn" id="p2-back-btn">Lab Menu</button>
        <div class="hud-stat"><span>Day</span><strong>${Math.min(sim.day, TOTAL_DAYS)}/${TOTAL_DAYS}</strong></div>
        <div class="hud-stat"><span>Vault</span><strong>$${sim.cash}</strong></div>
        <div class="hud-stat"><span>Trust</span><strong>${sim.trust}%</strong></div>
      </div>
      <div class="hud-right">
        <div class="hud-stat"><span>Allies</span><strong>${sim.getAlliesCount()}/6</strong></div>
        <button type="button" class="wood-btn" id="p2-memory-btn" aria-pressed="${showMemory}">Memory</button>
        <button type="button" class="wood-btn" id="p2-reset-btn">Restart</button>
      </div>
    `;

    hud.querySelector('#p2-back-btn')?.addEventListener('click', () => {
      sfx.playClick();
      onExit();
    });
    hud.querySelector('#p2-memory-btn')?.addEventListener('click', () => {
      sfx.playClick();
      showMemory = !showMemory;
      renderAll();
    });
    hud.querySelector('#p2-reset-btn')?.addEventListener('click', () => {
      sfx.playBell();
      showMemory = false;
      sim.reset(sim.seed);
      renderAll();
    });

    if (showMemory) {
      hint.textContent = 'Reviewing Silver Creek memories & active notes · Click Memory or Esc to return';
      stageOverlay.innerHTML = `
        <section class="parchment-panel loan-card loan-memory-panel" aria-label="Townsfolk Memory Ledger">
          <div class="dossier-title-row">
            <h2 class="dossier-title">Silver Creek Memory Ledger</h2>
            <span class="proto-code" style="background:#4a7056">${sim.activeLoans.length} Active Notes</span>
          </div>
          <div class="memory-list">
            ${sim.roster
              .map((p) => {
                const tier = getRelationshipTier(p.trust);
                return `
                  <div class="memory-row">
                    <div class="memory-top">
                      <strong>${p.name}</strong>
                      <span class="rel-badge rel-${tier}">${getRelationshipLabel(p.trust)}</span>
                    </div>
                    <div class="memory-quote">"${p.lastMemory}"</div>
                    <div class="memory-meta">Repaid ${p.loansRepaid} · Default ${p.loansDefaulted} · Rejected ${p.timesRejected}</div>
                  </div>
                `;
              })
              .join('')}
          </div>
          ${
            sim.activeLoans.length > 0
              ? `
            <div class="active-notes-block">
              <div class="panel-heading"><h2>Outstanding Loans ($${sim.getOutstandingPrincipal()})</h2></div>
              ${sim.activeLoans
                .map(
                  (l) => `
                <div class="active-note-line">
                  <span>${l.personName} · ${l.title}</span>
                  <strong>Due Day ${l.dueDay} · +$${l.principal + l.interest}</strong>
                </div>
              `,
                )
                .join('')}
            </div>
          `
              : ''
          }
          <div class="summary-actions" style="margin-top:8px;">
            <button type="button" class="wood-btn primary" id="p2-close-mem">Close Ledger</button>
          </div>
        </section>
      `;
      stageOverlay.querySelector('#p2-close-mem')?.addEventListener('click', () => {
        sfx.playClick();
        showMemory = false;
        renderAll();
      });
      return;
    }

    if (sim.phase === 'appointment') {
      const offer = sim.getCurrentOffer();
      if (!offer) return;
      const person = sim.getPerson(offer.personId);
      const tier = getRelationshipTier(person.trust);
      const canAfford = sim.canAfford(offer);
      const stdOdds = Math.min(98, Math.round((offer.baseOdds + Math.max(0, person.trust) * 0.04) * 100));
      const ctrOdds = Math.min(98, Math.round((offer.counterOdds + Math.max(0, person.trust) * 0.04) * 100));
      const stdInterest = Math.round(offer.amount * offer.rate);
      const ctrInterest = Math.round(offer.amount * offer.counterRate);

      hint.textContent = `Appointment ${sim.currentIndex + 1} of ${sim.queue.length} · Keys: 1 Approve · 2 Counter · 3 Reject`;

      stageOverlay.innerHTML = `
        <section class="parchment-panel loan-card" aria-label="Loan Appointment">
          <div class="loan-card-header">
            <div class="portrait-frame">
              <canvas id="p2-portrait" width="48" height="72"></canvas>
            </div>
            <div class="loan-who">
              <div class="loan-who-top">
                <h2 class="dossier-title">${person.name}</h2>
                <span class="rel-badge rel-${tier}">${getRelationshipLabel(person.trust)}</span>
              </div>
              <div class="loan-role">${person.role}${offer.isFollowup ? ' · Returning!' : ''}</div>
              <div class="loan-memory-line">Remembers: "${person.lastMemory}"</div>
            </div>
          </div>

          <div class="loan-pitch-box">
            <div class="loan-title">${offer.title}</div>
            <p class="loan-pitch">"${offer.pitch}"</p>
          </div>

          <div class="loan-stats-grid">
            <div class="loan-stat"><span>Ask</span><strong>$${offer.amount}</strong></div>
            <div class="loan-stat"><span>Term</span><strong>${offer.termDays}d</strong></div>
            <div class="loan-stat"><span>Collateral</span><strong>${offer.collateralLabel}</strong></div>
            <div class="loan-stat"><span>Odds</span><strong class="${stdOdds >= 80 ? 'odds-good' : stdOdds >= 60 ? 'odds-mid' : 'odds-risk'}">${stdOdds}%</strong></div>
          </div>

          <div class="loan-actions">
            <button type="button" class="wood-btn primary loan-btn" id="p2-approve" ${canAfford ? '' : 'disabled'}>
              <span>[1] Approve</span>
              <small>+$${stdInterest} · ${stdOdds}%</small>
            </button>
            <button type="button" class="wood-btn loan-btn" id="p2-counter" ${canAfford ? '' : 'disabled'}>
              <span>[2] Counter +Lien</span>
              <small>+$${ctrInterest} · ${ctrOdds}%</small>
            </button>
            <button type="button" class="wood-btn loan-btn danger-btn" id="p2-reject">
              <span>[3] Reject</span>
              <small>Save $${offer.amount}</small>
            </button>
          </div>
          ${canAfford ? '' : '<div class="loan-warn">Low vault cash — reject or wait for maturing notes!</div>'}
        </section>
      `;

      const portrait = stageOverlay.querySelector<HTMLCanvasElement>('#p2-portrait');
      if (portrait) paintPortrait(portrait, person.kind);

      stageOverlay.querySelector('#p2-approve')?.addEventListener('click', () => handleDecision('approve'));
      stageOverlay.querySelector('#p2-counter')?.addEventListener('click', () => handleDecision('counter'));
      stageOverlay.querySelector('#p2-reject')?.addEventListener('click', () => handleDecision('reject'));
      return;
    }

    if (sim.phase === 'dayReport') {
      hint.textContent = 'Morning Bell settlement · Press Enter to open next lending day';
      stageOverlay.innerHTML = `
        <section class="parchment-panel loan-card" aria-label="Morning Bell Report">
          <div class="dossier-title-row">
            <h2 class="dossier-title">Day ${sim.day} · Morning Bell</h2>
            <span class="proto-code" style="background:#b88a2e">Vault $${sim.cash}</span>
          </div>
          <div class="report-list">
            ${sim.lastDayEvents
              .map(
                (ev) => `
              <div class="report-row report-${ev.type}">
                <div class="report-head">
                  <strong>${ev.personName}</strong>
                  ${
                    ev.amountDelta !== 0
                      ? `<span class="report-delta ${ev.amountDelta > 0 ? 'pos' : 'neg'}">${ev.amountDelta > 0 ? '+' : ''}$${ev.amountDelta}</span>`
                      : ''
                  }
                </div>
                <div>${ev.text}</div>
              </div>
            `,
              )
              .join('')}
          </div>
          <div class="summary-actions" style="margin-top:10px;">
            <button type="button" class="wood-btn" id="p2-open-mem">View Memory</button>
            <button type="button" class="wood-btn primary" id="p2-next-day">Open Day ${sim.day}</button>
          </div>
        </section>
      `;
      stageOverlay.querySelector('#p2-open-mem')?.addEventListener('click', () => {
        sfx.playClick();
        showMemory = true;
        renderAll();
      });
      stageOverlay.querySelector('#p2-next-day')?.addEventListener('click', () => {
        sfx.playBell();
        sim.continueToNextDay();
        renderAll();
      });
      return;
    }

    // Final Day 5 Summary
    const netDelta = sim.cash - STARTING_CASH;
    hint.textContent = '5-Day Loan Desk complete · Replay with a fresh seed or return to Lab Menu';
    stageOverlay.innerHTML = `
      <section class="parchment-panel loan-card" aria-label="Five-Day Loan Summary">
        <div class="dossier-title-row">
          <h2 class="dossier-title">Day 5 · Silver Creek Ledger</h2>
          <span class="proto-code" style="background:#4a7056">${sim.getAlliesCount()} Allies</span>
        </div>
        <div class="summary-grid" style="margin-bottom:8px;">
          <div class="summary-metric"><span>Vault</span><strong>$${sim.cash}</strong></div>
          <div class="summary-metric"><span>Net</span><strong>${netDelta >= 0 ? '+' : ''}$${netDelta}</strong></div>
          <div class="summary-metric"><span>Repaid</span><strong>${sim.repaidCount}</strong></div>
          <div class="summary-metric"><span>Defaults</span><strong>${sim.defaultCount}</strong></div>
        </div>
        <div class="report-list" style="max-height:140px;">
          ${sim.roster
            .map(
              (p) => `
            <div class="report-row">
              <div class="report-head">
                <strong>${p.name}</strong>
                <span class="rel-badge rel-${getRelationshipTier(p.trust)}">${getRelationshipLabel(p.trust)}</span>
              </div>
              <div>"${p.lastMemory}"</div>
            </div>
          `,
            )
            .join('')}
        </div>
        <div class="summary-actions" style="margin-top:10px;">
          <button type="button" class="wood-btn" id="p2-sum-menu">Lab Menu</button>
          <button type="button" class="wood-btn primary" id="p2-sum-replay">Replay (New Seed)</button>
        </div>
      </section>
    `;
    stageOverlay.querySelector('#p2-sum-menu')?.addEventListener('click', () => {
      sfx.playClick();
      onExit();
    });
    stageOverlay.querySelector('#p2-sum-replay')?.addEventListener('click', () => {
      sfx.playClosingBell();
      sim.reset(sim.seed + 7);
      renderAll();
    });
  };

  const handleDecision = (decision: DecisionType): void => {
    const prevPhase = sim.phase;
    const res = sim.decide(decision);
    if (!res.ok) {
      sfx.playGrumble();
      renderer.pushPopup(res.note, 200, 160, PALETTE.emberBright);
      return;
    }

    if (decision === 'approve') {
      sfx.playCoin();
      renderer.pushPopup('APPROVED!', 210, 162, PALETTE.sageLight);
    } else if (decision === 'counter') {
      sfx.playVault();
      renderer.pushPopup('COUNTERED!', 210, 162, PALETTE.goldShine);
    } else {
      sfx.playGrumble();
      renderer.pushPopup('REJECTED', 210, 162, '#f28b82');
    }

    if (prevPhase === 'appointment' && sim.phase !== 'appointment') {
      sfx.playClosingBell();
    }

    renderAll();
  };

  uiLayer?.appendChild(hud);
  uiLayer?.appendChild(stageOverlay);
  uiLayer?.appendChild(hint);
  renderAll();

  const offKey = input.onKeyPress((code) => {
    if (code === 'Escape') {
      if (showMemory) {
        showMemory = false;
        sfx.playClick();
        renderAll();
      } else {
        sfx.playClick();
        onExit();
      }
      return;
    }
    if (showMemory) return;

    if (sim.phase === 'appointment') {
      if (code === 'Digit1') handleDecision('approve');
      else if (code === 'Digit2') handleDecision('counter');
      else if (code === 'Digit3') handleDecision('reject');
    } else if (sim.phase === 'dayReport' && (code === 'Enter' || code === 'Space')) {
      sfx.playBell();
      sim.continueToNextDay();
      renderAll();
    }
  });

  return {
    update(dt: number): void {
      renderer.update(dt, sim);
    },
    render(ctx: CanvasRenderingContext2D): void {
      renderer.render(ctx, sim);
    },
    destroy(): void {
      offKey();
      hud.remove();
      stageOverlay.remove();
      hint.remove();
    },
  };
}

export const p2LoanDesk: PrototypeDefinition = {
  meta: {
    id: 'p2-loan-desk',
    code: 'P2',
    title: 'Loan Officer Desk',
    pillar: 'Risk & Memory',
    question: 'How punchy should recurring Silver Creek pitches feel so townsfolk stay memorable?',
    scope: [
      '6 recurring townsfolk with crisp pixel portraits & short pitches',
      'Fast Approve / Counter +Lien / Reject decisions across 5 days',
      'Townsfolk remember your choices, pay back, default, or become allies',
    ],
    status: 'ready',
    accent: '#8a3236',
  },
  mount: mountLoanDesk,
};
