// Station 04 — Pre-Printed Unfolding 3D Crumpled Paper Wads (Real 2D OBB Prop Collisions, 1024x1240 Creased Sheet)
// + BIG Empty 3D Wooden Clipboard (3.05 x 3.75) with 4 Separate Draggable, Peel-Lifting, 3D Z-Stackable Taped Papers
// (ONE unique masking tape strip per paper) + Brushed-Steel Drafting Ruler & Matte-Black Fountain Pen props
// + Center-Screen 3D Paper Inspect Mode (both unfolded crumpled sheets & clipboard papers, ±7° cursor-following tilt)
// + Bounded Act 3 wad peek roll-in strictly ABOVE ink pad & stamper + roll-back to preBookPos on return to Act 4.
// Pure zero-build vanilla ES module taking `THREE` as first argument.
// Zero external CDNs, zero dynamic shadow maps (baked contact/radial decals only), 0 FPS idle sleep.

import { SCRAPBOOK_DRAFTS, EXPERIMENT_CLIPPINGS } from './desk-data.js';

const TABLE_Y = 0.012;
const DESK_RIM_HALF_X = 11.4;
const DESK_RIM_HALF_Z = 5.25;
const WAD_RADIUS = 0.24;
const WAD_REST_Y = 0.205;
const WAD_LIFT_DELTA = 0.08;
const RESTITUTION = 0.72;
const FRICTION_RATE = 5.4;
const SLEEP_SPEED = 0.004;
const CLICK_MAX_TRAVEL_PX = 7;
const STALE_FLICK_MS = 80;
const UNFOLD_DURATION_SEC = 0.56;
const REFOLD_DURATION_SEC = 0.36;
const INSPECT_DURATION_SEC = 0.32;
const INSPECT_MAX_TILT_RAD = (7 * Math.PI) / 180; // ±7 deg damped cursor tilt
const INSPECT_VIEWPORT_HEIGHT_RATIO = 0.64; // ~60-68% viewport height

// Book geometry mirror (strictly matching book-3d.js & world-scene.js)
const BOOK_POS_X = -2.55;
const BOOK_POS_Z = -0.35;
const BOOK_ANGLE_CW = (22.5 * Math.PI) / 180;
const BOOK_COS = Math.cos(BOOK_ANGLE_CW);
const BOOK_SIN = Math.sin(BOOK_ANGLE_CW);
const BOOK_ROT_Y = (-Math.PI / 2) - BOOK_ANGLE_CW;

// Unfolded creased paper dimensions (pre-printed 1024x1240 BEFORE unfoldProgress starts!)
const SHEET_W = 1.42;
const SHEET_H = 1.72;
const SHEET_REST_Y = 0.56; // Clears all resting/rolled crumpled wads underneath

// BIG Empty 3D Wooden Clipboard dimensions (Pass 4A/4B)
const BOARD_W = 3.05;
const BOARD_H = 3.75;
const BOARD_DEPTH = 0.058;
const BOARD_TOP_Y_LOCAL = BOARD_DEPTH; // World Y = TABLE_Y + BOARD_DEPTH = 0.070
const CLIP_BOTTOM_LOCAL_Z = -1.36;

// 4 Separate Re-Stickable, Physically 3D-Stackable Taped Experiment Papers (900x1100 each)
const PAPER_W = 1.24;
const PAPER_H = 1.50;
const PAPER_THICK = 0.004;
const PAPER_BASE_OFFSET_Y = 0.010;
const PAPER_STACK_STEP_Y = 0.016;
const PAPER_DRAG_LIFT_Y = 0.095;
const PAPER_OVERHANG = 0.24;

// ONE unique masking tape strip per clipboard paper (distinct handmade placement & angle!)
const PAPER_TAPE_SPECS = [
  { x: 0.0, z: -PAPER_H * 0.498, angleDeg: -3 },            // 01 Sandbox: top-center, -3°
  { x: PAPER_W * 0.39, z: -PAPER_H * 0.455, angleDeg: 28 }, // 02 Cyber Defender: diagonal top-right, +28°
  { x: -PAPER_W * 0.39, z: -PAPER_H * 0.455, angleDeg: -24 }, // 03 DevPath: diagonal top-left, -24°
  { x: PAPER_W * 0.14, z: -PAPER_H * 0.498, angleDeg: 6 },  // 04 Art Gallery: off-center top-right, +6°
];

const DEFAULT_WADS_ZONE = {
  cx: -1.25,
  cz: 2.18,
  halfX: 0.74,
  halfZ: 0.68,
};

// Act 3 peek zone strictly ABOVE ink pad (local 2.38, 0.28) & stamper (2.38, -0.20)
const DEFAULT_PEEK_ZONE = {
  cx: -2.68,
  cz: 2.25,
  radius: 0.42,
};

const DEFAULT_CLIPBOARD_POS = {
  x: -1.78,
  z: 4.48,
  rotY: (-Math.PI / 2) - 0.09,
};

const DEFAULT_MAIL_POS = {
  x: 1.38,
  z: 1.15,
};

// Initial offsets in world (+X = screen up, +Z = screen right) around wadsZone (-1.25, +2.18)
const DEFAULT_WAD_OFFSETS = [
  { dx: 0.22, dz: -0.30 },
  { dx: 0.20, dz: 0.18 },
  { dx: -0.22, dz: -0.20 },
  { dx: -0.24, dz: 0.20 },
];

// Relaxed 2x2 layout below steel clip (z_local = -1.36) on bigger 3.05 x 3.75 wooden clipboard
const HOME_PAPER_LAYOUT = [
  { x: -0.68, z: -0.44, rotY: -0.048 }, // 01 Sandbox
  { x: 0.68, z: -0.44, rotY: 0.042 },   // 02 Cyber Defender
  { x: -0.68, z: 1.10, rotY: 0.036 },   // 03 DevPath
  { x: 0.68, z: 1.10, rotY: -0.046 },   // 04 Art Gallery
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

function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawWrappedLines(ctx, text, x, y, maxW, lineH, maxLines = 4) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  let line = '';
  let cy = y;
  let count = 0;
  for (let i = 0; i < words.length; i++) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(test).width > maxW && line) {
      if (count === maxLines - 1) {
        ctx.fillText(`${line}…`, x, cy);
        return cy + lineH;
      }
      ctx.fillText(line, x, cy);
      line = words[i];
      cy += lineH;
      count += 1;
    } else {
      line = test;
    }
  }
  if (line && count < maxLines) {
    ctx.fillText(line, x, cy);
    cy += lineH;
  }
  return cy;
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
  [
    { inset: 14, alpha: 0.14 },
    { inset: 26, alpha: 0.22 },
    { inset: 40, alpha: 0.32 },
  ].forEach(({ inset, alpha }) => {
    ctx.fillStyle = `rgba(8, 5, 3, ${alpha})`;
    roundRectPath(ctx, inset, inset, size - inset * 2, size - inset * 2, 16);
    ctx.fill();
  });
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

// =============================================================================
// Procedural Paper, Wood, Masking Tape & Brushed Steel Textures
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
      for (let x = 16; x < s; x += 20) ctx.fillRect(x, y, 2, 2);
    }
  }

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

  const foldDirs = [
    new THREE.Vector3(Math.cos(s), 0.55, Math.sin(s)).normalize(),
    new THREE.Vector3(-Math.sin(s * 1.3), -0.45, Math.cos(s * 0.9)).normalize(),
    new THREE.Vector3(Math.cos(s * 0.6), -0.78, -Math.sin(s * 1.4)).normalize(),
  ];

  const scaleX = 0.92 + ((seedIndex % 2) * 0.08);
  const scaleY = 0.86 + (((seedIndex + 1) % 3) * 0.04);
  const scaleZ = 0.94 - ((seedIndex % 2) * 0.06);

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const nx = v.x / WAD_RADIUS;
    const ny = v.y / WAD_RADIUS;
    const nz = v.z / WAD_RADIUS;

    const f1 = Math.sin(nx * 5.6 + s) * Math.cos(ny * 4.9 - s * 0.8);
    const f2 = Math.sin(nz * 6.8 + nx * 3.4 + s * 1.4);
    const creaseA = Math.abs(nx * foldDirs[0].x + ny * foldDirs[0].y + nz * foldDirs[0].z);
    const creaseB = Math.abs(nx * foldDirs[1].x + ny * foldDirs[1].y + nz * foldDirs[1].z);
    const creaseC = Math.abs(nx * foldDirs[2].x + ny * foldDirs[2].y + nz * foldDirs[2].z);
    const pinch = -0.10 * Math.exp(-creaseA * 5.5) + 0.09 * Math.exp(-creaseB * 4.8) - 0.08 * Math.exp(-creaseC * 5.2);

    const disp = clamp(0.92 + f1 * 0.14 + f2 * 0.09 + pinch, 0.72, 1.06);
    v.set(v.x * disp * scaleX, v.y * disp * scaleY, v.z * disp * scaleZ);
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
  // Genuine 12x14 subdivided mesh deformed across unfoldProgress in [0, 1]
  const geo = new THREE.PlaneGeometry(SHEET_W, SHEET_H, 12, 14);
  const pos = geo.attributes.position;
  const count = pos.count;

  const restX = new Float32Array(count);
  const restY = new Float32Array(count);
  const flatZ = new Float32Array(count);
  const crumpX = new Float32Array(count);
  const crumpY = new Float32Array(count);
  const crumpZ = new Float32Array(count);
  const cornerDelay = new Float32Array(count);
  const cornerCurlSign = new Float32Array(count);
  const edgeFactor = new Float32Array(count);

  const halfW = SHEET_W * 0.5;
  const halfH = SHEET_H * 0.5;

  for (let i = 0; i < count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const u = x / halfW; // -1 .. +1
    const v = y / halfH; // -1 .. +1
    const rNorm = Math.hypot(u, v) / Math.SQRT2;
    const edgeW = clamp01(Math.max(Math.abs(u), Math.abs(v)));

    restX[i] = x;
    restY[i] = y;
    edgeFactor[i] = edgeW;

    // Resting lightly creased sheet topography
    const amp = lerp(0.008, 0.020, edgeW * edgeW);
    const ridge1 = Math.sin(u * 2.9 + v * 2.1 + 0.6) * 0.50;
    const ridge2 = Math.cos(u * 4.2 - v * 3.1 - 0.4) * 0.34;
    const foldDiag = Math.abs(u * 0.75 + v * 0.62 - 0.12) < 0.28 ? -0.24 : 0.14;
    const restCorner = (Math.abs(u) > 0.85 && Math.abs(v) > 0.85) ? 0.011 : 0;
    flatZ[i] = (ridge1 + ridge2 + foldDiag) * amp + restCorner;

    // Crumpled 3D star/accordion pocket at t = 0
    const ang = Math.atan2(v, u);
    const starPinch = 0.20 + 0.075 * Math.cos(ang * 5.0 + 0.4) + 0.045 * Math.sin(u * 4.2 - v * 3.6);
    const radialScale = clamp(starPinch, 0.13, 0.30);
    crumpX[i] = x * radialScale + Math.sin(v * 5.2 + u * 3.1) * 0.032;
    crumpY[i] = y * radialScale + Math.cos(u * 4.8 - v * 3.5) * 0.032;
    const ridgePeak =
      Math.abs(Math.sin(u * 3.4 + v * 2.8 + 0.3)) * 0.16 +
      Math.abs(Math.cos(u * 2.6 - v * 3.8 - 0.5)) * 0.12;
    crumpZ[i] = 0.05 + ridgePeak + edgeW * 0.14;

    // Asynchronous staggered per-corner uncurl delays (BL -> TR -> TL -> BR)
    let qDelay = 0.0;
    if (u < 0 && v < 0) qDelay = 0.0;
    else if (u >= 0 && v >= 0) qDelay = 0.065;
    else if (u < 0 && v >= 0) qDelay = 0.13;
    else qDelay = 0.195;
    cornerDelay[i] = qDelay * rNorm;
    cornerCurlSign[i] = (u * v >= 0 ? 1 : -1) * 0.12;
  }

  // Soft base vertex colors kept gentle so dynamic lamp normals sparkle across active creases
  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const shade = lerp(0.985, 0.945, edgeFactor[i] * edgeFactor[i]);
    colors[i * 3] = shade;
    colors[i * 3 + 1] = shade * 0.996;
    colors[i * 3 + 2] = shade * 0.985;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  geo.userData.origami = {
    restX,
    restY,
    flatZ,
    crumpX,
    crumpY,
    crumpZ,
    cornerDelay,
    cornerCurlSign,
    edgeFactor,
  };

  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

function updateUnfoldedSheetVertices(geo, progress) {
  const data = geo?.userData?.origami;
  if (!data) return 0;
  const { restX, restY, flatZ, crumpX, crumpY, crumpZ, cornerDelay, cornerCurlSign, edgeFactor } = data;
  const pos = geo.attributes.position;
  const t = clamp01(progress);

  // Stage A (0..0.55): core folds expand outward while outer corners curl strongly +Z toward camera
  // Stage B (0.55..1.0): 4 corners uncurl asynchronously with spring ease into lightly creased sheet
  const coreT = clamp01(t / 0.55);
  const coreEase = easeOutCubic(coreT);
  const foldEnvelope = Math.sin(Math.PI * Math.min(1, t * 1.0));
  const halfW = SHEET_W * 0.5;
  const halfH = SHEET_H * 0.5;

  let maxZ = -Infinity;

  for (let i = 0; i < pos.count; i++) {
    const rx = restX[i];
    const ry = restY[i];
    const fz = flatZ[i];
    const edgeW = edgeFactor[i];
    const delay = cornerDelay[i];

    // Staggered per-vertex settle progress in Stage B
    const cornerStart = 0.42 + delay * 0.55;
    const cornerSpan = 0.58 - delay * 0.55;
    const cornerRaw = clamp01((t - cornerStart) / Math.max(0.18, cornerSpan));
    const cornerSettle = 1 - Math.pow(1 - cornerRaw, 3);

    // Horizontal expansion: inner core opens faster than outer corners (inward-folded pocket)
    const expBlend = lerp(coreEase, cornerSettle, edgeW * 0.72);
    const x = lerp(crumpX[i], rx, expBlend);
    const y = lerp(crumpY[i], ry, expBlend);

    // Out-of-plane 3D ridge & corner curl toward +Z (peaks clearly > 0.16..0.34 around t=0.35!)
    const u = rx / halfW;
    const v = ry / halfH;
    const cornerCurl =
      Math.pow(edgeW, 1.75) *
      (1 - cornerSettle) *
      (0.28 + 0.14 * Math.sin(Math.PI * coreT));
    const diagAccordion =
      Math.sin((u * 3.1 + v * 2.4) * (1.2 - 0.25 * t)) *
      foldEnvelope *
      (0.065 + 0.055 * edgeW);
    const twistWave = cornerCurlSign[i] * foldEnvelope * edgeW * (1 - cornerSettle);
    const zBase = lerp(crumpZ[i], fz, cornerSettle);
    const z = zBase + cornerCurl + diagAccordion + twistWave;

    pos.setXYZ(i, x, y, z);
    if (z > maxZ) maxZ = z;
  }

  pos.needsUpdate = true;
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return Number.isFinite(maxZ) ? maxZ : 0;
}

