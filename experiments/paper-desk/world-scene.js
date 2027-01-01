// Unified Persistent 3D Walnut-Table & Manila Studio World ("Paper Desk 3D World — Pass 3")
// 100% Zero-Pop 3D Canvas Textures (NO visible DOM slabs over WebGL!).
// Closed 5-act rectangular walnut desk loop + cozy late-night Manila dev room (room-3d.js)
// + 3D Print Kiosk (kiosk-scene.js) + 2 seamlessly stitched 1536x1920 3D Broadsheet textures
// w/ live 3D UV coin scratch-off foil + stationary +22.5 deg Book (book-3d.js)
// + Act 4 colliding wads & stackable clipboard papers (act4-3d.js) + Act 5 Envelope & Résumé (act5-3d.js).
// Performance invariant: renderer.shadowMap.enabled = false, dpr <= 1.5, 0 FPS idle sleep when settled.

import * as THREE from '../../explore/vendor/three.module.min.js';
import { createRoom3D } from './room-3d.js';
import { buildKioskRig } from './kiosk-scene.js';
import { createBook3D } from './book-3d.js';
import { createAct4Props3D } from './act4-3d.js';
import { createAct5Props3D } from './act5-3d.js';
import * as deskData from './desk-data.js';

const { FLAGSHIPS, SCRAPBOOK_DRAFTS, EXPERIMENT_CLIPPINGS, PROFILE } = deskData;
const EXPLORE_CRT = deskData.EXPLORE_CRT || {
  href: '/explore/',
  title: 'Explore CRT Workstation',
  cta: 'Explore CRT Workstation ↗',
};

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function clamp01(v) {
  return clamp(v, 0, 1);
}

function smoothstep(edge0, edge1, x) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function easeOutCubic(t) {
  const u = clamp01(t);
  return 1 - Math.pow(1 - u, 3);
}

function easeInOutCubic(t) {
  const u = clamp01(t);
  return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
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

function drawWrappedText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 3) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  let line = '';
  let curY = y;
  let count = 0;
  for (let i = 0; i < words.length; i++) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(test).width > maxWidth && line) {
      if (count === maxLines - 1) {
        ctx.fillText(`${line}…`, x, curY);
        return curY + lineHeight;
      }
      ctx.fillText(line, x, curY);
      line = words[i];
      curY += lineHeight;
      count += 1;
    } else {
      line = test;
    }
  }
  if (line && count < maxLines) {
    ctx.fillText(line, x, curY);
    curY += lineHeight;
  }
  return curY;
}

function makeSeededRand(seedInit) {
  let seed = seedInit % 2147483647;
  if (seed <= 0) seed += 2147483646;
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

// =============================================================================
// Shared Baked Shadow Textures (Zero Dynamic Shadow Maps)
// =============================================================================

function createRoundedRectShadowTexture() {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, size, size);
  [
    { inset: 12, r: 34, alpha: 0.14 },
    { inset: 22, r: 26, alpha: 0.20 },
    { inset: 34, r: 18, alpha: 0.28 },
    { inset: 46, r: 12, alpha: 0.36 },
  ].forEach(({ inset, r, alpha }) => {
    ctx.fillStyle = `rgba(8, 5, 3, ${alpha})`;
    roundRectPath(ctx, inset, inset, size - inset * 2, size - inset * 2, r);
    ctx.fill();
  });
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function createRadialShadowTexture() {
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

function createHubTapeLabelTexture(title, sub, maxAniso) {
  const w = 512;
  const h = 144;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  // Torn masking-tape silhouette
  ctx.clearRect(0, 0, w, h);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(10, 8);
  ctx.lineTo(w - 14, 10);
  ctx.lineTo(w - 6, 44);
  ctx.lineTo(w - 12, 82);
  ctx.lineTo(w - 8, h - 10);
  ctx.lineTo(12, h - 8);
  ctx.lineTo(6, 94);
  ctx.lineTo(14, 48);
  ctx.closePath();
  ctx.clip();

  const g = ctx.createLinearGradient(0, 0, w, 0);
  g.addColorStop(0, '#E7D5AE');
  g.addColorStop(0.5, '#F2E5C4');
  g.addColorStop(1, '#DFCB9F');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(72, 54, 28, 0.32)';
  ctx.lineWidth = 3;
  ctx.strokeRect(12, 12, w - 24, h - 24);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#181A1F';
  ctx.font = '700 32px "IBM Plex Mono", Consolas, monospace';
  ctx.fillText(title, w / 2, 54);

  ctx.fillStyle = '#4B3E28';
  ctx.font = '600 22px "IBM Plex Sans", system-ui, sans-serif';
  ctx.fillText(sub, w / 2, 100);
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(4, maxAniso || 4);
  return tex;
}

// =============================================================================
// 100% 3D Broadsheet: 2 Seamlessly Stitched 1536x1920 CanvasTextures
// + 3 Live 3D UV Halftone Scratch-Off Foil Canvases + UV Pill Buttons
// =============================================================================

const NEWS_W = 1536;
const NEWS_HALF_H = 1920;
const NEWS_TOTAL_H = NEWS_HALF_H * 2; // 3840

function createNewspaperBroadsheetBundle(maxAniso, onScratchChange) {
  const topBase = document.createElement('canvas');
  topBase.width = NEWS_W;
  topBase.height = NEWS_HALF_H;
  const topBaseCtx = topBase.getContext('2d');

  const botBase = document.createElement('canvas');
  botBase.width = NEWS_W;
  botBase.height = NEWS_HALF_H;
  const botBaseCtx = botBase.getContext('2d');

  const topOut = document.createElement('canvas');
  topOut.width = NEWS_W;
  topOut.height = NEWS_HALF_H;
  const topOutCtx = topOut.getContext('2d');

  const botOut = document.createElement('canvas');
  botOut.width = NEWS_W;
  botOut.height = NEWS_HALF_H;
  const botOutCtx = botOut.getContext('2d');

  const makeTex = (canvas) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.anisotropy = Math.min(16, maxAniso || 4);
    return tex;
  };

  const topTex = makeTex(topOut);
  const botTex = makeTex(botOut);

  const deckleTopPts = [
    [0.0, 12], [0.05, 19], [0.10, 10], [0.15, 22], [0.21, 12], [0.27, 17],
    [0.33, 9], [0.39, 20], [0.45, 11], [0.51, 18], [0.57, 9], [0.63, 21],
    [0.69, 12], [0.75, 20], [0.81, 10], [0.87, 18], [0.93, 10], [1.0, 14],
  ];
  const deckleBotPts = [
    [0.0, 14], [0.06, 8], [0.12, 20], [0.18, 12], [0.24, 18], [0.31, 9],
    [0.37, 21], [0.44, 11], [0.50, 18], [0.56, 9], [0.62, 20], [0.68, 11],
    [0.74, 19], [0.80, 9], [0.87, 17], [0.94, 10], [1.0, 15],
  ];

  // Exact layout rects in 1536 x 3840 space (each foil box stays cleanly on ONE half!)
  const SECTION_START_Y = [444, 1500, 2560];
  const FOIL_RECTS = [
    { x: 76, y: 1070, w: 1384, h: 340, half: 'top' },
    { x: 76, y: 2130, w: 1384, h: 340, half: 'bot' },
    { x: 76, y: 3180, w: 1384, h: 340, half: 'bot' },
  ];

  const buttonRects = []; // { id, projectId, kind, label, url, x, y, w, h, half }
  const foilState = FLAGSHIPS.map((proj, idx) => {
    const rect = FOIL_RECTS[idx];
    const fc = document.createElement('canvas');
    fc.width = rect.w;
    fc.height = rect.h;
    const fctx = fc.getContext('2d', { willReadFrequently: true });
    return {
      id: proj.id,
      index: idx,
      rect,
      canvas: fc,
      ctx: fctx,
      revealed: false,
      pct: 0,
      strokeCount: 0,
      lastPt: null,
      quickBtn: { x: rect.x + rect.w - 224, y: rect.y + 18, w: 204, h: 58 },
      rand: makeSeededRand(9011 + idx * 317),
    };
  });

  function paintFoilCanvas(fs) {
    const { ctx, canvas, id } = fs;
    const w = canvas.width;
    const h = canvas.height;
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, w, h);

    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#B9C1CB');
    g.addColorStop(0.26, '#DFE4EB');
    g.addColorStop(0.52, '#A7B0BD');
    g.addColorStop(0.78, '#D5DCE4');
    g.addColorStop(1, '#9BA4B2');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // Halftone diagonal scratch lines
    ctx.strokeStyle = 'rgba(38, 44, 54, 0.12)';
    ctx.lineWidth = 2.4;
    for (let sx = -h; sx < w + h; sx += 22) {
      ctx.beginPath();
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx + h * 0.72, h);
      ctx.stroke();
    }

    // Metallic speckles
    const rand = makeSeededRand(3311 + id.length * 91);
    for (let i = 0; i < 650; i++) {
      const px = rand() * w;
      const py = rand() * h;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.28)' : 'rgba(28,34,42,0.12)';
      ctx.fillRect(px, py, 2 + rand() * 3, 2);
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#1C222B';
    ctx.font = '700 28px "IBM Plex Mono", Consolas, monospace';
    ctx.fillText('SCRATCH TO REVEAL HOW IT WAS BUILT', w / 2, h / 2 - 18);

    ctx.fillStyle = '#3B4250';
    ctx.font = '500 22px "IBM Plex Sans", system-ui, sans-serif';
    ctx.fillText('Drag across silver foil or click Quick reveal', w / 2, h / 2 + 24);
  }

  foilState.forEach((fs) => paintFoilCanvas(fs));

  let cachedImages = {};
  let hoveredBtnId = null;

  function drawHalfBase(ctx, offsetY, images) {
    ctx.save();
    ctx.clearRect(0, 0, NEWS_W, NEWS_HALF_H);
    ctx.translate(0, -offsetY);

    // Clip to torn top & bottom deckle silhouette across full 1536 x 3840 sheet
    ctx.beginPath();
    deckleTopPts.forEach(([nx, py], i) => {
      const px = nx * NEWS_W;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    for (let i = deckleBotPts.length - 1; i >= 0; i--) {
      const [nx, dy] = deckleBotPts[i];
      ctx.lineTo(nx * NEWS_W, NEWS_TOTAL_H - dy);
    }
    ctx.closePath();
    ctx.clip();

    // Crisp warm newsprint base (#F4ECD8)
    ctx.fillStyle = '#F4ECD8';
    ctx.fillRect(0, 0, NEWS_W, NEWS_TOTAL_H);

    // Subtle paper fiber grain & horizontal center broadsheet fold crease
    const foldGrad = ctx.createLinearGradient(0, NEWS_HALF_H - 36, 0, NEWS_HALF_H + 36);
    foldGrad.addColorStop(0, 'rgba(62, 48, 28, 0.0)');
    foldGrad.addColorStop(0.45, 'rgba(62, 48, 28, 0.055)');
    foldGrad.addColorStop(0.50, 'rgba(255, 252, 244, 0.22)');
    foldGrad.addColorStop(0.56, 'rgba(62, 48, 28, 0.035)');
    foldGrad.addColorStop(1, 'rgba(62, 48, 28, 0.0)');
    ctx.fillStyle = foldGrad;
    ctx.fillRect(0, NEWS_HALF_H - 36, NEWS_W, 72);

    const rand = makeSeededRand(7821);
    for (let i = 0; i < 1400; i++) {
      const fx = rand() * NEWS_W;
      const fy = rand() * NEWS_TOTAL_H;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(72, 56, 36, 0.025)' : 'rgba(255, 255, 255, 0.05)';
      ctx.fillRect(fx, fy, 1.5 + rand() * 3, 1.5);
    }

    const pad = 76;
    const cw = NEWS_W - pad * 2;
    const ink = '#1A1E24';

    // Masthead
    ctx.fillStyle = ink;
    ctx.fillRect(pad, 58, cw, 6);
    ctx.fillRect(pad, 69, cw, 2.5);

    ctx.fillStyle = '#2B313A';
    ctx.font = '600 24px "IBM Plex Mono", Consolas, monospace';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText('MANILA · VOL. 04', pad, 102);
    ctx.textAlign = 'center';
    ctx.fillText('INTERACTIVE EDITION', NEWS_W / 2, 102);
    ctx.textAlign = 'right';
    ctx.fillText('ENUHRI PRESS', NEWS_W - pad, 102);

    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.font = '700 108px "Newsreader", Georgia, serif';
    ctx.fillText('The Daily Enuhri', NEWS_W / 2, 198);

    ctx.fillRect(pad, 268, cw, 3);

    ctx.fillStyle = '#1A1E24';
    ctx.font = '400 30px "IBM Plex Sans", system-ui, sans-serif';
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    drawWrappedText(
      ctx,
      `${PROFILE.name} — BSIT developer in Manila completing his 486-hour OJT placement. Building clear UI architecture, resilient front-end systems, QA workflows, and full-stack integrations.`,
      pad + 72,
      288,
      cw - 144,
      38,
      3
    );

    ctx.fillStyle = ink;
    ctx.fillRect(pad, 412, cw, 3.5);

    // 3 Flagship Articles
    FLAGSHIPS.forEach((proj, idx) => {
      const curY = SECTION_START_Y[idx];
      const lw = 768;
      const rx = pad + lw + 40;
      const rw = cw - lw - 40;

      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillStyle = '#A62A22';
      ctx.font = '600 23px "IBM Plex Mono", Consolas, monospace';
      ctx.fillText(`${proj.index} · ${proj.kicker}`, pad, curY);

      ctx.fillStyle = ink;
      ctx.font = '700 64px "Newsreader", Georgia, serif';
      ctx.fillText(proj.title, pad, curY + 30);

      ctx.fillStyle = '#2B313A';
      ctx.font = '400 27.5px "IBM Plex Sans", system-ui, sans-serif';
      drawWrappedText(ctx, proj.subtitle, pad, curY + 104, lw, 35, 2);

      let ry = curY + 182;
      [
        ['Role', proj.role],
        ['Built', proj.contribution],
        ['Evidence', proj.evidence],
        ['Stack', proj.stack],
      ].forEach(([k, v]) => {
        ctx.fillStyle = '#383F4B';
        ctx.font = '600 22px "IBM Plex Mono", Consolas, monospace';
        ctx.fillText(k, pad, ry + 2);
        ctx.fillStyle = ink;
        ctx.font = '400 24.5px "IBM Plex Sans", system-ui, sans-serif';
        ry = drawWrappedText(ctx, v, pad + 136, ry, lw - 136, 31, 3) + 6;
      });

      // Right taped photo frame
      const imgBoxH = Math.round((rw - 24) * (10 / 16));
      const cardH = imgBoxH + 64;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(rx, curY + 6, rw, cardH);
      ctx.strokeStyle = 'rgba(24, 26, 31, 0.24)';
      ctx.lineWidth = 2;
      ctx.strokeRect(rx + 1, curY + 7, rw - 2, cardH - 2);

      const ix = rx + 12;
      const iy = curY + 18;
      const iw = rw - 24;
      ctx.fillStyle = '#14161A';
      ctx.fillRect(ix, iy, iw, imgBoxH);

      const img = images[proj.id];
      if (img && img.complete && img.naturalWidth > 0) {
        const nr = img.naturalWidth / img.naturalHeight;
        const br = iw / imgBoxH;
        let dw = iw;
        let dh = imgBoxH;
        if (nr > br) dh = iw / nr;
        else dw = imgBoxH * nr;
        ctx.drawImage(img, ix + (iw - dw) / 2, iy + (imgBoxH - dh) / 2, dw, dh);
      } else {
        ctx.fillStyle = '#E8D9BE';
        ctx.font = '600 24px "IBM Plex Mono", Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(proj.title.toUpperCase(), ix + iw / 2, iy + imgBoxH / 2);
      }

      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillStyle = '#2B313A';
      ctx.font = '600 20.5px "IBM Plex Mono", Consolas, monospace';
      drawWrappedText(ctx, `${proj.title} · verified capture`, ix, iy + imgBoxH + 12, iw, 24, 1);

      // Masking tape strips on photo top corners
      ctx.save();
      ctx.fillStyle = 'rgba(232, 217, 174, 0.88)';
      ctx.translate(rx + 68, curY + 6);
      ctx.rotate(-0.12);
      ctx.fillRect(-44, -13, 88, 26);
      ctx.restore();
      ctx.save();
      ctx.fillStyle = 'rgba(232, 217, 174, 0.88)';
      ctx.translate(rx + rw - 68, curY + 6);
      ctx.rotate(0.11);
      ctx.fillRect(-44, -13, 88, 26);
      ctx.restore();

      // Underneath "How It Was Built" 3-column insight panel inside foil box
      const fr = FOIL_RECTS[idx];
      roundRectPath(ctx, fr.x, fr.y, fr.w, fr.h, 12);
      ctx.fillStyle = '#FAF6EC';
      ctx.fill();

      ctx.save();
      roundRectPath(ctx, fr.x, fr.y, fr.w, fr.h, 12);
      ctx.clip();
      ctx.fillStyle = '#1F4EA3';
      ctx.fillRect(fr.x, fr.y, fr.w, 6);

      ctx.fillStyle = '#145C3E';
      ctx.font = '700 23px "IBM Plex Mono", Consolas, monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('HOW IT WAS BUILT · REVEALED', fr.x + 28, fr.y + 20);

      const colW = (fr.w - 88) / 3;
      (proj.tearNotes || []).slice(0, 3).forEach((note, nIdx) => {
        const cx = fr.x + 28 + nIdx * (colW + 16);
        const cy = fr.y + 62;
        ctx.fillStyle = '#1B4490';
        ctx.font = '700 23px "IBM Plex Mono", Consolas, monospace';
        ctx.fillText(note.label, cx, cy);

        ctx.fillStyle = '#1A1E24';
        ctx.font = '400 22.5px "IBM Plex Sans", system-ui, sans-serif';
        drawWrappedText(ctx, note.text, cx, cy + 32, colW, 30, 8);
      });
      ctx.restore();

      if (idx < FLAGSHIPS.length - 1) {
        const divY = fr.y + fr.h + 46;
        ctx.fillStyle = 'rgba(24, 26, 31, 0.24)';
        ctx.fillRect(pad, divY, cw, 2.5);
      }
    });

    // Bottom Edition Colophon
    ctx.fillStyle = 'rgba(24, 26, 31, 0.24)';
    ctx.fillRect(pad, 3580, cw, 2.5);
    ctx.fillStyle = '#434A54';
    ctx.font = '600 20px "IBM Plex Mono", Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ENUHRI PRESS · MANILA EDITION · CONTINUE DOWN TO OPEN FIELD NOTEBOOK →', NEWS_W / 2, 3660);

    ctx.restore();
  }

  function rebuildButtonRects() {
    buttonRects.length = 0;
    const pad = 76;
    FLAGSHIPS.forEach((proj, idx) => {
      const curY = SECTION_START_Y[idx];
      const btnY = curY + 542;
      buttonRects.push({
        id: `news-repo-${proj.id}`,
        projectId: proj.id,
        kind: 'link',
        label: `View ${proj.title} repository`,
        text: 'View repository',
        url: proj.repoUrl,
        newTab: true,
        x: pad,
        y: btnY,
        w: 268,
        h: 64,
        half: btnY < NEWS_HALF_H ? 'top' : 'bot',
      });
      if (proj.liveUrl) {
        buttonRects.push({
          id: `news-live-${proj.id}`,
          projectId: proj.id,
          kind: 'link',
          label: `${proj.liveLabel} (${proj.title})`,
          text: proj.liveLabel,
          url: proj.liveUrl,
          newTab: true,
          x: pad + 288,
          y: btnY,
          w: 268,
          h: 64,
          half: btnY < NEWS_HALF_H ? 'top' : 'bot',
        });
      }
      const fs = foilState[idx];
      if (!fs.revealed) {
        buttonRects.push({
          id: `news-reveal-${proj.id}`,
          projectId: proj.id,
          kind: 'reveal',
          label: `Quick reveal ${proj.title} build notes`,
          text: 'Quick reveal',
          url: null,
          newTab: false,
          x: fs.quickBtn.x,
          y: fs.quickBtn.y,
          w: fs.quickBtn.w,
          h: fs.quickBtn.h,
          half: fs.rect.half,
        });
      }
    });
  }

  function composeHalf(half) {
    const isTop = half === 'top';
    const ctx = isTop ? topOutCtx : botOutCtx;
    const base = isTop ? topBase : botBase;
    const offsetY = isTop ? 0 : NEWS_HALF_H;

    ctx.clearRect(0, 0, NEWS_W, NEWS_HALF_H);
    ctx.drawImage(base, 0, 0);

    ctx.save();
    ctx.translate(0, -offsetY);

    // 1. Composite interactive pill buttons (View repository / Launch Live App)
    buttonRects.forEach((b) => {
      if (b.kind !== 'link') return;
      if (b.y + b.h < offsetY || b.y > offsetY + NEWS_HALF_H) return;
      const isLive = b.id.startsWith('news-live-');
      const isHover = hoveredBtnId === b.id;

      roundRectPath(ctx, b.x, b.y, b.w, b.h, 10);
      if (isHover) {
        ctx.fillStyle = '#1F4EA3';
        ctx.fill();
        ctx.strokeStyle = '#1F4EA3';
      } else if (isLive) {
        ctx.fillStyle = '#181A1F';
        ctx.fill();
        ctx.strokeStyle = '#181A1F';
      } else {
        ctx.fillStyle = 'rgba(244, 236, 216, 0.92)';
        ctx.fill();
        ctx.strokeStyle = '#181A1F';
      }
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.fillStyle = isHover || isLive ? '#F4ECD8' : '#181A1F';
      ctx.font = '600 22px "IBM Plex Sans", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(b.text, b.x + b.w / 2, b.y + b.h / 2 + 1);
    });

    // 2. Composite scratch-off foil canvases + Quick reveal pills + borders
    foilState.forEach((fs) => {
      if (fs.rect.half !== half) return;
      const { x, y, w, h } = fs.rect;
      if (!fs.revealed) {
        ctx.save();
        roundRectPath(ctx, x, y, w, h, 12);
        ctx.clip();
        ctx.drawImage(fs.canvas, x, y, w, h);

        // Quick reveal pill + pct counter
        const pctLabel = `${Math.round(fs.pct)}%`;
        ctx.fillStyle = 'rgba(24, 26, 31, 0.84)';
        roundRectPath(ctx, fs.quickBtn.x - 94, fs.quickBtn.y + 6, 82, 46, 8);
        ctx.fill();
        ctx.fillStyle = '#F4EEE1';
        ctx.font = '600 20px "IBM Plex Mono", Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(pctLabel, fs.quickBtn.x - 53, fs.quickBtn.y + 29);

        const qHover = hoveredBtnId === `news-reveal-${fs.id}`;
        roundRectPath(ctx, fs.quickBtn.x, fs.quickBtn.y, fs.quickBtn.w, fs.quickBtn.h, 8);
        ctx.fillStyle = qHover ? '#F0DEC0' : '#F4ECD8';
        ctx.fill();
        ctx.strokeStyle = '#181A1F';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        ctx.fillStyle = '#181A1F';
        ctx.font = '600 21px "IBM Plex Mono", Consolas, monospace';
        ctx.fillText('Quick reveal', fs.quickBtn.x + fs.quickBtn.w / 2, fs.quickBtn.y + fs.quickBtn.h / 2 + 1);
        ctx.restore();
      }

      roundRectPath(ctx, x, y, w, h, 12);
      ctx.strokeStyle = 'rgba(24, 26, 31, 0.32)';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    });

    ctx.restore();

    if (isTop) topTex.needsUpdate = true;
    else botTex.needsUpdate = true;
  }

  function paintAll(images = cachedImages) {
    cachedImages = images || cachedImages;
    drawHalfBase(topBaseCtx, 0, cachedImages);
    drawHalfBase(botBaseCtx, NEWS_HALF_H, cachedImages);
    rebuildButtonRects();
    composeHalf('top');
    composeHalf('bot');
  }

  function stampCoinCluster(fs, lx, ly) {
    const fctx = fs.ctx;
    fctx.globalCompositeOperation = 'destination-out';
    const coreR = 32 + fs.rand() * 12;
    fctx.beginPath();
    fctx.arc(lx, ly, coreR, 0, Math.PI * 2);
    fctx.fill();

    for (let i = 0; i < 9; i++) {
      const ang = (i / 9) * Math.PI * 2 + (fs.rand() - 0.5) * 0.55;
      const dist = 16 + fs.rand() * 24;
      const r = 10 + fs.rand() * 14;
      fctx.beginPath();
      fctx.arc(lx + Math.cos(ang) * dist, ly + Math.sin(ang) * dist, r, 0, Math.PI * 2);
      fctx.fill();
    }

    fctx.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < 6; i++) {
      const ang = fs.rand() * Math.PI * 2;
      const dist = 34 + fs.rand() * 22;
      fctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.58)' : 'rgba(54,62,74,0.34)';
      fctx.fillRect(lx + Math.cos(ang) * dist, ly + Math.sin(ang) * dist, 3, 3);
    }
    fctx.globalCompositeOperation = 'destination-out';
  }

  function measureClearedPct(fs) {
    const w = fs.canvas.width;
    const h = fs.canvas.height;
    const data = fs.ctx.getImageData(0, 0, w, h).data;
    const stepX = 16;
    const stepY = 10;
    let cleared = 0;
    let sampled = 0;
    for (let y = 8; y < h - 8; y += stepY) {
      for (let x = 8; x < w - 8; x += stepX) {
        sampled += 1;
        if (data[(y * w + x) * 4 + 3] < 100) cleared += 1;
      }
    }
    const ratio = sampled ? cleared / sampled : 0;
    fs.pct = Math.min(100, +(ratio * 100).toFixed(1));
    return ratio;
  }

  function getSnapshot() {
    const scratchPct = {};
    const scratchedProjects = {};
    foilState.forEach((fs) => {
      scratchPct[fs.id] = fs.revealed ? 100 : fs.pct;
      scratchedProjects[fs.id] = fs.revealed;
    });
    return { scratchPct, scratchedProjects };
  }

  function revealProject(projectId) {
    const fs = foilState.find((item) => item.id === projectId);
    if (!fs || fs.revealed) return false;
    fs.revealed = true;
    fs.pct = 100;
    fs.lastPt = null;
    fs.ctx.globalCompositeOperation = 'destination-out';
    fs.ctx.fillRect(0, 0, fs.canvas.width, fs.canvas.height);
    rebuildButtonRects();
    composeHalf(fs.rect.half);
    const snap = getSnapshot();
    onScratchChange?.({
      id: fs.id,
      pct: 100,
      revealed: true,
      scratchedProjects: snap.scratchedProjects,
      scratchPct: snap.scratchPct,
    });
    return true;
  }

  function uvToGlobalPx(half, uv) {
    if (!uv) return null;
    const px = uv.x * NEWS_W;
    const py = (half === 'bot' ? NEWS_HALF_H : 0) + (1 - uv.y) * NEWS_HALF_H;
    return { px, py };
  }

  function hitTestUV(half, uv) {
    const pt = uvToGlobalPx(half, uv);
    if (!pt) return null;
    const { px, py } = pt;

    for (let i = 0; i < buttonRects.length; i++) {
      const b = buttonRects[i];
      if (px >= b.x - 6 && px <= b.x + b.w + 6 && py >= b.y - 6 && py <= b.y + b.h + 6) {
        return { type: 'button', button: b, px, py };
      }
    }

    for (let i = 0; i < foilState.length; i++) {
      const fs = foilState[i];
      if (fs.revealed) continue;
      if (
        px >= fs.rect.x &&
        px <= fs.rect.x + fs.rect.w &&
        py >= fs.rect.y &&
        py <= fs.rect.y + fs.rect.h
      ) {
        return { type: 'foil', foil: fs, px, py };
      }
    }

    return { type: 'paper', px, py };
  }

  function scratchAtGlobalPx(fs, px, py, resetPath = false) {
    if (!fs || fs.revealed) return false;
    const lx = clamp(px - fs.rect.x, 0, fs.rect.w);
    const ly = clamp(py - fs.rect.y, 0, fs.rect.h);
    if (resetPath || !fs.lastPt) {
      stampCoinCluster(fs, lx, ly);
    } else {
      const dx = lx - fs.lastPt.x;
      const dy = ly - fs.lastPt.y;
      const dist = Math.hypot(dx, dy);
      const steps = Math.max(1, Math.min(26, Math.ceil(dist / 14)));
      for (let s = 1; s <= steps; s++) {
        const t = s / steps;
        stampCoinCluster(fs, fs.lastPt.x + dx * t, fs.lastPt.y + dy * t);
      }
    }
    fs.lastPt = { x: lx, y: ly };
    fs.strokeCount += 1;

    let justRevealed = false;
    if (fs.strokeCount % 2 === 0 || resetPath) {
      const ratio = measureClearedPct(fs);
      if (ratio >= 0.48) {
        fs.revealed = true;
        fs.pct = 100;
        fs.ctx.globalCompositeOperation = 'destination-out';
        fs.ctx.fillRect(0, 0, fs.canvas.width, fs.canvas.height);
        rebuildButtonRects();
        justRevealed = true;
      }
    }

    composeHalf(fs.rect.half);
    const snap = getSnapshot();
    onScratchChange?.({
      id: fs.id,
      pct: fs.pct,
      revealed: fs.revealed,
      scratchedProjects: snap.scratchedProjects,
      scratchPct: snap.scratchPct,
    });
    return justRevealed;
  }

  function setHoveredButton(btnId) {
    const next = btnId || null;
    if (next === hoveredBtnId) return false;
    const prevBtn = buttonRects.find((b) => b.id === hoveredBtnId);
    const nextBtn = buttonRects.find((b) => b.id === next);
    hoveredBtnId = next;
    if (prevBtn) composeHalf(prevBtn.half);
    if (nextBtn && nextBtn.half !== prevBtn?.half) composeHalf(nextBtn.half);
    return true;
  }

  paintAll({});

  return {
    topTex,
    botTex,
    foilState,
    buttonRects,
    paintAll,
    hitTestUV,
    uvToGlobalPx,
    scratchAtGlobalPx,
    revealProject,
    setHoveredButton,
    getSnapshot,
    endScratchPaths() {
      foilState.forEach((fs) => {
        if (fs.lastPt && !fs.revealed) {
          const ratio = measureClearedPct(fs);
          if (ratio >= 0.48) {
            revealProject(fs.id);
          } else {
            composeHalf(fs.rect.half);
          }
        }
        fs.lastPt = null;
      });
    },
    dispose() {
      topTex.dispose();
      botTex.dispose();
    },
  };
}

