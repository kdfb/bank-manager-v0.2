import type { PrototypeContext, PrototypeDefinition, PrototypeHandle } from '../../core/engine/types.ts';
import { PALETTE } from '../../core/theme/palette.ts';
import { EconomyPanicRenderer } from './renderer.ts';
import { EconomyPanicSim, type BeatId } from './sim.ts';

const P5_STATE_KEY = 'bm_v02_p5_state';

function saveP5State(sim: EconomyPanicSim): void {
  try {
    localStorage.setItem(P5_STATE_KEY, JSON.stringify(sim.toSnapshot()));
  } catch {
    // Ignore storage errors.
  }
}

function loadP5State(sim: EconomyPanicSim): void {
  try {
    const raw = localStorage.getItem(P5_STATE_KEY);
    if (!raw) return;
    sim.loadSnapshot(JSON.parse(raw));
  } catch {
    // Ignore corrupt/restricted storage.
  }
}

function mountEconomyPanic(context: PrototypeContext): PrototypeHandle {
  const { input, sfx, onExit } = context;
  const sim = new EconomyPanicSim(1855);
  loadP5State(sim);
  const renderer = new EconomyPanicRenderer();
  const uiLayer = document.getElementById('ui-layer');

  const hud = document.createElement('div');
  hud.className = 'sandbox-hud p5-hud';

  const modalWrap = document.createElement('div');
  modalWrap.className = 'p5-modal-wrap';

  const dock = document.createElement('div');
  dock.className = 'p5-dock';

  let lastPhase = sim.phase;
  let lastBeat: BeatId = sim.beat;
  let syncTimer = 0;

  sim.onEvent = (ev) => {
    if (ev.kind === 'coin') {
      sfx.playCoin();
      renderer.pushPopup(ev.text, ev.x, ev.y, PALETTE.goldShine);
    } else if (ev.kind === 'alarm') {
      sfx.playClosingBell();
      renderer.pushPopup(ev.text, ev.x, ev.y, '#ff8c85');
    } else if (ev.kind === 'grumble') {
      sfx.playGrumble();
      renderer.pushPopup(ev.text, ev.x, ev.y, '#f28b82');
    } else if (ev.kind === 'rally') {
      sfx.playBell();
      renderer.pushPopup(ev.text, ev.x, ev.y, '#9ae6b4');
    } else if (ev.kind === 'vault') {
      sfx.playVault();
      renderer.pushPopup(ev.text, ev.x, ev.y, PALETTE.skyDay);
    } else if (ev.kind === 'bell') {
      sfx.playBell();
      renderer.pushPopup(ev.text, ev.x, ev.y, PALETTE.brassLight);
    }
  };

  const persist = (): void => saveP5State(sim);

  const renderHud = (): void => {
    const resPct = sim.getActualReservePct();
    const resCls = resPct >= 40 ? 'p3-good' : resPct >= 25 ? 'p3-mid' : 'p3-risk';

    hud.innerHTML = `
      <div class="hud-left">
        <button type="button" class="wood-btn" id="p5-back-btn">Lab Menu</button>
        <div class="hud-stat"><span>Vault</span><strong id="p5-vault">$${sim.vaultCash}</strong></div>
        <div class="hud-stat"><span>Res</span><strong id="p5-res" class="${resCls}">${resPct}%</strong></div>
        <div class="hud-stat"><span>Trust</span><strong id="p5-trust">${sim.trust}%</strong></div>
        <div class="hud-stat"><span>Beats</span><strong id="p5-beats">${sim.completedBeats.length}/3</strong></div>
      </div>
      <div class="hud-right">
        <button type="button" class="wood-btn" id="p5-pause-btn" aria-pressed="${sim.paused}">${sim.paused ? 'Play' : 'Pause'}</button>
        <button type="button" class="wood-btn" id="p5-reset-btn">Reset</button>
      </div>
    `;

    hud.querySelector('#p5-back-btn')?.addEventListener('click', () => {
      sfx.playClick();
      onExit();
    });
    hud.querySelector('#p5-pause-btn')?.addEventListener('click', () => {
      sfx.playClick();
      sim.paused = !sim.paused;
      persist();
      renderHud();
    });
    hud.querySelector('#p5-reset-btn')?.addEventListener('click', () => {
      sfx.playBell();
      renderer.clearPopups();
      sim.reset(sim.seed);
      persist();
      renderAll();
    });
  };

  const renderModal = (): void => {
    if (sim.phase === 'active') {
      modalWrap.innerHTML = '';
      modalWrap.style.display = 'none';
      return;
    }

    modalWrap.style.display = 'flex';

    if (sim.phase === 'beatReport' && sim.lastSummary) {
      const s = sim.lastSummary;
      const nextBeat = sim.getNextSuggestedBeat();
      const nextLabel = nextBeat === 'boom' ? 'Gold Rush Boom' : nextBeat === 'run' ? 'Bank Run Panic' : 'Branch Robbery';

      modalWrap.innerHTML = `
        <section class="parchment-panel p5-report-card" aria-label="Beat Debrief">
          <div class="dossier-title-row">
            <h2 class="dossier-title">${s.title}</h2>
            <span class="proto-code" style="background:${s.survived ? '#3f6a4d' : '#9d2822'}">${s.survived ? 'Cleared' : 'Recovered'}</span>
          </div>
          <p class="dossier-question" style="margin-bottom:6px;">${s.headline}</p>
          <div class="summary-grid" style="margin:6px 0 8px;">
            <div class="summary-metric"><span>Vault</span><strong>$${sim.vaultCash}</strong></div>
            <div class="summary-metric"><span>Cash Δ</span><strong>${s.cashDelta >= 0 ? `+$${s.cashDelta}` : `-$${Math.abs(s.cashDelta)}`}</strong></div>
            <div class="summary-metric"><span>Trust Δ</span><strong>${s.trustDelta >= 0 ? '+' : ''}${s.trustDelta}%</strong></div>
            <div class="summary-metric"><span>Allies</span><strong>${sim.alliesAvailable}/3</strong></div>
          </div>
          <div class="memory-row" style="margin-bottom:8px;">${s.detail}</div>
          <div class="summary-actions">
            <button type="button" class="wood-btn" id="p5-rep-tune">Tune Levers</button>
            <button type="button" class="wood-btn primary" id="p5-rep-next">Start ${nextLabel}</button>
          </div>
        </section>
      `;

      modalWrap.querySelector('#p5-rep-tune')?.addEventListener('click', () => {
        sfx.playClick();
        sim.continueFromReport();
        persist();
        renderAll();
      });
      modalWrap.querySelector('#p5-rep-next')?.addEventListener('click', () => {
        sfx.playBell();
        sim.startBeat(nextBeat);
        persist();
        renderAll();
      });
      return;
    }

    // Final 3-Beat Ledger Summary
    modalWrap.innerHTML = `
      <section class="parchment-panel p5-report-card" aria-label="All Tension Beats Complete">
        <div class="dossier-title-row">
          <h2 class="dossier-title">Silver Creek Tension Ledger</h2>
          <span class="proto-code" style="background:#4a7056">3/3 Beats</span>
        </div>
        <p class="dossier-question" style="margin-bottom:6px;">
          All three tension beats completed! Did your levers make Boom, Bank Run, and Robbery feel thrilling yet fair?
        </p>
        <div class="summary-grid" style="margin:6px 0 10px;">
          <div class="summary-metric"><span>Vault</span><strong>$${sim.vaultCash}</strong></div>
          <div class="summary-metric"><span>Trust</span><strong>${sim.trust}%</strong></div>
          <div class="summary-metric"><span>Loot Lost</span><strong>$${sim.totalLootLost}</strong></div>
          <div class="summary-metric"><span>Reserve</span><strong>${sim.getActualReservePct()}%</strong></div>
        </div>
        <div class="summary-actions">
          <button type="button" class="wood-btn" id="p5-sum-menu">Lab Menu</button>
          <button type="button" class="wood-btn primary" id="p5-sum-replay">Replay Lab</button>
        </div>
      </section>
    `;

    modalWrap.querySelector('#p5-sum-menu')?.addEventListener('click', () => {
      sfx.playClick();
      onExit();
    });
    modalWrap.querySelector('#p5-sum-replay')?.addEventListener('click', () => {
      sfx.playBell();
      renderer.clearPopups();
      sim.reset(sim.seed + 11);
      persist();
      renderAll();
    });
  };

  const renderDock = (): void => {
    const sec = sim.getSecurityTier();
    const isDone = (b: Exclude<BeatId, 'calm'>): string => (sim.completedBeats.includes(b) ? ' ✓' : '');

    let actionBtns = '';
    if (sim.beat === 'calm') {
      actionBtns = `
        <button type="button" class="wood-btn p5-beat-btn p5-beat-boom" data-start="boom">Boom${isDone('boom')}</button>
        <button type="button" class="wood-btn p5-beat-btn p5-beat-run" data-start="run">Bank Run${isDone('run')}</button>
        <button type="button" class="wood-btn p5-beat-btn p5-beat-rob" data-start="robbery">Robbery${isDone('robbery')}</button>
      `;
    } else if (sim.beat === 'boom') {
      actionBtns = `
        <button type="button" class="wood-btn p5-act-btn" id="p5-act-call" ${sim.callCooldown > 0 || sim.lentOut <= 40 ? 'disabled' : ''}>Call Loan</button>
      `;
    } else if (sim.beat === 'run') {
      actionBtns = `
        <button type="button" class="wood-btn p5-act-btn" id="p5-act-call" ${sim.callCooldown > 0 || sim.lentOut <= 40 ? 'disabled' : ''}>Call Loan</button>
        <button type="button" class="wood-btn primary p5-act-btn" id="p5-act-rally" ${sim.rallyCooldown > 0 || sim.alliesAvailable <= 0 ? 'disabled' : ''}>Rally Ally (${sim.alliesAvailable})</button>
      `;
    } else {
      actionBtns = `
        <button type="button" class="wood-btn p5-beat-rob p5-act-btn" id="p5-act-bell">${sim.alarmRung ? `Sheriff ${Math.max(0, sim.sheriffEta).toFixed(0)}s` : 'Ring Bell (B)'}</button>
        <button type="button" class="wood-btn p5-act-btn" id="p5-act-shutter" ${sim.shutterTimer > 0 ? 'disabled' : ''}>Shutter (L)</button>
        <button type="button" class="wood-btn p5-act-btn" id="p5-act-decoy" ${sim.decoyCooldown > 0 || sim.vaultCash < 40 ? 'disabled' : ''}>Decoy -$40</button>
      `;
    }

    dock.innerHTML = `
      <div class="p3-status-strip ${sim.beat === 'robbery' ? 'p4-alert-risk' : sim.beat === 'run' ? 'p4-alert-warn' : 'p4-alert-ok'}">
        <span id="p5-banner">${sim.statusBanner}</span>
        <span class="p3-counts" id="p5-meta">Allies ${sim.alliesAvailable}/3 · Sec: ${sec.label}</span>
      </div>
      <div class="p5-bar-row">
        <div class="p5-levers">
          <div class="p5-lever">
            <span>Rate ${sim.interestRate}%</span>
            <button type="button" class="wood-btn p5-step" id="p5-rate-dn">-</button>
            <button type="button" class="wood-btn p5-step" id="p5-rate-up">+</button>
          </div>
          <div class="p5-lever">
            <span>Res ${sim.targetReservePct}%</span>
            <button type="button" class="wood-btn p5-step" id="p5-res-dn">-</button>
            <button type="button" class="wood-btn p5-step" id="p5-res-up">+</button>
          </div>
          <button type="button" class="wood-btn p5-sec-btn" id="p5-sec-cycle" title="Cycle Security Spend">
            Sec: ${sec.label} ($${sec.cost})
          </button>
        </div>
        <div class="p5-actions">${actionBtns}</div>
      </div>
    `;

    dock.querySelector('#p5-rate-dn')?.addEventListener('click', () => {
      sim.setInterestRate(sim.interestRate - 1);
      sfx.playClick();
      persist();
      renderDock();
    });
    dock.querySelector('#p5-rate-up')?.addEventListener('click', () => {
      sim.setInterestRate(sim.interestRate + 1);
      sfx.playClick();
      persist();
      renderDock();
    });
    dock.querySelector('#p5-res-dn')?.addEventListener('click', () => {
      sim.setReserveRatio(sim.targetReservePct - 5);
      sfx.playClick();
      persist();
      renderAll();
    });
    dock.querySelector('#p5-res-up')?.addEventListener('click', () => {
      sim.setReserveRatio(sim.targetReservePct + 5);
      sfx.playClick();
      persist();
      renderAll();
    });
    dock.querySelector('#p5-sec-cycle')?.addEventListener('click', () => {
      sim.setSecurityLevel((sim.securityLevel + 1) % 4);
      sfx.playVault();
      persist();
      renderDock();
    });

    dock.querySelectorAll<HTMLButtonElement>('[data-start]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const b = btn.dataset.start as Exclude<BeatId, 'calm'>;
        sim.startBeat(b);
        persist();
        renderAll();
      });
    });

    dock.querySelector('#p5-act-call')?.addEventListener('click', () => {
      sim.callLoanNotes();
      persist();
      renderAll();
    });
    dock.querySelector('#p5-act-rally')?.addEventListener('click', () => {
      sim.rallyAllies();
      persist();
      renderAll();
    });
    dock.querySelector('#p5-act-bell')?.addEventListener('click', () => {
      sim.ringSheriffBell();
      persist();
      renderDock();
    });
    dock.querySelector('#p5-act-shutter')?.addEventListener('click', () => {
      sim.lockVaultShutter();
      persist();
      renderDock();
    });
    dock.querySelector('#p5-act-decoy')?.addEventListener('click', () => {
      sim.tossDecoyBag();
      persist();
      renderAll();
    });
  };

  const renderAll = (): void => {
    lastPhase = sim.phase;
    lastBeat = sim.beat;
    renderHud();
    renderModal();
    renderDock();
  };

  const syncFastMetrics = (): void => {
    const vaultEl = hud.querySelector('#p5-vault');
    const resEl = hud.querySelector('#p5-res');
    const trustEl = hud.querySelector('#p5-trust');
    const beatsEl = hud.querySelector('#p5-beats');
    const resPct = sim.getActualReservePct();
    if (vaultEl) vaultEl.textContent = `$${sim.vaultCash}`;
    if (resEl) {
      resEl.textContent = `${resPct}%`;
      resEl.className = resPct >= 40 ? 'p3-good' : resPct >= 25 ? 'p3-mid' : 'p3-risk';
    }
    if (trustEl) trustEl.textContent = `${sim.trust}%`;
    if (beatsEl) beatsEl.textContent = `${sim.completedBeats.length}/3`;
    if (sim.beat === 'robbery') {
      const bellBtn = dock.querySelector('#p5-act-bell');
      if (bellBtn && sim.alarmRung) {
        bellBtn.textContent = `Sheriff ${Math.max(0, sim.sheriffEta).toFixed(0)}s`;
      }
    }
  };

  const offClick = input.onClick((wx, wy) => {
    if (sim.handleCanvasClick(wx, wy)) {
      persist();
      syncFastMetrics();
    }
  });

  const offKey = input.onKeyPress((code) => {
    if (code === 'Escape') {
      sfx.playClick();
      onExit();
    } else if (code === 'Space' || code === 'KeyP') {
      sim.paused = !sim.paused;
      sfx.playClick();
      persist();
      renderHud();
    } else if (code === 'KeyB' && sim.beat === 'robbery') {
      sim.ringSheriffBell();
      persist();
      renderDock();
    } else if (code === 'KeyL' && sim.beat === 'robbery') {
      sim.lockVaultShutter();
      persist();
      renderDock();
    } else if (code === 'Digit1' && sim.beat === 'calm') {
      sim.startBeat('boom');
      persist();
      renderAll();
    } else if (code === 'Digit2' && sim.beat === 'calm') {
      sim.startBeat('run');
      persist();
      renderAll();
    } else if (code === 'Digit3' && sim.beat === 'calm') {
      sim.startBeat('robbery');
      persist();
      renderAll();
    }
  });

  uiLayer?.appendChild(hud);
  uiLayer?.appendChild(modalWrap);
  uiLayer?.appendChild(dock);
  renderAll();

  return {
    update(dt: number): void {
      sim.update(dt);
      renderer.update(dt);
      if (sim.phase !== lastPhase || sim.beat !== lastBeat) {
        persist();
        renderAll();
        return;
      }
      syncTimer += dt;
      if (syncTimer >= 0.3) {
        syncTimer = 0;
        syncFastMetrics();
      }
    },
    render(ctx: CanvasRenderingContext2D): void {
      renderer.render(ctx, sim);
    },
    destroy(): void {
      sim.onEvent = null;
      offClick();
      offKey();
      hud.remove();
      modalWrap.remove();
      dock.remove();
    },
  };
}

export const p5EconomyPanic: PrototypeDefinition = {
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
    status: 'ready',
    accent: '#9a4c2e',
  },
  mount: mountEconomyPanic,
};
