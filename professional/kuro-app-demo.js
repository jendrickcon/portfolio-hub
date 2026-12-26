// Repo-fidelity 4-tab Kuro Showcase controller (Home · Create/Studio · Episodes · AI Failover).
// Mirrors Kuro's home-screen.tsx, creation-form.tsx, kuromate-studio-panel.tsx,
// and session-episodes-screen.tsx with zero build step and zero external dependencies.

import {
  KURO_STUDIO_ART_STYLES,
  KURO_STUDIO_CASTS,
  KURO_STUDIO_BACKDROPS,
  getKuroSwatchMarkup,
  renderKuroStudioStage,
  renderKuroHostOrbLens,
} from './kuro-studio-stage.js';

const ART_IDS = Object.keys(KURO_STUDIO_ART_STYLES);
const CAST_IDS = Object.keys(KURO_STUDIO_CASTS);
const BACKDROP_IDS = Object.keys(KURO_STUDIO_BACKDROPS);

const IDLE_SPEECH_LINES = Object.freeze([
  'What should we explore today?',
  'Drop notes in Create for a local episode preview.',
  'Psst — notice the tilted K in the corner?',
  'Tap me 5 times for a quick *POOF!*',
]);

const HOME_HOST_SPECS = Object.freeze([
  { key: 'maya', name: 'Maya', accent: '#3B82F6' },
  { key: 'leo', name: 'Leo', accent: '#F59E0B' },
  { key: 'sam', name: 'Sam', accent: '#10B981' },
]);

const HOME_HOST_DESCRIPTIONS = Object.freeze({
  maya: [
    'Maya turns dense notes into stories that click.',
    'Maya connects the big picture before diving deep.',
    'Maya loves clean analogies for tricky ideas.',
    'Maya keeps every episode flowing smoothly.',
  ],
  leo: [
    'Leo asks the exact question you were thinking.',
    'Leo slows things down when a concept gets wild.',
    'Leo brings curiosity and sharp follow-ups.',
    'Leo tests big ideas with everyday examples.',
  ],
  sam: [
    'Sam pressure-tests every take and edge case.',
    'Sam spots the hidden catch others walk right past.',
    'Sam loves a friendly debate that sharpens ideas.',
    'Sam keeps the trio honest with real-world nuance.',
  ],
});

const INITIAL_HOST_COMBOS = () => ({
  maya: { artStyle: 'editorial-vector', castStyle: 'classic', backdrop: 'classic-studio', cursor: 0 },
  leo: { artStyle: 'risograph', castStyle: 'scholar', backdrop: 'classroom', cursor: 1 },
  sam: { artStyle: 'paper-cutout', castStyle: 'pets', backdrop: 'observatory', cursor: 2 },
});

const SUGGESTED_TOPICS = Object.freeze([
  { label: 'Why One Piece Endures', prompt: 'Why One Piece Endures' },
  { label: 'How DNS Works in 60s', prompt: 'How DNS Works in 60s' },
  { label: 'Sleep Cycles & Memory', prompt: 'Sleep Cycles & Memory' },
  { label: 'How Git Branches Work', prompt: 'How Git Branches Work' },
]);

const PRELOADED_EPISODES = () => ([
  {
    id: 'ep-one-piece',
    title: 'Why One Piece Endures',
    duration: '2:09',
    artStyle: 'editorial-vector',
    castStyle: 'classic',
    backdrop: 'classic-studio',
    hostCount: 2,
    tone: 'Casual',
    length: 'Detailed',
    isCustom: false,
    turns: [
      { speaker: 'maya', text: 'Over 1,100 chapters in, why does One Piece still feel cohesive instead of stretched thin?' },
      { speaker: 'leo', text: 'It plants tiny throwaway lines — then pays them off five hundred chapters later.' },
      { speaker: 'maya', text: 'Plus every island resets the tone while the crew’s shared dream stays locked in.' },
      { speaker: 'leo', text: 'So mystery, emotion, and world-building compound like interest every single arc.' },
    ],
  },
  {
    id: 'ep-studio-tour',
    title: 'Meet Kuro — Studio Tour',
    duration: '1:45',
    artStyle: 'paper-cutout',
    castStyle: 'classic',
    backdrop: 'classroom',
    hostCount: 3,
    tone: 'Focused',
    length: 'Quick',
    isCustom: false,
    turns: [
      { speaker: 'maya', text: 'Welcome to Kuro! Paste study notes or PDFs up to 4 MB and pick two or three hosts.' },
      { speaker: 'leo', text: 'Wait — does changing Risograph or Claymation really re-render the room live?' },
      { speaker: 'sam', text: 'Yup. Pure procedural SVG — plus Zod schemas and 3-tier Gemini to Groq failover.' },
      { speaker: 'maya', text: 'Export straight to 9:16 MP4 inside the browser when you’re ready to share.' },
    ],
  },
]);

