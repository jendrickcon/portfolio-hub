// Paper Desk Prototype — Iteration 3 Main Controller
// Seamless Act 1->2 Crossfade + Large 3D Book Flip + Aged Passport & 3 Real Spreads + Colliding Wads + Big Quarter-Fold Résumé

import {
  PROFILE,
  FLAGSHIPS,
  PASSPORT_STAMPS,
  NOTEBOOK_BOOKMARKS,
  NOTEBOOK_PAGES,
  SCRAPBOOK_DRAFTS,
  EXPERIMENT_CLIPPINGS,
} from './desk-data.js';
import {
  setupScratchOff,
  setupCrumpledWadsArena,
  setupDraggableClippings,
  setupPullRibbon,
} from './paper-physics.js';
import { createKioskScene } from './kiosk-scene.js';

const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
const isReducedMotion = () => reducedMotionQuery.matches;

function formatTodaySealDate() {
  const now = new Date();
  const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  return `${months[now.getMonth()]} ${now.getDate()}, ${now.getFullYear()}`;
}

const state = {
  activeAct: 'kiosk',
  hubOpen: false,
  scratchedProjects: { kuro: false, 'udm-radar': false, studyquest: false },
  verifiedStamps: new Set(),
  selectedStampId: null,
  notebookSpread: 1,
  unfoldedWads: new Set(),
  openWadId: null,
  envelopeOpen: false,
  resumeExtracted: false,
  emailCopied: false,
  kioskFallback: false,
  cam: { x: 0, y: 0 },
};

const el = {
  stage: document.getElementById('main-desk'),
  live: document.getElementById('desk-live'),
  pullRibbon: document.getElementById('desk-pull-ribbon'),
  miniNav: document.getElementById('act-mini-nav'),
  bookFlipStage: document.getElementById('book-flip-stage'),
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
  angledBookTrigger: document.getElementById('angled-book-trigger'),
  // Act 3
  notebookBookmarks: document.getElementById('notebook-bookmarks'),
  notebookSpread: document.getElementById('notebook-spread'),
  nbPages: [
    document.getElementById('nb-page-1'),
    document.getElementById('nb-page-2'),
    document.getElementById('nb-page-3'),
    document.getElementById('nb-page-4'),
    document.getElementById('nb-page-5'),
    document.getElementById('nb-page-6'),
  ],
  nbPage3Content: document.getElementById('nb-page-3-content'),
  nbPage4Content: document.getElementById('nb-page-4-content'),
  nbPage5Content: document.getElementById('nb-page-5-content'),
  nbPage6Content: document.getElementById('nb-page-6-content'),
  passportStampField: document.getElementById('passport-stamp-field'),
  diaryList: document.getElementById('diary-entries-list'),
  diaryVerifiedCount: document.getElementById('diary-verified-count'),
  // Act 4
  wadsArena: document.getElementById('wads-arena'),
  wadUnfoldOverlay: document.getElementById('wad-unfold-overlay'),
  wadSheetContent: document.getElementById('wad-sheet-content'),
  wadsCounterPill: document.getElementById('wads-counter-pill'),
  resetWadsBtn: document.getElementById('reset-wads-btn'),
  clippingsBoard: document.getElementById('clippings-board'),
  tidyDeskBtn: document.getElementById('tidy-desk-btn'),
  // Act 5
  act5Viewport: document.getElementById('act5-camera-viewport'),
  act5World: document.getElementById('act5-world'),
  airmailEnvelope: document.getElementById('airmail-envelope'),
  openEnvelopeBtn: document.getElementById('open-envelope-btn'),
  envClosedFront: document.getElementById('envelope-closed-front'),
  envOpenLetter: document.getElementById('envelope-open-letter'),
  foldedResumePeek: document.getElementById('folded-resume-peek'),
  unfoldedResumeSheet: document.getElementById('unfolded-resume-sheet'),
  copyEmailBtn: document.getElementById('copy-email-btn'),
  copyEmailLabel: document.getElementById('copy-email-label'),
  envPostmark: document.getElementById('env-postmark'),
  camFocusLetter: document.getElementById('cam-focus-letter'),
  camFocusResume: document.getElementById('cam-focus-resume'),
  camResetView: document.getElementById('cam-reset-view'),
  // Hub
  hubNewsFoilVisual: document.getElementById('hub-news-foil-visual'),
  hubNewsMeta: document.getElementById('hub-news-meta'),
  hubStampBadge: document.getElementById('hub-stamp-badge'),
  hubNoteMeta: document.getElementById('hub-note-meta'),
  hubWadsVisual: document.getElementById('hub-wads-visual'),
  hubScrapMeta: document.getElementById('hub-scrap-meta'),
  hubMailPostmark: document.getElementById('hub-mail-postmark'),
  hubMailMeta: document.getElementById('hub-mail-meta'),
};

let kioskController = null;
let scratchControllers = [];
let wadsController = null;
let clippingsController = null;
let lastFocusedBeforeHub = null;
let kioskCrossfadeTimer = null;
let bookFlipTimer = null;
let bookHideTimer = null;
let nbTurnTimer = null;

