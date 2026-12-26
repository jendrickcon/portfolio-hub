import {
  WebGLRenderer,
  Scene,
  PerspectiveCamera,
  Group,
  BufferGeometry,
  Float32BufferAttribute,
  LineBasicMaterial,
  LineSegments,
  Points,
  PointsMaterial,
  CanvasTexture,
  Color,
} from '/explore/vendor/three.module.min.js';

const PALETTES = {
  dark: {
    grid: 0x5c7290,
    pro: 0x7fa6ff,
    exp: 0x3dd682,
    cyan: 0x33d4ea,
    gridOpacity: 0.11,
    pointsOpacity: 0.24,
  },
  light: {
    grid: 0x62736d,
    pro: 0x214aa7,
    exp: 0x16653d,
    cyan: 0x0f6b7a,
    gridOpacity: 0.09,
    pointsOpacity: 0.20,
  },
};

function makeDotTexture() {
  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 32;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const g = ctx.createRadialGradient(16, 16, 0, 16, 16, 15);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.45, 'rgba(255,255,255,0.65)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 32, 32);
  return new CanvasTexture(c);
}

function makeRecessedGrid(width, depth, segX, segZ, color, opacity) {
  const pts = [];
  for (let i = 0; i <= segX; i++) {
    const x = -width * 0.5 + (width / segX) * i;
    pts.push(x, 0, -depth * 0.5, x, 0, depth * 0.5);
  }
  for (let j = 0; j <= segZ; j++) {
    const z = -depth * 0.5 + (depth / segZ) * j;
    pts.push(-width * 0.5, 0, z, width * 0.5, 0, z);
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(pts, 3));
  const mat = new LineBasicMaterial({ color, transparent: true, opacity });
  return { obj: new LineSegments(geo, mat), mat };
}

function makeDepthParticles(count, side, colorHex, dotTex, opacity) {
  const pts = new Float32Array(count * 3);
  // Deterministic golden-ratio pseudo-random distribution for calm balance
  let seed = side < 0 ? 17 : 83;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < count; i++) {
    const x = side * (2.6 + rand() * 11.5);
    const y = (rand() - 0.5) * 9.5;
    const z = -14.0 + rand() * 8.2; // deeply recessed: z in [-14, -5.8]
    pts[i * 3] = x;
    pts[i * 3 + 1] = y;
    pts[i * 3 + 2] = z;
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(pts, 3));
  const mat = new PointsMaterial({
    color: new Color(colorHex),
    map: dotTex || undefined,
    size: 0.24,
    transparent: true,
    opacity,
    depthWrite: false,
    sizeAttenuation: true,
  });
  return { obj: new Points(geo, mat), mat };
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
  let focusZone = null;
  let curProBoost = 0;
  let curExpBoost = 0;
  let lastTs = 0;
  let clock = 0;

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setClearColor(0x000000, 0);

  const scene = new Scene();
  const camera = new PerspectiveCamera(42, Math.max(1, window.innerWidth) / Math.max(1, window.innerHeight), 0.1, 60);
  camera.position.set(0, 0.35, 8.2);

  const fieldRoot = new Group();
  scene.add(fieldRoot);

  const pal = PALETTES[currentTheme];
  const dotTex = makeDotTexture();

  // Deeply recessed perspective coordinate grid plane
  const floorGrid = makeRecessedGrid(34, 22, 18, 12, pal.grid, pal.gridOpacity);
  floorGrid.obj.position.set(0, -4.6, -10.5);
  floorGrid.obj.rotation.x = 0.08;
  fieldRoot.add(floorGrid.obj);

  // Subtle recessed ceiling reference grid
  const upperGrid = makeRecessedGrid(32, 16, 14, 8, pal.grid, pal.gridOpacity * 0.55);
  upperGrid.obj.position.set(0, 5.4, -12.5);
  upperGrid.obj.rotation.x = -0.04;
  fieldRoot.add(upperGrid.obj);

  // Left & right ambient depth dust/coordinate points (tinted per hemisphere)
  const leftDots = makeDepthParticles(68, -1, pal.pro, dotTex, pal.pointsOpacity);
  const rightDots = makeDepthParticles(68, 1, pal.exp, dotTex, pal.pointsOpacity);
  const cyanDots = makeDepthParticles(24, 1, pal.cyan, dotTex, pal.pointsOpacity * 0.72);
  fieldRoot.add(leftDots.obj, rightDots.obj, cyanDots.obj);

  function applySize() {
    if (disposed) return;
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }

  function applyTheme(next) {
    currentTheme = next === 'light' ? 'light' : 'dark';
    const nextPal = PALETTES[currentTheme];
    floorGrid.mat.color.setHex(nextPal.grid);
    upperGrid.mat.color.setHex(nextPal.grid);
    leftDots.mat.color.setHex(nextPal.pro);
    rightDots.mat.color.setHex(nextPal.exp);
    cyanDots.mat.color.setHex(nextPal.cyan);
    floorGrid.mat.opacity = nextPal.gridOpacity;
    upperGrid.mat.opacity = nextPal.gridOpacity * 0.55;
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

    const k = 1 - Math.exp(-4.8 * dt);
    curX += (targetX - curX) * k;
    curY += (targetY - curY) * k;

    const goalPro = focusZone === 'pro' ? 1 : focusZone === 'exp' ? -0.35 : 0;
    const goalExp = focusZone === 'exp' ? 1 : focusZone === 'pro' ? -0.35 : 0;
    const fk = 1 - Math.exp(-5.5 * dt);
    curProBoost += (goalPro - curProBoost) * fk;
    curExpBoost += (goalExp - curExpBoost) * fk;

    // Smooth recessed 3D parallax camera drift & gentle idle breathing
    camera.position.x = curX * 0.85 + Math.sin(clock * 0.24) * 0.14;
    camera.position.y = 0.35 - curY * 0.45 + Math.cos(clock * 0.21) * 0.08;
    camera.lookAt(curX * 0.25, -curY * 0.18, -9.5);

    leftDots.obj.position.y = Math.sin(clock * 0.28) * 0.22;
    rightDots.obj.position.y = Math.cos(clock * 0.26) * 0.22;
    cyanDots.obj.position.y = Math.sin(clock * 0.32 + 1.2) * 0.18;

    const baseOp = PALETTES[currentTheme].pointsOpacity;
    leftDots.mat.opacity = Math.max(0.08, Math.min(0.42, baseOp * (1 + curProBoost * 0.55)));
    rightDots.mat.opacity = Math.max(0.08, Math.min(0.42, baseOp * (1 + curExpBoost * 0.55)));
    cyanDots.mat.opacity = Math.max(0.06, Math.min(0.32, baseOp * 0.72 * (1 + curExpBoost * 0.55)));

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
    if (dotTex) dotTex.dispose();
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
