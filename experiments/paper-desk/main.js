// Paper Desk 3D World — Pass 1 Main Surface & Interaction Controller
// Connects ONE persistent Three.js warm dark walnut table canvas (world-scene.js)
// with GPU-projected live interactive DOM planes, zero expensive CSS filters,
// smooth reversible Act 2 scrolling, 3D book spreads, shaking wads, and real 3D Overhead Hub.

import {
  PROFILE,
  FLAGSHIPS,
  PASSPORT_STAMPS,
  NOTEBOOK_PAGES,
  SCRAPBOOK_DRAFTS,
  EXPERIMENT_CLIPPINGS,
} from './desk-data.js';
import {
  createPaperGrainDataUri,
  setupScratchOff,
  setupPullRibbon,
  setupAct2ScrollConductor,
} from './paper-physics.js';
import { createPaperDeskWorld } from './world-scene.js';

function formatTodaySealDate() {
  const now = new Date();
  const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  return `${months[now.getMonth()]} ${now.getDate()}, ${now.getFullYear()}`;
}

const state = {
  activeStation: 'kiosk',
  previousStation: 'kiosk',
  printStage: 'idle',
  scratchedProjects: { kuro: false, 'udm-radar': false, studyquest: false },
  verifiedStamps: new Set(),
  selectedStampId: null,
  bookOpen: false,
  bookTurning: false,
  notebookSpread: 1,
  mobileBookSide: 'left',
  unfoldedWads: new Set(),
  openWadId: null,
  envelopeOpen: false,
  emailCopied: false,
  fallbackActive: false,
  newspaperScroll: 0,
  newspaperMetrics: { width: 840, height: 1960 },
};

const el = {
  canvas: document.getElementById('paper-desk-canvas'),
  domLayer: document.getElementById('world-dom-layer'),
  live: document.getElementById('desk-live'),
  pullRibbon: document.getElementById('desk-pull-ribbon'),
  pullRibbonLabel: document.getElementById('pull-ribbon-label'),
  miniNav: document.getElementById('act-mini-nav'),
  hubHudBar: document.getElementById('hub-hud-bar'),
  hubResumeBtn: document.getElementById('hub-resume-btn'),
  kioskFooterBar: document.getElementById('kiosk-footer-bar'),
  kioskHint: document.getElementById('kiosk-hint-text'),
  kioskSkipAnimBtn: document.getElementById('kiosk-skip-anim-btn'),
  act2ScrollRail: document.getElementById('act2-scroll-rail'),
  act2RailTrack: document.getElementById('act2-rail-track'),
  act2RailThumb: document.getElementById('act2-rail-thumb'),
  mobileBookSwitcher: document.getElementById('mobile-book-switcher'),
  mobSideLeft: document.getElementById('mob-side-left'),
  mobSideRight: document.getElementById('mob-side-right'),
  // Projected overlays passed directly to createPaperDeskWorld
  kioskScreenEl: document.getElementById('kiosk-screen-overlay'),
  newspaperEl: document.getElementById('projected-newspaper-plane'),
  bookSpreadEl: document.getElementById('projected-book-plane'),
  bookCtaEl: document.getElementById('book-peek-badge'),
  wadsCtaEl: document.getElementById('wads-peek-badge'),
  hubTagsContainer: document.getElementById('hub-projected-tags'),
  act4El: document.getElementById('projected-act4-plane'),
  act5El: document.getElementById('projected-act5-plane'),
  // Act 1 internals
  crtHeadline: document.getElementById('crt-headline'),
  crtSubline: document.getElementById('crt-subline'),
  crtStatusText: document.getElementById('crt-status-text'),
  crtStatusDot: document.getElementById('crt-status-dot'),
  crtActions: document.getElementById('crt-actions'),
  kioskPrintBtn: document.getElementById('kiosk-print-btn'),
  kioskSkipHubBtn: document.getElementById('kiosk-skip-hub-btn'),
  // Act 2 internals
  broadsheetArticles: document.getElementById('broadsheet-articles'),
  // Act 3 internals
  passportStampField: document.getElementById('passport-stamp-field'),
  diaryList: document.getElementById('diary-entries-list'),
  diaryVerifiedCount: document.getElementById('diary-verified-count'),
  nbPage3Content: document.getElementById('nb-page-3-content'),
  nbPage4Content: document.getElementById('nb-page-4-content'),
  nbPage5Content: document.getElementById('nb-page-5-content'),
  nbPage6Content: document.getElementById('nb-page-6-content'),
  // Act 4 internals
  act4WadPills: document.getElementById('act4-wad-pills'),
  act4WadEmpty: document.getElementById('act4-wad-empty'),
  crumpledSheetCard: document.getElementById('crumpled-sheet-card'),
  wadSheetContent: document.getElementById('wad-sheet-content'),
  wadsCounterPill: document.getElementById('wads-counter-pill'),
  clipboardList: document.getElementById('clipboard-experiments-list'),
  act4ToAirmailBtn: document.getElementById('act4-to-airmail-btn'),
  // Act 5 internals
  openEnvelopeBtn: document.getElementById('open-envelope-btn'),
  envClosedFront: document.getElementById('envelope-closed-front'),
  envOpenLetter: document.getElementById('envelope-open-letter'),
  copyEmailBtn: document.getElementById('copy-email-btn'),
  copyEmailLabel: document.getElementById('copy-email-label'),
  envPostmark: document.getElementById('env-postmark'),
  // Hub tag status spans
  hubMetaNews: document.getElementById('hub-tag-meta-newspaper'),
  hubMetaNote: document.getElementById('hub-tag-meta-notebook'),
  hubMetaScrap: document.getElementById('hub-tag-meta-scrapbook'),
  hubMetaContact: document.getElementById('hub-tag-meta-contact'),
  // Fallback
  worldFallback: document.getElementById('world-fallback'),
  fallbackBody: document.getElementById('fallback-stations-body'),
};

