// Tactile paper physics & gesture controllers for Paper Desk (Iteration 3).
// - Fixed-height metallic scratch-off foil coating (destination-out canvas erasing)
// - 4 movable, elastic-colliding crumpled origami paper wads (0 FPS when velocities settle)
// - Draggable & stackable experiment clippings with velocity tilt & Tidy Desk reset
// - Top-edge kraft pull-ribbon & empty-mat shake escape to Overhead Desk Hub

const isReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * 1. Metallic Silver Scratch-Off Foil (Zero Layout Shift)
 * Always rests over a fixed-height underlay container. Scratching >= 48% clears the foil.
 */
export function setupScratchOff(boxEl, { id, onReveal }) {
  const canvas = boxEl.querySelector('.scratch-foil-canvas');
  const revealBtn = boxEl.querySelector('[data-scratch-quick]');
  const statusEl = boxEl.querySelector('[data-scratch-pct]');
  if (!canvas) return { revealInstant: () => {} };

  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  let revealed = false;
  let scratching = false;
  let lastPt = null;
  let strokeCount = 0;

  const paintFoil = () => {
    const w = Math.max(240, Math.round(boxEl.clientWidth || 780));
    const h = Math.max(120, Math.round(boxEl.clientHeight || 158));
    canvas.width = w;
    canvas.height = h;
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
    ctx.lineWidth = 2;
    for (let x = -h; x < w + h; x += 14) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + h * 0.72, h);
      ctx.stroke();
    }

    // Metallic speckles
    for (let i = 0; i < 420; i++) {
      const px = (i * 173) % w;
      const py = (i * 97) % h;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.28)' : 'rgba(28,34,42,0.12)';
      ctx.fillRect(px, py, (i % 3) + 1, 2);
    }

    // Crisp hairline border + centered invitation copy
    ctx.strokeStyle = 'rgba(24, 26, 31, 0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, w - 2, h - 2);

    ctx.fillStyle = '#1E232B';
    ctx.font = '600 14px "IBM Plex Mono", Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SCRATCH TO REVEAL HOW IT WAS BUILT', w / 2, h / 2 - 8);
    ctx.font = '400 12px "IBM Plex Sans", system-ui, sans-serif';
    ctx.fillStyle = '#3B424E';
    ctx.fillText('Drag across foil or use Quick reveal', w / 2, h / 2 + 16);
  };

  paintFoil();

  const finishReveal = () => {
    if (revealed) return;
    revealed = true;
    boxEl.classList.add('is-revealed');
    if (statusEl) statusEl.textContent = '100%';
    if (revealBtn) revealBtn.hidden = true;
    onReveal?.(id);
  };

  const measureCleared = () => {
    const w = canvas.width;
    const h = canvas.height;
    const img = ctx.getImageData(0, 0, w, h).data;
    let cleared = 0;
    let sampled = 0;
    // Fast strided sample (every 10th pixel horizontally & 6th vertically)
    for (let y = 4; y < h - 4; y += 6) {
      for (let x = 4; x < w - 4; x += 10) {
        const a = img[(y * w + x) * 4 + 3];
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
      x: ((e.clientX - r.left) / Math.max(1, r.width)) * canvas.width,
      y: ((e.clientY - r.top) / Math.max(1, r.height)) * canvas.height,
    };
  };

  const scratchTo = (pt) => {
    ctx.globalCompositeOperation = 'destination-out';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 42;
    ctx.beginPath();
    if (lastPt) {
      ctx.moveTo(lastPt.x, lastPt.y);
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 24, 0, Math.PI * 2);
    ctx.fill();
    lastPt = pt;
    strokeCount += 1;
    if (strokeCount % 5 === 0) measureCleared();
  };

    canvas.addEventListener('pointerdown', (e) => {
    if (revealed || e.button !== 0) return;
    scratching = true;
    lastPt = null;
    try { canvas.setPointerCapture?.(e.pointerId); } catch {}
    scratchTo(getLocalPt(e));
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!scratching || revealed) return;
    scratchTo(getLocalPt(e));
  });

  const endScratch = () => {
    if (!scratching) return;
    scratching = false;
    lastPt = null;
    if (!revealed) measureCleared();
  };

  canvas.addEventListener('pointerup', endScratch);
  canvas.addEventListener('pointercancel', endScratch);

  if (revealBtn) {
    revealBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      finishReveal();
    });
  }

  let resizeTimer = null;
  window.addEventListener('resize', () => {
    if (revealed) return;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (!revealed && strokeCount === 0 && boxEl.clientWidth > 120) paintFoil();
    }, 150);
  });

  return {
    revealInstant: finishReveal,
    repaintIfPristine: () => {
      if (!revealed && strokeCount === 0 && boxEl.clientWidth > 120) paintFoil();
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
  if (!wadEls.length) return { reset: () => {}, getPositions: () => ({}) };

  const RADIUS = 52;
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

  const applyDom = (b) => {
    b.el.style.transform = `translate3d(${(b.x - b.r).toFixed(1)}px, ${(b.y - b.r).toFixed(1)}px, 0) rotate(${b.rot.toFixed(1)}deg)`;
  };

  const placeHomes = () => {
    const aw = Math.max(280, arenaEl.clientWidth || 480);
    const ah = Math.max(300, arenaEl.clientHeight || 486);
    bodies.forEach((b) => {
      const r = aw < 360 ? 44 : RADIUS;
      b.r = r;
      b.x = Math.max(r + 8, Math.min(aw - r - 8, b.homeX * aw));
      b.y = Math.max(r + 8, Math.min(ah - r - 8, b.homeY * ah));
      b.vx = 0;
      b.vy = 0;
      b.vrot = 0;
      applyDom(b);
    });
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
              a.vrot += (jImp * 0.14);
            }
            if (!b.dragging) {
              b.vx += jImp * nx;
              b.vy += jImp * ny;
              b.vrot -= (jImp * 0.14);
            }
          }
        }
      }
    }

    // Soft wall bounce keeping all wads strictly inside arena (0px overflow)
    bodies.forEach((b) => {
      if (b.x < b.r + 6) { b.x = b.r + 6; b.vx = Math.abs(b.vx) * 0.62; }
      if (b.x > aw - b.r - 6) { b.x = aw - b.r - 6; b.vx = -Math.abs(b.vx) * 0.62; }
      if (b.y < b.r + 6) { b.y = b.r + 6; b.vy = Math.abs(b.vy) * 0.62; }
      if (b.y > ah - b.r - 6) { b.y = ah - b.r - 6; b.vy = -Math.abs(b.vy) * 0.62; }
    });
  };

  const stepPhysics = (now) => {
    rafId = null;
    const dt = Math.min(0.05, Math.max(0.008, (now - lastT) / 1000));
    lastT = now;
    const aw = Math.max(280, arenaEl.clientWidth || 480);
    const ah = Math.max(300, arenaEl.clientHeight || 486);
    const friction = Math.pow(0.06, dt); // tactile tabletop paper drag

    let moving = false;
    bodies.forEach((b) => {
      if (b.dragging) {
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
      if (e.button !== 0) return;
      const aRect = arenaEl.getBoundingClientRect();
      b.dragging = true;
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
      b.el.classList.add('is-dragging');
      b.el.style.zIndex = '20';
      try { b.el.setPointerCapture?.(e.pointerId); } catch {}
      kickLoop();
    });

    b.el.addEventListener('pointermove', (e) => {
      if (!b.dragging) return;
      const aRect = arenaEl.getBoundingClientRect();
      const nx = e.clientX - aRect.left - offsetX;
      const ny = e.clientY - aRect.top - offsetY;
      dragDist = Math.max(dragDist, Math.hypot(e.clientX - startClientX, e.clientY - startClientY));

      const now = performance.now();
      const dt = Math.max(0.01, (now - prevT) / 1000);
      b.vx = (nx - prevX) / dt;
      b.vy = (ny - prevY) / dt;
      b.x = Math.max(b.r + 6, Math.min(aRect.width - b.r - 6, nx));
      b.y = Math.max(b.r + 6, Math.min(aRect.height - b.r - 6, ny));
      b.vrot = Math.max(-220, Math.min(220, b.vx * 0.25));
      prevX = b.x;
      prevY = b.y;
      prevT = now;

      resolveCollisions(aRect.width, aRect.height);
      bodies.forEach(applyDom);
      kickLoop();
    });

    const release = (e) => {
      if (!b.dragging) return;
      b.dragging = false;
      b.el.classList.remove('is-dragging');
      b.el.style.zIndex = '';
      suppressClick = true;
      setTimeout(() => { suppressClick = false; }, 140);
      if (dragDist < 7) {
        b.vx = 0;
        b.vy = 0;
        b.vrot = 0;
        onWadClick?.(b.id);
      } else {
        // Carry flick velocity clamped sensibly
        b.vx = Math.max(-920, Math.min(920, b.vx * 0.85));
        b.vy = Math.max(-920, Math.min(920, b.vy * 0.85));
        kickLoop();
      }
    };

    b.el.addEventListener('pointerup', release);
    b.el.addEventListener('pointercancel', release);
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

  let resizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(placeHomes, 140);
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
      if (e.button !== 0 || boardEl.clientWidth < 440) return;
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

  ribbonEl.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    dragging = true;
    triggered = false;
    suppressClick = false;
    startY = e.clientY;
    pull = 0;
    try { ribbonEl.setPointerCapture?.(e.pointerId); } catch {}
    ribbonEl.classList.add('is-pulling');
  });

  ribbonEl.addEventListener('pointermove', (e) => {
    if (!dragging || triggered) return;
    const raw = Math.max(0, e.clientY - startY);
    pull = raw <= THRESHOLD ? raw : THRESHOLD + (raw - THRESHOLD) * 0.35;
    if (raw > 8) suppressClick = true;
    updateCord(pull, false);
    if (raw >= THRESHOLD) {
      triggered = true;
      dragging = false;
      ribbonEl.classList.remove('is-pulling', 'is-primed');
      updateCord(0, true);
      onPullTrigger?.('ribbon-drag');
    }
  });

  const endDrag = () => {
    if (!dragging) return;
    dragging = false;
    ribbonEl.classList.remove('is-pulling', 'is-primed');
    updateCord(0, true);
  };

  ribbonEl.addEventListener('pointerup', endDrag);
  ribbonEl.addEventListener('pointercancel', endDrag);

  ribbonEl.addEventListener('click', (e) => {
    if (suppressClick && e.detail > 0) {
      suppressClick = false;
      return;
    }
    onPullTrigger?.('ribbon-click');
  });

  let matActive = false;
  let lastMatX = 0;
  let lastDir = 0;
  let reversals = [];

  document.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || isHubOpen?.()) return;
    const onBareMat =
      e.target === document.body ||
      e.target.classList.contains('desk-stage') ||
      e.target.classList.contains('act-mat-bg');
    if (!onBareMat) return;
    matActive = true;
    lastMatX = e.clientX;
    lastDir = 0;
    reversals = [];
  });

  document.addEventListener('pointermove', (e) => {
    if (!matActive) return;
    const dx = e.clientX - lastMatX;
    if (Math.abs(dx) < 14) return;
    const dir = Math.sign(dx);
    lastMatX = e.clientX;
    if (lastDir !== 0 && dir !== lastDir) {
      const now = performance.now();
      reversals.push(now);
      reversals = reversals.filter((t) => now - t < 500);
      if (reversals.length >= 3) {
        matActive = false;
        reversals = [];
        onPullTrigger?.('mat-shake');
      }
    }
    lastDir = dir;
  });

  const cancelMat = () => {
    matActive = false;
    reversals = [];
  };
  document.addEventListener('pointerup', cancelMat);
  document.addEventListener('pointercancel', cancelMat);
}
