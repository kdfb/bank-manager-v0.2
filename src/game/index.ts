import type { PrototypeContext, PrototypeDefinition, PrototypeHandle } from '../core/engine/types.ts';
import { VIRTUAL_HEIGHT, VIRTUAL_WIDTH } from '../core/theme/palette.ts';
import { paintPortrait32, type PortraitMood } from './art32.ts';
import { SilverCreekRenderer } from './renderer.ts';
import { HD_HEIGHT, HD_WIDTH, RENDER_SCALE, SilverCreekGame, type ResidentProfile } from './world.ts';

const GAME_STATE_KEY = 'bm_v02_game_state_v2';

function saveGameState(game: SilverCreekGame): void {
  try {
    localStorage.setItem(GAME_STATE_KEY, JSON.stringify(game.toSnapshot()));
  } catch {
    // Ignore storage errors.
  }
}

function loadGameState(game: SilverCreekGame): void {
  try {
    const raw = localStorage.getItem(GAME_STATE_KEY);
    if (!raw) return;
    game.loadSnapshot(JSON.parse(raw));
  } catch {
    // Ignore corrupt/restricted storage.
  }
}

function stageLabel(stage: ResidentProfile['stage']): string {
  if (stage === 'ally') return 'Trusted Ally';
  if (stage === 'client') return 'Client';
  if (stage === 'acquaintance') return 'Acquaintance';
  return 'Stranger';
}

function stageColor(stage: ResidentProfile['stage']): string {
  if (stage === 'ally') return '#3f6a4d';
  if (stage === 'client') return '#456082';
  if (stage === 'acquaintance') return '#b88a2e';
  return '#7c7267';
}

function rapportHearts(rapport: number): string {
  const filled = Math.max(1, Math.min(5, Math.round(rapport / 20)));
  let out = '';
  for (let i = 1; i <= 5; i += 1) {
    out += `<span class="sc-pip${i <= filled ? ' on' : ''}"></span>`;
  }
  return out;
}

