import {
  WebGLRenderer,
  Scene,
  PerspectiveCamera,
  Group,
  BufferGeometry,
  Float32BufferAttribute,
  LineBasicMaterial,
  LineSegments,
  EdgesGeometry,
  BoxGeometry,
  PlaneGeometry,
} from '/explore/vendor/three.module.min.js';

const PALETTES = {
  dark: {
    pro: 0x7fa6ff,
    proSoft: 0x4f76cc,
    exp: 0x3dd682,
    cyan: 0x33d4ea,
    grid: 0x5c6e8a,
  },
  light: {
    pro: 0x214aa7,
    proSoft: 0x4468bc,
    exp: 0x16653d,
    cyan: 0x0f6b7a,
    grid: 0x5b6c66,
  },
};

function makeDraftingPlate(w, h, color, opacity, linesCount = 4) {
  const g = new Group();
  const frameGeo = new EdgesGeometry(new BoxGeometry(w, h, 0.04));
  const frameMat = new LineBasicMaterial({ color, transparent: true, opacity });
  const frame = new LineSegments(frameGeo, frameMat);
  g.add(frame);

  // Subtle architectural ruling lines + corner tick brackets
  const pts = [];
  for (let i = 1; i <= linesCount; i++) {
    const y = -h * 0.5 + (h / (linesCount + 1)) * i;
    pts.push(-w * 0.42, y, 0.025, w * (i % 2 === 0 ? 0.34 : 0.42), y, 0.025);
  }
  const tick = 0.22;
  const hx = w * 0.5 + 0.08;
  const hy = h * 0.5 + 0.08;
  pts.push(
    -hx, hy - tick, 0, -hx, hy, 0, -hx, hy, 0, -hx + tick, hy, 0,
    hx, hy - tick, 0, hx, hy, 0, hx, hy, 0, hx - tick, hy, 0,
    -hx, -hy + tick, 0, -hx, -hy, 0, -hx, -hy, 0, -hx + tick, -hy, 0,
    hx, -hy + tick, 0, hx, -hy, 0, hx, -hy, 0, hx - tick, -hy, 0,
  );
  const lineGeo = new BufferGeometry();
  lineGeo.setAttribute('position', new Float32BufferAttribute(pts, 3));
  const lineMat = new LineBasicMaterial({ color, transparent: true, opacity: opacity * 0.72 });
  g.add(new LineSegments(lineGeo, lineMat));
  return { group: g, mats: [frameMat, lineMat], baseOpacity: [opacity, opacity * 0.72] };
}

function makeCrtFrame(w, h, depth, color, opacity) {
  const g = new Group();
  const bezelGeo = new EdgesGeometry(new BoxGeometry(w, h, depth));
  const bezelMat = new LineBasicMaterial({ color, transparent: true, opacity });
  g.add(new LineSegments(bezelGeo, bezelMat));

  const innerGeo = new EdgesGeometry(new BoxGeometry(w * 0.82, h * 0.74, 0.04));
  const innerMat = new LineBasicMaterial({ color, transparent: true, opacity: opacity * 0.68 });
  const inner = new LineSegments(innerGeo, innerMat);
  inner.position.z = depth * 0.5 + 0.02;
  g.add(inner);

  return { group: g, mats: [bezelMat, innerMat], baseOpacity: [opacity, opacity * 0.68] };
}

function makeVoxelPlane(w, h, segsX, segsY, color, opacity) {
  const geo = new EdgesGeometry(new PlaneGeometry(w, h, segsX, segsY));
  const mat = new LineBasicMaterial({ color, transparent: true, opacity });
  const segs = new LineSegments(geo, mat);
  return { mesh: segs, mats: [mat], baseOpacity: [opacity] };
}

function makeTickRail(height, color, opacity) {
  const pts = [0, -height * 0.5, 0, 0, height * 0.5, 0];
  const steps = 12;
  for (let i = 0; i <= steps; i++) {
    const y = -height * 0.5 + (height / steps) * i;
    const len = i % 3 === 0 ? 0.28 : 0.14;
    pts.push(-len, y, 0, 0, y, 0);
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(pts, 3));
  const mat = new LineBasicMaterial({ color, transparent: true, opacity });
  return { mesh: new LineSegments(geo, mat), mats: [mat], baseOpacity: [opacity] };
}

