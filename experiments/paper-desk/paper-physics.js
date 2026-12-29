// Tactile paper physics & gesture controllers for Paper Desk (Iteration 4).
// - HiDPI coin-stipple metallic scratch-off foil coating (destination-out canvas erasing, touch-safe)
// - 4 movable, elastic-colliding crumpled paper wads (stale-flick guard, 320px containment, 0 FPS sleep)
// - Draggable & stackable experiment clippings with velocity tilt & Tidy Desk reset
// - Top-edge kraft pull-ribbon & horizontal-dominant empty-mat shake escape to Overhead Desk Hub

const isReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * 1. Metallic Silver Scratch-Off Foil (HiDPI, Coin Stipple, Mobile Scroll-Safe, Zero Layout Shift)
 * Always rests over a fixed-height underlay container. Scratching >= 48% clears the foil.
 */
export function setupScratchOff(boxEl, { id, onReveal }) {
  const canvas = boxEl.querySelector('.scratch-foil-canvas');
  const revealBtn = boxEl.querySelector('[data-scratch-quick]');
  const statusEl = boxEl.querySelector('[data-scratch-pct]');
  if (!canvas) return { revealInstant: () => {}, repaintIfPristine: () => {}, isRevealed: () => false };

  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  // Ensure vertical page scroll passes freely on touch devices without setting touch-action: none in JS.
  canvas.style.touchAction = 'pan-y';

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
    const speckleCount = Math.min(720, Math.max(260, Math.round((w * h) / 280)));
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
      ctx.font = '600 12.5px "IBM Plex Mono", Consolas, monospace';
      ctx.fillText('SCRATCH TO REVEAL', w / 2, h / 2 - 14);
      ctx.fillText('HOW IT WAS BUILT', w / 2, h / 2 + 2);
      ctx.font = '400 11.5px "IBM Plex Sans", system-ui, sans-serif';
      ctx.fillStyle = '#3B424E';
      ctx.fillText('Swipe sideways or tap Quick reveal', w / 2, h / 2 + 24);
    } else {
      ctx.font = '600 14px "IBM Plex Mono", Consolas, monospace';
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
    const nextW = Math.max(180, Math.round(rawW || 780));
    const nextH = Math.max(120, Math.round(rawH || 196));
    const nextDpr = Math.min(window.devicePixelRatio || 1, 2);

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
    // Irregular clustered multi-circle stipple mimicking a serrated coin edge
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

    // Fine metallic foil flecks along the newly torn rim (only paints existing opaque foil pixels)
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
      try { canvas.setPointerCapture?.(e.pointerId); } catch {}
      scratchTo(getLocalPt(e));
    } else {
      // Touch/pen: defer locking until horizontal intent exceeds vertical scroll intent
      scratchMode = 'pending';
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
          try { canvas.setPointerCapture?.(e.pointerId); } catch {}
          if (e.cancelable) e.preventDefault();
          const r = canvas.getBoundingClientRect();
          scratchTo({
            x: ((downClientX - r.left) / Math.max(1, r.width)) * cssW,
            y: ((downClientY - r.top) / Math.max(1, r.height)) * cssH,
          });
          scratchTo(getLocalPt(e));
        } else {
          // Vertical scroll gesture: release cleanly so page scrolls natively
          scratchMode = 'scroll';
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
 * 2. Elastic Colliding Crumpled Paper Wads Arena (No Trash Bin!)
 * Grab, push, flick, or collide 4 faceted origami wads across the cutting mat.
 * Circle-to-circle elastic momentum transfer + friction damping + 0 FPS sleep!
 */
export function setupCrumpledWadsArena(arenaEl, draftsMeta, { onWadClick }) {
  const wadEls = Array.from(arenaEl.querySelectorAll('[data-wad-id]'));
  if (!wadEls.length) {
    const emptyState = () => [];
    arenaEl.__getWadsState = emptyState;
    return { reset: () => {}, relayout: () => {}, getPositions: () => ({}), getWadsState: emptyState, isSettled: () => true };
  }

  const RADIUS = 52;
  const WALL_PAD = 6;
  const STALE_FLICK_MS = 80;

  const bodies = wadEls.map((el, i) => {
    const meta = draftsMeta.find((m) => m.id === el.dataset.wadId) || draftsMeta[i];
    return {
      el,
      id: meta.id,
      x: 110 + i * 90,
      y: 110 + (i % 2) * 140,
      vx: 0,
      vy: 0,
      rot: meta.rot || 0,
      vrot: 0,
      r: RADIUS,
      dragging: false,
      homeX: meta.homeX ?? 0.3,
      homeY: meta.homeY ?? 0.3,
    };
  });

  let rafId = null;
  let lastT = performance.now();
  let lastAw = 0;
  let lastAh = 0;

  const getArenaSize = () => {
    const rect = arenaEl.getBoundingClientRect();
    const aw = arenaEl.clientWidth || rect.width || 480;
    const ah = arenaEl.clientHeight || rect.height || 486;
    return { aw, ah };
  };

  const computeBodyRadius = (b, aw) => {
    const renderedW = b.el.offsetWidth;
    if (renderedW > 0) {
      return Math.min(RADIUS, renderedW * 0.5, Math.max(24, (aw - WALL_PAD * 2) * 0.25));
    }
    if (aw < 360) return Math.min(44, Math.max(24, (aw - WALL_PAD * 2) * 0.25));
    return RADIUS;
  };

  const applyDom = (b) => {
    b.el.style.transform = `translate3d(${(b.x - b.r).toFixed(1)}px, ${(b.y - b.r).toFixed(1)}px, 0) rotate(${b.rot.toFixed(1)}deg)`;
  };

  const clampBody = (b, aw, ah) => {
    const minX = Math.min(aw * 0.5, b.r + WALL_PAD);
    const maxX = Math.max(minX, aw - b.r - WALL_PAD);
    const minY = Math.min(ah * 0.5, b.r + WALL_PAD);
    const maxY = Math.max(minY, ah - b.r - WALL_PAD);
    if (b.x < minX) { b.x = minX; if (b.vx < 0) b.vx = Math.abs(b.vx) * 0.62; }
    if (b.x > maxX) { b.x = maxX; if (b.vx > 0) b.vx = -Math.abs(b.vx) * 0.62; }
    if (b.y < minY) { b.y = minY; if (b.vy < 0) b.vy = Math.abs(b.vy) * 0.62; }
    if (b.y > maxY) { b.y = maxY; if (b.vy > 0) b.vy = -Math.abs(b.vy) * 0.62; }
  };

  const resolveCollisions = (aw, ah) => {
    for (let i = 0; i < bodies.length; i++) {
      for (let j = i + 1; j < bodies.length; j++) {
        const a = bodies[i];
        const b = bodies[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy);
        const minDist = a.r + b.r + 4;
        if (dist > 0.001 && dist < minDist) {
          const nx = dx / dist;
          const ny = dy / dist;
          const overlap = minDist - dist;

          // Separate cleanly (respect dragged wad as heavier)
          if (a.dragging && !b.dragging) {
            b.x += nx * overlap;
            b.y += ny * overlap;
          } else if (b.dragging && !a.dragging) {
            a.x -= nx * overlap;
            a.y -= ny * overlap;
          } else {
            a.x -= nx * overlap * 0.5;
            a.y -= ny * overlap * 0.5;
            b.x += nx * overlap * 0.5;
            b.y += ny * overlap * 0.5;
          }

          // Elastic impulse transfer
          const rvx = b.vx - a.vx;
          const rvy = b.vy - a.vy;
          const relNormal = rvx * nx + rvy * ny;
          if (relNormal < 0) {
            const restitution = 0.72;
            const jImp = (-(1 + restitution) * relNormal) * 0.5;
            if (!a.dragging) {
              a.vx -= jImp * nx;
              a.vy -= jImp * ny;
              a.vrot += jImp * 0.14;
            }
            if (!b.dragging) {
              b.vx += jImp * nx;
              b.vy += jImp * ny;
              b.vrot -= jImp * 0.14;
            }
          }
        }
      }
    }

    // Soft wall bounce keeping all wads strictly inside actual arena bounds (0px clipping at 320px)
    bodies.forEach((b) => clampBody(b, aw, ah));
  };

  const placeHomes = () => {
    const { aw, ah } = getArenaSize();
    lastAw = aw;
    lastAh = ah;
    bodies.forEach((b) => {
      b.r = computeBodyRadius(b, aw);
      b.x = b.homeX * aw;
      b.y = b.homeY * ah;
      b.vx = 0;
      b.vy = 0;
      b.vrot = 0;
      clampBody(b, aw, ah);
    });
    for (let pass = 0; pass < 3; pass++) resolveCollisions(aw, ah);
    bodies.forEach(applyDom);
  };

  const clampOnResize = () => {
    const { aw, ah } = getArenaSize();
    if (aw <= 0 || ah <= 0) return;
    if (lastAw <= 0 || lastAh <= 0) {
      placeHomes();
      return;
    }
    const sx = aw / lastAw;
    const sy = ah / lastAh;
    lastAw = aw;
    lastAh = ah;
    bodies.forEach((b) => {
      b.r = computeBodyRadius(b, aw);
      b.x *= sx;
      b.y *= sy;
      b.vx = 0;
      b.vy = 0;
      b.vrot = 0;
      clampBody(b, aw, ah);
    });
    for (let pass = 0; pass < 3; pass++) resolveCollisions(aw, ah);
    bodies.forEach(applyDom);
  };

  const stepPhysics = (now) => {
    rafId = null;
    const dt = Math.min(0.05, Math.max(0.008, (now - lastT) / 1000));
    lastT = now;
    const { aw, ah } = getArenaSize();
    const friction = Math.pow(0.06, dt); // tactile tabletop paper drag
    const dragRotDecay = Math.pow(0.08, dt); // gentle rotation damping while grabbed

    let moving = false;
    bodies.forEach((b) => {
      if (b.dragging) {
        b.rot += b.vrot * dt;
        b.vrot *= dragRotDecay;
        if (Math.abs(b.vrot) < 0.8) b.vrot = 0;
        moving = true;
        return;
      }
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.rot += b.vrot * dt;
      b.vx *= friction;
      b.vy *= friction;
      b.vrot *= friction;
      if (Math.hypot(b.vx, b.vy) < 4 && Math.abs(b.vrot) < 1) {
        b.vx = 0;
        b.vy = 0;
        b.vrot = 0;
      } else {
        moving = true;
      }
    });

    resolveCollisions(aw, ah);
    bodies.forEach(applyDom);

    if (moving) {
      rafId = requestAnimationFrame(stepPhysics);
    }
  };

  const kickLoop = () => {
    if (!rafId) {
      lastT = performance.now();
      rafId = requestAnimationFrame(stepPhysics);
    }
  };

  bodies.forEach((b) => {
    let activePointerId = null;
    let startClientX = 0;
    let startClientY = 0;
    let offsetX = 0;
    let offsetY = 0;
    let prevX = 0;
    let prevY = 0;
    let prevT = 0;
    let dragDist = 0;
    let suppressClick = false;

    b.el.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      const aRect = arenaEl.getBoundingClientRect();
      b.r = computeBodyRadius(b, aRect.width);
      b.dragging = true;
      activePointerId = e.pointerId;
      dragDist = 0;
      suppressClick = false;
      startClientX = e.clientX;
      startClientY = e.clientY;
      offsetX = e.clientX - aRect.left - b.x;
      offsetY = e.clientY - aRect.top - b.y;
      prevX = b.x;
      prevY = b.y;
      prevT = performance.now();
      b.vx = 0;
      b.vy = 0;
      b.vrot = 0;
      b.el.classList.add('is-dragging');
      b.el.style.zIndex = '20';
      try { b.el.setPointerCapture?.(e.pointerId); } catch {}
      kickLoop();
    });

    b.el.addEventListener('pointermove', (e) => {
      if (!b.dragging || e.pointerId !== activePointerId) return;
      const aRect = arenaEl.getBoundingClientRect();
      const aw = arenaEl.clientWidth || aRect.width;
      const ah = arenaEl.clientHeight || aRect.height;
      const nx = e.clientX - aRect.left - offsetX;
      const ny = e.clientY - aRect.top - offsetY;
      dragDist = Math.max(dragDist, Math.hypot(e.clientX - startClientX, e.clientY - startClientY));

      const now = performance.now();
      const minX = Math.min(aw * 0.5, b.r + WALL_PAD);
      const maxX = Math.max(minX, aw - b.r - WALL_PAD);
      const minY = Math.min(ah * 0.5, b.r + WALL_PAD);
      const maxY = Math.max(minY, ah - b.r - WALL_PAD);
      const clampedX = Math.max(minX, Math.min(maxX, nx));
      const clampedY = Math.max(minY, Math.min(maxY, ny));
      const moved = Math.hypot(clampedX - prevX, clampedY - prevY);

      if (moved >= 0.75) {
        const dt = Math.max(0.012, (now - prevT) / 1000);
        const instVx = (clampedX - prevX) / dt;
        const instVy = (clampedY - prevY) / dt;
        b.vx = b.vx * 0.35 + instVx * 0.65;
        b.vy = b.vy * 0.35 + instVy * 0.65;
        const targetVrot = Math.max(-95, Math.min(95, b.vx * 0.08));
        b.vrot = b.vrot * 0.78 + targetVrot * 0.22;
        prevX = clampedX;
        prevY = clampedY;
        prevT = now;
      } else {
        // Stationary jitter: gently damp velocity without refreshing prevT
        b.vx *= 0.25;
        b.vy *= 0.25;
        b.vrot *= 0.6;
      }

      b.x = clampedX;
      b.y = clampedY;

      resolveCollisions(aw, ah);
      bodies.forEach(applyDom);
      kickLoop();
    });

    const release = (e) => {
      if (!b.dragging) return;
      if (e && activePointerId !== null && e.pointerId !== activePointerId) return;
      const now = performance.now();
      const staleMs = now - prevT;
      b.dragging = false;
      activePointerId = null;
      b.el.classList.remove('is-dragging');
      b.el.style.zIndex = '';
      suppressClick = true;
      setTimeout(() => { suppressClick = false; }, 140);

      if (dragDist < 7) {
        b.vx = 0;
        b.vy = 0;
        b.vrot = 0;
        onWadClick?.(b.id);
      } else if (staleMs > STALE_FLICK_MS || Math.hypot(b.vx, b.vy) < 12) {
        // Stale flick velocity guard: holding a wad still before releasing drops it cleanly
        b.vx = 0;
        b.vy = 0;
        b.vrot = 0;
      } else {
        // Carry damped flick velocity clamped sensibly
        b.vx = Math.max(-920, Math.min(920, b.vx * 0.82));
        b.vy = Math.max(-920, Math.min(920, b.vy * 0.82));
        b.vrot = Math.max(-160, Math.min(160, b.vrot * 0.65));
        kickLoop();
      }
    };

    b.el.addEventListener('pointerup', release);
    b.el.addEventListener('pointercancel', release);
    b.el.addEventListener('lostpointercapture', release);
    // Programmatic click / assistive tech fallback (ignored briefly after pointerup/drag)
    b.el.addEventListener('click', () => {
      if (suppressClick) {
        suppressClick = false;
        return;
      }
      onWadClick?.(b.id);
    });
    // Keyboard activation opens wad cleanly
    b.el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onWadClick?.(b.id);
      }
    });
  });

  const getWadsState = () =>
    bodies.map((b) => ({
      id: b.id,
      x: +b.x.toFixed(1),
      y: +b.y.toFixed(1),
      vx: +b.vx.toFixed(2),
      vy: +b.vy.toFixed(2),
      r: +b.r.toFixed(1),
      rot: +b.rot.toFixed(1),
    }));

  // Expose read-only telemetry on arena DOM node for automated QA verification
  arenaEl.__getWadsState = getWadsState;

  let resizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(clampOnResize, 120);
  });

  placeHomes();

  return {
    relayout: placeHomes,
    reset: () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = null;
      placeHomes();
    },
    getPositions: () =>
      Object.fromEntries(bodies.map((b) => [b.id, { x: +b.x.toFixed(1), y: +b.y.toFixed(1) }])),
    getWadsState,
    isSettled: () => !rafId,
  };
}

