// Paper Desk 3D World — Pass 4A Main Surface & Accessibility Controller
// Connects ONE persistent Three.js warm dark walnut studio & desk world (world-scene.js)
// with ZERO visible DOM slabs/cards/paper over WebGL:
// - 100% 3D texture-native Kiosk, Newspaper (live UV foil), Field Notebook (raised Passport & live stamp slam),
//   Act 4 (4 colliding/pre-printed wads w/ origami unfold + bigger overhanging wooden clipboard w/ 4 taped papers),
//   Act 5 (tilted 3D Airmail envelope + inline Copy SVG icon + quarter-fold Résumé), and enlarged 3D CRT workstation.
// - Invisible (opacity: 0) accessible <button> / <a> hit-targets synced over exact 3D projected coordinates,
//   showing crisp :focus-visible rings ONLY on keyboard Tab.
// - Unified continuous damped worldScroll rail S ∈ [0.00, 1.00] across Acts 2–5 with smart 360° Rewind loop-back
//   from both Mail (past S=1.00) and the bottom of the unfolded panned 3D Résumé.
// - Accessible 2D fallback strictly gated behind !webglActive (display: none whenever WebGL is active).

import {
  PROFILE,
  FLAGSHIPS,
  PASSPORT_STAMPS,
  SCRAPBOOK_DRAFTS,
  EXPERIMENT_CLIPPINGS,
  EXPLORE_CRT,
} from './desk-data.js';
import {
  setupPullRibbon,
  setupUnifiedScrollRail,
} from './paper-physics.js';
import { createPaperDeskWorld } from './world-scene.js';

const SCROLL_BOOKMARKS = {
  newspaper: 0.0,
  spread1: 0.445,
  spread2: 0.58,
  spread3: 0.71,
  scrapbook: 0.855,
  contact: 0.975,
};
const WORLD_TOTAL_TRAVEL_PX = 4200;

function isReducedMotion() {
  return Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
}

const GITHUB_MARK_SVG =
  '<svg class="btn-svg-sm" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82A7.64 7.64 0 0 1 8 4.61c.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8Z"/></svg>';

const state = {
  webglActive: true,
  activeStation: 'kiosk',
  previousStation: 'kiosk',
  printStage: 'idle',
  scratchedProjects: { kuro: false, 'udm-radar': false, studyquest: false },
  verifiedStamps: new Set(),
  selectedStampId: null,
  stampVersion: 0,
  bookOpen: false,
  bookTurning: false,
  notebookSpread: 1,
  mobileBookSide: 'left',
  unfoldedWads: new Set(),
  openWadId: null,
  envelopeOpen: false,
  resumeStage: 'hidden', // 'hidden' | 'peeking' | 'sliding' | 'unfoldX' | 'unfoldY' | 'unfolded'
  act5FocusTarget: 'letter', // 'letter' | 'resume'
  emailCopied: false,
  crtToastOpen: false,
  fallbackActive: false,
  newspaperScroll: 0,
  worldScroll: 0,
  rewinding: false,
};

const el = {
  canvas: document.getElementById('paper-desk-canvas'),
  hitLayer: document.getElementById('world-hit-layer'),
  live: document.getElementById('desk-live'),
  pullRibbon: document.getElementById('desk-pull-ribbon'),
  pullRibbonLabel: document.getElementById('pull-ribbon-label'),
  miniNav: document.getElementById('act-mini-nav'),
  hubHudBar: document.getElementById('hub-hud-bar'),
  hubResumeBtn: document.getElementById('hub-resume-btn'),
  kioskFooterBar: document.getElementById('kiosk-footer-bar'),
  kioskHint: document.getElementById('kiosk-hint-text'),
  kioskSkipAnimBtn: document.getElementById('kiosk-skip-anim-btn'),
  // Unified Scroll-Detent Rail (Acts 2-5)
  scrollRail: document.getElementById('act2-scroll-rail'),
  railStationLabel: document.getElementById('rail-station-label'),
  railNextCap: document.getElementById('rail-next-cap'),
  railTrack: document.getElementById('act2-rail-track'),
  railThumb: document.getElementById('act2-rail-thumb'),
  detentTensionFill: document.getElementById('detent-tension-fill'),
  // Act 3 Mobile switcher
  mobileBookSwitcher: document.getElementById('mobile-book-switcher'),
  mobSideLeft: document.getElementById('mob-side-left'),
  mobSideRight: document.getElementById('mob-side-right'),
  // Act 4 quiet HUD bar & Tidy Board
  act4HudPill: document.getElementById('act4-hud-pill'),
  act4HudStatus: document.getElementById('act4-hud-status'),
  act4TidyBtn: document.getElementById('act4-tidy-btn'),
  act4QuickDrafts: document.getElementById('act4-quick-drafts'),
  // Act 5 quiet fixed bottom bar + loop-back pill
  act5BottomBar: document.getElementById('act5-bottom-bar'),
  act5FocusLetterBtn: document.getElementById('act5-focus-letter-btn'),
  act5FocusResumeBtn: document.getElementById('act5-focus-resume-btn'),
  act5RefoldBtn: document.getElementById('act5-refold-btn'),
  act5LoopPrinterBtn: document.getElementById('act5-loop-printer-btn'),
  // Quiet 3D Retro CRT Easter Egg prompt
  crtToast: document.getElementById('crt-easter-toast'),
  crtToastLink: document.getElementById('crt-toast-link'),
  crtToastClose: document.getElementById('crt-toast-close'),
  // Fallback
  worldFallback: document.getElementById('world-fallback'),
  fallbackBody: document.getElementById('fallback-stations-body'),
};

let world = null;
let scrollDetentRail = null;
const hitTargetElements = new Map();
let lastHitRects = {};

const announce = (msg) => {
  if (!el.live) return;
  el.live.textContent = '';
  requestAnimationFrame(() => {
    el.live.textContent = msg;
  });
};

function getLiveStateSnapshot() {
  return {
    scratchedProjects: { ...state.scratchedProjects },
    verifiedStamps: Array.from(state.verifiedStamps),
    notebookSpread: state.notebookSpread,
    unfoldedWads: Array.from(state.unfoldedWads),
    openWadId: state.openWadId,
    envelopeOpen: state.envelopeOpen,
    resumeStage: state.resumeStage,
    emailCopied: state.emailCopied,
    mobileBookSide: state.mobileBookSide,
  };
}

function pushLiveStateToWorld() {
  world?.syncLiveState?.(getLiveStateSnapshot());
}

function getWorldScrollSnapshot() {
  const ws = world?.getWorldScroll?.();
  if (ws && typeof ws.target === 'number') return ws;
  return {
    target: state.worldScroll,
    smooth: state.worldScroll,
    openProgress: state.bookOpen ? 1 : 0,
    leaf1T: state.notebookSpread >= 2 ? 1 : 0,
    leaf2T: state.notebookSpread >= 3 ? 1 : 0,
  };
}