let world = null;
const scratchControllers = new Map();
let act2ScrollConductor = null;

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
    emailCopied: state.emailCopied,
    mobileBookSide: state.mobileBookSide,
  };
}

function pushLiveStateToWorld() {
  world?.syncLiveState?.(getLiveStateSnapshot());
}

function syncHubTagText() {
  const scratchedCount = Object.values(state.scratchedProjects).filter(Boolean).length;
  if (el.hubMetaNews) el.hubMetaNews.textContent = `${scratchedCount}/3 scratched`;

  const verifiedCount = state.verifiedStamps.size;
  if (el.hubMetaNote) el.hubMetaNote.textContent = `${verifiedCount}/5 verified`;

  const unfoldedCount = state.unfoldedWads.size;
  if (el.hubMetaScrap) el.hubMetaScrap.textContent = `${unfoldedCount}/4 unfolded`;

  if (el.hubMetaContact) {
    el.hubMetaContact.textContent = state.emailCopied
      ? 'COPIED ✓ · PDF'
      : state.envelopeOpen
        ? 'Envelope open · PDF'
        : 'Contact & PDF';
  }
}

/* ============================================================
   ACT 1 — CRT SCREEN COPY & STATUS SYNC
   ============================================================ */
function setKioskScreenIdle() {
  state.printStage = 'idle';
  if (el.crtHeadline) el.crtHeadline.textContent = PROFILE.shortName;
  if (el.crtSubline) el.crtSubline.textContent = PROFILE.roleLine;
  if (el.crtStatusText) el.crtStatusText.textContent = 'READY';
  if (el.crtStatusDot) el.crtStatusDot.style.background = '#68E0B4';
  if (el.crtActions) el.crtActions.hidden = false;
  if (el.kioskSkipAnimBtn) el.kioskSkipAnimBtn.hidden = true;
  if (el.kioskHint) el.kioskHint.textContent = 'Click screen, press the red button, or scroll down to print';
}

