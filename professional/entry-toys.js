/* Shared spring physics, elastic drag tether, circular dizzy detection,
   non-repeating poke reactions, and 5-click combos for Entry Gate desk toys. */

const MAX_DRAG_PX = 52;
const CLICK_MAX_TRAVEL_PX = 7;
const DIZZY_THRESHOLD_RAD = Math.PI * 2.1;
const DIZZY_DURATION_SEC = 2.0;
const SHAKE_DURATION_SEC = 0.45;
const COMBO_WINDOW_MS = 2600;
const COMBO_TARGET = 5;
const BUBBLE_MS = 1600;

const FLOPPY_LABELS = ['SANDBOX.SYS', 'FALLING.SND', 'DO NOT BEND', '1.44 MB'];

const KURO_POKES = [
  { id: 'squish-pop', text: 'Boop!', sx: -0.2, sy: 0.24, vy: 90, rot: 4 },
  { id: 'giggle-wiggle', text: 'Hehe, tickles!', sx: 0.1, sy: -0.1, vy: -40, rot: 14 },
  { id: 'hop-twirl', text: 'Wheee!', sx: -0.12, sy: 0.18, vy: -220, rot: 18 },
  { id: 'shy-lean', text: 'Try spinning me!', sx: -0.08, sy: 0.08, vy: 40, rot: -15 },
  { id: 'camera-boop', text: 'Hi there!', sx: 0.18, sy: 0.18, vy: -120, rot: -6 },
];

const TOY_POKES = {
  folio: [
    { id: 'stamp', text: 'Stamped & verified!', sx: 0.08, sy: -0.12, vy: 70, rot: -5 },
    { id: 'shuffle', text: 'Freshly drafted.', sx: -0.08, sy: 0.1, vy: -130, rot: 8 },
    { id: 'tabs', text: 'Margin aligned!', sx: 0.06, sy: 0.08, vy: -90, rot: -4 },
    { id: 'wiggle', text: 'Zero typos!', sx: -0.06, sy: 0.06, vy: -40, rot: 11 },
  ],
  dial: [
    { id: 'suites', text: '30/30 suites!', sx: 0.08, sy: -0.1, vy: 65, rot: 10 },
    { id: 'console', text: '0 console errors!', sx: -0.06, sy: 0.09, vy: -60, rot: -8 },
    { id: 'overflow', text: '0px overflow!', sx: 0.05, sy: 0.08, vy: 50, rot: 12 },
    { id: 'cal', text: 'Calibrated', sx: -0.08, sy: -0.08, vy: -50, rot: -6 },
  ],
  macropad: [
    { id: 'clack', text: 'Click-clack!', sx: 0.09, sy: -0.12, vy: 80, rot: -4 },
    { id: 'ui', text: 'UI locked!', sx: -0.06, sy: -0.1, vy: 70, rot: 5 },
    { id: 'qa', text: 'QA green!', sx: 0.08, sy: -0.1, vy: 65, rot: -5 },
    { id: 'tactile', text: 'Tactile!', sx: 0.06, sy: -0.14, vy: 85, rot: 4 },
  ],
  crt: [
    { id: 'wink', text: 'Beep boop!', sx: 0.1, sy: -0.12, vy: -90, rot: 6 },
    { id: 'hz', text: '60 Hz crisp!', sx: -0.08, sy: 0.14, vy: -150, rot: -7 },
    { id: 'glitch', text: 'Signal locked!', sx: 0.12, sy: -0.08, vy: 55, rot: 9 },
    { id: 'ch', text: 'CH-03', sx: -0.06, sy: 0.1, vy: -100, rot: -5 },
  ],
  kuro: KURO_POKES,
  floppy: [
    { id: 'clack', text: '*Clack!*', sx: 0.1, sy: -0.1, vy: -80, rot: -8 },
    { id: 'rw', text: 'Read/Write OK', sx: -0.08, sy: 0.1, vy: 60, rot: 7 },
    { id: 'fun', text: '1.44 MB pure fun', sx: 0.06, sy: 0.1, vy: -120, rot: -6 },
    { id: 'notch', text: 'Slot ready.', sx: -0.06, sy: -0.08, vy: 50, rot: 9 },
  ],
};