const announce = (msg) => {
  if (!el.live) return;
  el.live.textContent = '';
  requestAnimationFrame(() => { el.live.textContent = msg; });
};

window.__PAPER_DESK_STATE__ = () => ({
  activeAct: state.activeAct,
  hubOpen: state.hubOpen,
  scratchedProjects: { ...state.scratchedProjects },
  verifiedStamps: Array.from(state.verifiedStamps),
  notebookSpread: state.notebookSpread,
  unfoldedWads: Array.from(state.unfoldedWads),
  openWadId: state.openWadId,
  envelopeOpen: state.envelopeOpen,
  resumeExtracted: state.resumeExtracted,
  emailCopied: state.emailCopied,
  kioskFallback: state.kioskFallback,
  cam: { ...state.cam },
  wadPositions: wadsController?.getPositions?.() ?? null,
  kiosk: kioskController?.getDebugState?.() ?? null,
});
window.__PAPER_DESK_SAMPLE_KIOSK__ = (elapsedSec, freeze = false) => {
  kioskController?.samplePrintProgress?.(elapsedSec, freeze);
};
window.__PAPER_DESK_RESET_KIOSK__ = () => {
  kioskController?.resetToIdle?.();
};

/* ============================================================
   HUB SYNC & NAVIGATION
   ============================================================ */
function syncHubMemory() {
  const scratchCount = Object.values(state.scratchedProjects).filter(Boolean).length;
  el.hubNewsMeta.textContent = `Projects & Intro · ${scratchCount}/3 scratched`;
  el.hubNewsFoilVisual.classList.toggle('is-scratched', scratchCount > 0);

  const stampCount = state.verifiedStamps.size;
  el.hubStampBadge.textContent = `${stampCount}/5`;
  el.hubNoteMeta.textContent = `Passport & Diary · ${stampCount}/5 verified`;

  const wadCount = state.unfoldedWads.size;
  el.hubScrapMeta.textContent = `4 Wads & Experiments · ${wadCount}/4 unfolded`;
  el.hubWadsVisual.querySelectorAll('[data-mini-wad]').forEach((g) => {
    g.classList.toggle('is-opened', state.unfoldedWads.has(g.dataset.miniWad));
  });

  el.hubMailPostmark.hidden = !state.emailCopied;
  el.hubMailMeta.textContent = state.emailCopied
    ? 'Contact & Résumé · COPIED ✓'
    : 'Contact & Résumé';
}

function clearTransitionTimers() {
  if (kioskCrossfadeTimer) { clearTimeout(kioskCrossfadeTimer); kioskCrossfadeTimer = null; }
  if (bookFlipTimer) { clearTimeout(bookFlipTimer); bookFlipTimer = null; }
  if (bookHideTimer) { clearTimeout(bookHideTimer); bookHideTimer = null; }
  el.acts.kiosk.classList.remove('is-crossfading-under');
  el.acts.newspaper.classList.remove('is-crossfading-in', 'is-crossfade-visible');
}

function showAct(actId, { playBookFlip = false, scrollTop = true } = {}) {
  if (!el.acts[actId]) return;
  clearTransitionTimers();

  const commit = () => {
    state.activeAct = actId;
    document.body.dataset.activeAct = actId;

    Object.entries(el.acts).forEach(([id, section]) => {
      section.hidden = id !== actId;
      section.classList.toggle('is-active', id === actId);
    });

    el.miniNav.hidden = actId === 'kiosk';
    el.miniNav.querySelectorAll('[data-go-act]').forEach((btn) => {
      if (btn.dataset.goAct === actId) btn.setAttribute('aria-current', 'step');
      else btn.removeAttribute('aria-current');
    });

    if (actId === 'kiosk') {
      setKioskScreenIdle();
      kioskController?.resetToIdle();
    } else {
      kioskController?.pause();
    }

    if (actId === 'newspaper') {
      requestAnimationFrame(() => scratchControllers.forEach((c) => c.repaintIfPristine()));
    }
    if (actId === 'scrapbook') {
      requestAnimationFrame(() => {
        wadsController?.relayout();
        clippingsController?.relayout(false);
      });
    }
    if (actId === 'contact') {
      applyAct5Camera(state.cam.x, state.cam.y, false);
    }

    if (scrollTop) window.scrollTo({ top: 0, behavior: 'auto' });
    announce(`Opened station: ${actId}`);
  };

  if (actId === 'notebook' && playBookFlip && !isReducedMotion()) {
    el.bookFlipStage.hidden = false;
    el.bookFlipStage.setAttribute('aria-hidden', 'false');
    bookFlipTimer = setTimeout(() => {
      bookFlipTimer = null;
      commit();
      bookHideTimer = setTimeout(() => {
        bookHideTimer = null;
        el.bookFlipStage.hidden = true;
        el.bookFlipStage.setAttribute('aria-hidden', 'true');
      }, 190);
    }, 640);
    return;
  }

  commit();
}