function setKioskScreenPrinting(stage) {
  state.printStage = stage;
  if (stage === 'idle') {
    setKioskScreenIdle();
    return;
  }
  if (el.crtActions) el.crtActions.hidden = true;
  if (el.kioskSkipAnimBtn) el.kioskSkipAnimBtn.hidden = stage === 'complete';
  if (el.crtStatusText) el.crtStatusText.textContent = 'PRINTING';
  if (el.crtStatusDot) el.crtStatusDot.style.background = '#F4B956';
  if (el.crtHeadline) {
    el.crtHeadline.textContent =
      stage === 'extrude'
        ? 'FEEDING NEWSPRINT...'
        : stage === 'aerial'
          ? 'ALIGNING BROADSHEET...'
          : 'PRINTING ISSUE 04...';
  }
  if (el.crtSubline) el.crtSubline.textContent = 'The Daily Enuhri · Manila Interactive Edition';
  if (el.kioskHint) {
    el.kioskHint.textContent =
      stage === 'aerial' ? 'Gliding overhead onto the walnut desk...' : 'Printing Issue 04...';
  }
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

  const planes = {
    kiosk: el.kioskScreenEl,
    newspaper: el.newspaperEl,
    notebook: el.bookSpreadEl,
    scrapbook: el.act4El,
    contact: el.act5El,
  };

  Object.entries(planes).forEach(([id, node]) => {
    if (!node) return;
    node.classList.toggle('is-active', id === stationId);
  });

  if (el.hubTagsContainer) {
    el.hubTagsContainer.classList.toggle('is-active', stationId === 'hub');
  }
  if (el.hubHudBar) {
    el.hubHudBar.hidden = stationId !== 'hub';
  }
  if (el.kioskFooterBar) {
    el.kioskFooterBar.hidden = stationId !== 'kiosk';
  }
  if (el.act2ScrollRail) {
    el.act2ScrollRail.hidden = stationId !== 'newspaper';
  }
  if (el.mobileBookSwitcher) {
    el.mobileBookSwitcher.hidden = stationId !== 'notebook';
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
    requestAnimationFrame(() => {
      scratchControllers.forEach((ctrl) => ctrl.repaintIfPristine());
      const curScroll = world?.getNewspaperScroll?.()?.target ?? state.newspaperScroll;
      state.newspaperScroll = curScroll;
      act2ScrollConductor?.syncRailVisual(curScroll);
    });
  }

  if (stationId === 'notebook') {
    const worldBookOpen =
      typeof meta.bookOpen === 'boolean'
        ? meta.bookOpen
        : (world?.getDebugState?.()?.book?.openProgress ?? (state.bookOpen ? 1 : 0)) >= 0.9;
    state.bookOpen = worldBookOpen;
    el.bookSpreadEl?.classList.toggle('is-book-closed', !worldBookOpen);
    updateMobileBookLabels();
  }

  if (stationId === 'hub') {
    syncHubTagText();
  }

  announce(`Focused station: ${stationId}`);
}

/* ============================================================
   ACT 2 — BROADSHEET ("THE DAILY ENUHRI") & SCRATCH-OFF FOIL
   ============================================================ */
function buildBroadsheet() {
  if (!el.broadsheetArticles) return;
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
        syncHubTagText();
        pushLiveStateToWorld();
        announce(`Revealed build notes for ${p.title}`);
      },
    });
    scratchControllers.set(p.id, ctrl);
  });

  el.broadsheetArticles.appendChild(frag);
}

function scratchProject(projectId) {
  const ctrl = scratchControllers.get(projectId);
  if (!ctrl) return false;
  ctrl.revealInstant();
  return true;
}

function syncNewspaperMetrics() {
  if (!el.newspaperEl) return;
  const w = Math.max(280, Math.round(el.newspaperEl.offsetWidth || 840));
  const h = Math.max(960, Math.round(el.newspaperEl.offsetHeight || 1960));
  state.newspaperMetrics = { width: w, height: h };
  world?.syncNewspaperMetrics?.(w, h);
}

