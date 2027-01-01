// Tactile paper interaction & continuous scroll-detent rail controllers for Paper Desk 3D World (Pass 3).
// - Pre-baked 128x128 static canvas paper grain data-URI (generated ONCE at init; zero SVG feTurbulence)
// - HiDPI coin-stipple metallic scratch-off foil (0px layout reflow, touch-scroll friendly; fallback/utility)
// - Ceiling-anchored kraft pull-ribbon (>= 52px pull threshold or click)
// - Continuous Scroll-Detent Rail across closed 5-act desk loop:
//   * Detent buffer in [-1, 1] with ~260ms inactivity decay (0 FPS sleep when idle at 0)
//   * ~480ms post-crossing cooldown + world.isAnimating() guard preventing accidental multi-skips
//   * Seamless Act 5 unfolded 3D camera wheel/arrow panning with top-edge upward return detent
//   * Strict immunity while scratching 3D foil, dragging 3D wads, or dragging 3D taped papers

/**
 * 0. Pre-Baked 128x128 Paper Fiber & Tooth Grain Data-URI (Generated ONCE at init)
 * Replaces expensive live SVG <feTurbulence> filters with a tiny cached static bitmap.
 */
export function createPaperGrainDataUri(size = 128) {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';

    const img = ctx.createImageData(size, size);
    const data = img.data;
    let seed = 4219;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    for (let i = 0; i < data.length; i += 4) {
      const n = rand();
      // Subtle warm dark fiber specks + warm cream tooth highlights
      if (n > 0.72) {
        data[i] = 74;
        data[i + 1] = 56;
        data[i + 2] = 34;
        data[i + 3] = Math.round((n - 0.72) * 44);
      } else if (n < 0.16) {
        data[i] = 255;
        data[i + 1] = 250;
        data[i + 2] = 238;
        data[i + 3] = Math.round((0.16 - n) * 48);
      } else {
        data[i + 3] = 0;
      }
    }
    ctx.putImageData(img, 0, 0);

    // Subtle laid horizontal paper tooth hairlines
    ctx.fillStyle = 'rgba(72, 54, 32, 0.026)';
    for (let y = 0; y < size; y += 8) {
      ctx.fillRect(0, y, size, 1);
    }

    return canvas.toDataURL('image/png');
  } catch {
    return '';
  }
}

/**
 * 1. Metallic Silver Scratch-Off Foil (HiDPI, Coin Stipple, Touch-Scroll Safe, 0px Reflow)
 * Always rests over a fixed-height underlay container. Scratching >= 48% clears the foil.
 */