function createUnfoldedSheetCanvasBundle(THREE, maxAniso) {
  const W = 1024;
  const H = 1240;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;

  const refoldRectPx = { x0: W - 210, y0: 56, x1: W - 56, y1: 126 };
  const actionRectPx = { x0: 56, y0: H - 148, x1: 452, y1: H - 64 };

  const pxToUv = (r) => ({
    uMin: r.x0 / W,
    uMax: r.x1 / W,
    vMin: 1 - r.y1 / H,
    vMax: 1 - r.y0 / H,
  });

  function paintDraft(draft, loadedImg = null) {
    // Warm crumpled stationery paper base
    ctx.fillStyle = '#F6F0E2';
    ctx.fillRect(0, 0, W, H);

    // Subtle matte paper tooth speckles
    let seed = 88421;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < 2400; i++) {
      const x = rand() * W;
      const y = rand() * H;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(104, 84, 56, 0.025)' : 'rgba(255, 253, 248, 0.09)';
      ctx.fillRect(x, y, 1 + rand() * 3, 1.5);
    }

    // Folded paper crease bands across the sheet
    const creases = [
      [0, H * 0.31, W, H * 0.36],
      [0, H * 0.67, W, H * 0.62],
      [W * 0.35, 0, W * 0.30, H],
      [W * 0.72, 0, W * 0.76, H],
    ];
    creases.forEach(([x1, y1, x2, y2], idx) => {
      ctx.save();
      ctx.strokeStyle = idx % 2 === 0 ? 'rgba(116, 94, 64, 0.08)' : 'rgba(98, 78, 52, 0.06)';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 252, 244, 0.36)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(x1 + 4, y1 + 3);
      ctx.lineTo(x2 + 4, y2 + 3);
      ctx.stroke();
      ctx.restore();
    });

    // Subtle aged edge rim
    ctx.strokeStyle = 'rgba(96, 76, 50, 0.18)';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, W - 8, H - 8);

    if (!draft) {
      tex.needsUpdate = true;
      return;
    }

    const pad = 56;
    const cw = W - pad * 2;

    // Header: Tag + Title + Refold Pill Button
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#B8322A';
    ctx.font = '600 22px "IBM Plex Mono", Consolas, monospace';
    ctx.fillText(draft.tag || 'FIELD DRAFT', pad, 56);

    ctx.fillStyle = '#181A1F';
    ctx.font = '700 62px "Newsreader", Georgia, serif';
    ctx.fillText(draft.title || 'Draft', pad, 92);

    // Refold UV Pill Button
    roundRectPath(ctx, refoldRectPx.x0, refoldRectPx.y0, refoldRectPx.x1 - refoldRectPx.x0, refoldRectPx.y1 - refoldRectPx.y0, 12);
    ctx.fillStyle = '#E4D0AE';
    ctx.fill();
    ctx.strokeStyle = '#181A1F';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#181A1F';
    ctx.font = '600 24px "IBM Plex Mono", Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Refold', (refoldRectPx.x0 + refoldRectPx.x1) / 2, (refoldRectPx.y0 + refoldRectPx.y1) / 2);

    // Header rule
    ctx.fillStyle = 'rgba(24, 26, 31, 0.24)';
    ctx.fillRect(pad, 178, cw, 3);

    let cursorY = 210;

    // Screenshot area (Audiary has real device capture!)
    if (draft.image) {
      const boxH = 440;
      ctx.fillStyle = '#15171C';
      roundRectPath(ctx, pad, cursorY, cw, boxH, 10);
      ctx.fill();

      if (loadedImg && loadedImg.complete && loadedImg.naturalWidth > 0) {
        ctx.save();
        roundRectPath(ctx, pad, cursorY, cw, boxH, 10);
        ctx.clip();
        const nr = loadedImg.naturalWidth / loadedImg.naturalHeight;
        const br = cw / boxH;
        let dw = cw;
        let dh = boxH;
        if (nr > br) dh = cw / nr;
        else dw = boxH * nr;
        ctx.drawImage(loadedImg, pad + (cw - dw) / 2, cursorY + (boxH - dh) / 2, dw, dh);
        ctx.restore();
      } else {
        ctx.fillStyle = '#DFD2BA';
        ctx.font = '600 24px "IBM Plex Mono", Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${draft.title} · Loading preview`, W / 2, cursorY + boxH / 2);
      }

      ctx.strokeStyle = 'rgba(24, 26, 31, 0.22)';
      ctx.lineWidth = 2;
      roundRectPath(ctx, pad, cursorY, cw, boxH, 10);
      ctx.stroke();

      cursorY += boxH + 34;
    } else {
      // Honest architectural stamp panel for drafts without device capture
      const boxH = 260;
      ctx.fillStyle = 'rgba(31, 78, 163, 0.06)';
      roundRectPath(ctx, pad, cursorY, cw, boxH, 10);
      ctx.fill();
      ctx.strokeStyle = 'rgba(31, 78, 163, 0.28)';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillStyle = '#1F4EA3';
      ctx.font = '600 21px "IBM Plex Mono", Consolas, monospace';
      ctx.fillText(draft.wadLabel || 'ARCHIVED NOTE', pad + 28, cursorY + 30);

      ctx.fillStyle = '#181A1F';
      ctx.font = '700 36px "Newsreader", Georgia, serif';
      ctx.fillText(draft.title, pad + 28, cursorY + 72);

      ctx.fillStyle = '#434A54';
      ctx.font = '400 24px "IBM Plex Sans", system-ui, sans-serif';
      drawWrappedLines(ctx, draft.note || '', pad + 28, cursorY + 132, cw - 56, 34, 3);

      cursorY += boxH + 38;
    }

    // Summary paragraph
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#242931';
    ctx.font = '400 31px "IBM Plex Sans", system-ui, sans-serif';
    cursorY = drawWrappedLines(ctx, draft.summary || '', pad, cursorY, cw, 44, 4);

    // Verification note callout
    cursorY += 22;
    ctx.fillStyle = 'rgba(24, 26, 31, 0.055)';
    ctx.fillRect(pad, cursorY, cw, 92);
    ctx.fillStyle = '#1F4EA3';
    ctx.fillRect(pad, cursorY, 7, 92);

    ctx.fillStyle = '#434A54';
    ctx.font = '500 23px "IBM Plex Mono", Consolas, monospace';
    drawWrappedLines(ctx, draft.note || '', pad + 24, cursorY + 18, cw - 40, 32, 2);

    // Bottom divider + Action UV Pill Button
    ctx.save();
    ctx.strokeStyle = 'rgba(24, 26, 31, 0.24)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.moveTo(pad, H - 178);
    ctx.lineTo(W - pad, H - 178);
    ctx.stroke();
    ctx.restore();

    roundRectPath(ctx, actionRectPx.x0, actionRectPx.y0, actionRectPx.x1 - actionRectPx.x0, actionRectPx.y1 - actionRectPx.y0, 12);
    ctx.fillStyle = '#181A1F';
    ctx.fill();
    ctx.fillStyle = '#F4ECD8';
    ctx.font = '600 26px "IBM Plex Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const actionLabel = draft.repoUrl ? 'View repository ↗' : 'Ask via Airmail →';
    ctx.fillText(actionLabel, (actionRectPx.x0 + actionRectPx.x1) / 2, (actionRectPx.y0 + actionRectPx.y1) / 2);

    tex.needsUpdate = true;
  }

  return {
    tex,
    paintDraft,
    refoldUv: pxToUv(refoldRectPx),
    actionUv: pxToUv(actionRectPx),
  };
}

function createClipboardWoodTexture(THREE, maxAniso) {
  const w = 1024;
  const h = 1320;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  // Rich warm maple-walnut board contrasting cleanly against darker studio desk
  const baseG = ctx.createLinearGradient(0, 0, w, h);
  baseG.addColorStop(0, '#8A5B37');
  baseG.addColorStop(0.45, '#A06D44');
  baseG.addColorStop(1, '#714728');
  ctx.fillStyle = baseG;
  ctx.fillRect(0, 0, w, h);

  let seed = 77321;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 140; i++) {
    const x0 = (i / 140) * w;
    const freq = 0.004 + rand() * 0.005;
    const phase = rand() * Math.PI * 2;
    ctx.strokeStyle = i % 3 === 0
      ? `rgba(42, 23, 10, ${0.12 + rand() * 0.13})`
      : `rgba(232, 188, 134, ${0.07 + rand() * 0.09})`;
    ctx.lineWidth = 1.2 + rand() * 3.4;
    ctx.beginPath();
    for (let y = 0; y <= h; y += 32) {
      const dx = Math.sin(y * freq + phase) * (5 + (i % 4) * 1.6);
      if (y === 0) ctx.moveTo(x0 + dx, y);
      else ctx.lineTo(x0 + dx, y);
    }
    ctx.stroke();
  }

  // Subtle chamfer edge burnish
  ctx.strokeStyle = 'rgba(28, 15, 7, 0.36)';
  ctx.lineWidth = 24;
  ctx.strokeRect(8, 8, w - 16, h - 16);
  ctx.strokeStyle = 'rgba(238, 198, 148, 0.16)';
  ctx.lineWidth = 4;
  ctx.strokeRect(24, 24, w - 48, h - 48);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

function createBrushedSteelTexture(THREE) {
  const s = 128;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, s, s);
  g.addColorStop(0, '#a8b1bc');
  g.addColorStop(0.5, '#86909c');
  g.addColorStop(1, '#9ca5b1');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  for (let y = 0; y < s; y += 2) {
    ctx.fillStyle = y % 4 === 0 ? 'rgba(255, 255, 255, 0.10)' : 'rgba(30, 36, 44, 0.16)';
    ctx.fillRect(0, y, s, 1);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMaskingTapeTexture(THREE) {
  const w = 128;
  const h = 48;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#e5d6b2';
  ctx.fillRect(0, 0, w, h);

  for (let x = 0; x < w; x += 3) {
    ctx.fillStyle = x % 6 === 0 ? 'rgba(255, 252, 240, 0.22)' : 'rgba(138, 114, 76, 0.10)';
    ctx.fillRect(x, 0, 1.5, h);
  }
  ctx.strokeStyle = 'rgba(110, 90, 56, 0.25)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(0.75, 0.75, w - 1.5, h - 1.5);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createDraftingRulerTexture(THREE, maxAniso) {
  const W = 1024;
  const H = 144;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');

  // Brushed stainless drafting steel gradient
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0.0, '#A5AEB8');
  g.addColorStop(0.42, '#C8CFD7');
  g.addColorStop(0.70, '#96A0AB');
  g.addColorStop(1.0, '#B2BAC4');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  for (let y = 0; y < H; y += 2) {
    ctx.fillStyle = y % 4 === 0 ? 'rgba(255,255,255,0.09)' : 'rgba(24,28,36,0.10)';
    ctx.fillRect(0, y, W, 1);
  }

  // Etched metric mm/cm ticks along top edge
  ctx.strokeStyle = '#1E232B';
  const padX = 28;
  const span = W - padX * 2;
  const totalMm = 180;
  for (let mm = 0; mm <= totalMm; mm++) {
    const x = padX + (mm / totalMm) * span;
    const isCm = mm % 10 === 0;
    const isHalf = mm % 5 === 0;
    const len = isCm ? 38 : isHalf ? 26 : 16;
    ctx.lineWidth = isCm ? 2.4 : 1.3;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, len);
    ctx.stroke();

    if (isCm && mm <= 180) {
      ctx.fillStyle = '#1E232B';
      ctx.font = '700 22px "IBM Plex Mono", Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(String(mm / 10), x, 42);
    }
  }

  ctx.fillStyle = 'rgba(30, 35, 43, 0.72)';
  ctx.font = '600 18px "IBM Plex Mono", Consolas, monospace';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'bottom';
  ctx.fillText('ENUHRI DRAFTING · STEEL · 18 CM', W - 34, H - 14);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

