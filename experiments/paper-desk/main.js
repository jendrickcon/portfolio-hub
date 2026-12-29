// Paper Desk Prototype — Main Controller (Acts 1–5 + Pull-Ribbon + Overhead Desk Hub)

import {
  PROFILE,
  FLAGSHIPS,
  PASSPORT_STAMPS,
  TOOLKIT_TABS,
  SCRAPBOOK_DRAFTS,
  EXPERIMENT_CLIPPINGS,
} from './desk-data.js';
import {
  setupTearStrip,
  setupElasticTether,
  setupScrapToss,
  setupDraggableClippings,
  setupPullRibbon,
} from './paper-physics.js';
import { createKioskScene } from './kiosk-scene.js';

const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
const isReducedMotion = () => reducedMotionQuery.matches;

// Shared interactive memory mirrored across Acts 2–5 and the Overhead Desk Hub
const state = {
  activeAct: 'kiosk',
  hubOpen: false,
  tornProjects: { kuro: false, 'udm-radar': false, studyquest: false },
  stampedIds: new Set(),
  selectedStampId: null,
  activeToolkitTab: 'ui',
  draftIndex: 0,
  draftUnfolded: false,
  tossedCount: 0,
  envelopeOpen: false,
  emailCopied: false,
  kioskFallback: false,
};

const el = {
  stage: document.getElementById('main-desk'),
  live: document.getElementById('desk-live'),
  pullRibbon: document.getElementById('desk-pull-ribbon'),
  miniNav: document.getElementById('act-mini-nav'),
  acts: {
    kiosk: document.getElementById('act-kiosk'),
    newspaper: document.getElementById('act-newspaper'),
    notebook: document.getElementById('act-notebook'),
    scrapbook: document.getElementById('act-scrapbook'),
    contact: document.getElementById('act-contact'),
  },
  hub: document.getElementById('desk-hub'),
  hubCloseBtn: document.getElementById('hub-close-btn'),
  // Act 1
  kioskCanvas: document.getElementById('kiosk-3d-canvas'),
  kioskOverlay: document.getElementById('kiosk-screen-overlay'),
  kioskFallback: document.getElementById('kiosk-fallback'),
  kioskPrintBtn: document.getElementById('kiosk-print-btn'),
  kioskSkipHubBtn: document.getElementById('kiosk-skip-hub-btn'),
  kioskSkipAnimBtn: document.getElementById('kiosk-skip-anim-btn'),
  crtHeadline: document.getElementById('crt-headline'),
  crtSubline: document.getElementById('crt-subline'),
  crtStatusText: document.getElementById('crt-status-text'),
  crtStatusDot: document.getElementById('crt-status-dot'),
  crtActions: document.getElementById('crt-actions'),
  kioskHint: document.getElementById('kiosk-hint-text'),
  // Act 2
  broadsheetArticles: document.getElementById('broadsheet-articles'),
  // Act 3
  passportCard: document.getElementById('passport-card'),
  passportPeekBtn: document.getElementById('passport-peek-btn'),
  passportImpressions: document.getElementById('passport-impressions'),
  stampButtons: document.getElementById('stamp-buttons'),
  stampCounter: document.getElementById('stamp-counter'),
  stampDetail: document.getElementById('stamp-detail'),
  toolkitTabs: document.getElementById('toolkit-tabs'),
  toolkitPanel: document.getElementById('toolkit-panel'),
  // Act 4
  crumpledSheet: document.getElementById('crumpled-sheet'),
  unfoldBtn: document.getElementById('unfold-btn'),
  draftCardInner: document.getElementById('draft-card-inner'),
  draftIndexLabel: document.getElementById('draft-index-label'),
  wireBasket: document.getElementById('wire-basket'),
  basketBallsLayer: document.getElementById('basket-balls-layer'),
  basketCaption: document.getElementById('basket-caption'),
  tossCounterPill: document.getElementById('toss-counter-pill'),
  clippingsBoard: document.getElementById('clippings-board'),
  tidyDeskBtn: document.getElementById('tidy-desk-btn'),
  // Act 5
  airmailEnvelope: document.getElementById('airmail-envelope'),
  envelopeFlapBtn: document.getElementById('envelope-flap-btn'),
  resumeSlideCard: document.getElementById('resume-slide-card'),
  copyEmailBtn: document.getElementById('copy-email-btn'),
  copyEmailLabel: document.getElementById('copy-email-label'),
  envPostmark: document.getElementById('env-postmark'),
  // Hub badges
  hubNewsTearVisual: document.getElementById('hub-news-tear-visual'),
  hubNewsMeta: document.getElementById('hub-news-meta'),
  hubStampBadge: document.getElementById('hub-stamp-badge'),
  hubNoteMeta: document.getElementById('hub-note-meta'),
  hubBinBalls: document.getElementById('hub-bin-balls'),
  hubScrapMeta: document.getElementById('hub-scrap-meta'),
  hubMailPostmark: document.getElementById('hub-mail-postmark'),
  hubMailMeta: document.getElementById('hub-mail-meta'),
};