/* ============================================================
   ACT 3 — AGED PASSPORT, DIARY, LEAF-BOUND TABS & 3D SPREADS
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

function renderToolkitPage(container, pageData, toneClass = '') {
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
}

function applySpreadDom(spreadNum) {
  const spread = Math.max(1, Math.min(3, Number(spreadNum) || 1));
  state.notebookSpread = spread;
  if (el.bookSpreadEl) {
    el.bookSpreadEl.dataset.spread = String(spread);
    el.bookSpreadEl.querySelectorAll('[data-spread-view]').forEach((view) => {
      const isMatch = Number(view.dataset.spreadView) === spread;
      view.classList.toggle('is-spread-active', isMatch);
      view.setAttribute('aria-hidden', String(!isMatch));
    });
  }

  document.querySelectorAll('[data-tab-spread]').forEach((tab) => {
    if (Number(tab.dataset.tabSpread) === spread) tab.setAttribute('aria-current', 'page');
    else tab.removeAttribute('aria-current');
  });

  updateMobileBookLabels();
}

function stampPassport(stampId) {
  const st = PASSPORT_STAMPS.find((item) => item.id === stampId);
  if (!st) return false;

  const todayLabel = formatTodaySealDate();
  state.selectedStampId = st.id;
  const isNew = !state.verifiedStamps.has(st.id);
  state.verifiedStamps.add(st.id);

  if (state.notebookSpread !== 1) {
    turnBookSpread(1);
  }

  el.passportStampField?.querySelectorAll('.visa-stamp-btn').forEach((btn) =>
    btn.classList.toggle('is-active', btn.dataset.stampId === st.id)
  );
  el.diaryList?.querySelectorAll('.diary-entry').forEach((row) =>
    row.classList.toggle('is-selected', row.dataset.diaryId === st.id)
  );

  if (isNew) {
    const slot = el.diaryList?.querySelector(`[data-slot-id="${st.id}"]`);
    if (slot) {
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
  }

  if (el.diaryVerifiedCount) {
    el.diaryVerifiedCount.textContent = `${state.verifiedStamps.size} / ${PASSPORT_STAMPS.length} verified`;
  }
  syncHubTagText();
  pushLiveStateToWorld();

  announce(
    st.status === 'pending'
      ? `Stamped PENDING ${todayLabel} on ${st.title}`
      : `Stamped PASSED ${st.verifiedDate} on ${st.title}`
  );
  return true;
}

function buildPassportAndDiary() {
  renderToolkitPage(el.nbPage3Content, NOTEBOOK_PAGES.ui);
  renderToolkitPage(el.nbPage4Content, NOTEBOOK_PAGES.frontend);
  renderToolkitPage(el.nbPage5Content, NOTEBOOK_PAGES.qa, 'tone-qa');
  renderToolkitPage(el.nbPage6Content, NOTEBOOK_PAGES.systems, 'tone-sys');

  PASSPORT_STAMPS.forEach((st, idx) => {
    const variedOpacity = st.opacity ?? [0.86, 0.78, 0.90, 0.74, 0.82][idx % 5];

    if (el.passportStampField) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `visa-stamp-btn shape-${st.shape}`;
      btn.dataset.stampId = st.id;
      btn.style.transform = `rotate(${st.tilt}deg)`;
      btn.style.opacity = String(variedOpacity);
      btn.setAttribute('aria-label', `${st.short} stamp — click to verify in Journey Diary`);
      btn.innerHTML = buildPassportStampSvg(st);
      btn.addEventListener('click', () => stampPassport(st.id));
      el.passportStampField.appendChild(btn);
    }

    if (el.diaryList) {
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
    }
  });

  // Bind leaf-bound index tabs & mobile spread jump buttons
  document.querySelectorAll('[data-tab-spread]').forEach((btn) => {
    btn.addEventListener('click', () => {
      turnBookSpread(Number(btn.dataset.tabSpread));
    });
  });

  // Bind peeled bottom-right / bottom-left dog-ear curl buttons (click or drag >= 36px)
  document.querySelectorAll('[data-curl-target]').forEach((btn) => {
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
        turnBookSpread(targetSpread);
      }
    });
    btn.addEventListener('pointerup', () => { down = false; });
    btn.addEventListener('pointercancel', () => { down = false; });
    btn.addEventListener('click', () => {
      if (!dragged) turnBookSpread(targetSpread);
      dragged = false;
    });
  });

  // Mobile Left/Right single-page switcher
  document.querySelectorAll('[data-mob-side]').forEach((btn) => {
    btn.addEventListener('click', () => {
      setMobileBookSide(btn.dataset.mobSide === 'right' ? 'right' : 'left');
    });
  });

  applySpreadDom(1);
}

/* ============================================================
   ACT 4 — CRUMPLED DRAFTS SHEET & WOODEN CLIPBOARD EXPERIMENTS
   ============================================================ */
