// Paper Desk Prototype — Iteration 4 Main Controller (Full Physical Realism)
// - Act 1->2: live DOM masthead metrics -> 1-frame synchronous swap -> 780ms live DOM pan-out
// - Act 2->3 & Act 3: single spine-hinged physical 3D book (zero duplicate cover, leaf-bound tabs)
// - Act 4: irregular faceted crumpled wads + origin-anchored unfold sheet
// - Act 5: midpoint flap z-index, true nested quarter-fold résumé, wheel/arrow/inertial pan, mobile clearance

import {
  PROFILE,
  FLAGSHIPS,
  PASSPORT_STAMPS,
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
  kioskFooterBar: document.getElementById('kiosk-footer-bar'),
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
  broadsheetCard: document.getElementById('broadsheet-card'),
  broadsheetArticles: document.getElementById('broadsheet-articles'),
  angledBookTrigger: document.getElementById('angled-book-trigger'),
  // Act 3
  notebookSpread: document.getElementById('notebook-spread'),
  nbLeaf1: document.getElementById('nb-leaf-1'),
  nbLeaf2: document.getElementById('nb-leaf-2'),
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
  crumpledSheetCard: document.getElementById('crumpled-sheet-card'),
  wadSheetContent: document.getElementById('wad-sheet-content'),
  wadsCounterPill: document.getElementById('wads-counter-pill'),
  resetWadsBtn: document.getElementById('reset-wads-btn'),
  clippingsBoard: document.getElementById('clippings-board'),
  tidyDeskBtn: document.getElementById('tidy-desk-btn'),
  // Act 5
  act5Viewport: document.getElementById('act5-camera-viewport'),
  act5World: document.getElementById('act5-world'),
  airmailAssembly: document.getElementById('airmail-assembly'),
  airmailEnvelope: document.getElementById('airmail-envelope'),
  airmailFlap: document.getElementById('airmail-flap-3d'),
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
  hubMailArt: document.getElementById('hub-mail-art'),
  hubMailResume: document.getElementById('hub-mail-resume'),
  hubMailPostmark: document.getElementById('hub-mail-postmark'),
  hubMailMeta: document.getElementById('hub-mail-meta'),
};

let kioskController = null;
let scratchControllers = [];
let wadsController = null;
let clippingsController = null;
let lastFocusedBeforeHub = null;
let panOutTimer = null;
let panOutCleanup = null;
let bookOpenTimer = null;
let nbTurnTimer = null;
let nbStaggerTimer = null;
let act5InertiaRaf = null;
let act5StageATimer = null;
let act5StageBTimer = null;
let act5FlatTimer = null;

const announce = (msg) => {
  if (!el.live) return;
  el.live.textContent = '';
  requestAnimationFrame(() => { el.live.textContent = msg; });
};

function getAct5FocusTarget(kind = 'both') {
  const vw = window.innerWidth;
  if (vw <= 960) {
    if (kind === 'resume') return { x: 0, y: -380 };
    return { x: 0, y: 0 };
  }
  if (kind === 'letter') return { x: 0, y: 0 };
  if (kind === 'resume') return { x: vw >= 1380 ? -400 : -520, y: -70 };
  return { x: vw >= 1380 ? -400 : -520, y: -70 };
}

function getMobileResumeTop() {
  if (!el.airmailAssembly || !el.airmailEnvelope) return 320;
  const envTop = parseFloat(getComputedStyle(el.airmailAssembly).top) || -110;
  const envH = el.airmailEnvelope.offsetHeight || 316;
  return Math.round(envTop + envH + 24);
}

function positionAct5Resume() {
  if (!el.unfoldedResumeSheet) return;
  if (window.innerWidth <= 960) {
    el.unfoldedResumeSheet.style.top = `${getMobileResumeTop()}px`;
  } else {
    el.unfoldedResumeSheet.style.top = '';
  }
}

function getAct5PanBounds() {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const margin = 96;
  const bottomBar = vw <= 640 ? 128 : 92;

  if (!state.resumeExtracted) {
    return { minX: -280, maxX: 280, minY: -220, maxY: 220 };
  }

  if (vw <= 960) {
    const rw = Math.min(620, vw - 24);
    const rh = rw * 1.2947;
    const resumeTop = getMobileResumeTop();
    const minY = Math.round(vh / 2 - (resumeTop + rh + bottomBar));
    const maxY = Math.round(210 + vh / 2 - margin);
    const halfSpan = Math.max(200, Math.round(rw * 0.55));
    return {
      minX: -halfSpan,
      maxX: halfSpan,
      minY: Math.min(-360, minY),
      maxY: Math.max(220, maxY),
    };
  }

  // Desktop world bounds: Letter x=-270..270 | Résumé x=318..1078, y=-270..714
  const worldLeft = -270;
  const worldRight = 1078;
  const worldTop = -270;
  const worldBottom = 730;
  const minX = Math.round(vw / 2 - worldRight - margin);
  const maxX = Math.round(-vw / 2 - worldLeft + margin);
  const minY = Math.round(vh / 2 - worldBottom - bottomBar);
  const maxY = Math.round(-vh / 2 - worldTop + margin);

  return {
    minX: Math.min(minX, -760),
    maxX: Math.max(maxX, 460),
    minY: Math.min(minY, -540),
    maxY: Math.max(maxY, 320),
  };
}

