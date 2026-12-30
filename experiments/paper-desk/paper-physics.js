// Tactile paper interaction & gesture controllers for Paper Desk 3D World (Pass 1).
// - Pre-baked 128x128 static canvas paper grain data-URI (generated ONCE at init; zero SVG feTurbulence)
// - HiDPI coin-stipple metallic scratch-off foil (0px layout reflow, touch-scroll friendly)
// - Ceiling-anchored kraft pull-ribbon (>= 52px pull threshold or click)
// - Reversible Act 2 scroll conductor (wheel, touch-drag, keyboard, interactive rail)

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
        data[i + 3] = Math.round((n - 0.72) * 52);
      } else if (n < 0.16) {
        data[i] = 255;
        data[i + 1] = 250;
        data[i + 2] = 238;
        data[i + 3] = Math.round((0.16 - n) * 60);
      } else {
        data[i + 3] = 0;
      }
    }
    ctx.putImageData(img, 0, 0);

    // Subtle laid horizontal paper tooth hairlines
    ctx.fillStyle = 'rgba(72, 54, 32, 0.032)';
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
 * 3. Smooth, Reversible Act 2 Scroll Conductor (Wheel + Touch + Keyboard + Right-Edge Rail)
 * Never traps scroll, preserves horizontal touch scratching on .scratch-foil-canvas,
 * and allows scrolling down in Act 1 idle (deltaY > 24) to trigger printing.
 */
export function setupAct2ScrollConductor({
  isAct2Active,
  isAct1Idle,
  isFallbackActive,
  getScrollTarget,
  setScrollTarget,
  getTravelPx,
  triggerPrint,
  railEl,
  trackEl,
  thumbEl,
}) {
  const clamp01 = (v) => Math.max(0, Math.min(1, v));

  const syncRailVisual = (t) => {
    if (!railEl || !trackEl || !thumbEl) return;
    const clamped = clamp01(t);
    const trackH = trackEl.clientHeight || 200;
    const thumbH = thumbEl.clientHeight || 40;
    const maxY = Math.max(0, trackH - thumbH);
    thumbEl.style.transform = `translate3d(0, ${(clamped * maxY).toFixed(1)}px, 0)`;
    railEl.setAttribute('aria-valuenow', String(Math.round(clamped * 100)));
  };

  // Mouse wheel & trackpad handler
  window.addEventListener(
    'wheel',
    (e) => {
      if (isFallbackActive?.()) return;
      const mult = e.deltaMode === 1 ? 28 : e.deltaMode === 2 ? window.innerHeight * 0.85 : 1;
      const dy = e.deltaY * mult;

      if (isAct1Idle?.()) {
        if (dy > 24) {
          e.preventDefault();
          triggerPrint?.();
        }
        return;
      }

      if (!isAct2Active?.()) return;
      e.preventDefault();
      const travel = Math.max(960, getTravelPx?.() || 1450);
      const next = clamp01((getScrollTarget?.() ?? 0) + dy / travel);
      setScrollTarget?.(next);
      syncRailVisual(next);
    },
    { passive: false }
  );

  // Touch vertical drag for Act 2 (lets horizontal swipes on scratch foil pass cleanly)
  let touchId = null;
  let touchStartX = 0;
  let touchStartY = 0;
  let touchLastY = 0;
  let touchMode = 'idle'; // 'idle' | 'pending' | 'scroll' | 'ignore'

  window.addEventListener(
    'pointerdown',
    (e) => {
      if (isFallbackActive?.() || e.pointerType === 'mouse') return;
      if (!isAct2Active?.()) return;
      if (e.target.closest('#desk-pull-ribbon') || e.target.closest('#act2-scroll-rail')) return;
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
      if (!isAct2Active?.()) {
        touchId = null;
        touchMode = 'idle';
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
        if (Math.abs(dy) >= Math.abs(dx)) {
          touchMode = 'scroll';
        } else {
          touchMode = 'ignore';
          return;
        }
      }

      if (touchMode === 'scroll') {
        if (e.cancelable) e.preventDefault();
        const dy = touchLastY - e.clientY;
        touchLastY = e.clientY;
        const travel = Math.max(780, (getTravelPx?.() || 1200) * 0.72);
        const next = clamp01((getScrollTarget?.() ?? 0) + dy / travel);
        setScrollTarget?.(next);
        syncRailVisual(next);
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

  // Keyboard scrolling in Act 2
  window.addEventListener('keydown', (e) => {
    if (isFallbackActive?.() || !isAct2Active?.()) return;
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    const cur = getScrollTarget?.() ?? 0;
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
  });

  // Slim interactive right-edge scroll track scrubber
  if (railEl && trackEl) {
    let scrubbing = false;
    let scrubPointerId = null;

    const scrubAtClientY = (clientY) => {
      const rect = trackEl.getBoundingClientRect();
      const thumbH = thumbEl?.clientHeight || 40;
      const usable = Math.max(1, rect.height - thumbH);
      const t = clamp01((clientY - rect.top - thumbH * 0.5) / usable);
      setScrollTarget?.(t);
      syncRailVisual(t);
    };

    railEl.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (!isAct2Active?.()) return;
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
  };
}