let kioskController = null;
let clippingsController = null;
let passportTether = null;
let scrapTossController = null;
let lastFocusedBeforeHub = null;

const announce = (msg) => {
  if (!el.live) return;
  el.live.textContent = '';
  requestAnimationFrame(() => {
    el.live.textContent = msg;
  });
};

// Expose tiny read-only state hook for QA assertions without altering runtime behavior
window.__PAPER_DESK_STATE__ = () => ({
  activeAct: state.activeAct,
  hubOpen: state.hubOpen,
  tornProjects: { ...state.tornProjects },
  stampedIds: Array.from(state.stampedIds),
  tossedCount: state.tossedCount,
  envelopeOpen: state.envelopeOpen,
  emailCopied: state.emailCopied,
  kioskFallback: state.kioskFallback,
  kiosk: kioskController?.getDebugState?.() ?? null,
});
window.__PAPER_DESK_SAMPLE_KIOSK__ = (elapsedSec, freeze = false) => {
  kioskController?.samplePrintProgress?.(elapsedSec, freeze);
};
window.__PAPER_DESK_RESET_KIOSK__ = () => {
  kioskController?.resetToIdle?.();
};

/* ============================================================
   ACT NAVIGATION & HUB SYNC
   ============================================================ */
function syncHubMemory() {
  const tornCount = Object.values(state.tornProjects).filter(Boolean).length;
  el.hubNewsMeta.textContent = `Projects & Intro · ${tornCount}/3 torn`;
  el.hubNewsTearVisual.classList.toggle('is-torn', tornCount > 0);

  const stampCount = state.stampedIds.size;
  el.hubStampBadge.textContent = `${stampCount}/5`;
  el.hubNoteMeta.textContent = `Who I Am & Stamps · ${stampCount}/5`;

  el.hubScrapMeta.textContent = `Builds & Experiments · ${state.tossedCount} tossed`;
  renderBasketBalls(el.hubBinBalls, state.tossedCount, { cx: 30, spread: 8, baseY: 46, r: 4.5 });

  el.hubMailPostmark.hidden = !state.emailCopied;
  el.hubMailMeta.textContent = state.emailCopied
    ? 'Contact & Résumé · COPIED ✓'
    : 'Contact & Résumé';
}

function showAct(actId, { foldNotebook = false, scrollTop = true } = {}) {
  if (!el.acts[actId]) return;
  state.activeAct = actId;
  document.body.dataset.activeAct = actId;

  Object.entries(el.acts).forEach(([id, section]) => {
    section.hidden = id !== actId;
    section.classList.toggle('is-active', id === actId);
  });

  // Mini nav stays hidden on Act 1 to preserve pure kiosk silhouette
  el.miniNav.hidden = actId === 'kiosk';
  el.miniNav.querySelectorAll('[data-go-act]').forEach((btn) => {
    if (btn.dataset.goAct === actId) btn.setAttribute('aria-current', 'step');
    else btn.removeAttribute('aria-current');
  });

  if (actId === 'kiosk') {
    setKioskScreenIdle();
    if (kioskController) {
      kioskController.resetToIdle();
    }
  } else if (kioskController) {
    // Pause Three.js rAF completely while browsing Acts 2–5 (0 FPS overhead)
    kioskController.pause();
  }

  if (actId === 'notebook' && foldNotebook && !isReducedMotion()) {
    const spread = el.acts.notebook.querySelector('.notebook-spread');
    spread.classList.remove('is-folding-open');
    void spread.offsetWidth;
    spread.classList.add('is-folding-open');
  }

  if (actId === 'scrapbook' && clippingsController) {
    requestAnimationFrame(() => clippingsController.relayout(false));
  }

  if (scrollTop) window.scrollTo({ top: 0, behavior: 'auto' });
  announce(`Opened station: ${actId}`);
}