function crossfadeKioskToNewspaper() {
  clearTransitionTimers();
  if (isReducedMotion()) {
    showAct('newspaper');
    return;
  }

  state.activeAct = 'newspaper';
  document.body.dataset.activeAct = 'newspaper';
  window.scrollTo({ top: 0, behavior: 'auto' });

  el.acts.kiosk.hidden = false;
  el.acts.kiosk.classList.add('is-crossfading-under');

  el.acts.newspaper.hidden = false;
  el.acts.newspaper.classList.add('is-active', 'is-crossfading-in');

  Object.entries(el.acts).forEach(([id, section]) => {
    if (id !== 'kiosk' && id !== 'newspaper') {
      section.hidden = true;
      section.classList.remove('is-active');
    }
  });

  el.miniNav.hidden = false;
  el.miniNav.querySelectorAll('[data-go-act]').forEach((btn) => {
    if (btn.dataset.goAct === 'newspaper') btn.setAttribute('aria-current', 'step');
    else btn.removeAttribute('aria-current');
  });

  requestAnimationFrame(() => scratchControllers.forEach((c) => c.repaintIfPristine()));
  void el.acts.newspaper.offsetWidth;
  requestAnimationFrame(() => {
    el.acts.newspaper.classList.add('is-crossfade-visible');
  });

  kioskCrossfadeTimer = setTimeout(() => {
    kioskCrossfadeTimer = null;
    el.acts.kiosk.hidden = true;
    el.acts.kiosk.classList.remove('is-active', 'is-crossfading-under');
    el.acts.newspaper.classList.remove('is-crossfading-in', 'is-crossfade-visible');
    kioskController?.pause();
    announce('Opened station: newspaper');
  }, 200);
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
    kioskController?.pause();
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
    showAct(targetAct, { playBookFlip: false });
  } else if (state.activeAct === 'kiosk') {
    kioskController?.resume();
  }

  if (!targetAct && lastFocusedBeforeHub?.focus) lastFocusedBeforeHub.focus();
}

/* ============================================================
   ACT 1 — STRAIGHT-ON 3D PRINT-KIOSK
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
      getTargetBroadsheetRect: () => {
        const w = Math.min(980, Math.max(280, window.innerWidth - 32));
        return { width: w, topY: 68 };
      },
      onHardwarePrint: () => triggerKioskPrint(),
      onStageChange: (stage) => setKioskScreenPrinting(stage),
      onSequenceComplete: () => {
        el.kioskSkipAnimBtn.hidden = true;
        crossfadeKioskToNewspaper();
      },
      onFallbackRequired: (reason) => activateKioskFallback(reason),
    });
  } catch (err) {
    console.warn('Paper Desk: WebGL kiosk fallback active:', err);
    activateKioskFallback('webgl-error');
  }
}

/* ============================================================
   ACT 2 — BROADSHEET WITH FIXED-HEIGHT SCRATCH-OFF FOIL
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
          <img src="${p.image}" alt="${p.imageAlt}" width="640" height="400" loading="eager" decoding="async" draggable="false">
          <figcaption>${p.title} · verified capture · ${p.limit}</figcaption>
        </figure>
      </div>
      <div class="scratch-box" data-scratch-id="${p.id}">
        <div class="scratch-underlay">
          ${p.tearNotes.map((n) => `<div class="tear-note-col"><strong>${n.label}</strong><p>${n.text}</p></div>`).join('')}
        </div>
        <canvas class="scratch-foil-canvas" aria-label="Scratch off silver foil to reveal how ${p.title} was built"></canvas>
        <div class="scratch-controls">
          <span class="scratch-pct" data-scratch-pct>0%</span>
          <button type="button" class="scratch-quick-btn" data-scratch-quick>Quick reveal</button>
        </div>
      </div>
    `;
    frag.appendChild(article);

    const ctrl = setupScratchOff(article.querySelector('.scratch-box'), {
      id: p.id,
      onReveal: (id) => {
        state.scratchedProjects[id] = true;
        syncHubMemory();
        announce(`Revealed engineering notes for ${p.title}`);
      },
    });
    scratchControllers.push(ctrl);
  });

  el.broadsheetArticles.appendChild(frag);
}

/* ============================================================
   ACT 3 — FULL-PAGE PASSPORT, NAME-ONLY STAMPS, DIARY & 3D CURL
   ============================================================ */
function buildPassportStampSvg(st) {
  const color =
    st.ink === 'cobalt' ? '#1F4EA3' : st.ink === 'verified' ? '#1F6A4A' : '#B8322A';
  if (st.shape === 'circle') {
    return `
      <svg viewBox="0 0 112 112" fill="none" aria-hidden="true">
        <circle cx="56" cy="56" r="48" stroke="${color}" stroke-width="3.6" stroke-dasharray="14 3 40 3"/>
        <circle cx="56" cy="56" r="40" stroke="${color}" stroke-width="1.6"/>
        <path d="M18 56h76" stroke="${color}" stroke-width="1.2" opacity="0.45"/>
        <text x="56" y="59" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="11.5" font-weight="700" fill="${color}">${st.short}</text>
      </svg>`;
  }
  return `
    <svg viewBox="0 0 132 66" fill="none" aria-hidden="true">
      <rect x="4" y="4" width="124" height="58" rx="8" stroke="${color}" stroke-width="3.4"/>
      <rect x="10" y="10" width="112" height="46" rx="5" stroke="${color}" stroke-width="1.4" stroke-dasharray="10 3"/>
      <text x="66" y="38" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="12" font-weight="700" fill="${color}">${st.short}</text>
    </svg>`;
}