export function setupScratchOff(boxEl, { id, onReveal }) {
  const canvas = boxEl?.querySelector('.scratch-foil-canvas');
  const revealBtn = boxEl?.querySelector('[data-scratch-quick]');
  const statusEl = boxEl?.querySelector('[data-scratch-pct]');
  if (!canvas) {
    return {
      revealInstant: () => {},
      repaintIfPristine: () => {},
      isRevealed: () => false,
    };
  }

  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  canvas.style.touchAction = 'pan-y';
  canvas.dataset.scratching = '0';

  let revealed = false;
  let scratchMode = 'idle'; // 'idle' | 'pending' | 'scratch' | 'scroll'
  let activePointerId = null;
  let downClientX = 0;
  let downClientY = 0;
  let lastPt = null;
  let strokeCount = 0;
  let cssW = 0;
  let cssH = 0;
  let dpr = 1;
  let stippleSeed = 17 + (id ? id.length * 13 : 0);

  const nextRand = () => {
    stippleSeed = (stippleSeed * 1664525 + 1013904223) >>> 0;
    return stippleSeed / 4294967296;
  };

  const paintFoilLayer = (w, h) => {
    ctx.globalCompositeOperation = 'source-over';

    // Brushed metallic-silver foil gradient
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#B9C0C9');
    g.addColorStop(0.28, '#DCE1E7');
    g.addColorStop(0.54, '#A8B0BC');
    g.addColorStop(0.80, '#D4DAE2');
    g.addColorStop(1, '#9BA4B1');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // Subtle diagonal halftone print lines
    ctx.strokeStyle = 'rgba(42, 48, 58, 0.12)';
    ctx.lineWidth = 1.5;
    for (let x = -h; x < w + h; x += 14) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + h * 0.72, h);
      ctx.stroke();
    }

    // Metallic speckles scaled cleanly with surface area
    const speckleCount = Math.min(640, Math.max(220, Math.round((w * h) / 300)));
    for (let i = 0; i < speckleCount; i++) {
      const px = (i * 173 + (i % 7) * 19) % w;
      const py = (i * 97 + (i % 11) * 13) % h;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.28)' : 'rgba(28,34,42,0.12)';
      ctx.fillRect(px, py, (i % 3) + 0.8, 1.5);
    }

    // Crisp hairline border + centered invitation copy
    ctx.strokeStyle = 'rgba(24, 26, 31, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(0.75, 0.75, w - 1.5, h - 1.5);

    ctx.fillStyle = '#1E232B';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (w < 380) {
      ctx.font = '600 12px "IBM Plex Mono", Consolas, monospace';
      ctx.fillText('SCRATCH TO REVEAL', w / 2, h / 2 - 14);
      ctx.fillText('HOW IT WAS BUILT', w / 2, h / 2 + 2);
      ctx.font = '400 11px "IBM Plex Sans", system-ui, sans-serif';
      ctx.fillStyle = '#3B424E';
      ctx.fillText('Swipe sideways or tap Quick reveal', w / 2, h / 2 + 24);
    } else {
      ctx.font = '600 13.5px "IBM Plex Mono", Consolas, monospace';
      ctx.fillText('SCRATCH TO REVEAL HOW IT WAS BUILT', w / 2, h / 2 - 9);
      ctx.font = '400 12px "IBM Plex Sans", system-ui, sans-serif';
      ctx.fillStyle = '#3B424E';
      ctx.fillText('Drag across foil or use Quick reveal', w / 2, h / 2 + 15);
    }
  };

  const sizeAndPaint = (preserveProgress = false) => {
    if (revealed) return;
    const rawW = boxEl.clientWidth;
    const rawH = boxEl.clientHeight;
    if (preserveProgress && (rawW < 60 || rawH < 60)) return;
    const nextW = Math.max(180, Math.round(rawW || 756));
    const nextH = Math.max(120, Math.round(rawH || 196));
    const nextDpr = Math.min(window.devicePixelRatio || 1, 1.5);

    if (preserveProgress && nextW === cssW && nextH === cssH && nextDpr === dpr) return;

    let snapshot = null;
    if (preserveProgress && strokeCount > 0 && canvas.width > 0 && canvas.height > 0) {
      snapshot = document.createElement('canvas');
      snapshot.width = canvas.width;
      snapshot.height = canvas.height;
      snapshot.getContext('2d')?.drawImage(canvas, 0, 0);
    }

    cssW = nextW;
    cssH = nextH;
    dpr = nextDpr;
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (snapshot) {
      ctx.globalCompositeOperation = 'source-over';
      ctx.clearRect(0, 0, cssW, cssH);
      ctx.drawImage(snapshot, 0, 0, cssW, cssH);
    } else {
      paintFoilLayer(cssW, cssH);
    }
  };

  sizeAndPaint(false);

  const finishReveal = () => {
    if (revealed) return;
    revealed = true;
    scratchMode = 'idle';
    activePointerId = null;
    lastPt = null;
    canvas.dataset.scratching = '0';
    boxEl.classList.add('is-revealed');
    if (statusEl) statusEl.textContent = '100%';
    if (revealBtn) revealBtn.hidden = true;
    onReveal?.(id);
  };

  const measureCleared = () => {
    const bw = canvas.width;
    const bh = canvas.height;
    if (bw <= 0 || bh <= 0) return 0;
    const img = ctx.getImageData(0, 0, bw, bh).data;
    const padX = Math.min(Math.round(4 * dpr), Math.floor(bw / 8));
    const padY = Math.min(Math.round(4 * dpr), Math.floor(bh / 8));
    const stepX = Math.max(8, Math.round(10 * dpr));
    const stepY = Math.max(5, Math.round(6 * dpr));
    let cleared = 0;
    let sampled = 0;
    for (let y = padY; y < bh - padY; y += stepY) {
      for (let x = padX; x < bw - padX; x += stepX) {
        const a = img[(y * bw + x) * 4 + 3];
        sampled += 1;
        if (a < 100) cleared += 1;
      }
    }
    const ratio = sampled ? cleared / sampled : 0;
    if (statusEl) statusEl.textContent = `${Math.round(ratio * 100)}%`;
    if (ratio >= 0.48) finishReveal();
    return ratio;
  };

  const getLocalPt = (e) => {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / Math.max(1, r.width)) * cssW,
      y: ((e.clientY - r.top) / Math.max(1, r.height)) * cssH,
    };
  };

  const stampCoinCluster = (cx, cy) => {
    ctx.globalCompositeOperation = 'destination-out';
    const coreR = 13 + nextRand() * 5;
    ctx.beginPath();
    ctx.arc(cx, cy, coreR, 0, Math.PI * 2);
    ctx.fill();

    const lobes = 9;
    for (let i = 0; i < lobes; i++) {
      const ang = (i / lobes) * Math.PI * 2 + (nextRand() - 0.5) * 0.55;
      const dist = 8 + nextRand() * 13;
      const r = 4.5 + nextRand() * 6.5;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(ang) * dist, cy + Math.sin(ang) * dist, r, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < 6; i++) {
      const ang = nextRand() * Math.PI * 2;
      const dist = 17 + nextRand() * 12;
      const fx = cx + Math.cos(ang) * dist;
      const fy = cy + Math.sin(ang) * dist;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 255, 255, 0.58)' : 'rgba(54, 62, 74, 0.34)';
      ctx.fillRect(fx, fy, 1.5 + nextRand() * 1.5, 1.2 + nextRand() * 1.2);
    }
    ctx.globalCompositeOperation = 'destination-out';
  };

  const scratchTo = (pt) => {
    if (lastPt) {
      const dx = pt.x - lastPt.x;
      const dy = pt.y - lastPt.y;
      const dist = Math.hypot(dx, dy);
      const steps = Math.max(1, Math.min(28, Math.ceil(dist / 7)));
      for (let s = 1; s <= steps; s++) {
        const t = s / steps;
        stampCoinCluster(lastPt.x + dx * t, lastPt.y + dy * t);
      }
    } else {
      stampCoinCluster(pt.x, pt.y);
    }
    lastPt = pt;
    strokeCount += 1;
    if (strokeCount % 5 === 0) measureCleared();
  };

  canvas.addEventListener('pointerdown', (e) => {
    if (revealed) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    activePointerId = e.pointerId;
    downClientX = e.clientX;
    downClientY = e.clientY;
    lastPt = null;

    if (e.pointerType === 'mouse') {
      scratchMode = 'scratch';
      canvas.dataset.scratching = '1';
      try { canvas.setPointerCapture?.(e.pointerId); } catch {}
      scratchTo(getLocalPt(e));
    } else {
      // Touch/pen: defer locking until horizontal swipe exceeds vertical scroll intent
      scratchMode = 'pending';
      canvas.dataset.scratching = '0';
    }
  });

  canvas.addEventListener(
    'pointermove',
    (e) => {
      if (revealed || e.pointerId !== activePointerId) return;
      if (scratchMode === 'scroll' || scratchMode === 'idle') return;

      if (scratchMode === 'pending') {
        const dx = e.clientX - downClientX;
        const dy = e.clientY - downClientY;
        if (Math.hypot(dx, dy) < 6) return;
        if (Math.abs(dx) > Math.abs(dy)) {
          scratchMode = 'scratch';
          canvas.dataset.scratching = '1';
          try { canvas.setPointerCapture?.(e.pointerId); } catch {}
          if (e.cancelable) e.preventDefault();
          const r = canvas.getBoundingClientRect();
          scratchTo({
            x: ((downClientX - r.left) / Math.max(1, r.width)) * cssW,
            y: ((downClientY - r.top) / Math.max(1, r.height)) * cssH,
          });
          scratchTo(getLocalPt(e));
        } else {
          // Vertical scroll gesture: release cleanly so Act 2 camera glides
          scratchMode = 'scroll';
          canvas.dataset.scratching = '0';
        }
        return;
      }

      if (e.cancelable) e.preventDefault();
      scratchTo(getLocalPt(e));
    },
    { passive: false }
  );

  const endScratch = (e) => {
    if (e && activePointerId !== null && e.pointerId !== activePointerId) return;
    const wasPending = scratchMode === 'pending';
    const wasScratching = scratchMode === 'scratch';
    scratchMode = 'idle';
    activePointerId = null;
    canvas.dataset.scratching = '0';
    if (wasPending && e && e.type === 'pointerup' && !revealed) {
      scratchTo(getLocalPt(e));
      measureCleared();
    } else if (wasScratching && !revealed) {
      measureCleared();
    }
    lastPt = null;
  };

  canvas.addEventListener('pointerup', endScratch);
  canvas.addEventListener('pointercancel', endScratch);
  canvas.addEventListener('lostpointercapture', endScratch);

  if (revealBtn) {
    revealBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      finishReveal();
    });
  }

  let resizeTimer = null;
  const scheduleResize = () => {
    if (revealed) return;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (!revealed && boxEl.clientWidth > 60) sizeAndPaint(true);
    }, 100);
  };

  if (typeof ResizeObserver === 'function') {
    const ro = new ResizeObserver(scheduleResize);
    ro.observe(boxEl);
  }
  window.addEventListener('resize', scheduleResize);

  return {
    revealInstant: finishReveal,
    repaintIfPristine: () => {
      if (!revealed && boxEl.clientWidth > 60) sizeAndPaint(strokeCount > 0);
    },
    isRevealed: () => revealed,
  };
}

/**
 * 2. Ceiling-Anchored Kraft Pull-Ribbon (>= 52px pull threshold or click)
 */