// =============================================================================
// Main World Factory
// =============================================================================

export function createPaperDeskWorld({ canvas, overlays = {}, callbacks = {}, initialData = {} } = {}) {
  if (!canvas) throw new Error('createPaperDeskWorld requires a canvas element');

  const reducedMotionQuery = typeof window !== 'undefined' && window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : { matches: false, addEventListener() {}, removeEventListener() {} };
  const isReducedMotion = () => Boolean(reducedMotionQuery.matches);

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
  } catch (err) {
    callbacks.onFallbackRequired?.(`webgl-init-failed: ${err?.message || String(err)}`);
    throw err;
  }

  let worldInitialized = false;
  let disposed = false;
  let contextLost = false;
  let rafId = null;
  let lastFrameMs = 0;

  // Hard Pass 3 Performance Invariant
  renderer.shadowMap.enabled = false;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.setClearColor(0x111318, 1);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x111318);
  scene.fog = new THREE.Fog(0x111318, 28.0, 68.0);

  const camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.1, 80);

  // ---- Lighting: Cozy warm fill + crisp studio key + cool rim (no dynamic shadow maps) ----
  const hemiLight = new THREE.HemisphereLight(0xf6ebd6, 0x1c1512, 0.92);
  scene.add(hemiLight);

  const keyDir = new THREE.DirectionalLight(0xfff1d8, 1.48);
  keyDir.position.set(1.5, 10.5, 3.2);
  scene.add(keyDir);

  const rimDir = new THREE.DirectionalLight(0x88a8d8, 0.68);
  rimDir.position.set(-8.0, 5.2, -5.5);
  scene.add(rimDir);

  const deskLamp = new THREE.SpotLight(0xffe7bd, 1.10, 32, Math.PI * 0.54, 1.0, 0.45);
  deskLamp.position.set(0.0, 6.8, -1.6);
  deskLamp.target.position.set(0, 0, -1.6);
  scene.add(deskLamp);
  scene.add(deskLamp.target);

  // ---- Shared Baked Decals ----
  const rectShadowTex = createRoundedRectShadowTexture();
  const radialShadowTex = createRadialShadowTexture();
  const ownedTextures = [rectShadowTex, radialShadowTex];

  // ---- Cozy Late-Night Manila Room + 24 x 11.4 Rectangular Walnut Desk ----
  const room3D = createRoom3D(THREE, {
    renderer,
    rectShadowTex,
    radialShadowTex,
    onTextureUpdated: () => {
      if (!worldInitialized || disposed || contextLost) return;
      requestSingleRender();
    },
  });
  scene.add(room3D.group);

  // ---- Closed 5-Act Spatial Loop World Constants ----
  const TABLE_Y = 0.012;
  const KIOSK_X = 3.35;
  const KIOSK_Z = -2.20;
  const SLOT_LOCAL_Y = 0.22;
  const SLOT_LOCAL_Z = 0.46;

  // Newspaper: extrudes -X directly from Printer mouth slot throat (X = 3.35 - 0.46 = +2.89 down to -3.35, zero floating gap!)
  const PAPER_W = 2.50;
  const PAPER_X_TOP = KIOSK_X - SLOT_LOCAL_Z; // 2.89 (meets Printer slot throat cleanly!)
  const PAPER_LEN = 6.24; // 2.89 - 6.24 = -3.35 -> bottom stays anchored under Book!
  const PAPER_Z_CENTER = -2.20;

  // Stationary +22.5 deg CW Book: spine at (-2.55, TABLE_Y + 0.018, -0.35), rotY = -PI/2 - 22.5 deg
  const BOOK_ANGLE_CW = (22.5 * Math.PI) / 180;
  const BOOK_ROT_Y = (-Math.PI / 2) - BOOK_ANGLE_CW;
  const BOOK_POS_X = -2.55;
  const BOOK_POS_Y = TABLE_Y + 0.018;
  const BOOK_POS_Z = -0.35;
  const BOOK_COS = Math.cos(BOOK_ANGLE_CW);
  const BOOK_SIN = Math.sin(BOOK_ANGLE_CW);

  // Unified direct scroll-scrubbed scalar timeline S ∈ [0.00, 1.00]
  const S_NEWS_END = 0.30;
  const S_FLIP_END = 0.42;
  const S_SPREAD1_END = 0.47;
  const S_LEAF1_END = 0.56;
  const S_SPREAD2_END = 0.60;
  const S_LEAF2_END = 0.69;
  const S_SPREAD3_END = 0.73;
  const S_TO_ACT4_END = 0.83;
  const S_ACT4_END = 0.88;
  const S_TO_ACT5_END = 0.96;

  const WORLD_BOOKMARKS = {
    newspaper: 0.0,
    'newspaper-bottom': 0.30,
    notebook: 0.445,
    spread1: 0.445,
    spread2: 0.58,
    spread3: 0.71,
    scrapbook: 0.855,
    contact: 0.975,
  };

  function evalTimelineState(sRaw) {
    const s = clamp01(Number(sRaw) || 0);
    const newsT = clamp01(s / S_NEWS_END);
    const openProgress = clamp01((s - S_NEWS_END) / (S_FLIP_END - S_NEWS_END));
    const leaf1T = s < S_SPREAD1_END ? 0 : s >= S_LEAF1_END ? 1 : clamp01((s - S_SPREAD1_END) / (S_LEAF1_END - S_SPREAD1_END));
    const leaf2T = s < S_SPREAD2_END ? 0 : s >= S_LEAF2_END ? 1 : clamp01((s - S_SPREAD2_END) / (S_LEAF2_END - S_SPREAD2_END));
    const act3to4T = clamp01((s - S_SPREAD3_END) / (S_TO_ACT4_END - S_SPREAD3_END));
    const act4to5T = clamp01((s - S_ACT4_END) / (S_TO_ACT5_END - S_ACT4_END));

    let segment = 'newspaper';
    if (s < S_NEWS_END) segment = 'newspaper';
    else if (s < S_FLIP_END) segment = 'cover-flip';
    else if (s < S_SPREAD1_END) segment = 'spread-1';
    else if (s < S_LEAF1_END) segment = 'leaf-1';
    else if (s < S_SPREAD2_END) segment = 'spread-2';
    else if (s < S_LEAF2_END) segment = 'leaf-2';
    else if (s < S_SPREAD3_END) segment = 'spread-3';
    else if (s < S_TO_ACT4_END) segment = 'book-to-act4';
    else if (s < S_ACT4_END) segment = 'act4';
    else if (s < S_TO_ACT5_END) segment = 'act4-to-act5';
    else segment = 'act5';

    const derivedStation =
      s < 0.35 ? 'newspaper' : s < 0.78 ? 'notebook' : s < 0.92 ? 'scrapbook' : 'contact';
    const derivedSpread = s < 0.515 ? 1 : s < 0.645 ? 2 : 3;

    return {
      s,
      newsT,
      openProgress,
      leaf1T,
      leaf2T,
      act3to4T,
      act4to5T,
      segment,
      derivedStation,
      derivedSpread,
    };
  }

  // Aerial up-vectors:
  // Acts 2, 4, 5: screen UP = +X, screen RIGHT = +Z -> camera.up = (+1, 0, 0)
  // Act 3 Book (+22.5 deg CW from +X toward +Z): camera.up = (+cos(22.5), 0, +sin(22.5))
  // Overhead Hub: wide rectangular desk left-to-right (-X..+X) -> camera.up = (0, 0, -1)
  const UP_KIOSK = [0, 1, 0];
  const UP_AERIAL = [1, 0, 0];
  const UP_BOOK = [BOOK_COS, 0, BOOK_SIN];
  const UP_HUB = [0, 0, -1];

  const anchors = {
    paperTopX: PAPER_X_TOP,
    paperBotX: PAPER_X_TOP - PAPER_LEN, // -3.35
    paperZ: PAPER_Z_CENTER,
    bookPosX: BOOK_POS_X,
    bookPosY: BOOK_POS_Y,
    bookPosZ: BOOK_POS_Z,
    bookRotY: BOOK_ROT_Y,
    // Placed cleanly outside open Book top-right & Clipboard left edge
    wadsZone: { cx: -1.25, cz: 2.18, halfX: 0.74, halfZ: 0.68, halfW: 0.68, halfH: 0.74 },
    // Act 3 bottom-right viewport corner, clear outside right cover (2.12) & wooden stamper (-3.65, 1.77)
    peekWadZone: { cx: -4.25, cz: 1.55, radius: 0.95 },
    clipboardPos: { x: -1.55, z: 4.48, rotY: (-Math.PI / 2) - 0.09 },
    airmailPos: { x: 2.35, z: 1.15 },
  };

  // ===========================================================================
  // LANDMARK 01: 3D Print Kiosk at (+3.35, 0, -2.20), rotation.y = -PI/2
  // ===========================================================================
  const kioskRig = buildKioskRig(THREE, {
    renderer,
    position: [KIOSK_X, 0, KIOSK_Z],
    rotationY: -Math.PI / 2,
    contactShadowTex: rectShadowTex,
    onTextureUpdated: () => {
      if (!worldInitialized || disposed || contextLost) return;
      requestSingleRender();
    },
  });
  scene.add(kioskRig.group);

  // ===========================================================================
  // LANDMARK 02: 2 Seamlessly Stitched 1536x1920 3D Newspaper Broadsheet Meshes
  // ===========================================================================
  const maxAniso = renderer.capabilities?.getMaxAnisotropy?.() || 4;
  let latestScratchedProjects = { ...(initialData.scratchedProjects || {}) };

  const newspaperBundle = createNewspaperBroadsheetBundle(maxAniso, (info) => {
    latestScratchedProjects = { ...info.scratchedProjects };
    callbacks.onScratchChange?.(info);
    if (worldInitialized && !disposed && !contextLost) {
      requestSingleRender();
    }
  });
  ownedTextures.push(newspaperBundle.topTex, newspaperBundle.botTex);

  const SEG_X = 16;
  const SEG_Z_HALF = 32;
  const paperTopGeo = new THREE.PlaneGeometry(PAPER_W, 1, SEG_X, SEG_Z_HALF);
  const paperBotGeo = new THREE.PlaneGeometry(PAPER_W, 1, SEG_X, SEG_Z_HALF);

  const paperTopMat = new THREE.MeshBasicMaterial({
    map: newspaperBundle.topTex,
    alphaTest: 0.5,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  const paperBotMat = new THREE.MeshBasicMaterial({
    map: newspaperBundle.botTex,
    alphaTest: 0.5,
    side: THREE.DoubleSide,
    toneMapped: false,
  });

  const paperTopMesh = new THREE.Mesh(paperTopGeo, paperTopMat);
  paperTopMesh.name = 'station-02-newspaper-top';
  paperTopMesh.frustumCulled = false;
  paperTopMesh.renderOrder = 2;
  paperTopMesh.userData = { propId: 'newspaper', half: 'top' };

  const paperBotMesh = new THREE.Mesh(paperBotGeo, paperBotMat);
  paperBotMesh.name = 'station-02-newspaper-bottom';
  paperBotMesh.frustumCulled = false;
  paperBotMesh.renderOrder = 2;
  paperBotMesh.userData = { propId: 'newspaper', half: 'bot' };

  scene.add(paperTopMesh, paperBotMesh);

  // Baked soft contact shadow underneath flat newspaper
  const paperShadowMat = new THREE.MeshBasicMaterial({
    map: rectShadowTex,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
  });
  const paperShadowMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), paperShadowMat);
  paperShadowMesh.rotation.x = -Math.PI / 2;
  paperShadowMesh.position.set(PAPER_X_TOP - PAPER_LEN / 2 - 0.02, 0.002, PAPER_Z_CENTER);
  paperShadowMesh.scale.set(PAPER_LEN + 0.24, PAPER_W + 0.24, 1);
  paperShadowMesh.renderOrder = 1;
  scene.add(paperShadowMesh);

  function captureBaseVerts(geo) {
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    const arr = [];
    for (let i = 0; i < pos.count; i++) {
      arr.push({ bx: pos.getX(i), v: uv.getY(i) });
    }
    return arr;
  }

  const baseTopVerts = captureBaseVerts(paperTopGeo);
  const baseBotVerts = captureBaseVerts(paperBotGeo);

  const paperStats = { minLocalZ: 0, maxLocalZ: 0 };

  function marchPaperProfileLocal(outDist) {
    if (outDist <= 0) {
      const d = -outDist;
      const throatRun = 0.40;
      if (d <= throatRun) {
        return { y: SLOT_LOCAL_Y, z: SLOT_LOCAL_Z - d, onTable: false };
      }
      const R0 = 0.066;
      const centerY = SLOT_LOCAL_Y - R0;
      const centerZ = SLOT_LOCAL_Z - throatRun;
      const rem = d - throatRun;
      const avgR = 0.046;
      const theta = rem / avgR;
      const r = Math.max(0.032, R0 - Math.min(0.032, rem * 0.0045));
      return {
        y: centerY + r * Math.cos(theta),
        z: centerZ - r * Math.sin(theta),
        onTable: false,
      };
    }

    const dropLen = 0.42;
    if (outDist < dropLen) {
      const u = outDist / dropLen;
      const ease = u * u * (3 - 2 * u);
      return {
        y: lerp(SLOT_LOCAL_Y, TABLE_Y, ease),
        z: SLOT_LOCAL_Z + outDist * 0.94,
        onTable: false,
      };
    }
    return {
      y: TABLE_Y,
      z: SLOT_LOCAL_Z + dropLen * 0.94 + (outDist - dropLen),
      onTable: true,
    };
  }

  let currentExtrudeAmt = 0.05;
  let currentFlattenAmt = 0;

  function updateNewspaperMesh(extrudeAmt, flattenAmt = 0, hoverTwitch = 0) {
    currentExtrudeAmt = clamp01(extrudeAmt);
    currentFlattenAmt = clamp01(flattenAmt);

    const visibleLen = PAPER_LEN * Math.max(0.05, currentExtrudeAmt) + hoverTwitch * 0.04;
    const flatTopLocalZ = KIOSK_X - PAPER_X_TOP; // 3.35 - 2.45 = +0.90
    let minLocalZ = Infinity;
    let maxLocalZ = -Infinity;

    const updateHalf = (geo, baseVerts, sOffset) => {
      const pAttr = geo.attributes.position;
      for (let i = 0; i < pAttr.count; i++) {
        const { bx, v } = baseVerts[i];
        const s = sOffset + (1 - v) * (PAPER_LEN * 0.5);
        const outDist = s - (PAPER_LEN - visibleLen);

        let localY;
        let localZ;
        if (currentFlattenAmt >= 0.999) {
          // Keep top edge tucked cleanly inside Printer slot throat (s=0 -> z=0.46, y=0.22), easing flat onto desk by s=0.26
          const throatBlend = smoothstep(0.0, 0.26, s);
          localY = lerp(SLOT_LOCAL_Y, TABLE_Y, throatBlend);
          localZ = flatTopLocalZ + s;
        } else {
          const prof = marchPaperProfileLocal(outDist);
          localY = prof.y;
          localZ = prof.z;
          if (currentFlattenAmt > 0) {
            const throatBlend = smoothstep(0.0, 0.26, s);
            const flatY = lerp(SLOT_LOCAL_Y, TABLE_Y, throatBlend);
            localY = lerp(localY, flatY, currentFlattenAmt);
            localZ = lerp(localZ, flatTopLocalZ + s, currentFlattenAmt);
          }
          if (!prof.onTable && outDist > 0 && currentFlattenAmt < 0.85) {
            const curl = (1 - currentFlattenAmt) * Math.max(0, Math.abs(bx) / (PAPER_W / 2) - 0.55) * 0.022;
            localY += curl;
          }
        }

        if (localZ < minLocalZ) minLocalZ = localZ;
        if (localZ > maxLocalZ) maxLocalZ = localZ;

        // Kiosk rotated -PI/2: local +Z maps to world -X; local +X maps to world +Z!
        pAttr.setXYZ(i, KIOSK_X - localZ, localY, KIOSK_Z + bx);
      }
      pAttr.needsUpdate = true;
      geo.computeVertexNormals();
      geo.computeBoundingSphere();
    };

    updateHalf(paperTopGeo, baseTopVerts, 0);
    updateHalf(paperBotGeo, baseBotVerts, PAPER_LEN * 0.5);

    paperStats.minLocalZ = +minLocalZ.toFixed(4);
    paperStats.maxLocalZ = +maxLocalZ.toFixed(4);

    const shadowVis = Math.max(0, currentFlattenAmt * 0.62);
    paperShadowMat.opacity = shadowVis;
    paperShadowMesh.visible = shadowVis > 0.01;
  }

  // Wait for document.fonts.ready + decode flagship captures before finalizing 3D broadsheet
  const loadedFlagshipImgs = {};
  let texturesReady = false;
  (async () => {
    try {
      if (document.fonts?.ready) {
        await Promise.race([
          document.fonts.ready.catch(() => {}),
          new Promise((resolve) => setTimeout(resolve, 1200)),
        ]);
      }
      await Promise.all(
        FLAGSHIPS.map(
          (proj) =>
            new Promise((resolve) => {
              if (!proj.image) {
                resolve();
                return;
              }
              const img = new Image();
              img.decoding = 'async';
              img.onload = async () => {
                try {
                  if (img.decode) await img.decode().catch(() => {});
                } catch {}
                loadedFlagshipImgs[proj.id] = img;
                resolve();
              };
              img.onerror = () => resolve();
              img.src = proj.image;
            })
        )
      );
      if (!disposed && !contextLost) {
        newspaperBundle.paintAll(loadedFlagshipImgs);
        kioskRig.repaintScreen?.();
        texturesReady = true;
        if (worldInitialized) requestSingleRender();
      }
    } catch {}
  })();

  // ===========================================================================
  // LANDMARK 03: Stationary Giant +22.5 deg CW 3D Hardcover Book (Station 03)
  // ===========================================================================
  const book3D = createBook3D(THREE, {
    renderer,
    contactShadowTex: rectShadowTex,
    onTextureUpdated: () => {
      if (!worldInitialized || disposed || contextLost) return;
      requestSingleRender();
    },
    onStampClick: (stampId) => {
      if (!worldInitialized || disposed || contextLost) return;
      const st = book3D.getState();
      callbacks.onStampVerify?.({
        id: stampId,
        verifiedStamps: st.verifiedStamps || [],
        stampVersion: st.stampVersion || 0,
      });
      requestSingleRender();
    },
    onSpreadRequest: (spread) => {
      if (!worldInitialized || disposed || contextLost) return;
      controller.turnBookSpread(spread);
    },
  });
  book3D.group.position.set(BOOK_POS_X, BOOK_POS_Y, BOOK_POS_Z);
  book3D.group.rotation.set(0, BOOK_ROT_Y, 0);
  scene.add(book3D.group);

  let bookOpenProgress = 0;
  let bookOpenAnim = null;
  let bookTurnAnim = null;
  let bookStampActive = false;
  let mobileBookSide = 'left';
  let lastAppliedOpenProgress = -1;
  let lastAppliedLeafKey = 'spread:1';

  function applyBookOpenProgress(openP, linearCover = false) {
    const p = clamp01(openP);
    const e = linearCover ? p : easeInOutCubic(p);
    book3D.setOpenProgress(e);
  }

  // ===========================================================================
  // LANDMARK 04: 4 Wads + Big Empty 3D Clipboard w/ 4 Stackable Taped Papers
  // ===========================================================================
  let act4Active = false;
  let act4SettledAfterInteract = false;
  let lastReportedOpenWadId = null;

  function emitAct4WadChange(force = false) {
    const st = act4.getDebugState ? act4.getDebugState() : {};
    const openWadId = act4.getOpenWadId ? act4.getOpenWadId() : (st.openWadId || null);
    const unfoldProgress = Number.isFinite(st.unfoldProgress) ? st.unfoldProgress : (openWadId ? 1 : 0);
    if (force || openWadId !== lastReportedOpenWadId) {
      lastReportedOpenWadId = openWadId;
      callbacks.onAct4WadChange?.({
        openWadId,
        unfoldProgress,
        open: Boolean(openWadId),
      });
    }
  }

  const act4 = createAct4Props3D(THREE, {
    renderer,
    contactShadowTex: rectShadowTex,
    radialShadowTex,
    drafts: SCRAPBOOK_DRAFTS,
    clippings: EXPERIMENT_CLIPPINGS,
    wadsZone: anchors.wadsZone,
    clipboardPos: anchors.clipboardPos,
    isReducedMotion,
    onWadClick: (wadId) => {
      if (!worldInitialized || disposed || contextLost) return;
      act4.openWadSheet(wadId, { instant: isReducedMotion() });
      emitAct4WadChange(true);
      callbacks.onPropClick?.('scrapbook', { wadId, fromStation: activeStation });
      act4Active = true;
      startLoop();
    },
    onDraftAction: (act) => {
      if (!worldInitialized || disposed || contextLost || !act) return;
      if (act.action === 'refold') {
        controller.closeWad3D();
      } else if (act.action === 'contact') {
        controller.closeWad3D({ instant: true });
        controller.goToStation('contact');
      } else if (act.url) {
        callbacks.onLinkClick?.({ url: act.url, newTab: true });
      }
    },
    onPaperAction: (act) => {
      if (!worldInitialized || disposed || contextLost || !act) return;
      if (act.action === 'open' && act.href) {
        callbacks.onLinkClick?.({ url: act.href, newTab: false });
      } else if (act.action === 'repo' && act.url) {
        callbacks.onLinkClick?.({ url: act.url, newTab: true });
      }
    },
    onDirty: () => {
      if (!worldInitialized || disposed || contextLost) return;
      if (needsContinuousLoop()) startLoop();
      else requestSingleRender();
    },
  });
  scene.add(act4.group);

  // ===========================================================================
  // LANDMARK 05: 3D Striped Hinged Airmail Envelope & Big Quarter-Fold Résumé
  // ===========================================================================
  let act5Active = false;
  let prevAct5ResumeStage = 'hidden';

  // Act 5 initial view offset centers tilted Envelope (2.35, 1.15) near 720px (+85px) while Printer & Masthead peek upper-left!
  let act5PanOffsetX = 0.18;
  let act5PanOffsetZ = -0.42;
  let act5GoalOffsetX = null;
  let act5GoalOffsetZ = null;
  let act5PanVelX = 0;
  let act5PanVelZ = 0;
  let act5CamYCurrent = null;

  const act5 = createAct5Props3D(THREE, {
    renderer,
    contactShadowTex: rectShadowTex,
    anchorPos: anchors.airmailPos,
    resumePreviewUrl: PROFILE.resumePreview,
    isReducedMotion,
    onCopyEmail: () => {
      if (!worldInitialized || disposed || contextLost) return;
      callbacks.onPropClick?.('copy-email', { fromStation: activeStation });
    },
    onStationeryLink: (info) => {
      if (!worldInitialized || disposed || contextLost || !info?.href) return;
      callbacks.onLinkClick?.({ url: info.href, newTab: Boolean(info.external) });
    },
    onDirty: () => {
      if (!worldInitialized || disposed || contextLost) return;
      if (needsContinuousLoop()) startLoop();
      else requestSingleRender();
    },
    onStateChange: (st) => {
      if (!worldInitialized || disposed || contextLost || !st) return;
      const nextStage = st.resumeStage || 'hidden';
      const wasUnfolding =
        prevAct5ResumeStage === 'sliding' ||
        prevAct5ResumeStage === 'unfoldX' ||
        prevAct5ResumeStage === 'unfoldY' ||
        prevAct5ResumeStage === 'unfolded';
      const isNowUnfolding =
        nextStage === 'sliding' ||
        nextStage === 'unfoldX' ||
        nextStage === 'unfoldY' ||
        nextStage === 'unfolded';

      if (!wasUnfolding && isNowUnfolding) {
        setAct5FocusTargetInternal('resume', { instant: isReducedMotion() || activeStation !== 'contact' });
      } else if (wasUnfolding && !isNowUnfolding) {
        setAct5FocusTargetInternal('letter', { instant: isReducedMotion() || activeStation !== 'contact' });
      }
      prevAct5ResumeStage = nextStage;

      callbacks.onAct5StateChange?.({
        ...st,
        envelopeOpen: Boolean(st.envelopeOpen),
        resumeStage: nextStage,
        emailCopied: Boolean(st.emailCopied),
      });
    },
  });
  scene.add(act5.group);

  // ===========================================================================
  // Overhead Hub Physical 3D Masking-Tape Station Labels (Zero DOM Slab!)
  // ===========================================================================
  const hubTapeGroup = new THREE.Group();
  hubTapeGroup.name = 'hub-3d-tape-labels';
  hubTapeGroup.visible = false;
  scene.add(hubTapeGroup);

  const hubTapeSpecs = [
    { id: 'kiosk', title: '01 PRINT KIOSK', sub: 'Replay Print', pos: [5.35, 0.028, -2.20], rotY: -0.04 },
    { id: 'newspaper', title: '02 DAILY ENUHRI', sub: 'Projects & Foil', pos: [-0.45, 0.028, -4.45], rotY: 0.03 },
    { id: 'notebook', title: '03 FIELD BOOK', sub: 'Passport & Diary', pos: [-5.10, 0.028, -0.15], rotY: -0.05 },
    { id: 'scrapbook', title: '04 CLIPBOARD', sub: 'Wads & Builds', pos: [-4.35, 0.028, 4.55], rotY: 0.04 },
    { id: 'contact', title: '05 AIRMAIL', sub: 'Contact & PDF', pos: [4.35, 0.028, 2.20], rotY: -0.03 },
    { id: 'crt-pc', title: 'CRT WORKSTATION', sub: 'Open /explore/ ↗', pos: [5.45, 0.028, 3.85], rotY: 0.02 },
  ];

  hubTapeSpecs.forEach((spec) => {
    const tex = createHubTapeLabelTexture(spec.title, spec.sub, maxAniso);
    ownedTextures.push(tex);
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.75, 0.49),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false })
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.rotation.z = spec.rotY;
    mesh.position.set(spec.pos[0], spec.pos[1], spec.pos[2]);
    mesh.renderOrder = 3;
    mesh.userData = { propId: spec.id };
    hubTapeGroup.add(mesh);
  });

  // Hide any legacy visible DOM slabs if main.js passed them during Pass 3
  function suppressLegacyVisibleSlabs() {
    [
      overlays.kioskScreenEl,
      overlays.newspaperEl,
      overlays.bookSpreadEl,
      overlays.wadUnfoldedEl,
      overlays.clipboardSheetEl,
      overlays.act5LetterEl,
      overlays.bookCtaEl,
      overlays.wadsCtaEl,
      overlays.act4AirmailBadgeEl,
      overlays.resumePeekBadgeEl,
      overlays.hubTagsContainer,
    ].forEach((domEl) => {
      if (!domEl) return;
      domEl.style.opacity = '0';
      domEl.style.visibility = 'hidden';
      domEl.style.pointerEvents = 'none';
    });
  }
  suppressLegacyVisibleSlabs();

  updateNewspaperMesh(0.05, 0, 0);

  // ===========================================================================
  //Viewport, Projection & Hit-Rect Sync Helpers
  // ===========================================================================
  let width = Math.max(1, canvas.clientWidth || window.innerWidth || 1280);
  let height = Math.max(1, canvas.clientHeight || window.innerHeight || 800);

  const tmpVecs = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const tmpPoint = new THREE.Vector3();
  const tmpPoint2 = new THREE.Vector3();
  const hubTagOffsets = {};
  let latestHitRects = {};

  function resolveWorldCorners(corners) {
    if (!Array.isArray(corners) || corners.length < 4) return null;
    const out = [];
    for (let i = 0; i < 4; i++) {
      const c = corners[i];
      if (!c) return null;
      if (typeof c.getWorldPosition === 'function') {
        c.getWorldPosition(tmpVecs[i]);
        out.push(tmpVecs[i].clone());
      } else if (c.isVector3) {
        out.push(c.clone());
      } else {
        return null;
      }
    }
    return out;
  }

  function projectPointToScreen(worldVec) {
    tmpPoint.copy(worldVec).project(camera);
    const sx = ((tmpPoint.x + 1) * 0.5) * width;
    const sy = ((-tmpPoint.y + 1) * 0.5) * height;
    const inViewport =
      tmpPoint.z >= -1 &&
      tmpPoint.z <= 1 &&
      sx >= 0 &&
      sx <= width &&
      sy >= 0 &&
      sy <= height;
    return {
      sx: +sx.toFixed(1),
      sy: +sy.toFixed(1),
      ndcZ: +tmpPoint.z.toFixed(4),
      inViewport,
    };
  }

  function projectCornersToScreenRect(corners, minSizePx = 0) {
    const wc = resolveWorldCorners(corners);
    if (!wc) return { left: 0, top: 0, width: 0, height: 0, visible: false };
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (let i = 0; i < 4; i++) {
      tmpVecs[i].copy(wc[i]).project(camera);
      if (tmpVecs[i].z > 1.02 || tmpVecs[i].z < -1.02) {
        return { left: 0, top: 0, width: 0, height: 0, visible: false };
      }
      const sx = ((tmpVecs[i].x + 1) * 0.5) * width;
      const sy = ((-tmpVecs[i].y + 1) * 0.5) * height;
      if (sx < minX) minX = sx;
      if (sx > maxX) maxX = sx;
      if (sy < minY) minY = sy;
      if (sy > maxY) maxY = sy;
    }
    let w = maxX - minX;
    let h = maxY - minY;
    let cx = (minX + maxX) * 0.5;
    let cy = (minY + maxY) * 0.5;
    if (minSizePx > 0) {
      w = Math.max(w, minSizePx);
      h = Math.max(h, minSizePx);
    }
    const left = cx - w * 0.5;
    const top = cy - h * 0.5;
    const visible =
      w >= 4 &&
      h >= 4 &&
      left + w > 0 &&
      left < width &&
      top + h > 0 &&
      top < height;
    return {
      left: +left.toFixed(1),
      top: +top.toFixed(1),
      width: +w.toFixed(1),
      height: +h.toFixed(1),
      visible,
    };
  }

  function projectPointBox(worldPos, boxW, boxH) {
    const p = projectPointToScreen(worldPos);
    const halfW = boxW * 0.5;
    const halfH = boxH * 0.5;
    return {
      left: +(p.sx - halfW).toFixed(1),
      top: +(p.sy - halfH).toFixed(1),
      width: boxW,
      height: boxH,
      visible: p.ndcZ >= -1 && p.ndcZ <= 1 && p.sx >= -halfW && p.sx <= width + halfW && p.sy >= -halfH && p.sy <= height + halfH,
    };
  }

  function newsPxRectToWorldCorners(rectPx) {
    const u0 = rectPx.x / NEWS_W;
    const u1 = (rectPx.x + rectPx.w) / NEWS_W;
    const s0 = (rectPx.y / NEWS_TOTAL_H) * PAPER_LEN;
    const s1 = ((rectPx.y + rectPx.h) / NEWS_TOTAL_H) * PAPER_LEN;
    const x0 = PAPER_X_TOP - s0;
    const x1 = PAPER_X_TOP - s1;
    const z0 = PAPER_Z_CENTER + (u0 - 0.5) * PAPER_W;
    const z1 = PAPER_Z_CENTER + (u1 - 0.5) * PAPER_W;
    const y = TABLE_Y + 0.006;
    return [
      new THREE.Vector3(x0, y, z0),
      new THREE.Vector3(x0, y, z1),
      new THREE.Vector3(x1, y, z1),
      new THREE.Vector3(x1, y, z0),
    ];
  }

  function computeHitRects() {
    camera.updateMatrixWorld(true);
    room3D.group.updateMatrixWorld(true);
    kioskRig.group.updateMatrixWorld(true);
    book3D.group.updateMatrixWorld(true);
    act4.group.updateMatrixWorld(true);
    act5.group.updateMatrixWorld(true);

    const rects = {};
    const touchMin = width <= 768 ? 44 : 40;
    const flightReady = !cameraFlight || cameraFlightProgress > 0.72;

    // 1. Act 1 Kiosk
    if (activeStation === 'kiosk' && printMode === 'idle' && flightReady) {
      rects['kiosk-print'] = projectCornersToScreenRect(kioskRig.printButtonCorners, touchMin);
      rects['kiosk-skip-hub'] = projectCornersToScreenRect(kioskRig.skipButtonCorners, touchMin);
      rects['crt-pc'] = projectCornersToScreenRect(room3D.crtHitCorners, touchMin);
    }

    // 2. Act 2 Newspaper
    if (activeStation === 'newspaper' && printMode === 'done' && flightReady) {
      newspaperBundle.buttonRects.forEach((b) => {
        rects[b.id] = projectCornersToScreenRect(newsPxRectToWorldCorners(b), touchMin);
      });
      if (worldScrollSmooth > 0.16 && bookOpenProgress < 0.15) {
        rects['book-peek'] = projectPointBox(
          new THREE.Vector3(BOOK_POS_X - 0.45, BOOK_POS_Y + 0.25, BOOK_POS_Z + 0.75),
          132,
          44
        );
      }
    }

    // 3. Act 3 Book
    const bookState = book3D.getState();
    if (activeStation === 'notebook' && bookOpenProgress >= 0.90 && !bookState.turning && flightReady) {
      const bookHitItems = book3D.getInteractiveHitRects?.() || [];
      bookHitItems.forEach((item) => {
        if (!item?.id || !item.corners) return;
        rects[item.id] = item.visible === false
          ? { left: 0, top: 0, width: 0, height: 0, visible: false }
          : projectCornersToScreenRect(item.corners, touchMin);
      });
      if (width > 768) {
        rects['wads-peek'] = projectPointBox(
          new THREE.Vector3(anchors.peekWadZone.cx, TABLE_Y + 0.18, anchors.peekWadZone.cz),
          144,
          44
        );
      }
    }

    // 4. Act 4 Drafts & Stackable Taped Clipboard Papers
    if (activeStation === 'scrapbook' && flightReady) {
      const act4HitItems = act4.getInteractiveHitRects?.() || [];
      act4HitItems.forEach((item) => {
        if (!item?.id || !item.corners) return;
        rects[item.id] = item.visible === false
          ? { left: 0, top: 0, width: 0, height: 0, visible: false }
          : projectCornersToScreenRect(item.corners, touchMin);
      });
      if (!act4.isUnfoldedOpen?.()) {
        rects['airmail-peek'] = projectPointBox(
          new THREE.Vector3(anchors.airmailPos.x, TABLE_Y + 0.14, anchors.airmailPos.z),
          144,
          44
        );
      }
    }

    // 5. Act 5 Airmail & Résumé + Peeking Printer Loop-Back
    if (activeStation === 'contact' && flightReady) {
      const act5HitItems = act5.getInteractiveHitRects?.() || [];
      act5HitItems.forEach((item) => {
        if (!item?.id || !item.corners) return;
        rects[item.id] = item.visible === false
          ? { left: 0, top: 0, width: 0, height: 0, visible: false }
          : projectCornersToScreenRect(item.corners, touchMin);
      });
      // Always expose the peeking 3D Printer loop-back when visible in Act 5 viewport
      rects['act5-printer-loop'] = projectPointBox(
        new THREE.Vector3(KIOSK_X, 0.85, KIOSK_Z),
        120,
        78
      );
    }

    // 6. Overhead Desk Hub
    if (activeStation === 'hub' && flightReady) {
      const pairs = {
        kiosk: { prop: new THREE.Vector3(KIOSK_X, 0.85, KIOSK_Z), tag: new THREE.Vector3(5.35, 0.04, KIOSK_Z) },
        newspaper: { prop: new THREE.Vector3(-0.45, 0.06, PAPER_Z_CENTER), tag: new THREE.Vector3(-0.45, 0.04, -4.45) },
        notebook: { prop: new THREE.Vector3(BOOK_POS_X - 0.5, 0.18, BOOK_POS_Z), tag: new THREE.Vector3(-5.10, 0.04, -0.15) },
        scrapbook: { prop: new THREE.Vector3(-1.35, 0.14, 3.25), tag: new THREE.Vector3(-4.35, 0.04, 4.55) },
        contact: { prop: new THREE.Vector3(anchors.airmailPos.x, 0.14, anchors.airmailPos.z), tag: new THREE.Vector3(4.35, 0.04, 2.20) },
        'crt-pc': { prop: room3D.crtCenterWorld.clone(), tag: new THREE.Vector3(5.45, 0.04, 3.85) },
      };
      Object.entries(pairs).forEach(([id, pair]) => {
        const pProp = projectPointToScreen(pair.prop);
        const pTag = projectPointToScreen(pair.tag);
        hubTagOffsets[id] = {
          propScreen: [pProp.sx, pProp.sy],
          tagScreen: [pTag.sx, pTag.sy],
          offsetPx: +Math.hypot(pTag.sx - pProp.sx, pTag.sy - pProp.sy).toFixed(1),
        };
        rects[`hub-${id}`] = projectPointBox(pair.prop, 140, 64);
      });
      rects['hub-crt-pc'] = projectCornersToScreenRect(room3D.crtHitCorners, touchMin);
    }

    latestHitRects = rects;
    callbacks.onHitRects?.(rects, { activeStation });
  }

  // ===========================================================================
  // Act 5 Framing, Bounds & Auto-Follow Helpers (Loop-Back + Big Résumé!)
  // ===========================================================================
  function getAct5ViewportMetrics() {
    const aspect = Math.max(0.35, width / Math.max(1, height));
    const narrow = width <= 768;
    const st = act5.getDebugState ? act5.getDebugState() : {};
    const stage = st.resumeStage || 'hidden';
    const unfoldedLike =
      stage === 'sliding' || stage === 'unfoldX' || stage === 'unfoldY' || stage === 'unfolded';

    const fov = unfoldedLike ? (narrow ? 42 : 40) : (narrow ? 44 : 42);
    const tanH = Math.tan(THREE.MathUtils.degToRad(fov / 2));

    let visW;
    if (unfoldedLike) {
      if (narrow) visW = 2.52;
      else if (width >= 1700) visW = 4.35;
      else visW = 3.92; // 2.28 / 3.92 * 1440 = 837.5px (>= 740px), * 1280 = 744.5px (>= 700px)
    } else {
      // Initial Act 5 view centers tilted Envelope (+2.35, +1.15) within ±140px of 720px while Printer peeks upper-left!
      if (narrow) visW = 6.45;
      else if (aspect >= 1.9) visW = 7.45;
      else visW = 7.20;
    }
    const visH = visW / aspect;
    const camY = TABLE_Y + (visH / 2) / tanH;
    return { fov, visW, visH, camY, narrow, unfoldedLike, stage };
  }

  function getAct5WorldBounds() {
    const m = getAct5ViewportMetrics();
    const fallbackBounds = {
      minX: 0.57,
      maxX: 3.53,
      minZ: 2.51,
      maxZ: 4.79,
    };
    const rb = (act5.resumeWorldBounds && act5.resumeWorldBounds()) || fallbackBounds;

    if (m.unfoldedLike) {
      const minX = Math.min(anchors.airmailPos.x - 0.15, rb.minX + m.visH * 0.35);
      const maxX = Math.max(anchors.airmailPos.x + 0.45, rb.maxX - m.visH * 0.32);
      const minZ = anchors.airmailPos.z - 0.20;
      const maxZ = Math.max(anchors.airmailPos.z + 2.40, rb.maxZ - m.visW * 0.34);
      return { minX, maxX, minZ, maxZ, rb, metrics: m };
    }

    return {
      minX: anchors.airmailPos.x - 0.55,
      maxX: anchors.airmailPos.x + 0.95,
      minZ: -1.65,
      maxZ: anchors.airmailPos.z + 0.65,
      rb,
      metrics: m,
    };
  }

  function clampAct5PanOffset(offX, offZ) {
    const b = getAct5WorldBounds();
    const wx = clamp(anchors.airmailPos.x + offX, b.minX, b.maxX);
    const wz = clamp(anchors.airmailPos.z + offZ, b.minZ, b.maxZ);
    return {
      x: wx - anchors.airmailPos.x,
      z: wz - anchors.airmailPos.z,
    };
  }

  function getAct5NamedOffset(targetName) {
    const b = getAct5WorldBounds();
    const m = b.metrics;
    if (targetName === 'resume') {
      // Unfolded Résumé spans Z: [2.51, 4.79], X: [0.57, 3.53] (center +2.05, +3.65)
      const resumeCenterZ = (b.rb.minZ + b.rb.maxZ) * 0.5;
      // On desktop, offset slightly left (-Z) so BOTH full 2.28 Résumé AND open Envelope (+1.15) frame together!
      const desiredZ = m.narrow ? resumeCenterZ : resumeCenterZ - 0.62;
      // Top of tall 2.96 Résumé is +3.53 (+X). Position camera center near upper third:
      const desiredX = b.rb.maxX - m.visH * 0.44;
      return clampAct5PanOffset(desiredX - anchors.airmailPos.x, desiredZ - anchors.airmailPos.z);
    }
    // 'letter' (initial view): keeps tilted Envelope (+2.35, +1.15) centered near 720px (+85px) & Printer peeking upper-left!
    return clampAct5PanOffset(0.18, m.narrow ? -0.35 : -0.42);
  }

  function setAct5FocusTargetInternal(targetName, { instant = false } = {}) {
    const dest = getAct5NamedOffset(targetName);
    act5PanVelX = 0;
    act5PanVelZ = 0;
    if (instant || isReducedMotion() || activeStation !== 'contact') {
      act5CamYCurrent = getAct5ViewportMetrics().camY;
      act5PanOffsetX = dest.x;
      act5PanOffsetZ = dest.z;
      act5GoalOffsetX = null;
      act5GoalOffsetZ = null;
      if (activeStation === 'contact' && !cameraFlight) {
        setCameraImmediate(getStationCameraPose('contact', scrollSmooth));
        requestSingleRender();
      }
      return;
    }
    act5GoalOffsetX = dest.x;
    act5GoalOffsetZ = dest.z;
    startLoop();
  }

  // ===========================================================================
  // Closed 5-Act Spatial Loop Camera Waypoints
  // ===========================================================================
  function getStationCameraPose(stationId, scrollT = 0) {
    const vw = width;
    const vh = height;
    const aspect = Math.max(0.35, vw / Math.max(1, vh));
    const portrait = aspect < 1.0;
    const narrow = vw <= 768;

    if (stationId === 'kiosk') {
      // Act 1 front-on hero camera facing Print Kiosk (3.35, 1.02, -2.20), angled gently ~13 deg from the LEFT/back-wall side (Z < KIOSK_Z)
      // Printer leads squarely & crisply while bigger 1.5x CRT Monitor + framed Manila wall & pegboard peek right!
      if (portrait) {
        return {
          pos: [-2.85, 1.95, -3.55],
          target: [3.35, 1.02, -2.10],
          up: UP_KIOSK,
          fov: 48,
        };
      }
      return {
        pos: [-0.30, 1.50, -2.96],
        target: [3.35, 1.02, -2.06],
        up: UP_KIOSK,
        fov: 38,
      };
    }

    if (stationId === 'newspaper') {
      // Aerial up = (+1, 0, 0): Screen UP = +X, Screen RIGHT = +Z
      // Closer Pass 4A framing: 66.7% of 1440px (960px >= 880px), 72% of 1280px (922px)!
      const fov = 34;
      const tanH = Math.tan(THREE.MathUtils.degToRad(fov / 2));
      let targetPaperPx;
      if (vw >= 1400) targetPaperPx = 960;
      else if (vw >= 1200) targetPaperPx = Math.round(vw * 0.72);
      else if (vw >= 900) targetPaperPx = Math.min(760, vw * 0.72);
      else targetPaperPx = Math.max(270, vw - 24);

      const visW = PAPER_W * (vw / Math.max(220, targetPaperPx));
      const visH = visW / aspect;
      const camY = TABLE_Y + (visH / 2) / tanH;
      const pxPerUnit = vw / visW;

      // Top at scroll=0: Printer mouth & rollers stay connected directly at PAPER_X_TOP (2.89)
      const xViewTopStart = Math.max(PAPER_X_TOP + 0.34, 3.23);
      const tgtXStart = xViewTopStart - visH / 2;

      // Bottom at scroll=1: stops cleanly below StudyQuest (-3.35) so giant angled 3D Book peeks bottom-right
      const bottomWoodUnits = (narrow ? 64 : 96) / pxPerUnit;
      const xViewBotEnd = (PAPER_X_TOP - PAPER_LEN) - bottomWoodUnits;
      const tgtXEnd = Math.min(tgtXStart - 0.05, xViewBotEnd + visH / 2);

      const tgtX = lerp(tgtXStart, tgtXEnd, clamp01(scrollT));
      const tgtZ = narrow ? PAPER_Z_CENTER : lerp(-2.14, -1.86, clamp01(scrollT));

      return {
        pos: [tgtX, camY, tgtZ],
        target: [tgtX, TABLE_Y, tgtZ],
        up: UP_AERIAL,
        fov,
      };
    }

    if (stationId === 'notebook') {
      // Stationary +22.5 deg CW Book: camera.up aligns along bookUp (+cos22.5, 0, +sin22.5)!
      const bx = BOOK_POS_X;
      const bz = BOOK_POS_Z;
      const fov = 44;
      const tanH = Math.tan(THREE.MathUtils.degToRad(fov / 2));

      // bookRight = (-sin22.5, 0, +cos22.5); bookUp = (+cos22.5, 0, +sin22.5)
      const rX = -BOOK_SIN;
      const rZ = BOOK_COS;
      const uX = BOOK_COS;
      const uZ = BOOK_SIN;

      if (narrow) {
        const sideOffset = mobileBookSide === 'right' ? book3D.dims.pageW * 0.5 : -book3D.dims.pageW * 0.5;
        const cx = bx + sideOffset * rX;
        const cz = bz + sideOffset * rZ;
        const needW = 2.28;
        const needH = 3.12;
        const distW = (needW / 2) / (tanH * aspect);
        const distH = (needH / 2) / tanH;
        const camY = BOOK_POS_Y + 0.06 + Math.max(distW, distH);
        return {
          pos: [cx, camY, cz],
          target: [cx, BOOK_POS_Y + 0.05, cz],
          up: UP_BOOK,
          fov,
        };
      }

      // Pass 4A Act 3 Book framing (~81% of 1440px cover spread width, keeping full 3 divider tabs breathing
      // below "Pull for Desk Hub" pill, Newspaper corner left, 3D stamper right, and peeking wad bottom-right!)
      const offRight = 0.18;
      const offUp = 0.16;
      const cx = bx + offRight * rX + offUp * uX;
      const cz = bz + offRight * rZ + offUp * uZ;
      const needW = 5.08;
      const needH = 3.24;
      const distW = (needW / 2) / (tanH * aspect);
      const distH = (needH / 2) / tanH;
      const camY = BOOK_POS_Y + 0.06 + Math.max(distW, distH);
      return {
        pos: [cx, camY, cz],
        target: [cx, BOOK_POS_Y + 0.05, cz],
        up: UP_BOOK,
        fov,
      };
    }

    if (stationId === 'scrapbook') {
      // Act 4: 4 shaking/colliding wads (left) + BIGGER overhanging 3.05x3.75 empty 3D clipboard w/ 4 larger taped papers (right)
      const fov = 44;
      const tanH = Math.tan(THREE.MathUtils.degToRad(fov / 2));
      const needW = narrow ? 5.45 : 6.60;
      const needH = narrow ? 4.65 : 4.48;
      const distW = (needW / 2) / (tanH * aspect);
      const distH = (needH / 2) / tanH;
      const camY = TABLE_Y + 0.05 + Math.max(distW, distH);
      const cx = narrow ? -1.62 : -1.72;
      const cz = narrow ? 3.92 : 3.96;
      return {
        pos: [cx, camY, cz],
        target: [cx, TABLE_Y + 0.04, cz],
        up: UP_AERIAL,
        fov,
      };
    }

    if (stationId === 'contact') {
      const m = getAct5ViewportMetrics();
      const clamped = clampAct5PanOffset(act5PanOffsetX, act5PanOffsetZ);
      const cx = anchors.airmailPos.x + clamped.x;
      const cz = anchors.airmailPos.z + clamped.z;
      const camY = act5CamYCurrent !== null ? act5CamYCurrent : m.camY;
      return {
        pos: [cx, camY, cz],
        target: [cx, TABLE_Y + 0.04, cz],
        up: UP_AERIAL,
        fov: m.fov,
      };
    }

    // Overhead 3D Desk Hub: camera.up = (0, 0, -1) -> Playground LEFT (-X), 5-act loop CENTER, 1.5x CRT + 1.55x Chair RIGHT (+X)!
    const fov = 38;
    const tanH = Math.tan(THREE.MathUtils.degToRad(fov / 2));
    const spanX = narrow ? 25.4 : 25.4;
    const spanZ = narrow ? 16.0 : 16.0;
    const cx = 0.0;
    const cz = 1.05;
    const distW = ((spanX / 2) / (tanH * aspect)) * 1.04;
    const distH = ((spanZ / 2) / (tanH)) * 1.06;
    const camY = Math.max(18.0, distW, distH);
    return {
      pos: [cx, camY, cz],
      target: [cx, 0.0, cz],
      up: UP_HUB,
      fov,
    };
  }

  // ---- Runtime State ----
  let activeStation = 'kiosk';
  let printMode = 'idle';
  let printStage = 'idle';
  let printStartMs = 0;
  let printAerialProgress = 0;
  let frozenSample = false;

  let scrollTarget = 0;
  let scrollSmooth = 0;
  let worldScrollTarget = 0;
  let worldScrollSmooth = 0;
  let worldScrollAnim = null;
  let rewindAnim = null;
  let lastTimelineEmitVal = -1;
  let lastTimelineEmitSpread = 1;
  let lastTimelineEmitStation = 'newspaper';
  let lastTimelineEmitOpen = 0;

  let hoverPrint = false;
  let hoverKioskBtn = null; // null | 'print' | 'skip-hub'
  let hoverCrtPc = false;
  let pointerNDCX = 0;
  let pointerNDCY = 0;
  let smoothPX = 0;
  let smoothPY = 0;
  let smoothTwitch = 0;

  const initialPose = getStationCameraPose('kiosk', 0);
  const camPos = new THREE.Vector3(...initialPose.pos);
  const camTarget = new THREE.Vector3(...initialPose.target);
  const camUp = new THREE.Vector3(...initialPose.up).normalize();
  let camFov = initialPose.fov;

  let cameraFlight = null;
  let cameraFlightProgress = 1;

  const STAGE_IGNITION_END = 0.30;
  const STAGE_EXTRUDE_END = 1.50;
  const STAGE_AERIAL_END = 2.40;
  const REWIND_GLIDE_MS = 1520;
  const REWIND_RETRACT_MS = 1150;

  function lerpPose(poseA, poseB, t) {
    const u = clamp01(t);
    const ux = lerp(poseA.up[0], poseB.up[0], u);
    const uy = lerp(poseA.up[1], poseB.up[1], u);
    const uz = lerp(poseA.up[2], poseB.up[2], u);
    const ul = Math.hypot(ux, uy, uz);
    const up = ul < 1e-6 ? [0, 0, -1] : [ux / ul, uy / ul, uz / ul];
    return {
      pos: [
        lerp(poseA.pos[0], poseB.pos[0], u),
        lerp(poseA.pos[1], poseB.pos[1], u),
        lerp(poseA.pos[2], poseB.pos[2], u),
      ],
      target: [
        lerp(poseA.target[0], poseB.target[0], u),
        lerp(poseA.target[1], poseB.target[1], u),
        lerp(poseA.target[2], poseB.target[2], u),
      ],
      up,
      fov: lerp(poseA.fov, poseB.fov, u),
    };
  }

  function computeWorldTimelinePose(s) {
    const st = evalTimelineState(s);
    if (s <= S_NEWS_END) {
      return getStationCameraPose('newspaper', st.newsT);
    }
    if (s < S_FLIP_END) {
      return lerpPose(
        getStationCameraPose('newspaper', 1.0),
        getStationCameraPose('notebook', 1.0),
        smoothstep(0, 1, st.openProgress)
      );
    }
    if (s <= S_SPREAD3_END) {
      return getStationCameraPose('notebook', 1.0);
    }
    if (s < S_TO_ACT4_END) {
      return lerpPose(
        getStationCameraPose('notebook', 1.0),
        getStationCameraPose('scrapbook', 1.0),
        easeInOutCubic(st.act3to4T)
      );
    }
    if (s <= S_ACT4_END) {
      return getStationCameraPose('scrapbook', 1.0);
    }
    if (s < S_TO_ACT5_END) {
      const a5Dest = getAct5NamedOffset(act5.isResumeOpen ? 'resume' : 'letter');
      const prevOx = act5PanOffsetX;
      const prevOz = act5PanOffsetZ;
      act5PanOffsetX = a5Dest.x;
      act5PanOffsetZ = a5Dest.z;
      const a5Pose = getStationCameraPose('contact', 1.0);
      act5PanOffsetX = prevOx;
      act5PanOffsetZ = prevOz;
      return lerpPose(
        getStationCameraPose('scrapbook', 1.0),
        a5Pose,
        easeInOutCubic(st.act4to5T)
      );
    }
    return getStationCameraPose('contact', 1.0);
  }

  function applyWorldTimeline(s, { emit = true, prevS = null } = {}) {
    const st = evalTimelineState(s);
    scrollSmooth = st.s < S_NEWS_END ? st.newsT : st.s <= S_ACT4_END ? 1.0 : 1.0;

    // 1. Act 4 -> 3 backward transition guarantee: ensure >=1 wad auto-rolls into Act 3 bottom-right peek corner!
    if (prevS !== null && prevS >= 0.78 && st.s < 0.78) {
      act4.ensurePeekWad?.({ peekZone: anchors.peekWadZone });
      act4Active = true;
    }

    // 2. Direct scroll-scrubbed 3D Book cover flip (halts cleanly mid-air at S=0.36!)
    bookOpenAnim = null;
    bookTurnAnim = null;
    bookOpenProgress = st.openProgress;
    if (Math.abs(st.openProgress - lastAppliedOpenProgress) > 1e-4) {
      applyBookOpenProgress(st.openProgress, true);
      lastAppliedOpenProgress = st.openProgress;
    }

    // 3. Direct scroll-scrubbed 40-segment 3D Leaf curls (halts cleanly mid-arch at S=0.515!)
    if (st.s <= S_SPREAD1_END) {
      if (lastAppliedLeafKey !== 'spread:1') {
        book3D.setSpread(1);
        lastAppliedLeafKey = 'spread:1';
      }
    } else if (st.s < S_LEAF1_END) {
      if (typeof book3D.setScrubLeaf === 'function') {
        book3D.setScrubLeaf(1, 2, st.leaf1T);
      } else {
        book3D.setTurnState(1, 2, st.leaf1T);
      }
      lastAppliedLeafKey = `leaf1:${st.leaf1T.toFixed(4)}`;
    } else if (st.s <= S_SPREAD2_END) {
      if (lastAppliedLeafKey !== 'spread:2') {
        book3D.setSpread(2);
        lastAppliedLeafKey = 'spread:2';
      }
    } else if (st.s < S_LEAF2_END) {
      if (typeof book3D.setScrubLeaf === 'function') {
        book3D.setScrubLeaf(2, 3, st.leaf2T);
      } else {
        book3D.setTurnState(2, 3, st.leaf2T);
      }
      lastAppliedLeafKey = `leaf2:${st.leaf2T.toFixed(4)}`;
    } else {
      if (lastAppliedLeafKey !== 'spread:3') {
        book3D.setSpread(3);
        lastAppliedLeafKey = 'spread:3';
      }
    }

    // Keep Act 5 offset anchored to envelope/resume as glide enters Act 5
    const prevStation = activeStation;
    activeStation = st.derivedStation;
    if (prevStation !== 'contact' && activeStation === 'contact') {
      const focusName = act5.isResumeOpen ? 'resume' : 'letter';
      const dest = getAct5NamedOffset(focusName);
      act5PanOffsetX = dest.x;
      act5PanOffsetZ = dest.z;
      act5GoalOffsetX = null;
      act5GoalOffsetZ = null;
      act5PanVelX = 0;
      act5PanVelZ = 0;
      act5CamYCurrent = getAct5ViewportMetrics().camY;
    }

    // 4. Camera follows exact same timeline scalar S!
    setCameraImmediate(computeWorldTimelinePose(st.s));

    // 5. Notify listeners cleanly when meaningful state changes occur
    if (emit) {
      if (Math.abs(st.openProgress - lastTimelineEmitOpen) > 0.005 || (st.openProgress === 0 || st.openProgress === 1) && lastTimelineEmitOpen !== st.openProgress) {
        lastTimelineEmitOpen = st.openProgress;
        callbacks.onBookOpenChange?.(st.openProgress, st.openProgress >= 0.99);
      }
      const inTurn = st.s > S_SPREAD1_END && st.s < S_LEAF1_END || st.s > S_SPREAD2_END && st.s < S_LEAF2_END;
      if (st.derivedSpread !== lastTimelineEmitSpread || inTurn) {
        lastTimelineEmitSpread = st.derivedSpread;
        callbacks.onBookTurnState?.({
          turning: inTurn,
          spread: st.derivedSpread,
          progress: st.s < S_LEAF1_END ? st.leaf1T : st.s < S_LEAF2_END ? st.leaf2T : 1,
        });
      }
      if (st.derivedStation !== lastTimelineEmitStation) {
        const old = lastTimelineEmitStation;
        lastTimelineEmitStation = st.derivedStation;
        if (st.derivedStation === 'scrapbook' && old !== 'scrapbook') {
          act4SettledAfterInteract = false;
        }
        callbacks.onStationChange?.(st.derivedStation, { prevStation: old, fromScroll: true });
      }
      if (Math.abs(st.s - lastTimelineEmitVal) > 0.0004 || st.s === 0 || st.s === 1) {
        lastTimelineEmitVal = st.s;
        callbacks.onWorldScrollChange?.({
          target: +worldScrollTarget.toFixed(4),
          smooth: +st.s.toFixed(4),
          station: st.derivedStation,
          spread: st.derivedSpread,
          segment: st.segment,
          openProgress: +st.openProgress.toFixed(4),
          leaf1T: +st.leaf1T.toFixed(4),
          leaf2T: +st.leaf2T.toFixed(4),
        });
      }
    }
  }

  function animateWorldScrollTo(destS, { durationMs = 760, instant = false } = {}) {
    const clampedDest = clamp01(Number(destS) || 0);
    frozenSample = false;
    cameraFlight = null;
    cameraFlightProgress = 1;
    rewindAnim = null;
    if (printMode !== 'done') {
      printMode = 'done';
      printStage = 'done';
      updateNewspaperMesh(1.0, 1.0, 0);
    }
    const prevS = worldScrollSmooth;
    worldScrollTarget = clampedDest;
    scrollTarget = clamp01(clampedDest / S_NEWS_END);

    if (activeStation === 'hub') {
      // Flying down from Overhead Hub straight onto the timeline bookmark!
      const destStation = evalTimelineState(clampedDest).derivedStation;
      worldScrollSmooth = clampedDest;
      worldScrollAnim = null;
      applyWorldTimeline(clampedDest, { emit: true, prevS });
      activeStation = destStation;
      if (!instant && !isReducedMotion()) {
        startCameraFlight(destStation, durationMs, 'inOut');
        startLoop();
      } else {
        renderFrame(performance.now(), 0.016);
      }
      return;
    }

    if (instant || isReducedMotion() || durationMs <= 0) {
      worldScrollAnim = null;
      worldScrollSmooth = clampedDest;
      applyWorldTimeline(clampedDest, { emit: true, prevS });
      renderFrame(performance.now(), 0.016);
      if (needsContinuousLoop()) startLoop();
      return;
    }

    worldScrollAnim = {
      startMs: performance.now(),
      duration: Math.max(220, durationMs),
      from: worldScrollSmooth,
      to: clampedDest,
    };
    startLoop();
  }

  function setCameraImmediate(pose) {
    camPos.set(...pose.pos);
    camTarget.set(...pose.target);
    if (pose.up) {
      camUp.set(pose.up[0], pose.up[1], pose.up[2]);
      if (camUp.lengthSq() < 1e-6) camUp.set(0, 0, -1);
      camUp.normalize();
    }
    camFov = pose.fov;
    camera.position.copy(camPos);
    camera.up.copy(camUp);
    camera.lookAt(camTarget);
    if (Math.abs(camera.fov - camFov) > 0.02) {
      camera.fov = camFov;
      camera.updateProjectionMatrix();
    }
  }

  function startCameraFlight(toStation, durationMs = 780, easeMode = 'inOut') {
    if (isReducedMotion() || durationMs <= 0) {
      cameraFlight = null;
      cameraFlightProgress = 1;
      setCameraImmediate(getStationCameraPose(toStation, scrollSmooth));
      return;
    }
    cameraFlight = {
      startMs: performance.now(),
      duration: durationMs,
      fromPos: camPos.clone(),
      fromTarget: camTarget.clone(),
      fromUp: camUp.clone().normalize(),
      fromFov: camFov,
      toStation,
      easeMode,
    };
    cameraFlightProgress = 0;
  }

  function needsAct5CameraLoop() {
    if (activeStation !== 'contact') return false;
    if (act5GoalOffsetX !== null || act5GoalOffsetZ !== null) return true;
    if (Math.hypot(act5PanVelX, act5PanVelZ) > 0.004) return true;
    const targetY = getAct5ViewportMetrics().camY;
    if (act5CamYCurrent !== null && Math.abs(act5CamYCurrent - targetY) > 0.003) return true;
    return false;
  }

  function needsContinuousLoop() {
    if (disposed || contextLost || frozenSample || document.hidden) return false;
    if (printMode === 'printing') return true;
    if (rewindAnim) return true;
    if (worldScrollAnim) return true;
    if (cameraFlight) return true;
    if (bookOpenAnim) return true;
    if (bookTurnAnim) return true;
    if (bookStampActive || book3D.isAnimating?.() || book3D.stampAnimActive) return true;
    if (act4Active || act4.isDraggingWad?.() || act4.isDraggingTapedPaper?.()) return true;
    if (act5Active || needsAct5CameraLoop()) return true;

    if (activeStation === 'kiosk' && printMode === 'idle') {
      if (hoverPrint) return true;
      if (
        Math.abs(smoothPX - pointerNDCX) > 0.0008 ||
        Math.abs(smoothPY - pointerNDCY) > 0.0008 ||
        Math.abs(smoothTwitch) > 0.0008
      ) {
        return true;
      }
      return false;
    }

    if (printMode === 'done' && activeStation !== 'hub') {
      if (Math.abs(worldScrollSmooth - worldScrollTarget) > 0.00025) return true;
    }

    if (!isReducedMotion() && (activeStation === 'notebook' || activeStation === 'hub')) {
      return true;
    }

    return false;
  }

  function startLoop() {
    if (rafId || disposed || contextLost || frozenSample || document.hidden) return;
    lastFrameMs = performance.now();
    rafId = requestAnimationFrame(tick);
  }

  function stopLoop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function requestSingleRender() {
    if (disposed || contextLost || document.hidden) return;
    if (!rafId) {
      renderFrame(performance.now(), 0.016);
    }
  }

  // ===========================================================================
  // Render Frame Step
  // ===========================================================================
  const tmpUpVec = new THREE.Vector3();

  function renderFrame(nowMs, dt) {
    if (disposed || contextLost) return;
    const nowSec = nowMs * 0.001;

    hubTapeGroup.visible = activeStation === 'hub';

    // ---- 1A. Natural Return-to-Printer Glide + Connected Paper Retraction ----
    if (rewindAnim) {
      const elapsedMs = Math.max(0, nowMs - rewindAnim.startMs);
      const camU = clamp01(elapsedMs / rewindAnim.durationMs);
      const camE = easeInOutCubic(camU);
      const retractU = clamp01(elapsedMs / rewindAnim.retractMs);
      const retractE = easeInOutCubic(retractU);
      const liftE = clamp01(elapsedMs / 380);

      const destPose = getStationCameraPose('kiosk', 0);
      const curPose = lerpPose(
        {
          pos: rewindAnim.fromPos.toArray(),
          target: rewindAnim.fromTarget.toArray(),
          up: rewindAnim.fromUp.toArray(),
          fov: rewindAnim.fromFov,
        },
        destPose,
        camE
      );
      setCameraImmediate(curPose);

      const nextExtrude = lerp(rewindAnim.fromExtrude, 0.05, retractE);
      const nextFlatten = lerp(rewindAnim.fromFlatten, 0.0, liftE);
      updateNewspaperMesh(nextExtrude, nextFlatten, 0);

      kioskRig.setLedState('rewinding');
      if (retractU < 1) {
        kioskRig.spinRollers(-0.24);
        kioskRig.setVibration(Math.sin(elapsedMs * 0.030) * 0.0014);
      } else {
        kioskRig.setVibration(0);
      }

      // Close book smoothly early in the rewind so desk settles clean
      if (bookOpenProgress > 0.001) {
        bookOpenProgress = lerp(rewindAnim.fromBookOpen, 0, clamp01(elapsedMs / 460));
        applyBookOpenProgress(bookOpenProgress, true);
      }

      if (camU >= 1) {
        rewindAnim = null;
        printMode = 'idle';
        printStage = 'idle';
        printAerialProgress = 0;
        activeStation = 'kiosk';
        worldScrollTarget = 0;
        worldScrollSmooth = 0;
        scrollTarget = 0;
        scrollSmooth = 0;
        bookOpenProgress = 0;
        lastAppliedOpenProgress = 0;
        applyBookOpenProgress(0, true);
        book3D.setSpread(1);
        lastAppliedLeafKey = 'spread:1';
        lastTimelineEmitVal = -1;
        lastTimelineEmitStation = 'kiosk';
        kioskRig.setButtonPress(0);
        kioskRig.setLedState('idle');
        kioskRig.setVibration(0);
        kioskRig.setScreenState({ stage: 'idle', hoverTarget: null });
        updateNewspaperMesh(0.05, 0, 0);
        setCameraImmediate(destPose);
        callbacks.onPrintStageChange?.('idle');
        callbacks.onWorldScrollChange?.({
          target: 0,
          smooth: 0,
          station: 'kiosk',
          spread: 1,
          segment: 'kiosk',
          openProgress: 0,
          leaf1T: 0,
          leaf2T: 0,
        });
        callbacks.onStationChange?.('kiosk', { fromRewind: true });
      }
    } else if (printMode === 'printing') {
      const elapsed = Math.max(0, (nowMs - printStartMs) / 1000);
      const idlePose = getStationCameraPose('kiosk', 0);
      const extrudePose = {
        pos: [0.45, 2.15, KIOSK_Z],
        target: [1.95, 0.22, KIOSK_Z],
        up: [1, 0, 0],
        fov: 36,
      };
      const aerialPose = getStationCameraPose('newspaper', 0);

      kioskRig.setIdleTilt(0, 0);

      if (elapsed < STAGE_IGNITION_END) {
        printAerialProgress = 0;
        if (printStage !== 'ignition') {
          printStage = 'ignition';
          kioskRig.setScreenState({ stage: 'ignition', hoverTarget: null });
          callbacks.onPrintStageChange?.('ignition');
        }
        const t = easeOutCubic(elapsed / STAGE_IGNITION_END);
        kioskRig.setButtonPress(t);
        kioskRig.setLedState('printing');
        kioskRig.setVibration(Math.sin(t * Math.PI) * -0.012);
        kioskRig.spinRollers(0.16);
        updateNewspaperMesh(lerp(0.05, 0.14, t), 0, 0);
        setCameraImmediate(idlePose);
      } else if (elapsed < STAGE_EXTRUDE_END) {
        printAerialProgress = 0;
        if (printStage !== 'extrude') {
          printStage = 'extrude';
          kioskRig.setScreenState({ stage: 'extrude', hoverTarget: null });
          callbacks.onPrintStageChange?.('extrude');
        }
        const t = clamp01((elapsed - STAGE_IGNITION_END) / (STAGE_EXTRUDE_END - STAGE_IGNITION_END));
        const camT = easeInOutCubic(Math.min(1, t * 1.15));
        kioskRig.setButtonPress(lerp(1, 0.25, Math.min(1, t * 2)));
        kioskRig.setLedState('printing');
        kioskRig.setVibration(Math.sin(elapsed * 28) * 0.0018);
        kioskRig.spinRollers(0.26);
        updateNewspaperMesh(lerp(0.14, 1.0, easeOutCubic(t)), 0, 0);
        tmpUpVec.set(
          lerp(idlePose.up[0], extrudePose.up[0], camT),
          lerp(idlePose.up[1], extrudePose.up[1], camT),
          lerp(idlePose.up[2], extrudePose.up[2], camT)
        ).normalize();
        setCameraImmediate({
          pos: [
            lerp(idlePose.pos[0], extrudePose.pos[0], camT),
            lerp(idlePose.pos[1], extrudePose.pos[1], camT),
            lerp(idlePose.pos[2], extrudePose.pos[2], camT),
          ],
          target: [
            lerp(idlePose.target[0], extrudePose.target[0], camT),
            lerp(idlePose.target[1], extrudePose.target[1], camT),
            lerp(idlePose.target[2], extrudePose.target[2], camT),
          ],
          up: tmpUpVec.toArray(),
          fov: lerp(idlePose.fov, extrudePose.fov, camT),
        });
      } else if (elapsed < STAGE_AERIAL_END) {
        if (printStage !== 'aerial') {
          printStage = 'aerial';
          kioskRig.setScreenState({ stage: 'aerial', hoverTarget: null });
          callbacks.onPrintStageChange?.('aerial');
        }
        const t = clamp01((elapsed - STAGE_EXTRUDE_END) / (STAGE_AERIAL_END - STAGE_EXTRUDE_END));
        printAerialProgress = t;
        const camT = easeInOutCubic(t);
        const flatT = easeOutCubic(Math.min(1, t / 0.55));
        kioskRig.setButtonPress(0);
        kioskRig.setLedState('done');
        kioskRig.setVibration(0);
        if (flatT < 1) kioskRig.spinRollers(0.10 * (1 - flatT));
        updateNewspaperMesh(1.0, flatT, 0);
        tmpUpVec.set(
          lerp(extrudePose.up[0], aerialPose.up[0], camT),
          lerp(extrudePose.up[1], aerialPose.up[1], camT),
          lerp(extrudePose.up[2], aerialPose.up[2], camT)
        ).normalize();
        setCameraImmediate({
          pos: [
            lerp(extrudePose.pos[0], aerialPose.pos[0], camT),
            lerp(extrudePose.pos[1], aerialPose.pos[1], camT),
            lerp(extrudePose.pos[2], aerialPose.pos[2], camT),
          ],
          target: [
            lerp(extrudePose.target[0], aerialPose.target[0], camT),
            lerp(extrudePose.target[1], aerialPose.target[1], camT),
            lerp(extrudePose.target[2], aerialPose.target[2], camT),
          ],
          up: tmpUpVec.toArray(),
          fov: lerp(extrudePose.fov, aerialPose.fov, camT),
        });
      } else {
        printMode = 'done';
        printStage = 'done';
        printAerialProgress = 1;
        activeStation = 'newspaper';
        worldScrollTarget = 0;
        worldScrollSmooth = 0;
        scrollTarget = 0;
        scrollSmooth = 0;
        lastAppliedLeafKey = 'spread:1';
        kioskRig.setButtonPress(0);
        kioskRig.setLedState('done');
        kioskRig.setVibration(0);
        updateNewspaperMesh(1.0, 1.0, 0);
        setCameraImmediate(aerialPose);
        if (!frozenSample) {
          callbacks.onPrintStageChange?.('done');
          callbacks.onStationChange?.('newspaper', { fromPrint: true });
          callbacks.onWorldScrollChange?.({
            target: 0,
            smooth: 0,
            station: 'newspaper',
            spread: 1,
            segment: 'newspaper',
            openProgress: 0,
            leaf1T: 0,
            leaf2T: 0,
          });
        }
      }
    } else if (activeStation === 'kiosk' && printMode === 'idle') {
      const dampK = 1 - Math.exp(-9.0 * dt);
      smoothPX = lerp(smoothPX, pointerNDCX, dampK);
      smoothPY = lerp(smoothPY, pointerNDCY, dampK);
      const twTarget = hoverPrint ? 1 : 0;
      smoothTwitch = lerp(smoothTwitch, twTarget, 1 - Math.exp(-12.0 * dt));

      if (!hoverPrint && Math.abs(smoothPX - pointerNDCX) < 0.0008) smoothPX = pointerNDCX;
      if (!hoverPrint && Math.abs(smoothPY - pointerNDCY) < 0.0008) smoothPY = pointerNDCY;
      if (!hoverPrint && Math.abs(smoothTwitch) < 0.0008) smoothTwitch = 0;

      kioskRig.setIdleTilt(-smoothPY * 0.015, smoothPX * 0.032);
      kioskRig.setLedState(hoverPrint ? 'hover' : 'idle');
      const jitter = hoverPrint && !isReducedMotion() ? Math.sin(nowMs * 0.022) * 0.2 + 0.8 : 0;
      updateNewspaperMesh(0.05, 0, smoothTwitch * jitter);
    }

    // ---- 2. Book Open / Close Cover Swing Animation (Stationary Spine!) ----
    if (bookOpenAnim) {
      const u = clamp01((nowMs - bookOpenAnim.startMs) / bookOpenAnim.duration);
      bookOpenProgress = lerp(bookOpenAnim.from, bookOpenAnim.to, u);
      applyBookOpenProgress(bookOpenProgress);
      callbacks.onBookOpenChange?.(bookOpenProgress, bookOpenProgress >= 0.99);
      if (u >= 1) {
        bookOpenProgress = bookOpenAnim.to;
        applyBookOpenProgress(bookOpenProgress);
        bookOpenAnim = null;
        callbacks.onBookOpenChange?.(bookOpenProgress, bookOpenProgress >= 0.99);
      }
    }

    // ---- 3. Book 40-Segment Curved Leaf-Turn Animation (~650ms) ----
    if (bookTurnAnim) {
      const u = clamp01((nowMs - bookTurnAnim.startMs) / bookTurnAnim.duration);
      const eased = easeInOutCubic(u);
      book3D.setTurnState(bookTurnAnim.fromSpread, bookTurnAnim.toSpread, eased);
      callbacks.onBookTurnState?.({
        turning: u < 1,
        spread: bookTurnAnim.toSpread,
        progress: eased,
      });
      if (u >= 1) {
        const dest = bookTurnAnim.toSpread;
        bookTurnAnim = null;
        book3D.setSpread(dest);
        callbacks.onBookTurnState?.({ turning: false, spread: dest, progress: 1 });
      }
    }

    // ---- 3B. Book Stamp-Slam Animation (~240ms burst then 0 FPS sleep) ----
    bookStampActive = Boolean(book3D.update?.(dt, nowMs));

    // ---- 4. Update Act 4 (Wads + Stackable Taped Papers) & Act 5 (Envelope + Résumé) ----
    const allowWadShake =
      !isReducedMotion() &&
      (activeStation === 'notebook' ||
        activeStation === 'hub' ||
        (activeStation === 'scrapbook' && !act4SettledAfterInteract && !act4.isUnfoldedOpen?.()));
    const act4Res = act4.update ? act4.update(dt, nowSec, { activeStation, allowShake: allowWadShake }) : false;
    act4Active = Boolean(act4Res);
    emitAct4WadChange(false);

    const act5Res = act5.update ? act5.update(dt, nowMs) : false;
    act5Active = Boolean(act5Res);

    // ---- 5. Act 5 Camera Pan Glide, Inertia & Zoom Damping ----
    if (activeStation === 'contact') {
      const targetCamY = getAct5ViewportMetrics().camY;
      if (act5CamYCurrent === null || isReducedMotion()) {
        act5CamYCurrent = targetCamY;
      } else {
        act5CamYCurrent = lerp(act5CamYCurrent, targetCamY, 1 - Math.exp(-7.5 * dt));
        if (Math.abs(act5CamYCurrent - targetCamY) < 0.002) act5CamYCurrent = targetCamY;
      }

      if (act5GoalOffsetX !== null && act5GoalOffsetZ !== null) {
        const k = isReducedMotion() ? 1 : 1 - Math.exp(-7.2 * dt);
        act5PanOffsetX = lerp(act5PanOffsetX, act5GoalOffsetX, k);
        act5PanOffsetZ = lerp(act5PanOffsetZ, act5GoalOffsetZ, k);
        if (Math.hypot(act5PanOffsetX - act5GoalOffsetX, act5PanOffsetZ - act5GoalOffsetZ) < 0.003) {
          act5PanOffsetX = act5GoalOffsetX;
          act5PanOffsetZ = act5GoalOffsetZ;
          act5GoalOffsetX = null;
          act5GoalOffsetZ = null;
        }
      } else if (Math.hypot(act5PanVelX, act5PanVelZ) > 0.002) {
        const next = clampAct5PanOffset(
          act5PanOffsetX + act5PanVelX * dt,
          act5PanOffsetZ + act5PanVelZ * dt
        );
        if (Math.abs(next.x - (act5PanOffsetX + act5PanVelX * dt)) > 0.0005) act5PanVelX = 0;
        if (Math.abs(next.z - (act5PanOffsetZ + act5PanVelZ * dt)) > 0.0005) act5PanVelZ = 0;
        act5PanOffsetX = next.x;
        act5PanOffsetZ = next.z;
        const drag = Math.exp(-8.5 * dt);
        act5PanVelX *= drag;
        act5PanVelZ *= drag;
        if (Math.hypot(act5PanVelX, act5PanVelZ) < 0.004) {
          act5PanVelX = 0;
          act5PanVelZ = 0;
        }
      }
    }

    // ---- 6. Smooth Camera Flight OR Direct Unified Scroll-Scrubbed Timeline S ∈ [0, 1] ----
    if (printMode !== 'printing' && !rewindAnim) {
      if (cameraFlight) {
        const u = clamp01((nowMs - cameraFlight.startMs) / cameraFlight.duration);
        cameraFlightProgress = u;
        const e = cameraFlight.easeMode === 'out' ? easeOutCubic(u) : easeInOutCubic(u);
        const destPose =
          cameraFlight.toStation === 'hub'
            ? getStationCameraPose('hub', 0)
            : cameraFlight.toStation === 'kiosk'
              ? getStationCameraPose('kiosk', 0)
              : computeWorldTimelinePose(worldScrollSmooth);
        camPos.set(
          lerp(cameraFlight.fromPos.x, destPose.pos[0], e),
          lerp(cameraFlight.fromPos.y, destPose.pos[1], e),
          lerp(cameraFlight.fromPos.z, destPose.pos[2], e)
        );
        camTarget.set(
          lerp(cameraFlight.fromTarget.x, destPose.target[0], e),
          lerp(cameraFlight.fromTarget.y, destPose.target[1], e),
          lerp(cameraFlight.fromTarget.z, destPose.target[2], e)
        );
        tmpUpVec.set(
          lerp(cameraFlight.fromUp.x, destPose.up[0], e),
          lerp(cameraFlight.fromUp.y, destPose.up[1], e),
          lerp(cameraFlight.fromUp.z, destPose.up[2], e)
        );
        if (tmpUpVec.lengthSq() < 1e-6) tmpUpVec.set(0, 0, -1);
        tmpUpVec.normalize();
        camFov = lerp(cameraFlight.fromFov, destPose.fov, e);
        setCameraImmediate({
          pos: camPos.toArray(),
          target: camTarget.toArray(),
          up: tmpUpVec.toArray(),
          fov: camFov,
        });

        if (u >= 1) {
          cameraFlight = null;
          cameraFlightProgress = 1;
          setCameraImmediate(destPose);
        }
      } else if (printMode === 'done' && activeStation !== 'hub') {
        cameraFlightProgress = 1;
        const prevS = worldScrollSmooth;
        if (worldScrollAnim) {
          const u = clamp01((nowMs - worldScrollAnim.startMs) / worldScrollAnim.duration);
          const e = easeInOutCubic(u);
          worldScrollSmooth = lerp(worldScrollAnim.from, worldScrollAnim.to, e);
          if (u >= 1) {
            worldScrollSmooth = worldScrollAnim.to;
            worldScrollAnim = null;
          }
        } else if (isReducedMotion()) {
          worldScrollSmooth = worldScrollTarget;
        } else {
          worldScrollSmooth = lerp(worldScrollSmooth, worldScrollTarget, 1 - Math.exp(-12.5 * dt));
          if (Math.abs(worldScrollSmooth - worldScrollTarget) < 0.00025) {
            worldScrollSmooth = worldScrollTarget;
          }
        }
        applyWorldTimeline(worldScrollSmooth, { emit: true, prevS });
      } else {
        cameraFlightProgress = 1;
        setCameraImmediate(getStationCameraPose(activeStation, scrollSmooth));
      }
    }

    // ---- 7. Track Warm Overhead Lamp Gently Over Active Desk Focal Zone ----
    deskLamp.position.set(camTarget.x + 0.6, 6.8, camTarget.z - 0.6);
    deskLamp.target.position.set(camTarget.x, 0, camTarget.z);
    deskLamp.target.updateMatrixWorld();

    // ---- 8. Render Scene + Sync Invisible Accessible Hit-Rects ----
    renderer.render(scene, camera);
    computeHitRects();
  }

  function tick(nowMs) {
    rafId = null;
    if (disposed || contextLost || frozenSample || document.hidden) return;
    const dt = Math.min(1 / 30, Math.max(0.001, (nowMs - lastFrameMs) / 1000));
    lastFrameMs = nowMs;
    renderFrame(nowMs, dt);
    if (needsContinuousLoop()) {
      rafId = requestAnimationFrame(tick);
    }
  }

  // ===========================================================================
  // Unified 3D UV Raycast Router (Scratch Foil + Taped Papers + Wads + Books + Envelope + CRT)
  // ===========================================================================
  const raycaster = new THREE.Raycaster();
  const pointerVec = new THREE.Vector2();
  const cachedRect = { left: 0, top: 0, width: 1, height: 1 };

  let activePointerMode = null; // null | 'newspaper-scratch' | 'act4-drag' | 'act5-pan'
  let activeScratchFoil = null;
  let activePointerId = null;
  let suppressNextCanvasClick = false;
  let act5Drag = null;

  function updateCachedCanvasRect() {
    const r = canvas.getBoundingClientRect();
    cachedRect.left = r.left;
    cachedRect.top = r.top;
    cachedRect.width = Math.max(1, r.width);
    cachedRect.height = Math.max(1, r.height);
  }

  function setRaycasterFromEvent(e) {
    const nx = ((e.clientX - cachedRect.left) / cachedRect.width) * 2 - 1;
    const ny = -(((e.clientY - cachedRect.top) / cachedRect.height) * 2 - 1);
    pointerVec.set(nx, ny);
    raycaster.setFromCamera(pointerVec, camera);
    return { nx, ny };
  }

  function isObjectChainVisible(obj) {
    let cur = obj;
    while (cur) {
      if (cur.visible === false) return false;
      cur = cur.parent;
    }
    return true;
  }

  function intersectVisibleTargets(targets) {
    if (!targets || targets.length === 0) return [];
    const hits = raycaster.intersectObjects(targets.map((t) => t.mesh), false);
    return hits.filter((h) => isObjectChainVisible(h.object));
  }

  function getRaycastTargetsForCurrentStation() {
    if (activeStation === 'kiosk' && printMode === 'idle') {
      return [
        ...kioskRig.clickTargets.map((m) => ({ mesh: m, propId: 'kiosk' })),
        ...room3D.clickTargets.crtPc.map((m) => ({ mesh: m, propId: 'crt-pc' })),
      ];
    }
    if (activeStation === 'newspaper') {
      return [
        { mesh: paperTopMesh, propId: 'newspaper', half: 'top' },
        { mesh: paperBotMesh, propId: 'newspaper', half: 'bot' },
        ...book3D.clickTargets.map((m) => ({ mesh: m, propId: 'notebook' })),
      ];
    }
    if (activeStation === 'notebook') {
      return [
        ...book3D.clickTargets.map((m) => ({ mesh: m, propId: 'notebook' })),
        ...(book3D.bookmarkTabMeshes || []).map((m) => ({ mesh: m, propId: 'notebook', part: 'bookmark' })),
        ...(act4.clipboardClickMeshes || []).map((m) => ({ mesh: m, propId: 'scrapbook', part: 'clipboard' })),
        ...(act4.tapedPaperCardMeshes || []).map((m) => ({ mesh: m, propId: 'scrapbook', part: 'clipboard' })),
        ...(act4.wadClickMeshes || []).map((m) => ({
          mesh: m,
          propId: 'scrapbook',
          wadId: m.userData?.wadId || null,
        })),
      ];
    }
    if (activeStation === 'scrapbook') {
      const list = [
        ...(act4.tapedPaperCardMeshes || []).map((m) => ({
          mesh: m,
          propId: 'taped-paper',
          paperId: m.userData?.paperId || null,
        })),
        ...(act4.wadClickMeshes || []).map((m) => ({
          mesh: m,
          propId: 'scrapbook',
          wadId: m.userData?.wadId || null,
        })),
        ...(act4.unfoldedSheetMesh ? [{ mesh: act4.unfoldedSheetMesh, propId: 'unfolded-sheet' }] : []),
        ...(act5.envelopeClickMeshes || []).map((m) => ({
          mesh: m,
          propId: 'contact',
          part: 'envelope',
        })),
      ];
      return list;
    }
    if (activeStation === 'contact') {
      const a5Stage = act5.getDebugState?.()?.resumeStage || 'hidden';
      const targets = [];
      if (a5Stage !== 'hidden') {
        (act5.resumeClickMeshes || []).forEach((m) => {
          targets.push({ mesh: m, propId: 'contact', part: 'resume' });
        });
      }
      (act5.envelopeClickMeshes || []).forEach((m) => {
        targets.push({ mesh: m, propId: 'contact', part: 'envelope' });
      });
      // Peeking 3D Print Kiosk closes the physical loop back to Act 1!
      kioskRig.clickTargets.forEach((m) => {
        targets.push({ mesh: m, propId: 'kiosk', part: 'printer-loop' });
      });
      return targets;
    }
    if (activeStation === 'hub') {
      return [
        ...kioskRig.clickTargets.map((m) => ({ mesh: m, propId: 'kiosk' })),
        { mesh: paperTopMesh, propId: 'newspaper', half: 'top' },
        { mesh: paperBotMesh, propId: 'newspaper', half: 'bot' },
        ...book3D.clickTargets.map((m) => ({ mesh: m, propId: 'notebook' })),
        ...(act4.tapedPaperCardMeshes || []).map((m) => ({ mesh: m, propId: 'scrapbook' })),
        ...(act4.wadClickMeshes || []).map((m) => ({
          mesh: m,
          propId: 'scrapbook',
          wadId: m.userData?.wadId || null,
        })),
        ...(act4.clipboardClickMeshes || []).map((m) => ({ mesh: m, propId: 'scrapbook' })),
        ...(act5.envelopeClickMeshes || []).map((m) => ({ mesh: m, propId: 'contact', part: 'envelope' })),
        ...(act5.resumeClickMeshes || []).map((m) => ({ mesh: m, propId: 'contact', part: 'resume' })),
        ...room3D.clickTargets.crtPc.map((m) => ({ mesh: m, propId: 'crt-pc' })),
        ...hubTapeGroup.children.map((m) => ({ mesh: m, propId: m.userData?.propId })),
      ];
    }
    return [];
  }

  let activePointerFromOverlay = false;

  function startPointerDown(e) {
    if (disposed || contextLost || printMode === 'printing') return false;
    if (e.button !== undefined && e.button !== 0) return false;

    const fromCanvas = e.target === canvas;
    const fromDragTarget = Boolean(e.target?.closest?.('[data-3d-drag]'));
    const fromContactHit = activeStation === 'contact' && Boolean(e.target?.closest?.('.hit-target'));
    if (!fromCanvas && !fromDragTarget && !fromContactHit) return false;

    activePointerFromOverlay = !fromCanvas;
    updateCachedCanvasRect();
    setRaycasterFromEvent(e);

    // 1. Act 2 Live 3D UV Scratch-Off Foil
    if (activeStation === 'newspaper' && !cameraFlight && fromCanvas) {
      const hits = raycaster.intersectObjects([paperTopMesh, paperBotMesh], false);
      if (hits.length > 0 && hits[0].uv) {
        const half = hits[0].object === paperBotMesh ? 'bot' : 'top';
        const hitInfo = newspaperBundle.hitTestUV(half, hits[0].uv);
        if (hitInfo?.type === 'foil') {
          activePointerMode = 'newspaper-scratch';
          activeScratchFoil = hitInfo.foil;
          activePointerId = e.pointerId;
          suppressNextCanvasClick = true;
          newspaperBundle.scratchAtGlobalPx(activeScratchFoil, hitInfo.px, hitInfo.py, true);
          requestSingleRender();
          canvas.style.cursor = 'crosshair';
          try { canvas.setPointerCapture(e.pointerId); } catch {}
          return true;
        }
      }
    }

    // 2. Act 4 3D Wad & Stackable Taped Paper Drag / Click
    if (activeStation === 'scrapbook' && !cameraFlight && act4.onPointerDown && (fromCanvas || fromDragTarget)) {
      const res = act4.onPointerDown(raycaster, e.clientX, e.clientY, activeStation);
      if (res && res.handled) {
        activePointerMode = 'act4-drag';
        activePointerId = e.pointerId;
        act4SettledAfterInteract = true;
        if (fromCanvas) {
          suppressNextCanvasClick = true;
          try { canvas.setPointerCapture(e.pointerId); } catch {}
        }
        canvas.style.cursor = res.cursor || 'grabbing';
        act4Active = true;
        startLoop();
        return true;
      }
    }

    // 3. Act 5 Free-Grab 3D Camera Panning
    if (activeStation === 'contact' && !cameraFlight && (fromCanvas || fromContactHit)) {
      act5PanVelX = 0;
      act5PanVelZ = 0;
      act5GoalOffsetX = null;
      act5GoalOffsetZ = null;
      act5Drag = {
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        lastX: e.clientX,
        lastY: e.clientY,
        lastMs: performance.now(),
        moved: false,
        vx: 0,
        vz: 0,
      };
      activePointerId = e.pointerId;
      if (fromCanvas) {
        try { canvas.setPointerCapture(e.pointerId); } catch {}
      }
      return false;
    }

    return false;
  }

  function onPointerDown(e) {
    startPointerDown(e);
  }

  function onPointerMove(e) {
    if (disposed || contextLost) return;
    if (e.target && e.target !== canvas && !e.target.closest?.('.hit-target, #world-hit-layer')) {
      return;
    }

    updateCachedCanvasRect();
    const { nx, ny } = setRaycasterFromEvent(e);

    // 1. Active Act 2 UV Scratching
    if (activePointerMode === 'newspaper-scratch' && activeScratchFoil) {
      const mesh = activeScratchFoil.rect.half === 'bot' ? paperBotMesh : paperTopMesh;
      const hits = raycaster.intersectObject(mesh, false);
      if (hits.length > 0 && hits[0].uv) {
        const pt = newspaperBundle.uvToGlobalPx(activeScratchFoil.rect.half, hits[0].uv);
        if (pt) {
          newspaperBundle.scratchAtGlobalPx(activeScratchFoil, pt.px, pt.py, false);
          requestSingleRender();
        }
      }
      return;
    }

    // 2. Active Act 4 Wad / Taped Paper Drag
    if (activePointerMode === 'act4-drag' && act4.onPointerMove) {
      if (activePointerFromOverlay && act4.isDraggingAny?.()) {
        // Capture once dragging starts on an overlay [data-3d-drag] target
        if (activePointerId !== null) {
          try { canvas.setPointerCapture(activePointerId); } catch {}
        }
      }
      act4.onPointerMove(raycaster, e.clientX, e.clientY);
      act4Active = true;
      startLoop();
      return;
    }

    // 3. Active Act 5 Free-Grab Panning
    if (act5Drag && (activePointerId === null || e.pointerId === act5Drag.pointerId)) {
      const totalDist = Math.hypot(e.clientX - act5Drag.startX, e.clientY - act5Drag.startY);
      if (!act5Drag.moved && totalDist >= 6) {
        act5Drag.moved = true;
        activePointerMode = 'act5-pan';
        suppressNextCanvasClick = true;
        if (activePointerFromOverlay && activePointerId !== null) {
          try { canvas.setPointerCapture(activePointerId); } catch {}
        }
        canvas.style.cursor = 'grabbing';
      }
      if (act5Drag.moved) {
        const now = performance.now();
        const dxPx = e.clientX - act5Drag.lastX;
        const dyPx = e.clientY - act5Drag.lastY;
        const dtSec = Math.max(0.008, (now - act5Drag.lastMs) / 1000);

        const m = getAct5ViewportMetrics();
        const worldPerPxZ = m.visW / Math.max(1, width);
        const worldPerPxX = m.visH / Math.max(1, height);
        // Up = +X, Right = +Z: dragging mouse right (+dxPx) drags content right so camera moves -Z; dragging down (+dyPx) moves camera +X
        const dWorldZ = -dxPx * worldPerPxZ;
        const dWorldX = dyPx * worldPerPxX;

        const next = clampAct5PanOffset(act5PanOffsetX + dWorldX, act5PanOffsetZ + dWorldZ);
        act5PanOffsetX = next.x;
        act5PanOffsetZ = next.z;

        const instVx = clamp(dWorldX / dtSec, -10, 10);
        const instVz = clamp(dWorldZ / dtSec, -10, 10);
        act5Drag.vx = lerp(act5Drag.vx, instVx, 0.55);
        act5Drag.vz = lerp(act5Drag.vz, instVz, 0.55);
        act5Drag.lastX = e.clientX;
        act5Drag.lastY = e.clientY;
        act5Drag.lastMs = now;

        setCameraImmediate(getStationCameraPose('contact', scrollSmooth));
        renderFrame(now, 0.016);
        startLoop();
        return;
      }
    }

    // 4. Kiosk Idle Parallax + UV Button Hover Highlight + CRT Hover
    if (activeStation === 'kiosk' && printMode === 'idle') {
      pointerNDCX = clamp(nx, -1, 1);
      pointerNDCY = clamp(ny, -1, 1);
      if (!isReducedMotion()) startLoop();

      const kHits = raycaster.intersectObjects([kioskRig.glassMesh, kioskRig.pressButton], false);
      let nextHover = null;
      if (kHits.length > 0) {
        if (kHits[0].object === kioskRig.pressButton) {
          nextHover = 'print';
        } else if (kHits[0].uv) {
          nextHover = kioskRig.hitTestGlassUV(kHits[0].uv);
        }
      }
      const btnHover = nextHover === 'print' || nextHover === 'skip-hub' ? nextHover : null;
      if (btnHover !== hoverKioskBtn) {
        hoverKioskBtn = btnHover;
        kioskRig.setScreenState({ stage: 'idle', hoverTarget: btnHover });
        hoverPrint = btnHover === 'print';
      }

      const crtHits = raycaster.intersectObjects(room3D.clickTargets.crtPc, false);
      const nextCrt = crtHits.length > 0 && kHits.length === 0;
      if (nextCrt !== hoverCrtPc) {
        hoverCrtPc = nextCrt;
        room3D.setCrtHover(hoverCrtPc);
      }
    }

    // 5. Newspaper UV Pill Hover
    if (activeStation === 'newspaper' && printMode === 'done') {
      const hits = raycaster.intersectObjects([paperTopMesh, paperBotMesh], false);
      if (hits.length > 0 && hits[0].uv) {
        const half = hits[0].object === paperBotMesh ? 'bot' : 'top';
        const hitInfo = newspaperBundle.hitTestUV(half, hits[0].uv);
        const nextBtn = hitInfo?.type === 'button' ? hitInfo.button.id : null;
        if (newspaperBundle.setHoveredButton(nextBtn)) requestSingleRender();
        canvas.style.cursor =
          hitInfo?.type === 'button' ? 'pointer' : hitInfo?.type === 'foil' ? 'crosshair' : 'default';
        return;
      }
      if (newspaperBundle.setHoveredButton(null)) requestSingleRender();
    }

    // 6. Hub CRT Hover
    if (activeStation === 'hub') {
      const crtHits = raycaster.intersectObjects(room3D.clickTargets.crtPc, false);
      const nextCrt = crtHits.length > 0;
      if (nextCrt !== hoverCrtPc) {
        hoverCrtPc = nextCrt;
        room3D.setCrtHover(hoverCrtPc);
      }
    }

    // 7. Generic Hover Cursor
    if (activeStation === 'contact') {
      const st = act5.getDebugState ? act5.getDebugState() : {};
      if (st.resumeStage === 'unfolded') {
        canvas.style.cursor = 'grab';
        return;
      }
    }

    const targets = getRaycastTargetsForCurrentStation();
    const hits = intersectVisibleTargets(targets);
    if (hits.length > 0) {
      canvas.style.cursor = activeStation === 'scrapbook' ? 'grab' : 'pointer';
    } else {
      canvas.style.cursor = 'default';
    }
  }

  function finishPointerInteraction(e) {
    if (disposed || contextLost) return;

    if (activePointerMode === 'newspaper-scratch') {
      newspaperBundle.endScratchPaths();
      activeScratchFoil = null;
      activePointerMode = null;
      try { if (activePointerId !== null) canvas.releasePointerCapture(activePointerId); } catch {}
      activePointerId = null;
      activePointerFromOverlay = false;
      canvas.style.cursor = 'default';
      requestSingleRender();
      return;
    }

    if (activePointerMode === 'act4-drag') {
      // If pointer started over a [data-3d-drag] hit-target and moved < 7px, let the hit-target's click handler open it
      const wasOverlayTap =
        activePointerFromOverlay &&
        !act4.isDraggingTapedPaper?.() &&
        Math.hypot((e.clientX || 0) - 0, 0) >= 0;
      if (activePointerFromOverlay) {
        // Only run onPointerUp cleanly; if it didn't drag, clear internal drag cleanly
        act4.onPointerUp?.(e.clientX, e.clientY);
      } else {
        act4.onPointerUp?.(e.clientX, e.clientY);
      }
      void wasOverlayTap;
      try { if (activePointerId !== null) canvas.releasePointerCapture(activePointerId); } catch {}
      activePointerMode = null;
      activePointerId = null;
      activePointerFromOverlay = false;
      canvas.style.cursor = 'default';
      act4Active = true;
      startLoop();
      return;
    }

    if (act5Drag) {
      const wasMoved = act5Drag.moved;
      const stale = performance.now() - act5Drag.lastMs > 80;
      try { if (activePointerId !== null) canvas.releasePointerCapture(activePointerId); } catch {}
      if (wasMoved && !stale && !isReducedMotion()) {
        act5PanVelX = clamp(act5Drag.vx, -6.5, 6.5);
        act5PanVelZ = clamp(act5Drag.vz, -6.5, 6.5);
        startLoop();
      } else {
        act5PanVelX = 0;
        act5PanVelZ = 0;
      }
      act5Drag = null;
      activePointerMode = null;
      activePointerId = null;
      activePointerFromOverlay = false;
      canvas.style.cursor = activeStation === 'contact' ? 'grab' : 'default';
    }
  }

  function onCanvasClick(e) {
    if (disposed || contextLost || printMode === 'printing') return;
    if (suppressNextCanvasClick) {
      suppressNextCanvasClick = false;
      return;
    }

    updateCachedCanvasRect();
    setRaycasterFromEvent(e);

    // 1. Act 1 Kiosk UV click routing
    if (activeStation === 'kiosk' && printMode === 'idle') {
      const kHits = raycaster.intersectObjects(kioskRig.clickTargets, false);
      if (kHits.length > 0) {
        if (kHits[0].object === kioskRig.glassMesh && kHits[0].uv) {
          const zone = kioskRig.hitTestGlassUV(kHits[0].uv);
          if (zone === 'skip-hub') {
            controller.goToStation('hub');
            return;
          }
        }
        controller.triggerPrint();
        return;
      }
      const crtHits = raycaster.intersectObjects(room3D.clickTargets.crtPc, false);
      if (crtHits.length > 0) {
        callbacks.onPropClick?.('crt-pc', { href: EXPLORE_CRT.href, fromStation: activeStation });
        return;
      }
    }

    // 2. Act 2 Newspaper UV click routing (pill buttons + peeking Book)
    if (activeStation === 'newspaper' && printMode === 'done') {
      const nHits = raycaster.intersectObjects([paperTopMesh, paperBotMesh], false);
      if (nHits.length > 0 && nHits[0].uv) {
        const half = nHits[0].object === paperBotMesh ? 'bot' : 'top';
        const hitInfo = newspaperBundle.hitTestUV(half, nHits[0].uv);
        if (hitInfo?.type === 'button') {
          const btn = hitInfo.button;
          if (btn.kind === 'reveal') {
            newspaperBundle.revealProject(btn.projectId);
            requestSingleRender();
          } else if (btn.url) {
            callbacks.onLinkClick?.({ url: btn.url, newTab: Boolean(btn.newTab) });
          }
          return;
        }
      }
    }

    // 3. Act 3 Book UV click routing (Bookmark tabs, Passport seals, Diary rows, Dog-ear curls)
    if (activeStation === 'notebook' && !cameraFlight && bookOpenProgress >= 0.82) {
      const bTargets = [
        ...(book3D.bookmarkTabMeshes || []),
        ...book3D.clickTargets,
      ];
      const bHits = raycaster.intersectObjects(bTargets, false).filter((h) => isObjectChainVisible(h.object));
      if (bHits.length > 0 && book3D.handleRaycastClick) {
        const res = book3D.handleRaycastClick(bHits[0]);
        if (res) {
          bookStampActive = Boolean(book3D.isAnimating?.() || book3D.stampAnimActive);
          if (bookStampActive) startLoop();
          else requestSingleRender();
          return;
        }
      }
    }

    // 4. Act 4 Unfolded Sheet / Taped Paper / Empty Desk Click
    if (activeStation === 'scrapbook' && !cameraFlight) {
      if (act4.isUnfoldedOpen?.()) {
        const sTargets = act4.unfoldedSheetMesh ? [act4.unfoldedSheetMesh] : [];
        const sHits = raycaster
          .intersectObjects(sTargets, false)
          .filter((h) => isObjectChainVisible(h.object));
        if (sHits.length > 0 && act4.handleRaycastClick) {
          act4.handleRaycastClick(sHits[0]);
          requestSingleRender();
          return;
        }
        controller.closeWad3D();
        return;
      }
    }

    // 5. Act 5 Envelope Stationery UV Click + Peeking Printer Loop-Back
    if (activeStation === 'contact' && !cameraFlight) {
      const a5Hits = raycaster
        .intersectObjects([...(act5.envelopeClickMeshes || []), ...(act5.resumeClickMeshes || [])], false)
        .filter((h) => isObjectChainVisible(h.object));
      if (a5Hits.length > 0 && act5.handleRaycastClick) {
        const handled = act5.handleRaycastClick(a5Hits[0]);
        if (handled) {
          requestSingleRender();
          return;
        }
      }
    }

    // 6. Generic landmark / Hub / Printer loop-back routing
    const targets = getRaycastTargetsForCurrentStation();
    if (targets.length === 0) return;

    const hits = intersectVisibleTargets(targets);
    if (hits.length === 0) return;

    const hitMesh = hits[0].object;
    const match = targets.find((t) => t.mesh === hitMesh);
    if (!match) return;

    callbacks.onPropClick?.(match.propId, {
      wadId: match.wadId || null,
      paperId: match.paperId || null,
      part: match.part || null,
      href: match.propId === 'crt-pc' ? EXPLORE_CRT.href : null,
      fromStation: activeStation,
    });
  }

  function syncViewportSize() {
    if (disposed || contextLost) return;
    const curW = Math.max(1, canvas.parentElement?.clientWidth || window.innerWidth || 1280);
    const curH = Math.max(1, canvas.parentElement?.clientHeight || window.innerHeight || 800);
    if (curW !== width || curH !== height) {
      resize();
    }
  }

  function resize() {
    if (disposed || contextLost) return;
    width = Math.max(1, canvas.parentElement?.clientWidth || window.innerWidth || 1280);
    height = Math.max(1, canvas.parentElement?.clientHeight || window.innerHeight || 800);
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    updateCachedCanvasRect();
    act5CamYCurrent = getAct5ViewportMetrics().camY;
    renderFrame(performance.now(), 0.016);
    if (needsContinuousLoop()) startLoop();
  }

  function onContextLost(e) {
    e.preventDefault();
    contextLost = true;
    stopLoop();
    callbacks.onFallbackRequired?.('webgl-context-lost');
  }

  function onVisibilityChange() {
    if (document.hidden) {
      stopLoop();
    } else if (!disposed && !contextLost && !frozenSample) {
      renderFrame(performance.now(), 0.016);
      if (needsContinuousLoop()) startLoop();
    }
  }

  function onReducedMotionChange() {
    if (isReducedMotion()) {
      act4.update?.(0.016, 0, { activeStation, allowShake: false });
      if (!cameraFlight && !bookOpenAnim && !bookTurnAnim && printMode !== 'printing') {
        stopLoop();
        renderFrame(performance.now(), 0.016);
      }
    } else if (needsContinuousLoop()) {
      startLoop();
    }
  }

  window.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', finishPointerInteraction);
  window.addEventListener('pointercancel', finishPointerInteraction);
  canvas.addEventListener('click', onCanvasClick);
  canvas.addEventListener('webglcontextlost', onContextLost, false);
  window.addEventListener('resize', resize);
  const resizeObs =
    typeof ResizeObserver === 'function'
      ? new ResizeObserver(() => resize())
      : null;
  resizeObs?.observe(canvas.parentElement || canvas);
  document.addEventListener('visibilitychange', onVisibilityChange);
  reducedMotionQuery.addEventListener?.('change', onReducedMotionChange);

  // ===========================================================================
  // Public Controller API (Pass 2 + Pass 3 + Pass 4A Unified Timeline Contracts)
  // ===========================================================================
  const controller = {
    triggerPrint() {
      if (disposed || contextLost) return false;
      frozenSample = false;
      cameraFlight = null;
      worldScrollAnim = null;
      rewindAnim = null;
      cameraFlightProgress = 1;

      if (isReducedMotion()) {
        this.skipPrintAnimation();
        return true;
      }

      if (activeStation !== 'kiosk') {
        activeStation = 'kiosk';
        setCameraImmediate(getStationCameraPose('kiosk', 0));
      }
      printMode = 'printing';
      printStage = 'none';
      printAerialProgress = 0;
      printStartMs = performance.now();
      startLoop();
      return true;
    },

    triggerReturnToPrinter({ instant = false } = {}) {
      if (disposed || contextLost) return false;
      frozenSample = false;
      cameraFlight = null;
      worldScrollAnim = null;
      bookOpenAnim = null;
      bookTurnAnim = null;
      act5GoalOffsetX = null;
      act5GoalOffsetZ = null;
      act5PanVelX = 0;
      act5PanVelZ = 0;

      if (act5.isResumeOpen || (act5.getDebugState?.()?.resumeStage || 'hidden') !== 'hidden') {
        act5.refoldResume?.({ instant: true });
      }
      if (act4.isUnfoldedOpen?.()) {
        act4.closeWadSheet?.({ instant: true });
        emitAct4WadChange(true);
      }

      if (instant || isReducedMotion()) {
        rewindAnim = null;
        printMode = 'idle';
        printStage = 'idle';
        printAerialProgress = 0;
        activeStation = 'kiosk';
        worldScrollTarget = 0;
        worldScrollSmooth = 0;
        scrollTarget = 0;
        scrollSmooth = 0;
        bookOpenProgress = 0;
        lastAppliedOpenProgress = 0;
        applyBookOpenProgress(0, true);
        book3D.setSpread(1);
        lastAppliedLeafKey = 'spread:1';
        lastTimelineEmitVal = -1;
        lastTimelineEmitStation = 'kiosk';
        kioskRig.setButtonPress(0);
        kioskRig.setLedState('idle');
        kioskRig.setVibration(0);
        kioskRig.setScreenState({ stage: 'idle', hoverTarget: null });
        updateNewspaperMesh(0.05, 0, 0);
        setCameraImmediate(getStationCameraPose('kiosk', 0));
        renderFrame(performance.now(), 0.016);
        callbacks.onPrintStageChange?.('idle');
        callbacks.onWorldScrollChange?.({
          target: 0,
          smooth: 0,
          station: 'kiosk',
          spread: 1,
          segment: 'kiosk',
          openProgress: 0,
          leaf1T: 0,
          leaf2T: 0,
        });
        callbacks.onStationChange?.('kiosk', { fromRewind: true, instant: true });
        return true;
      }

      rewindAnim = {
        startMs: performance.now(),
        durationMs: REWIND_GLIDE_MS,
        retractMs: REWIND_RETRACT_MS,
        fromPos: camPos.clone(),
        fromTarget: camTarget.clone(),
        fromUp: camUp.clone().normalize(),
        fromFov: camFov,
        fromExtrude: Math.max(0.05, currentExtrudeAmt),
        fromFlatten: currentFlattenAmt,
        fromBookOpen: bookOpenProgress,
      };
      kioskRig.setScreenState({ stage: 'rewinding', hoverTarget: null });
      kioskRig.setLedState('rewinding');
      callbacks.onPrintStageChange?.('rewinding');
      startLoop();
      return true;
    },

    isRewinding() {
      return Boolean(rewindAnim);
    },

    setWorldScroll(s, { instant = false, durationMs = 0 } = {}) {
      if (disposed || contextLost || rewindAnim) return;
      const nextTarget = clamp01(Number(s) || 0);
      frozenSample = false;
      cameraFlight = null;
      cameraFlightProgress = 1;

      if (printMode !== 'done') {
        printMode = 'done';
        printStage = 'done';
        updateNewspaperMesh(1.0, 1.0, 0);
      }

      if (activeStation === 'hub') {
        animateWorldScrollTo(nextTarget, { durationMs: durationMs || 720, instant });
        return;
      }

      if (durationMs > 0 && !instant && !isReducedMotion()) {
        animateWorldScrollTo(nextTarget, { durationMs, instant: false });
        return;
      }

      worldScrollAnim = null;
      const prevS = worldScrollSmooth;
      worldScrollTarget = nextTarget;
      scrollTarget = clamp01(nextTarget / S_NEWS_END);

      if (instant || isReducedMotion()) {
        worldScrollSmooth = nextTarget;
        applyWorldTimeline(nextTarget, { emit: true, prevS });
        renderFrame(performance.now(), 0.016);
        if (needsContinuousLoop()) startLoop();
        return;
      }

      startLoop();
    },

    getWorldScroll() {
      const st = evalTimelineState(worldScrollSmooth);
      return {
        target: +worldScrollTarget.toFixed(4),
        smooth: +worldScrollSmooth.toFixed(4),
        segment: st.segment,
        station: activeStation,
        spread: st.derivedSpread,
        openProgress: +st.openProgress.toFixed(4),
        leaf1T: +st.leaf1T.toFixed(4),
        leaf2T: +st.leaf2T.toFixed(4),
      };
    },

    skipPrintAnimation() {
      if (disposed || contextLost) return;
      frozenSample = false;
      cameraFlight = null;
      worldScrollAnim = null;
      rewindAnim = null;
      cameraFlightProgress = 1;
      printMode = 'done';
      printStage = 'done';
      printAerialProgress = 1;
      activeStation = 'newspaper';
      worldScrollTarget = 0;
      worldScrollSmooth = 0;
      scrollTarget = 0;
      scrollSmooth = 0;
      lastAppliedLeafKey = 'spread:1';
      kioskRig.setButtonPress(0);
      kioskRig.setLedState('done');
      kioskRig.setVibration(0);
      kioskRig.setScreenState({ stage: 'idle', hoverTarget: null });
      updateNewspaperMesh(1.0, 1.0, 0);
      setCameraImmediate(getStationCameraPose('newspaper', 0));
      renderFrame(performance.now(), 0.016);
      callbacks.onPrintStageChange?.('done');
      callbacks.onWorldScrollChange?.({
        target: 0,
        smooth: 0,
        station: 'newspaper',
        spread: 1,
        segment: 'newspaper',
        openProgress: 0,
        leaf1T: 0,
        leaf2T: 0,
      });
      callbacks.onStationChange?.('newspaper', { fromPrint: true, skipped: true });
    },

    setNewspaperScroll(t, { instant = false } = {}) {
      const nt = clamp01(Number(t) || 0);
      scrollTarget = nt;
      this.setWorldScroll(nt * S_NEWS_END, { instant });
    },

    getNewspaperScroll() {
      return { target: scrollTarget, smooth: scrollSmooth };
    },

    scratchProject(id) {
      if (disposed || contextLost) return false;
      const changed = newspaperBundle.revealProject(id);
      if (changed) requestSingleRender();
      return changed;
    },

    isScratchingFoil() {
      return activePointerMode === 'newspaper-scratch';
    },

    openBook({ instant = false } = {}) {
      if (disposed || contextLost) return;
      animateWorldScrollTo(WORLD_BOOKMARKS.spread1, { durationMs: 820, instant });
    },

    closeBook({ instant = false } = {}) {
      if (disposed || contextLost) return;
      animateWorldScrollTo(0.28, { durationMs: 680, instant });
    },

    turnBookSpread(targetSpread, { instant = false } = {}) {
      if (disposed || contextLost) return;
      const dest = clamp(Math.round(Number(targetSpread) || 1), 1, 3);
      const destS =
        dest === 1
          ? WORLD_BOOKMARKS.spread1
          : dest === 2
            ? WORLD_BOOKMARKS.spread2
            : WORLD_BOOKMARKS.spread3;
      animateWorldScrollTo(destS, { durationMs: 650, instant });
    },

    stampPassport(stampId) {
      if (disposed || contextLost) return false;
      const res = book3D.stampPassport?.(stampId);
      if (res) {
        const st = book3D.getState();
        bookStampActive = Boolean(book3D.isAnimating?.() || st.stampAnimActive);
        callbacks.onStampVerify?.({
          id: stampId,
          verifiedStamps: st.verifiedStamps || [],
          stampVersion: st.stampVersion || 0,
        });
        if (bookStampActive && !isReducedMotion()) startLoop();
        else requestSingleRender();
        return { ok: true, stampVersion: st.stampVersion || 0, verifiedStamps: st.verifiedStamps || [] };
      }
      return false;
    },

    focusStation(stationId, opts = {}) {
      return this.goToStation(stationId, opts);
    },

    goToStation(stationId, { instant = false } = {}) {
      if (disposed || contextLost) return;
      syncViewportSize();
      const valid = ['kiosk', 'newspaper', 'notebook', 'scrapbook', 'contact', 'hub'];
      if (!valid.includes(stationId)) return;
      frozenSample = false;

      const prevStation = activeStation;

      if (stationId !== 'contact') {
        act5GoalOffsetX = null;
        act5GoalOffsetZ = null;
        act5PanVelX = 0;
        act5PanVelZ = 0;
      }

      if (stationId === 'kiosk') {
        if (printMode === 'done' && !instant) {
          this.triggerReturnToPrinter({ instant: false });
          return;
        }
        this.triggerReturnToPrinter({ instant: true });
        return;
      }

      if (stationId === 'hub') {
        if (printMode !== 'done') {
          printMode = 'done';
          printStage = 'done';
          updateNewspaperMesh(1.0, 1.0, 0);
        }
        worldScrollAnim = null;
        rewindAnim = null;
        activeStation = 'hub';
        startCameraFlight('hub', instant ? 0 : 800);
        callbacks.onStationChange?.('hub', { prevStation });
        renderFrame(performance.now(), 0.016);
        if (needsContinuousLoop()) startLoop();
        return;
      }

      if (stationId === 'notebook' && prevStation === 'scrapbook') {
        act4.ensurePeekWad?.({ peekZone: anchors.peekWadZone });
        act4Active = true;
      }

      if (stationId === 'scrapbook' && prevStation !== 'scrapbook') {
        act4SettledAfterInteract = false;
      }

      const destS = WORLD_BOOKMARKS[stationId] ?? 0;
      animateWorldScrollTo(destS, { durationMs: instant ? 0 : 780, instant });
    },

    // ---- Pass 3 Act 4 Methods ----
    openWad3D(wadId, opts = {}) {
      if (disposed || contextLost) return;
      act4.openWadSheet?.(wadId, { instant: Boolean(opts.instant || isReducedMotion()) });
      emitAct4WadChange(true);
      act4Active = true;
      if (opts.instant || isReducedMotion()) {
        renderFrame(performance.now(), 0.016);
      } else {
        startLoop();
      }
    },

    closeWad3D(opts = {}) {
      if (disposed || contextLost) return;
      act4.closeWadSheet?.({ instant: Boolean(opts.instant || isReducedMotion()) });
      emitAct4WadChange(true);
      act4Active = true;
      if (opts.instant || isReducedMotion()) {
        renderFrame(performance.now(), 0.016);
      } else {
        startLoop();
      }
    },

    tidyBoard(opts = {}) {
      if (disposed || contextLost) return;
      act4.tidyBoard?.({ instant: Boolean(opts.instant || isReducedMotion()) });
      act4Active = true;
      if (opts.instant || isReducedMotion()) renderFrame(performance.now(), 0.016);
      else startLoop();
    },

    triggerWadsQuiverBurst() {
      if (disposed || contextLost || isReducedMotion()) return;
      act4SettledAfterInteract = false;
      act4.triggerQuiverBurst?.();
      act4Active = true;
      startLoop();
    },

    isDraggingWad() {
      return Boolean(act4.isDraggingWad?.() || act4.isDraggingPaper?.());
    },

    isDraggingTapedPaper() {
      return Boolean(act4.isDraggingPaper?.());
    },

    isUnfoldedWadOpen() {
      return Boolean(act4.isUnfoldedOpen?.());
    },

    isAct4Busy() {
      if (typeof act4.isBusy === 'function') return Boolean(act4.isBusy());
      return Boolean(act4.isDraggingWad?.() || act4.isDraggingPaper?.() || act4.isUnfoldedOpen?.());
    },

    isAct5ResumeOpen() {
      const stage = act5.getDebugState?.()?.resumeStage || 'hidden';
      return Boolean(act5.isResumeOpen || stage === 'unfolded' || stage === 'sliding' || stage === 'unfoldX' || stage === 'unfoldY');
    },

    getAct5ResumePanState() {
      const st = act5.getDebugState?.() || {};
      const stage = st.resumeStage || 'hidden';
      const isResumeOpen = Boolean(act5.isResumeOpen || stage === 'unfolded' || stage === 'sliding' || stage === 'unfoldX' || stage === 'unfoldY');
      const b = getAct5WorldBounds();
      const spanX = Math.max(0.01, b.maxX - b.minX);
      const curX = anchors.airmailPos.x + act5PanOffsetX;
      // Top of tall Résumé is b.maxX (+3.53); bottom is b.minX (+0.57)
      const panProgress = isResumeOpen ? clamp01((b.maxX - curX) / spanX) : 0;
      const isAtTop = isResumeOpen ? curX >= b.maxX - 0.04 : true;
      const isAtBottom = isResumeOpen ? curX <= b.minX + 0.04 : false;
      return {
        isResumeOpen,
        resumeStage: stage,
        panProgress: +panProgress.toFixed(4),
        progress: +panProgress.toFixed(4),
        isAtTop,
        atTop: isAtTop,
        isAtBottom,
        atBottom: isAtBottom,
      };
    },

    getResumePanState() {
      return this.getAct5ResumePanState();
    },

    panAct5ResumeBy(dyPx) {
      const before = this.getAct5ResumePanState();
      if (!before.isResumeOpen) {
        return { consumed: false, ...before };
      }
      const m = getAct5ViewportMetrics();
      // Downward wheel (dyPx > 0) pans camera down (-X) toward bottom of Résumé!
      const dWorldX = -(Number(dyPx) || 0) * (m.visH / Math.max(1, height));
      const b = getAct5WorldBounds();
      const prevX = anchors.airmailPos.x + act5PanOffsetX;
      const targetX = clamp(prevX + dWorldX, b.minX, b.maxX);
      const consumed = Math.abs(targetX - prevX) > 0.0005;

      act5GoalOffsetX = null;
      act5GoalOffsetZ = null;
      act5PanVelX = 0;
      act5PanVelZ = 0;
      act5PanOffsetX = targetX - anchors.airmailPos.x;

      const after = this.getAct5ResumePanState();
      act5.setResumePanProgress?.(after.panProgress);

      if (activeStation === 'contact' && !cameraFlight) {
        setCameraImmediate(getStationCameraPose('contact', scrollSmooth));
        renderFrame(performance.now(), 0.016);
      }
      return { consumed, ...after };
    },

    // ---- Pass 3 Act 5 Methods ----
    nudgeAirmailEnvelope() {
      if (disposed || contextLost || isReducedMotion()) return;
      act5.nudgeEnvelope?.();
      act5Active = true;
      startLoop();
    },

    openEnvelope3D(opts = {}) {
      if (disposed || contextLost) return;
      act5.openEnvelope?.({ instant: Boolean(opts.instant || isReducedMotion()) });
      act5Active = true;
      if (opts.instant || isReducedMotion()) {
        renderFrame(performance.now(), 0.016);
      } else {
        startLoop();
      }
    },

    closeEnvelope3D(opts = {}) {
      if (disposed || contextLost) return;
      act5.closeEnvelope?.({ instant: Boolean(opts.instant || isReducedMotion()) });
      act5Active = true;
      if (opts.instant || isReducedMotion()) {
        renderFrame(performance.now(), 0.016);
      } else {
        startLoop();
      }
    },

    unfoldResume3D(opts = {}) {
      if (disposed || contextLost) return;
      act5.unfoldResume?.({ instant: Boolean(opts.instant || isReducedMotion()) });
      act5Active = true;
      if (opts.instant || isReducedMotion()) {
        setAct5FocusTargetInternal('resume', { instant: true });
        renderFrame(performance.now(), 0.016);
      } else {
        setAct5FocusTargetInternal('resume', { instant: false });
        startLoop();
      }
    },

    refoldResume3D(opts = {}) {
      if (disposed || contextLost) return;
      act5.refoldResume?.({ instant: Boolean(opts.instant || isReducedMotion()) });
      act5Active = true;
      if (opts.instant || isReducedMotion()) {
        setAct5FocusTargetInternal('letter', { instant: true });
        renderFrame(performance.now(), 0.016);
      } else {
        setAct5FocusTargetInternal('letter', { instant: activeStation !== 'contact' });
        startLoop();
      }
    },

    setEmailCopied(copied) {
      if (disposed || contextLost) return;
      act5.setEmailCopied?.(Boolean(copied));
      requestSingleRender();
    },

    sampleWadUnfold(wadId, progress = 0.25, freeze = false) {
      if (disposed || contextLost) return;
      frozenSample = Boolean(freeze);
      if (frozenSample) stopLoop();
      activeStation = 'scrapbook';
      cameraFlight = null;
      cameraFlightProgress = 1;
      setCameraImmediate(getStationCameraPose('scrapbook', scrollSmooth));
      act4.openWadSheet?.(wadId, { instant: false });
      const steps = Math.max(1, Math.round((clamp01(Number(progress)) * 0.34) / 0.016));
      for (let i = 0; i < steps; i++) {
        act4.update?.(0.016, performance.now() * 0.001, { activeStation: 'scrapbook', allowShake: false });
      }
      emitAct4WadChange(true);
      renderFrame(performance.now(), 0.016);
    },

    focusAct5Target(targetName = 'letter', opts = {}) {
      if (disposed || contextLost) return;
      setAct5FocusTargetInternal(targetName === 'resume' ? 'resume' : 'letter', opts);
    },

    panAct5Camera(dxWorld, dzWorld) {
      if (disposed || contextLost) return;
      act5GoalOffsetX = null;
      act5GoalOffsetZ = null;
      act5PanVelX = 0;
      act5PanVelZ = 0;
      // Note: screen RIGHT (+dxWorld) is world +Z, screen DOWN (+dzWorld) is world -X!
      const next = clampAct5PanOffset(
        act5PanOffsetX - (Number(dzWorld) || 0),
        act5PanOffsetZ + (Number(dxWorld) || 0)
      );
      act5PanOffsetX = next.x;
      act5PanOffsetZ = next.z;
      if (activeStation === 'contact' && !cameraFlight) {
        setCameraImmediate(getStationCameraPose('contact', scrollSmooth));
        renderFrame(performance.now(), 0.016);
      }
    },

    panAct5ByPixels(dxPx, dyPx) {
      if (disposed || contextLost) return;
      const m = getAct5ViewportMetrics();
      const dWorldZ = (Number(dxPx) || 0) * (m.visW / Math.max(1, width));
      const dWorldX = -(Number(dyPx) || 0) * (m.visH / Math.max(1, height));
      act5GoalOffsetX = null;
      act5GoalOffsetZ = null;
      act5PanVelX = 0;
      act5PanVelZ = 0;
      const next = clampAct5PanOffset(act5PanOffsetX + dWorldX, act5PanOffsetZ + dWorldZ);
      act5PanOffsetX = next.x;
      act5PanOffsetZ = next.z;
      if (activeStation === 'contact' && !cameraFlight) {
        setCameraImmediate(getStationCameraPose('contact', scrollSmooth));
        renderFrame(performance.now(), 0.016);
      }
    },

    isAct5AtTopEdge() {
      if (activeStation !== 'contact') return false;
      const b = getAct5WorldBounds();
      const currentX = anchors.airmailPos.x + act5PanOffsetX;
      return currentX >= b.maxX - 0.05;
    },

    getAct5ResumeScreenRect() {
      if (!act5.getResumeProjectedCorners) return null;
      camera.updateMatrixWorld(true);
      act5.group.updateMatrixWorld(true);
      const corners = resolveWorldCorners(act5.getResumeProjectedCorners());
      if (!corners) return null;
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      for (let i = 0; i < 4; i++) {
        tmpVecs[i].copy(corners[i]).project(camera);
        const sx = ((tmpVecs[i].x + 1) * 0.5) * width;
        const sy = ((-tmpVecs[i].y + 1) * 0.5) * height;
        if (sx < minX) minX = sx;
        if (sx > maxX) maxX = sx;
        if (sy < minY) minY = sy;
        if (sy > maxY) maxY = sy;
      }
      return {
        left: +minX.toFixed(1),
        top: +minY.toFixed(1),
        right: +maxX.toFixed(1),
        bottom: +maxY.toFixed(1),
        width: +(maxX - minX).toFixed(1),
        height: +(maxY - minY).toFixed(1),
      };
    },

    handleOverlayPointerDown(e) {
      return startPointerDown(e);
    },

    getHitRects() {
      return latestHitRects;
    },

    isAnimating() {
      const bSt = book3D.getState();
      const inAct5 = activeStation === 'contact';
      let a5Busy = false;
      if (inAct5) {
        const a5 = act5.getDebugState ? act5.getDebugState() : {};
        const a5StageMoving =
          a5.resumeStage === 'sliding' ||
          a5.resumeStage === 'unfoldX' ||
          a5.resumeStage === 'unfoldY';
        const a5FlapMoving =
          Number.isFinite(a5.flapAngleDeg) &&
          ((a5.envelopeOpen && Math.abs(a5.flapAngleDeg) < 174) ||
            (!a5.envelopeOpen && Math.abs(a5.flapAngleDeg) > 2));
        a5Busy = Boolean(
          a5StageMoving ||
          a5FlapMoving ||
          (act5GoalOffsetX !== null && act5GoalOffsetZ !== null)
        );
      }
      return Boolean(
        printMode === 'printing' ||
        rewindAnim ||
        worldScrollAnim ||
        cameraFlight ||
        bookOpenAnim ||
        bookTurnAnim ||
        bookStampActive ||
        book3D.isAnimating?.() ||
        bSt.turning ||
        a5Busy
      );
    },

    setHoverPrint(active) {
      const next = Boolean(active);
      if (next === hoverPrint) return;
      hoverPrint = next;
      if (activeStation === 'kiosk' && printMode === 'idle') {
        kioskRig.setScreenState({ stage: 'idle', hoverTarget: next ? 'print' : null });
        if (isReducedMotion()) {
          kioskRig.setLedState(hoverPrint ? 'hover' : 'idle');
          renderFrame(performance.now(), 0.016);
        } else {
          startLoop();
        }
      }
    },

    syncLiveState(snapshot = {}) {
      if (disposed || contextLost || !snapshot) return;
      let dirty = false;

      if (snapshot.scratchedProjects) {
        Object.entries(snapshot.scratchedProjects).forEach(([id, val]) => {
          if (val) {
            if (newspaperBundle.revealProject(id)) dirty = true;
          }
        });
        latestScratchedProjects = { ...newspaperBundle.getSnapshot().scratchedProjects };
      }
      if (snapshot.verifiedStamps) {
        book3D.syncState({ verifiedStamps: snapshot.verifiedStamps });
        dirty = true;
      }
      if (typeof snapshot.envelopeOpen === 'boolean') {
        const curOpen = Boolean(act5.getDebugState?.()?.envelopeOpen);
        if (snapshot.envelopeOpen !== curOpen) {
          if (snapshot.envelopeOpen) act5.openEnvelope?.({ instant: isReducedMotion() });
          else act5.closeEnvelope?.({ instant: isReducedMotion() });
          act5Active = true;
          dirty = true;
          if (!isReducedMotion()) startLoop();
        }
      }
      if (typeof snapshot.emailCopied === 'boolean') {
        act5.setEmailCopied?.(snapshot.emailCopied);
        dirty = true;
      }
      if (snapshot.mobileBookSide === 'left' || snapshot.mobileBookSide === 'right') {
        if (snapshot.mobileBookSide !== mobileBookSide) {
          mobileBookSide = snapshot.mobileBookSide;
          dirty = true;
          if (activeStation === 'notebook') {
            startCameraFlight('notebook', isReducedMotion() ? 0 : 320);
            startLoop();
          }
        }
      }

      if (dirty) requestSingleRender();
    },

    syncNewspaperMetrics() {
      // Newspaper dimensions & 3D texture resolution are 100% locked in 3D space (zero DOM scaling!)
    },

    setMobileBookSide(side) {
      if (side !== 'left' && side !== 'right') return;
      if (side === mobileBookSide) return;
      mobileBookSide = side;
      if (activeStation === 'notebook') {
        startCameraFlight('notebook', isReducedMotion() ? 0 : 320);
        if (isReducedMotion()) renderFrame(performance.now(), 0.016);
        else startLoop();
      }
    },

    samplePrintProgress(elapsedSec, freeze = false) {
      frozenSample = Boolean(freeze);
      if (frozenSample) stopLoop();
      activeStation = 'kiosk';
      printMode = 'printing';
      printStage = 'none';
      cameraFlight = null;
      cameraFlightProgress = 1;
      const now = performance.now();
      printStartMs = now - Number(elapsedSec || 0) * 1000;
      renderFrame(now, 0.016);
    },

    sampleBookOpen(progress, freeze = false) {
      frozenSample = Boolean(freeze);
      if (frozenSample) stopLoop();
      const p = clamp01(Number(progress) || 0);
      if (printMode !== 'done') {
        printMode = 'done';
        printStage = 'done';
        updateNewspaperMesh(1.0, 1.0, 0);
      }
      bookOpenAnim = null;
      bookTurnAnim = null;
      worldScrollAnim = null;
      cameraFlight = null;
      cameraFlightProgress = 1;
      bookOpenProgress = p;
      worldScrollTarget = lerp(S_NEWS_END, S_FLIP_END, p);
      worldScrollSmooth = worldScrollTarget;
      applyBookOpenProgress(p, true);

      const startPose = getStationCameraPose('newspaper', 1.0);
      const endPose = getStationCameraPose('notebook', 1.0);
      const camE = smoothstep(0, 1, p);
      activeStation = p >= 0.92 ? 'notebook' : 'newspaper';
      tmpUpVec.set(
        lerp(startPose.up[0], endPose.up[0], camE),
        lerp(startPose.up[1], endPose.up[1], camE),
        lerp(startPose.up[2], endPose.up[2], camE)
      ).normalize();
      setCameraImmediate({
        pos: [
          lerp(startPose.pos[0], endPose.pos[0], camE),
          lerp(startPose.pos[1], endPose.pos[1], camE),
          lerp(startPose.pos[2], endPose.pos[2], camE),
        ],
        target: [
          lerp(startPose.target[0], endPose.target[0], camE),
          lerp(startPose.target[1], endPose.target[1], camE),
          lerp(startPose.target[2], endPose.target[2], camE),
        ],
        up: tmpUpVec.toArray(),
        fov: lerp(startPose.fov, endPose.fov, camE),
      });
      renderer.render(scene, camera);
      computeHitRects();
    },

    sampleBookTurn(fromSpread, toSpread, progress, freeze = false) {
      frozenSample = Boolean(freeze);
      if (frozenSample) stopLoop();
      const p = clamp01(Number(progress) || 0);
      if (printMode !== 'done') {
        printMode = 'done';
        printStage = 'done';
        updateNewspaperMesh(1.0, 1.0, 0);
      }
      activeStation = 'notebook';
      bookOpenAnim = null;
      bookTurnAnim = null;
      worldScrollAnim = null;
      cameraFlight = null;
      cameraFlightProgress = 1;
      bookOpenProgress = 1;
      worldScrollTarget = fromSpread === 1 ? lerp(S_SPREAD1_END, S_LEAF1_END, p) : lerp(S_SPREAD2_END, S_LEAF2_END, p);
      worldScrollSmooth = worldScrollTarget;
      applyBookOpenProgress(1, true);
      setCameraImmediate(getStationCameraPose('notebook', 1.0));
      if (typeof book3D.setScrubLeaf === 'function') {
        book3D.setScrubLeaf(fromSpread, toSpread, p);
      } else {
        book3D.setTurnState(fromSpread, toSpread, p);
      }
      renderer.render(scene, camera);
      computeHitRects();
    },

    getDebugState() {
      syncViewportSize();
      camera.updateMatrixWorld(true);
      const bookState = book3D.getState();
      const act4State = act4.getDebugState ? act4.getDebugState() : {};
      const act5State = act5.getDebugState ? act5.getDebugState() : {};
      const resumeRect = this.getAct5ResumeScreenRect();
      const newsSnap = newspaperBundle.getSnapshot();

      const posDelta = Math.hypot(
        book3D.group.position.x - BOOK_POS_X,
        book3D.group.position.y - BOOK_POS_Y,
        book3D.group.position.z - BOOK_POS_Z
      );
      const rotDelta = Math.abs(book3D.group.rotation.y - BOOK_ROT_Y);

      const crtProj = projectPointToScreen(room3D.crtCenterWorld);
      const printerProj = projectPointToScreen(new THREE.Vector3(KIOSK_X, 0.85, KIOSK_Z));
      const playgroundProj = projectPointToScreen(room3D.playgroundCenterWorld);
      const chairProj = projectPointToScreen(room3D.studioChairCenterWorld);
      const wallFrameProjs = room3D.wallFrameCenters.map((wf) => ({
        id: wf.id,
        ...projectPointToScreen(wf.centerWorld),
      }));

      // Newspaper & Book Spread screen widths + Stamper & Envelope centers
      const newsL = projectPointToScreen(new THREE.Vector3(PAPER_X_TOP - 1.2, TABLE_Y + 0.01, PAPER_Z_CENTER - PAPER_W / 2));
      const newsR = projectPointToScreen(new THREE.Vector3(PAPER_X_TOP - 1.2, TABLE_Y + 0.01, PAPER_Z_CENTER + PAPER_W / 2));
      const newspaperScreenWidthPx = +Math.abs(newsR.sx - newsL.sx).toFixed(1);

      const coverHalf = book3D.dims?.coverW || 2.12;
      const bLocalR = new THREE.Vector3(-BOOK_SIN, 0, BOOK_COS);
      const bookLWorld = new THREE.Vector3(BOOK_POS_X, BOOK_POS_Y + 0.03, BOOK_POS_Z).addScaledVector(bLocalR, -coverHalf);
      const bookRWorld = new THREE.Vector3(BOOK_POS_X, BOOK_POS_Y + 0.03, BOOK_POS_Z).addScaledVector(bLocalR, coverHalf);
      const bookL = projectPointToScreen(bookLWorld);
      const bookR = projectPointToScreen(bookRWorld);
      const bookSpreadScreenWidthPx = +Math.abs(bookR.sx - bookL.sx).toFixed(1);

      let stamperProjected = null;
      if (book3D.stamperMesh?.getWorldPosition) {
        book3D.group.updateMatrixWorld(true);
        const sPos = new THREE.Vector3();
        book3D.stamperMesh.getWorldPosition(sPos);
        stamperProjected = projectPointToScreen(sPos);
      }

      const envWorld =
        (typeof act5.getEnvelopeCenterWorld === 'function' && act5.getEnvelopeCenterWorld()) ||
        new THREE.Vector3(anchors.airmailPos.x, TABLE_Y + 0.05, anchors.airmailPos.z);
      const envelopeScreenCenter = projectPointToScreen(envWorld);
      const tlState = evalTimelineState(worldScrollSmooth);
      const resumePan = this.getAct5ResumePanState();

      return {
        shadowMapEnabled: Boolean(renderer.shadowMap.enabled),
        dpr: +renderer.getPixelRatio().toFixed(2),
        rafActive: Boolean(rafId),
        activeStation,
        printMode,
        printStage,
        kioskScreenStage: kioskRig.getScreenStage?.() || 'idle',
        rewinding: Boolean(rewindAnim),
        isRewinding: Boolean(rewindAnim),
        worldScroll: {
          target: +worldScrollTarget.toFixed(4),
          smooth: +worldScrollSmooth.toFixed(4),
          segment: tlState.segment,
          openProgress: +tlState.openProgress.toFixed(4),
          leaf1T: +tlState.leaf1T.toFixed(4),
          leaf2T: +tlState.leaf2T.toFixed(4),
        },
        openProgress: +bookOpenProgress.toFixed(4),
        leaf1T: +tlState.leaf1T.toFixed(4),
        leaf2T: +tlState.leaf2T.toFixed(4),
        crtScale: room3D.crtScale,
        crtZ: room3D.crtPosition[2],
        chairScale: room3D.chairScale,
        chairZ: room3D.chairPosition[2],
        newspaperScreenWidthPx,
        bookSpreadScreenWidthPx,
        cameraPos: camera.position.toArray().map((n) => +n.toFixed(4)),
        cameraTarget: camTarget.toArray().map((n) => +n.toFixed(4)),
        cameraUp: camera.up.toArray().map((n) => +n.toFixed(4)),
        cameraFov: +camera.fov.toFixed(2),
        cameraFlightProgress: +cameraFlightProgress.toFixed(4),
        overlayOpacities: {
          kiosk: 0,
          newspaper: 0,
          bookSpread: 0,
          wadUnfolded: 0,
          clipboardSheet: 0,
          act5Letter: 0,
          hubTags: 0,
        },
        minPaperZ: paperStats.minLocalZ,
        maxPaperZ: paperStats.maxLocalZ,
        extrudeAmt: +currentExtrudeAmt.toFixed(4),
        texturesReady,
        newspaperScroll: {
          target: +scrollTarget.toFixed(4),
          smooth: +scrollSmooth.toFixed(4),
        },
        scratchPct: newsSnap.scratchPct,
        scratchedProjects: newsSnap.scratchedProjects,
        book: {
          ...bookState,
          COVER_W: bookState.coverW ?? book3D.dims?.coverW ?? 2.12,
          COVER_H: bookState.coverH ?? book3D.dims?.coverH ?? 2.86,
          PAGE_W: bookState.pageW ?? book3D.dims?.pageW ?? 1.92,
          PAGE_H: bookState.pageH ?? book3D.dims?.pageH ?? 2.54,
          worldPosition: book3D.group.position.toArray().map((n) => +n.toFixed(4)),
          worldRotationY: +book3D.group.rotation.y.toFixed(6),
          positionDelta: +posDelta.toFixed(6),
          rotationDelta: +rotDelta.toFixed(6),
          bookmarkTabsCount: bookState.bookmarkTabCount ?? (book3D.bookmarkTabMeshes?.length || 3),
          tabMeshesCount: (book3D.bookmarkTabMeshes || []).length,
          stamperPresent: Boolean(book3D.stamperMesh),
          stamperProjected,
        },
        stamperProjected,
        act4: {
          ...act4State,
          isBusy: this.isAct4Busy(),
        },
        inAct3PeekZone: Boolean(act4State.inAct3PeekZone ?? act4.inAct3PeekZone),
        act5: {
          ...act5State,
          envelopeRotY: act5State.envelopeRotY ?? act5.envRotY ?? 0,
          envelopeScreenCenter,
          resumeScreenWidthPx: resumeRect ? resumeRect.width : 0,
          resumePanProgress: resumePan.panProgress,
          isAtResumeBottom: resumePan.isAtBottom,
          isAtResumeTop: resumePan.isAtTop,
          camPanOffset: {
            x: +act5PanOffsetX.toFixed(4),
            z: +act5PanOffsetZ.toFixed(4),
          },
        },
        envelopeScreenCenter,
        printerInViewport: printerProj.inViewport,
        crtInViewport: crtProj.inViewport,
        wadsShakeAngles: act4State.shakeAngles || [],
        hubTagOffsets: { ...hubTagOffsets },
        room: {
          ...room3D.deskBounds,
          crtScale: room3D.crtScale,
          crtPosition: room3D.crtPosition,
          chairScale: room3D.chairScale,
          chairPosition: room3D.chairPosition,
          kbScale: room3D.kbScale,
          kbPosition: room3D.kbPosition,
          playground: room3D.playgroundBounds,
        },
        projections: {
          crtMonitor: crtProj,
          printer: printerProj,
          playground: playgroundProj,
          studioChair: chairProj,
          stamper: stamperProjected,
          envelope: envelopeScreenCenter,
          wallFrames: wallFrameProjs,
        },
        landmarksPresent: {
          kiosk: Boolean(kioskRig.group.parent),
          newspaper: Boolean(paperTopMesh.parent && paperBotMesh.parent),
          book: Boolean(book3D.group.parent),
          wadsCount: (act4.wadClickMeshes || []).length,
          tapedPapersCount: (act4.tapedPaperCardMeshes || []).length,
          clipboard: Boolean((act4.clipboardClickMeshes || []).length > 0),
          airmail: Boolean(act5.group.parent),
          crtWorkstation: Boolean(room3D.clickTargets.crtPc.length > 0),
        },
        drawCalls: renderer.info.render.calls,
        triangles: renderer.info.render.triangles,
      };
    },

    dispose() {
      disposed = true;
      stopLoop();
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', finishPointerInteraction);
      window.removeEventListener('pointercancel', finishPointerInteraction);
      canvas.removeEventListener('click', onCanvasClick);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      window.removeEventListener('resize', resize);
      resizeObs?.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      reducedMotionQuery.removeEventListener?.('change', onReducedMotionChange);

      room3D.dispose();
      kioskRig.dispose();
      newspaperBundle.dispose();
      book3D.dispose();
      act4.dispose?.();
      act5.dispose?.();

      const geos = new Set();
      const mats = new Set();
      scene.traverse((obj) => {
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
      renderer.dispose();
    },
  };

  worldInitialized = true;
  resize();

  return controller;
}