function renderNotebookPage(container, pageData, toneClass = '') {
  if (!container || !pageData) return;
  container.innerHTML = `
    <header class="nb-page-head">
      <h2>${pageData.heading}</h2>
      <span class="nb-serial">PAGE ${pageData.pageNo}</span>
    </header>
    <p class="nb-page-summary">${pageData.summary}</p>
    <div class="toolkit-list">
      ${pageData.items
        .map(
          (it) => `
        <div class="toolkit-row ${toneClass}">
          <strong>${it.name}</strong>
          <p>${it.note}</p>
          <span>${it.refs}</span>
        </div>`
        )
        .join('')}
    </div>
    ${pageData.footnote ? `<p class="nb-qa-footnote">${pageData.footnote}</p>` : ''}
  `;
}

function setNotebookSpread(target) {
  const spread = Math.max(1, Math.min(3, Number(target) || 1));
  if (spread === state.notebookSpread && el.notebookSpread.dataset.spread === String(spread)) return;
  state.notebookSpread = spread;
  el.notebookSpread.dataset.spread = String(spread);

  if (!isReducedMotion()) {
    el.notebookSpread.classList.add('is-turning');
    if (nbTurnTimer) clearTimeout(nbTurnTimer);
    nbTurnTimer = setTimeout(() => {
      el.notebookSpread.classList.remove('is-turning');
      nbTurnTimer = null;
    }, 680);
  }

  el.notebookBookmarks.querySelectorAll('.nb-bookmark-tab').forEach((tab) => {
    if (Number(tab.dataset.bookmark) === spread) tab.setAttribute('aria-current', 'page');
    else tab.removeAttribute('aria-current');
  });

  const visiblePages =
    spread === 1 ? new Set([1, 2]) : spread === 2 ? new Set([3, 4]) : new Set([5, 6]);
  el.nbPages.forEach((pg, idx) => {
    if (!pg) return;
    pg.setAttribute('aria-hidden', String(!visiblePages.has(idx + 1)));
  });

  const names = {
    1: 'Spread 1: Aged Developer Passport and Journey Diary',
    2: 'Spread 2: UI Systems and Front-End Engineering',
    3: 'Spread 3: QA Verification and Systems Integration',
  };
  announce(`Turned notebook to ${names[spread]}`);
}

