// Station 03 — 100% Zero-Pop 3D Hardcover Field Notebook ("ENUHRI PRESS · FIELD NOTEBOOK")
// Pass 3: Stationary giant +22.5 deg CW book anchored at (-2.55, TABLE_Y + 0.018, -0.35),
// 1024x1440 per-page (2048x1440 spread) high-res sRGB CanvasTextures on BOTH static pages AND
// 40-segment arc-length-preserving turnLeaf, 3 permanent physical 3D colored cardstock bookmark tabs,
// live <4ms 3D UV stamp/diary click redraws (stampVersion++), zero DOM pop-in!
// Exports: turnLeaf(geometry, progress), createBook3D(THREE, opts)

import { PROFILE, PASSPORT_STAMPS, NOTEBOOK_PAGES, NOTEBOOK_BOOKMARKS } from './desk-data.js';

const TABLE_Y = 0.012;
const DEFAULT_BOOK_POS = { x: -2.55, y: TABLE_Y + 0.018, z: -0.35 };
const DEFAULT_BOOK_ROT_Y = (-Math.PI / 2) - (22.5 * Math.PI) / 180;

const PAGE_W = 1.92;
const PAGE_H = 2.62;
const COVER_W = 1.98;
const COVER_H = 2.68;
const COVER_T = 0.052;
const TOTAL_STACK = 0.21;

const TAB_WIDTH = 0.56;
const TAB_HEIGHT = 0.28;
const TAB_DEPTH = 0.012;
const TAB_Y_CENTER = PAGE_H / 2 + 0.07; // Bottom 1.24 tucked inside book, top 1.52 protruding 0.18 past cover 1.34
const TAB_SLOTS_X = [0.38, 0.96, 1.54]; // Disjoint non-overlapping slots along top edge

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(edge0, edge1, x) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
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
  const h = 1388;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#1D2C42');
  g.addColorStop(0.55, '#172336');
  g.addColorStop(1, '#121C2C');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Fine woven linen crosshatch
  ctx.fillStyle = 'rgba(255, 245, 224, 0.036)';
  for (let y = 0; y < h; y += 6) ctx.fillRect(0, y, w, 1.5);
  ctx.fillStyle = 'rgba(8, 12, 20, 0.09)';
  for (let x = 0; x < w; x += 6) ctx.fillRect(x, 0, 1.5, h);

  // Spine hinge deboss crease near left edge
  const crease = ctx.createLinearGradient(56, 0, 104, 0);
  crease.addColorStop(0, 'rgba(6, 10, 16, 0.50)');
  crease.addColorStop(0.5, 'rgba(255, 236, 198, 0.09)');
  crease.addColorStop(1, 'rgba(6, 10, 16, 0.0)');
  ctx.fillStyle = crease;
  ctx.fillRect(56, 0, 48, h);

  // Debossed gold double-rule frame
  ctx.strokeStyle = '#CFA962';
  ctx.lineWidth = 5;
  ctx.strokeRect(116, 88, w - 196, h - 176);
  ctx.strokeStyle = 'rgba(207, 169, 98, 0.55)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(136, 108, w - 236, h - 216);

  const cx = (116 + (w - 80)) / 2;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.font = '600 34px "IBM Plex Mono", Consolas, monospace';
  ctx.fillStyle = '#D8B776';
  ctx.fillText('ENUHRI PRESS', cx, 256);

  ctx.fillStyle = 'rgba(216, 183, 118, 0.65)';
  ctx.fillRect(cx - 176, 308, 352, 3);

  ctx.fillStyle = '#E8CB8B';
  ctx.font = '700 94px "Newsreader", Georgia, serif';
  ctx.fillText('FIELD', cx, 500);
  ctx.fillText('NOTEBOOK', cx, 616);

  ctx.save();
  ctx.translate(cx, 784);
  ctx.rotate(Math.PI / 4);
  ctx.strokeStyle = '#CFA962';
  ctx.lineWidth = 4.5;
  ctx.strokeRect(-44, -44, 88, 88);
  ctx.strokeStyle = 'rgba(207, 169, 98, 0.6)';
  ctx.lineWidth = 2.2;
  ctx.strokeRect(-26, -26, 52, 52);
  ctx.restore();

  ctx.fillStyle = '#D9BE85';
  ctx.font = '500 40px "Newsreader", Georgia, serif';
  ctx.fillText('Passport · Diary · Toolkit', cx, 948);

  ctx.fillStyle = 'rgba(216, 183, 118, 0.55)';
  ctx.fillRect(cx - 128, 1060, 256, 3);

  ctx.fillStyle = '#C9A86A';
  ctx.font = '600 30px "IBM Plex Mono", Consolas, monospace';
  ctx.fillText('ISSUE 04 · MANILA', cx, 1144);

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
  ctx.fillStyle = '#182437';
  ctx.fillRect(0, 0, s, s);
  ctx.fillStyle = 'rgba(255, 245, 224, 0.045)';
  for (let y = 0; y < s; y += 3) ctx.fillRect(0, y, s, 1);
  ctx.fillStyle = 'rgba(5, 9, 16, 0.12)';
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
  ctx.fillStyle = '#ECE2CF';
  ctx.fillRect(0, 0, 64, 256);
  for (let y = 0; y < 256; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(92, 74, 48, 0.24)' : 'rgba(255, 252, 244, 0.36)';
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
  ctx.fillStyle = '#F3ECDC';
  ctx.fillRect(0, 0, 256, 340);
  ctx.strokeStyle = 'rgba(30, 50, 82, 0.08)';
  ctx.lineWidth = 1;
  for (let x = -340; x < 600; x += 18) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 340, 340);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBookmarkTabGeometry(THREE, w, h, depth) {
  const hw = w / 2;
  const hh = h / 2;
  const r = 0.048;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, -hh);
  shape.lineTo(hw, -hh);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.closePath();

  const bevelThickness = 0.0018;
  const bevelSize = 0.0018;
  const coreDepth = Math.max(0.004, depth - bevelThickness * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: coreDepth,
    bevelEnabled: true,
    bevelThickness,
    bevelSize,
    bevelSegments: 2,
    curveSegments: 6,
  });
  geo.translate(0, 0, -coreDepth / 2);
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

function createBookmarkTabBundle(THREE, label, hexColor, maxAniso) {
  const W = 512;
  const H = 256;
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

    // Subtle cardstock tooth & warm highlight along top folded edge
    for (let i = 0; i < 650; i++) {
      const fx = (i * 197 + 13) % W;
      const fy = (i * 89 + 7) % H;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 252, 242, 0.05)' : 'rgba(12, 10, 8, 0.08)';
      ctx.fillRect(fx, fy, (i % 3) + 1, 1.5);
    }

    const topSheen = ctx.createLinearGradient(0, 0, 0, 56);
    topSheen.addColorStop(0, 'rgba(255, 248, 232, 0.24)');
    topSheen.addColorStop(1, 'rgba(255, 248, 232, 0.0)');
    ctx.fillStyle = topSheen;
    ctx.fillRect(0, 0, W, 56);

    if (active) {
      ctx.strokeStyle = '#F7E3B5';
      ctx.lineWidth = 8;
      ctx.strokeRect(10, 10, W - 20, H - 20);
      ctx.fillStyle = '#F7E3B5';
      ctx.fillRect(28, 18, W - 56, 8);
    } else {
      ctx.strokeStyle = 'rgba(251, 247, 238, 0.26)';
      ctx.lineWidth = 3;
      ctx.strokeRect(8, 8, W - 16, H - 16);
    }

    // Print label centered in the upper exposed tab band (top ~60% protruding past cover!)
    ctx.fillStyle = '#FBF7EE';
    ctx.font = '700 38px "IBM Plex Mono", Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, W / 2, H * 0.42);

    tex.needsUpdate = true;
  }

  paint(false);
  return { tex, paint };
}