// Frozen read-only QA handle
window.__PAPER_DESK_DEBUG__ = {
  getKioskState: () => kioskController?.getDebugState?.() ?? null,
  getActiveAct: () => state.activeAct,
  getBookState: () => ({
    state: el.notebookSpread?.dataset.bookState ?? null,
    spread: el.notebookSpread?.dataset.spread ?? null,
  }),
  getWadsState: () => wadsController?.getWadsState?.() ?? null,
  getAct5Camera: () => ({
    x: state.cam.x,
    y: state.cam.y,
    bounds: getAct5PanBounds(),
    envelopeOpen: state.envelopeOpen,
    resumeExtracted: state.resumeExtracted,
  }),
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
  wadsState: wadsController?.getWadsState?.() ?? null,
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

  if (el.hubMailArt) el.hubMailArt.classList.toggle('is-open', state.envelopeOpen);
  if (el.hubMailResume) el.hubMailResume.hidden = !state.resumeExtracted;
  el.hubMailPostmark.hidden = !state.emailCopied;
  el.hubMailMeta.textContent = state.emailCopied
    ? 'Contact & Résumé · COPIED ✓'
    : state.envelopeOpen
      ? 'Contact & Résumé · Opened'
      : 'Contact & Résumé';
}

function setFooterAlpha(alpha) {
  if (!el.kioskFooterBar) return;
  const clamped = Math.max(0, Math.min(1, Number(alpha) || 0));
  el.kioskFooterBar.style.opacity = String(clamped);
  el.kioskFooterBar.style.pointerEvents = clamped <= 0.05 ? 'none' : '';
}

function clearTransitionTimers() {
  if (panOutTimer) { clearTimeout(panOutTimer); panOutTimer = null; }
  if (panOutCleanup) { panOutCleanup(); panOutCleanup = null; }
  if (bookOpenTimer) { clearTimeout(bookOpenTimer); bookOpenTimer = null; }
  el.acts.newspaper.style.height = '';
  el.acts.newspaper.style.overflow = '';
  el.acts.newspaper.style.opacity = '';
  if (el.broadsheetCard) {
    el.broadsheetCard.style.transition = '';
    el.broadsheetCard.style.transform = '';
    el.broadsheetCard.style.transformOrigin = '';
  }
  el.miniNav.style.opacity = '';
}

function setMiniNavActive(actId) {
  el.miniNav.querySelectorAll('[data-go-act]').forEach((btn) => {
    if (btn.dataset.goAct === actId) btn.setAttribute('aria-current', 'step');
    else btn.removeAttribute('aria-current');
  });
}

function showAct(actId, { playBookFlip = false, scrollTop = true } = {}) {
  if (!el.acts[actId]) return;

  // Measure Act 2 angled book BEFORE hiding #act-newspaper for single-cover glide
  let startBookRect = null;
  if (
    actId === 'notebook' &&
    playBookFlip &&
    !isReducedMotion() &&
    window.innerWidth > 960 &&
    !el.acts.newspaper.hidden &&
    el.angledBookTrigger
  ) {
    startBookRect = el.angledBookTrigger.getBoundingClientRect();
  }

  clearTransitionTimers();

  state.activeAct = actId;
  document.body.dataset.activeAct = actId;

  Object.entries(el.acts).forEach(([id, section]) => {
    section.hidden = id !== actId;
    section.classList.toggle('is-active', id === actId);
  });

  el.miniNav.hidden = actId === 'kiosk';
  el.miniNav.style.opacity = '';
  setMiniNavActive(actId);

  if (actId === 'kiosk') {
    setKioskScreenIdle();
    kioskController?.resetToIdle();
  } else {
    kioskController?.pause();
  }

  if (actId === 'newspaper') {
    requestAnimationFrame(() => scratchControllers.forEach((c) => c.repaintIfPristine()));
  }

  if (actId === 'notebook') {
    if (playBookFlip && !isReducedMotion() && window.innerWidth > 960) {
      // Single spine-hinged book opens ONCE directly from closed -> Spread 1
      setNotebookSpread(1, { animate: false });
      el.notebookSpread.dataset.bookState = 'closed';
      el.notebookSpread.style.transition = 'none';

      if (startBookRect) {
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const cx = startBookRect.left + startBookRect.width * 0.25;
        const cy = startBookRect.top + startBookRect.height * 0.42;
        const dx = Math.max(-180, Math.min(260, Math.round((cx - vw * 0.5) * 0.34)));
        const dy = Math.max(-60, Math.min(180, Math.round((cy - vh * 0.5) * 0.34)));
        el.notebookSpread.style.transform = `translate3d(calc(-25% + ${dx}px), ${dy}px, 0) scale(0.84) rotateZ(22.5deg)`;
      } else {
        el.notebookSpread.style.transform = 'translate3d(-25%, 0, 0) rotateZ(0deg)';
      }

      if (scrollTop) window.scrollTo({ top: 0, behavior: 'auto' });
      void el.notebookSpread.offsetWidth;

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          el.notebookSpread.style.transition = '';
          el.notebookSpread.style.transform = '';
          el.notebookSpread.dataset.bookState = 'open';
          bookOpenTimer = setTimeout(() => {
            bookOpenTimer = null;
            el.notebookSpread.style.transition = '';
            el.notebookSpread.style.transform = '';
          }, 760);
        });
      });
    } else {
      el.notebookSpread.style.transition = '';
      el.notebookSpread.style.transform = '';
      el.notebookSpread.dataset.bookState = 'open';
    }
  }

  if (actId === 'scrapbook') {
    requestAnimationFrame(() => {
      wadsController?.relayout();
      clippingsController?.relayout(false);
    });
  }

  if (actId === 'contact') {
    positionAct5Resume();
    applyAct5Camera(state.cam.x, state.cam.y, true);
  }

  if (scrollTop && actId !== 'notebook') window.scrollTo({ top: 0, behavior: 'auto' });
  announce(`Opened station: ${actId}`);
}