/**
 * 3. Grabbable & Stackable Experiment Clippings with velocity tilt & Tidy Desk reset
 */
export function setupDraggableClippings(boardEl, itemsMeta, tidyBtn) {
  const cards = Array.from(boardEl.querySelectorAll('[data-clipping-id]'));
  if (!cards.length) return { relayout: () => {}, tidy: () => {} };

  let topZ = 10;
  const states = new Map();

  const layoutHome = (animate = false) => {
    const bw = boardEl.clientWidth;
    const mobile = bw < 440;
    if (!mobile) {
      cards.forEach((c) => {
        c.style.position = 'absolute';
        c.style.left = '0px';
        c.style.top = '0px';
      });
    }
    const bh = boardEl.clientHeight;
    cards.forEach((card, i) => {
      const meta = itemsMeta.find((m) => m.id === card.dataset.clippingId);
      const tilt = mobile ? (i % 2 === 0 ? -1.2 : 1.2) : (meta?.tilt ?? 0);
      if (mobile) {
        card.style.position = 'relative';
        card.style.left = '';
        card.style.top = '';
        card.style.transform = `rotate(${tilt}deg)`;
        states.set(card, { x: 0, y: 0, rot: tilt });
        return;
      }
      const cw = card.offsetWidth || 170;
      const ch = card.offsetHeight || 205;
      const maxX = Math.max(0, bw - cw - 8);
      const maxY = Math.max(0, bh - ch - 8);
      const x = Math.round(Math.min(maxX, Math.max(4, (meta?.homeX ?? 0.05) * bw)));
      const y = Math.round(Math.min(maxY, Math.max(4, (meta?.homeY ?? 0.05) * bh)));
      states.set(card, { x, y, rot: tilt });
      card.style.transition =
        animate && !isReducedMotion()
          ? 'transform 460ms cubic-bezier(.2, 1.18, .35, 1), box-shadow 200ms ease-out'
          : 'none';
      card.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${tilt}deg)`;
    });
  };

  cards.forEach((card) => {
    let dragging = false;
    let moved = false;
    let startX = 0;
    let startY = 0;
    let origX = 0;
    let origY = 0;
    let lastX = 0;
    let lastT = 0;
    let velX = 0;

    card.addEventListener('pointerdown', (e) => {
      if ((e.pointerType === 'mouse' && e.button !== 0) || boardEl.clientWidth < 440) return;
      if (e.target.closest('a')) return;
      dragging = true;
      moved = false;
      topZ += 1;
      card.style.zIndex = String(topZ);
      const st = states.get(card) || { x: 0, y: 0, rot: 0 };
      origX = st.x;
      origY = st.y;
      startX = e.clientX;
      startY = e.clientY;
      lastX = e.clientX;
      lastT = performance.now();
      velX = 0;
      card.classList.add('is-dragging');
      card.style.transition = 'none';
      try { card.setPointerCapture?.(e.pointerId); } catch {}
    });

    card.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (Math.hypot(dx, dy) > 4) moved = true;
      const now = performance.now();
      const dt = Math.max(8, now - lastT);
      velX = ((e.clientX - lastX) / dt) * 16;
      lastX = e.clientX;
      lastT = now;

      const bw = boardEl.clientWidth;
      const bh = boardEl.clientHeight;
      const maxX = Math.max(4, bw - card.offsetWidth - 4);
      const maxY = Math.max(4, bh - card.offsetHeight - 4);
      const nx = Math.max(4, Math.min(maxX, origX + dx));
      const ny = Math.max(4, Math.min(maxY, origY + dy));
      const tilt = Math.max(-10, Math.min(10, (states.get(card)?.rot ?? 0) + velX * 0.45));
      card.style.transform = `translate3d(${nx.toFixed(1)}px, ${ny.toFixed(1)}px, 0) rotate(${tilt.toFixed(2)}deg) scale(1.03)`;
      states.set(card, { x: nx, y: ny, rot: states.get(card)?.rot ?? 0 });
    });

    const release = () => {
      if (!dragging) return;
      dragging = false;
      card.classList.remove('is-dragging');
      const st = states.get(card) || { x: origX, y: origY, rot: 0 };
      const bw = boardEl.clientWidth;
      const bh = boardEl.clientHeight;
      const maxX = Math.max(4, bw - card.offsetWidth - 4);
      const maxY = Math.max(4, bh - card.offsetHeight - 4);
      const glideX = Math.max(4, Math.min(maxX, st.x + velX * 1.8));
      const glideY = Math.max(4, Math.min(maxY, st.y));
      states.set(card, { x: glideX, y: glideY, rot: st.rot });
      card.style.transition = isReducedMotion()
        ? 'none'
        : 'transform 340ms cubic-bezier(.22, 1, .36, 1), box-shadow 200ms ease-out';
      card.style.transform = `translate3d(${glideX.toFixed(1)}px, ${glideY.toFixed(1)}px, 0) rotate(${st.rot.toFixed(1)}deg)`;
      if (moved) card.dataset.justDragged = '1';
      setTimeout(() => delete card.dataset.justDragged, 120);
    };

    card.addEventListener('pointerup', release);
    card.addEventListener('pointercancel', release);
  });

  if (tidyBtn) {
    tidyBtn.addEventListener('click', () => {
      cards.forEach((c) => {
        c.style.zIndex = '';
      });
      layoutHome(true);
    });
  }

  let resizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => layoutHome(false), 120);
  });

  return {
    relayout: (animate = false) => layoutHome(animate),
    tidy: () => layoutHome(true),
  };
}

/**
 * 4. Physical Top-Edge Pull-Ribbon & Bonus Empty Cutting-Mat Shake Detector
 */
export function setupPullRibbon({ ribbonEl, onPullTrigger, isHubOpen }) {
  const THRESHOLD = 52;
  let dragging = false;
  let activeRibbonPointerId = null;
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
    activeRibbonPointerId = null;
    ribbonEl.classList.remove('is-pulling', 'is-primed');
    updateCord(0, true);
  };

  ribbonEl.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    dragging = true;
    activeRibbonPointerId = e.pointerId;
    triggered = false;
    suppressClick = false;
    startY = e.clientY;
    pull = 0;
    try { ribbonEl.setPointerCapture?.(e.pointerId); } catch {}
    ribbonEl.classList.add('is-pulling');
  });

  ribbonEl.addEventListener('pointermove', (e) => {
    if (!dragging || triggered || e.pointerId !== activeRibbonPointerId) return;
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
    if (e && activeRibbonPointerId !== null && e.pointerId !== activeRibbonPointerId) return;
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

  let matActive = false;
  let matPointerId = null;
  let lastMatX = 0;
  let lastMatY = 0;
  let lastDir = 0;
  let reversals = [];

  const cancelMat = (e) => {
    if (e && matPointerId !== null && e.pointerId !== matPointerId) return;
    matActive = false;
    matPointerId = null;
    lastDir = 0;
    reversals = [];
  };

  document.addEventListener('pointerdown', (e) => {
    if ((e.pointerType === 'mouse' && e.button !== 0) || isHubOpen?.()) return;
    const onBareMat =
      e.target === document.body ||
      e.target.classList.contains('desk-stage') ||
      e.target.classList.contains('act-mat-bg');
    if (!onBareMat) return;
    matActive = true;
    matPointerId = e.pointerId;
    lastMatX = e.clientX;
    lastMatY = e.clientY;
    lastDir = 0;
    reversals = [];
  });

  document.addEventListener('pointermove', (e) => {
    if (!matActive || e.pointerId !== matPointerId) return;
    const dx = e.clientX - lastMatX;
    const dy = e.clientY - lastMatY;
    if (Math.abs(dx) < 14) return;
    // Strict horizontal-dominance guard so vertical mobile scrolling never misfires Desk Hub
    if (Math.abs(dx) <= Math.abs(dy) * 1.5) {
      lastMatX = e.clientX;
      lastMatY = e.clientY;
      lastDir = 0;
      reversals = [];
      return;
    }
    const dir = Math.sign(dx);
    lastMatX = e.clientX;
    lastMatY = e.clientY;
    if (lastDir !== 0 && dir !== lastDir) {
      const now = performance.now();
      reversals.push(now);
      reversals = reversals.filter((t) => now - t < 500);
      if (reversals.length >= 3) {
        cancelMat();
        onPullTrigger?.('mat-shake');
        return;
      }
    }
    lastDir = dir;
  });

  document.addEventListener('pointerup', cancelMat);
  document.addEventListener('pointercancel', cancelMat);
  window.addEventListener('blur', () => {
    if (dragging) resetRibbonDrag();
    cancelMat();
  });
}
