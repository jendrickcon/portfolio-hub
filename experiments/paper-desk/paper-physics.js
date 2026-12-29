// Shared tactile paper physics & gesture controllers for Paper Desk.
// Uses explicit transforms/opacity, pointer capture, and clean reduced-motion paths.

const isReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * 1. Perforated Tear Strip
 * Click or drag horizontally across the dashed seam to rip open a jagged SVG slip
 * and reveal the tucked engineering notes underneath.
 */
export function setupTearStrip(stripEl, { id, onTear }) {
  const seamBtn = stripEl.querySelector('[data-tear-trigger]');
  const slip = stripEl.querySelector('[data-tear-slip]');
  const progressBar = stripEl.querySelector('[data-tear-progress]');
  const notes = stripEl.querySelector('[data-tear-notes]');

  if (!seamBtn || !notes) return;

  let dragging = false;
  let startX = 0;
  let torn = false;
  let movedEnough = false;

  const finishTear = (animate = true) => {
    if (torn) return;
    torn = true;
    stripEl.classList.add('is-torn');
    seamBtn.setAttribute('aria-expanded', 'true');
    seamBtn.hidden = true;
    notes.hidden = false;
    if (progressBar) progressBar.style.transform = 'scaleX(1)';

    if (slip && animate && !isReducedMotion()) {
      slip.style.opacity = '1';
      slip.style.transform = 'translate3d(0, 0, 0) rotate(0deg)';
      const anim = slip.animate(
        [
          { transform: 'translate3d(0, 0, 0) rotate(0deg)', opacity: 1 },
          { transform: 'translate3d(14px, 16px, 0) rotate(4deg)', opacity: 0.96, offset: 0.3 },
          { transform: 'translate3d(42px, 118px, 0) rotate(19deg)', opacity: 0 },
        ],
        { duration: 640, easing: 'cubic-bezier(.32, .05, .74, .22)', fill: 'forwards' }
      );
      anim.onfinish = () => {
        slip.hidden = true;
      };
    } else if (slip) {
      slip.hidden = true;
    }

    onTear?.(id);
  };

  seamBtn.addEventListener('pointerdown', (e) => {
    if (torn || e.button !== 0) return;
    dragging = true;
    movedEnough = false;
    startX = e.clientX;
    seamBtn.setPointerCapture?.(e.pointerId);
    stripEl.classList.add('is-tearing');
  });

  seamBtn.addEventListener('pointermove', (e) => {
    if (!dragging || torn) return;
    const dx = Math.abs(e.clientX - startX);
    if (dx > 6) movedEnough = true;
    const ratio = Math.min(1, dx / 92);
    if (progressBar) progressBar.style.transform = `scaleX(${ratio.toFixed(3)})`;
    if (slip && !isReducedMotion()) {
      slip.style.transform = `translate3d(${(ratio * 10).toFixed(1)}px, ${(ratio * 6).toFixed(1)}px, 0) rotate(${(ratio * 2.2).toFixed(2)}deg)`;
    }
    if (ratio >= 1) {
      dragging = false;
      stripEl.classList.remove('is-tearing');
      finishTear(true);
    }
  });

  const endDrag = () => {
    if (!dragging) return;
    dragging = false;
    stripEl.classList.remove('is-tearing');
    if (!torn && movedEnough) {
      finishTear(true);
    }
  };

  seamBtn.addEventListener('pointerup', endDrag);
  seamBtn.addEventListener('pointercancel', endDrag);
  seamBtn.addEventListener('click', (e) => {
    if (!torn && (e.detail === 0 || !movedEnough)) {
      finishTear(true);
    }
    movedEnough = false;
  });

  return {
    setTornInstant: () => finishTear(false),
    isTorn: () => torn,
  };
}

/**
 * 2. Elastic Tether (Developer Passport)
 * Grab and pull the passport to peek at the taped sticky note behind it.
 * Springs back smoothly around the brass paperclip pivot on release.
 */