function openHub(reason = 'manual') {
  if (state.hubOpen) return;
  lastFocusedBeforeHub = document.activeElement;
  syncHubMemory();

  const reveal = () => {
    state.hubOpen = true;
    el.hub.hidden = false;
    el.pullRibbon.setAttribute('aria-expanded', 'true');
    el.pullRibbon.hidden = true;
    if (kioskController) kioskController.pause();
    el.hubCloseBtn.focus();
    announce('Overhead Desk Hub opened');
  };

  if (!isReducedMotion() && reason !== 'instant') {
    el.stage.classList.remove('is-pull-shudder');
    void el.stage.offsetWidth;
    el.stage.classList.add('is-pull-shudder');
    setTimeout(reveal, 130);
  } else {
    reveal();
  }
}

function closeHub(targetAct = null) {
  if (!state.hubOpen) return;
  state.hubOpen = false;
  el.hub.hidden = true;
  el.pullRibbon.hidden = false;
  el.pullRibbon.setAttribute('aria-expanded', 'false');

  if (targetAct) {
    showAct(targetAct, { foldNotebook: targetAct === 'notebook' });
  } else if (state.activeAct === 'kiosk' && kioskController) {
    kioskController.resume();
  }

  if (!targetAct && lastFocusedBeforeHub?.focus) {
    lastFocusedBeforeHub.focus();
  }
}

/* ============================================================
   ACT 1 — 3D PRINT-KIOSK + 2D FALLBACK
   ============================================================ */
function setKioskScreenIdle() {
  el.crtHeadline.textContent = PROFILE.shortName;
  el.crtSubline.textContent = PROFILE.roleLine;
  el.crtStatusText.textContent = 'READY';
  el.crtStatusDot.style.background = '#68E0B4';
  el.crtActions.hidden = false;
  el.kioskSkipAnimBtn.hidden = true;
  el.kioskHint.textContent = 'Click the screen or press the red button · Scroll to feed';
}

function setKioskScreenPrinting(stage) {
  el.crtActions.hidden = true;
  el.kioskSkipAnimBtn.hidden = false;
  el.crtStatusText.textContent = 'PRINTING';
  el.crtStatusDot.style.background = '#F4B956';
  el.crtHeadline.textContent =
    stage === 'extrude' ? 'FEEDING NEWSPRINT...' : 'PRINTING ISSUE 04...';
  el.crtSubline.textContent = 'The Daily Enuhri · Manila Interactive Edition';
  el.kioskHint.textContent =
    stage === 'aerial' ? 'Aligning broadsheet on cutting mat...' : 'Printing Issue 04...';
}

function activateKioskFallback(reason = 'webgl-unavailable') {
  state.kioskFallback = true;
  if (kioskController) {
    kioskController.dispose();
    kioskController = null;
  }
  el.kioskCanvas.hidden = true;
  el.kioskOverlay.hidden = true;
  el.kioskFallback.hidden = false;
  el.kioskHint.textContent =
    reason === 'reduced-motion'
      ? 'Reduced-motion elevation · Tap to print'
      : '2D kiosk elevation · Tap to print';
}

function triggerKioskPrint() {
  if (state.activeAct !== 'kiosk' || state.hubOpen) return;
  if (state.kioskFallback || !kioskController) {
    announce('Opening The Daily Enuhri');
    showAct('newspaper');
    return;
  }
  const started = kioskController.triggerPrint();
  if (started) {
    setKioskScreenPrinting('ignition');
    announce('Printing Issue 04 — The Daily Enuhri');
  }
}

