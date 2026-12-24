import type { PrototypeContext, PrototypeDefinition, PrototypeHandle } from '../core/engine/types.ts';
import { getSprites, type CharacterArchetype } from '../core/render/sprites.ts';
import { VIRTUAL_HEIGHT, VIRTUAL_WIDTH } from '../core/theme/palette.ts';
import { SilverCreekRenderer } from './renderer.ts';
import {
  CHARTER_CASH_GOAL,
  CHARTER_CLIENT_GOAL,
  ROBBERY_BEATS,
  SilverCreekGame,
  type ResidentProfile,
} from './world.ts';

const GAME_STATE_KEY = 'bm_v02_game_state_v3';

function paintPixelPortrait(canvas: HTMLCanvasElement, kind: CharacterArchetype): void {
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

function rapportPips(rapport: number): string {
  const filled = Math.max(1, Math.min(5, Math.round(rapport / 20)));
  let out = '';
  for (let i = 1; i <= 5; i += 1) {
    out += `<span class="sc-pip${i <= filled ? ' on' : ''}"></span>`;
  }
  return out;
}

function mountSilverCreekGame(context: PrototypeContext): PrototypeHandle {
  const { surface, input, sfx, onExit } = context;

  // Back to crisp 16-bit 640×360 pixel resolution!
  surface.setVirtualSize(VIRTUAL_WIDTH, VIRTUAL_HEIGHT, false);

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
  let showLoanSheet = false;
  let lastPhase = game.phase;
  let lastRobberyIdx = game.robberyBeatIdx;
  let syncTimer = 0;

  game.onSfx = (kind) => {
    if (kind === 'coin') sfx.playCoin();
    else if (kind === 'vault') sfx.playVault();
    else if (kind === 'bell') sfx.playBell();
    else if (kind === 'closing') sfx.playClosingBell();
    else if (kind === 'grumble') sfx.playGrumble();
    else sfx.playClick();
  };

  const syncPauseState = (): void => {
    const isModalOpen = Boolean(
      openResidentId ||
        openLedger ||
        game.phase === 'eveningSummary' ||
        game.phase === 'ny-robbery' ||
        game.phase === 'westbound',
    );
    game.uiPaused = Boolean(openResidentId || openLedger || game.phase === 'eveningSummary');
    document.getElementById('app')?.classList.toggle('modal-open', isModalOpen);
  };

  const persist = (): void => saveGameState(game);

  const openResidentConversation = (r: ResidentProfile): void => {
    openLedger = false;
    openResidentId = r.id;
    showLoanSheet = false;
    if (!r.met) {
      dialogText = game.talkWith(r.id, 'intro').reply;
      sfx.playClick();
    } else if (r.locationZone === 'bank' && r.visitReason === 'loan' && r.loanOffer && !r.loanDeclined) {
      dialogText = `Good to catch you inside. I brought along my papers for "${r.loanOffer.title}" whenever you want to look them over.`;
      sfx.playBell();
    } else {
      dialogText = `${r.activityLabel} right now — got a minute to talk?`;
      sfx.playClick();
    }
    syncPauseState();
    persist();
    renderAll();
  };

  const renderHud = (): void => {
    if (game.phase === 'ny-rush') {
      hud.innerHTML = `
        <div class="hud-left">
          <button type="button" class="wood-btn" id="sc-menu-btn">Menu</button>
          <div class="hud-stat"><span>NYC</span><strong>1855</strong></div>
          <div class="hud-stat"><span>Clock</span><strong id="sc-clock">${game.getClockLabel()}</strong></div>
          <div class="hud-stat"><span>Deposits</span><strong id="sc-vault">$${game.nyDepositsTaken}</strong></div>
          <div class="hud-stat"><span>Served</span><strong id="sc-clients">${game.nyServed}</strong></div>
        </div>
        <div class="hud-right">
          <button type="button" class="wood-btn" id="sc-ny-refill">Refill (R)</button>
          <button type="button" class="wood-btn primary" id="sc-ny-skip">Closing Bell</button>
        </div>
      `;
      hud.querySelector('#sc-menu-btn')?.addEventListener('click', () => {
        sfx.playClick();
        onExit();
      });
      hud.querySelector('#sc-ny-refill')?.addEventListener('click', () => {
        game.refillNyDrawers();
      });
      hud.querySelector('#sc-ny-skip')?.addEventListener('click', () => {
        game.triggerRobberyNow();
        persist();
        renderAll();
      });
      return;
    }

    if (game.phase === 'ny-robbery' || game.phase === 'westbound') {
      hud.innerHTML = `
        <div class="hud-left">
          <button type="button" class="wood-btn" id="sc-menu-btn">Menu</button>
          <div class="hud-stat"><span>${game.phase === 'ny-robbery' ? 'Act II' : 'Heading West'}</span><strong>${game.phase === 'ny-robbery' ? '5:00 PM' : '1855'}</strong></div>
        </div>
        <div class="hud-right">
          <button type="button" class="wood-btn" id="sc-story-skip">Skip to Silver Creek</button>
        </div>
      `;
      hud.querySelector('#sc-menu-btn')?.addEventListener('click', () => {
        sfx.playClick();
        onExit();
      });
      hud.querySelector('#sc-story-skip')?.addEventListener('click', () => {
        game.arriveInSilverCreek();
        persist();
        renderAll();
      });
      return;
    }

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
        <button type="button" class="wood-btn" id="sc-endday-btn">End Day</button>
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

    // Act II: Scripted inside-job robbery conversation pane
    if (game.phase === 'ny-robbery') {
      const beat = ROBBERY_BEATS[Math.min(ROBBERY_BEATS.length - 1, game.robberyBeatIdx)]!;
      modalWrap.className = 'sc-modal-wrap sc-dialogue-anchor';
      modalWrap.style.display = 'flex';
      modalWrap.innerHTML = `
        <section class="parchment-panel sc-dialogue-box" aria-label="First Mercantile Robbery">
          <div class="portrait-frame sc-portrait-dialog">
            <canvas id="sc-portrait-rob" width="48" height="72"></canvas>
          </div>
          <div class="sc-dialogue-body">
            <div class="sc-dialogue-header">
              <div>
                <strong class="sc-speaker-name">${beat.speaker}</strong>
                <span class="sc-activity-tag">${beat.role}</span>
              </div>
              <span class="rel-badge" style="background:#8a3236;color:#f5ebd6">Act II · Inside Job</span>
            </div>
            <p class="sc-dialogue-text">${beat.text}</p>
            <div class="sc-choice-row" style="justify-content:flex-end;">
              <button type="button" class="wood-btn primary sc-choice-btn" id="sc-rob-next">${beat.button}</button>
            </div>
          </div>
        </section>
      `;
      const cv = modalWrap.querySelector<HTMLCanvasElement>('#sc-portrait-rob');
      if (cv) paintPixelPortrait(cv, beat.kind);
      modalWrap.querySelector('#sc-rob-next')?.addEventListener('click', () => {
        game.advanceRobberyBeat();
        lastRobberyIdx = game.robberyBeatIdx;
        persist();
        renderAll();
      });
      return;
    }

    // Westbound stagecoach interlude
    if (game.phase === 'westbound') {
      modalWrap.className = 'sc-modal-wrap sc-center';
      modalWrap.style.display = 'flex';
      modalWrap.innerHTML = `
        <section class="parchment-panel sc-card" aria-label="Heading West to Silver Creek">
          <div class="dossier-title-row">
            <h2 class="dossier-title">Westbound · Two Weeks Later</h2>
            <span class="proto-code" style="background:#9a4c2e">1855</span>
          </div>
          <p class="sc-dialogue-text" style="margin-bottom:8px;">
            Blacklisted in Manhattan, you pawned your brass pocket watch in St. Joseph and boarded the western stage.
            Now the coach rolls into dusty <strong>Silver Creek</strong> with just <strong>$35</strong> in your coat,
            no references, and an empty plank bank shack waiting at the edge of Main Street.
          </p>
          <div class="sc-journal" style="margin-bottom:10px;">
            <strong>Your Goal:</strong> Earn trust, take honest odd jobs to raise cash, win <strong>${CHARTER_CLIENT_GOAL} clients</strong> and
            <strong>$${CHARTER_CASH_GOAL}</strong> to charter Silver Creek Bank — and build something no corrupt manager can steal.
          </div>
          <div class="summary-actions">
            <button type="button" class="wood-btn primary" id="sc-arrive-btn">Step off the Stage</button>
          </div>
        </section>
      `;
      modalWrap.querySelector('#sc-arrive-btn')?.addEventListener('click', () => {
        game.arriveInSilverCreek();
        persist();
        renderAll();
      });
      return;
    }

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
            <div class="summary-metric"><span>Clients</span><strong>${game.getClientsCount()}/6</strong></div>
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
            <button type="button" class="wood-btn" id="sc-sum-reset">Replay from NY</button>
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
        game.resetFullStory();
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

      // Bank-Only Formal Loan Papers Sheet (zero fake % odds!)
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
                <canvas id="sc-portrait-hd" width="48" height="72"></canvas>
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
              <div class="sc-fact"><span>Loan Terms</span><strong>$${offer.amount} · +$${offer.interest} (${offer.termDays}d)</strong></div>
              <div class="sc-fact"><span>Collateral</span><strong>${offer.collateral} (~$${offer.collateralValue})</strong></div>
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
                <strong>${r.isClient ? `Client ($${r.accountBalance} bal)` : 'No account yet'}</strong>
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
        if (cv) paintPixelPortrait(cv, r.kind);

        modalWrap.querySelector('#sc-loan-back')?.addEventListener('click', () => {
          sfx.playClick();
          showLoanSheet = false;
          renderModal();
        });
        modalWrap.querySelector('#sc-loan-approve')?.addEventListener('click', () => {
          const res = game.decideLoan(r.id, 'approve');
          dialogText = res.note;
          showLoanSheet = false;
          persist();
          renderAll();
        });
        modalWrap.querySelector('#sc-loan-secure')?.addEventListener('click', () => {
          const res = game.decideLoan(r.id, 'secured');
          dialogText = res.note;
          showLoanSheet = false;
          persist();
          renderAll();
        });
        modalWrap.querySelector('#sc-loan-decline')?.addEventListener('click', () => {
          const res = game.decideLoan(r.id, 'decline');
          sfx.playClick();
          dialogText = res.note;
          showLoanSheet = false;
          persist();
          renderAll();
        });
        return;
      }

      // 16-bit Conversation Pane (NO financial grids in town!)
      const choices = game.getConversationChoices(r);
      modalWrap.className = 'sc-modal-wrap sc-dialogue-anchor';
      modalWrap.style.display = 'flex';
      modalWrap.innerHTML = `
        <section class="parchment-panel sc-dialogue-box" aria-label="Conversation with ${r.name}">
          <div class="portrait-frame sc-portrait-dialog">
            <canvas id="sc-portrait-dlg" width="48" height="72"></canvas>
          </div>
          <div class="sc-dialogue-body">
            <div class="sc-dialogue-header">
              <div>
                <strong class="sc-speaker-name">${r.name}</strong>
                <span class="sc-activity-tag">${r.activityLabel}</span>
              </div>
              <div class="sc-rapport-group">
                <span class="rel-badge" style="background:${stageColor(r.stage)};color:#f5ebd6">${stageLabel(r.stage)}</span>
                <span class="sc-pips">${rapportPips(r.rapport)}</span>
              </div>
            </div>
            <p class="sc-dialogue-text">${dialogText}</p>
            <div class="sc-choice-row">
              ${choices
                .map(
                  (c) => `
                <button
                  type="button"
                  class="wood-btn sc-choice-btn${c.kind === 'loan' || c.kind === 'truth' ? ' primary' : c.kind === 'work' || c.kind === 'talk' ? ' sc-talk-btn' : ''}"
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
      if (cv) paintPixelPortrait(cv, r.kind);

      modalWrap.querySelectorAll<HTMLButtonElement>('[data-choice]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const cid = btn.dataset.choice!;
          const res = game.talkWith(r.id, cid);
          sfx.playClick();
          dialogText = res.reply;
          if (res.openLoanSheet) showLoanSheet = true;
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

    // Bank Journal & Charter Progress
    if (openLedger) {
      const rumor = game.getCurrentRumor();
      const canCharter = game.canCharterBank();
      const secLabel =
        game.securityLevel === 2 ? 'Deputy ($40/d)' : game.securityLevel === 1 ? 'Watchman ($20/d)' : 'Door Bolt ($0/d)';
      modalWrap.className = 'sc-modal-wrap sc-center';
      modalWrap.style.display = 'flex';
      modalWrap.innerHTML = `
        <section class="parchment-panel sc-card" aria-label="Silver Creek Journal">
          <div class="dossier-title-row">
            <h2 class="dossier-title">${game.chartered ? 'Silver Creek Bank Ledger' : 'Bank Shack Journal'} · Day ${game.day}</h2>
            <button type="button" class="wood-btn" id="sc-close-ledger">Close</button>
          </div>
          <div class="summary-grid" style="margin:4px 0 8px;">
            <div class="summary-metric"><span>Cash</span><strong>$${game.vaultCash}</strong></div>
            <div class="summary-metric"><span>Deposits</span><strong>$${game.deposits}</strong></div>
            <div class="summary-metric"><span>Reserve</span><strong>${game.getActualReservePct()}%</strong></div>
            <div class="summary-metric"><span>Charter</span><strong>${game.chartered ? 'SEALED!' : `$${game.vaultCash}/$${CHARTER_CASH_GOAL}`}</strong></div>
          </div>
          ${
            !game.chartered
              ? `<div class="sc-journal" style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                  <span>Charter Goal: <strong>$${CHARTER_CASH_GOAL}</strong> cash &amp; <strong>${CHARTER_CLIENT_GOAL}</strong> clients (${game.getClientsCount()}/${CHARTER_CLIENT_GOAL})</span>
                  <button type="button" class="wood-btn primary" id="sc-charter-btn" ${canCharter ? '' : 'disabled'}>Charter Bank</button>
                </div>`
              : ''
          }
          <div class="report-row" style="margin-bottom:6px;">
            <strong>Gazette · ${rumor.headline}</strong>
            <div>${rumor.body}</div>
          </div>
          <div class="sc-policy-row">
            <button type="button" class="wood-btn" id="sc-sec-cycle">Watch: ${secLabel}</button>
            <button type="button" class="wood-btn" id="sc-res-dn">Goal Res -5%</button>
            <span class="sc-res-label">Goal ${game.targetReservePct}%</span>
            <button type="button" class="wood-btn" id="sc-res-up">Goal Res +5%</button>
            <button type="button" class="wood-btn" id="sc-restart-story">Replay NY</button>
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
                  ${r.locationZone === 'bank' ? 'Currently inside Bank' : r.homeLabel}
                  ${r.journal.length > 0 ? ` · “${r.journal[r.journal.length - 1]}”` : ' · Haven’t spoken yet'}
                </div>
              </div>
            `,
              )
              .join('')}
          </div>
        </section>
      `;

      modalWrap.querySelector('#sc-close-ledger')?.addEventListener('click', () => {
        sfx.playClick();
        openLedger = false;
        syncPauseState();
        renderAll();
      });
      modalWrap.querySelector('#sc-charter-btn')?.addEventListener('click', () => {
        game.charterBank();
        persist();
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
      modalWrap.querySelector('#sc-restart-story')?.addEventListener('click', () => {
        sfx.playBell();
        openLedger = false;
        game.resetFullStory();
        syncPauseState();
        persist();
        renderAll();
      });
      modalWrap.querySelectorAll<HTMLElement>('[data-open-res]').forEach((row) => {
        row.addEventListener('click', () => {
          const target = row.dataset.openRes ? game.getResident(row.dataset.openRes) : null;
          if (target) openResidentConversation(target);
        });
      });
      return;
    }

    modalWrap.innerHTML = '';
    modalWrap.style.display = 'none';
  };

  const renderToast = (): void => {
    if (openResidentId || game.phase === 'ny-robbery' || game.phase === 'westbound') {
      toast.style.display = 'none';
      return;
    }
    toast.style.display = '';
    if (game.phase === 'ny-rush') {
      toast.textContent = game.toastTimer > 0 ? game.toastText : 'First Mercantile Trust · Click W1/W2 to serve depositors · R refills';
    } else if (game.uiPaused) {
      toast.textContent = 'Time paused while reading journal & decisions';
    } else if (game.toastTimer > 0) {
      toast.textContent = game.toastText;
    } else {
      toast.textContent =
        game.zone === 'bank'
          ? 'WASD/Tap to walk · Speak with visitors, Journal, Lockbox, or South Door'
          : 'WASD/Tap to walk · Meet neighbors, take odd jobs & build your stake';
    }
  };

  const renderAll = (): void => {
    lastPhase = game.phase;
    lastRobberyIdx = game.robberyBeatIdx;
    renderHud();
    renderModal();
    renderToast();
  };

  const interactNearest = (): void => {
    if (game.phase !== 'playing' || openResidentId || openLedger) return;

    if (game.zone === 'bank') {
      const visitor = game
        .getBankVisitors()
        .find((r) => Math.hypot(game.playerX - r.bankSpotX, game.playerY - r.bankSpotY) <= 50);
      if (visitor) {
        openResidentConversation(visitor);
        return;
      }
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

  const offClick = input.onClick((wx, wy) => {
    if (game.phase === 'ny-rush') {
      game.handleNyClick(wx, wy);
      persist();
      return;
    }
    if (game.uiPaused || game.phase !== 'playing') return;

    if (game.zone === 'bank') {
      const visitor = game.getBankVisitors().find((r) => Math.hypot(wx - r.bankSpotX, wy - (r.bankSpotY - 10)) <= 28);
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
      (r) => r.locationZone === 'town' && Math.hypot(wx - r.townX, wy - (r.townY - 10)) <= 28,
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
    if (game.phase === 'ny-rush') {
      if (code === 'Digit1') game.serveNyWindow(0);
      else if (code === 'Digit2') game.serveNyWindow(1);
      else if (code === 'KeyR') game.refillNyDrawers();
      return;
    }
    if (code === 'KeyE' || code === 'Enter') {
      if (game.phase === 'ny-robbery') {
        game.advanceRobberyBeat();
        persist();
        renderAll();
      } else if (game.phase === 'westbound') {
        game.arriveInSilverCreek();
        persist();
        renderAll();
      } else {
        interactNearest();
      }
    } else if ((code === 'Tab' || code === 'KeyL') && game.phase === 'playing') {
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
      const move = game.uiPaused || game.phase !== 'playing' ? { dx: 0, dy: 0 } : input.getMoveVector();
      const prevZone = game.zone;
      const prevVisitors = game.getBankVisitors().length;
      game.update(dt, move.dx, move.dy);
      renderer.update(dt);

      if (
        game.phase !== lastPhase ||
        game.robberyBeatIdx !== lastRobberyIdx ||
        game.zone !== prevZone ||
        game.getBankVisitors().length !== prevVisitors
      ) {
        renderAll();
        persist();
        return;
      }

      syncTimer += dt;
      if (syncTimer >= 0.35) {
        syncTimer = 0;
        const clockEl = hud.querySelector('#sc-clock');
        const dayEl = hud.querySelector('#sc-day');
        const vaultEl = hud.querySelector('#sc-vault');
        const clientsEl = hud.querySelector('#sc-clients');
        if (clockEl) clockEl.textContent = game.getClockLabel();
        if (dayEl) dayEl.textContent = String(game.day);
        if (vaultEl) vaultEl.textContent = game.phase === 'ny-rush' ? `$${game.nyDepositsTaken}` : `$${game.vaultCash}`;
        if (clientsEl) clientsEl.textContent = game.phase === 'ny-rush' ? String(game.nyServed) : `${game.getClientsCount()}/6`;
        renderToast();
        persist();
      }
    },
    render(ctx: CanvasRenderingContext2D): void {
      renderer.render(ctx, game);
    },
    destroy(): void {
      game.onSfx = null;
      offClick();
      offKey();
      hud.remove();
      modalWrap.remove();
      toast.remove();
      document.getElementById('app')?.classList.remove('modal-open');
    },
  };
}

export const silverCreekGame: PrototypeDefinition = {
  meta: {
    id: 'silver-creek-game',
    code: 'GAME',
    title: 'Silver Creek v0.3',
    pillar: '16-Bit Story Arc',
    question: 'Does getting framed in New York and starting west with $35 make earning town trust feel unforgettable?',
    scope: [
      'Act I: Playable 16-bit Manhattan corporate deposit rush (First Mercantile)',
      'Act II: Inside-job robbery — framed & fired by Mr. Hargrove',
      'Act III: Westbound with $35, daily routines, odd jobs & bank chartering',
    ],
    status: 'ready',
    accent: '#3f6a4d',
  },
  mount: mountSilverCreekGame,
};