function getResumePanSnapshot() {
  const pan = world?.getAct5ResumePanState?.();
  if (pan) {
    return {
      isResumeOpen: Boolean(pan.isResumeOpen ?? state.resumeStage === 'unfolded'),
      progress: typeof pan.progress === 'number' ? pan.progress : 0,
      atTop: Boolean(pan.atTop ?? pan.isAtTop),
      atBottom: Boolean(pan.atBottom ?? pan.isAtBottom),
    };
  }
  return {
    isResumeOpen: state.resumeStage === 'unfolded',
    progress: 0,
    atTop: Boolean(world?.isAct5AtTopEdge?.()),
    atBottom: false,
  };
}

function syncScrollRail() {
  const ws = getWorldScrollSnapshot();
  const pan = getResumePanSnapshot();
  const isRewindActive = Boolean(state.rewinding || world?.getDebugState?.()?.rewinding);
  scrollDetentRail?.syncRailStation({
    station: state.activeStation,
    worldScroll: ws.smooth ?? ws.target ?? state.worldScroll,
    resumeOpen: state.activeStation === 'contact' && pan.isResumeOpen,
    resumePanProgress: pan.progress,
    rewinding: isRewindActive,
  });
}

function syncAct4Hud() {
  const openDraft = state.openWadId
    ? SCRAPBOOK_DRAFTS.find((d) => d.id === state.openWadId)
    : null;
  if (el.act4HudStatus) {
    el.act4HudStatus.textContent = openDraft
      ? `${state.unfoldedWads.size} / ${SCRAPBOOK_DRAFTS.length} drafts · ${openDraft.title} open`
      : `${state.unfoldedWads.size} / ${SCRAPBOOK_DRAFTS.length} drafts · Drag wads or taped papers`;
  }
  el.act4QuickDrafts?.querySelectorAll('[data-wad-trigger]').forEach((btn) => {
    const id = btn.dataset.wadTrigger;
    btn.classList.toggle('is-open', state.openWadId === id);
    btn.classList.toggle('is-read', state.unfoldedWads.has(id));
    btn.setAttribute('aria-pressed', String(state.openWadId === id));
  });
}

function syncAct5BottomBar() {
  const isResumeFocused = state.act5FocusTarget === 'resume' && state.resumeStage === 'unfolded';
  if (el.act5FocusLetterBtn) {
    el.act5FocusLetterBtn.setAttribute('aria-pressed', String(!isResumeFocused));
  }
  if (el.act5FocusResumeBtn) {
    el.act5FocusResumeBtn.setAttribute('aria-pressed', String(isResumeFocused));
  }
  if (el.act5RefoldBtn) {
    el.act5RefoldBtn.disabled = state.resumeStage !== 'unfolded';
  }
}

function updateMobileBookLabels() {
  if (!el.mobSideLeft || !el.mobSideRight) return;
  const pairs = {
    1: ['Passport', 'Diary'],
    2: ['Page 03', 'Page 04'],
    3: ['Page 05', 'Page 06'],
  };
  const [leftLabel, rightLabel] = pairs[state.notebookSpread] || pairs[1];
  el.mobSideLeft.textContent = leftLabel;
  el.mobSideRight.textContent = rightLabel;
  el.mobSideLeft.setAttribute('aria-pressed', String(state.mobileBookSide === 'left'));
  el.mobSideRight.setAttribute('aria-pressed', String(state.mobileBookSide === 'right'));

  document.querySelectorAll('.mob-spread-btn[data-tab-spread]').forEach((btn) => {
    if (Number(btn.dataset.tabSpread) === state.notebookSpread) {
      btn.setAttribute('aria-current', 'page');
    } else {
      btn.removeAttribute('aria-current');
    }
  });
}

/* ============================================================
   CRT EASTER EGG PROMPT (3D Retro CRT PC Click)
   ============================================================ */
function openCrtToast({ focusLink = false } = {}) {
  if (!el.crtToast || state.fallbackActive) return;
  state.crtToastOpen = true;
  el.crtToast.hidden = false;
  announce(`${EXPLORE_CRT.title} — ${EXPLORE_CRT.cta}`);
  if (focusLink) {
    requestAnimationFrame(() => el.crtToastLink?.focus({ preventScroll: true }));
  }
}

function closeCrtToast() {
  if (!el.crtToast) return;
  state.crtToastOpen = false;
  el.crtToast.hidden = true;
}

/* ============================================================
   INVISIBLE ACCESSIBLE HIT-TARGET LAYER (#world-hit-layer)
   ============================================================ */
function createHitElement({ id, tag = 'button', label, href = '', newTab = false, dragType = '', onClick }) {
  const node = document.createElement(tag);
  node.className = 'hit-target';
  node.dataset.hitId = id;
  node.hidden = true;
  node.setAttribute('aria-label', label);
  node.textContent = label;

  if (tag === 'a') {
    node.href = href;
    if (newTab) {
      node.target = '_blank';
      node.rel = 'noopener noreferrer';
    }
  } else {
    node.type = 'button';
  }

  if (dragType) {
    node.setAttribute('data-3d-drag', dragType);
    node.dataset.dragCursor = 'grab';
  }

  if (onClick) {
    node.addEventListener('click', (e) => {
      if (node.dataset.suppressClick === '1') {
        delete node.dataset.suppressClick;
        e.preventDefault();
        return;
      }
      onClick(e);
    });
  }

  return node;
}

function registerHitTarget(spec) {
  if (!el.hitLayer || !spec?.id) return null;
  const existing = hitTargetElements.get(spec.id);
  if (existing) existing.remove();
  const node = createHitElement(spec);
  el.hitLayer.appendChild(node);
  hitTargetElements.set(spec.id, node);
  return node;
}

function syncWadActionHitTarget(wadId) {
  const draft = wadId ? SCRAPBOOK_DRAFTS.find((d) => d.id === wadId) : null;
  const isLink = Boolean(draft?.repoUrl);
  registerHitTarget({
    id: 'wad-sheet-action',
    tag: isLink ? 'a' : 'button',
    href: isLink ? draft.repoUrl : '',
    newTab: isLink,
    label: isLink
      ? `View ${draft.title} repository`
      : 'Ask about Mini PCS via Airmail',
    onClick: isLink
      ? null
      : () => {
          closeWad({ instant: true });
          goToStation('contact');
        },
  });
  syncHitRects(lastHitRects);
}