function buildPassportAndDiary() {
  const todayLabel = formatTodaySealDate();

  // Render 3 protruding top-edge ribbon/paper-tab bookmarks
  NOTEBOOK_BOOKMARKS.forEach((bm) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'nb-bookmark-tab';
    btn.dataset.bookmark = String(bm.spread);
    btn.dataset.tone = bm.tone;
    btn.textContent = bm.label;
    if (bm.spread === 1) btn.setAttribute('aria-current', 'page');
    btn.addEventListener('click', () => setNotebookSpread(bm.spread));
    el.notebookBookmarks.appendChild(btn);
  });

  // Populate rich graph-paper Toolkit Pages 3, 4, 5, 6 (Zero toolkit tab buttons)
  renderNotebookPage(el.nbPage3Content, NOTEBOOK_PAGES.ui);
  renderNotebookPage(el.nbPage4Content, NOTEBOOK_PAGES.frontend);
  renderNotebookPage(el.nbPage5Content, NOTEBOOK_PAGES.qa, 'tone-qa');
  renderNotebookPage(el.nbPage6Content, NOTEBOOK_PAGES.systems, 'tone-sys');

  PASSPORT_STAMPS.forEach((st) => {
    // Left Passport: pre-existing weathered rubber stamp — NAME ONLY
    const stampBtn = document.createElement('button');
    stampBtn.type = 'button';
    stampBtn.className = `visa-stamp-btn shape-${st.shape}`;
    stampBtn.dataset.stampId = st.id;
    stampBtn.style.transform = `rotate(${st.tilt}deg)`;
    stampBtn.style.opacity = '0.84';
    stampBtn.setAttribute('aria-label', `${st.short} stamp — click to verify in Journey Diary`);
    stampBtn.innerHTML = buildPassportStampSvg(st);
    el.passportStampField.appendChild(stampBtn);

    // Right Diary: fixed-height entry + pre-allocated verification stamp slot
    const li = document.createElement('li');
    li.className = 'diary-entry';
    li.dataset.diaryId = st.id;
    li.innerHTML = `
      <div>
        <strong>${st.title}</strong>
        <p>${st.detail}</p>
      </div>
      <div class="diary-stamp-slot" data-slot-id="${st.id}">
        <span class="slot-placeholder">Click left seal</span>
      </div>`;
    el.diaryList.appendChild(li);

    const verifyStamp = () => {
      state.selectedStampId = st.id;
      const isNew = !state.verifiedStamps.has(st.id);
      state.verifiedStamps.add(st.id);

      if (state.notebookSpread !== 1) setNotebookSpread(1);

      el.passportStampField.querySelectorAll('.visa-stamp-btn').forEach((b) =>
        b.classList.toggle('is-active', b.dataset.stampId === st.id)
      );
      el.diaryList.querySelectorAll('.diary-entry').forEach((row) =>
        row.classList.toggle('is-selected', row.dataset.diaryId === st.id)
      );

      if (isNew) {
        const slot = el.diaryList.querySelector(`[data-slot-id="${st.id}"]`);
        const isPending = st.status === 'pending';
        slot.innerHTML = isPending
          ? `<div class="diary-seal is-pending">
              <span class="diary-seal-status">PENDING</span>
              <span class="diary-seal-sub">IN PROGRESS</span>
              <span class="diary-seal-date">${todayLabel}</span>
            </div>`
          : `<div class="diary-seal">
              <span class="diary-seal-status">PASSED</span>
              <svg class="diary-seal-sig" viewBox="0 0 90 16" fill="none" aria-hidden="true">
                <path d="M4 12 C12 2, 18 14, 24 8 C30 2, 34 14, 42 7 C52 1, 60 13, 86 6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
              </svg>
              <span class="diary-seal-date">${st.verifiedDate}</span>
            </div>`;
      }

      el.diaryVerifiedCount.textContent = `${state.verifiedStamps.size} / ${PASSPORT_STAMPS.length} verified`;
      syncHubMemory();
      announce(
        st.status === 'pending'
          ? `Stamped PENDING ${todayLabel} on ${st.title}`
          : `Stamped PASSED ${st.verifiedDate} on ${st.title}`
      );
    };

    stampBtn.addEventListener('click', verifyStamp);
  });

  // Bind all 4 bent 3D dog-ear page curls (drag >= 36px OR single click)
  const bindCurlGesture = (btn) => {
    const targetSpread = Number(btn.dataset.curlTarget);
    let down = false;
    let sx = 0;
    let sy = 0;
    let dragged = false;
    btn.addEventListener('pointerdown', (e) => {
      down = true;
      dragged = false;
      sx = e.clientX;
      sy = e.clientY;
      try { btn.setPointerCapture?.(e.pointerId); } catch {}
    });
    btn.addEventListener('pointermove', (e) => {
      if (!down) return;
      if (Math.hypot(e.clientX - sx, e.clientY - sy) >= 36) {
        dragged = true;
        down = false;
        setNotebookSpread(targetSpread);
      }
    });
    btn.addEventListener('pointerup', () => { down = false; });
    btn.addEventListener('pointercancel', () => { down = false; });
    btn.addEventListener('click', () => {
      if (!dragged) setNotebookSpread(targetSpread);
      dragged = false;
    });
  };

  document.querySelectorAll('[data-curl-target]').forEach(bindCurlGesture);
  document.querySelectorAll('[data-spread-go]').forEach((btn) =>
    btn.addEventListener('click', () => setNotebookSpread(Number(btn.dataset.spreadGo)))
  );
}

/* ============================================================
   ACT 4 — 4 COLLIDING CRUMPLED WADS (ZERO TRASH BIN!)
   ============================================================ */
function buildWadSvg(draft) {
  return `
    <svg viewBox="0 0 120 120" fill="none" aria-hidden="true">
      <polygon points="18,38 46,12 88,18 106,48 98,88 66,108 26,96 10,64" fill="#F2EAD8" stroke="#181A1F" stroke-width="2.2"/>
      <polygon points="46,12 62,56 18,38" fill="#FAF5E8"/>
      <polygon points="62,56 88,18 106,48" fill="#DFD2B6"/>
      <polygon points="62,56 106,48 98,88" fill="#C9BA9A"/>
      <polygon points="26,96 62,56 66,108" fill="#E6DAC0"/>
      <path d="M46 12 L62 56 L18 38 M62 56 L88 18 M62 56 L106 48 M62 56 L98 88 M62 56 L66 108 M62 56 L26 96 M62 56 L10 64" stroke="#7E725C" stroke-width="1.4"/>
      <circle class="wad-dot" cx="62" cy="56" r="4" fill="#B8322A"/>
      <rect x="24" y="66" width="72" height="17" rx="2" fill="rgba(244,238,225,0.88)" stroke="#7E725C" stroke-width="1"/>
      <text x="60" y="78" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="8.6" font-weight="700" fill="#181A1F">${draft.wadLabel}</text>
    </svg>`;
}