function buildMiniCrtSvg() {
  return `
    <svg viewBox="0 0 180 96" fill="none" aria-hidden="true">
      <rect x="0" y="0" width="180" height="96" fill="#151A20"/>
      <rect x="34" y="10" width="112" height="58" rx="9" fill="#DDD3C1" stroke="#8C7E66" stroke-width="1.5"/>
      <rect x="44" y="17" width="92" height="44" rx="5" fill="#1B2028"/>
      <rect x="49" y="21" width="82" height="36" rx="4" fill="#141C18"/>
      <text x="90" y="38" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="7.5" font-weight="600" fill="#F7E3B5">ENUHRI CRT</text>
      <text x="90" y="48" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="5.6" fill="#68E0B4">3D / 2D SHELL</text>
      <rect x="42" y="68" width="96" height="19" rx="3" fill="#C9BCA6" stroke="#8C7E66" stroke-width="1.4"/>
      <rect x="52" y="74" width="52" height="6" rx="2" fill="#12161C"/>
      <rect x="116" y="73" width="11" height="8" rx="2" fill="#B8322A"/>
    </svg>`;
}

function openWad(id) {
  const draft = SCRAPBOOK_DRAFTS.find((d) => d.id === id);
  if (!draft) return false;

  state.openWadId = id;
  state.unfoldedWads.add(id);

  el.act4WadPills?.querySelectorAll('[data-wad-trigger]').forEach((btn) => {
    const isSel = btn.dataset.wadTrigger === id;
    btn.classList.toggle('is-selected', isSel);
    btn.classList.toggle('is-unfolded-once', state.unfoldedWads.has(btn.dataset.wadTrigger));
    const statusSpan = btn.querySelector('.wad-pill-status');
    if (statusSpan) {
      statusSpan.textContent = isSel ? 'Open' : state.unfoldedWads.has(btn.dataset.wadTrigger) ? 'Read' : 'Unfold';
    }
  });

  if (el.wadsCounterPill) {
    el.wadsCounterPill.textContent = `Unfolded: ${state.unfoldedWads.size} / ${SCRAPBOOK_DRAFTS.length}`;
  }

  if (el.wadSheetContent) {
    el.wadSheetContent.innerHTML = `
      <div class="wad-sheet-head">
        <div>
          <span class="draft-card-tag">${draft.tag}</span>
          <h3 id="wad-sheet-title">${draft.title}</h3>
        </div>
        <button type="button" class="desk-btn-secondary is-compact" id="refold-wad-btn">Refold</button>
      </div>
      ${draft.image ? `<img class="draft-card-img" src="${draft.image}" alt="${draft.imageAlt}" loading="eager" draggable="false">` : ''}
      <p>${draft.summary}</p>
      <p class="draft-card-note">${draft.note}</p>
      <div class="draft-actions">
        ${
          draft.repoUrl
            ? `<a class="desk-btn-primary is-compact" href="${draft.repoUrl}" target="_blank" rel="noopener noreferrer">View repository</a>`
            : `<button type="button" class="desk-btn-primary is-compact" data-jump-contact>Ask via Airmail</button>`
        }
      </div>`;

    el.wadSheetContent.querySelector('#refold-wad-btn')?.addEventListener('click', closeWad);
    el.wadSheetContent.querySelector('[data-jump-contact]')?.addEventListener('click', () => {
      closeWad();
      goToStation('contact');
    });
  }

  if (el.act4WadEmpty) el.act4WadEmpty.hidden = true;
  if (el.crumpledSheetCard) el.crumpledSheetCard.hidden = false;

  syncHubTagText();
  pushLiveStateToWorld();
  announce(`Unfolded ${draft.title} draft sheet`);
  return true;
}