// Phase B: 1-frame synchronous swap + 780ms live DOM pan-out (ZERO alpha crossfade!)
function completeKioskToNewspaper(lockPose) {
  clearTransitionTimers();

  if (isReducedMotion() || !lockPose) {
    showAct('newspaper');
    return;
  }

  const bs = el.broadsheetCard;
  const news = el.acts.newspaper;
  const sLock = Number(lockPose.S_lock) || 1;
  const topYLock = Number(lockPose.topY_lock) || 68;
  const pTop = Number(lockPose.P_top) || 68;

  state.activeAct = 'newspaper';
  document.body.dataset.activeAct = 'newspaper';
  window.scrollTo({ top: 0, behavior: 'auto' });

  // Lock viewport height during pan-out so vertical scrollbar never jumps
  news.style.height = '100vh';
  news.style.overflow = 'hidden';
  news.style.opacity = '1';

  bs.style.transformOrigin = '50% 0%';
  bs.style.transition = 'none';
  bs.style.transform = `translate3d(0, ${(topYLock - pTop).toFixed(2)}px, 0) scale(${sLock.toFixed(6)})`;

  // 1-frame synchronous swap
  Object.entries(el.acts).forEach(([id, section]) => {
    if (id === 'newspaper') {
      section.hidden = false;
      section.classList.add('is-active');
    } else {
      section.hidden = true;
      section.classList.remove('is-active');
    }
  });
  kioskController?.pause();

  el.miniNav.hidden = false;
  el.miniNav.style.opacity = '0';
  setMiniNavActive('newspaper');

  // Force layout before next rAF pan-out
  void bs.offsetWidth;

  let finished = false;
  const finishPanOut = () => {
    if (finished) return;
    finished = true;
    if (panOutTimer) { clearTimeout(panOutTimer); panOutTimer = null; }
    bs.removeEventListener('transitionend', onEnd);
    panOutCleanup = null;

    bs.style.transition = '';
    bs.style.transform = '';
    bs.style.transformOrigin = '';
    news.style.height = '';
    news.style.overflow = '';
    news.style.opacity = '';

    // Fade mini nav in quietly over 200ms
    requestAnimationFrame(() => {
      el.miniNav.style.opacity = '1';
      scratchControllers.forEach((c) => c.repaintIfPristine());
    });
    announce('Opened station: newspaper');
  };

  const onEnd = (e) => {
    if (e.target === bs && e.propertyName === 'transform') finishPanOut();
  };
  bs.addEventListener('transitionend', onEnd);
  panOutCleanup = () => bs.removeEventListener('transitionend', onEnd);

  // Double rAF guarantees Frame t paints at scale(S_lock) before launching 780ms pan-out
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      if (finished) return;
      bs.style.transition = 'transform 780ms cubic-bezier(0.22, 0.78, 0.20, 1)';
      bs.style.transform = 'translate3d(0, 0, 0) scale(1)';
    });
  });

  panOutTimer = setTimeout(finishPanOut, 920);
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
   ACT 1 — LIVE DOM MASTHEAD MEASUREMENT & 3D PRINT-KIOSK
   ============================================================ */
function parseDeckleProfile(deckleSvg, deckleH) {
  const path = deckleSvg?.querySelector('path');
  const d = path?.getAttribute('d') || '';
  const viewBox = (deckleSvg?.getAttribute('viewBox') || '0 0 1000 18').split(/\s+/).map(Number);
  const vbW = viewBox[2] || 1000;
  const vbH = viewBox[3] || 18;
  const pts = [];
  const re = /[ML]\s*([0-9.]+)\s+([0-9.]+)/g;
  let m;
  while ((m = re.exec(d)) !== null) {
    const x = Number(m[1]);
    const y = Number(m[2]);
    // Skip bottom-closing corner vertices (y === vbH)
    if (y >= vbH - 0.01) continue;
    pts.push({
      x: Math.max(0, Math.min(1, x / vbW)),
      y: Math.max(0, Math.min(deckleH, (y / vbH) * deckleH)),
    });
  }
  return pts.length >= 2 ? pts : [{ x: 0, y: 8 }, { x: 1, y: 8 }];
}

function extractWrappedLines(paragraphEl) {
  if (!paragraphEl) return [];
  const fullText = (paragraphEl.textContent || '').replace(/\s+/g, ' ').trim();
  if (!fullText) return [];
  try {
    const walker = document.createTreeWalker(paragraphEl, NodeFilter.SHOW_TEXT);
    const lines = [];
    let currentTop = null;
    let currentLine = '';
    const range = document.createRange();
    let node;
    while ((node = walker.nextNode())) {
      const text = node.textContent || '';
      for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        range.setStart(node, i);
        range.setEnd(node, i + 1);
        const rects = range.getClientRects();
        if (!rects.length) continue;
        const top = Math.round(rects[0].top);
        if (currentTop === null || Math.abs(top - currentTop) > 4) {
          if (currentLine.trim()) lines.push(currentLine.replace(/\s+/g, ' ').trim());
          currentLine = ch;
          currentTop = top;
        } else {
          currentLine += ch;
        }
      }
    }
    if (currentLine.trim()) lines.push(currentLine.replace(/\s+/g, ' ').trim());
    return lines.length ? lines : [fullText];
  } catch {
    return [fullText];
  }
}

