// Station 03 — 100% Zero-Pop 3D Hardcover Field Notebook ("ENUHRI PRESS · FIELD NOTEBOOK")
// Pass 4A: True hardcover overhang (COVER 2.12x2.86 vs PAGE 1.92x2.54 -> 0.16 top/bottom/fore-edge, 0.04 gutter),
// single left-side page surface mounted inside frontCoverPivot (zero insideFrontFace vs leftBlockMesh fighting),
// continuous thickness transfer across (openProgress, leaf1T, leaf2T) with zero settle twitch,
// darker heavily-aged RAISED 3D physical Passport card (+0.015 above Page 1, tilted -0.8 deg) with 4 vintage
// corner photo-mount pockets & baked shadow, 3 die-cut trapezoidal archival paper divider tabs (clear of spine),
// 1280x1700 per-page high-contrast ink canvases, crisp ~240ms physical rubber-stamp slam animation on Diary,
// and static 3D vintage wooden-handle rubber stamper + tin ink pad resting beside the right fore-edge.
// Exports: turnLeaf(geometry, progress), createBook3D(THREE, opts)

import { PROFILE, PASSPORT_STAMPS, NOTEBOOK_PAGES, NOTEBOOK_BOOKMARKS } from './desk-data.js';

const TABLE_Y = 0.012;
const DEFAULT_BOOK_POS = { x: -2.55, y: TABLE_Y + 0.018, z: -0.35 };
const DEFAULT_BOOK_ROT_Y = (-Math.PI / 2) - (22.5 * Math.PI) / 180;

// True physical hardcover squares overhang: 0.16 top, 0.16 bottom, 0.16 fore-edge, 0.04 gutter inset
const PAGE_W = 1.92;
const PAGE_H = 2.54;
const COVER_W = 2.12;
const COVER_H = 2.86;
const GUTTER_INSET = 0.04;
const COVER_T = 0.052;
const TOTAL_STACK = 0.21;
const THICK_CLOSED_LEFT = 0.010;

// Raised 3D Physical Passport Card mounted on Page 1
const PASSPORT_CARD_W = 1.64;
const PASSPORT_CARD_H = 2.22;
const PASSPORT_CARD_DEPTH = 0.016;
const PASSPORT_CARD_Z = 0.015;
const PASSPORT_TILT_RAD = (-0.8 * Math.PI) / 180;

// Die-cut trapezoidal archival cardstock divider tabs (clear of spine barrel: slotX - baseHW >= 0.44)
const TAB_BASE_W = 0.48;
const TAB_TOP_W = 0.36;
const TAB_HEIGHT = 0.50;
const TAB_DEPTH = 0.006;
const TAB_Y_CENTER = PAGE_H / 2 + 0.12; // Bottom 1.14 tucked inside top edge (1.27), top 1.64 protruding 0.21 past cover (1.43)
const TAB_SLOTS_X = [0.68, 1.18, 1.68]; // Spans [0.44..0.92], [0.94..1.42], [1.44..1.92] — strictly clear of spine!

// Rubber-stamp slam animation duration (ms)
const STAMP_SLAM_MS = 240;

// Per-page high-resolution canvas dimensions (2560x1700 full spread)
const PAGE_CANVAS_W = 1280;
const PAGE_CANVAS_H = 1700;

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function easeOutCubic(t) {
  const u = clamp01(t);
  return 1 - Math.pow(1 - u, 3);
}