async function initKiosk() {
  if (isReducedMotion()) {
    activateKioskFallback('reduced-motion');
    return;
  }
  try {
    kioskController = await createKioskScene({
      canvas: el.kioskCanvas,
      overlayEl: el.kioskOverlay,
      onHardwarePrint: () => triggerKioskPrint(),
      onStageChange: (stage) => setKioskScreenPrinting(stage),
      onSequenceComplete: () => {
        el.kioskSkipAnimBtn.hidden = true;
        showAct('newspaper');
      },
      onFallbackRequired: (reason) => activateKioskFallback(reason),
    });
  } catch (err) {
    console.warn('Paper Desk: WebGL kiosk fallback active:', err);
    activateKioskFallback('webgl-error');
  }
}

/* ============================================================
   ACT 2 — THE DAILY ENUHRI BROADSHEET
   ============================================================ */
function buildBroadsheet() {
  const frag = document.createDocumentFragment();
  FLAGSHIPS.forEach((p) => {
    const article = document.createElement('article');
    article.className = 'news-article';
    article.dataset.projectId = p.id;

    const liveLinkHtml = p.liveUrl
      ? `<a class="news-link-btn is-live" href="${p.liveUrl}" target="_blank" rel="noopener noreferrer">${p.liveLabel}</a>`
      : '';

    article.innerHTML = `
      <div class="article-grid">
        <div>
          <span class="article-kicker">${p.index} · ${p.kicker}</span>
          <h3 class="article-title">${p.title}</h3>
          <p class="article-sub">${p.subtitle}</p>
          <dl class="article-dl">
            <div><dt>Role</dt><dd>${p.role}</dd></div>
            <div><dt>Built</dt><dd>${p.contribution}</dd></div>
            <div><dt>Evidence</dt><dd>${p.evidence}</dd></div>
            <div><dt>Stack</dt><dd>${p.stack}</dd></div>
          </dl>
          <div class="article-links">
            <a class="news-link-btn" href="${p.repoUrl}" target="_blank" rel="noopener noreferrer">View repository</a>
            ${liveLinkHtml}
          </div>
        </div>
        <figure class="taped-photo">
          <img src="${p.image}" alt="${p.imageAlt}" width="640" height="400" loading="eager" decoding="async">
          <figcaption>${p.title} · verified capture · ${p.limit}</figcaption>
        </figure>
      </div>
      <div class="tear-strip" data-tear-id="${p.id}">
        <button type="button" class="tear-trigger" data-tear-trigger aria-expanded="false">
          <span class="tear-progress" data-tear-progress aria-hidden="true"></span>
          <svg class="btn-svg-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/>
            <line x1="20" y1="4" x2="8.12" y2="15.88"/><line x1="14.47" y1="14.48" x2="20" y2="20"/>
          </svg>
          <span>Drag or click to tear for How It Was Built</span>
        </button>
        <div class="tear-slip" data-tear-slip aria-hidden="true"></div>
        <div class="tear-notes" data-tear-notes hidden>
          ${p.tearNotes
            .map(
              (n) => `<div class="tear-note-col"><strong>${n.label}</strong><p>${n.text}</p></div>`
            )
            .join('')}
        </div>
      </div>
    `;

    frag.appendChild(article);

    setupTearStrip(article.querySelector('.tear-strip'), {
      id: p.id,
      onTear: (id) => {
        state.tornProjects[id] = true;
        syncHubMemory();
        announce(`Tore open engineering breakdown for ${p.title}`);
      },
    });
  });

  el.broadsheetArticles.appendChild(frag);
}

/* ============================================================
   ACT 3 — FIELD NOTEBOOK, PASSPORT & STAMPS
   ============================================================ */