function pickNonRepeating(pool, lastId) {
  const candidates = pool.filter(item => item.id !== lastId);
  return candidates[Math.floor(Math.random() * candidates.length)] || pool[0];
}

function stepScalar(s, target, stiff, damp, dt) {
  const force = (target - s.v) * stiff;
  s.vel = (s.vel + force * dt) * Math.exp(-damp * dt);
  s.v += s.vel * dt;
}

export function mountEntryToys(gateEl, { onFocusZone } = {}) {
  if (!gateEl) return { dispose() {} };
  const buttons = [...gateEl.querySelectorAll('.entry-toy')];
  if (!buttons.length) return { dispose() {} };

  const liveEl = document.getElementById('entry-toy-live');
  const motionMq = window.matchMedia('(prefers-reduced-motion: reduce)');
  const listeners = new AbortController();
  const sig = { signal: listeners.signal };

  let raf = 0;
  let lastFrameMs = 0;
  let disposed = false;
  let floppyIdx = 0;

  const toys = buttons.map(btn => {
    const id = btn.dataset.toy || 'folio';
    const bubble = btn.querySelector('.entry-toy-bubble');
    const eyes = btn.querySelector('.toy-eyes');
    const needle = btn.querySelector('.toy-dial-needle');
    const floppyText = btn.querySelector('.toy-floppy-label');
    const keys = [...btn.querySelectorAll('.toy-key')];
    return {
      btn,
      id,
      zone: btn.dataset.entryZone || null,
      bubble,
      eyes,
      needle,
      floppyText,
      keys,
      x: { v: 0, vel: 0 },
      y: { v: 0, vel: 0 },
      rot: { v: 0, vel: 0 },
      sx: { v: 1, vel: 0 },
      sy: { v: 1, vel: 0 },
      dialAngle: -38,
      dialTarget: -38,
      dialSpinVel: 0,
      dragging: false,
      pointerId: null,
      downX: 0,
      downY: 0,
      travel: 0,
      lastPx: 0,
      lastPy: 0,
      lastAngle: null,
      rubAccum: 0,
      dizzyTimer: 0,
      shakeTimer: 0,
      stateTimer: 0,
      bubbleTimer: 0,
      comboCount: 0,
      lastClickMs: 0,
      lastPokeId: null,
      kuroFinish: 'plush',
    };
  });

  if (toys.some(t => t.id === 'kuro')) {
    const k = toys.find(t => t.id === 'kuro');
    k.btn.dataset.kuroFinish = 'plush';
  }

  function showBubble(toy, text) {
    if (toy.bubble) {
      toy.bubble.textContent = text;
      toy.bubble.classList.add('is-visible');
      if (toy.bubbleTimer) window.clearTimeout(toy.bubbleTimer);
      toy.bubbleTimer = window.setTimeout(() => {
        if (toy.bubble) toy.bubble.classList.remove('is-visible');
        toy.bubbleTimer = 0;
      }, BUBBLE_MS);
    }
    if (liveEl) {
      liveEl.textContent = `${toy.id}: ${text}`;
    }
  }

  function setToyState(toy, state, durationSec = 0) {
    if (state) toy.btn.dataset.toyState = state;
    else delete toy.btn.dataset.toyState;
    toy.stateTimer = durationSec;
  }

  function triggerDizzy(toy) {
    if (toy.dizzyTimer > 0) return;
    toy.dizzyTimer = DIZZY_DURATION_SEC;
    toy.shakeTimer = 0;
    toy.rubAccum = 0;
    toy.lastAngle = null;
    setToyState(toy, 'dizzy', DIZZY_DURATION_SEC);
    if (toy.id === 'crt') showBubble(toy, 'Whoa—degaussing!');
    else if (toy.id === 'kuro') showBubble(toy, 'Whoa, dizzy...');
    else if (toy.id === 'dial') {
      toy.dialSpinVel = 980;
      showBubble(toy, '360° QA!');
    } else if (toy.id === 'folio') showBubble(toy, 'Whoa—my résumé!');
    else if (toy.id === 'floppy') showBubble(toy, 'Write protected!');
    else showBubble(toy, 'Spinning fast...');
    if (!motionMq.matches) {
      toy.rot.vel += 280;
      toy.sx.vel += 0.8;
      toy.sy.vel -= 0.8;
    }
    schedule();
  }

  function triggerCombo(toy) {
    toy.comboCount = 0;
    if (toy.id === 'kuro') {
      toy.kuroFinish = toy.kuroFinish === 'plush' ? 'studio' : 'plush';
      toy.btn.dataset.kuroFinish = toy.kuroFinish;
      setToyState(toy, 'poof', 0.85);
      showBubble(toy, toy.kuroFinish === 'studio' ? '*POOF!* Studio mode!' : '*POOF!* Plush cream!');
      if (!motionMq.matches) {
        toy.rot.vel += 720;
        toy.y.vel -= 260;
        toy.sx.vel += 2.2;
        toy.sy.vel -= 1.8;
      }
    } else if (toy.id === 'crt') {
      setToyState(toy, 'degauss', 0.9);
      showBubble(toy, '*DEGAUSS!*');
      if (!motionMq.matches) {
        toy.rot.vel -= 220;
        toy.sx.vel += 1.6;
        toy.sy.vel -= 1.4;
      }
    } else if (toy.id === 'macropad') {
      setToyState(toy, 'ripple', 0.9);
      showBubble(toy, 'Combo ×5!');
      if (!motionMq.matches) toy.y.vel -= 140;
    } else if (toy.id === 'folio') {
      setToyState(toy, 'flutter', 0.95);
      showBubble(toy, 'Whoa—my résumé!');
      if (!motionMq.matches) {
        toy.rot.vel += 340;
        toy.y.vel -= 180;
      }
    } else if (toy.id === 'dial') {
      toy.dialSpinVel = 1120;
      setToyState(toy, 'dizzy', 1.4);
      showBubble(toy, '360° QA!');
    } else if (toy.id === 'floppy') {
      setToyState(toy, 'clack', 0.85);
      showBubble(toy, 'Disk full!');
      if (!motionMq.matches) {
        toy.rot.vel -= 260;
        toy.y.vel -= 140;
      }
    }
    schedule();
  }

  function triggerPoke(toy, hitOffsetX = 0) {
    const now = performance.now();
    if (now - toy.lastClickMs <= COMBO_WINDOW_MS) {
      toy.comboCount += 1;
    } else {
      toy.comboCount = 1;
    }
    toy.lastClickMs = now;

    if (toy.comboCount >= COMBO_TARGET) {
      triggerCombo(toy);
      return;
    }

    const pool = TOY_POKES[toy.id] || TOY_POKES.folio;
    const pick = pickNonRepeating(pool, toy.lastPokeId);
    toy.lastPokeId = pick.id;
    const sign = hitOffsetX >= 0 ? 1 : -1;

    setToyState(toy, pick.id, 0.72);
    showBubble(toy, pick.text);

    if (toy.id === 'floppy' && toy.floppyText) {
      floppyIdx = (floppyIdx + 1) % FLOPPY_LABELS.length;
      toy.floppyText.textContent = FLOPPY_LABELS[floppyIdx];
    } else if (toy.id === 'dial') {
      toy.dialTarget = (toy.dialTarget + 95 * sign);
      toy.dialSpinVel += 220 * sign;
    } else if (toy.id === 'macropad' && toy.keys.length) {
      const kIdx = (toy.comboCount - 1) % toy.keys.length;
      toy.keys.forEach((k, i) => k.classList.toggle('is-active-key', i === kIdx));
      window.setTimeout(() => {
        toy.keys.forEach(k => k.classList.remove('is-active-key'));
      }, 360);
    }

    if (!motionMq.matches) {
      toy.sx.vel += pick.sx * 14;
      toy.sy.vel += pick.sy * 14;
      toy.y.vel += pick.vy;
      toy.rot.vel += pick.rot * 16 * sign;
      schedule();
    }
  }

  function applyTransform(toy) {
    const inner = toy.btn.querySelector('.entry-toy-body') || toy.btn;
    const tx = toy.x.v.toFixed(2);
    const ty = toy.y.v.toFixed(2);
    const rot = toy.rot.v.toFixed(2);
    const sx = Math.max(0.76, Math.min(1.26, toy.sx.v)).toFixed(3);
    const sy = Math.max(0.76, Math.min(1.26, toy.sy.v)).toFixed(3);
    inner.style.transform = `translate3d(${tx}px, ${ty}px, 0) rotate(${rot}deg) scale(${sx}, ${sy})`;
    if (toy.needle) {
      toy.needle.setAttribute('transform', `rotate(${toy.dialAngle.toFixed(1)} 56 56)`);
    }
  }

  function step(now) {
    raf = 0;
    if (disposed || gateEl.hidden || document.hidden) return;
    if (motionMq.matches) {
      lastFrameMs = 0;
      return;
    }
    const dt = lastFrameMs ? Math.min(0.05, Math.max(0.004, (now - lastFrameMs) / 1000)) : 0.016;
    lastFrameMs = now;

    let busy = false;
    for (const toy of toys) {
      if (toy.stateTimer > 0) {
        toy.stateTimer = Math.max(0, toy.stateTimer - dt);
        if (toy.stateTimer === 0 && toy.dizzyTimer === 0 && toy.shakeTimer === 0) {
          delete toy.btn.dataset.toyState;
        }
        busy = true;
      }

      if (toy.dizzyTimer > 0) {
        toy.dizzyTimer = Math.max(0, toy.dizzyTimer - dt);
        toy.rot.v = Math.sin(now * 0.016) * 11;
        busy = true;
        if (toy.dizzyTimer === 0) {
          toy.shakeTimer = SHAKE_DURATION_SEC;
          setToyState(toy, 'shake', SHAKE_DURATION_SEC);
          if (toy.id === 'crt') showBubble(toy, 'Freshly degaussed!');
          else if (toy.id === 'kuro') showBubble(toy, 'All better!');
        }
      } else if (toy.shakeTimer > 0) {
        toy.shakeTimer = Math.max(0, toy.shakeTimer - dt);
        toy.rot.v = Math.sin(now * 0.048) * 13 * (toy.shakeTimer / SHAKE_DURATION_SEC);
        busy = true;
        if (toy.shakeTimer === 0) {
          delete toy.btn.dataset.toyState;
          toy.rot.v = 0;
        }
      }

      if (toy.rubAccum > 0 && !toy.dragging) {
        toy.rubAccum = Math.max(0, toy.rubAccum * Math.exp(-1.6 * dt));
      }

      if (!toy.dragging) {
        stepScalar(toy.x, 0, 175, 9.5, dt);
        stepScalar(toy.y, 0, 175, 9.5, dt);
        if (toy.dizzyTimer === 0 && toy.shakeTimer === 0) {
          stepScalar(toy.rot, 0, 140, 8.2, dt);
        }
      }
      stepScalar(toy.sx, 1, 220, 11.0, dt);
      stepScalar(toy.sy, 1, 220, 11.0, dt);

      if (toy.needle) {
        if (Math.abs(toy.dialSpinVel) > 2) {
          toy.dialAngle += toy.dialSpinVel * dt;
          toy.dialSpinVel *= Math.exp(-2.8 * dt);
          toy.dialTarget = toy.dialAngle;
          busy = true;
        } else {
          let diff = ((toy.dialTarget - toy.dialAngle + 540) % 360) - 180;
          if (Math.abs(diff) > 0.25) {
            toy.dialAngle += diff * (1 - Math.exp(-11 * dt));
            busy = true;
          }
        }
      }

      const settled =
        !toy.dragging &&
        toy.dizzyTimer === 0 &&
        toy.shakeTimer === 0 &&
        Math.abs(toy.x.v) < 0.08 && Math.abs(toy.x.vel) < 0.6 &&
        Math.abs(toy.y.v) < 0.08 && Math.abs(toy.y.vel) < 0.6 &&
        Math.abs(toy.rot.v) < 0.08 && Math.abs(toy.rot.vel) < 0.6 &&
        Math.abs(toy.sx.v - 1) < 0.002 && Math.abs(toy.sx.vel) < 0.02 &&
        Math.abs(toy.sy.v - 1) < 0.002 && Math.abs(toy.sy.vel) < 0.02;

      if (settled) {
        toy.x.v = 0; toy.x.vel = 0;
        toy.y.v = 0; toy.y.vel = 0;
        toy.rot.v = 0; toy.rot.vel = 0;
        toy.sx.v = 1; toy.sx.vel = 0;
        toy.sy.v = 1; toy.sy.vel = 0;
      } else {
        busy = true;
      }
      applyTransform(toy);
    }

    if (busy) {
      raf = window.requestAnimationFrame(step);
    } else {
      lastFrameMs = 0;
    }
  }

  function schedule() {
    if (!raf && !disposed && !gateEl.hidden && !document.hidden && !motionMq.matches) {
      raf = window.requestAnimationFrame(step);
    }
  }

  function trackOrbit(toy, clientX, clientY, gain = 1) {
    if (motionMq.matches || toy.dizzyTimer > 0) return;
    const r = toy.btn.getBoundingClientRect();
    const cx = r.left + r.width * 0.5;
    const cy = r.top + r.height * 0.5;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist < 10) return;
    const ang = Math.atan2(dy, dx);
    if (toy.lastAngle !== null) {
      let delta = ang - toy.lastAngle;
      while (delta > Math.PI) delta -= Math.PI * 2;
      while (delta < -Math.PI) delta += Math.PI * 2;
      toy.rubAccum += Math.abs(delta) * gain;
      if (toy.rubAccum >= DIZZY_THRESHOLD_RAD) {
        triggerDizzy(toy);
      }
    }
    toy.lastAngle = ang;
  }

  // Global eye/needle tracking across Entry Gate
  function onGatePointerMove(event) {
    if (event.pointerType === 'touch' || gateEl.hidden) return;
    const px = event.clientX;
    const py = event.clientY;
    for (const toy of toys) {
      if (toy.dragging) continue;
      const r = toy.btn.getBoundingClientRect();
      if (r.width === 0) continue;
      const cx = r.left + r.width * 0.5;
      const cy = r.top + r.height * 0.5;
      const dx = px - cx;
      const dy = py - cy;
      const dist = Math.hypot(dx, dy);

      if (toy.eyes && !motionMq.matches) {
        const mag = Math.min(4.2, dist * 0.025);
        const ang = Math.atan2(dy, dx);
        const ex = (Math.cos(ang) * mag).toFixed(2);
        const ey = (Math.sin(ang) * mag * 0.72).toFixed(2);
        toy.eyes.setAttribute('transform', `translate(${ex} ${ey})`);
      }

      if (toy.needle && Math.abs(toy.dialSpinVel) <= 2) {
        const deg = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
        toy.dialTarget = deg;
        schedule();
      }

      if (toy.id === 'macropad' && toy.keys.length && dist < r.width * 0.95) {
        let best = null;
        let bestD = Infinity;
        for (const k of toy.keys) {
          const kr = k.getBoundingClientRect();
          const kd = Math.hypot(px - (kr.left + kr.width * 0.5), py - (kr.top + kr.height * 0.5));
          if (kd < bestD) { bestD = kd; best = k; }
        }
        toy.keys.forEach(k => k.classList.toggle('is-hover-key', k === best));
      } else if (toy.id === 'macropad' && toy.keys.length) {
        toy.keys.forEach(k => k.classList.remove('is-hover-key'));
      }

      // Fast hover orbit spin detector (within 1.35x toy radius)
      if (dist < r.width * 0.95) {
        trackOrbit(toy, px, py, 0.72);
      } else {
        toy.lastAngle = null;
      }
    }
  }

  for (const toy of toys) {
    toy.btn.addEventListener('pointerdown', event => {
      if (event.button !== 0 && event.pointerType !== 'touch') return;
      toy.dragging = true;
      toy.pointerId = event.pointerId;
      toy.downX = event.clientX;
      toy.downY = event.clientY;
      toy.lastPx = event.clientX;
      toy.lastPy = event.clientY;
      toy.travel = 0;
      toy.lastAngle = null;
      toy.btn.classList.add('is-dragging');
      try { toy.btn.setPointerCapture(event.pointerId); } catch {}
      if (onFocusZone && toy.zone) onFocusZone(toy.zone);
      schedule();
    }, sig);

    toy.btn.addEventListener('pointermove', event => {
      if (!toy.dragging || event.pointerId !== toy.pointerId) return;
      const rawX = event.clientX - toy.downX;
      const rawY = event.clientY - toy.downY;
      const stepDx = event.clientX - toy.lastPx;
      const stepDy = event.clientY - toy.lastPy;
      toy.travel += Math.hypot(stepDx, stepDy);
      toy.lastPx = event.clientX;
      toy.lastPy = event.clientY;

      if (!motionMq.matches) {
        const dist = Math.hypot(rawX, rawY);
        const pull = dist > 0 ? MAX_DRAG_PX * Math.tanh(dist / MAX_DRAG_PX) : 0;
        const ux = dist > 0 ? rawX / dist : 0;
        const uy = dist > 0 ? rawY / dist : 0;
        toy.x.v = ux * pull;
        toy.y.v = uy * pull;
        toy.x.vel = stepDx * 14;
        toy.y.vel = stepDy * 14;
        toy.rot.v = Math.max(-18, Math.min(18, toy.x.v * 0.28 + stepDx * 0.35));
        toy.sx.v = 1 + Math.min(0.14, Math.abs(stepDx) * 0.008);
        toy.sy.v = 1 - Math.min(0.12, Math.abs(stepDx) * 0.006);
        trackOrbit(toy, event.clientX, event.clientY, 1.0);
        applyTransform(toy);
      }
    }, sig);

    const endDrag = event => {
      if (!toy.dragging || (event.pointerId !== undefined && event.pointerId !== toy.pointerId)) return;
      toy.dragging = false;
      toy.btn.classList.remove('is-dragging');
      try { toy.btn.releasePointerCapture(toy.pointerId); } catch {}
      toy.pointerId = null;
      const r = toy.btn.getBoundingClientRect();
      const hitOffsetX = r.width > 0 ? (event.clientX - (r.left + r.width * 0.5)) / (r.width * 0.5) : 0;
      if (toy.travel < CLICK_MAX_TRAVEL_PX) {
        triggerPoke(toy, hitOffsetX);
      } else if (!motionMq.matches) {
        // Playful fling bounce feedback
        toy.rot.vel += toy.x.v * 2.2;
        if (toy.id === 'kuro') showBubble(toy, 'Catch me!');
        else if (toy.id === 'crt') showBubble(toy, 'Whoa there!');
        schedule();
      }
    };

    toy.btn.addEventListener('pointerup', endDrag, sig);
    toy.btn.addEventListener('pointercancel', endDrag, sig);

    toy.btn.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        triggerPoke(toy, 0);
      }
    }, sig);
  }

  gateEl.addEventListener('pointermove', onGatePointerMove, { ...sig, passive: true });
  motionMq.addEventListener('change', () => {
    if (motionMq.matches) {
      if (raf) { window.cancelAnimationFrame(raf); raf = 0; }
      toys.forEach(t => {
        t.x.v = t.y.v = t.rot.v = 0;
        t.sx.v = t.sy.v = 1;
        applyTransform(t);
      });
    }
  }, sig);

  function dispose() {
    if (disposed) return;
    disposed = true;
    listeners.abort();
    if (raf) { window.cancelAnimationFrame(raf); raf = 0; }
    for (const toy of toys) {
      if (toy.bubbleTimer) window.clearTimeout(toy.bubbleTimer);
      const inner = toy.btn.querySelector('.entry-toy-body');
      if (inner) inner.style.transform = '';
      delete toy.btn.dataset.toyState;
    }
  }

  return { dispose };
}