function createTapedPaperCanvasBundle(THREE, item, index, tapeSpec, maxAniso) {
  const W = 900;
  const H = 1100;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;

  const openRectPx = { x0: 52, y0: H - 140, x1: 426, y1: H - 50 };
  const repoRectPx = { x0: 458, y0: H - 140, x1: W - 52, y1: H - 50 };

  const pxToUv = (r) => ({
    uMin: r.x0 / W,
    uMax: r.x1 / W,
    vMin: 1 - r.y1 / H,
    vMax: 1 - r.y0 / H,
  });

  function paint(img = null, isTopHovered = false) {
    // Warm cotton cardstock base
    ctx.fillStyle = '#F9F6EE';
    ctx.fillRect(0, 0, W, H);

    // Subtle paper tooth
    let seed = 4201 + index * 317;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < 1650; i++) {
      const px = rand() * W;
      const py = rand() * H;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(92, 76, 54, 0.025)' : 'rgba(255, 255, 255, 0.12)';
      ctx.fillRect(px, py, 2, 1.5);
    }

    // Subtle single tape shadow matching this paper's unique handmade strip placement
    const txRatio = ((tapeSpec?.x ?? 0) / PAPER_W) + 0.5;
    const tzRatio = ((tapeSpec?.z ?? (-PAPER_H * 0.498)) / PAPER_H) + 0.5;
    const sx = clamp(txRatio * W, 80, W - 80);
    const sy = clamp(tzRatio * H, 16, 120);
    const tSh = ctx.createRadialGradient(sx, sy + 18, 12, sx, sy + 18, 145);
    tSh.addColorStop(0, 'rgba(64, 48, 28, 0.14)');
    tSh.addColorStop(1, 'rgba(64, 48, 28, 0.0)');
    ctx.fillStyle = tSh;
    ctx.fillRect(Math.max(0, sx - 160), 0, 320, 175);

    // Cardstock hairline rim
    ctx.strokeStyle = isTopHovered ? 'rgba(31, 78, 163, 0.45)' : 'rgba(24, 26, 31, 0.24)';
    ctx.lineWidth = 4.5;
    ctx.strokeRect(2, 2, W - 4, H - 4);

    const pad = 52;
    const cw = W - pad * 2;

    // Top metadata row (cleared safely below masking-tape strips)
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#A8261E';
    ctx.font = '700 24px "IBM Plex Mono", Consolas, monospace';
    ctx.fillText(`${item.tabNum || `0${index + 1}`} · ${(item.tag || 'EXPERIMENT').toUpperCase()}`, pad, 104);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#2B313A';
    ctx.font = '600 21px "IBM Plex Mono", Consolas, monospace';
    ctx.fillText(item.status || '', W - pad, 106);

    // Verified thumbnail frame
    const tx = pad;
    const ty = 150;
    const th = 418;
    ctx.fillStyle = '#151A20';
    roundRectPath(ctx, tx, ty, cw, th, 12);
    ctx.fill();

    if (img && img.complete && img.naturalWidth > 0) {
      ctx.save();
      roundRectPath(ctx, tx, ty, cw, th, 12);
      ctx.clip();
      const nr = img.naturalWidth / img.naturalHeight;
      const br = cw / th;
      let dw = cw;
      let dh = th;
      if (nr < br) dh = cw / nr;
      else dw = th * nr;
      ctx.drawImage(img, tx + (cw - dw) / 2, ty + (th - dh) / 2, dw, dh);
      ctx.restore();
    } else {
      ctx.fillStyle = '#DFD2BA';
      ctx.font = '600 26px "IBM Plex Mono", Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(item.title, tx + cw / 2, ty + th / 2);
    }

    ctx.strokeStyle = 'rgba(24, 26, 31, 0.26)';
    ctx.lineWidth = 2.5;
    roundRectPath(ctx, tx, ty, cw, th, 12);
    ctx.stroke();

    // Title
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#16191F';
    ctx.font = '700 56px "Newsreader", Georgia, serif';
    ctx.fillText(item.title, pad, 598);

    // 2-3 line summary
    ctx.fillStyle = '#252B33';
    ctx.font = '500 29px "IBM Plex Sans", system-ui, sans-serif';
    drawWrappedLines(ctx, item.summary || '', pad, 672, cw, 40, 3);

    // Dashed rule above buttons
    ctx.save();
    ctx.strokeStyle = 'rgba(22, 25, 31, 0.26)';
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 7]);
    ctx.beginPath();
    ctx.moveTo(pad, H - 170);
    ctx.lineTo(W - pad, H - 170);
    ctx.stroke();
    ctx.restore();

    // Open ↗ UV Pill Button
    roundRectPath(ctx, openRectPx.x0, openRectPx.y0, openRectPx.x1 - openRectPx.x0, openRectPx.y1 - openRectPx.y0, 14);
    ctx.fillStyle = '#16191F';
    ctx.fill();
    ctx.fillStyle = '#F4ECD8';
    ctx.font = '600 29px "IBM Plex Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Open ↗', (openRectPx.x0 + openRectPx.x1) / 2, (openRectPx.y0 + openRectPx.y1) / 2);

    // GitHub UV Pill Button
    if (item.repoUrl) {
      roundRectPath(ctx, repoRectPx.x0, repoRectPx.y0, repoRectPx.x1 - repoRectPx.x0, repoRectPx.y1 - repoRectPx.y0, 14);
      ctx.fillStyle = 'rgba(251, 247, 238, 0.88)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(22, 25, 31, 0.62)';
      ctx.lineWidth = 3.5;
      ctx.stroke();
      ctx.fillStyle = '#16191F';
      ctx.font = '600 28px "IBM Plex Sans", system-ui, sans-serif';
      ctx.fillText('GitHub', (repoRectPx.x0 + repoRectPx.x1) / 2, (repoRectPx.y0 + repoRectPx.y1) / 2);
    }

    tex.needsUpdate = true;
  }

  return {
    tex,
    paint,
    openUv: pxToUv(openRectPx),
    repoUv: pxToUv(repoRectPx),
  };
}

function createRoundedBoardGeometry(THREE, w, h, totalDepth, radius = 0.11) {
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

  const bevelThickness = 0.006;
  const bevelSize = 0.009;
  const coreDepth = Math.max(0.01, totalDepth - bevelThickness * 2);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: coreDepth,
    bevelEnabled: true,
    bevelThickness,
    bevelSize,
    bevelSegments: 2,
    curveSegments: 8,
  });

  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const py = pos.getY(i);
    uv.setXY(i, clamp01((px + hw) / w), clamp01((py + hh) / h));
  }
  uv.needsUpdate = true;

  geo.rotateX(-Math.PI / 2);
  geo.translate(0, bevelThickness, 0);
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

// =============================================================================
// Main Factory — createAct4Props3D(THREE, opts)
// =============================================================================