function closeWad() {
  state.openWadId = null;
  if (el.crumpledSheetCard) el.crumpledSheetCard.hidden = true;
  if (el.act4WadEmpty) el.act4WadEmpty.hidden = false;
  el.act4WadPills?.querySelectorAll('[data-wad-trigger]').forEach((btn) => {
    btn.classList.remove('is-selected');
    const statusSpan = btn.querySelector('.wad-pill-status');
    if (statusSpan) {
      statusSpan.textContent = state.unfoldedWads.has(btn.dataset.wadTrigger) ? 'Read' : 'Unfold';
    }
  });
  pushLiveStateToWorld();
  announce('Refolded draft sheet');
}

function buildAct4Surface() {
  if (el.act4WadPills) {
    SCRAPBOOK_DRAFTS.forEach((draft) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'wad-pill-btn';
      btn.dataset.wadTrigger = draft.id;
      btn.innerHTML = `<span>${draft.wadLabel}</span><span class="wad-pill-status">Unfold</span>`;
      btn.addEventListener('click', () => openWad(draft.id));
      el.act4WadPills.appendChild(btn);
    });
  }

  if (el.clipboardList) {
    EXPERIMENT_CLIPPINGS.forEach((item) => {
      const li = document.createElement('li');
      li.className = 'clipboard-exp-row';
      const mediaHtml = item.isCrtBadge
        ? buildMiniCrtSvg()
        : `<img src="${item.image}" alt="${item.imageAlt}" width="152" height="96" loading="eager" decoding="async" draggable="false">`;
      li.innerHTML = `
        <div class="clipboard-exp-thumb">${mediaHtml}</div>
        <div class="clipboard-exp-info">
          <span>${item.tag}</span>
          <strong>${item.title}</strong>
          <p>${item.summary}</p>
        </div>
        <a class="clipboard-exp-link" href="${item.href}">${item.cta}</a>`;
      el.clipboardList.appendChild(li);
    });
  }

  el.act4ToAirmailBtn?.addEventListener('click', () => goToStation('contact'));
}

/* ============================================================
   ACT 5 — AIRMAIL ENVELOPE & RÉSUMÉ ACTIONS
   ============================================================ */
function openEnvelope() {
  if (state.envelopeOpen) return true;
  state.envelopeOpen = true;
  if (el.envClosedFront) el.envClosedFront.hidden = true;
  if (el.envOpenLetter) el.envOpenLetter.hidden = false;
  syncHubTagText();
  pushLiveStateToWorld();
  announce('Airmail envelope opened');
  return true;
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
  if (el.copyEmailLabel) el.copyEmailLabel.textContent = 'Copied ✓';
  if (el.envPostmark) {
    el.envPostmark.hidden = false;
    el.envPostmark.setAttribute('aria-hidden', 'false');
  }
  syncHubTagText();
  pushLiveStateToWorld();
  announce(`Copied ${PROFILE.email} to clipboard`);
  return true;
}

function buildAct5Surface() {
  el.openEnvelopeBtn?.addEventListener('click', openEnvelope);
  el.copyEmailBtn?.addEventListener('click', copyEmail);
}

/* ============================================================
   ACCESSIBLE 2D WALNUT FALLBACK (WebGL Failure / Lost Only)
   ============================================================ */