export function setupElasticTether(el, { onPeekChange } = {}) {
  let dragging = false;
  let startX = 0;
  let startY = 0;
  let curX = 0;
  let curY = 0;
  let peeking = false;

  const applyTransform = (x, y, rot, draggingNow) => {
    el.style.transition = draggingNow
      ? 'none'
      : 'transform 420ms cubic-bezier(.22, 1.28, .36, 1)';
    el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${rot.toFixed(2)}deg)`;
  };

  el.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || e.target.closest('button, a')) return;
    dragging = true;
    startX = e.clientX - curX;
    startY = e.clientY - curY;
    el.classList.add('is-dragging');
    el.setPointerCapture?.(e.pointerId);
  });

  el.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const rawX = e.clientX - startX;
    const rawY = e.clientY - startY;
    // Elastic rubber resistance clamp
    curX = Math.tanh(rawX / 150) * 124;
    curY = Math.tanh(rawY / 130) * 74;
    const rot = (curX / 124) * 10 - 1.5;
    applyTransform(curX, curY, rot, true);
    const nowPeeking = Math.hypot(curX, curY) > 36;
    if (nowPeeking !== peeking) {
      peeking = nowPeeking;
      onPeekChange?.(peeking);
    }
  });

  const release = () => {
    if (!dragging) return;
    dragging = false;
    el.classList.remove('is-dragging');
    curX = 0;
    curY = 0;
    applyTransform(0, 0, -1.5, false);
    if (peeking) {
      peeking = false;
      onPeekChange?.(false);
    }
  };

  el.addEventListener('pointerup', release);
  el.addEventListener('pointercancel', release);

  return {
    togglePeek: (open) => {
      if (open) {
        el.style.transition = 'transform 380ms cubic-bezier(.22, 1.2, .36, 1)';
        el.style.transform = 'translate3d(-12px, 12px, 0) rotate(-3deg) scale(0.66)';
        peeking = true;
      } else {
        applyTransform(0, 0, -1.5, false);
        peeking = false;
      }
      onPeekChange?.(peeking);
    },
    getOffset: () => ({ x: curX, y: curY }),
  };
}

/**
 * 3. Crumpled Paper Unfold / Parabolic Toss toward Wire Trash Basket
 */
export function setupScrapToss({
  sheetEl,
  basketEl,
  onTossComplete,
}) {
  let tossing = false;
  let dragging = false;
  let startX = 0;
  let startY = 0;
  let dx = 0;
  let dy = 0;

  const launchToss = () => {
    if (tossing || !sheetEl || !basketEl) return;
    tossing = true;

    if (isReducedMotion()) {
      sheetEl.style.transition = 'opacity 140ms ease-out';
      sheetEl.style.opacity = '0';
      setTimeout(() => {
        sheetEl.style.transform = '';
        sheetEl.style.opacity = '';
        tossing = false;
        onTossComplete?.();
      }, 150);
      return;
    }

    const sRect = sheetEl.getBoundingClientRect();
    const bRect = basketEl.getBoundingClientRect();
    const targetX = bRect.left + bRect.width * 0.5 - (sRect.left + sRect.width * 0.5);
    const targetY = bRect.top + bRect.height * 0.32 - (sRect.top + sRect.height * 0.5);
    const midX = targetX * 0.5 + dx * 0.3;
    const midY = Math.min(dy, targetY) - 108;

    sheetEl.classList.add('is-crumpling');
    const anim = sheetEl.animate(
      [
        {
          transform: `translate3d(${dx}px, ${dy}px, 0) scale(1) rotate(0deg)`,
          borderRadius: '4px',
          opacity: 1,
        },
        {
          transform: `translate3d(${(dx + targetX * 0.14).toFixed(1)}px, ${(dy - 24).toFixed(1)}px, 0) scale(0.46) rotate(-28deg)`,
          borderRadius: '38% 58% 42% 52%',
          opacity: 1,
          offset: 0.24,
        },
        {
          transform: `translate3d(${midX.toFixed(1)}px, ${midY.toFixed(1)}px, 0) scale(0.32) rotate(135deg)`,
          borderRadius: '46% 36% 58% 40%',
          opacity: 1,
          offset: 0.58,
        },
        {
          transform: `translate3d(${targetX.toFixed(1)}px, ${(targetY + 12).toFixed(1)}px, 0) scale(0.24) rotate(260deg)`,
          borderRadius: '48% 52% 44% 56%',
          opacity: 0.9,
          offset: 0.88,
        },
        {
          transform: `translate3d(${targetX.toFixed(1)}px, ${(targetY + 32).toFixed(1)}px, 0) scale(0.20) rotate(280deg)`,
          borderRadius: '50%',
          opacity: 0,
        },
      ],
      { duration: 760, easing: 'cubic-bezier(.22, .61, .36, 1)', fill: 'forwards' }
    );

    anim.onfinish = () => {
      anim.cancel();
      dx = 0;
      dy = 0;
      sheetEl.style.transform = '';
      sheetEl.classList.remove('is-crumpling');
      basketEl.classList.remove('is-bounce');
      void basketEl.offsetWidth;
      basketEl.classList.add('is-bounce');
      tossing = false;
      onTossComplete?.();
    };
  };

  sheetEl.addEventListener('pointerdown', (e) => {
    if (tossing || e.button !== 0 || !sheetEl.classList.contains('is-unfolded')) return;
    if (e.target.closest('button, a')) return;
    dragging = true;
    startX = e.clientX;
    startY = e.clientY;
    dx = 0;
    dy = 0;
    sheetEl.classList.add('is-dragging');
    sheetEl.setPointerCapture?.(e.pointerId);
  });

  sheetEl.addEventListener('pointermove', (e) => {
    if (!dragging || tossing) return;
    dx = e.clientX - startX;
    dy = e.clientY - startY;
    const rot = Math.max(-14, Math.min(14, dx * 0.08));
    sheetEl.style.transition = 'none';
    sheetEl.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) rotate(${rot.toFixed(1)}deg)`;
    const bRect = basketEl.getBoundingClientRect();
    const nearBasket =
      e.clientX > bRect.left - 36 &&
      e.clientX < bRect.right + 36 &&
      e.clientY > bRect.top - 42 &&
      e.clientY < bRect.bottom + 36;
    basketEl.classList.toggle('is-drop-ready', nearBasket);
  });

  const endDrag = (e) => {
    if (!dragging) return;
    dragging = false;
    sheetEl.classList.remove('is-dragging');
    const bRect = basketEl.getBoundingClientRect();
    const droppedIn =
      e.clientX > bRect.left - 36 &&
      e.clientX < bRect.right + 36 &&
      e.clientY > bRect.top - 42 &&
      e.clientY < bRect.bottom + 36;
    const flungRight = dx > 110;
    basketEl.classList.remove('is-drop-ready');

    if (droppedIn || flungRight) {
      launchToss();
    } else {
      dx = 0;
      dy = 0;
      sheetEl.style.transition = 'transform 320ms cubic-bezier(.22, 1.2, .36, 1)';
      sheetEl.style.transform = '';
    }
  };

  sheetEl.addEventListener('pointerup', endDrag);
  sheetEl.addEventListener('pointercancel', endDrag);

  return { launchToss };
}