function mountSilverCreekGame(context: PrototypeContext): PrototypeHandle {
  const { surface, input, sfx, onExit } = context;

  // Upgrade canvas to true 32-bit 960×540 resolution for Silver Creek
  surface.setVirtualSize(HD_WIDTH, HD_HEIGHT, true);

  const game = new SilverCreekGame();
  loadGameState(game);
  const renderer = new SilverCreekRenderer();
  const uiLayer = document.getElementById('ui-layer');

  const hud = document.createElement('div');
  hud.className = 'sandbox-hud sc-hud';

  const modalWrap = document.createElement('div');
  modalWrap.className = 'sc-modal-wrap';

  const toast = document.createElement('div');
  toast.className = 'sandbox-hint sc-toast';

  let openResidentId: string | null = null;
  let openLedger = false;
  let dialogText = '';
  let dialogMood: PortraitMood = 'neutral';
  let showLoanSheet = false;
  let lastPhase = game.phase;
  let syncTimer = 0;

  const syncPauseState = (): void => {
    const isModalOpen = Boolean(openResidentId || openLedger || game.phase === 'eveningSummary');
    game.uiPaused = isModalOpen;
    document.getElementById('app')?.classList.toggle('modal-open', isModalOpen);
  };

  const persist = (): void => {
    saveGameState(game);
  };

  const openResidentConversation = (r: ResidentProfile): void => {
    openLedger = false;
    openResidentId = r.id;
    showLoanSheet = false;
    dialogMood = r.mood;
    if (!r.met) {
      // Natural warm opening line on first meeting
      const res = game.talkWith(r.id, 'intro');
      dialogText = res.reply;
      dialogMood = res.mood;
      sfx.playClick();
    } else if (r.locationZone === 'bank' && r.visitReason === 'loan' && r.loanOffer && !r.loanDeclined) {
      dialogText = `Good to catch you at the desk, banker. I brought along my papers for "${r.loanOffer.title}" whenever you are ready to look them over.`;
      dialogMood = 'neutral';
      sfx.playBell();
    } else {
      dialogText = `Hey there! ${r.activityLabel} right now — got a minute to talk?`;
      dialogMood = 'warm';
      sfx.playClick();
    }
    syncPauseState();
    persist();
    renderAll();
  };

  const renderHud = (): void => {
    const visitors = game.getBankVisitors().length;
    const goLabel = game.zone === 'bank' ? 'Go Town' : visitors > 0 ? `Go Bank (${visitors})` : 'Go Bank';
    hud.innerHTML = `
      <div class="hud-left">
        <button type="button" class="wood-btn" id="sc-menu-btn">Menu</button>
        <div class="hud-stat"><span>Day</span><strong id="sc-day">${game.day}</strong></div>
        <div class="hud-stat"><span>Clock</span><strong id="sc-clock">${game.getClockLabel()}</strong></div>
        <div class="hud-stat"><span>Vault</span><strong id="sc-vault">$${game.vaultCash}</strong></div>
        <div class="hud-stat"><span>Clients</span><strong id="sc-clients">${game.getClientsCount()}/6</strong></div>
      </div>
      <div class="hud-right">
        <button type="button" class="wood-btn${visitors > 0 && game.zone === 'town' ? ' primary' : ''}" id="sc-zone-btn">${goLabel}</button>
        <button type="button" class="wood-btn" id="sc-ledger-btn" aria-pressed="${openLedger}">Journal</button>
        <button type="button" class="wood-btn" id="sc-endday-btn" title="Close branch early">End Day</button>
      </div>
    `;

    hud.querySelector('#sc-menu-btn')?.addEventListener('click', () => {
      sfx.playClick();
      onExit();
    });
    hud.querySelector('#sc-zone-btn')?.addEventListener('click', () => {
      sfx.playStep();
      openResidentId = null;
      openLedger = false;
      showLoanSheet = false;
      game.enterZone(game.zone === 'bank' ? 'town' : 'bank');
      syncPauseState();
      persist();
      renderAll();
    });
    hud.querySelector('#sc-ledger-btn')?.addEventListener('click', () => {
      sfx.playClick();
      openResidentId = null;
      showLoanSheet = false;
      openLedger = !openLedger;
      syncPauseState();
      renderAll();
    });
    hud.querySelector('#sc-endday-btn')?.addEventListener('click', () => {
      sfx.playClosingBell();
      openResidentId = null;
      openLedger = false;
      showLoanSheet = false;
      game.endDay();
      syncPauseState();
      persist();
      renderAll();
    });
  };

  const renderModal = (): void => {
    syncPauseState();

    // Evening Summary
    if (game.phase === 'eveningSummary') {
      const rumor = game.getCurrentRumor();
      modalWrap.className = 'sc-modal-wrap sc-center';
      modalWrap.style.display = 'flex';
      modalWrap.innerHTML = `
        <section class="parchment-panel sc-card" aria-label="Closing Bell Summary">
          <div class="dossier-title-row">
            <h2 class="dossier-title">Day ${game.day - 1} · Closing Bell</h2>
            <span class="proto-code" style="background:#3f6a4d">Vault $${game.vaultCash}</span>
          </div>
          <div class="summary-grid" style="margin:6px 0 8px;">
            <div class="summary-metric"><span>Deposits</span><strong>$${game.deposits}</strong></div>
            <div class="summary-metric"><span>Lent Out</span><strong>$${game.lentOut}</strong></div>
            <div class="summary-metric"><span>Trust</span><strong>${game.townTrust}%</strong></div>
            <div class="summary-metric"><span>Prosperity</span><strong>${game.townProsperity}</strong></div>
          </div>
          <div class="memory-list">
            ${game.eveningLog
              .map(
                (entry) => `
              <div class="report-row">
                <div class="report-head">
                  <strong>${entry.heading}</strong>
                  ${
                    entry.cashDelta !== undefined
                      ? `<span class="report-delta ${entry.cashDelta >= 0 ? 'pos' : 'neg'}">${entry.cashDelta >= 0 ? `+$${entry.cashDelta}` : `-$${Math.abs(entry.cashDelta)}`}</span>`
                      : ''
                  }
                </div>
                <div>${entry.detail}</div>
              </div>
            `,
              )
              .join('')}
            <div class="report-row">
              <div class="report-head"><strong>Tomorrow · Creek Gazette</strong></div>
              <div><em>${rumor.headline}</em> — ${rumor.body}</div>
            </div>
          </div>
          <div class="summary-actions" style="margin-top:8px;">
            <button type="button" class="wood-btn" id="sc-sum-reset">New Game</button>
            <button type="button" class="wood-btn primary" id="sc-sum-next">Open Day ${game.day}</button>
          </div>
        </section>
      `;
      modalWrap.querySelector('#sc-sum-next')?.addEventListener('click', () => {
        sfx.playBell();
        game.startNextMorning();
        syncPauseState();
        persist();
        renderAll();
      });
      modalWrap.querySelector('#sc-sum-reset')?.addEventListener('click', () => {
        sfx.playClick();
        game.reset();
        syncPauseState();
        persist();
        renderAll();
      });
      return;
    }

    // Resident Interaction
    if (openResidentId) {
      const r = game.getResident(openResidentId);
      if (!r) {
        openResidentId = null;
        renderModal();
        return;
      }

      // Formal Bank Loan Inquiry Sheet — ONLY shown when they actually come in for a loan!
      if (showLoanSheet && r.loanOffer && !r.loanDeclined && r.locationZone === 'bank' && r.visitReason === 'loan') {
        const offer = r.loanOffer;
        modalWrap.className = 'sc-modal-wrap sc-center';
        modalWrap.style.display = 'flex';
        modalWrap.innerHTML = `
          <section class="parchment-panel sc-card sc-loan-modal" aria-label="Formal Loan Papers">
            <div class="dossier-title-row">
              <h2 class="dossier-title">Loan Papers · ${offer.title}</h2>
              <span class="proto-code" style="background:#7a2c30">Bank Desk</span>
            </div>
            <div class="loan-card-header">
              <div class="portrait-frame sc-portrait-hd">
                <canvas id="sc-portrait-hd" width="96" height="144"></canvas>
              </div>
              <div class="loan-who">
                <div class="loan-who-top">
                  <strong class="sc-speaker-name">${r.name}</strong>
                  <span class="rel-badge" style="background:${stageColor(r.stage)};color:#f5ebd6">${stageLabel(r.stage)}</span>
                </div>
                <div class="loan-role">${r.role}</div>
                <div class="loan-memory-line">${r.standing}</div>
                <p class="sc-purpose-line">"${offer.purpose}"</p>
              </div>
            </div>

            <div class="sc-fact-grid">
              <div class="sc-fact"><span>Loan Terms</span><strong>$${offer.amount} · +$${offer.interest} interest (${offer.termDays}d)</strong></div>
              <div class="sc-fact"><span>Offered Collateral</span><strong>${offer.collateral} (~$${offer.collateralValue})</strong></div>
              <div class="sc-fact${r.income.known ? '' : ' unknown'}">
                <span>Est. Income</span>
                <strong>${r.income.known ? r.income.label : r.income.hint}</strong>
              </div>
              <div class="sc-fact${r.assets.known ? '' : ' unknown'}">
                <span>Declared Assets</span>
                <strong>${r.assets.known ? r.assets.label : r.assets.hint}</strong>
              </div>
              <div class="sc-fact${r.debts.known ? '' : ' unknown'}">
                <span>Existing Debts</span>
                <strong>${r.debts.known ? r.debts.label : r.debts.hint}</strong>
              </div>
              <div class="sc-fact">
                <span>Account History</span>
                <strong>${r.isClient ? `Client · $${r.accountBalance} balance` : 'No account on file yet'}</strong>
              </div>
            </div>

            ${
              r.journal.length > 0
                ? `<div class="sc-journal"><strong>Your Town Notes:</strong> ${r.journal.slice(-2).join(' · ')}</div>`
                : ''
            }

            <div class="sc-btn-row">
              <button type="button" class="wood-btn" id="sc-loan-back">Back</button>
              <button type="button" class="wood-btn danger-btn" id="sc-loan-decline">Decline</button>
              <button type="button" class="wood-btn" id="sc-loan-secure" ${game.vaultCash >= offer.amount ? '' : 'disabled'}>Require Collateral</button>
              <button type="button" class="wood-btn primary" id="sc-loan-approve" ${game.vaultCash >= offer.amount ? '' : 'disabled'}>Approve Handshake</button>
            </div>
          </section>
        `;

        const cv = modalWrap.querySelector<HTMLCanvasElement>('#sc-portrait-hd');
        if (cv) paintPortrait32(cv, r.id, dialogMood);

        modalWrap.querySelector('#sc-loan-back')?.addEventListener('click', () => {
          sfx.playClick();
          showLoanSheet = false;
          renderModal();
        });
        modalWrap.querySelector('#sc-loan-approve')?.addEventListener('click', () => {
          const res = game.decideLoan(r.id, 'approve');
          if (res.ok) sfx.playCoin();
          else sfx.playGrumble();
          dialogText = res.note;
          dialogMood = res.ok ? 'excited' : 'guarded';
          showLoanSheet = false;
          persist();
          renderAll();
        });
        modalWrap.querySelector('#sc-loan-secure')?.addEventListener('click', () => {
          const res = game.decideLoan(r.id, 'secured');
          if (res.ok) sfx.playVault();
          else sfx.playGrumble();
          dialogText = res.note;
          dialogMood = res.ok ? 'warm' : 'guarded';
          showLoanSheet = false;
          persist();
          renderAll();
        });
        modalWrap.querySelector('#sc-loan-decline')?.addEventListener('click', () => {
          const res = game.decideLoan(r.id, 'decline');
          sfx.playClick();
          dialogText = res.note;
          dialogMood = 'guarded';
          showLoanSheet = false;
          persist();
          renderAll();
        });
        return;
      }

      // Warm Stardew-style bottom Conversation Pane (NO financial tables!)
      const choices = game.getConversationChoices(r);
      modalWrap.className = 'sc-modal-wrap sc-dialogue-anchor';
      modalWrap.style.display = 'flex';
      modalWrap.innerHTML = `
        <section class="parchment-panel sc-dialogue-box" aria-label="Conversation with ${r.name}">
          <div class="portrait-frame sc-portrait-dialog">
            <canvas id="sc-portrait-dlg" width="96" height="144"></canvas>
          </div>
          <div class="sc-dialogue-body">
            <div class="sc-dialogue-header">
              <div>
                <strong class="sc-speaker-name">${r.name}</strong>
                <span class="sc-activity-tag">${r.activityLabel}</span>
              </div>
              <div class="sc-rapport-group" title="Rapport: ${stageLabel(r.stage)}">
                <span class="rel-badge" style="background:${stageColor(r.stage)};color:#f5ebd6">${stageLabel(r.stage)}</span>
                <span class="sc-pips">${rapportHearts(r.rapport)}</span>
              </div>
            </div>
            <p class="sc-dialogue-text">${dialogText}</p>
            <div class="sc-choice-row">
              ${choices
                .map(
                  (c) => `
                <button
                  type="button"
                  class="wood-btn sc-choice-btn${c.kind === 'loan' ? ' primary' : c.kind === 'talk' ? ' sc-talk-btn' : ''}"
                  data-choice="${c.id}"
                  ${c.disabled ? 'disabled' : ''}
                >${c.label}</button>
              `,
                )
                .join('')}
              <button type="button" class="wood-btn sc-choice-btn" id="sc-dlg-close">Goodbye</button>
            </div>
          </div>
        </section>
      `;

      const cv = modalWrap.querySelector<HTMLCanvasElement>('#sc-portrait-dlg');
      if (cv) paintPortrait32(cv, r.id, dialogMood);

      modalWrap.querySelectorAll<HTMLButtonElement>('[data-choice]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const cid = btn.dataset.choice!;
          const res = game.talkWith(r.id, cid);
          sfx.playClick();
          dialogText = res.reply;
          dialogMood = res.mood;
          if (res.openLoanSheet) {
            showLoanSheet = true;
          }
          persist();
          renderAll();
        });
      });

      modalWrap.querySelector('#sc-dlg-close')?.addEventListener('click', () => {
        sfx.playClick();
        openResidentId = null;
        showLoanSheet = false;
        dialogText = '';
        syncPauseState();
        renderAll();
      });
      return;
    }

    // Bank Journal & Quiet Vault Ledger (notes only — raw asset/debt sheet only opens during a Bank Loan visit!)
    if (openLedger) {
      const rumor = game.getCurrentRumor();
      const secLabel =
        game.securityLevel === 2 ? 'Deputy ($40/d)' : game.securityLevel === 1 ? 'Watchman ($20/d)' : 'Door Bolt ($0/d)';
      modalWrap.className = 'sc-modal-wrap sc-center';
      modalWrap.style.display = 'flex';
      modalWrap.innerHTML = `
        <section class="parchment-panel sc-card" aria-label="Bank Journal & Directory">
          <div class="dossier-title-row">
            <h2 class="dossier-title">Silver Creek Journal · Day ${game.day}</h2>
            <button type="button" class="wood-btn" id="sc-close-ledger">Close</button>
          </div>
          <div class="summary-grid" style="margin:4px 0 8px;">
            <div class="summary-metric"><span>Vault</span><strong>$${game.vaultCash}</strong></div>
            <div class="summary-metric"><span>Deposits</span><strong>$${game.deposits}</strong></div>
            <div class="summary-metric"><span>Reserve</span><strong>${game.getActualReservePct()}%</strong></div>
            <div class="summary-metric"><span>Lent Out</span><strong>$${game.lentOut}</strong></div>
          </div>
          <div class="report-row" style="margin-bottom:6px;">
            <strong>Gazette · ${rumor.headline}</strong>
            <div>${rumor.body}</div>
          </div>
          <div class="sc-policy-row">
            <button type="button" class="wood-btn" id="sc-sec-cycle">Watch: ${secLabel}</button>
            <button type="button" class="wood-btn" id="sc-res-dn">Goal Res -5%</button>
            <span class="sc-res-label">Goal ${game.targetReservePct}%</span>
            <button type="button" class="wood-btn" id="sc-res-up">Goal Res +5%</button>
          </div>
          <div class="memory-list" style="margin-top:6px;">
            ${game.residents
              .map(
                (r) => `
              <div class="memory-row sc-dir-row" data-open-res="${r.id}" style="cursor:pointer;">
                <div class="memory-top">
                  <strong>${r.name} · <em>${r.activityLabel}</em></strong>
                  <span class="rel-badge" style="background:${stageColor(r.stage)};color:#f5ebd6">${stageLabel(r.stage)}</span>
                </div>
                <div class="memory-meta">
                  ${r.locationZone === 'bank' ? 'Currently inside Silver Creek Bank' : r.homeLabel}
                  ${r.journal.length > 0 ? ` · “${r.journal[r.journal.length - 1]}”` : ' · Haven’t spoken much yet'}
                </div>
              </div>
            `,
              )
              .join('')}
          </div>
          ${
            game.activeLoans.length > 0
              ? `
            <div class="active-notes-block">
              <div class="panel-heading"><h2>Active Notes (${game.activeLoans.length})</h2></div>
              ${game.activeLoans
                .map(
                  (l) => `
                <div class="active-note-line">
                  <span>${l.residentName} · ${l.title}${l.secured ? ' (Secured)' : ''}</span>
                  <strong>Due Day ${l.dueDay} · $${l.principal + l.interest}</strong>
                </div>
              `,
                )
                .join('')}
            </div>
          `
              : ''
          }
        </section>
      `;

      modalWrap.querySelector('#sc-close-ledger')?.addEventListener('click', () => {
        sfx.playClick();
        openLedger = false;
        syncPauseState();
        renderAll();
      });
      modalWrap.querySelector('#sc-sec-cycle')?.addEventListener('click', () => {
        game.securityLevel = (game.securityLevel + 1) % 3;
        sfx.playVault();
        persist();
        renderModal();
      });
      modalWrap.querySelector('#sc-res-dn')?.addEventListener('click', () => {
        game.targetReservePct = Math.max(20, game.targetReservePct - 5);
        sfx.playClick();
        persist();
        renderModal();
      });
      modalWrap.querySelector('#sc-res-up')?.addEventListener('click', () => {
        game.targetReservePct = Math.min(75, game.targetReservePct + 5);
        sfx.playClick();
        persist();
        renderModal();
      });
      modalWrap.querySelectorAll<HTMLElement>('[data-open-res]').forEach((row) => {
        row.addEventListener('click', () => {
          const id = row.dataset.openRes;
          const target = id ? game.getResident(id) : null;
          if (!target) return;
          openResidentConversation(target);
        });
      });
      return;
    }

    modalWrap.innerHTML = '';
    modalWrap.style.display = 'none';
  };

  const renderToast = (): void => {
    if (openResidentId) {
      toast.style.display = 'none';
      return;
    }
    toast.style.display = '';
    if (game.uiPaused) {
      toast.textContent = 'Time paused while reading journal & decisions';
    } else if (game.toastTimer > 0) {
      toast.textContent = game.toastText;
    } else {
      toast.textContent =
        game.zone === 'bank'
          ? 'WASD/Tap to walk · Speak with waiting visitors, Ledger, Vault, or South Door'
          : 'WASD/Tap to walk · Watch residents follow their daily routines & tap to chat';
    }
  };

  const renderAll = (): void => {
    renderHud();
    renderModal();
    renderToast();
  };

  const interactNearest = (): void => {
    if (openResidentId || openLedger || game.phase !== 'playing') return;

    if (game.zone === 'bank') {
      const visitor = game
        .getBankVisitors()
        .find((r) => Math.hypot(game.playerX - r.bankSpotX, game.playerY - r.bankSpotY) <= 50);
      if (visitor) {
        openResidentConversation(visitor);
        return;
      }
      if (
        Math.hypot(game.playerX - 148, game.playerY - 178) <= 46 ||
        Math.hypot(game.playerX - 494, game.playerY - 178) <= 46
      ) {
        sfx.playClick();
        openLedger = true;
        syncPauseState();
        renderAll();
        return;
      }
      if (game.playerY >= 268 && Math.abs(game.playerX - 320) <= 44) {
        sfx.playStep();
        game.enterZone('town');
        persist();
        renderAll();
      }
      return;
    }

    const nearest = game.residents.find(
      (r) => r.locationZone === 'town' && Math.hypot(r.townX - game.playerX, r.townY - game.playerY) <= 48,
    );
    if (nearest) {
      openResidentConversation(nearest);
      return;
    }
    if (game.playerY <= 166 && Math.abs(game.playerX - 320) <= 42) {
      sfx.playStep();
      game.enterZone('bank');
      persist();
      renderAll();
    }
  };

  const offClick = input.onClick((vx, vy) => {
    if (game.uiPaused || game.phase !== 'playing') return;
    // Map 960×540 canvas coordinates back to logical 640×360 world coordinates
    const wx = vx / RENDER_SCALE;
    const wy = vy / RENDER_SCALE;

    if (game.zone === 'bank') {
      const visitor = game
        .getBankVisitors()
        .find((r) => Math.hypot(wx - r.bankSpotX, wy - (r.bankSpotY - 18)) <= 30);
      if (visitor) {
        openResidentConversation(visitor);
        return;
      }
      if (wx >= 104 && wx <= 192 && wy >= 118 && wy <= 182) {
        sfx.playClick();
        openLedger = true;
        syncPauseState();
        renderAll();
        return;
      }
      if (wx >= 448 && wx <= 538 && wy >= 76 && wy <= 170) {
        sfx.playVault();
        openLedger = true;
        syncPauseState();
        renderAll();
        return;
      }
      if (wx >= 264 && wx <= 376 && wy >= 280 && wy <= 326) {
        sfx.playStep();
        game.enterZone('town');
        persist();
        renderAll();
        return;
      }
      game.walkTarget = { x: Math.max(96, Math.min(544, wx)), y: Math.max(176, Math.min(296, wy)) };
      return;
    }

    const tapped = game.residents.find(
      (r) => r.locationZone === 'town' && Math.hypot(wx - r.townX, wy - (r.townY - 18)) <= 30,
    );
    if (tapped) {
      openResidentConversation(tapped);
      return;
    }
    if (wx >= 256 && wx <= 384 && wy >= 48 && wy <= 146) {
      sfx.playStep();
      game.enterZone('bank');
      persist();
      renderAll();
      return;
    }
    game.walkTarget = { x: Math.max(28, Math.min(600, wx)), y: Math.max(140, Math.min(268, wy)) };
  });

  const offKey = input.onKeyPress((code) => {
    if (code === 'Escape') {
      if (showLoanSheet) {
        showLoanSheet = false;
        sfx.playClick();
        renderModal();
      } else if (openResidentId || openLedger) {
        sfx.playClick();
        openResidentId = null;
        openLedger = false;
        dialogText = '';
        syncPauseState();
        renderAll();
      } else {
        sfx.playClick();
        onExit();
      }
      return;
    }
    if (code === 'KeyE' || code === 'Enter') {
      interactNearest();
    } else if (code === 'Tab' || code === 'KeyL') {
      sfx.playClick();
      openResidentId = null;
      showLoanSheet = false;
      openLedger = !openLedger;
      syncPauseState();
      renderAll();
    }
  });

  uiLayer?.appendChild(hud);
  uiLayer?.appendChild(modalWrap);
  uiLayer?.appendChild(toast);
  renderAll();

  return {
    update(dt: number): void {
      const move = game.uiPaused ? { dx: 0, dy: 0 } : input.getMoveVector();
      const prevZone = game.zone;
      const prevVisitors = game.getBankVisitors().length;
      game.update(dt, move.dx, move.dy);
      renderer.update(dt);

      if (game.zone !== prevZone || game.phase !== lastPhase || game.getBankVisitors().length !== prevVisitors) {
        lastPhase = game.phase;
        syncPauseState();
        persist();
        renderAll();
        return;
      }

      syncTimer += dt;
      if (syncTimer >= 0.4) {
        syncTimer = 0;
        const clockEl = hud.querySelector('#sc-clock');
        const dayEl = hud.querySelector('#sc-day');
        const vaultEl = hud.querySelector('#sc-vault');
        const clientsEl = hud.querySelector('#sc-clients');
        if (clockEl) clockEl.textContent = game.getClockLabel();
        if (dayEl) dayEl.textContent = String(game.day);
        if (vaultEl) vaultEl.textContent = `$${game.vaultCash}`;
        if (clientsEl) clientsEl.textContent = `${game.getClientsCount()}/6`;
        renderToast();
        persist();
      }
    },
    render(ctx: CanvasRenderingContext2D): void {
      renderer.render(ctx, game);
    },
    destroy(): void {
      offClick();
      offKey();
      hud.remove();
      modalWrap.remove();
      toast.remove();
      document.getElementById('app')?.classList.remove('modal-open');
      // Restore 16-bit 640×360 virtual surface for Prototype Lab P0-P5
      surface.setVirtualSize(VIRTUAL_WIDTH, VIRTUAL_HEIGHT, false);
    },
  };
}

export const silverCreekGame: PrototypeDefinition = {
  meta: {
    id: 'silver-creek-game',
    code: 'GAME',
    title: 'Silver Creek v0.2',
    pillar: '32-Bit Slice',
    question: 'Does chatting with townsfolk on daily routines make earning business & reading loan papers feel genuine?',
    scope: [
      '32-bit HD (960×540) Bank & Main Street with bespoke shaded portraits',
      'Hour-by-hour townsfolk routines & live Bank loan visits',
      'Conversation-focused pane — financials appear only for loan papers',
    ],
    status: 'ready',
    accent: '#3f6a4d',
  },
  mount: mountSilverCreekGame,
};