const PIXAR_K_MOODS = ['stand-up', 'stretch', 'peek', 'roll', 'shiver-yawn'];

export function cycleUniqueHostCombo(current, targetKey) {
  const otherKeys = ['maya', 'leo', 'sam'].filter(k => k !== targetKey);
  const usedArts = new Set(otherKeys.map(k => current[k].artStyle));
  const usedCasts = new Set(otherKeys.map(k => current[k].castStyle));
  const usedBackdrops = new Set(otherKeys.map(k => current[k].backdrop));
  const prev = current[targetKey];
  const baseStep = prev.cursor + 1;

  for (let offset = 0; offset < 48; offset++) {
    const step = baseStep + offset;
    const artStyle = ART_IDS[step % ART_IDS.length];
    const castStyle = CAST_IDS[(step * 5 + 1) % CAST_IDS.length];
    const backdrop = BACKDROP_IDS[(step * 3 + 1) % BACKDROP_IDS.length];
    const sameAsPrev = artStyle === prev.artStyle && castStyle === prev.castStyle && backdrop === prev.backdrop;
    if (!sameAsPrev && !usedArts.has(artStyle) && !usedCasts.has(castStyle) && !usedBackdrops.has(backdrop)) {
      return { ...current, [targetKey]: { artStyle, castStyle, backdrop, cursor: step } };
    }
  }
  return {
    ...current,
    [targetKey]: {
      artStyle: ART_IDS.find(a => !usedArts.has(a)) || prev.artStyle,
      castStyle: CAST_IDS.find(c => !usedCasts.has(c)) || prev.castStyle,
      backdrop: BACKDROP_IDS.find(b => !usedBackdrops.has(b)) || prev.backdrop,
      cursor: baseStep,
    },
  };
}

function buildCustomEpisode({ topic, tone, length, hostCount, studioState }) {
  const clean = (topic || 'How DNS Works in 60s').trim().slice(0, 80);
  const duration = length === 'Quick' ? '1:20' : length === 'Deep' ? '4:10' : '2:30';
  const vibe = tone === 'Debate' ? 'friendly debate' : tone === 'Focused' ? 'crisp breakdown' : 'casual chat';
  const turns = hostCount === 3
    ? [
        { speaker: 'maya', text: `Today we’re unpacking “${clean}” as a ${vibe} — let’s start with the core idea.` },
        { speaker: 'leo', text: `Hold on, what’s the one mental model that makes “${clean}” finally click?` },
        { speaker: 'sam', text: 'And what’s the most common edge case people gloss over when explaining it?' },
        { speaker: 'maya', text: 'Exactly — anchor the trade-off first, then connect the moving parts step by step.' },
      ]
    : [
        { speaker: 'maya', text: `Today we’re exploring “${clean}” in a ${vibe} — straight from your topic preview.` },
        { speaker: 'leo', text: `If I only remember one takeaway about “${clean}”, what should it be?` },
        { speaker: 'maya', text: 'Start with what breaks without it, then follow how each piece hands off state.' },
        { speaker: 'leo', text: 'Clean! Local showcase preview ready — no API calls made.' },
      ];
  return {
    id: `ep-local-${Date.now()}`,
    title: clean,
    duration,
    artStyle: studioState.artStyle,
    castStyle: studioState.castStyle,
    backdrop: studioState.backdrop,
    hostCount,
    tone,
    length,
    isCustom: true,
    turns,
  };
}

function pickNonRepeating(list, lastIdx) {
  const options = list.map((_, i) => i).filter(i => i !== lastIdx);
  const idx = options[Math.floor(Math.random() * options.length)] ?? 0;
  return { text: list[idx], idx };
}

