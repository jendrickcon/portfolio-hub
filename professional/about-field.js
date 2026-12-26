/* Fluid, theme-aware interactive routing field for the Professional Portfolio.
   Upgraded with spring-damped liquid cursor halo, multi-route proximity glow
   (up to 3 nearest orthogonal traces), subtle traveling signal packets spawned
   on pointer motion, and automatic 0-FPS idle sleep once motion settles. */
(() => {
  const canvas = document.getElementById('page-field');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const html = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const coarse = matchMedia('(pointer: coarse)');
  const noHover = matchMedia('(hover: none)');

  const PARALLAX = 8;
  const BOUNDARY_MS = 130;
  const HOLD = 140;
  const FADE_IN_MS = 160;
  const FADE_OUT_MS = 460;
  const HALO_LEN = 115;
  const MAX_HALO_DIST = 165;
  const MAX_PACKETS = 5;

  let width = 0, height = 0, nodes = [], routes = [];
  let connected = false, frame = 0, lastOffsetX = 0, lastTick = 0;
  let haloIntensity = 0, haloTarget = 0;
  let boundaryBlend = 0, blendFrom = 0, blendTo = 0, blendStart = 0, lastActiveProgress = 0, lastWorkOn = false;
  let lastPacketSpawn = 0;
  const packets = [];

  const pointer = {
    x: 0, y: 0,
    sx: 0, sy: 0,
    tx: 0, ty: 0,
    vx: 0, vy: 0,
    lastMove: 0,
    inside: false,
    initialized: false,
  };

  const clamp = v => Math.max(0, Math.min(1, v));
  const seed = n => { const value = Math.sin(n * 91.437) * 43758.5453; return value - Math.floor(value); };
  const animated = () => connected && !document.hidden && !reduced.matches && !coarse.matches && !noHover.matches && width >= 769 && height >= 300;
  const light = () => html.getAttribute('data-theme') === 'light';
  const workOn = () => animated() && html.classList.contains('enh') && window.__portfolioWorkActive === true;
  const workProgress = () => clamp(window.__portfolioWorkProgress || 0);

  function easeStandard(x) {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let u = x;
    for (let i = 0; i < 5; i++) {
      const u2 = u * u, u3 = u2 * u, inv = 1 - u, inv2 = inv * inv;
      const px = 0.6 * inv2 * u + 0.6 * inv * u2 + u3 - x;
      const dx = 0.6 * inv2 - 1.2 * inv * u + 1.2 * inv * u - 0.6 * u2 + 3 * u2;
      if (Math.abs(dx) < 1e-5) break;
      u = clamp(u - px / dx);
    }
    const u2 = u * u, u3 = u2 * u, inv = 1 - u;
    return 2.1 * inv * inv * u + 3 * inv * u2 + u3;
  }

  function syncBoundary(now) {
    if (!animated() || !html.classList.contains('enh')) {
      boundaryBlend = 0; blendFrom = 0; blendTo = 0; blendStart = 0;
      lastActiveProgress = 0; lastWorkOn = false;
      return 0;
    }
    const active = workOn();
    const prog = workProgress();
    if (active !== lastWorkOn) {
      lastWorkOn = active;
      const target = active ? 1 : 0;
      if (active && prog <= .5 && Math.abs(lastOffsetX) <= .5) {
        boundaryBlend = 1; blendFrom = 1; blendTo = 1; blendStart = 0;
      } else if (!active && lastActiveProgress <= .15 && Math.abs(lastOffsetX) <= 1.2) {
        boundaryBlend = 0; blendFrom = 0; blendTo = 0; blendStart = 0;
      } else {
        blendFrom = boundaryBlend;
        blendTo = target;
        blendStart = now;
      }
    }
    if (active) lastActiveProgress = prog;
    if (blendStart > 0) {
      const t = clamp((now - blendStart) / BOUNDARY_MS);
      boundaryBlend = blendFrom + (blendTo - blendFrom) * easeStandard(t);
      if (t >= 1) {
        boundaryBlend = blendTo;
        blendStart = 0;
        if (!active) lastActiveProgress = 0;
      }
    } else {
      boundaryBlend = active ? 1 : 0;
    }
    const baseProg = active ? prog : lastActiveProgress;
    return baseProg * boundaryBlend * PARALLAX;
  }

  window.onFieldThemeChange = () => { if (!document.hidden) paint(performance.now()); };
  window.onFieldWorkChange = () => {
    if (!animated()) return;
    const now = performance.now();
    const active = workOn();
    const prog = workProgress();
    const needsBoundaryAnim = (active !== lastWorkOn) && (active ? prog > .5 : lastActiveProgress > .15 || Math.abs(lastOffsetX) > 1.2);
    if (needsBoundaryAnim || blendStart > 0) {
      schedule();
      return;
    }
    const directOffset = active ? prog * PARALLAX : 0;
    if ((active !== lastWorkOn || Math.abs(directOffset - lastOffsetX) > .0005) && !frame) paint(now);
  };

  function makeRoute(u, v) {
    const a = nodes[u], b = nodes[v];
    let x1, y1, x2, y2;
    if (Math.abs(a.x - b.x) > Math.abs(a.y - b.y)) {
      const mid = (a.x + b.x) / 2;
      x1 = mid; y1 = a.y;
      x2 = mid; y2 = b.y;
    } else {
      const mid = (a.y + b.y) / 2;
      x1 = a.x; y1 = mid;
      x2 = b.x; y2 = mid;
    }
    const pts = [a.x, a.y, x1, y1, x2, y2, b.x, b.y];
    const l0 = Math.hypot(x1 - a.x, y1 - a.y);
    const l1 = Math.hypot(x2 - x1, y2 - y1);
    const l2 = Math.hypot(b.x - x2, b.y - y2);
    const totalLen = l0 + l1 + l2;
    return {
      u, v, pts,
      lens: [l0, l1, l2],
      cum: [0, l0, l0 + l1, totalLen],
      totalLen,
      minX: Math.min(a.x, x1, x2, b.x),
      maxX: Math.max(a.x, x1, x2, b.x),
      minY: Math.min(a.y, y1, y2, b.y),
      maxY: Math.max(a.y, y1, y2, b.y),
    };
  }

  function nearestOnRoute(r, px, py) {
    let bestD2 = Infinity, bestS = 0;
    const pts = r.pts;
    for (let seg = 0; seg < 3; seg++) {
      const len = r.lens[seg];
      if (len <= 0) continue;
      const ax = pts[seg * 2], ay = pts[seg * 2 + 1];
      const dx = pts[seg * 2 + 2] - ax, dy = pts[seg * 2 + 3] - ay;
      const t = clamp(((px - ax) * dx + (py - ay) * dy) / (len * len));
      const qx = ax + dx * t, qy = ay + dy * t;
      const d2 = (px - qx) * (px - qx) + (py - qy) * (py - qy);
      if (d2 < bestD2) {
        bestD2 = d2;
        bestS = r.cum[seg] + t * len;
      }
    }
    return { d2: bestD2, s: bestS };
  }

  function samplePointOnRoute(route, s) {
    const clampedS = Math.max(0, Math.min(route.totalLen, s));
    for (let seg = 0; seg < 3; seg++) {
      const len = route.lens[seg];
      if (len <= 0) continue;
      if (clampedS <= route.cum[seg + 1] + 0.001 || seg === 2) {
        const t = clamp((clampedS - route.cum[seg]) / len);
        const ax = route.pts[seg * 2], ay = route.pts[seg * 2 + 1];
        const bx = route.pts[seg * 2 + 2], by = route.pts[seg * 2 + 3];
        return { x: ax + (bx - ax) * t, y: ay + (by - ay) * t };
      }
    }
    return { x: route.pts[0], y: route.pts[1] };
  }

  function buildField() {
    const cols = width >= 1280 ? 11 : width >= 769 ? 9 : 6;
    const rows = width >= 1280 ? 7 : 5;
    nodes = [];
    routes = [];
    packets.length = 0;
    const seen = new Set();
    const candidates = [];
    const addEdge = (u, v) => {
      const key = u < v ? u + ':' + v : v + ':' + u;
      if (seen.has(key)) return null;
      seen.add(key);
      const r = makeRoute(u, v);
      routes.push(r);
      return r;
    };

    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const id = y * cols + x;
        nodes.push({
          x: width * (.04 + .92 * x / (cols - 1)) + (seed(id + 1) - .5) * 22,
          y: height * (.08 + .84 * y / (rows - 1)) + (seed(id + 61) - .5) * 22,
          tone: seed(id + 201),
        });
        if (x > 0) {
          if ((x + y) % 3 !== 0) addEdge(id - 1, id);
          else candidates.push({ u: id - 1, v: id });
        }
        if (y > 0) {
          if ((x + y * 2) % 4 === 0) addEdge(id - cols, id);
          else candidates.push({ u: id - cols, v: id });
        }
      }
    }

    const targetExtra = Math.round(routes.length * .18);
    for (const c of candidates) {
      const a = nodes[c.u], b = nodes[c.v];
      c.mx = (a.x + b.x) / 2;
      c.my = (a.y + b.y) / 2;
      let minD2 = Infinity;
      for (const r of routes) {
        const d2 = nearestOnRoute(r, c.mx, c.my).d2;
        if (d2 < minD2) minD2 = d2;
      }
      c.d2 = minD2;
    }

    for (let k = 0; k < targetExtra && candidates.length; k++) {
      let bestPos = 0;
      for (let i = 1; i < candidates.length; i++) {
        if (candidates[i].d2 > candidates[bestPos].d2) bestPos = i;
      }
      const chosen = candidates.splice(bestPos, 1)[0];
      const added = addEdge(chosen.u, chosen.v);
      if (!added) continue;
      for (const c of candidates) {
        const d2 = nearestOnRoute(added, c.mx, c.my).d2;
        if (d2 < c.d2) c.d2 = d2;
      }
    }
  }

  function projectNearbyRoutes(px, py) {
    const maxD2 = MAX_HALO_DIST * MAX_HALO_DIST;
    const hits = [];
    for (let i = 0; i < routes.length; i++) {
      const r = routes[i];
      if (r.totalLen < 20) continue;
      if (px < r.minX - MAX_HALO_DIST || px > r.maxX + MAX_HALO_DIST ||
          py < r.minY - MAX_HALO_DIST || py > r.maxY + MAX_HALO_DIST) continue;
      const hit = nearestOnRoute(r, px, py);
      if (hit.d2 < maxD2) {
        const dist = Math.sqrt(hit.d2);
        const falloff = Math.pow(clamp(1 - dist / MAX_HALO_DIST), 1.35);
        hits.push({ routeIndex: i, sProj: hit.s, falloff });
      }
    }
    hits.sort((a, b) => b.falloff - a.falloff);
    return hits.slice(0, 3);
  }

  function extractSegment(route, s0, s1) {
    const coords = [];
    for (let seg = 0; seg < 3; seg++) {
      const len = route.lens[seg];
      if (len <= 0) continue;
      const aS = route.cum[seg], bS = route.cum[seg + 1];
      if (bS < s0 || aS > s1) continue;
      const t0 = clamp((Math.max(aS, s0) - aS) / len);
      const t1 = clamp((Math.min(bS, s1) - aS) / len);
      const pts = route.pts;
      const ax = pts[seg * 2], ay = pts[seg * 2 + 1];
      const dx = pts[seg * 2 + 2] - ax, dy = pts[seg * 2 + 3] - ay;
      if (coords.length === 0) coords.push(ax + dx * t0, ay + dy * t0);
      if (t1 > t0) coords.push(ax + dx * t1, ay + dy * t1);
    }
    return coords;
  }

  function tracePolyline(coords) {
    ctx.beginPath();
    ctx.moveTo(coords[0], coords[1]);
    for (let i = 2; i < coords.length; i += 2) ctx.lineTo(coords[i], coords[i + 1]);
  }

  function paint(now = performance.now(), offset) {
    ctx.clearRect(0, 0, width, height);
    const isLight = light();
    const fieldOffsetX = typeof offset === 'number' ? offset : syncBoundary(now);
    lastOffsetX = fieldOffsetX;

    const px = pointer.sx - fieldOffsetX;
    const py = pointer.sy;
    const activeAnim = animated();
    const hits = activeAnim && haloIntensity > 0.005 ? projectNearbyRoutes(px, py) : [];

    // 0. Dual-layer fluid ambient cursor aura (soft trailing wake + crisp luminous core)
    if (activeAnim && haloIntensity > 0.006 && pointer.initialized) {
      const speed = Math.hypot(pointer.vx, pointer.vy);
      const trailRad = 290 + Math.min(95, speed * 0.055);
      const trailAlpha = (isLight ? 0.08 : 0.12) * haloIntensity;
      const trailGrad = ctx.createRadialGradient(pointer.tx, pointer.ty, 0, pointer.tx, pointer.ty, trailRad);
      if (isLight) {
        trailGrad.addColorStop(0, `rgba(49, 102, 214, ${trailAlpha.toFixed(3)})`);
        trailGrad.addColorStop(0.5, `rgba(22, 134, 152, ${(trailAlpha * 0.45).toFixed(3)})`);
        trailGrad.addColorStop(1, 'rgba(0,0,0,0)');
      } else {
        trailGrad.addColorStop(0, `rgba(112, 156, 255, ${trailAlpha.toFixed(3)})`);
        trailGrad.addColorStop(0.5, `rgba(60, 210, 238, ${(trailAlpha * 0.42).toFixed(3)})`);
        trailGrad.addColorStop(1, 'rgba(0,0,0,0)');
      }
      ctx.save();
      ctx.fillStyle = trailGrad;
      ctx.fillRect(pointer.tx - trailRad, pointer.ty - trailRad, trailRad * 2, trailRad * 2);

      const coreRad = 155 + Math.min(55, speed * 0.035);
      const coreAlpha = (isLight ? 0.11 : 0.17) * haloIntensity;
      const coreGrad = ctx.createRadialGradient(pointer.sx, pointer.sy, 0, pointer.sx, pointer.sy, coreRad);
      if (isLight) {
        coreGrad.addColorStop(0, `rgba(33, 82, 198, ${coreAlpha.toFixed(3)})`);
        coreGrad.addColorStop(0.45, `rgba(22, 134, 152, ${(coreAlpha * 0.4).toFixed(3)})`);
        coreGrad.addColorStop(1, 'rgba(0,0,0,0)');
      } else {
        coreGrad.addColorStop(0, `rgba(138, 184, 255, ${coreAlpha.toFixed(3)})`);
        coreGrad.addColorStop(0.45, `rgba(73, 224, 245, ${(coreAlpha * 0.46).toFixed(3)})`);
        coreGrad.addColorStop(1, 'rgba(0,0,0,0)');
      }
      ctx.fillStyle = coreGrad;
      ctx.fillRect(pointer.sx - coreRad, pointer.sy - coreRad, coreRad * 2, coreRad * 2);
      ctx.restore();
    }

    ctx.save();
    if (fieldOffsetX !== 0) ctx.translate(fieldOffsetX, 0);

    // 1. Calm static routing lines
    ctx.lineWidth = 1;
    ctx.strokeStyle = isLight ? 'rgba(52, 82, 138, .14)' : 'rgba(151, 173, 193, .085)';
    for (const r of routes) {
      tracePolyline(r.pts);
      ctx.stroke();
    }

    // 2. Multi-route fluid local glow across nearest 1-3 traces
    if (hits.length && haloIntensity > .005) {
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (let h = 0; h < hits.length; h++) {
        const proj = hits[h];
        const route = routes[proj.routeIndex];
        const half = (HALO_LEN * (h === 0 ? 1 : 0.78)) / 2;
        const s0 = Math.max(0, proj.sProj - half);
        const s1 = Math.min(route.totalLen, proj.sProj + half);
        const seg = extractSegment(route, s0, s1);
        if (seg.length < 4) continue;
        const sx = seg[0], sy = seg[1], ex = seg[seg.length - 2], ey = seg[seg.length - 1];
        if (Math.hypot(ex - sx, ey - sy) < 2) continue;

        const strength = haloIntensity * proj.falloff * (h === 0 ? 1 : 0.62);
        const glowGrad = ctx.createLinearGradient(sx, sy, ex, ey);
        const gCol = isLight
          ? `rgba(46, 94, 204, ${(0.42 * strength).toFixed(3)})`
          : `rgba(128, 188, 255, ${(0.52 * strength).toFixed(3)})`;
        glowGrad.addColorStop(0, 'rgba(0,0,0,0)');
        glowGrad.addColorStop(.2, gCol);
        glowGrad.addColorStop(.8, gCol);
        glowGrad.addColorStop(1, 'rgba(0,0,0,0)');

        ctx.save();
        ctx.lineWidth = h === 0 ? 1.7 : 1.25;
        ctx.shadowBlur = h === 0 ? 7 : 4;
        ctx.shadowColor = isLight ? 'rgba(46, 94, 204, 0.72)' : 'rgba(115, 195, 255, 0.85)';
        ctx.strokeStyle = glowGrad;
        tracePolyline(seg);
        ctx.stroke();
        ctx.restore();

        const coreGrad = ctx.createLinearGradient(sx, sy, ex, ey);
        const cCol = isLight
          ? `rgba(28, 74, 188, ${(0.62 * strength).toFixed(3)})`
          : `rgba(218, 236, 255, ${(0.66 * strength).toFixed(3)})`;
        coreGrad.addColorStop(0, 'rgba(0,0,0,0)');
        coreGrad.addColorStop(.22, cCol);
        coreGrad.addColorStop(.78, cCol);
        coreGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.lineWidth = 1;
        ctx.strokeStyle = coreGrad;
        tracePolyline(seg);
        ctx.stroke();
      }
    }

    // 3. Traveling light packets spawned along hovered routes
    if (activeAnim && packets.length) {
      ctx.lineCap = 'round';
      for (const p of packets) {
        const route = routes[p.routeIndex];
        if (!route) continue;
        const tailS = p.s - p.dir * 34;
        const s0 = Math.max(0, Math.min(p.s, tailS));
        const s1 = Math.min(route.totalLen, Math.max(p.s, tailS));
        const seg = extractSegment(route, s0, s1);
        const alpha = Math.sin(clamp(p.life) * Math.PI) * (isLight ? 0.62 : 0.76);
        if (seg.length >= 4 && alpha > 0.02) {
          ctx.lineWidth = 1.6;
          ctx.strokeStyle = p.cyan
            ? (isLight ? `rgba(14, 118, 138, ${alpha.toFixed(3)})` : `rgba(88, 224, 245, ${alpha.toFixed(3)})`)
            : (isLight ? `rgba(38, 86, 198, ${alpha.toFixed(3)})` : `rgba(146, 188, 255, ${alpha.toFixed(3)})`);
          tracePolyline(seg);
          ctx.stroke();
          const head = samplePointOnRoute(route, p.s);
          ctx.fillStyle = isLight ? `rgba(24, 68, 178, ${alpha.toFixed(3)})` : `rgba(232, 245, 255, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(head.x, head.y, 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // 4. Intersection nodes with fluid proximity pulse
    for (const node of nodes) {
      const dist = activeAnim && haloIntensity > 0 ? Math.hypot(node.x - px, node.y - py) : 999;
      const act = dist < 135 ? Math.pow(1 - dist / 135, 1.4) * haloIntensity : 0;
      ctx.fillStyle = isLight
        ? (node.tone > .84 ? `rgba(45, 106, 79, ${(.34 + act * .42).toFixed(3)})` : `rgba(52, 82, 138, ${(.24 + act * .38).toFixed(3)})`)
        : (node.tone > .84 ? `rgba(116, 210, 172, ${(.18 + act * .48).toFixed(3)})` : `rgba(154, 184, 226, ${(.13 + act * .45).toFixed(3)})`);
      const size = (node.tone > .84 ? 3 : 2) + act * 1.8;
      ctx.fillRect(node.x - size / 2, node.y - size / 2, size, size);
    }

    ctx.restore();
  }

  function stop() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    lastTick = 0;
  }

  function tick(now) {
    frame = 0;
    if (!animated()) return;

    const dt = lastTick ? Math.min(50, Math.max(1, now - lastTick)) : 16.7;
    const dtSec = dt / 1000;
    lastTick = now;

    // Dual-spring fluid chase: responsive primary aura + softer trailing wake
    const follow = 1 - Math.exp(-14.0 * dtSec);
    const nextSx = pointer.sx + (pointer.x - pointer.sx) * follow;
    const nextSy = pointer.sy + (pointer.y - pointer.sy) * follow;
    pointer.vx = (nextSx - pointer.sx) / dtSec;
    pointer.vy = (nextSy - pointer.sy) / dtSec;
    pointer.sx = nextSx;
    pointer.sy = nextSy;
    const trailFollow = 1 - Math.exp(-5.4 * dtSec);
    pointer.tx += (pointer.sx - pointer.tx) * trailFollow;
    pointer.ty += (pointer.sy - pointer.ty) * trailFollow;

    const fieldOffsetX = syncBoundary(now);
    const offsetChanged = Math.abs(fieldOffsetX - lastOffsetX) > .0005;

    const hold = pointer.inside && now - pointer.lastMove < HOLD;
    haloTarget = hold ? 1 : 0;

    const prevIntensity = haloIntensity;
    if (haloIntensity < haloTarget) {
      haloIntensity = Math.min(haloTarget, haloIntensity + dt / FADE_IN_MS);
    } else if (haloIntensity > haloTarget) {
      haloIntensity = Math.max(haloTarget, haloIntensity - dt / FADE_OUT_MS);
    }

    // Spawn occasional gentle traveling signal packet near moving cursor
    const pointerSpeed = Math.hypot(pointer.vx, pointer.vy);
    if (hold && pointerSpeed > 70 && now - lastPacketSpawn > 240 && packets.length < MAX_PACKETS) {
      const hits = projectNearbyRoutes(pointer.sx - fieldOffsetX, pointer.sy);
      if (hits.length) {
        const pick = hits[0];
        const route = routes[pick.routeIndex];
        if (route && route.totalLen > 60) {
          lastPacketSpawn = now;
          packets.push({
            routeIndex: pick.routeIndex,
            s: pick.sProj,
            dir: pointer.vx + pointer.vy >= 0 ? 1 : -1,
            speed: 140 + Math.random() * 75,
            life: 0.01,
            cyan: packets.length % 2 === 1,
          });
        }
      }
    }

    // Advance packets
    for (let i = packets.length - 1; i >= 0; i--) {
      const p = packets[i];
      const route = routes[p.routeIndex];
      p.s += p.dir * p.speed * dtSec;
      p.life += dtSec * 1.15;
      if (!route || p.life >= 1 || p.s < -10 || p.s > route.totalLen + 10) {
        packets.splice(i, 1);
      }
    }

    const posPending = Math.hypot(pointer.x - pointer.sx, pointer.y - pointer.sy) > 0.35 ||
      Math.hypot(pointer.sx - pointer.tx, pointer.sy - pointer.ty) > 0.5;
    if (haloIntensity > 0 || prevIntensity > 0 || packets.length > 0 || posPending || offsetChanged) {
      paint(now, fieldOffsetX);
    }

    if (haloTarget > 0 || haloIntensity > 0 || packets.length > 0 || (pointer.inside && posPending) || blendStart > 0) {
      frame = requestAnimationFrame(tick);
    } else {
      lastTick = 0;
    }
  }

  function schedule() {
    if (animated() && !frame) frame = requestAnimationFrame(tick);
  }

  function resize() {
    width = innerWidth;
    height = innerHeight;
    const scale = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    haloIntensity = 0;
    haloTarget = 0;
    blendStart = 0;
    buildField();
    stop();
    paint(performance.now());
  }

  function onPointer(event) {
    if (!animated() || (event.pointerType !== 'mouse' && event.pointerType !== 'pen')) return;
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    if (!pointer.initialized) {
      pointer.sx = pointer.x;
      pointer.sy = pointer.y;
      pointer.tx = pointer.x;
      pointer.ty = pointer.y;
      pointer.initialized = true;
    }
    pointer.lastMove = performance.now();
    pointer.inside = true;
    schedule();
  }

  function onLeave() {
    pointer.inside = false;
    haloTarget = 0;
    if (haloIntensity > 0 || packets.length > 0) schedule();
  }

  function onScroll() {
    if (animated() && blendStart > 0) schedule();
  }

  function onVisibility() {
    if (document.hidden) stop();
    else {
      haloIntensity = 0;
      haloTarget = 0;
      packets.length = 0;
      blendStart = 0;
      paint(performance.now());
    }
  }

  function onPreference() {
    stop();
    pointer.inside = false;
    haloIntensity = 0;
    haloTarget = 0;
    packets.length = 0;
    boundaryBlend = 0; blendFrom = 0; blendTo = 0; blendStart = 0;
    lastActiveProgress = 0; lastWorkOn = false;
    paint(performance.now());
  }

  const themeObserver = 'MutationObserver' in window
    ? new MutationObserver(() => { if (!document.hidden) paint(performance.now()); })
    : null;

  function connect() {
    if (connected) return;
    connected = true;
    document.addEventListener('pointermove', onPointer, { passive: true });
    html.addEventListener('pointerleave', onLeave);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', resize, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    reduced.addEventListener('change', onPreference);
    coarse.addEventListener('change', onPreference);
    noHover.addEventListener('change', onPreference);
    if (themeObserver) themeObserver.observe(html, { attributes: true, attributeFilter: ['data-theme'] });
    resize();
  }

  function disconnect() {
    if (!connected) return;
    connected = false;
    stop();
    document.removeEventListener('pointermove', onPointer);
    html.removeEventListener('pointerleave', onLeave);
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('resize', resize);
    document.removeEventListener('visibilitychange', onVisibility);
    reduced.removeEventListener('change', onPreference);
    coarse.removeEventListener('change', onPreference);
    noHover.removeEventListener('change', onPreference);
    if (themeObserver) themeObserver.disconnect();
  }

  window.addEventListener('pagehide', disconnect);
  window.addEventListener('pageshow', connect);
  connect();
})();
