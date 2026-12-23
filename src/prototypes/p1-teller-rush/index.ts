import type { PrototypeContext, PrototypeDefinition, PrototypeHandle } from '../../core/engine/types.ts';
import { PALETTE } from '../../core/theme/palette.ts';
import { TellerRushRenderer } from './renderer.ts';
import { TellerRushSim, type PacingMode } from './sim.ts';

function mountTellerRush(context: PrototypeContext): PrototypeHandle {
  const { input, sfx, onExit } = context;
  const sim = new TellerRushSim('timed');
  const renderer = new TellerRushRenderer();
  const uiLayer = document.getElementById('ui-layer');

  const hud = document.createElement('div');
  hud.className = 'sandbox-hud';
  const hint = document.createElement('div');
  hint.className = 'sandbox-hint';
  let summaryEl: HTMLElement | null = null;

  const renderHud = (): void => {
    const isPauseable = sim.mode === 'pauseable';
    hud.innerHTML = `
      <div class="hud-left">
        <button type="button" class="wood-btn" id="p1-back-btn">Lab Menu</button>
        <div class="hud-stat"><span>Clock</span><strong id="p1-clock">${sim.getClockLabel()}</strong></div>
        <div class="hud-stat"><span>Served</span><strong id="p1-served">${sim.servedCount}</strong></div>
        <div class="hud-stat"><span>Trust</span><strong id="p1-trust">${sim.trust}%</strong></div>
      </div>
      <div class="hud-right">
        <button type="button" class="wood-btn" id="p1-mode-timed" aria-pressed="${sim.mode === 'timed'}">Timed</button>
        <button type="button" class="wood-btn" id="p1-mode-rt" aria-pressed="${sim.mode === 'pauseable'}">Pauseable</button>
        ${
          isPauseable
            ? `
          <button type="button" class="wood-btn" id="p1-pause-btn" aria-pressed="${sim.paused}">${sim.paused ? 'Resume' : 'Pause'}</button>
          <button type="button" class="wood-btn" id="p1-speed-btn" aria-pressed="${sim.speed === 2}">${sim.speed}×</button>
        `
            : ''
        }
        <button type="button" class="wood-btn primary" id="p1-refill-btn" title="R">Refill</button>
      </div>
    `;

    hint.textContent = isPauseable
      ? 'Pauseable RT: Space/P pauses · 1×/2× speed · Click patrons/W1/W2/Vault · R refills drawer'
      : 'Timed Shift: No pause · Click patrons/windows to serve · Click Vault or R to refill drawers';

    hud.querySelector('#p1-back-btn')?.addEventListener('click', () => {
      sfx.playClick();
      onExit();
    });

    hud.querySelector('#p1-mode-timed')?.addEventListener('click', () => switchMode('timed'));
    hud.querySelector('#p1-mode-rt')?.addEventListener('click', () => switchMode('pauseable'));
    hud.querySelector('#p1-refill-btn')?.addEventListener('click', () => {
      sfx.playClick();
      sim.commandVaultRefill();
    });
    hud.querySelector('#p1-pause-btn')?.addEventListener('click', () => {
      sfx.playClick();
      sim.togglePause();
      renderHud();
    });
    hud.querySelector('#p1-speed-btn')?.addEventListener('click', () => {
      sfx.playClick();
      sim.setSpeed(sim.speed === 1 ? 2 : 1);
      renderHud();
    });
  };

  const clearSummary = (): void => {
    summaryEl?.remove();
    summaryEl = null;
  };

  const switchMode = (nextMode: PacingMode): void => {
    sfx.playBell();
    clearSummary();
    renderer.clearPopups();
    sim.reset(nextMode);
    renderHud();
  };

  const showSummary = (): void => {
    clearSummary();
    const otherMode: PacingMode = sim.mode === 'timed' ? 'pauseable' : 'timed';
    const otherLabel = otherMode === 'timed' ? 'Timed Shift' : 'Pauseable RT';
    const modeLabel = sim.mode === 'timed' ? 'Timed Shift' : 'Pauseable RT';
    const netDiff = sim.getNetCash() - sim.startingNetCash;

    const wrap = document.createElement('div');
    wrap.className = 'summary-backdrop';
    wrap.innerHTML = `
      <section class="parchment-panel summary-card" aria-label="Closing Bell Review">
        <div class="dossier-title-row">
          <h2 class="dossier-title">5:00 PM · Closing Bell</h2>
          <span class="proto-code" style="background:${sim.mode === 'timed' ? '#b88a2e' : '#4a7056'}">${modeLabel}</span>
        </div>
        <div class="summary-grid">
          <div class="summary-metric"><span>Served</span><strong>${sim.servedCount}</strong></div>
          <div class="summary-metric"><span>Walked Out</span><strong>${sim.walkedAwayCount}</strong></div>
          <div class="summary-metric"><span>Trust</span><strong>${sim.trust}%</strong></div>
          <div class="summary-metric"><span>Tips Earned</span><strong>+$${sim.tipsEarned}</strong></div>
          <div class="summary-metric"><span>Vault Cash</span><strong>$${sim.vaultCash}</strong></div>
          <div class="summary-metric"><span>Peak Wait</span><strong>${sim.peakWait.toFixed(1)}s</strong></div>
          <div class="summary-metric"><span>Volume</span><strong>$${sim.volumeHandled}</strong></div>
          <div class="summary-metric"><span>Net Delta</span><strong>${netDiff >= 0 ? '+' : ''}$${netDiff}</strong></div>
        </div>
        <p class="summary-prompt">Same seeded town wave! Try <strong>${otherLabel}</strong> next to compare cozy flow vs. rush tension.</p>
        <div class="summary-actions">
          <button type="button" class="wood-btn" id="p1-sum-menu">Lab Menu</button>
          <button type="button" class="wood-btn" id="p1-sum-replay">Replay ${modeLabel}</button>
          <button type="button" class="wood-btn primary" id="p1-sum-switch">Try ${otherLabel}</button>
        </div>
      </section>
    `;
    uiLayer?.appendChild(wrap);
    summaryEl = wrap;

    wrap.querySelector('#p1-sum-menu')?.addEventListener('click', () => {
      sfx.playClick();
      onExit();
    });
    wrap.querySelector('#p1-sum-replay')?.addEventListener('click', () => switchMode(sim.mode));
    wrap.querySelector('#p1-sum-switch')?.addEventListener('click', () => switchMode(otherMode));
  };

  uiLayer?.appendChild(hud);
  uiLayer?.appendChild(hint);
  renderHud();

  const offClick = input.onClick((x, y) => {
    sim.commandClick(x, y);
  });

  const offKey = input.onKeyPress((code) => {
    if (code === 'Escape') {
      sfx.playClick();
      onExit();
      return;
    }
    if (sim.phase !== 'playing') return;

    if (code === 'KeyR') {
      sfx.playClick();
      sim.commandVaultRefill();
    } else if (code === 'KeyE') {
      sim.commandInteractNearby();
    } else if (code === 'Space' || code === 'KeyP') {
      if (sim.mode === 'pauseable') {
        sfx.playClick();
        sim.togglePause();
        renderHud();
      } else if (code === 'Space') {
        sim.commandInteractNearby();
      }
    } else if (code === 'Digit1') {
      sim.commandWindow(0);
    } else if (code === 'Digit2') {
      sim.commandWindow(1);
    } else if (code === 'KeyF' && sim.mode === 'pauseable') {
      sfx.playClick();
      sim.setSpeed(sim.speed === 1 ? 2 : 1);
      renderHud();
    }
  });

  let statTimer = 0;

  return {
    update(dt: number): void {
      sim.update(dt, input.getMoveVector());
      renderer.update(dt);

      for (const ev of sim.drainEvents()) {
        switch (ev.type) {
          case 'step':
            sfx.playStep();
            break;
          case 'bell':
            sfx.playBell();
            break;
          case 'serve':
            sfx.playCoin();
            if (ev.text) renderer.pushPopup(ev.text, ev.x, ev.y, PALETTE.parchment);
            break;
          case 'tip':
            if (ev.text) renderer.pushPopup(ev.text, ev.x, ev.y, PALETTE.goldShine);
            break;
          case 'pickup':
            sfx.playVault();
            if (ev.text) renderer.pushPopup(ev.text, ev.x, ev.y, PALETTE.goldShine);
            break;
          case 'refill':
            sfx.playCoin();
            if (ev.text) renderer.pushPopup(ev.text, ev.x, ev.y, PALETTE.sageLight);
            break;
          case 'lowCash':
            sfx.playClick();
            if (ev.text) renderer.pushPopup(ev.text, ev.x, ev.y, PALETTE.emberBright);
            break;
          case 'walkout':
            sfx.playGrumble();
            if (ev.text) renderer.pushPopup(ev.text, ev.x, ev.y, '#f28b82');
            break;
          case 'closing':
            sfx.playClosingBell();
            showSummary();
            break;
        }
      }

      statTimer -= dt;
      if (statTimer <= 0) {
        statTimer = 0.15;
        const clockEl = hud.querySelector('#p1-clock');
        const servedEl = hud.querySelector('#p1-served');
        const trustEl = hud.querySelector('#p1-trust');
        if (clockEl) clockEl.textContent = sim.getClockLabel();
        if (servedEl) servedEl.textContent = String(sim.servedCount);
        if (trustEl) trustEl.textContent = `${sim.trust}%`;
      }
    },
    render(ctx: CanvasRenderingContext2D): void {
      renderer.render(ctx, sim);
    },
    destroy(): void {
      offClick();
      offKey();
      clearSummary();
      hud.remove();
      hint.remove();
    },
  };
}

export const p1TellerRush: PrototypeDefinition = {
  meta: {
    id: 'p1-teller-rush',
    code: 'P1',
    title: 'Teller Rush',
    pillar: 'Queue Pacing A/B',
    question: 'Does a fixed timed day or pauseable real-time feel better for a cozy-with-tension banking shift?',
    scope: [
      'Two teller windows with live cash drawers & vault satchel refills',
      'Live A/B toggle: Timed Shift (90s) vs. Pauseable RT (1× / 2×)',
      'Identical seeded Silver Creek wave + 5:00 PM closing-bell tally',
    ],
    status: 'ready',
    accent: '#b88a2e',
  },
  mount: mountTellerRush,
};
