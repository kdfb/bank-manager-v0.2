import type { PrototypeContext, PrototypeDefinition, PrototypeHandle } from '../../core/engine/types.ts';
import { getSprites, type CharacterArchetype } from '../../core/render/sprites.ts';
import { PALETTE } from '../../core/theme/palette.ts';
import { DelegationRenderer } from './renderer.ts';
import {
  DelegationSim,
  ROUTE_LABELS,
  STAFF_ROSTER,
  getStaffProfile,
  type RouteRule,
} from './sim.ts';

const P4_STATE_KEY = 'bm_v02_p4_state';

function paintMiniPortrait(canvas: HTMLCanvasElement, kind: CharacterArchetype): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const sprite = getSprites().characters[kind].front[0]!;
  ctx.drawImage(sprite, 0, 0, 16, 24, 0, 0, canvas.width, canvas.height);
}

function statPips(value: number, color: string): string {
  let out = '';
  for (let i = 1; i <= 5; i += 1) {
    out += `<span class="p4-pip" style="background:${i <= value ? color : '#d4c3a3'}"></span>`;
  }
  return out;
}

function ruleBg(rule: RouteRule): string {
  if (rule === 'deposit') return '#4a7056';
  if (rule === 'loan') return '#b88a2e';
  if (rule === 'vip') return '#8a3236';
  return '#456082';
}

function saveP4State(sim: DelegationSim, showMetrics: boolean): void {
  try {
    localStorage.setItem(P4_STATE_KEY, JSON.stringify({ sim: sim.toSnapshot(), showMetrics }));
  } catch {
    // Ignore storage errors.
  }
}

function loadP4State(sim: DelegationSim): boolean {
  try {
    const raw = localStorage.getItem(P4_STATE_KEY);
    if (!raw) return true;
    const parsed = JSON.parse(raw) as { sim?: unknown; showMetrics?: boolean };
    if (parsed.sim) sim.loadSnapshot(parsed.sim);
    return typeof parsed.showMetrics === 'boolean' ? parsed.showMetrics : true;
  } catch {
    return true;
  }
}