export function setupPullRibbon({ ribbonEl, onPullTrigger }) {
  if (!ribbonEl) return;
  const THRESHOLD = 52;
  let dragging = false;
  let activePointerId = null;
  let startY = 0;
  let pull = 0;
  let triggered = false;
  let suppressClick = false;

  const updateCord = (px, springBack = false) => {
    ribbonEl.style.transition = springBack
      ? 'transform 320ms cubic-bezier(.2, 1.35, .36, 1)'
      : 'none';
    ribbonEl.style.transform = `translate3d(-50%, ${px.toFixed(1)}px, 0)`;
    ribbonEl.classList.toggle('is-primed', px >= THRESHOLD);
  };

  const resetRibbonDrag = () => {
    dragging = false;
    activePointerId = null;
    ribbonEl.classList.remove('is-pulling', 'is-primed');
    updateCord(0, true);
  };

  ribbonEl.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    dragging = true;
    activePointerId = e.pointerId;
    triggered = false;
    suppressClick = false;
    startY = e.clientY;
    pull = 0;
    try { ribbonEl.setPointerCapture?.(e.pointerId); } catch {}
    ribbonEl.classList.add('is-pulling');
  });

  ribbonEl.addEventListener('pointermove', (e) => {
    if (!dragging || triggered || e.pointerId !== activePointerId) return;
    const raw = Math.max(0, e.clientY - startY);
    pull = raw <= THRESHOLD ? raw : THRESHOLD + (raw - THRESHOLD) * 0.35;
    if (raw > 8) suppressClick = true;
    updateCord(pull, false);
    if (raw >= THRESHOLD) {
      triggered = true;
      resetRibbonDrag();
      onPullTrigger?.('ribbon-drag');
    }
  });

  const endDrag = (e) => {
    if (!dragging) return;
    if (e && activePointerId !== null && e.pointerId !== activePointerId) return;
    resetRibbonDrag();
  };

  ribbonEl.addEventListener('pointerup', endDrag);
  ribbonEl.addEventListener('pointercancel', endDrag);
  ribbonEl.addEventListener('lostpointercapture', endDrag);

  ribbonEl.addEventListener('click', (e) => {
    if (suppressClick && e.detail > 0) {
      suppressClick = false;
      return;
    }
    onPullTrigger?.('ribbon-click');
  });

  window.addEventListener('blur', () => {
    if (dragging) resetRibbonDrag();
  });
}

/**
 * 3. Unified Continuous Scroll-Detent Rail (Section 5B — Acts 1, 2, 3, 4, 5)
 * Handles smooth Act 2 scrolling + tactile boundary pauses across the entire 3D desk,
 * with ~260ms decay to 0 (0 FPS idle sleep), ~480ms post-crossing cooldown + world.isAnimating()
 * protection against accidental multi-skips, and seamless Act 5 unfolded 3D camera panning.
 */
