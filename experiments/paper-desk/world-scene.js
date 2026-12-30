// Unified Persistent 3D Walnut-Table World ("Paper Desk 3D World — Pass 2")
// Vendored Three.js r170, zero external CDNs, zero dynamic shadow maps (baked contact shadows only).
// Pass 2: Giant stationary +22.5 deg CW 3D book overlapping newspaper bottom-right,
// camera-only up-vector alignment for Act 3, continuous smoothstep overlay crossfade during flight,
// edge-to-edge walnut table with unobstructed Hub tags, full 3D Act 4 (act4-3d.js) & Act 5 (act5-3d.js)
// integration + free-grab/wheel/inertia Act 5 3D camera panning.
// Exports: createPaperDeskWorld({ canvas, overlays, callbacks, initialData })

import * as THREE from '../../explore/vendor/three.module.min.js';
import { solveHomography, buildKioskRig } from './kiosk-scene.js';
import { createBook3D } from './book-3d.js';
import { createAct4Props3D } from './act4-3d.js';
import { createAct5Props3D } from './act5-3d.js';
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

    // Subtle organic wood grain fibers flowing seamlessly across horizontal tile boundary
    const phase = rand() * Math.PI * 2;
    const cycles = 1 + (p % 2);
    const waveFreq = (Math.PI * 2 * cycles) / size;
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
  colorTex.repeat.set(8.4, 8.2);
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
  roughTex.repeat.set(8.4, 8.2);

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