function buildHitTargets() {
  if (!el.hitLayer) return;
  el.hitLayer.innerHTML = '';
  hitTargetElements.clear();

  // Act 1: 3D Print Kiosk + 3D Retro CRT PC
  registerHitTarget({
    id: 'kiosk-print',
    label: 'Tap to print Issue 04',
    onClick: () => triggerPrint(),
  });
  registerHitTarget({
    id: 'kiosk-skip-hub',
    label: 'Skip to Overhead Desk Hub',
    onClick: () => goToStation('hub'),
  });
  registerHitTarget({
    id: 'crt-pc',
    label: 'Enuhri CRT Workstation — Explore CRT Hub',
    onClick: () => openCrtToast({ focusLink: true }),
  });

  // Act 2: 3D Broadsheet links, Quick Reveal buttons, and peeking Field Notebook
  FLAGSHIPS.forEach((p) => {
    registerHitTarget({
      id: `news-repo-${p.id}`,
      tag: 'a',
      href: p.repoUrl,
      newTab: true,
      label: `View repository: ${p.title}`,
    });
    if (p.liveUrl) {
      registerHitTarget({
        id: `news-live-${p.id}`,
        tag: 'a',
        href: p.liveUrl,
        newTab: true,
        label: `${p.liveLabel || 'Launch Live App'}: ${p.title}`,
      });
    }
    registerHitTarget({
      id: `news-reveal-${p.id}`,
      label: `Quick reveal how ${p.title} was built`,
      onClick: () => scratchProject(p.id),
    });
  });
  registerHitTarget({
    id: 'book-peek',
    label: 'Open Field Notebook',
    onClick: () => openBook(),
  });

  // Act 3: Passport Seals, Diary Rows, Corner Curls, Peeking Wads
  PASSPORT_STAMPS.forEach((st) => {
    registerHitTarget({
      id: `stamp-${st.id}`,
      label: `Stamp ${st.short}: verify ${st.title} in Diary`,
      onClick: () => stampPassport(st.id),
    });
    registerHitTarget({
      id: `diary-${st.id}`,
      label: `Select Diary entry: ${st.title}`,
      onClick: () => stampPassport(st.id),
    });
  });

  registerHitTarget({
    id: 'book-curl-s1-next',
    label: 'Turn page to Spread 2: Toolkits 01 and 02',
    onClick: () => turnBookSpread(2),
  });
  registerHitTarget({
    id: 'book-curl-s2-prev',
    label: 'Turn page back to Spread 1: Passport and Diary',
    onClick: () => turnBookSpread(1),
  });
  registerHitTarget({
    id: 'book-curl-s2-next',
    label: 'Turn page to Spread 3: Toolkits 03 and 04',
    onClick: () => turnBookSpread(3),
  });
  registerHitTarget({
    id: 'book-curl-s3-prev',
    label: 'Turn page back to Spread 2: UI and Front-End',
    onClick: () => turnBookSpread(2),
  });
  registerHitTarget({
    id: 'wads-peek',
    label: 'Go to Crumpled Drafts and Clipboard',
    onClick: () => goToStation('scrapbook'),
  });

  // Act 4: 4 Crumpled Wads, Unfolded Sheet Controls, 4 Taped Clipboard Paper Pills, Peeking Airmail
  SCRAPBOOK_DRAFTS.forEach((d) => {
    registerHitTarget({
      id: `wad-${d.id}`,
      label: `Unfold ${d.title} draft sheet`,
      dragType: 'wad',
      onClick: () => openWad(d.id),
    });
  });
  registerHitTarget({
    id: 'wad-sheet-refold',
    label: 'Refold draft sheet',
    onClick: () => closeWad(),
  });
  syncWadActionHitTarget(null);

  EXPERIMENT_CLIPPINGS.forEach((c) => {
    registerHitTarget({
      id: `clip-${c.id}-open`,
      tag: 'a',
      href: c.href,
      newTab: false,
      label: `Open ${c.title}`,
    });
    if (c.repoUrl) {
      registerHitTarget({
        id: `clip-${c.id}-repo`,
        tag: 'a',
        href: c.repoUrl,
        newTab: true,
        label: `View ${c.title} source on GitHub`,
      });
    }
  });
  registerHitTarget({
    id: 'airmail-peek',
    label: 'Go to Airmail and Résumé',
    onClick: () => goToStation('contact'),
  });

  // Act 5: Envelope Open, Stationery Controls, Peeking Résumé, Peeking Printer Loop-Back
  registerHitTarget({
    id: 'act5-open-envelope',
    label: 'Open Airmail Envelope',
    onClick: () => openEnvelope(),
  });
  registerHitTarget({
    id: 'act5-email-mailto',
    tag: 'a',
    href: `mailto:${PROFILE.email}`,
    label: `Email ${PROFILE.email}`,
  });
  registerHitTarget({
    id: 'copy-email',
    label: 'Copy email address',
    onClick: () => copyEmail(),
  });
  registerHitTarget({
    id: 'act5-stamp-github',
    tag: 'a',
    href: PROFILE.githubUrl,
    newTab: true,
    label: 'GitHub profile',
  });
  registerHitTarget({
    id: 'act5-stamp-linkedin',
    tag: 'a',
    href: PROFILE.linkedinUrl,
    newTab: true,
    label: 'LinkedIn profile',
  });
  registerHitTarget({
    id: 'act5-stamp-classic',
    tag: 'a',
    href: '/',
    label: 'Classic Portfolio',
  });
  registerHitTarget({
    id: 'act5-stamp-crt',
    tag: 'a',
    href: '/explore/',
    label: 'Explore CRT Hub',
  });
  registerHitTarget({
    id: 'act5-resume-peek',
    label: 'Pull out and unfold 3D Résumé',
    onClick: () => unfoldResume(),
  });
  registerHitTarget({
    id: 'act5-printer-loop',
    label: 'Back to Print Kiosk (Station 01)',
    onClick: () => goToStation('kiosk'),
  });

  // Overhead Desk Hub: 5 Stations + 3D CRT PC
  registerHitTarget({
    id: 'hub-kiosk',
    label: 'Station 01: Print Kiosk',
    onClick: () => goToStation('kiosk'),
  });
  registerHitTarget({
    id: 'hub-newspaper',
    label: 'Station 02: The Daily Enuhri',
    onClick: () => goToStation('newspaper'),
  });
  registerHitTarget({
    id: 'hub-notebook',
    label: 'Station 03: Field Notebook',
    onClick: () => openBook(),
  });
  registerHitTarget({
    id: 'hub-scrapbook',
    label: 'Station 04: Drafts and Clipboard',
    onClick: () => goToStation('scrapbook'),
  });
  registerHitTarget({
    id: 'hub-contact',
    label: 'Station 05: Airmail and Résumé',
    onClick: () => goToStation('contact'),
  });
  registerHitTarget({
    id: 'hub-crt-pc',
    label: 'Enuhri CRT Workstation — Explore CRT Hub',
    onClick: () => openCrtToast({ focusLink: true }),
  });

  // Suppress accidental click activation after dragging a [data-3d-drag] hit-target
  // OR dragging over a .hit-target during Act 5 free-grab panning (>= 6px)
  let activeDragWatch = null;
  el.hitLayer.addEventListener('pointerdown', (e) => {
    if (state.fallbackActive) return;
    const targetBtn = e.target?.closest?.('.hit-target');
    if (!targetBtn) return;
    const isDraggable =
      targetBtn.hasAttribute('data-3d-drag') || state.activeStation === 'contact';
    if (!isDraggable) return;
    activeDragWatch = {
      el: targetBtn,
      pointerId: e.pointerId,
      sx: e.clientX,
      sy: e.clientY,
      moved: false,
    };
  });

  window.addEventListener('pointermove', (e) => {
    if (!activeDragWatch || e.pointerId !== activeDragWatch.pointerId) return;
    if (!activeDragWatch.moved && Math.hypot(e.clientX - activeDragWatch.sx, e.clientY - activeDragWatch.sy) >= 6) {
      activeDragWatch.moved = true;
    }
  }, { passive: true });

  const endDragWatch = (e) => {
    if (!activeDragWatch || (e && e.pointerId !== activeDragWatch.pointerId)) return;
    if (activeDragWatch.moved) {
      const targetEl = activeDragWatch.el;
      targetEl.dataset.suppressClick = '1';
      setTimeout(() => {
        delete targetEl.dataset.suppressClick;
      }, 80);
    }
    activeDragWatch = null;
  };
  window.addEventListener('pointerup', endDragWatch, { passive: true });
  window.addEventListener('pointercancel', endDragWatch, { passive: true });
}

