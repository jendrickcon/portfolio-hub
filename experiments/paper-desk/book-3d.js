// Station 03 — Real Three.js 3D Hardcover Field Notebook ("ENUHRI PRESS · FIELD NOTEBOOK")
// Exports: turnLeaf(geometry, progress), createBook3D(THREE, opts)
// Adapted 40-segment arc-length-preserving turnLeaf from build-readable-3d-books/scripts/turn-leaf.mjs.
// Non-mirrored independent front (2n) / back (2n+1) canvas UVs, mass-conserving page blocks (2/14 -> 7/14 -> 12/14),
// hinged navy linen front cover (0 deg -> -180 deg), curved spine barrel with 4 raised gold ribs & brass corners.

import { PROFILE, PASSPORT_STAMPS, NOTEBOOK_PAGES } from './desk-data.js';

// Start with a stock THREE.PlaneGeometry(width, height, 40, ny).
// The gutter is at local x = 0. Positive z faces the reader (world +Y when bookFlat is rotated -PI/2 around X).
export function turnLeaf(geometry, progress) {
  const { width, height, widthSegments: nx, heightSegments: ny } = geometry.parameters;
  const pos = geometry.attributes.position;
  const t = Math.min(1, Math.max(0, progress));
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

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function createNavyLinenTexture(THREE) {
  const w = 512;
  const h = 680;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  // Deep navy bookcloth base
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#1D2C42');
  g.addColorStop(0.55, '#172336');
  g.addColorStop(1, '#121C2C');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Fine woven linen crosshatch
  ctx.fillStyle = 'rgba(255, 245, 224, 0.036)';
  for (let y = 0; y < h; y += 4) ctx.fillRect(0, y, w, 1);
  ctx.fillStyle = 'rgba(8, 12, 20, 0.09)';
  for (let x = 0; x < w; x += 4) ctx.fillRect(x, 0, 1, h);

  // Spine hinge deboss crease near left edge
  const crease = ctx.createLinearGradient(28, 0, 50, 0);
  crease.addColorStop(0, 'rgba(6, 10, 16, 0.48)');
  crease.addColorStop(0.5, 'rgba(255, 236, 198, 0.08)');
  crease.addColorStop(1, 'rgba(6, 10, 16, 0.0)');
  ctx.fillStyle = crease;
  ctx.fillRect(28, 0, 22, h);

  // Debossed gold double-rule frame
  ctx.strokeStyle = '#CFA962';
  ctx.lineWidth = 3;
  ctx.strokeRect(58, 44, w - 98, h - 88);
  ctx.strokeStyle = 'rgba(207, 169, 98, 0.55)';
  ctx.lineWidth = 1.25;
  ctx.strokeRect(68, 54, w - 118, h - 108);

  // Corner fleurons
  ctx.fillStyle = '#CFA962';
  const cx = (58 + (w - 40)) / 2;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.font = '600 18px "IBM Plex Mono", Consolas, monospace';
  ctx.fillStyle = '#D8B776';
  ctx.fillText('ENUHRI PRESS', cx, 126);

  // Thin ornamental gold rule
  ctx.fillStyle = 'rgba(216, 183, 118, 0.65)';
  ctx.fillRect(cx - 88, 152, 176, 2);

  // Main title
  ctx.fillStyle = '#E8CB8B';
  ctx.font = '700 48px "Newsreader", Georgia, serif';
  ctx.fillText('FIELD', cx, 246);
  ctx.fillText('NOTEBOOK', cx, 304);

  // Central gold emblem diamond
  ctx.save();
  ctx.translate(cx, 384);
  ctx.rotate(Math.PI / 4);
  ctx.strokeStyle = '#CFA962';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(-22, -22, 44, 44);
  ctx.strokeStyle = 'rgba(207, 169, 98, 0.6)';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(-13, -13, 26, 26);
  ctx.restore();

  ctx.fillStyle = '#D9BE85';
  ctx.font = '500 21px "Newsreader", Georgia, serif';
  ctx.fillText('Passport · Diary · Toolkit', cx, 466);

  ctx.fillStyle = 'rgba(216, 183, 118, 0.55)';
  ctx.fillRect(cx - 64, 520, 128, 1.5);

  ctx.fillStyle = '#C9A86A';
  ctx.font = '600 16px "IBM Plex Mono", Consolas, monospace';
  ctx.fillText('ISSUE 04 · MANILA', cx, 560);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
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
  tex.repeat.set(4, 5);
  return tex;
}

function createPageEdgeTexture(THREE) {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#E9DFCC';
  ctx.fillRect(0, 0, 64, 256);
  for (let y = 0; y < 256; y += 4) {
    ctx.fillStyle = y % 8 === 0 ? 'rgba(92, 74, 48, 0.22)' : 'rgba(255, 252, 244, 0.35)';
    ctx.fillRect(0, y, 64, 1.5);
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

function paintPaperBase(ctx, w, h, { isLeft = true, aged = false, grid = false } = {}) {
  const g = ctx.createLinearGradient(0, 0, w, 0);
  if (aged) {
    g.addColorStop(0, '#EBE0C8');
    g.addColorStop(0.5, '#F3EBD8');
    g.addColorStop(1, '#E6D9BE');
  } else {
    g.addColorStop(0, isLeft ? '#F6F0E2' : '#ECE4D2');
    g.addColorStop(0.12, '#F7F1E4');
    g.addColorStop(0.88, '#F6F0E2');
    g.addColorStop(1, isLeft ? '#E9E0CC' : '#F2EBDC');
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Subtle gutter shading on spine edge (right side for left page, left side for right page)
  const sg = isLeft
    ? ctx.createLinearGradient(w - 42, 0, w, 0)
    : ctx.createLinearGradient(0, 0, 42, 0);
  if (isLeft) {
    sg.addColorStop(0, 'rgba(34, 24, 16, 0.0)');
    sg.addColorStop(1, 'rgba(34, 24, 16, 0.14)');
    ctx.fillStyle = sg;
    ctx.fillRect(w - 42, 0, 42, h);
  } else {
    sg.addColorStop(0, 'rgba(34, 24, 16, 0.14)');
    sg.addColorStop(1, 'rgba(34, 24, 16, 0.0)');
    ctx.fillStyle = sg;
    ctx.fillRect(0, 0, 42, h);
  }

  if (grid) {
    ctx.strokeStyle = 'rgba(42, 76, 118, 0.11)';
    ctx.lineWidth = 1;
    const step = 20;
    for (let x = 20; x < w - 16; x += step) {
      ctx.beginPath();
      ctx.moveTo(x + 0.5, 20);
      ctx.lineTo(x + 0.5, h - 20);
      ctx.stroke();
    }
    for (let y = 20; y < h - 16; y += step) {
      ctx.beginPath();
      ctx.moveTo(20, y + 0.5);
      ctx.lineTo(w - 20, y + 0.5);
      ctx.stroke();
    }
  }
}

function drawWrappedLines(ctx, text, x, y, maxW, lineH, maxLines = 3) {
  const words = String(text || '').split(/\s+/);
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

function createPageCanvasSet(THREE) {
  const W = 512;
  const H = 676;

  function makeTex() {
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const ctx = c.getContext('2d');
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return { c, ctx, tex };
  }

  const pages = [makeTex(), makeTex(), makeTex(), makeTex(), makeTex(), makeTex()];

  function paintPage1(portraitImg = null) {
    const { ctx, tex } = pages[0];
    paintPaperBase(ctx, W, H, { isLeft: true, aged: true });

    // Subtle guilloché double border
    ctx.strokeStyle = 'rgba(26, 52, 92, 0.30)';
    ctx.lineWidth = 2;
    ctx.strokeRect(24, 24, W - 52, H - 48);
    ctx.strokeStyle = 'rgba(26, 52, 92, 0.16)';
    ctx.lineWidth = 1;
    ctx.strokeRect(30, 30, W - 64, H - 60);

    // Header
    ctx.fillStyle = '#1B345C';
    ctx.font = '700 13px "IBM Plex Mono", Consolas, monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('REPUBLIC OF THE WEB · MANILA', 44, 44);
    ctx.fillStyle = '#181A1F';
    ctx.font = '700 26px "Newsreader", Georgia, serif';
    ctx.fillText('Developer Passport', 44, 64);

    ctx.fillStyle = 'rgba(24, 26, 31, 0.25)';
    ctx.fillRect(44, 100, W - 92, 1.5);

    // Portrait box
    const px = 44;
    const py = 114;
    const pw = 114;
    const ph = 142;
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
      ctx.arc(px + pw / 2, py + 52, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(px + pw / 2, py + 130, 40, Math.PI, 0);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(24, 26, 31, 0.34)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(px, py, pw, ph);

    // Fields
    const fx = 172;
    const fields = [
      ['SURNAME / GIVEN', PROFILE.name],
      ['HANDLE', PROFILE.alias],
      ['AFFILIATION', PROFILE.school],
      ['LOCATION', PROFILE.location],
    ];
    let fy = 114;
    fields.forEach(([k, v]) => {
      ctx.fillStyle = '#5B6270';
      ctx.font = '600 10px "IBM Plex Mono", Consolas, monospace';
      ctx.fillText(k, fx, fy);
      ctx.fillStyle = '#181A1F';
      ctx.font = '600 13px "IBM Plex Sans", system-ui, sans-serif';
      drawWrappedLines(ctx, v, fx, fy + 13, W - fx - 44, 16, 2);
      fy += 36;
    });

    // Stamp field header
    ctx.fillStyle = 'rgba(24, 26, 31, 0.20)';
    ctx.fillRect(44, 274, W - 92, 1);
    ctx.fillStyle = '#5B6270';
    ctx.font = '600 11px "IBM Plex Mono", Consolas, monospace';
    ctx.fillText('VERIFICATION STAMPS', 44, 286);

    // 5 Weathered Name-Only Rubber Stamps
    const inkMap = {
      cobalt: '#1D4687',
      verified: '#1B6B4A',
      crimson: '#A82D28',
    };
    const stampPos = [
      [118, 366],
      [268, 360],
      [392, 412],
      [148, 492],
      [320, 514],
    ];
    PASSPORT_STAMPS.forEach((st, idx) => {
      const [sx, sy] = stampPos[idx] || [140 + idx * 50, 420];
      const color = inkMap[st.ink] || '#1D4687';
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(((st.tilt || 0) * Math.PI) / 180);
      ctx.globalAlpha = st.opacity || 0.82;
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = 2.5;
      if (st.shape === 'circle') {
        ctx.beginPath();
        ctx.arc(0, 0, 46, 0, Math.PI * 2);
        ctx.stroke();
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(0, 0, 40, 0, Math.PI * 2);
        ctx.stroke();
      } else if (st.shape === 'oval') {
        ctx.beginPath();
        ctx.ellipse(0, 0, 56, 34, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.strokeRect(-54, -26, 108, 52);
        ctx.lineWidth = 1;
        ctx.strokeRect(-49, -21, 98, 42);
      }
      ctx.font = '700 13px "IBM Plex Mono", Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(st.short, 0, 0);
      ctx.restore();
    });

    // Outer bottom-left folio 01
    ctx.fillStyle = '#5B6270';
    ctx.font = '600 12px "IBM Plex Mono", Consolas, monospace';
    ctx.textAlign = 'left';
    ctx.fillText('01', 42, H - 36);
    tex.needsUpdate = true;
  }

  function paintPage2(verifiedSet = new Set()) {
    const { ctx, tex } = pages[1];
    paintPaperBase(ctx, W, H, { isLeft: false, grid: true });

    ctx.fillStyle = '#1B345C';
    ctx.font = '600 11px "IBM Plex Mono", Consolas, monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('FIELD LOG · GRAPH SHEET', 44, 38);

    ctx.fillStyle = '#181A1F';
    ctx.font = '700 28px "Newsreader", Georgia, serif';
    ctx.fillText('Journey Diary', 44, 56);

    ctx.fillStyle = '#181A1F';
    ctx.fillRect(44, 96, W - 84, 2);

    let y = 114;
    PASSPORT_STAMPS.forEach((st) => {
      const verified = verifiedSet.has(st.id);
      ctx.fillStyle = '#181A1F';
      ctx.font = '700 14px "IBM Plex Sans", system-ui, sans-serif';
      ctx.fillText(st.title, 44, y);

      ctx.fillStyle = '#4B525E';
      ctx.font = '400 12px "IBM Plex Sans", system-ui, sans-serif';
      drawWrappedLines(ctx, st.detail, 44, y + 20, W - 180, 16, 2);

      // Right-hand stamp seal slot
      const rx = W - 134;
      if (verified) {
        const isPending = st.status === 'pending';
        const col = isPending ? '#B26518' : '#1B6B4A';
        ctx.save();
        ctx.translate(rx + 48, y + 26);
        ctx.rotate(-0.08);
        ctx.strokeStyle = col;
        ctx.lineWidth = 2;
        ctx.strokeRect(-48, -18, 96, 36);
        ctx.fillStyle = col;
        ctx.font = '700 9.5px "IBM Plex Mono", Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(isPending ? 'PENDING' : 'PASSED · SIGNED', 0, -9);
        ctx.font = '600 9px "IBM Plex Mono", Consolas, monospace';
        ctx.fillText(st.verifiedDate || 'ACTIVE', 0, 5);
        ctx.restore();
      } else {
        ctx.strokeStyle = 'rgba(24, 26, 31, 0.22)';
        ctx.setLineDash([4, 3]);
        ctx.strokeRect(rx, y + 8, 92, 34);
        ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(24, 26, 31, 0.42)';
        ctx.font = '600 9.5px "IBM Plex Mono", Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('STAMP SLOT', rx + 46, y + 21);
      }

      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(24, 26, 31, 0.14)';
      ctx.fillRect(44, y + 86, W - 84, 1);
      y += 98;
    });

    // Outer bottom-right folio 02
    ctx.fillStyle = '#5B6270';
    ctx.font = '600 12px "IBM Plex Mono", Consolas, monospace';
    ctx.textAlign = 'right';
    ctx.fillText('02', W - 40, H - 36);
    tex.needsUpdate = true;
  }

  function paintToolkitPage(pageObj, pageIndex, isLeft) {
    const { ctx, tex } = pages[pageIndex];
    paintPaperBase(ctx, W, H, { isLeft, grid: true });

    const padL = isLeft ? 40 : 48;
    const padR = isLeft ? 48 : 40;
    const cw = W - padL - padR;

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#1B345C';
    ctx.font = '600 11px "IBM Plex Mono", Consolas, monospace';
    ctx.fillText(`FIELD TOOLKIT · PAGE ${pageObj.pageNo}`, padL, 38);

    ctx.fillStyle = '#181A1F';
    ctx.font = '700 22px "Newsreader", Georgia, serif';
    drawWrappedLines(ctx, pageObj.heading, padL, 58, cw, 28, 2);

    ctx.fillStyle = '#4B525E';
    ctx.font = '400 12.5px "IBM Plex Sans", system-ui, sans-serif';
    const nextY = drawWrappedLines(ctx, pageObj.summary, padL, 114, cw, 18, 3);

    ctx.fillStyle = '#181A1F';
    ctx.fillRect(padL, nextY + 8, cw, 1.5);

    let y = nextY + 24;
    (pageObj.items || []).forEach((item) => {
      ctx.fillStyle = '#181A1F';
      ctx.font = '700 15px "IBM Plex Sans", system-ui, sans-serif';
      ctx.fillText(item.name, padL, y);

      ctx.fillStyle = '#333A45';
      ctx.font = '400 12.5px "IBM Plex Sans", system-ui, sans-serif';
      const afterNote = drawWrappedLines(ctx, item.note, padL, y + 20, cw, 17, 3);

      ctx.fillStyle = '#1B4B8C';
      ctx.font = '600 10.5px "IBM Plex Mono", Consolas, monospace';
      ctx.fillText(item.refs, padL, afterNote + 3);

      ctx.fillStyle = 'rgba(24, 26, 31, 0.14)';
      ctx.fillRect(padL, afterNote + 24, cw, 1);
      y = afterNote + 36;
    });

    // Outer bottom corner folio
    ctx.fillStyle = '#5B6270';
    ctx.font = '600 12px "IBM Plex Mono", Consolas, monospace';
    ctx.textAlign = isLeft ? 'left' : 'right';
    ctx.fillText(pageObj.pageNo, isLeft ? padL : W - padR, H - 36);
    tex.needsUpdate = true;
  }

  paintPage1(null);
  paintPage2(new Set());
  paintToolkitPage(NOTEBOOK_PAGES.ui, 2, true);
  paintToolkitPage(NOTEBOOK_PAGES.frontend, 3, false);
  paintToolkitPage(NOTEBOOK_PAGES.qa, 4, true);
  paintToolkitPage(NOTEBOOK_PAGES.systems, 5, false);

  return {
    textures: pages.map((p) => p.tex),
    paintPage1,
    paintPage2,
    dispose() {
      pages.forEach((p) => p.tex.dispose());
    },
  };
}

function getSpreadThicknesses(spreadNum) {
  // Exact mass-conserving page blocks across Spreads 1 / 2 / 3 (2/14 -> 7/14 -> 12/14)
  if (spreadNum <= 1) return { left: 0.02, right: 0.12 };
  if (spreadNum === 2) return { left: 0.07, right: 0.07 };
  return { left: 0.12, right: 0.02 };
}

export function createBook3D(THREE, opts = {}) {
  const PAGE_W = 1.18;
  const PAGE_H = 1.56;
  const COVER_W = 1.24;
  const COVER_H = 1.64;
  const COVER_T = 0.036;
  const TOTAL_STACK = 0.14;

  const ownedTextures = [];
  const frontCoverTex = createNavyLinenTexture(THREE);
  const linenPlainTex = createLinenPlainTexture(THREE);
  const pageEdgeTex = createPageEdgeTexture(THREE);
  const endpaperTex = createEndpaperTexture(THREE);
  ownedTextures.push(frontCoverTex, linenPlainTex, pageEdgeTex, endpaperTex);

  const pageSet = createPageCanvasSet(THREE);

  // Load portrait once off-path to enrich Page 1 3D canvas texture
  let disposed = false;
  const portraitImg = new Image();
  portraitImg.decoding = 'async';
  portraitImg.onload = () => {
    if (disposed) return;
    pageSet.paintPage1(portraitImg);
    opts.onTextureUpdated?.();
  };
  portraitImg.src = PROFILE.portrait;

  // Root sits on walnut table at Y = 0.015; rotation.y controls desk angle (-22.5 deg closed -> 0 deg open)
  const bookRoot = new THREE.Group();
  bookRoot.name = 'station-03-book';

  // Baked soft contact shadow underneath book (dynamically shifts width/center as cover swings open)
  const shadowMat = new THREE.MeshBasicMaterial({
    map: opts.contactShadowTex || null,
    color: 0x090604,
    transparent: true,
    opacity: opts.contactShadowTex ? 0.78 : 0.42,
    depthWrite: false,
  });
  const shadowMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), shadowMat);
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.set(0.62, -0.012, 0.02);
  shadowMesh.scale.set(1.52, 1.92, 1);
  shadowMesh.renderOrder = 1;
  bookRoot.add(shadowMesh);

  // Flat-on-table coordinate frame: local +X right, local +Y up-page (-Z world), local +Z UP (+Y world)
  const bookFlat = new THREE.Group();
  bookFlat.rotation.x = -Math.PI / 2;
  bookRoot.add(bookFlat);

  // Shared materials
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

  // ---- Back Cover Board (stationary right board, pivoted at spine x = 0) ----
  const backCoverGroup = new THREE.Group();
  bookFlat.add(backCoverGroup);

  const backBoardGeo = new THREE.BoxGeometry(COVER_W, COVER_H, COVER_T);
  const backCoverMesh = new THREE.Mesh(backBoardGeo, linenMat);
  backCoverMesh.position.set(COVER_W / 2, 0, COVER_T / 2);
  backCoverMesh.name = 'book-back-cover';
  backCoverGroup.add(backCoverMesh);

  const backEndpaper = new THREE.Mesh(new THREE.PlaneGeometry(COVER_W - 0.05, COVER_H - 0.05), endpaperMat);
  backEndpaper.position.set(COVER_W / 2, 0, COVER_T + 0.0008);
  backCoverGroup.add(backEndpaper);

  function addBrassCorners(parent, zCenter, xOuter) {
    const cornerArmA = new THREE.BoxGeometry(0.16, 0.042, COVER_T + 0.008);
    const cornerArmB = new THREE.BoxGeometry(0.042, 0.16, COVER_T + 0.008);
    const rivetGeo = new THREE.CylinderGeometry(0.011, 0.011, COVER_T + 0.014, 10);
    rivetGeo.rotateX(Math.PI / 2);
    for (const sy of [-1, 1]) {
      const a = new THREE.Mesh(cornerArmA, brassMat);
      a.position.set(xOuter - 0.075, sy * (COVER_H / 2 - 0.018), zCenter);
      const b = new THREE.Mesh(cornerArmB, brassMat);
      b.position.set(xOuter - 0.018, sy * (COVER_H / 2 - 0.075), zCenter);
      const r = new THREE.Mesh(rivetGeo, brassMat);
      r.position.set(xOuter - 0.036, sy * (COVER_H / 2 - 0.036), zCenter);
      parent.add(a, b, r);
    }
  }
  addBrassCorners(backCoverGroup, COVER_T / 2, COVER_W);

  // ---- Curved Spine Barrel + 4 Raised Gold Ribs ----
  const spineGroup = new THREE.Group();
  bookFlat.add(spineGroup);

  const spineBarrelGeo = new THREE.CylinderGeometry(0.105, 0.105, COVER_H, 16, 1, false, Math.PI, Math.PI);
  const spineBarrel = new THREE.Mesh(spineBarrelGeo, linenMat);
  spineBarrel.position.set(0, 0, COVER_T + TOTAL_STACK / 2);
  spineBarrel.scale.set(0.75, 1, 1.0);
  spineBarrel.name = 'book-spine';
  spineGroup.add(spineBarrel);

  const ribGeo = new THREE.CylinderGeometry(0.114, 0.114, 0.038, 16, 1, false, Math.PI, Math.PI);
  const spineRibs = [];
  [-0.56, -0.19, 0.19, 0.56].forEach((ry) => {
    const rib = new THREE.Mesh(ribGeo, brassMat);
    rib.position.set(0, ry, COVER_T + TOTAL_STACK / 2);
    rib.scale.set(0.78, 1, 1.0);
    spineGroup.add(rib);
    spineRibs.push(rib);
  });

  // ---- Front Cover Board (strictly hinged at left spine x = 0; swings 0 deg -> -180 deg) ----
  const frontCoverPivot = new THREE.Group();
  frontCoverPivot.position.set(0, 0, COVER_T + TOTAL_STACK);
  bookFlat.add(frontCoverPivot);

  const frontBoardGeo = new THREE.BoxGeometry(COVER_W, COVER_H, COVER_T);
  const frontCoverMesh = new THREE.Mesh(frontBoardGeo, [
    linenMat,
    linenMat,
    linenMat,
    linenMat,
    frontArtMat, // +Z face (top front cover art when closed!)
    linenMat,
  ]);
  frontCoverMesh.position.set(COVER_W / 2, 0, COVER_T / 2);
  frontCoverMesh.name = 'book-front-cover';
  frontCoverPivot.add(frontCoverMesh);

  // Inside front cover face (faces -Z when closed -> faces +Z UP toward reader when swung -180 deg!)
  const insideFrontMat = new THREE.MeshStandardMaterial({
    map: pageSet.textures[0],
    roughness: 0.90,
    metalness: 0.0,
  });
  const insideFrontFace = new THREE.Mesh(new THREE.PlaneGeometry(PAGE_W, PAGE_H), insideFrontMat);
  insideFrontFace.rotation.y = Math.PI; // Faces -Z in pivot space -> +Z upright, non-mirrored when open!
  insideFrontFace.position.set(PAGE_W / 2 + 0.02, 0, -0.0012);
  frontCoverPivot.add(insideFrontFace);

  addBrassCorners(frontCoverPivot, COVER_T / 2, COVER_W);

  // ---- Mass-Conserving Right & Left 3D Page Blocks ----
  const rightTopMat = new THREE.MeshStandardMaterial({
    map: pageSet.textures[1],
    roughness: 0.90,
    metalness: 0.0,
  });
  const rightBlockMesh = new THREE.Mesh(new THREE.BoxGeometry(PAGE_W, PAGE_H, 1), [
    pageEdgeMat,
    pageEdgeMat,
    pageEdgeMat,
    pageEdgeMat,
    rightTopMat,
    pageEdgeMat,
  ]);
  rightBlockMesh.name = 'book-right-pages';
  bookFlat.add(rightBlockMesh);

  const leftTopMat = new THREE.MeshStandardMaterial({
    map: pageSet.textures[0],
    roughness: 0.90,
    metalness: 0.0,
  });
  const leftBlockMesh = new THREE.Mesh(new THREE.BoxGeometry(PAGE_W, PAGE_H, 1), [
    pageEdgeMat,
    pageEdgeMat,
    pageEdgeMat,
    pageEdgeMat,
    leftTopMat,
    pageEdgeMat,
  ]);
  leftBlockMesh.name = 'book-left-pages';
  leftBlockMesh.visible = false; // Strictly hidden while closed (nothing left of spine!)
  bookFlat.add(leftBlockMesh);

  // ---- 40-Segment Arc-Length-Preserving Turning Leaf (Front & Back Non-Mirrored UVs) ----
  const leafGeo = new THREE.PlaneGeometry(PAGE_W, PAGE_H, 40, 2);
  // Second geometry sharing position, normal, and index buffers directly with flipped horizontal UVs (u -> 1 - u)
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

  const leafFrontMat = new THREE.MeshStandardMaterial({
    map: pageSet.textures[1],
    roughness: 0.88,
    metalness: 0.0,
    side: THREE.FrontSide,
  });
  const leafBackMat = new THREE.MeshStandardMaterial({
    map: pageSet.textures[2],
    roughness: 0.88,
    metalness: 0.0,
    side: THREE.BackSide,
  });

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

  // ---- 4 Exact Spread Projection Corners (match 2.36 x 1.56 logical 1020x674 spread) ----
  const spreadTL = new THREE.Object3D();
  const spreadTR = new THREE.Object3D();
  const spreadBR = new THREE.Object3D();
  const spreadBL = new THREE.Object3D();
  bookFlat.add(spreadTL, spreadTR, spreadBR, spreadBL);

  // Internal state
  let openProgress = 0;
  let currentSpread = 1;
  let turning = false;
  let turnProgress = 0;
  let leftThickness = 0.02;
  let rightThickness = 0.12;

  function applyBlockLayout() {
    const lt = Math.max(0.012, leftThickness);
    const rt = Math.max(0.012, rightThickness);

    rightBlockMesh.scale.set(1, 1, rt);
    rightBlockMesh.position.set(PAGE_W / 2 + 0.015, 0, COVER_T + rt / 2);

    leftBlockMesh.scale.set(1, 1, lt);
    leftBlockMesh.position.set(-(PAGE_W / 2 + 0.015), 0, COVER_T + lt / 2);
    // Keep closed book strictly free of anything left of the spine!
    leftBlockMesh.visible = openProgress > 0.78 && (currentSpread > 1 || turning);

    const topSurfaceZ = COVER_T + Math.max(lt, rt) + 0.004;
    leafGroup.position.set(0.01, 0, topSurfaceZ + 0.002);

    spreadTL.position.set(-(PAGE_W + 0.015), PAGE_H / 2, topSurfaceZ);
    spreadTR.position.set(PAGE_W + 0.015, PAGE_H / 2, topSurfaceZ);
    spreadBR.position.set(PAGE_W + 0.015, -PAGE_H / 2, topSurfaceZ);
    spreadBL.position.set(-(PAGE_W + 0.015), -PAGE_H / 2, topSurfaceZ);
  }

  function applyOpenPose() {
    const p = clamp01(openProgress);
    frontCoverPivot.rotation.y = -p * Math.PI;
    // Lower spine hinge smoothly as the book opens flat on the table
    const closedZ = COVER_T + TOTAL_STACK;
    const openZ = COVER_T;
    frontCoverPivot.position.set(0, 0, lerp(closedZ, openZ, p));

    // Spine barrel adapts cleanly between closed upright spine and open flat cradle
    const spineZ = lerp(COVER_T + TOTAL_STACK * 0.52, COVER_T * 0.52, p);
    const spineScaleZ = lerp(1.0, 0.36, p);
    spineBarrel.position.z = spineZ;
    spineBarrel.scale.set(0.75, 1, spineScaleZ);
    spineRibs.forEach((r) => {
      r.position.z = spineZ;
      r.scale.set(0.78, 1, spineScaleZ);
    });

    // Contact shadow widens seamlessly from closed cover footprint to full 2x open spread
    shadowMesh.position.x = lerp(COVER_W * 0.52, 0.0, p);
    shadowMesh.scale.set(lerp(1.52, 2.82, p), lerp(1.92, 1.94, p), 1);

    applyBlockLayout();
  }

  function applyRestingSpreadTextures(spreadNum) {
    const s = Math.max(1, Math.min(3, spreadNum));
    const leftIdx = (s - 1) * 2;
    const rightIdx = leftIdx + 1;
    leftTopMat.map = pageSet.textures[leftIdx];
    leftTopMat.needsUpdate = true;
    rightTopMat.map = pageSet.textures[rightIdx];
    rightTopMat.needsUpdate = true;
    const thick = getSpreadThicknesses(s);
    leftThickness = thick.left;
    rightThickness = thick.right;
    applyBlockLayout();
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
    spreadCorners: [spreadTL, spreadTR, spreadBR, spreadBL],
    clickTargets: [frontCoverMesh, backCoverMesh, spineBarrel, rightBlockMesh, leftBlockMesh],
    dims: { pageW: PAGE_W, pageH: PAGE_H, coverW: COVER_W, coverH: COVER_H, coverT: COVER_T },
    setOpenProgress(p) {
      openProgress = clamp01(p);
      applyOpenPose();
    },
    setSpread(spreadNum) {
      currentSpread = Math.max(1, Math.min(3, Math.round(spreadNum)));
      turning = false;
      turnProgress = 0;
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
      leafGroup.visible = true;

      const forward = to > from;
      const fromLeftIdx = (from - 1) * 2;
      const fromRightIdx = fromLeftIdx + 1;
      const toLeftIdx = (to - 1) * 2;
      const toRightIdx = toLeftIdx + 1;

      if (forward) {
        // Forward turn: old left stays on left, new right waits underneath on right;
        // leaf front carries old right (2n), leaf back carries new left (2n+1).
        leftTopMat.map = pageSet.textures[fromLeftIdx];
        rightTopMat.map = pageSet.textures[toRightIdx];
        leafFrontMat.map = pageSet.textures[fromRightIdx];
        leafBackMat.map = pageSet.textures[toLeftIdx];
        turnLeaf(leafGeo, p);
      } else {
        // Backward turn: new left waits underneath on left, old right stays on right;
        // leaf front carries new right, leaf back carries old left; leaf runs 1 -> 0.
        leftTopMat.map = pageSet.textures[toLeftIdx];
        rightTopMat.map = pageSet.textures[fromRightIdx];
        leafFrontMat.map = pageSet.textures[toRightIdx];
        leafBackMat.map = pageSet.textures[fromLeftIdx];
        turnLeaf(leafGeo, 1 - p);
      }
      leftTopMat.needsUpdate = true;
      rightTopMat.needsUpdate = true;
      leafFrontMat.needsUpdate = true;
      leafBackMat.needsUpdate = true;

      // Transfer 3D page-block thickness smoothly across the turn
      const tFrom = getSpreadThicknesses(from);
      const tTo = getSpreadThicknesses(to);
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
    syncState(snapshot = {}) {
      if (snapshot.verifiedStamps) {
        const set = snapshot.verifiedStamps instanceof Set
          ? snapshot.verifiedStamps
          : new Set(Array.isArray(snapshot.verifiedStamps) ? snapshot.verifiedStamps : []);
        pageSet.paintPage2(set);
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