// Calibrated to exact #f4ecd8 sRGB parity with .broadsheet in CSS (rendered with toneMapped: false)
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

    // Exact #F4ECD8 newsprint base matching CSS .broadsheet sRGB luminance
    ctx.fillStyle = '#F4ECD8';
    ctx.fillRect(0, 0, W, H);

    // Subtle static newsprint grain
    for (let i = 0; i < 820; i++) {
      const fx = (i * 199 + 17) % W;
      const fy = (i * 389 + 29) % H;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(72, 56, 36, 0.025)' : 'rgba(255, 255, 255, 0.05)';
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

  // Lifecycle flags hoisted before sub-builders so synchronous init callbacks never hit TDZ
  let worldInitialized = false;
  let disposed = false;
  let contextLost = false;
  let rafId = null;
  let lastFrameMs = 0;

  // Non-negotiable 60+ FPS performance laws
  renderer.shadowMap.enabled = false;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.setClearColor(0x18110d, 1);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x18110d);
  scene.fog = new THREE.Fog(0x18110d, 26.0, 62.0);

  const camera = new THREE.PerspectiveCamera(36, 16 / 9, 0.1, 78);

  // ---- Lighting: Warm overhead brass-lamp key, warm hemisphere fill, subtle cool rim, lamp pool ----
  const hemiLight = new THREE.HemisphereLight(0xfff1da, 0x261810, 0.96);
  scene.add(hemiLight);

  const keyDir = new THREE.DirectionalLight(0xfff0d4, 1.72);
  keyDir.position.set(2.8, 9.6, 2.4);
  scene.add(keyDir);

  const rimDir = new THREE.DirectionalLight(0x98b5dc, 0.56);
  rimDir.position.set(-5.2, 4.8, -4.6);
  scene.add(rimDir);

  const deskLamp = new THREE.SpotLight(0xffe7bd, 2.15, 28, Math.PI * 0.48, 0.85, 0.55);
  deskLamp.position.set(0.4, 6.2, -2.8);
  deskLamp.target.position.set(0, 0, -2.8);
  scene.add(deskLamp);
  scene.add(deskLamp.target);

  // ---- Pre-Bake Shared Procedural Textures ONCE ----
  const walnut = createWalnutWoodTextures();
  const rectShadowTex = createRoundedRectShadowTexture();
  const radialShadowTex = createRadialShadowTexture();
  const newspaperBundle = createNewspaperCanvasBundle();
  const ownedTextures = [
    walnut.colorTex,
    walnut.roughTex,
    rectShadowTex,
    radialShadowTex,
    newspaperBundle.tex,
  ];

  // ---- Generous Edge-to-Edge Warm Dark Walnut Table (Y = 0) ----
  // Widened to TABLE_W = 36, depth >= 34 so Overhead Hub fills 100% of 16:9 viewport with zero black sidebars!
  const TABLE_W = 36.0;
  const TABLE_X = 2.8;
  const TABLE_MIN_Z = -12.0;
  let tableDepth = 34.0;
  let tableCenterZ = 5.0;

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

  const moldingNorth = new THREE.Mesh(new THREE.BoxGeometry(1, 0.14, 0.22), walnutTrimMat);
  const moldingSouth = new THREE.Mesh(new THREE.BoxGeometry(1, 0.14, 0.22), walnutTrimMat);
  const moldingWest = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 1), walnutTrimMat);
  const moldingEast = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 1), walnutTrimMat);
  tableGroup.add(moldingNorth, moldingSouth, moldingWest, moldingEast);

  function updateTableBounds(maxStationZ) {
    const neededMaxZ = Math.max(22.0, maxStationZ + 12.0);
    tableDepth = Math.max(34.0, neededMaxZ - TABLE_MIN_Z);
    const actualMaxZ = TABLE_MIN_Z + tableDepth;
    tableCenterZ = (TABLE_MIN_Z + actualMaxZ) / 2;

    tableTopMesh.scale.set(TABLE_W, 1, tableDepth);
    tableTopMesh.position.set(TABLE_X, -0.12, tableCenterZ);

    const repeatX = 3.2 * (TABLE_W / 13.6);
    const repeatY = 3.6 * (tableDepth / 15.0);
    walnut.colorTex.repeat.set(repeatX, repeatY);
    walnut.roughTex.repeat.set(repeatX, repeatY);

    moldingNorth.scale.set(TABLE_W + 0.44, 1, 1);
    moldingNorth.position.set(TABLE_X, -0.02, TABLE_MIN_Z - 0.11);
    moldingSouth.scale.set(TABLE_W + 0.44, 1, 1);
    moldingSouth.position.set(TABLE_X, -0.02, actualMaxZ + 0.11);
    moldingWest.scale.set(1, 1, tableDepth);
    moldingWest.position.set(TABLE_X - TABLE_W / 2 - 0.11, -0.02, tableCenterZ);
    moldingEast.scale.set(1, 1, tableDepth);
    moldingEast.position.set(TABLE_X + TABLE_W / 2 + 0.11, -0.02, tableCenterZ);
  }

  // ---- Dynamic Layout Anchors & Frozen Stationary Book Pose ----
  const KIOSK_Z = -3.80;
  const PAPER_W = 2.50;
  const PAPER_Z_TOP = -2.84;
  const TABLE_Y = 0.012;
  const SLOT_LOCAL_Y = 0.22;
  const SLOT_LOCAL_Z = 0.46; // World Z = -3.34

  // Stationary +22.5 deg CW book constants
  const BOOK_ANGLE_CW = (22.5 * Math.PI) / 180;
  const BOOK_ROT_Y = -BOOK_ANGLE_CW;
  const BOOK_POS_X = 1.65;
  const BOOK_POS_Y = TABLE_Y + 0.018; // 0.030 — strictly above flat newspaper (0.012)
  const BOOK_COS = Math.cos(BOOK_ANGLE_CW);
  const BOOK_SIN = Math.sin(BOOK_ANGLE_CW);
  // Book local axes in world XZ plane:
  //   bookRight = (+cos, 0, +sin)
  //   bookUp    = (+sin, 0, -cos)   (top of page!)
  //   bookDown  = (-sin, 0, +cos)   (bottom of page!)
  const UP_KIOSK = [0, 1, 0];
  const UP_OVERHEAD = [0, 0, -1];
  const UP_BOOK = [BOOK_SIN, 0, -BOOK_COS];

  let paperLength = 4.94; // Default zBot = -2.84 + 4.94 = +2.10
  let cachedDomSizes = {
    kiosk: { w: 520, h: 352 },
    newspaper: { w: 840, h: 1660 },
    book: { w: 1020, h: 674 },
    wadUnfolded: { w: 480, h: 580 },
    clipboardSheet: { w: 480, h: 610 },
    act5Letter: { w: 540, h: 340 },
  };

  function getLayoutAnchors() {
    const zTop = PAPER_Z_TOP;
    const zBot = zTop + paperLength;

    const bookPosZ = zBot - 0.55;
    const halfCoverW = 0.99; // COVER_W / 2
    const closedCenterX = BOOK_POS_X + halfCoverW * BOOK_COS;
    const closedCenterZ = bookPosZ + halfCoverW * BOOK_SIN;

    const wadsZone = { cx: 4.25, cz: zBot + 2.00, halfW: 0.95, halfH: 0.88 };
    const clipboardPos = { x: 6.18, z: zBot + 2.00, rotY: -0.03 };
    const airmailPos = { x: 4.60, z: zBot + 4.30 };

    return {
      zTop,
      zBot,
      bookPosX: BOOK_POS_X,
      bookPosY: BOOK_POS_Y,
      bookPosZ,
      bookRotY: BOOK_ROT_Y,
      bookClosedCenter: { x: closedCenterX, z: closedCenterZ },
      wadsZone,
      clipboardPos,
      airmailPos,
      airmailX: airmailPos.x,
      airmailZ: airmailPos.z,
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
  // toneMapped: false calibrated to exact #f4ecd8 sRGB parity with .broadsheet
  const paperMat = new THREE.MeshBasicMaterial({
    map: newspaperBundle.tex,
    alphaTest: 0.5,
    side: THREE.DoubleSide,
    toneMapped: false,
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

    const flatTopLocalZ = PAPER_Z_TOP - KIOSK_Z;

    for (let i = 0; i < pAttr.count; i++) {
      const { bx, v } = basePaperVerts[i];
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
      if (!worldInitialized || disposed || contextLost) return;
      loadedFlagshipImgs[proj.id] = img;
      newspaperBundle.paint(loadedFlagshipImgs, latestScratchedProjects);
      requestSingleRender();
    };
    img.src = proj.image;
  });

  // ===========================================================================
  // LANDMARK 03: Giant Stationary +22.5 deg CW 3D Hardcover Book (Station 03)
  // ===========================================================================
  const book3D = createBook3D(THREE, {
    contactShadowTex: rectShadowTex,
    onTextureUpdated: () => {
      if (!worldInitialized || disposed || contextLost) return;
      requestSingleRender();
    },
  });
  scene.add(book3D.group);

  let bookOpenProgress = 0; // 0 = closed, 1 = front cover swung -180 deg around stationary spine!
  let bookOpenTarget = 0;
  let bookOpenAnim = null; // { startMs, duration, from, to }
  let bookTurnAnim = null; // { startMs, duration, fromSpread, toSpread }
  let mobileBookSide = 'left';

  // Book NEVER translates or rotates when opened/closed; ONLY frontCoverPivot swings 0 -> -Math.PI!
  function applyBookOpenProgress(openP, linearCover = false) {
    const p = clamp01(openP);
    const e = linearCover ? easeOutCubic(p) : easeInOutCubic(p);
    book3D.setOpenProgress(linearCover ? p : e);
  }

  function applyFixedBookPose() {
    book3D.group.position.set(anchors.bookPosX, anchors.bookPosY, anchors.bookPosZ);
    book3D.group.rotation.set(0, anchors.bookRotY, 0);
  }

  // ===========================================================================
  // LANDMARK 04: Full 3D Colliding/Unfolding Wads & 3D Wooden Clipboard (act4-3d.js)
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
      cacheOverlayDimensions();
      emitAct4WadChange(true);
      callbacks.onPropClick?.('scrapbook', { wadId, fromStation: activeStation });
      act4Active = true;
      startLoop();
    },
    onDirty: () => {
      if (!worldInitialized || disposed || contextLost) return;
      if (needsContinuousLoop()) startLoop();
      else requestSingleRender();
    },
  });
  scene.add(act4.group);

  // ===========================================================================
  // LANDMARK 05: Full 3D Hinged Airmail Envelope & Nested Quarter-Fold Résumé (act5-3d.js)
  // ===========================================================================
  let act5Active = false;
  let prevAct5ResumeStage = 'hidden';

  // Act 5 camera pan state (offset relative to anchors.airmailPos so resize stays anchored!)
  let act5PanOffsetX = 0.08;
  let act5PanOffsetZ = -0.18;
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
        // Automatically follow camera smoothly right to frame the crisp big 3D Résumé beside open 3D Envelope!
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

  function placeTableLandmarks() {
    anchors = getLayoutAnchors();
    updateTableBounds(anchors.airmailZ);

    applyFixedBookPose();
    applyBookOpenProgress(bookOpenProgress);

    act4.setLayout?.({
      wadsZone: anchors.wadsZone,
      clipboardPos: anchors.clipboardPos,
    });
    act5.setAnchor?.(anchors.airmailX, anchors.airmailZ);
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
    cachedDomSizes.wadUnfolded = readDim(overlays.wadUnfoldedEl, { w: 480, h: 580 });
    cachedDomSizes.clipboardSheet = readDim(overlays.clipboardSheetEl, { w: 480, h: 610 });
    cachedDomSizes.act5Letter = readDim(overlays.act5LetterEl, { w: 540, h: 340 });
    if (overlays.newspaperEl && overlays.newspaperEl.offsetWidth > 80 && overlays.newspaperEl.offsetHeight > 120) {
      cachedDomSizes.newspaper = {
        w: overlays.newspaperEl.offsetWidth,
        h: overlays.newspaperEl.offsetHeight,
      };
    }
  }

  const tmpVecs = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const tmpPoint = new THREE.Vector3();
  const tmpPoint2 = new THREE.Vector3();
  const overlayOpacities = {
    kiosk: 1,
    newspaper: 0,
    bookSpread: 0,
    wadUnfolded: 0,
    clipboardSheet: 0,
    act5Letter: 0,
    hubTags: 0,
  };
  const hubTagOffsets = {};

  function hidePlaneOverlay(el) {
    if (!el) return;
    if (el.style.visibility !== 'hidden' || el.style.opacity !== '0') {
      el.style.opacity = '0';
      el.style.visibility = 'hidden';
      el.style.pointerEvents = 'none';
    }
  }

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

  function projectPlaneOverlay(el, worldCorners, logicalSize, opacity, interactive) {
    if (!el) return 0;
    const op = clamp01(opacity);
    if (op <= 0.015 || !worldCorners) {
      hidePlaneOverlay(el);
      return 0;
    }
    const dst = [];
    for (let i = 0; i < 4; i++) {
      tmpVecs[i].copy(worldCorners[i]).project(camera);
      if (tmpVecs[i].z > 1.04) {
        hidePlaneOverlay(el);
        return 0;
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
      return 0;
    }
    el.style.transform = matrix;
    el.style.opacity = op >= 0.995 ? '1' : op.toFixed(3);
    el.style.visibility = 'visible';
    el.style.pointerEvents = interactive && op > 0.65 ? 'auto' : 'none';
    return +op.toFixed(3);
  }

  function projectBadge(el, worldPos, visible, interactive = true) {
    if (!el) return;
    if (!visible || !worldPos) {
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

  // Offset all 5 [data-hub-tag] labels cleanly BESIDE/BELOW each 3D prop on open dark walnut wood!
  function getHubAnchorPairs() {
    const bookPropX = bookOpenProgress > 0.5 ? anchors.bookPosX : anchors.bookClosedCenter.x;
    const bookPropZ = bookOpenProgress > 0.5 ? anchors.bookPosZ : anchors.bookClosedCenter.z;
    return {
      kiosk: {
        prop: new THREE.Vector3(0, 0.85, KIOSK_Z),
        tag: new THREE.Vector3(-3.15, 0.12, KIOSK_Z + 0.10),
      },
      newspaper: {
        prop: new THREE.Vector3(0, 0.06, anchors.zTop + paperLength * 0.44),
        tag: new THREE.Vector3(-2.65, 0.08, anchors.zTop + paperLength * 0.42),
      },
      notebook: {
        prop: new THREE.Vector3(bookPropX, 0.18, bookPropZ),
        tag: new THREE.Vector3(4.65, 0.12, anchors.zBot - 1.55),
      },
      scrapbook: {
        prop: new THREE.Vector3(5.25, 0.12, anchors.zBot + 2.00),
        tag: new THREE.Vector3(8.55, 0.12, anchors.zBot + 1.85),
      },
      contact: {
        prop: new THREE.Vector3(anchors.airmailX, 0.12, anchors.airmailZ),
        tag: new THREE.Vector3(1.95, 0.12, anchors.airmailZ + 0.25),
      },
    };
  }

  function projectHubTags(opacity) {
    const container = overlays.hubTagsContainer;
    const op = clamp01(opacity);
    overlayOpacities.hubTags = +op.toFixed(3);
    if (!container) return;
    const tags = container.querySelectorAll('[data-hub-tag]');
    if (op <= 0.02) {
      container.style.opacity = '0';
      container.style.visibility = 'hidden';
      container.style.pointerEvents = 'none';
      tags.forEach((tag) => {
        tag.style.pointerEvents = 'none';
      });
      return;
    }
    container.style.opacity = op >= 0.995 ? '1' : op.toFixed(3);
    container.style.visibility = 'visible';
    container.style.pointerEvents = 'none';

    const pairs = getHubAnchorPairs();

    tags.forEach((tag) => {
      const id = tag.getAttribute('data-hub-tag');
      const pair = pairs[id];
      if (!pair) return;

      tmpPoint.copy(pair.tag).project(camera);
      tmpPoint2.copy(pair.prop).project(camera);
      if (tmpPoint.z > 1) {
        tag.style.opacity = '0';
        tag.style.pointerEvents = 'none';
        return;
      }
      const tagSx = clamp(((tmpPoint.x + 1) * 0.5) * width, 88, width - 88);
      const tagSy = clamp(((-tmpPoint.y + 1) * 0.5) * height, 108, Math.max(120, height - 96));
      const propSx = ((tmpPoint2.x + 1) * 0.5) * width;
      const propSy = ((-tmpPoint2.y + 1) * 0.5) * height;

      hubTagOffsets[id] = {
        propScreen: [+propSx.toFixed(1), +propSy.toFixed(1)],
        tagScreen: [+tagSx.toFixed(1), +tagSy.toFixed(1)],
        offsetPx: +Math.hypot(tagSx - propSx, tagSy - propSy).toFixed(1),
      };

      tag.style.transform = `translate3d(${tagSx.toFixed(1)}px, ${tagSy.toFixed(1)}px, 0) translate(-50%, -50%)`;
      tag.style.opacity = '1';
      tag.style.visibility = 'visible';
      tag.style.pointerEvents = op > 0.65 ? 'auto' : 'none';
    });
  }

  // ===========================================================================
  // Act 5 Framing, Bounds & Auto-Follow Helpers
  // ===========================================================================
  function getAct5ViewportMetrics() {
    const aspect = Math.max(0.35, width / Math.max(1, height));
    const narrow = width <= 768;
    const st = act5.getDebugState ? act5.getDebugState() : {};
    const stage = st.resumeStage || 'hidden';
    const unfoldedLike =
      stage === 'sliding' || stage === 'unfoldX' || stage === 'unfoldY' || stage === 'unfolded';

    const fov = narrow ? 42 : 40;
    const tanH = Math.tan(THREE.MathUtils.degToRad(fov / 2));

    let visW;
    if (unfoldedLike) {
      if (narrow) visW = 2.52;
      else if (width >= 1700) visW = 4.45;
      else visW = 4.10; // At 1440x900: 2.28 / 4.10 * 1440 = 800.8px (>= 740px!)
    } else {
      visW = narrow ? 2.65 : 3.85;
    }
    const visH = visW / aspect;
    const camY = TABLE_Y + (visH / 2) / tanH;
    return { fov, visW, visH, camY, narrow, unfoldedLike, stage };
  }

  function getAct5WorldBounds() {
    const m = getAct5ViewportMetrics();
    const fallbackBounds = {
      minX: anchors.airmailX + 1.285,
      maxX: anchors.airmailX + 3.565,
      minZ: anchors.airmailZ - 1.48,
      maxZ: anchors.airmailZ + 1.48,
    };
    const rb = (act5.resumeWorldBounds && act5.resumeWorldBounds()) || fallbackBounds;

    if (m.unfoldedLike) {
      const minX = anchors.airmailX - 0.12;
      const maxX = Math.max(anchors.airmailX + 2.40, rb.maxX - m.visW * 0.34);
      const minZ = Math.min(anchors.airmailZ - 0.35, rb.minZ + m.visH * 0.42);
      const maxZ = Math.max(anchors.airmailZ + 0.55, rb.maxZ - m.visH * 0.30);
      return { minX, maxX, minZ, maxZ, rb, metrics: m };
    }

    return {
      minX: anchors.airmailX - 0.45,
      maxX: anchors.airmailX + 0.95,
      minZ: anchors.airmailZ - 0.72,
      maxZ: anchors.airmailZ + 0.52,
      rb,
      metrics: m,
    };
  }

  function clampAct5PanOffset(offX, offZ) {
    const b = getAct5WorldBounds();
    const wx = clamp(anchors.airmailX + offX, b.minX, b.maxX);
    const wz = clamp(anchors.airmailZ + offZ, b.minZ, b.maxZ);
    return {
      x: wx - anchors.airmailX,
      z: wz - anchors.airmailZ,
    };
  }

  function getAct5NamedOffset(targetName) {
    const b = getAct5WorldBounds();
    const m = b.metrics;
    if (targetName === 'resume') {
      const resumeCenterX = (b.rb.minX + b.rb.maxX) / 2;
      // On desktop, offset slightly left of résumé center so full 2.28 résumé sits cleanly on right
      // AND open 3D striped Airmail envelope visibly peeks right beside it on the left!
      const desiredX = m.narrow ? resumeCenterX : resumeCenterX - 0.68;
      const desiredZ = b.rb.minZ + m.visH * 0.44;
      return clampAct5PanOffset(desiredX - anchors.airmailX, desiredZ - anchors.airmailZ);
    }
    // 'letter' — centered on the open 3D striped envelope & stationery
    return clampAct5PanOffset(0.06, -0.18);
  }

  function setAct5FocusTargetInternal(targetName, { instant = false } = {}) {
    const dest = getAct5NamedOffset(targetName);
    act5PanVelX = 0;
    act5PanVelZ = 0;
    if (instant || isReducedMotion() || activeStation !== 'contact') {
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
  // Camera Waypoints & Smooth State Machine (With Camera-Only Up-Vector Roll!)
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
        up: UP_KIOSK,
        fov,
      };
    }

    if (stationId === 'newspaper') {
      const fov = 34;
      const tanH = Math.tan(THREE.MathUtils.degToRad(fov / 2));
      // Target projected width of 2.50-unit broadsheet: leaves generous walnut flanks on desktop
      // so the giant stationary +22.5 deg 3D book fills bottom-right foreground beside StudyQuest!
      let targetPaperPx;
      if (vw >= 1400) targetPaperPx = 760;
      else if (vw >= 1200) targetPaperPx = 685;
      else if (vw >= 900) targetPaperPx = Math.min(685, vw * 0.66);
      else targetPaperPx = Math.min(vw - 24, cachedDomSizes.newspaper.w);

      const visW = PAPER_W * (vw / Math.max(220, targetPaperPx));
      const visH = visW / aspect;
      const camY = TABLE_Y + (visH / 2) / tanH;
      const pxPerUnit = vw / visW;

      // Top at scroll = 0.0: kiosk front chin (-3.35) & tray lip (-3.22) remain visible above top edge!
      const zViewTopStart = Math.min(anchors.zTop - 0.36, -3.28);
      const tgtZStart = zViewTopStart + visH / 2;

      // Bottom at scroll = 1.0: stops with generous warm walnut wood below StudyQuest so giant book shines!
      const bottomWoodUnits = (narrow ? 72 : 112) / pxPerUnit;
      const zViewBotEnd = anchors.zBot + bottomWoodUnits;
      const tgtZEnd = Math.max(tgtZStart + 0.05, zViewBotEnd - visH / 2);

      const tgtZ = lerp(tgtZStart, tgtZEnd, clamp01(scrollT));
      return {
        pos: [0, camY, tgtZ],
        target: [0, TABLE_Y, tgtZ],
        up: UP_OVERHEAD,
        fov,
      };
    }

    if (stationId === 'notebook') {
      // Camera-only up-vector alignment over the STATIONARY +22.5 deg CW book!
      const bx = anchors.bookPosX;
      const bz = anchors.bookPosZ;
      const fov = narrow ? 44 : 44;
      const tanH = Math.tan(THREE.MathUtils.degToRad(fov / 2));

      if (narrow) {
        // Mobile single-page framing along book-local X axis!
        const sideOffset = mobileBookSide === 'right' ? book3D.dims.pageW * 0.5 : -book3D.dims.pageW * 0.5;
        const cx = bx + sideOffset * BOOK_COS;
        const cz = bz + sideOffset * BOOK_SIN;
        const needW = 2.18;
        const needH = 2.98;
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

      // Desktop framing: centered over the stationary opened book, slightly offset toward book-local
      // bottom-right so the 4 shaking crumpled wads visibly peek bottom-right while newspaper edge
      // stays tucked right underneath the opened left cover!
      const offRight = 0.30;
      const offDown = 0.22;
      const cx = bx + offRight * BOOK_COS - offDown * BOOK_SIN;
      const cz = bz + offRight * BOOK_SIN + offDown * BOOK_COS;
      const needW = 5.05;
      const needH = 3.42;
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
      const fov = 44;
      const tanH = Math.tan(THREE.MathUtils.degToRad(fov / 2));
      const needW = narrow ? 4.10 : 4.70;
      const needH = narrow ? 3.65 : 3.22;
      const distW = (needW / 2) / (tanH * aspect);
      const distH = (needH / 2) / tanH;
      const camY = TABLE_Y + 0.05 + Math.max(distW, distH);
      const cx = narrow ? 5.18 : 5.14;
      // Framed so 4 wads (left) + 3D wooden clipboard (right) sit cleanly AND top of Airmail peeks below!
      const cz = anchors.zBot + (narrow ? 2.18 : 2.34);
      return {
        pos: [cx, camY, cz],
        target: [cx, TABLE_Y + 0.04, cz],
        up: UP_OVERHEAD,
        fov,
      };
    }

    if (stationId === 'contact') {
      const m = getAct5ViewportMetrics();
      const clamped = clampAct5PanOffset(act5PanOffsetX, act5PanOffsetZ);
      const cx = anchors.airmailX + clamped.x;
      const cz = anchors.airmailZ + clamped.z;
      const camY = act5CamYCurrent !== null ? act5CamYCurrent : m.camY;
      return {
        pos: [cx, camY, cz],
        target: [cx, TABLE_Y + 0.04, cz],
        up: UP_OVERHEAD,
        fov: m.fov,
      };
    }

    // Overhead 3D Desk Hub: centered over bounding box of all 5 real 3D landmarks
    // with generous 36x34+ walnut table filling 100% of 16:9 viewport edge-to-edge!
    const fov = 42;
    const tanH = Math.tan(THREE.MathUtils.degToRad(fov / 2));
    const minX = -3.45;
    const maxX = 8.95;
    const minZ = KIOSK_Z - 1.65;
    const maxZ = anchors.airmailZ + 2.25;
    const spanX = maxX - minX;
    const spanZ = maxZ - minZ;
    const cx = (minX + maxX) / 2;
    const cz = (minZ + maxZ) / 2;
    const distW = ((spanX / 2) / (tanH * aspect)) * 1.10;
    const distH = ((spanZ / 2) / tanH) * 1.14;
    const camY = Math.max(14.0, distW, distH);
    return {
      pos: [cx, camY, cz],
      target: [cx, 0.0, cz],
      up: UP_OVERHEAD,
      fov,
    };
  }

  // ---- Runtime State ----
  let activeStation = 'kiosk'; // 'kiosk' | 'newspaper' | 'notebook' | 'scrapbook' | 'contact' | 'hub'
  let printMode = 'idle'; // 'idle' | 'printing' | 'done'
  let printStage = 'idle'; // 'idle' | 'ignition' | 'extrude' | 'aerial' | 'done'
  let printStartMs = 0;
  let printAerialProgress = 0;
  let frozenSample = false;

  let scrollTarget = 0;
  let scrollSmooth = 0;

  let hoverPrint = false;
  let pointerNDCX = 0;
  let pointerNDCY = 0;
  let smoothPX = 0;
  let smoothPY = 0;
  let smoothTwitch = 0;

  // Live camera pose (interpolated smoothly on station flights, including camera.up!)
  const initialPose = getStationCameraPose('kiosk', 0);
  const camPos = new THREE.Vector3(...initialPose.pos);
  const camTarget = new THREE.Vector3(...initialPose.target);
  const camUp = new THREE.Vector3(...initialPose.up).normalize();
  let camFov = initialPose.fov;

  let cameraFlight = null; // { startMs, duration, fromPos, fromTarget, fromUp, fromFov, toStation, easeMode }
  let cameraFlightProgress = 1;

  const STAGE_IGNITION_END = 0.30;
  const STAGE_EXTRUDE_END = 1.50;
  const STAGE_AERIAL_END = 2.40;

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
      const pose = getStationCameraPose(toStation, scrollSmooth);
      setCameraImmediate(pose);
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
    if (cameraFlight) return true;
    if (bookOpenAnim) return true;
    if (bookTurnAnim) return true;
    if (act4Active || act4.isDraggingWad?.()) return true;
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

    if (activeStation === 'newspaper') {
      // Strictly sleep at 0 FPS once scroll has settled!
      return Math.abs(scrollSmooth - scrollTarget) > 0.00025;
    }

    // In Act 3 / Hub (non-reduced motion), allow playful periodic wad quiver in bottom-right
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
  // Continuous Smoothstep Overlay Projection (ZERO 1-Second Pop-In!)
  // ===========================================================================
  function updateAllOverlays(kioskOverlayOpacity = 1) {
    camera.updateMatrixWorld(true);
    kioskRig.group.updateMatrixWorld(true);
    book3D.group.updateMatrixWorld(true);
    act4.group.updateMatrixWorld(true);
    act5.group.updateMatrixWorld(true);

    const flightAlpha = cameraFlight ? smoothstep(0.45, 0.92, cameraFlightProgress) : 1.0;

    // 1. Act 1 CRT Screen Overlay
    if (activeStation === 'kiosk' && kioskOverlayOpacity * flightAlpha > 0.02) {
      const corners = resolveWorldCorners(kioskRig.screenCorners);
      overlayOpacities.kiosk = projectPlaneOverlay(
        overlays.kioskScreenEl,
        corners,
        cachedDomSizes.kiosk,
        kioskOverlayOpacity * flightAlpha,
        printMode === 'idle' && !cameraFlight
      );
    } else {
      hidePlaneOverlay(overlays.kioskScreenEl);
      overlayOpacities.kiosk = 0;
    }

    // 2. Act 2 Live Projected Newspaper Plane (continuous crossfade during arrival!)
    let newsAlpha = 0;
    if (activeStation === 'newspaper' && printMode === 'done') {
      newsAlpha = flightAlpha;
    } else if (printMode === 'printing' && printStage === 'aerial' && printAerialProgress > 0.80) {
      newsAlpha = smoothstep(0.80, 1.0, printAerialProgress);
    }
    if (newsAlpha > 0.015) {
      const y = TABLE_Y + 0.002;
      const corners = [
        new THREE.Vector3(-PAPER_W / 2, y, anchors.zTop),
        new THREE.Vector3(PAPER_W / 2, y, anchors.zTop),
        new THREE.Vector3(PAPER_W / 2, y, anchors.zBot),
        new THREE.Vector3(-PAPER_W / 2, y, anchors.zBot),
      ];
      overlayOpacities.newspaper = projectPlaneOverlay(
        overlays.newspaperEl,
        corners,
        cachedDomSizes.newspaper,
        newsAlpha,
        printMode === 'done'
      );
    } else {
      hidePlaneOverlay(overlays.newspaperEl);
      overlayOpacities.newspaper = 0;
    }

    // 3. Act 2 Book Peek CTA Badge (visible near bottom of newspaper beside giant angled 3D book)
    const showBookPeek =
      activeStation === 'newspaper' &&
      printMode === 'done' &&
      flightAlpha > 0.65 &&
      scrollSmooth > 0.60 &&
      bookOpenProgress < 0.05;
    projectBadge(
      overlays.bookCtaEl,
      new THREE.Vector3(anchors.bookPosX + 0.56, 0.34, anchors.bookPosZ + 0.25),
      showBookPeek,
      true
    );

    // 4. Act 3 Live Projected 2-Page Book Spread
    // Hide ONLY while bookOpenProgress < 0.92 or turnProgress is in [0.04, 0.92];
    // crossfade smoothly over final 8% (~45ms)!
    const bookState = book3D.getState();
    let bookAlpha = 0;
    if (activeStation === 'notebook' && bookOpenProgress >= 0.92) {
      const openAlpha = smoothstep(0.92, 1.0, bookOpenProgress);
      let turnAlpha = 1;
      if (bookState.turning) {
        if (bookState.turnProgress < 0.04) {
          turnAlpha = 1 - smoothstep(0.0, 0.04, bookState.turnProgress);
        } else if (bookState.turnProgress < 0.92) {
          turnAlpha = 0;
        } else {
          turnAlpha = smoothstep(0.92, 1.0, bookState.turnProgress);
        }
      }
      const bookFlightAlpha = cameraFlight ? smoothstep(0.55, 0.92, cameraFlightProgress) : 1.0;
      bookAlpha = openAlpha * turnAlpha * bookFlightAlpha;
    }
    if (bookAlpha > 0.015) {
      const corners = resolveWorldCorners(book3D.spreadCorners);
      overlayOpacities.bookSpread = projectPlaneOverlay(
        overlays.bookSpreadEl,
        corners,
        cachedDomSizes.book,
        bookAlpha,
        bookAlpha > 0.65
      );
    } else {
      hidePlaneOverlay(overlays.bookSpreadEl);
      overlayOpacities.bookSpread = 0;
    }

    // 5. Act 3 Shaking Wads Peek CTA Badge (outside bottom-right of stationary opened book)
    const showWadsPeek =
      activeStation === 'notebook' && bookAlpha > 0.65 && width > 768;
    projectBadge(
      overlays.wadsCtaEl,
      new THREE.Vector3(anchors.wadsZone.cx - 0.25, 0.28, anchors.wadsZone.cz - 0.25),
      showWadsPeek,
      true
    );

    // 6. Act 4 Inset Projected Surfaces (ZERO HTML over resting wads!)
    const act4State = act4.getDebugState ? act4.getDebugState() : {};
    const unfoldP = Number.isFinite(act4State.unfoldProgress)
      ? act4State.unfoldProgress
      : act4.isUnfoldedOpen?.() ? 1 : 0;

    // 6a. Unfolded Wad Sheet (ONLY when a wad is unfolded; smoothstep(0.85, 1.0))
    const wadAlpha =
      activeStation === 'scrapbook' && unfoldP > 0.85
        ? smoothstep(0.85, 1.0, unfoldP) * flightAlpha
        : 0;
    if (wadAlpha > 0.015 && act4.unfoldedSheetCorners) {
      const corners = resolveWorldCorners(act4.unfoldedSheetCorners);
      overlayOpacities.wadUnfolded = projectPlaneOverlay(
        overlays.wadUnfoldedEl,
        corners,
        cachedDomSizes.wadUnfolded,
        wadAlpha,
        wadAlpha > 0.65
      );
    } else {
      hidePlaneOverlay(overlays.wadUnfoldedEl);
      overlayOpacities.wadUnfolded = 0;
    }

    // 6b. Clipboard Sheet strictly below 3D brushed steel spring clip
    const clipAlpha = activeStation === 'scrapbook' ? flightAlpha : 0;
    if (clipAlpha > 0.015 && act4.clipboardSheetCorners) {
      const corners = resolveWorldCorners(act4.clipboardSheetCorners);
      overlayOpacities.clipboardSheet = projectPlaneOverlay(
        overlays.clipboardSheetEl,
        corners,
        cachedDomSizes.clipboardSheet,
        clipAlpha,
        clipAlpha > 0.65
      );
    } else {
      hidePlaneOverlay(overlays.clipboardSheetEl);
      overlayOpacities.clipboardSheet = 0;
    }

    // 6c. Peeking Airmail badge at bottom of Act 4
    const showAct4AirmailBadge =
      activeStation === 'scrapbook' && flightAlpha > 0.65 && !act4.isUnfoldedOpen?.();
    projectBadge(
      overlays.act4AirmailBadgeEl,
      new THREE.Vector3(anchors.airmailX, 0.14, anchors.airmailZ - 0.48),
      showAct4AirmailBadge,
      true
    );

    // 7. Act 5 Inset Envelope Stationery & Peeking Résumé Badge (ZERO HTML <img> over 3D Résumé!)
    const act5State = act5.getDebugState ? act5.getDebugState() : {};
    const envOpenProgress = clamp01(Math.abs(act5State.flapAngleDeg || 0) / 176);
    const letterAlpha =
      activeStation === 'contact' && envOpenProgress > 0.75
        ? smoothstep(0.75, 0.98, envOpenProgress) * flightAlpha
        : 0;
    if (letterAlpha > 0.015 && act5.letterCorners) {
      const corners = resolveWorldCorners(act5.letterCorners);
      overlayOpacities.act5Letter = projectPlaneOverlay(
        overlays.act5LetterEl,
        corners,
        cachedDomSizes.act5Letter,
        letterAlpha,
        letterAlpha > 0.65
      );
    } else {
      hidePlaneOverlay(overlays.act5LetterEl);
      overlayOpacities.act5Letter = 0;
    }

    // 7b. "Pull out Résumé" badge projected over peeking 3D folded Résumé packet
    const showResumePeekBadge =
      activeStation === 'contact' &&
      act5State.resumeStage === 'peeking' &&
      flightAlpha > 0.65;
    const peekWorldPos = showResumePeekBadge && act5.getResumePeekBadgeWorldPos
      ? act5.getResumePeekBadgeWorldPos()
      : null;
    projectBadge(overlays.resumePeekBadgeEl, peekWorldPos, showResumePeekBadge, true);

    // 8. Overhead 3D Desk Hub 3D-to-2D Projected Side-Offset Masking-Tape Tags
    const hubAlpha = activeStation === 'hub'
      ? (cameraFlight ? smoothstep(0.50, 0.92, cameraFlightProgress) : 1.0)
      : 0;
    projectHubTags(hubAlpha);
  }

  // ===========================================================================
  // Render Frame Step
  // ===========================================================================
  const tmpUpVec = new THREE.Vector3();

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
        up: [0, 0.85, -0.526],
        fov: idlePose.fov,
      };
      const aerialPose = getStationCameraPose('newspaper', 0);

      kioskRig.setIdleTilt(0, 0);

      if (elapsed < STAGE_IGNITION_END) {
        printAerialProgress = 0;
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
        printAerialProgress = 0;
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
        kioskOverlayOpacity = Math.max(0, 1 - t * 2.2);
      } else if (elapsed < STAGE_AERIAL_END) {
        if (printStage !== 'aerial') {
          printStage = 'aerial';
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
        kioskOverlayOpacity = 0;
      } else {
        // Print finished — seamlessly enter Act 2 Newspaper with zero cut!
        printMode = 'done';
        printStage = 'done';
        printAerialProgress = 1;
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

    // ---- 4. Update Act 4 (3D Wads Physics/Shake/Unfold) & Act 5 (3D Envelope/Quarter-Fold) ----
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
        // Zero velocity on hitting a soft boundary so camera feels damped and solid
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

    // ---- 6. Smooth Camera Flight OR Act 2 Scroll Conductor ----
    if (printMode !== 'printing') {
      if (cameraFlight) {
        const u = clamp01((nowMs - cameraFlight.startMs) / cameraFlight.duration);
        cameraFlightProgress = u;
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
      } else if (activeStation === 'newspaper') {
        cameraFlightProgress = 1;
        if (isReducedMotion()) {
          scrollSmooth = scrollTarget;
        } else {
          scrollSmooth = lerp(scrollSmooth, scrollTarget, 1 - Math.exp(-11.0 * dt));
          if (Math.abs(scrollSmooth - scrollTarget) < 0.00025) scrollSmooth = scrollTarget;
        }
        setCameraImmediate(getStationCameraPose('newspaper', scrollSmooth));
      } else {
        cameraFlightProgress = 1;
        setCameraImmediate(getStationCameraPose(activeStation, scrollSmooth));
      }
    }

    // ---- 7. Track Warm Overhead Brass Lamp Gently Over Focal Table Zone ----
    deskLamp.position.set(camTarget.x + 0.8, 6.8, camTarget.z - 0.6);
    deskLamp.target.position.set(camTarget.x, 0, camTarget.z);
    deskLamp.target.updateMatrixWorld();

    // ---- 8. Render Scene + Lock Continuous Projected DOM Overlays ----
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
  // Unified Pointer Raycasting (Act 4 Wad Drag/Collide + Act 5 Free-Grab Pan + Prop Clicks)
  // ===========================================================================
  const raycaster = new THREE.Raycaster();
  const pointerVec = new THREE.Vector2();
  const cachedRect = { left: 0, top: 0, width: 1, height: 1 };

  let activePointerMode = null; // null | 'act4-wad' | 'act5-pan'
  let activePointerId = null;
  let suppressNextCanvasClick = false;
  let act5Drag = null; // { pointerId, startX, startY, lastX, lastY, lastMs, moved, vx, vz }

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

  function getRaycastTargetsForCurrentStation() {
    if (activeStation === 'kiosk' && printMode === 'idle') {
      return kioskRig.clickTargets.map((m) => ({ mesh: m, propId: 'kiosk' }));
    }
    if (activeStation === 'newspaper') {
      return book3D.clickTargets.map((m) => ({ mesh: m, propId: 'notebook' }));
    }
    if (activeStation === 'notebook') {
      return (act4.wadClickMeshes || []).map((m) => ({
        mesh: m,
        propId: 'scrapbook',
        wadId: m.userData?.wadId || null,
      }));
    }
    if (activeStation === 'scrapbook') {
      return [
        ...(act4.wadClickMeshes || []).map((m) => ({
          mesh: m,
          propId: 'scrapbook',
          wadId: m.userData?.wadId || null,
        })),
        ...(act5.envelopeClickMeshes || []).map((m) => ({
          mesh: m,
          propId: 'contact',
          part: 'envelope',
        })),
      ];
    }
    if (activeStation === 'contact') {
      const a5Stage = act5.getDebugState?.()?.resumeStage || 'hidden';
      const targets = [];
      // Only raycast peeking/unfolded résumé meshes once visible outside closed envelope!
      if (a5Stage !== 'hidden') {
        (act5.resumeClickMeshes || []).forEach((m) => {
          targets.push({ mesh: m, propId: 'contact', part: 'resume' });
        });
      }
      (act5.envelopeClickMeshes || []).forEach((m) => {
        targets.push({ mesh: m, propId: 'contact', part: 'envelope' });
      });
      return targets;
    }
    if (activeStation === 'hub') {
      return [
        ...kioskRig.clickTargets.map((m) => ({ mesh: m, propId: 'kiosk' })),
        { mesh: paperMesh, propId: 'newspaper' },
        ...book3D.clickTargets.map((m) => ({ mesh: m, propId: 'notebook' })),
        ...(act4.wadClickMeshes || []).map((m) => ({
          mesh: m,
          propId: 'scrapbook',
          wadId: m.userData?.wadId || null,
        })),
        ...(act4.clipboardClickMeshes || []).map((m) => ({
          mesh: m,
          propId: 'scrapbook',
        })),
        ...(act5.envelopeClickMeshes || []).map((m) => ({
          mesh: m,
          propId: 'contact',
          part: 'envelope',
        })),
        ...(act5.resumeClickMeshes || []).map((m) => ({
          mesh: m,
          propId: 'contact',
          part: 'resume',
        })),
      ];
    }
    return [];
  }

  function onPointerDown(e) {
    if (disposed || contextLost || printMode === 'printing') return;
    if (e.button !== undefined && e.button !== 0) return;

    updateCachedCanvasRect();
    setRaycasterFromEvent(e);

    // 1. Act 4 3D Wad Raycast Drag / Click
    if (activeStation === 'scrapbook' && !cameraFlight && act4.onPointerDown) {
      const res = act4.onPointerDown(raycaster, e.clientX, e.clientY, activeStation);
      if (res && res.handled) {
        activePointerMode = 'act4-wad';
        activePointerId = e.pointerId;
        act4SettledAfterInteract = true;
        suppressNextCanvasClick = true;
        canvas.style.cursor = 'grabbing';
        try {
          canvas.setPointerCapture(e.pointerId);
        } catch {
          // Synthetic pointer events in headless tests may skip pointer capture
        }
        act4Active = true;
        startLoop();
        return;
      }
    }

    // 2. Act 5 Free-Grab 3D Camera Panning (drag anywhere on canvas/3D Résumé!)
    if (activeStation === 'contact' && !cameraFlight) {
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
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        // Ignore synthetic event pointer-capture error
      }
    }
  }

  function onPointerMove(e) {
    if (disposed || contextLost) return;
    const { nx, ny } = setRaycasterFromEvent(e);

    // 1. Active Act 4 Wad Drag
    if (activePointerMode === 'act4-wad' && act4.onPointerMove) {
      act4.onPointerMove(raycaster, e.clientX, e.clientY);
      act4Active = true;
      startLoop();
      return;
    }

    // 2. Active Act 5 Free-Grab Panning
    if (act5Drag && (activePointerId === null || e.pointerId === act5Drag.pointerId)) {
      const totalDist = Math.hypot(e.clientX - act5Drag.startX, e.clientY - act5Drag.startY);
      if (!act5Drag.moved && totalDist >= 6) {
        act5Drag.moved = true;
        activePointerMode = 'act5-pan';
        suppressNextCanvasClick = true;
        canvas.style.cursor = 'grabbing';
      }
      if (act5Drag.moved) {
        const now = performance.now();
        const dxPx = e.clientX - act5Drag.lastX;
        const dyPx = e.clientY - act5Drag.lastY;
        const dtSec = Math.max(0.008, (now - act5Drag.lastMs) / 1000);

        const m = getAct5ViewportMetrics();
        const worldPerPxX = m.visW / Math.max(1, width);
        const worldPerPxZ = m.visH / Math.max(1, height);
        // Dragging content down/right moves camera up/left (-Z / -X)
        const dWorldX = -dxPx * worldPerPxX;
        const dWorldZ = -dyPx * worldPerPxZ;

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

    // 3. Kiosk Idle Parallax
    if (activeStation === 'kiosk' && printMode === 'idle') {
      pointerNDCX = clamp(nx, -1, 1);
      pointerNDCY = clamp(ny, -1, 1);
      if (!isReducedMotion()) startLoop();
    }

    // 4. Hover Cursor Feedback
    if (activeStation === 'contact') {
      const st = act5.getDebugState ? act5.getDebugState() : {};
      if (st.resumeStage === 'unfolded') {
        canvas.style.cursor = 'grab';
        return;
      }
    }

    const targets = getRaycastTargetsForCurrentStation();
    if (targets.length === 0) {
      canvas.style.cursor = 'default';
      return;
    }
    const hits = intersectVisibleTargets(targets);
    if (hits.length > 0) {
      canvas.style.cursor = activeStation === 'scrapbook' ? 'grab' : 'pointer';
    } else {
      canvas.style.cursor = 'default';
    }
  }

  function finishPointerInteraction(e) {
    if (disposed || contextLost) return;

    if (activePointerMode === 'act4-wad') {
      act4.onPointerUp?.(e.clientX, e.clientY);
      try {
        if (activePointerId !== null) canvas.releasePointerCapture(activePointerId);
      } catch {
        // Ignore
      }
      activePointerMode = null;
      activePointerId = null;
      canvas.style.cursor = 'default';
      act4Active = true;
      startLoop();
      return;
    }

    if (act5Drag) {
      const wasMoved = act5Drag.moved;
      const stale = performance.now() - act5Drag.lastMs > 80;
      try {
        if (activePointerId !== null) canvas.releasePointerCapture(activePointerId);
      } catch {
        // Ignore
      }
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
      canvas.style.cursor = activeStation === 'contact' ? 'grab' : 'default';
    }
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

  function onCanvasClick(e) {
    if (disposed || contextLost || printMode === 'printing') return;
    if (suppressNextCanvasClick) {
      suppressNextCanvasClick = false;
      return;
    }

    updateCachedCanvasRect();
    setRaycasterFromEvent(e);

    // Clicking dark walnut wood outside an unfolded Act 4 sheet cleanly refolds it!
    if (activeStation === 'scrapbook' && act4.isUnfoldedOpen?.()) {
      const targets = getRaycastTargetsForCurrentStation();
      const hits = intersectVisibleTargets(targets);
      if (hits.length === 0) {
        controller.closeWad3D();
        return;
      }
    }

    const targets = getRaycastTargetsForCurrentStation();
    if (targets.length === 0) return;

    const hits = intersectVisibleTargets(targets);
    if (hits.length === 0) return;

    const hitMesh = hits[0].object;
    const match = targets.find((t) => t.mesh === hitMesh);
    if (!match) return;

    callbacks.onPropClick?.(match.propId, {
      wadId: match.wadId || null,
      part: match.part || null,
      fromStation: activeStation,
    });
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

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', finishPointerInteraction);
  canvas.addEventListener('pointercancel', finishPointerInteraction);
  canvas.addEventListener('click', onCanvasClick);
  canvas.addEventListener('webglcontextlost', onContextLost, false);
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', onVisibilityChange);
  reducedMotionQuery.addEventListener?.('change', onReducedMotionChange);

  // Initial synchronous layout & render (stays asleep at 0 FPS on Act 1 idle!)
  worldInitialized = true;
  resize();

  // ===========================================================================
  // Public Controller API (Pass 1 + Pass 2 Contracts 1:1)
  // ===========================================================================
  const controller = {
    triggerPrint() {
      if (disposed || contextLost) return false;
      frozenSample = false;
      cameraFlight = null;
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

    skipPrintAnimation() {
      if (disposed || contextLost) return;
      frozenSample = false;
      cameraFlight = null;
      cameraFlightProgress = 1;
      printMode = 'done';
      printStage = 'done';
      printAerialProgress = 1;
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
      if (printMode !== 'done') {
        printMode = 'done';
        printStage = 'done';
        updateNewspaperMesh(1.0, 1.0, 0);
      }

      const prevStation = activeStation;
      activeStation = 'notebook';
      act5GoalOffsetX = null;
      act5GoalOffsetZ = null;
      act5PanVelX = 0;
      act5PanVelZ = 0;
      bookOpenTarget = 1;
      cacheOverlayDimensions();

      if (instant || isReducedMotion()) {
        bookOpenAnim = null;
        bookOpenProgress = 1;
        applyBookOpenProgress(1);
        cameraFlight = null;
        cameraFlightProgress = 1;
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
        applyBookOpenProgress(0);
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
      startLoop();
    },

    goToStation(stationId, { instant = false } = {}) {
      if (disposed || contextLost) return;
      const valid = ['kiosk', 'newspaper', 'notebook', 'scrapbook', 'contact', 'hub'];
      if (!valid.includes(stationId)) return;
      frozenSample = false;

      const prevStation = activeStation;
      cacheOverlayDimensions();

      if (stationId !== 'contact') {
        act5GoalOffsetX = null;
        act5GoalOffsetZ = null;
        act5PanVelX = 0;
        act5PanVelZ = 0;
      }

      if (stationId === 'kiosk') {
        activeStation = 'kiosk';
        printMode = 'idle';
        printStage = 'idle';
        printAerialProgress = 0;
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

      // Leaving notebook back to newspaper closes the stationary book cover cleanly (-180 -> 0 deg)!
      if (stationId === 'newspaper' && bookOpenProgress > 0.02) {
        this.closeBook({ instant });
      }

      if (stationId === 'scrapbook' && prevStation !== 'scrapbook') {
        act4SettledAfterInteract = false;
      }

      if (stationId === 'contact' && prevStation !== 'contact') {
        const st = act5.getDebugState ? act5.getDebugState() : {};
        const focusName = st.resumeStage === 'unfolded' ? 'resume' : 'letter';
        const dest = getAct5NamedOffset(focusName);
        act5PanOffsetX = dest.x;
        act5PanOffsetZ = dest.z;
        act5GoalOffsetX = null;
        act5GoalOffsetZ = null;
        act5PanVelX = 0;
        act5PanVelZ = 0;
        act5CamYCurrent = getAct5ViewportMetrics().camY;
      }

      activeStation = stationId;
      startCameraFlight(stationId, instant ? 0 : 800);
      callbacks.onStationChange?.(stationId, { prevStation });
      renderFrame(performance.now(), 0.016);
      if (needsContinuousLoop()) startLoop();
    },

    // ---- Pass 2 Act 4 Methods ----
    openWad3D(wadId, opts = {}) {
      if (disposed || contextLost) return;
      act4.openWadSheet?.(wadId, { instant: Boolean(opts.instant || isReducedMotion()) });
      cacheOverlayDimensions();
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

    triggerWadsQuiverBurst() {
      if (disposed || contextLost || isReducedMotion()) return;
      act4SettledAfterInteract = false;
      act4.triggerQuiverBurst?.();
      act4Active = true;
      startLoop();
    },

    isDraggingWad() {
      return Boolean(act4.isDraggingWad?.());
    },

    isUnfoldedWadOpen() {
      return Boolean(act4.isUnfoldedOpen?.());
    },

    // ---- Pass 2 Act 5 Methods ----
    nudgeAirmailEnvelope() {
      if (disposed || contextLost || isReducedMotion()) return;
      act5.nudgeEnvelope?.();
      act5Active = true;
      startLoop();
    },

    openEnvelope3D(opts = {}) {
      if (disposed || contextLost) return;
      cacheOverlayDimensions();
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
      const next = clampAct5PanOffset(
        act5PanOffsetX + (Number(dxWorld) || 0),
        act5PanOffsetZ + (Number(dzWorld) || 0)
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
      const dWorldX = (Number(dxPx) || 0) * (m.visW / Math.max(1, width));
      const dWorldZ = (Number(dyPx) || 0) * (m.visH / Math.max(1, height));
      this.panAct5Camera(dWorldX, dWorldZ);
    },

    isAct5AtTopEdge() {
      if (activeStation !== 'contact') return false;
      const b = getAct5WorldBounds();
      const currentZ = anchors.airmailZ + act5PanOffsetZ;
      return currentZ <= b.minZ + 0.04;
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
        cameraFlight ||
        bookOpenAnim ||
        bookTurnAnim ||
        bSt.turning ||
        a5Busy
      );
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
      cameraFlight = null;
      cameraFlightProgress = 1;
      bookOpenProgress = p;
      bookOpenTarget = p;
      // Book NEVER translates or rotates! Only front cover swings and camera + camera.up glide!
      applyBookOpenProgress(p, true);

      const startPose = getStationCameraPose('newspaper', 1.0);
      const endPose = getStationCameraPose('notebook', 1.0);
      const camE = easeOutCubic(p);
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
      cameraFlightProgress = 1;
      bookOpenProgress = 1;
      bookOpenTarget = 1;
      applyBookOpenProgress(1);
      setCameraImmediate(getStationCameraPose('notebook', 1.0));
      book3D.setTurnState(fromSpread, toSpread, p);
      renderer.render(scene, camera);
      updateAllOverlays(0);
    },

    getDebugState() {
      const bookState = book3D.getState();
      const act4State = act4.getDebugState ? act4.getDebugState() : {};
      const act5State = act5.getDebugState ? act5.getDebugState() : {};
      const resumeRect = this.getAct5ResumeScreenRect();

      return {
        shadowMapEnabled: Boolean(renderer.shadowMap.enabled),
        rafActive: Boolean(rafId),
        activeStation,
        cameraPos: camera.position.toArray().map((n) => +n.toFixed(4)),
        cameraTarget: camTarget.toArray().map((n) => +n.toFixed(4)),
        cameraUp: camera.up.toArray().map((n) => +n.toFixed(4)),
        cameraFov: +camera.fov.toFixed(2),
        cameraFlightProgress: +cameraFlightProgress.toFixed(4),
        overlayOpacities: { ...overlayOpacities },
        minPaperZ: paperStats.minLocalZ,
        maxPaperZ: paperStats.maxLocalZ,
        extrudeAmt: +currentExtrudeAmt.toFixed(4),
        newspaperScroll: {
          target: +scrollTarget.toFixed(4),
          smooth: +scrollSmooth.toFixed(4),
        },
        book: {
          ...bookState,
          worldPosition: book3D.group.position.toArray().map((n) => +n.toFixed(4)),
          worldRotationY: +book3D.group.rotation.y.toFixed(6),
        },
        act4: act4State,
        act5: {
          ...act5State,
          resumeScreenWidthPx: resumeRect ? resumeRect.width : 0,
          camPanOffset: {
            x: +act5PanOffsetX.toFixed(4),
            z: +act5PanOffsetZ.toFixed(4),
          },
        },
        wadsShakeAngles: act4State.shakeAngles || [],
        hubTagOffsets: { ...hubTagOffsets },
        landmarksPresent: {
          kiosk: Boolean(kioskRig.group.parent),
          newspaper: Boolean(paperMesh.parent),
          book: Boolean(book3D.group.parent),
          wadsCount: (act4.wadClickMeshes || []).length,
          clipboard: Boolean((act4.clipboardClickMeshes || []).length > 0),
          airmail: Boolean(act5.group.parent),
        },
        drawCalls: renderer.info.render.calls,
        triangles: renderer.info.render.triangles,
      };
    },

    dispose() {
      disposed = true;
      stopLoop();
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', finishPointerInteraction);
      canvas.removeEventListener('pointercancel', finishPointerInteraction);
      canvas.removeEventListener('click', onCanvasClick);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      reducedMotionQuery.removeEventListener?.('change', onReducedMotionChange);

      kioskRig.dispose();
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

  return controller;
}