function syncHitRects(rects = {}) {
  lastHitRects = rects || {};
  if (!el.hitLayer || state.fallbackActive) return;

  const vw = window.innerWidth || 1280;
  const vh = window.innerHeight || 800;
  const isTouch = vw <= 768 || Boolean(window.matchMedia?.('(pointer: coarse)').matches);
  const minSize = isTouch ? 44 : 40;

  hitTargetElements.forEach((node, id) => {
    if (id.startsWith('news-reveal-')) {
      const projId = id.slice('news-reveal-'.length);
      if (state.scratchedProjects[projId]) {
        if (!node.hidden) node.hidden = true;
        node.classList.remove('is-visible');
        return;
      }
    }

    const r =
      id === 'copy-email'
        ? (lastHitRects['copy-email'] || lastHitRects['act5-copy-email'])
        : lastHitRects[id];
    const valid =
      r &&
      r.visible &&
      r.width > 1 &&
      r.height > 1 &&
      r.left + r.width > 2 &&
      r.left < vw - 2 &&
      r.top + r.height > 2 &&
      r.top < vh - 2;

    if (!valid) {
      if (!node.hidden) node.hidden = true;
      node.classList.remove('is-visible');
      return;
    }

    const effectiveMin = id === 'copy-email' ? Math.max(44, minSize) : minSize;
    const w = Math.max(effectiveMin, Math.round(r.width));
    const h = Math.max(effectiveMin, Math.round(r.height));
    const cx = r.left + r.width * 0.5;
    const cy = r.top + r.height * 0.5;
    const left = Math.max(0, Math.min(vw - w, Math.round(cx - w * 0.5)));
    const top = Math.max(0, Math.min(vh - h, Math.round(cy - h * 0.5)));

    if (node.hidden) node.hidden = false;
    node.classList.add('is-visible');
    node.style.transform = `translate3d(${left}px, ${top}px, 0)`;
    node.style.width = `${w}px`;
    node.style.height = `${h}px`;
  });
}

/* ============================================================
   ACT 1 — KIOSK HINT & STATUS SYNC
   ============================================================ */
function setKioskScreenIdle() {
  state.printStage = 'idle';
  state.rewinding = false;
  if (el.kioskSkipAnimBtn) el.kioskSkipAnimBtn.hidden = true;
  if (el.kioskHint) el.kioskHint.textContent = 'Click screen, press the red button, or scroll down to print';
  syncScrollRail();
}

function setKioskScreenPrinting(stage) {
  state.printStage = stage;
  state.rewinding = stage === 'rewinding';
  if (stage === 'idle') {
    setKioskScreenIdle();
    return;
  }
  if (el.kioskSkipAnimBtn) {
    el.kioskSkipAnimBtn.hidden = stage === 'complete' || stage === 'done' || stage === 'rewinding';
  }
  if (el.kioskHint) {
    el.kioskHint.textContent =
      stage === 'rewinding'
        ? 'Rewinding edition back into the printer...'
        : stage === 'aerial'
          ? 'Gliding overhead onto the walnut desk...'
          : 'Printing Issue 04...';
  }
  syncScrollRail();
}

/* ============================================================
   STATION FOCUS & HUD VISIBILITY
   ============================================================ */
function applyStationFocus(stationId, meta = {}) {
  const prev = state.activeStation;
  if (prev && prev !== 'hub' && stationId === 'hub') {
    state.previousStation = prev;
  } else if (stationId !== 'hub') {
    state.previousStation = stationId;
  }

  state.activeStation = stationId;
  document.body.dataset.activeStation = stationId;

  if (stationId !== 'hub' && stationId !== 'kiosk' && state.crtToastOpen) {
    closeCrtToast();
  }

  if (el.hubHudBar) {
    el.hubHudBar.hidden = stationId !== 'hub';
  }
  if (el.kioskFooterBar) {
    el.kioskFooterBar.hidden = stationId !== 'kiosk';
  }
  if (el.mobileBookSwitcher) {
    el.mobileBookSwitcher.hidden = stationId !== 'notebook';
  }
  if (el.act4HudPill) {
    el.act4HudPill.hidden = stationId !== 'scrapbook';
  }
  if (el.act5BottomBar) {
    el.act5BottomBar.hidden = stationId !== 'contact';
  }

  if (el.pullRibbon) {
    const inHub = stationId === 'hub';
    el.pullRibbon.setAttribute('aria-expanded', String(inHub));
    if (el.pullRibbonLabel) {
      el.pullRibbonLabel.textContent = inHub ? 'Resume Station' : 'Pull for Desk Hub';
    }
  }

  if (el.miniNav) {
    el.miniNav.querySelectorAll('[data-go-station]').forEach((btn) => {
      if (btn.dataset.goStation === stationId) btn.setAttribute('aria-current', 'step');
      else btn.removeAttribute('aria-current');
    });
  }

  if (stationId === 'kiosk') {
    if (meta.printStage && meta.printStage !== 'idle') {
      setKioskScreenPrinting(meta.printStage);
    } else {
      setKioskScreenIdle();
    }
  }

  if (stationId === 'newspaper') {
    const curScroll = world?.getNewspaperScroll?.()?.target ?? state.newspaperScroll;
    state.newspaperScroll = curScroll;
  }

  if (stationId === 'notebook') {
    const worldBookOpen =
      typeof meta.bookOpen === 'boolean'
        ? meta.bookOpen
        : (world?.getDebugState?.()?.book?.openProgress ?? (state.bookOpen ? 1 : 0)) >= 0.9;
    state.bookOpen = worldBookOpen;
    updateMobileBookLabels();
  }

  if (stationId === 'scrapbook') {
    syncAct4Hud();
  }

  if (stationId === 'contact') {
    syncAct5BottomBar();
  }

  syncScrollRail();
  announce(`Focused station: ${stationId}`);
}

/* ============================================================
   STATION INTERACTIONS (Bridged cleanly to 3D CanvasTextures)
   ============================================================ */
function scratchProject(projectId) {
  if (!projectId) return false;
  if (world?.scratchProject) {
    world.scratchProject(projectId);
  }
  const wasScratched = Boolean(state.scratchedProjects[projectId]);
  state.scratchedProjects[projectId] = true;
  syncHitRects(lastHitRects);
  if (!wasScratched) {
    const proj = FLAGSHIPS.find((p) => p.id === projectId);
    announce(`Revealed build notes for ${proj?.title || projectId}`);
  }
  return true;
}

