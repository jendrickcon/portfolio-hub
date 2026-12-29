// Paper Desk Prototype — Iteration 2 Main Controller
// Acts 1–5 + Fixed-Height Scratch Foil + 3D Book Flip + Passport/Diary + Colliding Wads + Pannable Résumé Finale

import {
  PROFILE,
  FLAGSHIPS,
  PASSPORT_STAMPS,
  TOOLKIT_TABS,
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
  toolkitFlipped: false,
  activeToolkitTab: 'ui',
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
  // Act 3
  passportStampField: document.getElementById('passport-stamp-field'),
  diaryList: document.getElementById('diary-entries-list'),
  diaryVerifiedCount: document.getElementById('diary-verified-count'),
  nbFlipLeaf: document.getElementById('nb-flip-leaf'),
  nbFaceDiary: document.getElementById('nb-face-diary'),
  nbFaceToolkit: document.getElementById('nb-face-toolkit'),
  curlToToolkit: document.getElementById('curl-to-toolkit'),
  curlToDiary: document.getElementById('curl-to-diary'),
  toolkitTabs: document.getElementById('toolkit-tabs'),
  toolkitPanel: document.getElementById('toolkit-panel'),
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
  toolkitFlipped: state.toolkitFlipped,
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

function showAct(actId, { playBookFlip = false, scrollTop = true } = {}) {
  if (!el.acts[actId]) return;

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
    setTimeout(() => {
      commit();
      setTimeout(() => {
        el.bookFlipStage.hidden = true;
        el.bookFlipStage.setAttribute('aria-hidden', 'true');
      }, 160);
    }, 620);
    return;
  }

  commit();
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
          <img src="${p.image}" alt="${p.imageAlt}" width="640" height="400" loading="eager" decoding="async">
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

function buildPassportAndDiary() {
  const todayLabel = formatTodaySealDate();

  PASSPORT_STAMPS.forEach((st) => {
    // Left Passport: pre-existing weathered rubber stamp — NAME ONLY!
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

      // Ensure right page faces Journey Diary when clicking a Left Passport stamp
      if (state.toolkitFlipped) setToolkitFlip(false);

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

  // 4 Masking-Tape Toolkit Tabs on Face B
  const renderToolkitPanel = (tabId) => {
    const tab = TOOLKIT_TABS.find((t) => t.id === tabId) || TOOLKIT_TABS[0];
    state.activeToolkitTab = tab.id;
    el.toolkitTabs.querySelectorAll('.tape-tab-btn').forEach((b) =>
      b.setAttribute('aria-selected', String(b.dataset.tabId === tab.id))
    );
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
      </div>`;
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

  // 3D Page Flip Curl Controls (Click OR diagonal drag >= 36px)
  const setToolkitFlip = (flip) => {
    state.toolkitFlipped = flip;
    el.nbFlipLeaf.classList.toggle('is-flipped', flip);
    el.nbFaceDiary.setAttribute('aria-hidden', String(flip));
    el.nbFaceToolkit.setAttribute('aria-hidden', String(!flip));
    announce(flip ? 'Flipped page to Project-Linked Toolkit' : 'Flipped page back to Journey Diary');
  };

  const bindCurlGesture = (btn, targetFlip) => {
    let down = false;
    let sx = 0;
    let sy = 0;
    let dragged = false;
    btn.addEventListener('pointerdown', (e) => {
      down = true;
      dragged = false;
      sx = e.clientX;
      sy = e.clientY;
      btn.setPointerCapture?.(e.pointerId);
    });
    btn.addEventListener('pointermove', (e) => {
      if (!down) return;
      const dist = Math.hypot(e.clientX - sx, e.clientY - sy);
      if (dist >= 36) {
        dragged = true;
        down = false;
        setToolkitFlip(targetFlip);
      }
    });
    btn.addEventListener('pointerup', () => { down = false; });
    btn.addEventListener('pointercancel', () => { down = false; });
    btn.addEventListener('click', () => {
      if (!dragged) setToolkitFlip(targetFlip);
      dragged = false;
    });
  };

  bindCurlGesture(el.curlToToolkit, true);
  bindCurlGesture(el.curlToDiary, false);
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
      ${draft.image ? `<img class="draft-card-img" src="${draft.image}" alt="${draft.imageAlt}" loading="eager">` : ''}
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
      : `<img src="${item.image}" alt="${item.imageAlt}" width="320" height="180" loading="eager" decoding="async">`;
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
   ACT 5 — ENVELOPE -> PEEK -> EXTRACT/UNFOLD -> CAMERA FOLLOW & PAN
   ============================================================ */
function applyAct5Camera(x, y, instant = false) {
  const narrow = window.innerWidth <= 720;
  const minX = narrow ? -260 : -760;
  const maxX = narrow ? 260 : 420;
  const minY = narrow ? -680 : -460;
  const maxY = narrow ? 360 : 380;
  const cx = Math.max(minX, Math.min(maxX, x));
  const cy = Math.max(minY, Math.min(maxY, y));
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
    announce('Airmail envelope opened. Folded résumé peeking at top edge.');
  });

  const extractResume = () => {
    if (state.resumeExtracted) return;
    state.resumeExtracted = true;
    el.foldedResumePeek.hidden = true;
    el.unfoldedResumeSheet.hidden = false;

    if (isReducedMotion()) {
      el.unfoldedResumeSheet.classList.remove('is-extracting', 'is-folded');
      const narrow = window.innerWidth <= 720;
      applyAct5Camera(narrow ? 0 : -220, narrow ? -260 : 0, true);
      announce('Résumé unfolded beside email letter.');
      return;
    }

    // Step 1: start folded near envelope pocket
    el.unfoldedResumeSheet.classList.add('is-extracting', 'is-folded');
    void el.unfoldedResumeSheet.offsetWidth;

    // Step 2: slide right beside the open Email Letter + follow camera smoothly
    requestAnimationFrame(() => {
      el.unfoldedResumeSheet.classList.remove('is-extracting');
      const narrow = window.innerWidth <= 720;
      applyAct5Camera(narrow ? 0 : -220, narrow ? -290 : 0, false);
    });

    // Step 3: slowly unfold horizontal tri-fold panels once cleared from pocket
    setTimeout(() => {
      el.unfoldedResumeSheet.classList.remove('is-folded');
      announce('Résumé extracted and unfolded beside the email letter.');
    }, 520);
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

  // Free-grab desk camera panning across Résumé and nearby Email Letter
  let panning = false;
  let px = 0;
  let py = 0;
  let origX = 0;
  let origY = 0;

  el.act5Viewport.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || e.target.closest('button, a')) return;
    panning = true;
    px = e.clientX;
    py = e.clientY;
    origX = state.cam.x;
    origY = state.cam.y;
    el.act5Viewport.classList.add('is-panning');
    el.act5Viewport.setPointerCapture?.(e.pointerId);
  });

  el.act5Viewport.addEventListener('pointermove', (e) => {
    if (!panning) return;
    applyAct5Camera(origX + (e.clientX - px), origY + (e.clientY - py), true);
  });

  const endPan = () => {
    if (!panning) return;
    panning = false;
    el.act5Viewport.classList.remove('is-panning');
  };
  el.act5Viewport.addEventListener('pointerup', endPan);
  el.act5Viewport.addEventListener('pointercancel', endPan);

  // Quick camera focus buttons
  el.camFocusLetter.addEventListener('click', () => applyAct5Camera(0, 0, false));
  el.camFocusResume.addEventListener('click', () => {
    if (!state.envelopeOpen) el.openEnvelopeBtn.click();
    if (!state.resumeExtracted) {
      extractResume();
    } else {
      const narrow = window.innerWidth <= 720;
      applyAct5Camera(narrow ? 0 : -520, narrow ? -440 : 0, false);
    }
  });
  el.camResetView.addEventListener('click', () => {
    const narrow = window.innerWidth <= 720;
    applyAct5Camera(state.resumeExtracted && !narrow ? -220 : 0, 0, false);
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