function buildPassportAndToolkit() {
  // Elastic tether drag for Developer Passport
  passportTether = setupElasticTether(el.passportCard, {
    onPeekChange: (peeking) => {
      el.passportPeekBtn.setAttribute('aria-pressed', String(peeking));
    },
  });

  el.passportPeekBtn.addEventListener('click', () => {
    const next = el.passportPeekBtn.getAttribute('aria-pressed') !== 'true';
    passportTether.togglePeek(next);
  });

  // 5 Clickable Rubber Ink Stamps
  PASSPORT_STAMPS.forEach((st) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `rubber-stamp-btn ink-${st.ink}`;
    btn.dataset.stampId = st.id;
    btn.innerHTML = `<span>${st.short}</span><small>${st.sub}</small>`;
    btn.addEventListener('click', () => {
      state.selectedStampId = st.id;
      const isNew = !state.stampedIds.has(st.id);
      state.stampedIds.add(st.id);
      btn.classList.add('is-stamped');
      if (isNew) {
        const seal = document.createElement('span');
        seal.className = `ink-seal ink-${st.ink}`;
        seal.textContent = `${st.short} · ${st.sub}`;
        el.passportImpressions.appendChild(seal);
      }
      el.stampCounter.textContent = `${state.stampedIds.size} / ${PASSPORT_STAMPS.length} stamped`;
      el.stampDetail.innerHTML = `<strong>${st.title} (${st.date})</strong><p>${st.detail}</p>`;
      syncHubMemory();
      announce(`Stamped ${st.short} onto passport`);
    });
    el.stampButtons.appendChild(btn);
  });

  // 4 Masking-Tape Toolkit Tabs
  const renderToolkitPanel = (tabId) => {
    const tab = TOOLKIT_TABS.find((t) => t.id === tabId) || TOOLKIT_TABS[0];
    state.activeToolkitTab = tab.id;
    el.toolkitTabs.querySelectorAll('.tape-tab-btn').forEach((b) => {
      b.setAttribute('aria-selected', String(b.dataset.tabId === tab.id));
    });
    el.toolkitPanel.innerHTML = `
      <h3>${tab.heading}</h3>
      <p>${tab.summary}</p>
      <div class="toolkit-list">
        ${tab.items
          .map(
            (it) => `
          <div class="toolkit-row">
            <strong>${it.name}</strong>
            <p>${it.note}</p>
            <span>${it.refs}</span>
          </div>`
          )
          .join('')}
      </div>
    `;
  };

  TOOLKIT_TABS.forEach((tab) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tape-tab-btn';
    btn.role = 'tab';
    btn.dataset.tabId = tab.id;
    btn.textContent = tab.label;
    btn.addEventListener('click', () => renderToolkitPanel(tab.id));
    el.toolkitTabs.appendChild(btn);
  });
  renderToolkitPanel('ui');
}

/* ============================================================
   ACT 4 — CRUMPLED SCRAPBOOK, WIRE BASKET & CLIPPINGS
   ============================================================ */
function renderBasketBalls(svgGroup, count, { cx, spread, baseY, r }) {
  if (!svgGroup) return;
  svgGroup.innerHTML = '';
  const shown = Math.min(count, 10);
    if (count === 1) {
      const cxVal = cx;
      const g = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      g.setAttribute('cx', String(cxVal));
      g.setAttribute('cy', String(baseY));
      g.setAttribute('r', String(r));
      g.setAttribute('fill', '#F2EAD8');
      g.setAttribute('stroke', '#181A1F');
      g.setAttribute('stroke-width', '1.2');
      svgGroup.appendChild(g);
      return;
    }
  for (let i = 0; i < shown; i++) {
    const row = Math.floor(i / 3);
    const col = i % 3;
    const x = cx + (col - 1) * spread + (row % 2 === 0 ? -3 : 4);
    const y = baseY - row * (r * 1.45) - ((i * 7) % 5);
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    g.setAttribute('cx', String(x));
    g.setAttribute('cy', String(y));
    g.setAttribute('r', String(r));
    g.setAttribute('fill', i % 2 === 0 ? '#F2EAD8' : '#E4D0AE');
    g.setAttribute('stroke', '#181A1F');
    g.setAttribute('stroke-width', '1.2');
    svgGroup.appendChild(g);
  }
}