function stampPassport(stampId) {
  const st = PASSPORT_STAMPS.find((item) => item.id === stampId);
  if (!st) return false;

  state.selectedStampId = st.id;
  state.verifiedStamps.add(st.id);

  if (state.notebookSpread !== 1) {
    turnBookSpread(1);
  }

  if (world?.stampPassport) {
    const res = world.stampPassport(st.id);
    if (res && typeof res.stampVersion === 'number') {
      state.stampVersion = res.stampVersion;
    } else {
      const wVer = world?.getDebugState?.()?.book?.stampVersion;
      if (typeof wVer === 'number') state.stampVersion = wVer;
    }
  } else {
    state.stampVersion += 1;
    pushLiveStateToWorld();
    announce(
      st.status === 'pending'
        ? `Stamped PENDING on ${st.title}`
        : `Stamped PASSED ${st.verifiedDate} on ${st.title}`
    );
  }
  return true;
}

function openWad(id, opts = {}) {
  const draft = SCRAPBOOK_DRAFTS.find((d) => d.id === id);
  if (!draft) return false;
  const alreadyOpen = state.openWadId === id;
  state.openWadId = id;
  state.unfoldedWads.add(id);
  syncWadActionHitTarget(id);
  syncAct4Hud();
  if (!alreadyOpen) {
    world?.openWad3D?.(id, { instant: isReducedMotion(), ...opts });
    pushLiveStateToWorld();
    announce(`Unfolded ${draft.title} draft sheet`);
  }
  return true;
}

function closeWad(opts = {}) {
  state.openWadId = null;
  syncWadActionHitTarget(null);
  syncAct4Hud();
  world?.closeWad3D?.({ instant: isReducedMotion(), ...opts });
  pushLiveStateToWorld();
  announce('Refolded draft sheet');
  return true;
}

function tidyBoard(opts = {}) {
  if (!world?.tidyBoard) return false;
  world.tidyBoard({ instant: isReducedMotion(), ...opts });
  announce('Tidied clipboard papers back to 2 by 2 grid');
  return true;
}

function buildAct4Controls() {
  el.act4TidyBtn?.addEventListener('click', () => tidyBoard());

  if (el.act4QuickDrafts) {
    SCRAPBOOK_DRAFTS.forEach((draft) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'act4-quick-btn';
      btn.dataset.wadTrigger = draft.id;
      btn.setAttribute('aria-pressed', 'false');
      btn.textContent = draft.title;
      btn.addEventListener('click', () => {
        if (state.openWadId === draft.id) closeWad();
        else openWad(draft.id);
      });
      el.act4QuickDrafts.appendChild(btn);
    });
  }

  syncAct4Hud();
}

function buildAct3Controls() {
  document.querySelectorAll('.mob-spread-btn[data-tab-spread]').forEach((btn) => {
    btn.addEventListener('click', () => {
      turnBookSpread(Number(btn.dataset.tabSpread));
    });
  });

  document.querySelectorAll('[data-mob-side]').forEach((btn) => {
    btn.addEventListener('click', () => {
      setMobileBookSide(btn.dataset.mobSide === 'right' ? 'right' : 'left');
    });
  });

  updateMobileBookLabels();
}

function openEnvelope(opts = {}) {
  state.envelopeOpen = true;
  world?.openEnvelope3D?.({ instant: isReducedMotion(), ...opts });
  syncAct5BottomBar();
  syncScrollRail();
  pushLiveStateToWorld();
  announce('Airmail envelope opened');
  return true;
}

function unfoldResume(opts = {}) {
  if (!state.envelopeOpen) {
    state.envelopeOpen = true;
    world?.openEnvelope3D?.({ instant: true });
  }
  state.act5FocusTarget = 'resume';
  world?.unfoldResume3D?.({ instant: isReducedMotion(), ...opts });
  syncAct5BottomBar();
  syncScrollRail();
  pushLiveStateToWorld();
  announce('Unfolding 3D quarter-fold résumé beside open envelope');
  return true;
}

function refoldResume(opts = {}) {
  state.act5FocusTarget = 'letter';
  world?.refoldResume3D?.({ instant: isReducedMotion(), ...opts });
  syncAct5BottomBar();
  syncScrollRail();
  pushLiveStateToWorld();
  announce('Refolded 3D résumé back into airmail envelope');
  return true;
}

function focusAct5Target(target, opts = {}) {
  const normalized = target === 'resume' ? 'resume' : 'letter';
  state.act5FocusTarget = normalized;
  if (normalized === 'letter' && !state.envelopeOpen) {
    openEnvelope({ instant: isReducedMotion(), ...opts });
  }
  if (normalized === 'resume' && (state.resumeStage === 'hidden' || state.resumeStage === 'peeking')) {
    unfoldResume({ instant: isReducedMotion(), ...opts });
  }
  world?.focusAct5Target?.(normalized, { instant: isReducedMotion(), ...opts });
  syncAct5BottomBar();
  return normalized;
}

async function copyEmail() {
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
  world?.setEmailCopied?.(true);
  pushLiveStateToWorld();
  announce(`Copied ${PROFILE.email} to clipboard`);
  return true;
}

function buildAct5Controls() {
  el.act5FocusLetterBtn?.addEventListener('click', () => focusAct5Target('letter'));
  el.act5FocusResumeBtn?.addEventListener('click', () => focusAct5Target('resume'));
  el.act5RefoldBtn?.addEventListener('click', () => refoldResume());
  el.act5LoopPrinterBtn?.addEventListener('click', () => triggerReturnToPrinter());
  syncAct5BottomBar();
}

/* ============================================================
   ACCESSIBLE 2D WALNUT FALLBACK (Strictly when !webglActive)
   ============================================================ */