function activateFallback(reason = 'webgl-unavailable') {
  if (state.fallbackActive) return;
  state.fallbackActive = true;
  document.body.classList.add('is-fallback');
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
                <a class="news-link-btn" href="${p.repoUrl}" target="_blank" rel="noopener noreferrer">Repository</a>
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
        <h2>04 · Smaller Builds &amp; Hub Experiments</h2>
        <div class="fb-list">
          ${SCRAPBOOK_DRAFTS.map(
            (d) => `
            <div class="fb-item">
              <strong>${d.title} (${d.tag})</strong>
              <p>${d.summary}</p>
              ${d.repoUrl ? `<a class="news-link-btn" href="${d.repoUrl}" target="_blank" rel="noopener noreferrer">Repository</a>` : ''}
            </div>`
          ).join('')}
          ${EXPERIMENT_CLIPPINGS.map(
            (c) => `
            <div class="fb-item">
              <strong>${c.title}</strong>
              <p>${c.summary}</p>
              <a class="news-link-btn is-live" href="${c.href}">${c.cta}</a>
            </div>`
          ).join('')}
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

function setNewspaperScroll(t, opts = {}) {
  const clamped = Math.max(0, Math.min(1, Number(t) || 0));
  state.newspaperScroll = clamped;
  world?.setNewspaperScroll?.(clamped, opts);
  act2ScrollConductor?.syncRailVisual(clamped);
  return clamped;
}

function openBook(opts = {}) {
  world?.openBook?.(opts);
  return true;
}

function turnBookSpread(targetSpread, opts = {}) {
  const spread = Math.max(1, Math.min(3, Number(targetSpread) || 1));
  if (world?.turnBookSpread) {
    world.turnBookSpread(spread, opts);
  } else {
    applySpreadDom(spread);
  }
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
   GLOBAL CONTROLS, GESTURES & QA TELEMETRY HOOK
   ============================================================ */
function bindGlobalControls() {
  el.kioskPrintBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    triggerPrint();
  });
  el.kioskPrintBtn?.addEventListener('pointerenter', () => world?.setHoverPrint?.(true));
  el.kioskPrintBtn?.addEventListener('pointerleave', () => world?.setHoverPrint?.(false));

  el.kioskSkipHubBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    goToStation('hub');
  });

  el.kioskScreenEl?.addEventListener('click', (e) => {
    if (e.target.closest('#kiosk-skip-hub-btn') || e.target.closest('#kiosk-print-btn')) return;
    triggerPrint();
  });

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

  document.querySelectorAll('[data-hub-tag]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.hubTag;
      if (target === 'notebook') openBook();
      else goToStation(target);
    });
  });

  el.bookCtaEl?.addEventListener('click', () => openBook());
  el.wadsCtaEl?.addEventListener('click', () => goToStation('scrapbook'));

  setupPullRibbon({
    ribbonEl: el.pullRibbon,
    onPullTrigger: () => toggleHub(),
  });

  act2ScrollConductor = setupAct2ScrollConductor({
    isAct2Active: () => state.activeStation === 'newspaper',
    isAct1Idle: () => state.activeStation === 'kiosk' && state.printStage === 'idle',
    isFallbackActive: () => state.fallbackActive,
    getScrollTarget: () => world?.getNewspaperScroll?.()?.target ?? state.newspaperScroll,
    setScrollTarget: (t) => setNewspaperScroll(t),
    getTravelPx: () => Math.max(960, state.newspaperMetrics.height - window.innerHeight + 220),
    triggerPrint: () => triggerPrint(),
    railEl: el.act2ScrollRail,
    trackEl: el.act2RailTrack,
    thumbEl: el.act2RailThumb,
  });

  document.addEventListener('keydown', (e) => {
    if (state.fallbackActive) return;
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    if (e.key === 'Escape') {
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

async function waitForFontsSafe(timeoutMs = 900) {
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
      activeStation: state.activeStation,
      previousStation: state.previousStation,
      printStage: state.printStage,
      scratchedProjects: { ...state.scratchedProjects },
      verifiedStamps: Array.from(state.verifiedStamps),
      selectedStampId: state.selectedStampId,
      bookOpen: state.bookOpen,
      bookTurning: state.bookTurning,
      notebookSpread: state.notebookSpread,
      mobileBookSide: state.mobileBookSide,
      unfoldedWads: Array.from(state.unfoldedWads),
      openWadId: state.openWadId,
      envelopeOpen: state.envelopeOpen,
      emailCopied: state.emailCopied,
      fallbackActive: state.fallbackActive,
      newspaperScroll: world?.getNewspaperScroll?.()?.target ?? state.newspaperScroll,
      newspaperMetrics: { ...state.newspaperMetrics },
      world: world?.getDebugState?.() ?? null,
    }),
    goToStation,
    triggerPrint,
    setNewspaperScroll,
    openBook,
    turnBookSpread,
    stampPassport,
    scratchProject,
    openWad,
    closeWad,
    setMobileBookSide,
    openEnvelope,
    copyEmail,
  };
}