export function setupScrollDetentRail({
  getActiveStation,
  isAct1Idle,
  isFallbackActive,
  isReducedMotion,
  isWorldAnimating,
  getScrollState,
  setScrollTarget,
  getTravelPx,
  triggerPrint,
  getBookState,
  openBookFromAct2,
  closeBookToAct2,
  turnBookSpread,
  triggerWadsQuiverBurst,
  flyBookToAct4,
  flyAct4ToBook,
  isScratchingFoil,
  isDraggingWad,
  isDraggingTapedPaper,
  isUnfoldedWadOpen,
  nudgeAirmailEnvelope,
  flyAct4ToAct5,
  getAct5State,
  flyAct5ToAct4,
  openEnvelopeFromScroll,
  unfoldResumeFromScroll,
  panAct5ByPixels,
  panAct5Camera,
  isAct5AtTopEdge,
  railEl,
  stationLabelEl,
  nextCapEl,
  trackEl,
  thumbEl,
  tensionFillEl,
}) {
  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  const COOLDOWN_MS = 480;
  const DECAY_IDLE_MS = 260;

  let detentCharge = 0; // [-1, 1] (+ = downward/forward, - = upward/backward)
  let activeBoundary = null;
  let cooldownUntilMs = 0;
  let nudgeFiredBoundary = null;
  let decayTimer = null;
  let decayRaf = null;
  let lastDecayMs = 0;

  const paintTensionGauge = () => {
    if (!tensionFillEl || !railEl) return;
    const abs = Math.min(1, Math.abs(detentCharge));
    if (abs <= 0.004) {
      tensionFillEl.style.transform = 'scaleY(0)';
      tensionFillEl.style.opacity = '0';
      railEl.removeAttribute('data-detent-dir');
      return;
    }
    railEl.dataset.detentDir = detentCharge > 0 ? 'down' : 'up';
    tensionFillEl.style.transform = `scaleY(${abs.toFixed(3)})`;
    tensionFillEl.style.opacity = '1';
  };

  const stopDecay = () => {
    if (decayTimer) {
      clearTimeout(decayTimer);
      decayTimer = null;
    }
    if (decayRaf) {
      cancelAnimationFrame(decayRaf);
      decayRaf = null;
    }
  };

  const resetDetent = () => {
    stopDecay();
    detentCharge = 0;
    activeBoundary = null;
    nudgeFiredBoundary = null;
    paintTensionGauge();
  };

  const runDecayTick = (nowMs) => {
    decayRaf = null;
    const dt = Math.min(0.06, Math.max(0.004, (nowMs - lastDecayMs) / 1000));
    lastDecayMs = nowMs;
    const factor = Math.exp(-11 * dt);
    detentCharge *= factor;
    if (Math.abs(detentCharge) <= 0.008) {
      detentCharge = 0;
      activeBoundary = null;
      nudgeFiredBoundary = null;
      paintTensionGauge();
      return; // strictly 0 FPS idle sleep!
    }
    paintTensionGauge();
    decayRaf = requestAnimationFrame(runDecayTick);
  };

  const scheduleDecay = () => {
    stopDecay();
    if (Math.abs(detentCharge) <= 0.004) return;
    decayTimer = setTimeout(() => {
      decayTimer = null;
      if (isReducedMotion?.()) {
        resetDetent();
        return;
      }
      lastDecayMs = performance.now();
      decayRaf = requestAnimationFrame(runDecayTick);
    }, DECAY_IDLE_MS);
  };

  const startCooldown = () => {
    cooldownUntilMs = performance.now() + COOLDOWN_MS;
    resetDetent();
  };

  const isInCooldownOrBusy = () => {
    if (performance.now() < cooldownUntilMs) return true;
    if (isWorldAnimating?.()) return true;
    return false;
  };

  const syncRailVisual = (t) => {
    if (!railEl || !trackEl || !thumbEl) return;
    const clamped = clamp01(t);
    const trackH = trackEl.clientHeight || 164;
    const thumbH = thumbEl.clientHeight || 36;
    const maxY = Math.max(0, trackH - thumbH);
    thumbEl.style.transform = `translate3d(0, ${(clamped * maxY).toFixed(1)}px, 0)`;
    railEl.setAttribute('aria-valuenow', String(Math.round(clamped * 100)));
  };

  const syncRailStation = ({
    station,
    spread = 1,
    scrollProgress = 0,
    envelopeOpen = false,
    resumeStage = 'hidden',
  } = {}) => {
    if (!railEl) return;
    const visible = station === 'newspaper' || station === 'notebook' || station === 'scrapbook' || station === 'contact';
    railEl.hidden = !visible;
    railEl.dataset.railStation = station || '';
    if (!visible) {
      resetDetent();
      return;
    }

    if (station === 'newspaper') {
      if (stationLabelEl) stationLabelEl.textContent = '02 News';
      if (nextCapEl) nextCapEl.textContent = 'Book';
      syncRailVisual(scrollProgress);
    } else if (station === 'notebook') {
      const s = clamp(Number(spread) || 1, 1, 3);
      if (stationLabelEl) stationLabelEl.textContent = `03 Book S${s}`;
      if (nextCapEl) nextCapEl.textContent = s < 3 ? `S${s + 1}` : 'Drafts';
      syncRailVisual(s === 1 ? 0.12 : s === 2 ? 0.5 : 0.88);
    } else if (station === 'scrapbook') {
      if (stationLabelEl) stationLabelEl.textContent = '04 Drafts';
      if (nextCapEl) nextCapEl.textContent = 'Airmail';
      syncRailVisual(0.5);
    } else if (station === 'contact') {
      if (stationLabelEl) stationLabelEl.textContent = '05 Airmail';
      if (nextCapEl) {
        nextCapEl.textContent =
          resumeStage === 'unfolded'
            ? 'Pan'
            : envelopeOpen
              ? 'Unfold'
              : 'Open';
      }
      syncRailVisual(resumeStage === 'unfolded' ? 1 : envelopeOpen ? 0.55 : 0.15);
    }
  };

  const hasInnerScrollRoom = (target, dy) => {
    const scrollable = target?.closest?.('[data-inner-scroll]');
    if (!scrollable) return false;
    const maxScroll = scrollable.scrollHeight - scrollable.clientHeight;
    if (maxScroll <= 2) return false;
    if (dy > 0 && scrollable.scrollTop < maxScroll - 1) return true;
    if (dy < 0 && scrollable.scrollTop > 1) return true;
    return false;
  };

  /**
   * Accumulate signed delta pixels toward a boundary detent threshold.
   * Returns true if the threshold is crossed and executes onCross({ instant }).
   */
  const pushDetent = (boundaryId, signedDy, thresholdPx, onCross, onFirstNudge) => {
    // Switching direction or boundary resets stale charge cleanly
    if (activeBoundary && activeBoundary !== boundaryId) {
      detentCharge = 0;
      nudgeFiredBoundary = null;
    }
    activeBoundary = boundaryId;

    if (onFirstNudge && nudgeFiredBoundary !== boundaryId) {
      nudgeFiredBoundary = boundaryId;
      onFirstNudge();
    }

    detentCharge = clamp(detentCharge + signedDy / thresholdPx, -1.25, 1.25);
    paintTensionGauge();

    const crossed = (signedDy > 0 && detentCharge >= 1) || (signedDy < 0 && detentCharge <= -1);
    if (crossed) {
      const instant = Boolean(isReducedMotion?.());
      startCooldown();
      onCross?.({ instant });
      return true;
    }

    scheduleDecay();
    return false;
  };

  const isInteractingWith3D = () =>
    Boolean(isScratchingFoil?.() || isDraggingWad?.() || isDraggingTapedPaper?.());

  /**
   * Process a vertical/horizontal scroll delta from wheel or touch across Acts 1-5.
   */
  const handleScrollDelta = (dx, dy, target) => {
    if (isFallbackActive?.()) return false;
    if (isInteractingWith3D()) return false;
    if (Math.abs(dy) < 0.25 && Math.abs(dx) < 0.25) return false;

    // 1. Act 1 Idle: downward scroll (> 24px) triggers print
    if (isAct1Idle?.()) {
      if (dy > 24) {
        triggerPrint?.();
        startCooldown();
        return true;
      }
      return false;
    }

    const station = getActiveStation?.();

    // 2. Act 2 Newspaper: smooth reversible scroll + Pause #1 at bottom -> Open Book S1
    if (station === 'newspaper') {
      if (performance.now() < cooldownUntilMs) return true;
      const sc = getScrollState?.() || { smooth: 0, target: 0 };
      const atBottom = sc.smooth >= 0.995 || sc.target >= 0.995;

      if (dy > 0 && atBottom) {
        if (isInCooldownOrBusy()) return true;
        pushDetent('act2-to-book', dy, 280, ({ instant }) => {
          openBookFromAct2?.({ instant });
        });
        return true;
      }

      if (detentCharge !== 0) resetDetent();
      const travel = Math.max(960, getTravelPx?.() || 1450);
      const next = clamp01(sc.target + dy / travel);
      setScrollTarget?.(next);
      syncRailVisual(next);
      return true;
    }

    // 3. Act 3 Inside Stationary 3D Book: page-by-page turns + Pause #2 -> Act 4 + reverse -> Act 2
    if (station === 'notebook') {
      const book = getBookState?.() || { open: false, spread: 1, turning: false };
      if (!book.open || book.turning || isInCooldownOrBusy()) return true;

      if (dy > 0) {
        if (book.spread < 3) {
          pushDetent('book-next-spread', dy, 240, ({ instant }) => {
            turnBookSpread?.(book.spread + 1, { instant });
          });
        } else {
          // Pause #2 at Spread 3: first nudge shakes peeking 3D wads, sustained push flies to Act 4
          pushDetent(
            'book-to-act4',
            dy,
            300,
            ({ instant }) => {
              flyBookToAct4?.({ instant });
            },
            () => triggerWadsQuiverBurst?.()
          );
        }
      } else if (dy < 0) {
        if (book.spread > 1) {
          pushDetent('book-prev-spread', dy, 240, ({ instant }) => {
            turnBookSpread?.(book.spread - 1, { instant });
          });
        } else {
          // Upward push at Spread 1 closes stationary 3D book back to Act 2 bottom
          pushDetent('book-to-act2', dy, 240, ({ instant }) => {
            closeBookToAct2?.({ instant });
          });
        }
      }
      return true;
    }

    // 4. Act 4 Crumpled Wads & Clipboard: immune during wad/taped-paper drag / unfolded sheet / inner scroll
    if (station === 'scrapbook') {
      if (isDraggingWad?.() || isDraggingTapedPaper?.() || isUnfoldedWadOpen?.()) return false;
      if (hasInnerScrollRoom(target, dy)) return false;
      if (isInCooldownOrBusy()) return true;

      if (dy > 0) {
        // Pause #3: first nudge wiggles peeking Airmail envelope, sustained push flies to Act 5
        pushDetent(
          'act4-to-act5',
          dy,
          300,
          ({ instant }) => {
            flyAct4ToAct5?.({ instant });
          },
          () => nudgeAirmailEnvelope?.()
        );
      } else if (dy < 0) {
        pushDetent('act4-to-book', dy, 300, ({ instant }) => {
          flyAct4ToBook?.({ instant });
        });
      }
      return true;
    }

    // 5. Act 5 Smart Wheel Handoff: Envelope Open -> Peek -> Unfold -> Seamless 3D Camera Pan
    if (station === 'contact') {
      const act5 = getAct5State?.() || { envelopeOpen: false, resumeStage: 'hidden' };

      // Unfolded big 3D Résumé: seamless 3D camera panning (NEVER blocked by pan inertia!)
      if (act5.resumeStage === 'unfolded') {
        if (dy < 0 && Math.abs(dy) >= Math.abs(dx) && isAct5AtTopEdge?.()) {
          if (performance.now() < cooldownUntilMs) return true;
          pushDetent('act5-to-act4', dy, 280, ({ instant }) => {
            flyAct5ToAct4?.({ instant });
          });
          return true;
        }
        if (detentCharge !== 0) resetDetent();
        panAct5ByPixels?.(dx, dy);
        return true;
      }

      // Mid-unfold / mid-flap animation: swallow stray wheel smoothly
      if (
        act5.resumeStage === 'sliding' ||
        act5.resumeStage === 'unfoldX' ||
        act5.resumeStage === 'unfoldY' ||
        (act5.envelopeOpen && act5.resumeStage === 'hidden')
      ) {
        return true;
      }

      if (isInCooldownOrBusy()) return true;

      if (!act5.envelopeOpen) {
        if (dy < 0) {
          pushDetent('act5-to-act4', dy, 280, ({ instant }) => {
            flyAct5ToAct4?.({ instant });
          });
        } else if (dy > 0) {
          pushDetent('act5-open-envelope', dy, 260, ({ instant }) => {
            openEnvelopeFromScroll?.({ instant });
          });
        }
        return true;
      }

      if (act5.resumeStage === 'peeking') {
        if (dy < 0) {
          pushDetent('act5-to-act4', dy, 280, ({ instant }) => {
            flyAct5ToAct4?.({ instant });
          });
        } else if (dy > 0) {
          pushDetent('act5-unfold-resume', dy, 260, ({ instant }) => {
            unfoldResumeFromScroll?.({ instant });
          });
        }
        return true;
      }

      return true;
    }

    return false;
  };

  // ---- Wheel & Trackpad Listener ----
  window.addEventListener(
    'wheel',
    (e) => {
      if (isFallbackActive?.()) return;
      const mult = e.deltaMode === 1 ? 28 : e.deltaMode === 2 ? window.innerHeight * 0.85 : 1;
      const dx = e.deltaX * mult;
      const dy = e.deltaY * mult;

      const consumed = handleScrollDelta(dx, dy, e.target);
      if (consumed && e.cancelable) {
        e.preventDefault();
      }
    },
    { passive: false }
  );

  // ---- Touch Vertical Drag Listener (Preserves scratch-foil horizontal drags & Act 4 wad drags!) ----
  let touchId = null;
  let touchStartX = 0;
  let touchStartY = 0;
  let touchLastY = 0;
  let touchMode = 'idle'; // 'idle' | 'pending' | 'scroll' | 'ignore'

  window.addEventListener(
    'pointerdown',
    (e) => {
      if (isFallbackActive?.() || e.pointerType === 'mouse') return;
      const station = getActiveStation?.();
      if (station !== 'newspaper' && station !== 'notebook' && station !== 'scrapbook' && station !== 'contact') return;
      if (isInteractingWith3D()) return;
      // Let Act 5 unfolded canvas drag handle 2D camera pan directly in world-scene.js
      if (station === 'contact' && getAct5State?.()?.resumeStage === 'unfolded') return;
      if (
        e.target.closest('#desk-pull-ribbon') ||
        e.target.closest('#act2-scroll-rail') ||
        e.target.closest('#act5-bottom-bar') ||
        e.target.closest('#mobile-book-switcher') ||
        e.target.closest('#act4-hud-pill')
      ) {
        return;
      }
      touchId = e.pointerId;
      touchStartX = e.clientX;
      touchStartY = e.clientY;
      touchLastY = e.clientY;
      touchMode = 'pending';
    },
    { passive: true }
  );

  window.addEventListener(
    'pointermove',
    (e) => {
      if (touchId === null || e.pointerId !== touchId || touchMode === 'ignore') return;
      if (isInteractingWith3D()) {
        touchMode = 'ignore';
        return;
      }

      const foilCanvas = e.target?.closest?.('.scratch-foil-canvas');
      if (foilCanvas?.dataset.scratching === '1') {
        touchMode = 'ignore';
        return;
      }

      if (touchMode === 'pending') {
        const dx = e.clientX - touchStartX;
        const dy = e.clientY - touchStartY;
        if (Math.hypot(dx, dy) < 7) return;
        // Strictly ignore horizontal swipes on scratch-box so coin scratch stays responsive
        if (Math.abs(dx) > Math.abs(dy) && e.target?.closest?.('.scratch-box')) {
          touchMode = 'ignore';
          return;
        }
        if (Math.abs(dy) >= Math.abs(dx)) {
          touchMode = 'scroll';
        } else {
          touchMode = 'ignore';
          return;
        }
      }

      if (touchMode === 'scroll') {
        const dy = (touchLastY - e.clientY) * 1.35;
        touchLastY = e.clientY;
        const consumed = handleScrollDelta(0, dy, e.target);
        if (consumed && e.cancelable) e.preventDefault();
      }
    },
    { passive: false }
  );

  const endTouch = (e) => {
    if (touchId !== null && (!e || e.pointerId === touchId)) {
      touchId = null;
      touchMode = 'idle';
    }
  };
  window.addEventListener('pointerup', endTouch, { passive: true });
  window.addEventListener('pointercancel', endTouch, { passive: true });

  // ---- Keyboard Scrolling (Act 2 + Act 5 Unfolded 3D Camera Pan) ----
  window.addEventListener('keydown', (e) => {
    if (isFallbackActive?.()) return;
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    const station = getActiveStation?.();

    if (station === 'newspaper') {
      const cur = getScrollState?.()?.target ?? 0;
      let next = null;
      if (e.key === 'ArrowDown') next = clamp01(cur + 0.08);
      else if (e.key === 'ArrowUp') next = clamp01(cur - 0.08);
      else if (e.key === 'PageDown') next = clamp01(cur + 0.28);
      else if (e.key === 'PageUp') next = clamp01(cur - 0.28);
      else if (e.key === 'Home') next = 0;
      else if (e.key === 'End') next = 1;
      else if (e.key === ' ' && tag !== 'BUTTON' && tag !== 'A') {
        next = clamp01(cur + (e.shiftKey ? -0.24 : 0.24));
      }

      if (next !== null) {
        e.preventDefault();
        setScrollTarget?.(next);
        syncRailVisual(next);
      }
      return;
    }

    if (station === 'contact' && getAct5State?.()?.resumeStage === 'unfolded') {
      const step = e.shiftKey ? 0.65 : 0.34;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        panAct5Camera?.(0, step);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        panAct5Camera?.(0, -step);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        panAct5Camera?.(step, 0);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        panAct5Camera?.(-step, 0);
      } else if (e.key === 'PageDown') {
        e.preventDefault();
        panAct5Camera?.(0, 0.85);
      } else if (e.key === 'PageUp') {
        e.preventDefault();
        panAct5Camera?.(0, -0.85);
      }
    }
  });

  // ---- Interactive Right-Edge Scroll Track Scrubber (Act 2 Smooth Scrub) ----
  if (railEl && trackEl) {
    let scrubbing = false;
    let scrubPointerId = null;

    const scrubAtClientY = (clientY) => {
      const rect = trackEl.getBoundingClientRect();
      const thumbH = thumbEl?.clientHeight || 36;
      const usable = Math.max(1, rect.height - thumbH);
      const t = clamp01((clientY - rect.top - thumbH * 0.5) / usable);
      setScrollTarget?.(t);
      syncRailVisual(t);
    };

    railEl.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (getActiveStation?.() !== 'newspaper') return;
      scrubbing = true;
      scrubPointerId = e.pointerId;
      railEl.classList.add('is-scrubbing');
      try { railEl.setPointerCapture?.(e.pointerId); } catch {}
      scrubAtClientY(e.clientY);
    });

    railEl.addEventListener('pointermove', (e) => {
      if (!scrubbing || e.pointerId !== scrubPointerId) return;
      scrubAtClientY(e.clientY);
    });

    const endScrub = (e) => {
      if (!scrubbing) return;
      if (e && scrubPointerId !== null && e.pointerId !== scrubPointerId) return;
      scrubbing = false;
      scrubPointerId = null;
      railEl.classList.remove('is-scrubbing');
    };
    railEl.addEventListener('pointerup', endScrub);
    railEl.addEventListener('pointercancel', endScrub);
    railEl.addEventListener('lostpointercapture', endScrub);
  }

  return {
    syncRailVisual,
    syncRailStation,
    resetDetent,
    getDetentState: () => ({
      charge: Number(detentCharge.toFixed(4)),
      direction: detentCharge > 0.001 ? 'down' : detentCharge < -0.001 ? 'up' : 'idle',
      cooldownActive: performance.now() < cooldownUntilMs,
      activeBoundary,
    }),
  };
}