function activateFallback(reason = 'webgl-unavailable') {
  if (state.fallbackActive) return;
  state.fallbackActive = true;
  state.webglActive = false;
  document.body.classList.add('is-fallback');
  document.body.dataset.webglActive = 'false';
  if (el.worldFallback) el.worldFallback.hidden = false;

  if (el.fallbackBody && !el.fallbackBody.children.length) {
    el.fallbackBody.innerHTML = `
      <article class="fb-card">
        <h2>01–02 · The Daily Enuhri — Flagship Builds</h2>
        <div class="fb-list">
          ${FLAGSHIPS.map(
            (p) => `
            <div class="fb-item">
              <strong>${p.index} · ${p.title}</strong>
              <p>${p.subtitle}. ${p.contribution}</p>
              <div class="fb-item-links">
                <a class="news-link-btn" href="${p.repoUrl}" target="_blank" rel="noopener noreferrer">${GITHUB_MARK_SVG}<span>Repository</span></a>
                ${p.liveUrl ? `<a class="news-link-btn is-live" href="${p.liveUrl}" target="_blank" rel="noopener noreferrer">${p.liveLabel}</a>` : ''}
              </div>
            </div>`
          ).join('')}
        </div>
      </article>
      <article class="fb-card">
        <h2>03 · Developer Passport &amp; Milestones</h2>
        <div class="fb-list">
          ${PASSPORT_STAMPS.map(
            (st) => `
            <div class="fb-item">
              <strong>${st.short} · ${st.title}</strong>
              <p>${st.detail}</p>
            </div>`
          ).join('')}
        </div>
      </article>
      <article class="fb-card">
        <h2>04 · Smaller Builds &amp; Clipboard Experiments</h2>
        <div class="fb-list">
          ${SCRAPBOOK_DRAFTS.map(
            (d) => `
            <div class="fb-item">
              <strong>${d.title} (${d.tag})</strong>
              <p>${d.summary}</p>
              ${d.repoUrl ? `<a class="news-link-btn" href="${d.repoUrl}" target="_blank" rel="noopener noreferrer">${GITHUB_MARK_SVG}<span>Repository</span></a>` : ''}
            </div>`
          ).join('')}
          ${EXPERIMENT_CLIPPINGS.map(
            (c) => `
            <div class="fb-item">
              <strong>${c.tabLabel}</strong>
              <p>${c.summary}</p>
              <div class="fb-item-links">
                <a class="news-link-btn is-live" href="${c.href}">${c.cta}</a>
                ${c.repoUrl ? `<a class="news-link-btn" href="${c.repoUrl}" target="_blank" rel="noopener noreferrer">${GITHUB_MARK_SVG}<span>GitHub</span></a>` : ''}
              </div>
            </div>`
          ).join('')}
          <div class="fb-item">
            <strong>${EXPLORE_CRT.title}</strong>
            <p>${EXPLORE_CRT.summary}</p>
            <div class="fb-item-links">
              <a class="news-link-btn is-live" href="${EXPLORE_CRT.href}">${EXPLORE_CRT.cta}</a>
              <a class="news-link-btn" href="${EXPLORE_CRT.repoUrl}" target="_blank" rel="noopener noreferrer">${GITHUB_MARK_SVG}<span>GitHub</span></a>
            </div>
          </div>
        </div>
      </article>
      <article class="fb-card">
        <h2>05 · Airmail Contact &amp; Résumé</h2>
        <p>${PROFILE.name} · ${PROFILE.roleLine}</p>
        <div class="fb-item-links">
          <a class="news-link-btn is-live" href="mailto:${PROFILE.email}">${PROFILE.email}</a>
          <a class="news-link-btn" href="${PROFILE.githubUrl}" target="_blank" rel="noopener noreferrer">GitHub</a>
          <a class="news-link-btn" href="${PROFILE.linkedinUrl}" target="_blank" rel="noopener noreferrer">LinkedIn</a>
          <a class="news-link-btn" href="${PROFILE.resumePdf}" target="_blank" rel="noopener noreferrer">Open Résumé PDF ↗</a>
        </div>
      </article>
    `;
  }

  announce(`2D walnut desk fallback active (${reason})`);
}

/* ============================================================
   PUBLIC ACTIONS & WORLD WRAPPERS
   ============================================================ */
function triggerPrint() {
  if (state.fallbackActive) return false;
  if (state.activeStation !== 'kiosk') {
    world?.goToStation?.('kiosk', { instant: true });
  }
  const started = world?.triggerPrint?.();
  if (started !== false) {
    setKioskScreenPrinting('ignition');
    announce('Printing Issue 04 — The Daily Enuhri');
  }
  return Boolean(started);
}

function setWorldScroll(s, opts = {}) {
  const clamped = Math.max(0, Math.min(1, Number(s) || 0));
  state.worldScroll = clamped;
  if (world?.setWorldScroll) {
    world.setWorldScroll(clamped, opts);
  } else {
    world?.setNewspaperScroll?.(Math.min(1, clamped / 0.30), opts);
  }
  syncScrollRail();
  return clamped;
}

function triggerReturnToPrinter(opts = {}) {
  state.rewinding = true;
  if (world?.triggerReturnToPrinter) {
    world.triggerReturnToPrinter({ instant: isReducedMotion(), ...opts });
  } else {
    world?.goToStation?.('kiosk', opts);
  }
  syncScrollRail();
  announce('Rewinding edition back to Print Kiosk');
  return true;
}

function triggerReverseLoopToAct5(opts = {}) {
  if (state.fallbackActive) return false;
  if (world?.triggerReverseLoopToAct5) {
    world.triggerReverseLoopToAct5({ instant: isReducedMotion(), ...opts });
  } else {
    goToStation('contact', opts);
  }
  syncScrollRail();
  announce('Returning backward to Airmail and Résumé');
  return true;
}

function hasCompletedLoop() {
  return Boolean(world?.hasCompletedLoop || world?.getDebugState?.()?.hasCompletedLoop);
}

function isInspectOpen() {
  return Boolean(world?.isInspectOpen?.());
}

function dismissInspect(opts = {}) {
  if (!world?.dismissInspect) return false;
  const closed = world.dismissInspect(opts);
  if (closed !== false) {
    announce('Closed paper inspect view');
  }
  return Boolean(closed);
}

function setNewspaperScroll(t, opts = {}) {
  const clamped = Math.max(0, Math.min(1, Number(t) || 0));
  state.newspaperScroll = clamped;
  if (world?.setNewspaperScroll) {
    world.setNewspaperScroll(clamped, opts);
  } else {
    setWorldScroll(clamped * 0.30, opts);
  }
  syncScrollRail();
  return clamped;
}

function openBook(opts = {}) {
  world?.openBook?.(opts);
  return true;
}

function turnBookSpread(targetSpread, opts = {}) {
  const spread = Math.max(1, Math.min(3, Number(targetSpread) || 1));
  state.notebookSpread = spread;
  if (world?.turnBookSpread) {
    world.turnBookSpread(spread, opts);
  }
  updateMobileBookLabels();
  syncScrollRail();
  return spread;
}

function setMobileBookSide(side) {
  const normalized = side === 'right' ? 'right' : 'left';
  state.mobileBookSide = normalized;
  updateMobileBookLabels();
  world?.setMobileBookSide?.(normalized);
  pushLiveStateToWorld();
  return normalized;
}

function goToStation(stationId, opts = {}) {
  if (!stationId) return false;
  if (world?.goToStation) {
    world.goToStation(stationId, opts);
  } else {
    applyStationFocus(stationId);
  }
  return true;
}

function toggleHub() {
  if (state.activeStation === 'hub') {
    goToStation(state.previousStation || 'kiosk');
  } else {
    goToStation('hub');
  }
}

/* ============================================================
   GLOBAL CONTROLS, CONTINUOUS SCROLL-DETENT RAIL & QA HOOK
   ============================================================ */
