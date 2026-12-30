// Unified Persistent 3D Walnut-Table World ("Paper Desk 3D World — Pass 1")
// Vendored Three.js r170, zero external CDNs, zero dynamic shadow maps (baked contact shadows only).
// Exports: createPaperDeskWorld({ canvas, overlays, callbacks, initialData })

import * as THREE from '../../explore/vendor/three.module.min.js';
import { solveHomography, buildKioskRig } from './kiosk-scene.js';
import { createBook3D } from './book-3d.js';
import { FLAGSHIPS, SCRAPBOOK_DRAFTS, EXPERIMENT_CLIPPINGS, PROFILE } from './desk-data.js';

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function clamp01(v) {
  return clamp(v, 0, 1);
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

// =============================================================================
// Pre-Baked Procedural Textures (Generated ONCE at Init for Locked 60+ FPS)
// =============================================================================

function createWalnutWoodTextures() {
  const size = 1024;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  // Rich Warm Dark Walnut base (#2A1E17, #38281E, #1F1611)
  ctx.fillStyle = '#2A1E17';
  ctx.fillRect(0, 0, size, size);

  let seed = 42071;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Horizontal walnut planks with natural tonal variation
  const plankCount = 8;
  const plankH = size / plankCount;
  const plankTones = ['#2D2018', '#35261D', '#261B14', '#38281E', '#2A1E17', '#32231A', '#241913', '#36271E'];

  for (let p = 0; p < plankCount; p++) {
    const py = p * plankH;
    const g = ctx.createLinearGradient(0, py, 0, py + plankH);
    g.addColorStop(0, plankTones[p % plankTones.length]);
    g.addColorStop(0.5, plankTones[(p + 3) % plankTones.length]);
    g.addColorStop(1, '#211711');
    ctx.fillStyle = g;
    ctx.fillRect(0, py, size, plankH);

    // Subtle organic wood grain fibers flowing horizontally along plank
    const phase = rand() * Math.PI * 2;
    const waveFreq = 0.008 + rand() * 0.007;
    for (let s = 0; s < 42; s++) {
      const sy = py + (s / 42) * plankH;
      const dark = s % 3 === 0;
      ctx.strokeStyle = dark
        ? `rgba(22, 14, 9, ${0.14 + rand() * 0.16})`
        : `rgba(88, 62, 44, ${0.08 + rand() * 0.11})`;
      ctx.lineWidth = 0.8 + rand() * 2.2;
      ctx.beginPath();
      for (let x = 0; x <= size; x += 32) {
        const dy = Math.sin(x * waveFreq + phase + s * 0.22) * (2.5 + (s % 5) * 0.7);
        const y = clamp(sy + dy, py + 1, py + plankH - 1);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    // Occasional soft walnut cathedral knot
    if (p % 2 === 1) {
      const kx = 140 + rand() * (size - 280);
      const ky = py + plankH * (0.3 + rand() * 0.4);
      const kg = ctx.createRadialGradient(kx, ky, 2, kx, ky, 44);
      kg.addColorStop(0, 'rgba(18, 11, 7, 0.42)');
      kg.addColorStop(0.5, 'rgba(30, 19, 13, 0.18)');
      kg.addColorStop(1, 'rgba(30, 19, 13, 0.0)');
      ctx.fillStyle = kg;
      ctx.save();
      ctx.translate(kx, ky);
      ctx.scale(2.8, 0.65);
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Plank seam hairline
    ctx.fillStyle = 'rgba(12, 7, 4, 0.68)';
    ctx.fillRect(0, py, size, 2);
    ctx.fillStyle = 'rgba(110, 80, 58, 0.14)';
    ctx.fillRect(0, py + 2, size, 1);
  }

  // Fine pore speckles
  for (let i = 0; i < 2400; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 4 + rand() * 14;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(14, 9, 6, 0.18)' : 'rgba(98, 72, 52, 0.08)';
    ctx.fillRect(x, y, len, 1);
  }

  const colorTex = new THREE.CanvasTexture(c);
  colorTex.colorSpace = THREE.SRGBColorSpace;
  colorTex.wrapS = THREE.RepeatWrapping;
  colorTex.wrapT = THREE.RepeatWrapping;
  colorTex.repeat.set(3.2, 3.6);
  colorTex.anisotropy = 4;

  // Lightweight 256x256 satin roughness variation map (~0.68 average)
  const rc = document.createElement('canvas');
  rc.width = 256;
  rc.height = 256;
  const rctx = rc.getContext('2d');
  rctx.fillStyle = 'rgb(174, 174, 174)';
  rctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 2) {
    const v = Math.floor(164 + Math.sin(y * 0.28) * 14 + (rand() - 0.5) * 12);
    rctx.fillStyle = `rgb(${v},${v},${v})`;
    rctx.fillRect(0, y, 256, 2);
  }
  const roughTex = new THREE.CanvasTexture(rc);
  roughTex.wrapS = THREE.RepeatWrapping;
  roughTex.wrapT = THREE.RepeatWrapping;
  roughTex.repeat.set(3.2, 3.6);

  return { colorTex, roughTex };
}

function createRoundedRectShadowTexture() {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  // Layered soft alpha rounded-box contact shadow (zero runtime PCF cost)
  const layers = [
    { inset: 12, r: 34, alpha: 0.14 },
    { inset: 22, r: 26, alpha: 0.20 },
    { inset: 34, r: 18, alpha: 0.28 },
    { inset: 46, r: 12, alpha: 0.36 },
  ];
  layers.forEach(({ inset, r, alpha }) => {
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

function createWadPaperTexture(baseTint) {
  const s = 128;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d');
  ctx.fillStyle = baseTint;
  ctx.fillRect(0, 0, s, s);
  // Subtle faint notebook lines + pencil sketch marks on crumpled paper
  ctx.strokeStyle = 'rgba(42, 68, 108, 0.14)';
  ctx.lineWidth = 1;
  for (let y = 12; y < s; y += 14) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(s, y);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(34, 30, 26, 0.18)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(14 + i * 6, 20 + i * 16);
    ctx.lineTo(78 + (i % 3) * 14, 22 + i * 16);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createNewspaperCanvasBundle() {
  const W = 1024;
  const H = 1904;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  const decklePts = [
    [0.0, 10], [0.04, 15], [0.09, 8], [0.14, 17], [0.19, 10], [0.25, 14],
    [0.31, 7], [0.36, 16], [0.42, 9], [0.48, 15], [0.54, 8], [0.60, 16],
    [0.66, 10], [0.72, 17], [0.78, 9], [0.84, 15], [0.90, 8], [0.95, 14], [1.0, 11],
  ];

  function paint(images = {}, scratched = {}) {
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    // Organic torn top deckle silhouette (alpha = 0 above tear line)
    ctx.beginPath();
    decklePts.forEach(([nx, py], idx) => {
      const px = nx * W;
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.clip();

    // Warm newsprint cream paper gradient
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#F6F0E3');
    bg.addColorStop(0.5, '#F3ECDC');
    bg.addColorStop(1, '#EEE5D2');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle static newsprint grain
    for (let i = 0; i < 900; i++) {
      const fx = (i * 199 + 17) % W;
      const fy = (i * 389 + 29) % H;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(72, 56, 36, 0.032)' : 'rgba(255, 255, 255, 0.07)';
      ctx.fillRect(fx, fy, (i % 3) + 1, 1.5);
    }

    const pad = 44;
    const cw = W - pad * 2;
    const ink = '#181A1F';

    // Masthead top double rule
    ctx.fillStyle = ink;
    ctx.fillRect(pad, 44, cw, 4);
    ctx.fillRect(pad, 51, cw, 1.5);

    ctx.fillStyle = '#474E59';
    ctx.font = '600 13px "IBM Plex Mono", Consolas, monospace';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText('MANILA · VOL. 04', pad, 70);
    ctx.textAlign = 'center';
    ctx.fillText('INTERACTIVE EDITION', W / 2, 70);
    ctx.textAlign = 'right';
    ctx.fillText('ENUHRI PRESS', W - pad, 70);

    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.font = '700 72px "Newsreader", Georgia, serif';
    ctx.fillText('The Daily Enuhri', W / 2, 134);

    ctx.fillRect(pad, 182, cw, 2);

    ctx.fillStyle = '#2A2F38';
    ctx.font = '400 16px "IBM Plex Sans", system-ui, sans-serif';
    ctx.textBaseline = 'top';
    drawWrappedText(
      ctx,
      `${PROFILE.name} — BSIT developer in Manila completing his 486-hour OJT placement. Building clear UI architecture, resilient front-end systems, QA workflows, and full-stack integrations.`,
      W / 2 - cw * 0.42,
      196,
      cw * 0.84,
      23,
      3
    );
    ctx.fillStyle = ink;
    ctx.fillRect(pad, 266, cw, 2.5);

    // 3 Flagship Articles + Silver Scratch-Off Foil Strips
    let curY = 292;
    const sectionH = 516;

    FLAGSHIPS.forEach((proj, idx) => {
      const lw = Math.round(cw * 0.50);
      const gap = 28;
      const rx = pad + lw + gap;
      const rw = cw - lw - gap;

      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillStyle = '#B8322A';
      ctx.font = '600 13px "IBM Plex Mono", Consolas, monospace';
      ctx.fillText(`${proj.index} · ${proj.kicker}`, pad, curY);

      ctx.fillStyle = ink;
      ctx.font = '700 42px "Newsreader", Georgia, serif';
      ctx.fillText(proj.title, pad, curY + 20);

      ctx.fillStyle = '#474E59';
      ctx.font = '400 15px "IBM Plex Sans", system-ui, sans-serif';
      drawWrappedText(ctx, proj.subtitle, pad, curY + 70, lw, 20, 2);

      let ry = curY + 116;
      [
        ['Role', proj.role],
        ['Built', proj.contribution],
        ['Evidence', proj.evidence],
        ['Stack', proj.stack],
      ].forEach(([k, v]) => {
        ctx.fillStyle = '#535B68';
        ctx.font = '600 12px "IBM Plex Mono", Consolas, monospace';
        ctx.fillText(k, pad, ry + 2);
        ctx.fillStyle = ink;
        ctx.font = '400 13.5px "IBM Plex Sans", system-ui, sans-serif';
        ry = drawWrappedText(ctx, v, pad + 88, ry, lw - 88, 19, 3) + 6;
      });

      // Right taped image card
      const imgBoxH = Math.round((rw - 16) * (10 / 16));
      const cardH = imgBoxH + 44;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(rx, curY + 4, rw, cardH);
      ctx.strokeStyle = 'rgba(24, 26, 31, 0.22)';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(rx + 0.5, curY + 4.5, rw - 1, cardH - 1);

      const ix = rx + 8;
      const iy = curY + 12;
      const iw = rw - 16;
      ctx.fillStyle = '#181D25';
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
        ctx.font = '600 16px "IBM Plex Mono", Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(proj.title.toUpperCase(), ix + iw / 2, iy + imgBoxH / 2);
      }

      // Masking tape strips
      ctx.save();
      ctx.fillStyle = 'rgba(232, 217, 174, 0.88)';
      ctx.translate(rx + 42, curY + 4);
      ctx.rotate(-0.12);
      ctx.fillRect(-26, -8, 52, 16);
      ctx.restore();
      ctx.save();
      ctx.fillStyle = 'rgba(232, 217, 174, 0.88)';
      ctx.translate(rx + rw - 42, curY + 4);
      ctx.rotate(0.11);
      ctx.fillRect(-26, -8, 52, 16);
      ctx.restore();

      // Silver Scratch-Off Foil bar (or revealed build notes if scratched!)
      const foilY = curY + 344;
      const foilH = 136;
      const isScratched = Boolean(scratched?.[proj.id]);

      ctx.save();
      roundRectPath(ctx, pad, foilY, cw, foilH, 8);
      ctx.clip();
      if (isScratched) {
        ctx.fillStyle = '#ECE4D2';
        ctx.fillRect(pad, foilY, cw, foilH);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillStyle = '#1B6B4A';
        ctx.font = '600 12px "IBM Plex Mono", Consolas, monospace';
        ctx.fillText('HOW IT WAS BUILT · REVEALED', pad + 18, foilY + 14);
        let ny = foilY + 36;
        (proj.tearNotes || []).slice(0, 2).forEach((n) => {
          ctx.fillStyle = ink;
          ctx.font = '700 12.5px "IBM Plex Sans", system-ui, sans-serif';
          ctx.fillText(`${n.label}:`, pad + 18, ny);
          ctx.font = '400 12.5px "IBM Plex Sans", system-ui, sans-serif';
          ctx.fillStyle = '#313742';
          ny = drawWrappedText(ctx, n.text, pad + 98, ny, cw - 118, 17, 2) + 6;
        });
      } else {
        const fg = ctx.createLinearGradient(pad, foilY, pad + cw, foilY + foilH);
        fg.addColorStop(0, '#B7BFC9');
        fg.addColorStop(0.26, '#DDE2E8');
        fg.addColorStop(0.52, '#A5AEBB');
        fg.addColorStop(0.78, '#D2D8E0');
        fg.addColorStop(1, '#99A2B0');
        ctx.fillStyle = fg;
        ctx.fillRect(pad, foilY, cw, foilH);
        ctx.strokeStyle = 'rgba(38, 44, 54, 0.12)';
        ctx.lineWidth = 2;
        for (let sx = pad - foilH; sx < pad + cw + foilH; sx += 16) {
          ctx.beginPath();
          ctx.moveTo(sx, foilY);
          ctx.lineTo(sx + foilH * 0.72, foilY + foilH);
          ctx.stroke();
        }
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#1D232C';
        ctx.font = '600 15px "IBM Plex Mono", Consolas, monospace';
        ctx.fillText('SCRATCH TO REVEAL HOW IT WAS BUILT', W / 2, foilY + foilH / 2 - 10);
        ctx.fillStyle = '#3B4250';
        ctx.font = '400 13px "IBM Plex Sans", system-ui, sans-serif';
        ctx.fillText('Drag across silver foil or click Quick Reveal', W / 2, foilY + foilH / 2 + 14);
      }
      ctx.restore();
      roundRectPath(ctx, pad, foilY, cw, foilH, 8);
      ctx.strokeStyle = 'rgba(24, 26, 31, 0.30)';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      if (idx < FLAGSHIPS.length - 1) {
        ctx.fillStyle = 'rgba(24, 26, 31, 0.24)';
        ctx.fillRect(pad, curY + sectionH - 18, cw, 1.5);
      }
      curY += sectionH;
    });

    ctx.restore();
    tex.needsUpdate = true;
  }

  paint({}, {});
  return { tex, paint };
}

function createClipboardSheetTexture() {
  const w = 512;
  const h = 668;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#F7F3E8';
  ctx.fillRect(0, 0, w, h);

  // Faint lined notebook sheet
  ctx.strokeStyle = 'rgba(42, 74, 118, 0.12)';
  ctx.lineWidth = 1;
  for (let y = 110; y < h - 30; y += 28) {
    ctx.beginPath();
    ctx.moveTo(32, y);
    ctx.lineTo(w - 32, y);
    ctx.stroke();
  }

  ctx.fillStyle = '#B8322A';
  ctx.font = '600 12px "IBM Plex Mono", Consolas, monospace';
  ctx.textBaseline = 'top';
  ctx.fillText('STATION 04 · CLIPBOARD', 34, 48);

  ctx.fillStyle = '#181A1F';
  ctx.font = '700 28px "Newsreader", Georgia, serif';
  ctx.fillText('Hub Experiments', 34, 68);

  ctx.fillRect(34, 106, w - 68, 2);

  let y = 128;
  EXPERIMENT_CLIPPINGS.forEach((exp, idx) => {
    ctx.fillStyle = '#181A1F';
    ctx.font = '700 17px "IBM Plex Sans", system-ui, sans-serif';
    ctx.fillText(`0${idx + 1} · ${exp.title}`, 36, y);

    ctx.fillStyle = '#1E4C8A';
    ctx.font = '600 11px "IBM Plex Mono", Consolas, monospace';
    ctx.textAlign = 'right';
    ctx.fillText(exp.tag.toUpperCase(), w - 36, y + 4);
    ctx.textAlign = 'left';

    ctx.fillStyle = '#3F4652';
    ctx.font = '400 13px "IBM Plex Sans", system-ui, sans-serif';
    drawWrappedText(ctx, exp.summary, 36, y + 24, w - 72, 18, 2);

    ctx.fillStyle = 'rgba(24, 26, 31, 0.15)';
    ctx.fillRect(36, y + 74, w - 72, 1);
    y += 96;
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createClipboardWoodTexture() {
  const w = 256;
  const h = 384;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, w, 0);
  g.addColorStop(0, '#784E2F');
  g.addColorStop(0.5, '#8D5F3C');
  g.addColorStop(1, '#6E4629');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += 6) {
    ctx.fillStyle = x % 12 === 0 ? 'rgba(42, 24, 12, 0.16)' : 'rgba(218, 172, 124, 0.08)';
    ctx.fillRect(x, 0, 2, h);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createAirmailTextureBundle() {
  const W = 1024;
  const H = 660;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  function paint({ emailCopied = false } = {}) {
    // Classic warm cream cotton airmail envelope body
    ctx.fillStyle = '#F5EFE2';
    ctx.fillRect(0, 0, W, H);

    // Classic diagonal red & cobalt blue airmail border stripes around perimeter
    const border = 26;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, H);
    ctx.rect(border, border, W - border * 2, H - border * 2);
    ctx.clip('evenodd');

    ctx.fillStyle = '#F5EFE2';
    ctx.fillRect(0, 0, W, H);
    const stripeW = 30;
    for (let x = -H; x < W + H; x += stripeW * 2) {
      ctx.fillStyle = '#B8322A';
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + stripeW * 0.72, 0);
      ctx.lineTo(x - H * 0.45 + stripeW * 0.72, H);
      ctx.lineTo(x - H * 0.45, H);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#1F4B8F';
      ctx.beginPath();
      ctx.moveTo(x + stripeW, 0);
      ctx.lineTo(x + stripeW * 1.72, 0);
      ctx.lineTo(x - H * 0.45 + stripeW * 1.72, H);
      ctx.lineTo(x - H * 0.45 + stripeW, H);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Inner hairline border
    ctx.strokeStyle = 'rgba(24, 26, 31, 0.22)';
    ctx.lineWidth = 2;
    ctx.strokeRect(border, border, W - border * 2, H - border * 2);

    // Subtle folded flap triangle shadow lines on front
    ctx.strokeStyle = 'rgba(72, 58, 42, 0.16)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(border, border);
    ctx.lineTo(W / 2, H * 0.46);
    ctx.lineTo(W - border, border);
    ctx.stroke();

    // PAR AVION badge top-left
    ctx.fillStyle = '#1F4B8F';
    ctx.fillRect(58, 58, 224, 62);
    ctx.strokeStyle = '#F5EFE2';
    ctx.lineWidth = 2;
    ctx.strokeRect(64, 64, 212, 50);
    ctx.fillStyle = '#F5EFE2';
    ctx.font = '700 22px "IBM Plex Mono", Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('PAR AVION', 170, 82);
    ctx.font = '600 13px "IBM Plex Mono", Consolas, monospace';
    ctx.fillText('AIR MAIL · MANILA', 170, 102);

    // Vintage postage stamp top-right
    ctx.fillStyle = '#FAF5EA';
    ctx.fillRect(W - 186, 56, 124, 146);
    ctx.strokeStyle = '#B8322A';
    ctx.lineWidth = 3;
    ctx.strokeRect(W - 178, 64, 108, 130);
    ctx.fillStyle = '#B8322A';
    ctx.font = '700 15px "IBM Plex Mono", Consolas, monospace';
    ctx.fillText('ENUHRI', W - 124, 108);
    ctx.font = '700 26px "Newsreader", Georgia, serif';
    ctx.fillText('05', W - 124, 140);
    ctx.font = '600 11px "IBM Plex Mono", Consolas, monospace';
    ctx.fillText('POSTAGE', W - 124, 170);

    // Circular Manila cancellation postmark
    ctx.save();
    ctx.translate(W - 252, 134);
    ctx.strokeStyle = 'rgba(24, 26, 31, 0.44)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 52, 0, Math.PI * 2);
    ctx.stroke();
    ctx.font = '700 11px "IBM Plex Mono", Consolas, monospace';
    ctx.fillStyle = 'rgba(24, 26, 31, 0.56)';
    ctx.fillText('MANILA PH', 0, -14);
    ctx.fillText('ISSUE 04', 0, 4);
    ctx.fillText('DIRECT', 0, 20);
    ctx.restore();

    // Address lines
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#4B525E';
    ctx.font = '600 15px "IBM Plex Mono", Consolas, monospace';
    ctx.fillText('DIRECT DISPATCH & RÉSUMÉ', 110, 326);

    ctx.fillStyle = '#181A1F';
    ctx.font = '700 42px "Newsreader", Georgia, serif';
    ctx.fillText(PROFILE.name, 110, 354);

    ctx.fillStyle = '#1F4B8F';
    ctx.font = '600 24px "IBM Plex Mono", Consolas, monospace';
    ctx.fillText(PROFILE.email, 110, 418);

    ctx.fillStyle = 'rgba(24, 26, 31, 0.24)';
    ctx.fillRect(110, 456, 620, 2);

    ctx.fillStyle = '#474E59';
    ctx.font = '400 18px "IBM Plex Sans", system-ui, sans-serif';
    ctx.fillText(`${PROFILE.roleLine} · ${PROFILE.school}`, 110, 474);

    if (emailCopied) {
      ctx.save();
      ctx.translate(W - 220, 430);
      ctx.rotate(-0.14);
      ctx.strokeStyle = '#1B6B4A';
      ctx.lineWidth = 4;
      ctx.strokeRect(-110, -34, 220, 68);
      ctx.fillStyle = '#1B6B4A';
      ctx.font = '700 26px "IBM Plex Mono", Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('COPIED ✓', 0, 0);
      ctx.restore();
    }

    tex.needsUpdate = true;
  }

  paint({ emailCopied: false });
  return { tex, paint };
}

function createResumeSheetTexture() {
  const w = 384;
  const h = 512;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#FAF6EC';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(24, 26, 31, 0.14)';
  ctx.strokeRect(18, 18, w - 36, h - 36);
  // Subtle quarter-fold crease crosshairs
  ctx.strokeStyle = 'rgba(72, 58, 42, 0.14)';
  ctx.beginPath();
  ctx.moveTo(w / 2, 0);
  ctx.lineTo(w / 2, h);
  ctx.moveTo(0, h / 2);
  ctx.lineTo(w, h / 2);
  ctx.stroke();

  ctx.fillStyle = '#181A1F';
  ctx.font = '700 22px "Newsreader", Georgia, serif';
  ctx.fillText('Jendrick A. Coniconde', 34, 56);
  ctx.fillStyle = '#535B68';
  ctx.font = '600 11px "IBM Plex Mono", Consolas, monospace';
  ctx.fillText('BSIT · UI · FRONT-END · QA · SYSTEMS', 34, 82);
  ctx.fillStyle = '#181A1F';
  ctx.fillRect(34, 102, w - 68, 2);

  // Representative crisp résumé layout bars
  for (let i = 0; i < 14; i++) {
    const y = 122 + i * 24;
    ctx.fillStyle = i % 4 === 0 ? 'rgba(24, 26, 31, 0.72)' : 'rgba(24, 26, 31, 0.24)';
    ctx.fillRect(34, y, i % 4 === 0 ? 150 : 280 - (i % 3) * 34, i % 4 === 0 ? 8 : 5);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createDisplacedWadGeometry(seedIndex, radius = 0.145) {
  const geo = new THREE.IcosahedronGeometry(radius, 2);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  const s = (seedIndex + 1) * 1.73;

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const nx = v.x / radius;
    const ny = v.y / radius;
    const nz = v.z / radius;
    const f1 = Math.sin(nx * 5.2 + s) * Math.cos(ny * 4.7 - s * 0.7);
    const f2 = Math.sin(nz * 6.4 + nx * 3.1 + s * 1.3);
    const f3 = Math.cos((nx - ny + nz) * 4.2 + s * 2.1);
    const disp = 1.0 + f1 * 0.18 + f2 * 0.12 + f3 * 0.08;
    // Slightly squash vertical height so the crumpled ball sits naturally weighted on the walnut desk
    v.multiplyScalar(disp);
    v.y *= 0.76;
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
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

  // Non-negotiable 60+ FPS performance laws
  renderer.shadowMap.enabled = false;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.setClearColor(0x18110d, 1);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x18110d);
  scene.fog = new THREE.Fog(0x18110d, 18.0, 36.0);

  const camera = new THREE.PerspectiveCamera(36, 16 / 9, 0.1, 48);

  // ---- Lighting: Warm overhead brass-lamp key, warm hemisphere fill, subtle cool rim, lamp pool ----
  const hemiLight = new THREE.HemisphereLight(0xfff1da, 0x261810, 0.96);
  scene.add(hemiLight);

  const keyDir = new THREE.DirectionalLight(0xfff0d4, 1.72);
  keyDir.position.set(2.8, 9.6, 2.4);
  scene.add(keyDir);

  const rimDir = new THREE.DirectionalLight(0x98b5dc, 0.56);
  rimDir.position.set(-5.2, 4.8, -4.6);
  scene.add(rimDir);

  const deskLamp = new THREE.SpotLight(0xffe7bd, 2.15, 22, Math.PI * 0.44, 0.85, 0.65);
  deskLamp.position.set(0.4, 6.2, -2.8);
  deskLamp.target.position.set(0, 0, -2.8);
  scene.add(deskLamp);
  scene.add(deskLamp.target);

  // ---- Pre-Bake Shared Procedural Textures ONCE ----
  const walnut = createWalnutWoodTextures();
  const rectShadowTex = createRoundedRectShadowTexture();
  const radialShadowTex = createRadialShadowTexture();
  const newspaperBundle = createNewspaperCanvasBundle();
  const clipboardSheetTex = createClipboardSheetTexture();
  const clipboardWoodTex = createClipboardWoodTexture();
  const airmailBundle = createAirmailTextureBundle();
  const resumeSheetTex = createResumeSheetTexture();
  const ownedTextures = [
    walnut.colorTex,
    walnut.roughTex,
    rectShadowTex,
    radialShadowTex,
    newspaperBundle.tex,
    clipboardSheetTex,
    clipboardWoodTex,
    airmailBundle.tex,
    resumeSheetTex,
  ];

  // ---- Warm Dark Walnut Table (Y = 0) with Beveled Perimeter Molding ----
  const TABLE_W = 13.6;
  const TABLE_X = 2.2;
  const TABLE_MIN_Z = -6.2;
  let tableDepth = 15.0;
  let tableCenterZ = 1.3;

  const tableGroup = new THREE.Group();
  tableGroup.name = 'walnut-table';
  scene.add(tableGroup);

  const walnutTopMat = new THREE.MeshStandardMaterial({
    map: walnut.colorTex,
    roughnessMap: walnut.roughTex,
    roughness: 0.68,
    metalness: 0.04,
  });
  const walnutTrimMat = new THREE.MeshStandardMaterial({
    color: 0x221711,
    roughness: 0.58,
    metalness: 0.06,
  });

  const tableTopMesh = new THREE.Mesh(new THREE.BoxGeometry(1, 0.24, 1), walnutTopMat);
  tableTopMesh.name = 'walnut-table-top';
  tableGroup.add(tableTopMesh);

  const moldingNorth = new THREE.Mesh(new THREE.BoxGeometry(1, 0.14, 0.18), walnutTrimMat);
  const moldingSouth = new THREE.Mesh(new THREE.BoxGeometry(1, 0.14, 0.18), walnutTrimMat);
  const moldingWest = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 1), walnutTrimMat);
  const moldingEast = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 1), walnutTrimMat);
  tableGroup.add(moldingNorth, moldingSouth, moldingWest, moldingEast);

  function updateTableBounds(maxStationZ) {
    const neededMaxZ = Math.max(8.8, maxStationZ + 3.2);
    tableDepth = neededMaxZ - TABLE_MIN_Z;
    tableCenterZ = (TABLE_MIN_Z + neededMaxZ) / 2;

    tableTopMesh.scale.set(TABLE_W, 1, tableDepth);
    tableTopMesh.position.set(TABLE_X, -0.12, tableCenterZ);

    walnut.colorTex.repeat.set(3.2, 3.6 * (tableDepth / 15.0));
    walnut.roughTex.repeat.set(3.2, 3.6 * (tableDepth / 15.0));

    moldingNorth.scale.set(TABLE_W + 0.36, 1, 1);
    moldingNorth.position.set(TABLE_X, -0.02, TABLE_MIN_Z - 0.09);
    moldingSouth.scale.set(TABLE_W + 0.36, 1, 1);
    moldingSouth.position.set(TABLE_X, -0.02, neededMaxZ + 0.09);
    moldingWest.scale.set(1, 1, tableDepth);
    moldingWest.position.set(TABLE_X - TABLE_W / 2 - 0.09, -0.02, tableCenterZ);
    moldingEast.scale.set(1, 1, tableDepth);
    moldingEast.position.set(TABLE_X + TABLE_W / 2 + 0.09, -0.02, tableCenterZ);
  }

  // ---- Dynamic Layout Anchors (computed from real newspaper aspect ratio) ----
  const KIOSK_Z = -3.80;
  const PAPER_W = 2.50;
  const PAPER_Z_TOP = -2.84;
  const TABLE_Y = 0.012;
  const SLOT_LOCAL_Y = 0.22;
  const SLOT_LOCAL_Z = 0.46; // World Z = -3.34

  let paperLength = 4.94; // Default Z_bot = -2.84 + 4.94 = +2.10
  let cachedDomSizes = {
    kiosk: { w: 520, h: 352 },
    newspaper: { w: 840, h: 1660 },
    book: { w: 1020, h: 674 },
    act4: { w: 1060, h: 640 },
    act5: { w: 1040, h: 640 },
  };

  function getLayoutAnchors() {
    const zTop = PAPER_Z_TOP;
    const zBot = zTop + paperLength;
    const bookClosedAngleRad = (-22.5 * Math.PI) / 180; // +22.5 deg CW viewed from overhead (-Y)
    // Closed book geometric center at (+2.14, Z_bot + 0.14) -> hinge pivot at (CX - 0.62*cos, CZ + 0.62*sin)
    const closedCenterX = 2.14;
    const closedCenterZ = zBot + 0.14;
    const halfCoverW = 0.62;
    const bookClosedX = closedCenterX - halfCoverW * Math.cos(bookClosedAngleRad);
    const bookClosedZ = closedCenterZ + halfCoverW * Math.sin(bookClosedAngleRad);

    const bookOpenX = 2.85;
    const bookOpenZ = zBot + 0.35;

    const wadsBase = [
      { id: SCRAPBOOK_DRAFTS[0].id, x: 4.28, z: bookOpenZ + 0.72, baseRotY: -0.24 },
      { id: SCRAPBOOK_DRAFTS[1].id, x: 4.64, z: bookOpenZ + 0.96, baseRotY: 0.42 },
      { id: SCRAPBOOK_DRAFTS[2].id, x: 4.22, z: bookOpenZ + 1.24, baseRotY: -0.52 },
      { id: SCRAPBOOK_DRAFTS[3].id, x: 4.66, z: bookOpenZ + 1.54, baseRotY: 0.31 },
    ];

    const clipboardX = 5.58;
    const clipboardZ = bookOpenZ + 1.44;

    const airmailX = 4.95;
    const airmailZ = bookOpenZ + 3.00;

    return {
      zTop,
      zBot,
      bookClosedAngleRad,
      bookClosedX,
      bookClosedZ,
      bookClosedCenter: { x: closedCenterX, z: closedCenterZ },
      bookOpenX,
      bookOpenZ,
      wadsBase,
      clipboardX,
      clipboardZ,
      airmailX,
      airmailZ,
    };
  }

  let anchors = getLayoutAnchors();
  updateTableBounds(anchors.airmailZ);

  // ===========================================================================
  // LANDMARK 01: 3D Retro Print-Kiosk (Station 01)
  // ===========================================================================
  const kioskRig = buildKioskRig(THREE, {
    position: [0, 0, KIOSK_Z],
    contactShadowTex: rectShadowTex,
  });
  scene.add(kioskRig.group);

  // ===========================================================================
  // LANDMARK 02: Single Persistent 3D Segmented Newspaper ("The Daily Enuhri")
  // ===========================================================================
  const SEG_X = 16;
  const SEG_Z = 64;
  const paperGeo = new THREE.PlaneGeometry(PAPER_W, 1, SEG_X, SEG_Z);
  const paperMat = new THREE.MeshStandardMaterial({
    map: newspaperBundle.tex,
    roughness: 0.90,
    metalness: 0.0,
    alphaTest: 0.5,
    side: THREE.DoubleSide,
  });
  const paperMesh = new THREE.Mesh(paperGeo, paperMat);
  paperMesh.name = 'station-02-newspaper';
  paperMesh.frustumCulled = false;
  paperMesh.renderOrder = 2;
  scene.add(paperMesh);

  // Baked soft contact shadow underneath flat newspaper
  const paperShadowMat = new THREE.MeshBasicMaterial({
    map: rectShadowTex,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
  });
  const paperShadowMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), paperShadowMat);
  paperShadowMesh.rotation.x = -Math.PI / 2;
  paperShadowMesh.position.set(0, 0.002, 0);
  paperShadowMesh.renderOrder = 1;
  scene.add(paperShadowMesh);

  const pAttr = paperGeo.attributes.position;
  const uvAttr = paperGeo.attributes.uv;
  const basePaperVerts = [];
  for (let i = 0; i < pAttr.count; i++) {
    basePaperVerts.push({
      bx: pAttr.getX(i),
      // v = 1 is top masthead (trailing out of mouth); v = 0 is bottom StudyQuest (leading edge)
      v: uvAttr.getY(i),
    });
  }

  const paperStats = {
    minLocalZ: 0,
    maxLocalZ: 0,
    worldMinZ: 0,
    worldMaxZ: 0,
  };

  function marchPaperProfileLocal(outDist) {
    // Hidden tail inside printer (outDist <= 0): strictly bounded inside housing (localZ >= -0.02 >= -0.25!)
    if (outDist <= 0) {
      const d = -outDist;
      const throatRun = 0.40; // localZ from +0.46 back to +0.06
      if (d <= throatRun) {
        return { y: SLOT_LOCAL_Y, z: SLOT_LOCAL_Z - d, onTable: false };
      }
      const R0 = 0.066;
      const centerY = SLOT_LOCAL_Y - R0;
      const centerZ = SLOT_LOCAL_Z - throatRun; // +0.06
      // Closed-form tight internal coil (zero slow while-loop for 5+ unit length!)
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

    // Smooth gravity drop out of rollers onto TABLE_Y = 0.012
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

  let currentExtrudeAmt = 0.06;
  let currentFlattenAmt = 0;

  function updateNewspaperMesh(extrudeAmt, flattenAmt = 0, hoverTwitch = 0) {
    currentExtrudeAmt = clamp01(extrudeAmt);
    currentFlattenAmt = clamp01(flattenAmt);

    const visibleLen = paperLength * Math.max(0.055, currentExtrudeAmt) + hoverTwitch * 0.04;
    let minLocalZ = Infinity;
    let maxLocalZ = -Infinity;

    const flatTopLocalZ = PAPER_Z_TOP - KIOSK_Z; // +0.96 local

    for (let i = 0; i < pAttr.count; i++) {
      const { bx, v } = basePaperVerts[i];
      // s = 0 at masthead top (v = 1), s = paperLength at StudyQuest bottom (v = 0)
      const s = (1 - v) * paperLength;
      const outDist = s - (paperLength - visibleLen);

      let localY;
      let localZ;

      if (currentFlattenAmt >= 0.999) {
        localY = TABLE_Y;
        localZ = flatTopLocalZ + s;
      } else {
        const prof = marchPaperProfileLocal(outDist);
        localY = prof.y;
        localZ = prof.z;
        if (currentFlattenAmt > 0) {
          localY = lerp(localY, TABLE_Y, currentFlattenAmt);
          localZ = lerp(localZ, flatTopLocalZ + s, currentFlattenAmt);
        }
        if (!prof.onTable && outDist > 0 && currentFlattenAmt < 0.85) {
          const curl = (1 - currentFlattenAmt) * Math.max(0, Math.abs(bx) / (PAPER_W / 2) - 0.55) * 0.022;
          localY += curl;
        }
      }

      if (localZ < minLocalZ) minLocalZ = localZ;
      if (localZ > maxLocalZ) maxLocalZ = localZ;

      pAttr.setXYZ(i, bx, localY, KIOSK_Z + localZ);
    }

    pAttr.needsUpdate = true;
    paperGeo.computeVertexNormals();
    paperGeo.computeBoundingSphere();

    paperStats.minLocalZ = +minLocalZ.toFixed(4);
    paperStats.maxLocalZ = +maxLocalZ.toFixed(4);
    paperStats.worldMinZ = +(KIOSK_Z + minLocalZ).toFixed(4);
    paperStats.worldMaxZ = +(KIOSK_Z + maxLocalZ).toFixed(4);

    // Update contact shadow decal under flattened paper
    const shadowVis = Math.max(0, currentFlattenAmt * 0.62);
    paperShadowMat.opacity = shadowVis;
    paperShadowMesh.visible = shadowVis > 0.01;
    paperShadowMesh.scale.set(PAPER_W + 0.24, paperLength + 0.24, 1);
    paperShadowMesh.position.set(0, 0.002, PAPER_Z_TOP + paperLength / 2 + 0.02);
  }

  // Decode flagship screenshots off-path for crisp 3D newspaper canvas texture
  const loadedFlagshipImgs = {};
  let latestScratchedProjects = { ...(initialData.scratchedProjects || {}) };
  FLAGSHIPS.forEach((proj) => {
    if (!proj.image) return;
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      if (disposed) return;
      loadedFlagshipImgs[proj.id] = img;
      newspaperBundle.paint(loadedFlagshipImgs, latestScratchedProjects);
      requestSingleRender();
    };
    img.src = proj.image;
  });

  // ===========================================================================
  // LANDMARK 03: Real Three.js 3D Hardcover Field Notebook (Station 03)
  // ===========================================================================
  const book3D = createBook3D(THREE, {
    contactShadowTex: rectShadowTex,
    onTextureUpdated: () => requestSingleRender(),
  });
  scene.add(book3D.group);

  let bookOpenProgress = 0; // 0 = closed angled beside StudyQuest, 1 = open flat at (2.85, bookOpenZ)
  let bookOpenTarget = 0;
  let bookOpenAnim = null; // { startMs, duration, from, to }
  let bookTurnAnim = null; // { startMs, duration, fromSpread, toSpread }
  let mobileBookSide = 'left';

  function applyBookWorldTransform(openP, linearCover = false) {
    const p = clamp01(openP);
    const e = linearCover ? easeOutCubic(p) : easeInOutCubic(p);
    book3D.group.position.set(
      lerp(anchors.bookClosedX, anchors.bookOpenX, e),
      0.015,
      lerp(anchors.bookClosedZ, anchors.bookOpenZ, e)
    );
    book3D.group.rotation.y = lerp(anchors.bookClosedAngleRad, 0, e);
    book3D.setOpenProgress(linearCover ? p : e);
  }

  // ===========================================================================
  // LANDMARK 04: 4 Shaking 3D Crumpled Paper Wads + 3D Wooden Clipboard
  // ===========================================================================
  const wadsGroup = new THREE.Group();
  wadsGroup.name = 'station-04-wads';
  scene.add(wadsGroup);

  const wadTints = ['#F4EDE0', '#EFECE2', '#F3E7CE', '#F5EFE4'];
  const wadRecords = [];
  const wadClickMeshes = [];

  for (let i = 0; i < 4; i++) {
    const tex = createWadPaperTexture(wadTints[i]);
    ownedTextures.push(tex);
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.94,
      metalness: 0.0,
      flatShading: true,
    });
    const geo = createDisplacedWadGeometry(i, 0.145 + (i % 2) * 0.012);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = `crumpled-wad-${i}`;
    mesh.userData = { propId: 'scrapbook', wadId: SCRAPBOOK_DRAFTS[i]?.id || `wad-${i}`, wadIndex: i };

    const holder = new THREE.Group();
    const shMat = new THREE.MeshBasicMaterial({
      map: radialShadowTex,
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
    });
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.42), shMat);
    sh.rotation.x = -Math.PI / 2;
    sh.position.set(0.01, 0.002, 0.015);
    sh.renderOrder = 1;
    holder.add(sh);

    mesh.position.set(0, 0.115, 0);
    holder.add(mesh);
    wadsGroup.add(holder);

    wadRecords.push({
      holder,
      mesh,
      phaseOffset: i * 0.55,
      shakeAngleDeg: 0,
      baseRotY: anchors.wadsBase[i].baseRotY,
    });
    wadClickMeshes.push(mesh);
  }

  // Real 3D Wooden Clipboard (Station 04 Right)
  const clipboardGroup = new THREE.Group();
  clipboardGroup.name = 'station-04-clipboard';
  scene.add(clipboardGroup);

  const clipShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.44, 1.84),
    new THREE.MeshBasicMaterial({ map: rectShadowTex, transparent: true, opacity: 0.72, depthWrite: false })
  );
  clipShadow.rotation.x = -Math.PI / 2;
  clipShadow.position.set(0.02, 0.002, 0.02);
  clipShadow.renderOrder = 1;
  clipboardGroup.add(clipShadow);

  const clipBoardMat = new THREE.MeshStandardMaterial({
    map: clipboardWoodTex,
    roughness: 0.66,
    metalness: 0.04,
  });
  const clipBoardMesh = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.032, 1.56), clipBoardMat);
  clipBoardMesh.position.set(0, 0.016, 0);
  clipBoardMesh.name = 'clipboard-board';
  clipboardGroup.add(clipBoardMesh);

  // Stacked white Hub Experiment sheets on clipboard
  const underSheetMat = new THREE.MeshStandardMaterial({ color: 0xede6d8, roughness: 0.92, metalness: 0.0 });
  const sheet1 = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.008, 1.34), underSheetMat);
  sheet1.position.set(0.012, 0.036, 0.05);
  sheet1.rotation.y = 0.018;
  clipboardGroup.add(sheet1);

  const sheet2 = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.008, 1.34), underSheetMat);
  sheet2.position.set(-0.008, 0.043, 0.045);
  sheet2.rotation.y = -0.012;
  clipboardGroup.add(sheet2);

  const topClipSheetMat = new THREE.MeshStandardMaterial({
    map: clipboardSheetTex,
    roughness: 0.90,
    metalness: 0.0,
  });
  const topClipSheet = new THREE.Mesh(new THREE.PlaneGeometry(1.02, 1.32), topClipSheetMat);
  topClipSheet.rotation.x = -Math.PI / 2;
  topClipSheet.position.set(0, 0.049, 0.05);
  topClipSheet.name = 'clipboard-sheet';
  clipboardGroup.add(topClipSheet);

  // Brushed steel spring-clip clasp at top of clipboard
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xc2c9d2, roughness: 0.28, metalness: 0.82 });
  const clipBase = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.022, 0.14), steelMat);
  clipBase.position.set(0, 0.042, -0.66);
  const clipSpring = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.40, 14), steelMat);
  clipSpring.rotation.z = Math.PI / 2;
  clipSpring.position.set(0, 0.064, -0.64);
  const clipClamp = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.014, 0.14), steelMat);
  clipClamp.position.set(0, 0.056, -0.57);
  clipClamp.rotation.x = 0.08;
  const clipLoop = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.012, 8, 18, Math.PI), steelMat);
  clipLoop.rotation.x = -Math.PI / 2;
  clipLoop.position.set(0, 0.054, -0.71);
  clipboardGroup.add(clipBase, clipSpring, clipClamp, clipLoop);

  // ===========================================================================
  // LANDMARK 05: Real 3D Striped Airmail Envelope + Folded Résumé Sheet
  // ===========================================================================
  const airmailGroup = new THREE.Group();
  airmailGroup.name = 'station-05-airmail';
  scene.add(airmailGroup);

  const envW = 1.95;
  const envD = 1.25;
  const envT = 0.028;

  const envShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(envW + 0.30, envD + 0.30),
    new THREE.MeshBasicMaterial({ map: rectShadowTex, transparent: true, opacity: 0.72, depthWrite: false })
  );
  envShadow.rotation.x = -Math.PI / 2;
  envShadow.position.set(0.02, 0.002, 0.02);
  envShadow.renderOrder = 1;
  airmailGroup.add(envShadow);

  const envSideMat = new THREE.MeshStandardMaterial({ color: 0xe9dfd0, roughness: 0.90, metalness: 0.0 });
  const envTopMat = new THREE.MeshStandardMaterial({ map: airmailBundle.tex, roughness: 0.88, metalness: 0.0 });
  const envBodyMesh = new THREE.Mesh(new THREE.BoxGeometry(envW, envT, envD), [
    envSideMat,
    envSideMat,
    envTopMat, // +Y face (top)
    envSideMat,
    envSideMat,
    envSideMat,
  ]);
  envBodyMesh.position.set(0, envT / 2 + 0.002, 0);
  envBodyMesh.name = 'airmail-envelope-body';
  airmailGroup.add(envBodyMesh);

  // Hinged 3D triangular envelope flap pivoted at top edge (z = -envD / 2)
  const flapPivot = new THREE.Group();
  flapPivot.position.set(0, envT + 0.004, -envD / 2);
  airmailGroup.add(flapPivot);

  const flapShape = new THREE.Shape();
  flapShape.moveTo(-envW / 2 + 0.03, 0);
  flapShape.lineTo(envW / 2 - 0.03, 0);
  flapShape.lineTo(0, -envD * 0.46);
  flapShape.closePath();
  const flapGeo = new THREE.ShapeGeometry(flapShape);
  flapGeo.rotateX(-Math.PI / 2);
  const flapMat = new THREE.MeshStandardMaterial({
    color: 0xf4eee0,
    roughness: 0.88,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  const flapMesh = new THREE.Mesh(flapGeo, flapMat);
  flapMesh.name = 'airmail-flap';
  flapPivot.add(flapMesh);

  // Subtle folded Résumé packet resting neatly to the right of the envelope
  const resumePacketMat = new THREE.MeshStandardMaterial({
    map: resumeSheetTex,
    roughness: 0.90,
    metalness: 0.0,
  });
  const resumePacketMesh = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.018, 1.12), [
    envSideMat,
    envSideMat,
    resumePacketMat,
    envSideMat,
    envSideMat,
    envSideMat,
  ]);
  resumePacketMesh.position.set(1.56, 0.011, 0.02);
  resumePacketMesh.rotation.y = 0.04;
  resumePacketMesh.name = 'airmail-resume-sheet';
  airmailGroup.add(resumePacketMesh);

  let envelopeOpenProgress = 0;
  let envelopeOpenTarget = 0;

  function placeTableLandmarks() {
    anchors = getLayoutAnchors();
    updateTableBounds(anchors.airmailZ);

    applyBookWorldTransform(bookOpenProgress);

    for (let i = 0; i < wadRecords.length; i++) {
      const wb = anchors.wadsBase[i];
      wadRecords[i].holder.position.set(wb.x, 0, wb.z);
    }

    clipboardGroup.position.set(anchors.clipboardX, 0.002, anchors.clipboardZ);
    clipboardGroup.rotation.y = -0.04;

    airmailGroup.position.set(anchors.airmailX, 0.002, anchors.airmailZ);
    airmailGroup.rotation.y = 0.015;
  }

  placeTableLandmarks();
  updateNewspaperMesh(0.06, 0, 0);

  // ===========================================================================
  // Interactive Raycasting & 3D-to-2D Projection Helpers
  // ===========================================================================
  let width = Math.max(1, canvas.clientWidth || window.innerWidth || 1280);
  let height = Math.max(1, canvas.clientHeight || window.innerHeight || 800);

  function cacheOverlayDimensions() {
    const readDim = (el, fallback) => {
      if (!el) return fallback;
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      return {
        w: w > 20 ? w : fallback.w,
        h: h > 20 ? h : fallback.h,
      };
    };
    cachedDomSizes.kiosk = readDim(overlays.kioskScreenEl, { w: 520, h: 352 });
    cachedDomSizes.book = readDim(overlays.bookSpreadEl, { w: 1020, h: 674 });
    cachedDomSizes.act4 = readDim(overlays.act4El, { w: 1060, h: 640 });
    cachedDomSizes.act5 = readDim(overlays.act5El, { w: 1040, h: 640 });
    if (overlays.newspaperEl && overlays.newspaperEl.offsetWidth > 80 && overlays.newspaperEl.offsetHeight > 120) {
      cachedDomSizes.newspaper = {
        w: overlays.newspaperEl.offsetWidth,
        h: overlays.newspaperEl.offsetHeight,
      };
    }
  }

  const tmpVecs = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const tmpPoint = new THREE.Vector3();

  function hidePlaneOverlay(el) {
    if (!el) return;
    if (el.style.visibility !== 'hidden' || el.style.opacity !== '0') {
      el.style.opacity = '0';
      el.style.visibility = 'hidden';
      el.style.pointerEvents = 'none';
    }
  }

  function projectPlaneOverlay(el, worldCorners, logicalSize, opacity, interactive) {
    if (!el) return;
    if (opacity <= 0.02) {
      hidePlaneOverlay(el);
      return;
    }
    const dst = [];
    for (let i = 0; i < 4; i++) {
      tmpVecs[i].copy(worldCorners[i]).project(camera);
      if (tmpVecs[i].z > 1.02) {
        hidePlaneOverlay(el);
        return;
      }
      dst.push([
        ((tmpVecs[i].x + 1) * 0.5) * width,
        ((-tmpVecs[i].y + 1) * 0.5) * height,
      ]);
    }
    const src = [
      [0, 0],
      [logicalSize.w, 0],
      [logicalSize.w, logicalSize.h],
      [0, logicalSize.h],
    ];
    const matrix = solveHomography(src, dst);
    if (!matrix) {
      hidePlaneOverlay(el);
      return;
    }
    el.style.transform = matrix;
    el.style.opacity = opacity >= 0.995 ? '1' : opacity.toFixed(3);
    el.style.visibility = 'visible';
    el.style.pointerEvents = interactive && opacity > 0.65 ? 'auto' : 'none';
  }

  function projectBadge(el, worldPos, visible, interactive = true) {
    if (!el) return;
    if (!visible) {
      hidePlaneOverlay(el);
      return;
    }
    tmpPoint.copy(worldPos).project(camera);
    if (tmpPoint.z > 1 || tmpPoint.z < -1) {
      hidePlaneOverlay(el);
      return;
    }
    const sx = ((tmpPoint.x + 1) * 0.5) * width;
    const sy = ((-tmpPoint.y + 1) * 0.5) * height;
    const padX = Math.min(90, width * 0.14);
    const padY = 52;
    const cx = clamp(sx, padX, width - padX);
    const cy = clamp(sy, padY, height - padY);
    el.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0) translate(-50%, -50%)`;
    el.style.opacity = '1';
    el.style.visibility = 'visible';
    el.style.pointerEvents = interactive ? 'auto' : 'none';
  }

  function projectHubTags(visible) {
    const container = overlays.hubTagsContainer;
    if (!container) return;
    const tags = container.querySelectorAll('[data-hub-tag]');
    if (!visible) {
      container.style.opacity = '0';
      container.style.visibility = 'hidden';
      container.style.pointerEvents = 'none';
      tags.forEach((tag) => {
        tag.style.pointerEvents = 'none';
      });
      return;
    }
    container.style.opacity = '1';
    container.style.visibility = 'visible';
    container.style.pointerEvents = 'none';

    const bookAnchorX = bookOpenProgress > 0.5 ? anchors.bookOpenX : anchors.bookClosedCenter.x;
    const bookAnchorZ = bookOpenProgress > 0.5 ? anchors.bookOpenZ : anchors.bookClosedCenter.z;

    const anchorMap = {
      kiosk: new THREE.Vector3(0, 1.15, KIOSK_Z + 0.55),
      newspaper: new THREE.Vector3(0, 0.12, anchors.zTop + paperLength * 0.42),
      notebook: new THREE.Vector3(bookAnchorX, 0.28, bookAnchorZ - 0.18),
      scrapbook: new THREE.Vector3(4.98, 0.22, anchors.clipboardZ - 0.18),
      contact: new THREE.Vector3(anchors.airmailX, 0.18, anchors.airmailZ - 0.05),
    };

    tags.forEach((tag) => {
      const id = tag.getAttribute('data-hub-tag');
      const pt = anchorMap[id];
      if (!pt) return;
      tmpPoint.copy(pt).project(camera);
      if (tmpPoint.z > 1) {
        tag.style.opacity = '0';
        tag.style.pointerEvents = 'none';
        return;
      }
      const sx = clamp(((tmpPoint.x + 1) * 0.5) * width, 84, width - 84);
      const sy = clamp(((-tmpPoint.y + 1) * 0.5) * height, 108, Math.max(120, height - 96));
      tag.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -50%)`;
      tag.style.opacity = '1';
      tag.style.visibility = 'visible';
      tag.style.pointerEvents = 'auto';
    });
  }

  // ===========================================================================
  // Camera Waypoints & Smooth State Machine
  // ===========================================================================
  function getStationCameraPose(stationId, scrollT = 0) {
    const vw = width;
    const vh = height;
    const aspect = Math.max(0.35, vw / Math.max(1, vh));
    const narrow = vw <= 768;

    if (stationId === 'kiosk') {
      const fov = narrow ? 42 : 35;
      const tanH = Math.tan(THREE.MathUtils.degToRad(fov / 2));
      const desiredHalfW = narrow ? 1.48 : 2.15;
      const dist = Math.max(narrow ? 4.4 : 4.2, desiredHalfW / (tanH * aspect) + 0.55);
      return {
        pos: [0, narrow ? 1.56 : 1.72, KIOSK_Z + dist],
        target: [0, narrow ? 0.92 : 0.88, KIOSK_Z + 0.08],
        fov,
      };
    }

    if (stationId === 'newspaper') {
      const fov = 34;
      const tanH = Math.tan(THREE.MathUtils.degToRad(fov / 2));
      // Target projected width of 2.50-unit broadsheet: leaves generous walnut flanks on desktop
      // so the giant angled 3D book sits visibly bottom-right without clipping StudyQuest!
      let targetPaperPx;
      if (vw >= 1400) targetPaperPx = 790;
      else if (vw >= 1200) targetPaperPx = 720;
      else if (vw >= 900) targetPaperPx = Math.min(720, vw * 0.68);
      else targetPaperPx = Math.min(vw - 24, cachedDomSizes.newspaper.w);

      const visW = PAPER_W * (vw / Math.max(220, targetPaperPx));
      const visH = visW / aspect;
      const camY = TABLE_Y + (visH / 2) / tanH;
      const pxPerUnit = vw / visW;

      // Top at scroll = 0.0: kiosk front chin (-3.35) & tray lip (-3.22) remain visible above top edge!
      const zViewTopStart = Math.min(anchors.zTop - 0.36, -3.28);
      const tgtZStart = zViewTopStart + visH / 2;

      // Bottom at scroll = 1.0: stops with ~90px of warm walnut wood below StudyQuest's bottom edge!
      const bottomWoodUnits = (narrow ? 68 : 92) / pxPerUnit;
      const zViewBotEnd = anchors.zBot + bottomWoodUnits;
      const tgtZEnd = Math.max(tgtZStart + 0.05, zViewBotEnd - visH / 2);

      const tgtZ = lerp(tgtZStart, tgtZEnd, clamp01(scrollT));
      return {
        pos: [0, camY, tgtZ + 0.002],
        target: [0, TABLE_Y, tgtZ],
        fov,
      };
    }

    if (stationId === 'notebook') {
      const fov = narrow ? 42 : 46;
      const tanH = Math.tan(THREE.MathUtils.degToRad(fov / 2));
      if (narrow) {
        // Mobile single-page framing so Passport <dd> stays crisp & >120px wide!
        const pageCenterX = mobileBookSide === 'right' ? anchors.bookOpenX + 0.59 : anchors.bookOpenX - 0.59;
        const needW = 1.32;
        const needH = 1.88;
        const distW = (needW / 2) / (tanH * aspect);
        const distH = (needH / 2) / tanH;
        const camY = 0.05 + Math.max(distW, distH);
        return {
          pos: [pageCenterX, camY, anchors.bookOpenZ + 0.02],
          target: [pageCenterX, 0.04, anchors.bookOpenZ],
          fov,
        };
      }
      // Desktop framing: opens centered nicely with extra bottom-right walnut wood so the 4 shaking wads visibly peek!
      const needW = 3.78;
      const needH = 2.38;
      const distW = (needW / 2) / (tanH * aspect);
      const distH = (needH / 2) / tanH;
      const camY = 0.05 + Math.max(distW, distH);
      const cx = anchors.bookOpenX + 0.14;
      const cz = anchors.bookOpenZ + 0.11;
      return {
        pos: [cx, camY, cz + 0.04],
        target: [cx, 0.04, cz],
        fov,
      };
    }

    if (stationId === 'scrapbook') {
      const fov = narrow ? 44 : 44;
      const tanH = Math.tan(THREE.MathUtils.degToRad(fov / 2));
      const needW = narrow ? 2.55 : 3.78;
      const needH = narrow ? 2.65 : 2.38;
      const distW = (needW / 2) / (tanH * aspect);
      const distH = (needH / 2) / tanH;
      const camY = 0.05 + Math.max(distW, distH);
      const cx = 4.98;
      const cz = anchors.bookOpenZ + 1.50;
      return {
        pos: [cx, camY, cz + 0.04],
        target: [cx, 0.04, cz],
        fov,
      };
    }

    if (stationId === 'contact') {
      const fov = narrow ? 44 : 44;
      const tanH = Math.tan(THREE.MathUtils.degToRad(fov / 2));
      const needW = narrow ? 2.45 : 3.66;
      const needH = narrow ? 2.60 : 2.28;
      const distW = (needW / 2) / (tanH * aspect);
      const distH = (needH / 2) / tanH;
      const camY = 0.05 + Math.max(distW, distH);
      const cx = anchors.airmailX + 0.24;
      const cz = anchors.airmailZ;
      return {
        pos: [cx, camY, cz + 0.04],
        target: [cx, 0.04, cz],
        fov,
      };
    }

    // Overhead 3D Desk Hub: frames ALL 5 real 3D landmarks simultaneously with top/bottom breathing room
    const fov = 42;
    const tanH = Math.tan(THREE.MathUtils.degToRad(fov / 2));
    const minX = -2.35;
    const maxX = 7.15;
    const minZ = KIOSK_Z - 2.15;
    const maxZ = anchors.airmailZ + 2.25;
    const spanX = maxX - minX;
    const spanZ = maxZ - minZ;
    const cx = (minX + maxX) / 2;
    const cz = (minZ + maxZ) / 2;
    const distW = ((spanX / 2) / (tanH * aspect)) * 1.12;
    const distH = ((spanZ / 2) / tanH) * 1.18;
    const camY = Math.max(13.0, distW, distH);
    return {
      pos: [cx, camY, cz + 1.05],
      target: [cx, 0.0, cz],
      fov,
    };
  }

  // ---- Runtime State ----
  let disposed = false;
  let contextLost = false;
  let rafId = null;
  let lastFrameMs = 0;

  let activeStation = 'kiosk'; // 'kiosk' | 'newspaper' | 'notebook' | 'scrapbook' | 'contact' | 'hub'
  let printMode = 'idle'; // 'idle' | 'printing' | 'done'
  let printStage = 'idle'; // 'idle' | 'ignition' | 'extrude' | 'aerial' | 'done'
  let printStartMs = 0;
  let frozenSample = false;

  let scrollTarget = 0;
  let scrollSmooth = 0;

  let hoverPrint = false;
  let pointerNDCX = 0;
  let pointerNDCY = 0;
  let smoothPX = 0;
  let smoothPY = 0;
  let smoothTwitch = 0;

  // Live camera pose (interpolated smoothly on station flights)
  const initialPose = getStationCameraPose('kiosk', 0);
  const camPos = new THREE.Vector3(...initialPose.pos);
  const camTarget = new THREE.Vector3(...initialPose.target);
  let camFov = initialPose.fov;

  let cameraFlight = null; // { startMs, duration, fromPos, fromTarget, fromFov, toStation }
  let pendingBookOpenAfterFlight = false;

  const STAGE_IGNITION_END = 0.30;
  const STAGE_EXTRUDE_END = 1.50;
  const STAGE_AERIAL_END = 2.40;

  function setCameraImmediate(pose) {
    camPos.set(...pose.pos);
    camTarget.set(...pose.target);
    camFov = pose.fov;
    camera.position.copy(camPos);
    camera.lookAt(camTarget);
    if (Math.abs(camera.fov - camFov) > 0.02) {
      camera.fov = camFov;
      camera.updateProjectionMatrix();
    }
  }

  function startCameraFlight(toStation, durationMs = 780, easeMode = 'inOut') {
    if (isReducedMotion() || durationMs <= 0) {
      cameraFlight = null;
      const pose = getStationCameraPose(toStation, scrollSmooth);
      setCameraImmediate(pose);
      return;
    }
    cameraFlight = {
      startMs: performance.now(),
      duration: durationMs,
      fromPos: camPos.clone(),
      fromTarget: camTarget.clone(),
      fromFov: camFov,
      toStation,
      easeMode,
    };
  }

  function needsContinuousLoop() {
    if (disposed || contextLost || frozenSample || document.hidden) return false;
    if (printMode === 'printing') return true;
    if (cameraFlight) return true;
    if (bookOpenAnim) return true;
    if (bookTurnAnim) return true;
    if (Math.abs(envelopeOpenTarget - envelopeOpenProgress) > 0.002) return true;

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

    if (activeStation === 'newspaper') {
      // Strictly sleep at 0 FPS once scroll has settled!
      return Math.abs(scrollSmooth - scrollTarget) > 0.00025;
    }

    // In Act 3 / Act 4 / Hub with reduced-motion OFF, run lightweight rAF for periodic 1.5-2 deg wad quiver
    if (!isReducedMotion() && (activeStation === 'notebook' || activeStation === 'scrapbook' || activeStation === 'hub')) {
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

  function updateWadShake(nowSec) {
    const rm = isReducedMotion();
    const allowShake = !rm && (activeStation === 'notebook' || activeStation === 'scrapbook' || activeStation === 'hub');
    for (let i = 0; i < wadRecords.length; i++) {
      const rec = wadRecords[i];
      if (!allowShake) {
        rec.shakeAngleDeg = 0;
        rec.mesh.rotation.set(0, rec.baseRotY, 0);
        rec.mesh.position.y = 0.115;
        continue;
      }
      // Periodic gentle quiver every ~2.2s, staggered by 0.55s per wad so subtle organic motion stays alive
      const cycle = (nowSec + rec.phaseOffset) % 2.2;
      let angleDeg = 0;
      let hopY = 0;
      if (cycle < 0.56) {
        const u = cycle / 0.56;
        const env = Math.sin(Math.PI * u);
        angleDeg = Math.sin(u * Math.PI * 5) * 1.9 * env;
        hopY = Math.abs(Math.sin(u * Math.PI * 2)) * 0.008 * env;
      }
      rec.shakeAngleDeg = +angleDeg.toFixed(3);
      const rad = (angleDeg * Math.PI) / 180;
      rec.mesh.rotation.set(rad * 0.65, rec.baseRotY + rad, rad * 0.85);
      rec.mesh.position.y = 0.115 + hopY;
    }
  }

  function updateAllOverlays(kioskOverlayOpacity = 1) {
    camera.updateMatrixWorld(true);
    kioskRig.group.updateMatrixWorld(true);
    book3D.group.updateMatrixWorld(true);

    // 1. Act 1 CRT Screen Overlay
    if (activeStation === 'kiosk' && !cameraFlight && kioskOverlayOpacity > 0.02) {
      const corners = kioskRig.screenCorners.map((obj, idx) => {
        obj.getWorldPosition(tmpVecs[idx]);
        return tmpVecs[idx].clone();
      });
      projectPlaneOverlay(
        overlays.kioskScreenEl,
        corners,
        cachedDomSizes.kiosk,
        kioskOverlayOpacity,
        printMode === 'idle'
      );
    } else {
      hidePlaneOverlay(overlays.kioskScreenEl);
    }

    // 2. Act 2 Live Projected Newspaper Plane
    const showNewspaper = activeStation === 'newspaper' && printMode === 'done' && !cameraFlight;
    if (showNewspaper) {
      const y = TABLE_Y + 0.002;
      const corners = [
        new THREE.Vector3(-PAPER_W / 2, y, anchors.zTop),
        new THREE.Vector3(PAPER_W / 2, y, anchors.zTop),
        new THREE.Vector3(PAPER_W / 2, y, anchors.zBot),
        new THREE.Vector3(-PAPER_W / 2, y, anchors.zBot),
      ];
      projectPlaneOverlay(overlays.newspaperEl, corners, cachedDomSizes.newspaper, 1, true);
    } else {
      hidePlaneOverlay(overlays.newspaperEl);
    }

    // 3. Act 2 Book Peek CTA Badge (visible near bottom of newspaper beside angled 3D book)
    const showBookPeek = showNewspaper && scrollSmooth > 0.62 && bookOpenProgress < 0.05;
    projectBadge(
      overlays.bookCtaEl,
      new THREE.Vector3(anchors.bookClosedCenter.x - 0.16, 0.24, anchors.bookClosedCenter.z - 0.22),
      showBookPeek,
      true
    );

    // 4. Act 3 Live Projected 2-Page Book Spread (STRICTLY hidden during cover swing & 3D turnLeaf!)
    const bookState = book3D.getState();
    const showBookSpread =
      activeStation === 'notebook' &&
      !cameraFlight &&
      !bookOpenAnim &&
      !bookTurnAnim &&
      bookOpenProgress >= 0.99 &&
      !bookState.turning;
    if (showBookSpread) {
      const corners = book3D.spreadCorners.map((obj, idx) => {
        obj.getWorldPosition(tmpVecs[idx]);
        return tmpVecs[idx].clone();
      });
      projectPlaneOverlay(overlays.bookSpreadEl, corners, cachedDomSizes.book, 1, true);
    } else {
      hidePlaneOverlay(overlays.bookSpreadEl);
    }

    // 5. Act 3 Shaking Wads Peek CTA Badge (outside bottom-right of opened book)
    const showWadsPeek = showBookSpread && width > 768;
    projectBadge(
      overlays.wadsCtaEl,
      new THREE.Vector3(4.46, 0.22, anchors.bookOpenZ + 1.04),
      showWadsPeek,
      true
    );

    // 6. Act 4 Projected Wads + Clipboard Inspection Surface
    const showAct4 = activeStation === 'scrapbook' && !cameraFlight;
    if (showAct4) {
      const cx = 4.98;
      const cz = anchors.bookOpenZ + 1.38;
      const hw = 1.66;
      const hh = 1.00;
      const y = 0.06;
      const corners = [
        new THREE.Vector3(cx - hw, y, cz - hh),
        new THREE.Vector3(cx + hw, y, cz - hh),
        new THREE.Vector3(cx + hw, y, cz + hh),
        new THREE.Vector3(cx - hw, y, cz + hh),
      ];
      projectPlaneOverlay(overlays.act4El, corners, cachedDomSizes.act4, 1, true);
    } else {
      hidePlaneOverlay(overlays.act4El);
    }

    // 7. Act 5 Projected Airmail + Résumé Surface
    const showAct5 = activeStation === 'contact' && !cameraFlight;
    if (showAct5) {
      const cx = anchors.airmailX + 0.24;
      const cz = anchors.airmailZ;
      const hw = 1.62;
      const hh = 1.00;
      const y = 0.06;
      const corners = [
        new THREE.Vector3(cx - hw, y, cz - hh),
        new THREE.Vector3(cx + hw, y, cz - hh),
        new THREE.Vector3(cx + hw, y, cz + hh),
        new THREE.Vector3(cx - hw, y, cz + hh),
      ];
      projectPlaneOverlay(overlays.act5El, corners, cachedDomSizes.act5, 1, true);
    } else {
      hidePlaneOverlay(overlays.act5El);
    }

    // 8. Overhead 3D Desk Hub 3D-to-2D Projected Masking-Tape Tags
    projectHubTags(activeStation === 'hub' && !cameraFlight);
  }

  function renderFrame(nowMs, dt) {
    if (disposed || contextLost) return;
    const nowSec = nowMs * 0.001;
    let kioskOverlayOpacity = activeStation === 'kiosk' ? 1 : 0;

    // ---- 1. Print Sequence (Act 1 -> Seamless Camera Glide into Act 2, ZERO CUT) ----
    if (printMode === 'printing') {
      const elapsed = Math.max(0, (nowMs - printStartMs) / 1000);
      const idlePose = getStationCameraPose('kiosk', 0);
      const extrudePose = {
        pos: [0, idlePose.pos[1] + 0.42, idlePose.pos[2] - 0.52],
        target: [0, 0.22, KIOSK_Z + 1.15],
        fov: idlePose.fov,
      };
      const aerialPose = getStationCameraPose('newspaper', 0);

      kioskRig.setIdleTilt(0, 0);

      if (elapsed < STAGE_IGNITION_END) {
        if (printStage !== 'ignition') {
          printStage = 'ignition';
          callbacks.onPrintStageChange?.('ignition');
        }
        const t = easeOutCubic(elapsed / STAGE_IGNITION_END);
        kioskRig.setButtonPress(t);
        kioskRig.setLedState('printing');
        kioskRig.setVibration(Math.sin(t * Math.PI) * -0.012);
        kioskRig.spinRollers(0.16);
        updateNewspaperMesh(lerp(0.06, 0.14, t), 0, 0);
        setCameraImmediate(idlePose);
        kioskOverlayOpacity = 1;
      } else if (elapsed < STAGE_EXTRUDE_END) {
        if (printStage !== 'extrude') {
          printStage = 'extrude';
          callbacks.onPrintStageChange?.('extrude');
        }
        const t = clamp01((elapsed - STAGE_IGNITION_END) / (STAGE_EXTRUDE_END - STAGE_IGNITION_END));
        const camT = easeInOutCubic(Math.min(1, t * 1.15));
        kioskRig.setButtonPress(lerp(1, 0.25, Math.min(1, t * 2)));
        kioskRig.setLedState('printing');
        kioskRig.setVibration(Math.sin(elapsed * 28) * 0.0018);
        kioskRig.spinRollers(0.26);
        updateNewspaperMesh(lerp(0.14, 1.0, easeOutCubic(t)), 0, 0);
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
          fov: lerp(idlePose.fov, extrudePose.fov, camT),
        });
        kioskOverlayOpacity = Math.max(0, 1 - t * 2.2);
      } else if (elapsed < STAGE_AERIAL_END) {
        if (printStage !== 'aerial') {
          printStage = 'aerial';
          callbacks.onPrintStageChange?.('aerial');
        }
        const t = clamp01((elapsed - STAGE_EXTRUDE_END) / (STAGE_AERIAL_END - STAGE_EXTRUDE_END));
        const camT = easeInOutCubic(t);
        const flatT = easeOutCubic(Math.min(1, t / 0.55));
        kioskRig.setButtonPress(0);
        kioskRig.setLedState('done');
        kioskRig.setVibration(0);
        if (flatT < 1) kioskRig.spinRollers(0.10 * (1 - flatT));
        updateNewspaperMesh(1.0, flatT, 0);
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
          fov: lerp(extrudePose.fov, aerialPose.fov, camT),
        });
        kioskOverlayOpacity = 0;
      } else {
        // Print finished — seamlessly enter Act 2 Newspaper with zero cut!
        printMode = 'done';
        printStage = 'done';
        activeStation = 'newspaper';
        scrollTarget = 0;
        scrollSmooth = 0;
        kioskRig.setButtonPress(0);
        kioskRig.setLedState('done');
        kioskRig.setVibration(0);
        updateNewspaperMesh(1.0, 1.0, 0);
        setCameraImmediate(aerialPose);
        kioskOverlayOpacity = 0;
        if (!frozenSample) {
          callbacks.onPrintStageChange?.('done');
          callbacks.onStationChange?.('newspaper', { fromPrint: true });
        }
      }
    } else if (activeStation === 'kiosk' && printMode === 'idle') {
      // Subtle idle pointer parallax & hover paper twitch; settles completely to 0 FPS sleep!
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
      updateNewspaperMesh(0.06, 0, smoothTwitch * jitter);
    }

    // ---- 2. Book Open / Close Cover Swing Animation ----
    if (bookOpenAnim) {
      const u = clamp01((nowMs - bookOpenAnim.startMs) / bookOpenAnim.duration);
      bookOpenProgress = lerp(bookOpenAnim.from, bookOpenAnim.to, u);
      applyBookWorldTransform(bookOpenProgress);
      callbacks.onBookOpenChange?.(bookOpenProgress, bookOpenProgress >= 0.99);
      if (u >= 1) {
        bookOpenProgress = bookOpenAnim.to;
        applyBookWorldTransform(bookOpenProgress);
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
        spread: u < 1 ? bookTurnAnim.toSpread : bookTurnAnim.toSpread,
        progress: eased,
      });
      if (u >= 1) {
        const dest = bookTurnAnim.toSpread;
        bookTurnAnim = null;
        book3D.setSpread(dest);
        callbacks.onBookTurnState?.({ turning: false, spread: dest, progress: 1 });
      }
    }

    // ---- 4. Airmail Hinged Flap Smooth Motion ----
    if (Math.abs(envelopeOpenTarget - envelopeOpenProgress) > 0.001) {
      envelopeOpenProgress = isReducedMotion()
        ? envelopeOpenTarget
        : lerp(envelopeOpenProgress, envelopeOpenTarget, 1 - Math.exp(-8.5 * dt));
      if (Math.abs(envelopeOpenTarget - envelopeOpenProgress) <= 0.002) {
        envelopeOpenProgress = envelopeOpenTarget;
      }
    }
    // Swing flap backward (0 -> -155 deg around local X) so it opens cleanly onto the walnut wood!
    flapPivot.rotation.x = -envelopeOpenProgress * Math.PI * 0.86;

    // ---- 5. Smooth Camera Flight OR Act 2 Scroll Conductor ----
    if (printMode !== 'printing') {
      if (cameraFlight) {
        const u = clamp01((nowMs - cameraFlight.startMs) / cameraFlight.duration);
        const e = cameraFlight.easeMode === 'out' ? easeOutCubic(u) : easeInOutCubic(u);
        const destPose = getStationCameraPose(cameraFlight.toStation, scrollSmooth);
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
        camFov = lerp(cameraFlight.fromFov, destPose.fov, e);
        setCameraImmediate({ pos: camPos.toArray(), target: camTarget.toArray(), fov: camFov });

        if (u >= 1) {
          cameraFlight = null;
          setCameraImmediate(destPose);
          if (pendingBookOpenAfterFlight) {
            pendingBookOpenAfterFlight = false;
          }
        }
      } else if (activeStation === 'newspaper') {
        if (isReducedMotion()) {
          scrollSmooth = scrollTarget;
        } else {
          scrollSmooth = lerp(scrollSmooth, scrollTarget, 1 - Math.exp(-11.0 * dt));
          if (Math.abs(scrollSmooth - scrollTarget) < 0.00025) scrollSmooth = scrollTarget;
        }
        setCameraImmediate(getStationCameraPose('newspaper', scrollSmooth));
      } else {
        setCameraImmediate(getStationCameraPose(activeStation, scrollSmooth));
      }
    }

    // ---- 6. Track Warm Overhead Brass Lamp Gently Over Focal Table Zone ----
    deskLamp.position.set(camTarget.x + 0.8, 6.4, camTarget.z - 0.6);
    deskLamp.target.position.set(camTarget.x, 0, camTarget.z);
    deskLamp.target.updateMatrixWorld();

    // ---- 7. Shaking Crumpled Wads Micro-Quiver ----
    updateWadShake(nowSec);

    // ---- 8. Render Scene + Lock Projected DOM Overlays ----
    renderer.render(scene, camera);
    updateAllOverlays(kioskOverlayOpacity);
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
  // Pointer Raycasting & Resize / Visibility / Context-Loss Listeners
  // ===========================================================================
  const raycaster = new THREE.Raycaster();
  const pointerVec = new THREE.Vector2();
  const cachedRect = { left: 0, top: 0, width: 1, height: 1 };

  function updateCachedCanvasRect() {
    const r = canvas.getBoundingClientRect();
    cachedRect.left = r.left;
    cachedRect.top = r.top;
    cachedRect.width = Math.max(1, r.width);
    cachedRect.height = Math.max(1, r.height);
  }

  function getRaycastTargetsForCurrentStation() {
    if (activeStation === 'kiosk' && printMode === 'idle') {
      return kioskRig.clickTargets.map((m) => ({ mesh: m, propId: 'kiosk' }));
    }
    if (activeStation === 'newspaper') {
      return book3D.clickTargets.map((m) => ({ mesh: m, propId: 'notebook' }));
    }
    if (activeStation === 'notebook') {
      return wadClickMeshes.map((m) => ({ mesh: m, propId: 'scrapbook', wadId: m.userData.wadId }));
    }
    if (activeStation === 'scrapbook') {
      return [
        ...wadClickMeshes.map((m) => ({ mesh: m, propId: 'scrapbook', wadId: m.userData.wadId })),
        { mesh: envBodyMesh, propId: 'contact' },
        { mesh: flapMesh, propId: 'contact' },
      ];
    }
    if (activeStation === 'hub') {
      return [
        ...kioskRig.clickTargets.map((m) => ({ mesh: m, propId: 'kiosk' })),
        { mesh: paperMesh, propId: 'newspaper' },
        ...book3D.clickTargets.map((m) => ({ mesh: m, propId: 'notebook' })),
        ...wadClickMeshes.map((m) => ({ mesh: m, propId: 'scrapbook', wadId: m.userData.wadId })),
        { mesh: clipBoardMesh, propId: 'scrapbook' },
        { mesh: topClipSheet, propId: 'scrapbook' },
        { mesh: envBodyMesh, propId: 'contact' },
        { mesh: flapMesh, propId: 'contact' },
        { mesh: resumePacketMesh, propId: 'contact' },
      ];
    }
    return [];
  }

  function onPointerMove(e) {
    if (disposed || contextLost) return;
    const nx = ((e.clientX - cachedRect.left) / cachedRect.width) * 2 - 1;
    const ny = -(((e.clientY - cachedRect.top) / cachedRect.height) * 2 - 1);

    if (activeStation === 'kiosk' && printMode === 'idle') {
      pointerNDCX = clamp(nx, -1, 1);
      pointerNDCY = clamp(ny, -1, 1);
      if (!isReducedMotion()) startLoop();
    }

    const targets = getRaycastTargetsForCurrentStation();
    if (targets.length === 0) {
      canvas.style.cursor = 'default';
      return;
    }
    pointerVec.set(nx, ny);
    raycaster.setFromCamera(pointerVec, camera);
    const hits = raycaster.intersectObjects(targets.map((t) => t.mesh), false);
    canvas.style.cursor = hits.length > 0 ? 'pointer' : 'default';
  }

  function onCanvasClick(e) {
    if (disposed || contextLost || printMode === 'printing') return;
    const nx = ((e.clientX - cachedRect.left) / cachedRect.width) * 2 - 1;
    const ny = -(((e.clientY - cachedRect.top) / cachedRect.height) * 2 - 1);
    const targets = getRaycastTargetsForCurrentStation();
    if (targets.length === 0) return;

    pointerVec.set(nx, ny);
    raycaster.setFromCamera(pointerVec, camera);
    const hits = raycaster.intersectObjects(targets.map((t) => t.mesh), false);
    if (hits.length === 0) return;

    const hitMesh = hits[0].object;
    const match = targets.find((t) => t.mesh === hitMesh);
    if (!match) return;

    callbacks.onPropClick?.(match.propId, { wadId: match.wadId || null, fromStation: activeStation });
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
    cacheOverlayDimensions();
    if (cachedDomSizes.newspaper.w >= 120 && cachedDomSizes.newspaper.h >= 180) {
      const nextLen = clamp(PAPER_W * (cachedDomSizes.newspaper.h / cachedDomSizes.newspaper.w), 3.4, 9.6);
      if (Math.abs(nextLen - paperLength) > 0.01) {
        paperLength = nextLen;
        placeTableLandmarks();
        updateNewspaperMesh(currentExtrudeAmt, currentFlattenAmt, 0);
      }
    }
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
      updateWadShake(0);
      if (!cameraFlight && !bookOpenAnim && !bookTurnAnim && printMode !== 'printing') {
        stopLoop();
        renderFrame(performance.now(), 0.016);
      }
    } else if (needsContinuousLoop()) {
      startLoop();
    }
  }

  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('click', onCanvasClick);
  canvas.addEventListener('webglcontextlost', onContextLost, false);
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', onVisibilityChange);
  reducedMotionQuery.addEventListener?.('change', onReducedMotionChange);

  // Initial synchronous layout & render (stays asleep at 0 FPS on Act 1 idle!)
  resize();

  // ===========================================================================
  // Public Controller API (Matches Surface-Engineer & QA Contract 1:1)
  // ===========================================================================
  const controller = {
    triggerPrint() {
      if (disposed || contextLost) return false;
      frozenSample = false;
      cameraFlight = null;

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
      printStartMs = performance.now();
      startLoop();
      return true;
    },

    skipPrintAnimation() {
      if (disposed || contextLost) return;
      frozenSample = false;
      cameraFlight = null;
      printMode = 'done';
      printStage = 'done';
      activeStation = 'newspaper';
      scrollTarget = 0;
      scrollSmooth = 0;
      kioskRig.setButtonPress(0);
      kioskRig.setLedState('done');
      kioskRig.setVibration(0);
      updateNewspaperMesh(1.0, 1.0, 0);
      setCameraImmediate(getStationCameraPose('newspaper', 0));
      renderFrame(performance.now(), 0.016);
      callbacks.onPrintStageChange?.('done');
      callbacks.onStationChange?.('newspaper', { fromPrint: true, skipped: true });
    },

    setNewspaperScroll(t, { instant = false } = {}) {
      scrollTarget = clamp01(Number(t) || 0);
      if (instant || isReducedMotion()) {
        scrollSmooth = scrollTarget;
        if (activeStation === 'newspaper' && !cameraFlight && printMode !== 'printing') {
          setCameraImmediate(getStationCameraPose('newspaper', scrollSmooth));
          renderFrame(performance.now(), 0.016);
        }
        return;
      }
      if (activeStation === 'newspaper' && printMode === 'done') {
        startLoop();
      }
    },

    getNewspaperScroll() {
      return { target: scrollTarget, smooth: scrollSmooth };
    },

    openBook({ instant = false } = {}) {
      if (disposed || contextLost) return;
      frozenSample = false;
      // Ensure newspaper is flattened on the walnut desk behind us
      if (printMode !== 'done') {
        printMode = 'done';
        printStage = 'done';
        updateNewspaperMesh(1.0, 1.0, 0);
      }

      const prevStation = activeStation;
      activeStation = 'notebook';
      bookOpenTarget = 1;

      if (instant || isReducedMotion()) {
        bookOpenAnim = null;
        bookOpenProgress = 1;
        applyBookWorldTransform(1);
        cameraFlight = null;
        setCameraImmediate(getStationCameraPose('notebook', scrollSmooth));
        renderFrame(performance.now(), 0.016);
        callbacks.onBookOpenChange?.(1, true);
        callbacks.onStationChange?.('notebook', { prevStation, instant: true });
        if (needsContinuousLoop()) startLoop();
        return;
      }

      bookOpenAnim = {
        startMs: performance.now(),
        duration: 840,
        from: bookOpenProgress,
        to: 1,
      };
      startCameraFlight('notebook', 860, 'out');
      callbacks.onStationChange?.('notebook', { prevStation });
      startLoop();
    },

    closeBook({ instant = false } = {}) {
      if (disposed || contextLost) return;
      frozenSample = false;
      bookTurnAnim = null;
      book3D.clearTurnState();
      bookOpenTarget = 0;

      if (instant || isReducedMotion()) {
        bookOpenAnim = null;
        bookOpenProgress = 0;
        applyBookWorldTransform(0);
        renderFrame(performance.now(), 0.016);
        callbacks.onBookOpenChange?.(0, false);
        return;
      }

      bookOpenAnim = {
        startMs: performance.now(),
        duration: 680,
        from: bookOpenProgress,
        to: 0,
      };
      startLoop();
    },

    turnBookSpread(targetSpread, { instant = false } = {}) {
      if (disposed || contextLost) return;
      frozenSample = false;
      const dest = clamp(Math.round(Number(targetSpread) || 1), 1, 3);
      const current = book3D.getState().currentSpread;
      if (dest === current && !bookTurnAnim) return;

      if (instant || isReducedMotion()) {
        bookTurnAnim = null;
        book3D.setSpread(dest);
        renderFrame(performance.now(), 0.016);
        callbacks.onBookTurnState?.({ turning: false, spread: dest, progress: 1 });
        return;
      }

      const fromSpread = bookTurnAnim ? bookTurnAnim.toSpread : current;
      bookTurnAnim = {
        startMs: performance.now(),
        duration: 650,
        fromSpread,
        toSpread: dest,
      };
      callbacks.onBookTurnState?.({ turning: true, spread: dest, progress: 0 });
      // Immediately hide projected DOM book plane before first curve frame
      hidePlaneOverlay(overlays.bookSpreadEl);
      startLoop();
    },

    goToStation(stationId, { instant = false } = {}) {
      if (disposed || contextLost) return;
      const valid = ['kiosk', 'newspaper', 'notebook', 'scrapbook', 'contact', 'hub'];
      if (!valid.includes(stationId)) return;
      frozenSample = false;

      const prevStation = activeStation;

      if (stationId === 'kiosk') {
        activeStation = 'kiosk';
        printMode = 'idle';
        printStage = 'idle';
        kioskRig.setButtonPress(0);
        kioskRig.setLedState('idle');
        kioskRig.setVibration(0);
        updateNewspaperMesh(0.06, 0, 0);
        startCameraFlight('kiosk', instant ? 0 : 780);
        callbacks.onPrintStageChange?.('idle');
        callbacks.onStationChange?.('kiosk', { prevStation });
        renderFrame(performance.now(), 0.016);
        if (needsContinuousLoop()) startLoop();
        return;
      }

      // Entering any tabletop station ensures printed newspaper lies flat on the walnut desk
      if (printMode !== 'done') {
        printMode = 'done';
        printStage = 'done';
        updateNewspaperMesh(1.0, 1.0, 0);
      }

      if (stationId === 'notebook') {
        this.openBook({ instant });
        return;
      }

      // Leaving notebook back to newspaper closes the book cleanly onto its angled rest pose!
      if (stationId === 'newspaper' && bookOpenProgress > 0.02) {
        this.closeBook({ instant });
      }

      activeStation = stationId;
      startCameraFlight(stationId, instant ? 0 : 800);
      callbacks.onStationChange?.(stationId, { prevStation });
      renderFrame(performance.now(), 0.016);
      if (needsContinuousLoop()) startLoop();
    },

    setHoverPrint(active) {
      const next = Boolean(active);
      if (next === hoverPrint) return;
      hoverPrint = next;
      if (activeStation === 'kiosk' && printMode === 'idle') {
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
        latestScratchedProjects = { ...snapshot.scratchedProjects };
        newspaperBundle.paint(loadedFlagshipImgs, latestScratchedProjects);
        dirty = true;
      }
      if (snapshot.verifiedStamps) {
        book3D.syncState({ verifiedStamps: snapshot.verifiedStamps });
        dirty = true;
      }
      if (typeof snapshot.envelopeOpen === 'boolean') {
        const nextT = snapshot.envelopeOpen ? 1 : 0;
        if (nextT !== envelopeOpenTarget) {
          envelopeOpenTarget = nextT;
          dirty = true;
          if (!isReducedMotion()) startLoop();
        }
      }
      if (typeof snapshot.emailCopied === 'boolean') {
        airmailBundle.paint({ emailCopied: snapshot.emailCopied });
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

    syncNewspaperMetrics(domW, domH) {
      if (disposed || contextLost) return;
      const w = Number(domW);
      const h = Number(domH);
      if (!Number.isFinite(w) || !Number.isFinite(h) || w < 120 || h < 180) return;

      cachedDomSizes.newspaper = { w, h };
      const nextLen = clamp(PAPER_W * (h / w), 3.4, 9.6);
      if (Math.abs(nextLen - paperLength) > 0.01) {
        paperLength = nextLen;
        placeTableLandmarks();
        updateNewspaperMesh(currentExtrudeAmt, currentFlattenAmt, 0);
        if (!cameraFlight && printMode !== 'printing') {
          setCameraImmediate(getStationCameraPose(activeStation, scrollSmooth));
        }
      }
      cacheOverlayDimensions();
      requestSingleRender();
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
      cameraFlight = null;
      bookOpenProgress = p;
      bookOpenTarget = p;
      applyBookWorldTransform(p, true);

      const startPose = getStationCameraPose('newspaper', 1.0);
      const endPose = getStationCameraPose('notebook', 1.0);
      // Lead camera smoothly ahead with easeOutCubic so mid-open (p=0.40) frames the hinged 3D cover & spine prominently!
      const camE = easeOutCubic(p);
      activeStation = p >= 0.99 ? 'notebook' : 'newspaper';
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
        fov: lerp(startPose.fov, endPose.fov, camE),
      });
      if (p < 0.99) hidePlaneOverlay(overlays.bookSpreadEl);
      renderer.render(scene, camera);
      updateAllOverlays(0);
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
      cameraFlight = null;
      bookOpenProgress = 1;
      bookOpenTarget = 1;
      applyBookWorldTransform(1);
      setCameraImmediate(getStationCameraPose('notebook', 1.0));
      book3D.setTurnState(fromSpread, toSpread, p);
      hidePlaneOverlay(overlays.bookSpreadEl);
      renderer.render(scene, camera);
      updateAllOverlays(0);
    },

    getDebugState() {
      const bookState = book3D.getState();
      return {
        rafActive: Boolean(rafId),
        shadowMapEnabled: Boolean(renderer.shadowMap.enabled),
        activeStation,
        cameraPos: camera.position.toArray().map((n) => +n.toFixed(4)),
        cameraTarget: camTarget.toArray().map((n) => +n.toFixed(4)),
        cameraFov: +camera.fov.toFixed(2),
        minPaperZ: paperStats.minLocalZ,
        maxPaperZ: paperStats.maxLocalZ,
        extrudeAmt: +currentExtrudeAmt.toFixed(4),
        newspaperScroll: {
          target: +scrollTarget.toFixed(4),
          smooth: +scrollSmooth.toFixed(4),
        },
        book: bookState,
        wadsShakeAngles: wadRecords.map((r) => r.shakeAngleDeg),
        landmarksPresent: {
          kiosk: Boolean(kioskRig.group.parent),
          newspaper: Boolean(paperMesh.parent),
          book: Boolean(book3D.group.parent),
          wadsCount: wadRecords.length,
          clipboard: Boolean(clipboardGroup.parent),
          airmail: Boolean(airmailGroup.parent),
        },
        drawCalls: renderer.info.render.calls,
        triangles: renderer.info.render.triangles,
      };
    },

    dispose() {
      disposed = true;
      stopLoop();
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('click', onCanvasClick);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      reducedMotionQuery.removeEventListener?.('change', onReducedMotionChange);

      kioskRig.dispose();
      book3D.dispose();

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

  return controller;
}