export function mountEntryScene3D(canvas, { theme = 'dark' } = {}) {
  if (!canvas || typeof WebGLRenderer !== 'function') return null;

  let renderer;
  try {
    renderer = new WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'low-power',
      preserveDrawingBuffer: false,
    });
  } catch {
    return null;
  }

  let disposed = false;
  let raf = 0;
  let currentTheme = theme === 'light' ? 'light' : 'dark';
  let targetX = 0;
  let targetY = 0;
  let curX = 0;
  let curY = 0;
  let focusZone = null; // 'pro' | 'exp' | null
  let curProBoost = 0;
  let curExpBoost = 0;
  let lastTs = 0;
  let clock = 0;

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setClearColor(0x000000, 0);

  const scene = new Scene();
  const camera = new PerspectiveCamera(42, Math.max(1, window.innerWidth) / Math.max(1, window.innerHeight), 0.1, 60);
  camera.position.set(0, 0, 12.2);

  const pal = PALETTES[currentTheme];

  // Left hemisphere — Architectural drafting wireframe plates (Portfolio Blue)
  const leftRoot = new Group();
  leftRoot.position.set(-5.8, 0.1, -1.0);
  leftRoot.rotation.y = 0.24;
  scene.add(leftRoot);

  const leftItems = [];
  const p1 = makeDraftingPlate(3.3, 4.1, pal.pro, 0.26, 5);
  p1.group.position.set(-0.6, 0.6, 0.35);
  p1.group.rotation.set(0.05, 0.12, -0.04);
  leftRoot.add(p1.group);
  leftItems.push(p1);

  const p2 = makeDraftingPlate(2.8, 2.2, pal.proSoft, 0.20, 3);
  p2.group.position.set(0.9, -1.5, -1.2);
  p2.group.rotation.set(-0.08, 0.18, 0.03);
  leftRoot.add(p2.group);
  leftItems.push(p2);

  const p3 = makeDraftingPlate(2.2, 3.0, pal.pro, 0.16, 4);
  p3.group.position.set(-2.3, -1.2, -2.5);
  p3.group.rotation.set(0.04, 0.08, 0.06);
  leftRoot.add(p3.group);
  leftItems.push(p3);

  const railLeft = makeTickRail(7.2, pal.pro, 0.20);
  railLeft.mesh.position.set(-2.7, 0.0, 0.9);
  leftRoot.add(railLeft.mesh);
  leftItems.push(railLeft);

  // Right hemisphere — Stepped CRT depth frames & voxel grid plane (Phosphor Green / Cyan)
  const rightRoot = new Group();
  rightRoot.position.set(5.8, 0.15, -1.0);
  rightRoot.rotation.y = -0.24;
  scene.add(rightRoot);

  const rightItems = [];
  const c1 = makeCrtFrame(3.4, 2.6, 0.72, pal.exp, 0.25);
  c1.group.position.set(0.45, 0.95, 0.3);
  c1.group.rotation.set(0.04, -0.14, 0.02);
  rightRoot.add(c1.group);
  rightItems.push(c1);

  const c2 = makeCrtFrame(2.5, 1.9, 0.5, pal.cyan, 0.21);
  c2.group.position.set(-0.85, -1.1, -1.1);
  c2.group.rotation.set(-0.05, -0.2, -0.02);
  rightRoot.add(c2.group);
  rightItems.push(c2);

  const c3 = makeCrtFrame(1.85, 1.45, 0.36, pal.exp, 0.16);
  c3.group.position.set(2.1, -0.6, -2.35);
  c3.group.rotation.set(0.06, -0.09, -0.03);
  rightRoot.add(c3.group);
  rightItems.push(c3);

  const voxelPlane = makeVoxelPlane(5.2, 3.8, 8, 6, pal.cyan, 0.16);
  voxelPlane.mesh.position.set(0.2, -2.85, -1.2);
  voxelPlane.mesh.rotation.x = -Math.PI * 0.42;
  rightRoot.add(voxelPlane.mesh);
  rightItems.push(voxelPlane);

  function applySize() {
    if (disposed) return;
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    // Widen horizontal spread gracefully on 1920px+ vs 1280px
    const spread = Math.max(4.7, Math.min(7.2, 4.4 + (w / h) * 1.45));
    leftRoot.position.x = -spread;
    rightRoot.position.x = spread;
  }

  function applyTheme(next) {
    currentTheme = next === 'light' ? 'light' : 'dark';
    const nextPal = PALETTES[currentTheme];
    leftItems.forEach((item, idx) => {
      const hex = idx === 1 ? nextPal.proSoft : nextPal.pro;
      item.mats.forEach(m => m.color.setHex(hex));
    });
    rightItems.forEach((item, idx) => {
      const hex = idx === 1 || idx === 3 ? nextPal.cyan : nextPal.exp;
      item.mats.forEach(m => m.color.setHex(hex));
    });
    renderOnce();
  }

  function renderOnce() {
    if (disposed) return;
    renderer.render(scene, camera);
  }

  function step(now) {
    raf = 0;
    if (disposed || document.hidden) return;
    const dt = lastTs ? Math.min(0.05, Math.max(0.004, (now - lastTs) / 1000)) : 0.016;
    lastTs = now;
    clock += dt;

    const k = 1 - Math.exp(-5.2 * dt);
    curX += (targetX - curX) * k;
    curY += (targetY - curY) * k;

    const goalPro = focusZone === 'pro' ? 1 : focusZone === 'exp' ? -0.45 : 0;
    const goalExp = focusZone === 'exp' ? 1 : focusZone === 'pro' ? -0.45 : 0;
    const fk = 1 - Math.exp(-6.0 * dt);
    curProBoost += (goalPro - curProBoost) * fk;
    curExpBoost += (goalExp - curExpBoost) * fk;

    const breatheA = Math.sin(clock * 0.48) * 0.03;
    const breatheB = Math.cos(clock * 0.42) * 0.025;

    // Left drafting plates respond smoothly to pointer and pro focus
    leftRoot.rotation.y = 0.24 + curX * 0.14 + breatheA - curProBoost * 0.06;
    leftRoot.rotation.x = -curY * 0.08 + breatheB * 0.6;
    leftRoot.position.z = -1.0 + curProBoost * 0.85;
    leftRoot.position.y = 0.1 + Math.sin(clock * 0.35) * 0.09;

    // Right CRT depth frames respond smoothly to pointer and explore focus
    rightRoot.rotation.y = -0.24 + curX * 0.14 - breatheA + curExpBoost * 0.09;
    rightRoot.rotation.x = -curY * 0.09 - breatheB * 0.5 + curExpBoost * 0.04;
    rightRoot.position.z = -1.0 + curExpBoost * 0.9;
    rightRoot.position.y = 0.15 + Math.cos(clock * 0.39) * 0.09;

    // Update material opacities gracefully
    const themeGain = currentTheme === 'light' ? 0.95 : 1.0;
    leftItems.forEach(item => {
      item.mats.forEach((m, i) => {
        m.opacity = Math.max(0.06, Math.min(0.54, item.baseOpacity[i] * themeGain * (1 + curProBoost * 0.45)));
      });
    });
    rightItems.forEach(item => {
      item.mats.forEach((m, i) => {
        m.opacity = Math.max(0.06, Math.min(0.52, item.baseOpacity[i] * themeGain * (1 + curExpBoost * 0.45)));
      });
    });

    renderer.render(scene, camera);
    raf = window.requestAnimationFrame(step);
  }

  function start() {
    if (!raf && !disposed && !document.hidden) {
      lastTs = 0;
      raf = window.requestAnimationFrame(step);
    }
  }

  function onVisibility() {
    if (document.hidden) {
      if (raf) { window.cancelAnimationFrame(raf); raf = 0; }
    } else {
      start();
    }
  }

  function onContextLost(event) {
    event.preventDefault();
    dispose();
  }

  applySize();
  applyTheme(currentTheme);
  window.addEventListener('resize', applySize, { passive: true });
  document.addEventListener('visibilitychange', onVisibility);
  canvas.addEventListener('webglcontextlost', onContextLost, false);
  start();

  function dispose() {
    if (disposed) return;
    disposed = true;
    if (raf) { window.cancelAnimationFrame(raf); raf = 0; }
    window.removeEventListener('resize', applySize);
    document.removeEventListener('visibilitychange', onVisibility);
    canvas.removeEventListener('webglcontextlost', onContextLost);
    scene.traverse(obj => {
      if (obj.geometry && typeof obj.geometry.dispose === 'function') obj.geometry.dispose();
      if (obj.material) {
        const list = Array.isArray(obj.material) ? obj.material : [obj.material];
        list.forEach(m => { if (m && typeof m.dispose === 'function') m.dispose(); });
      }
    });
    try {
      renderer.dispose();
      if (typeof renderer.forceContextLoss === 'function') renderer.forceContextLoss();
    } catch {}
    if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
  }

  return {
    setPointer(nx, ny) {
      targetX = Math.max(-1, Math.min(1, nx));
      targetY = Math.max(-1, Math.min(1, ny));
    },
    setFocus(zone) {
      focusZone = zone === 'pro' || zone === 'exp' ? zone : null;
    },
    setTheme: applyTheme,
    dispose,
  };
}