function buildScrapbook() {
  SCRAPBOOK_DRAFTS.forEach((draft) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'paper-wad';
    btn.dataset.wadId = draft.id;
    btn.setAttribute('aria-label', `${draft.title} crumpled draft — drag to bump or click to unfold`);
    btn.innerHTML = buildWadSvg(draft);
    el.wadsArena.insertBefore(btn, el.wadUnfoldOverlay);
  });

  const openWad = (id) => {
    const draft = SCRAPBOOK_DRAFTS.find((d) => d.id === id);
    if (!draft) return;
    state.openWadId = id;
    state.unfoldedWads.add(id);
    el.wadsArena.querySelector(`[data-wad-id="${id}"]`)?.classList.add('is-unfolded-once');
    el.wadsCounterPill.textContent = `Unfolded: ${state.unfoldedWads.size} / ${SCRAPBOOK_DRAFTS.length}`;

    el.wadSheetContent.innerHTML = `
      <div class="wad-sheet-head">
        <div>
          <span class="draft-card-tag">${draft.tag}</span>
          <h3 id="wad-sheet-title">${draft.title}</h3>
        </div>
        <button type="button" class="desk-btn-secondary" id="refold-wad-btn">Refold into Wad</button>
      </div>
      ${draft.image ? `<img class="draft-card-img" src="${draft.image}" alt="${draft.imageAlt}" loading="eager" draggable="false">` : ''}
      <p>${draft.summary}</p>
      <p class="draft-card-note">${draft.note}</p>
      <div class="draft-actions">
        ${
          draft.repoUrl
            ? `<a class="desk-btn-primary" href="${draft.repoUrl}" target="_blank" rel="noopener noreferrer">View repository</a>`
            : `<button type="button" class="desk-btn-primary" data-jump-contact>Ask via Airmail</button>`
        }
      </div>`;

    el.wadUnfoldOverlay.hidden = false;
    el.wadSheetContent.querySelector('#refold-wad-btn')?.addEventListener('click', closeWad);
    el.wadSheetContent.querySelector('[data-jump-contact]')?.addEventListener('click', () => {
      closeWad();
      showAct('contact');
    });
    syncHubMemory();
    announce(`Unfolded ${draft.title}`);
  };

  const closeWad = () => {
    state.openWadId = null;
    el.wadUnfoldOverlay.hidden = true;
    announce('Refolded draft back onto scrapbook mat');
  };

  el.wadUnfoldOverlay.addEventListener('click', (e) => {
    if (e.target === el.wadUnfoldOverlay) closeWad();
  });

  wadsController = setupCrumpledWadsArena(el.wadsArena, SCRAPBOOK_DRAFTS, {
    onWadClick: openWad,
  });

  el.resetWadsBtn.addEventListener('click', () => {
    closeWad();
    wadsController?.reset();
  });

  // 5 Experiment Clippings
  EXPERIMENT_CLIPPINGS.forEach((item) => {
    const card = document.createElement('article');
    card.className = 'clipping-card';
    card.dataset.clippingId = item.id;
    const mediaHtml = item.isCrtBadge
      ? `<div class="clipping-crt-art"><span>CRT WORKSTATION</span><span>3D / 2D SHELL</span></div>`
      : `<img src="${item.image}" alt="${item.imageAlt}" width="320" height="180" loading="eager" decoding="async" draggable="false">`;
    card.innerHTML = `
      <span class="clipping-tape" aria-hidden="true"></span>
      <div class="clipping-img-wrap">${mediaHtml}</div>
      <span class="clipping-tag">${item.tag}</span>
      <h3>${item.title}</h3>
      <p>${item.summary}</p>
      <a class="clipping-link" href="${item.href}">${item.cta}</a>`;
    el.clippingsBoard.appendChild(card);
  });

  clippingsController = setupDraggableClippings(
    el.clippingsBoard,
    EXPERIMENT_CLIPPINGS,
    el.tidyDeskBtn
  );
}

/* ============================================================
   ACT 5 — SEAMLESS ENVELOPE -> QUARTER-FOLD RÉSUMÉ (760×984) -> PAN
   ============================================================ */
function getAct5FocusTarget(kind = 'both') {
  const vw = window.innerWidth;
  if (vw <= 960) {
    if (kind === 'resume') return { x: 0, y: -320 };
    return { x: 0, y: 0 };
  }
  if (kind === 'letter') return { x: 0, y: 0 };
  if (kind === 'resume') return { x: vw >= 1380 ? -400 : -520, y: -70 };
  return { x: vw >= 1380 ? -400 : -520, y: -70 };
}