export function createAct4Props3D(THREE, opts = {}) {
  const maxAniso = Math.min(8, opts.renderer?.capabilities?.getMaxAnisotropy?.() || 8);
  const isReducedMotion = typeof opts.isReducedMotion === 'function' ? opts.isReducedMotion : () => false;
  const onWadClick = typeof opts.onWadClick === 'function' ? opts.onWadClick : null;
  const onDraftAction = typeof opts.onDraftAction === 'function' ? opts.onDraftAction : null;
  const onPaperAction = typeof opts.onPaperAction === 'function' ? opts.onPaperAction : null;
  const onStackChange = typeof opts.onStackChange === 'function' ? opts.onStackChange : null;
  const onDirty = typeof opts.onDirty === 'function' ? opts.onDirty : null;

  const draftsList = (Array.isArray(opts.drafts) && opts.drafts.length >= 4
    ? opts.drafts
    : SCRAPBOOK_DRAFTS).slice(0, 4);

  const clippingsSource = (Array.isArray(opts.clippings) && opts.clippings.length >= 4
    ? opts.clippings
    : EXPERIMENT_CLIPPINGS
  ).filter((c) => c && c.id !== 'explore-crt').slice(0, 4);

  let wadsZone = {
    cx: opts.wadsZone?.cx ?? DEFAULT_WADS_ZONE.cx,
    cz: opts.wadsZone?.cz ?? DEFAULT_WADS_ZONE.cz,
    halfX: Math.max(0.72, opts.wadsZone?.halfX ?? opts.wadsZone?.halfH ?? DEFAULT_WADS_ZONE.halfX),
    halfZ: Math.max(0.68, opts.wadsZone?.halfZ ?? opts.wadsZone?.halfW ?? DEFAULT_WADS_ZONE.halfZ),
  };

  let clipboardPos = {
    x: opts.clipboardPos?.x ?? DEFAULT_CLIPBOARD_POS.x,
    z: opts.clipboardPos?.z ?? DEFAULT_CLIPBOARD_POS.z,
    rotY: opts.clipboardPos?.rotY ?? DEFAULT_CLIPBOARD_POS.rotY,
  };

  let mailPos = {
    x: opts.mailPos?.x ?? opts.airmailPos?.x ?? DEFAULT_MAIL_POS.x,
    z: opts.mailPos?.z ?? opts.airmailPos?.z ?? DEFAULT_MAIL_POS.z,
  };

  let disposed = false;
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
  // 1. 4 Real 3D Crumpled Paper Wads (Around (-1.25, +2.18))
  // ---------------------------------------------------------------------------
  const wadsGroup = new THREE.Group();
  wadsGroup.name = 'act4-crumpled-wads';
  root.add(wadsGroup);

  const wads = [];
  const wadClickMeshes = [];
  const baseShakeAmps = [2.6, 3.1, 2.8, 3.3];

  for (let i = 0; i < 4; i++) {
    const draft = draftsList[i];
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
    mesh.userData = { propId: 'scrapbook', part: 'wad', wadId: draft.id, wadIndex: i };

    const holder = new THREE.Group();
    holder.name = `wad-holder-${i}`;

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

    const shakeGroup = new THREE.Group();
    shakeGroup.position.set(0, WAD_REST_Y, 0);
    shakeGroup.add(mesh);
    holder.add(shakeGroup);
    wadsGroup.add(holder);

    const initX = clamp(
      wadsZone.cx + DEFAULT_WAD_OFFSETS[i].dx,
      wadsZone.cx - Math.max(0.1, wadsZone.halfX - WAD_RADIUS),
      wadsZone.cx + Math.max(0.1, wadsZone.halfX - WAD_RADIUS)
    );
    const initZ = clamp(
      wadsZone.cz + DEFAULT_WAD_OFFSETS[i].dz,
      wadsZone.cz - Math.max(0.1, wadsZone.halfZ - WAD_RADIUS),
      wadsZone.cz + Math.max(0.1, wadsZone.halfZ - WAD_RADIUS)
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
  // 2. Pre-Printed Unfolding 3D Creased Paper Sheet (1024x1240, ZERO Pop!)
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

  const sheetPivot = new THREE.Group();
  sheetPivot.rotation.x = -Math.PI / 2;
  unfoldedGroup.add(sheetPivot);

  const sheetBundle = createUnfoldedSheetCanvasBundle(THREE, maxAniso);
  ownedTextures.push(sheetBundle.tex);

  // Preload draft images (Audiary capture) off-path
  const loadedDraftImgs = {};
  let paintedWadId = null;

  draftsList.forEach((d) => {
    if (!d.image) return;
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      if (disposed) return;
      loadedDraftImgs[d.id] = img;
      if (paintedWadId === d.id) {
        sheetBundle.paintDraft(d, img);
        onDirty?.();
      }
    };
    img.src = d.image;
  });

  const sheetGeo = createUnfoldedCreasedSheetGeometry(THREE);
  const sheetMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: sheetBundle.tex,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: sheetBundle.tex,
    emissiveIntensity: 0.30,
    vertexColors: true,
    roughness: 0.90,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  const sheetMesh = new THREE.Mesh(sheetGeo, sheetMat);
  sheetMesh.name = 'act4-unfolded-sheet-mesh';
  sheetMesh.userData = { propId: 'scrapbook', part: 'unfolded-sheet' };
  sheetMesh.renderOrder = 5;
  sheetPivot.add(sheetMesh);

  const uHalfW = SHEET_W / 2 - 0.04;
  const uHalfH = SHEET_H / 2 - 0.04;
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
  // 2B. Physical Desk-Prop Borders (Blue-Circle Zone — Brushed-Steel Drafting
  //     Ruler + Matte-Black Fountain Pen aligned parallel to Book top edge!)
  // ---------------------------------------------------------------------------
  const bookToWorld = (bx, by) => ({
    x: BOOK_POS_X + by * BOOK_COS - bx * BOOK_SIN,
    z: BOOK_POS_Z + by * BOOK_SIN + bx * BOOK_COS,
  });

  const RULER_LEN = 1.48;
  const RULER_W = 0.24;
  const RULER_H = 0.016;
  const rulerWorldCenter = bookToWorld(0.62, 1.76);
  const rulerGroup = new THREE.Group();
  rulerGroup.name = 'act4-drafting-ruler';
  rulerGroup.position.set(rulerWorldCenter.x, TABLE_Y, rulerWorldCenter.z);
  rulerGroup.rotation.y = BOOK_ROT_Y;

  const rulerTex = createDraftingRulerTexture(THREE, maxAniso);
  ownedTextures.push(rulerTex);
  const rulerEdgeMat = new THREE.MeshStandardMaterial({ color: 0x8F98A3, roughness: 0.34, metalness: 0.78 });
  const rulerTopMat = new THREE.MeshStandardMaterial({ map: rulerTex, roughness: 0.36, metalness: 0.68 });
  const rulerShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(RULER_LEN + 0.14, RULER_W + 0.12),
    new THREE.MeshBasicMaterial({ map: contactShadowTex, color: 0x090604, transparent: true, opacity: 0.56, depthWrite: false })
  );
  rulerShadow.rotation.x = -Math.PI / 2;
  rulerShadow.position.set(0.015, 0.002, 0.018);
  rulerShadow.renderOrder = 1;
  const rulerMesh = new THREE.Mesh(new THREE.BoxGeometry(RULER_LEN, RULER_H, RULER_W), [
    rulerEdgeMat, rulerEdgeMat, rulerTopMat, rulerEdgeMat, rulerEdgeMat, rulerEdgeMat,
  ]);
  rulerMesh.position.set(0, RULER_H * 0.5, 0);
  rulerMesh.name = 'drafting-ruler-body';
  rulerMesh.userData = { propId: 'ruler', part: 'ruler' };
  rulerGroup.add(rulerShadow, rulerMesh);
  root.add(rulerGroup);

  const PEN_LEN = 1.06;
  const PEN_RADIUS = 0.036;
  const penWorldCenter = bookToWorld(0.58, 2.02);
  const penRotY = BOOK_ROT_Y + 0.09;
  const penGroup = new THREE.Group();
  penGroup.name = 'act4-fountain-pen';
  penGroup.position.set(penWorldCenter.x, TABLE_Y, penWorldCenter.z);
  penGroup.rotation.y = penRotY;

  const penShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(PEN_LEN + 0.16, 0.22),
    new THREE.MeshBasicMaterial({ map: contactShadowTex, color: 0x090604, transparent: true, opacity: 0.62, depthWrite: false })
  );
  penShadow.rotation.x = -Math.PI / 2;
  penShadow.position.set(0.014, 0.002, 0.020);
  penShadow.renderOrder = 1;

  const penBlackMat = new THREE.MeshStandardMaterial({ color: 0x1A1D22, roughness: 0.30, metalness: 0.22 });
  const penBrassMat = new THREE.MeshStandardMaterial({ color: 0xD4AE62, roughness: 0.26, metalness: 0.82 });
  const penBarrel = new THREE.Mesh(new THREE.CylinderGeometry(PEN_RADIUS, PEN_RADIUS * 0.84, 0.64, 16), penBlackMat);
  penBarrel.rotation.z = Math.PI / 2;
  penBarrel.position.set(-0.12, PEN_RADIUS, 0);
  const penBand = new THREE.Mesh(new THREE.CylinderGeometry(PEN_RADIUS * 1.04, PEN_RADIUS * 1.04, 0.034, 16), penBrassMat);
  penBand.rotation.z = Math.PI / 2;
  penBand.position.set(0.20, PEN_RADIUS, 0);
  const penCap = new THREE.Mesh(new THREE.CylinderGeometry(PEN_RADIUS * 1.06, PEN_RADIUS * 1.06, 0.30, 16), penBlackMat);
  penCap.rotation.z = Math.PI / 2;
  penCap.position.set(0.35, PEN_RADIUS, 0);
  const penFinial = new THREE.Mesh(new THREE.CylinderGeometry(PEN_RADIUS * 0.88, PEN_RADIUS * 1.06, 0.055, 16), penBrassMat);
  penFinial.rotation.z = Math.PI / 2;
  penFinial.position.set(0.51, PEN_RADIUS, 0);
  const penClip = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.014, 0.018), penBrassMat);
  penClip.position.set(0.34, PEN_RADIUS * 1.98, 0.008);
  const penNib = new THREE.Mesh(new THREE.ConeGeometry(PEN_RADIUS * 0.65, 0.13, 12), penBrassMat);
  penNib.rotation.z = Math.PI / 2;
  penNib.position.set(-0.48, PEN_RADIUS, 0);
  penGroup.add(penShadow, penBarrel, penBand, penCap, penFinial, penClip, penNib);
  root.add(penGroup);

  // Subtle 3D darkening vignette quad for Center-Screen 3D Paper Inspect Mode (zero HTML DOM slab!)
  const inspectVignetteMat = new THREE.MeshBasicMaterial({
    color: 0x090705,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
    depthTest: true,
  });
  const inspectVignetteMesh = new THREE.Mesh(new THREE.PlaneGeometry(24, 18), inspectVignetteMat);
  inspectVignetteMesh.name = 'act4-inspect-vignette-quad';
  inspectVignetteMesh.renderOrder = 80;
  inspectVignetteMesh.visible = false;
  root.add(inspectVignetteMesh);

  // ---------------------------------------------------------------------------
  // 3. BIG Empty 3D Wooden Clipboard + Uncovered Steel Spring Clamp
  //    + 4 Separate Draggable, Peel-Lifting, 3D Z-Stackable Taped Papers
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
    opacity: 0.78,
    depthWrite: false,
  });
  const clipShadowMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(BOARD_W + 0.36, BOARD_H + 0.36),
    clipShadowMat
  );
  clipShadowMesh.rotation.x = -Math.PI / 2;
  clipShadowMesh.position.set(0.03, 0.002, 0.035);
  clipShadowMesh.renderOrder = 0;
  clipboardGroup.add(clipShadowMesh);

  const boardWoodTex = createClipboardWoodTexture(THREE, maxAniso);
  ownedTextures.push(boardWoodTex);
  const boardWoodMat = new THREE.MeshStandardMaterial({
    map: boardWoodTex,
    roughness: 0.62,
    metalness: 0.04,
  });
  const boardGeo = createRoundedBoardGeometry(THREE, BOARD_W, BOARD_H, BOARD_DEPTH, 0.11);
  const boardMesh = new THREE.Mesh(boardGeo, boardWoodMat);
  boardMesh.name = 'clipboard-wood-board';
  boardMesh.userData = { propId: 'scrapbook', part: 'clipboard-board' };
  boardMesh.renderOrder = 1;
  clipboardGroup.add(boardMesh);

  // Uncovered 3D Brushed Steel Spring-Clamp Clip at Top Center (empty bare wood beneath!)
  const steelTex = createBrushedSteelTexture(THREE);
  ownedTextures.push(steelTex);
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xa2abb6,
    map: steelTex,
    roughness: 0.40,
    metalness: 0.70,
  });
  const clipPlateMat = new THREE.MeshStandardMaterial({
    color: 0x737b86,
    map: steelTex,
    roughness: 0.48,
    metalness: 0.64,
  });
  const steelDarkMat = new THREE.MeshStandardMaterial({
    color: 0x5c646f,
    roughness: 0.44,
    metalness: 0.72,
  });
  const rubberGripMat = new THREE.MeshStandardMaterial({
    color: 0x2a2f36,
    roughness: 0.72,
    metalness: 0.08,
  });

  const clipHardware = new THREE.Group();
  clipHardware.name = 'clipboard-steel-spring-clamp';
  clipboardGroup.add(clipHardware);

  const clipBasePlate = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.024, 0.30), clipPlateMat);
  clipBasePlate.position.set(0, BOARD_DEPTH + 0.011, -1.58);
  clipBasePlate.userData = { propId: 'scrapbook', part: 'clipboard-clamp' };
  clipHardware.add(clipBasePlate);

  const rivetGeo = new THREE.CylinderGeometry(0.032, 0.036, 0.022, 14);
  for (const sx of [-0.42, 0.42]) {
    const rivet = new THREE.Mesh(rivetGeo, steelDarkMat);
    rivet.position.set(sx, BOARD_DEPTH + 0.026, -1.58);
    clipHardware.add(rivet);
  }

  const hangLoop = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.018, 10, 22, Math.PI), steelMat);
  hangLoop.rotation.x = -Math.PI / 2;
  hangLoop.position.set(0, BOARD_DEPTH + 0.013, -1.70);
  clipHardware.add(hangLoop);

  const hingeBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.90, 16), steelMat);
  hingeBarrel.rotation.z = Math.PI / 2;
  hingeBarrel.position.set(0, BOARD_DEPTH + 0.045, -1.50);
  clipHardware.add(hingeBarrel);

  const springCollarGeo = new THREE.CylinderGeometry(0.044, 0.044, 0.11, 14);
  springCollarGeo.rotateZ(Math.PI / 2);
  for (const sx of [-0.22, 0.22]) {
    const collar = new THREE.Mesh(springCollarGeo, steelDarkMat);
    collar.position.set(sx, BOARD_DEPTH + 0.045, -1.50);
    clipHardware.add(collar);
  }

  const thumbLever = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.018, 0.22), steelMat);
  thumbLever.position.set(0, BOARD_DEPTH + 0.068, -1.64);
  thumbLever.rotation.x = -0.22;
  clipHardware.add(thumbLever);

  const leverNeck = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.020, 0.17), steelMat);
  leverNeck.position.set(0, BOARD_DEPTH + 0.052, -1.47);
  leverNeck.rotation.x = 0.18;
  clipHardware.add(leverNeck);

  const clampJaw = new THREE.Mesh(new THREE.BoxGeometry(1.00, 0.020, 0.14), steelMat);
  clampJaw.position.set(0, BOARD_DEPTH + 0.036, -1.41);
  clampJaw.rotation.x = 0.09;
  clampJaw.userData = { propId: 'scrapbook', part: 'clipboard-clamp' };
  clipHardware.add(clampJaw);

  const clampLip = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.014, 0.020), rubberGripMat);
  clampLip.position.set(0, BOARD_DEPTH + 0.030, CLIP_BOTTOM_LOCAL_Z);
  clipHardware.add(clampLip);

  const clipBottomMarker = new THREE.Object3D();
  clipBottomMarker.position.set(0, BOARD_DEPTH + 0.028, CLIP_BOTTOM_LOCAL_Z);
  clipboardGroup.add(clipBottomMarker);

  // ---- Build 4 Separate Taped Experiment Papers ----
  const tapeTex = createMaskingTapeTexture(THREE);
  ownedTextures.push(tapeTex);

  const tapeMat = new THREE.MeshStandardMaterial({
    color: 0xe5d6b2,
    map: tapeTex,
    transparent: true,
    opacity: 0.86,
    roughness: 0.90,
    metalness: 0.0,
    depthWrite: true,
  });

  const paperEdgeMat = new THREE.MeshStandardMaterial({
    color: 0xeae2d0,
    roughness: 0.92,
    metalness: 0.0,
  });

  const cardGeo = new THREE.BoxGeometry(PAPER_W, PAPER_THICK, PAPER_H);
  const tapeGeo = new THREE.BoxGeometry(0.42, 0.0028, 0.090);
  const paperShadowGeo = new THREE.PlaneGeometry(PAPER_W + 0.20, PAPER_H + 0.20);

  const tapedPapers = [];
  const tapedPaperCardMeshes = [];
  const loadedClipImgs = {};

  clippingsSource.forEach((item, idx) => {
    const home = HOME_PAPER_LAYOUT[idx] || HOME_PAPER_LAYOUT[0];
    const tapeSpec = PAPER_TAPE_SPECS[idx] || PAPER_TAPE_SPECS[0];
    const paperGroup = new THREE.Group();
    paperGroup.name = `taped-paper-${item.id}`;
    clipboardGroup.add(paperGroup);

    const pShadowMat = new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      color: 0x090604,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    const pShadowMesh = new THREE.Mesh(paperShadowGeo, pShadowMat);
    pShadowMesh.rotation.x = -Math.PI / 2;
    pShadowMesh.position.set(0.014, -0.005, 0.018);
    paperGroup.add(pShadowMesh);

    const bundle = createTapedPaperCanvasBundle(THREE, item, idx, tapeSpec, maxAniso);
    ownedTextures.push(bundle.tex);
    bundle.paint(null, false);

    const topFaceMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: bundle.tex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: bundle.tex,
      emissiveIntensity: 0.28,
      roughness: 0.90,
      metalness: 0.0,
    });

    const cardMesh = new THREE.Mesh(cardGeo, [
      paperEdgeMat,
      paperEdgeMat,
      topFaceMat, // +Y face
      paperEdgeMat,
      paperEdgeMat,
      paperEdgeMat,
    ]);
    cardMesh.name = `taped-paper-card-${item.id}`;
    cardMesh.userData = { propId: 'scrapbook', part: 'taped-paper', paperId: item.id, paperIndex: idx };
    paperGroup.add(cardMesh);

    // ONE Unique 3D Semi-Translucent Masking-Tape Strip Per Paper!
    const tapeMesh = new THREE.Mesh(tapeGeo, tapeMat);
    tapeMesh.name = `taped-paper-strip-${item.id}`;
    tapeMesh.position.set(tapeSpec.x, PAPER_THICK * 0.5 + 0.0018, tapeSpec.z);
    // Looking down +Y onto XZ plane, -deg rotates clockwise matching CSS convention
    tapeMesh.rotation.y = (-tapeSpec.angleDeg * Math.PI) / 180;
    tapeMesh.userData = { propId: 'scrapbook', part: 'taped-paper', paperId: item.id, paperIndex: idx };
    paperGroup.add(tapeMesh);

    if (item.image) {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        if (disposed) return;
        loadedClipImgs[item.id] = img;
        bundle.paint(img, false);
        onDirty?.();
      };
      img.src = item.image;
    }

    tapedPapers.push({
      id: item.id,
      index: idx,
      item,
      group: paperGroup,
      cardMesh,
      shadowMesh: pShadowMesh,
      shadowMat: pShadowMat,
      tapeMesh,
      tapeSpec,
      tapeMeshes: [tapeMesh],
      bundle,
      x: home.x,
      z: home.z,
      rotY: home.rotY,
      targetX: home.x,
      targetZ: home.z,
      targetRotY: home.rotY,
      homeX: home.x,
      homeZ: home.z,
      homeRotY: home.rotY,
      stackRank: idx,
      lift: 0,
      liftTarget: 0,
      hop: 0,
      tiltX: 0,
      tiltZ: 0,
      targetTiltX: 0,
      targetTiltZ: 0,
    });
    tapedPaperCardMeshes.push(cardMesh, tapeMesh);
  });

  if (typeof document !== 'undefined' && document.fonts?.ready) {
    document.fonts.ready
      .then(() => {
        if (disposed) return;
        tapedPapers.forEach((p) => p.bundle.paint(loadedClipImgs[p.id] || null, false));
        if (paintedWadId) {
          const d = draftsList.find((item) => item.id === paintedWadId);
          if (d) sheetBundle.paintDraft(d, loadedDraftImgs[d.id] || null);
        }
        onDirty?.();
      })
      .catch(() => {});
  }

  const clipboardClickMeshes = [boardMesh, clipBasePlate, clampJaw, ...tapedPaperCardMeshes];

  // ---------------------------------------------------------------------------
  // State: Wads Physics + Taped Paper Drag/Stack + Unfolding Sheet
  // ---------------------------------------------------------------------------
  const tablePlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -TABLE_Y);
  const boardTopPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -(TABLE_Y + BOARD_DEPTH));
  const rayHitPt = new THREE.Vector3();
  const localPt = new THREE.Vector3();
  const rollAxis = new THREE.Vector3();
  const rollDeltaQuat = new THREE.Quaternion();
  const tmpWorldPosA = new THREE.Vector3();
  const tmpWorldPosB = new THREE.Vector3();

  let wadDragState = null;
  let paperDragState = null;
  let tidying = false;
  let userSettledInAct4 = false;
  let quiverBurstRemaining = 0;
  let quiverBurstElapsed = 0;

  let unfoldedWadId = null;
  let animWadId = null;
  let unfoldProgress = 0;
  let unfoldTarget = 0;
  let currentMaxVertexZ = 0;
  let unfoldOriginX = wadsZone.cx;
  let unfoldOriginZ = wadsZone.cz;
  let peekRolledWadId = null;
  let activePeekZone = {
    cx: opts.peekZone?.cx ?? DEFAULT_PEEK_ZONE.cx,
    cz: opts.peekZone?.cz ?? DEFAULT_PEEK_ZONE.cz,
    radius: opts.peekZone?.radius ?? DEFAULT_PEEK_ZONE.radius,
  };

  // Center-Screen 3D Paper Inspect Mode state (both clipboard papers & unfolded crumpled sheets!)
  let inspectCameraRef = opts.camera || null;
  let inspectState = {
    active: false,     // logical open state
    kind: null,        // 'clipboard-paper' | 'wad-sheet'
    id: null,          // paper.id or wad.id
    paperIndex: -1,
    progress: 0,       // 0 on desk/clipboard -> 1 floating center-screen
    target: 0,         // 0 or 1
    pointerNx: 0,
    pointerNy: 0,
    tiltX: 0,          // damped pitch (rad)
    tiltY: 0,          // damped yaw (rad)
    lastTargetPos: [0, 0, 0],
    savedPos: new THREE.Vector3(),
    savedQuat: new THREE.Quaternion(),
  };

  const inspectCamPos = new THREE.Vector3(-1.42, 6.20, 3.78);
  const inspectCamQuat = new THREE.Quaternion();
  const inspectCamForward = new THREE.Vector3(0, -1, 0);
  const inspectRx90 = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);
  const inspectTiltQuat = new THREE.Quaternion();
  const inspectTiltEuler = new THREE.Euler(0, 0, 0, 'YXZ');
  const inspectTargetWorldPos = new THREE.Vector3();
  const inspectTargetWorldQuat = new THREE.Quaternion();
  const inspectLocalPos = new THREE.Vector3();
  const inspectLocalQuat = new THREE.Quaternion();
  const inspectInvClipQuat = new THREE.Quaternion();
  const inspectInvClipMat = new THREE.Matrix4();
  const inspectFallbackCam = new THREE.PerspectiveCamera(44, 16 / 10, 0.1, 80);
  inspectFallbackCam.position.set(-1.42, 6.20, 3.78);
  inspectFallbackCam.up.set(1, 0, 0);
  inspectFallbackCam.lookAt(-1.42, TABLE_Y + 0.04, 3.78);
  inspectFallbackCam.updateMatrixWorld(true);

  function getInspectBasis(cameraOverride = null) {
    const cam = cameraOverride || inspectCameraRef || inspectFallbackCam;
    cam.updateMatrixWorld?.(true);
    const fov = cam.fov || 44;
    inspectCamPos.copy(cam.position);
    inspectCamQuat.copy(cam.quaternion);
    inspectCamForward.set(0, 0, -1).applyQuaternion(inspectCamQuat).normalize();
    return { fov, pos: inspectCamPos, quat: inspectCamQuat, forward: inspectCamForward };
  }

  function isWadInsidePeekZone(wad, pz = activePeekZone) {
    return Math.hypot(wad.x - pz.cx, wad.z - pz.cz) <= pz.radius;
  }

  function isAnyWadInPeekZone(pz = activePeekZone) {
    return wads.some((w) => isWadInsidePeekZone(w, pz));
  }

  function ensurePeekWad(peekOpts = {}) {
    const pz = peekOpts.peekZone
      ? {
          cx: peekOpts.peekZone.cx ?? activePeekZone.cx,
          cz: peekOpts.peekZone.cz ?? activePeekZone.cz,
          radius: peekOpts.peekZone.radius ?? activePeekZone.radius,
        }
      : activePeekZone;
    activePeekZone = { ...pz };

    if (isAnyWadInPeekZone(pz)) {
      return { rolled: false, inAct3PeekZone: true, wadId: peekRolledWadId };
    }

    // Pick nearest wad to the Act 3 peek corner strictly ABOVE ink pad & stamper
    let best = wads[0];
    let bestDist = Infinity;
    for (let i = 0; i < wads.length; i++) {
      const d = Math.hypot(wads[i].x - pz.cx, wads[i].z - pz.cz);
      if (d < bestDist) {
        bestDist = d;
        best = wads[i];
      }
    }
    if (!best) return { rolled: false, inAct3PeekZone: false, wadId: null };

    // Record exact preBookPos before rolling it into the Act 3 peek zone!
    if (!best.preBookPos) {
      best.preBookPos = { x: best.x, z: best.z };
    }
    peekRolledWadId = best.id;

    // Clamp target strictly clear of Book right cover AND strictly ABOVE ink pad (by >= 0.72, never below stamper!)
    let tx = pz.cx;
    let tz = pz.cz;
    const dX = tx - BOOK_POS_X;
    const dZ = tz - BOOK_POS_Z;
    let bx = dX * (-BOOK_SIN) + dZ * BOOK_COS;
    let by = dX * BOOK_COS + dZ * BOOK_SIN;
    if (by < 0.76) {
      by = 0.76;
    }
    if (bx < 2.28 && by < 1.66) {
      bx = 2.38;
    }
    const clampedWorld = bookToWorld(bx, by);
    tx = clampedWorld.x;
    tz = clampedWorld.z;

    if (peekOpts.instant || isReducedMotion()) {
      const dx = tx - best.x;
      const dz = tz - best.z;
      best.x = tx;
      best.z = tz;
      best.prevX = tx;
      best.prevZ = tz;
      best.vx = 0;
      best.vz = 0;
      best.peekReturnTarget = null;
      applyRollForDelta(best, dx, dz);
      syncWadVisuals();
      onDirty?.();
      return { rolled: true, instant: true, inAct3PeekZone: true, wadId: best.id, preBookPos: { ...best.preBookPos } };
    }

    best.peekReturnTarget = { x: tx, z: tz, isRollback: false };
    const dx = tx - best.x;
    const dz = tz - best.z;
    const dist = Math.hypot(dx, dz);
    if (dist > 0.001) {
      const speed = clamp(dist * FRICTION_RATE * 0.92, 1.4, 9.5);
      best.vx = (dx / dist) * speed;
      best.vz = (dz / dist) * speed;
    }
    onDirty?.();
    return { rolled: true, instant: false, inAct3PeekZone: isAnyWadInPeekZone(pz), wadId: best.id, preBookPos: { ...best.preBookPos } };
  }

  function returnPeekWadToPreBook({ instant = false } = {}) {
    if (!peekRolledWadId) return { returned: false, wadId: null };
    const wad = wads.find((w) => w.id === peekRolledWadId);
    if (!wad || !wad.preBookPos) {
      peekRolledWadId = null;
      return { returned: false, wadId: null };
    }
    const tx = wad.preBookPos.x;
    const tz = wad.preBookPos.z;
    if (instant || isReducedMotion()) {
      const dx = tx - wad.x;
      const dz = tz - wad.z;
      wad.x = tx;
      wad.z = tz;
      wad.prevX = tx;
      wad.prevZ = tz;
      wad.vx = 0;
      wad.vz = 0;
      wad.peekReturnTarget = null;
      wad.preBookPos = null;
      peekRolledWadId = null;
      applyRollForDelta(wad, dx, dz);
      syncWadVisuals();
      onDirty?.();
      return { returned: true, instant: true, wadId: wad.id, target: { x: tx, z: tz } };
    }
    wad.peekReturnTarget = { x: tx, z: tz, isRollback: true };
    const dx = tx - wad.x;
    const dz = tz - wad.z;
    const dist = Math.hypot(dx, dz);
    if (dist > 0.001) {
      const speed = clamp(dist * FRICTION_RATE * 0.92, 1.4, 9.5);
      wad.vx = (dx / dist) * speed;
      wad.vz = (dz / dist) * speed;
    }
    onDirty?.();
    return { returned: true, instant: false, wadId: wad.id, target: { x: tx, z: tz } };
  }

  // Exact 2D OBB vs Circle collision resolver matching real desk prop edges!
  function resolveCircleVsObb(wad, obb, bounceFactor = 0) {
    const dx = wad.x - obb.cx;
    const dz = wad.z - obb.cz;
    const dirAx = obb.dirAx;
    const dirAz = obb.dirAz;
    const dirBx = -dirAz;
    const dirBz = dirAx;

    const localA = dx * dirAx + dz * dirAz;
    const localB = dx * dirBx + dz * dirBz;
    const minA = obb.minA !== undefined ? obb.minA : -obb.halfA;
    const maxA = obb.maxA !== undefined ? obb.maxA : obb.halfA;
    const minB = obb.minB !== undefined ? obb.minB : -obb.halfB;
    const maxB = obb.maxB !== undefined ? obb.maxB : obb.halfB;

    const closestA = clamp(localA, minA, maxA);
    const closestB = clamp(localB, minB, maxB);
    let diffA = localA - closestA;
    let diffB = localB - closestB;
    const distSq = diffA * diffA + diffB * diffB;

    if (distSq >= WAD_RADIUS * WAD_RADIUS) return false;

    let nA;
    let nB;
    let pen;
    if (distSq > 1e-8) {
      const dist = Math.sqrt(distSq);
      nA = diffA / dist;
      nB = diffB / dist;
      pen = WAD_RADIUS - dist;
    } else {
      // Center strictly inside OBB: push out nearest face
      const pMinA = localA - minA;
      const pMaxA = maxA - localA;
      const pMinB = localB - minB;
      const pMaxB = maxB - localB;
      const m = Math.min(pMinA, pMaxA, pMinB, pMaxB);
      if (m === pMinA) { nA = -1; nB = 0; pen = pMinA + WAD_RADIUS; }
      else if (m === pMaxA) { nA = 1; nB = 0; pen = pMaxA + WAD_RADIUS; }
      else if (m === pMinB) { nA = 0; nB = -1; pen = pMinB + WAD_RADIUS; }
      else { nA = 0; nB = 1; pen = pMaxB + WAD_RADIUS; }
    }

    const nx = nA * dirAx + nB * dirBx;
    const nz = nA * dirAz + nB * dirBz;
    wad.x += nx * pen;
    wad.z += nz * pen;

    if (bounceFactor > 0) {
      const vn = wad.vx * nx + wad.vz * nz;
      if (vn < 0) {
        wad.vx -= (1 + bounceFactor) * vn * nx;
        wad.vz -= (1 + bounceFactor) * vn * nz;
      }
    }
    return true;
  }

  function getDeskPropObbs() {
    const clipCos = Math.cos(clipboardPos.rotY);
    const clipSin = -Math.sin(clipboardPos.rotY);
    const penCos = Math.cos(penRotY);
    const penSin = -Math.sin(penRotY);
    const mailYaw = -Math.PI / 2 - 0.18;
    const mailCos = Math.cos(mailYaw);
    const mailSin = -Math.sin(mailYaw);

    return {
      notebook: { cx: BOOK_POS_X, cz: BOOK_POS_Z, minA: -2.12, maxA: 2.12, minB: -1.46, maxB: 1.48, dirAx: -BOOK_SIN, dirAz: BOOK_COS },
      stamper: { cx: BOOK_POS_X, cz: BOOK_POS_Z, minA: 2.10, maxA: 2.66, minB: -0.44, maxB: 0.50, dirAx: -BOOK_SIN, dirAz: BOOK_COS },
      ruler: { cx: rulerWorldCenter.x, cz: rulerWorldCenter.z, halfA: RULER_LEN * 0.5, halfB: RULER_W * 0.5, dirAx: -BOOK_SIN, dirAz: BOOK_COS },
      pen: { cx: penWorldCenter.x, cz: penWorldCenter.z, halfA: PEN_LEN * 0.5, halfB: 0.052, dirAx: penCos, dirAz: penSin },
      mailStack: { cx: mailPos.x, cz: mailPos.z, halfA: 1.12, halfB: 0.80, dirAx: mailCos, dirAz: mailSin },
      clipboard: { cx: clipboardPos.x, cz: clipboardPos.z, halfA: BOARD_W * 0.5, halfB: BOARD_H * 0.5, dirAx: clipCos, dirAz: clipSin },
    };
  }

  function applyRollForDelta(wad, dx, dz) {
    const dist = Math.hypot(dx, dz);
    if (dist < 1e-5) return;
    rollAxis.set(dz / dist, 0, -dx / dist);
    const angle = dist / WAD_RADIUS;
    rollDeltaQuat.setFromAxisAngle(rollAxis, angle);
    wad.rollQuat.premultiply(rollDeltaQuat).normalize();
    wad.mesh.quaternion.copy(wad.rollQuat);
  }

  // Real physical desk-prop OBB collisions + actual walnut table rim safety clamp ONLY (no invisible box!)
  function clampWadInsideZone(wad, bounceFactor = 0) {
    const bounce = bounceFactor > 0 ? Math.max(bounceFactor, 0.58) : 0;
    const obbs = getDeskPropObbs();

    // Collide against real physical prop walls
    resolveCircleVsObb(wad, obbs.notebook, bounce);
    resolveCircleVsObb(wad, obbs.stamper, bounce);
    if (!wad.peekReturnTarget) {
      // Allow smooth peek roll-in/roll-back past the thin ruler/pen if crossing directly, bounce otherwise
      resolveCircleVsObb(wad, obbs.ruler, bounce);
      resolveCircleVsObb(wad, obbs.pen, bounce);
    }
    resolveCircleVsObb(wad, obbs.mailStack, bounce);
    resolveCircleVsObb(wad, obbs.clipboard, bounce);

    // Generous outer safety clamp ONLY at the actual rectangular walnut table rim
    const minX = -DESK_RIM_HALF_X + WAD_RADIUS;
    const maxX = DESK_RIM_HALF_X - WAD_RADIUS;
    const minZ = -DESK_RIM_HALF_Z + WAD_RADIUS;
    const maxZ = DESK_RIM_HALF_Z - WAD_RADIUS;
    if (wad.x < minX) {
      wad.x = minX;
      if (bounce > 0 && wad.vx < 0) wad.vx = -wad.vx * bounce;
    } else if (wad.x > maxX) {
      wad.x = maxX;
      if (bounce > 0 && wad.vx > 0) wad.vx = -wad.vx * bounce;
    }
    if (wad.z < minZ) {
      wad.z = minZ;
      if (bounce > 0 && wad.vz < 0) wad.vz = -wad.vz * bounce;
    } else if (wad.z > maxZ) {
      wad.z = maxZ;
      if (bounce > 0 && wad.vz > 0) wad.vz = -wad.vz * bounce;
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

  function promotePaperToTop(paperIdx) {
    const target = tapedPapers[paperIdx];
    if (!target) return;
    const prevRank = target.stackRank;
    if (prevRank < 3) {
      tapedPapers.forEach((p) => {
        if (p !== target && p.stackRank > prevRank) {
          p.stackRank -= 1;
        }
      });
      target.stackRank = 3;
    }
    onStackChange?.(tapedPapers.map((p) => ({ id: p.id, stackRank: p.stackRank })));
  }

  function clampPaperToBoard(x, z) {
    const maxX = BOARD_W * 0.5 - PAPER_W * 0.5 + PAPER_OVERHANG;
    const minZ = -0.56; // Keep cleanly below uncovered steel spring clamp (-1.36)
    const maxZ = BOARD_H * 0.5 - PAPER_H * 0.5 + PAPER_OVERHANG;
    return {
      x: clamp(x, -maxX, maxX),
      z: clamp(z, minZ, maxZ),
    };
  }

  function applyInspectVisuals(cameraOverride = null) {
    const p = clamp01(inspectState.progress);
    const e = easeOutCubic(p);

    if (p <= 0.002 && !inspectState.active) {
      inspectVignetteMesh.visible = false;
      inspectVignetteMat.opacity = 0;
      return;
    }

    const basis = getInspectBasis(cameraOverride);
    const sheetH = inspectState.kind === 'wad-sheet' ? SHEET_H : PAPER_H;
    const tanH = Math.tan((basis.fov * Math.PI) / 360);
    const dist = (sheetH / INSPECT_VIEWPORT_HEIGHT_RATIO) / (2 * tanH);

    // Subtle 3D darkening vignette quad placed strictly behind the floating inspected sheet
    inspectVignetteMesh.visible = p > 0.005;
    inspectVignetteMesh.position.copy(basis.pos).addScaledVector(basis.forward, dist + 0.32);
    inspectVignetteMesh.quaternion.copy(basis.quat);
    inspectVignetteMat.opacity = 0.58 * e;

    inspectTargetWorldPos.copy(basis.pos).addScaledVector(basis.forward, dist);
    inspectState.lastTargetPos = [
      +inspectTargetWorldPos.x.toFixed(4),
      +inspectTargetWorldPos.y.toFixed(4),
      +inspectTargetWorldPos.z.toFixed(4),
    ];

    inspectTiltEuler.set(inspectState.tiltX, inspectState.tiltY, 0, 'YXZ');
    inspectTiltQuat.setFromEuler(inspectTiltEuler);
    inspectTargetWorldQuat.copy(basis.quat).multiply(inspectTiltQuat).multiply(inspectRx90);

    if (inspectState.kind === 'clipboard-paper') {
      const paper = tapedPapers[inspectState.paperIndex];
      if (!paper) return;
      clipboardGroup.updateMatrixWorld(true);
      inspectInvClipMat.copy(clipboardGroup.matrixWorld).invert();
      inspectLocalPos.copy(inspectTargetWorldPos).applyMatrix4(inspectInvClipMat);
      clipboardGroup.getWorldQuaternion(inspectInvClipQuat).invert();
      inspectLocalQuat.copy(inspectInvClipQuat).multiply(inspectTargetWorldQuat);

      paper.group.position.lerpVectors(inspectState.savedPos, inspectLocalPos, e);
      paper.group.quaternion.slerpQuaternions(inspectState.savedQuat, inspectLocalQuat, e);
      paper.shadowMat.opacity = lerp(0.42, 0.0, Math.min(1, e * 1.6));
      paper.shadowMesh.visible = e < 0.85;
      paper.cardMesh.renderOrder = 91;
      paper.tapeMesh.renderOrder = 92;
    } else if (inspectState.kind === 'wad-sheet') {
      unfoldedGroup.position.lerpVectors(inspectState.savedPos, inspectTargetWorldPos, e);
      unfoldedGroup.quaternion.slerpQuaternions(inspectState.savedQuat, inspectTargetWorldQuat, e);
      unfoldedShadowMat.opacity = lerp(0.58, 0.0, Math.min(1, e * 1.6));
      unfoldedShadowMesh.visible = e < 0.85;
      sheetMesh.renderOrder = 91;
    }
  }

  function syncTapedPaperVisuals() {
    for (let i = 0; i < tapedPapers.length; i++) {
      const p = tapedPapers[i];
      const isInspected =
        inspectState.kind === 'clipboard-paper' &&
        inspectState.paperIndex === i &&
        (inspectState.active || inspectState.progress > 0.002);
      if (isInspected) continue;

      const baseLocalY = BOARD_TOP_Y_LOCAL + PAPER_BASE_OFFSET_Y + p.stackRank * PAPER_STACK_STEP_Y;
      const curY = baseLocalY + p.lift * PAPER_DRAG_LIFT_Y + p.hop * 0.04;

      p.group.position.set(p.x, curY, p.z);
      p.group.rotation.set(p.tiltX, p.rotY, p.tiltZ);

      p.shadowMesh.visible = true;
      p.shadowMesh.position.set(0.014 + p.lift * 0.055, -0.005, 0.018 + p.lift * 0.068);
      const sScale = 1 + p.lift * 0.09;
      p.shadowMesh.scale.set(sScale, sScale, 1);
      p.shadowMat.opacity = lerp(0.42, 0.22, p.lift);

      const rankOrder = 10 + p.stackRank * 4;
      p.shadowMesh.renderOrder = rankOrder;
      p.cardMesh.renderOrder = rankOrder + 1;
      p.tapeMesh.renderOrder = rankOrder + 2;
    }
  }

  function openInspectPaper(paperId, { instant = false, camera = null } = {}) {
    const idx = tapedPapers.findIndex((p) => p.id === paperId);
    if (idx < 0) return false;
    if (camera) inspectCameraRef = camera;
    const p = tapedPapers[idx];
    if (inspectState.active && inspectState.kind === 'clipboard-paper' && inspectState.id === p.id) {
      dismissInspect({ instant });
      return true;
    }
    if (inspectState.active) dismissInspect({ instant: true });
    syncTapedPaperVisuals();
    inspectState.savedPos.copy(p.group.position);
    inspectState.savedQuat.copy(p.group.quaternion);
    inspectState.active = true;
    inspectState.kind = 'clipboard-paper';
    inspectState.id = p.id;
    inspectState.paperIndex = idx;
    inspectState.target = 1;
    inspectState.tiltX = 0;
    inspectState.tiltY = 0;
    if (instant || isReducedMotion()) {
      inspectState.progress = 1;
    }
    applyInspectVisuals(camera);
    onDirty?.();
    return true;
  }

  function openInspectWad(wadId, { instant = false, camera = null } = {}) {
    if (unfoldedWadId === null) return false;
    const targetId = wadId || unfoldedWadId;
    if (camera) inspectCameraRef = camera;
    if (inspectState.active && inspectState.kind === 'wad-sheet' && inspectState.id === targetId) {
      dismissInspect({ instant });
      return true;
    }
    if (inspectState.active) dismissInspect({ instant: true });
    applyUnfoldedSheetPose();
    inspectState.savedPos.copy(unfoldedGroup.position);
    inspectState.savedQuat.copy(unfoldedGroup.quaternion);
    inspectState.active = true;
    inspectState.kind = 'wad-sheet';
    inspectState.id = targetId;
    inspectState.paperIndex = -1;
    inspectState.target = 1;
    inspectState.tiltX = 0;
    inspectState.tiltY = 0;
    if (instant || isReducedMotion()) {
      inspectState.progress = 1;
    }
    applyInspectVisuals(camera);
    onDirty?.();
    return true;
  }

  function dismissInspect({ instant = false } = {}) {
    if (!inspectState.active && inspectState.progress <= 0.001) return false;
    inspectState.active = false;
    inspectState.target = 0;
    inspectState.pointerNx = 0;
    inspectState.pointerNy = 0;
    if (instant || isReducedMotion()) {
      inspectState.progress = 0;
      inspectState.tiltX = 0;
      inspectState.tiltY = 0;
      if (inspectState.kind === 'wad-sheet') {
        unfoldedShadowMesh.visible = true;
        sheetMesh.renderOrder = 5;
        applyUnfoldedSheetPose();
      }
      inspectState.kind = null;
      inspectState.id = null;
      inspectState.paperIndex = -1;
      inspectVignetteMesh.visible = false;
      inspectVignetteMat.opacity = 0;
      syncTapedPaperVisuals();
    }
    onDirty?.();
    return true;
  }

  function setInspectPointer(nx, ny) {
    inspectState.pointerNx = clamp(Number(nx) || 0, -1, 1);
    inspectState.pointerNy = clamp(Number(ny) || 0, -1, 1);
    if (inspectState.active) onDirty?.();
  }

  function applyUnfoldedSheetPose() {
    const p = clamp01(unfoldProgress);
    const visible = p > 0.005;
    unfoldedGroup.visible = visible;

    const e = easeOutCubic(p);
    const liftE = Math.min(1, e * 1.45);
    const shadowScale = lerp(0.24, 1.0, e);

    // Genuine 12x14 vertex-deformed paper uncrumpling with dynamic lamp normals!
    currentMaxVertexZ = updateUnfoldedSheetVertices(sheetGeo, p);

    const openCenterX = Math.max(wadsZone.cx + 0.20, -1.04);
    const openCenterZ = wadsZone.cz + 0.04;
    unfoldedGroup.position.set(
      lerp(unfoldOriginX, openCenterX, e),
      lerp(TABLE_Y + WAD_REST_Y + 0.14, SHEET_REST_Y, liftE),
      lerp(unfoldOriginZ, openCenterZ, e)
    );
    // Orient upright for camera.up = (+1, 0, 0)
    unfoldedGroup.rotation.set(0, -Math.PI / 2 + lerp(0.24, -0.015, e), 0);
    sheetPivot.scale.set(1, 1, 1);
    unfoldedShadowMesh.scale.set(shadowScale, shadowScale, 1);
    unfoldedShadowMat.opacity = 0.58 * e;

    for (let i = 0; i < wads.length; i++) {
      const w = wads[i];
      if (animWadId && w.id === animWadId && p > 0.005) {
        const wScale = Math.max(0.001, 1 - Math.min(1, p * 2.2));
        w.shakeGroup.scale.setScalar(wScale);
        w.holder.visible = p < 0.45;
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

  function matchUvRect(uv, r) {
    return Boolean(uv && uv.x >= r.uMin && uv.x <= r.uMax && uv.y >= r.vMin && uv.y <= r.vMax);
  }

  function triggerPaperButtonAction(paper, action) {
    if (action === 'open') {
      if (onPaperAction) {
        onPaperAction({ id: paper.id, action: 'open', href: paper.item.href });
      } else if (typeof window !== 'undefined') {
        window.location.assign(paper.item.href);
      }
    } else if (action === 'repo' && paper.item.repoUrl) {
      if (onPaperAction) {
        onPaperAction({ id: paper.id, action: 'repo', url: paper.item.repoUrl });
      } else if (typeof window !== 'undefined') {
        window.open(paper.item.repoUrl, '_blank', 'noopener,noreferrer');
      }
    }
  }

  function triggerDraftButtonAction(draft, action) {
    if (action === 'refold') {
      closeWadSheet();
      onDraftAction?.({ wadId: draft.id, action: 'refold' });
    } else if (action === 'action') {
      if (draft.repoUrl) {
        if (onDraftAction) {
          onDraftAction({ wadId: draft.id, action: 'repo', url: draft.repoUrl });
        } else if (typeof window !== 'undefined') {
          window.open(draft.repoUrl, '_blank', 'noopener,noreferrer');
        }
      } else {
        closeWadSheet({ instant: true });
        onDraftAction?.({ wadId: draft.id, action: 'contact' });
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Pointer Down / Move / Up (Taped Papers Sorted Descending stackRank + Wads)
  // ---------------------------------------------------------------------------
  function onPointerDown(raycaster, clientX, clientY, activeStation) {
    if (inspectState.active || inspectState.progress > 0.05) {
      return { handled: false, isDraggingWad: false, isDraggingPaper: false, isDragging: false };
    }
    if (activeStation !== 'scrapbook' || unfoldedWadId !== null || unfoldProgress > 0.05) {
      return { handled: false, isDraggingWad: false, isDraggingPaper: false, isDragging: false };
    }
    if (!raycaster) {
      return { handled: false, isDraggingWad: false, isDraggingPaper: false, isDragging: false };
    }

    // 1. Check 4 separate taped papers sorted strictly by descending stackRank
    const paperHits = raycaster.intersectObjects(tapedPaperCardMeshes, false);
    if (paperHits && paperHits.length > 0) {
      const sorted = [...paperHits].sort((a, b) => {
        const ra = tapedPapers[a.object.userData?.paperIndex]?.stackRank ?? -1;
        const rb = tapedPapers[b.object.userData?.paperIndex]?.stackRank ?? -1;
        return rb - ra;
      });
      const topHit = sorted[0];
      const paperIndex = topHit.object.userData?.paperIndex;
      if (typeof paperIndex === 'number' && tapedPapers[paperIndex]) {
        const paper = tapedPapers[paperIndex];
        clipboardGroup.updateMatrixWorld(true);
        let grabOffsetX = 0;
        let grabOffsetZ = 0;
        if (raycaster.ray.intersectPlane(boardTopPlane, rayHitPt)) {
          localPt.copy(rayHitPt);
          clipboardGroup.worldToLocal(localPt);
          grabOffsetX = paper.x - localPt.x;
          grabOffsetZ = paper.z - localPt.z;
        }
        paperDragState = {
          paperIndex,
          downClientX: clientX,
          downClientY: clientY,
          lastClientX: clientX,
          lastClientY: clientY,
          maxTravelPx: 0,
          moved: false,
          grabOffsetX,
          grabOffsetZ,
          hitUv: topHit.uv ? topHit.uv.clone() : null,
          hitObject: topHit.object,
        };
        onDirty?.();
        return { handled: true, isDraggingWad: false, isDraggingPaper: true, isDragging: true };
      }
    }

    // 2. Check 4 crumpled wads
    const wadHits = raycaster.intersectObjects(wadClickMeshes, false);
    if (!wadHits || wadHits.length === 0) {
      return { handled: false, isDraggingWad: false, isDraggingPaper: false, isDragging: false };
    }

    const wadIndex = wadHits[0].object.userData?.wadIndex;
    if (typeof wadIndex !== 'number' || !wads[wadIndex]) {
      return { handled: false, isDraggingWad: false, isDraggingPaper: false, isDragging: false };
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
    wad.peekReturnTarget = null;
    const nowMs = performance.now();
    wadDragState = {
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
    return { handled: true, isDraggingWad: true, isDraggingPaper: false, isDragging: true };
  }

  function onPointerMove(raycaster, clientX, clientY) {
    if (paperDragState && raycaster) {
      const paper = tapedPapers[paperDragState.paperIndex];
      const travel = Math.hypot(clientX - paperDragState.downClientX, clientY - paperDragState.downClientY);
      if (travel > paperDragState.maxTravelPx) paperDragState.maxTravelPx = travel;

      if (!paperDragState.moved && travel >= CLICK_MAX_TRAVEL_PX) {
        paperDragState.moved = true;
        tidying = false;
        promotePaperToTop(paperDragState.paperIndex);
        paper.liftTarget = 1;
      }

      if (paperDragState.moved && raycaster.ray.intersectPlane(boardTopPlane, rayHitPt)) {
        clipboardGroup.updateMatrixWorld(true);
        localPt.copy(rayHitPt);
        clipboardGroup.worldToLocal(localPt);

        const clamped = clampPaperToBoard(
          localPt.x + paperDragState.grabOffsetX,
          localPt.z + paperDragState.grabOffsetZ
        );
        const dx = clamped.x - paper.x;
        const dz = clamped.z - paper.z;

        paper.x = clamped.x;
        paper.z = clamped.z;
        paper.targetX = clamped.x;
        paper.targetZ = clamped.z;
        paper.targetTiltX = clamp(dz * 1.1, -0.10, 0.10);
        paper.targetTiltZ = clamp(-dx * 1.1, -0.10, 0.10);
        syncTapedPaperVisuals();
      }

      paperDragState.lastClientX = clientX;
      paperDragState.lastClientY = clientY;
      onDirty?.();
      return true;
    }

    if (!wadDragState || !raycaster) return false;

    const wad = wads[wadDragState.wadIndex];
    const travel = Math.hypot(clientX - wadDragState.downClientX, clientY - wadDragState.downClientY);
    if (travel > wadDragState.maxTravelPx) wadDragState.maxTravelPx = travel;

    if (!raycaster.ray.intersectPlane(tablePlane, rayHitPt)) {
      return true;
    }

    const targetX = clamp(rayHitPt.x + wadDragState.grabOffsetX, -DESK_RIM_HALF_X + WAD_RADIUS, DESK_RIM_HALF_X - WAD_RADIUS);
    const targetZ = clamp(rayHitPt.z + wadDragState.grabOffsetZ, -DESK_RIM_HALF_Z + WAD_RADIUS, DESK_RIM_HALF_Z - WAD_RADIUS);
    const dx = targetX - wad.x;
    const dz = targetZ - wad.z;
    const nowMs = performance.now();

    wad.x = targetX;
    wad.z = targetZ;
    clampWadInsideZone(wad, 0);

    if (Math.hypot(dx, dz) > 0.0012) {
      wadDragState.lastMoveTs = nowMs;
      wadDragState.samples.push({ x: wad.x, z: wad.z, t: nowMs });
      while (
        wadDragState.samples.length > 8 ||
        (wadDragState.samples.length > 2 && nowMs - wadDragState.samples[0].t > 120)
      ) {
        wadDragState.samples.shift();
      }
      applyRollForDelta(wad, dx, dz);
    }

    let dragVx = dx / 0.016;
    let dragVz = dz / 0.016;
    if (wadDragState.samples.length >= 2) {
      const first = wadDragState.samples[0];
      const last = wadDragState.samples[wadDragState.samples.length - 1];
      const spanSec = (last.t - first.t) / 1000;
      if (spanSec >= 0.008) {
        dragVx = clamp((last.x - first.x) / spanSec, -8, 8);
        dragVz = clamp((last.z - first.z) / spanSec, -8, 8);
      }
    }

    resolvePairwiseCollisions(wadDragState.wadIndex, dragVx, dragVz);
    for (let i = 0; i < wads.length; i++) {
      const w = wads[i];
      if (i !== wadDragState.wadIndex) {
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
    if (paperDragState) {
      const st = paperDragState;
      paperDragState = null;
      const paper = tapedPapers[st.paperIndex];
      const cx = typeof clientX === 'number' ? clientX : st.downClientX;
      const cy = typeof clientY === 'number' ? clientY : st.downClientY;
      const travel = Math.max(st.maxTravelPx, Math.hypot(cx - st.downClientX, cy - st.downClientY));

      if (!st.moved && travel < CLICK_MAX_TRAVEL_PX) {
        // Single click (< 7px): check Open ↗ / GitHub UV pills, else lift & float into Center-Screen 3D Inspect Mode!
        if (st.hitObject === paper.cardMesh && st.hitUv) {
          if (matchUvRect(st.hitUv, paper.bundle.openUv)) {
            triggerPaperButtonAction(paper, 'open');
            onDirty?.();
            return true;
          }
          if (paper.item.repoUrl && matchUvRect(st.hitUv, paper.bundle.repoUv)) {
            triggerPaperButtonAction(paper, 'repo');
            onDirty?.();
            return true;
          }
        }
        promotePaperToTop(st.paperIndex);
        openInspectPaper(paper.id);
        onDirty?.();
        return true;
      }

      paper.liftTarget = 0;
      paper.targetTiltX = 0;
      paper.targetTiltZ = 0;
      onDirty?.();
      return true;
    }

    if (!wadDragState) return false;
    const state = wadDragState;
    wadDragState = null;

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

  function handleRaycastClick(hit) {
    if (!hit || !hit.object) return null;

    // 1. Center-Screen Inspect Mode clicks: action buttons remain live; clicking paper body again dismisses!
    if (inspectState.active) {
      if (inspectState.kind === 'clipboard-paper') {
        const paper = tapedPapers[inspectState.paperIndex];
        if (paper && (hit.object === paper.cardMesh || hit.object === paper.tapeMesh)) {
          if (hit.object === paper.cardMesh && hit.uv) {
            if (matchUvRect(hit.uv, paper.bundle.openUv)) {
              triggerPaperButtonAction(paper, 'open');
              return { handled: true, type: 'inspect-paper-open', paperId: paper.id };
            }
            if (paper.item.repoUrl && matchUvRect(hit.uv, paper.bundle.repoUv)) {
              triggerPaperButtonAction(paper, 'repo');
              return { handled: true, type: 'inspect-paper-repo', paperId: paper.id };
            }
          }
          dismissInspect();
          return { handled: true, type: 'inspect-dismiss', paperId: paper.id };
        }
        return null;
      }
      if (inspectState.kind === 'wad-sheet' && hit.object === sheetMesh) {
        const draft = draftsList.find((d) => d.id === inspectState.id);
        if (draft && hit.uv) {
          if (matchUvRect(hit.uv, sheetBundle.refoldUv)) {
            dismissInspect({ instant: true });
            triggerDraftButtonAction(draft, 'refold');
            return { handled: true, type: 'wad-sheet-refold', wadId: draft.id };
          }
          if (matchUvRect(hit.uv, sheetBundle.actionUv)) {
            dismissInspect({ instant: true });
            triggerDraftButtonAction(draft, 'action');
            return { handled: true, type: 'wad-sheet-action', wadId: draft.id };
          }
        }
        dismissInspect();
        return { handled: true, type: 'inspect-dismiss', wadId: inspectState.id };
      }
      return null;
    }

    // 2. Unfolded crumpled sheet on desk: Refold / Action buttons OR Click #2 -> Center-Screen 3D Inspect Mode!
    if (unfoldedWadId !== null && hit.object === sheetMesh) {
      const draft = draftsList.find((d) => d.id === unfoldedWadId);
      if (!draft) return null;
      if (hit.uv) {
        if (matchUvRect(hit.uv, sheetBundle.refoldUv)) {
          triggerDraftButtonAction(draft, 'refold');
          return { handled: true, type: 'wad-sheet-refold', wadId: draft.id };
        }
        if (matchUvRect(hit.uv, sheetBundle.actionUv)) {
          triggerDraftButtonAction(draft, 'action');
          return { handled: true, type: 'wad-sheet-action', wadId: draft.id };
        }
      }
      openInspectWad(draft.id);
      return { handled: true, type: 'wad-sheet-inspect', wadId: draft.id };
    }
    return null;
  }

  // ---------------------------------------------------------------------------
  // Unfold / Refold Creased 3D Sheet + Tidy Board
  // ---------------------------------------------------------------------------
  function openWadSheet(wadId, { instant = false } = {}) {
    const match = wads.find((w) => w.id === wadId) || wads[0];
    if (!match) return;
    const draft = draftsList.find((d) => d.id === match.id) || draftsList[0];

    // Paint the clicked draft's full crisp 1024x1240 CanvasTexture BEFORE unfoldProgress starts (0 -> 1)!
    paintedWadId = draft.id;
    sheetBundle.paintDraft(draft, loadedDraftImgs[draft.id] || null);

    wadDragState = null;
    paperDragState = null;
    match.peekReturnTarget = null;
    match.vx = 0;
    match.vz = 0;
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
    if (inspectState.active && inspectState.kind === 'wad-sheet') {
      dismissInspect({ instant: true });
    }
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

  function tidyBoard({ instant = false } = {}) {
    paperDragState = null;
    tidying = true;
    tapedPapers.forEach((p, idx) => {
      p.stackRank = idx;
      p.targetX = p.homeX;
      p.targetZ = p.homeZ;
      p.targetRotY = p.homeRotY;
      p.liftTarget = 0;
      p.targetTiltX = 0;
      p.targetTiltZ = 0;
      if (instant || isReducedMotion()) {
        p.x = p.homeX;
        p.z = p.homeZ;
        p.rotY = p.homeRotY;
        p.lift = 0;
        p.hop = 0;
        p.tiltX = 0;
        p.tiltZ = 0;
      }
    });
    if (instant || isReducedMotion()) {
      tidying = false;
    }
    syncTapedPaperVisuals();
    onStackChange?.(tapedPapers.map((p) => ({ id: p.id, stackRank: p.stackRank })));
    onDirty?.();
  }

  function triggerQuiverBurst() {
    if (isReducedMotion()) return;
    quiverBurstRemaining = 0.56;
    quiverBurstElapsed = 0;
    onDirty?.();
  }

  function setLayout({ wadsZone: nextZone, clipboardPos: nextClip, mailPos: nextMail, airmailPos: nextAirmail } = {}) {
    if (nextMail || nextAirmail) {
      const mp = nextMail || nextAirmail;
      mailPos = { x: mp.x ?? mailPos.x, z: mp.z ?? mailPos.z };
    }
    if (nextZone) {
      const oldCx = wadsZone.cx;
      const oldCz = wadsZone.cz;
      wadsZone = {
        cx: nextZone.cx ?? wadsZone.cx,
        cz: nextZone.cz ?? wadsZone.cz,
        halfX: Math.max(0.72, nextZone.halfX ?? nextZone.halfH ?? wadsZone.halfX),
        halfZ: Math.max(0.68, nextZone.halfZ ?? nextZone.halfW ?? wadsZone.halfZ),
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
  // Interactive World Hit-Rects for Invisible Opacity:0 Accessibility Hit-Targets
  // ---------------------------------------------------------------------------
  function paperUvToWorldCorners(paper, uv) {
    paper.group.updateMatrixWorld(true);
    const yTop = PAPER_THICK * 0.5 + 0.003;
    const x0 = (uv.uMin - 0.5) * PAPER_W;
    const x1 = (uv.uMax - 0.5) * PAPER_W;
    const zTop = (0.5 - uv.vMax) * PAPER_H;
    const zBot = (0.5 - uv.vMin) * PAPER_H;
    return [
      paper.group.localToWorld(new THREE.Vector3(x0, yTop, zTop)),
      paper.group.localToWorld(new THREE.Vector3(x1, yTop, zTop)),
      paper.group.localToWorld(new THREE.Vector3(x1, yTop, zBot)),
      paper.group.localToWorld(new THREE.Vector3(x0, yTop, zBot)),
    ];
  }

  function sheetUvToWorldCorners(uv) {
    sheetMesh.updateMatrixWorld(true);
    const x0 = (uv.uMin - 0.5) * SHEET_W;
    const x1 = (uv.uMax - 0.5) * SHEET_W;
    const y0 = (uv.vMin - 0.5) * SHEET_H;
    const y1 = (uv.vMax - 0.5) * SHEET_H;
    return [
      sheetMesh.localToWorld(new THREE.Vector3(x0, y1, 0.02)),
      sheetMesh.localToWorld(new THREE.Vector3(x1, y1, 0.02)),
      sheetMesh.localToWorld(new THREE.Vector3(x1, y0, 0.02)),
      sheetMesh.localToWorld(new THREE.Vector3(x0, y0, 0.02)),
    ];
  }

  function getInteractiveHitRects() {
    root.updateMatrixWorld(true);
    const out = [];

    if (inspectState.active && inspectState.progress >= 0.65) {
      if (inspectState.kind === 'clipboard-paper') {
        const p = tapedPapers[inspectState.paperIndex];
        if (p) {
          out.push({
            id: `clip-${p.id}-open`,
            kind: 'link',
            href: p.item.href,
            label: `Open ${p.item.title}`,
            corners: paperUvToWorldCorners(p, p.bundle.openUv),
          });
          if (p.item.repoUrl) {
            out.push({
              id: `clip-${p.id}-repo`,
              kind: 'link',
              href: p.item.repoUrl,
              label: `${p.item.title} on GitHub`,
              corners: paperUvToWorldCorners(p, p.bundle.repoUv),
            });
          }
        }
        return out;
      }
      if (inspectState.kind === 'wad-sheet') {
        const draft = draftsList.find((d) => d.id === inspectState.id);
        if (draft) {
          out.push({
            id: 'wad-sheet-refold',
            kind: 'button',
            label: `Refold ${draft.title} draft`,
            corners: sheetUvToWorldCorners(sheetBundle.refoldUv),
          });
          out.push({
            id: 'wad-sheet-action',
            kind: draft.repoUrl ? 'link' : 'button',
            href: draft.repoUrl || null,
            label: draft.repoUrl ? `View ${draft.title} repository` : `Ask about ${draft.title} via Airmail`,
            corners: sheetUvToWorldCorners(sheetBundle.actionUv),
          });
        }
        return out;
      }
    }

    if (unfoldedWadId !== null && unfoldProgress >= 0.85) {
      const draft = draftsList.find((d) => d.id === unfoldedWadId);
      if (draft) {
        out.push({
          id: 'wad-sheet-refold',
          kind: 'button',
          label: `Refold ${draft.title} draft`,
          corners: sheetUvToWorldCorners(sheetBundle.refoldUv),
        });
        out.push({
          id: 'wad-sheet-action',
          kind: draft.repoUrl ? 'link' : 'button',
          href: draft.repoUrl || null,
          label: draft.repoUrl ? `View ${draft.title} repository` : `Ask about ${draft.title} via Airmail`,
          corners: sheetUvToWorldCorners(sheetBundle.actionUv),
        });
      }
      return out;
    }

    wads.forEach((w, idx) => {
      const draft = draftsList[idx];
      const r = 0.22;
      out.push({
        id: `wad-${w.id}`,
        kind: 'button',
        drag3d: true,
        label: `Unfold draft: ${draft?.title || w.id}`,
        corners: [
          new THREE.Vector3(w.x + r, TABLE_Y + WAD_REST_Y, w.z - r),
          new THREE.Vector3(w.x + r, TABLE_Y + WAD_REST_Y, w.z + r),
          new THREE.Vector3(w.x - r, TABLE_Y + WAD_REST_Y, w.z + r),
          new THREE.Vector3(w.x - r, TABLE_Y + WAD_REST_Y, w.z - r),
        ],
      });
    });

    tapedPapers.forEach((p) => {
      out.push({
        id: `clip-${p.id}-open`,
        kind: 'link',
        href: p.item.href,
        label: `Open ${p.item.title}`,
        corners: paperUvToWorldCorners(p, p.bundle.openUv),
      });
      if (p.item.repoUrl) {
        out.push({
          id: `clip-${p.id}-repo`,
          kind: 'link',
          href: p.item.repoUrl,
          label: `${p.item.title} on GitHub`,
          corners: paperUvToWorldCorners(p, p.bundle.repoUv),
        });
      }
    });

    return out;
  }

  // ---------------------------------------------------------------------------
  // Frame Update (0 FPS Idle Sleep When Settled)
  // ---------------------------------------------------------------------------
  function update(dt, nowSec, state = {}) {
    const stepDt = Math.min(0.05, Math.max(0.001, Number(dt) || 0.016));
    const sec = typeof nowSec === 'number' ? nowSec : performance.now() * 0.001;
    const activeStation = state.activeStation || 'scrapbook';
    const allowShake = Boolean(state.allowShake);
    const rm = isReducedMotion();

    if (state.camera) inspectCameraRef = state.camera;

    if (activeStation === 'notebook') {
      userSettledInAct4 = false;
    }

    let anyActive = false;

    // 1. Wads velocity integration & damping
    const damp = Math.exp(-FRICTION_RATE * stepDt);
    const draggedWadIdx = wadDragState ? wadDragState.wadIndex : -1;
    if (wadDragState || paperDragState) anyActive = true;

    for (let i = 0; i < wads.length; i++) {
      const w = wads[i];
      if (i === draggedWadIdx) {
        w.peekReturnTarget = null;
        continue;
      }
      if (w.peekReturnTarget) {
        const tdx = w.peekReturnTarget.x - w.x;
        const tdz = w.peekReturnTarget.z - w.z;
        const tDist = Math.hypot(tdx, tdz);
        if (tDist < 0.08 && Math.hypot(w.vx, w.vz) < 0.25) {
          const wasRollback = Boolean(w.peekReturnTarget.isRollback);
          w.x = w.peekReturnTarget.x;
          w.z = w.peekReturnTarget.z;
          w.vx = 0;
          w.vz = 0;
          w.peekReturnTarget = null;
          if (wasRollback) {
            w.preBookPos = null;
            if (peekRolledWadId === w.id) peekRolledWadId = null;
          }
        } else {
          // Gentle steering + rolling tumble toward peek corner
          const desiredSpeed = clamp(tDist * 4.2, 0.45, 5.2);
          const dVx = (tdx / Math.max(0.001, tDist)) * desiredSpeed;
          const dVz = (tdz / Math.max(0.001, tDist)) * desiredSpeed;
          const steerK = 1 - Math.exp(-6.5 * stepDt);
          w.vx = lerp(w.vx, dVx, steerK);
          w.vz = lerp(w.vz, dVz, steerK);
          w.x += w.vx * stepDt;
          w.z += w.vz * stepDt;
          clampWadInsideZone(w, 0.35);
          anyActive = true;
        }
        continue;
      }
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

    // 2. Pairwise elastic wad collisions
    if (resolvePairwiseCollisions(draggedWadIdx, 0, 0)) {
      for (let i = 0; i < wads.length; i++) {
        if (Math.hypot(wads[i].vx, wads[i].vz) >= SLEEP_SPEED) anyActive = true;
      }
    }

    // 3. Rolling quaternions
    for (let i = 0; i < wads.length; i++) {
      const w = wads[i];
      const dx = w.x - w.prevX;
      const dz = w.z - w.prevZ;
      if (Math.hypot(dx, dz) > 1e-5) applyRollForDelta(w, dx, dz);
      w.prevX = w.x;
      w.prevZ = w.z;
    }

    // 4. Wad lift & periodic shake bursts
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
      !wadDragState &&
      !paperDragState &&
      unfoldedWadId === null &&
      unfoldProgress <= 0.005 &&
      !(activeStation === 'scrapbook' && userSettledInAct4);

    if (periodicShakeActive) anyActive = true;

    const liftRate = 1 - Math.exp(-18 * stepDt);
    for (let i = 0; i < wads.length; i++) {
      const w = wads[i];
      const liftTarget = i === draggedWadIdx ? 1 : 0;
      if (Math.abs(w.lift - liftTarget) > 0.003) {
        w.lift = rm ? liftTarget : lerp(w.lift, liftTarget, liftRate);
        if (Math.abs(w.lift - liftTarget) <= 0.003) w.lift = liftTarget;
        else anyActive = true;
      } else {
        w.lift = liftTarget;
      }

      let angleDeg = 0;
      let hopY = 0;
      if (!rm && i !== draggedWadIdx && w.lift < 0.05 && Math.hypot(w.vx, w.vz) < SLEEP_SPEED) {
        if (burstActive) {
          const localT = clamp01((quiverBurstElapsed - i * 0.04) / 0.44);
          if (localT > 0 && localT < 1) {
            const env = Math.sin(Math.PI * localT);
            angleDeg = Math.sin(localT * Math.PI * 6) * 3.4 * env;
            hopY = Math.abs(Math.sin(localT * Math.PI * 2)) * 0.022 * env;
          }
        } else if (periodicShakeActive) {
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

    // 5. Taped Paper Peel-Lift, Velocity Tilt, Hop & Tidy Glide
    const glideK = 1 - Math.exp(-14 * stepDt);
    let anyPaperMoving = false;
    for (let i = 0; i < tapedPapers.length; i++) {
      const p = tapedPapers[i];
      if (Math.abs(p.lift - p.liftTarget) > 0.003) {
        p.lift = rm ? p.liftTarget : lerp(p.lift, p.liftTarget, liftRate);
        if (Math.abs(p.lift - p.liftTarget) <= 0.003) p.lift = p.liftTarget;
        else anyPaperMoving = true;
      } else {
        p.lift = p.liftTarget;
      }

      if (p.hop > 0.004) {
        p.hop = rm ? 0 : p.hop * Math.exp(-11 * stepDt);
        if (p.hop <= 0.004) p.hop = 0;
        else anyPaperMoving = true;
      } else {
        p.hop = 0;
      }

      if (Math.abs(p.tiltX - p.targetTiltX) > 0.002 || Math.abs(p.tiltZ - p.targetTiltZ) > 0.002) {
        p.tiltX = rm ? p.targetTiltX : lerp(p.tiltX, p.targetTiltX, glideK);
        p.tiltZ = rm ? p.targetTiltZ : lerp(p.tiltZ, p.targetTiltZ, glideK);
        if (Math.abs(p.tiltX - p.targetTiltX) <= 0.002) p.tiltX = p.targetTiltX;
        if (Math.abs(p.tiltZ - p.targetTiltZ) <= 0.002) p.tiltZ = p.targetTiltZ;
        if (p.tiltX !== p.targetTiltX || p.tiltZ !== p.targetTiltZ) anyPaperMoving = true;
      }

      if (
        Math.abs(p.x - p.targetX) > 0.002 ||
        Math.abs(p.z - p.targetZ) > 0.002 ||
        Math.abs(p.rotY - p.targetRotY) > 0.002
      ) {
        p.x = rm ? p.targetX : lerp(p.x, p.targetX, glideK);
        p.z = rm ? p.targetZ : lerp(p.z, p.targetZ, glideK);
        p.rotY = rm ? p.targetRotY : lerp(p.rotY, p.targetRotY, glideK);
        if (Math.hypot(p.x - p.targetX, p.z - p.targetZ) < 0.002 && Math.abs(p.rotY - p.targetRotY) < 0.002) {
          p.x = p.targetX;
          p.z = p.targetZ;
          p.rotY = p.targetRotY;
        } else {
          anyPaperMoving = true;
        }
      }
    }
    if (!anyPaperMoving) tidying = false;
    else anyActive = true;

    // 6. Unfolded 3D Creased Sheet Interpolation
    if (Math.abs(unfoldProgress - unfoldTarget) > 0.001 && !inspectState.active && inspectState.progress <= 0.002) {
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

    // 7. Center-Screen 3D Paper Inspect Mode lift/return & damped ±7° cursor tilt
    if (inspectState.active || inspectState.progress > 0.001) {
      const step = rm ? 1 : stepDt / INSPECT_DURATION_SEC;
      if (inspectState.target > inspectState.progress) {
        inspectState.progress = Math.min(1, inspectState.progress + step);
        anyActive = true;
      } else if (inspectState.target < inspectState.progress) {
        inspectState.progress = Math.max(0, inspectState.progress - step);
        anyActive = true;
      }

      const targetTiltX = inspectState.active && !rm ? -inspectState.pointerNy * INSPECT_MAX_TILT_RAD : 0;
      const targetTiltY = inspectState.active && !rm ? inspectState.pointerNx * INSPECT_MAX_TILT_RAD : 0;
      const tiltK = rm ? 1 : 1 - Math.exp(-10.5 * stepDt);
      inspectState.tiltX = lerp(inspectState.tiltX, targetTiltX, tiltK);
      inspectState.tiltY = lerp(inspectState.tiltY, targetTiltY, tiltK);
      if (Math.abs(inspectState.tiltX - targetTiltX) > 0.001 || Math.abs(inspectState.tiltY - targetTiltY) > 0.001) {
        anyActive = true;
      } else {
        inspectState.tiltX = targetTiltX;
        inspectState.tiltY = targetTiltY;
      }

      if (inspectState.progress <= 0.001 && !inspectState.active) {
        inspectState.progress = 0;
        if (inspectState.kind === 'wad-sheet') {
          unfoldedShadowMesh.visible = true;
          sheetMesh.renderOrder = 5;
          applyUnfoldedSheetPose();
        }
        inspectState.kind = null;
        inspectState.id = null;
        inspectState.paperIndex = -1;
        inspectVignetteMesh.visible = false;
        inspectVignetteMat.opacity = 0;
      } else {
        applyInspectVisuals(state.camera || inspectCameraRef);
      }
    }

    syncWadVisuals();
    syncTapedPaperVisuals();
    return anyActive;
  }

  function getDebugState() {
    root.updateMatrixWorld(true);
    clipBottomMarker.getWorldPosition(tmpWorldPosA);

    const paperSnapshots = tapedPapers.map((p) => {
      p.cardMesh.getWorldPosition(tmpWorldPosB);
      return {
        id: p.id,
        x: +p.x.toFixed(4),
        z: +p.z.toFixed(4),
        worldX: +tmpWorldPosB.x.toFixed(4),
        worldY: +tmpWorldPosB.y.toFixed(4),
        worldZ: +tmpWorldPosB.z.toFixed(4),
        stackRank: p.stackRank,
        lift: +p.lift.toFixed(3),
        tapeCount: p.tapeMeshes.length,
        tape: {
          x: +p.tapeSpec.x.toFixed(4),
          z: +p.tapeSpec.z.toFixed(4),
          angleDeg: p.tapeSpec.angleDeg,
        },
      };
    });

    const peekRolledWad = peekRolledWadId ? wads.find((w) => w.id === peekRolledWadId) : null;

    return {
      wads: wads.map((w) => ({
        id: w.id,
        x: +w.x.toFixed(4),
        z: +w.z.toFixed(4),
        vx: +w.vx.toFixed(4),
        vz: +w.vz.toFixed(4),
        shakeAngleDeg: w.shakeAngleDeg,
        preBookPos: w.preBookPos ? { x: +w.preBookPos.x.toFixed(4), z: +w.preBookPos.z.toFixed(4) } : null,
      })),
      shakeAngles: wads.map((w) => w.shakeAngleDeg),
      unfoldedWadId,
      paintedWadId,
      sheetTexturePopulated: Boolean(paintedWadId),
      unfoldProgress: +unfoldProgress.toFixed(4),
      maxVertexZ: +currentMaxVertexZ.toFixed(4),
      inAct3PeekZone: isAnyWadInPeekZone(),
      peekRolledWadId,
      preBookPos: peekRolledWad?.preBookPos
        ? { x: +peekRolledWad.preBookPos.x.toFixed(4), z: +peekRolledWad.preBookPos.z.toFixed(4) }
        : null,
      inspectMode: {
        active: Boolean(inspectState.active),
        kind: inspectState.kind,
        id: inspectState.id,
        progress: +inspectState.progress.toFixed(4),
        rotX: +inspectState.tiltX.toFixed(4),
        rotY: +inspectState.tiltY.toFixed(4),
        viewportHeightRatio: inspectState.active ? INSPECT_VIEWPORT_HEIGHT_RATIO : 0,
        targetPos: inspectState.lastTargetPos,
      },
      tapeCountPerPaper: tapedPapers.map((p) => p.tapeMeshes.length),
      totalTapeStrips: tapedPapers.reduce((acc, p) => acc + p.tapeMeshes.length, 0),
      rulerPos: { x: +rulerWorldCenter.x.toFixed(4), z: +rulerWorldCenter.z.toFixed(4), len: RULER_LEN },
      penPos: { x: +penWorldCenter.x.toFixed(4), z: +penWorldCenter.z.toFixed(4), len: PEN_LEN },
      propObbs: getDeskPropObbs(),
      isBusy: Boolean(
        wadDragState !== null ||
        (paperDragState && paperDragState.moved) ||
        inspectState.active ||
        (unfoldedWadId !== null && unfoldTarget > 0)
      ),
      isDraggingWad: wadDragState !== null,
      isDraggingPaper: paperDragState !== null && paperDragState.moved,
      boardW: BOARD_W,
      boardH: BOARD_H,
      boardDepth: BOARD_DEPTH,
      paperW: PAPER_W,
      paperH: PAPER_H,
      tapedPapers: paperSnapshots,
      tapedPaperWorldYs: paperSnapshots.map((p) => p.worldY),
      clipboardClipBottomWorldX: +tmpWorldPosA.x.toFixed(4),
      clipboardClipBottomWorldZ: +tmpWorldPosA.z.toFixed(4),
    };
  }

  function dispose() {
    disposed = true;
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
  syncTapedPaperVisuals();
  currentMaxVertexZ = updateUnfoldedSheetVertices(sheetGeo, 0);

  return {
    group: root,
    BOARD_W,
    BOARD_H,
    BOARD_DEPTH,
    PAPER_W,
    PAPER_H,
    wadClickMeshes,
    tapedPaperCardMeshes,
    clipboardClickMeshes,
    rulerMesh,
    penGroup,
    inspectVignetteMesh,
    unfoldedSheetMesh: sheetMesh,
    unfoldedSheetCorners,
    get inAct3PeekZone() { return isAnyWadInPeekZone(); },
    ensurePeekWad,
    returnPeekWadToPreBook,
    isAnyWadInPeekZone,
    getDeskPropObbs,
    setInspectCamera(cam) { inspectCameraRef = cam; },
    isInspectOpen: () => Boolean(inspectState.active),
    openInspectPaper,
    openInspectWad,
    dismissInspect,
    setInspectPointer,
    setLayout,
    update,
    tidyBoard,
    triggerQuiverBurst,
    onPointerDown,
    onPointerMove,
    onPointerUp,
    handleRaycastClick,
    getInteractiveHitRects,
    openWadSheet,
    closeWadSheet,
    isDraggingWad: () => wadDragState !== null,
    isDraggingPaper: () => Boolean(paperDragState && paperDragState.moved),
    isDraggingTapedPaper: () => Boolean(paperDragState && paperDragState.moved),
    isDraggingAny: () => wadDragState !== null || paperDragState !== null,
    isUnfoldedOpen: () => unfoldedWadId !== null && unfoldTarget > 0,
    isBusy: () => Boolean(wadDragState !== null || paperDragState !== null || inspectState.active || (unfoldedWadId !== null && unfoldTarget > 0)),
    getOpenWadId: () => unfoldedWadId,
    getDebugState,
    dispose,
  };
}