function esc(str) {
  return String(str).replace(/[&<>"']/g, ch => (
    ch === '&' ? '&amp;' : ch === '<' ? '&lt;' : ch === '>' ? '&gt;' : ch === '"' ? '&quot;' : '&#39;'
  ));
}

export function attachKuroAppDemo(demo, hooks) {
  const {
    motionMq,
    notifyHeight,
    setTab,
    getStudioState,
    setStudioState,
    syncStudioUI,
    renderStudioStage,
    buildSwatchGrids,
    getCurrentFinish,
    syncFinish,
    launch3D,
    teardown3D,
    is3dActive,
    syncLaunchGuard,
  } = hooks;

  const episodes = PRELOADED_EPISODES();
  let activeEpisodeId = episodes[0].id;
  let activeTurnIdx = 0;
  let isPlaying = false;
  let playTimer = 0;
  let captionsOn = true;
  let cameraMode = 'wide';

  let createMode = 'episode'; // 'episode' | 'studio'
  let topicDraft = 'How DNS Works in 60s';
  let tone = 'Casual';
  let length = 'Detailed';

  let vennRevealed = false;
  let hostCombos = INITIAL_HOST_COMBOS();
  const lastDescIdx = { maya: null, leo: null, sam: null };
  let idleSpeechIdx = 0;
  let speechTimer = 0;
  let pixarMoodTimer = 0;
  let lastPixarMood = null;
  let clickCombo = 0;
  let lastClickMs = 0;
  let dizzyAccum = 0;
  let lastOrbitAngle = null;
  let dizzyTimer = 0;
  let dwellRaf = 0;
  let suppressFocusGreet = false;

  // Element refs inside this .demo-kuro instance
  const homeView = demo.querySelector('[data-demo-view="home"]');
  const speechBubble = demo.querySelector('[data-kuro-speech]');
  const continueBtn = demo.querySelector('[data-kuro-continue]');
  const continueTitle = demo.querySelector('[data-kuro-continue-title]');
  const episodesCountEls = [...demo.querySelectorAll('[data-kuro-ep-count]')];
  const createJumpBtn = demo.querySelector('[data-kuro-go-create]');
  const episodesJumpBtn = demo.querySelector('[data-kuro-go-episodes]');
  const pixarKBtn = demo.querySelector('[data-kuro-pixar-k]');
  const pixarKGlyph = demo.querySelector('[data-kuro-pixar-k-glyph]');
  const vennCluster = demo.querySelector('[data-kuro-venn-cluster]');
  const vennCloseBtn = demo.querySelector('[data-kuro-venn-close]');
  const heroVisual = demo.querySelector('[data-kuro-hero-visual]');
  const svgHost = demo.querySelector('[data-kuro-svg-host]');
  const heroStage = demo.querySelector('[data-kuro-stage]');

  const modeCapsuleBtns = [...demo.querySelectorAll('[data-kuro-create-mode]')];
  const createEpisodePane = demo.querySelector('[data-kuro-mode-pane="episode"]');
  const createStudioPane = demo.querySelector('[data-kuro-mode-pane="studio"]');
  const topicInput = demo.querySelector('[data-kuro-topic-input]');
  const topicChipWrap = demo.querySelector('[data-kuro-topic-chips]');
  const toneBtns = [...demo.querySelectorAll('[data-kuro-tone]')];
  const lengthBtns = [...demo.querySelectorAll('[data-kuro-length]')];
  const previewEpisodeBtn = demo.querySelector('[data-kuro-preview-episode]');

  const epListEl = demo.querySelector('[data-kuro-ep-list]');
  const epStageMount = demo.querySelector('[data-kuro-ep-stage]');
  const epPlayBtn = demo.querySelector('[data-kuro-ep-play]');
  const epCcBtn = demo.querySelector('[data-kuro-ep-cc]');
  const epCamBtns = [...demo.querySelectorAll('[data-kuro-ep-cam]')];
  const epScrub = demo.querySelector('[data-kuro-ep-scrub]');
  const epTimeEl = demo.querySelector('[data-kuro-ep-time]');
  const epTitleEl = demo.querySelector('[data-kuro-ep-title]');
  const epMetaEl = demo.querySelector('[data-kuro-ep-meta]');

  const setSpeech = (text) => {
    if (!speechBubble) return;
    speechBubble.textContent = text;
    speechBubble.classList.remove('is-pop');
    if (!motionMq.matches) {
      void speechBubble.offsetWidth;
      speechBubble.classList.add('is-pop');
    }
  };

  const syncEpisodeCount = () => {
    episodesCountEls.forEach(el => { el.textContent = String(episodes.length); });
    if (continueTitle) continueTitle.textContent = episodes[0].title;
  };

  const setCreateMode = (next) => {
    createMode = next === 'studio' ? 'studio' : 'episode';
    demo.dataset.kuroCreateMode = createMode;
    modeCapsuleBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.kuroCreateMode === createMode)));
    if (createEpisodePane) createEpisodePane.hidden = createMode !== 'episode';
    if (createStudioPane) createStudioPane.hidden = createMode !== 'studio';
    if (notifyHeight) notifyHeight();
  };

  const renderVennOrbs = () => {
    if (!vennCluster) return;
    const grid = vennCluster.querySelector('[data-kuro-venn-orbs]');
    if (!grid) return;
    grid.innerHTML = HOME_HOST_SPECS.map(spec => {
      const combo = hostCombos[spec.key];
      const artTitle = KURO_STUDIO_ART_STYLES[combo.artStyle]?.title || combo.artStyle;
      const castTitle = KURO_STUDIO_CASTS[combo.castStyle]?.title || combo.castStyle;
      const bgTitle = KURO_STUDIO_BACKDROPS[combo.backdrop]?.title.replace('Classic Studio', 'Studio') || combo.backdrop;
      return `
        <button type="button" class="kuro-venn-orb kuro-venn-orb--${spec.key}" data-kuro-orb="${spec.key}"
                style="--orb-accent:${spec.accent}"
                aria-label="${spec.name}: ${artTitle}, ${castTitle}, ${bgTitle}. Click to cycle unique style combo.">
          <span class="kuro-venn-orb-lens">${renderKuroHostOrbLens(spec.key, combo, { reducedMotion: motionMq.matches })}</span>
          <span class="kuro-venn-orb-tag">${spec.name}</span>
          <span class="kuro-venn-orb-combo">${esc(artTitle)} · ${esc(castTitle)} · ${esc(bgTitle)}</span>
        </button>
      `;
    }).join('');

    grid.querySelectorAll('[data-kuro-orb]').forEach(btn => {
      const key = btn.dataset.kuroOrb;
      const greet = () => {
        if (suppressFocusGreet) {
          suppressFocusGreet = false;
          return;
        }
        const { text, idx } = pickNonRepeating(HOME_HOST_DESCRIPTIONS[key], lastDescIdx[key]);
        lastDescIdx[key] = idx;
        setSpeech(text);
        btn.classList.add('is-active');
        grid.querySelectorAll('[data-kuro-orb]').forEach(o => { if (o !== btn) o.classList.remove('is-active'); });
      };
      btn.addEventListener('pointerenter', greet);
      btn.addEventListener('focus', greet);
      btn.addEventListener('pointerleave', () => btn.classList.remove('is-active'));
      btn.addEventListener('blur', () => btn.classList.remove('is-active'));
      btn.addEventListener('click', () => {
        hostCombos = cycleUniqueHostCombo(hostCombos, key);
        const c = hostCombos[key];
        renderVennOrbs();
        const nextBtn = grid.querySelector(`[data-kuro-orb="${key}"]`);
        if (nextBtn) {
          nextBtn.classList.add('is-pop');
          suppressFocusGreet = true;
          nextBtn.focus({ preventScroll: true });
          suppressFocusGreet = false;
        }
        const art = KURO_STUDIO_ART_STYLES[c.artStyle]?.title;
        const cast = KURO_STUDIO_CASTS[c.castStyle]?.title;
        const bg = KURO_STUDIO_BACKDROPS[c.backdrop]?.title.replace('Classic Studio', 'Studio');
        setSpeech(`${HOME_HOST_SPECS.find(s => s.key === key).name}: ${art} · ${cast} · ${bg}`);
      });
    });
  };

  const setVennOpen = (open) => {
    vennRevealed = Boolean(open);
    if (heroVisual) heroVisual.classList.toggle('has-venn', vennRevealed);
    if (pixarKBtn) pixarKBtn.hidden = vennRevealed;
    if (vennCluster) vennCluster.hidden = !vennRevealed;
    if (vennRevealed) {
      renderVennOrbs();
      setSpeech('Meet the Kuromates! Tap any orb to shuffle styles.');
    } else {
      setSpeech('What should we explore today?');
    }
    if (notifyHeight) notifyHeight();
  };

  // Episode Player rendering
  const activeEpisode = () => episodes.find(e => e.id === activeEpisodeId) || episodes[0];

  const renderEpisodesList = () => {
    if (!epListEl) return;
    epListEl.innerHTML = episodes.map(ep => {
      const active = ep.id === activeEpisodeId;
      const artTitle = KURO_STUDIO_ART_STYLES[ep.artStyle]?.title || ep.artStyle;
      return `
        <button type="button" class="kuro-ep-card${active ? ' is-active' : ''}" data-kuro-ep-select="${esc(ep.id)}" aria-pressed="${String(active)}">
          <strong>${esc(ep.title)}</strong>
          <span>${esc(ep.duration)} · ${esc(artTitle)} · ${ep.hostCount} Hosts${ep.isCustom ? ' · Local preview' : ''}</span>
        </button>
      `;
    }).join('');
    epListEl.querySelectorAll('[data-kuro-ep-select]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeEpisodeId = btn.dataset.kuroEpSelect;
        activeTurnIdx = 0;
        stopPlayback();
        renderEpisodesList();
        renderEpisodePlayer();
      });
    });
  };

  const renderEpisodePlayer = () => {
    const ep = activeEpisode();
    const turns = ep.turns;
    const safeIdx = Math.max(0, Math.min(turns.length - 1, activeTurnIdx));
    activeTurnIdx = safeIdx;
    const turn = turns[safeIdx];
    const studio = getStudioState();

    if (epTitleEl) epTitleEl.textContent = ep.title;
    if (epMetaEl) epMetaEl.textContent = `${ep.duration} · ${ep.isCustom ? 'Local preview · Zero API' : 'Showcase · Zero API'}`;
    if (epScrub) {
      epScrub.max = String(Math.max(1, turns.length - 1));
      epScrub.value = String(safeIdx);
    }
    if (epTimeEl) epTimeEl.textContent = `Turn ${safeIdx + 1}/${turns.length}`;
    if (epPlayBtn) {
      epPlayBtn.textContent = isPlaying ? 'Pause' : 'Play';
      epPlayBtn.setAttribute('aria-pressed', String(isPlaying));
    }
    if (epCcBtn) epCcBtn.setAttribute('aria-pressed', String(captionsOn));
    epCamBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.kuroEpCam === cameraMode)));

    if (epStageMount) {
      renderKuroStudioStage(epStageMount, {
        artStyle: ep.artStyle,
        castStyle: ep.castStyle,
        backdrop: ep.backdrop,
        hostCount: ep.hostCount,
        speaker: turn.speaker,
        aspect: 'wide',
        cameraMode,
        displayNames: studio.displayNames,
        captionOverride: turn.text,
        hideCaptions: !captionsOn,
        hideHint: true,
        reducedMotion: motionMq.matches,
      });
    }
    if (notifyHeight) notifyHeight();
  };

  const stopPlayback = () => {
    isPlaying = false;
    if (playTimer) {
      window.clearInterval(playTimer);
      playTimer = 0;
    }
    if (epPlayBtn) {
      epPlayBtn.textContent = 'Play';
      epPlayBtn.setAttribute('aria-pressed', 'false');
    }
  };

  const togglePlayback = () => {
    if (isPlaying) {
      stopPlayback();
      return;
    }
    isPlaying = true;
    renderEpisodePlayer();
    playTimer = window.setInterval(() => {
      if (document.hidden || !demo.isConnected) return;
      const ep = activeEpisode();
      if (activeTurnIdx >= ep.turns.length - 1) {
        activeTurnIdx = 0;
      } else {
        activeTurnIdx += 1;
      }
      renderEpisodePlayer();
    }, motionMq.matches ? 3400 : 2800);
  };

  // Populate Suggested Topics chips
  if (topicChipWrap) {
    topicChipWrap.innerHTML = SUGGESTED_TOPICS.map(t => (
      `<button type="button" class="kuro-topic-chip" data-kuro-topic="${esc(t.prompt)}">${esc(t.label)}</button>`
    )).join('');
    topicChipWrap.querySelectorAll('[data-kuro-topic]').forEach(btn => {
      btn.addEventListener('click', () => {
        topicDraft = btn.dataset.kuroTopic;
        if (topicInput) topicInput.value = topicDraft;
        topicChipWrap.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
      });
    });
  }
  if (topicInput) {
    topicInput.value = topicDraft;
    topicInput.addEventListener('input', () => { topicDraft = topicInput.value; });
  }
  toneBtns.forEach(b => b.addEventListener('click', () => {
    tone = b.dataset.kuroTone;
    toneBtns.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
  }));
  lengthBtns.forEach(b => b.addEventListener('click', () => {
    length = b.dataset.kuroLength;
    lengthBtns.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
  }));
  modeCapsuleBtns.forEach(b => b.addEventListener('click', () => setCreateMode(b.dataset.kuroCreateMode)));

  if (previewEpisodeBtn) {
    previewEpisodeBtn.addEventListener('click', () => {
      const studio = getStudioState();
      const newEp = buildCustomEpisode({
        topic: topicInput ? topicInput.value : topicDraft,
        tone,
        length,
        hostCount: studio.hostCount,
        studioState: studio,
      });
      episodes.unshift(newEp);
      activeEpisodeId = newEp.id;
      activeTurnIdx = 0;
      syncEpisodeCount();
      renderEpisodesList();
      setTab('episodes');
      renderEpisodePlayer();
    });
  }

  // Home navigation buttons
  if (createJumpBtn) createJumpBtn.addEventListener('click', () => { setCreateMode('episode'); setTab('create'); });
  if (episodesJumpBtn) episodesJumpBtn.addEventListener('click', () => { setTab('episodes'); renderEpisodePlayer(); });
  if (continueBtn) continueBtn.addEventListener('click', () => {
    activeEpisodeId = episodes[0].id;
    activeTurnIdx = 0;
    renderEpisodesList();
    setTab('episodes');
    renderEpisodePlayer();
  });

  // Episodes controls
  if (epPlayBtn) epPlayBtn.addEventListener('click', togglePlayback);
  if (epCcBtn) epCcBtn.addEventListener('click', () => {
    captionsOn = !captionsOn;
    renderEpisodePlayer();
  });
  epCamBtns.forEach(btn => btn.addEventListener('click', () => {
    cameraMode = btn.dataset.kuroEpCam;
    renderEpisodePlayer();
  }));
  if (epScrub) {
    epScrub.addEventListener('input', () => {
      activeTurnIdx = Number(epScrub.value) || 0;
      renderEpisodePlayer();
    });
  }

  // Pixar "K" easter egg
  if (pixarKBtn) {
    pixarKBtn.addEventListener('click', () => setVennOpen(true));
  }
  if (vennCloseBtn) {
    vennCloseBtn.addEventListener('click', () => setVennOpen(false));
  }

  const runPixarMood = () => {
    if (motionMq.matches || document.hidden || vennRevealed || !pixarKGlyph) return;
    const { text: mood, idx } = pickNonRepeating(PIXAR_K_MOODS, lastPixarMood);
    lastPixarMood = idx;
    pixarKGlyph.dataset.mood = mood;
    window.setTimeout(() => { if (pixarKGlyph) delete pixarKGlyph.dataset.mood; }, 1400);
  };

  // Interactive 2.5D Kuro gaze tracking, poke squish, dizzy orbit & 5-click *POOF!*
  if (svgHost) {
    const eyesGroup = svgHost.querySelector('.kuro-25d-eyes');
    svgHost.addEventListener('pointermove', (event) => {
      if (motionMq.matches || event.pointerType === 'touch') return;
      const r = svgHost.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      const dx = event.clientX - cx;
      const dy = event.clientY - cy;
      if (eyesGroup) {
        const mag = Math.min(7, Math.hypot(dx, dy) * 0.055);
        const a = Math.atan2(dy, dx);
        eyesGroup.setAttribute('transform', `translate(${(Math.cos(a) * mag).toFixed(1)} ${(Math.sin(a) * mag * 0.65).toFixed(1)})`);
      }
      if (Math.hypot(dx, dy) > 12) {
        const ang = Math.atan2(dy, dx);
        if (lastOrbitAngle !== null) {
          let d = ang - lastOrbitAngle;
          while (d > Math.PI) d -= Math.PI * 2;
          while (d < -Math.PI) d += Math.PI * 2;
          dizzyAccum += Math.abs(d);
          if (dizzyAccum >= Math.PI * 2.2) {
            dizzyAccum = 0;
            svgHost.dataset.kuroMood = 'dizzy';
            setSpeech('Whoa, dizzy… give me a sec!');
            window.clearTimeout(dizzyTimer);
            dizzyTimer = window.setTimeout(() => {
              delete svgHost.dataset.kuroMood;
              setSpeech('All clear! Ready to record.');
            }, 1800);
          }
        }
        lastOrbitAngle = ang;
      }
    });

    svgHost.addEventListener('pointerleave', () => {
      lastOrbitAngle = null;
      dizzyAccum = 0;
      if (eyesGroup) eyesGroup.setAttribute('transform', 'translate(0 0)');
    });

    const triggerPoke = () => {
      const now = performance.now();
      clickCombo = now - lastClickMs <= 2400 ? clickCombo + 1 : 1;
      lastClickMs = now;
      if (!motionMq.matches) {
        svgHost.classList.add('is-squished');
        window.setTimeout(() => svgHost.classList.remove('is-squished'), 210);
      }
      if (clickCombo >= 5) {
        clickCombo = 0;
        const next = getCurrentFinish() === 'plush' ? 'studio' : 'plush';
        syncFinish(next);
        setSpeech(next === 'studio' ? '*POOF!* Switched to Studio finish!' : '*POOF!* Back to Plush Cream!');
        svgHost.dataset.kuroMood = 'poof';
        window.setTimeout(() => delete svgHost.dataset.kuroMood, 700);
      } else {
        const quips = ['Boop!', 'Hehe — 5 taps for a surprise!', 'Ready to make a podcast?', 'Click the corner K!'];
        setSpeech(quips[(clickCombo - 1) % quips.length]);
      }
    };

    svgHost.addEventListener('click', triggerPoke);
    svgHost.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        triggerPoke();
      }
    });
  }

  // Subtle acoustic dwell glow inside Home hero
  if (homeView) {
    homeView.addEventListener('pointermove', (event) => {
      if (motionMq.matches || event.pointerType === 'touch' || dwellRaf) return;
      dwellRaf = window.requestAnimationFrame(() => {
        dwellRaf = 0;
        const r = homeView.getBoundingClientRect();
        if (r.width === 0) return;
        homeView.style.setProperty('--kuro-mx', `${((event.clientX - r.left) / r.width * 100).toFixed(1)}%`);
        homeView.style.setProperty('--kuro-my', `${((event.clientY - r.top) / r.height * 100).toFixed(1)}%`);
      });
    });
  }

  // Idle speech rotation & Pixar "K" moods (paused on hidden / reduced motion)
  speechTimer = window.setInterval(() => {
    if (motionMq.matches || document.hidden || vennRevealed) return;
    idleSpeechIdx = (idleSpeechIdx + 1) % IDLE_SPEECH_LINES.length;
    setSpeech(IDLE_SPEECH_LINES[idleSpeechIdx]);
  }, 5200);
  pixarMoodTimer = window.setInterval(runPixarMood, 4600);

  // Build initial state cleanly
  syncEpisodeCount();
  setCreateMode('episode');
  renderEpisodesList();
  renderEpisodePlayer();
  syncStudioUI();
  buildSwatchGrids({ KURO_STUDIO_ART_STYLES, KURO_STUDIO_CASTS, KURO_STUDIO_BACKDROPS, getKuroSwatchMarkup });
  renderStudioStage();

  // Keep reference to unused imports/helpers clean
  void setStudioState; void launch3D; void teardown3D; void is3dActive; void syncLaunchGuard; void heroStage;

  return {
    onSpeech: setSpeech,
    onTabChange(nextTab) {
      if (nextTab === 'episodes') {
        renderEpisodesList();
        renderEpisodePlayer();
      } else if (nextTab === 'create') {
        renderStudioStage();
      } else {
        stopPlayback();
      }
    },
    getHostCombos: () => hostCombos,
    isVennOpen: () => vennRevealed,
    dispose() {
      stopPlayback();
      window.clearInterval(speechTimer);
      window.clearInterval(pixarMoodTimer);
      window.clearTimeout(dizzyTimer);
    },
  };
}