function formatTodaySealDate() {
  const now = new Date();
  const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  return `${months[now.getMonth()]} ${now.getDate()}, ${now.getFullYear()}`;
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

// Start with a stock THREE.PlaneGeometry(width, height, 40, ny).
// The gutter is at local x = 0. Positive z faces the reader (world +Y when bookFlat is rotated -PI/2 around X).
export function turnLeaf(geometry, progress) {
  const { width, height, widthSegments: nx, heightSegments: ny } = geometry.parameters;
  const pos = geometry.attributes.position;
  const t = clamp01(progress);
  const curl = 0.82 * Math.sin(Math.PI * t);
  let x = 0;
  let z = 0;
  for (let i = 0; i <= nx; i++) {
    if (i > 0) {
      const u = (i - 0.5) / nx;
      const angle = Math.PI * t + curl * (0.5 - u);
      x += (Math.cos(angle) * width) / nx;
      z += (Math.sin(angle) * width) / nx;
    }
    for (let row = 0; row <= ny; row++) {
      pos.setXYZ(row * (nx + 1) + i, x, height * (0.5 - row / ny), z);
    }
  }
  pos.needsUpdate = true;
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
}

function sampleTurnLeafPose(width, progress, uFrac, nx = 40) {
  const t = clamp01(progress);
  const curl = 0.82 * Math.sin(Math.PI * t);
  const targetI = clamp01(uFrac) * nx;
  const fullSteps = Math.floor(targetI);
  const frac = targetI - fullSteps;

  let x = 0;
  let z = 0;
  let angle = Math.PI * t + curl * (0.5 - clamp01(uFrac));

  for (let i = 1; i <= fullSteps; i++) {
    const u = (i - 0.5) / nx;
    const a = Math.PI * t + curl * (0.5 - u);
    x += (Math.cos(a) * width) / nx;
    z += (Math.sin(a) * width) / nx;
    angle = a;
  }
  if (frac > 1e-4 && fullSteps < nx) {
    const u = (fullSteps + frac * 0.5) / nx;
    const a = Math.PI * t + curl * (0.5 - u);
    x += (Math.cos(a) * width * frac) / nx;
    z += (Math.sin(a) * width * frac) / nx;
    angle = a;
  }
  return { x, z, angle };
}

function createNavyLinenTexture(THREE, maxAniso) {
  const w = 1024;
  const h = 1382; // Matches COVER_W:COVER_H (2.12:2.86)
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#1D2C42');
  g.addColorStop(0.55, '#172336');
  g.addColorStop(1, '#111B2B');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Fine woven linen crosshatch
  ctx.fillStyle = 'rgba(255, 245, 224, 0.04)';
  for (let y = 0; y < h; y += 6) ctx.fillRect(0, y, w, 1.5);
  ctx.fillStyle = 'rgba(8, 12, 20, 0.10)';
  for (let x = 0; x < w; x += 6) ctx.fillRect(x, 0, 1.5, h);

  // Spine hinge deboss crease near left edge
  const crease = ctx.createLinearGradient(56, 0, 108, 0);
  crease.addColorStop(0, 'rgba(6, 10, 16, 0.54)');
  crease.addColorStop(0.5, 'rgba(255, 236, 198, 0.09)');
  crease.addColorStop(1, 'rgba(6, 10, 16, 0.0)');
  ctx.fillStyle = crease;
  ctx.fillRect(56, 0, 52, h);

  // Debossed gold double-rule frame
  ctx.strokeStyle = '#D4AE64';
  ctx.lineWidth = 5;
  ctx.strokeRect(118, 86, w - 198, h - 172);
  ctx.strokeStyle = 'rgba(212, 174, 100, 0.55)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(138, 106, w - 238, h - 212);

  const cx = (118 + (w - 80)) / 2;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.font = '600 34px "IBM Plex Mono", Consolas, monospace';
  ctx.fillStyle = '#DCBB7A';
  ctx.fillText('ENUHRI PRESS', cx, 256);

  ctx.fillStyle = 'rgba(220, 187, 122, 0.65)';
  ctx.fillRect(cx - 178, 308, 356, 3);

  ctx.fillStyle = '#EAD094';
  ctx.font = '700 94px "Newsreader", Georgia, serif';
  ctx.fillText('FIELD', cx, 498);
  ctx.fillText('NOTEBOOK', cx, 612);

  ctx.save();
  ctx.translate(cx, 780);
  ctx.rotate(Math.PI / 4);
  ctx.strokeStyle = '#D4AE64';
  ctx.lineWidth = 4.5;
  ctx.strokeRect(-44, -44, 88, 88);
  ctx.strokeStyle = 'rgba(212, 174, 100, 0.6)';
  ctx.lineWidth = 2.2;
  ctx.strokeRect(-26, -26, 52, 52);
  ctx.restore();

  ctx.fillStyle = '#DEC38B';
  ctx.font = '500 40px "Newsreader", Georgia, serif';
  ctx.fillText('Passport · Diary · Toolkit', cx, 944);

  ctx.fillStyle = 'rgba(220, 187, 122, 0.55)';
  ctx.fillRect(cx - 128, 1054, 256, 3);

  ctx.fillStyle = '#CBA96B';
  ctx.font = '600 30px "IBM Plex Mono", Consolas, monospace';
  ctx.fillText('ISSUE 04 · MANILA', cx, 1138);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

function createLinenPlainTexture(THREE) {
  const s = 128;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#172336';
  ctx.fillRect(0, 0, s, s);
  ctx.fillStyle = 'rgba(255, 245, 224, 0.048)';
  for (let y = 0; y < s; y += 3) ctx.fillRect(0, y, s, 1);
  ctx.fillStyle = 'rgba(5, 9, 16, 0.13)';
  for (let x = 0; x < s; x += 3) ctx.fillRect(x, 0, 1, s);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 6);
  return tex;
}

function createPageEdgeTexture(THREE) {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#EAE0CC';
  ctx.fillRect(0, 0, 64, 256);
  for (let y = 0; y < 256; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(92, 74, 48, 0.28)' : 'rgba(255, 252, 244, 0.36)';
    ctx.fillRect(0, y, 64, 1.4);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createEndpaperTexture(THREE) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 340;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#EFE6D2';
  ctx.fillRect(0, 0, 256, 340);
  ctx.strokeStyle = 'rgba(28, 46, 76, 0.09)';
  ctx.lineWidth = 1.2;
  for (let x = -340; x < 600; x += 18) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 340, 340);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(28, 46, 76, 0.14)';
  ctx.lineWidth = 2;
  ctx.strokeRect(10, 10, 236, 320);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createRadialShadowTex(THREE) {
  const s = 128;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(s / 2, s / 2, s * 0.08, s / 2, s / 2, s * 0.48);
  g.addColorStop(0, 'rgba(8, 5, 3, 0.72)');
  g.addColorStop(0.55, 'rgba(8, 5, 3, 0.30)');
  g.addColorStop(1, 'rgba(8, 5, 3, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  const tex = new THREE.CanvasTexture(c);
  return tex;
}

function createCardDropShadowTex(THREE) {
  const w = 256;
  const h = 340;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, w, h);
  [
    { inset: 6, r: 18, alpha: 0.12 },
    { inset: 12, r: 14, alpha: 0.18 },
    { inset: 18, r: 12, alpha: 0.28 },
    { inset: 24, r: 10, alpha: 0.34 },
  ].forEach(({ inset, r, alpha }) => {
    ctx.fillStyle = `rgba(18, 13, 8, ${alpha})`;
    roundRectPath(ctx, inset, inset, w - inset * 2, h - inset * 2, r);
    ctx.fill();
  });
  const tex = new THREE.CanvasTexture(c);
  return tex;
}

function createWoodGrainTexture(THREE, baseHex = '#623821', darkHex = '#3E2012', lightHex = '#8A5636') {
  const s = 128;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, s, s);
  for (let i = 0; i < 42; i++) {
    const y = (i / 42) * s;
    ctx.strokeStyle = i % 2 === 0 ? darkHex : lightHex;
    ctx.globalAlpha = i % 2 === 0 ? 0.24 : 0.14;
    ctx.lineWidth = 1.6 + (i % 3);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(s * 0.33, y + Math.sin(i) * 4, s * 0.66, y - Math.cos(i) * 4, s, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

// =============================================================================
// Die-Cut Trapezoidal Archival Cardstock Divider Tabs (0.006 depth, sloped shoulders)
// =============================================================================

function createTrapezoidalTabGeometry(THREE, baseW, topW, h, depth) {
  const bhw = baseW / 2;
  const thw = topW / 2;
  const hh = h / 2;
  const r = 0.026;
  const shoulderY = hh - 0.28; // Lower rectangular insertion band stays straight behind page edge

  const shape = new THREE.Shape();
  shape.moveTo(-bhw, -hh);
  shape.lineTo(bhw, -hh);
  shape.lineTo(bhw, shoulderY);
  shape.lineTo(thw + r * 0.4, hh - r);
  shape.quadraticCurveTo(thw, hh, thw - r, hh);
  shape.lineTo(-thw + r, hh);
  shape.quadraticCurveTo(-thw, hh, -thw - r * 0.4, hh - r);
  shape.lineTo(-bhw, shoulderY);
  shape.closePath();

  const bevelT = 0.001;
  const coreDepth = Math.max(0.003, depth - bevelT * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: coreDepth,
    bevelEnabled: true,
    bevelThickness: bevelT,
    bevelSize: 0.001,
    bevelSegments: 1,
    curveSegments: 6,
  });
  geo.translate(0, 0, -coreDepth / 2);
  geo.computeVertexNormals();
  // Normalize front/back UVs to [0..1]; flip back-face (-Z) U horizontally so flipped left-stack tabs read unmirrored!
  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const py = pos.getY(i);
    const nz = norm.getZ(i);
    const u = clamp01((px + bhw) / baseW);
    const v = clamp01((py + hh) / h);
    uv.setXY(i, nz < -0.5 ? 1 - u : u, v);
  }
  uv.needsUpdate = true;
  geo.computeBoundingSphere();
  return { geo, shape };
}

function createArchivalTabBundle(THREE, label, hexColor, maxAniso) {
  const W = 512;
  const H = 512;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;

  function paint(active = false) {
    ctx.fillStyle = hexColor;
    ctx.fillRect(0, 0, W, H);

    // Subtle dyed cardstock vertical gradient (sun-warmed top edge -> deeper base near page slot)
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0.0, 'rgba(255, 244, 224, 0.16)');
    g.addColorStop(0.32, 'rgba(255, 244, 224, 0.04)');
    g.addColorStop(0.58, 'rgba(12, 8, 6, 0.18)');
    g.addColorStop(1.0, 'rgba(8, 6, 4, 0.34)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // Authentic fibrous cardstock tooth & speckling
    for (let i = 0; i < 1100; i++) {
      const fx = (i * 197 + 13) % W;
      const fy = (i * 131 + 29) % H;
      ctx.fillStyle = i % 3 === 0
        ? 'rgba(245, 232, 206, 0.065)'
        : i % 3 === 1
          ? 'rgba(16, 10, 6, 0.095)'
          : 'rgba(235, 220, 195, 0.04)';
      ctx.fillRect(fx, fy, (i % 4) + 1.2, 1.4);
    }

    // Horizontal fold crease & page-edge shadow line where tab emerges past cover rim (y ≈ 42% from top)
    const creaseY = Math.round(H * 0.42);
    ctx.fillStyle = 'rgba(255, 242, 218, 0.22)';
    ctx.fillRect(0, creaseY - 2, W, 2);
    ctx.fillStyle = 'rgba(10, 6, 4, 0.28)';
    ctx.fillRect(0, creaseY, W, 5);

    // Inked edge wear along upper trapezoid rim
    ctx.strokeStyle = active ? 'rgba(239, 230, 212, 0.72)' : 'rgba(24, 18, 12, 0.36)';
    ctx.lineWidth = active ? 8 : 5;
    ctx.beginPath();
    ctx.moveTo(64, 12);
    ctx.lineTo(W - 64, 12);
    ctx.stroke();

    // Soft double ruled stamped badge border lowered & centered in exposed upper trapezoid (y: 70..196, above cover crease 215)
    if (active) {
      ctx.fillStyle = 'rgba(239, 230, 212, 0.16)';
      roundRectPath(ctx, 64, 70, W - 128, 124, 10);
      ctx.fill();
      ctx.strokeStyle = '#EFE6D4';
      ctx.lineWidth = 4.5;
      roundRectPath(ctx, 64, 70, W - 128, 124, 10);
      ctx.stroke();
    } else {
      ctx.strokeStyle = 'rgba(239, 230, 212, 0.34)';
      ctx.lineWidth = 2.8;
      roundRectPath(ctx, 68, 74, W - 136, 118, 8);
      ctx.stroke();
    }

    // Vintage stamped warm cream monospace lettering centered cleanly inside exposed trapezoid
    ctx.fillStyle = '#EFE6D4';
    ctx.font = '700 38px "IBM Plex Mono", Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, W / 2, 134);

    tex.needsUpdate = true;
  }

  paint(false);
  return { tex, paint };
}

// =============================================================================
// Darker, Heavily-Aged Separate 3D Physical Passport Card Texture (1024x1380)
// =============================================================================

function createPassportCardTextureBundle(THREE, maxAniso) {
  const W = 1024;
  const H = 1380;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;

  const stampLayouts = [
    { id: 'udm-bsit', cx: 222, cy: 696, hw: 108, hh: 108 },
    { id: 'tesda-nc2', cx: 512, cy: 688, hw: 132, hh: 74 },
    { id: 'aws-prompt', cx: 800, cy: 700, hw: 128, hh: 82 },
    { id: 'umak-itso', cx: 342, cy: 970, hw: 112, hh: 112 },
    { id: 'slay-hacks', cx: 680, cy: 978, hw: 110, hh: 110 },
  ];

  const pxRectToUv = (r) => ({
    uMin: r.x0 / W,
    uMax: r.x1 / W,
    vMin: 1 - r.y1 / H,
    vMax: 1 - r.y0 / H,
  });

  const stampHitRegions = stampLayouts.map((lay) => ({
    id: lay.id,
    ...pxRectToUv({
      x0: lay.cx - lay.hw,
      y0: lay.cy - lay.hh,
      x1: lay.cx + lay.hw,
      y1: lay.cy + lay.hh,
    }),
  }));

  function paint(portraitImg = null, selectedId = null, verifiedSet = new Set()) {
    // Noticeably darker heavily-aged vintage parchment/manila cardstock (#D5BC8E center -> #BFA170 edges)
    const bg = ctx.createRadialGradient(W * 0.48, H * 0.46, W * 0.14, W * 0.5, H * 0.5, W * 0.78);
    bg.addColorStop(0.0, '#D5BC8E');
    bg.addColorStop(0.62, '#CBB07E');
    bg.addColorStop(1.0, '#BFA170');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Rich organic paper fiber grain & vintage foxing/age speckles
    let seed = 41927;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < 3200; i++) {
      const fx = rand() * W;
      const fy = rand() * H;
      const w = 1 + rand() * 3.8;
      const h = 1 + rand() * 1.6;
      ctx.fillStyle = i % 3 === 0
        ? 'rgba(72, 48, 22, 0.085)'
        : i % 3 === 1
          ? 'rgba(248, 232, 198, 0.10)'
          : 'rgba(104, 72, 34, 0.055)';
      ctx.fillRect(fx, fy, w, h);
    }

    // Scattered warm rust/sepia foxing spots
    for (let i = 0; i < 42; i++) {
      const sx = 32 + rand() * (W - 64);
      const sy = 32 + rand() * (H - 64);
      const sr = 3 + rand() * 16;
      const fg = ctx.createRadialGradient(sx, sy, 0, sx, sy, sr);
      fg.addColorStop(0, `rgba(116, 76, 36, ${0.06 + rand() * 0.08})`);
      fg.addColorStop(1, 'rgba(116, 76, 36, 0.0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }

    // Darkened worn perimeter edge vignette
    const edgeShade = ctx.createLinearGradient(0, 0, W, 0);
    edgeShade.addColorStop(0, 'rgba(66, 44, 18, 0.24)');
    edgeShade.addColorStop(0.06, 'rgba(66, 44, 18, 0.0)');
    edgeShade.addColorStop(0.94, 'rgba(66, 44, 18, 0.0)');
    edgeShade.addColorStop(1, 'rgba(66, 44, 18, 0.26)');
    ctx.fillStyle = edgeShade;
    ctx.fillRect(0, 0, W, H);

    const edgeShadeV = ctx.createLinearGradient(0, 0, 0, H);
    edgeShadeV.addColorStop(0, 'rgba(66, 44, 18, 0.22)');
    edgeShadeV.addColorStop(0.05, 'rgba(66, 44, 18, 0.0)');
    edgeShadeV.addColorStop(0.95, 'rgba(66, 44, 18, 0.0)');
    edgeShadeV.addColorStop(1, 'rgba(66, 44, 18, 0.28)');
    ctx.fillStyle = edgeShadeV;
    ctx.fillRect(0, 0, W, H);

    // Worn double-line security guilloché border
    roundRectPath(ctx, 26, 26, W - 52, H - 52, 16);
    ctx.strokeStyle = '#5B4324';
    ctx.lineWidth = 4.5;
    ctx.stroke();

    roundRectPath(ctx, 42, 42, W - 84, H - 84, 12);
    ctx.strokeStyle = '#6E522C';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.save();
    roundRectPath(ctx, 50, 50, W - 100, H - 100, 10);
    ctx.clip();

    // Fine interlocking guilloché wave field
    ctx.strokeStyle = 'rgba(72, 50, 24, 0.11)';
    ctx.lineWidth = 1.6;
    for (let gy = 84; gy < H - 64; gy += 56) {
      ctx.beginPath();
      for (let gx = 46; gx <= W - 46; gx += 26) {
        const wy = gy + Math.sin(gx * 0.028) * 16;
        if (gx === 46) ctx.moveTo(gx, wy);
        else ctx.lineTo(gx, wy);
      }
      ctx.stroke();

      ctx.beginPath();
      for (let gx = 46; gx <= W - 46; gx += 26) {
        const wy = gy - Math.sin(gx * 0.028 + 0.9) * 12;
        if (gx === 46) ctx.moveTo(gx, wy);
        else ctx.lineTo(gx, wy);
      }
      ctx.stroke();
    }

    // Center horizontal crease
    const midG = ctx.createLinearGradient(0, H * 0.48, 0, H * 0.52);
    midG.addColorStop(0, 'rgba(54, 34, 12, 0.0)');
    midG.addColorStop(0.45, 'rgba(54, 34, 12, 0.18)');
    midG.addColorStop(0.55, 'rgba(248, 232, 198, 0.24)');
    midG.addColorStop(1, 'rgba(54, 34, 12, 0.0)');
    ctx.fillStyle = midG;
    ctx.fillRect(46, H * 0.48, W - 92, H * 0.04);

    // Faint diagonal paper crease mark across upper-right quadrant
    ctx.save();
    ctx.translate(W * 0.72, H * 0.24);
    ctx.rotate(0.62);
    const diagG = ctx.createLinearGradient(0, -14, 0, 14);
    diagG.addColorStop(0, 'rgba(52, 34, 14, 0.0)');
    diagG.addColorStop(0.46, 'rgba(52, 34, 14, 0.15)');
    diagG.addColorStop(0.54, 'rgba(250, 236, 204, 0.22)');
    diagG.addColorStop(1, 'rgba(52, 34, 14, 0.0)');
    ctx.fillStyle = diagG;
    ctx.fillRect(-480, -14, 960, 28);
    ctx.restore();

    // Inner binding stitch line
    ctx.strokeStyle = 'rgba(58, 38, 16, 0.46)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([5, 7]);
    ctx.beginPath();
    ctx.moveTo(W - 64, 58);
    ctx.lineTo(W - 64, H - 58);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Header row: PHL emblem + Republic line + Developer Passport + ENU-04
    ctx.strokeStyle = '#3B2C17';
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.arc(110, 112, 34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#3B2C17';
    ctx.font = '700 20px "IBM Plex Mono", Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('PHL', 110, 113);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#3B2C17';
    ctx.font = '700 18px "IBM Plex Mono", Consolas, monospace';
    ctx.fillText('REPUBLIC OF THE WEB · MANILA', 162, 76);

    ctx.fillStyle = '#181A1F';
    ctx.font = '700 48px "Newsreader", Georgia, serif';
    ctx.fillText('Developer Passport', 162, 98);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#3B2C17';
    ctx.font = '700 21px "IBM Plex Mono", Consolas, monospace';
    ctx.fillText('ENU-04', W - 82, 98);

    ctx.fillStyle = 'rgba(59, 44, 23, 0.56)';
    ctx.fillRect(76, 162, W - 154, 3.5);

    // Portrait frame + vintage corner mounts + embossed dry seal
    const px = 82;
    const py = 190;
    const pw = 204;
    const ph = 256;
    ctx.fillStyle = '#ECE0C6';
    ctx.fillRect(px - 8, py - 8, pw + 16, ph + 16);
    ctx.strokeStyle = 'rgba(54, 38, 16, 0.48)';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(px - 8, py - 8, pw + 16, ph + 16);

    ctx.fillStyle = '#C9B896';
    ctx.fillRect(px, py, pw, ph);
    if (portraitImg && portraitImg.complete && portraitImg.naturalWidth > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(px, py, pw, ph);
      ctx.clip();
      const nr = portraitImg.naturalWidth / portraitImg.naturalHeight;
      const br = pw / ph;
      let dw = pw;
      let dh = ph;
      if (nr > br) dw = ph * nr;
      else dh = pw / nr;
      ctx.drawImage(portraitImg, px + (pw - dw) / 2, py + (ph - dh) / 2, dw, dh);
      // Warm vintage photo sepia glaze
      ctx.fillStyle = 'rgba(130, 92, 42, 0.08)';
      ctx.fillRect(px, py, pw, ph);
      ctx.restore();
    } else {
      ctx.fillStyle = '#243144';
      ctx.beginPath();
      ctx.arc(px + pw / 2, py + 94, 42, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(px + pw / 2, py + 232, 72, Math.PI, 0);
      ctx.fill();
    }

    // 4 Dark photo corner pockets inside portrait frame
    ctx.fillStyle = '#1D1812';
    [
      [[px - 8, py - 8], [px + 20, py - 8], [px - 8, py + 20]],
      [[px + pw + 8, py - 8], [px + pw - 20, py - 8], [px + pw + 8, py + 20]],
      [[px - 8, py + ph + 8], [px - 8, py + ph - 20], [px + 20, py + ph + 8]],
      [[px + pw + 8, py + ph + 8], [px + pw - 20, py + ph + 8], [px + pw + 8, py + ph - 20]],
    ].forEach((pts) => {
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      ctx.lineTo(pts[1][0], pts[1][1]);
      ctx.lineTo(pts[2][0], pts[2][1]);
      ctx.closePath();
      ctx.fill();
    });

    // Embossed ENUHRI dry seal overlapping bottom-right corner
    ctx.save();
    ctx.translate(px + pw - 10, py + ph - 10);
    ctx.strokeStyle = 'rgba(56, 40, 18, 0.44)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 44, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(248, 232, 198, 0.42)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(56, 40, 18, 0.50)';
    ctx.font = '700 12px "IBM Plex Mono", Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ENUHRI', 0, 1);
    ctx.restore();

    // Profile metadata table
    const fx = 318;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#181A1F';
    ctx.font = '700 36px "Newsreader", Georgia, serif';
    ctx.fillText(PROFILE.name, fx, 184);

    const rows = [
      ['ROLE', 'UI · Front-end · QA · Systems'],
      ['SCHOOL', 'Universidad de Manila · BSIT'],
      ['STATUS', 'Completing 486-hr OJT'],
      ['LOCATION', PROFILE.location],
      ['LANGUAGES', PROFILE.languages],
    ];
    let fy = 238;
    rows.forEach(([k, v]) => {
      ctx.fillStyle = '#403018';
      ctx.font = '700 17px "IBM Plex Mono", Consolas, monospace';
      ctx.fillText(k, fx, fy + 3);
      ctx.fillStyle = '#181A1F';
      ctx.font = '600 22px "IBM Plex Sans", system-ui, sans-serif';
      drawWrappedLines(ctx, v, fx + 138, fy, W - fx - 216, 27, 2);
      fy += 48;
    });

    // Entry & Milestone Stamps section separator
    ctx.save();
    ctx.strokeStyle = 'rgba(59, 44, 23, 0.52)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([10, 6]);
    ctx.beginPath();
    ctx.moveTo(76, 488);
    ctx.lineTo(W - 82, 488);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#3B2C17';
    ctx.font = '700 19px "IBM Plex Mono", Consolas, monospace';
    ctx.textAlign = 'left';
    ctx.fillText('ENTRY & MILESTONE STAMPS', 80, 506);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#2A2216';
    ctx.font = '600 17.5px "IBM Plex Mono", Consolas, monospace';
    ctx.fillText('Click any seal to verify in Diary', W - 82, 507);

    // 5 Bold High-Contrast Ink Seals
    const inkMap = {
      cobalt: '#153F8E',
      verified: '#15583B',
      crimson: '#9F221C',
    };

    PASSPORT_STAMPS.forEach((st, idx) => {
      const lay = stampLayouts[idx];
      if (!lay) return;
      const color = inkMap[st.ink] || '#153F8E';
      const isSelected = selectedId === st.id;
      const isVerified = verifiedSet.has(st.id);

      ctx.save();
      ctx.translate(lay.cx, lay.cy);

      if (isSelected) {
        ctx.fillStyle = 'rgba(248, 236, 206, 0.52)';
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(lay.hw, lay.hh) + 14, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.rotate(((st.tilt || 0) * Math.PI) / 180);
      ctx.globalAlpha = isSelected || isVerified ? 0.98 : Math.min(0.94, (st.opacity || 0.86) + 0.08);
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = 7;

      if (st.shape === 'circle') {
        ctx.beginPath();
        ctx.arc(0, 0, 92, 0, Math.PI * 2);
        ctx.stroke();
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, 77, 0, Math.PI * 2);
        ctx.stroke();
        ctx.lineWidth = 2;
        ctx.globalAlpha *= 0.52;
        ctx.beginPath();
        ctx.moveTo(-72, 0);
        ctx.lineTo(72, 0);
        ctx.stroke();
        ctx.globalAlpha = isSelected || isVerified ? 0.98 : Math.min(0.94, (st.opacity || 0.86) + 0.08);
      } else if (st.shape === 'oval') {
        ctx.beginPath();
        ctx.ellipse(0, 0, 114, 66, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(0, 0, 97, 52, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (st.shape === 'octagon') {
        const pts = (r) => {
          const s = r * 0.42;
          return [[-s, -r], [s, -r], [r, -s], [r, s], [s, r], [-s, r], [-r, s], [-r, -s]];
        };
        const drawPoly = (r) => {
          const p = pts(r);
          ctx.beginPath();
          p.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
          ctx.closePath();
          ctx.stroke();
        };
        drawPoly(92);
        ctx.lineWidth = 3;
        drawPoly(77);
      } else {
        roundRectPath(ctx, -118, -56, 236, 112, 14);
        ctx.stroke();
        ctx.lineWidth = 3;
        roundRectPath(ctx, -105, -43, 210, 86, 10);
        ctx.stroke();
      }

      ctx.font = '700 26px "IBM Plex Mono", Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(st.short, 0, 2);
      ctx.restore();
    });

    // MRZ Footer
    ctx.save();
    ctx.strokeStyle = 'rgba(59, 44, 23, 0.46)';
    ctx.lineWidth = 2.2;
    ctx.setLineDash([10, 6]);
    ctx.beginPath();
    ctx.moveTo(76, 1236);
    ctx.lineTo(W - 82, 1236);
    ctx.stroke();
    ctx.restore();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#2B2011';
    ctx.font = '700 18.5px "IBM Plex Mono", Consolas, monospace';
    ctx.fillText('P<PHLCONICONDE<<JENDRICK<<ENUHRI<<<<BSIT<UI<FE<QA<2026', 78, 1260);
    ctx.fillStyle = '#403018';
    ctx.font = '600 17px "IBM Plex Mono", Consolas, monospace';
    ctx.fillText('ISSUED · MANILA · ENUHRI PRESS ARCHIVE', 78, 1296);

    tex.needsUpdate = true;
  }

  return { tex, paint, stampHitRegions };
}

// =============================================================================
// Shared Paper Base & Helpers (1280x1700 High-Contrast Crisp Ink)
// =============================================================================

function paintPaperBase(ctx, w, h, { isLeft = true, grid = false } = {}) {
  ctx.fillStyle = '#FAF5E9';
  ctx.fillRect(0, 0, w, h);

  // Subtle deterministic paper tooth
  for (let i = 0; i < 1600; i++) {
    const fx = (i * 397 + 23) % w;
    const fy = (i * 613 + 41) % h;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(90, 70, 44, 0.028)' : 'rgba(255, 252, 244, 0.09)';
    ctx.fillRect(fx, fy, (i % 3) + 1.2, 1.5);
  }

  // Spine gutter shading
  const sg = isLeft
    ? ctx.createLinearGradient(w - 104, 0, w, 0)
    : ctx.createLinearGradient(0, 0, 104, 0);
  if (isLeft) {
    sg.addColorStop(0, 'rgba(30, 20, 12, 0.0)');
    sg.addColorStop(1, 'rgba(30, 20, 12, 0.18)');
    ctx.fillStyle = sg;
    ctx.fillRect(w - 104, 0, 104, h);
  } else {
    sg.addColorStop(0, 'rgba(30, 20, 12, 0.18)');
    sg.addColorStop(1, 'rgba(30, 20, 12, 0.0)');
    ctx.fillStyle = sg;
    ctx.fillRect(0, 0, 104, h);
  }

  if (grid) {
    ctx.strokeStyle = 'rgba(38, 70, 110, 0.12)';
    ctx.lineWidth = 1.6;
    const step = 40;
    for (let x = 40; x < w - 28; x += step) {
      ctx.beginPath();
      ctx.moveTo(x + 0.5, 36);
      ctx.lineTo(x + 0.5, h - 36);
      ctx.stroke();
    }
    for (let y = 40; y < h - 28; y += step) {
      ctx.beginPath();
      ctx.moveTo(36, y + 0.5);
      ctx.lineTo(w - 36, y + 0.5);
      ctx.stroke();
    }
  }
}

function drawWrappedLines(ctx, text, x, y, maxW, lineH, maxLines = 3) {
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

function drawDogEarCue(ctx, W, H, corner, label) {
  ctx.save();
  if (corner === 'br') {
    ctx.fillStyle = '#E6DBC4';
    ctx.beginPath();
    ctx.moveTo(W - 116, H);
    ctx.lineTo(W, H - 116);
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fill();

    const flapG = ctx.createLinearGradient(W - 116, H - 116, W, H);
    flapG.addColorStop(0, '#FDFBF5');
    flapG.addColorStop(0.65, '#EAE1CE');
    flapG.addColorStop(1, '#CDC0A4');
    ctx.fillStyle = flapG;
    ctx.beginPath();
    ctx.moveTo(W - 116, H - 116);
    ctx.lineTo(W, H - 116);
    ctx.lineTo(W - 116, H);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(64, 48, 28, 0.34)';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    roundRectPath(ctx, W - 404, H - 86, 268, 58, 10);
    ctx.fillStyle = '#DFCA9F';
    ctx.fill();
    ctx.strokeStyle = '#6E5531';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = '#16191F';
    ctx.font = '700 23px "IBM Plex Mono", Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, W - 270, H - 56);
  } else {
    ctx.fillStyle = '#E6DBC4';
    ctx.beginPath();
    ctx.moveTo(0, H - 116);
    ctx.lineTo(116, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fill();

    const flapG = ctx.createLinearGradient(116, H - 116, 0, H);
    flapG.addColorStop(0, '#FDFBF5');
    flapG.addColorStop(0.65, '#EAE1CE');
    flapG.addColorStop(1, '#CDC0A4');
    ctx.fillStyle = flapG;
    ctx.beginPath();
    ctx.moveTo(0, H - 116);
    ctx.lineTo(116, H - 116);
    ctx.lineTo(116, H);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(64, 48, 28, 0.34)';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    roundRectPath(ctx, 134, H - 86, 294, 58, 10);
    ctx.fillStyle = '#DFCA9F';
    ctx.fill();
    ctx.strokeStyle = '#6E5531';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = '#16191F';
    ctx.font = '700 23px "IBM Plex Mono", Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 281, H - 56);
  }
  ctx.restore();
}

function createPageCanvasSet(THREE, maxAniso) {
  const W = PAGE_CANVAS_W;
  const H = PAGE_CANVAS_H;

  function makeTex() {
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const ctx = c.getContext('2d');
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAniso;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    return { c, ctx, tex };
  }

  const pages = [makeTex(), makeTex(), makeTex(), makeTex(), makeTex(), makeTex()];

  // Page 2 diary row hit-boxes
  const diaryRowBounds = PASSPORT_STAMPS.map((st, idx) => {
    const y0 = 204 + idx * 268;
    return { id: st.id, x0: 76, y0, x1: W - 76, y1: y0 + 252 };
  });

  // Page curl UV hit-boxes
  const curlRects = {
    s1Next: { id: 'book-curl-s1-next', pageIndex: 1, spread: 1, side: 'right', targetSpread: 2, x0: W - 420, y0: H - 128, x1: W, y1: H },
    s2Prev: { id: 'book-curl-s2-prev', pageIndex: 2, spread: 2, side: 'left', targetSpread: 1, x0: 0, y0: H - 128, x1: 440, y1: H },
    s2Next: { id: 'book-curl-s2-next', pageIndex: 3, spread: 2, side: 'right', targetSpread: 3, x0: W - 420, y0: H - 128, x1: W, y1: H },
    s3Prev: { id: 'book-curl-s3-prev', pageIndex: 4, spread: 3, side: 'left', targetSpread: 2, x0: 0, y0: H - 128, x1: 440, y1: H },
  };

  function pxRectToUv(r) {
    return {
      uMin: r.x0 / W,
      uMax: r.x1 / W,
      vMin: 1 - r.y1 / H,
      vMax: 1 - r.y0 / H,
    };
  }

  // Page 1 UNDERLAY: cream graph paper sheet holding the separate raised 3D aged Passport card!
  function paintPage1Underlay() {
    const { ctx, tex } = pages[0];
    paintPaperBase(ctx, W, H, { isLeft: true, grid: true });

    // Subtle archive mounting frame around where the raised 3D Passport sits
    ctx.strokeStyle = 'rgba(38, 60, 92, 0.24)';
    ctx.lineWidth = 2;
    ctx.setLineDash([12, 10]);
    roundRectPath(ctx, 84, 96, W - 168, H - 196, 12);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#384658';
    ctx.font = '600 20px "IBM Plex Mono", Consolas, monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('ARCHIVAL MOUNT · SPREAD 01', 96, 48);

    // Outer bottom-left folio 01
    ctx.fillStyle = '#252B33';
    ctx.font = '700 24px "IBM Plex Mono", Consolas, monospace';
    ctx.textAlign = 'left';
    ctx.fillText('01', 74, H - 64);

    tex.needsUpdate = true;
  }

  // Page 2: Journey Diary with crisp 1280x1700 high-contrast ink & physical stamp-slam animation!
  function paintPage2(verifiedSet = new Set(), selectedId = null, slamAnim = null) {
    const { ctx, tex } = pages[1];
    paintPaperBase(ctx, W, H, { isLeft: false, grid: true });

    const padL = 94;
    const padR = 82;
    const cw = W - padL - padR;

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#18335E';
    ctx.font = '700 22px "IBM Plex Mono", Consolas, monospace';
    ctx.fillText('FIELD LOG · GRAPH SHEET', padL, 60);

    ctx.fillStyle = '#16191F';
    ctx.font = '700 56px "Newsreader", Georgia, serif';
    ctx.fillText('Journey Diary', padL, 94);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#9F221C';
    ctx.font = '700 27px "IBM Plex Mono", Consolas, monospace';
    ctx.fillText(`${verifiedSet.size} / ${PASSPORT_STAMPS.length} verified`, W - padR, 118);

    ctx.fillStyle = '#16191F';
    ctx.fillRect(padL, 174, cw, 5);

    const todayLabel = formatTodaySealDate();

    PASSPORT_STAMPS.forEach((st, idx) => {
      const y = 204 + idx * 268;
      const isSelected = selectedId === st.id;
      const isVerified = verifiedSet.has(st.id);

      if (isSelected) {
        ctx.fillStyle = 'rgba(26, 68, 148, 0.085)';
        ctx.fillRect(padL - 10, y - 4, cw + 20, 248);
        ctx.fillStyle = '#1A4494';
        ctx.fillRect(padL - 10, y - 4, 8, 248);
      }

      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillStyle = '#16191F';
      ctx.font = '700 35px "Newsreader", Georgia, serif';
      ctx.fillText(st.title, padL + 12, y + 14);

      ctx.fillStyle = '#252B33';
      ctx.font = '500 28px "IBM Plex Sans", system-ui, sans-serif';
      drawWrappedLines(ctx, st.detail, padL + 12, y + 66, cw - 318, 38, 4);

      // Right-hand Stamp Slot
      const slotW = 276;
      const slotH = 148;
      const rx = W - padR - slotW;
      const ry = y + 48;

      if (isVerified) {
        const isPending = st.status === 'pending';
        const col = isPending ? '#8F4F06' : '#15583B';

        // Compute ~240ms rubber-stamp slam transform for the active slammed entry
        let slamScale = 1.0;
        let slamAlpha = 1.0;
        let slamRotOff = 0.0;
        let pulseRatio = 0;

        if (slamAnim && slamAnim.id === st.id && slamAnim.active) {
          const u = clamp01(slamAnim.u);
          if (u < 0.50) {
            const k = u / 0.50;
            const e = k * k;
            slamScale = lerp(1.55, 0.96, e);
            slamAlpha = lerp(0.15, 1.0, Math.min(1, k * 1.25));
            slamRotOff = lerp(0.16, -0.02, e);
          } else {
            const k = (u - 0.50) / 0.50;
            // Crisp tactile settle 0.96 -> 1.015 -> 1.00
            slamScale = k < 0.45
              ? lerp(0.96, 1.015, k / 0.45)
              : lerp(1.015, 1.00, (k - 0.45) / 0.55);
            slamAlpha = 1.0;
            slamRotOff = lerp(-0.02, 0, easeOutCubic(k));
          }
          if (u >= 0.40) {
            pulseRatio = (u - 0.40) / 0.60;
          }
        }

        // Ink-impact shockwave halo pulse upon landing
        if (pulseRatio > 0 && pulseRatio < 1) {
          ctx.save();
          ctx.translate(rx + slotW / 2, ry + slotH / 2);
          ctx.rotate(isPending ? 0.05 : -0.07);
          const pAlpha = (1 - pulseRatio) * 0.42;
          const pGrow = pulseRatio * 24;
          ctx.strokeStyle = isPending
            ? `rgba(143, 79, 6, ${pAlpha.toFixed(3)})`
            : `rgba(21, 88, 59, ${pAlpha.toFixed(3)})`;
          ctx.lineWidth = Math.max(1.5, 5 * (1 - pulseRatio));
          roundRectPath(ctx, -128 - pGrow, -60 - pGrow * 0.7, 256 + pGrow * 2, 120 + pGrow * 1.4, 14);
          ctx.stroke();
          ctx.restore();
        }

        ctx.save();
        ctx.translate(rx + slotW / 2, ry + slotH / 2);
        ctx.rotate((isPending ? 0.05 : -0.07) + slamRotOff);
        ctx.scale(slamScale, slamScale);
        ctx.globalAlpha = slamAlpha;

        ctx.fillStyle = isPending ? 'rgba(143, 79, 6, 0.06)' : 'rgba(21, 88, 59, 0.06)';
        roundRectPath(ctx, -126, -60, 252, 120, 12);
        ctx.fill();

        ctx.strokeStyle = col;
        ctx.lineWidth = 5.5;
        roundRectPath(ctx, -126, -60, 252, 120, 12);
        ctx.stroke();
        ctx.lineWidth = 2.5;
        roundRectPath(ctx, -116, -50, 232, 100, 8);
        ctx.stroke();

        ctx.fillStyle = col;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '700 28px "IBM Plex Mono", Consolas, monospace';
        ctx.fillText(isPending ? 'PENDING' : 'PASSED', 0, -24);

        if (isPending) {
          ctx.font = '700 19px "IBM Plex Mono", Consolas, monospace';
          ctx.fillText('IN PROGRESS', 0, 2);
          ctx.font = '700 21px "IBM Plex Mono", Consolas, monospace';
          ctx.fillText(todayLabel, 0, 29);
        } else {
          ctx.beginPath();
          ctx.moveTo(-78, 7);
          ctx.bezierCurveTo(-48, -12, -24, 17, -4, 0);
          ctx.bezierCurveTo(18, -14, 42, 12, 82, -2);
          ctx.lineWidth = 3.5;
          ctx.stroke();
          ctx.font = '700 22px "IBM Plex Mono", Consolas, monospace';
          ctx.fillText(st.verifiedDate || 'VERIFIED', 0, 31);
        }
        ctx.restore();
      } else {
        ctx.save();
        ctx.strokeStyle = 'rgba(22, 25, 31, 0.58)';
        ctx.lineWidth = 3;
        ctx.setLineDash([10, 7]);
        roundRectPath(ctx, rx, ry, slotW, slotH, 10);
        ctx.stroke();
        ctx.restore();

        ctx.fillStyle = 'rgba(22, 25, 31, 0.88)';
        ctx.font = '700 22px "IBM Plex Mono", Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('CLICK SEAL', rx + slotW / 2, ry + slotH / 2 - 15);
        ctx.font = '600 19px "IBM Plex Mono", Consolas, monospace';
        ctx.fillText('OR ROW TO SIGN', rx + slotW / 2, ry + slotH / 2 + 16);
      }

      if (idx < PASSPORT_STAMPS.length - 1) {
        ctx.fillStyle = 'rgba(22, 25, 31, 0.22)';
        ctx.fillRect(padL, y + 252, cw, 2.5);
      }
    });

    drawDogEarCue(ctx, W, H, 'br', 'Toolkits 01–02 →');

    ctx.fillStyle = '#252B33';
    ctx.font = '700 24px "IBM Plex Mono", Consolas, monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('02', padL, H - 64);

    tex.needsUpdate = true;
  }

  // Toolkit Pages 03-06: crisp 1280x1700 high-contrast ink & +18-22% body readability
  function paintToolkitPage(pageObj, pageIndex, isLeft, toneColor, curlCorner = null, curlLabel = '') {
    const { ctx, tex } = pages[pageIndex];
    paintPaperBase(ctx, W, H, { isLeft, grid: true });

    const padL = isLeft ? 84 : 104;
    const padR = isLeft ? 104 : 84;
    const cw = W - padL - padR;

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = toneColor;
    ctx.font = '700 23px "IBM Plex Mono", Consolas, monospace';
    ctx.fillText(`FIELD TOOLKIT · PAGE ${pageObj.pageNo}`, padL, 62);

    ctx.fillStyle = '#16191F';
    ctx.font = '700 50px "Newsreader", Georgia, serif';
    const afterHeading = drawWrappedLines(ctx, pageObj.heading, padL, 102, cw, 58, 2);

    ctx.fillStyle = '#252B33';
    ctx.font = '500 30px "IBM Plex Sans", system-ui, sans-serif';
    const afterSummary = drawWrappedLines(ctx, pageObj.summary, padL, afterHeading + 12, cw, 40, 3);

    ctx.fillStyle = '#16191F';
    ctx.fillRect(padL, afterSummary + 18, cw, 4.5);

    let y = afterSummary + 46;
    const items = pageObj.items || [];
    const maxItemY = pageObj.footnote ? H - 290 : H - 150;
    const availPerItem = Math.floor((maxItemY - y) / Math.max(1, items.length));

    items.forEach((item, idx) => {
      const startY = y;

      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillStyle = '#16191F';
      ctx.font = '700 37px "Newsreader", Georgia, serif';
      ctx.fillText(item.name, padL + 26, startY + 2);

      ctx.fillStyle = '#252B33';
      ctx.font = '500 28.5px "IBM Plex Sans", system-ui, sans-serif';
      const afterNote = drawWrappedLines(ctx, item.note, padL + 26, startY + 52, cw - 30, 38, 3);

      ctx.fillStyle = toneColor;
      ctx.font = '700 22.5px "IBM Plex Mono", Consolas, monospace';
      ctx.fillText(item.refs, padL + 26, afterNote + 12);

      const barH = Math.max(120, (afterNote + 38) - (startY + 4));
      ctx.fillStyle = toneColor;
      ctx.fillRect(padL, startY + 6, 7, barH);

      const endY = Math.max(afterNote + 56, startY + Math.min(256, availPerItem - 14));
      if (idx < items.length - 1) {
        ctx.fillStyle = 'rgba(22, 25, 31, 0.20)';
        ctx.fillRect(padL, endY, cw, 2.2);
      }
      y = endY + 24;
    });

    if (pageObj.footnote) {
      ctx.save();
      ctx.strokeStyle = 'rgba(21, 88, 59, 0.56)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([10, 7]);
      ctx.beginPath();
      ctx.moveTo(padL, H - 258);
      ctx.lineTo(W - padR, H - 258);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = '#154730';
      ctx.font = '600 23px "IBM Plex Mono", Consolas, monospace';
      drawWrappedLines(ctx, pageObj.footnote, padL, H - 230, cw, 32, 3);
    }

    if (curlCorner && curlLabel) {
      drawDogEarCue(ctx, W, H, curlCorner, curlLabel);
    }

    ctx.fillStyle = '#252B33';
    ctx.font = '700 24px "IBM Plex Mono", Consolas, monospace';
    ctx.textBaseline = 'top';
    if (curlCorner === 'bl') {
      ctx.textAlign = 'right';
      ctx.fillText(pageObj.pageNo, W - padR, H - 64);
    } else if (curlCorner === 'br') {
      ctx.textAlign = 'left';
      ctx.fillText(pageObj.pageNo, padL, H - 64);
    } else {
      ctx.textAlign = isLeft ? 'left' : 'right';
      ctx.fillText(pageObj.pageNo, isLeft ? padL : W - padR, H - 64);
    }

    tex.needsUpdate = true;
  }

  function paintAll(selectedId, verifiedSet) {
    paintPage1Underlay();
    paintPage2(verifiedSet, selectedId, null);
    paintToolkitPage(NOTEBOOK_PAGES.ui, 2, true, '#153F8E', 'bl', '← Passport & Diary');
    paintToolkitPage(NOTEBOOK_PAGES.frontend, 3, false, '#153F8E', 'br', 'Toolkits 03–04 →');
    paintToolkitPage(NOTEBOOK_PAGES.qa, 4, true, '#15583B', 'bl', '← UI & Front-End');
    paintToolkitPage(NOTEBOOK_PAGES.systems, 5, false, '#9F221C', null, '');
  }

  const diaryHitRegions = diaryRowBounds.map((r) => ({
    id: r.id,
    ...pxRectToUv(r),
  }));

  const curlHitRegions = Object.values(curlRects).map((c) => ({
    ...c,
    ...pxRectToUv(c),
  }));

  return {
    textures: pages.map((p) => p.tex),
    paintPage1Underlay,
    paintPage2,
    paintAll,
    diaryHitRegions,
    curlHitRegions,
    dispose() {
      pages.forEach((p) => p.tex.dispose());
    },
  };
}

// Continuous non-jumping mass-conserving thickness transfer across (openProgress, leaf1T, leaf2T)
const THICK_S1_LEFT = (TOTAL_STACK * 2) / 14;  // 0.030
const THICK_S2_LEFT = (TOTAL_STACK * 7) / 14;  // 0.105
const THICK_S3_LEFT = (TOTAL_STACK * 12) / 14; // 0.180

function computeContinuousThicknesses(openP, l1, l2) {
  const baseLeft = lerp(THICK_CLOSED_LEFT, THICK_S1_LEFT, clamp01(openP));
  const afterLeaf1 = lerp(baseLeft, THICK_S2_LEFT, clamp01(l1));
  const left = lerp(afterLeaf1, THICK_S3_LEFT, clamp01(l2));
  const right = Math.max(0.018, TOTAL_STACK - left);
  return { left, right };
}

// =============================================================================
// Static 3D Vintage Wooden-Handle Rubber Stamper + Tiny Closed Tin Ink Pad
// =============================================================================

function createPhotoCornerPocketMesh(THREE, cornerMat) {
  const sz = 0.165;
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(sz, 0);
  shape.lineTo(0, sz);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.004,
    bevelEnabled: true,
    bevelThickness: 0.001,
    bevelSize: 0.001,
    bevelSegments: 1,
  });
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, cornerMat);
}

function buildVintageStamperAndInkPad(THREE, radialShadowTex, brassMat) {
  const decorGroup = new THREE.Group();
  decorGroup.name = 'book-desk-stamper-decor';

  // ---- 1. Vintage Wooden-Handle Rubber Stamper ----
  const stamperGroup = new THREE.Group();
  stamperGroup.name = 'vintage-wooden-rubber-stamper';
  // Rest cleanly outside open right cover fore-edge (COVER_W = 2.12), sitting on TABLE_Y
  stamperGroup.position.set(2.38, -0.20, -0.018);
  stamperGroup.rotation.z = 0.18;

  const cherryWoodTex = createWoodGrainTexture(THREE, '#6D3520', '#441C10', '#965432');
  const baseWoodMat = new THREE.MeshStandardMaterial({
    map: cherryWoodTex,
    roughness: 0.44,
    metalness: 0.04,
  });
  const handleWoodMat = new THREE.MeshStandardMaterial({
    map: cherryWoodTex,
    color: 0xffffff,
    roughness: 0.34,
    metalness: 0.06,
  });
  const rubberMat = new THREE.MeshStandardMaterial({
    color: 0x6B201C, // Dark crimson rubber die pad
    roughness: 0.92,
    metalness: 0.0,
  });
  const cushionMat = new THREE.MeshStandardMaterial({
    color: 0x26282E,
    roughness: 0.90,
    metalness: 0.0,
  });

  // Baked contact shadow decal on walnut desk
  const stamperShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.46, 0.36),
    new THREE.MeshBasicMaterial({
      map: radialShadowTex,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    })
  );
  stamperShadow.position.set(0.015, -0.018, 0.002);
  stamperShadow.renderOrder = 2;
  stamperGroup.add(stamperShadow);

  // Dark crimson rubber die base
  const rubberDie = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.19, 0.018), rubberMat);
  rubberDie.position.set(0, 0, 0.009);
  rubberDie.name = 'stamper-rubber-die';

  // Charcoal foam cushion layer
  const foamLayer = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.20, 0.016), cushionMat);
  foamLayer.position.set(0, 0, 0.026);

  // Beveled wooden base block (2 stepped tiers)
  const lowerBlock = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.22, 0.048), baseWoodMat);
  lowerBlock.position.set(0, 0, 0.058);
  const bevelTop = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.17, 0.024), baseWoodMat);
  bevelTop.position.set(0, 0, 0.094);

  // Brushed brass collar ferrule
  const ferruleGeo = new THREE.CylinderGeometry(0.048, 0.058, 0.054, 18);
  ferruleGeo.rotateX(Math.PI / 2);
  const ferrule = new THREE.Mesh(ferruleGeo, brassMat);
  ferrule.position.set(0, 0, 0.132);

  // Turned walnut/cherry knob grip (LatheGeometry upright along bookFlat +Z)
  const knobPts = [
    new THREE.Vector2(0.044, 0.0),
    new THREE.Vector2(0.042, 0.03),
    new THREE.Vector2(0.034, 0.09),
    new THREE.Vector2(0.039, 0.14),
    new THREE.Vector2(0.068, 0.19),
    new THREE.Vector2(0.082, 0.235),
    new THREE.Vector2(0.074, 0.275),
    new THREE.Vector2(0.048, 0.305),
    new THREE.Vector2(0.0, 0.315),
  ];
  const knobGeo = new THREE.LatheGeometry(knobPts, 20);
  knobGeo.rotateX(Math.PI / 2);
  const knob = new THREE.Mesh(knobGeo, handleWoodMat);
  knob.position.set(0, 0, 0.155);
  knob.name = 'stamper-turned-knob';

  stamperGroup.add(rubberDie, foamLayer, lowerBlock, bevelTop, ferrule, knob);
  decorGroup.add(stamperGroup);

  // ---- 2. Tiny Closed Enameled-Tin Ink Pad ----
  const inkPadGroup = new THREE.Group();
  inkPadGroup.name = 'vintage-tin-ink-pad';
  inkPadGroup.position.set(2.38, 0.28, -0.018);
  inkPadGroup.rotation.z = -0.14;

  const tinShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.46, 0.34),
    new THREE.MeshBasicMaterial({
      map: radialShadowTex,
      transparent: true,
      opacity: 0.64,
      depthWrite: false,
    })
  );
  tinShadow.position.set(0.012, -0.014, 0.002);
  tinShadow.renderOrder = 2;
  inkPadGroup.add(tinShadow);

  const tinBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.22, 0.038),
    new THREE.MeshStandardMaterial({ color: 0x262C34, roughness: 0.48, metalness: 0.62 })
  );
  tinBase.position.set(0, 0, 0.019);

  const tinLidRim = new THREE.Mesh(
    new THREE.BoxGeometry(0.33, 0.23, 0.016),
    new THREE.MeshStandardMaterial({ color: 0x2C3F59, roughness: 0.38, metalness: 0.56 })
  );
  tinLidRim.position.set(0, 0, 0.044);

  const tinLabel = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.13, 0.004),
    new THREE.MeshStandardMaterial({ color: 0x9F221C, roughness: 0.72, metalness: 0.06 })
  );
  tinLabel.position.set(0, 0, 0.054);

  inkPadGroup.add(tinBase, tinLidRim, tinLabel);
  decorGroup.add(inkPadGroup);

  return {
    decorGroup,
    stamperMesh: stamperGroup,
    inkPadMesh: inkPadGroup,
    ownedTextures: [cherryWoodTex],
  };
}