async function boot() {
  // Bake 128x128 subtle static paper grain data-URI ONCE at init (zero SVG feTurbulence)
  const grainUri = createPaperGrainDataUri(128);
  if (grainUri) {
    document.documentElement.style.setProperty('--paper-grain-url', `url("${grainUri}")`);
  }

  buildBroadsheet();
  buildPassportAndDiary();
  buildAct4Surface();
  buildAct5Surface();
  bindGlobalControls();
  syncHubTagText();
  exposeQaDebugHook();

  await waitForFontsSafe(900);

  try {
    world = await createPaperDeskWorld({
      canvas: el.canvas,
      overlays: {
        kioskScreenEl: el.kioskScreenEl,
        newspaperEl: el.newspaperEl,
        bookSpreadEl: el.bookSpreadEl,
        bookCtaEl: el.bookCtaEl,
        wadsCtaEl: el.wadsCtaEl,
        hubTagsContainer: el.hubTagsContainer,
        act4El: el.act4El,
        act5El: el.act5El,
      },
      callbacks: {
        onStationChange: (stationId, meta) => applyStationFocus(stationId, meta),
        onPrintStageChange: (stage) => setKioskScreenPrinting(stage),
        onBookOpenChange: (openProgress, isOpen) => {
          state.bookOpen = Boolean(isOpen);
          el.bookSpreadEl?.classList.toggle('is-book-closed', !state.bookOpen);
        },
        onBookTurnState: ({ turning, spread }) => {
          state.bookTurning = Boolean(turning);
          el.bookSpreadEl?.classList.toggle('is-turning', state.bookTurning);
          if (typeof spread === 'number' && !Number.isNaN(spread)) {
            applySpreadDom(spread);
          }
        },
        onPropClick: (propId, extra = {}) => {
          if (propId === 'kiosk' || propId === 'print-button') {
            if (state.activeStation === 'kiosk' && state.printStage === 'idle') triggerPrint();
            else goToStation('kiosk');
          } else if (propId === 'newspaper') {
            goToStation('newspaper');
          } else if (propId === 'book' || propId === 'notebook') {
            openBook();
          } else if (propId === 'wad' || propId === 'wads' || propId === 'scrapbook') {
            if (state.activeStation !== 'scrapbook') goToStation('scrapbook');
            const wadId = extra?.wadId || extra?.id;
            if (wadId) openWad(wadId);
          } else if (propId === 'clipboard') {
            goToStation('scrapbook');
          } else if (propId === 'airmail' || propId === 'contact') {
            if (state.activeStation === 'contact' && !state.envelopeOpen) openEnvelope();
            else goToStation('contact');
          }
        },
        onFallbackRequired: (reason) => activateFallback(reason),
      },
      initialData: {
        profile: PROFILE,
        flagships: FLAGSHIPS,
        stamps: PASSPORT_STAMPS,
        notebookPages: NOTEBOOK_PAGES,
        drafts: SCRAPBOOK_DRAFTS,
        clippings: EXPERIMENT_CLIPPINGS,
      },
    });

    syncNewspaperMetrics();
    pushLiveStateToWorld();
    applyStationFocus('kiosk');

    if (document.fonts?.ready) {
      document.fonts.ready.then(() => syncNewspaperMetrics()).catch(() => {});
    }

    let resizeTimer = null;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        syncNewspaperMetrics();
        if (state.activeStation === 'newspaper') {
          scratchControllers.forEach((ctrl) => ctrl.repaintIfPristine());
        }
      }, 140);
    });
  } catch (err) {
    console.warn('Paper Desk 3D World fallback activated:', err);
    activateFallback('world-init-error');
  }
}

boot();