function measureLiveMastheadMetrics() {
  const news = el.acts.newspaper;
  const bs = el.broadsheetCard;
  if (!news || !bs) return null;

  const wasHidden = news.hidden;
  const prevStyle = news.getAttribute('style');

  if (wasHidden) {
    news.style.visibility = 'hidden';
    news.style.position = 'fixed';
    news.style.top = '0';
    news.style.left = '0';
    news.style.width = '100%';
    news.style.pointerEvents = 'none';
    news.hidden = false;
  }

  const newsCS = getComputedStyle(news);
  const P_top = Math.round(parseFloat(newsCS.paddingTop) || 68);
  const bsRect = bs.getBoundingClientRect();
  const B_w = Math.max(280, Math.round(bsRect.width));

  const deckleSvg = bs.querySelector('.deckle-top');
  const deckleRect = deckleSvg?.getBoundingClientRect();
  const deckleH = Math.round(deckleRect?.height || 18);

  const ruleTop = bs.querySelector('.masthead-rule-top');
  const ruleBot = bs.querySelector('.masthead-rule-bot');
  const metaEl = bs.querySelector('.masthead-meta');
  const titleEl = bs.querySelector('.masthead-title');
  const leadEl = bs.querySelector('.masthead-lead');

  const ruleTopRect = ruleTop?.getBoundingClientRect();
  const ruleBotRect = ruleBot?.getBoundingClientRect();
  const metaRect = metaEl?.getBoundingClientRect();
  const titleRect = titleEl?.getBoundingClientRect();
  const leadRect = leadEl?.getBoundingClientRect();

  const metaCS = metaEl ? getComputedStyle(metaEl) : null;
  const titleCS = titleEl ? getComputedStyle(titleEl) : null;
  const leadCS = leadEl ? getComputedStyle(leadEl) : null;

  const M_h = Math.round((ruleBotRect?.bottom ?? (bsRect.top + 290)) - bsRect.top);
  const kickerSpans = metaEl ? Array.from(metaEl.querySelectorAll('span')).map((s) => s.textContent.trim()) : [];
  const kickerText = kickerSpans.join('   ·   ') || 'MANILA · VOL. 04   ·   INTERACTIVE EDITION   ·   ENUHRI PRESS';
  const mastheadText = titleEl?.textContent?.trim() || 'The Daily Enuhri';
  const subLines = extractWrappedLines(leadEl);
  const deckleProfile = parseDeckleProfile(deckleSvg, deckleH);

  const result = {
    B_w,
    P_top,
    M_h,
    deckleH,
    kickerText,
    mastheadText,
    deckleProfile,
    metrics: {
      kickerY: Math.round((metaRect?.top ?? bsRect.top + 52) - bsRect.top),
      kickerFontSize: Math.round(parseFloat(metaCS?.fontSize || '12')),
      titleY: Math.round((titleRect?.top ?? bsRect.top + 88) - bsRect.top),
      titleFontSize: Math.round(parseFloat(titleCS?.fontSize || '72')),
      subLines,
      subY: Math.round((leadRect?.top ?? bsRect.top + 188) - bsRect.top),
      subLineHeight: Math.round(parseFloat(leadCS?.lineHeight || '25')),
      subFontSize: Math.round(parseFloat(leadCS?.fontSize || '16')),
      ruleTopY: Math.round((ruleTopRect?.top ?? bsRect.top + 46) - bsRect.top),
      ruleBotY: Math.round((ruleBotRect?.top ?? bsRect.top + M_h - 2) - bsRect.top),
      bgColor: '#F6F1E5',
      inkColor: '#181A1F',
    },
  };

  if (wasHidden) {
    news.hidden = true;
    if (prevStyle === null) news.removeAttribute('style');
    else news.setAttribute('style', prevStyle);
  }

  return result;
}

