// Station 04 — Full 3D Crumpled Paper Wads (Physics, Collisions, Unfolding Creased Sheet)
// + Real 3D Wooden Clipboard with Brushed Steel Spring Clamp.
// Pure zero-build vanilla ES module taking `THREE` as first argument.
// Zero external CDNs, zero dynamic shadow maps (baked contact/radial decals only), 0 FPS idle sleep.

const TABLE_Y = 0.012;
const WAD_RADIUS = 0.24;
const WAD_REST_Y = 0.205;
const WAD_LIFT_DELTA = 0.08;
const RESTITUTION = 0.72;
const FRICTION_RATE = 5.4;
const SLEEP_SPEED = 0.004;
const CLICK_MAX_TRAVEL_PX = 7;
const STALE_FLICK_MS = 80;
const UNFOLD_DURATION_SEC = 0.34;
const REFOLD_DURATION_SEC = 0.28;

// Unfolded creased paper dimensions
const SHEET_W = 1.42;
const SHEET_H = 1.72;
const SHEET_INSET = 0.07;
const SHEET_REST_Y = 0.42; // Clears all resting/rolled crumpled wads underneath with zero mesh clipping

// Wooden clipboard dimensions
const BOARD_W = 1.56;
const BOARD_H = 2.18;
const BOARD_DEPTH = 0.045;
const CLIP_BOTTOM_LOCAL_Z = -0.665;
const CLIP_SHEET_TOP_LOCAL_Z = -0.61;
const CLIP_SHEET_BOTTOM_LOCAL_Z = 0.96;
const CLIP_SHEET_HALF_W = 0.65;

const DEFAULT_DRAFTS = [
  { id: 'audiary', wadLabel: '01 AUDIARY', title: 'Audiary' },
  { id: 'mini-pcs', wadLabel: '02 MINI PCS', title: 'Mini PCS' },
  { id: 'laya', wadLabel: '03 LAYA', title: 'LAYA' },
  { id: 'waffles', wadLabel: "04 WAFFLE'S", title: "Waffle's Nine Lives" },
];