function bindGlobalControls() {
  el.kioskSkipAnimBtn?.addEventListener('click', () => {
    world?.skipPrintAnimation?.();
  });

  document.querySelectorAll('[data-open-hub]').forEach((btn) =>
    btn.addEventListener('click', () => goToStation('hub'))
  );

  el.hubResumeBtn?.addEventListener('click', () => {
    goToStation(state.previousStation || 'kiosk');
  });

  document.querySelectorAll('[data-go-station]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.goStation;
      if (target === 'notebook') openBook();
      else goToStation(target);
    });
  });

  el.crtToastClose?.addEventListener('click', () => closeCrtToast());

  setupPullRibbon({
    ribbonEl: el.pullRibbon,
    onPullTrigger: () => toggleHub(),
  });

  scrollDetentRail = setupUnifiedScrollRail({
    getActiveStation: () => state.activeStation,
    isAct1Idle: () => state.activeStation === 'kiosk' && state.printStage === 'idle' && !state.rewinding,
    isPrintOrRewindBusy: () =>
      Boolean(
        state.rewinding ||
        world?.getDebugState?.()?.rewinding ||
        state.printStage === 'ignition' ||
        state.printStage === 'extrude' ||
        state.printStage === 'aerial'
      ),
    isFallbackActive: () => state.fallbackActive,
    isReducedMotion,
    getWorldScroll: () => getWorldScrollSnapshot(),
    setWorldScroll: (s) => setWorldScroll(s),
    getTotalTravelPx: () => WORLD_TOTAL_TRAVEL_PX,
    triggerPrint: () => triggerPrint(),
    triggerReturnToPrinter: ({ instant }) => triggerReturnToPrinter({ instant }),
    hasCompletedLoop,
    triggerReverseLoopToAct5: ({ instant }) => triggerReverseLoopToAct5({ instant }),
    isScratchingFoil: () => Boolean(world?.isScratchingFoil?.()),
    isInspectOpen,
    isAct4Busy: () =>
      Boolean(
        world?.isAct4Busy?.() ||
        world?.isInspectOpen?.() ||
        world?.isDraggingWad?.() ||
        world?.isDraggingTapedPaper?.() ||
        state.openWadId ||
        world?.isUnfoldedWadOpen?.()
      ),
    isResumeOpen: () =>
      Boolean(
        world?.isAct5ResumeOpen?.() ?? (state.resumeStage === 'unfolded')
      ),
    getResumePanState: () => getResumePanSnapshot(),
    panResumeBy: (dx, dy) => {
      if (world?.panAct5ResumeBy) {
        return world.panAct5ResumeBy(dy);
      }
      world?.panAct5ByPixels?.(dx, dy);
      return getResumePanSnapshot();
    },
    exitResumeToAct4: ({ instant }) => {
      refoldResume({ instant: true });
      setWorldScroll(SCROLL_BOOKMARKS.scrapbook, { instant });
    },
    exitResumeToRewind: ({ instant }) => {
      refoldResume({ instant: true });
      triggerReturnToPrinter({ instant });
    },
    railEl: el.scrollRail,
    stationLabelEl: el.railStationLabel,
    nextCapEl: el.railNextCap,
    trackEl: el.railTrack,
    thumbEl: el.railThumb,
    tensionFillEl: el.detentTensionFill,
  });

  document.addEventListener('keydown', (e) => {
    if (state.fallbackActive) return;
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    if (e.key === 'Escape') {
      if (state.crtToastOpen) {
        e.preventDefault();
        closeCrtToast();
        return;
      }
      if (isInspectOpen()) {
        e.preventDefault();
        dismissInspect();
        return;
      }
      if (state.activeStation === 'scrapbook' && state.openWadId) {
        e.preventDefault();
        closeWad();
        return;
      }
      e.preventDefault();
      toggleHub();
      return;
    }

    if (e.key.toLowerCase() === 'm') {
      e.preventDefault();
      toggleHub();
      return;
    }

    if (
      state.activeStation === 'kiosk' &&
      state.printStage === 'idle' &&
      e.key === 'Enter' &&
      !document.activeElement?.closest?.('a, button')
    ) {
      e.preventDefault();
      triggerPrint();
      return;
    }

    if (
      state.activeStation === 'contact' &&
      !state.envelopeOpen &&
      (e.key === 'Enter' || e.key === ' ') &&
      !document.activeElement?.closest?.('a, button')
    ) {
      e.preventDefault();
      openEnvelope();
      return;
    }

    if (state.activeStation === 'notebook' && state.bookOpen && !state.bookTurning) {
      if (e.key === 'ArrowRight' && state.notebookSpread < 3) {
        e.preventDefault();
        turnBookSpread(state.notebookSpread + 1);
      } else if (e.key === 'ArrowLeft' && state.notebookSpread > 1) {
        e.preventDefault();
        turnBookSpread(state.notebookSpread - 1);
      }
    }
  });
}

async function waitForFontsSafe(timeoutMs = 1200) {
  if (!document.fonts?.ready) return;
  await Promise.race([
    document.fonts.ready.catch(() => {}),
    new Promise((resolve) => setTimeout(resolve, timeoutMs)),
  ]);
}

function exposeQaDebugHook() {
  window.__paperDeskDebug = {
    get world() {
      return world;
    },
    getState: () => ({
      webglActive: state.webglActive,
      activeStation: state.activeStation,
      previousStation: state.previousStation,
      printStage: state.printStage,
      scratchedProjects: { ...state.scratchedProjects },
      verifiedStamps: Array.from(state.verifiedStamps),
      selectedStampId: state.selectedStampId,
      stampVersion: state.stampVersion,
      bookOpen: state.bookOpen,
      bookTurning: state.bookTurning,
      notebookSpread: state.notebookSpread,
      mobileBookSide: state.mobileBookSide,
      unfoldedWads: Array.from(state.unfoldedWads),
      openWadId: state.openWadId,
      envelopeOpen: state.envelopeOpen,
      resumeStage: state.resumeStage,
      act5FocusTarget: state.act5FocusTarget,
      emailCopied: state.emailCopied,
      crtToastOpen: state.crtToastOpen,
      fallbackActive: state.fallbackActive,
      newspaperScroll: world?.getNewspaperScroll?.()?.target ?? state.newspaperScroll,
      worldScroll: getWorldScrollSnapshot(),
      rewinding: Boolean(state.rewinding || world?.getDebugState?.()?.rewinding),
      resumePanState: getResumePanSnapshot(),
      detent: scrollDetentRail?.getDetentState?.() ?? null,
      world: world?.getDebugState?.() ?? null,
    }),
    goToStation,
    triggerPrint,
    triggerReturnToPrinter,
    triggerReverseLoopToAct5,
    hasCompletedLoop,
    isInspectOpen,
    dismissInspect,
    setWorldScroll,
    getWorldScroll: getWorldScrollSnapshot,
    setNewspaperScroll,
    openBook,
    turnBookSpread,
    stampPassport,
    scratchProject,
    openWad,
    closeWad,
    tidyBoard,
    setMobileBookSide,
    openEnvelope,
    unfoldResume,
    refoldResume,
    focusAct5Target,
    copyEmail,
    openCrtToast,
    closeCrtToast,
    isAct4Busy: () => Boolean(world?.isAct4Busy?.() || isInspectOpen() || state.openWadId),
    getAct5ResumePanState: getResumePanSnapshot,
    panAct5ResumeBy: (dyPx) => world?.panAct5ResumeBy?.(dyPx) ?? null,
    getDetentState: () =>
      scrollDetentRail?.getDetentState?.() ?? {
        charge: 0,
        direction: 'idle',
        mode: 'idle',
        cooldownActive: false,
        activeBoundary: null,
      },
    getAct5ResumeScreenRect: () => world?.getAct5ResumeScreenRect?.() ?? null,
    getHitTargets: () => {
      const out = {};
      hitTargetElements.forEach((node, id) => {
        const rect = node.getBoundingClientRect();
        out[id] = {
          visible: !node.hidden && node.classList.contains('is-visible'),
          left: Math.round(rect.left),
          top: Math.round(rect.top),
          width: Math.round(rect.width),
          height: Math.round(rect.height),
        };
      });
      return out;
    },
  };
}