function setKioskScreenIdle() {
  setFooterAlpha(1);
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
  setFooterAlpha(1);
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

async function waitForFontsSafe(timeoutMs = 900) {
  if (!document.fonts?.ready) return;
  await Promise.race([
    document.fonts.ready.catch(() => {}),
    new Promise((resolve) => setTimeout(resolve, timeoutMs)),
  ]);
}

async function initKiosk() {
  if (isReducedMotion()) {
    activateKioskFallback('reduced-motion');
    return;
  }

  await waitForFontsSafe(900);

  try {
    kioskController = await createKioskScene({
      canvas: el.kioskCanvas,
      overlayEl: el.kioskOverlay,
      getTargetMastheadMetrics: measureLiveMastheadMetrics,
      onHardwarePrint: () => triggerKioskPrint(),
      onStageChange: (stage) => setKioskScreenPrinting(stage),
      onFooterFade: (alpha) => setFooterAlpha(alpha),
      onSequenceComplete: (lockPose) => {
        el.kioskSkipAnimBtn.hidden = true;
        completeKioskToNewspaper(lockPose);
      },
      onFallbackRequired: (reason) => activateKioskFallback(reason),
    });

    // Re-measure cleanly if fonts finish late or viewport resizes
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        kioskController?.refreshMastheadMetrics?.();
      }).catch(() => {});
    }

    let resizeTimer = null;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        if (state.activeAct === 'kiosk') {
          kioskController?.refreshMastheadMetrics?.();
        }
      }, 160);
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
   ACT 3 — PASSPORT (MIXED STAMPS), DIARY, LEAF-BOUND TABS & CURL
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
  if (st.shape === 'oval') {
    return `
      <svg viewBox="0 0 128 80" fill="none" aria-hidden="true">
        <ellipse cx="64" cy="40" rx="58" ry="34" stroke="${color}" stroke-width="3.2" stroke-dasharray="18 3 34 3"/>
        <ellipse cx="64" cy="40" rx="50" ry="27" stroke="${color}" stroke-width="1.4"/>
        <text x="64" y="44" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="11.5" font-weight="700" fill="${color}">${st.short}</text>
      </svg>`;
  }
  if (st.shape === 'octagon') {
    return `
      <svg viewBox="0 0 112 112" fill="none" aria-hidden="true">
        <polygon points="34,8 78,8 104,34 104,78 78,104 34,104 8,78 8,34" stroke="${color}" stroke-width="3.4" stroke-dasharray="22 3 16 3"/>
        <polygon points="38,16 74,16 96,38 96,74 74,96 38,96 16,74 16,38" stroke="${color}" stroke-width="1.4"/>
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

function setNotebookSpread(target, { animate = true } = {}) {
  const spread = Math.max(1, Math.min(3, Number(target) || 1));
  const prev = state.notebookSpread;
  if (spread === prev && el.notebookSpread.dataset.spread === String(spread)) return;

  state.notebookSpread = spread;

  if (nbTurnTimer) { clearTimeout(nbTurnTimer); nbTurnTimer = null; }
  if (nbStaggerTimer) { clearTimeout(nbStaggerTimer); nbStaggerTimer = null; }
  el.nbLeaf1?.classList.remove('is-active-turn');
  el.nbLeaf2?.classList.remove('is-active-turn');

  const markTabState = () => {
    document.querySelectorAll('[data-tab-spread]').forEach((tab) => {
      if (Number(tab.dataset.tabSpread) === spread) tab.setAttribute('aria-current', 'page');
      else tab.removeAttribute('aria-current');
    });
  };

  const applyAria = () => {
    const visiblePages =
      spread === 1 ? new Set([1, 2]) : spread === 2 ? new Set([3, 4]) : new Set([5, 6]);
    el.nbPages.forEach((pg, idx) => {
      if (!pg) return;
      pg.setAttribute('aria-hidden', String(!visiblePages.has(idx + 1)));
    });
  };

  const jumpTwo = animate && !isReducedMotion() && Math.abs(spread - prev) === 2 && window.innerWidth > 960;

  if (jumpTwo) {
    // Stagger 110ms across the intermediate spread so both leaves never collide
    const mid = 2;
    const firstLeaf = spread === 3 ? el.nbLeaf1 : el.nbLeaf2;
    const secondLeaf = spread === 3 ? el.nbLeaf2 : el.nbLeaf1;
    el.notebookSpread.classList.add('is-turning');
    firstLeaf?.classList.add('is-active-turn');
    el.notebookSpread.dataset.spread = String(mid);
    nbStaggerTimer = setTimeout(() => {
      nbStaggerTimer = null;
      secondLeaf?.classList.add('is-active-turn');
      el.notebookSpread.dataset.spread = String(spread);
    }, 110);
    nbTurnTimer = setTimeout(() => {
      nbTurnTimer = null;
      el.nbLeaf1?.classList.remove('is-active-turn');
      el.nbLeaf2?.classList.remove('is-active-turn');
      el.notebookSpread.classList.remove('is-turning');
    }, 800);
  } else {
    if (animate && !isReducedMotion() && window.innerWidth > 960) {
      const activeLeaf = (prev === 1 && spread === 2) || (prev === 2 && spread === 1)
        ? el.nbLeaf1
        : el.nbLeaf2;
      activeLeaf?.classList.add('is-active-turn');
      el.notebookSpread.classList.add('is-turning');
      nbTurnTimer = setTimeout(() => {
        nbTurnTimer = null;
        activeLeaf?.classList.remove('is-active-turn');
        el.notebookSpread.classList.remove('is-turning');
      }, 690);
    }
    el.notebookSpread.dataset.spread = String(spread);
  }

  markTabState();
  applyAria();

  const names = {
    1: 'Spread 1: Aged Developer Passport and Journey Diary',
    2: 'Spread 2: UI Systems and Front-End Engineering',
    3: 'Spread 3: QA Verification and Systems Integration',
  };
  announce(`Turned notebook to ${names[spread]}`);
}

function buildPassportAndDiary() {
  const todayLabel = formatTodaySealDate();

  // Bind all leaf-bound index tabs and mobile spread jump buttons
  document.querySelectorAll('[data-tab-spread]').forEach((tab) => {
    tab.addEventListener('click', () => setNotebookSpread(Number(tab.dataset.tabSpread)));
  });

  // Populate graph-paper Toolkit Pages 3, 4, 5, 6
  renderNotebookPage(el.nbPage3Content, NOTEBOOK_PAGES.ui);
  renderNotebookPage(el.nbPage4Content, NOTEBOOK_PAGES.frontend);
  renderNotebookPage(el.nbPage5Content, NOTEBOOK_PAGES.qa, 'tone-qa');
  renderNotebookPage(el.nbPage6Content, NOTEBOOK_PAGES.systems, 'tone-sys');

  PASSPORT_STAMPS.forEach((st, idx) => {
    const variedOpacity = st.opacity ?? [0.86, 0.78, 0.90, 0.74, 0.82][idx % 5];

    const stampBtn = document.createElement('button');
    stampBtn.type = 'button';
    stampBtn.className = `visa-stamp-btn shape-${st.shape}`;
    stampBtn.dataset.stampId = st.id;
    stampBtn.style.transform = `rotate(${st.tilt}deg)`;
    stampBtn.style.opacity = String(variedOpacity);
    stampBtn.setAttribute('aria-label', `${st.short} stamp — click to verify in Journey Diary`);
    stampBtn.innerHTML = buildPassportStampSvg(st);
    el.passportStampField.appendChild(stampBtn);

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

  // Bind all 4 true dog-ear corner curls (drag >= 36px OR single click)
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
}

/* ============================================================
   ACT 4 — IRREGULAR FACETED CRUMPLED WADS & CRT SVG CLIPPING
   ============================================================ */
function buildWadSvg(draft) {
  const s = draft.silhouette;
  if (!s) {
    return `
      <svg viewBox="0 0 120 120" fill="none" aria-hidden="true">
        <polygon class="wad-facet-outer" points="16,42 38,14 84,18 106,52 92,94 56,108 22,88" fill="#F2EAD8" stroke="rgba(42,34,22,0.34)" stroke-width="1"/>
        <text x="58" y="62" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="9.5" font-weight="600" fill="rgba(24,26,31,0.78)">${draft.wadLabel || draft.title}</text>
      </svg>`;
  }

  const facetsHtml = (s.facets || [])
    .map(
      (f) =>
        `<polygon points="${f.points}" fill="${f.fill}" opacity="${f.opacity ?? 1}"/>`
    )
    .join('');

  const creasesHtml = (s.creaseLines || [])
    .map(
      (c) =>
        `<path d="${c.d}" stroke="${c.stroke}" stroke-width="${c.width ?? 0.9}" fill="none" stroke-linecap="round"/>`
    )
    .join('');

  const lx = s.labelOffset?.x ?? 60;
  const ly = s.labelOffset?.y ?? 62;
  const lt = s.labelTilt ?? 0;
  const label = s.labelText || draft.wadLabel || draft.title;

  return `
    <svg viewBox="${s.viewBox || '0 0 120 120'}" fill="none" aria-hidden="true">
      <polygon class="wad-facet-outer" points="${s.outer}" fill="${s.baseTint || '#F2EAD8'}" stroke="${s.shadowRim || 'rgba(56,44,26,0.32)'}" stroke-width="1.1" stroke-linejoin="round"/>
      ${facetsHtml}
      ${creasesHtml}
      <text x="${lx}" y="${ly}" text-anchor="middle" dominant-baseline="middle" transform="rotate(${lt} ${lx} ${ly})" font-family="IBM Plex Mono, monospace" font-size="9.2" font-weight="700" fill="rgba(32,26,18,0.78)">${label}</text>
    </svg>`;
}

function buildMiniCrtSvg() {
  return `
    <svg class="clipping-crt-svg" viewBox="0 0 180 96" fill="none" aria-hidden="true">
      <rect x="0" y="0" width="180" height="96" fill="#151A20"/>
      <rect x="34" y="10" width="112" height="58" rx="9" fill="#DDD3C1" stroke="#8C7E66" stroke-width="1.5"/>
      <rect x="44" y="17" width="92" height="44" rx="5" fill="#1B2028"/>
      <rect x="49" y="21" width="82" height="36" rx="4" fill="#141C18"/>
      <path d="M49 27h82M49 33h82M49 39h82M49 45h82M49 51h82" stroke="rgba(104,224,180,0.09)" stroke-width="1"/>
      <text x="90" y="37" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="7.2" font-weight="600" fill="#F7E3B5">ENUHRI CRT</text>
      <text x="90" y="47" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="5.6" fill="#68E0B4">3D / 2D SHELL</text>
      <path d="M51 23 L78 23 L51 44 Z" fill="rgba(255,255,255,0.06)"/>
      <rect x="42" y="68" width="96" height="19" rx="3" fill="#C9BCA6" stroke="#8C7E66" stroke-width="1.4"/>
      <rect x="52" y="74" width="52" height="6" rx="2" fill="#12161C"/>
      <rect x="116" y="73" width="11" height="8" rx="2" fill="#B8322A"/>
      <circle cx="110" cy="77" r="2" fill="#68E0B4"/>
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

    const wadEl = el.wadsArena.querySelector(`[data-wad-id="${id}"]`);
    wadEl?.classList.add('is-unfolded-once');
    el.wadsCounterPill.textContent = `Unfolded: ${state.unfoldedWads.size} / ${SCRAPBOOK_DRAFTS.length}`;

    // Origin offset so sheet unfolds directly from clicked wad coordinates
    if (el.crumpledSheetCard && wadEl) {
      const aRect = el.wadsArena.getBoundingClientRect();
      const wRect = wadEl.getBoundingClientRect();
      const ox = Math.round(wRect.left + wRect.width * 0.5 - (aRect.left + aRect.width * 0.5));
      const oy = Math.round(wRect.top + wRect.height * 0.5 - (aRect.top + aRect.height * 0.5));
      el.crumpledSheetCard.style.setProperty('--unfold-ox', `${ox}px`);
      el.crumpledSheetCard.style.setProperty('--unfold-oy', `${oy}px`);
      el.crumpledSheetCard.style.animation = 'none';
      void el.crumpledSheetCard.offsetWidth;
      el.crumpledSheetCard.style.animation = '';
    }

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

  EXPERIMENT_CLIPPINGS.forEach((item) => {
    const card = document.createElement('article');
    card.className = 'clipping-card';
    card.dataset.clippingId = item.id;
    const mediaHtml = item.isCrtBadge
      ? buildMiniCrtSvg()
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
   ACT 5 — MIDPOINT FLAP, NESTED QUARTER-FOLD, WHEEL/KEY/INERTIA PAN
   ============================================================ */
function stopAct5Inertia() {
  if (act5InertiaRaf) {
    cancelAnimationFrame(act5InertiaRaf);
    act5InertiaRaf = null;
  }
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
  return { clampedX: cx !== x, clampedY: cy !== y };
}

function startAct5Inertia(vx0, vy0) {
  stopAct5Inertia();
  if (isReducedMotion()) return;
  let vx = Math.max(-1600, Math.min(1600, vx0));
  let vy = Math.max(-1600, Math.min(1600, vy0));
  if (Math.hypot(vx, vy) < 60) return;

  let lastT = performance.now();
  const tick = (now) => {
    act5InertiaRaf = null;
    const dt = Math.min(0.05, Math.max(0.008, (now - lastT) / 1000));
    lastT = now;
    const nx = state.cam.x + vx * dt;
    const ny = state.cam.y + vy * dt;
    const { clampedX, clampedY } = applyAct5Camera(nx, ny, true);
    const decay = Math.pow(0.04, dt);
    vx = clampedX ? 0 : vx * decay;
    vy = clampedY ? 0 : vy * decay;
    if (Math.hypot(vx, vy) >= 8) {
      act5InertiaRaf = requestAnimationFrame(tick);
    }
  };
  act5InertiaRaf = requestAnimationFrame(tick);
}

function buildAirmail() {
  el.openEnvelopeBtn.addEventListener('click', () => {
    if (state.envelopeOpen) return;
    state.envelopeOpen = true;
    el.airmailEnvelope.classList.add('is-open');
    el.envClosedFront.hidden = true;
    el.envOpenLetter.hidden = false;
    el.foldedResumePeek.hidden = false;
    syncHubMemory();
    requestAnimationFrame(() => positionAct5Resume());
    announce('Airmail envelope opened. Quarter-fold résumé peeking from envelope pocket.');
  });

  const extractResume = () => {
    if (state.resumeExtracted) return;
    state.resumeExtracted = true;
    if (act5StageATimer) { clearTimeout(act5StageATimer); act5StageATimer = null; }
    if (act5StageBTimer) { clearTimeout(act5StageBTimer); act5StageBTimer = null; }
    if (act5FlatTimer) { clearTimeout(act5FlatTimer); act5FlatTimer = null; }

    el.foldedResumePeek.hidden = true;
    positionAct5Resume();
    el.unfoldedResumeSheet.hidden = false;
    syncHubMemory();

    const focus = getAct5FocusTarget('resume');

    if (isReducedMotion()) {
      el.unfoldedResumeSheet.classList.remove('is-extracting', 'is-folded-x', 'is-folded-y');
      el.unfoldedResumeSheet.classList.add('is-flat-settled');
      applyAct5Camera(focus.x, focus.y, true);
      announce('Quarter-fold résumé unfolded beside email letter.');
      return;
    }

    // Closed packet (strictly 380×492 on desktop, zero overhang!)
    el.unfoldedResumeSheet.classList.remove('is-flat-settled');
    el.unfoldedResumeSheet.classList.add('is-extracting', 'is-folded-x', 'is-folded-y');
    void el.unfoldedResumeSheet.offsetWidth;

    requestAnimationFrame(() => {
      el.unfoldedResumeSheet.classList.remove('is-extracting');
      applyAct5Camera(focus.x, focus.y, false);
    });

    // Stage A — Horizontal X-fold opens (380×492 -> 760×492)
    act5StageATimer = setTimeout(() => {
      act5StageATimer = null;
      el.unfoldedResumeSheet.classList.remove('is-folded-x');
    }, 180);

    // Stage B — Both nested Y-flaps (BL & BR) drop together (760×492 -> 760×984)
    act5StageBTimer = setTimeout(() => {
      act5StageBTimer = null;
      el.unfoldedResumeSheet.classList.remove('is-folded-y');
      announce('Big quarter-fold résumé unfolded. Drag, scroll, or use arrow keys to pan.');
    }, 640);

    // Lock crisp full-bleed flat overlay right after Stage B 480ms transition settles
    act5FlatTimer = setTimeout(() => {
      act5FlatTimer = null;
      el.unfoldedResumeSheet.classList.add('is-flat-settled');
    }, 1150);
  };

  el.foldedResumePeek.addEventListener('click', extractResume);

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

  // Prevent native browser PNG ghost-drag everywhere in Act 5
  el.act5Viewport.addEventListener('dragstart', (e) => e.preventDefault());

  // Non-passive mouse wheel / trackpad panning across desk & tall résumé
  el.act5Viewport.addEventListener(
    'wheel',
    (e) => {
      if (state.activeAct !== 'contact' || state.hubOpen) return;
      e.preventDefault();
      stopAct5Inertia();
      const mult = e.deltaMode === 1 ? 24 : e.deltaMode === 2 ? window.innerHeight : 1;
      applyAct5Camera(
        state.cam.x - e.deltaX * mult,
        state.cam.y - e.deltaY * mult,
        true
      );
    },
    { passive: false }
  );

  // Keyboard arrow-key panning when Act 5 viewport is focused
  el.act5Viewport.addEventListener('keydown', (e) => {
    if (state.activeAct !== 'contact' || state.hubOpen) return;
    const step = e.shiftKey ? 180 : 72;
    let dx = 0;
    let dy = 0;
    if (e.key === 'ArrowLeft') dx = step;
    else if (e.key === 'ArrowRight') dx = -step;
    else if (e.key === 'ArrowUp') dy = step;
    else if (e.key === 'ArrowDown') dy = -step;
    else return;
    e.preventDefault();
    stopAct5Inertia();
    applyAct5Camera(state.cam.x + dx, state.cam.y + dy, false);
  });

  // Direct pointer drag panning (works right on top of résumé image!) with inertial decay
  const DRAG_THRESHOLD = 6;
  let pointerDown = false;
  let isPanning = false;
  let activePointerId = null;
  let suppressClickAfterPan = false;
  let startX = 0;
  let startY = 0;
  let origX = 0;
  let origY = 0;
  let prevX = 0;
  let prevY = 0;
  let prevT = 0;
  let velX = 0;
  let velY = 0;

  el.act5Viewport.addEventListener('pointerdown', (e) => {
    if ((e.pointerType === 'mouse' && e.button !== 0) || e.target.closest('.act5-controls-bar')) return;
    stopAct5Inertia();
    pointerDown = true;
    isPanning = false;
    suppressClickAfterPan = false;
    activePointerId = e.pointerId;
    startX = e.clientX;
    startY = e.clientY;
    origX = state.cam.x;
    origY = state.cam.y;
    prevX = e.clientX;
    prevY = e.clientY;
    prevT = performance.now();
    velX = 0;
    velY = 0;
  });

  el.act5Viewport.addEventListener('pointermove', (e) => {
    if (!pointerDown || e.pointerId !== activePointerId) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    if (!isPanning) {
      if (Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
      isPanning = true;
      suppressClickAfterPan = true;
      el.act5Viewport.classList.add('is-panning');
      try { el.act5Viewport.setPointerCapture?.(e.pointerId); } catch {}
    }

    const now = performance.now();
    const dt = Math.max(0.01, (now - prevT) / 1000);
    velX = (e.clientX - prevX) / dt;
    velY = (e.clientY - prevY) / dt;
    prevX = e.clientX;
    prevY = e.clientY;
    prevT = now;

    applyAct5Camera(origX + dx, origY + dy, true);
  });

  const endPan = () => {
    if (!pointerDown && !isPanning) return;
    const wasPanning = isPanning;
    const stale = performance.now() - prevT > 80;
    pointerDown = false;
    isPanning = false;
    activePointerId = null;
    el.act5Viewport.classList.remove('is-panning');
    if (wasPanning && !stale) {
      startAct5Inertia(velX * 0.72, velY * 0.72);
    }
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

  // Camera toolbar actions
  el.camFocusLetter.addEventListener('click', () => {
    stopAct5Inertia();
    const t = getAct5FocusTarget('letter');
    applyAct5Camera(t.x, t.y, false);
  });
  el.camFocusResume.addEventListener('click', () => {
    stopAct5Inertia();
    if (!state.envelopeOpen) el.openEnvelopeBtn.click();
    if (!state.resumeExtracted) {
      extractResume();
    } else {
      positionAct5Resume();
      const t = getAct5FocusTarget('resume');
      applyAct5Camera(t.x, t.y, false);
    }
  });
  el.camResetView.addEventListener('click', () => {
    stopAct5Inertia();
    const t = state.resumeExtracted ? getAct5FocusTarget('both') : { x: 0, y: 0 };
    applyAct5Camera(t.x, t.y, false);
  });

  window.addEventListener('resize', () => {
    if (state.activeAct === 'contact') {
      positionAct5Resume();
      applyAct5Camera(state.cam.x, state.cam.y, true);
    }
  });
}

/* ============================================================
   GLOBAL CONTROLS & PULL-RIBBON
   ============================================================ */
function bindGlobalControls() {
  el.kioskPrintBtn.addEventListener('click', triggerKioskPrint);
  el.kioskPrintBtn.addEventListener('pointerenter', () => kioskController?.setHoverPrint(true));
  el.kioskPrintBtn.addEventListener('pointerleave', () => kioskController?.setHoverPrint(false));
  el.kioskSkipHubBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    openHub('skip-btn');
  });
  el.kioskSkipAnimBtn.addEventListener('click', () => kioskController?.skipSequence());

  // Tapping anywhere on the CRT screen surface triggers print
  el.kioskOverlay.addEventListener('click', (e) => {
    if (e.target.closest('#kiosk-skip-hub-btn') || e.target.closest('#kiosk-print-btn')) return;
    triggerKioskPrint();
  });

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

  // Oversized Act 2 +22.5° CW angled book: click OR drag cover left to open Act 3
  if (el.angledBookTrigger) {
    let bookDown = false;
    let bookStartX = 0;
    let bookDragged = false;
    el.angledBookTrigger.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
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