// =============================================================================
// Main Factory — createBook3D(THREE, opts)
// =============================================================================

export function createBook3D(THREE, opts = {}) {
  const maxAniso = Math.min(16, opts.renderer?.capabilities?.getMaxAnisotropy?.() || 8);
  const isReducedMotion = typeof opts.isReducedMotion === 'function'
    ? opts.isReducedMotion
    : () => Boolean(typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

  const ownedTextures = [];
  const frontCoverTex = createNavyLinenTexture(THREE, maxAniso);
  const linenPlainTex = createLinenPlainTexture(THREE);
  const pageEdgeTex = createPageEdgeTexture(THREE);
  const endpaperTex = createEndpaperTexture(THREE);
  const radialShadowTex = opts.radialShadowTex || createRadialShadowTex(THREE);
  const cardDropShadowTex = createCardDropShadowTex(THREE);
  ownedTextures.push(frontCoverTex, linenPlainTex, pageEdgeTex, endpaperTex, cardDropShadowTex);
  if (!opts.radialShadowTex) ownedTextures.push(radialShadowTex);

  const pageSet = createPageCanvasSet(THREE, maxAniso);
  const passportBundle = createPassportCardTextureBundle(THREE, maxAniso);
  ownedTextures.push(passportBundle.tex);

  // Live state
  let disposed = false;
  let openProgress = 0;
  let leaf1T = 0;
  let leaf2T = 0;
  let currentSpread = 1;
  let turning = false;
  let turnProgress = 0;
  let turnDirectionForward = true;
  let turnFromSpread = 1;
  let turnToSpread = 1;
  let leftThickness = THICK_CLOSED_LEFT;
  let rightThickness = TOTAL_STACK - THICK_CLOSED_LEFT;

  let stampVersion = 0;
  let selectedStampId = null;
  let stampAnim = null; // { id, startMs, active, u }
  const verifiedStamps = new Set(
    Array.isArray(opts.initialVerifiedStamps) ? opts.initialVerifiedStamps : []
  );

  // Portrait & font loading
  const portraitImg = new Image();
  portraitImg.decoding = 'async';

  function repaintAll() {
    pageSet.paintAll(selectedStampId, verifiedStamps);
    passportBundle.paint(portraitImg, selectedStampId, verifiedStamps);
  }
  repaintAll();

  portraitImg.onload = () => {
    if (disposed) return;
    passportBundle.paint(portraitImg, selectedStampId, verifiedStamps);
    opts.onTextureUpdated?.();
  };
  portraitImg.src = PROFILE.portrait;

  if (typeof document !== 'undefined' && document.fonts?.ready) {
    document.fonts.ready
      .then(() => {
        if (disposed) return;
        repaintAll();
        if (stampAnim && stampAnim.active) {
          pageSet.paintPage2(verifiedStamps, selectedStampId, stampAnim);
        }
        opts.onTextureUpdated?.();
      })
      .catch(() => {});
  }

  // Root sits permanently fixed at (-2.55, TABLE_Y + 0.018, -0.35) with rotation.y = -112.5 deg (+22.5 deg CW).
  const bookRoot = new THREE.Group();
  bookRoot.name = 'station-03-book';
  const initPos = opts.position || DEFAULT_BOOK_POS;
  bookRoot.position.set(
    initPos.x ?? DEFAULT_BOOK_POS.x,
    initPos.y ?? DEFAULT_BOOK_POS.y,
    initPos.z ?? DEFAULT_BOOK_POS.z
  );
  bookRoot.rotation.set(0, opts.rotationY ?? DEFAULT_BOOK_ROT_Y, 0);

  // Baked soft contact shadow underneath book (strictly above flat newspaper)
  const shadowMat = new THREE.MeshBasicMaterial({
    map: opts.contactShadowTex || null,
    color: 0x090604,
    transparent: true,
    opacity: opts.contactShadowTex ? 0.76 : 0.42,
    depthWrite: false,
  });
  const shadowMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), shadowMat);
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.set(COVER_W * 0.52, -0.014, 0.03);
  shadowMesh.scale.set(COVER_W * 1.24, COVER_H * 1.18, 1);
  shadowMesh.renderOrder = 3;
  bookRoot.add(shadowMesh);

  // Flat-on-table coordinate frame: local +X right, local +Y page UP, local +Z UP (+Y world)
  const bookFlat = new THREE.Group();
  bookFlat.rotation.x = -Math.PI / 2;
  bookRoot.add(bookFlat);

  // Hardware materials
  const linenMat = new THREE.MeshStandardMaterial({
    map: linenPlainTex,
    roughness: 0.84,
    metalness: 0.04,
  });
  const frontArtMat = new THREE.MeshStandardMaterial({
    map: frontCoverTex,
    roughness: 0.76,
    metalness: 0.10,
  });
  const endpaperMat = new THREE.MeshStandardMaterial({
    map: endpaperTex,
    roughness: 0.90,
    metalness: 0.0,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd4ae62,
    roughness: 0.28,
    metalness: 0.78,
  });
  const pageEdgeMat = new THREE.MeshStandardMaterial({
    map: pageEdgeTex,
    roughness: 0.92,
    metalness: 0.0,
  });
  const passportEdgeMat = new THREE.MeshStandardMaterial({
    color: 0x9C8154,
    roughness: 0.92,
    metalness: 0.0,
  });
  const cornerPocketMat = new THREE.MeshStandardMaterial({
    color: 0x1F2735, // Dark vintage navy-kraft photo mount pockets
    roughness: 0.82,
    metalness: 0.06,
  });

  function makePageFaceMaterial(initialTex, side = THREE.FrontSide) {
    return new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: initialTex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: initialTex,
      emissiveIntensity: 0.26,
      roughness: 0.92,
      metalness: 0.0,
      side,
    });
  }

  function assignPageMaterialTexture(mat, tex) {
    if (mat.map !== tex) {
      mat.map = tex;
      mat.emissiveMap = tex;
      mat.needsUpdate = true;
    }
  }

  // ---- Static 3D Vintage Wooden-Handle Rubber Stamper + Tiny Tin Ink Pad ----
  const stamperBundle = buildVintageStamperAndInkPad(THREE, radialShadowTex, brassMat);
  ownedTextures.push(...stamperBundle.ownedTextures);
  bookFlat.add(stamperBundle.decorGroup);

  // ---- Back Cover Board (COVER_W = 2.12, COVER_H = 2.86 -> true 0.16 overhang!) ----
  const backCoverGroup = new THREE.Group();
  bookFlat.add(backCoverGroup);

  const backBoardGeo = new THREE.BoxGeometry(COVER_W, COVER_H, COVER_T);
  const backCoverMesh = new THREE.Mesh(backBoardGeo, linenMat);
  backCoverMesh.position.set(COVER_W / 2, 0, COVER_T / 2);
  backCoverMesh.name = 'book-back-cover';
  backCoverMesh.userData = { propId: 'notebook', part: 'back-cover' };
  backCoverGroup.add(backCoverMesh);

  const backEndpaper = new THREE.Mesh(new THREE.PlaneGeometry(COVER_W - 0.07, COVER_H - 0.07), endpaperMat);
  backEndpaper.position.set(COVER_W / 2, 0, COVER_T + 0.001);
  backCoverGroup.add(backEndpaper);

  function addBrassCorners(parent, zCenter, xOuter) {
    const cornerArmA = new THREE.BoxGeometry(0.26, 0.068, COVER_T + 0.012);
    const cornerArmB = new THREE.BoxGeometry(0.068, 0.26, COVER_T + 0.012);
    const rivetGeo = new THREE.CylinderGeometry(0.018, 0.018, COVER_T + 0.020, 10);
    rivetGeo.rotateX(Math.PI / 2);
    for (const sy of [-1, 1]) {
      const a = new THREE.Mesh(cornerArmA, brassMat);
      a.position.set(xOuter - 0.124, sy * (COVER_H / 2 - 0.030), zCenter);
      const b = new THREE.Mesh(cornerArmB, brassMat);
      b.position.set(xOuter - 0.030, sy * (COVER_H / 2 - 0.124), zCenter);
      const r = new THREE.Mesh(rivetGeo, brassMat);
      r.position.set(xOuter - 0.058, sy * (COVER_H / 2 - 0.058), zCenter);
      parent.add(a, b, r);
    }
  }
  addBrassCorners(backCoverGroup, COVER_T / 2, COVER_W);

  // ---- Curved Spine Barrel + 4 Raised Gold Ribs ----
  const spineGroup = new THREE.Group();
  bookFlat.add(spineGroup);

  const spineBarrelGeo = new THREE.CylinderGeometry(0.165, 0.165, COVER_H, 18, 1, false, Math.PI, Math.PI);
  const spineBarrel = new THREE.Mesh(spineBarrelGeo, linenMat);
  spineBarrel.position.set(0, 0, COVER_T + TOTAL_STACK / 2);
  spineBarrel.scale.set(0.76, 1, 1.0);
  spineBarrel.name = 'book-spine';
  spineBarrel.userData = { propId: 'notebook', part: 'spine' };
  spineGroup.add(spineBarrel);

  const ribGeo = new THREE.CylinderGeometry(0.178, 0.178, 0.060, 18, 1, false, Math.PI, Math.PI);
  const spineRibs = [];
  [-1.00, -0.34, 0.34, 1.00].forEach((ry) => {
    const rib = new THREE.Mesh(ribGeo, brassMat);
    rib.position.set(0, ry, COVER_T + TOTAL_STACK / 2);
    rib.scale.set(0.79, 1, 1.0);
    spineGroup.add(rib);
    spineRibs.push(rib);
  });

  // ---- Front Cover Board (hinged strictly at spine x = 0; swings 0 deg -> -180 deg) ----
  const frontCoverPivot = new THREE.Group();
  frontCoverPivot.position.set(0, 0, COVER_T + TOTAL_STACK + 0.006);
  bookFlat.add(frontCoverPivot);

  const frontBoardGeo = new THREE.BoxGeometry(COVER_W, COVER_H, COVER_T);
  const frontCoverMesh = new THREE.Mesh(frontBoardGeo, [
    linenMat,
    linenMat,
    linenMat,
    linenMat,
    frontArtMat,
    linenMat,
  ]);
  frontCoverMesh.position.set(COVER_W / 2, 0, COVER_T / 2);
  frontCoverMesh.name = 'book-front-cover';
  frontCoverMesh.userData = { propId: 'notebook', part: 'front-cover' };
  frontCoverPivot.add(frontCoverMesh);

  // Inside front cover holds diagonal END PAPER (never Page 1 fighting leftBlockMesh!)
  const frontEndpaper = new THREE.Mesh(new THREE.PlaneGeometry(COVER_W - 0.07, COVER_H - 0.07), endpaperMat);
  frontEndpaper.rotation.y = Math.PI;
  frontEndpaper.position.set(COVER_W / 2, 0, -0.0010);
  frontCoverPivot.add(frontEndpaper);

  addBrassCorners(frontCoverPivot, COVER_T / 2, COVER_W);

  // ---- SINGLE Left-Side Page Block Mounted Inside frontCoverPivot (ZERO Z-Fight / ZERO Swap!) ----
  const leftTopMat = makePageFaceMaterial(pageSet.textures[0], THREE.FrontSide);
  const leftBlockMesh = new THREE.Mesh(new THREE.BoxGeometry(PAGE_W, PAGE_H, 1), [
    pageEdgeMat,
    pageEdgeMat,
    pageEdgeMat,
    pageEdgeMat,
    pageEdgeMat,
    leftTopMat, // Face 5 (-Z) rotates to +Z UP when cover swings to -PI, right-side up & unmirrored!
  ]);
  leftBlockMesh.name = 'book-left-pages';
  leftBlockMesh.userData = { propId: 'notebook', part: 'page-left' };
  frontCoverPivot.add(leftBlockMesh);

  // ---- RAISED 3D Physical Aged Passport Card Mounted on Page 1 (Tilted -0.8 deg) ----
  const passportGroup = new THREE.Group();
  passportGroup.name = 'book-passport-group';
  // Oriented with local +Z facing pivot -Z (world UP when open!)
  passportGroup.rotation.y = Math.PI;
  frontCoverPivot.add(passportGroup);

  const passportTiltGroup = new THREE.Group();
  passportTiltGroup.name = 'book-passport-tilt-group';
  passportTiltGroup.rotation.z = PASSPORT_TILT_RAD;
  passportGroup.add(passportTiltGroup);

  const passportShadowMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(PASSPORT_CARD_W + 0.14, PASSPORT_CARD_H + 0.14),
    new THREE.MeshBasicMaterial({
      map: cardDropShadowTex,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    })
  );
  passportShadowMesh.position.set(0.024, -0.028, 0.0014);
  passportShadowMesh.renderOrder = 4;
  passportTiltGroup.add(passportShadowMesh);

  // Thin dark cardstock backing pad connecting card cleanly down to Page 1 (zero air gap)
  const passportBackingPad = new THREE.Mesh(
    new THREE.BoxGeometry(PASSPORT_CARD_W + 0.008, PASSPORT_CARD_H + 0.008, 0.006),
    passportEdgeMat
  );
  passportBackingPad.position.set(0, 0, 0.0042);
  passportTiltGroup.add(passportBackingPad);

  const passportFaceMat = makePageFaceMaterial(passportBundle.tex, THREE.FrontSide);
  const passportCardMesh = new THREE.Mesh(
    new THREE.BoxGeometry(PASSPORT_CARD_W, PASSPORT_CARD_H, PASSPORT_CARD_DEPTH),
    [
      passportEdgeMat,
      passportEdgeMat,
      passportEdgeMat,
      passportEdgeMat,
      passportFaceMat, // +Z face
      passportEdgeMat,
    ]
  );
  passportCardMesh.position.set(0, 0, PASSPORT_CARD_Z); // Strictly +0.015 above Page 1!
  passportCardMesh.name = 'book-passport-card-3d';
  passportCardMesh.userData = { propId: 'notebook', part: 'passport-card' };
  passportTiltGroup.add(passportCardMesh);

  // 4 Vintage Dark-Navy/Kraft Photo-Mount Corner Pockets physically gripping the Passport card
  const passportCornerMeshes = [];
  const hwC = PASSPORT_CARD_W / 2 + 0.012;
  const hhC = PASSPORT_CARD_H / 2 + 0.012;
  const cornerConfigs = [
    { x: -hwC, y: -hhC, rz: 0 },
    { x: hwC, y: -hhC, rz: Math.PI / 2 },
    { x: hwC, y: hhC, rz: Math.PI },
    { x: -hwC, y: hhC, rz: -Math.PI / 2 },
  ];
  cornerConfigs.forEach((cfg, idx) => {
    const pocket = createPhotoCornerPocketMesh(THREE, cornerPocketMat);
    pocket.name = `passport-corner-pocket-${idx}`;
    pocket.position.set(cfg.x, cfg.y, PASSPORT_CARD_Z + PASSPORT_CARD_DEPTH * 0.5 - 0.0005);
    pocket.rotation.z = cfg.rz;
    passportTiltGroup.add(pocket);
    passportCornerMeshes.push(pocket);
  });

  // ---- Mass-Conserving Right 3D Page Block ----
  const rightTopMat = makePageFaceMaterial(pageSet.textures[1], THREE.FrontSide);
  const rightBlockMesh = new THREE.Mesh(new THREE.BoxGeometry(PAGE_W, PAGE_H, 1), [
    pageEdgeMat,
    pageEdgeMat,
    pageEdgeMat,
    pageEdgeMat,
    rightTopMat,
    pageEdgeMat,
  ]);
  rightBlockMesh.name = 'book-right-pages';
  rightBlockMesh.userData = { propId: 'notebook', part: 'page-right' };
  bookFlat.add(rightBlockMesh);

  // ---- 40-Segment Arc-Length-Preserving Turning Leaf (+0.026 arch clearance!) ----
  const leafGeo = new THREE.PlaneGeometry(PAGE_W, PAGE_H, 40, 2);
  const leafBackGeo = new THREE.BufferGeometry();
  leafBackGeo.setAttribute('position', leafGeo.attributes.position);
  leafBackGeo.setAttribute('normal', leafGeo.attributes.normal);
  leafBackGeo.setIndex(leafGeo.getIndex());
  const srcUv = leafGeo.attributes.uv;
  const backUvArr = new Float32Array(srcUv.count * 2);
  for (let i = 0; i < srcUv.count; i++) {
    backUvArr[i * 2] = 1 - srcUv.getX(i);
    backUvArr[i * 2 + 1] = srcUv.getY(i);
  }
  leafBackGeo.setAttribute('uv', new THREE.BufferAttribute(backUvArr, 2));

  const leafFrontMat = makePageFaceMaterial(pageSet.textures[1], THREE.FrontSide);
  const leafBackMat = makePageFaceMaterial(pageSet.textures[2], THREE.BackSide);

  const leafGroup = new THREE.Group();
  leafGroup.visible = false;
  bookFlat.add(leafGroup);

  const leafFrontMesh = new THREE.Mesh(leafGeo, leafFrontMat);
  leafFrontMesh.frustumCulled = false;
  leafFrontMesh.name = 'book-turning-leaf-front';

  const leafBackMesh = new THREE.Mesh(leafBackGeo, leafBackMat);
  leafBackMesh.frustumCulled = false;
  leafBackMesh.name = 'book-turning-leaf-back';
  leafGroup.add(leafFrontMesh, leafBackMesh);

  // ---- 3 Die-Cut Trapezoidal Archival Dyed-Cardstock Divider Tabs ----
  const TAB_SPECS = [
    { spread: 1, label: '01 PASSPORT', title: NOTEBOOK_BOOKMARKS[0]?.label || 'Passport & Diary', hex: '#7A3631', slotX: TAB_SLOTS_X[0] },
    { spread: 2, label: '02 UI · FE', title: NOTEBOOK_BOOKMARKS[1]?.label || 'UI & Front-End', hex: '#304868', slotX: TAB_SLOTS_X[1] },
    { spread: 3, label: '03 QA · SYS', title: NOTEBOOK_BOOKMARKS[2]?.label || 'QA & Systems', hex: '#385746', slotX: TAB_SLOTS_X[2] },
  ];

  const { geo: tabCardGeo } = createTrapezoidalTabGeometry(THREE, TAB_BASE_W, TAB_TOP_W, TAB_HEIGHT, TAB_DEPTH);
  const bookmarkTabs = [];
  const bookmarkTabMeshes = [];

  TAB_SPECS.forEach((spec, idx) => {
    const tabGroup = new THREE.Group();
    tabGroup.name = `book-bookmark-tab-${spec.spread}`;

    const texBundle = createArchivalTabBundle(THREE, spec.label, spec.hex, maxAniso);
    ownedTextures.push(texBundle.tex);

    const edgeMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(spec.hex).multiplyScalar(0.80),
      roughness: 0.90,
      metalness: 0.02,
    });
    const faceMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: texBundle.tex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: texBundle.tex,
      emissiveIntensity: 0.22,
      roughness: 0.88,
      metalness: 0.02,
    });

    // ExtrudeGeometry material groups: group 0 = front/back cap faces, group 1 = side edges
    const bodyMesh = new THREE.Mesh(tabCardGeo, [faceMat, edgeMat]);
    bodyMesh.name = `bookmark-tab-body-${spec.spread}`;
    bodyMesh.userData = { propId: 'notebook', part: 'bookmark-tab', spread: spec.spread };
    tabGroup.add(bodyMesh);

    // Hit-target corners covering exposed protruding ear above hardcover rim
    const tTL = new THREE.Object3D();
    const tTR = new THREE.Object3D();
    const tBR = new THREE.Object3D();
    const tBL = new THREE.Object3D();
    tTL.position.set(-TAB_TOP_W * 0.5, TAB_HEIGHT * 0.5, 0.008);
    tTR.position.set(TAB_TOP_W * 0.5, TAB_HEIGHT * 0.5, 0.008);
    tBR.position.set(TAB_BASE_W * 0.5, 0.02, 0.008);
    tBL.position.set(-TAB_BASE_W * 0.5, 0.02, 0.008);
    tabGroup.add(tTL, tTR, tBR, tBL);

    if (idx === 0) {
      // Tab 1 tucked cleanly inside back face of leftBlockMesh on frontCoverPivot (never clips Passport!)
      frontCoverPivot.add(tabGroup);
    } else {
      bookFlat.add(tabGroup);
    }

    bookmarkTabs.push({
      spread: spec.spread,
      label: spec.title,
      shortLabel: spec.label,
      hex: spec.hex,
      slotX: spec.slotX,
      group: tabGroup,
      bodyMesh,
      texBundle,
      corners: [tTL, tTR, tBR, tBL],
    });
    bookmarkTabMeshes.push(bodyMesh);
  });

  // ---- 4 Inset Spread Corners ----
  const spreadTL = new THREE.Object3D();
  const spreadTR = new THREE.Object3D();
  const spreadBR = new THREE.Object3D();
  const spreadBL = new THREE.Object3D();
  bookFlat.add(spreadTL, spreadTR, spreadBR, spreadBL);

  function getActiveLeafParamForTab(tabSpread) {
    if (turning) {
      const minS = Math.min(turnFromSpread, turnToSpread);
      const maxS = Math.max(turnFromSpread, turnToSpread);
      if (tabSpread > minS && tabSpread <= maxS) {
        return turnDirectionForward ? turnProgress : 1 - turnProgress;
      }
    }
    return null;
  }

  function updateBookmarkTabPlacement() {
    const lt = leftThickness;
    const rt = rightThickness;
    const topSurfaceZ = COVER_T + Math.max(lt, rt) + 0.004;

    bookmarkTabs.forEach((tab, idx) => {
      const isActive = currentSpread === tab.spread && openProgress > 0.85 && !turning;
      tab.texBundle.paint(isActive);
      const liftY = isActive ? 0.022 : 0.0;

      if (idx === 0) {
        // Tucked strictly behind Page 1 stack inside frontCoverPivot (z = -(0.0018 + lt * 0.35)), clear of Passport & spine
        tab.group.position.set(tab.slotX, TAB_Y_CENTER + liftY, -(0.0018 + lt * 0.35));
        tab.group.rotation.set(0, Math.PI, 0);
        return;
      }

      const rideParam = getActiveLeafParamForTab(tab.spread);
      if (rideParam !== null) {
        const uFrac = clamp01((tab.slotX - GUTTER_INSET) / PAGE_W);
        const pose = sampleTurnLeafPose(PAGE_W, rideParam, uFrac, 40);
        const archLift = 0.026 * Math.pow(Math.sin(Math.PI * rideParam), 0.35);
        tab.group.position.set(
          GUTTER_INSET + pose.x,
          TAB_Y_CENTER + liftY,
          topSurfaceZ + 0.004 + archLift + pose.z - 0.004
        );
        tab.group.rotation.set(0, -pose.angle, 0);
      } else {
        const onLeft = (currentSpread >= tab.spread || (tab.spread === 2 && leaf1T >= 0.999) || (tab.spread === 3 && leaf2T >= 0.999)) && openProgress > 0.5;
        if (onLeft) {
          // Non-intersecting Z planes strictly behind top left page surface
          const stackZ = COVER_T + 0.002 + lt * (idx === 1 ? 0.62 : 0.30);
          tab.group.position.set(-tab.slotX, TAB_Y_CENTER + liftY, stackZ);
          tab.group.rotation.set(0, Math.PI, 0);
        } else {
          // Non-intersecting Z planes strictly behind top right page surface
          const stackZ = COVER_T + rt * (idx === 1 ? 0.62 : 0.30);
          tab.group.position.set(tab.slotX, TAB_Y_CENTER + liftY, stackZ);
          tab.group.rotation.set(0, 0, 0);
        }
      }
    });
  }

  function applyPassportVisibility() {
    const isPage1Exposed =
      openProgress > 0.02 &&
      ((!turning && currentSpread === 1 && leaf1T < 0.985) ||
        (turning &&
          ((turnFromSpread === 1 && turnToSpread === 2 && turnProgress < 0.985) ||
            (turnFromSpread === 2 && turnToSpread === 1 && (1 - turnProgress) < 0.985))));
    passportGroup.visible = isPage1Exposed;
    passportGroup.position.set(PAGE_W / 2 + GUTTER_INSET, 0, -(0.0018 + leftThickness));
  }

  function applyBlockLayout() {
    const computed = computeContinuousThicknesses(openProgress, leaf1T, leaf2T);
    leftThickness = computed.left;
    rightThickness = computed.right;

    // Right page block rests on back endpaper
    rightBlockMesh.scale.set(1, 1, rightThickness);
    rightBlockMesh.position.set(PAGE_W / 2 + GUTTER_INSET, 0, COVER_T + rightThickness / 2);

    // Single left page block rides inside frontCoverPivot seamlessly from openProgress 0 -> 1
    leftBlockMesh.scale.set(1, 1, leftThickness);
    leftBlockMesh.position.set(PAGE_W / 2 + GUTTER_INSET, 0, -(0.0018 + leftThickness / 2));

    applyPassportVisibility();

    const topSurfaceZ = COVER_T + Math.max(leftThickness, rightThickness) + 0.004;
    let archLift = 0;
    if (turning) {
      const leafParam = turnDirectionForward ? turnProgress : 1 - turnProgress;
      archLift = 0.026 * Math.pow(Math.sin(Math.PI * leafParam), 0.35);
    }
    leafGroup.position.set(GUTTER_INSET, 0, topSurfaceZ + 0.004 + archLift);

    const insetX = PAGE_W - 0.02;
    const insetY = PAGE_H / 2 - 0.02;
    spreadTL.position.set(-insetX, insetY, topSurfaceZ);
    spreadTR.position.set(insetX, insetY, topSurfaceZ);
    spreadBR.position.set(insetX, -insetY, topSurfaceZ);
    spreadBL.position.set(-insetX, -insetY, topSurfaceZ);

    updateBookmarkTabPlacement();
  }

  function applyOpenPose() {
    const p = clamp01(openProgress);
    frontCoverPivot.rotation.y = -p * Math.PI;
    frontCoverPivot.position.set(0, 0, lerp(COVER_T + TOTAL_STACK + 0.006, COVER_T, p));

    const spineZ = lerp(COVER_T + TOTAL_STACK * 0.52, COVER_T * 0.52, p);
    const spineScaleZ = lerp(1.0, 0.36, p);
    spineBarrel.position.z = spineZ;
    spineBarrel.scale.set(0.76, 1, spineScaleZ);
    spineRibs.forEach((r) => {
      r.position.z = spineZ;
      r.scale.set(0.79, 1, spineScaleZ);
    });

    shadowMesh.position.x = lerp(COVER_W * 0.52, 0.0, p);
    shadowMesh.scale.set(lerp(COVER_W * 1.24, COVER_W * 2.24, p), lerp(COVER_H * 1.18, COVER_H * 1.20, p), 1);

    applyBlockLayout();
  }

  function applyRestingSpreadTextures(spreadNum) {
    const s = Math.max(1, Math.min(3, spreadNum));
    const leftIdx = (s - 1) * 2;
    const rightIdx = leftIdx + 1;
    assignPageMaterialTexture(leftTopMat, pageSet.textures[leftIdx]);
    assignPageMaterialTexture(rightTopMat, pageSet.textures[rightIdx]);
    applyBlockLayout();
  }

  function setScrubLeaf(fromSpread, toSpread, t) {
    const from = Math.max(1, Math.min(3, Math.round(fromSpread)));
    const to = Math.max(1, Math.min(3, Math.round(toSpread)));
    const p = clamp01(t);

    if (from === to) {
      setSpreadInternal(to);
      return;
    }

    // Track continuous leaf1T / leaf2T coordinates so thickness never jumps
    const pairMin = Math.min(from, to);
    const pairMax = Math.max(from, to);
    const fwdProgress = to > from ? p : 1 - p;
    if (pairMin === 1 && pairMax === 2) {
      leaf1T = fwdProgress;
      leaf2T = 0;
    } else if (pairMin === 2 && pairMax === 3) {
      leaf1T = 1;
      leaf2T = fwdProgress;
    } else {
      // Direct jump 1 <-> 3
      leaf1T = clamp01(fwdProgress * 2);
      leaf2T = clamp01(fwdProgress * 2 - 1);
    }

    if (p <= 0.0005) {
      turning = false;
      turnProgress = 0;
      currentSpread = from;
      leafGroup.visible = false;
      applyRestingSpreadTextures(from);
      return;
    }
    if (p >= 0.9995) {
      turning = false;
      turnProgress = 1;
      currentSpread = to;
      leafGroup.visible = false;
      applyRestingSpreadTextures(to);
      return;
    }

    turning = true;
    turnProgress = p;
    turnFromSpread = from;
    turnToSpread = to;
    turnDirectionForward = to > from;
    leafGroup.visible = true;

    const fromLeftIdx = (from - 1) * 2;
    const fromRightIdx = fromLeftIdx + 1;
    const toLeftIdx = (to - 1) * 2;
    const toRightIdx = toLeftIdx + 1;

    if (turnDirectionForward) {
      assignPageMaterialTexture(leftTopMat, pageSet.textures[fromLeftIdx]);
      assignPageMaterialTexture(rightTopMat, pageSet.textures[toRightIdx]);
      assignPageMaterialTexture(leafFrontMat, pageSet.textures[fromRightIdx]);
      assignPageMaterialTexture(leafBackMat, pageSet.textures[toLeftIdx]);
      turnLeaf(leafGeo, p);
    } else {
      assignPageMaterialTexture(leftTopMat, pageSet.textures[toLeftIdx]);
      assignPageMaterialTexture(rightTopMat, pageSet.textures[fromRightIdx]);
      assignPageMaterialTexture(leafFrontMat, pageSet.textures[toRightIdx]);
      assignPageMaterialTexture(leafBackMat, pageSet.textures[fromLeftIdx]);
      turnLeaf(leafGeo, 1 - p);
    }

    applyBlockLayout();
  }

  function setSpreadInternal(spreadNum) {
    currentSpread = Math.max(1, Math.min(3, Math.round(spreadNum)));
    turning = false;
    turnProgress = 0;
    turnFromSpread = currentSpread;
    turnToSpread = currentSpread;
    leaf1T = currentSpread >= 2 ? 1 : 0;
    leaf2T = currentSpread >= 3 ? 1 : 0;
    leafGroup.visible = false;
    applyRestingSpreadTextures(currentSpread);
  }

  function stampPassport(stampId) {
    const st = PASSPORT_STAMPS.find((item) => item.id === stampId);
    if (!st) return false;
    selectedStampId = st.id;
    verifiedStamps.add(st.id);
    stampVersion += 1;

    passportBundle.paint(portraitImg, selectedStampId, verifiedStamps);

    if (isReducedMotion()) {
      stampAnim = null;
      pageSet.paintPage2(verifiedStamps, selectedStampId, null);
    } else {
      stampAnim = {
        id: st.id,
        startMs: performance.now(),
        active: true,
        u: 0,
      };
      pageSet.paintPage2(verifiedStamps, selectedStampId, stampAnim);
    }
    opts.onTextureUpdated?.();
    return true;
  }

  function update(dt, nowMs) {
    void dt;
    if (!stampAnim || !stampAnim.active) return false;
    if (isReducedMotion()) {
      stampAnim = null;
      pageSet.paintPage2(verifiedStamps, selectedStampId, null);
      opts.onTextureUpdated?.();
      return false;
    }
    const ms = typeof nowMs === 'number' ? nowMs : performance.now();
    const u = clamp01((ms - stampAnim.startMs) / STAMP_SLAM_MS);
    stampAnim.u = u;
    if (u >= 1) {
      stampAnim = null;
      pageSet.paintPage2(verifiedStamps, selectedStampId, null);
      opts.onTextureUpdated?.();
      return false;
    }
    pageSet.paintPage2(verifiedStamps, selectedStampId, stampAnim);
    opts.onTextureUpdated?.();
    return true;
  }

  function matchUvRegion(uv, regions) {
    if (!uv) return null;
    for (let i = 0; i < regions.length; i++) {
      const r = regions[i];
      if (uv.x >= r.uMin && uv.x <= r.uMax && uv.y >= r.vMin && uv.y <= r.vMax) {
        return r;
      }
    }
    return null;
  }

  function rightPageUvToWorldCorners(uMin, uMax, vMin, vMax) {
    bookFlat.updateMatrixWorld(true);
    const zLocal = COVER_T + rightThickness + 0.006;
    const x0 = GUTTER_INSET + uMin * PAGE_W;
    const x1 = GUTTER_INSET + uMax * PAGE_W;
    const y0 = (vMin - 0.5) * PAGE_H;
    const y1 = (vMax - 0.5) * PAGE_H;
    return [
      bookFlat.localToWorld(new THREE.Vector3(x0, y1, zLocal)),
      bookFlat.localToWorld(new THREE.Vector3(x1, y1, zLocal)),
      bookFlat.localToWorld(new THREE.Vector3(x1, y0, zLocal)),
      bookFlat.localToWorld(new THREE.Vector3(x0, y0, zLocal)),
    ];
  }

  function leftPageUvToWorldCorners(uMin, uMax, vMin, vMax) {
    bookFlat.updateMatrixWorld(true);
    const zLocal = COVER_T + leftThickness + 0.006;
    const x0 = -(GUTTER_INSET + PAGE_W) + uMin * PAGE_W;
    const x1 = -(GUTTER_INSET + PAGE_W) + uMax * PAGE_W;
    const y0 = (vMin - 0.5) * PAGE_H;
    const y1 = (vMax - 0.5) * PAGE_H;
    return [
      bookFlat.localToWorld(new THREE.Vector3(x0, y1, zLocal)),
      bookFlat.localToWorld(new THREE.Vector3(x1, y1, zLocal)),
      bookFlat.localToWorld(new THREE.Vector3(x1, y0, zLocal)),
      bookFlat.localToWorld(new THREE.Vector3(x0, y0, zLocal)),
    ];
  }

  function passportCardUvToWorldCorners(uMin, uMax, vMin, vMax) {
    passportCardMesh.updateMatrixWorld(true);
    const zTop = PASSPORT_CARD_DEPTH * 0.5 + 0.003;
    const x0 = (uMin - 0.5) * PASSPORT_CARD_W;
    const x1 = (uMax - 0.5) * PASSPORT_CARD_W;
    const y0 = (vMin - 0.5) * PASSPORT_CARD_H;
    const y1 = (vMax - 0.5) * PASSPORT_CARD_H;
    return [
      passportCardMesh.localToWorld(new THREE.Vector3(x0, y1, zTop)),
      passportCardMesh.localToWorld(new THREE.Vector3(x1, y1, zTop)),
      passportCardMesh.localToWorld(new THREE.Vector3(x1, y0, zTop)),
      passportCardMesh.localToWorld(new THREE.Vector3(x0, y0, zTop)),
    ];
  }

  function getInteractiveHitRects() {
    if (openProgress < 0.85 || turning) return [];
    bookRoot.updateMatrixWorld(true);
    const out = [];

    bookmarkTabs.forEach((tab) => {
      out.push({
        id: `book-tab-${tab.spread}`,
        kind: 'button',
        label: tab.label,
        ariaCurrent: currentSpread === tab.spread ? 'page' : null,
        corners: tab.corners.map((c) => c.getWorldPosition(new THREE.Vector3())),
      });
    });

    if (currentSpread === 1) {
      PASSPORT_STAMPS.forEach((st, idx) => {
        const reg = passportBundle.stampHitRegions[idx];
        if (reg) {
          out.push({
            id: `stamp-${st.id}`,
            kind: 'button',
            label: `${st.short} seal — verify ${st.title} in Diary`,
            corners: passportCardUvToWorldCorners(reg.uMin, reg.uMax, reg.vMin, reg.vMax),
          });
        }
        const dReg = pageSet.diaryHitRegions[idx];
        if (dReg) {
          out.push({
            id: `diary-${st.id}`,
            kind: 'button',
            label: `Verify milestone: ${st.title}`,
            corners: rightPageUvToWorldCorners(dReg.uMin, dReg.uMax, dReg.vMin, dReg.vMax),
          });
        }
      });
    }

    pageSet.curlHitRegions.forEach((c) => {
      if (c.spread !== currentSpread) return;
      out.push({
        id: c.id,
        kind: 'button',
        label: `Turn page to Spread ${c.targetSpread}`,
        corners: c.side === 'right'
          ? rightPageUvToWorldCorners(c.uMin, c.uMax, c.vMin, c.vMax)
          : leftPageUvToWorldCorners(c.uMin, c.uMax, c.vMin, c.vMax),
      });
    });

    return out;
  }

  function classifyHit(hit) {
    if (!hit || !hit.object) return null;
    const part = hit.object.userData?.part;
    if (part === 'bookmark-tab') {
      return { type: 'bookmark-tab', spread: hit.object.userData.spread };
    }
    if (openProgress < 0.85 || turning) return null;

    if (part === 'passport-card' && currentSpread === 1) {
      const stHit = matchUvRegion(hit.uv, passportBundle.stampHitRegions);
      if (stHit) return { type: 'stamp', id: stHit.id };
    }

    if (part === 'page-left') {
      const curl = pageSet.curlHitRegions.find(
        (c) => c.spread === currentSpread && c.side === 'left' && matchUvRegion(hit.uv, [c])
      );
      if (curl) return { type: 'curl', spread: curl.targetSpread };
    }

    if (part === 'page-right') {
      const curl = pageSet.curlHitRegions.find(
        (c) => c.spread === currentSpread && c.side === 'right' && matchUvRegion(hit.uv, [c])
      );
      if (curl) return { type: 'curl', spread: curl.targetSpread };

      if (currentSpread === 1) {
        const dHit = matchUvRegion(hit.uv, pageSet.diaryHitRegions);
        if (dHit) return { type: 'diary', id: dHit.id };
      }
    }

    return null;
  }

  function handleRaycastClick(hit) {
    const res = classifyHit(hit);
    if (!res) return null;

    if (res.type === 'bookmark-tab' || res.type === 'curl') {
      opts.onSpreadRequest?.(res.spread);
      return { handled: true, ...res };
    }
    if (res.type === 'stamp' || res.type === 'diary') {
      stampPassport(res.id);
      opts.onStampClick?.(res.id, {
        stampVersion,
        stampAnimActive: Boolean(stampAnim && stampAnim.active),
        selectedStampId,
        verifiedStamps: Array.from(verifiedStamps),
      });
      return { handled: true, ...res, stampVersion, stampAnimActive: Boolean(stampAnim && stampAnim.active) };
    }
    return null;
  }

  applyOpenPose();
  applyRestingSpreadTextures(1);
  turnLeaf(leafGeo, 0);

  return {
    group: bookRoot,
    bookFlat,
    frontCoverPivot,
    frontCoverMesh,
    backCoverMesh,
    rightBlockMesh,
    leftBlockMesh,
    passportCardMesh,
    passportCornerMeshes,
    leafGroup,
    leafGeo,
    bookmarkTabMeshes,
    stamperMesh: stamperBundle.stamperMesh,
    inkPadMesh: stamperBundle.inkPadMesh,
    spreadCorners: [spreadTL, spreadTR, spreadBR, spreadBL],
    clickTargets: [
      ...bookmarkTabMeshes,
      passportCardMesh,
      frontCoverMesh,
      backCoverMesh,
      spineBarrel,
      rightBlockMesh,
      leftBlockMesh,
    ],
    COVER_W,
    COVER_H,
    PAGE_W,
    PAGE_H,
    dims: {
      pageW: PAGE_W,
      pageH: PAGE_H,
      coverW: COVER_W,
      coverH: COVER_H,
      COVER_W,
      COVER_H,
      PAGE_W,
      PAGE_H,
      coverT: COVER_T,
      totalStack: TOTAL_STACK,
      gutterInset: GUTTER_INSET,
      passportCardW: PASSPORT_CARD_W,
      passportCardH: PASSPORT_CARD_H,
      passportCardDepth: PASSPORT_CARD_DEPTH,
      passportCardZ: PASSPORT_CARD_Z,
    },
    get stampAnimActive() {
      return Boolean(stampAnim && stampAnim.active);
    },
    get stampVersion() {
      return stampVersion;
    },
    get passportCardZ() {
      return PASSPORT_CARD_Z;
    },
    get pageSurfaceZ() {
      return 0;
    },
    isAnimating() {
      return Boolean(stampAnim && stampAnim.active);
    },
    setOpenProgress(p) {
      openProgress = clamp01(p);
      applyOpenPose();
    },
    setSpread: setSpreadInternal,
    setScrubLeaf,
    setTurnState: setScrubLeaf,
    clearTurnState() {
      turning = false;
      turnProgress = 0;
      leafGroup.visible = false;
      applyRestingSpreadTextures(currentSpread);
    },
    update,
    stampPassport,
    classifyHit,
    handleRaycastClick,
    getInteractiveHitRects,
    syncState(snapshot = {}) {
      let changed = false;
      if (snapshot.verifiedStamps) {
        const incoming = snapshot.verifiedStamps instanceof Set
          ? snapshot.verifiedStamps
          : new Set(Array.isArray(snapshot.verifiedStamps) ? snapshot.verifiedStamps : []);
        if (incoming.size !== verifiedStamps.size || [...incoming].some((id) => !verifiedStamps.has(id))) {
          verifiedStamps.clear();
          incoming.forEach((id) => verifiedStamps.add(id));
          changed = true;
        }
      }
      if (typeof snapshot.selectedStampId === 'string' && snapshot.selectedStampId !== selectedStampId) {
        selectedStampId = snapshot.selectedStampId;
        changed = true;
      }
      if (changed) {
        stampVersion += 1;
        passportBundle.paint(portraitImg, selectedStampId, verifiedStamps);
        pageSet.paintPage2(verifiedStamps, selectedStampId, stampAnim);
        opts.onTextureUpdated?.();
      }
    },
    getState() {
      return {
        openProgress: +openProgress.toFixed(4),
        leaf1T: +leaf1T.toFixed(4),
        leaf2T: +leaf2T.toFixed(4),
        coverAngleDeg: +(-openProgress * 180).toFixed(2),
        currentSpread,
        turning,
        turnProgress: +turnProgress.toFixed(4),
        leftThickness: +leftThickness.toFixed(4),
        rightThickness: +rightThickness.toFixed(4),
        COVER_W,
        COVER_H,
        PAGE_W,
        PAGE_H,
        coverW: COVER_W,
        coverH: COVER_H,
        pageW: PAGE_W,
        pageH: PAGE_H,
        passportCardZ: PASSPORT_CARD_Z,
        pageSurfaceZ: 0,
        passportPresent: Boolean(passportCardMesh.parent),
        passportVisible: Boolean(passportGroup.visible),
        passportTiltDeg: -0.8,
        tabMeshesCount: bookmarkTabMeshes.length,
        stamperPresent: Boolean(stamperBundle.stamperMesh.parent),
        stampAnimActive: Boolean(stampAnim && stampAnim.active),
        stampVersion,
        verifiedCount: verifiedStamps.size,
        verifiedStamps: Array.from(verifiedStamps),
        selectedStampId,
        bookmarkTabCount: bookmarkTabs.length,
        bookmarkTabs: bookmarkTabs.map((t) => ({
          spread: t.spread,
          label: t.label,
          shortLabel: t.shortLabel,
          hex: t.hex,
          slotX: t.slotX,
        })),
      };
    },
    dispose() {
      disposed = true;
      portraitImg.onload = null;
      const geos = new Set();
      const mats = new Set();
      bookRoot.traverse((obj) => {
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
      leafBackGeo.dispose();
      ownedTextures.forEach((t) => t.dispose());
      pageSet.dispose();
    },
  };
}