function buildScrapbook() {
  const renderDraft = () => {
    const draft = SCRAPBOOK_DRAFTS[state.draftIndex % SCRAPBOOK_DRAFTS.length];
    el.draftIndexLabel.textContent = `${(state.draftIndex % SCRAPBOOK_DRAFTS.length) + 1} / ${SCRAPBOOK_DRAFTS.length}`;

    if (!state.draftUnfolded) {
      el.crumpledSheet.classList.remove('is-unfolded');
      el.unfoldBtn.hidden = false;
      el.draftCardInner.hidden = true;
      return;
    }

    el.crumpledSheet.classList.add('is-unfolded');
    el.unfoldBtn.hidden = true;
    el.draftCardInner.hidden = false;
    el.draftCardInner.innerHTML = `
      <span class="draft-card-tag">${draft.tag}</span>
      <h3>${draft.title}</h3>
      ${
        draft.image
          ? `<img class="draft-card-img" src="${draft.image}" alt="${draft.imageAlt}" loading="lazy">`
          : ''
      }
      <p>${draft.summary}</p>
      <p class="draft-card-note">${draft.note}</p>
      <div class="draft-actions">
        ${
          draft.repoUrl
            ? `<a class="desk-btn-secondary" href="${draft.repoUrl}" target="_blank" rel="noopener noreferrer">View repo</a>`
            : `<button type="button" class="desk-btn-secondary" data-jump-contact>Ask via Airmail</button>`
        }
        <button type="button" class="desk-btn-primary" id="crumple-toss-btn">Crumple &amp; Toss</button>
      </div>
    `;

    el.draftCardInner.querySelector('#crumple-toss-btn')?.addEventListener('click', () => {
      scrapTossController?.launchToss();
    });
    el.draftCardInner.querySelector('[data-jump-contact]')?.addEventListener('click', () => {
      showAct('contact');
    });
  };

  scrapTossController = setupScrapToss({
    sheetEl: el.crumpledSheet,
    basketEl: el.wireBasket,
    onTossComplete: () => {
      state.tossedCount += 1;
      state.draftIndex = (state.draftIndex + 1) % SCRAPBOOK_DRAFTS.length;
      state.draftUnfolded = false;
      el.basketCaption.textContent = `${state.tossedCount} tossed`;
      el.tossCounterPill.textContent = `Tossed: ${state.tossedCount}`;
      renderBasketBalls(el.basketBallsLayer, state.tossedCount, { cx: 66, spread: 22, baseY: 112, r: 10 });
      renderDraft();
      syncHubMemory();
      announce(`Draft tossed into wire basket. Total tossed: ${state.tossedCount}.`);
    },
  });

  el.unfoldBtn.addEventListener('click', () => {
    state.draftUnfolded = true;
    renderDraft();
    announce(`Unfolded draft: ${SCRAPBOOK_DRAFTS[state.draftIndex].title}`);
  });

  renderDraft();

  // Build Draggable Experiment Clippings
  EXPERIMENT_CLIPPINGS.forEach((item) => {
    const card = document.createElement('article');
    card.className = 'clipping-card';
    card.dataset.clippingId = item.id;
    const mediaHtml = item.isCrtBadge
      ? `<div class="clipping-crt-art"><span>CRT WORKSTATION</span><span>3D / 2D SHELL</span></div>`
      : `<img src="${item.image}" alt="${item.imageAlt}" width="320" height="180" loading="eager" decoding="async">`;

    card.innerHTML = `
      <span class="clipping-tape" aria-hidden="true"></span>
      <div class="clipping-img-wrap">${mediaHtml}</div>
      <span class="clipping-tag">${item.tag}</span>
      <h3>${item.title}</h3>
      <p>${item.summary}</p>
      <a class="clipping-link" href="${item.href}">${item.cta}</a>
    `;
    el.clippingsBoard.appendChild(card);
  });

  clippingsController = setupDraggableClippings(
    el.clippingsBoard,
    EXPERIMENT_CLIPPINGS,
    el.tidyDeskBtn
  );
}

/* ============================================================
   ACT 5 — AIRMAIL ENVELOPE, RÉSUMÉ & POSTMARK
   ============================================================ */
function buildAirmail() {
  const toggleEnvelope = () => {
    state.envelopeOpen = !state.envelopeOpen;
    el.airmailEnvelope.classList.toggle('is-open', state.envelopeOpen);
    el.envelopeFlapBtn.setAttribute('aria-expanded', String(state.envelopeOpen));
    el.resumeSlideCard.setAttribute('aria-hidden', String(!state.envelopeOpen));
    el.envelopeFlapBtn.querySelector('.flap-seal').textContent = state.envelopeOpen
      ? 'TUCK RÉSUMÉ'
      : 'OPEN RÉSUMÉ';
    announce(state.envelopeOpen ? 'Airmail flap opened, résumé card visible' : 'Résumé card tucked');
  };

  el.envelopeFlapBtn.addEventListener('click', toggleEnvelope);

  el.copyEmailBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(PROFILE.email);
    } catch {
      // Clipboard API fallback when headless or non-secure
      const tmp = document.createElement('textarea');
      tmp.value = PROFILE.email;
      tmp.setAttribute('readonly', '');
      tmp.style.position = 'fixed';
      tmp.style.opacity = '0';
      document.body.appendChild(tmp);
      tmp.select();
      try {
        document.execCommand('copy');
      } catch {
        // Swallow copy denial silently; visual feedback still confirms address shown
      }
      document.body.removeChild(tmp);
    }
    state.emailCopied = true;
    el.copyEmailLabel.textContent = 'Copied ✓';
    el.envPostmark.hidden = false;
    el.envPostmark.setAttribute('aria-hidden', 'false');
    syncHubMemory();
    announce(`Copied ${PROFILE.email} to clipboard`);
  });
}