function paintPaperBase(ctx, w, h, { isLeft = true, aged = false, grid = false } = {}) {
  ctx.fillStyle = aged ? '#EFE4C8' : '#FBF7EE';
  ctx.fillRect(0, 0, w, h);

  // Subtle deterministic paper grain
  for (let i = 0; i < 1400; i++) {
    const fx = (i * 397 + 23) % w;
    const fy = (i * 613 + 41) % h;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(90, 70, 44, 0.025)' : 'rgba(255, 252, 244, 0.08)';
    ctx.fillRect(fx, fy, (i % 3) + 1.2, 1.5);
  }

  if (aged) {
    const ag = ctx.createRadialGradient(w * 0.5, h * 0.46, w * 0.16, w * 0.5, h * 0.5, w * 0.78);
    ag.addColorStop(0, 'rgba(247, 236, 210, 0.55)');
    ag.addColorStop(0.68, 'rgba(235, 217, 179, 0.25)');
    ag.addColorStop(1, 'rgba(196, 165, 115, 0.44)');
    ctx.fillStyle = ag;
    ctx.fillRect(0, 0, w, h);
  }

  // Spine gutter shading
  const sg = isLeft
    ? ctx.createLinearGradient(w - 86, 0, w, 0)
    : ctx.createLinearGradient(0, 0, 86, 0);
  if (isLeft) {
    sg.addColorStop(0, 'rgba(34, 24, 16, 0.0)');
    sg.addColorStop(1, 'rgba(34, 24, 16, 0.16)');
    ctx.fillStyle = sg;
    ctx.fillRect(w - 86, 0, 86, h);
  } else {
    sg.addColorStop(0, 'rgba(34, 24, 16, 0.16)');
    sg.addColorStop(1, 'rgba(34, 24, 16, 0.0)');
    ctx.fillStyle = sg;
    ctx.fillRect(0, 0, 86, h);
  }

  if (grid) {
    ctx.strokeStyle = 'rgba(42, 76, 118, 0.11)';
    ctx.lineWidth = 1.5;
    const step = 32;
    for (let x = 32; x < w - 24; x += step) {
      ctx.beginPath();
      ctx.moveTo(x + 0.5, 28);
      ctx.lineTo(x + 0.5, h - 28);
      ctx.stroke();
    }
    for (let y = 32; y < h - 24; y += step) {
      ctx.beginPath();
      ctx.moveTo(28, y + 0.5);
      ctx.lineTo(w - 28, y + 0.5);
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
    // Bottom-right corner curl revealing next spread
    ctx.fillStyle = '#EAE0CC';
    ctx.beginPath();
    ctx.moveTo(W - 96, H);
    ctx.lineTo(W, H - 96);
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fill();

    // Inner peeled triangle
    const flapG = ctx.createLinearGradient(W - 96, H - 96, W, H);
    flapG.addColorStop(0, '#FDFBF5');
    flapG.addColorStop(0.65, '#EAE1CE');
    flapG.addColorStop(1, '#CFC3A8');
    ctx.fillStyle = flapG;
    ctx.beginPath();
    ctx.moveTo(W - 96, H - 96);
    ctx.lineTo(W, H - 96);
    ctx.lineTo(W - 96, H);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(72, 56, 36, 0.28)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Subtle kraft tag pill beside curl
    roundRectPath(ctx, W - 322, H - 72, 210, 48, 8);
    ctx.fillStyle = '#E4D0AE';
    ctx.fill();
    ctx.strokeStyle = '#8A7148';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#181A1F';
    ctx.font = '600 19px "IBM Plex Mono", Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, W - 217, H - 47);
  } else {
    // Bottom-left corner curl returning to previous spread
    ctx.fillStyle = '#EAE0CC';
    ctx.beginPath();
    ctx.moveTo(0, H - 96);
    ctx.lineTo(96, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fill();

    const flapG = ctx.createLinearGradient(96, H - 96, 0, H);
    flapG.addColorStop(0, '#FDFBF5');
    flapG.addColorStop(0.65, '#EAE1CE');
    flapG.addColorStop(1, '#CFC3A8');
    ctx.fillStyle = flapG;
    ctx.beginPath();
    ctx.moveTo(0, H - 96);
    ctx.lineTo(96, H - 96);
    ctx.lineTo(96, H);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(72, 56, 36, 0.28)';
    ctx.lineWidth = 2;
    ctx.stroke();

    roundRectPath(ctx, 112, H - 72, 224, 48, 8);
    ctx.fillStyle = '#E4D0AE';
    ctx.fill();
    ctx.strokeStyle = '#8A7148';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#181A1F';
    ctx.font = '600 19px "IBM Plex Mono", Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 224, H - 47);
  }
  ctx.restore();
}

function createPageCanvasSet(THREE, maxAniso) {
  const W = 1024;
  const H = 1440;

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

  // Precompute exact Passport seal center & hit-box coordinates in canvas pixels
  const stampLayouts = [
    { id: 'udm-bsit', cx: 224, cy: 718, hw: 108, hh: 108 },
    { id: 'tesda-nc2', cx: 512, cy: 710, hw: 132, hh: 74 },
    { id: 'aws-prompt', cx: 800, cy: 722, hw: 128, hh: 82 },
    { id: 'umak-itso', cx: 344, cy: 1004, hw: 112, hh: 112 },
    { id: 'slay-hacks', cx: 682, cy: 1012, hw: 110, hh: 110 },
  ];

  // Page 2 diary row hit-boxes
  const diaryRowBounds = PASSPORT_STAMPS.map((st, idx) => {
    const y0 = 188 + idx * 218;
    return { id: st.id, x0: 66, y0, x1: W - 66, y1: y0 + 206 };
  });

  // Page curl UV hit-boxes
  const curlRects = {
    s1Next: { id: 'book-curl-s1-next', pageIndex: 1, spread: 1, side: 'right', targetSpread: 2, x0: W - 340, y0: H - 110, x1: W, y1: H },
    s2Prev: { id: 'book-curl-s2-prev', pageIndex: 2, spread: 2, side: 'left', targetSpread: 1, x0: 0, y0: H - 110, x1: 350, y1: H },
    s2Next: { id: 'book-curl-s2-next', pageIndex: 3, spread: 2, side: 'right', targetSpread: 3, x0: W - 340, y0: H - 110, x1: W, y1: H },
    s3Prev: { id: 'book-curl-s3-prev', pageIndex: 4, spread: 3, side: 'left', targetSpread: 2, x0: 0, y0: H - 110, x1: 350, y1: H },
  };

  function pxRectToUv(r) {
    return {
      uMin: r.x0 / W,
      uMax: r.x1 / W,
      vMin: 1 - r.y1 / H,
      vMax: 1 - r.y0 / H,
    };
  }

  function paintPage1(portraitImg = null, selectedId = null, verifiedSet = new Set()) {
    const { ctx, tex } = pages[0];
    paintPaperBase(ctx, W, H, { isLeft: true, aged: true });

    // Aged outer passport leatherette border frame
    roundRectPath(ctx, 28, 28, W - 56, H - 56, 18);
    ctx.strokeStyle = '#82673B';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Dashed inner stitching border
    ctx.save();
    roundRectPath(ctx, 46, 46, W - 92, H - 92, 12);
    ctx.strokeStyle = 'rgba(74, 56, 28, 0.52)';
    ctx.lineWidth = 3;
    ctx.setLineDash([12, 8]);
    ctx.stroke();
    ctx.restore();

    // Subtle guilloché background wave pattern inside stitched frame
    ctx.save();
    roundRectPath(ctx, 46, 46, W - 92, H - 92, 12);
    ctx.clip();
    ctx.strokeStyle = 'rgba(94, 75, 43, 0.08)';
    ctx.lineWidth = 1.5;
    for (let gy = 90; gy < H - 70; gy += 64) {
      ctx.beginPath();
      for (let gx = 46; gx <= W - 46; gx += 32) {
        const wy = gy + Math.sin(gx * 0.025) * 18;
        if (gx === 46) ctx.moveTo(gx, wy);
        else ctx.lineTo(gx, wy);
      }
      ctx.stroke();
    }

    // Center horizontal & diagonal paper fold creases
    const midG = ctx.createLinearGradient(0, H * 0.48, 0, H * 0.52);
    midG.addColorStop(0, 'rgba(72, 50, 18, 0.0)');
    midG.addColorStop(0.45, 'rgba(72, 50, 18, 0.12)');
    midG.addColorStop(0.55, 'rgba(255, 250, 236, 0.28)');
    midG.addColorStop(1, 'rgba(72, 50, 18, 0.0)');
    ctx.fillStyle = midG;
    ctx.fillRect(46, H * 0.48, W - 92, H * 0.04);

    // Inner binding stitch line near right spine
    ctx.strokeStyle = 'rgba(68, 48, 22, 0.42)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([4, 7]);
    ctx.beginPath();
    ctx.moveTo(W - 58, 58);
    ctx.lineTo(W - 58, H - 58);
    ctx.stroke();
    ctx.restore();

    // Header row: PHL emblem + REPUBLIC OF THE WEB · MANILA + Developer Passport + ENU-04
    ctx.strokeStyle = '#4E3E22';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(106, 108, 34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#4E3E22';
    ctx.font = '700 20px "IBM Plex Mono", Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('PHL', 106, 109);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#544123';
    ctx.font = '600 18px "IBM Plex Mono", Consolas, monospace';
    ctx.fillText('REPUBLIC OF THE WEB · MANILA', 158, 74);

    ctx.fillStyle = '#181A1F';
    ctx.font = '700 44px "Newsreader", Georgia, serif';
    ctx.fillText('Developer Passport', 158, 98);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#544123';
    ctx.font = '600 20px "IBM Plex Mono", Consolas, monospace';
    ctx.fillText('ENU-04', W - 78, 96);

    ctx.fillStyle = 'rgba(78, 62, 34, 0.45)';
    ctx.fillRect(74, 158, W - 152, 3);

    // Portrait Box + Photo Corner Mounts + Dry Seal
    const px = 78;
    const py = 184;
    const pw = 204;
    const ph = 256;
    ctx.fillStyle = '#F7F1E4';
    ctx.fillRect(px - 8, py - 8, pw + 16, ph + 16);
    ctx.strokeStyle = 'rgba(74, 54, 24, 0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(px - 8, py - 8, pw + 16, ph + 16);

    ctx.fillStyle = '#DDD2BC';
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
      ctx.restore();
    } else {
      ctx.fillStyle = '#2B3A4E';
      ctx.beginPath();
      ctx.arc(px + pw / 2, py + 94, 42, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(px + pw / 2, py + 232, 72, Math.PI, 0);
      ctx.fill();
    }

    // 4 Dark Triangular Photo Corner Mounts
    ctx.fillStyle = '#241D15';
    [
      [[px - 8, py - 8], [px + 18, py - 8], [px - 8, py + 18]],
      [[px + pw + 8, py - 8], [px + pw - 18, py - 8], [px + pw + 8, py + 18]],
      [[px - 8, py + ph + 8], [px - 8, py + ph - 18], [px + 18, py + ph + 8]],
      [[px + pw + 8, py + ph + 8], [px + pw - 18, py + ph + 8], [px + pw + 8, py + ph - 18]],
    ].forEach((pts) => {
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      ctx.lineTo(pts[1][0], pts[1][1]);
      ctx.lineTo(pts[2][0], pts[2][1]);
      ctx.closePath();
      ctx.fill();
    });

    // Subtle embossed ENUHRI dry seal overlapping bottom-right portrait corner
    ctx.save();
    ctx.translate(px + pw - 10, py + ph - 10);
    ctx.strokeStyle = 'rgba(72, 54, 28, 0.36)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 44, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 250, 236, 0.44)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(72, 54, 28, 0.42)';
    ctx.font = '700 12px "IBM Plex Mono", Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ENUHRI', 0, 1);
    ctx.restore();

    // Profile table beside portrait
    const fx = 314;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#181A1F';
    ctx.font = '700 34px "Newsreader", Georgia, serif';
    ctx.fillText(PROFILE.name, fx, 180);

    const rows = [
      ['ROLE', 'UI · Front-end · QA · Systems'],
      ['SCHOOL', 'Universidad de Manila · BSIT'],
      ['STATUS', 'Completing 486-hr OJT'],
      ['LOCATION', PROFILE.location],
      ['LANGUAGES', PROFILE.languages],
    ];
    let fy = 232;
    rows.forEach(([k, v]) => {
      ctx.fillStyle = '#544123';
      ctx.font = '600 16px "IBM Plex Mono", Consolas, monospace';
      ctx.fillText(k, fx, fy + 3);
      ctx.fillStyle = '#181A1F';
      ctx.font = '500 20px "IBM Plex Sans", system-ui, sans-serif';
      drawWrappedLines(ctx, v, fx + 132, fy, W - fx - 208, 25, 2);
      fy += 46;
    });

    // Entry & Milestone Stamps section separator
    ctx.save();
    ctx.strokeStyle = 'rgba(78, 62, 34, 0.42)';
    ctx.lineWidth = 2;
    ctx.setLineDash([10, 6]);
    ctx.beginPath();
    ctx.moveTo(74, 486);
    ctx.lineTo(W - 78, 486);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#5B492A';
    ctx.font = '600 18px "IBM Plex Mono", Consolas, monospace';
    ctx.textAlign = 'left';
    ctx.fillText('ENTRY & MILESTONE STAMPS', 78, 504);

    ctx.textAlign = 'right';
    ctx.font = '500 17px "IBM Plex Mono", Consolas, monospace';
    ctx.fillText('Click any seal to verify in Diary', W - 78, 505);

    // 5 Distinct Name-Only Ink Seals
    const inkMap = {
      cobalt: '#1F4EA3',
      verified: '#1F6A4A',
      crimson: '#B8322A',
    };

    PASSPORT_STAMPS.forEach((st, idx) => {
      const lay = stampLayouts[idx];
      if (!lay) return;
      const color = inkMap[st.ink] || '#1F4EA3';
      const isSelected = selectedId === st.id;
      const isVerified = verifiedSet.has(st.id);

      ctx.save();
      ctx.translate(lay.cx, lay.cy);

      if (isSelected) {
        ctx.fillStyle = 'rgba(247, 227, 181, 0.46)';
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(lay.hw, lay.hh) + 14, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.rotate(((st.tilt || 0) * Math.PI) / 180);
      ctx.globalAlpha = isSelected || isVerified ? 0.96 : (st.opacity || 0.84);
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = 6;

      if (st.shape === 'circle') {
        ctx.beginPath();
        ctx.arc(0, 0, 92, 0, Math.PI * 2);
        ctx.stroke();
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, 78, 0, Math.PI * 2);
        ctx.stroke();
        ctx.lineWidth = 2;
        ctx.globalAlpha *= 0.45;
        ctx.beginPath();
        ctx.moveTo(-72, 0);
        ctx.lineTo(72, 0);
        ctx.stroke();
        ctx.globalAlpha = isSelected || isVerified ? 0.96 : (st.opacity || 0.84);
      } else if (st.shape === 'oval') {
        ctx.beginPath();
        ctx.ellipse(0, 0, 114, 66, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(0, 0, 98, 53, 0, 0, Math.PI * 2);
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
        ctx.lineWidth = 2.5;
        drawPoly(78);
      } else {
        roundRectPath(ctx, -118, -56, 236, 112, 14);
        ctx.stroke();
        ctx.lineWidth = 2.5;
        roundRectPath(ctx, -106, -44, 212, 88, 10);
        ctx.stroke();
      }

      ctx.font = '700 24px "IBM Plex Mono", Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(st.short, 0, 2);
      ctx.restore();
    });

    // MRZ Footer
    ctx.save();
    ctx.strokeStyle = 'rgba(78, 62, 34, 0.36)';
    ctx.lineWidth = 2;
    ctx.setLineDash([10, 6]);
    ctx.beginPath();
    ctx.moveTo(74, 1296);
    ctx.lineTo(W - 78, 1296);
    ctx.stroke();
    ctx.restore();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#4E3E22';
    ctx.font = '600 18.5px "IBM Plex Mono", Consolas, monospace';
    ctx.fillText('P<PHLCONICONDE<<JENDRICK<<ENUHRI<<<<BSIT<UI<FE<QA<2026', 76, 1316);

    // Outer bottom-left folio 01
    ctx.fillStyle = '#544123';
    ctx.font = '600 20px "IBM Plex Mono", Consolas, monospace';
    ctx.textAlign = 'left';
    ctx.fillText('01', 64, H - 56);

    tex.needsUpdate = true;
  }

  function paintPage2(verifiedSet = new Set(), selectedId = null) {
    const { ctx, tex } = pages[1];
    paintPaperBase(ctx, W, H, { isLeft: false, grid: true });

    const padL = 78;
    const padR = 68;
    const cw = W - padL - padR;

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#1B345C';
    ctx.font = '600 18px "IBM Plex Mono", Consolas, monospace';
    ctx.fillText('FIELD LOG · GRAPH SHEET', padL, 58);

    ctx.fillStyle = '#181A1F';
    ctx.font = '700 46px "Newsreader", Georgia, serif';
    ctx.fillText('Journey Diary', padL, 88);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#B8322A';
    ctx.font = '600 22px "IBM Plex Mono", Consolas, monospace';
    ctx.fillText(`${verifiedSet.size} / ${PASSPORT_STAMPS.length} verified`, W - padR, 108);

    ctx.fillStyle = '#181A1F';
    ctx.fillRect(padL, 156, cw, 4);

    const todayLabel = formatTodaySealDate();

    PASSPORT_STAMPS.forEach((st, idx) => {
      const y = 188 + idx * 218;
      const isSelected = selectedId === st.id;
      const isVerified = verifiedSet.has(st.id);

      if (isSelected) {
        ctx.fillStyle = 'rgba(31, 78, 163, 0.08)';
        ctx.fillRect(padL - 8, y - 6, cw + 16, 200);
        ctx.fillStyle = '#1F4EA3';
        ctx.fillRect(padL - 8, y - 6, 7, 200);
      }

      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillStyle = '#181A1F';
      ctx.font = '700 27px "Newsreader", Georgia, serif';
      ctx.fillText(st.title, padL + 10, y + 10);

      ctx.fillStyle = '#434A54';
      ctx.font = '400 21px "IBM Plex Sans", system-ui, sans-serif';
      drawWrappedLines(ctx, st.detail, padL + 10, y + 50, cw - 270, 29, 4);

      // Right-hand Stamp Slot
      const slotW = 228;
      const slotH = 122;
      const rx = W - padR - slotW;
      const ry = y + 34;

      if (isVerified) {
        const isPending = st.status === 'pending';
        const col = isPending ? '#A05D0A' : '#1F6A4A';
        ctx.save();
        ctx.translate(rx + slotW / 2, ry + slotH / 2);
        ctx.rotate(isPending ? 0.05 : -0.07);
        ctx.strokeStyle = col;
        ctx.lineWidth = 4.5;
        roundRectPath(ctx, -104, -50, 208, 100, 10);
        ctx.stroke();
        ctx.lineWidth = 2;
        roundRectPath(ctx, -96, -42, 192, 84, 7);
        ctx.stroke();

        ctx.fillStyle = col;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '700 22px "IBM Plex Mono", Consolas, monospace';
        ctx.fillText(isPending ? 'PENDING' : 'PASSED', 0, -20);

        if (isPending) {
          ctx.font = '600 16px "IBM Plex Mono", Consolas, monospace';
          ctx.fillText('IN PROGRESS', 0, 2);
          ctx.font = '700 17px "IBM Plex Mono", Consolas, monospace';
          ctx.fillText(todayLabel, 0, 24);
        } else {
          // Handwritten signature squiggle
          ctx.beginPath();
          ctx.moveTo(-66, 6);
          ctx.bezierCurveTo(-40, -10, -22, 14, -4, 0);
          ctx.bezierCurveTo(16, -12, 34, 10, 68, -2);
          ctx.lineWidth = 3;
          ctx.stroke();
          ctx.font = '700 18px "IBM Plex Mono", Consolas, monospace';
          ctx.fillText(st.verifiedDate || 'VERIFIED', 0, 25);
        }
        ctx.restore();
      } else {
        ctx.save();
        ctx.strokeStyle = 'rgba(24, 26, 31, 0.28)';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([8, 6]);
        roundRectPath(ctx, rx, ry, slotW, slotH, 8);
        ctx.stroke();
        ctx.restore();

        ctx.fillStyle = 'rgba(24, 26, 31, 0.46)';
        ctx.font = '600 17px "IBM Plex Mono", Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('CLICK SEAL', rx + slotW / 2, ry + slotH / 2 - 12);
        ctx.font = '500 15px "IBM Plex Mono", Consolas, monospace';
        ctx.fillText('OR ROW TO SIGN', rx + slotW / 2, ry + slotH / 2 + 14);
      }

      if (idx < PASSPORT_STAMPS.length - 1) {
        ctx.fillStyle = 'rgba(24, 26, 31, 0.18)';
        ctx.fillRect(padL, y + 206, cw, 2);
      }
    });

    // Bottom-right fold curl cue -> Toolkits 01-02
    drawDogEarCue(ctx, W, H, 'br', 'Toolkits 01–02 →');

    // Bottom-left or clear inner folio 02
    ctx.fillStyle = '#5B6270';
    ctx.font = '600 20px "IBM Plex Mono", Consolas, monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('02', padL, H - 56);

    tex.needsUpdate = true;
  }

  function paintToolkitPage(pageObj, pageIndex, isLeft, toneColor, curlCorner = null, curlLabel = '') {
    const { ctx, tex } = pages[pageIndex];
    paintPaperBase(ctx, W, H, { isLeft, grid: true });

    const padL = isLeft ? 70 : 84;
    const padR = isLeft ? 84 : 70;
    const cw = W - padL - padR;

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = toneColor;
    ctx.font = '600 19px "IBM Plex Mono", Consolas, monospace';
    ctx.fillText(`FIELD TOOLKIT · PAGE ${pageObj.pageNo}`, padL, 58);

    ctx.fillStyle = '#181A1F';
    ctx.font = '700 40px "Newsreader", Georgia, serif';
    const afterHeading = drawWrappedLines(ctx, pageObj.heading, padL, 92, cw, 48, 2);

    ctx.fillStyle = '#434A54';
    ctx.font = '400 22px "IBM Plex Sans", system-ui, sans-serif';
    const afterSummary = drawWrappedLines(ctx, pageObj.summary, padL, afterHeading + 8, cw, 31, 3);

    ctx.fillStyle = '#181A1F';
    ctx.fillRect(padL, afterSummary + 16, cw, 3.5);

    let y = afterSummary + 40;
    (pageObj.items || []).forEach((item, idx) => {
      // Left tone accent bar
      ctx.fillStyle = toneColor;
      ctx.fillRect(padL, y + 6, 6, 174);

      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillStyle = '#181A1F';
      ctx.font = '700 29px "Newsreader", Georgia, serif';
      ctx.fillText(item.name, padL + 22, y + 2);

      ctx.fillStyle = '#2F3640';
      ctx.font = '400 21px "IBM Plex Sans", system-ui, sans-serif';
      const afterNote = drawWrappedLines(ctx, item.note, padL + 22, y + 42, cw - 24, 29, 3);

      // Evidence tag line
      ctx.fillStyle = toneColor;
      ctx.font = '600 18.5px "IBM Plex Mono", Consolas, monospace';
      ctx.fillText(item.refs, padL + 22, afterNote + 10);

      if (idx < (pageObj.items || []).length - 1) {
        ctx.fillStyle = 'rgba(24, 26, 31, 0.16)';
        ctx.fillRect(padL, afterNote + 48, cw, 2);
      }
      y = afterNote + 68;
    });

    if (pageObj.footnote) {
      ctx.save();
      ctx.strokeStyle = 'rgba(31, 106, 74, 0.48)';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(padL, H - 220);
      ctx.lineTo(W - padR, H - 220);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = '#1B4D36';
      ctx.font = '500 18.5px "IBM Plex Mono", Consolas, monospace';
      drawWrappedLines(ctx, pageObj.footnote, padL, H - 196, cw, 26, 3);
    }

    if (curlCorner && curlLabel) {
      drawDogEarCue(ctx, W, H, curlCorner, curlLabel);
    }

    // Outer bottom corner folio (placed safely away from dog-ear curl when present)
    ctx.fillStyle = '#5B6270';
    ctx.font = '600 20px "IBM Plex Mono", Consolas, monospace';
    ctx.textBaseline = 'top';
    if (curlCorner === 'bl') {
      ctx.textAlign = 'right';
      ctx.fillText(pageObj.pageNo, W - padR, H - 56);
    } else if (curlCorner === 'br') {
      ctx.textAlign = 'left';
      ctx.fillText(pageObj.pageNo, padL, H - 56);
    } else {
      ctx.textAlign = isLeft ? 'left' : 'right';
      ctx.fillText(pageObj.pageNo, isLeft ? padL : W - padR, H - 56);
    }

    tex.needsUpdate = true;
  }

  function paintAll(portraitImg, selectedId, verifiedSet) {
    paintPage1(portraitImg, selectedId, verifiedSet);
    paintPage2(verifiedSet, selectedId);
    paintToolkitPage(NOTEBOOK_PAGES.ui, 2, true, '#1F4EA3', 'bl', '← Passport & Diary');
    paintToolkitPage(NOTEBOOK_PAGES.frontend, 3, false, '#1F4EA3', 'br', 'Toolkits 03–04 →');
    paintToolkitPage(NOTEBOOK_PAGES.qa, 4, true, '#1F6A4A', 'bl', '← UI & Front-End');
    paintToolkitPage(NOTEBOOK_PAGES.systems, 5, false, '#B8322A', null, '');
  }

  const stampHitRegions = stampLayouts.map((lay) => ({
    id: lay.id,
    ...pxRectToUv({
      x0: lay.cx - lay.hw,
      y0: lay.cy - lay.hh,
      x1: lay.cx + lay.hw,
      y1: lay.cy + lay.hh,
    }),
  }));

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
    paintPage1,
    paintPage2,
    paintAll,
    stampHitRegions,
    diaryHitRegions,
    curlHitRegions,
    dispose() {
      pages.forEach((p) => p.tex.dispose());
    },
  };
}

function getSpreadThicknesses(spreadNum, totalStack = TOTAL_STACK) {
  if (spreadNum <= 1) return { left: (totalStack * 2) / 14, right: (totalStack * 12) / 14 };
  if (spreadNum === 2) return { left: (totalStack * 7) / 14, right: (totalStack * 7) / 14 };
  return { left: (totalStack * 12) / 14, right: (totalStack * 2) / 14 };
}

export function createBook3D(THREE, opts = {}) {
  const maxAniso = Math.min(8, opts.renderer?.capabilities?.getMaxAnisotropy?.() || 8);

  const ownedTextures = [];
  const frontCoverTex = createNavyLinenTexture(THREE, maxAniso);
  const linenPlainTex = createLinenPlainTexture(THREE);
  const pageEdgeTex = createPageEdgeTexture(THREE);
  const endpaperTex = createEndpaperTexture(THREE);
  ownedTextures.push(frontCoverTex, linenPlainTex, pageEdgeTex, endpaperTex);

  const pageSet = createPageCanvasSet(THREE, maxAniso);

  // Live state for interactive 3D UV Passport/Diary stamps
  let disposed = false;
  let openProgress = 0;
  let currentSpread = 1;
  let turning = false;
  let turnProgress = 0;
  let turnDirectionForward = true;
  let turnFromSpread = 1;
  let turnToSpread = 1;
  let leftThickness = (TOTAL_STACK * 2) / 14;
  let rightThickness = (TOTAL_STACK * 12) / 14;

  let stampVersion = 0;
  let selectedStampId = null;
  const verifiedStamps = new Set(
    Array.isArray(opts.initialVerifiedStamps) ? opts.initialVerifiedStamps : []
  );

  // Portrait & font loading
  const portraitImg = new Image();
  portraitImg.decoding = 'async';

  function repaintStaticAndOpenPages() {
    pageSet.paintAll(portraitImg, selectedStampId, verifiedStamps);
  }

  repaintStaticAndOpenPages();

  portraitImg.onload = () => {
    if (disposed) return;
    pageSet.paintPage1(portraitImg, selectedStampId, verifiedStamps);
    opts.onTextureUpdated?.();
  };
  portraitImg.src = PROFILE.portrait;

  if (typeof document !== 'undefined' && document.fonts?.ready) {
    document.fonts.ready
      .then(() => {
        if (disposed) return;
        repaintStaticAndOpenPages();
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
    opacity: opts.contactShadowTex ? 0.74 : 0.40,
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

  // Consistent paper material factory shared identically across static pages AND 40-segment curling leaf
  function makePageFaceMaterial(initialTex, side = THREE.FrontSide) {
    return new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: initialTex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: initialTex,
      emissiveIntensity: 0.28,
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

  // ---- Back Cover Board ----
  const backCoverGroup = new THREE.Group();
  bookFlat.add(backCoverGroup);

  const backBoardGeo = new THREE.BoxGeometry(COVER_W, COVER_H, COVER_T);
  const backCoverMesh = new THREE.Mesh(backBoardGeo, linenMat);
  backCoverMesh.position.set(COVER_W / 2, 0, COVER_T / 2);
  backCoverMesh.name = 'book-back-cover';
  backCoverMesh.userData = { propId: 'notebook', part: 'back-cover' };
  backCoverGroup.add(backCoverMesh);

  const backEndpaper = new THREE.Mesh(new THREE.PlaneGeometry(COVER_W - 0.06, COVER_H - 0.06), endpaperMat);
  backEndpaper.position.set(COVER_W / 2, 0, COVER_T + 0.001);
  backCoverGroup.add(backEndpaper);

  function addBrassCorners(parent, zCenter, xOuter) {
    const cornerArmA = new THREE.BoxGeometry(0.25, 0.066, COVER_T + 0.012);
    const cornerArmB = new THREE.BoxGeometry(0.066, 0.25, COVER_T + 0.012);
    const rivetGeo = new THREE.CylinderGeometry(0.017, 0.017, COVER_T + 0.020, 10);
    rivetGeo.rotateX(Math.PI / 2);
    for (const sy of [-1, 1]) {
      const a = new THREE.Mesh(cornerArmA, brassMat);
      a.position.set(xOuter - 0.118, sy * (COVER_H / 2 - 0.028), zCenter);
      const b = new THREE.Mesh(cornerArmB, brassMat);
      b.position.set(xOuter - 0.028, sy * (COVER_H / 2 - 0.118), zCenter);
      const r = new THREE.Mesh(rivetGeo, brassMat);
      r.position.set(xOuter - 0.056, sy * (COVER_H / 2 - 0.056), zCenter);
      parent.add(a, b, r);
    }
  }
  addBrassCorners(backCoverGroup, COVER_T / 2, COVER_W);

  // ---- Curved Spine Barrel + 4 Raised Gold Ribs ----
  const spineGroup = new THREE.Group();
  bookFlat.add(spineGroup);

  const spineBarrelGeo = new THREE.CylinderGeometry(0.16, 0.16, COVER_H, 18, 1, false, Math.PI, Math.PI);
  const spineBarrel = new THREE.Mesh(spineBarrelGeo, linenMat);
  spineBarrel.position.set(0, 0, COVER_T + TOTAL_STACK / 2);
  spineBarrel.scale.set(0.76, 1, 1.0);
  spineBarrel.name = 'book-spine';
  spineBarrel.userData = { propId: 'notebook', part: 'spine' };
  spineGroup.add(spineBarrel);

  const ribGeo = new THREE.CylinderGeometry(0.172, 0.172, 0.058, 18, 1, false, Math.PI, Math.PI);
  const spineRibs = [];
  [-0.92, -0.31, 0.31, 0.92].forEach((ry) => {
    const rib = new THREE.Mesh(ribGeo, brassMat);
    rib.position.set(0, ry, COVER_T + TOTAL_STACK / 2);
    rib.scale.set(0.79, 1, 1.0);
    spineGroup.add(rib);
    spineRibs.push(rib);
  });

  // ---- Front Cover Board (hinged strictly at spine x = 0; swings 0 deg -> -180 deg) ----
  const frontCoverPivot = new THREE.Group();
  frontCoverPivot.position.set(0, 0, COVER_T + TOTAL_STACK);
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

  const insideFrontMat = makePageFaceMaterial(pageSet.textures[0], THREE.FrontSide);
  const insideFrontFace = new THREE.Mesh(new THREE.PlaneGeometry(PAGE_W, PAGE_H), insideFrontMat);
  insideFrontFace.rotation.y = Math.PI;
  insideFrontFace.position.set(PAGE_W / 2 + 0.018, 0, -0.0014);
  insideFrontFace.name = 'book-inside-front-page';
  insideFrontFace.userData = { propId: 'notebook', part: 'page-left' };
  frontCoverPivot.add(insideFrontFace);

  addBrassCorners(frontCoverPivot, COVER_T / 2, COVER_W);

  // ---- Mass-Conserving Right & Left 3D Page Blocks ----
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

  const leftTopMat = makePageFaceMaterial(pageSet.textures[0], THREE.FrontSide);
  const leftBlockMesh = new THREE.Mesh(new THREE.BoxGeometry(PAGE_W, PAGE_H, 1), [
    pageEdgeMat,
    pageEdgeMat,
    pageEdgeMat,
    pageEdgeMat,
    leftTopMat,
    pageEdgeMat,
  ]);
  leftBlockMesh.name = 'book-left-pages';
  leftBlockMesh.userData = { propId: 'notebook', part: 'page-left' };
  leftBlockMesh.visible = false;
  bookFlat.add(leftBlockMesh);

  // ---- 40-Segment Arc-Length-Preserving Turning Leaf (Exact Same Material & Textures!) ----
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

  // ---- 3 Permanent Physical 3D Colored Cardstock Bookmark Tabs ----
  const TAB_SPECS = [
    { spread: 1, label: NOTEBOOK_BOOKMARKS[0]?.label || 'Passport & Diary', hex: '#9e2c26', slotX: TAB_SLOTS_X[0] },
    { spread: 2, label: NOTEBOOK_BOOKMARKS[1]?.label || 'UI & Front-End', hex: '#1f4b8f', slotX: TAB_SLOTS_X[1] },
    { spread: 3, label: NOTEBOOK_BOOKMARKS[2]?.label || 'QA & Systems', hex: '#235f43', slotX: TAB_SLOTS_X[2] },
  ];

  const tabCardGeo = createBookmarkTabGeometry(THREE, TAB_WIDTH, TAB_HEIGHT, TAB_DEPTH);
  const tabFaceGeo = new THREE.PlaneGeometry(TAB_WIDTH - 0.02, TAB_HEIGHT - 0.02);
  const bookmarkTabs = [];
  const bookmarkTabMeshes = [];

  TAB_SPECS.forEach((spec, idx) => {
    const tabGroup = new THREE.Group();
    tabGroup.name = `book-bookmark-tab-${spec.spread}`;

    const texBundle = createBookmarkTabBundle(THREE, spec.label, spec.hex, maxAniso);
    ownedTextures.push(texBundle.tex);

    const edgeMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(spec.hex).multiplyScalar(0.88),
      roughness: 0.86,
      metalness: 0.02,
    });
    const faceMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: texBundle.tex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: texBundle.tex,
      emissiveIntensity: 0.25,
      roughness: 0.84,
      metalness: 0.02,
    });

    const bodyMesh = new THREE.Mesh(tabCardGeo, edgeMat);
    bodyMesh.name = `bookmark-tab-body-${spec.spread}`;
    bodyMesh.userData = { propId: 'notebook', part: 'bookmark-tab', spread: spec.spread };

    const frontLabel = new THREE.Mesh(tabFaceGeo, faceMat);
    frontLabel.position.set(0, 0, TAB_DEPTH * 0.5 + 0.0012);
    frontLabel.name = `bookmark-tab-front-${spec.spread}`;
    frontLabel.userData = { propId: 'notebook', part: 'bookmark-tab', spread: spec.spread };

    const backLabel = new THREE.Mesh(tabFaceGeo, faceMat);
    backLabel.rotation.y = Math.PI;
    backLabel.position.set(0, 0, -TAB_DEPTH * 0.5 - 0.0012);
    backLabel.name = `bookmark-tab-back-${spec.spread}`;
    backLabel.userData = { propId: 'notebook', part: 'bookmark-tab', spread: spec.spread };

    tabGroup.add(bodyMesh, frontLabel, backLabel);

    // Corner hit-target markers (exposed protruding region y in [-0.04 .. +TAB_HEIGHT/2])
    const tTL = new THREE.Object3D();
    const tTR = new THREE.Object3D();
    const tBR = new THREE.Object3D();
    const tBL = new THREE.Object3D();
    tTL.position.set(-TAB_WIDTH * 0.5, TAB_HEIGHT * 0.5, 0.01);
    tTR.position.set(TAB_WIDTH * 0.5, TAB_HEIGHT * 0.5, 0.01);
    tBR.position.set(TAB_WIDTH * 0.5, -0.02, 0.01);
    tBL.position.set(-TAB_WIDTH * 0.5, -0.02, 0.01);
    tabGroup.add(tTL, tTR, tBR, tBL);

    if (idx === 0) {
      // Tab 1 lives permanently inside frontCoverPivot so it swings smoothly 0 -> -180 deg with Page 1!
      tabGroup.position.set(spec.slotX + 0.018, TAB_Y_CENTER, -0.012);
      frontCoverPivot.add(tabGroup);
    } else {
      bookFlat.add(tabGroup);
    }

    bookmarkTabs.push({
      spread: spec.spread,
      label: spec.label,
      hex: spec.hex,
      slotX: spec.slotX,
      group: tabGroup,
      bodyMesh,
      frontLabel,
      backLabel,
      texBundle,
      corners: [tTL, tTR, tBR, tBL],
    });
    bookmarkTabMeshes.push(bodyMesh, frontLabel, backLabel);
  });

  // ---- 4 Inset Spread Corners ----
  const spreadTL = new THREE.Object3D();
  const spreadTR = new THREE.Object3D();
  const spreadBR = new THREE.Object3D();
  const spreadBL = new THREE.Object3D();
  bookFlat.add(spreadTL, spreadTR, spreadBR, spreadBL);

  function updateBookmarkTabPlacement() {
    const topSurfaceZ = COVER_T + Math.max(leftThickness, rightThickness) + 0.004;

    bookmarkTabs.forEach((tab, idx) => {
      const isActive = currentSpread === tab.spread && openProgress > 0.85;
      tab.texBundle.paint(isActive);
      const liftY = isActive ? 0.022 : 0.0;

      if (idx === 0) {
        tab.group.position.set(tab.slotX + 0.018, TAB_Y_CENTER + liftY, -0.012);
        tab.group.rotation.set(0, 0, 0);
        return;
      }

      // Tabs 2 & 3 rest on right stack when spread < tab.spread, or left stack when spread >= tab.spread,
      // and ride the exact 40-segment curling leaf when turning across their spread!
      let ridingLeaf = false;
      if (turning) {
        const minS = Math.min(turnFromSpread, turnToSpread);
        const maxS = Math.max(turnFromSpread, turnToSpread);
        if (tab.spread > minS && tab.spread <= maxS) {
          ridingLeaf = true;
        }
      }

      if (ridingLeaf) {
        const uFrac = tab.slotX / PAGE_W;
        const leafParam = turnDirectionForward ? turnProgress : 1 - turnProgress;
        const pose = sampleTurnLeafPose(PAGE_W, leafParam, uFrac, 40);
        tab.group.position.set(
          0.012 + pose.x,
          TAB_Y_CENTER + liftY,
          topSurfaceZ + 0.003 + pose.z + 0.003
        );
        tab.group.rotation.set(0, -pose.angle, 0);
      } else {
        const onLeft = currentSpread >= tab.spread && openProgress > 0.5;
        if (onLeft) {
          const stackZ = COVER_T + leftThickness * (idx === 1 ? 0.72 : 0.42);
          tab.group.position.set(-(tab.slotX + 0.018), TAB_Y_CENTER + liftY, stackZ);
          tab.group.rotation.set(0, Math.PI, 0);
        } else {
          const stackZ = COVER_T + rightThickness * (idx === 1 ? 0.72 : 0.42);
          tab.group.position.set(tab.slotX + 0.018, TAB_Y_CENTER + liftY, stackZ);
          tab.group.rotation.set(0, 0, 0);
        }
      }
    });
  }

  function applyBlockLayout() {
    const lt = Math.max(0.018, leftThickness);
    const rt = Math.max(0.018, rightThickness);

    rightBlockMesh.scale.set(1, 1, rt);
    rightBlockMesh.position.set(PAGE_W / 2 + 0.018, 0, COVER_T + rt / 2);

    const leftReveal = smoothstep(0.94, 0.995, openProgress);
    const showLeftBlock = leftReveal > 0.01;
    leftBlockMesh.visible = showLeftBlock;
    if (showLeftBlock) {
      const effLt = Math.max(0.008, lt * leftReveal);
      leftBlockMesh.scale.set(1, 1, effLt);
      leftBlockMesh.position.set(-(PAGE_W / 2 + 0.018), 0, COVER_T + effLt / 2);
    }

    const topSurfaceZ = COVER_T + Math.max(lt, rt) + 0.004;
    leafGroup.position.set(0.012, 0, topSurfaceZ + 0.003);

    const insetX = PAGE_W - 0.03;
    const insetY = PAGE_H / 2 - 0.03;
    spreadTL.position.set(-insetX, insetY, topSurfaceZ);
    spreadTR.position.set(insetX, insetY, topSurfaceZ);
    spreadBR.position.set(insetX, -insetY, topSurfaceZ);
    spreadBL.position.set(-insetX, -insetY, topSurfaceZ);

    updateBookmarkTabPlacement();
  }

  function applyOpenPose() {
    const p = clamp01(openProgress);
    frontCoverPivot.rotation.y = -p * Math.PI;

    const closedZ = COVER_T + TOTAL_STACK;
    const openZ = COVER_T;
    frontCoverPivot.position.set(0, 0, lerp(closedZ, openZ, p));

    const spineZ = lerp(COVER_T + TOTAL_STACK * 0.52, COVER_T * 0.52, p);
    const spineScaleZ = lerp(1.0, 0.36, p);
    spineBarrel.position.z = spineZ;
    spineBarrel.scale.set(0.76, 1, spineScaleZ);
    spineRibs.forEach((r) => {
      r.position.z = spineZ;
      r.scale.set(0.79, 1, spineScaleZ);
    });

    shadowMesh.position.x = lerp(COVER_W * 0.52, 0.0, p);
    shadowMesh.scale.set(lerp(COVER_W * 1.24, COVER_W * 2.26, p), lerp(COVER_H * 1.18, COVER_H * 1.20, p), 1);

    applyBlockLayout();
  }

  function applyRestingSpreadTextures(spreadNum) {
    const s = Math.max(1, Math.min(3, spreadNum));
    const leftIdx = (s - 1) * 2;
    const rightIdx = leftIdx + 1;
    assignPageMaterialTexture(leftTopMat, pageSet.textures[leftIdx]);
    assignPageMaterialTexture(rightTopMat, pageSet.textures[rightIdx]);
    const thick = getSpreadThicknesses(s, TOTAL_STACK);
    leftThickness = thick.left;
    rightThickness = thick.right;
    applyBlockLayout();
  }

  function stampPassport(stampId) {
    const st = PASSPORT_STAMPS.find((item) => item.id === stampId);
    if (!st) return false;
    selectedStampId = st.id;
    verifiedStamps.add(st.id);
    stampVersion += 1;

    pageSet.paintPage1(portraitImg, selectedStampId, verifiedStamps);
    pageSet.paintPage2(verifiedStamps, selectedStampId);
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

  function pageUvToWorldCorners(side, uMin, uMax, vMin, vMax) {
    bookFlat.updateMatrixWorld(true);
    const zLocal = COVER_T + Math.max(leftThickness, rightThickness) + 0.006;
    const baseLeftX = side === 'left' ? -(PAGE_W + 0.018) : 0.018;
    const x0 = baseLeftX + uMin * PAGE_W;
    const x1 = baseLeftX + uMax * PAGE_W;
    const y0 = (vMin - 0.5) * PAGE_H;
    const y1 = (vMax - 0.5) * PAGE_H;

    return [
      bookFlat.localToWorld(new THREE.Vector3(x0, y1, zLocal)),
      bookFlat.localToWorld(new THREE.Vector3(x1, y1, zLocal)),
      bookFlat.localToWorld(new THREE.Vector3(x1, y0, zLocal)),
      bookFlat.localToWorld(new THREE.Vector3(x0, y0, zLocal)),
    ];
  }

  function getInteractiveHitRects() {
    if (openProgress < 0.85 || turning) return [];
    bookRoot.updateMatrixWorld(true);
    const out = [];

    // 3 physical 3D bookmark tabs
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
        const reg = pageSet.stampHitRegions[idx];
        if (reg) {
          out.push({
            id: `stamp-${st.id}`,
            kind: 'button',
            label: `${st.short} seal — verify ${st.title} in Diary`,
            corners: pageUvToWorldCorners('left', reg.uMin, reg.uMax, reg.vMin, reg.vMax),
          });
        }
        const dReg = pageSet.diaryHitRegions[idx];
        if (dReg) {
          out.push({
            id: `diary-${st.id}`,
            kind: 'button',
            label: `Verify milestone: ${st.title}`,
            corners: pageUvToWorldCorners('right', dReg.uMin, dReg.uMax, dReg.vMin, dReg.vMax),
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
        corners: pageUvToWorldCorners(c.side, c.uMin, c.uMax, c.vMin, c.vMax),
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

    if (part === 'page-left') {
      if (currentSpread === 1) {
        const stHit = matchUvRegion(hit.uv, pageSet.stampHitRegions);
        if (stHit) return { type: 'stamp', id: stHit.id };
      }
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
        selectedStampId,
        verifiedStamps: Array.from(verifiedStamps),
      });
      return { handled: true, ...res, stampVersion };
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
    leafGroup,
    leafGeo,
    bookmarkTabMeshes,
    spreadCorners: [spreadTL, spreadTR, spreadBR, spreadBL],
    clickTargets: [
      ...bookmarkTabMeshes,
      frontCoverMesh,
      backCoverMesh,
      spineBarrel,
      rightBlockMesh,
      leftBlockMesh,
      insideFrontFace,
    ],
    dims: {
      pageW: PAGE_W,
      pageH: PAGE_H,
      coverW: COVER_W,
      coverH: COVER_H,
      coverT: COVER_T,
      totalStack: TOTAL_STACK,
    },
    setOpenProgress(p) {
      openProgress = clamp01(p);
      applyOpenPose();
    },
    setSpread(spreadNum) {
      currentSpread = Math.max(1, Math.min(3, Math.round(spreadNum)));
      turning = false;
      turnProgress = 0;
      turnFromSpread = currentSpread;
      turnToSpread = currentSpread;
      leafGroup.visible = false;
      applyRestingSpreadTextures(currentSpread);
    },
    setTurnState(fromSpread, toSpread, progress) {
      const from = Math.max(1, Math.min(3, Math.round(fromSpread)));
      const to = Math.max(1, Math.min(3, Math.round(toSpread)));
      const p = clamp01(progress);
      if (from === to) {
        this.setSpread(to);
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

      const tFrom = getSpreadThicknesses(from, TOTAL_STACK);
      const tTo = getSpreadThicknesses(to, TOTAL_STACK);
      leftThickness = lerp(tFrom.left, tTo.left, p);
      rightThickness = lerp(tFrom.right, tTo.right, p);
      applyBlockLayout();
    },
    clearTurnState() {
      turning = false;
      turnProgress = 0;
      leafGroup.visible = false;
      applyRestingSpreadTextures(currentSpread);
    },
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
        pageSet.paintPage1(portraitImg, selectedStampId, verifiedStamps);
        pageSet.paintPage2(verifiedStamps, selectedStampId);
        opts.onTextureUpdated?.();
      }
    },
    getState() {
      return {
        openProgress: +openProgress.toFixed(4),
        coverAngleDeg: +(-openProgress * 180).toFixed(2),
        currentSpread,
        turning,
        turnProgress: +turnProgress.toFixed(4),
        leftThickness: +leftThickness.toFixed(4),
        rightThickness: +rightThickness.toFixed(4),
        coverW: COVER_W,
        coverH: COVER_H,
        pageW: PAGE_W,
        pageH: PAGE_H,
        stampVersion,
        verifiedCount: verifiedStamps.size,
        verifiedStamps: Array.from(verifiedStamps),
        selectedStampId,
        bookmarkTabCount: bookmarkTabs.length,
        bookmarkTabs: bookmarkTabs.map((t) => ({
          spread: t.spread,
          label: t.label,
          hex: t.hex,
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