// Backwards-compatible alias
export const setupAct2ScrollConductor = setupScrollDetentRail;

/**
 * 4. Unified Continuous 3D Scroll Rail (Pass 4A — S ∈ [0.00, 1.00])
 * Directly scrubs worldScroll across Acts 2 -> 3 (cover flip + leaf curls) -> 4 -> 5
 * with zero forced snap-away at intermediate values (e.g. S=0.36 or S=0.515).
 * Smart 360° loop-back:
 * - Mail (closed/open, Résumé NOT unfolded): scrolling down past S=1.00 charges ~220px -> Rewind to Printer.
 * - Unfolded 3D Résumé: wheel pans top-to-bottom; scrolling down past bottom (~260px) -> refold + Rewind;
 *   scrolling up past top (~220px) -> return cleanly to Act 4 (S = 0.855).
 * Strictly immune while scratching 3D foil, dragging wads/taped papers, or viewing an unfolded Act 4 sheet.
 */
export function setupUnifiedScrollRail({
  getActiveStation,
  isAct1Idle,
  isPrintOrRewindBusy,
  isFallbackActive,
  isReducedMotion,
  getWorldScroll,
  setWorldScroll,
  getTotalTravelPx,
  triggerPrint,
  triggerReturnToPrinter,
  hasCompletedLoop,
  triggerReverseLoopToAct5,
  isScratchingFoil,
  isInspectOpen,
  isAct4Busy,
  isResumeOpen,
  getResumePanState,
  panResumeBy,
  exitResumeToAct4,
  exitResumeToRewind,
  railEl,
  stationLabelEl,
  nextCapEl,
  trackEl,
  thumbEl,
  tensionFillEl,
}) {
  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  const MAIL_REWIND_THRESHOLD_PX = 220;
  const RESUME_REWIND_THRESHOLD_PX = 260;
  const RESUME_TO_ACT4_THRESHOLD_PX = 220;
  const COOLDOWN_MS = 560;
  const DECAY_IDLE_MS = 300;

  let detentCharge = 0; // [-1, 1] (+ = rewind/down, - = up/act4)
  let activeBoundary = null; // 'mail-rewind' | 'resume-rewind' | 'resume-to-act4' | null
  let cooldownUntilMs = 0;
  let decayTimer = null;
  let decayRaf = null;
  let lastDecayMs = 0;
  let lastSegmentLabel = '02 News';
  let lastNextCap = 'Flip';

  const paintTensionGauge = () => {
    if (!tensionFillEl || !railEl) return;
    const abs = Math.min(1, Math.abs(detentCharge));
    if (abs <= 0.004) {
      tensionFillEl.style.transform = 'scaleY(0)';
      tensionFillEl.style.opacity = '0';
      railEl.removeAttribute('data-detent-dir');
      railEl.removeAttribute('data-detent-mode');
      if (nextCapEl) nextCapEl.textContent = lastNextCap;
      return;
    }
    const isRewind = activeBoundary === 'mail-rewind' || activeBoundary === 'resume-rewind';
    railEl.dataset.detentDir = detentCharge > 0 ? 'down' : 'up';
    if (isRewind) {
      railEl.dataset.detentMode = 'rewind';
      if (nextCapEl) nextCapEl.textContent = '↺ Rewind';
    } else {
      railEl.removeAttribute('data-detent-mode');
      if (nextCapEl) nextCapEl.textContent = '↑ Act 4';
    }
    tensionFillEl.style.transform = `scaleY(${abs.toFixed(3)})`;
    tensionFillEl.style.opacity = '1';
  };

  const stopDecay = () => {
    if (decayTimer) {
      clearTimeout(decayTimer);
      decayTimer = null;
    }
    if (decayRaf) {
      cancelAnimationFrame(decayRaf);
      decayRaf = null;
    }
  };

  const resetDetent = () => {
    stopDecay();
    detentCharge = 0;
    activeBoundary = null;
    paintTensionGauge();
  };

  const runDecayTick = (nowMs) => {
    decayRaf = null;
    const dt = Math.min(0.06, Math.max(0.004, (nowMs - lastDecayMs) / 1000));
    lastDecayMs = nowMs;
    detentCharge *= Math.exp(-10 * dt);
    if (Math.abs(detentCharge) <= 0.008) {
      detentCharge = 0;
      activeBoundary = null;
      paintTensionGauge();
      return; // strictly 0 FPS idle sleep!
    }
    paintTensionGauge();
    decayRaf = requestAnimationFrame(runDecayTick);
  };

  const scheduleDecay = () => {
    stopDecay();
    if (Math.abs(detentCharge) <= 0.004) return;
    decayTimer = setTimeout(() => {
      decayTimer = null;
      if (isReducedMotion?.()) {
        resetDetent();
        return;
      }
      lastDecayMs = performance.now();
      decayRaf = requestAnimationFrame(runDecayTick);
    }, DECAY_IDLE_MS);
  };

  const startCooldown = () => {
    cooldownUntilMs = performance.now() + COOLDOWN_MS;
    resetDetent();
  };

  const resolveSegmentCopy = (s, resumeOpen) => {
    if (resumeOpen) return { label: '05 Résumé', next: '↺ Rewind' };
    if (s < 0.30) return { label: '02 News', next: 'Flip' };
    if (s < 0.42) return { label: 'Cover Flip', next: 'S1' };
    if (s < 0.47) return { label: '03 Book S1', next: 'Leaf 1' };
    if (s < 0.56) return { label: 'Leaf 1', next: 'S2' };
    if (s < 0.60) return { label: '03 Book S2', next: 'Leaf 2' };
    if (s < 0.69) return { label: 'Leaf 2', next: 'S3' };
    if (s < 0.73) return { label: '03 Book S3', next: 'Act 4' };
    if (s < 0.83) return { label: 'To Act 4', next: 'Drafts' };
    if (s < 0.88) return { label: '04 Drafts', next: 'Mail' };
    if (s < 0.96) return { label: 'To Mail', next: 'Mail' };
    return { label: '05 Mail', next: '↺ Rewind' };
  };

  const syncRailVisual = (t) => {
    if (!railEl || !trackEl || !thumbEl) return;
    const clamped = clamp01(t);
    const trackH = trackEl.clientHeight || 176;
    const thumbH = thumbEl.clientHeight || 28;
    const maxY = Math.max(0, trackH - thumbH);
    thumbEl.style.transform = `translate3d(0, ${(clamped * maxY).toFixed(1)}px, 0)`;
    railEl.setAttribute('aria-valuenow', String(Math.round(clamped * 100)));
  };

  const syncRailStation = ({
    station,
    worldScroll = 0,
    resumeOpen = false,
    resumePanProgress = 0,
    rewinding = false,
  } = {}) => {
    if (!railEl) return;
    const visible =
      rewinding ||
      station === 'newspaper' ||
      station === 'notebook' ||
      station === 'scrapbook' ||
      station === 'contact';
    railEl.hidden = !visible;
    railEl.dataset.railStation = rewinding ? 'rewinding' : (station || '');
    if (!visible) {
      resetDetent();
      return;
    }

    if (rewinding) {
      lastSegmentLabel = '↺ Rewind';
      lastNextCap = '01 Kiosk';
      if (stationLabelEl) stationLabelEl.textContent = lastSegmentLabel;
      if (nextCapEl) nextCapEl.textContent = lastNextCap;
      railEl.dataset.detentMode = 'rewind';
      syncRailVisual(clamp01(worldScroll));
      return;
    }

    const s = clamp01(worldScroll);
    const seg = resolveSegmentCopy(s, resumeOpen);
    lastSegmentLabel = seg.label;
    lastNextCap = seg.next;
    if (stationLabelEl) stationLabelEl.textContent = lastSegmentLabel;
    if (nextCapEl && Math.abs(detentCharge) <= 0.004) {
      nextCapEl.textContent = lastNextCap;
    }
    syncRailVisual(resumeOpen ? clamp01(resumePanProgress) : s);
  };

  const pushCharge = (boundaryId, signedDy, thresholdPx, onCross) => {
    if (activeBoundary && activeBoundary !== boundaryId) {
      detentCharge = 0;
    }
    activeBoundary = boundaryId;
    detentCharge = clamp(detentCharge + signedDy / thresholdPx, -1.25, 1.25);
    paintTensionGauge();

    const crossed =
      (signedDy > 0 && detentCharge >= 1) || (signedDy < 0 && detentCharge <= -1);
    if (crossed) {
      const instant = Boolean(isReducedMotion?.());
      startCooldown();
      onCross?.({ instant });
      return true;
    }

    scheduleDecay();
    return false;
  };

  const isInteractingWith3D = () =>
    Boolean(isScratchingFoil?.() || isAct4Busy?.());

  const hasInnerScrollRoom = (target, dy) => {
    const scrollable = target?.closest?.('[data-inner-scroll]');
    if (!scrollable) return false;
    const maxScroll = scrollable.scrollHeight - scrollable.clientHeight;
    if (maxScroll <= 2) return false;
    if (dy > 0 && scrollable.scrollTop < maxScroll - 1) return true;
    if (dy < 0 && scrollable.scrollTop > 1) return true;
    return false;
  };

  const handleScrollDelta = (dx, dy, target) => {
    if (isFallbackActive?.()) return false;
    if (isInspectOpen?.()) return true;
    if (isInteractingWith3D()) return false;
    if (Math.abs(dy) < 0.25 && Math.abs(dx) < 0.25) return false;

    const station = getActiveStation?.();
    if (station === 'hub') return false;

    if (isPrintOrRewindBusy?.()) return true;

    // 1. Act 1 Idle: downward scroll triggers print; upward scroll after loop glides back to Act 5 Mail
    if (isAct1Idle?.()) {
      if (dy > 24 && performance.now() >= cooldownUntilMs) {
        triggerPrint?.();
        startCooldown();
        return true;
      }
      if (dy < -24 && hasCompletedLoop?.() && performance.now() >= cooldownUntilMs) {
        triggerReverseLoopToAct5?.({ instant: Boolean(isReducedMotion?.()) });
        startCooldown();
        return true;
      }
      return false;
    }

    if (hasInnerScrollRoom(target, dy)) return false;

    // 2. Act 5 Big 3D Résumé unfolded: wheel pans 3D camera top-to-bottom,
    //    then bottom scroll-past charges ~260px -> refold + Return-to-Printer loop!
    //    Top scroll-past charges ~220px -> return cleanly to Act 4 (S < 0.96).
    if (station === 'contact' && isResumeOpen?.()) {
      const before = getResumePanState?.() || {
        atTop: false,
        atBottom: false,
        progress: 0,
      };
      const nearTop = Boolean(before.atTop || before.isAtTop);
      const nearBottom = Boolean(before.atBottom || before.isAtBottom);

      if (dy > 0 && nearBottom && Math.abs(dy) >= Math.abs(dx) * 0.5) {
        if (performance.now() < cooldownUntilMs) return true;
        pushCharge('resume-rewind', dy, RESUME_REWIND_THRESHOLD_PX, ({ instant }) => {
          exitResumeToRewind?.({ instant });
        });
        return true;
      }

      if (dy < 0 && nearTop && Math.abs(dy) >= Math.abs(dx)) {
        if (performance.now() < cooldownUntilMs) return true;
        pushCharge('resume-to-act4', dy, RESUME_TO_ACT4_THRESHOLD_PX, ({ instant }) => {
          exitResumeToAct4?.({ instant });
        });
        return true;
      }

      if (detentCharge !== 0) resetDetent();
      const res = panResumeBy?.(dx, dy);
      if (res && typeof res.progress === 'number') {
        syncRailVisual(res.progress);
      }
      return true;
    }

    // 3. Unified continuous scroll-scrubbed S ∈ [0.00, 1.00] across Acts 2–5
    const ws = getWorldScroll?.() || { target: 0, smooth: 0 };
    const curTarget = typeof ws.target === 'number' ? ws.target : 0;

    // Mail (closed or open, Résumé NOT unfolded): scrolling down past S=1.00 charges ~220px -> Rewind!
    if (curTarget >= 0.995 && dy > 0 && (station === 'contact' || curTarget >= 0.995)) {
      if (performance.now() < cooldownUntilMs) return true;
      pushCharge('mail-rewind', dy, MAIL_REWIND_THRESHOLD_PX, ({ instant }) => {
        triggerReturnToPrinter?.({ instant });
      });
      return true;
    }

    if (detentCharge !== 0) resetDetent();
    if (performance.now() < cooldownUntilMs && curTarget >= 0.995 && dy > 0) return true;

    const travel = Math.max(1200, getTotalTravelPx?.() || 4200);
    const next = clamp01(curTarget + dy / travel);
    setWorldScroll?.(next);
    const seg = resolveSegmentCopy(next, false);
    lastSegmentLabel = seg.label;
    lastNextCap = seg.next;
    if (stationLabelEl) stationLabelEl.textContent = lastSegmentLabel;
    if (nextCapEl) nextCapEl.textContent = lastNextCap;
    syncRailVisual(next);
    return true;
  };

  // ---- Wheel & Trackpad Listener ----
  window.addEventListener(
    'wheel',
    (e) => {
      if (isFallbackActive?.()) return;
      const mult = e.deltaMode === 1 ? 28 : e.deltaMode === 2 ? window.innerHeight * 0.85 : 1;
      const dx = e.deltaX * mult;
      const dy = e.deltaY * mult;
      const consumed = handleScrollDelta(dx, dy, e.target);
      if (consumed && e.cancelable) {
        e.preventDefault();
      }
    },
    { passive: false }
  );

  // ---- Touch Vertical Drag Listener (Preserves scratch-foil & Act 4 drags) ----
  let touchId = null;
  let touchStartX = 0;
  let touchStartY = 0;
  let touchLastY = 0;
  let touchMode = 'idle';

  window.addEventListener(
    'pointerdown',
    (e) => {
      if (isFallbackActive?.() || e.pointerType === 'mouse') return;
      const station = getActiveStation?.();
      if (station !== 'newspaper' && station !== 'notebook' && station !== 'scrapbook' && station !== 'contact') return;
      if (isInteractingWith3D()) return;
      if (station === 'contact' && isResumeOpen?.()) return;
      if (
        e.target.closest('#desk-pull-ribbon') ||
        e.target.closest('#act2-scroll-rail') ||
        e.target.closest('#act5-bottom-bar') ||
        e.target.closest('#mobile-book-switcher') ||
        e.target.closest('#act4-hud-pill')
      ) {
        return;
      }
      touchId = e.pointerId;
      touchStartX = e.clientX;
      touchStartY = e.clientY;
      touchLastY = e.clientY;
      touchMode = 'pending';
    },
    { passive: true }
  );

  window.addEventListener(
    'pointermove',
    (e) => {
      if (touchId === null || e.pointerId !== touchId || touchMode === 'ignore') return;
      if (isInteractingWith3D()) {
        touchMode = 'ignore';
        return;
      }
      const foilCanvas = e.target?.closest?.('.scratch-foil-canvas');
      if (foilCanvas?.dataset.scratching === '1') {
        touchMode = 'ignore';
        return;
      }
      if (touchMode === 'pending') {
        const dx = e.clientX - touchStartX;
        const dy = e.clientY - touchStartY;
        if (Math.hypot(dx, dy) < 7) return;
        if (Math.abs(dx) > Math.abs(dy) && e.target?.closest?.('.scratch-box')) {
          touchMode = 'ignore';
          return;
        }
        if (Math.abs(dy) >= Math.abs(dx)) {
          touchMode = 'scroll';
        } else {
          touchMode = 'ignore';
          return;
        }
      }
      if (touchMode === 'scroll') {
        const dy = (touchLastY - e.clientY) * 1.45;
        touchLastY = e.clientY;
        const consumed = handleScrollDelta(0, dy, e.target);
        if (consumed && e.cancelable) e.preventDefault();
      }
    },
    { passive: false }
  );

  const endTouch = (e) => {
    if (touchId !== null && (!e || e.pointerId === touchId)) {
      touchId = null;
      touchMode = 'idle';
    }
  };
  window.addEventListener('pointerup', endTouch, { passive: true });
  window.addEventListener('pointercancel', endTouch, { passive: true });

  // ---- Keyboard Scrolling Across Unified S Rail & Résumé Pan ----
  window.addEventListener('keydown', (e) => {
    if (isFallbackActive?.()) return;
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    const station = getActiveStation?.();
    if (station !== 'newspaper' && station !== 'notebook' && station !== 'scrapbook' && station !== 'contact') return;
    if (isInteractingWith3D() || isPrintOrRewindBusy?.()) return;

    if (station === 'contact' && isResumeOpen?.()) {
      const px = e.shiftKey ? 220 : 120;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        handleScrollDelta(0, px, document.body);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        handleScrollDelta(0, -px, document.body);
      } else if (e.key === 'PageDown') {
        e.preventDefault();
        handleScrollDelta(0, 320, document.body);
      } else if (e.key === 'PageUp') {
        e.preventDefault();
        handleScrollDelta(0, -320, document.body);
      }
      return;
    }

    const cur = getWorldScroll?.()?.target ?? 0;
    let next = null;
    if (e.key === 'ArrowDown') next = clamp01(cur + 0.035);
    else if (e.key === 'ArrowUp') next = clamp01(cur - 0.035);
    else if (e.key === 'PageDown') next = clamp01(cur + 0.09);
    else if (e.key === 'PageUp') next = clamp01(cur - 0.09);
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = 1;
    else if (e.key === ' ' && tag !== 'BUTTON' && tag !== 'A') {
      next = clamp01(cur + (e.shiftKey ? -0.07 : 0.07));
    }

    if (next !== null) {
      e.preventDefault();
      resetDetent();
      setWorldScroll?.(next);
      syncRailVisual(next);
    }
  });

  // ---- Interactive Right-Edge Track Scrubber (Full S ∈ [0.00, 1.00]) ----
  if (railEl && trackEl) {
    let scrubbing = false;
    let scrubPointerId = null;

    const scrubAtClientY = (clientY) => {
      if (getActiveStation?.() === 'contact' && isResumeOpen?.()) return;
      if (isPrintOrRewindBusy?.()) return;
      const rect = trackEl.getBoundingClientRect();
      const thumbH = thumbEl?.clientHeight || 28;
      const usable = Math.max(1, rect.height - thumbH);
      const t = clamp01((clientY - rect.top - thumbH * 0.5) / usable);
      resetDetent();
      setWorldScroll?.(t);
      const seg = resolveSegmentCopy(t, false);
      lastSegmentLabel = seg.label;
      lastNextCap = seg.next;
      if (stationLabelEl) stationLabelEl.textContent = lastSegmentLabel;
      if (nextCapEl) nextCapEl.textContent = lastNextCap;
      syncRailVisual(t);
    };

    railEl.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      const station = getActiveStation?.();
      if (station !== 'newspaper' && station !== 'notebook' && station !== 'scrapbook' && station !== 'contact') return;
      scrubbing = true;
      scrubPointerId = e.pointerId;
      railEl.classList.add('is-scrubbing');
      try { railEl.setPointerCapture?.(e.pointerId); } catch {}
      scrubAtClientY(e.clientY);
    });

    railEl.addEventListener('pointermove', (e) => {
      if (!scrubbing || e.pointerId !== scrubPointerId) return;
      scrubAtClientY(e.clientY);
    });

    const endScrub = (e) => {
      if (!scrubbing) return;
      if (e && scrubPointerId !== null && e.pointerId !== scrubPointerId) return;
      scrubbing = false;
      scrubPointerId = null;
      railEl.classList.remove('is-scrubbing');
    };
    railEl.addEventListener('pointerup', endScrub);
    railEl.addEventListener('pointercancel', endScrub);
    railEl.addEventListener('lostpointercapture', endScrub);
  }

  return {
    syncRailVisual,
    syncRailStation,
    resetDetent,
    getDetentState: () => ({
      charge: Number(detentCharge.toFixed(4)),
      direction: detentCharge > 0.001 ? 'down' : detentCharge < -0.001 ? 'up' : 'idle',
      mode: activeBoundary || 'idle',
      cooldownActive: performance.now() < cooldownUntilMs,
      activeBoundary,
    }),
  };
}