async function boot() {
  buildHitTargets();
  buildAct3Controls();
  buildAct4Controls();
  buildAct5Controls();
  bindGlobalControls();
  exposeQaDebugHook();

  const params = new URLSearchParams(window.location.search || '');
  if (params.get('mode') === '2d' || params.get('fallback') === '1') {
    activateFallback('explicit-2d-mode');
    return;
  }

  await waitForFontsSafe(1200);

  try {
    world = await createPaperDeskWorld({
      canvas: el.canvas,
      overlays: {},
      callbacks: {
        onStationChange: (stationId, meta) => applyStationFocus(stationId, meta),
        onPrintStageChange: (stage) => setKioskScreenPrinting(stage),
        onWorldScrollChange: (info = {}) => {
          if (typeof info.smooth === 'number') state.worldScroll = info.smooth;
          else if (typeof info.target === 'number') state.worldScroll = info.target;
          if (typeof info.openProgress === 'number') state.bookOpen = info.openProgress >= 0.9;
          if (typeof info.spread === 'number') {
            state.notebookSpread = Math.max(1, Math.min(3, info.spread));
            updateMobileBookLabels();
          }
          syncScrollRail();
        },
        onBookOpenChange: (openProgress, isOpen) => {
          state.bookOpen = Boolean(isOpen);
          syncScrollRail();
        },
        onBookTurnState: ({ turning, spread }) => {
          state.bookTurning = Boolean(turning);
          if (typeof spread === 'number' && !Number.isNaN(spread)) {
            state.notebookSpread = Math.max(1, Math.min(3, spread));
            updateMobileBookLabels();
          }
          syncScrollRail();
        },
        onScratchChange: ({ id, revealed, scratchedProjects } = {}) => {
          const prev = id ? Boolean(state.scratchedProjects[id]) : false;
          if (scratchedProjects) {
            state.scratchedProjects = { ...state.scratchedProjects, ...scratchedProjects };
          } else if (id && revealed) {
            state.scratchedProjects[id] = true;
          }
          syncHitRects(lastHitRects);
          if (id && revealed && !prev) {
            const proj = FLAGSHIPS.find((p) => p.id === id);
            announce(`Revealed build notes for ${proj?.title || id}`);
          }
        },
        onStampVerify: ({ id, stampId, verifiedStamps, selectedStampId, stampVersion } = {}) => {
          const targetId = stampId || id;
          if (Array.isArray(verifiedStamps)) {
            state.verifiedStamps = new Set(verifiedStamps);
          } else if (targetId) {
            state.verifiedStamps.add(targetId);
          }
          if (selectedStampId || targetId) {
            state.selectedStampId = selectedStampId || targetId;
          }
          if (typeof stampVersion === 'number') {
            state.stampVersion = stampVersion;
          } else {
            state.stampVersion += 1;
          }
          const st = PASSPORT_STAMPS.find((item) => item.id === (selectedStampId || targetId));
          if (st) {
            announce(
              st.status === 'pending'
                ? `Stamped PENDING on ${st.title}`
                : `Stamped PASSED ${st.verifiedDate} on ${st.title}`
            );
          }
        },
        onAct4WadChange: (info = {}) => {
          const nextId = info.openWadId || null;
          if (nextId !== state.openWadId) {
            state.openWadId = nextId;
            if (nextId) state.unfoldedWads.add(nextId);
            syncWadActionHitTarget(nextId);
            syncAct4Hud();
          }
        },
        onAct5StateChange: (info = {}) => {
          if (typeof info.envelopeOpen === 'boolean') {
            state.envelopeOpen = info.envelopeOpen;
          }
          if (typeof info.resumeStage === 'string') {
            state.resumeStage = info.resumeStage;
            if (info.resumeStage === 'unfolded') {
              state.act5FocusTarget = 'resume';
            } else if (info.resumeStage === 'peeking' || info.resumeStage === 'hidden') {
              state.act5FocusTarget = 'letter';
            }
          }
          if (typeof info.emailCopied === 'boolean' && info.emailCopied) {
            state.emailCopied = true;
          }
          syncAct5BottomBar();
          syncScrollRail();
        },
        onLinkClick: ({ url, newTab } = {}) => {
          if (!url) return;
          if (newTab) {
            window.open(url, '_blank', 'noopener,noreferrer');
          } else {
            window.location.assign(url);
          }
        },
        onHitRects: (rects) => syncHitRects(rects),
        onPropClick: (propId, extra = {}) => {
          if (propId === 'crt-pc' || propId === 'crt') {
            openCrtToast({ focusLink: false });
          } else if (propId === 'copy-email') {
            copyEmail();
          } else if (propId === 'hub') {
            goToStation('hub');
          } else if (propId === 'kiosk' || propId === 'print-button') {
            if (state.activeStation === 'kiosk' && state.printStage === 'idle') triggerPrint();
            else goToStation('kiosk');
          } else if (propId === 'newspaper') {
            goToStation('newspaper');
          } else if (propId === 'book' || propId === 'notebook') {
            openBook();
          } else if (propId === 'wad' || propId === 'wads' || propId === 'scrapbook') {
            if (state.activeStation !== 'scrapbook') {
              goToStation('scrapbook');
            } else {
              const wadId = extra?.wadId || extra?.id;
              if (wadId && state.openWadId !== wadId) openWad(wadId);
            }
          } else if (propId === 'clipboard') {
            if (state.activeStation !== 'scrapbook') goToStation('scrapbook');
          } else if (propId === 'airmail' || propId === 'contact') {
            if (state.activeStation !== 'contact') {
              goToStation('contact');
            } else if (extra?.part === 'resume') {
              if (state.resumeStage === 'peeking') unfoldResume();
              else if (state.resumeStage === 'unfolded') focusAct5Target('resume');
              else if (!state.envelopeOpen) openEnvelope();
            } else if (extra?.part === 'envelope') {
              if (!state.envelopeOpen) openEnvelope();
              else focusAct5Target('letter');
            } else {
              if (!state.envelopeOpen) openEnvelope();
              else if (state.resumeStage === 'peeking') unfoldResume();
            }
          }
        },
        onFallbackRequired: (reason) => activateFallback(reason),
      },
      initialData: {
        profile: PROFILE,
        flagships: FLAGSHIPS,
        stamps: PASSPORT_STAMPS,
        drafts: SCRAPBOOK_DRAFTS,
        clippings: EXPERIMENT_CLIPPINGS,
        exploreCrt: EXPLORE_CRT,
      },
    });

    document.body.dataset.webglActive = 'true';
    pushLiveStateToWorld();
    applyStationFocus('kiosk');

    let resizeTimer = null;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        syncHitRects(lastHitRects);
      }, 100);
    });
  } catch (err) {
    console.warn('Paper Desk 3D World fallback activated:', err);
    activateFallback('world-init-error');
  }
}

boot();
