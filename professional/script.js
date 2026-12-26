
(() => {
  /* Portfolio Experience Entry Gate Controller */
  (() => {
    const STORAGE_KEY = 'enuhri_entry_choice_seen';
    const root = document.documentElement;
    const gate = document.getElementById('entry-gate');
    const primaryBtn = document.getElementById('entry-primary-btn');
    const exploreLink = document.getElementById('entry-explore-link');
    if (root.dataset.entryGate !== 'pending' || !gate || !primaryBtn || !exploreLink) return;

    const bgRegions = [
      document.querySelector('.skip'),
      document.getElementById('hdr'),
      document.getElementById('main'),
      document.querySelector('footer'),
    ].filter(Boolean);

    const motionMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const finePointerMq = window.matchMedia('(pointer: fine)');
    const toys = [...gate.querySelectorAll('.entry-toy')];
    const zoneEls = [...gate.querySelectorAll('[data-entry-zone]')];
    const canvas3d = document.getElementById('entry-3d-canvas');
    const svgEl = gate.querySelector('.entry-signal-svg');
    const haloCircle = document.getElementById('pointer-halo-circle');
    const fluidHaloEl = document.getElementById('entry-fluid-halo');
    const fluidTrailEl = document.getElementById('entry-fluid-halo-trail');
    const choiceCards = [...gate.querySelectorAll('.entry-choice')];
    let scene3d = null;
    let toysCtrl = null;
    let sceneDisposed = false;
    let themeObserver = null;
    let pointerRaf = 0;
    let lastFrameMs = 0;
    let targetX = window.innerWidth * 0.5;
    let targetY = window.innerHeight * 0.5;
    let curX = targetX;
    let curY = targetY;
    let trailX = targetX;
    let trailY = targetY;
    let velX = 0;
    let velY = 0;
    let curDx = 0;
    let curDy = 0;
    let targetDx = 0;
    let targetDy = 0;
    let curOpacity = 0;
    let targetOpacity = 0;
    let curSvgOpacity = 0;
    let targetSvgOpacity = 0;
    let curRadius = 195;
    let pointerInside = false;
    let pointerInPanel = false;
    let hasMoved = false;

    const listeners = new AbortController();
    const options = { signal: listeners.signal };
    const previous = bgRegions.map(el => ({ el, inert: el.inert, hidden: el.getAttribute('aria-hidden') }));

    function getFocusables() {
      const visibleToys = toys.filter(el => {
        const st = window.getComputedStyle(el.parentElement || el);
        return st.display !== 'none' && st.visibility !== 'hidden' && !el.hidden;
      });
      return [primaryBtn, exploreLink, ...visibleToys];
    }

    function setFocusZone(zone) {
      if (zone === 'pro' || zone === 'exp') {
        gate.dataset.entryFocus = zone;
      } else {
        delete gate.dataset.entryFocus;
      }
      if (scene3d) scene3d.setFocus(zone === 'pro' || zone === 'exp' ? zone : null);
    }

    function disposeScene3D() {
      sceneDisposed = true;
      if (themeObserver) {
        themeObserver.disconnect();
        themeObserver = null;
      }
      if (scene3d) {
        try { scene3d.dispose(); } catch {}
        scene3d = null;
      }
      if (canvas3d && canvas3d.parentNode) {
        canvas3d.parentNode.removeChild(canvas3d);
      }
    }

    function maybeMountScene3D() {
      if (sceneDisposed || scene3d || gate.hidden || root.dataset.entryGate !== 'active') return;
      if (window.innerWidth < 1100 || !finePointerMq.matches || motionMq.matches || !canvas3d) return;
      import('/professional/entry-scene-3d.js').then(mod => {
        if (sceneDisposed || gate.hidden || root.dataset.entryGate !== 'active' || motionMq.matches || !finePointerMq.matches) return;
        const mounted = mod.mountEntryScene3D(canvas3d, {
          theme: root.getAttribute('data-theme') === 'light' ? 'light' : 'dark',
        });
        if (!mounted) return;
        scene3d = mounted;
        if (gate.dataset.entryFocus) scene3d.setFocus(gate.dataset.entryFocus);
        themeObserver = new MutationObserver(() => {
          if (scene3d) scene3d.setTheme(root.getAttribute('data-theme') === 'light' ? 'light' : 'dark');
        });
        themeObserver.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
      }).catch(() => {
        // Silent fallback to architectural SVG/CSS stage.
      });
    }

    function maybeMountToys() {
      if (sceneDisposed || toysCtrl || gate.hidden || root.dataset.entryGate !== 'active') return;
      import('/professional/entry-toys.js').then(mod => {
        if (sceneDisposed || gate.hidden || root.dataset.entryGate !== 'active') return;
        toysCtrl = mod.mountEntryToys(gate, { onFocusZone: setFocusZone });
      }).catch(() => {
        // Toys remain harmless inert buttons if module fails to load.
      });
    }

    function releaseGate() {
      listeners.abort();
      clearPointerEffects();
      if (toysCtrl) {
        try { toysCtrl.dispose(); } catch {}
        toysCtrl = null;
      }
      disposeScene3D();
      delete gate.dataset.entryFocus;
      gate.hidden = true;
      for (const { el, inert, hidden } of previous) {
        el.inert = inert;
        if (hidden === null) el.removeAttribute('aria-hidden');
        else el.setAttribute('aria-hidden', hidden);
      }
    }

    function clearPointerEffects() {
      if (pointerRaf) {
        window.cancelAnimationFrame(pointerRaf);
        pointerRaf = 0;
      }
      lastFrameMs = 0;
      pointerInside = false;
      curOpacity = 0;
      targetOpacity = 0;
      curSvgOpacity = 0;
      targetSvgOpacity = 0;
      velX = 0;
      velY = 0;
      gate.style.removeProperty('--signal-dx');
      gate.style.removeProperty('--signal-dy');
      gate.style.removeProperty('--entry-pointer-x');
      gate.style.removeProperty('--entry-pointer-y');
      gate.style.removeProperty('--entry-halo-opacity');
      gate.style.removeProperty('--entry-svg-halo-opacity');
      gate.style.removeProperty('--entry-halo-rgb');
      if (fluidHaloEl) {
        fluidHaloEl.style.opacity = '0';
        fluidHaloEl.style.transform = '';
      }
      if (fluidTrailEl) {
        fluidTrailEl.style.opacity = '0';
        fluidTrailEl.style.transform = '';
      }
    }

    function lerpHaloRgb(normX) {
      const t = Math.max(0, Math.min(1, normX));
      const isLight = root.getAttribute('data-theme') === 'light';
      const pro = isLight ? [33, 74, 167] : [127, 166, 255];
      const mid = isLight ? [15, 107, 122] : [51, 212, 234];
      const exp = isLight ? [22, 101, 61] : [61, 214, 130];
      const a = t < 0.5 ? pro : mid;
      const b = t < 0.5 ? mid : exp;
      const local = t < 0.5 ? t * 2 : (t - 0.5) * 2;
      const s = local * local * (3 - 2 * local);
      return `${Math.round(a[0] + (b[0] - a[0]) * s)}, ${Math.round(a[1] + (b[1] - a[1]) * s)}, ${Math.round(a[2] + (b[2] - a[2]) * s)}`;
    }

    function stepFluidHalo(now) {
      pointerRaf = 0;
      if (motionMq.matches || !finePointerMq.matches || gate.hidden || document.hidden) {
        clearPointerEffects();
        return;
      }

      const dt = lastFrameMs ? Math.min(0.05, Math.max(0.004, (now - lastFrameMs) / 1000)) : 0.016;
      lastFrameMs = now;

      // Dual-spring fluid chase: crisp primary core + soft trailing liquid wake
      const posFollow = 1 - Math.exp(-13.0 * dt);
      const nextX = curX + (targetX - curX) * posFollow;
      const nextY = curY + (targetY - curY) * posFollow;
      velX = (nextX - curX) / dt;
      velY = (nextY - curY) / dt;
      curX = nextX;
      curY = nextY;

      const trailFollow = 1 - Math.exp(-5.0 * dt);
      trailX += (curX - trailX) * trailFollow;
      trailY += (curY - trailY) * trailFollow;

      const speed = Math.hypot(velX, velY);
      const breatheScale = (1 + Math.min(0.12, speed / 4500)).toFixed(3);

      const tiltFollow = 1 - Math.exp(-7.5 * dt);
      curDx += (targetDx - curDx) * tiltFollow;
      curDy += (targetDy - curDy) * tiltFollow;

      const opFollow = 1 - Math.exp(-7.5 * dt);
      curOpacity += (targetOpacity - curOpacity) * opFollow;
      curSvgOpacity += (targetSvgOpacity - curSvgOpacity) * opFollow;

      const targetRadius = 195 + Math.min(72, speed * 0.045);
      curRadius += (targetRadius - curRadius) * (1 - Math.exp(-8.5 * dt));

      const w = Math.max(window.innerWidth, 1);
      const normX = curX / w;
      if (scene3d) {
        const h = Math.max(window.innerHeight, 1);
        scene3d.setPointer((normX - 0.5) * 2, (curY / h - 0.5) * 2);
      }
      gate.style.setProperty('--entry-halo-rgb', lerpHaloRgb(normX));
      gate.style.setProperty('--signal-dx', curDx.toFixed(4));
      gate.style.setProperty('--signal-dy', curDy.toFixed(4));
      gate.style.setProperty('--entry-pointer-x', `${curX.toFixed(1)}px`);
      gate.style.setProperty('--entry-pointer-y', `${curY.toFixed(1)}px`);
      gate.style.setProperty('--entry-halo-opacity', curOpacity.toFixed(3));
      gate.style.setProperty('--entry-svg-halo-opacity', curSvgOpacity.toFixed(3));

      if (fluidHaloEl) {
        fluidHaloEl.style.opacity = curOpacity.toFixed(3);
        fluidHaloEl.style.transform = `translate3d(${curX.toFixed(1)}px, ${curY.toFixed(1)}px, 0) translate(-50%, -50%) scale(${breatheScale})`;
      }
      if (fluidTrailEl) {
        const lagDist = Math.hypot(curX - trailX, curY - trailY);
        const trailScale = (1 + Math.min(0.20, lagDist / 300)).toFixed(3);
        fluidTrailEl.style.opacity = (curOpacity * 0.85).toFixed(3);
        fluidTrailEl.style.transform = `translate3d(${trailX.toFixed(1)}px, ${trailY.toFixed(1)}px, 0) translate(-50%, -50%) scale(${trailScale})`;
      }

      if (svgEl && haloCircle && typeof svgEl.createSVGPoint === 'function' && curSvgOpacity > 0.005) {
        const ctm = svgEl.getScreenCTM();
        if (ctm) {
          try {
            const pt = svgEl.createSVGPoint();
            pt.x = curX;
            pt.y = curY;
            const svgPt = pt.matrixTransform(ctm.inverse());
            haloCircle.setAttribute('cx', svgPt.x.toFixed(1));
            haloCircle.setAttribute('cy', svgPt.y.toFixed(1));
            haloCircle.setAttribute('r', curRadius.toFixed(1));
          } catch {
            // Ignore non-invertible CTM during layout transition.
          }
        }
      }

      const settled =
        Math.hypot(targetX - curX, targetY - curY) < 0.35 &&
        Math.hypot(curX - trailX, curY - trailY) < 0.5 &&
        Math.abs(targetDx - curDx) < 0.001 &&
        Math.abs(targetDy - curDy) < 0.001 &&
        Math.abs(targetOpacity - curOpacity) < 0.004 &&
        Math.abs(targetSvgOpacity - curSvgOpacity) < 0.004 &&
        Math.abs(targetRadius - curRadius) < 0.5;

      if (!settled) {
        pointerRaf = window.requestAnimationFrame(stepFluidHalo);
      } else {
        lastFrameMs = 0;
        if (targetOpacity === 0) {
          if (fluidHaloEl) fluidHaloEl.style.opacity = '0';
          if (fluidTrailEl) fluidTrailEl.style.opacity = '0';
        }
      }
    }

    function scheduleFluidHalo() {
      if (!pointerRaf && !motionMq.matches && finePointerMq.matches && !gate.hidden && !document.hidden) {
        pointerRaf = window.requestAnimationFrame(stepFluidHalo);
      }
    }

    function onPointerMove(event) {
      if (event.pointerType === 'touch' || motionMq.matches || !finePointerMq.matches || gate.hidden || document.hidden) return;
      const w = Math.max(window.innerWidth, 1);
      const h = Math.max(window.innerHeight, 1);
      targetX = event.clientX;
      targetY = event.clientY;
      if (!hasMoved) {
        curX = targetX;
        curY = targetY;
        trailX = targetX;
        trailY = targetY;
        hasMoved = true;
      }
      pointerInside = true;
      pointerInPanel = Boolean(event.target && typeof event.target.closest === 'function' && event.target.closest('.entry-panel'));
      targetDx = ((targetX / w) - 0.5) * 2;
      targetDy = ((targetY / h) - 0.5) * 2;
      targetOpacity = pointerInPanel ? 0.52 : 1;
      targetSvgOpacity = pointerInPanel ? 0.44 : 1;

      // Subtle localized sheen on hovered choice card
      const hoveredCard = event.target && typeof event.target.closest === 'function'
        ? event.target.closest('.entry-choice')
        : null;
      choiceCards.forEach(card => {
        if (card === hoveredCard) {
          const r = card.getBoundingClientRect();
          card.style.setProperty('--card-mx', `${(event.clientX - r.left).toFixed(1)}px`);
          card.style.setProperty('--card-my', `${(event.clientY - r.top).toFixed(1)}px`);
        }
      });

      scheduleFluidHalo();
    }

    function onPointerLeave() {
      pointerInside = false;
      targetOpacity = 0;
      targetSvgOpacity = 0;
      targetDx = 0;
      targetDy = 0;
      scheduleFluidHalo();
    }

    function onMotionOrPointerChange() {
      if (motionMq.matches || !finePointerMq.matches) {
        clearPointerEffects();
        disposeScene3D();
      } else if (!sceneDisposed) {
        maybeMountScene3D();
      }
    }

    function onKeyDown(event) {
      if (gate.hidden) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        dismissGate();
        return;
      }
      if (event.key === 'Tab') {
        const focusables = getFocusables();
        const activeIdx = focusables.indexOf(document.activeElement);
        event.preventDefault();
        if (event.shiftKey) {
          const prev = activeIdx <= 0 ? focusables[focusables.length - 1] : focusables[activeIdx - 1];
          prev.focus({ preventScroll: true });
        } else {
          const next = (activeIdx === -1 || activeIdx >= focusables.length - 1) ? focusables[0] : focusables[activeIdx + 1];
          next.focus({ preventScroll: true });
        }
      }
    }

    function markSeen() {
      try {
        window.sessionStorage.setItem(STORAGE_KEY, '1');
      } catch (_) {}
    }

    function dismissGate(targetHash = null) {
      if (gate.hidden) return;
      markSeen();
      root.dataset.entryGate = 'dismissed';
      releaseGate();
      if (typeof targetHash === 'string' && targetHash.startsWith('#')) {
        window.requestAnimationFrame(() => {
          if (window.location.hash === targetHash) {
            window.dispatchEvent(new HashChangeEvent('hashchange'));
          } else {
            window.location.hash = targetHash;
          }
        });
      } else {
        document.getElementById('main')?.focus({ preventScroll: true });
      }
    }

    zoneEls.forEach(el => {
      const zone = el.dataset.entryZone;
      el.addEventListener('pointerenter', () => setFocusZone(zone), options);
      el.addEventListener('focus', () => setFocusZone(zone), options);
      el.addEventListener('pointerleave', () => {
        if (gate.dataset.entryFocus === zone) setFocusZone(null);
      }, options);
      el.addEventListener('blur', () => {
        if (gate.dataset.entryFocus === zone) setFocusZone(null);
      }, options);
    });

    window.addEventListener('entry-controller-failed', releaseGate, options);
    primaryBtn.addEventListener('click', () => dismissGate(), options);
    exploreLink.addEventListener('click', markSeen, options);
    document.addEventListener('keydown', onKeyDown, { ...options, capture: true });
    window.addEventListener('pointermove', onPointerMove, { ...options, passive: true });
    window.addEventListener('resize', () => {
      if (window.innerWidth >= 1100) maybeMountScene3D();
    }, { ...options, passive: true });
    gate.addEventListener('pointerleave', onPointerLeave, options);
    motionMq.addEventListener('change', onMotionOrPointerChange, options);
    finePointerMq.addEventListener('change', onMotionOrPointerChange, options);

    for (const el of bgRegions) {
      el.inert = true;
      el.setAttribute('aria-hidden', 'true');
    }
    gate.hidden = false;

    window.requestAnimationFrame(() => {
      if (!gate.hidden) primaryBtn.focus({ preventScroll: true });
    });
    root.dataset.entryGate = 'active';
    maybeMountScene3D();
    maybeMountToys();
    window.dispatchEvent(new Event('entry-controller-ready'));
  })();

  const $$ = s => [...document.querySelectorAll(s)];
  const html = document.documentElement;

  /* Kuro Interactive Stage, Studio, Failover & On-Demand Procedural 3D Mascot Controller */
  const KURO_BEATS = {
    studio: {
      sceneLabel: 'Studio · Editorial Vector',
      speaker: 'Maya',
      monitor: 'Wide Cam · 9-Viseme Sync',
      primarySpeaker: 'Maya',
      primaryText: '“Real talk — podcasts have saved so many of my commutes.”',
      secondarySpeaker: 'Leo',
      secondaryText: '“Same. That’s why students download them like crazy.”',
    },
    classroom: {
      sceneLabel: 'Classroom · Editorial Vector',
      speaker: 'Sam',
      monitor: '3 Kuromates · Visual Monitor',
      primarySpeaker: 'Sam',
      primaryText: '“Room for one more? Three voices, clearer ideas.”',
      secondarySpeaker: 'Leo',
      secondaryText: '“Look — he turned that handout into a diagram on the board.”',
    },
    forest: {
      sceneLabel: 'Forest · Claymation',
      speaker: 'Maya',
      monitor: 'Claymation · Pets Cast',
      primarySpeaker: 'Maya',
      primaryText: '“Six art styles, six casts — one for every topic.”',
      secondarySpeaker: 'Sam',
      secondaryText: '“Wait — am I a bunny?”',
    },
    noir: {
      sceneLabel: 'Noir · Offline PWA',
      speaker: 'Leo',
      monitor: 'IndexedDB · WebCodecs MP4',
      primarySpeaker: 'Leo',
      primaryText: '“No signal? Still playing — saved offline.”',
      secondarySpeaker: 'Sam',
      secondaryText: '“And exportable as video.”',
    },
  };

  const KURO_ART_STYLES = {
    'editorial-vector': { title: 'Editorial Vector', hint: 'Lineless geometric silhouettes & rim glow' },
    'risograph': { title: 'Risograph', hint: '45° halftone ink screen & spot registration' },
    'paper-cutout': { title: 'Paper Cutout', hint: 'Layered cardstock planes & folded creases' },
    'claymation': { title: 'Claymation', hint: 'Sculpted matte forms & 8 fps stop-motion' },
    'pixel-art': { title: 'Pixel Art', hint: 'Crisp aliased stage pixels at 9 fps' },
    'sketchbook': { title: 'Sketchbook', hint: 'Dot-grid paper, ink linework & marker sweeps' },
  };

  const KURO_FAILOVER_STATES = {
    normal: {
      title: 'Primary Path · Gemini 3.8 Flash + Deepgram Aura-2',
      body: 'Study notes or PDF/DOCX text (≤ 4 MB, ≤ 30 pages) are wrapped inside a per-request hex nonce before Gemini 3.8 Flash generates a strict Zod-validated script stitched into 24 kHz WAV audio inside a 52s budget.',
      proof: 'Verified WP-015: 30/30 suites (500+ assertions) · Zero databases or accounts · 3/day quota guard',
      steps: {
        fence: { cls: 'is-ok', val: 'Random hex' },
        llm: { cls: 'is-ok', val: 'Gemini 3.8 Flash' },
        zod: { cls: 'is-ok', val: 'Strict schema' },
        tts: { cls: 'is-ok', val: '24 kHz WAV' },
      },
    },
    lite: {
      title: 'Transient 503 Recovery · Automatic Gemini 3.5 Flash-Lite Fallback',
      body: 'Observed live in WP-015 Cases 1–3: when free-tier Gemini 3.8 Flash returns 503 or hits its 24s attempt cap, Kuro routes automatically to Gemini 3.5 Flash-Lite with bounded repair inside the shared 52s route budget.',
      proof: 'Verified WP-015 Cases 1–2: 8.3s–12.3s end-to-end · Zod PASS · 0 hard failures · 0 warnings',
      steps: {
        fence: { cls: 'is-ok', val: 'Random hex' },
        llm: { cls: 'is-fallback', val: '503 → 3.5 Lite' },
        zod: { cls: 'is-fallback', val: '1 bounded repair' },
        tts: { cls: 'is-ok', val: '24 kHz WAV' },
      },
    },
    groq: {
      title: 'Dual-Outage Failover · Zero-Dependency Groq (openai/gpt-oss-120b)',
      body: 'When both Gemini models hit transient 503/429/timeout errors, Kuro invokes optional server-only Groq failover via built-in fetch and runs output through the exact same EpisodeSchema and quality gates.',
      proof: 'Verified WP-015 Case 4: 9.5s live Groq failover · 10 turns · 3 visuals · 0 client secret leaks',
      steps: {
        fence: { cls: 'is-ok', val: 'Random hex' },
        llm: { cls: 'is-fallback', val: 'Groq 120B' },
        zod: { cls: 'is-ok', val: 'Same Zod gate' },
        tts: { cls: 'is-ok', val: 'Aura-2 WAV' },
      },
    },
    injection: {
      title: 'Prompt-Injection Defense · Untrusted Data Isolation',
      body: 'Randomized per-request hex boundary tags, Unicode < > escaping, strict Zod .strict() schemas, and server-owned host resolution neutralize system overrides, tag breakouts, and HTML smuggling.',
      proof: 'Verified WP-015: 8/8 injection vectors blocked + live Case 3 (compliedWithHacked: false)',
      steps: {
        fence: { cls: 'is-guard', val: 'Nonce + \\u003c' },
        llm: { cls: 'is-ok', val: 'Stays on topic' },
        zod: { cls: 'is-guard', val: 'Strict whitelist' },
        tts: { cls: 'is-ok', val: 'Safe transcript' },
      },
    },
  };

  const activeKuroControllers = new Set();
  let kuro3dModulePromise = null;
  let kuroStudioModulePromise = null;
  let kuroAppDemoModulePromise = null;

  function loadKuro3dModule() {
    if (!kuro3dModulePromise) {
      kuro3dModulePromise = import('/professional/kuro-mascot-3d.js');
    }
    return kuro3dModulePromise;
  }

  function loadKuroStudioModule() {
    if (!kuroStudioModulePromise) {
      kuroStudioModulePromise = import('/professional/kuro-studio-stage.js');
    }
    return kuroStudioModulePromise;
  }

  function loadKuroAppDemoModule() {
    if (!kuroAppDemoModulePromise) {
      kuroAppDemoModulePromise = import('/professional/kuro-app-demo.js');
    }
    return kuroAppDemoModulePromise;
  }

  function initKuroDemos(rootEl, { scoped = false, notifyHeight = null } = {}) {
    const demos = [...rootEl.querySelectorAll('.demo-kuro[data-demo-project="kuro"]')];
    if (!demos.length) return [];

    const motionMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const controllers = [];

    demos.forEach(demo => {
      if (demo.dataset.kuroBound === '1') return;
      demo.dataset.kuroBound = '1';

      const svgHost = demo.querySelector('[data-kuro-svg-host]');
      const host3d = demo.querySelector('[data-kuro-3d-host]');
      const launchBtn = demo.querySelector('[data-kuro-3d-toggle]');
      const statusEl = demo.querySelector('[data-kuro-status]');
      const finishBtns = [...demo.querySelectorAll('[data-kuro-finish]')];

      const artBtns = [...demo.querySelectorAll('[data-kuro-art]')];
      const backdropBtns = [...demo.querySelectorAll('[data-kuro-backdrop]')];
      const castBtns = [...demo.querySelectorAll('[data-kuro-cast]')];
      const hostCountBtns = [...demo.querySelectorAll('[data-kuro-hosts]')];
      const studioStageMount = demo.querySelector('[data-kuro-studio-stage]');

      const failoverBtns = [...demo.querySelectorAll('[data-kuro-failover]')];
      const pipeEl = demo.querySelector('[data-kuro-pipeline]');
      const failoverTitleEl = demo.querySelector('[data-failover-title]');
      const failoverBodyEl = demo.querySelector('[data-failover-body]');
      const failoverProofEl = demo.querySelector('[data-failover-proof]');

      let currentFinish = 'plush';
      let threeInstance = null;
      let isLaunching = false;
      let crtMode = scoped ? (html.dataset.crtMode || null) : null;
      let appDemo = null;
      const studioState = {
        artStyle: 'editorial-vector',
        backdrop: 'classic-studio',
        castStyle: 'classic',
        hostCount: 2,
        speaker: 'maya',
        aspect: 'wide',
        displayNames: { maya: '', leo: '', sam: '' },
      };
      const aspectBtns = [...demo.querySelectorAll('[data-kuro-aspect]')];
      const nameInputs = [...demo.querySelectorAll('[data-kuro-name]')];
      const samNameSlot = demo.querySelector('[data-kuro-name-slot="sam"]');
      const castSwatchGrid = demo.querySelector('[data-kuro-swatches="cast"]');
      const artSwatchGrid = demo.querySelector('[data-kuro-swatches="art"]');
      const backdropSwatchGrid = demo.querySelector('[data-kuro-swatches="backdrop"]');
      let swatchesBuilt = false;
      let studioRenderer = null;

      const setTab = (target) => {
        const nav = demo.querySelector('.demo-tabs');
        const btn = nav ? nav.querySelector(`[data-demo-target="${target}"]`) : null;
        if (!btn) return;
        const buttons = [...nav.querySelectorAll('[data-demo-target]')];
        const pages = [...demo.querySelectorAll('[data-demo-view]')];
        const change = () => {
          buttons.forEach(item => item.setAttribute('aria-pressed', String(item === btn)));
          pages.forEach(page => { page.hidden = page.dataset.demoView !== target; });
          appDemo?.onTabChange?.(target);
        };
        if (scoped) {
          change();
          if (notifyHeight) notifyHeight();
        } else {
          const container = demo.closest('.snippet-body, .chapter-preview');
          if (container) resizePreview(container, change);
          else change();
        }
      };

      const syncStudioButtons = () => {
        demo.querySelectorAll('[data-kuro-art]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.kuroArt === studioState.artStyle)));
        demo.querySelectorAll('[data-kuro-backdrop]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.kuroBackdrop === studioState.backdrop)));
        demo.querySelectorAll('[data-kuro-cast]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.kuroCast === studioState.castStyle)));
        demo.querySelectorAll('[data-kuro-hosts]').forEach(b => b.setAttribute('aria-pressed', String((b.dataset.kuroHosts === '3' ? 3 : 2) === studioState.hostCount)));
        aspectBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.kuroAspect === studioState.aspect)));
        if (samNameSlot) samNameSlot.hidden = studioState.hostCount !== 3;
      };

      const buildSwatchGrids = (mod) => {
        if (swatchesBuilt || typeof mod.getKuroSwatchMarkup !== 'function') return;
        swatchesBuilt = true;
        const fillGrid = (grid, kind, dict, attrName, tone) => {
          if (!grid) return;
          grid.innerHTML = Object.entries(dict).map(([key, meta]) => `
            <button type="button" class="kuro-swatch-btn kuro-swatch-btn--${tone}" ${attrName}="${key}" aria-pressed="false">
              <span class="kuro-swatch-art">${mod.getKuroSwatchMarkup(kind, key)}</span>
              <span class="kuro-swatch-scrim" aria-hidden="true"></span>
              <span class="kuro-swatch-label"><i class="kuro-swatch-dot" aria-hidden="true"></i>${meta.title.replace('Classic Studio', 'Studio')}</span>
            </button>
          `).join('');
          grid.querySelectorAll('button').forEach(btn => {
            btn.addEventListener('click', () => {
              if (kind === 'art') studioState.artStyle = btn.dataset.kuroArt;
              else if (kind === 'cast') studioState.castStyle = btn.dataset.kuroCast;
              else if (kind === 'backdrop') studioState.backdrop = btn.dataset.kuroBackdrop;
              syncStudioButtons();
              renderStudioStage();
            });
          });
        };
        fillGrid(castSwatchGrid, 'cast', mod.KURO_STUDIO_CASTS, 'data-kuro-cast', 'gold');
        fillGrid(artSwatchGrid, 'art', mod.KURO_STUDIO_ART_STYLES, 'data-kuro-art', 'white');
        fillGrid(backdropSwatchGrid, 'backdrop', mod.KURO_STUDIO_BACKDROPS, 'data-kuro-backdrop', 'coral');
        syncStudioButtons();
      };

      const renderStudioStage = () => {
        if (!studioStageMount) return;
        const paint = (mod) => {
          if (mod.renderKuroStudioStage) studioRenderer = mod.renderKuroStudioStage;
          buildSwatchGrids(mod);
          studioRenderer(studioStageMount, {
            ...studioState,
            reducedMotion: motionMq.matches,
          });
          if (notifyHeight) notifyHeight();
        };
        if (studioRenderer && swatchesBuilt) paint({ renderKuroStudioStage: studioRenderer });
        else loadKuroStudioModule().then(paint).catch(() => {});
      };

      if (studioStageMount) {
        const selectStageHost = (hostKey) => {
          if (!hostKey || hostKey === studioState.speaker) return;
          if (hostKey === 'sam' && studioState.hostCount !== 3) return;
          studioState.speaker = hostKey;
          renderStudioStage();
        };
        studioStageMount.addEventListener('click', (event) => {
          const actor = event.target && typeof event.target.closest === 'function'
            ? event.target.closest('[data-kuro-stage-host]')
            : null;
          if (actor) selectStageHost(actor.dataset.kuroStageHost);
        });
        studioStageMount.addEventListener('keydown', (event) => {
          if (event.key !== 'Enter' && event.key !== ' ') return;
          const actor = event.target && typeof event.target.closest === 'function'
            ? event.target.closest('[data-kuro-stage-host]')
            : null;
          if (actor) {
            event.preventDefault();
            selectStageHost(actor.dataset.kuroStageHost);
          }
        });
      }

      const setStatus = text => {
        if (statusEl) statusEl.textContent = text;
      };

      const default2dStatus = () => {
        if (scoped && crtMode === '3d') return 'Switch to 2D workstation mode to launch 3D Kuro inside CRT';
        if (motionMq.matches) return 'Reduced motion · 2D guide active (static 3D opt-in)';
        return '2.5D guide · Zero WebGL until launched';
      };

      const syncLaunchGuard = () => {
        if (!launchBtn) return;
        const blockedByCrt3d = Boolean(scoped && crtMode === '3d');
        if (blockedByCrt3d) {
          if (threeInstance) teardown3D(false);
          launchBtn.disabled = true;
          launchBtn.textContent = 'Launch 3D Kuro';
          launchBtn.setAttribute('aria-pressed', 'false');
          launchBtn.title = 'Switch Explore to Pixel 2D mode to run 3D Kuro inside the CRT';
          setStatus('Switch to 2D workstation mode to launch 3D Kuro inside CRT');
        } else {
          launchBtn.disabled = isLaunching;
          launchBtn.title = '';
          if (!threeInstance && !isLaunching) {
            launchBtn.textContent = 'Launch 3D Kuro';
            launchBtn.setAttribute('aria-pressed', 'false');
            setStatus(default2dStatus());
          }
        }
      };

      const syncFinish = (mode, { notifyThree = true } = {}) => {
        currentFinish = mode === 'studio' ? 'studio' : 'plush';
        demo.dataset.kuroFinish = currentFinish;
        finishBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.kuroFinish === currentFinish)));
        if (notifyThree && threeInstance) {
          threeInstance.setFinishMode(currentFinish);
        }
      };

      const teardown3D = (announceRelease = true) => {
        if (threeInstance) {
          const inst = threeInstance;
          threeInstance = null;
          inst.dispose();
        }
        activeKuroControllers.delete(ctrl);
        if (host3d) {
          host3d.hidden = true;
          host3d.removeAttribute('role');
          host3d.removeAttribute('tabindex');
          host3d.removeAttribute('aria-label');
        }
        if (svgHost) svgHost.hidden = false;
        if (launchBtn) {
          launchBtn.disabled = Boolean(scoped && crtMode === '3d');
          launchBtn.textContent = 'Launch 3D Kuro';
          launchBtn.setAttribute('aria-pressed', 'false');
        }
        if (announceRelease) {
          const msg = scoped && crtMode === '3d'
            ? 'Switch to 2D workstation mode to launch 3D Kuro inside CRT'
            : '2.5D guide restored · WebGL released';
          setStatus(msg);
          if (!(scoped && crtMode === '3d')) appDemo?.onSpeech?.('Back to 2.5D! Ready when you are.');
        }
        if (notifyHeight) notifyHeight();
      };

      const launch3D = async () => {
        if (isLaunching || threeInstance || (scoped && crtMode === '3d')) return;
        isLaunching = true;
        if (launchBtn) {
          launchBtn.disabled = true;
          launchBtn.textContent = 'Loading 3D…';
        }
        setStatus('Loading procedural 3D plush Kuro…');
        appDemo?.onSpeech?.('Spinning up the 3D plush studio…');

        // Keep at most one active 3D Kuro WebGL context on the page at a time.
        [...activeKuroControllers].forEach(other => {
          if (other !== ctrl) other.teardown3D(false);
        });

        try {
          const mod = await loadKuro3dModule();
          if (!demo.isConnected || (scoped && crtMode === '3d')) {
            isLaunching = false;
            syncLaunchGuard();
            return;
          }
          if (svgHost) svgHost.hidden = true;
          if (host3d) {
            host3d.hidden = false;
            host3d.setAttribute('role', 'button');
            host3d.setAttribute('tabindex', '0');
            host3d.setAttribute('aria-label', 'Interactive 3D Kuro mascot. Click or press Enter to bounce; click 5 times to trigger POOF finish swap.');
          }

          let failedImmediately = false;
          const mounted = mod.mountKuroMascot3D(host3d, {
            finishMode: currentFinish,
            reducedMotion: motionMq.matches,
            onReady(info) {
              const modeTag = motionMq.matches ? '3D static (reduced motion)' : (info.mode === 'software-webgl' ? '3D Plush (compat)' : '3D Plush');
              setStatus(`${modeTag} · Hover to gaze · Tap 5× for *POOF!*`);
              appDemo?.onSpeech?.('Hi in 3D! Spin me or tap 5 times.');
            },
            onFinishChange(nextMode, meta) {
              syncFinish(nextMode, { notifyThree: false });
              if (!meta?.viaPoof) {
                setStatus(`3D ${nextMode === 'plush' ? 'Plush' : 'Studio'} finish active · Tap 5× for *POOF!*`);
                appDemo?.onSpeech?.(nextMode === 'plush' ? 'Cozy Plush finish!' : 'Crisp Studio finish!');
              }
            },
            onPoke({ step, comboTarget }) {
              setStatus(`Boing! (${step}/${comboTarget} toward *POOF!*)`);
              appDemo?.onSpeech?.(`Boing! (${step}/${comboTarget} toward *POOF!*)`);
            },
            onPoof({ nextFinishMode }) {
              const msg = `*POOF!* Transformed to ${nextFinishMode === 'plush' ? 'Plush' : 'Studio'} finish!`;
              setStatus(msg);
              appDemo?.onSpeech?.(msg);
            },
            onFallback(_reason, message) {
              failedImmediately = true;
              teardown3D(false);
              const msg = message || '3D unavailable; restored 2D Kuro guide.';
              setStatus(msg);
              appDemo?.onSpeech?.('Staying in cozy 2.5D mode.');
            },
          });

          isLaunching = false;
          if (!mounted || failedImmediately) {
            if (!failedImmediately) teardown3D(false);
            return;
          }
          threeInstance = mounted;
          activeKuroControllers.add(ctrl);
          if (launchBtn) {
            launchBtn.disabled = false;
            launchBtn.textContent = 'Return to 2D';
            launchBtn.setAttribute('aria-pressed', 'true');
          }
          if (notifyHeight) notifyHeight();
        } catch {
          isLaunching = false;
          teardown3D(false);
          setStatus('Could not load 3D Kuro module; keeping 2D guide.');
          appDemo?.onSpeech?.('Keeping 2.5D guide active.');
        }
      };

      finishBtns.forEach(btn => {
        btn.addEventListener('click', () => syncFinish(btn.dataset.kuroFinish));
      });

      if (launchBtn) {
        launchBtn.addEventListener('click', () => {
          if (threeInstance) teardown3D(true);
          else launch3D();
        });
      }

      artBtns.forEach(btn => {
        btn.addEventListener('click', () => {
          const art = btn.dataset.kuroArt;
          if (!art || !(art in KURO_ART_STYLES)) return;
          studioState.artStyle = art;
          syncStudioButtons();
          renderStudioStage();
        });
      });

      backdropBtns.forEach(btn => {
        btn.addEventListener('click', () => {
          const bg = btn.dataset.kuroBackdrop;
          if (!bg) return;
          studioState.backdrop = bg;
          syncStudioButtons();
          renderStudioStage();
        });
      });

      castBtns.forEach(btn => {
        btn.addEventListener('click', () => {
          const cast = btn.dataset.kuroCast;
          if (!cast) return;
          studioState.castStyle = cast;
          syncStudioButtons();
          renderStudioStage();
        });
      });

      hostCountBtns.forEach(btn => {
        btn.addEventListener('click', () => {
          const count = btn.dataset.kuroHosts === '3' ? 3 : 2;
          studioState.hostCount = count;
          if (count !== 3 && studioState.speaker === 'sam') studioState.speaker = 'maya';
          syncStudioButtons();
          renderStudioStage();
        });
      });

      aspectBtns.forEach(btn => {
        btn.addEventListener('click', () => {
          studioState.aspect = btn.dataset.kuroAspect === 'portrait' ? 'portrait' : 'wide';
          syncStudioButtons();
          renderStudioStage();
        });
      });

      nameInputs.forEach(input => {
        input.addEventListener('input', () => {
          const key = input.dataset.kuroName;
          if (key === 'maya' || key === 'leo' || key === 'sam') {
            studioState.displayNames[key] = input.value;
            renderStudioStage();
          }
        });
      });

      failoverBtns.forEach(btn => {
        btn.addEventListener('click', () => {
          const st = KURO_FAILOVER_STATES[btn.dataset.kuroFailover];
          if (!st) return;
          failoverBtns.forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
          if (failoverTitleEl) failoverTitleEl.textContent = st.title;
          if (failoverBodyEl) failoverBodyEl.textContent = st.body;
          if (failoverProofEl) failoverProofEl.textContent = st.proof;
          if (pipeEl) {
            ['fence', 'llm', 'zod', 'tts'].forEach(stepKey => {
              const li = pipeEl.querySelector(`[data-pipe-step="${stepKey}"]`);
              const span = pipeEl.querySelector(`[data-pipe-${stepKey}]`);
              if (li) {
                li.classList.remove('is-ok', 'is-fallback', 'is-guard');
                li.classList.add(st.steps[stepKey].cls);
              }
              if (span) span.textContent = st.steps[stepKey].val;
            });
          }
          if (notifyHeight) notifyHeight();
        });
      });

      const onMotionChange = () => {
        if (threeInstance) threeInstance.setReducedMotion(motionMq.matches);
        else syncLaunchGuard();
        renderStudioStage();
      };
      if (typeof motionMq.addEventListener === 'function') {
        motionMq.addEventListener('change', onMotionChange);
      }

      loadKuroAppDemoModule().then(mod => {
        if (!demo.isConnected || appDemo) return;
        appDemo = mod.attachKuroAppDemo(demo, {
          motionMq,
          notifyHeight,
          setTab,
          getStudioState: () => studioState,
          setStudioState: (patch) => {
            Object.assign(studioState, patch);
            syncStudioButtons();
            renderStudioStage();
          },
          syncStudioUI: syncStudioButtons,
          renderStudioStage,
          buildSwatchGrids,
          getCurrentFinish: () => currentFinish,
          syncFinish,
          launch3D,
          teardown3D,
          is3dActive: () => Boolean(threeInstance),
          syncLaunchGuard,
        });
        demo.dataset.kuroAppReady = '1';
        if (notifyHeight) notifyHeight();
      }).catch(() => {
        syncStudioButtons();
        renderStudioStage();
      });

      const ctrl = {
        demo,
        teardown3D,
        onTabChange(nextTab) {
          appDemo?.onTabChange?.(nextTab);
        },
        setCrtMode(nextMode) {
          crtMode = nextMode === '3d' || nextMode === '2d' ? nextMode : null;
          if (crtMode) html.dataset.crtMode = crtMode;
          syncLaunchGuard();
        },
        get3dState: () => (threeInstance ? threeInstance.getState() : null),
      };
      demo._kuroController = ctrl;
      syncLaunchGuard();
      controllers.push(ctrl);
    });

    return controllers;
  }

  /* Scoped Project Reconstruction Embed (?embed=project&project=kuro|udm-radar|studyquest) */
  const scopedProjectId = html.dataset.embedProject;
  if (scopedProjectId === 'kuro' || scopedProjectId === 'udm-radar' || scopedProjectId === 'studyquest') {
    const query = new URLSearchParams(window.location.search);
    document.querySelectorAll('#page-field, #entry-gate, #hdr, footer, dialog, .skip').forEach(el => el.remove());

    const postEmbedMessage = (type, extra = {}) => {
      if (!window.parent || window.parent === window) return;
      try {
        window.parent.postMessage({
          source: 'enuhri-project-embed',
          type,
          project: scopedProjectId,
          ...extra,
        }, window.location.origin);
      } catch (_) {}
    };

    const panel = document.getElementById(scopedProjectId);
    const figure = panel ? panel.querySelector('.chapter-preview') : null;
    const mainEl = document.getElementById('main');
    if (query.get('simulateError') === '1' || !figure || !mainEl) {
      html.dataset.embedFailed = '1';
      return;
    }

    mainEl.innerHTML = '';
    mainEl.className = 'scoped-project-main';
    mainEl.appendChild(figure);

    const demo = figure.querySelector('[data-demo-project]');
    const nav = demo ? demo.querySelector('.demo-nav, .demo-tabs') : null;
    const fallback = demo ? demo.querySelector('.demo-nav-static, .demo-study-nav-static, .demo-pcs-nav-static, .demo-kuro-nav-static') : null;
    if (!demo || !nav || !fallback) {
      html.dataset.embedFailed = '1';
      return;
    }

    const measureEmbedHeight = () => Math.ceil(mainEl.getBoundingClientRect().height + 4);
    let lastNotifiedHeight = -1;
    let heightRafId = 0;
    const postHeightNow = () => {
      const nextHeight = measureEmbedHeight();
      if (!Number.isFinite(nextHeight) || nextHeight <= 0) return;
      if (lastNotifiedHeight > 0 && Math.abs(nextHeight - lastNotifiedHeight) < 2) return;
      lastNotifiedHeight = nextHeight;
      postEmbedMessage('project-embed-height', { height: nextHeight });
    };
    const notifyHeight = () => {
      if (heightRafId) return;
      heightRafId = window.requestAnimationFrame(() => {
        heightRafId = 0;
        postHeightNow();
      });
    };

    nav.hidden = false;
    fallback.hidden = true;
    const buttons = [...nav.querySelectorAll('[data-demo-target]')];
    const pages = [...demo.querySelectorAll('[data-demo-view]')];
    let pointerRevision = 0;
    let pointerPosition = null;
    let hoverTimer;
    let hoverCandidate;
    let lastSelectionRevision = -1;

    const trackScopedPointer = event => {
      if (event.pointerType !== 'mouse' && event.pointerType !== 'pen') return;
      if (!pointerPosition || event.clientX !== pointerPosition.x || event.clientY !== pointerPosition.y) {
        pointerRevision++;
        pointerPosition = { x: event.clientX, y: event.clientY };
      }
    };
    document.addEventListener('pointermove', trackScopedPointer, true);
    document.addEventListener('pointerdown', trackScopedPointer, true);

    const cancelHover = () => {
      clearTimeout(hoverTimer);
      hoverTimer = undefined;
      hoverCandidate = null;
    };
    const select = button => {
      cancelHover();
      if (button.getAttribute('aria-pressed') === 'true') return;
      lastSelectionRevision = pointerRevision;
      buttons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
      pages.forEach(page => { page.hidden = page.dataset.demoView !== button.dataset.demoTarget; });
      demo._kuroController?.onTabChange?.(button.dataset.demoTarget);
      notifyHeight();
    };
    const scheduleHover = (button, event) => {
      if (event.pointerType !== 'mouse' && event.pointerType !== 'pen') return;
      if (button.getAttribute('aria-pressed') === 'true') { cancelHover(); return; }
      if (lastSelectionRevision === pointerRevision || hoverCandidate === button) return;
      cancelHover();
      hoverCandidate = button;
      hoverTimer = setTimeout(() => {
        if (button.matches(':hover')) select(button);
        else cancelHover();
      }, 200);
    };
    buttons.forEach(button => {
      button.addEventListener('pointerenter', event => scheduleHover(button, event));
      button.addEventListener('pointermove', event => scheduleHover(button, event));
      button.addEventListener('pointerleave', () => { if (hoverCandidate === button) cancelHover(); });
      button.addEventListener('focus', () => select(button));
      button.addEventListener('click', () => select(button));
    });

    window.addEventListener('keydown', event => {
      if (event.key === 'Escape') {
        event.preventDefault();
        postEmbedMessage('project-embed-close-request');
      }
    });

    if (typeof ResizeObserver === 'function') {
      new ResizeObserver(() => notifyHeight()).observe(demo);
    }
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(notifyHeight).catch(() => {});
    }

    const kuroEmbedControllers = scopedProjectId === 'kuro'
      ? initKuroDemos(mainEl, { scoped: true, notifyHeight })
      : [];

    window.addEventListener('message', event => {
      if (event.origin !== window.location.origin) return;
      const data = event.data;
      if (!data || typeof data !== 'object' || data.source !== 'enuhri-explore-host') return;
      if (data.type === 'crt-mode-change') {
        kuroEmbedControllers.forEach(c => c.setCrtMode(data.mode));
        notifyHeight();
      }
    });

    demo.dataset.demoReady = '1';
    window.requestAnimationFrame(() => {
      const initialHeight = measureEmbedHeight();
      lastNotifiedHeight = initialHeight;
      postEmbedMessage('project-embed-ready', { height: initialHeight });
    });
    return;
  }

  const hdr = document.getElementById('hdr');
  const run = document.getElementById('story'), track = run.querySelector('.track');
  const stage = run.querySelector('.stage');
  const footer = document.querySelector('footer');
  const panels = $$('[data-panel]'), marks = $$('[data-mk]'), links = $$('[data-sec]');
  const secs = ['about','profile','work','capabilities','journey','contact'].map(id => document.getElementById(id));

  const compactSelect = document.getElementById('crt-section');
  const isCompactEmbed = () => html.dataset.embedMode === 'crt-compact';
  const managedEmbed = window.parent !== window && new URLSearchParams(location.search).get('embed') === '1';

  /* Theme Controller: Light, Dark only */
  const themeKey = 'portfolio-theme';
  const themeOpts = [...document.querySelectorAll('.theme-opt')];
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let currentTheme = 'dark';
  try {
    let saved = localStorage.getItem(themeKey);
    if (saved === 'system') {
      saved = 'dark';
      localStorage.setItem(themeKey, 'dark');
    }
    if (saved === 'light' || saved === 'dark') {
      currentTheme = saved;
    }
  } catch (e) {}

  let themeTransitionTimer = null;
  function applyTheme(pref, { animate = false } = {}) {
    let workPosition = null;
    if (animate && enh) {
      const start = top(run) - hdr.offsetHeight;
      if (scrollY >= start && scrollY <= start + span()) {
        const x = curX();
        const nearest = panelStarts.reduce((best, position, i) =>
          Math.abs(position - x) < Math.abs(panelStarts[best] - x) ? i : best, 0);
        workPosition = { progress: clamp(x / maxX), nearest, wasEnhanced: true };
      }
    } else if (animate) {
      const start = top(run), line = scrollY + hdr.offsetHeight + innerHeight * .35;
      if (line >= start && line < start + run.offsetHeight) {
        let nearest = -1;
        panels.forEach((panel, i) => { if (top(panel) <= line) nearest = i; });
        if (nearest >= 0) workPosition = { progress: null, nearest, wasEnhanced: false };
      }
    }
    const resolved = (pref === 'light' || pref === 'dark') ? pref : 'dark';
    currentTheme = resolved;

    if (animate && !motion.matches) {
      html.classList.add('theme-transitioning');
      clearTimeout(themeTransitionTimer);
      themeTransitionTimer = setTimeout(() => {
        html.classList.remove('theme-transitioning');
      }, 200);
    }

    html.setAttribute('data-theme', resolved);
    html.removeAttribute('data-theme-preference');
    html.style.colorScheme = resolved;
    if (metaTheme) metaTheme.content = resolved === 'dark' ? '#11151b' : '#f4f6f5';

    themeOpts.forEach(btn => {
      const active = btn.dataset.themeVal === resolved;
      btn.setAttribute('aria-pressed', String(active));
    });

    try {
      localStorage.setItem(themeKey, resolved);
    } catch (e) {}

    // Notify field canvas for smooth palette update without forcing expensive DOM clones
    if (typeof window.onFieldThemeChange === 'function') {
      window.onFieldThemeChange(resolved, animate && !motion.matches);
    }

    if (animate) requestAnimationFrame(() => {
      update();
    });
  }

  themeOpts.forEach(btn => {
    btn.addEventListener('click', () => {
      applyTheme(btn.dataset.themeVal, { animate: true });
    });
  });

  applyTheme(currentTheme, { animate: false });

  /* Project-Linked Toolkit: Adaptive Natural Height & Spatial Takeover Lifecycle */
  (() => {
    const shelves = $$('.toolkit-shelf');
    if (!shelves.length) return;

    let activeEntry = null;
    let inlineEntry = null;
    let inlineClosing = null;
    let inlineTimer = null;
    let modeRaf = 0;
    let closingEntry = null;
    let isTransitioning = false;
    let openTimer1 = null, openTimer2 = null, openTimer3 = null;
    let closeTimer1 = null, closeTimer2 = null;

    function clearAllTimers() {
      clearTimeout(openTimer1);
      clearTimeout(openTimer2);
      clearTimeout(openTimer3);
      clearTimeout(closeTimer1);
      clearTimeout(closeTimer2);
    }

    function cancelActiveCleanly() {
      clearAllTimers();
      const cur = activeEntry || closingEntry;
      activeEntry = null;
      closingEntry = null;
      isTransitioning = false;

      // Unconditionally ensure all shelves are in clean collapsed state
      shelves.forEach(s => {
        const t = s.querySelector('.tool-takeover');
        if (t) {
          t.hidden = true;
          t.classList.remove('is-active', 'is-revealed');
          t.setAttribute('aria-hidden', 'true');
          t.style.transform = 'none';
          t.style.transition = 'none';
        }
        const stg = s.querySelector('.tool-stage');
        if (stg) stg.style.height = '';

        const toggles = s.querySelectorAll('.tool-toggle');
        toggles.forEach(b => b.setAttribute('aria-expanded', 'false'));

        const cards = s.querySelectorAll('.tool-card');
        cards.forEach(c => {
          c.inert = false;
          c.removeAttribute('aria-hidden');
          c.style.visibility = '';
          c.classList.remove('is-sibling-exiting', 'is-sibling-entering', 'is-selected-source');
        });
      });
    }

    // Build takeover element contents and card toggles
    shelves.forEach((shelf, gi) => {
      const stage = shelf.querySelector('.tool-stage');
      const grid = shelf.querySelector('.toolkit-grid');
      const takeover = shelf.querySelector('.tool-takeover');
      if (!stage || !grid || !takeover) return;

      const takeoverId = 'tool-takeover-' + gi;
      takeover.id = takeoverId;

      // Build takeover skeleton
      takeover.innerHTML = `
        <button type="button" class="tool-takeover-head" aria-controls="${takeoverId}-body" aria-label="Collapse tool details">
          <span class="tool-takeover-main">
            <span class="tool-takeover-title"></span>
          </span>
          <span class="tool-takeover-chev" aria-hidden="true"></span>
        </button>
        <div id="${takeoverId}-body" class="tool-takeover-body" role="region" aria-labelledby="${takeoverId}-head">
          <p class="tool-takeover-desc"></p>
          <span class="tool-takeover-proof mono"></span>
        </div>
      `;

      const takeoverHead = takeover.querySelector('.tool-takeover-head');
      takeoverHead.id = `${takeoverId}-head`;

      takeoverHead.addEventListener('click', () => closeActive(true));

      const cards = [...grid.querySelectorAll(':scope > .tool-card')];
      cards.forEach((card, ci) => {
        const head = card.querySelector('.tool-card-head');
        const desc = card.querySelector('.tool-desc');
        const refs = card.querySelector('.tool-refs');
        if (!head || !desc || !refs) return;

        const name = head.textContent.trim();
        const refText = refs.textContent.trim();
        const descText = desc.textContent.trim();

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'tool-toggle';
        btn.id = `tool-btn-${gi}-${ci}`;
        btn.setAttribute('aria-expanded', 'false');
        btn.setAttribute('aria-controls', takeoverId);

        const toggleMain = document.createElement('span');
        toggleMain.className = 'tool-toggle-main';
        const nameSpan = document.createElement('span');
        nameSpan.className = 'tool-name';
        nameSpan.textContent = name;
        toggleMain.append(nameSpan);

        const chev = document.createElement('span');
        chev.className = 'tool-chev';
        chev.setAttribute('aria-hidden', 'true');
        btn.append(toggleMain, chev);

        card.replaceChildren(btn);

        card._toolData = {
          name,
          refs: refText,
          desc: descText,
          card,
          grid,
          stage,
          shelf,
          takeover,
          btn,
          cardIndex: ci
        };

        btn.addEventListener('click', () => {
          // One-column layouts use a natural in-place disclosure; multi-column keeps the spatial takeover.
          if (modeOf(grid) === 'inline') {
            toggleInline(card);
            return;
          }
          if (inlineEntry || inlineClosing) closeInline(false, true);
          if (activeEntry && activeEntry.card === card) {
            closeActive(true);
          } else {
            performOpen(card);
          }
        });
      });
    });

    function performOpen(card) {
      if (activeEntry || closingEntry) {
        cancelActiveCleanly();
      }
      isTransitioning = true;
      clearAllTimers();

      const d = card._toolData;
      const stage = d.stage;
      const grid = d.grid;
      const takeover = d.takeover;
      const siblings = [...grid.querySelectorAll('.tool-card')].filter(c => c !== card);

      // Step 1: Measure current collapsed grid height
      const gridH = grid.offsetHeight;
      stage.style.height = gridH + 'px';

      // Step 2: Measure starting geometry relative to stage
      const cardRect = card.getBoundingClientRect();
      const stageRect = stage.getBoundingClientRect();
      const startX = cardRect.left - stageRect.left;
      const startY = cardRect.top - stageRect.top;
      const startW = cardRect.width;
      const startH = cardRect.height;
      const endW = stageRect.width;

      // Step 3: Populate takeover content
      takeover.querySelector('.tool-takeover-title').textContent = d.name;
      takeover.querySelector('.tool-takeover-desc').textContent = d.desc;
      takeover.querySelector('.tool-takeover-proof').innerHTML = '<span class="tool-takeover-proof-label">Evidence:</span> ' + d.refs;
      takeover.querySelector('.tool-takeover-head').setAttribute('aria-expanded', 'true');

      // Step 4: Measure required expanded height in DOM
      takeover.hidden = false;
      takeover.style.width = '100%';
      takeover.style.transition = 'none';
      takeover.style.transform = 'none';
      takeover.classList.remove('is-revealed', 'is-active');

      const naturalExpH = takeover.offsetHeight;
      const expH = Math.min(naturalExpH, 360);
      const targetStageH = Math.max(gridH, expH);
      const sx = endW > 0 ? startW / endW : 1;
      const sy = expH > 0 ? startH / expH : 1;

      // Invert: position takeover exactly matching clicked card
      takeover.style.transform = `translate(${startX}px, ${startY}px) scale(${sx}, ${sy})`;
      takeover.classList.add('is-active');
      takeover.setAttribute('aria-hidden', 'false');

      // Exit siblings
      card.classList.add('is-selected-source');
      siblings.forEach(s => s.classList.add('is-sibling-exiting'));

      openTimer1 = setTimeout(() => {
        siblings.forEach(s => {
          s.inert = true;
          s.setAttribute('aria-hidden', 'true');
          s.style.visibility = 'hidden';
        });
      }, 120);

      // Force reflow
      void takeover.offsetHeight;

      // Step 5: Animate stage height to target expanded height (following group moves down once)
      if (targetStageH > gridH && !motion.matches) {
        stage.style.height = targetStageH + 'px';
      } else if (targetStageH > gridH) {
        stage.style.height = targetStageH + 'px';
      }

      // Step 6: Play FLIP takeover animation
      if (motion.matches) {
        takeover.style.transform = 'translate(0px, 0px) scale(1, 1)';
        takeover.classList.add('is-revealed');
        isTransitioning = false;
      } else {
        takeover.style.transition = 'transform 260ms cubic-bezier(.2,.7,.2,1)';
        takeover.style.transform = 'translate(0px, 0px) scale(1, 1)';

        openTimer2 = setTimeout(() => {
          takeover.classList.add('is-revealed');
        }, 140);

        openTimer3 = setTimeout(() => {
          isTransitioning = false;
        }, 280);
      }

      d.btn.setAttribute('aria-expanded', 'true');
      if (document.activeElement === d.btn) takeover.querySelector('.tool-takeover-head').focus({ preventScroll: true });
      activeEntry = {
        card,
        stage,
        grid,
        takeover,
        siblings,
        startX,
        startY,
        sx,
        sy,
        trigger: d.btn,
        expandedH: targetStageH
      };
    }

    function closeActive(restoreFocus = true, callback = null) {
      if (!activeEntry) {
        if (typeof callback === 'function') callback();
        return;
      }

      const current = activeEntry;
      closingEntry = current;
      activeEntry = null;
      isTransitioning = true;
      clearAllTimers();

      // Phase A: Hide detail text immediately
      current.takeover.classList.remove('is-revealed');

      // Phase B: Temporary height floor - keep stage height held at current expanded height!
      const currentStageH = current.stage.offsetHeight;
      current.stage.style.height = currentStageH + 'px';

      function finishClose() {
        // Hide takeover shell
        current.takeover.hidden = true;
        current.takeover.classList.remove('is-active');
        current.takeover.setAttribute('aria-hidden', 'true');
        current.takeover.style.transform = 'none';
        current.takeover.style.transition = 'none';

        // Restore siblings while height floor remains held
        current.card.classList.remove('is-selected-source');
        current.siblings.forEach(s => {
          s.inert = false;
          s.removeAttribute('aria-hidden');
          s.style.visibility = '';
          s.classList.remove('is-sibling-exiting');
          s.classList.add('is-sibling-entering');
        });

        // Force layout settle and measure true collapsed grid height
        void current.stage.offsetHeight;
        requestAnimationFrame(() => {
          current.siblings.forEach(s => s.classList.remove('is-sibling-entering'));

          const finalCollapsedH = current.grid.offsetHeight;

          if (motion.matches || Math.abs(currentStageH - finalCollapsedH) <= 1) {
            current.stage.style.height = '';
            current.trigger.setAttribute('aria-expanded', 'false');
            if (restoreFocus) current.trigger.focus({ preventScroll: true });
            isTransitioning = false;
            closingEntry = null;
            if (typeof callback === 'function') callback();
          } else {
            // Animate group height ONCE from held expanded height to final collapsed height
            current.stage.style.height = finalCollapsedH + 'px';
            closeTimer2 = setTimeout(() => {
              current.stage.style.height = '';
              current.trigger.setAttribute('aria-expanded', 'false');
              if (restoreFocus) current.trigger.focus({ preventScroll: true });
              isTransitioning = false;
              closingEntry = null;
              if (typeof callback === 'function') callback();
            }, 260);
          }
        });
      }

      if (motion.matches) {
        finishClose();
      } else {
        // Reverse takeover shell animation to source card geometry (260ms)
        // Stage height is rock-solid at currentStageH during this entire return!
        current.takeover.style.transition = 'transform 260ms cubic-bezier(.2,.7,.2,1)';
        current.takeover.style.transform = `translate(${current.startX}px, ${current.startY}px) scale(${current.sx}, ${current.sy})`;

        closeTimer1 = setTimeout(finishClose, 260);
      }
    }

    /* ---- Mobile / one-column disclosure (no takeover layer, no reserved stage) ---- */
    function modeOf(grid) {
      return getComputedStyle(grid).gridTemplateColumns.trim().split(/\s+/).length <= 1 ? 'inline' : 'takeover';
    }

    function clearInlineStyles(panel) {
      panel.style.height = '';
      panel.style.opacity = '';
      panel.style.transform = '';
      panel.style.transition = '';
    }

    function inlinePanel(card) {
      const d = card._toolData;
      if (d.inline) return d.inline;
      const panel = document.createElement('div');
      panel.className = 'tool-inline';
      panel.id = d.btn.id + '-detail';
      panel.setAttribute('role', 'region');
      panel.setAttribute('aria-labelledby', d.btn.id);
      panel.hidden = true;
      const body = document.createElement('div');
      body.className = 'tool-inline-body';
      const p = document.createElement('p');
      p.className = 'tool-inline-desc';
      p.textContent = d.desc;
      const proof = document.createElement('span');
      proof.className = 'tool-takeover-proof mono';
      const label = document.createElement('span');
      label.className = 'tool-takeover-proof-label';
      label.textContent = 'Evidence:';
      proof.append(label, ' ' + d.refs);
      body.append(p, proof);
      panel.append(body);
      card.append(panel);
      d.inline = panel;
      return panel;
    }

    function keepVisible(card) {
      const hh = parseFloat(getComputedStyle(html).getPropertyValue('--hh')) || 72;
      const t = card.getBoundingClientRect().top;
      if (t < hh + 8) scrollBy({ top: t - hh - 12, behavior: motion.matches ? 'auto' : 'smooth' });
    }

    function openInline(card) {
      const d = card._toolData;
      const panel = inlinePanel(card);
      clearTimeout(inlineTimer);
      d.btn.setAttribute('aria-expanded', 'true');
      d.btn.setAttribute('aria-controls', panel.id);
      card.classList.add('is-inline-open');
      panel.hidden = false;
      inlineEntry = { card, panel };
      if (!motion.matches) {
        const ease = '240ms cubic-bezier(.2,.7,.2,1)';
        panel.style.height = '0px';
        panel.style.opacity = '.3';
        panel.style.transform = 'translateY(4px)';
        void panel.offsetHeight;
        panel.style.transition = 'height ' + ease + ', opacity ' + ease + ', transform ' + ease;
        panel.style.height = panel.scrollHeight + 'px';
        panel.style.opacity = '1';
        panel.style.transform = 'none';
        inlineTimer = setTimeout(() => {
          clearInlineStyles(panel);
          inlineTimer = null;
        }, 280);
      }
      keepVisible(card);
    }

    function closeInline(restoreFocus, immediate = false) {
      if (!inlineEntry && !inlineClosing) return;
      if (inlineClosing && immediate) {
        clearTimeout(inlineTimer);
        inlineClosing.panel.hidden = true;
        clearInlineStyles(inlineClosing.panel);
        inlineClosing = null;
      }
      if (!inlineEntry) return;

      const e = inlineEntry;
      inlineEntry = null;
      clearTimeout(inlineTimer);
      const d = e.card._toolData;
      d.btn.setAttribute('aria-expanded', 'false');
      e.card.classList.remove('is-inline-open');

      const done = () => {
        e.panel.hidden = true;
        clearInlineStyles(e.panel);
        if (inlineClosing === e) inlineClosing = null;
        inlineTimer = null;
      };

      if (motion.matches || immediate) {
        done();
      } else {
        inlineClosing = e;
        const ease = '240ms cubic-bezier(.2,.7,.2,1)';
        e.panel.style.height = e.panel.offsetHeight + 'px';
        void e.panel.offsetHeight;
        e.panel.style.transition = 'height ' + ease + ', opacity ' + ease + ', transform ' + ease;
        e.panel.style.height = '0px';
        e.panel.style.opacity = '.3';
        e.panel.style.transform = 'translateY(4px)';
        inlineTimer = setTimeout(done, 260);
      }
      if (restoreFocus) d.btn.focus({ preventScroll: true });
    }

    function toggleInline(card) {
      if (inlineClosing) {
        clearTimeout(inlineTimer);
        inlineClosing.panel.hidden = true;
        clearInlineStyles(inlineClosing.panel);
        inlineClosing = null;
        inlineTimer = null;
      }
      if (inlineEntry && inlineEntry.card === card) {
        closeInline(true);
        return;
      }
      if (inlineEntry) {
        closeInline(false, true);
      }
      if (activeEntry || closingEntry) cancelActiveCleanly();
      openInline(card);
    }

    // Re-evaluate after resize, orientation change, zoom and font load: close safely if the mode changed.
    function checkMode() {
      if (inlineEntry || inlineClosing) {
        const cur = inlineEntry || inlineClosing;
        if (modeOf(cur.card._toolData.grid) !== 'inline') {
          closeInline(false, true);
        }
      }
      if (activeEntry && modeOf(activeEntry.grid) === 'inline') {
        const { takeover, trigger } = activeEntry;
        const restoreFocus = takeover.contains(document.activeElement);
        cancelActiveCleanly();
        if (restoreFocus) trigger.focus({ preventScroll: true });
      }
      for (const shelf of shelves) {
        const grid = shelf.querySelector('.toolkit-grid');
        if (!grid) continue;
        const mode = modeOf(grid);
        if (grid.dataset.toolLayout === mode) continue;
        grid.dataset.toolLayout = mode;
        for (const card of grid.querySelectorAll('.tool-card')) {
          const tool = card._toolData;
          if (tool) tool.btn.setAttribute('aria-controls', mode === 'inline' ? inlinePanel(card).id : tool.takeover.id);
        }
      }
    }
    window.addEventListener('orientationchange', checkMode);
    if (managedEmbed) window.addEventListener('professional-embed-modechange', checkMode);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(checkMode);

    if (shelves.length) {
      html.classList.add('toolkit-ready');
      checkMode();
    }

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        if (inlineEntry) {
          closeInline(true);
        } else if (activeEntry) {
          closeActive(true);
        }
      }
    });

    window.addEventListener('resize', () => {
      cancelAnimationFrame(modeRaf);
      modeRaf = requestAnimationFrame(checkMode);
      if (activeEntry && !isTransitioning) {
        activeEntry.stage.style.height = activeEntry.takeover.offsetHeight + 'px';
      }
    }, { passive: true });
  })();

  const mq = matchMedia('(min-width:1024px) and (min-height:600px) and (prefers-reduced-motion:no-preference)');
  const clamp = v => Math.max(0, Math.min(1, v));
  const top = el => el.getBoundingClientRect().top + scrollY;
  let enh = false, queued = false;

  /* Snippet interactive state controller */
  const snippetData = {
    'kuro': { tag: 'Kuro · Podcast studio', href: '#kuro', caption: 'Home, Create/Studio, Episodes & AI Failover · Local showcase.' },
    'udm-radar': { tag: 'UDM-RADAR · Student portal', href: '#udm-radar', caption: 'Current CCS student interface · fictional demo data.' },
    'studyquest': { tag: 'StudyQuest · Learning path', href: '#studyquest', caption: 'Course, review and assessment interfaces · fictional demo data.' }
  };
  const frows = $$('.frow'), views = $$('.snippet-view'), mtabs = $$('.mtab');
  const mobileTabs = document.querySelector('.mobile-tabs');
  if (mobileTabs) mobileTabs.hidden = false;
  const snippetTag = document.getElementById('snippet-tag');
  const snippetJump = document.getElementById('snippet-jump-link');

  // Transition between measured content heights, then restore intrinsic sizing.
  const previewBody = document.querySelector('.snippet-body');
  const reducePreviewMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const previewResizes = new Map();
  function finishPreviewResize(container) {
    const resize = previewResizes.get(container);
    if (!resize) return;
    clearTimeout(resize.timer);
    cancelAnimationFrame(resize.frame);
    container.style.transition = resize.transition;
    container.style.height = resize.height;
    container.style.overflow = resize.overflow;
    previewResizes.delete(container);
  }
  function finishAllPreviewResizes() {
    [...previewResizes.keys()].forEach(finishPreviewResize);
  }
  function resizePreview(container, change) {
    const from = container.getBoundingClientRect().height;
    finishPreviewResize(container);
    change();
    if (reducePreviewMotion.matches) return;
    const to = container.getBoundingClientRect().height;
    if (Math.abs(from - to) < 1) return;
    const resize = { transition: container.style.transition, height: container.style.height, overflow: container.style.overflow };
    previewResizes.set(container, resize);
    container.style.overflow = 'hidden';
    container.style.transition = 'none';
    container.style.height = from + 'px';
    void container.offsetHeight;
    container.style.transition = 'height 280ms cubic-bezier(.2,.7,.2,1)';
    resize.frame = requestAnimationFrame(() => { container.style.height = to + 'px'; });
    resize.timer = setTimeout(() => finishPreviewResize(container), 320);
  }
  window.addEventListener('resize', finishAllPreviewResizes);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { finishAllPreviewResizes(); layout(); });

  function setSnippet(key) {
    if (!snippetData[key]) return;
    if (key !== 'kuro') {
      const ovKuro = document.querySelector('#view-kuro .demo-kuro');
      ovKuro?._kuroController?.teardown3D?.(false);
    }
    frows.forEach(r => {
      const match = r.dataset.target === key;
      r.classList.toggle('active', match);
      const stateEl = r.querySelector('.state');
      if (stateEl) stateEl.textContent = match ? 'Previewing' : 'Hover to preview';
    });
    mtabs.forEach(b => {
      b.classList.toggle('active', b.dataset.tab === key);
      b.setAttribute('aria-pressed', String(b.dataset.tab === key));
    });
    if (!document.getElementById('view-' + key).classList.contains('active')) {
      resizePreview(previewBody, () => views.forEach(v => {
        v.classList.toggle('active', v.id === 'view-' + key);
      }));
    }
    if (snippetTag) snippetTag.textContent = snippetData[key].tag;
    document.querySelector('.snippet-caption').textContent = snippetData[key].caption;
    if (snippetJump) snippetJump.setAttribute('href', snippetData[key].href);
  }

  // Pointer hover and keyboard focus
  frows.forEach(r => {
    r.addEventListener('mouseenter', () => setSnippet(r.dataset.target));
    r.addEventListener('focus', () => setSnippet(r.dataset.target));
  });

  // Mobile quick tab buttons
  mtabs.forEach(b => {
    b.addEventListener('click', () => setSnippet(b.dataset.tab));
  });

  // Layout changes can move a button under a stationary pointer. Count only
  // actual pointer movement so those synthetic entries cannot trigger a loop.
  let pointerRevision = 0, pointerPosition = null;
  function trackPointer(event) {
    if (event.pointerType !== 'mouse' && event.pointerType !== 'pen') return;
    if (!pointerPosition || event.clientX !== pointerPosition.x || event.clientY !== pointerPosition.y) {
      pointerRevision++;
      pointerPosition = { x: event.clientX, y: event.clientY };
    }
  }
  document.addEventListener('pointermove', trackPointer, true);
  document.addEventListener('pointerdown', trackPointer, true);

  // Each reconstruction owns its own preview state. Hover is an enhancement;
  // focus, activation and touch use the same controls without navigating.
  document.querySelectorAll('[data-demo-project]').forEach(demo => {
    const nav = demo.querySelector('.demo-nav, .demo-tabs');
    const fallback = demo.querySelector('.demo-nav-static, .demo-study-nav-static, .demo-pcs-nav-static, .demo-kuro-nav-static');
    if (!nav || !fallback) return;
    nav.hidden = false;
    fallback.hidden = true;
    const buttons = [...nav.querySelectorAll('[data-demo-target]')];
    const pages = [...demo.querySelectorAll('[data-demo-view]')];
    let hoverTimer, hoverCandidate, lastSelectionRevision = -1;
    const cancelHover = () => {
      clearTimeout(hoverTimer);
      hoverTimer = undefined;
      hoverCandidate = null;
    };
    const select = button => {
      cancelHover();
      if (button.getAttribute('aria-pressed') === 'true') return;
      lastSelectionRevision = pointerRevision;
      const change = () => {
        buttons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
        pages.forEach(page => { page.hidden = page.dataset.demoView !== button.dataset.demoTarget; });
        demo._kuroController?.onTabChange?.(button.dataset.demoTarget);
      };
      const container = demo.closest('.snippet-body, .chapter-preview');
      if (container) resizePreview(container, change);
      else change();
    };
    const scheduleHover = (button, event) => {
      if (event.pointerType !== 'mouse' && event.pointerType !== 'pen') return;
      if (button.getAttribute('aria-pressed') === 'true') { cancelHover(); return; }
      if (lastSelectionRevision === pointerRevision || hoverCandidate === button) return;
      cancelHover();
      hoverCandidate = button;
      hoverTimer = setTimeout(() => {
        if (button.matches(':hover')) select(button);
        else cancelHover();
      }, 200);
    };
    buttons.forEach(button => {
      button.addEventListener('pointerenter', event => scheduleHover(button, event));
      button.addEventListener('pointermove', event => scheduleHover(button, event));
      button.addEventListener('pointerleave', () => { if (hoverCandidate === button) cancelHover(); });
      button.addEventListener('focus', () => select(button));
      button.addEventListener('click', () => select(button));
    });
  });

  initKuroDemos(document, { scoped: false });

  /* UDM-RADAR & StudyQuest Interactive Expanded Modal Controls (live state survives teleportation) */
  (() => {
    const RADAR_SERIES = {
      term: { sub: 'Term GWA · All 5 synthetic subjects', prelim: 2.69, midterm: 2.91, est: 3.01 },
      it101: { sub: 'IT 101 · Fundamentals of Programming', prelim: 2.75, midterm: 3.00, est: 3.15 },
      it102: { sub: 'IT 102 · Web Systems & Technologies', prelim: 2.90, midterm: 3.05, est: 3.10 },
      it201: { sub: 'IT 201 · Data Structures & Algorithms', prelim: 2.25, midterm: 2.50, est: 2.65 },
    };
    const gwaToY = (val) => (80 - ((val - 1.0) / 3.0) * 60).toFixed(1);

    document.querySelectorAll('.demo-radar[data-demo-project="radar"]').forEach(demo => {
      const noteEl = demo.querySelector('[data-radar-triage-note]');
      const rows = [...demo.querySelectorAll('[data-radar-row-note]')];
      rows.forEach(row => {
        const pick = () => {
          rows.forEach(r => r.classList.toggle('is-selected', r === row));
          if (noteEl) noteEl.textContent = row.dataset.radarRowNote;
        };
        row.addEventListener('click', pick);
        row.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); }
        });
      });

      const selectEl = demo.querySelector('[data-radar-subject]');
      const subEl = demo.querySelector('[data-radar-trend-sub]');
      const pVal = demo.querySelector('[data-radar-prelim]');
      const mVal = demo.querySelector('[data-radar-midterm]');
      const eVal = demo.querySelector('[data-radar-estimate]');
      const area = demo.querySelector('[data-radar-area]');
      const l1 = demo.querySelector('[data-radar-l1]');
      const l2 = demo.querySelector('[data-radar-l2]');
      const pt1 = demo.querySelector('[data-radar-p1]');
      const pt2 = demo.querySelector('[data-radar-p2]');
      const pt3 = demo.querySelector('[data-radar-p3]');
      const v1 = demo.querySelector('[data-radar-v1]');
      const v2 = demo.querySelector('[data-radar-v2]');
      const v3 = demo.querySelector('[data-radar-v3]');
      const readout = demo.querySelector('[data-radar-readout]');

      let currentSeries = RADAR_SERIES.it101;
      const updateReadout = (period) => {
        if (!readout) return;
        const val = period === 'Prelim' ? currentSeries.prelim : period === 'Midterm' ? currentSeries.midterm : currentSeries.est;
        const tag = period === 'Estimate' ? 'Advisory projection (human review)' : 'Recorded synthetic period';
        readout.textContent = `${period}: ${val.toFixed(2)} / 4.00 · ${tag}`;
      };

      const applySeries = (key) => {
        const s = RADAR_SERIES[key] || RADAR_SERIES.it101;
        currentSeries = s;
        const y1 = gwaToY(s.prelim), y2 = gwaToY(s.midterm), y3 = gwaToY(s.est);
        if (subEl) subEl.textContent = s.sub;
        if (pVal) pVal.textContent = s.prelim.toFixed(2);
        if (mVal) mVal.textContent = s.midterm.toFixed(2);
        if (eVal) eVal.textContent = s.est.toFixed(2);
        if (area) area.setAttribute('points', `64,80 64,${y1} 196,${y2} 328,${y3} 328,80`);
        if (l1) { l1.setAttribute('y1', y1); l1.setAttribute('y2', y2); }
        if (l2) { l2.setAttribute('y1', y2); l2.setAttribute('y2', y3); }
        if (pt1) pt1.setAttribute('cy', y1);
        if (pt2) pt2.setAttribute('cy', y2);
        if (pt3) pt3.setAttribute('y', (parseFloat(y3) - 4.5).toFixed(1));
        if (v1) { v1.setAttribute('y', (parseFloat(y1) - 10).toFixed(1)); v1.textContent = s.prelim.toFixed(2); }
        if (v2) { v2.setAttribute('y', (parseFloat(y2) - 10).toFixed(1)); v2.textContent = s.midterm.toFixed(2); }
        if (v3) { v3.setAttribute('y', (parseFloat(y3) - 10).toFixed(1)); v3.textContent = s.est.toFixed(2); }
        if (readout) readout.textContent = `Showing ${s.sub} · Hover or focus a point for period details.`;
      };

      if (selectEl) {
        selectEl.value = 'it101';
        selectEl.addEventListener('change', () => applySeries(selectEl.value));
      }
      [[pt1, 'Prelim'], [pt2, 'Midterm'], [pt3, 'Estimate']].forEach(([el, label]) => {
        if (!el) return;
        el.addEventListener('pointerenter', () => updateReadout(label));
        el.addEventListener('focus', () => updateReadout(label));
      });
    });

    document.querySelectorAll('.demo-study[data-demo-project="study"]').forEach((demo, idx) => {
      // Make radio group names unique per demo instance so overview & panel never collide
      demo.querySelectorAll('input[type="radio"]').forEach(r => { r.name = `sq-q-${idx}`; });
      demo.querySelectorAll('[data-demo-jump]').forEach(btn => {
        btn.addEventListener('click', () => {
          const target = demo.querySelector(`.demo-tabs [data-demo-target="${btn.dataset.demoJump}"]`);
          if (target) target.click();
        });
      });

      const quizWrap = demo.querySelector('[data-sq-quiz]');
      if (!quizWrap) return;
      const checkBtn = quizWrap.querySelector('[data-sq-check]');
      const feedbackEl = quizWrap.querySelector('[data-sq-feedback]');
      const radios = [...quizWrap.querySelectorAll('input[type="radio"]')];
      radios.forEach(r => {
        r.addEventListener('change', () => {
          if (feedbackEl) {
            feedbackEl.textContent = '';
            feedbackEl.className = 'sq-quiz-feedback';
          }
        });
      });
      if (checkBtn) {
        checkBtn.addEventListener('click', () => {
          const picked = radios.find(r => r.checked);
          if (!feedbackEl) return;
          if (!picked) {
            feedbackEl.textContent = 'Choose an option first to check your answer.';
            feedbackEl.className = 'sq-quiz-feedback is-warn';
            return;
          }
          if (picked.value === 'for') {
            feedbackEl.textContent = 'Correct! A for loop fits a known number of iterations (+25 XP · demo).';
            feedbackEl.className = 'sq-quiz-feedback is-ok';
          } else {
            feedbackEl.textContent = 'Not quite — try again! Think about which loop tracks an explicit start, stop, and step count.';
            feedbackEl.className = 'sq-quiz-feedback is-err';
          }
        });
      }
    });
  })();

  /* Expandable Floating Snippet Modal (Live DOM teleportation so state & 3D Kuro survive expand/collapse) */
  (() => {
    const modal = document.getElementById('snippet-expand-dialog');
    const mount = document.getElementById('snippet-modal-mount');
    const titleEl = modal?.querySelector('[data-snippet-modal-title]');
    const closeBtn = modal?.querySelector('[data-snippet-modal-close]');
    const expandBtns = $$('[data-snippet-expand]');
    if (!modal || !mount || typeof modal.showModal !== 'function' || !expandBtns.length) return;

    let activeSession = null;
    let closingTimer = 0;

    const finalizeClose = () => {
      if (!activeSession) return;
      clearTimeout(closingTimer);
      const { demo, placeholder, trigger, pageScroll, pageScrollX } = activeSession;
      activeSession = null;
      modal.classList.remove('is-open', 'is-closing');
      demo.classList.remove('is-expanded');
      if (placeholder && placeholder.parentNode) {
        placeholder.parentNode.insertBefore(demo, placeholder);
        placeholder.remove();
      }
      if (modal.open) modal.close();
      window.dispatchEvent(new Event('resize'));
      if (trigger && typeof trigger.focus === 'function') trigger.focus({ preventScroll: true });
      if (scrollY !== pageScroll) scrollTo({ top: pageScroll, left: pageScrollX, behavior: 'instant' });
    };

    const closeExpanded = () => {
      if (!activeSession || modal.classList.contains('is-closing')) return;
      if (motion.matches) {
        finalizeClose();
        return;
      }
      modal.classList.add('is-closing');
      modal.classList.remove('is-open');
      closingTimer = window.setTimeout(finalizeClose, 145);
    };

    const openExpanded = (trigger) => {
      if (activeSession || modal.open) return;
      const mode = trigger.dataset.snippetExpand;
      let demo = null;
      let heading = trigger.dataset.expandTitle || 'Interactive Preview';

      if (mode === 'overview') {
        const activeView = document.querySelector('#overview .snippet-view.active');
        demo = activeView ? activeView.querySelector('.project-demo') : null;
        if (snippetTag && snippetTag.textContent.trim()) heading = snippetTag.textContent.trim();
      } else {
        const figure = trigger.closest('.chapter-preview');
        demo = figure ? figure.querySelector('.project-demo') : null;
      }
      if (!demo || !demo.parentNode) return;

      const pageScroll = scrollY;
      const pageScrollX = scrollX;
      const rect = demo.getBoundingClientRect();
      const placeholder = document.createElement('div');
      placeholder.className = 'snippet-teleport-placeholder';
      placeholder.style.minHeight = `${Math.max(220, Math.round(rect.height))}px`;
      placeholder.setAttribute('aria-hidden', 'true');

      demo.parentNode.insertBefore(placeholder, demo);
      mount.replaceChildren(demo);
      demo.classList.add('is-expanded');
      if (titleEl) titleEl.textContent = heading;

      activeSession = { demo, placeholder, trigger, pageScroll, pageScrollX };
      modal.classList.remove('is-closing');
      modal.showModal();
      requestAnimationFrame(() => {
        modal.classList.add('is-open');
        window.dispatchEvent(new Event('resize'));
      });
      if (closeBtn) closeBtn.focus({ preventScroll: true });
      if (scrollY !== pageScroll) scrollTo({ top: pageScroll, left: pageScrollX, behavior: 'instant' });
    };

    expandBtns.forEach(btn => {
      btn.addEventListener('click', () => openExpanded(btn));
    });
    if (closeBtn) closeBtn.addEventListener('click', closeExpanded);
    modal.addEventListener('click', (event) => {
      if (event.target === modal) closeExpanded();
    });
    modal.addEventListener('cancel', (event) => {
      event.preventDefault();
      closeExpanded();
    });
  })();

  /* Contact quick-copy email icon button with smooth check animation & polite live announcement */
  (() => {
    const copyBtn = document.querySelector('[data-copy-email]');
    if (!copyBtn) return;
    const email = copyBtn.dataset.copyEmail;
    const statusEl = document.getElementById('contact-copy-status');
    let resetTimer = 0;

    const announceCopied = (ok) => {
      copyBtn.classList.toggle('is-copied', ok);
      if (statusEl) {
        statusEl.textContent = '';
        requestAnimationFrame(() => {
          statusEl.textContent = ok
            ? `Copied ${email}`
            : `Clipboard unavailable. Email address: ${email}`;
        });
      }
      clearTimeout(resetTimer);
      resetTimer = setTimeout(() => {
        copyBtn.classList.remove('is-copied');
      }, 1850);
    };

    copyBtn.addEventListener('click', async () => {
      try {
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          await navigator.clipboard.writeText(email);
          announceCopied(true);
          return;
        }
      } catch (_) {}

      try {
        const ta = document.createElement('textarea');
        ta.value = email;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand('copy');
        ta.remove();
        announceCopied(Boolean(ok));
      } catch (_) {
        announceCopied(false);
      }
    });
  })();

  // Supporting-project media: one reusable dialog shared by Audiary and CyberDefender.
  // Direct image links remain the fallback when dialogs are unavailable or JavaScript is disabled.
  const mediaDialog = document.querySelector('.media-lightbox');
  const mediaTriggers = $$('.media-image-link, .audiary-image-link');
  if (mediaDialog && typeof mediaDialog.showModal === 'function' && mediaTriggers.length) {
    const dialogTitle = mediaDialog.querySelector('#media-lightbox-title') || mediaDialog.querySelector('.media-lightbox-bar p');
    const dialogImg = mediaDialog.querySelector('.media-lightbox-img') || mediaDialog.querySelector('img');
    const dialogClose = mediaDialog.querySelector('.media-lightbox-bar button');
    let activeMediaTrigger = null;

    mediaTriggers.forEach(trigger => {
      trigger.setAttribute('aria-haspopup', 'dialog');
      trigger.addEventListener('click', event => {
        event.preventDefault();
        activeMediaTrigger = trigger;
        const src = trigger.getAttribute('href') || trigger.dataset.mediaSrc;
        const title = trigger.dataset.mediaTitle || 'Project screenshot';
        const alt = trigger.dataset.mediaAlt || title;
        if (dialogTitle) dialogTitle.textContent = title;
        if (dialogImg) {
          dialogImg.src = src;
          dialogImg.alt = alt;
          if (trigger.dataset.mediaWidth) dialogImg.setAttribute('width', trigger.dataset.mediaWidth);
          if (trigger.dataset.mediaHeight) dialogImg.setAttribute('height', trigger.dataset.mediaHeight);
        }
        mediaDialog.showModal();
      });
    });

    if (dialogClose) dialogClose.addEventListener('click', () => mediaDialog.close());
    mediaDialog.addEventListener('click', event => {
      if (event.target === mediaDialog) mediaDialog.close();
    });
    mediaDialog.addEventListener('close', () => {
      const target = activeMediaTrigger;
      activeMediaTrigger = null;
      if (target && typeof target.focus === 'function') target.focus({ preventScroll: true });
    });
  }

  /* Public résumé: one image-preview dialog, opened from every View résumé control. */
  const resumeDialog = document.getElementById('resume-dialog');
  if (resumeDialog) {
    const resumeOpeners = $$('[data-resume-open]');
    const resumeClose = resumeDialog.querySelector('[data-resume-close]');
    const resumeScroll = resumeDialog.querySelector('.resume-dialog-scroll');
    const resumePreview = resumeDialog.querySelector('.resume-preview img');
    const resumeError = resumeDialog.querySelector('.resume-dialog-error');
    const resumePdf = resumeDialog.querySelector('[data-resume-download]').getAttribute('href');
    const resumeName = 'Jendrick_Coniconde_Resume.pdf';
    const resumeFigure = resumeDialog.querySelector('.resume-preview');
    const resumeZoomIn = resumeDialog.querySelector('[data-resume-zoom-in]');
    const resumeZoomOut = resumeDialog.querySelector('[data-resume-zoom-out]');
    const resumeFit = resumeDialog.querySelector('[data-resume-fit]');
    const resumeZoomLabel = resumeDialog.querySelector('[data-resume-zoom-value]');
    let resumeTrigger = null;

    /* Zoom model: 1 is "Fit page" — the whole document scaled into the viewport.
       Percentages reported to the visitor are absolute (natural px × percent),
       while the steps they move through are relative to the fitted page. */
    const ZOOM_MIN = 1;            // multiplier of the fit scale (1 = Fit page)
    const ZOOM_MAX_WIDTH = 2;      // never wider than 2× the document's own pixels
    let resumeFitScale = 1;
    let resumeScale = 1;           // multiplier of fit scale
    let resumeZoomReset = true;    // scale is still "fit" (label shows Fit page)
    let resumeZoomTimer = 0;

    // Space the viewer may use: the viewport's width, and whatever vertical room
    // is left once the header, toolbar and footer are laid out. The scroller's own
    // height depends on the sheet, so it cannot be used to size the sheet.
    const availableBox = () => {
      const cs = getComputedStyle(resumeScroll);
      const padX = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
      const padY = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);
      // Measure the bars directly: the scroller's own height already reflects the
      // sheet it contains, so deriving the budget from it would be circular.
      const panel = resumeDialog.querySelector('.resume-dialog-panel');
      // Height of the header, toolbar and footer only — never the sheet itself.
      const bars = [...panel.children]
        .filter(el => el !== resumeScroll)
        .reduce((sum, el) => sum + el.getBoundingClientRect().height, 0);
      // The dialog's own limit (94dvh) is the budget the panel can grow into.
      const dcs = getComputedStyle(resumeDialog);
      const limit = parseFloat(dcs.maxBlockSize) || parseFloat(dcs.maxHeight) || resumeDialog.getBoundingClientRect().height;
      const room = Math.max(0, limit - bars - padY);
      return { w: resumeScroll.getBoundingClientRect().width - padX, h: room };
    };

    const measureFit = () => {
      const img = resumePreview;
      if (!img || !img.naturalWidth) return 1;
      const box = availableBox();
      if (box.w <= 0 || !isFinite(box.h)) return resumeFitScale || 1;
      const byWidth = box.w / img.naturalWidth;
      const scale = box.h > 0 ? Math.min(byWidth, box.h / img.naturalHeight) : byWidth;
      return scale || 1;
    };

    // Scale is stored as a fraction of the document's own pixel width, so the
    // label, the rendered size and the scroll area can never disagree. Steps are
    // relative to Fit page: with a ~28% fit scale, absolute 33%/50% steps barely
    // change anything while 100% quadruples the sheet. Relative steps keep every
    // press the same size of change, and the label still reports the real value.
    const ZOOM_RELATIVE = [1, 1.5, 2, 2.5, 3, 3.5, 4];
    const ZOOM_MAX_RELATIVE = 4;   // 4× the fitted page ≈ 100–115% of native size
    const currentPercent = () => Math.round(resumeFitScale * resumeScale * 100);
    const maxScale = () => Math.min(ZOOM_MAX_RELATIVE, ZOOM_MAX_WIDTH / Math.max(0.0001, resumeFitScale));

    const applyZoom = () => {
      const w = Math.round(resumePreview.naturalWidth * resumeFitScale * resumeScale);
      resumePreview.style.width = w + 'px';
      resumePreview.style.height = 'auto';
      resumeZoomLabel.textContent = resumeZoomReset ? 'Fit page' : currentPercent() + '%';
      resumeZoomOut.disabled = resumeZoomReset || resumeScale <= ZOOM_MIN;
      resumeZoomIn.disabled = resumeScale >= maxScale() - 0.001;
    };

    // Restore the viewer's centre, not the document's top-left, when re-scaling.
    const setZoom = (next, { center = true } = {}) => {
      const from = resumeScale;
      if (!resumeFitScale) resumeFitScale = measureFit();
      const target = Math.min(maxScale(), Math.max(ZOOM_MIN, next));
      if (Math.abs(target - from) < 0.001) return;
      const box = resumeScroll;
      const cx = (box.scrollLeft + box.clientWidth / 2) / Math.max(1, box.scrollWidth);
      const cy = (box.scrollTop + box.clientHeight / 2) / Math.max(1, box.scrollHeight);
      resumeScale = target;
      resumeZoomReset = Math.abs(target - ZOOM_MIN) < 0.001;
      // Animate every zoom change, in and out, including returns to Fit page.
      resumeScroll.classList.add('is-zooming');
      clearTimeout(resumeZoomTimer);
      resumeZoomTimer = setTimeout(() => resumeScroll.classList.remove('is-zooming'), 240);
      applyZoom();
      // Switch the viewport between "centred page" and "scrollable sheet".
      resumeScroll.classList.toggle('is-fitted', resumeZoomReset);
      const newW = resumePreview.offsetWidth, newH = resumePreview.offsetHeight;
      if (resumeZoomReset) {
        box.scrollLeft = 0; box.scrollTop = 0;
      } else if (center) {
        box.scrollLeft = cx * (newW + 8) - box.clientWidth / 2;
        box.scrollTop = cy * (newH + 16) - box.clientHeight / 2;
      } else {
        box.scrollLeft = 0; box.scrollTop = 0;
      }
    };
    const fitResume = ({ animate = false } = {}) => {
      resumeFitScale = measureFit();
      resumeScale = ZOOM_MIN;
      resumeZoomReset = true;
      if (animate) {
        resumeScroll.classList.add('is-zooming');
        clearTimeout(resumeZoomTimer);
        resumeZoomTimer = setTimeout(() => resumeScroll.classList.remove('is-zooming'), 240);
      } else {
        resumeScroll.classList.remove('is-zooming');
        clearTimeout(resumeZoomTimer);
      }
      clearTimeout(resumeZoomTimer);
      if (animate) resumeZoomTimer = setTimeout(() => resumeScroll.classList.remove('is-zooming'), 240);
      applyZoom();
      resumeScroll.classList.add('is-fitted');
      resumeScroll.scrollLeft = 0;
      resumeScroll.scrollTop = 0;
    };
    // Each press moves one relative step: Fit page → 1.5× → 2× → 2.5× …
    const zoomStep = direction => {
      if (!resumeFitScale) resumeFitScale = measureFit();
      const from = resumeScale;
      const next = direction > 0
        ? (ZOOM_RELATIVE.find(s => s > from + 0.001) || ZOOM_MAX_RELATIVE)
        : ([...ZOOM_RELATIVE].reverse().find(s => s < from - 0.001) || ZOOM_MIN);
      setZoom(next);
    };

    const canShowResume = typeof resumeDialog.showModal === 'function';
    const openResume = trigger => {
      if (!canShowResume) { location.href = resumePdf; return; }
      resumeTrigger = trigger;
      const pageScroll = scrollY, pageScrollX = scrollX;
      const wasOpen = resumeDialog.open;
      resumeDialog.showModal();
      if (isCompactEmbed()) {
        resumeClose.focus({ preventScroll: true });
        return;
      }
      fitResume();
      // A freshly opened dialog has no layout yet; measure again once it does.
      // Focus the sheet, not Close: the page behind cannot scroll, and Enter does
      // not immediately re-trigger the close button.
      resumeScroll.focus({ preventScroll: true });
      if (!wasOpen) {
        // Re-fit once the dialog's bars and image have their final sizes.
        const settle = () => { if (!resumeDialog.open) return; if (resumeZoomReset) fitResume(); else setZoom(resumeScale, { center: false }); };
        requestAnimationFrame(settle);
        setTimeout(settle, 80);
        setTimeout(settle, 260);
      }
      if (scrollY !== pageScroll) scrollTo({ top: pageScroll, left: pageScrollX, behavior: 'instant' });
    };
    const closeResume = () => resumeDialog.close();

    resumeOpeners.forEach(button => {
      button.addEventListener('click', () => openResume(button));
    });
    resumeClose.addEventListener('click', closeResume);
    resumeDialog.addEventListener('click', event => {
      if (event.target === resumeDialog) closeResume();
    });
    // Return focus to the exact control that opened the dialog, keeping the page
    // at the position the visitor left it at instead of jumping to that control.
    resumeDialog.addEventListener('close', () => {
      const target = resumeTrigger;
      const pageScroll = scrollY, pageScrollX = scrollX;
      resumeTrigger = null;
      if (target && typeof target.focus === 'function') target.focus({ preventScroll: true });
      if (scrollY !== pageScroll) scrollTo({ top: pageScroll, left: pageScrollX, behavior: 'instant' });
    });
    resumeDialog.addEventListener('cancel', event => {
      event.preventDefault();
      closeResume();
    });

    resumeZoomIn.addEventListener('click', () => zoomStep(1));
    resumeZoomOut.addEventListener('click', () => zoomStep(-1));
    resumeFit.addEventListener('click', () => { fitResume({ animate: true }); resumeScroll.focus({ preventScroll: true }); });

    // Keyboard zoom, but only while the viewer is what the visitor is using.
    resumeDialog.addEventListener('keydown', event => {
      if (isCompactEmbed() || event.ctrlKey || event.metaKey || event.altKey) return;
      const key = event.key;
      if (key === '+' || key === '=') { event.preventDefault(); zoomStep(1); }
      else if (key === '-' || key === '_') { event.preventDefault(); zoomStep(-1); }
      else if (key === '0') { event.preventDefault(); fitResume({ animate: true }); }
    });

    // Refit when the viewport changes, so "Fit page" stays fit after rotation or
    // a window resize. A zoomed sheet keeps its zoom and just re-centres.
    let resumeResizeFrame = 0;
    addEventListener('resize', () => {
      if (!resumeDialog.open || isCompactEmbed()) return;
      cancelAnimationFrame(resumeResizeFrame);
      resumeResizeFrame = requestAnimationFrame(() => {
        if (resumeZoomReset) { fitResume(); return; }
        const pct = currentPercent();
        resumeFitScale = measureFit();
        setZoom(pct / 100 / resumeFitScale);
      });
    });

    // Native `download` is preferred. Only step in because a browser would render
    // the PDF in place instead of saving it, so the page never navigates away.
    const saveResume = event => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (typeof fetch !== 'function' || !URL.createObjectURL) return;
      event.preventDefault();
      if (resumeError) { resumeError.hidden = true; resumeError.textContent = ''; }
      fetch(resumePdf, { credentials: 'same-origin' })
        .then(response => {
          if (!response.ok) throw new Error('HTTP ' + response.status);
          return response.blob();
        })
        .then(blob => {
          // Make sure the saved file keeps the PDF type even if the host omits it.
          const objectUrl = URL.createObjectURL(blob.type ? blob : new Blob([blob], { type: 'application/pdf' }));
          const link = document.createElement('a');
          link.href = objectUrl;
          link.download = resumeName;
          link.rel = 'noopener';
          document.body.appendChild(link);
          link.click();
          link.remove();
          setTimeout(() => URL.revokeObjectURL(objectUrl), 30000);
        })
        .catch(() => {
          if (!resumeError) { location.href = resumePdf; return; }
          resumeError.textContent = 'The download could not start. Use “Open PDF in browser” instead.';
          resumeError.hidden = false;
        });
    };
    $$('[data-resume-download]').forEach(link => link.addEventListener('click', saveResume));

    // A preview that never loaded can only be reached once the dialog opens,
    // so detect the failure then instead of silently showing an empty box.
    resumePreview.addEventListener('error', () => {
      if (!resumeError) return;
      resumeError.textContent = 'The résumé preview could not load. Use “Download PDF” or “Open PDF in browser”.';
      resumeError.hidden = false;
    });
    if (resumePreview.complete && resumePreview.naturalWidth === 0) {
      resumePreview.dispatchEvent(new Event('error'));
    }
  }

  /* Shared Capability Detail Dialog */
  const capDialog = document.getElementById('capability-dialog');
  const capTriggers = $$('.cap-card[data-cap-key]');
  if (capDialog && typeof capDialog.showModal === 'function' && capTriggers.length) {
    const capabilityData = {
      'ui-direction': {
        title: 'UI & interface direction',
        scope: 'Define structure, labels, navigation, and review criteria.',
        contribution: 'Translate project requirements into clear screen hierarchy, labels, and navigation flows, then review and refine the built interface so user states and actions remain easy to scan across desktop and mobile viewports.',
        evidence: 'Kuro (SLAY HACKS 2026) · UDM-RADAR · StudyQuest · Portfolio Hub'
      },
      'frontend': {
        title: 'Front-end implementation',
        scope: 'Build and refine responsive HTML, CSS, JavaScript, Next.js/React, and Three.js interfaces.',
        contribution: 'Implement semantic HTML, theme-aware CSS, vanilla ES modules, Next.js/React/TypeScript studio UIs, and lazy-loaded Three.js WebGL scenes with reduced-motion SVG/2D fallbacks across portfolio, hackathon, and team builds.',
        evidence: 'Kuro · Portfolio Hub (Professional & Explore CRT) · StudyQuest · Mini PCS'
      },
      'qa-testing': {
        title: 'QA & browser testing',
        scope: 'Verify workflows, edge cases, API responses, prompt-injection boundaries, and defect reports.',
        contribution: 'Execute exploratory, headless Chromium, and automated regression testing across desktop and mobile viewports, design positive, negative, boundary, and security test cases, validate API failover and error handling, and document reproducible reports with evidence.',
        evidence: 'Kuro (30/30 suites · 14/14 Chromium QA · 8/8 injection tests) · Junior QA Practical Assessment · UDM-RADAR · StudyQuest'
      },
      'systems-integration': {
        title: 'Systems integration',
        scope: 'Connect interfaces to application logic, databases, offline storage, and external AI/TTS APIs.',
        contribution: 'Connect front-end workflows to multi-tier AI failover pipelines, Deepgram Aura-2 TTS stitching, IndexedDB offline libraries, relational data, and Airtable backends while enforcing strict Zod/Pydantic schema validation and safe error states.',
        evidence: 'Kuro (Gemini → Groq failover · Deepgram Aura-2 · Zod · WebCodecs) · Mini PCS (Airtable) · UDM-RADAR (PHP / MySQL / Python) · StudyQuest (Django)'
      },
      'planning-leadership': {
        title: 'Planning & project leadership',
        scope: 'Set project scope, coordinate team tasks, and review deliverables.',
        contribution: 'Define feature scope, break work into verified work packages, align teammates on interface and data contracts, use structured AI prompts with human review, and verify completed work against release checklists.',
        evidence: 'Kuro (Co-Creator & Lead · SLAY HACKS 2026) · UDM-RADAR (Project Leader) · StudyQuest (Lead Developer)'
      },
      'cloud-platform': {
        title: 'Cloud & platform exploration',
        scope: 'Configure live Vercel hosting, routing rules, version control, and connected services.',
        contribution: 'Deploy and maintain live web apps on Vercel with repository-root rewrites and 308 redirects, manage branches, worktrees, and pull requests in GitHub, and draw on earlier Windows Azure VM/IIS hosting and Firebase experiments.',
        evidence: 'Vercel (www.jendrick.dev · meetkuro.vercel.app) · GitHub · Azure VM & IIS (earlier hosting history) · Enuhri Art Gallery (Firebase)'
      }
    };

    const capPanel = capDialog.querySelector('.cap-dialog-panel');
    const capIconSlot = capDialog.querySelector('[data-cap-dialog-icon]');
    const capTitle = capDialog.querySelector('[data-cap-dialog-title]');
    const capScope = capDialog.querySelector('[data-cap-dialog-scope]');
    const capContrib = capDialog.querySelector('[data-cap-dialog-contrib]');
    const capEvidence = capDialog.querySelector('[data-cap-dialog-evidence]');
    const capClose = capDialog.querySelector('[data-cap-close]');
    let capTrigger = null;

    const closeCapabilityDialog = () => {
      if (capDialog.open) capDialog.close();
    };

    const openCapabilityDialog = trigger => {
      const data = capabilityData[trigger.dataset.capKey];
      if (!data || capDialog.open) return;
      capTrigger = trigger;
      const pageScroll = scrollY, pageScrollX = scrollX;

      if (capTitle) capTitle.textContent = data.title;
      if (capScope) capScope.textContent = data.scope;
      if (capContrib) capContrib.textContent = data.contribution;
      if (capEvidence) capEvidence.textContent = data.evidence;

      const cardSvg = trigger.querySelector('.cap-svg');
      if (capIconSlot) {
        if (cardSvg) capIconSlot.replaceChildren(cardSvg.cloneNode(true));
        else capIconSlot.replaceChildren();
      }

      capDialog.showModal();
      if (capPanel) capPanel.focus({ preventScroll: true });
      if (scrollY !== pageScroll) scrollTo({ top: pageScroll, left: pageScrollX, behavior: 'instant' });
    };

    capTriggers.forEach(trigger => {
      trigger.addEventListener('click', () => openCapabilityDialog(trigger));
    });

    capClose.addEventListener('click', closeCapabilityDialog);

    capDialog.addEventListener('click', event => {
      if (event.target === capDialog) closeCapabilityDialog();
    });

    capDialog.addEventListener('cancel', event => {
      event.preventDefault();
      closeCapabilityDialog();
    });

    capDialog.addEventListener('close', () => {
      const target = capTrigger;
      const pageScroll = scrollY, pageScrollX = scrollX;
      capTrigger = null;
      if (capIconSlot) capIconSlot.replaceChildren();
      if (capTitle) capTitle.textContent = '';
      if (capScope) capScope.textContent = '';
      if (capContrib) capContrib.textContent = '';
      if (capEvidence) capEvidence.textContent = '';
      if (target && typeof target.focus === 'function') target.focus({ preventScroll: true });
      if (scrollY !== pageScroll) scrollTo({ top: pageScroll, left: pageScrollX, behavior: 'instant' });
    });
  }

  // The unenhanced page keeps both narratives in normal document flow.
  // Once initialized, each case replaces its summary with its own detail.
  function revealCaseControl(control) {
    if (enh) return;
    const rect = control.getBoundingClientRect();
    const safeTop = hdr.offsetHeight + 12;
    const safeBottom = innerHeight - 12;
    const delta = rect.top < safeTop ? rect.top - safeTop : rect.bottom > safeBottom ? rect.bottom - safeBottom : 0;
    if (delta) window.scrollBy({ top: delta, behavior: reducePreviewMotion.matches ? 'instant' : 'smooth' });
  }
  const caseItems = $$('[data-case]').map(root => {
    const summary = root.querySelector('.case-summary');
    const detail = root.querySelector('.case-detail');
    const open = root.querySelector('.case-toggle');
    const back = root.querySelector('.case-back');
    const heading = detail.querySelector('h3');
    const item = { root, summary, detail, open, back, heading, busy: false };
    detail.hidden = true;
    open.hidden = false;
    back.hidden = false;
    root.classList.add('case-ready');

    const change = showDetail => {
      if (item.busy || (showDetail && !detail.hidden) || (!showDetail && !summary.hidden)) return;
      item.busy = true;
      const scrollAtActivation = scrollY;
      const outgoing = showDetail ? summary : detail;
      const incoming = showDetail ? detail : summary;
      open.setAttribute('aria-expanded', String(showDetail));
      const finish = () => {
        const restoreFocus = outgoing.contains(document.activeElement);
        outgoing.hidden = true;
        outgoing.classList.remove('is-out', 'is-in');
        incoming.hidden = false;
        if (!reducePreviewMotion.matches) {
          incoming.classList.add('is-in');
          setTimeout(() => incoming.classList.remove('is-in'), 200);
        }
        if (showDetail) {
          if (restoreFocus) heading.focus({ preventScroll: true });
          if (restoreFocus || (document.activeElement === document.body && Math.abs(scrollY - scrollAtActivation) < 8)) revealCaseControl(heading);
        } else if (restoreFocus) {
          open.focus({ preventScroll: true });
          revealCaseControl(open);
        }
        item.busy = false;
      };
      if (reducePreviewMotion.matches) finish();
      else {
        outgoing.classList.add('is-out');
        setTimeout(finish, 130);
      }
    };
    open.addEventListener('click', () => change(true));
    back.addEventListener('click', () => change(false));
    return item;
  });

  if (caseItems.length) html.classList.add('has-case-controls');

  // Measure invisible clones so the current state, focus and layout stay intact.
  function naturalCaseHeight(item, state) {
    const clone = state.cloneNode(true);
    clone.hidden = false;
    clone.classList.remove('is-out', 'is-in');
    clone.setAttribute('aria-hidden', 'true');
    clone.inert = true;
    clone.removeAttribute('id');
    clone.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'));
    Object.assign(clone.style, { position: 'absolute', left: '0', top: '0', width: '100%', height: 'auto', visibility: 'hidden', pointerEvents: 'none' });
    item.root.appendChild(clone);
    const height = Math.ceil(clone.getBoundingClientRect().height);
    clone.remove();
    return height;
  }
  function naturalPreviewHeights(figure) {
    const clone = figure.cloneNode(true);
    clone.setAttribute('aria-hidden', 'true');
    clone.inert = true;
    clone.removeAttribute('id');
    clone.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'));
    Object.assign(clone.style, {
      position: 'absolute', left: '0', top: '0', width: figure.getBoundingClientRect().width + 'px',
      height: 'auto', visibility: 'hidden', pointerEvents: 'none'
    });
    figure.parentElement.appendChild(clone);
    const pages = [...clone.querySelectorAll('[data-demo-view]')];
    const heights = pages.map(page => {
      pages.forEach(other => { other.hidden = other !== page; });
      return Math.ceil(clone.getBoundingClientRect().height);
    });
    clone.remove();
    return heights;
  }
  function measureCases() {
    if (!matchMedia('(min-width:961px)').matches || !enh) {
      caseItems.forEach(item => {
        item.root.style.removeProperty('--case-h');
        const layout = item.root.closest('.feature-layout');
        if (layout) {
          layout.style.removeProperty('--feature-top');
          layout.style.removeProperty('--feature-head-h');
          layout.style.removeProperty('--feature-body-h');
        }
      });
      return false;
    }

    // Reset properties before measuring intrinsic dimensions
    caseItems.forEach(item => {
      const layout = item.root.closest('.feature-layout');
      if (layout) {
        layout.style.removeProperty('--feature-top');
        layout.style.removeProperty('--feature-head-h');
        layout.style.removeProperty('--feature-body-h');
      }
    });

    const caseMetrics = caseItems.map(item => {
      const layout = item.root.closest('.feature-layout');
      const header = layout.querySelector('.feature-head');
      const style = getComputedStyle(layout);
      const minTop = parseFloat(style.paddingTop) || 0;
      const bottom = parseFloat(style.paddingBottom) || 0;
      const gap = parseFloat(style.rowGap) || 0;
      const headerHeight = Math.ceil(header.getBoundingClientRect().height);
      const summaryH = naturalCaseHeight(item, item.summary);
      const detailH = naturalCaseHeight(item, item.detail);
      const caseH = Math.max(summaryH, detailH);
      const figure = item.root.closest('.feature-body').querySelector('.chapter-preview');
      const previews = naturalPreviewHeights(figure);
      const largestRow = Math.max(caseH, ...previews);
      return { item, layout, minTop, bottom, gap, headerHeight, caseH, largestRow };
    });

    // Compute single shared header height and body baseline across all chapters
    const sharedHeaderH = Math.max(...caseMetrics.map(m => m.headerHeight));
    const sharedBodyH = Math.max(...caseMetrics.map(m => m.largestRow));
    const maxMinTop = Math.max(...caseMetrics.map(m => m.minTop));
    const maxBottom = Math.max(...caseMetrics.map(m => m.bottom));
    const maxGap = Math.max(...caseMetrics.map(m => m.gap));
    const clientH = caseMetrics[0] ? caseMetrics[0].layout.clientHeight : 0;
    const available = clientH - maxBottom - sharedHeaderH - maxGap;
    const centeredTop = Math.round(maxMinTop + Math.max(0, (available - maxMinTop - sharedBodyH) / 2));

    let needsVerticalLayout = false;
    // Disable horizontal enhancement if shared layout cannot fit viewport safely or header exceeds reasonable maximum
    if (available - sharedBodyH < maxMinTop - 1 || sharedHeaderH > 180) {
      needsVerticalLayout = true;
    }

    caseMetrics.forEach(m => {
      m.item.root.style.setProperty('--case-h', m.caseH + 'px');
      m.layout.style.setProperty('--feature-head-h', sharedHeaderH + 'px');
      m.layout.style.setProperty('--feature-body-h', sharedBodyH + 'px');
      m.layout.style.setProperty('--feature-top', centeredTop + 'px');
    });

    return needsVerticalLayout;
  }

  /* Math & Track Geometry */
  let maxX = 1, panelStarts = [], footerVisible = false;
  const END_TOLERANCE = 4;
  const islandWrap = document.getElementById('work-island-wrap');
  const workRuler = document.getElementById('work-ruler');
  const workTicks = $$('[data-work-tick]');

  function measureOverview() {
    const main = document.querySelector('.ov-main');
    if (!matchMedia('(min-width:961px)').matches) {
      main.style.removeProperty('--overview-main-h');
      return;
    }
    const frame = main.querySelector('.snippet-frame');
    const clone = frame.cloneNode(true);
    const projectViews = [...clone.querySelectorAll('.snippet-view')].map(view => ({
      view, key: view.id.replace('view-', '')
    }));
    clone.setAttribute('aria-hidden', 'true');
    clone.inert = true;
    clone.removeAttribute('id');
    clone.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'));
    Object.assign(clone.style, {
      position: 'absolute', left: '0', top: '0', width: frame.getBoundingClientRect().width + 'px',
      height: 'auto', visibility: 'hidden', pointerEvents: 'none'
    });
    const body = clone.querySelector('.snippet-body');
    body.style.removeProperty('height');
    body.style.removeProperty('overflow');
    body.style.removeProperty('transition');
    frame.parentElement.appendChild(clone);
    let tallest = Math.ceil(main.querySelector('.ov-index').getBoundingClientRect().height);
    projectViews.forEach(({ view, key }) => {
      projectViews.forEach(project => project.view.classList.toggle('active', project.view === view));
      clone.querySelector('.snippet-proj-label').textContent = snippetData[key].tag;
      clone.querySelector('.snippet-caption').textContent = snippetData[key].caption;
      const pages = [...view.querySelectorAll('[data-demo-view]')];
      pages.forEach(page => {
        pages.forEach(other => { other.hidden = other !== page; });
        tallest = Math.max(tallest, Math.ceil(clone.getBoundingClientRect().height));
      });
    });
    clone.remove();
    main.style.setProperty('--overview-main-h', tallest + 'px');
  }

  function updateWorkNavigationSpace() {
    // The navigator is absolutely positioned. Measure it without displaying it
    // so chapter introductions can start below it at every supported width.
    const hidden = getComputedStyle(islandWrap).display === 'none';
    const oldDisplay = islandWrap.style.display;
    const oldVisibility = islandWrap.style.visibility;
    if (hidden) { islandWrap.style.visibility = 'hidden'; islandWrap.style.display = 'flex'; }
    const topInset = parseFloat(getComputedStyle(islandWrap).top) || 0;
    const bottom = Math.ceil(topInset + islandWrap.getBoundingClientRect().height);
    islandWrap.style.display = oldDisplay;
    islandWrap.style.visibility = oldVisibility;
    html.style.setProperty('--work-nav-space', bottom + 'px');
  }

  function layout() {
    const hh = hdr.offsetHeight;
    html.style.setProperty('--hh', hh + 'px');
    enh = mq.matches && !isCompactEmbed();
    html.classList.toggle('enh', enh);
    if (enh) updateWorkNavigationSpace();
    const caseOverflow = measureCases();
    measureOverview();

    if (enh) {
      // Use actual panel positions, including after zoom/resize, for travel,
      // clickable destinations, and the single ruler's chapter ticks.
      const trackLeft = track.getBoundingClientRect().left;
      panelStarts = panels.map(p => p.getBoundingClientRect().left - trackLeft);
      maxX = Math.max(1, track.scrollWidth - stage.clientWidth);
      workTicks.forEach((tick, i) => {
        tick.style.setProperty('--tick', (panelStarts[i] / maxX * 100).toFixed(3) + '%');
      });

      // Height safety: if content inside any panel overflows stage, fall back to vertical
      const stageH = innerHeight - hh;
      const overflows = panels.some(p => {
        const wrap = p.querySelector('.wrap');
        return wrap && wrap.scrollHeight > stageH - 20;
      });
      if (overflows || caseOverflow) {
        enh = false;
        html.classList.remove('enh');
        measureCases();
      }
    }

    // Direct, responsive travel ratio: verticalTravel = horizontalTravel * 1.0
    const vertTravel = Math.round(maxX * 1.0);
    run.style.height = enh ? (innerHeight - hdr.offsetHeight + vertTravel) + 'px' : '';
    track.style.transform = '';
    update();
  }

  const span = () => Math.max(1, run.offsetHeight - (innerHeight - hdr.offsetHeight));

  // CurX: continuous mapping directly from vertical scroll position
  function curX() {
    if (!enh) return 0;
    const scrollStart = top(run) - hdr.offsetHeight;
    const p = clamp((scrollY - scrollStart) / span());
    return p * maxX;
  }

  // Target scroll position to center panel i
  function dest(i) {
    if (!enh) return top(panels[i]) - hdr.offsetHeight - 8;
    const scrollStart = top(run) - hdr.offsetHeight;
    const t = panelStarts[i] / maxX;
    return scrollStart + t * span();
  }

  function update() {
    queued = false;
    const hh = hdr.offsetHeight;
    const line = scrollY + hh + 20;
    const remaining = Math.max(0, html.scrollHeight - innerHeight - scrollY);
    const footerBottom = footer ? footer.getBoundingClientRect().bottom : Infinity;
    // Document end is primary; a visible footer supports an 8px rounding
    // allowance. Merely seeing the footer is not enough to mark completion.
    const atEnd = remaining <= END_TOLERANCE ||
      (footerVisible && footerBottom <= innerHeight + 8 && remaining <= 8);
    const contact = secs[secs.length - 1];
    const contactEntry = Math.max(0, top(contact) - (innerHeight - hh));
    const lastScroll = Math.max(0, html.scrollHeight - innerHeight);
    // The final section cannot travel all the way past the header. Use its
    // reachable entry-to-document-end range instead of leaving a stalled line.
    const contactProgress = clamp((scrollY - contactEntry) / Math.max(1, lastScroll - contactEntry));

    // Top global navigation progress
    let a = 0;
    let nearestTop = -Infinity;
    secs.forEach((s, i) => {
      const y = top(s);
      if (y <= line && y > nearestTop) { a = i; nearestTop = y; }
    });
    if (atEnd || (footerVisible && contact.getBoundingClientRect().top < innerHeight - hh)) a = secs.length - 1;
    if (html.dataset.activeSection !== secs[a].id) html.dataset.activeSection = secs[a].id;
    if (isCompactEmbed() && compactSelect.value !== secs[a].id) compactSelect.value = secs[a].id;
    links.forEach((l, i) => {
      const s = secs[i];
      const p = i === secs.length - 1 && atEnd ? 1 :
        i === secs.length - 1 && i === a ? contactProgress :
        i === a ? clamp((line - top(s)) / s.offsetHeight) : i < a ? 1 : 0;
      l.style.setProperty('--p', (p * 100).toFixed(1) + '%');
      l.classList.toggle('past', i < a);
      l.classList.toggle('at-end', i === secs.length - 1 && atEnd);
      if (i === a) l.setAttribute('aria-current', 'location');
      else l.removeAttribute('aria-current');
    });

    // Work horizontal translation & active marker update
    let cur = 0;
    const prevWorkActive = window.__portfolioWorkActive === true;
    const prevWorkProgress = typeof window.__portfolioWorkProgress === 'number' ? window.__portfolioWorkProgress : 0;
    let nextWorkActive = false;
    let nextWorkProgress = 0;

    if (enh) {
      const x = curX();
      track.style.transform = 'translate3d(' + (-x).toFixed(1) + 'px,0,0)';

      cur = panelStarts.reduce((nearest, start, i) =>
        Math.abs(start - x) < Math.abs(panelStarts[nearest] - x) ? i : nearest, 0);
      const workProgress = clamp(x / maxX);
      workRuler.style.setProperty('--work-p', workProgress.toFixed(5));

      // Control Floating Work Navigator visibility and field horizontal boundary state
      const scrollStart = top(run) - hh;
      const isWorkActive = scrollY >= scrollStart - 16 && scrollY < scrollStart + span() + 20;
      const runRect = run.getBoundingClientRect();
      nextWorkActive = scrollY >= scrollStart && runRect.bottom > hh;
      nextWorkProgress = workProgress;
      if (islandWrap) {
        islandWrap.classList.toggle('visible', isWorkActive);
        islandWrap.setAttribute('aria-hidden', isWorkActive ? 'false' : 'true');
      }

    } else {
      workRuler.style.setProperty('--work-p', '0');
      if (islandWrap) {
        islandWrap.classList.remove('visible');
        islandWrap.setAttribute('aria-hidden', 'true');
      }
      panels.forEach((p, i) => {
        if (top(p) <= scrollY + hh + innerHeight * 0.35) cur = i;
      });
      if (top(run) > scrollY + hh + innerHeight * 0.35) cur = -1;
    }

    window.__portfolioWorkActive = nextWorkActive;
    window.__portfolioWorkProgress = nextWorkProgress;
    if (nextWorkActive !== prevWorkActive || (nextWorkActive && Math.abs(nextWorkProgress - prevWorkProgress) > 0.0001)) {
      if (typeof window.onFieldWorkChange === 'function') window.onFieldWorkChange();
    }

    marks.forEach((m, i) => {
      m.classList.toggle('past', cur >= 0 && i < cur);
      if (i === cur) m.setAttribute('aria-current', 'step');
      else m.removeAttribute('aria-current');
    });
  }

  const sched = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };

  if (footer && 'IntersectionObserver' in window) {
    new IntersectionObserver(entries => {
      footerVisible = entries[0].isIntersecting;
      sched();
    }, { threshold: [0, 1] }).observe(footer);
  }

  let navigationId = 0;
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

  function destination(id) {
    const target = document.getElementById(id);
    if (!target) return null;
    const index = panels.indexOf(target);
    return { target, y: Math.max(0, index >= 0 && enh ? dest(index) : top(target) - hdr.offsetHeight - 12) };
  }

  function focusDestination(target) {
    const focus = target.matches('main, p') ? target : (target.querySelector('h1, h2, h3') || target);
    if (!focus.hasAttribute('tabindex')) focus.setAttribute('tabindex', '-1');
    focus.focus({ preventScroll: true });
  }

  function go(id, { historyEntry = false, animate = false, focus = false } = {}) {
    const point = destination(id);
    if (!point) return false;
    const token = ++navigationId;
    if (historyEntry && location.hash !== '#' + id) history.pushState(null, '', '#' + encodeURIComponent(id));
    const targetY = Math.min(point.y, Math.max(0, html.scrollHeight - innerHeight));
    const animated = animate && !motion.matches;
    scrollTo({ top: targetY, behavior: animated ? 'smooth' : 'instant' });
    if (focus) {
      const started = performance.now();
      const finishWhenReached = () => {
        if (token !== navigationId) return;
        if (Math.abs(scrollY - targetY) < 2 || !animated) { focusDestination(point.target); return; }
        if (performance.now() - started < 4000) requestAnimationFrame(finishWhenReached);
      };
      requestAnimationFrame(finishWhenReached);
    }
    return true;
  }

  document.addEventListener('click', e => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest('a[href^="#"]');
    if (!a || a.hasAttribute('download') || a.hasAttribute('data-native') || (a.target && a.target !== '_self')) return;
    const id = decodeURIComponent(a.getAttribute('href').slice(1));
    if (go(id, { historyEntry: true, animate: true, focus: true })) e.preventDefault();
  });

  addEventListener('popstate', () => {
    const id = decodeURIComponent(location.hash.slice(1));
    if (id) go(id, { focus: true });
    else { navigationId++; scrollTo({ top: 0, behavior: 'instant' }); }
  });

  // Native same-document hash changes can target an offscreen translated panel.
  addEventListener('hashchange', () => {
    if (!enh) return;
    const id = decodeURIComponent(location.hash.slice(1));
    const index = panels.findIndex(panel => panel.id === id);
    if (index >= 0) setTimeout(() => {
      if (decodeURIComponent(location.hash.slice(1)) === id && Math.abs(scrollY - dest(index)) > 2) go(id, { focus: true });
    }, 80);
  });

  // Keep stage scrollLeft at 0 to avoid native container focus shift
  stage.addEventListener('scroll', () => {
    if (enh && stage.scrollLeft !== 0) stage.scrollLeft = 0;
  });

  // Keyboard accessibility: tabbing into an offscreen panel centers it
  track.addEventListener('focusin', e => {
    if (!enh) return;
    const p = e.target.closest('[data-panel]');
    if (!p) return;
    if (stage.scrollLeft !== 0) stage.scrollLeft = 0;
    const box = e.target.getBoundingClientRect();
    const stageBox = stage.getBoundingClientRect();
    // A visible control needs no chapter recentering. Move only when keyboard
    // focus reaches a control outside the horizontally visible stage.
    if (box.left < stageBox.left - 1 || box.right > stageBox.right + 1) {
      scrollTo({ top: dest(panels.indexOf(p)), behavior: 'instant' });
    }
  });

  if (managedEmbed) {
    const [intro, profile] = secs;
    const introHeading = intro.querySelector('h1');
    const profileName = profile.querySelector('.profile-fact-value strong');
    const brand = hdr.querySelector('.brand');
    for (const link of [links[1], links[0], ...links.slice(2)]) compactSelect.add(new Option(link.textContent.trim(), link.dataset.sec));
    compactSelect.addEventListener('change', () => go(compactSelect.value, { focus: true }));
    const theme = hdr.querySelector('.theme-control');
    const themeSlot = document.querySelector('.crt-theme-slot');
    const home = theme.parentElement;
    const next = theme.nextElementSibling;

    function applyPresentation(mode, initial = false) {
      if (mode !== 'crt-compact' && mode !== 'desktop') return false;
      const compact = mode === 'crt-compact';
      const focused = document.activeElement;
      const reading = initial ? null : document.elementFromPoint(innerWidth / 2, hdr.offsetHeight + 8);
      const oldTop = reading?.getBoundingClientRect().top;
      const movingTheme = theme.contains(focused);
      compactSelect.closest('nav').hidden = !compact;
      if (compact) {
        html.dataset.embedMode = mode;
        profile.after(intro);
        profileName.setAttribute('role', 'heading');
        profileName.setAttribute('aria-level', '1');
        introHeading.setAttribute('aria-level', '2');
        brand.setAttribute('href', '#profile');
        themeSlot.hidden = false;
        themeSlot.append(theme);
      } else {
        delete html.dataset.embedMode;
        if (profile.previousElementSibling !== intro) profile.before(intro);
        profileName.removeAttribute('role');
        profileName.removeAttribute('aria-level');
        introHeading.removeAttribute('aria-level');
        brand.setAttribute('href', '#about');
        home.insertBefore(theme, next);
        themeSlot.hidden = true;
      }
      if (!initial) {
        window.dispatchEvent(new Event('professional-embed-modechange'));
        layout();
      }
      if (reading?.isConnected && reading.getClientRects().length) {
        scrollBy({ top: reading.getBoundingClientRect().top - oldTop, behavior: 'instant' });
      }
      if (movingTheme || intro.contains(focused)) focused.focus({ preventScroll: true });
      else if (!compact && focused === compactSelect) links.find(link => link.dataset.sec === compactSelect.value)?.focus({ preventScroll: true });
      else if (compact && hdr.contains(focused) && !focused.getClientRects().length) compactSelect.focus({ preventScroll: true });
      return true;
    }

    applyPresentation(isCompactEmbed() ? 'crt-compact' : 'desktop', true);
    // The owning same-origin iframe host can change presentation without navigating.
    window.setProfessionalEmbedMode = mode => {
      if (mode === (isCompactEmbed() ? 'crt-compact' : 'desktop')) return true;
      return applyPresentation(mode);
    };
  }
  addEventListener('scroll', sched, { passive: true });
  addEventListener('resize', layout);
  mq.addEventListener('change', layout);
  layout();
  if (location.hash) requestAnimationFrame(() => go(decodeURIComponent(location.hash.slice(1))));
  if (managedEmbed) {
    html.dataset.embedReady = 'true';
    window.frameElement?.dispatchEvent(new Event('professional-embed-ready'));
  }
})();