function mountDelegation(context: PrototypeContext): PrototypeHandle {
  const { input, sfx, onExit } = context;
  const sim = new DelegationSim(1855);
  let showMetrics = loadP4State(sim);
  let showStaff = false;
  let hudTimer = 0;

  const renderer = new DelegationRenderer();
  const uiLayer = document.getElementById('ui-layer');

  const hud = document.createElement('div');
  hud.className = 'sandbox-hud p4-hud';

  const modalWrap = document.createElement('div');
  modalWrap.className = 'p4-modal-wrap';

  const dock = document.createElement('div');
  dock.className = 'p4-dock';

  sim.onEvent = (ev) => {
    if (ev.kind === 'serve') {
      sfx.playCoin();
      renderer.pushPopup(ev.text, ev.x, ev.y, PALETTE.goldShine);
    } else if (ev.kind === 'walkout') {
      sfx.playGrumble();
      renderer.pushPopup(ev.text, ev.x, ev.y, '#f28b82');
    } else if (ev.kind === 'refill') {
      sfx.playVault();
      renderer.pushPopup(ev.text, ev.x, ev.y, '#9ae6b4');
    } else if (ev.kind === 'wage') {
      sfx.playClick();
      renderer.pushPopup(ev.text, ev.x, ev.y, '#f5c258');
    } else if (ev.kind === 'rest') {
      renderer.pushPopup(ev.text, ev.x, ev.y, PALETTE.emberBright);
    } else if (ev.kind === 'hire') {
      sfx.playBell();
      renderer.pushPopup(ev.text, ev.x, ev.y, '#9ae6b4');
    }
  };

  const persist = (): void => saveP4State(sim, showMetrics);

  const renderHud = (): void => {
    hud.innerHTML = `
      <div class="hud-left">
        <button type="button" class="wood-btn" id="p4-back-btn">Lab Menu</button>
        <div class="hud-stat"><span>Cash</span><strong id="p4-cash">$${sim.cash}</strong></div>
        <div class="hud-stat"><span>Trust</span><strong id="p4-trust">${sim.trust}%</strong></div>
        <div class="hud-stat"><span>Flow</span><strong id="p4-flow">${sim.metrics.throughputPerHour}/hr</strong></div>
        <div class="hud-stat"><span>Wage</span><strong id="p4-wage">$${sim.getWageTotal()}</strong></div>
      </div>
      <div class="hud-right">
        <button type="button" class="wood-btn" id="p4-pause-btn" aria-pressed="${sim.paused}">${sim.paused ? 'Play' : 'Pause'}</button>
        <button type="button" class="wood-btn" id="p4-speed-btn" aria-pressed="${sim.speed === 2}">${sim.speed}×</button>
        <button type="button" class="wood-btn" id="p4-metrics-btn" aria-pressed="${showMetrics}">Stats</button>
        <button type="button" class="wood-btn primary" id="p4-staff-btn" aria-pressed="${showStaff}">Staff (${sim.hiredIds.length})</button>
      </div>
    `;

    hud.querySelector('#p4-back-btn')?.addEventListener('click', () => {
      sfx.playClick();
      onExit();
    });
    hud.querySelector('#p4-pause-btn')?.addEventListener('click', () => {
      sfx.playClick();
      sim.paused = !sim.paused;
      persist();
      renderHud();
    });
    hud.querySelector('#p4-speed-btn')?.addEventListener('click', () => {
      sfx.playClick();
      sim.speed = sim.speed === 1 ? 2 : 1;
      persist();
      renderHud();
    });
    hud.querySelector('#p4-metrics-btn')?.addEventListener('click', () => {
      sfx.playClick();
      showMetrics = !showMetrics;
      persist();
      renderHud();
    });
    hud.querySelector('#p4-staff-btn')?.addEventListener('click', () => {
      sfx.playClick();
      showStaff = !showStaff;
      renderStaffModal();
      renderHud();
    });
  };

  const renderStaffModal = (): void => {
    if (!showStaff) {
      modalWrap.innerHTML = '';
      modalWrap.style.display = 'none';
      return;
    }
    modalWrap.style.display = 'flex';
    modalWrap.innerHTML = `
      <section class="parchment-panel p4-staff-card" aria-label="Silver Creek Hiring Desk">
        <div class="dossier-title-row">
          <h2 class="dossier-title">Silver Creek Staff Desk</h2>
          <div style="display:flex;gap:6px;align-items:center;">
            <span class="proto-code" style="background:#4a7056">$${sim.cash}</span>
            <button type="button" class="wood-btn" id="p4-close-staff">Close</button>
          </div>
        </div>
        <div class="p4-staff-grid">
          ${STAFF_ROSTER.map((s) => {
            const hired = sim.isHired(s.id);
            const canHire = sim.cash >= s.hireCost;
            return `
              <div class="p4-staff-row${hired ? ' hired' : ''}">
                <div class="p4-mini-frame">
                  <canvas class="p4-mini-canvas" data-kind="${s.kind}" width="32" height="48"></canvas>
                </div>
                <div class="p4-staff-info">
                  <div class="p4-staff-top">
                    <strong>${s.name}</strong>
                    <span class="rel-badge" style="background:${s.role === 'runner' ? '#456082' : '#7a4e36'};color:#f5ebd6">${s.role}</span>
                  </div>
                  <div class="p4-staff-title">${s.title} · Wage $${s.wage}</div>
                  <div class="p4-staff-blurb">${s.blurb}</div>
                  <div class="p4-trait-line">
                    <span>SPD ${statPips(s.speed, '#4a8f5c')}</span>
                    <span>TRS ${statPips(s.trust, '#d18a2e')}</span>
                    <span>GRT ${statPips(s.grit, '#456082')}</span>
                  </div>
                </div>
                <div class="p4-staff-act">
                  ${
                    hired
                      ? `<button type="button" class="wood-btn danger-btn" data-dismiss="${s.id}">Dismiss</button>`
                      : `<button type="button" class="wood-btn primary" data-hire="${s.id}" ${canHire ? '' : 'disabled'}>Hire $${s.hireCost}</button>`
                  }
                </div>
              </div>
            `;
          }).join('')}
        </div>
        <div class="summary-actions" style="margin-top:8px;">
          <button type="button" class="wood-btn" id="p4-reset-btn">Reset Lab ($260)</button>
        </div>
      </section>
    `;

    modalWrap.querySelectorAll<HTMLCanvasElement>('.p4-mini-canvas').forEach((cv) => {
      const kind = cv.dataset.kind as CharacterArchetype;
      paintMiniPortrait(cv, kind);
    });

    modalWrap.querySelector('#p4-close-staff')?.addEventListener('click', () => {
      sfx.playClick();
      showStaff = false;
      renderStaffModal();
      renderHud();
    });
    modalWrap.querySelector('#p4-reset-btn')?.addEventListener('click', () => {
      sfx.playBell();
      renderer.clearPopups();
      sim.reset(sim.seed);
      showStaff = false;
      persist();
      renderAll();
    });
    modalWrap.querySelectorAll<HTMLButtonElement>('[data-hire]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const res = sim.hireStaff(btn.dataset.hire!);
        if (!res.ok) sfx.playGrumble();
        persist();
        renderAll();
      });
    });
    modalWrap.querySelectorAll<HTMLButtonElement>('[data-dismiss]').forEach((btn) => {
      btn.addEventListener('click', () => {
        sim.dismissStaff(btn.dataset.dismiss!);
        sfx.playClick();
        persist();
        renderAll();
      });
    });
  };

  const renderDock = (): void => {
    const m = sim.metrics;
    const alertCls = m.bottleneckLevel === 'risk' ? 'p4-alert-risk' : m.bottleneckLevel === 'warn' ? 'p4-alert-warn' : 'p4-alert-ok';

    dock.innerHTML = `
      <div class="p3-status-strip ${alertCls}">
        <span id="p4-note">${m.bottleneck}</span>
        <span class="p3-counts" id="p4-counts">Served ${sim.servedCount} · Left ${sim.walkoutCount} · Clicks ${sim.manualClicks}</span>
      </div>
      <div class="p4-station-row">
        ${sim.stations
          .map((st) => {
            const p = getStaffProfile(st.staffId);
            return `
            <div class="p4-station-chip">
              <button type="button" class="wood-btn p4-chip-btn" data-staff-win="${st.id}" title="Assign hired staff to ${st.label}">
                ${st.label}: ${p ? p.name : 'Manual'}
              </button>
              <button
                type="button"
                class="wood-btn p4-rule-btn"
                data-rule-win="${st.id}"
                style="background:${ruleBg(st.rule)};color:#f5ebd6"
                title="Cycle queue routing rule"
              >${ROUTE_LABELS[st.rule]}</button>
            </div>
          `;
          })
          .join('')}
        ${
          sim.runner.hired
            ? `<button type="button" class="wood-btn p4-run-btn" id="p4-autorun-btn" aria-pressed="${sim.runner.autoRestock}">Auto-Refill: ${sim.runner.autoRestock ? 'ON' : 'OFF'}</button>`
            : `<button type="button" class="wood-btn p4-run-btn" id="p4-hire-run-btn">Hire Runner $60</button>`
        }
      </div>
    `;

    dock.querySelectorAll<HTMLButtonElement>('[data-staff-win]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = Number(btn.dataset.staffWin);
        sim.cycleStationStaff(id);
        sfx.playClick();
        persist();
        renderDock();
      });
    });
    dock.querySelectorAll<HTMLButtonElement>('[data-rule-win]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = Number(btn.dataset.ruleWin);
        sim.cycleStationRule(id);
        sfx.playClick();
        persist();
        renderDock();
      });
    });
    dock.querySelector('#p4-autorun-btn')?.addEventListener('click', () => {
      sim.toggleAutoRestock();
      sfx.playClick();
      persist();
      renderDock();
    });
    dock.querySelector('#p4-hire-run-btn')?.addEventListener('click', () => {
      const res = sim.hireStaff('hattie');
      if (!res.ok) {
        sfx.playGrumble();
        renderer.pushPopup(res.note, 526, 120, '#ff9a94');
      }
      persist();
      renderAll();
    });
  };

  const renderAll = (): void => {
    renderHud();
    renderStaffModal();
    renderDock();
  };

  const syncFastMetrics = (): void => {
    const cashEl = hud.querySelector('#p4-cash');
    const trustEl = hud.querySelector('#p4-trust');
    const flowEl = hud.querySelector('#p4-flow');
    const wageEl = hud.querySelector('#p4-wage');
    const noteEl = dock.querySelector('#p4-note');
    const cntEl = dock.querySelector('#p4-counts');
    if (cashEl) cashEl.textContent = `$${sim.cash}`;
    if (trustEl) trustEl.textContent = `${sim.trust}%`;
    if (flowEl) flowEl.textContent = `${sim.metrics.throughputPerHour}/hr`;
    if (wageEl) wageEl.textContent = `$${sim.getWageTotal()}`;
    if (noteEl) noteEl.textContent = sim.metrics.bottleneck;
    if (cntEl) cntEl.textContent = `Served ${sim.servedCount} · Left ${sim.walkoutCount} · Clicks ${sim.manualClicks}`;
  };

  const offClick = input.onClick((wx, wy) => {
    if (showStaff) return;
    if (sim.handleCanvasClick(wx, wy)) {
      persist();
      syncFastMetrics();
    }
  });

  const offKey = input.onKeyPress((code) => {
    if (code === 'Escape') {
      if (showStaff) {
        showStaff = false;
        sfx.playClick();
        renderStaffModal();
        renderHud();
      } else {
        sfx.playClick();
        onExit();
      }
      return;
    }
    if (code === 'Space' || code === 'KeyP') {
      sim.paused = !sim.paused;
      sfx.playClick();
      persist();
      renderHud();
    } else if (code === 'KeyM') {
      showMetrics = !showMetrics;
      sfx.playClick();
      persist();
      renderHud();
    } else if (code === 'KeyH') {
      showStaff = !showStaff;
      sfx.playClick();
      renderStaffModal();
      renderHud();
    } else if (code === 'KeyR') {
      if (sim.manualRefillAllOrWindow()) {
        persist();
        syncFastMetrics();
      }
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
      hudTimer += dt;
      if (hudTimer >= 0.4) {
        hudTimer = 0;
        syncFastMetrics();
      }
    },
    render(ctx: CanvasRenderingContext2D): void {
      renderer.render(ctx, sim, showMetrics);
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

export const p4Delegation: PrototypeDefinition = {
  meta: {
    id: 'p4-delegation',
    code: 'P4',
    title: 'Delegation Lab',
    pillar: 'Factorio Depth',
    question: 'What makes shifting from clicking patrons to watching staff run clockwork feel deeply rewarding?',
    scope: [
      'Hireable tellers & runners with Speed, Trust, Grit, and Wage traits',
      'Simple queue routing rules (Deposits, Loans, VIPs, Auto-Restock)',
      'Optional throughput overlay: patrons/hr, wait times, bottleneck alerts',
    ],
    status: 'ready',
    accent: '#4a7056',
  },
  mount: mountDelegation,
};