const DEFAULT_WAD_OFFSETS = [
  { dx: -0.36, dz: -0.34 },
  { dx: 0.34, dz: -0.26 },
  { dx: -0.32, dz: 0.32 },
  { dx: 0.38, dz: 0.34 },
];

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function clamp01(v) {
  return clamp(v, 0, 1);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function easeOutCubic(t) {
  const u = clamp01(t);
  return 1 - Math.pow(1 - u, 3);
}

function easeInOutCubic(t) {
  const u = clamp01(t);
  return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
}

function createFallbackRadialShadow(THREE) {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, size * 0.08, size / 2, size / 2, size * 0.48);
  g.addColorStop(0, 'rgba(8, 5, 3, 0.72)');
  g.addColorStop(0.55, 'rgba(8, 5, 3, 0.34)');
  g.addColorStop(1, 'rgba(8, 5, 3, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function createFallbackRectShadow(THREE) {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, size, size);
  const layers = [
    { inset: 14, alpha: 0.14 },
    { inset: 26, alpha: 0.22 },
    { inset: 40, alpha: 0.32 },
  ];
  layers.forEach(({ inset, alpha }) => {
    ctx.fillStyle = `rgba(8, 5, 3, ${alpha})`;
    ctx.fillRect(inset, inset, size - inset * 2, size - inset * 2);
  });
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

// =============================================================================
// Procedural Paper, Wood & Brushed Steel Textures (Generated ONCE at Init)
// =============================================================================

function createWadPaperTexture(THREE, index) {
  const s = 256;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d');

  const stocks = [
    { base: '#f4ede0', rule: 'rgba(42, 74, 120, 0.16)', margin: 'rgba(184, 58, 48, 0.20)', mode: 'lined' },
    { base: '#efece2', rule: 'rgba(48, 86, 126, 0.14)', margin: null, mode: 'grid' },
    { base: '#f3e7ce', rule: 'rgba(92, 74, 48, 0.10)', margin: null, mode: 'sketch' },
    { base: '#f5efe4', rule: 'rgba(54, 72, 98, 0.18)', margin: null, mode: 'dots' },
  ];
  const st = stocks[index % stocks.length];

  ctx.fillStyle = st.base;
  ctx.fillRect(0, 0, s, s);

  // Subtle paper fiber grain & crumpled crease mottling
  let seed = 1337 + index * 911;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 650; i++) {
    const x = rand() * s;
    const y = rand() * s;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(84, 66, 42, 0.045)' : 'rgba(255, 252, 244, 0.14)';
    ctx.fillRect(x, y, 1 + rand() * 3, 1.2);
  }

  // Stock-specific ruling
  if (st.mode === 'lined') {
    ctx.strokeStyle = st.rule;
    ctx.lineWidth = 1.2;
    for (let y = 18; y < s; y += 22) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(s, y);
      ctx.stroke();
    }
    if (st.margin) {
      ctx.strokeStyle = st.margin;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(38, 0);
      ctx.lineTo(38, s);
      ctx.stroke();
    }
  } else if (st.mode === 'grid') {
    ctx.strokeStyle = st.rule;
    ctx.lineWidth = 1;
    for (let p = 16; p < s; p += 20) {
      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(s, p);
      ctx.moveTo(p, 0);
      ctx.lineTo(p, s);
      ctx.stroke();
    }
  } else if (st.mode === 'dots') {
    ctx.fillStyle = st.rule;
    for (let y = 16; y < s; y += 20) {
      for (let x = 16; x < s; x += 20) {
        ctx.fillRect(x, y, 2, 2);
      }
    }
  }

  // Pencil sketch lines / handwritten margin strokes
  ctx.strokeStyle = 'rgba(34, 30, 26, 0.22)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 8; i++) {
    const sy = 26 + i * 26;
    const sx = 24 + (i % 3) * 18;
    const len = 72 + rand() * 96;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(sx + len * 0.5, sy + (rand() - 0.5) * 6, sx + len, sy + (rand() - 0.5) * 4);
    ctx.stroke();
  }

  // Faint diagonal paper-fold crease marks
  ctx.strokeStyle = 'rgba(82, 66, 44, 0.14)';
  ctx.lineWidth = 1.2;
  for (let k = 0; k < 5; k++) {
    ctx.beginPath();
    ctx.moveTo(rand() * s, rand() * s);
    ctx.lineTo(rand() * s, rand() * s);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createDisplacedWadGeometry(THREE, seedIndex) {
  const geo = new THREE.IcosahedronGeometry(WAD_RADIUS, 2);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  const s = (seedIndex + 1) * 2.17;

  // Deterministic fold planes per wad for genuine faceted crumpled paper silhouettes
  const foldDirs = [
    new THREE.Vector3(Math.cos(s), 0.55, Math.sin(s)).normalize(),
    new THREE.Vector3(-Math.sin(s * 1.3), -0.45, Math.cos(s * 0.9)).normalize(),
    new THREE.Vector3(Math.cos(s * 0.6), -0.78, -Math.sin(s * 1.4)).normalize(),
  ];

  // Slight organic triaxial asymmetry per wad (rolls naturally like crumpled paper)
  const scaleX = 0.92 + ((seedIndex % 2) * 0.08);
  const scaleY = 0.86 + (((seedIndex + 1) % 3) * 0.04);
  const scaleZ = 0.94 - ((seedIndex % 2) * 0.06);

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const nx = v.x / WAD_RADIUS;
    const ny = v.y / WAD_RADIUS;
    const nz = v.z / WAD_RADIUS;

    // Sharp paper-crease ridge & pocket indentations
    const f1 = Math.sin(nx * 5.6 + s) * Math.cos(ny * 4.9 - s * 0.8);
    const f2 = Math.sin(nz * 6.8 + nx * 3.4 + s * 1.4);
    const creaseA = Math.abs(nx * foldDirs[0].x + ny * foldDirs[0].y + nz * foldDirs[0].z);
    const creaseB = Math.abs(nx * foldDirs[1].x + ny * foldDirs[1].y + nz * foldDirs[1].z);
    const creaseC = Math.abs(nx * foldDirs[2].x + ny * foldDirs[2].y + nz * foldDirs[2].z);
    const pinch = -0.10 * Math.exp(-creaseA * 5.5) + 0.09 * Math.exp(-creaseB * 4.8) - 0.08 * Math.exp(-creaseC * 5.2);

    const disp = clamp(0.92 + f1 * 0.14 + f2 * 0.09 + pinch, 0.72, 1.06);
    v.set(v.x * disp * scaleX, v.y * disp * scaleY, v.z * disp * scaleZ);
    // Keep max bounding radius strictly <= 0.235 so resting wads never clip unfolded sheet at y = 0.46
    const len = v.length();
    if (len > 0.232) v.multiplyScalar(0.232 / len);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

function createUnfoldedCreasedSheetGeometry(THREE) {
  const geo = new THREE.PlaneGeometry(SHEET_W, SHEET_H, 6, 8);
  const pos = geo.attributes.position;
  const count = pos.count;

  // Deterministic crumpled Z-relief heightfield (gentler in reading center, crisp creases in margins)
  for (let i = 0; i < count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const u = x / (SHEET_W * 0.5); // [-1, 1]
    const v = y / (SHEET_H * 0.5); // [-1, 1]
    const edgeWeight = clamp(Math.max(Math.abs(u), Math.abs(v)), 0, 1);
    const amp = lerp(0.009, 0.022, edgeWeight * edgeWeight);

    // Distinct faceted paper ridges & valleys matching crumpled sheet creases
    const ridge1 = Math.sin(u * 2.9 + v * 2.1 + 0.6) * 0.52;
    const ridge2 = Math.cos(u * 4.2 - v * 3.1 - 0.4) * 0.34;
    const foldDiag = Math.abs(u * 0.75 + v * 0.62 - 0.12) < 0.28 ? -0.26 : 0.14;
    const cornerCurl = (Math.abs(u) > 0.85 && Math.abs(v) > 0.85) ? 0.012 : 0;

    const z = (ridge1 + ridge2 + foldDiag) * amp + cornerCurl;
    pos.setZ(i, z);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();

  // Bake subtle geometric crease shading into vertex colors so MeshBasicMaterial (toneMapped: false)
  // retains true 3D ridge/valley lighting while locking reading-zone luminance to exact sRGB #f6f0e2!
  const norm = geo.attributes.normal;
  const colors = new Float32Array(count * 3);
  const lightDir = new THREE.Vector3(0.30, 0.36, 0.88).normalize();
  const nVec = new THREE.Vector3();

  for (let i = 0; i < count; i++) {
    nVec.fromBufferAttribute(norm, i).normalize();
    const ndl = clamp(nVec.dot(lightDir), 0, 1);
    const x = pos.getX(i);
    const y = pos.getY(i);
    const edge = Math.max(Math.abs(x / (SHEET_W * 0.5)), Math.abs(y / (SHEET_H * 0.5)));
    // Keep inner reading area nearly neutral (0.965..1.0) and give outer crumpled rim slightly richer shading
    const minShade = lerp(0.955, 0.915, edge * edge);
    const shade = clamp(minShade + (ndl - 0.72) * 0.32, minShade, 1.0);
    // Warm paper tint in valleys
    colors[i * 3] = shade;
    colors[i * 3 + 1] = shade * lerp(1.0, 0.992, 1 - shade);
    colors[i * 3 + 2] = shade * lerp(1.0, 0.976, 1 - shade);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeBoundingSphere();
  return geo;
}

function createUnfoldedBlankPaperTexture(THREE) {
  const W = 512;
  const H = 620;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');

  // Exact sRGB warm cream blank paper base (#f6f0e2) — ZERO printed text!
  ctx.fillStyle = '#f6f0e2';
  ctx.fillRect(0, 0, W, H);

  // Subtle matte paper tooth speckles
  let seed = 88421;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 2200; i++) {
    const x = rand() * W;
    const y = rand() * H;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(104, 84, 56, 0.028)' : 'rgba(255, 253, 248, 0.09)';
    ctx.fillRect(x, y, 1 + rand() * 2.5, 1.2);
  }

  // Subtle crumpled paper-fold shadow/highlight bands (unprinted blank paper memory)
  const creases = [
    [0, H * 0.28, W, H * 0.34],
    [0, H * 0.68, W, H * 0.62],
    [W * 0.34, 0, W * 0.29, H],
    [W * 0.71, 0, W * 0.76, H],
    [W * 0.08, 0, W * 0.94, H * 0.86],
    [W * 0.92, H * 0.14, W * 0.12, H],
  ];
  creases.forEach(([x1, y1, x2, y2], idx) => {
    ctx.save();
    ctx.strokeStyle = idx % 2 === 0 ? 'rgba(116, 94, 64, 0.075)' : 'rgba(98, 78, 52, 0.055)';
    ctx.lineWidth = idx < 4 ? 7 : 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 252, 244, 0.34)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x1 + 2.5, y1 + 2);
    ctx.lineTo(x2 + 2.5, y2 + 2);
    ctx.stroke();
    ctx.restore();
  });

  // Soft toasted aged edge vignette along the outer ~5% rim so crumpled paper edge reads tactile
  const topG = ctx.createLinearGradient(0, 0, 0, 26);
  topG.addColorStop(0, 'rgba(112, 88, 58, 0.14)');
  topG.addColorStop(1, 'rgba(112, 88, 58, 0.0)');
  ctx.fillStyle = topG;
  ctx.fillRect(0, 0, W, 26);

  const botG = ctx.createLinearGradient(0, H - 26, 0, H);
  botG.addColorStop(0, 'rgba(112, 88, 58, 0.0)');
  botG.addColorStop(1, 'rgba(112, 88, 58, 0.16)');
  ctx.fillStyle = botG;
  ctx.fillRect(0, H - 26, W, 26);

  const leftG = ctx.createLinearGradient(0, 0, 22, 0);
  leftG.addColorStop(0, 'rgba(112, 88, 58, 0.14)');
  leftG.addColorStop(1, 'rgba(112, 88, 58, 0.0)');
  ctx.fillStyle = leftG;
  ctx.fillRect(0, 0, 22, H);

  const rightG = ctx.createLinearGradient(W - 22, 0, W, 0);
  rightG.addColorStop(0, 'rgba(112, 88, 58, 0.0)');
  rightG.addColorStop(1, 'rgba(112, 88, 58, 0.15)');
  ctx.fillStyle = rightG;
  ctx.fillRect(W - 22, 0, 22, H);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createClipboardWoodTexture(THREE) {
  const w = 512;
  const h = 716;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  // Rich warm walnut-maple masonite backing board
  const baseG = ctx.createLinearGradient(0, 0, w, h);
  baseG.addColorStop(0, '#7c5130');
  baseG.addColorStop(0.45, '#91623d');
  baseG.addColorStop(1, '#684125');
  ctx.fillStyle = baseG;
  ctx.fillRect(0, 0, w, h);

  let seed = 77321;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Vertical warm wood grain fibers
  for (let i = 0; i < 86; i++) {
    const x0 = (i / 86) * w;
    const freq = 0.006 + rand() * 0.007;
    const phase = rand() * Math.PI * 2;
    ctx.strokeStyle = i % 3 === 0
      ? `rgba(42, 23, 10, ${0.12 + rand() * 0.12})`
      : `rgba(218, 174, 122, ${0.06 + rand() * 0.08})`;
    ctx.lineWidth = 0.9 + rand() * 2.4;
    ctx.beginPath();
    for (let y = 0; y <= h; y += 24) {
      const dx = Math.sin(y * freq + phase) * (3 + (i % 4) * 1.1);
      if (y === 0) ctx.moveTo(x0 + dx, y);
      else ctx.lineTo(x0 + dx, y);
    }
    ctx.stroke();
  }

  // Subtle chamfer edge burnish
  ctx.strokeStyle = 'rgba(28, 15, 7, 0.36)';
  ctx.lineWidth = 14;
  ctx.strokeRect(4, 4, w - 8, h - 8);
  ctx.strokeStyle = 'rgba(232, 192, 144, 0.14)';
  ctx.lineWidth = 2;
  ctx.strokeRect(14, 14, w - 28, h - 28);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createBrushedSteelTexture(THREE) {
  const s = 128;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, s, s);
  g.addColorStop(0, '#d7dde4');
  g.addColorStop(0.5, '#bcc4ce');
  g.addColorStop(1, '#cfd6de');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  for (let y = 0; y < s; y += 2) {
    ctx.fillStyle = y % 4 === 0 ? 'rgba(255, 255, 255, 0.18)' : 'rgba(42, 48, 56, 0.10)';
    ctx.fillRect(0, y, s, 1);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createClipboardBlankPaperTexture(THREE) {
  const W = 512;
  const H = 682;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');

  // Exact sRGB unprinted blank warm paper (#f8f5ec) — ZERO text so projected HTML has zero double-text!
  ctx.fillStyle = '#f8f5ec';
  ctx.fillRect(0, 0, W, H);

  // Subtle matte paper tooth
  let seed = 49157;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 1600; i++) {
    const x = rand() * W;
    const y = rand() * H;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(92, 76, 54, 0.022)' : 'rgba(255, 255, 255, 0.10)';
    ctx.fillRect(x, y, 1.5, 1.2);
  }

  // Realistic soft contact shadow cast by the 3D steel spring clamp onto the top clipped paper margin
  // Top of paper is z_local = -0.82, bottom of metal jaw is z_local = -0.665 (~8.4% from top edge)
  const jawShadow = ctx.createRadialGradient(W * 0.5, H * 0.06, 18, W * 0.5, H * 0.06, W * 0.34);
  jawShadow.addColorStop(0, 'rgba(32, 24, 16, 0.22)');
  jawShadow.addColorStop(0.55, 'rgba(32, 24, 16, 0.08)');
  jawShadow.addColorStop(1, 'rgba(32, 24, 16, 0.0)');
  ctx.fillStyle = jawShadow;
  ctx.fillRect(0, 0, W, H * 0.16);

  // Delicate outer paper rim shadow
  ctx.strokeStyle = 'rgba(92, 78, 58, 0.12)';
  ctx.lineWidth = 3;
  ctx.strokeRect(1.5, 1.5, W - 3, H - 3);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createRoundedBoardGeometry(THREE, w, h, totalDepth, radius = 0.085) {
  const hw = w / 2;
  const hh = h / 2;
  const r = Math.min(radius, hw * 0.4, hh * 0.4);
  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  shape.closePath();

  const bevelThickness = 0.005;
  const bevelSize = 0.007;
  const coreDepth = Math.max(0.01, totalDepth - bevelThickness * 2);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: coreDepth,
    bevelEnabled: true,
    bevelThickness,
    bevelSize,
    bevelSegments: 2,
    curveSegments: 8,
  });

  // Normalize UVs cleanly to [0, 1] across the board face
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const py = pos.getY(i);
    uv.setXY(i, clamp01((px + hw) / w), clamp01((py + hh) / h));
  }
  uv.needsUpdate = true;

  // Rotate flat onto XZ plane: shape +Y -> world -Z, extrusion +Z -> world +Y
  geo.rotateX(-Math.PI / 2);
  // Shift vertically so bottom bevel sits cleanly at y = 0 and top bevel at y = totalDepth
  geo.translate(0, bevelThickness, 0);
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

// =============================================================================
// Main Factory — createAct4Props3D(THREE, opts)
// =============================================================================

export function createAct4Props3D(THREE, opts = {}) {
  const isReducedMotion = typeof opts.isReducedMotion === 'function' ? opts.isReducedMotion : () => false;
  const onWadClick = typeof opts.onWadClick === 'function' ? opts.onWadClick : null;
  const onDirty = typeof opts.onDirty === 'function' ? opts.onDirty : null;

  const draftsList = Array.isArray(opts.drafts) && opts.drafts.length >= 4
    ? opts.drafts.slice(0, 4)
    : DEFAULT_DRAFTS;

  let wadsZone = {
    cx: opts.wadsZone?.cx ?? 4.25,
    cz: opts.wadsZone?.cz ?? 4.10,
    halfW: opts.wadsZone?.halfW ?? 0.95,
    halfH: opts.wadsZone?.halfH ?? 0.88,
  };

  let clipboardPos = {
    x: opts.clipboardPos?.x ?? 6.18,
    z: opts.clipboardPos?.z ?? 4.10,
    rotY: opts.clipboardPos?.rotY ?? -0.03,
  };

  const ownedTextures = [];
  let radialShadowTex = opts.radialShadowTex;
  if (!radialShadowTex) {
    radialShadowTex = createFallbackRadialShadow(THREE);
    ownedTextures.push(radialShadowTex);
  }
  let contactShadowTex = opts.contactShadowTex;
  if (!contactShadowTex) {
    contactShadowTex = createFallbackRectShadow(THREE);
    ownedTextures.push(contactShadowTex);
  }

  const root = new THREE.Group();
  root.name = 'station-04-act4-props';

  // ---------------------------------------------------------------------------
  // 1. 4 Real 3D Crumpled Paper Wads (Left Side, inside wadsZone)
  // ---------------------------------------------------------------------------
  const wadsGroup = new THREE.Group();
  wadsGroup.name = 'act4-crumpled-wads';
  root.add(wadsGroup);

  const wads = [];
  const wadClickMeshes = [];
  const baseShakeAmps = [2.6, 3.1, 2.8, 3.3];

  for (let i = 0; i < 4; i++) {
    const draft = draftsList[i] || DEFAULT_DRAFTS[i];
    const tex = createWadPaperTexture(THREE, i);
    ownedTextures.push(tex);

    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.94,
      metalness: 0.0,
      flatShading: true,
    });
    const geo = createDisplacedWadGeometry(THREE, i);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = `crumpled-wad-${draft.id}`;
    mesh.userData = { propId: 'scrapbook', wadId: draft.id, wadIndex: i };

    const holder = new THREE.Group();
    holder.name = `wad-holder-${i}`;

    // Soft baked radial shadow decal underneath wad (does NOT spin with rolling mesh!)
    const shMat = new THREE.MeshBasicMaterial({
      map: radialShadowTex,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    });
    const shadowMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 0.64), shMat);
    shadowMesh.rotation.x = -Math.PI / 2;
    shadowMesh.position.set(0.014, 0.003, 0.018);
    shadowMesh.renderOrder = 1;
    holder.add(shadowMesh);

    // Separate shakeGroup (transient quiver + lift Y) from mesh (accumulated rolling quaternion)
    const shakeGroup = new THREE.Group();
    shakeGroup.position.set(0, WAD_REST_Y, 0);
    shakeGroup.add(mesh);
    holder.add(shakeGroup);
    wadsGroup.add(holder);

    const initX = clamp(
      wadsZone.cx + DEFAULT_WAD_OFFSETS[i].dx,
      wadsZone.cx - Math.max(0.1, wadsZone.halfW - WAD_RADIUS),
      wadsZone.cx + Math.max(0.1, wadsZone.halfW - WAD_RADIUS)
    );
    const initZ = clamp(
      wadsZone.cz + DEFAULT_WAD_OFFSETS[i].dz,
      wadsZone.cz - Math.max(0.1, wadsZone.halfH - WAD_RADIUS),
      wadsZone.cz + Math.max(0.1, wadsZone.halfH - WAD_RADIUS)
    );

    const initQuat = new THREE.Quaternion().setFromEuler(
      new THREE.Euler(0.2 * (i - 1.5), (i * 1.17) - 0.5, 0.16 * (i % 2 ? 1 : -1))
    );
    mesh.quaternion.copy(initQuat);
    holder.position.set(initX, TABLE_Y, initZ);

    wads.push({
      id: draft.id,
      index: i,
      holder,
      shakeGroup,
      mesh,
      shadowMesh,
      shadowMat: shMat,
      x: initX,
      z: initZ,
      prevX: initX,
      prevZ: initZ,
      vx: 0,
      vz: 0,
      lift: 0,
      rollQuat: initQuat,
      phaseOffset: i * 0.55,
      shakeAmpDeg: baseShakeAmps[i],
      shakeAngleDeg: 0,
    });
    wadClickMeshes.push(mesh);
  }

  // ---------------------------------------------------------------------------
  // 2. Real 3D Unfolding Creased Paper Sheet (Over wadsZone)
  // ---------------------------------------------------------------------------
  const unfoldedGroup = new THREE.Group();
  unfoldedGroup.name = 'act4-unfolded-creased-sheet';
  unfoldedGroup.visible = false;
  root.add(unfoldedGroup);

  const unfoldedShadowMat = new THREE.MeshBasicMaterial({
    map: contactShadowTex,
    color: 0x090604,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
  });
  const unfoldedShadowMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(SHEET_W + 0.24, SHEET_H + 0.24),
    unfoldedShadowMat
  );
  unfoldedShadowMesh.rotation.x = -Math.PI / 2;
  unfoldedShadowMesh.position.set(0.02, -0.014, 0.025);
  unfoldedShadowMesh.renderOrder = 3;
  unfoldedGroup.add(unfoldedShadowMesh);

  // Flat-on-table sheet pivot: local +X right, local +Y screen UP (-Z world), local +Z UP (+Y world)
  const sheetPivot = new THREE.Group();
  sheetPivot.rotation.x = -Math.PI / 2;
  unfoldedGroup.add(sheetPivot);

  const blankSheetTex = createUnfoldedBlankPaperTexture(THREE);
  ownedTextures.push(blankSheetTex);

  const sheetGeo = createUnfoldedCreasedSheetGeometry(THREE);
  const sheetMat = new THREE.MeshBasicMaterial({
    map: blankSheetTex,
    vertexColors: true,
    toneMapped: false,
    side: THREE.DoubleSide,
  });
  const sheetMesh = new THREE.Mesh(sheetGeo, sheetMat);
  sheetMesh.name = 'act4-unfolded-sheet-mesh';
  sheetMesh.renderOrder = 4;
  sheetPivot.add(sheetMesh);

  // [TL, TR, BR, BL] corners strictly inset 0.07 from edges so 3D crumpled paper border stays visible
  const uHalfW = SHEET_W / 2 - SHEET_INSET;
  const uHalfH = SHEET_H / 2 - SHEET_INSET;
  const uTL = new THREE.Object3D();
  const uTR = new THREE.Object3D();
  const uBR = new THREE.Object3D();
  const uBL = new THREE.Object3D();
  uTL.position.set(-uHalfW, uHalfH, 0.024);
  uTR.position.set(uHalfW, uHalfH, 0.024);
  uBR.position.set(uHalfW, -uHalfH, 0.024);
  uBL.position.set(-uHalfW, -uHalfH, 0.024);
  sheetMesh.add(uTL, uTR, uBR, uBL);
  const unfoldedSheetCorners = [uTL, uTR, uBR, uBL];

  // ---------------------------------------------------------------------------
  // 3. Real 3D Wooden Clipboard + Brushed Steel Spring-Clamp Clip (Right Side)
  // ---------------------------------------------------------------------------
  const clipboardGroup = new THREE.Group();
  clipboardGroup.name = 'act4-wooden-clipboard';
  clipboardGroup.position.set(clipboardPos.x, TABLE_Y, clipboardPos.z);
  clipboardGroup.rotation.y = clipboardPos.rotY;
  root.add(clipboardGroup);

  const clipShadowMat = new THREE.MeshBasicMaterial({
    map: contactShadowTex,
    color: 0x090604,
    transparent: true,
    opacity: 0.76,
    depthWrite: false,
  });
  const clipShadowMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(BOARD_W + 0.30, BOARD_H + 0.30),
    clipShadowMat
  );
  clipShadowMesh.rotation.x = -Math.PI / 2;
  clipShadowMesh.position.set(0.022, 0.002, 0.026);
  clipShadowMesh.renderOrder = 1;
  clipboardGroup.add(clipShadowMesh);

  const boardWoodTex = createClipboardWoodTexture(THREE);
  ownedTextures.push(boardWoodTex);
  const boardWoodMat = new THREE.MeshStandardMaterial({
    map: boardWoodTex,
    roughness: 0.62,
    metalness: 0.04,
  });
  const boardGeo = createRoundedBoardGeometry(THREE, BOARD_W, BOARD_H, BOARD_DEPTH, 0.085);
  const boardMesh = new THREE.Mesh(boardGeo, boardWoodMat);
  boardMesh.name = 'clipboard-wood-board';
  boardMesh.userData = { propId: 'scrapbook', part: 'clipboard' };
  clipboardGroup.add(boardMesh);

  // Stacked slightly askew unprinted paper sheets clipped under the metal clamp (y = 0.052..0.068)
  const underSheetMat1 = new THREE.MeshStandardMaterial({ color: 0xe9e1d2, roughness: 0.92, metalness: 0.0 });
  const underSheetMat2 = new THREE.MeshStandardMaterial({ color: 0xf0eadb, roughness: 0.91, metalness: 0.0 });
  const topEdgeMat = new THREE.MeshStandardMaterial({ color: 0xf2ece0, roughness: 0.92, metalness: 0.0 });

  const sheetStack1 = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.006, 1.84), underSheetMat1);
  sheetStack1.position.set(0.015, 0.050, 0.105);
  sheetStack1.rotation.y = 0.022;
  clipboardGroup.add(sheetStack1);

  const sheetStack2 = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.006, 1.84), underSheetMat2);
  sheetStack2.position.set(-0.011, 0.057, 0.102);
  sheetStack2.rotation.y = -0.015;
  clipboardGroup.add(sheetStack2);

  const sheetStackTopBody = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.006, 1.84), topEdgeMat);
  sheetStackTopBody.position.set(0, 0.0635, 0.10);
  clipboardGroup.add(sheetStackTopBody);

  // Unprinted blank warm cream top sheet face (#f8f5ec, toneMapped: false -> zero double-text!)
  const clipPaperTex = createClipboardBlankPaperTexture(THREE);
  ownedTextures.push(clipPaperTex);
  const clipPaperMat = new THREE.MeshBasicMaterial({
    map: clipPaperTex,
    toneMapped: false,
  });
  const clipTopPaperFace = new THREE.Mesh(new THREE.PlaneGeometry(1.38, 1.84), clipPaperMat);
  clipTopPaperFace.rotation.x = -Math.PI / 2;
  clipTopPaperFace.position.set(0, 0.0675, 0.10);
  clipTopPaperFace.name = 'clipboard-blank-top-sheet';
  clipTopPaperFace.userData = { propId: 'scrapbook', part: 'clipboard' };
  clipboardGroup.add(clipTopPaperFace);

  // Detailed 100% real 3D Brushed Steel Spring-Clamp Clip (z_local around -0.99 to -0.665)
  const steelTex = createBrushedSteelTexture(THREE);
  ownedTextures.push(steelTex);
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xd5dce4,
    map: steelTex,
    roughness: 0.28,
    metalness: 0.84,
  });
  const steelDarkMat = new THREE.MeshStandardMaterial({
    color: 0x858e9a,
    roughness: 0.36,
    metalness: 0.86,
  });
  const rubberGripMat = new THREE.MeshStandardMaterial({
    color: 0x2a2f36,
    roughness: 0.72,
    metalness: 0.08,
  });

  const clipHardware = new THREE.Group();
  clipHardware.name = 'clipboard-steel-spring-clamp';
  clipboardGroup.add(clipHardware);

  // Steel base plate mounted onto wooden board
  const clipBasePlate = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.018, 0.20), steelMat);
  clipBasePlate.position.set(0, 0.055, -0.84);
  clipBasePlate.userData = { propId: 'scrapbook', part: 'clipboard' };
  clipHardware.add(clipBasePlate);

  // Left & right domed steel rivets on base plate
  const rivetGeo = new THREE.CylinderGeometry(0.022, 0.026, 0.016, 14);
  for (const sx of [-0.24, 0.24]) {
    const rivet = new THREE.Mesh(rivetGeo, steelDarkMat);
    rivet.position.set(sx, 0.068, -0.84);
    clipHardware.add(rivet);
  }

  // Hanging wire loop behind base plate
  const hangLoop = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.013, 10, 22, Math.PI), steelMat);
  hangLoop.rotation.x = -Math.PI / 2;
  hangLoop.position.set(0, 0.058, -0.92);
  clipHardware.add(hangLoop);

  // Riveted horizontal hinge barrel + torsion spring collars
  const hingeBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.56, 16), steelMat);
  hingeBarrel.rotation.z = Math.PI / 2;
  hingeBarrel.position.set(0, 0.084, -0.78);
  clipHardware.add(hingeBarrel);

  const springCollarGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.07, 14);
  springCollarGeo.rotateZ(Math.PI / 2);
  for (const sx of [-0.14, 0.14]) {
    const collar = new THREE.Mesh(springCollarGeo, steelDarkMat);
    collar.position.set(sx, 0.084, -0.78);
    clipHardware.add(collar);
  }

  // Arched upper thumb lever + side cheeks
  const thumbLever = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.012, 0.15), steelMat);
  thumbLever.position.set(0, 0.098, -0.875);
  thumbLever.rotation.x = -0.22;
  clipHardware.add(thumbLever);

  const leverNeck = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.014, 0.11), steelMat);
  leverNeck.position.set(0, 0.089, -0.76);
  leverNeck.rotation.x = 0.18;
  clipHardware.add(leverNeck);

  // Wide lower clamping jaw pressing cleanly onto top paper sheet (front edge strictly at z = -0.665)
  const clampJaw = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.015, 0.095), steelMat);
  clampJaw.position.set(0, 0.076, -0.715);
  clampJaw.rotation.x = 0.09;
  clampJaw.userData = { propId: 'scrapbook', part: 'clipboard' };
  clipHardware.add(clampJaw);

  // Crisp rubberized front pinch edge at z = -0.672..-0.665
  const clampLip = new THREE.Mesh(new THREE.BoxGeometry(0.60, 0.010, 0.014), rubberGripMat);
  clampLip.position.set(0, 0.072, CLIP_BOTTOM_LOCAL_Z - 0.007);
  clipHardware.add(clampLip);

  // Exact world-Z measurement anchor for bottom edge of 3D metal clip
  const clipBottomMarker = new THREE.Object3D();
  clipBottomMarker.position.set(0, 0.072, CLIP_BOTTOM_LOCAL_Z);
  clipboardGroup.add(clipBottomMarker);

  // [TL, TR, BR, BL] clipboardSheetCorners strictly BELOW 3D metal clip (z_local -0.61 to +0.96)
  const cTL = new THREE.Object3D();
  const cTR = new THREE.Object3D();
  const cBR = new THREE.Object3D();
  const cBL = new THREE.Object3D();
  cTL.position.set(-CLIP_SHEET_HALF_W, 0.070, CLIP_SHEET_TOP_LOCAL_Z);
  cTR.position.set(CLIP_SHEET_HALF_W, 0.070, CLIP_SHEET_TOP_LOCAL_Z);
  cBR.position.set(CLIP_SHEET_HALF_W, 0.070, CLIP_SHEET_BOTTOM_LOCAL_Z);
  cBL.position.set(-CLIP_SHEET_HALF_W, 0.070, CLIP_SHEET_BOTTOM_LOCAL_Z);
  clipboardGroup.add(cTL, cTR, cBR, cBL);
  const clipboardSheetCorners = [cTL, cTR, cBR, cBL];

  const clipboardClickMeshes = [boardMesh, clipTopPaperFace, clipBasePlate, clampJaw];

  // ---------------------------------------------------------------------------
  // State: Dragging, Physics, Quiver Bursts & Unfolding Sheet
  // ---------------------------------------------------------------------------
  const tablePlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -TABLE_Y);
  const rayHitPt = new THREE.Vector3();
  const rollAxis = new THREE.Vector3();
  const rollDeltaQuat = new THREE.Quaternion();
  const tmpWorldPosA = new THREE.Vector3();
  const tmpWorldPosB = new THREE.Vector3();

  let dragState = null;
  let userSettledInAct4 = false; // Allows 0 FPS idle sleep in Act 4 after user drags & wads settle
  let quiverBurstRemaining = 0;
  let quiverBurstElapsed = 0;

  let unfoldedWadId = null; // Public open wad ID (null when closed or closing)
  let animWadId = null; // Tracks wad source position during open & refold transitions
  let unfoldProgress = 0;
  let unfoldTarget = 0;
  let unfoldOriginX = wadsZone.cx;
  let unfoldOriginZ = wadsZone.cz;

  function getZoneBounds() {
    const safeX = Math.max(0.1, wadsZone.halfW - WAD_RADIUS);
    const safeZ = Math.max(0.1, wadsZone.halfH - WAD_RADIUS);
    return {
      minX: wadsZone.cx - safeX,
      maxX: wadsZone.cx + safeX,
      minZ: wadsZone.cz - safeZ,
      maxZ: wadsZone.cz + safeZ,
    };
  }

  function applyRollForDelta(wad, dx, dz) {
    const dist = Math.hypot(dx, dz);
    if (dist < 1e-5) return;
    // axis = cross(UP(0,1,0), dir(dx, 0, dz)) = (dz/dist, 0, -dx/dist)
    rollAxis.set(dz / dist, 0, -dx / dist);
    const angle = dist / WAD_RADIUS;
    rollDeltaQuat.setFromAxisAngle(rollAxis, angle);
    wad.rollQuat.premultiply(rollDeltaQuat).normalize();
    wad.mesh.quaternion.copy(wad.rollQuat);
  }

  function clampWadInsideZone(wad, bounceFactor = 0) {
    const b = getZoneBounds();
    if (wad.x < b.minX) {
      wad.x = b.minX;
      if (bounceFactor > 0 && wad.vx < 0) wad.vx = -wad.vx * bounceFactor;
    } else if (wad.x > b.maxX) {
      wad.x = b.maxX;
      if (bounceFactor > 0 && wad.vx > 0) wad.vx = -wad.vx * bounceFactor;
    }
    if (wad.z < b.minZ) {
      wad.z = b.minZ;
      if (bounceFactor > 0 && wad.vz < 0) wad.vz = -wad.vz * bounceFactor;
    } else if (wad.z > b.maxZ) {
      wad.z = b.maxZ;
      if (bounceFactor > 0 && wad.vz > 0) wad.vz = -wad.vz * bounceFactor;
    }
  }

  function resolvePairwiseCollisions(draggedIndex = -1, dragVx = 0, dragVz = 0) {
    const minDist = WAD_RADIUS * 2;
    let bumped = false;

    for (let iter = 0; iter < 3; iter++) {
      for (let i = 0; i < wads.length; i++) {
        for (let j = i + 1; j < wads.length; j++) {
          const a = wads[i];
          const b = wads[j];
          const dx = b.x - a.x;
          const dz = b.z - a.z;
          const dist = Math.hypot(dx, dz);
          if (dist >= minDist) continue;

          bumped = true;
          let nx;
          let nz;
          if (dist > 1e-4) {
            nx = dx / dist;
            nz = dz / dist;
          } else {
            const sp = Math.hypot(dragVx, dragVz);
            if (sp > 0.05) {
              nx = dragVx / sp;
              nz = dragVz / sp;
            } else {
              nx = 1;
              nz = 0;
            }
          }

          const pen = minDist - dist;
          const aDragged = i === draggedIndex;
          const bDragged = j === draggedIndex;

          if (aDragged) {
            b.x += nx * pen;
            b.z += nz * pen;
            clampWadInsideZone(b, 0.45);
            const relVn = (dragVx - b.vx) * nx + (dragVz - b.vz) * nz;
            const pushSpeed = clamp(Math.max(relVn, 0.55) * (1 + RESTITUTION) * 0.55, 0.45, 6.2);
            b.vx += nx * pushSpeed;
            b.vz += nz * pushSpeed;
          } else if (bDragged) {
            a.x -= nx * pen;
            a.z -= nz * pen;
            clampWadInsideZone(a, 0.45);
            const relVn = (a.vx - dragVx) * nx + (a.vz - dragVz) * nz;
            const pushSpeed = clamp(Math.max(relVn, 0.55) * (1 + RESTITUTION) * 0.55, 0.45, 6.2);
            a.vx -= nx * pushSpeed;
            a.vz -= nz * pushSpeed;
          } else {
            const halfPen = pen * 0.5;
            a.x -= nx * halfPen;
            a.z -= nz * halfPen;
            b.x += nx * halfPen;
            b.z += nz * halfPen;
            clampWadInsideZone(a, 0.45);
            clampWadInsideZone(b, 0.45);

            const rvn = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz;
            if (rvn < 0) {
              const imp = (-(1 + RESTITUTION) * rvn) * 0.5;
              a.vx -= nx * imp;
              a.vz -= nz * imp;
              b.vx += nx * imp;
              b.vz += nz * imp;
            }
          }
        }
      }
    }
    return bumped;
  }

  function applyUnfoldedSheetPose() {
    const p = clamp01(unfoldProgress);
    const visible = p > 0.005;
    unfoldedGroup.visible = visible;

    const e = easeOutCubic(p);
    const sx = lerp(0.20, 1.0, e);
    const sy = lerp(0.20, 1.0, e);
    const sz = lerp(2.2, 1.0, e); // Smoothly flattens crease exaggeration as it unfolds

    unfoldedGroup.position.set(
      lerp(unfoldOriginX, wadsZone.cx, e),
      lerp(TABLE_Y + WAD_REST_Y, SHEET_REST_Y, e),
      lerp(unfoldOriginZ, wadsZone.cz, e)
    );
    unfoldedGroup.rotation.y = lerp(0.22, -0.015, e);
    sheetPivot.scale.set(sx, sy, sz);
    unfoldedShadowMesh.scale.set(sx, sy, 1);
    unfoldedShadowMat.opacity = 0.56 * e;

    // Shrink/hide the clicked wad smoothly into the unfolding sheet so it feels like 1 continuous sheet
    for (let i = 0; i < wads.length; i++) {
      const w = wads[i];
      if (animWadId && w.id === animWadId && p > 0.005) {
        const wScale = Math.max(0.001, 1 - Math.min(1, p * 1.65));
        w.shakeGroup.scale.setScalar(wScale);
        w.holder.visible = p < 0.72;
      } else {
        const liftScale = 1 + w.lift * 0.04;
        w.shakeGroup.scale.setScalar(liftScale);
        w.holder.visible = true;
      }
    }
  }

  function syncWadVisuals() {
    for (let i = 0; i < wads.length; i++) {
      const w = wads[i];
      w.holder.position.set(w.x, TABLE_Y, w.z);
      w.shadowMesh.position.set(0.014 + w.lift * 0.045, 0.003, 0.018 + w.lift * 0.055);
      const shScale = 1 + w.lift * 0.16;
      w.shadowMesh.scale.set(shScale, shScale, 1);
      w.shadowMat.opacity = lerp(0.72, 0.42, w.lift);
    }
  }

  // ---------------------------------------------------------------------------
  // Public Pointer Drag / Flick / Click Handlers
  // ---------------------------------------------------------------------------
  function onPointerDown(raycaster, clientX, clientY, activeStation) {
    if (activeStation !== 'scrapbook' || unfoldedWadId !== null || unfoldProgress > 0.05) {
      return { handled: false, isDraggingWad: false };
    }
    if (!raycaster) return { handled: false, isDraggingWad: false };

    const hits = raycaster.intersectObjects(wadClickMeshes, false);
    if (!hits || hits.length === 0) {
      return { handled: false, isDraggingWad: false };
    }

    const wadIndex = hits[0].object.userData?.wadIndex;
    if (typeof wadIndex !== 'number' || !wads[wadIndex]) {
      return { handled: false, isDraggingWad: false };
    }

    const wad = wads[wadIndex];
    let grabOffsetX = 0;
    let grabOffsetZ = 0;
    if (raycaster.ray.intersectPlane(tablePlane, rayHitPt)) {
      grabOffsetX = wad.x - rayHitPt.x;
      grabOffsetZ = wad.z - rayHitPt.z;
    }

    wad.vx = 0;
    wad.vz = 0;
    const nowMs = performance.now();
    dragState = {
      wadIndex,
      grabOffsetX,
      grabOffsetZ,
      downClientX: clientX,
      downClientY: clientY,
      maxTravelPx: 0,
      lastMoveTs: nowMs,
      samples: [{ x: wad.x, z: wad.z, t: nowMs }],
    };

    onDirty?.();
    return { handled: true, isDraggingWad: true };
  }

  function onPointerMove(raycaster, clientX, clientY) {
    if (!dragState || !raycaster) return false;

    const wad = wads[dragState.wadIndex];
    const travel = Math.hypot(clientX - dragState.downClientX, clientY - dragState.downClientY);
    if (travel > dragState.maxTravelPx) dragState.maxTravelPx = travel;

    if (!raycaster.ray.intersectPlane(tablePlane, rayHitPt)) {
      return true;
    }

    const b = getZoneBounds();
    const targetX = clamp(rayHitPt.x + dragState.grabOffsetX, b.minX, b.maxX);
    const targetZ = clamp(rayHitPt.z + dragState.grabOffsetZ, b.minZ, b.maxZ);
    const dx = targetX - wad.x;
    const dz = targetZ - wad.z;
    const nowMs = performance.now();

    wad.x = targetX;
    wad.z = targetZ;

    if (Math.hypot(dx, dz) > 0.0012) {
      dragState.lastMoveTs = nowMs;
      dragState.samples.push({ x: wad.x, z: wad.z, t: nowMs });
      // Retain only recent samples within ~120ms for accurate flick velocity
      while (dragState.samples.length > 8 || (dragState.samples.length > 2 && nowMs - dragState.samples[0].t > 120)) {
        dragState.samples.shift();
      }
      applyRollForDelta(wad, dx, dz);
    }

    // Estimate live drag velocity for elastic collision impulses
    let dragVx = dx / 0.016;
    let dragVz = dz / 0.016;
    if (dragState.samples.length >= 2) {
      const first = dragState.samples[0];
      const last = dragState.samples[dragState.samples.length - 1];
      const spanSec = (last.t - first.t) / 1000;
      if (spanSec >= 0.008) {
        dragVx = clamp((last.x - first.x) / spanSec, -8, 8);
        dragVz = clamp((last.z - first.z) / spanSec, -8, 8);
      }
    }

    // Immediately resolve elastic wad-to-wad collisions as the user pushes into neighbors
    resolvePairwiseCollisions(dragState.wadIndex, dragVx, dragVz);
    for (let i = 0; i < wads.length; i++) {
      const w = wads[i];
      if (i !== dragState.wadIndex) {
        applyRollForDelta(w, w.x - w.prevX, w.z - w.prevZ);
      }
      w.prevX = w.x;
      w.prevZ = w.z;
    }

    syncWadVisuals();
    onDirty?.();
    return true;
  }

  function onPointerUp(clientX, clientY) {
    if (!dragState) return false;
    const state = dragState;
    dragState = null;

    const wad = wads[state.wadIndex];
    const cx = typeof clientX === 'number' ? clientX : state.downClientX;
    const cy = typeof clientY === 'number' ? clientY : state.downClientY;
    const travel = Math.max(state.maxTravelPx, Math.hypot(cx - state.downClientX, cy - state.downClientY));

    if (travel < CLICK_MAX_TRAVEL_PX) {
      wad.vx = 0;
      wad.vz = 0;
      onWadClick?.(wad.id);
      onDirty?.();
      return true;
    }

    userSettledInAct4 = true;
    const nowMs = performance.now();
    // 80ms stale-flick zeroing guard: holding still > 80ms before releasing produces 0 fling velocity
    if (nowMs - state.lastMoveTs > STALE_FLICK_MS) {
      wad.vx = 0;
      wad.vz = 0;
    } else {
      const recent = state.samples.filter((s) => nowMs - s.t <= STALE_FLICK_MS);
      if (recent.length >= 2) {
        const first = recent[0];
        const last = recent[recent.length - 1];
        const spanSec = (last.t - first.t) / 1000;
        if (spanSec >= 0.008) {
          const rawVx = ((last.x - first.x) / spanSec) * 0.85;
          const rawVz = ((last.z - first.z) / spanSec) * 0.85;
          const speed = Math.hypot(rawVx, rawVz);
          const maxFlick = 7.5;
          if (speed > maxFlick) {
            const k = maxFlick / speed;
            wad.vx = rawVx * k;
            wad.vz = rawVz * k;
          } else {
            wad.vx = rawVx;
            wad.vz = rawVz;
          }
        } else {
          wad.vx = 0;
          wad.vz = 0;
        }
      } else {
        wad.vx = 0;
        wad.vz = 0;
      }
    }

    onDirty?.();
    return true;
  }

  // ---------------------------------------------------------------------------
  // Unfold / Refold Creased 3D Paper Sheet Controls
  // ---------------------------------------------------------------------------
  function openWadSheet(wadId, { instant = false } = {}) {
    const match = wads.find((w) => w.id === wadId) || wads[0];
    if (!match) return;

    dragState = null;
    unfoldedWadId = match.id;
    animWadId = match.id;
    unfoldOriginX = match.x;
    unfoldOriginZ = match.z;
    unfoldTarget = 1;

    if (instant || isReducedMotion()) {
      unfoldProgress = 1;
      applyUnfoldedSheetPose();
      onDirty?.();
      return;
    }

    applyUnfoldedSheetPose();
    onDirty?.();
  }

  function closeWadSheet({ instant = false } = {}) {
    if (unfoldedWadId === null && unfoldProgress <= 0.001) return;
    const targetWad = wads.find((w) => w.id === (unfoldedWadId || animWadId));
    if (targetWad) {
      unfoldOriginX = targetWad.x;
      unfoldOriginZ = targetWad.z;
    }
    unfoldedWadId = null;
    unfoldTarget = 0;

    if (instant || isReducedMotion()) {
      unfoldProgress = 0;
      animWadId = null;
      applyUnfoldedSheetPose();
      onDirty?.();
      return;
    }

    onDirty?.();
  }

  function triggerQuiverBurst() {
    if (isReducedMotion()) return;
    quiverBurstRemaining = 0.56;
    quiverBurstElapsed = 0;
    onDirty?.();
  }

  function setLayout({ wadsZone: nextZone, clipboardPos: nextClip } = {}) {
    if (nextZone) {
      const oldCx = wadsZone.cx;
      const oldCz = wadsZone.cz;
      wadsZone = {
        cx: nextZone.cx ?? wadsZone.cx,
        cz: nextZone.cz ?? wadsZone.cz,
        halfW: nextZone.halfW ?? wadsZone.halfW,
        halfH: nextZone.halfH ?? wadsZone.halfH,
      };
      const shiftX = wadsZone.cx - oldCx;
      const shiftZ = wadsZone.cz - oldCz;
      for (let i = 0; i < wads.length; i++) {
        wads[i].x += shiftX;
        wads[i].z += shiftZ;
        clampWadInsideZone(wads[i], 0);
        wads[i].prevX = wads[i].x;
        wads[i].prevZ = wads[i].z;
      }
      unfoldOriginX += shiftX;
      unfoldOriginZ += shiftZ;
      syncWadVisuals();
      if (unfoldProgress > 0.005) applyUnfoldedSheetPose();
    }
    if (nextClip) {
      clipboardPos = {
        x: nextClip.x ?? clipboardPos.x,
        z: nextClip.z ?? clipboardPos.z,
        rotY: nextClip.rotY ?? clipboardPos.rotY,
      };
      clipboardGroup.position.set(clipboardPos.x, TABLE_Y, clipboardPos.z);
      clipboardGroup.rotation.y = clipboardPos.rotY;
    }
  }

  // ---------------------------------------------------------------------------
  // Frame Update (Returns true while animating/moving/shaking, false -> 0 FPS sleep)
  // ---------------------------------------------------------------------------
  function update(dt, nowSec, state = {}) {
    const stepDt = Math.min(0.05, Math.max(0.001, Number(dt) || 0.016));
    const sec = typeof nowSec === 'number' ? nowSec : performance.now() * 0.001;
    const activeStation = state.activeStation || 'scrapbook';
    const allowShake = Boolean(state.allowShake);
    const rm = isReducedMotion();

    // Reset post-drag sleep flag whenever visitor returns to Act 3 (Book) so wads invite again
    if (activeStation === 'notebook') {
      userSettledInAct4 = false;
    }

    let anyActive = false;

    // 1. Integrate 2D velocities with walnut-table friction damping
    const damp = Math.exp(-FRICTION_RATE * stepDt);
    const draggedIdx = dragState ? dragState.wadIndex : -1;
    if (dragState) anyActive = true;

    for (let i = 0; i < wads.length; i++) {
      const w = wads[i];
      if (i === draggedIdx) continue;
      const speed = Math.hypot(w.vx, w.vz);
      if (speed >= SLEEP_SPEED) {
        w.x += w.vx * stepDt;
        w.z += w.vz * stepDt;
        w.vx *= damp;
        w.vz *= damp;
        clampWadInsideZone(w, 0.55);
        if (Math.hypot(w.vx, w.vz) < SLEEP_SPEED) {
          w.vx = 0;
          w.vz = 0;
        } else {
          anyActive = true;
        }
      } else {
        w.vx = 0;
        w.vz = 0;
      }
    }

    // 2. Pairwise 2D elastic circle-to-circle collisions (restitution 0.72)
    if (resolvePairwiseCollisions(draggedIdx, 0, 0)) {
      for (let i = 0; i < wads.length; i++) {
        if (Math.hypot(wads[i].vx, wads[i].vz) >= SLEEP_SPEED) anyActive = true;
      }
    }

    // 3. Apply realistic rolling quaternion proportional to displacement
    for (let i = 0; i < wads.length; i++) {
      const w = wads[i];
      const dx = w.x - w.prevX;
      const dz = w.z - w.prevZ;
      if (Math.hypot(dx, dz) > 1e-5) {
        applyRollForDelta(w, dx, dz);
      }
      w.prevX = w.x;
      w.prevZ = w.z;
    }

    // 4. Smooth lift/drop Y animation + playful staggered quiver / coordinated burst
    let burstActive = false;
    if (quiverBurstRemaining > 0 && !rm) {
      quiverBurstRemaining = Math.max(0, quiverBurstRemaining - stepDt);
      quiverBurstElapsed += stepDt;
      burstActive = quiverBurstRemaining > 0;
      anyActive = true;
    } else if (rm) {
      quiverBurstRemaining = 0;
    }

    const periodicShakeActive =
      !rm &&
      allowShake &&
      !dragState &&
      unfoldedWadId === null &&
      unfoldProgress <= 0.005 &&
      !(activeStation === 'scrapbook' && userSettledInAct4);

    if (periodicShakeActive) {
      anyActive = true;
    }

    const liftRate = 1 - Math.exp(-18 * stepDt);
    for (let i = 0; i < wads.length; i++) {
      const w = wads[i];
      const liftTarget = i === draggedIdx ? 1 : 0;
      if (Math.abs(w.lift - liftTarget) > 0.003) {
        w.lift = rm ? liftTarget : lerp(w.lift, liftTarget, liftRate);
        if (Math.abs(w.lift - liftTarget) <= 0.003) w.lift = liftTarget;
        else anyActive = true;
      } else {
        w.lift = liftTarget;
      }

      let angleDeg = 0;
      let hopY = 0;

      if (!rm && i !== draggedIdx && w.lift < 0.05 && Math.hypot(w.vx, w.vz) < SLEEP_SPEED) {
        if (burstActive) {
          const localT = clamp01((quiverBurstElapsed - i * 0.04) / 0.44);
          if (localT > 0 && localT < 1) {
            const env = Math.sin(Math.PI * localT);
            angleDeg = Math.sin(localT * Math.PI * 6) * 3.4 * env;
            hopY = Math.abs(Math.sin(localT * Math.PI * 2)) * 0.022 * env;
          }
        } else if (periodicShakeActive) {
          // Staggered periodic quiver burst (~2.4-3.3 deg every ~2.2s, staggered by 0.55s)
          const cycle = (sec + w.phaseOffset) % 2.2;
          if (cycle < 0.54) {
            const u = cycle / 0.54;
            const env = Math.sin(Math.PI * u);
            angleDeg = Math.sin(u * Math.PI * 5) * w.shakeAmpDeg * env;
            hopY = Math.abs(Math.sin(u * Math.PI * 2)) * 0.015 * env;
          }
        }
      }

      w.shakeAngleDeg = +angleDeg.toFixed(3);
      const rad = (angleDeg * Math.PI) / 180;
      w.shakeGroup.rotation.set(rad * 0.65, rad, rad * 0.82);
      w.shakeGroup.position.y = WAD_REST_Y + w.lift * WAD_LIFT_DELTA + hopY;
    }

    // 5. Unfolded 3D creased paper sheet interpolation
    if (Math.abs(unfoldProgress - unfoldTarget) > 0.001) {
      const dur = unfoldTarget > unfoldProgress ? UNFOLD_DURATION_SEC : REFOLD_DURATION_SEC;
      const step = rm ? 1 : stepDt / dur;
      if (unfoldTarget > unfoldProgress) {
        unfoldProgress = Math.min(1, unfoldProgress + step);
      } else {
        unfoldProgress = Math.max(0, unfoldProgress - step);
        if (unfoldProgress <= 0.001) {
          unfoldProgress = 0;
          animWadId = null;
        }
      }
      applyUnfoldedSheetPose();
      if (Math.abs(unfoldProgress - unfoldTarget) > 0.001) {
        anyActive = true;
      }
    }

    syncWadVisuals();
    return anyActive;
  }

  function getDebugState() {
    root.updateMatrixWorld(true);
    clipBottomMarker.getWorldPosition(tmpWorldPosA);
    cTL.getWorldPosition(tmpWorldPosB);
    const tlZ = tmpWorldPosB.z;
    cTR.getWorldPosition(tmpWorldPosB);
    const trZ = tmpWorldPosB.z;
    const sheetTopWorldZ = (tlZ + trZ) * 0.5;

    return {
      wads: wads.map((w) => ({
        id: w.id,
        x: +w.x.toFixed(4),
        z: +w.z.toFixed(4),
        vx: +w.vx.toFixed(4),
        vz: +w.vz.toFixed(4),
        shakeAngleDeg: w.shakeAngleDeg,
      })),
      shakeAngles: wads.map((w) => w.shakeAngleDeg),
      unfoldedWadId,
      unfoldProgress: +unfoldProgress.toFixed(4),
      isDraggingWad: dragState !== null,
      clipboardClipBottomWorldZ: +tmpWorldPosA.z.toFixed(4),
      clipboardSheetTopWorldZ: +sheetTopWorldZ.toFixed(4),
    };
  }

  function dispose() {
    const geos = new Set();
    const mats = new Set();
    root.traverse((obj) => {
      if (obj.geometry && !geos.has(obj.geometry)) {
        geos.add(obj.geometry);
        obj.geometry.dispose();
      }
      if (obj.material) {
        const list = Array.isArray(obj.material) ? obj.material : [obj.material];
        list.forEach((m) => {
          if (!mats.has(m)) {
            mats.add(m);
            m.dispose();
          }
        });
      }
    });
    ownedTextures.forEach((t) => t.dispose());
  }

  syncWadVisuals();

  return {
    group: root,
    wadClickMeshes,
    clipboardClickMeshes,
    clipboardSheetCorners,
    unfoldedSheetCorners,
    setLayout,
    update,
    triggerQuiverBurst,
    onPointerDown,
    onPointerMove,
    onPointerUp,
    openWadSheet,
    closeWadSheet,
    isDraggingWad: () => dragState !== null,
    isUnfoldedOpen: () => unfoldedWadId !== null && unfoldTarget > 0,
    getOpenWadId: () => unfoldedWadId,
    getDebugState,
    dispose,
  };
}