function getAct5PanBounds() {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const margin = 96;
  const bottomBar = 92;

  if (!state.resumeExtracted) {
    return { minX: -280, maxX: 280, minY: -220, maxY: 220 };
  }

  if (vw <= 960) {
    const rw = Math.min(620, vw - 24);
    const rh = rw * 1.2947 + 116;
    const minY = -(230 + rh - vh / 2 + bottomBar);
    const maxY = 190 + vh / 2 - margin;
    const halfSpan = Math.max(200, Math.round(rw * 0.55));
    return {
      minX: -halfSpan,
      maxX: halfSpan,
      minY: Math.min(-360, Math.round(minY)),
      maxY: Math.max(220, Math.round(maxY)),
    };
  }

  // World bounds: Letter x=-270..270, y=-260..190 | Résumé x=318..1078, y=-270..836
  const worldLeft = -270;
  const worldRight = 1078;
  const worldTop = -270;
  const worldBottom = 836;
  const minX = Math.round(vw / 2 - worldRight - margin);
  const maxX = Math.round(-vw / 2 - worldLeft + margin);
  const minY = Math.round(vh / 2 - worldBottom - bottomBar);
  const maxY = Math.round(-vh / 2 - worldTop + margin);

  return {
    minX: Math.min(minX, -760),
    maxX: Math.max(maxX, 460),
    minY: Math.min(minY, -620),
    maxY: Math.max(maxY, 320),
  };
}