/* ============================================================
   GLOBAL EVENTS, KEYBOARD & PULL-RIBBON
   ============================================================ */
function bindGlobalControls() {
  // Act 1 screen buttons + fallback buttons
  el.kioskPrintBtn.addEventListener('click', triggerKioskPrint);
  el.kioskPrintBtn.addEventListener('pointerenter', () => kioskController?.setHoverPrint(true));
  el.kioskPrintBtn.addEventListener('pointerleave', () => kioskController?.setHoverPrint(false));
  el.kioskSkipHubBtn.addEventListener('click', () => openHub('skip-btn'));
  el.kioskSkipAnimBtn.addEventListener('click', () => kioskController?.skipSequence());

  document.querySelectorAll('[data-fb-print]').forEach((btn) =>
    btn.addEventListener('click', triggerKioskPrint)
  );
  document.querySelectorAll('[data-fb-skip-hub]').forEach((btn) =>
    btn.addEventListener('click', () => openHub('skip-btn'))
  );

  // Subtle wheel scroll down on Act 1 feeds paper immediately
  el.acts.kiosk.addEventListener(
    'wheel',
    (e) => {
      if (state.activeAct === 'kiosk' && !state.hubOpen && e.deltaY > 40) {
        triggerKioskPrint();
      }
    },
    { passive: true }
  );

  // Mini nav jumps
  el.miniNav.querySelectorAll('[data-go-act]').forEach((btn) => {
    btn.addEventListener('click', () => showAct(btn.dataset.goAct));
  });
  document.querySelectorAll('[data-go-act]').forEach((btn) => {
    if (!el.miniNav.contains(btn)) {
      btn.addEventListener('click', () => showAct(btn.dataset.goAct));
    }
  });
  document.querySelectorAll('[data-open-hub]').forEach((btn) =>
    btn.addEventListener('click', () => openHub('button'))
  );

  // Peeking hand-off buttons (Acts 2 -> 3 -> 4 -> 5)
  document.querySelectorAll('[data-handoff]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.handoff;
      showAct(target, { foldNotebook: target === 'notebook' });
    });
  });

  // Hub controls
  el.hubCloseBtn.addEventListener('click', () => closeHub());
  el.hub.querySelectorAll('[data-hub-go]').forEach((btn) => {
    btn.addEventListener('click', () => closeHub(btn.dataset.hubGo));
  });

  // Top Pull-Ribbon + empty cutting-mat horizontal shake
  setupPullRibbon({
    ribbonEl: el.pullRibbon,
    isHubOpen: () => state.hubOpen,
    onPullTrigger: (source) => openHub(source),
  });

  // Keyboard shortcuts: Escape/M toggles Desk Hub; Enter/Space on idle kiosk triggers print
  document.addEventListener('keydown', (e) => {
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    if (e.key === 'Escape' || e.key.toLowerCase() === 'm') {
      e.preventDefault();
      if (state.hubOpen) closeHub();
      else openHub('keyboard');
      return;
    }

    if (
      state.activeAct === 'kiosk' &&
      !state.hubOpen &&
      (e.key === 'Enter' || e.key === ' ') &&
      document.activeElement === document.body
    ) {
      e.preventDefault();
      triggerKioskPrint();
    }
  });
}

// Boot
buildBroadsheet();
buildPassportAndToolkit();
buildScrapbook();
buildAirmail();
bindGlobalControls();
syncHubMemory();
initKiosk();