/**
 * 4. Grabbable & Stackable Clippings with velocity tilt and Tidy Desk spring reset
 * Strictly clamped inside container bounds to guarantee 0px page overflow.
 */
export function setupDraggableClippings(boardEl, itemsMeta, tidyBtn) {
  const cards = Array.from(boardEl.querySelectorAll('[data-clipping-id]'));
  if (!cards.length) return { tidy: () => {} };

  let topZ = 10;
  const states = new Map();

  const layoutHome = (animate = false) => {
    const bw = boardEl.clientWidth;
    const mobile = bw < 440;
    if (!mobile) {
      // Switch all cards out of flow before measuring board height so cards never inflate bh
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
      card.setPointerCapture?.(e.pointerId);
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
      // Brief inertial glide clamped strictly inside board bounds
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
      setTimeout(() => {
        delete card.dataset.justDragged;
      }, 120);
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
 * 5. Physical Top-Edge Pull-Ribbon & Bonus Empty Cutting-Mat Shake Detector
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
    ribbonEl.setPointerCapture?.(e.pointerId);
    ribbonEl.classList.add('is-pulling');
  });

  ribbonEl.addEventListener('pointermove', (e) => {
    if (!dragging || triggered) return;
    const raw = Math.max(0, e.clientY - startY);
    // Slight elastic resistance above threshold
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

  // Bonus cutting-mat horizontal shake gesture (fine pointer on bare dark mat)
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