function applyAct5Camera(x, y, instant = false) {
  const b = getAct5PanBounds();
  const cx = Math.max(b.minX, Math.min(b.maxX, x));
  const cy = Math.max(b.minY, Math.min(b.maxY, y));
  state.cam.x = cx;
  state.cam.y = cy;
  if (instant || isReducedMotion()) {
    el.act5World.style.transition = 'none';
  } else {
    el.act5World.style.transition = 'transform 560ms cubic-bezier(0.22, 0.72, 0.24, 1)';
  }
  el.act5World.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0)`;
}

function buildAirmail() {
  el.openEnvelopeBtn.addEventListener('click', () => {
    if (state.envelopeOpen) return;
    state.envelopeOpen = true;
    el.airmailEnvelope.classList.add('is-open');
    el.envClosedFront.hidden = true;
    el.envOpenLetter.hidden = false;
    el.foldedResumePeek.hidden = false;
    announce('Airmail envelope opened. Quarter-fold résumé peeking from envelope pocket.');
  });

  const extractResume = () => {
    if (state.resumeExtracted) return;
    state.resumeExtracted = true;
    el.foldedResumePeek.hidden = true;
    el.unfoldedResumeSheet.hidden = false;

    const focus = getAct5FocusTarget('resume');

    if (isReducedMotion()) {
      el.unfoldedResumeSheet.classList.remove('is-extracting', 'is-folded-x', 'is-folded-y');
      applyAct5Camera(focus.x, focus.y, true);
      announce('Quarter-fold résumé unfolded beside email letter.');
      return;
    }

    // Start compact near envelope mouth, folded both horizontally and vertically
    el.unfoldedResumeSheet.classList.add('is-extracting', 'is-folded-x', 'is-folded-y');
    void el.unfoldedResumeSheet.offsetWidth;

    // Slide out right beside open Email Letter + simultaneous smooth camera follow
    requestAnimationFrame(() => {
      el.unfoldedResumeSheet.classList.remove('is-extracting');
      applyAct5Camera(focus.x, focus.y, false);
    });

    // Stage A — Horizontal unfold (~420ms)
    setTimeout(() => {
      el.unfoldedResumeSheet.classList.remove('is-folded-x');
    }, 180);

    // Stage B — Vertical unfold (~480ms)
    setTimeout(() => {
      el.unfoldedResumeSheet.classList.remove('is-folded-y');
      announce('Big quarter-fold résumé unfolded. Drag anywhere to pan across the sheet and letter.');
    }, 620);
  };

  el.foldedResumePeek.addEventListener('click', extractResume);

  // Copy email -> slam MANILA COPIED postmark
  el.copyEmailBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(PROFILE.email);
    } catch {
      const tmp = document.createElement('textarea');
      tmp.value = PROFILE.email;
      tmp.setAttribute('readonly', '');
      tmp.style.position = 'fixed';
      tmp.style.opacity = '0';
      document.body.appendChild(tmp);
      tmp.select();
      try { document.execCommand('copy'); } catch {}
      document.body.removeChild(tmp);
    }
    state.emailCopied = true;
    el.copyEmailLabel.textContent = 'Copied ✓';
    el.envPostmark.hidden = false;
    el.envPostmark.setAttribute('aria-hidden', 'false');
    syncHubMemory();
    announce(`Copied ${PROFILE.email} to clipboard`);
  });

  // Block native browser PNG ghost-drag everywhere inside Act 5
  el.act5Viewport.addEventListener('dragstart', (e) => e.preventDefault());

  // Pan anywhere (including directly over the big Résumé image!), while clicks (< 6px) pass cleanly to buttons & links
  const DRAG_THRESHOLD = 6;
  let pointerDown = false;
  let isPanning = false;
  let activePointerId = null;
  let suppressClickAfterPan = false;
  let px = 0;
  let py = 0;
  let origX = 0;
  let origY = 0;

  el.act5Viewport.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || e.target.closest('.act5-controls-bar')) return;
    pointerDown = true;
    isPanning = false;
    suppressClickAfterPan = false;
    activePointerId = e.pointerId;
    px = e.clientX;
    py = e.clientY;
    origX = state.cam.x;
    origY = state.cam.y;
  });

  el.act5Viewport.addEventListener('pointermove', (e) => {
    if (!pointerDown || e.pointerId !== activePointerId) return;
    const dx = e.clientX - px;
    const dy = e.clientY - py;
    if (!isPanning) {
      if (Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
      isPanning = true;
      suppressClickAfterPan = true;
      el.act5Viewport.classList.add('is-panning');
      try { el.act5Viewport.setPointerCapture?.(e.pointerId); } catch {}
    }
    applyAct5Camera(origX + dx, origY + dy, true);
  });

  const endPan = () => {
    if (!pointerDown && !isPanning) return;
    pointerDown = false;
    isPanning = false;
    activePointerId = null;
    el.act5Viewport.classList.remove('is-panning');
    if (suppressClickAfterPan) {
      setTimeout(() => { suppressClickAfterPan = false; }, 40);
    }
  };
  el.act5Viewport.addEventListener('pointerup', endPan);
  el.act5Viewport.addEventListener('pointercancel', endPan);
  el.act5Viewport.addEventListener(
    'click',
    (e) => {
      if (suppressClickAfterPan) {
        e.preventDefault();
        e.stopPropagation();
        suppressClickAfterPan = false;
      }
    },
    true
  );

  // Quick camera focus buttons
  el.camFocusLetter.addEventListener('click', () => {
    const t = getAct5FocusTarget('letter');
    applyAct5Camera(t.x, t.y, false);
  });
  el.camFocusResume.addEventListener('click', () => {
    if (!state.envelopeOpen) el.openEnvelopeBtn.click();
    if (!state.resumeExtracted) {
      extractResume();
    } else {
      const t = getAct5FocusTarget('resume');
      applyAct5Camera(t.x, t.y, false);
    }
  });
  el.camResetView.addEventListener('click', () => {
    const t = state.resumeExtracted ? getAct5FocusTarget('both') : { x: 0, y: 0 };
    applyAct5Camera(t.x, t.y, false);
  });
}

/* ============================================================
   GLOBAL CONTROLS & PULL-RIBBON
   ============================================================ */
function bindGlobalControls() {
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

  el.acts.kiosk.addEventListener(
    'wheel',
    (e) => {
      if (state.activeAct === 'kiosk' && !state.hubOpen && e.deltaY > 40) {
        triggerKioskPrint();
      }
    },
    { passive: true }
  );

  document.querySelectorAll('[data-go-act]').forEach((btn) =>
    btn.addEventListener('click', () => showAct(btn.dataset.goAct))
  );
  document.querySelectorAll('[data-open-hub]').forEach((btn) =>
    btn.addEventListener('click', () => openHub('button'))
  );
  // Large Act 2 angled 3D book: click OR drag cover left to open Act 3
  if (el.angledBookTrigger) {
    let bookDown = false;
    let bookStartX = 0;
    let bookDragged = false;
    el.angledBookTrigger.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      bookDown = true;
      bookDragged = false;
      bookStartX = e.clientX;
      try { el.angledBookTrigger.setPointerCapture?.(e.pointerId); } catch {}
    });
    el.angledBookTrigger.addEventListener('pointermove', (e) => {
      if (!bookDown) return;
      if (bookStartX - e.clientX >= 42) {
        bookDragged = true;
        bookDown = false;
        showAct('notebook', { playBookFlip: true });
      }
    });
    el.angledBookTrigger.addEventListener('pointerup', () => { bookDown = false; });
    el.angledBookTrigger.addEventListener('pointercancel', () => { bookDown = false; });
    el.angledBookTrigger.addEventListener('click', () => {
      if (!bookDragged) showAct('notebook', { playBookFlip: true });
      bookDragged = false;
    });
  }

  document.querySelectorAll('[data-handoff]').forEach((btn) =>
    btn.addEventListener('click', () => {
      const target = btn.dataset.handoff;
      showAct(target, { playBookFlip: target === 'notebook' });
    })
  );

  el.hubCloseBtn.addEventListener('click', () => closeHub());
  el.hub.querySelectorAll('[data-hub-go]').forEach((btn) =>
    btn.addEventListener('click', () => closeHub(btn.dataset.hubGo))
  );

  setupPullRibbon({
    ribbonEl: el.pullRibbon,
    isHubOpen: () => state.hubOpen,
    onPullTrigger: (source) => openHub(source),
  });

  document.addEventListener('keydown', (e) => {
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    if (e.key === 'Escape') {
      if (state.activeAct === 'scrapbook' && state.openWadId) {
        e.preventDefault();
        state.openWadId = null;
        el.wadUnfoldOverlay.hidden = true;
        return;
      }
      e.preventDefault();
      if (state.hubOpen) closeHub();
      else openHub('keyboard');
      return;
    }

    if (e.key.toLowerCase() === 'm') {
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
buildPassportAndDiary();
buildScrapbook();
buildAirmail();
bindGlobalControls();
syncHubMemory();
initKiosk();
