import type { PrototypeContext, PrototypeDefinition, PrototypeHandle } from '../core/engine/types.ts';
import { getSprites, type CharacterArchetype } from '../core/render/sprites.ts';
import { SilverCreekRenderer } from './renderer.ts';
import { SilverCreekGame, type ResidentProfile } from './world.ts';

const GAME_STATE_KEY = 'bm_v02_game_state';

function paintPortrait(canvas: HTMLCanvasElement, kind: CharacterArchetype): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const sprite = getSprites().characters[kind].front[0]!;
  ctx.drawImage(sprite, 0, 0, 16, 24, 0, 0, canvas.width, canvas.height);
}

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

function mountSilverCreekGame(context: PrototypeContext): PrototypeHandle {
  const { input, sfx, onExit } = context;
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
  let dialogFeedback = '';
  let showLoanPanel = false;
  let lastPhase = game.phase;
  let syncTimer = 0;

  const syncPauseState = (): void => {
    game.uiPaused = Boolean(openResidentId || openLedger || game.phase === 'eveningSummary');
  };

  const persist = (): void => {
    saveGameState(game);
  };

  const renderHud = (): void => {
    const goLabel = game.zone === 'bank' ? 'Go Town' : 'Go Bank';
    hud.innerHTML = `
      <div class="hud-left">
        <button type="button" class="wood-btn" id="sc-menu-btn">Menu</button>
        <div class="hud-stat"><span>Day</span><strong id="sc-day">${game.day}</strong></div>
        <div class="hud-stat"><span>Clock</span><strong id="sc-clock">${game.getClockLabel()}</strong></div>
        <div class="hud-stat"><span>Vault</span><strong id="sc-vault">$${game.vaultCash}</strong></div>
        <div class="hud-stat"><span>Clients</span><strong id="sc-clients">${game.getClientsCount()}/6</strong></div>
      </div>
      <div class="hud-right">
        <button type="button" class="wood-btn" id="sc-zone-btn">${goLabel}</button>
        <button type="button" class="wood-btn" id="sc-ledger-btn" aria-pressed="${openLedger}">Ledger</button>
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
      showLoanPanel = false;
      game.enterZone(game.zone === 'bank' ? 'town' : 'bank');
      syncPauseState();
      persist();
      renderAll();
    });
    hud.querySelector('#sc-ledger-btn')?.addEventListener('click', () => {
      sfx.playClick();
      openResidentId = null;
      showLoanPanel = false;
      openLedger = !openLedger;
      syncPauseState();
      renderAll();
    });
    hud.querySelector('#sc-endday-btn')?.addEventListener('click', () => {
      sfx.playClosingBell();
      openResidentId = null;
      openLedger = false;
      showLoanPanel = false;
      game.endDay();
      syncPauseState();
      persist();
      renderAll();
    });
  };

  const renderModal = (): void => {
    syncPauseState();

    // Evening Bell Summary
    if (game.phase === 'eveningSummary') {
      const rumor = game.getCurrentRumor();
      modalWrap.style.display = 'flex';
      modalWrap.innerHTML = `
        <section class="parchment-panel sc-card" aria-label="Evening Bell Summary">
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

    // Resident Profile Dossier (Zero fake % odds!)
    if (openResidentId) {
      const r = game.getResident(openResidentId);
      if (!r) {
        openResidentId = null;
        renderModal();
        return;
      }
      modalWrap.style.display = 'flex';

      const offer = r.loanOffer && !r.loanDeclined ? r.loanOffer : null;
      const loanOpen = showLoanPanel && offer;

      modalWrap.innerHTML = `
        <section class="parchment-panel sc-card" aria-label="${r.name} Profile">
          <div class="loan-card-header">
            <div class="portrait-frame">
              <canvas id="sc-portrait" width="48" height="72"></canvas>
            </div>
            <div class="loan-who">
              <div class="loan-who-top">
                <h2 class="dossier-title">${r.name}</h2>
                <span class="rel-badge" style="background:${stageColor(r.stage)};color:#f5ebd6">${stageLabel(r.stage)}</span>
              </div>
              <div class="loan-role">${r.role} · ${r.locationLabel}</div>
              <div class="loan-memory-line">${r.standing}</div>
            </div>
          </div>

          <div class="sc-quote-box">
            "${dialogFeedback || (r.met ? r.chatQuote : r.introQuote)}"
          </div>

          ${
            loanOpen
              ? `
            <div class="sc-loan-sheet">
              <div class="loan-title">Loan Inquiry · ${offer.title}</div>
              <p class="loan-pitch" style="margin-bottom:6px;">${offer.purpose}</p>
              <div class="sc-fact-grid">
                <div class="sc-fact"><span>Request</span><strong>$${offer.amount}</strong></div>
                <div class="sc-fact"><span>Repayment</span><strong>+$${offer.interest} interest (${offer.termDays}d)</strong></div>
                <div class="sc-fact"><span>Collateral</span><strong>${offer.collateral} (~$${offer.collateralValue})</strong></div>
                <div class="sc-fact"><span>Known Debts</span><strong>${r.debts.known ? r.debts.label : 'Unknown — ask around'}</strong></div>
              </div>
              <div class="sc-btn-row">
                <button type="button" class="wood-btn primary" id="sc-loan-approve" ${game.vaultCash >= offer.amount ? '' : 'disabled'}>Handshake Loan</button>
                <button type="button" class="wood-btn" id="sc-loan-secure" ${game.vaultCash >= offer.amount ? '' : 'disabled'}>Require Collateral</button>
                <button type="button" class="wood-btn danger-btn" id="sc-loan-decline">Decline</button>
                <button type="button" class="wood-btn" id="sc-loan-back">Back</button>
              </div>
            </div>
          `
              : `
            <div class="sc-fact-grid">
              <div class="sc-fact${r.income.known ? '' : ' unknown'}">
                <span>Est. Income</span>
                <strong>${r.income.known ? r.income.label : r.income.hint}</strong>
              </div>
              <div class="sc-fact${r.assets.known ? '' : ' unknown'}">
                <span>Assets</span>
                <strong>${r.assets.known ? r.assets.label : r.assets.hint}</strong>
              </div>
              <div class="sc-fact${r.debts.known ? '' : ' unknown'}">
                <span>Existing Debts</span>
                <strong>${r.debts.known ? r.debts.label : r.debts.hint}</strong>
              </div>
              <div class="sc-fact">
                <span>Account</span>
                <strong>${r.isClient ? `Client ($${r.accountBalance} bal)` : 'Not a client yet'}</strong>
              </div>
            </div>

            ${
              r.journal.length > 0
                ? `<div class="sc-journal"><strong>Notes:</strong> ${r.journal[r.journal.length - 1]}</div>`
                : ''
            }

            <div class="sc-btn-row">
              <button type="button" class="wood-btn primary" id="sc-act-chat">Chat &amp; Learn</button>
              ${
                r.isClient
                  ? ''
                  : `<button type="button" class="wood-btn" id="sc-act-invite">Ask for Business</button>`
              }
              ${
                offer
                  ? `<button type="button" class="wood-btn" id="sc-act-loan">Review Loan ($${offer.amount})</button>`
                  : ''
              }
              ${
                r.communityProject && !r.communityProject.funded
                  ? `<button type="button" class="wood-btn" id="sc-act-project">Back Project ($${r.communityProject.cost})</button>`
                  : ''
              }
              <button type="button" class="wood-btn" id="sc-close-modal">Close</button>
            </div>
          `
          }
        </section>
      `;

      const cv = modalWrap.querySelector<HTMLCanvasElement>('#sc-portrait');
      if (cv) paintPortrait(cv, r.kind);

      modalWrap.querySelector('#sc-act-chat')?.addEventListener('click', () => {
        sfx.playClick();
        dialogFeedback = game.chatWith(r.id);
        persist();
        renderAll();
      });
      modalWrap.querySelector('#sc-act-invite')?.addEventListener('click', () => {
        const res = game.inviteToBank(r.id);
        if (res.ok) sfx.playCoin();
        else sfx.playGrumble();
        dialogFeedback = res.note;
        persist();
        renderAll();
      });
      modalWrap.querySelector('#sc-act-loan')?.addEventListener('click', () => {
        sfx.playClick();
        showLoanPanel = true;
        renderModal();
      });
      modalWrap.querySelector('#sc-act-project')?.addEventListener('click', () => {
        const res = game.fundCommunityProject(r.id);
        if (res.ok) sfx.playBell();
        else sfx.playGrumble();
        dialogFeedback = res.note;
        persist();
        renderAll();
      });
      modalWrap.querySelector('#sc-loan-back')?.addEventListener('click', () => {
        sfx.playClick();
        showLoanPanel = false;
        renderModal();
      });
      modalWrap.querySelector('#sc-loan-approve')?.addEventListener('click', () => {
        const res = game.decideLoan(r.id, 'approve');
        if (res.ok) sfx.playCoin();
        else sfx.playGrumble();
        dialogFeedback = res.note;
        showLoanPanel = false;
        persist();
        renderAll();
      });
      modalWrap.querySelector('#sc-loan-secure')?.addEventListener('click', () => {
        const res = game.decideLoan(r.id, 'secured');
        if (res.ok) sfx.playVault();
        else sfx.playGrumble();
        dialogFeedback = res.note;
        showLoanPanel = false;
        persist();
        renderAll();
      });
      modalWrap.querySelector('#sc-loan-decline')?.addEventListener('click', () => {
        const res = game.decideLoan(r.id, 'decline');
        sfx.playClick();
        dialogFeedback = res.note;
        showLoanPanel = false;
        persist();
        renderAll();
      });
      modalWrap.querySelector('#sc-close-modal')?.addEventListener('click', () => {
        sfx.playClick();
        openResidentId = null;
        showLoanPanel = false;
        dialogFeedback = '';
        syncPauseState();
        renderAll();
      });
      return;
    }

    // Bank Ledger & Community Directory (Quiet Reserve / Security / Gazette)
    if (openLedger) {
      const rumor = game.getCurrentRumor();
      const secLabel = game.securityLevel === 2 ? 'Deputy ($40/d)' : game.securityLevel === 1 ? 'Watchman ($20/d)' : 'Door Bolt ($0/d)';
      modalWrap.style.display = 'flex';
      modalWrap.innerHTML = `
        <section class="parchment-panel sc-card" aria-label="Silver Creek Ledger">
          <div class="dossier-title-row">
            <h2 class="dossier-title">Silver Creek Ledger · Day ${game.day}</h2>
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
            <button type="button" class="wood-btn" id="sc-res-dn">Target Res -5%</button>
            <span class="sc-res-label">Goal ${game.targetReservePct}%</span>
            <button type="button" class="wood-btn" id="sc-res-up">Target Res +5%</button>
          </div>
          <div class="memory-list" style="margin-top:6px;">
            ${game.residents
              .map(
                (r) => `
              <div class="memory-row sc-dir-row" data-open-res="${r.id}" style="cursor:pointer;">
                <div class="memory-top">
                  <strong>${r.name} · ${r.locationLabel}</strong>
                  <span class="rel-badge" style="background:${stageColor(r.stage)};color:#f5ebd6">${stageLabel(r.stage)}</span>
                </div>
                <div class="memory-meta">
                  Income: ${r.income.known ? 'Known' : '?'} · Assets: ${r.assets.known ? 'Known' : '?'} · Debts: ${r.debts.known ? 'Known' : '?'}
                  ${r.isClient ? ` · Bal $${r.accountBalance}` : ''}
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
          if (!id) return;
          sfx.playClick();
          openLedger = false;
          openResidentId = id;
          dialogFeedback = '';
          showLoanPanel = false;
          renderAll();
        });
      });
      return;
    }

    modalWrap.innerHTML = '';
    modalWrap.style.display = 'none';
  };

  const renderToast = (): void => {
    if (game.uiPaused) {
      toast.textContent = 'Time paused while reviewing ledger & decisions';
    } else if (game.toastTimer > 0) {
      toast.textContent = game.toastText;
    } else {
      toast.textContent =
        game.zone === 'bank'
          ? 'WASD/Tap to walk · E/Click Ledger, Vault, or South Door to Town'
          : 'WASD/Tap to walk · Tap any resident to meet, chat & learn their story';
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
      if (Math.hypot(game.playerX - 148, game.playerY - 178) <= 46 || Math.hypot(game.playerX - 494, game.playerY - 178) <= 46) {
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
        return;
      }
      const visitor = game.residents.find(
        (r) => r.visitingBank && Math.hypot(game.playerX - r.bankSpotX, game.playerY - r.bankSpotY) <= 48,
      );
      if (visitor) {
        sfx.playBell();
        openResidentId = visitor.id;
        dialogFeedback = '';
        showLoanPanel = false;
        syncPauseState();
        renderAll();
      }
      return;
    }

    const nearest = game.residents.find((r) => Math.hypot(r.townX - game.playerX, r.townY - game.playerY) <= 48);
    if (nearest) {
      sfx.playClick();
      openResidentId = nearest.id;
      dialogFeedback = '';
      showLoanPanel = false;
      syncPauseState();
      renderAll();
      return;
    }
    if (game.playerY <= 162 && Math.abs(game.playerX - 320) <= 40) {
      sfx.playStep();
      game.enterZone('bank');
      persist();
      renderAll();
    }
  };

  const offClick = input.onClick((wx, wy) => {
    if (game.uiPaused || game.phase !== 'playing') return;

    if (game.zone === 'bank') {
      // Tap directly on Ledger Desk or Vault
      if (wx >= 104 && wx <= 192 && wy >= 118 && wy <= 186) {
        sfx.playClick();
        openLedger = true;
        syncPauseState();
        renderAll();
        return;
      }
      if (wx >= 450 && wx <= 538 && wy >= 76 && wy <= 172) {
        sfx.playVault();
        openLedger = true;
        syncPauseState();
        renderAll();
        return;
      }
      // Tap South Door mat to step out to Town
      if (wx >= 276 && wx <= 364 && wy >= 280 && wy <= 322) {
        sfx.playStep();
        game.enterZone('town');
        persist();
        renderAll();
        return;
      }
      // Tap visiting client
      const visitor = game.residents.find((r) => r.visitingBank && Math.hypot(wx - r.bankSpotX, wy - (r.bankSpotY - 8)) <= 26);
      if (visitor) {
        sfx.playBell();
        openResidentId = visitor.id;
        dialogFeedback = '';
        showLoanPanel = false;
        syncPauseState();
        renderAll();
        return;
      }
      game.walkTarget = { x: Math.max(96, Math.min(544, wx)), y: Math.max(174, Math.min(296, wy)) };
      return;
    }

    // Town clicks: tap any resident directly to walk & open profile immediately
    const tappedRes = game.residents.find((r) => Math.hypot(wx - r.townX, wy - (r.townY - 8)) <= 28);
    if (tappedRes) {
      sfx.playClick();
      openResidentId = tappedRes.id;
      dialogFeedback = '';
      showLoanPanel = false;
      syncPauseState();
      renderAll();
      return;
    }
    // Tap Bank entrance building to walk inside
    if (wx >= 256 && wx <= 384 && wy >= 52 && wy <= 146) {
      sfx.playStep();
      game.enterZone('bank');
      persist();
      renderAll();
      return;
    }
    game.walkTarget = { x: Math.max(30, Math.min(610, wx)), y: Math.max(140, Math.min(266, wy)) };
  });

  const offKey = input.onKeyPress((code) => {
    if (code === 'Escape') {
      if (openResidentId || openLedger) {
        sfx.playClick();
        openResidentId = null;
        openLedger = false;
        showLoanPanel = false;
        dialogFeedback = '';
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
      game.update(dt, move.dx, move.dy);
      renderer.update(dt);

      if (game.zone !== prevZone || game.phase !== lastPhase) {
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
    },
  };
}

export const silverCreekGame: PrototypeDefinition = {
  meta: {
    id: 'silver-creek-game',
    code: 'GAME',
    title: 'Silver Creek v0.1',
    pillar: 'Combined Slice',
    question: 'Does walking out into town to earn clients & read real dossiers feel grounded and rewarding?',
    scope: [
      'Walkable Bank Branch & Silver Creek Main Street (WASD / tap-to-walk)',
      'Auto-pausing day timer (9 AM–5 PM) when dossiers or ledgers open',
      'Real resident profiles (Assets, Income, Debts, Standing) — zero % odds',
    ],
    status: 'ready',
    accent: '#3f6a4d',
  },
  mount: mountSilverCreekGame,
};
