// Act 1 — Compact Retro 3D Print-Kiosk ("ENUHRI PRESS · MK-IV"), Iteration 4
// Vendored Three.js r170, zero external CDN dependencies.
// Iteration 4 upgrades:
//  - Internal cavity paper coil (outDist < 0 -> z >= -0.25, zero rear protrusion)
//  - slotShade repositioned behind tearBarMesh above y = 0.235 (zero Z-clipping)
//  - 128x128 procedural ABS micro-grain roughness/bump texture + beveled red pressButton
//  - 0 FPS idle sleep (rAF stops when pointer/hover smoothing settles; wakes on input/resize/print)
//  - Portrait mobile 320px closer CRT framing + tap-anywhere-on-CRT print trigger
//  - Live-DOM measured masthead texture + exact alpha-cut organic top deckle (alphaTest: 0.5 + customDepthMaterial)
//  - Seamless transparent WebGL ground dissolve (scene.background = null, clearAlpha 1->0, fog fade, table fade, ruler glide)
//  - Unlit tone-matched overlay (MeshBasicMaterial, toneMapped: false, fog: false, shared paperGeo +0.0004 Y)
//  - Masthead-only Stage 3 frustum lock (Kuro strictly off-screen below y = vh at swap) + onSequenceComplete(lockPose)

function solveHomography(src, dst) {
  const a = [];
  const b = [];
  for (let i = 0; i < 4; i++) {
    const [sx, sy] = src[i];
    const [dx, dy] = dst[i];
    a.push([sx, sy, 1, 0, 0, 0, -dx * sx, -dx * sy]);
    b.push(dx);
    a.push([0, 0, 0, sx, sy, 1, -dy * sx, -dy * sy]);
    b.push(dy);
  }
  const n = 8;
  const aug = a.map((row, r) => [...row, b[r]]);
  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let r = col + 1; r < n; r++) {
      if (Math.abs(aug[r][col]) > Math.abs(aug[pivot][col])) pivot = r;
    }
    if (Math.abs(aug[pivot][col]) < 1e-8) return null;
    [aug[col], aug[pivot]] = [aug[pivot], aug[col]];
    const div = aug[col][col];
    for (let c = col; c <= n; c++) aug[col][c] /= div;
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const factor = aug[r][col];
      for (let c = col; c <= n; c++) aug[r][c] -= factor * aug[col][c];
    }
  }
  const h = aug.map((row) => row[n]);
  return `matrix3d(${h[0]},${h[3]},0,${h[6]},${h[1]},${h[4]},0,${h[7]},0,0,1,0,${h[2]},${h[5]},0,1)`;
}

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

// Safe irregular torn-fiber deckle profile fallback (normalized x: 0..1, y: 0..deckleH px)
const FALLBACK_DECKLE_PROFILE = [
  { x: 0.0, y: 7.4 },
  { x: 0.035, y: 9.8 },
  { x: 0.072, y: 6.2 },
  { x: 0.118, y: 10.6 },
  { x: 0.16, y: 7.1 },
  { x: 0.21, y: 9.2 },
  { x: 0.258, y: 5.8 },
  { x: 0.305, y: 9.9 },
  { x: 0.352, y: 6.6 },
  { x: 0.405, y: 10.4 },
  { x: 0.452, y: 6.9 },
  { x: 0.502, y: 9.5 },
  { x: 0.548, y: 5.9 },
  { x: 0.598, y: 9.7 },
  { x: 0.648, y: 6.4 },
  { x: 0.702, y: 10.2 },
  { x: 0.748, y: 6.8 },
  { x: 0.802, y: 9.4 },
  { x: 0.848, y: 5.6 },
  { x: 0.896, y: 9.1 },
  { x: 0.946, y: 6.5 },
  { x: 1.0, y: 8.6 },
];

function getSafeDeckleProfile(profile, deckleH) {
  const maxY = Number.isFinite(deckleH) && deckleH > 0 ? deckleH : 18;
  if (!Array.isArray(profile) || profile.length < 2) {
    return FALLBACK_DECKLE_PROFILE.map((p) => ({ x: p.x, y: (p.y / 18) * maxY }));
  }
  const clean = [];
  for (let i = 0; i < profile.length; i++) {
    const pt = profile[i];
    const x = Number(pt?.x);
    const y = Number(pt?.y);
    if (Number.isFinite(x) && Number.isFinite(y)) {
      clean.push({ x: clamp01(x), y: Math.max(0, Math.min(maxY, y)) });
    }
  }
  if (clean.length < 2) {
    return FALLBACK_DECKLE_PROFILE.map((p) => ({ x: p.x, y: (p.y / 18) * maxY }));
  }
  clean.sort((a, b) => a.x - b.x);
  if (clean[0].x > 0.001) clean.unshift({ x: 0, y: clean[0].y });
  if (clean[clean.length - 1].x < 0.999) clean.push({ x: 1, y: clean[clean.length - 1].y });
  return clean;
}

function createAbsGrainTexture(THREE) {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size);
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < img.data.length; i += 4) {
    // Subtle satin-matte pebble micro-grain around ~0.66 roughness value
    const v = Math.floor(168 + (rand() - 0.5) * 32 + (rand() - 0.5) * 16);
    img.data[i] = v;
    img.data[i + 1] = v;
    img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.needsUpdate = true;
  return tex;
}

function createCuttingMatTexture(THREE) {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#151A20';
  ctx.fillRect(0, 0, size, size);

  const cell = 32;
  for (let i = 0; i <= size; i += cell) {
    const major = i % (cell * 4) === 0;
    ctx.strokeStyle = major ? '#2E3845' : '#222A33';
    ctx.lineWidth = major ? 1.5 : 1;
    ctx.beginPath();
    ctx.moveTo(i + 0.5, 0);
    ctx.lineTo(i + 0.5, size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, i + 0.5);
    ctx.lineTo(size, i + 0.5);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(138, 155, 178, 0.24)';
  ctx.lineWidth = 1.25;
  for (let x = 0; x < size; x += cell * 4) {
    for (let y = 0; y < size; y += cell * 4) {
      ctx.beginPath();
      ctx.moveTo(x - 5, y);
      ctx.lineTo(x + 5, y);
      ctx.moveTo(x, y - 5);
      ctx.lineTo(x, y + 5);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(12, 12);
  tex.anisotropy = 4;
  return tex;
}

function createRulerTexture(THREE) {
  const w = 128;
  const h = 1024;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, w, 0);
  g.addColorStop(0, '#5A6472');
  g.addColorStop(0.5, '#768190');
  g.addColorStop(1, '#4C5562');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#181C22';
  ctx.font = '600 22px "IBM Plex Mono", Consolas, monospace';
  ctx.textBaseline = 'middle';
  for (let i = 0; i <= 30; i++) {
    const y = 32 + i * 32;
    const isMajor = i % 5 === 0;
    const tickW = isMajor ? 48 : i % 2 === 0 ? 30 : 20;
    ctx.fillRect(w - tickW, y - 1.5, tickW, isMajor ? 3 : 2);
    if (isMajor && i > 0) {
      ctx.fillText(String(i), 16, y);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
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

function drawWrappedText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 4) {
  const words = text.split(' ');
  let line = '';
  let curY = y;
  let count = 0;
  for (let i = 0; i < words.length; i++) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(test).width > maxWidth && line) {
      if (count === maxLines - 1) {
        const ellipsis = `${line}…`;
        ctx.fillText(ellipsis, x, curY);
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

function wrapTextLines(ctx, text, maxWidth) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (let i = 0; i < words.length; i++) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = words[i];
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawKuroFallbackStudio(ctx, x, y, w, h) {
  // Warm espresso studio backdrop matching kuro.webp
  const bg = ctx.createRadialGradient(x + w * 0.72, y + h * 0.56, w * 0.08, x + w * 0.5, y + h * 0.5, w * 0.78);
  bg.addColorStop(0, '#361D0E');
  bg.addColorStop(0.45, '#21130A');
  bg.addColorStop(1, '#140C07');
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, w, h);

  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  const lx = x + w * 0.088;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#E88B53';
  ctx.font = '600 8px "IBM Plex Mono", Consolas, monospace';
  ctx.fillText('MORE VOICES. CLEARER IDEAS.', lx, y + h * 0.255);

  ctx.fillStyle = '#F7F1E8';
  ctx.font = '700 22px "IBM Plex Sans", system-ui, sans-serif';
  ctx.fillText('Hear any topic click.', lx, y + h * 0.32);

  ctx.fillStyle = '#C9B9A6';
  ctx.font = '400 8.5px "IBM Plex Sans", system-ui, sans-serif';
  ctx.fillText('Drop in a topic or study notes. Your Kuromates turn it', lx, y + h * 0.44);
  ctx.fillText('into a voiced multi-host podcast—with synced captions.', lx, y + h * 0.49);

  roundRectPath(ctx, lx, y + h * 0.59, 82, 22, 11);
  ctx.fillStyle = '#F48A4D';
  ctx.fill();
  ctx.fillStyle = '#1C110A';
  ctx.font = '700 8px "IBM Plex Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Create a new episode →', lx + 41, y + h * 0.59 + 11);

  roundRectPath(ctx, lx + 87, y + h * 0.59, 76, 22, 11);
  ctx.fillStyle = 'rgba(28, 17, 10, 0.72)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(247, 241, 232, 0.28)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = '#F2EAE0';
  ctx.font = '600 7.5px "IBM Plex Sans", system-ui, sans-serif';
  ctx.fillText('Your Kuro Episodes  1', lx + 87 + 38, y + h * 0.59 + 11);

  roundRectPath(ctx, lx, y + h * 0.72, 152, 29, 7);
  ctx.fillStyle = 'rgba(30, 18, 10, 0.72)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(247, 241, 232, 0.20)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#C99A73';
  ctx.font = '600 6.5px "IBM Plex Mono", Consolas, monospace';
  ctx.fillText('CONTINUE LISTENING', lx + 9, y + h * 0.745);
  ctx.fillStyle = '#F5EFE7';
  ctx.font = '600 8px "IBM Plex Sans", system-ui, sans-serif';
  ctx.fillText('Why One Piece Endures', lx + 9, y + h * 0.785);

  const kx = x + w * 0.79;
  const ky = y + h * 0.58;
  roundRectPath(ctx, kx - 33, y + h * 0.165, 66, 20, 6);
  ctx.fillStyle = 'rgba(42, 32, 24, 0.90)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 240, 224, 0.18)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = '#F4EFE7';
  ctx.font = '600 7.5px "IBM Plex Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Welcome to Kuro.', kx, y + h * 0.165 + 10);

  roundRectPath(ctx, kx - 24, ky + 48, 48, 13, 6.5);
  ctx.fillStyle = '#DFC470';
  ctx.fill();

  ctx.strokeStyle = '#B8CADB';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(kx, ky + 16, 36, 0.25, Math.PI - 0.25, false);
  ctx.stroke();

  ctx.fillStyle = '#153463';
  ctx.beginPath();
  ctx.moveTo(kx - 28, ky - 24);
  ctx.lineTo(kx - 25, ky - 47);
  ctx.lineTo(kx - 6, ky - 34);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(kx + 28, ky - 24);
  ctx.lineTo(kx + 25, ky - 47);
  ctx.lineTo(kx + 6, ky - 34);
  ctx.closePath();
  ctx.fill();

  roundRectPath(ctx, kx - 42, ky - 14, 14, 34, 7);
  ctx.fillStyle = '#6FC1DE';
  ctx.fill();
  roundRectPath(ctx, kx + 28, ky - 14, 14, 34, 7);
  ctx.fill();

  ctx.strokeStyle = '#173768';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.arc(kx, ky + 2, 34, Math.PI + 0.15, -0.15, false);
  ctx.stroke();

  roundRectPath(ctx, kx - 29, ky - 27, 58, 70, 22);
  ctx.fillStyle = '#EAE0CE';
  ctx.fill();
  ctx.strokeStyle = '#1A3A6A';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#1E4378';
  ctx.fillRect(kx - 28, ky + 17, 56, 3.5);

  roundRectPath(ctx, kx - 20, ky - 17, 40, 29, 7);
  ctx.fillStyle = '#171C24';
  ctx.fill();
  ctx.strokeStyle = '#E6DFD2';
  ctx.lineWidth = 1.6;
  ctx.setLineDash([2.5, 2]);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = '#7CE5F7';
  ctx.beginPath();
  ctx.arc(kx - 9, ky - 6, 4.2, 0, Math.PI * 2);
  ctx.arc(kx + 9, ky - 6, 4.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#7CE5F7';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(kx - 10, ky + 4);
  ctx.quadraticCurveTo(kx - 5, ky + 8, kx, ky + 4);
  ctx.quadraticCurveTo(kx + 5, ky + 8, kx + 10, ky + 4);
  ctx.stroke();

  roundRectPath(ctx, kx - 11, ky + 27, 22, 9, 4);
  ctx.fillStyle = '#161B22';
  ctx.fill();
  ctx.fillStyle = '#7CE5F7';
  [3, 6, 4, 7, 3].forEach((bh, idx) => {
    ctx.fillRect(kx - 7 + idx * 3.5, ky + 31.5 - bh / 2, 1.8, bh);
  });
  ctx.fillStyle = '#E98D4F';
  ctx.beginPath();
  ctx.arc(kx - 18, ky + 31, 2.2, 0, Math.PI * 2);
  ctx.arc(kx + 18, ky + 31, 2.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function createNewspaperTexture(THREE) {
  // 1024 x 1414 matches exact paperW / paperL aspect (0.84 / 1.16 = 0.7241)
  const w = 1024;
  const h = 1414;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  function drawMaskingTape(tx, ty, angleDeg, s = 1) {
    ctx.save();
    ctx.translate(tx, ty);
    ctx.rotate((angleDeg * Math.PI) / 180);
    ctx.fillStyle = 'rgba(232, 217, 174, 0.88)';
    ctx.strokeStyle = 'rgba(138, 120, 82, 0.35)';
    ctx.lineWidth = Math.max(0.8, s);
    ctx.fillRect(-30 * s, -9.5 * s, 60 * s, 19 * s);
    ctx.strokeRect(-30 * s, -9.5 * s, 60 * s, 19 * s);
    ctx.restore();
  }

  function paint(kuroImg = null, md = null) {
    const B_w = Number.isFinite(md?.B_w) && md.B_w > 120 ? md.B_w : 980;
    const deckleH = Number.isFinite(md?.deckleH) && md.deckleH > 0 ? md.deckleH : 18;
    const M_h = Number.isFinite(md?.M_h) && md.M_h > 100 ? md.M_h : 286;
    const scale = w / B_w;
    const m = md?.metrics || {};

    const bgColor = typeof m.bgColor === 'string' && m.bgColor ? m.bgColor : '#F6F1E5';
    const inkColor = typeof m.inkColor === 'string' && m.inkColor ? m.inkColor : '#181A1F';
    const padXCss = Number.isFinite(m.padX) && m.padX >= 8
      ? m.padX
      : Math.max(16, Math.min(44, B_w * 0.04));
    const padX = padXCss * scale;
    const cw = w - padX * 2;
    const deckleH_c = deckleH * scale;

    // Clear full canvas transparent so pixels above the organic top deckle stay alpha = 0
    ctx.clearRect(0, 0, w, h);

    // Alpha-cut organic top deckle silhouette identical to live .deckle-top
    const pts = getSafeDeckleProfile(md?.deckleProfile, deckleH);
    ctx.save();
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      const px = pts[i].x * w;
      const py = pts[i].y * scale;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.clip();

    // Base warm newsprint gradient matching .broadsheet-inner (top seamless into deckle)
    const bg = ctx.createLinearGradient(0, deckleH_c, 0, h);
    bg.addColorStop(0, bgColor);
    bg.addColorStop(0.55, '#F4EEE1');
    bg.addColorStop(1, '#EFE6D5');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle newsprint fiber grain matching live broadsheet paper feel
    for (let i = 0; i < 820; i++) {
      const fx = (i * 197 + 13) % w;
      const fy = (i * 353 + 29) % h;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(82, 66, 42, 0.032)' : 'rgba(255, 255, 255, 0.06)';
      ctx.fillRect(fx, fy, (i % 3) + 1, 1.4);
    }

    // ---- Measured Live-DOM Masthead (y = 0..M_h * scale) ----
    const ruleTopY = (Number.isFinite(m.ruleTopY) ? m.ruleTopY : deckleH + 28) * scale;
    const ruleBotY = (Number.isFinite(m.ruleBotY) ? m.ruleBotY : M_h - 2) * scale;
    const kickerFontSize = (Number.isFinite(m.kickerFontSize) ? m.kickerFontSize : 12) * scale;
    const kickerY = (Number.isFinite(m.kickerY) ? m.kickerY : deckleH + 42) * scale;
    const titleFontSize = (Number.isFinite(m.titleFontSize) ? m.titleFontSize : Math.min(72, Math.max(36, B_w * 0.0735))) * scale;
    const titleY = (Number.isFinite(m.titleY) ? m.titleY : deckleH + 68) * scale;
    const subFontSize = (Number.isFinite(m.subFontSize) ? m.subFontSize : 16) * scale;
    const subLineHeight = (Number.isFinite(m.subLineHeight) ? m.subLineHeight : 24.8) * scale;
    const subY = (Number.isFinite(m.subY) ? m.subY : deckleH + 170) * scale;

    // Top double editorial rule (.masthead-rule-top)
    ctx.fillStyle = inkColor;
    ctx.fillRect(padX, ruleTopY, cw, 4 * scale);
    ctx.fillRect(padX, ruleTopY + 4.5 * scale, cw, 1.5 * scale);

    // Dateline bar (.masthead-meta has padding: 8px 0; flex justify-content: space-between)
    ctx.fillStyle = '#434A54';
    ctx.font = `600 ${kickerFontSize.toFixed(2)}px "IBM Plex Mono", Consolas, monospace`;
    ctx.textBaseline = 'middle';
    const kickerFontPx = Number.isFinite(m.kickerFontSize) ? m.kickerFontSize : 12;
    const kickerCenterY = Math.max(
      ruleTopY + 6 * scale + kickerFontSize * 0.85,
      kickerY + (8 + 0.65 * kickerFontPx) * scale
    );
    const rawKicker = md?.kickerText;
    let kickerParts = ['MANILA · VOL. 04', 'INTERACTIVE EDITION', 'ENUHRI PRESS'];
    if (Array.isArray(rawKicker) && rawKicker.length >= 2) {
      kickerParts = rawKicker.map((s) => String(s || '').trim()).filter(Boolean);
    } else if (typeof rawKicker === 'string' && rawKicker.trim()) {
      const splitTokens = rawKicker.includes('|')
        ? rawKicker.split('|')
        : rawKicker.split(/\s{2,}·\s{2,}/);
      const cleaned = splitTokens.map((s) => s.trim()).filter(Boolean);
      if (cleaned.length >= 2) {
        kickerParts = cleaned;
      } else if (cleaned.length === 1) {
        kickerParts = [cleaned[0]];
      }
    }
    if (kickerParts.length >= 3 && B_w >= 460) {
      ctx.textAlign = 'left';
      ctx.fillText(kickerParts[0], padX, kickerCenterY);
      ctx.textAlign = 'center';
      ctx.fillText(kickerParts[1], w / 2, kickerCenterY);
      ctx.textAlign = 'right';
      ctx.fillText(kickerParts[2], w - padX, kickerCenterY);
    } else if (kickerParts.length >= 2) {
      ctx.textAlign = 'left';
      ctx.fillText(kickerParts[0], padX, kickerCenterY);
      ctx.textAlign = 'right';
      ctx.fillText(kickerParts[kickerParts.length - 1], w - padX, kickerCenterY);
    } else {
      ctx.textAlign = 'center';
      ctx.fillText(kickerParts[0], w / 2, kickerCenterY);
    }

    // Centered bold Newsreader masthead (.masthead-title)
    const mastheadText = typeof md?.mastheadText === 'string' && md.mastheadText.trim()
      ? md.mastheadText.trim()
      : 'The Daily Enuhri';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = inkColor;
    ctx.font = `700 ${titleFontSize.toFixed(2)}px "Newsreader", Georgia, serif`;
    if ('letterSpacing' in ctx) {
      ctx.letterSpacing = `${(-0.02 * titleFontSize).toFixed(2)}px`;
    }
    ctx.fillText(mastheadText, w / 2, titleY + titleFontSize * 0.50);
    if ('letterSpacing' in ctx) {
      ctx.letterSpacing = '0px';
    }

    // Mid rule (.masthead-rule-mid)
    const ruleMidY = Number.isFinite(m.ruleMidY)
      ? m.ruleMidY * scale
      : Math.min(subY - 12 * scale, titleY + titleFontSize + 18 * scale);
    ctx.fillStyle = inkColor;
    ctx.fillRect(padX, ruleMidY, cw, 2 * scale);

    // Measured subtitle lines (.masthead-lead)
    const boldPrefix = 'Jendrick A. Coniconde';
    const defaultLead =
      'Jendrick A. Coniconde — BSIT developer in Manila completing his 486-hour OJT placement. Building clear UI architecture, resilient front-end systems, QA workflows, and full-stack integrations.';
    const maxLeadWidth = Math.min(cw, 68 * subFontSize * 0.55);
    let linesToDraw = [];
    if (Array.isArray(m.subLines) && m.subLines.length > 0) {
      linesToDraw = m.subLines.map((entry, idx) => {
        if (typeof entry === 'string') {
          return { text: entry, y: subY + idx * subLineHeight + subLineHeight * 0.5 };
        }
        return {
          text: String(entry?.text ?? ''),
          y: Number.isFinite(entry?.y)
            ? entry.y * scale + subLineHeight * 0.5
            : subY + idx * subLineHeight + subLineHeight * 0.5,
        };
      });
    } else {
      ctx.font = `400 ${subFontSize.toFixed(2)}px "IBM Plex Sans", system-ui, sans-serif`;
      const wrapped = wrapTextLines(ctx, defaultLead, maxLeadWidth);
      linesToDraw = wrapped.map((line, idx) => ({
        text: line,
        y: subY + idx * subLineHeight + subLineHeight * 0.5,
      }));
    }

    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#292D34';
    for (let i = 0; i < linesToDraw.length; i++) {
      const { text, y: ly } = linesToDraw[i];
      if (!text) continue;
      if (i === 0 && text.startsWith(boldPrefix)) {
        const rest = text.slice(boldPrefix.length);
        ctx.font = `700 ${subFontSize.toFixed(2)}px "IBM Plex Sans", system-ui, sans-serif`;
        const wBold = ctx.measureText(boldPrefix).width;
        ctx.font = `400 ${subFontSize.toFixed(2)}px "IBM Plex Sans", system-ui, sans-serif`;
        const wRest = ctx.measureText(rest).width;
        const startX = (w - (wBold + wRest)) / 2;
        ctx.textAlign = 'left';
        ctx.font = `700 ${subFontSize.toFixed(2)}px "IBM Plex Sans", system-ui, sans-serif`;
        ctx.fillText(boldPrefix, startX, ly);
        ctx.font = `400 ${subFontSize.toFixed(2)}px "IBM Plex Sans", system-ui, sans-serif`;
        ctx.fillText(rest, startX + wBold, ly);
      } else {
        ctx.textAlign = 'center';
        ctx.font = `400 ${subFontSize.toFixed(2)}px "IBM Plex Sans", system-ui, sans-serif`;
        ctx.fillText(text, w / 2, ly);
      }
    }

    // Bottom masthead rule (.masthead-rule-bot)
    ctx.fillStyle = inkColor;
    ctx.fillRect(padX, ruleBotY, cw, 2 * scale);

    // ---- Lower Broadsheet Content (visible during Stage 2 extrusion; off-screen below vh at Stage 3 lock) ----
    const artY = ruleBotY + 24 * scale;
    if (artY < h - 40) {
      const s = scale;
      const colGap = 24 * s;
      const lw = B_w >= 640 ? Math.round((cw - colGap) * (1.05 / 2.05)) : cw;
      const rx = padX + lw + colGap;
      const rw = cw - lw - colGap;

      // Article 01: Kuro
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillStyle = '#B8322A';
      ctx.font = `600 ${(12 * s).toFixed(2)}px "IBM Plex Mono", Consolas, monospace`;
      ctx.fillText('01 · Hackathon flagship · SLAY HACKS 2026', padX, artY);

      ctx.fillStyle = inkColor;
      ctx.font = `700 ${(40 * s).toFixed(2)}px "Newsreader", Georgia, serif`;
      ctx.fillText('Kuro', padX, artY + 18 * s);

      ctx.fillStyle = '#434A54';
      ctx.font = `400 ${(15 * s).toFixed(2)}px "IBM Plex Sans", system-ui, sans-serif`;
      ctx.fillText('AI multi-host animated podcast studio & 3D plush guide', padX, artY + 66 * s);

      if (B_w >= 640 && rw > 120) {
        const rows = [
          { k: 'Role', v: 'Co-Creator & Lead (with John Rae Osorio / zap1104)', maxLines: 2 },
          { k: 'Built', v: 'Studio UI/UX, 3-tier AI failover (Gemini 3.8 → 3.5 Lite → Groq), Deepgram Aura-2 24 kHz WAV, WebCodecs MP4 export, and QA.', maxLines: 3 },
          { k: 'Evidence', v: '30/30 suites (500+ assertions), 14/14 Chromium QA checks (0 errors, 0px overflow at 320px), 8/8 injection defenses, 9.5s live Groq failover.', maxLines: 4 },
          { k: 'Stack', v: 'Next.js 16 · React · TypeScript · Three.js · Zod', maxLines: 1 },
        ];
        let ry = artY + 98 * s;
        const dtW = 96 * s;
        rows.forEach((row) => {
          ctx.fillStyle = '#434A54';
          ctx.font = `600 ${(12 * s).toFixed(2)}px "IBM Plex Mono", Consolas, monospace`;
          ctx.fillText(row.k, padX, ry + 2 * s);
          ctx.fillStyle = inkColor;
          ctx.font = `400 ${(14 * s).toFixed(2)}px "IBM Plex Sans", system-ui, sans-serif`;
          ry = drawWrappedText(ctx, row.v, padX + dtW, ry, lw - dtW, 21 * s, row.maxLines) + 8 * s;
        });

        const btnY = Math.max(ry + 8 * s, artY + 292 * s);
        const btnH = 40 * s;
        roundRectPath(ctx, padX, btnY, 138 * s, btnH, 6 * s);
        ctx.strokeStyle = inkColor;
        ctx.lineWidth = 1.5 * s;
        ctx.stroke();
        ctx.fillStyle = inkColor;
        ctx.font = `600 ${(13 * s).toFixed(2)}px "IBM Plex Sans", system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('View repository', padX + 69 * s, btnY + btnH / 2);

        roundRectPath(ctx, padX + 148 * s, btnY, 136 * s, btnH, 6 * s);
        ctx.fillStyle = inkColor;
        ctx.fill();
        ctx.fillStyle = '#F4EEE1';
        ctx.fillText('Launch Live App', padX + 216 * s, btnY + btnH / 2);
        ctx.textBaseline = 'top';

        // Right column: taped Kuro photo card
        const cardPad = 8 * s;
        const imgW = rw - cardPad * 2;
        const imgH = Math.round(imgW * (10 / 16));
        const cardH = cardPad + imgH + 44 * s;
        ctx.save();
        ctx.shadowColor = 'rgba(24, 26, 31, 0.16)';
        ctx.shadowBlur = 16 * s;
        ctx.shadowOffsetY = 8 * s;
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(rx, artY, rw, cardH);
        ctx.restore();
        ctx.strokeStyle = 'rgba(24, 26, 31, 0.22)';
        ctx.lineWidth = Math.max(1, s);
        ctx.strokeRect(rx + 0.5, artY + 0.5, rw - 1, cardH - 1);

        const imgX = rx + cardPad;
        const imgY = artY + cardPad;
        ctx.fillStyle = '#14161A';
        ctx.fillRect(imgX, imgY, imgW, imgH);
        if (kuroImg && kuroImg.complete && kuroImg.naturalWidth > 0) {
          const natRatio = kuroImg.naturalWidth / kuroImg.naturalHeight;
          const boxRatio = imgW / imgH;
          let dw = imgW;
          let dh = imgH;
          if (natRatio > boxRatio) dh = imgW / natRatio;
          else dw = imgH * natRatio;
          ctx.drawImage(kuroImg, imgX + (imgW - dw) / 2, imgY + (imgH - dh) / 2, dw, dh);
        } else {
          drawKuroFallbackStudio(ctx, imgX, imgY, imgW, imgH);
        }
        drawMaskingTape(rx + 44 * s, artY + 2 * s, -8, s);
        drawMaskingTape(rx + rw - 44 * s, artY + 2 * s, 7, s);

        ctx.textAlign = 'left';
        ctx.fillStyle = '#434A54';
        ctx.font = `400 ${(10.8 * s).toFixed(2)}px "IBM Plex Mono", Consolas, monospace`;
        drawWrappedText(
          ctx,
          'Kuro · verified capture · Early preview enforces a 3/day generation quota under free-tier Gemini limits.',
          imgX,
          imgY + imgH + 8 * s,
          imgW,
          14 * s,
          2
        );

        // Silver scratch-off foil bar
        const foilY = btnY + btnH + 22 * s;
        const foilH = Math.min(196 * s, h - foilY - 24);
        if (foilH > 50) {
          ctx.save();
          roundRectPath(ctx, padX, foilY, cw, foilH, 6 * s);
          ctx.clip();
          const fg = ctx.createLinearGradient(padX, foilY, padX + cw, foilY + foilH);
          fg.addColorStop(0, '#B9C0C9');
          fg.addColorStop(0.28, '#DCE1E7');
          fg.addColorStop(0.54, '#A8B0BC');
          fg.addColorStop(0.80, '#D4DAE2');
          fg.addColorStop(1, '#9BA4B1');
          ctx.fillStyle = fg;
          ctx.fillRect(padX, foilY, cw, foilH);
          ctx.strokeStyle = 'rgba(42, 48, 58, 0.12)';
          ctx.lineWidth = 2 * s;
          for (let sx = padX - foilH; sx < padX + cw + foilH; sx += 14 * s) {
            ctx.beginPath();
            ctx.moveTo(sx, foilY);
            ctx.lineTo(sx + foilH * 0.72, foilY + foilH);
            ctx.stroke();
          }
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = '#1E232B';
          ctx.font = `600 ${(14.5 * s).toFixed(2)}px "IBM Plex Mono", Consolas, monospace`;
          ctx.fillText('SCRATCH TO REVEAL HOW IT WAS BUILT', w / 2, foilY + foilH / 2 - 8 * s);
          ctx.font = `400 ${(12 * s).toFixed(2)}px "IBM Plex Sans", system-ui, sans-serif`;
          ctx.fillStyle = '#3B424E';
          ctx.fillText('Drag across foil or use Quick reveal', w / 2, foilY + foilH / 2 + 16 * s);
          ctx.restore();
          roundRectPath(ctx, padX, foilY, cw, foilH, 6 * s);
          ctx.strokeStyle = 'rgba(24, 26, 31, 0.34)';
          ctx.lineWidth = 1.4 * s;
          ctx.stroke();

          // Lower Article 02 continuity (UDM-RADAR)
          const divY = foilY + foilH + 26 * s;
          if (divY < h - 100) {
            ctx.fillStyle = 'rgba(24, 26, 31, 0.25)';
            ctx.fillRect(padX, divY, cw, 1.5 * s);
            const a2Y = divY + 22 * s;
            ctx.textAlign = 'left';
            ctx.textBaseline = 'top';
            ctx.fillStyle = '#B8322A';
            ctx.font = `600 ${(12 * s).toFixed(2)}px "IBM Plex Mono", Consolas, monospace`;
            ctx.fillText('02 · Academic capstone · Synthetic advisory data', padX, a2Y);
            ctx.fillStyle = inkColor;
            ctx.font = `700 ${(38 * s).toFixed(2)}px "Newsreader", Georgia, serif`;
            ctx.fillText('UDM-RADAR', padX, a2Y + 18 * s);
            ctx.fillStyle = '#434A54';
            ctx.font = `400 ${(14.5 * s).toFixed(2)}px "IBM Plex Sans", system-ui, sans-serif`;
            ctx.fillText('Role-based academic analytics & advisory trend portal', padX, a2Y + 64 * s);
            ctx.fillStyle = inkColor;
            ctx.font = `400 ${(13.5 * s).toFixed(2)}px "IBM Plex Sans", system-ui, sans-serif`;
            drawWrappedText(
              ctx,
              'Project Leader · PHP · MySQL · Python decision-tree regressor presenting advisory estimates alongside recorded grades for human review.',
              padX,
              a2Y + 96 * s,
              lw,
              20 * s,
              3
            );

            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(rx, a2Y, rw, Math.min(210 * s, h - a2Y - 24));
            ctx.fillStyle = '#182230';
            ctx.fillRect(rx + 8 * s, a2Y + 8 * s, rw - 16 * s, Math.min(176 * s, h - a2Y - 40));
            drawMaskingTape(rx + 44 * s, a2Y + 2 * s, -6, s);
            drawMaskingTape(rx + rw - 44 * s, a2Y + 2 * s, 8, s);
          }
        }
      }
    }

    ctx.restore();
    tex.needsUpdate = true;
  }

  paint(null, null);
  return { tex, repaint: paint };
}

function createNameplateTexture(THREE) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 72;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#1B2028';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = '#C9A769';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, c.width - 8, c.height - 8);
  ctx.fillStyle = '#EAD29E';
  ctx.font = '600 28px "IBM Plex Mono", Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ENUHRI PRESS · MK-IV', c.width / 2, c.height / 2 + 1);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createRollerTexture(THREE) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#1F2329';
  ctx.fillRect(0, 0, c.width, c.height);
  for (let y = 0; y < c.height; y += 16) {
    ctx.fillStyle = '#383F4B';
    ctx.fillRect(0, y, c.width, 6);
    ctx.fillStyle = '#101318';
    ctx.fillRect(0, y + 6, c.width, 4);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export async function createKioskScene({
  canvas,
  overlayEl,
  getTargetMastheadMetrics,
  getTargetBroadsheetRect,
  onHardwarePrint,
  onStageChange,
  onFooterFade,
  onSequenceComplete,
  onFallbackRequired,
}) {
  const STAGE_IGNITION_END = 0.30;
  const STAGE_EXTRUDE_END = 1.55;
  const STAGE_AERIAL_END = 2.45;
  const FLAT_SHIFT_Z = 1.32;
  const TABLE_Y = 0.012;
  const SLOT_Y = 0.210;
  const SLOT_Z = 0.390;
  const Z_KIOSK_FRONT = 0.4655;
  const IDLE_SETTLE_EPS = 0.0005;

  const THREE = await import('/explore/vendor/three.module.min.js');

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
  } catch (err) {
    throw new Error(`WebGL initialization failed: ${err?.message || String(err)}`);
  }

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.setClearColor(0x151a20, 1);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  // Keep scene.background null so renderer.setClearAlpha(1 - tBg) reveals live CSS body cutting mat!
  scene.background = null;
  const activeFog = new THREE.Fog(0x151a20, 6.8, 14.5);
  scene.fog = activeFog;

  const camera = new THREE.PerspectiveCamera(34, 16 / 9, 0.08, 28);

  const hemiLight = new THREE.HemisphereLight(0xc2d0e0, 0x26211a, 0.74);
  scene.add(hemiLight);

  const keyLamp = new THREE.SpotLight(0xfff1d6, 12.2, 16, Math.PI * 0.38, 0.56, 1.25);
  keyLamp.position.set(1.45, 3.95, 2.65);
  keyLamp.target.position.set(0, 0.45, 0.35);
  keyLamp.castShadow = true;
  keyLamp.shadow.mapSize.set(1024, 1024);
  keyLamp.shadow.bias = -0.0005;
  keyLamp.shadow.normalBias = 0.025;
  scene.add(keyLamp);
  scene.add(keyLamp.target);

  const rimLight = new THREE.DirectionalLight(0x7ba1d8, 0.85);
  rimLight.position.set(-2.6, 2.4, -1.8);
  scene.add(rimLight);

  const mouthLight = new THREE.PointLight(0xffcf7f, 0.36, 1.9, 1.7);
  mouthLight.position.set(0, 0.32, 0.88);
  scene.add(mouthLight);

  const absGrainTex = createAbsGrainTexture(THREE);
  const matTex = createCuttingMatTexture(THREE);
  // Pre-enable transparent on tableMat to prevent mid-Stage-3 shader recompile hitches
  const tableMat = new THREE.MeshStandardMaterial({
    map: matTex,
    roughness: 0.82,
    metalness: 0.06,
    transparent: true,
    opacity: 1,
    depthWrite: true,
  });
  const puttyMat = new THREE.MeshStandardMaterial({
    color: 0xddd3c1,
    roughness: 0.94,
    roughnessMap: absGrainTex,
    bumpMap: absGrainTex,
    bumpScale: 0.0022,
    metalness: 0.04,
  });
  const puttyTrimMat = new THREE.MeshStandardMaterial({
    color: 0xc4b8a3,
    roughness: 1.0,
    roughnessMap: absGrainTex,
    bumpMap: absGrainTex,
    bumpScale: 0.0026,
    metalness: 0.04,
  });
  const bezelMat = new THREE.MeshStandardMaterial({ color: 0x1a1f27, roughness: 0.52, metalness: 0.14 });
  const cavityMat = new THREE.MeshStandardMaterial({ color: 0x0b0e12, roughness: 0.94, metalness: 0.05 });
  const tearBarMat = new THREE.MeshStandardMaterial({ color: 0xaab0b8, roughness: 0.28, metalness: 0.82 });
  const rubberMat = new THREE.MeshStandardMaterial({ color: 0x16191e, roughness: 0.88, metalness: 0.02 });
  const rollerTex = createRollerTexture(THREE);
  const rollerMat = new THREE.MeshStandardMaterial({ map: rollerTex, roughness: 0.62, metalness: 0.14 });
  const buttonMat = new THREE.MeshStandardMaterial({
    color: 0xc74233,
    emissive: new THREE.Color(0x3a0b07),
    emissiveIntensity: 0.24,
    roughness: 0.34,
    metalness: 0.08,
  });
  const ledMat = new THREE.MeshStandardMaterial({
    color: 0xf4b956,
    emissive: new THREE.Color(0xf4b956),
    emissiveIntensity: 1.4,
    roughness: 0.2,
    metalness: 0.1,
  });
  const screenGlassMat = new THREE.MeshStandardMaterial({
    color: 0x171b20,
    emissive: new THREE.Color(0x231d14),
    emissiveIntensity: 0.48,
    roughness: 0.18,
    metalness: 0.16,
  });
  const nameplateMat = new THREE.MeshStandardMaterial({
    map: createNameplateTexture(THREE),
    roughness: 0.42,
    metalness: 0.42,
  });

  const paperBundle = createNewspaperTexture(THREE);
  const paperTex = paperBundle.tex;
  const paperMat = new THREE.MeshStandardMaterial({
    map: paperTex,
    roughness: 0.90,
    metalness: 0.0,
    alphaTest: 0.5,
    side: THREE.DoubleSide,
  });
  // Matching shadow-cutout depth material so cast shadows follow the organic top deckle silhouette
  const paperDepthMat = new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking,
    map: paperTex,
    alphaTest: 0.5,
  });
  // Unlit tone-matched overlay plane (no alphaTest so opacity fades smoothly 0->1 with zero 0.5 pop;
  // transparent alpha=0 pixels above the deckle stay invisible at every opacity!)
  const unlitPaperMat = new THREE.MeshBasicMaterial({
    map: paperTex,
    toneMapped: false,
    transparent: true,
    opacity: 0,
    fog: false,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  // Studio cutting-mat table plane (y = 0)
  const tableMesh = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), tableMat);
  tableMesh.rotation.x = -Math.PI / 2;
  tableMesh.receiveShadow = true;
  tableMesh.renderOrder = 0;
  scene.add(tableMesh);

  // Etched steel metric ruler on left side for crisp tabletop scale
  const rulerMat = new THREE.MeshStandardMaterial({
    map: createRulerTexture(THREE),
    roughness: 0.38,
    metalness: 0.56,
  });
  const rulerMesh = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.01, 1.44), rulerMat);
  rulerMesh.position.set(-1.12, 0.005, 0.34);
  rulerMesh.rotation.y = 0.05;
  rulerMesh.castShadow = true;
  rulerMesh.receiveShadow = true;
  scene.add(rulerMesh);

  const kioskGroup = new THREE.Group();
  scene.add(kioskGroup);

  function roundedRect(w, h, r) {
    const s = new THREE.Shape();
    const x = -w / 2;
    const y = -h / 2;
    s.moveTo(x + r, y);
    s.lineTo(x + w - r, y);
    s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r);
    s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h);
    s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r);
    s.quadraticCurveTo(x, y, x + r, y);
    return s;
  }

  const footGeo = new THREE.CylinderGeometry(0.085, 0.095, 0.045, 16);
  [
    [-0.58, 0.0225, 0.24],
    [0.58, 0.0225, 0.24],
    [-0.56, 0.0225, -0.34],
    [0.56, 0.0225, -0.34],
  ].forEach(([fx, fy, fz]) => {
    const foot = new THREE.Mesh(footGeo, rubberMat);
    foot.position.set(fx, fy, fz);
    foot.castShadow = true;
    foot.receiveShadow = true;
    kioskGroup.add(foot);
  });

  // Lower printer plinth (z ∈ [-0.425, 0.405], y ∈ [0.025, 0.435])
  const plinthGeo = new THREE.ExtrudeGeometry(roundedRect(1.48, 0.36, 0.045), {
    depth: 0.78,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.025,
    bevelSegments: 2,
    curveSegments: 4,
  });
  plinthGeo.translate(0, 0, -0.38);
  const plinthMesh = new THREE.Mesh(plinthGeo, puttyTrimMat);
  plinthMesh.position.set(0, 0.23, -0.02);
  plinthMesh.castShadow = true;
  plinthMesh.receiveShadow = true;
  kioskGroup.add(plinthMesh);

  const collarMesh = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.036, 0.76), bezelMat);
  collarMesh.position.set(0, 0.435, -0.02);
  kioskGroup.add(collarMesh);

  // Recessed front printing mouth with visible ribbed rollers & brushed tear-bar lip
  const mouthFrameShape = roundedRect(1.06, 0.174, 0.024);
  mouthFrameShape.holes.push(roundedRect(0.95, 0.106, 0.012));
  const mouthFrameGeo = new THREE.ExtrudeGeometry(mouthFrameShape, {
    depth: 0.040,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 1,
    curveSegments: 3,
  });
  const mouthFrame = new THREE.Mesh(mouthFrameGeo, bezelMat);
  mouthFrame.position.set(-0.14, 0.215, 0.372);
  mouthFrame.receiveShadow = true;
  kioskGroup.add(mouthFrame);

  const throatMesh = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.102, 0.12), cavityMat);
  throatMesh.position.set(-0.14, 0.215, 0.335);
  kioskGroup.add(throatMesh);

  const rollerGeo = new THREE.CylinderGeometry(0.030, 0.030, 0.91, 20);
  rollerGeo.rotateZ(Math.PI / 2);
  const topRoller = new THREE.Mesh(rollerGeo, rollerMat);
  topRoller.position.set(-0.14, 0.242, 0.390);
  kioskGroup.add(topRoller);

  const botRoller = new THREE.Mesh(rollerGeo, rollerMat);
  botRoller.position.set(-0.14, 0.178, 0.386);
  kioskGroup.add(botRoller);

  const tearBarMesh = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.014, 0.042), tearBarMat);
  tearBarMesh.position.set(-0.14, 0.268, 0.418);
  tearBarMesh.rotation.x = 0.26;
  tearBarMesh.castShadow = true;
  kioskGroup.add(tearBarMesh);

  const trayLip = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.014, 0.095), puttyMat);
  trayLip.position.set(-0.14, 0.144, 0.418);
  trayLip.rotation.x = 0.12;
  trayLip.receiveShadow = true;
  kioskGroup.add(trayLip);

  // Feed-shadow strip moved behind tearBarMesh above y = 0.235 so emerging paper passes cleanly underneath
  const slotShadeMat = new THREE.MeshBasicMaterial({
    color: 0x05070a,
    transparent: true,
    opacity: 0.44,
    depthWrite: false,
  });
  const slotShade = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.026), slotShadeMat);
  slotShade.position.set(-0.14, 0.251, 0.406);
  kioskGroup.add(slotShade);

  // Right-side chamfered button collar, slightly beveled red press button, and status LED
  const btnCollarGeo = new THREE.ExtrudeGeometry(roundedRect(0.20, 0.14, 0.018), {
    depth: 0.034,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
  });
  const btnCollar = new THREE.Mesh(btnCollarGeo, bezelMat);
  btnCollar.position.set(0.54, 0.215, 0.372);
  kioskGroup.add(btnCollar);

  const pressButtonGeo = new THREE.ExtrudeGeometry(roundedRect(0.130, 0.080, 0.012), {
    depth: 0.044,
    bevelEnabled: true,
    bevelThickness: 0.007,
    bevelSize: 0.006,
    bevelSegments: 2,
    curveSegments: 3,
  });
  pressButtonGeo.translate(0, 0, -0.022);
  const pressButton = new THREE.Mesh(pressButtonGeo, buttonMat);
  pressButton.position.set(0.54, 0.215, 0.414);
  pressButton.castShadow = true;
  pressButton.name = 'print-hardware-button';
  kioskGroup.add(pressButton);

  const ledBezel = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.02, 16), bezelMat);
  ledBezel.rotation.x = Math.PI / 2;
  ledBezel.position.set(0.54, 0.335, 0.402);
  kioskGroup.add(ledBezel);

  const ledDome = new THREE.Mesh(new THREE.SphereGeometry(0.022, 16, 12), ledMat);
  ledDome.position.set(0.54, 0.335, 0.412);
  kioskGroup.add(ledDome);

  const badgeMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.065), nameplateMat);
  badgeMesh.position.set(-0.37, 0.352, 0.411);
  kioskGroup.add(badgeMesh);

  // Upper CRT Monitor Head tilted upward ~9 deg facing viewer
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.90, -0.02);
  headGroup.rotation.x = -0.155;
  kioskGroup.add(headGroup);

  const shellGeo = new THREE.ExtrudeGeometry(roundedRect(1.52, 0.98, 0.065), {
    depth: 0.44,
    bevelEnabled: true,
    bevelThickness: 0.038,
    bevelSize: 0.038,
    bevelSegments: 2,
    curveSegments: 5,
  });
  shellGeo.translate(0, 0, -0.16);
  const shellMesh = new THREE.Mesh(shellGeo, puttyMat);
  shellMesh.castShadow = true;
  shellMesh.receiveShadow = true;
  headGroup.add(shellMesh);

  const humpGeo = new THREE.CylinderGeometry(0.46, 0.32, 0.48, 4, 1);
  humpGeo.rotateY(Math.PI / 4);
  humpGeo.rotateX(Math.PI / 2);
  humpGeo.scale(1.42, 0.90, 1.0);
  const humpMesh = new THREE.Mesh(humpGeo, puttyTrimMat);
  humpMesh.position.set(0, 0.02, -0.40);
  humpMesh.castShadow = true;
  headGroup.add(humpMesh);

  const ventInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.018, 0.026, 0.30), bezelMat, 12);
  const dummy = new THREE.Object3D();
  let vIdx = 0;
  for (const side of [-1, 1]) {
    for (let row = 0; row < 6; row++) {
      dummy.position.set(side * 0.794, -0.18 + row * 0.075, -0.02);
      dummy.updateMatrix();
      ventInst.setMatrixAt(vIdx++, dummy.matrix);
    }
  }
  ventInst.instanceMatrix.needsUpdate = true;
  headGroup.add(ventInst);

  const bezelShape = roundedRect(1.36, 0.82, 0.044);
  const apW = 1.18;
  const apH = 0.67;
  bezelShape.holes.push(roundedRect(apW, apH, 0.028));
  const bezelGeo = new THREE.ExtrudeGeometry(bezelShape, {
    depth: 0.056,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 2,
    curveSegments: 4,
  });
  bezelGeo.translate(0, 0, 0.258);
  const bezelMesh = new THREE.Mesh(bezelGeo, bezelMat);
  bezelMesh.receiveShadow = true;
  headGroup.add(bezelMesh);

  const glassGeo = new THREE.PlaneGeometry(apW + 0.02, apH + 0.02, 16, 12);
  const gPos = glassGeo.attributes.position;
  for (let i = 0; i < gPos.count; i++) {
    const gx = gPos.getX(i) / (apW / 2);
    const gy = gPos.getY(i) / (apH / 2);
    gPos.setZ(i, 0.016 * Math.max(0, 1 - gx * gx) * Math.max(0, 1 - gy * gy));
  }
  glassGeo.computeVertexNormals();
  const glassMesh = new THREE.Mesh(glassGeo, screenGlassMat);
  glassMesh.position.set(0, 0, 0.278);
  headGroup.add(glassMesh);

  // 4 Exact homography corners tucked neatly inside charcoal bezel recess
  const cZ = 0.296;
  const cornerTL = new THREE.Object3D();
  const cornerTR = new THREE.Object3D();
  const cornerBR = new THREE.Object3D();
  const cornerBL = new THREE.Object3D();
  cornerTL.position.set(-apW / 2 + 0.014, apH / 2 - 0.014, cZ);
  cornerTR.position.set(apW / 2 - 0.014, apH / 2 - 0.014, cZ);
  cornerBR.position.set(apW / 2 - 0.014, -apH / 2 + 0.014, cZ);
  cornerBL.position.set(-apW / 2 + 0.014, -apH / 2 + 0.014, cZ);
  headGroup.add(cornerTL, cornerTR, cornerBR, cornerBL);

  // ---- Dynamic Subdivided 3D Newsprint Mesh (Internal Cavity Coil -> Gravity J-Curve -> Flat Table) ----
  const paperW = 0.84;
  const paperL = 1.16;
  const segX = 12;
  const segZ = 64;
  const paperGeo = new THREE.PlaneGeometry(paperW, paperL, segX, segZ);
  const paperMesh = new THREE.Mesh(paperGeo, paperMat);
  paperMesh.customDepthMaterial = paperDepthMat;
  paperMesh.castShadow = true;
  paperMesh.receiveShadow = true;
  paperMesh.frustumCulled = false;
  paperMesh.renderOrder = 1;
  kioskGroup.add(paperMesh);

  // Shared-geometry unlit overlay plane (+0.0004 Y) for ΔRGB <= 2 parity at Stage 3 swap
  const unlitPaperMesh = new THREE.Mesh(paperGeo, unlitPaperMat);
  unlitPaperMesh.position.set(0, 0.0004, 0);
  unlitPaperMesh.castShadow = false;
  unlitPaperMesh.receiveShadow = false;
  unlitPaperMesh.frustumCulled = false;
  unlitPaperMesh.visible = false;
  unlitPaperMesh.renderOrder = 2;
  kioskGroup.add(unlitPaperMesh);

  const pAttr = paperGeo.attributes.position;
  const uvAttr = paperGeo.attributes.uv;
  const basePaper = [];
  for (let i = 0; i < pAttr.count; i++) {
    basePaper.push({
      bx: pAttr.getX(i),
      // v=1 (masthead THE DAILY ENUHRI) stays toward -Z; v=0 (bottom edge) leads toward +Z
      distFromLead: uvAttr.getY(i),
    });
  }

  // Last computed deformation stats for mathematical QA verification
  const paperStats = {
    minY: 0,
    maxY: 0,
    minZ: 0,
    maxZ: 0,
    flatVertices: 0,
    totalVertices: pAttr.count,
    maxDrop: 0,
  };

  function marchPaperProfile(outDist) {
    // Hidden tail inside printer (outDist < 0): feed throat straight back, then coil cleanly
    // downward and back around an internal cavity roll (z >= -0.05, strictly >= -0.25).
    if (outDist <= 0) {
      const d = -outDist;
      const throatRun = 0.37; // z from 0.390 back to 0.020
      if (d <= throatRun) {
        return { y: SLOT_Y, z: SLOT_Z - d, onTable: false };
      }
      const R0 = 0.068;
      const centerY = SLOT_Y - R0; // 0.142
      const centerZ = SLOT_Z - throatRun; // 0.020
      let rem = d - throatRun;
      let theta = 0;
      let r = R0;
      const step = 0.012;
      while (rem > 0) {
        const ds = Math.min(step, rem);
        rem -= ds;
        r = Math.max(0.034, R0 - theta * 0.0022);
        theta += ds / r;
      }
      return {
        y: centerY + r * Math.cos(theta),
        z: centerZ - r * Math.sin(theta),
        onTable: false,
      };
    }

    // Arc-length gravity march out of rollers onto TABLE_Y
    const step = 0.008;
    let remaining = outDist;
    let cy = SLOT_Y;
    let cz = SLOT_Z;
    let angle = 0;

    while (remaining > 0) {
      const ds = Math.min(step, remaining);
      remaining -= ds;
      if (cy > TABLE_Y + 0.0005) {
        const clearance = cy - TABLE_Y;
        if (clearance > 0.044) {
          angle = Math.min(0.95, angle + ds * 4.2);
        } else {
          angle = Math.max(0.16, angle * (clearance / 0.044));
        }
        cz += Math.cos(angle) * ds;
        cy -= Math.sin(angle) * ds;
        if (cy <= TABLE_Y) {
          cy = TABLE_Y;
          angle = 0;
        }
      } else {
        cy = TABLE_Y;
        cz += ds;
      }
    }
    return { y: cy, z: cz, onTable: cy <= TABLE_Y + 0.001 };
  }

  function updatePaperMesh(extrudeAmt, flattenAmt = 0, slideAmt = 0, hoverTwitch = 0) {
    const visibleLen = paperL * Math.max(0.08, extrudeAmt) + hoverTwitch * 0.028;
    const flatShiftZ = lerp(0, FLAT_SHIFT_Z, slideAmt);
    const centerShiftX = lerp(-0.14, 0.0, flattenAmt);

    paperMesh.position.x = centerShiftX;
    unlitPaperMesh.position.x = centerShiftX;
    unlitPaperMesh.position.y = 0.0004;

    let minY = Infinity;
    let maxY = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;
    let flatCount = 0;

    for (let i = 0; i < pAttr.count; i++) {
      const { bx, distFromLead } = basePaper[i];
      const s = (1 - distFromLead) * paperL; // 0 = masthead trailing edge, paperL = bottom leading edge
      const outDist = s - (paperL - visibleLen);

      const prof = marchPaperProfile(outDist);
      let y = prof.y;
      let z = prof.z;

      if (flattenAmt > 0 || slideAmt > 0) {
        const flatZ = SLOT_Z + 0.08 + s + flatShiftZ;
        y = lerp(y, TABLE_Y, flattenAmt);
        z = lerp(z, flatZ, flattenAmt);
      }

      const edgeCurl =
        !prof.onTable && outDist > 0 && flattenAmt < 0.85
          ? (1 - flattenAmt) * Math.max(0, Math.abs(bx) / (paperW / 2) - 0.55) * 0.015
          : 0;

      const finalY = y + edgeCurl;
      pAttr.setXYZ(i, bx, finalY, z);
      if (finalY < minY) minY = finalY;
      if (finalY > maxY) maxY = finalY;
      if (z < minZ) minZ = z;
      if (z > maxZ) maxZ = z;
      if (prof.onTable || flattenAmt > 0.9) flatCount += 1;
    }

    pAttr.needsUpdate = true;
    paperGeo.computeVertexNormals();
    paperGeo.computeBoundingSphere();

    paperStats.minY = +minY.toFixed(4);
    paperStats.maxY = +maxY.toFixed(4);
    paperStats.minZ = +minZ.toFixed(4);
    paperStats.maxZ = +maxZ.toFixed(4);
    paperStats.flatVertices = flatCount;
    paperStats.maxDrop = +(SLOT_Y - minY).toFixed(4);
  }

  updatePaperMesh(0.09, 0, 0, 0);

  const cornerIdxs = [
    0,
    segX,
    segZ * (segX + 1),
    segZ * (segX + 1) + segX,
  ];
  const paperCornerVec = new THREE.Vector3();
  const projectedPaperRect = { x: 0, y: 0, width: 0, height: 0 };

  function updateProjectedPaperRect() {
    paperMesh.updateMatrixWorld(true);
    camera.updateMatrixWorld(true);
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (let i = 0; i < cornerIdxs.length; i++) {
      const idx = cornerIdxs[i];
      paperCornerVec.fromBufferAttribute(pAttr, idx);
      paperMesh.localToWorld(paperCornerVec);
      paperCornerVec.project(camera);
      const sx = ((paperCornerVec.x + 1) * 0.5) * width;
      const sy = ((-paperCornerVec.y + 1) * 0.5) * height;
      if (sx < minX) minX = sx;
      if (sx > maxX) maxX = sx;
      if (sy < minY) minY = sy;
      if (sy > maxY) maxY = sy;
    }
    projectedPaperRect.x = +minX.toFixed(1);
    projectedPaperRect.y = +minY.toFixed(1);
    projectedPaperRect.width = +(maxX - minX).toFixed(1);
    projectedPaperRect.height = +(maxY - minY).toFixed(1);
  }

  function resolveMastheadMetrics(vw, vh) {
    const fallbackBw = vw <= 640 ? Math.max(280, vw - 20) : Math.min(980, Math.max(280, vw - 32));
    const fallbackPtop = vw <= 640 ? 64 : 68;
    const fallbackMh = vw <= 420 ? 380 : vw <= 640 ? 340 : 290;
    const fallbackPadX = Math.max(16, Math.min(44, fallbackBw * 0.04));

    const fallback = {
      B_w: fallbackBw,
      P_top: fallbackPtop,
      M_h: fallbackMh,
      deckleH: 18,
      kickerText: 'MANILA · VOL. 04',
      mastheadText: 'The Daily Enuhri',
      deckleProfile: FALLBACK_DECKLE_PROFILE.map((p) => ({ x: p.x, y: p.y })),
      metrics: {
        kickerY: 18 + 28 + 14,
        kickerFontSize: 12,
        titleY: 18 + 28 + 40,
        titleFontSize: Math.min(72, Math.max(36, vw * 0.07)),
        subLines: null,
        subY: 18 + 28 + 124,
        subLineHeight: 24.8,
        subFontSize: 16,
        ruleTopY: 18 + 28,
        ruleBotY: fallbackMh - 2,
        padX: fallbackPadX,
        bgColor: '#F6F1E5',
        inkColor: '#181A1F',
      },
    };

    if (typeof getTargetMastheadMetrics === 'function') {
      try {
        const res = getTargetMastheadMetrics();
        if (res && typeof res === 'object') {
          const B_w = Number.isFinite(res.B_w) && res.B_w > 80 ? res.B_w : fallback.B_w;
          const P_top = Number.isFinite(res.P_top) && res.P_top >= 0 && res.P_top < vh * 0.7 ? res.P_top : fallback.P_top;
          const M_h = Number.isFinite(res.M_h) && res.M_h > 80 ? res.M_h : fallback.M_h;
          const deckleH = Number.isFinite(res.deckleH) && res.deckleH > 0 ? res.deckleH : fallback.deckleH;
          const rm = res.metrics && typeof res.metrics === 'object' ? res.metrics : {};
          return {
            B_w,
            P_top,
            M_h,
            deckleH,
            kickerText: res.kickerText ?? fallback.kickerText,
            mastheadText: typeof res.mastheadText === 'string' && res.mastheadText.trim()
              ? res.mastheadText.trim()
              : fallback.mastheadText,
            deckleProfile: getSafeDeckleProfile(res.deckleProfile, deckleH),
            metrics: {
              kickerY: Number.isFinite(rm.kickerY) ? rm.kickerY : fallback.metrics.kickerY,
              kickerFontSize: Number.isFinite(rm.kickerFontSize) && rm.kickerFontSize > 4 ? rm.kickerFontSize : fallback.metrics.kickerFontSize,
              titleY: Number.isFinite(rm.titleY) ? rm.titleY : fallback.metrics.titleY,
              titleFontSize: Number.isFinite(rm.titleFontSize) && rm.titleFontSize > 10 ? rm.titleFontSize : fallback.metrics.titleFontSize,
              subLines: Array.isArray(rm.subLines) ? rm.subLines : null,
              subY: Number.isFinite(rm.subY) ? rm.subY : fallback.metrics.subY,
              subLineHeight: Number.isFinite(rm.subLineHeight) && rm.subLineHeight > 6 ? rm.subLineHeight : fallback.metrics.subLineHeight,
              subFontSize: Number.isFinite(rm.subFontSize) && rm.subFontSize > 6 ? rm.subFontSize : fallback.metrics.subFontSize,
              ruleTopY: Number.isFinite(rm.ruleTopY) ? rm.ruleTopY : fallback.metrics.ruleTopY,
              ruleMidY: Number.isFinite(rm.ruleMidY) ? rm.ruleMidY : undefined,
              ruleBotY: Number.isFinite(rm.ruleBotY) ? rm.ruleBotY : M_h - 2,
              padX: Number.isFinite(rm.padX) && rm.padX >= 8 ? rm.padX : Math.max(16, Math.min(44, B_w * 0.04)),
              bgColor: typeof rm.bgColor === 'string' && rm.bgColor ? rm.bgColor : fallback.metrics.bgColor,
              inkColor: typeof rm.inkColor === 'string' && rm.inkColor ? rm.inkColor : fallback.metrics.inkColor,
            },
          };
        }
      } catch {
        // Fallback safely if caller measurement throws
      }
    }

    // Legacy fallback tolerance
    if (typeof getTargetBroadsheetRect === 'function') {
      try {
        const rect = getTargetBroadsheetRect();
        if (Number.isFinite(rect?.width) && rect.width > 80) fallback.B_w = rect.width;
        if (Number.isFinite(rect?.topY) && rect.topY >= 0 && rect.topY < vh * 0.7) fallback.P_top = rect.topY;
      } catch {
        // Ignore legacy read error
      }
    }
    return fallback;
  }

  let width = Math.max(1, window.innerWidth);
  let height = Math.max(1, window.innerHeight);
  let cachedMasthead = resolveMastheadMetrics(width, height);

  // ---- Strictly Straight-On Camera Presets + Masthead-Only Frustum Lock Math ----
  function getCameraPresets(vw, vh, md = cachedMasthead) {
    const portrait = vw < vh;
    const { B_w, P_top, M_h } = md;
    const S_lock = Math.min(1.55, Math.max(1.02, (vw * 0.90) / B_w));
    const lockedWidthPx = B_w * S_lock;
    const topY_lock = Math.max(P_top + 12, Math.round(vh - (M_h - 6) * S_lock));
    const zTopFinal = SLOT_Z + 0.08 + FLAT_SHIFT_Z;
    const aerialFov = portrait ? 32 : 22;
    const tanH = Math.tan(THREE.MathUtils.degToRad(aerialFov / 2));
    const aerialDist = (paperW * vh) / (2 * Math.max(80, lockedWidthPx) * tanH);
    const aerialY = TABLE_Y + aerialDist;
    const visH = 2 * aerialDist * tanH;
    const aerialTargetZ = zTopFinal + (vh * 0.5 - topY_lock) * (visH / vh);
    const aerialPos = [0, aerialY, aerialTargetZ + 0.0005];
    const aerialTarget = [0, TABLE_Y, aerialTargetZ];

    const lockPose = {
      S_lock,
      topY_lock,
      lockedWidthPx,
      B_w,
      P_top,
      M_h,
    };

    if (portrait) {
      const aspect = Math.max(0.38, vw / Math.max(1, vh));
      const fov = vw <= 640 ? 40 : 38;
      const tanHalf = Math.tan(THREE.MathUtils.degToRad(fov / 2));
      // Frame portrait kiosk closer on narrow widths (320px-390px) while keeping full housing & red button inside frame
      const targetHalfW = vw <= 640 ? 0.85 : 0.90;
      const distFromScreen = targetHalfW / (tanHalf * aspect);
      const idleZ = Math.max(3.45, distFromScreen + 0.25);
      const extrudeZ = Math.max(2.90, idleZ - 0.56);
      return {
        idle: { pos: [0, 1.24 + Math.max(0, idleZ - 4.4) * 0.10, idleZ], target: [0, 0.56, 0.06], fov },
        extrude: { pos: [0, 1.56 + Math.max(0, idleZ - 4.4) * 0.08, extrudeZ], target: [0, 0.24, 0.52], fov: 36 },
        aerial: { pos: aerialPos, target: aerialTarget, fov: aerialFov },
        lockPose,
        zTopFinal,
      };
    }
    if (vw <= 1300) {
      return {
        idle: { pos: [0, 1.38, 3.88], target: [0, 0.65, 0.04], fov: 34 },
        extrude: { pos: [0, 1.66, 3.24], target: [0, 0.28, 0.48], fov: 34 },
        aerial: { pos: aerialPos, target: aerialTarget, fov: aerialFov },
        lockPose,
        zTopFinal,
      };
    }
    return {
      idle: { pos: [0, 1.38, 3.74], target: [0, 0.65, 0.04], fov: 34 },
      extrude: { pos: [0, 1.66, 3.08], target: [0, 0.26, 0.50], fov: 34 },
      aerial: { pos: aerialPos, target: aerialTarget, fov: aerialFov },
      lockPose,
      zTopFinal,
    };
  }

  let paused = false;
  let disposed = false;
  let contextLost = false;
  let isFrozenSample = false;
  let rafId = null;

  let mode = 'idle'; // 'idle' | 'printing' | 'done'
  let printStartMs = 0;
  let lastStage = 'idle';
  let currentStageT = 0;
  let currentExtrudeAmt = 0.09;
  let currentClearAlpha = 1;
  let currentUnlitOpacity = 0;
  let currentTableOpacity = 1;
  let lastFooterAlpha = 1;
  let loadedKuroImg = null;
  let latestLockPose = getCameraPresets(width, height, cachedMasthead).lockPose;

  function applyFooterAlpha(alpha) {
    const a = clamp01(alpha);
    if (Math.abs(a - lastFooterAlpha) > 0.001 || (a === 0 && lastFooterAlpha !== 0) || (a === 1 && lastFooterAlpha !== 1)) {
      lastFooterAlpha = a;
      onFooterFade?.(a);
    }
  }

  function applyStageVisualState(clearAlpha, tableOpacity, unlitOpacity, rulerX, fogFadeT) {
    currentClearAlpha = clamp01(clearAlpha);
    currentTableOpacity = clamp01(tableOpacity);
    currentUnlitOpacity = clamp01(unlitOpacity);

    renderer.setClearColor(0x151a20, currentClearAlpha);

    tableMat.opacity = currentTableOpacity;
    tableMat.depthWrite = currentTableOpacity >= 0.999;
    tableMesh.visible = currentTableOpacity > 0.004;

    unlitPaperMat.opacity = currentUnlitOpacity;
    unlitPaperMesh.visible = currentUnlitOpacity > 0.002;

    rulerMesh.position.x = rulerX;

    if (fogFadeT >= 0.99) {
      scene.fog = null;
    } else {
      activeFog.near = lerp(6.8, 40.0, fogFadeT);
      activeFog.far = lerp(14.5, 80.0, fogFadeT);
      scene.fog = activeFog;
    }
  }

  const refreshMastheadMetrics = () => {
    if (disposed || contextLost) return;
    cachedMasthead = resolveMastheadMetrics(width, height);
    latestLockPose = getCameraPresets(width, height, cachedMasthead).lockPose;
    paperBundle.repaint(loadedKuroImg, cachedMasthead);
    if (!document.hidden) {
      renderAt(performance.now());
      if (mode === 'idle' && !paused && needsIdleAnimation()) {
        startLoop();
      }
    }
  };

  paperBundle.repaint(loadedKuroImg, cachedMasthead);

  if (typeof document !== 'undefined' && document.fonts?.ready) {
    document.fonts.ready.then(() => {
      if (!disposed) refreshMastheadMetrics();
    }).catch(() => {});
  }

  const kuroImage = new Image();
  kuroImage.decoding = 'async';
  kuroImage.onload = () => {
    if (disposed) return;
    loadedKuroImg = kuroImage;
    paperBundle.repaint(loadedKuroImg, cachedMasthead);
    if (!document.hidden && !contextLost) {
      renderer.render(scene, camera);
    }
  };
  kuroImage.src = '/assets/projects/kuro.webp';

  let pointerNDCX = 0;
  let pointerNDCY = 0;
  let smoothPX = 0;
  let smoothPY = 0;
  let hoverPrint = false;
  let smoothTwitch = 0;
  let idleNeedsMoreFrames = false;

  function needsIdleAnimation() {
    if (hoverPrint) return true;
    return (
      Math.abs(smoothPX - pointerNDCX) >= IDLE_SETTLE_EPS ||
      Math.abs(smoothPY - pointerNDCY) >= IDLE_SETTLE_EPS ||
      Math.abs(smoothTwitch) >= IDLE_SETTLE_EPS
    );
  }

  const raycaster = new THREE.Raycaster();
  const clickVec = new THREE.Vector2();

  const OVL_W = 480;
  const OVL_H = 272;
  overlayEl.style.width = `${OVL_W}px`;
  overlayEl.style.height = `${OVL_H}px`;
  overlayEl.style.transformOrigin = '0 0';

  const projVecs = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const srcCorners = [
    [0, 0],
    [OVL_W, 0],
    [OVL_W, OVL_H],
    [0, OVL_H],
  ];

  function updateOverlayProjection(opacity = 1) {
    if (!overlayEl) return;
    kioskGroup.updateMatrixWorld(true);
    camera.updateMatrixWorld(true);
    const objs = [cornerTL, cornerTR, cornerBR, cornerBL];
    const dst = [];
    let behind = false;
    for (let i = 0; i < 4; i++) {
      objs[i].getWorldPosition(projVecs[i]);
      projVecs[i].project(camera);
      if (projVecs[i].z > 1) behind = true;
      dst.push([
        ((projVecs[i].x + 1) * 0.5) * width,
        ((-projVecs[i].y + 1) * 0.5) * height,
      ]);
    }
    if (behind || opacity <= 0.02) {
      overlayEl.style.opacity = '0';
      overlayEl.style.pointerEvents = 'none';
      return;
    }
    const matrix = solveHomography(srcCorners, dst);
    if (matrix) {
      overlayEl.style.transform = matrix;
      overlayEl.style.opacity = opacity.toFixed(3);
      overlayEl.style.pointerEvents = mode === 'idle' && opacity > 0.65 ? 'auto' : 'none';
    }
  }

  function resize() {
    width = Math.max(1, canvas.parentElement?.clientWidth || window.innerWidth);
    height = Math.max(1, canvas.parentElement?.clientHeight || window.innerHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, width < 640 ? 1.5 : 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    cachedMasthead = resolveMastheadMetrics(width, height);
    latestLockPose = getCameraPresets(width, height, cachedMasthead).lockPose;
    paperBundle.repaint(loadedKuroImg, cachedMasthead);
    if (!paused && !contextLost) {
      renderAt(performance.now());
      if (mode === 'idle' && needsIdleAnimation()) startLoop();
    }
  }

  function renderAt(now) {
    if (disposed || contextLost) return;
    const presets = getCameraPresets(width, height, cachedMasthead);
    latestLockPose = presets.lockPose;

    let camX = 0;
    let camY = presets.idle.pos[1];
    let camZ = presets.idle.pos[2];
    let tgtX = 0;
    let tgtY = presets.idle.target[1];
    let tgtZ = presets.idle.target[2];
    let fov = presets.idle.fov;
    let overlayOpacity = 1;
    let fireComplete = false;

    const applyAerialLights = (lightT) => {
      hemiLight.intensity = lerp(0.74, 1.22, lightT);
      keyLamp.intensity = lerp(12.2, 13.6, lightT);
      keyLamp.position.set(lerp(1.45, 0.35, lightT), 3.95, lerp(2.65, presets.zTopFinal + 0.55, lightT));
      keyLamp.target.position.set(0, lerp(0.45, TABLE_Y, lightT), lerp(0.35, presets.zTopFinal + 0.38, lightT));
      keyLamp.target.updateMatrixWorld();
      mouthLight.intensity = lerp(0.72, 0.0, lightT);
    };

    if (mode === 'idle') {
      const prevPX = smoothPX;
      const prevPY = smoothPY;
      const prevTw = smoothTwitch;
      smoothPX = lerp(smoothPX, pointerNDCX, 0.08);
      smoothPY = lerp(smoothPY, pointerNDCY, 0.08);
      const targetTwitch = hoverPrint ? 1 : 0;
      smoothTwitch = lerp(smoothTwitch, targetTwitch, 0.14);

      const settleDelta = Math.max(
        Math.abs(smoothPX - pointerNDCX),
        Math.abs(smoothPY - pointerNDCY),
        Math.abs(smoothTwitch - targetTwitch),
        Math.abs(smoothPX - prevPX),
        Math.abs(smoothPY - prevPY),
        Math.abs(smoothTwitch - prevTw)
      );

      if (!hoverPrint && settleDelta < IDLE_SETTLE_EPS) {
        smoothPX = pointerNDCX;
        smoothPY = pointerNDCY;
        smoothTwitch = 0;
        idleNeedsMoreFrames = false;
      } else {
        idleNeedsMoreFrames = true;
      }

      kioskGroup.rotation.y = smoothPX * 0.032;
      kioskGroup.rotation.x = -smoothPY * 0.016;
      kioskGroup.position.y = 0;

      pressButton.position.z = 0.414;
      ledMat.color.setHex(hoverPrint ? 0x8af0c4 : 0xf4b956);
      ledMat.emissive.setHex(hoverPrint ? 0x4ad89d : 0xf4b956);
      ledMat.emissiveIntensity = hoverPrint ? 1.8 : 1.35;
      hemiLight.intensity = 0.74;
      keyLamp.intensity = 12.2;
      keyLamp.position.set(1.45, 3.95, 2.65);
      keyLamp.target.position.set(0, 0.45, 0.35);
      keyLamp.target.updateMatrixWorld();
      mouthLight.color.setHex(0xffcf7f);
      mouthLight.intensity = hoverPrint ? 0.52 : 0.32;

      const microJitter = hoverPrint ? Math.sin(now * 0.024) * 0.18 + 0.82 : 0;
      currentStageT = 0;
      currentExtrudeAmt = 0.09;
      applyStageVisualState(1, 1, 0, -1.12, 0);
      applyFooterAlpha(1);
      updatePaperMesh(0.09, 0, 0, smoothTwitch * microJitter);
      overlayOpacity = 1;
    } else if (mode === 'done') {
      kioskGroup.rotation.y = 0;
      kioskGroup.rotation.x = 0;
      kioskGroup.position.y = 0;
      pressButton.position.z = 0.414;
      camX = 0;
      camY = presets.aerial.pos[1];
      camZ = presets.aerial.pos[2];
      tgtX = 0;
      tgtY = presets.aerial.target[1];
      tgtZ = presets.aerial.target[2];
      fov = presets.aerial.fov;
      currentStageT = 1;
      currentExtrudeAmt = 1.0;
      applyAerialLights(1);
      applyStageVisualState(0, 0, 1, -2.85, 1);
      applyFooterAlpha(0);
      updatePaperMesh(1.0, 1.0, 1.0, 0);
      overlayOpacity = 0;
      idleNeedsMoreFrames = false;
    } else if (mode === 'printing') {
      const elapsed = (now - printStartMs) / 1000;
      kioskGroup.rotation.y = 0;
      kioskGroup.rotation.x = 0;

      // Stage 1: Ignition (0.00 -> 0.30s)
      if (elapsed < STAGE_IGNITION_END) {
        if (lastStage !== 'ignition') {
          lastStage = 'ignition';
          onStageChange?.('ignition');
        }
        const rawT = clamp01(elapsed / STAGE_IGNITION_END);
        const t = easeOutCubic(rawT);
        currentStageT = rawT;
        pressButton.position.z = lerp(0.414, 0.388, t);
        ledMat.color.setHex(0x68e0b4);
        ledMat.emissive.setHex(0x68e0b4);
        ledMat.emissiveIntensity = 2.0;
        mouthLight.color.setHex(0x68e0b4);
        mouthLight.intensity = 0.72;
        kioskGroup.position.y = Math.sin(t * Math.PI) * -0.012;
        topRoller.rotation.x += 0.16;
        botRoller.rotation.x -= 0.16;
        rollerTex.offset.y += 0.024;
        applyAerialLights(0);
        applyStageVisualState(1, 1, 0, -1.12, 0);
        applyFooterAlpha(1);
        currentExtrudeAmt = 0.09 + t * 0.08;
        updatePaperMesh(currentExtrudeAmt, 0, 0, 0);
        overlayOpacity = 1;
      }
      // Stage 2: Straight-On Slight Up+Forward + Live Gravity-Bend Extrusion (0.30 -> 1.55s)
      else if (elapsed < STAGE_EXTRUDE_END) {
        if (lastStage !== 'extrude') {
          lastStage = 'extrude';
          onStageChange?.('extrude');
        }
        const t = clamp01((elapsed - STAGE_IGNITION_END) / (STAGE_EXTRUDE_END - STAGE_IGNITION_END));
        currentStageT = t;
        const camT = easeInOutCubic(Math.min(1, t * 1.18));
        camX = 0;
        camY = lerp(presets.idle.pos[1], presets.extrude.pos[1], camT);
        camZ = lerp(presets.idle.pos[2], presets.extrude.pos[2], camT);
        tgtX = 0;
        tgtY = lerp(presets.idle.target[1], presets.extrude.target[1], camT);
        tgtZ = lerp(presets.idle.target[2], presets.extrude.target[2], camT);
        fov = lerp(presets.idle.fov, presets.extrude.fov, camT);

        pressButton.position.z = lerp(0.388, 0.404, Math.min(1, t * 2));
        kioskGroup.position.y = Math.sin(elapsed * 26) * 0.0015;
        topRoller.rotation.x += 0.24;
        botRoller.rotation.x -= 0.24;
        rollerTex.offset.y += 0.036;
        applyAerialLights(0);
        applyStageVisualState(1, 1, 0, -1.12, 0);
        applyFooterAlpha(1);

        currentExtrudeAmt = lerp(0.17, 1.0, easeOutCubic(t));
        updatePaperMesh(currentExtrudeAmt, 0, 0, 0);
        overlayOpacity = Math.max(0, 1 - t * 1.9);
      }
      // Stage 3: Flatten-clear -> slide -> dissolve ground -> unlit tone match -> masthead-only aerial lock (1.55 -> 2.45s)
      else if (elapsed < STAGE_AERIAL_END) {
        if (lastStage !== 'aerial') {
          lastStage = 'aerial';
          onStageChange?.('aerial');
        }
        const t = clamp01((elapsed - STAGE_EXTRUDE_END) / (STAGE_AERIAL_END - STAGE_EXTRUDE_END));
        currentStageT = t;
        const camT = easeInOutCubic(t);
        const flattenAmt = easeOutCubic(Math.min(1, t / 0.34));
        const slideAmt = easeInOutCubic(Math.min(1, Math.max(0, (t - 0.12) / 0.78)));

        // Footer bar fades smoothly over t ∈ [0, 0.4]
        const footerAlpha = clamp01(1 - t / 0.4);
        applyFooterAlpha(footerAlpha);

        // Ground dissolve, table fade, fog fade, ruler glide over t ∈ [0.45, 0.92]
        const tBg = easeInOutCubic(clamp01((t - 0.45) / (0.92 - 0.45)));
        const clearAlpha = 1 - tBg;
        const tableOpacity = 1 - tBg;
        const rulerX = lerp(-1.12, -2.85, tBg);

        // Unlit tone-matched overlay fade over t ∈ [0.55, 1.0]
        const tUnlit = easeInOutCubic(clamp01((t - 0.55) / (1.0 - 0.55)));
        applyStageVisualState(clearAlpha, tableOpacity, tUnlit, rulerX, tBg);

        camX = 0;
        camY = lerp(presets.extrude.pos[1], presets.aerial.pos[1], camT);
        camZ = lerp(presets.extrude.pos[2], presets.aerial.pos[2], camT);
        tgtX = 0;
        tgtY = lerp(presets.extrude.target[1], presets.aerial.target[1], camT);
        tgtZ = lerp(presets.extrude.target[2], presets.aerial.target[2], camT);
        fov = lerp(presets.extrude.fov, presets.aerial.fov, camT);

        kioskGroup.position.y = 0;
        pressButton.position.z = 0.414;
        if (flattenAmt < 1) {
          topRoller.rotation.x += 0.12 * (1 - flattenAmt);
          botRoller.rotation.x -= 0.12 * (1 - flattenAmt);
          rollerTex.offset.y += 0.018 * (1 - flattenAmt);
        }
        applyAerialLights(camT);
        currentExtrudeAmt = 1.0;
        updatePaperMesh(1.0, flattenAmt, slideAmt, 0);
        overlayOpacity = 0;
      }
      // Stage 4: Render exact matched masthead-only aerial frame FIRST, then pass lockPose to 1-frame DOM swap
      else {
        mode = 'done';
        lastStage = 'done';
        currentStageT = 1;
        currentExtrudeAmt = 1.0;
        camX = 0;
        camY = presets.aerial.pos[1];
        camZ = presets.aerial.pos[2];
        tgtX = 0;
        tgtY = presets.aerial.target[1];
        tgtZ = presets.aerial.target[2];
        fov = presets.aerial.fov;
        kioskGroup.position.y = 0;
        pressButton.position.z = 0.414;
        applyAerialLights(1);
        applyStageVisualState(0, 0, 1, -2.85, 1);
        applyFooterAlpha(0);
        updatePaperMesh(1.0, 1.0, 1.0, 0);
        overlayOpacity = 0;
        idleNeedsMoreFrames = false;
        fireComplete = !isFrozenSample;
      }
    }

    camera.position.set(camX, camY, camZ);
    camera.lookAt(tgtX, tgtY, tgtZ);
    if (Math.abs(camera.fov - fov) > 0.02) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }

    updateProjectedPaperRect();
    updateOverlayProjection(overlayOpacity);
    renderer.render(scene, camera);

    if (fireComplete) {
      onSequenceComplete?.({ ...latestLockPose });
    }
  }

  function loop(now) {
    rafId = null;
    if (paused || disposed || contextLost || document.hidden) return;
    renderAt(now);
    if (paused || disposed || contextLost || document.hidden) return;
    if (mode === 'printing' || (mode === 'idle' && idleNeedsMoreFrames)) {
      rafId = requestAnimationFrame(loop);
    }
  }

  function startLoop() {
    if (rafId || paused || disposed || contextLost || document.hidden) return;
    if (mode === 'done') return;
    rafId = requestAnimationFrame(loop);
  }

  function samplePrintProgress(elapsedSec, freeze = false) {
    mode = 'printing';
    lastStage = 'none';
    printStartMs = performance.now() - elapsedSec * 1000;
    if (freeze) {
      paused = true;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      isFrozenSample = true;
      try {
        renderAt(performance.now());
      } finally {
        isFrozenSample = false;
      }
    } else {
      paused = false;
      renderAt(performance.now());
    }
  }

  function completeSequenceNow() {
    if (mode === 'printing') {
      mode = 'done';
      lastStage = 'done';
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      renderAt(performance.now());
      onSequenceComplete?.({ ...latestLockPose });
    }
  }

  const onPointerMove = (e) => {
    if (mode !== 'idle') return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const rect = canvas.getBoundingClientRect();
    pointerNDCX = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    pointerNDCY = -(((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1);
    clickVec.set(pointerNDCX, pointerNDCY);
    raycaster.setFromCamera(clickVec, camera);
    const hits = raycaster.intersectObjects([pressButton, glassMesh], false);
    canvas.style.cursor = hits.length ? 'pointer' : 'default';
    if (!paused) {
      idleNeedsMoreFrames = true;
      startLoop();
    }
  };

  const onCanvasClick = (e) => {
    if (mode !== 'idle') return;
    const rect = canvas.getBoundingClientRect();
    clickVec.x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    clickVec.y = -(((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1);
    raycaster.setFromCamera(clickVec, camera);
    // Tapping either the red hardware button OR anywhere on the CRT screen surface triggers print
    const hits = raycaster.intersectObjects([pressButton, glassMesh, bezelMesh], false);
    if (hits.length) onHardwarePrint?.();
  };

  const onOverlayClick = (e) => {
    if (mode !== 'idle') return;
    // Let buttons/links inside overlayEl execute their own actions (e.g. Skip to Desk Hub)
    if (e.target?.closest?.('button, a')) return;
    onHardwarePrint?.();
  };

  const onContextLost = (e) => {
    e.preventDefault();
    contextLost = true;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = null;
    onFallbackRequired?.('context-lost');
  };

  const onVisibility = () => {
    if (document.hidden && rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    } else if (!document.hidden && !paused && (mode === 'printing' || (mode === 'idle' && needsIdleAnimation()))) {
      startLoop();
    }
  };

  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('click', onCanvasClick);
  overlayEl?.addEventListener('click', onOverlayClick);
  canvas.addEventListener('webglcontextlost', onContextLost, false);
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', onVisibility);

  // Initial synchronous render; stays asleep at 0 FPS if idle is already settled
  resize();

  return {
    setHoverPrint(active) {
      const next = Boolean(active);
      const changed = next !== hoverPrint;
      hoverPrint = next;
      if (mode === 'idle' && !paused && (changed || hoverPrint)) {
        idleNeedsMoreFrames = true;
        startLoop();
      }
    },
    triggerPrint() {
      if (mode !== 'idle') return false;
      mode = 'printing';
      printStartMs = performance.now();
      lastStage = 'none';
      currentStageT = 0;
      paused = false;
      idleNeedsMoreFrames = false;
      startLoop();
      return true;
    },
    skipSequence: completeSequenceNow,
    skipToEnd: completeSequenceNow,
    resetToIdle() {
      mode = 'idle';
      lastStage = 'idle';
      currentStageT = 0;
      currentExtrudeAmt = 0.09;
      pointerNDCX = 0;
      pointerNDCY = 0;
      smoothPX = 0;
      smoothPY = 0;
      hoverPrint = false;
      smoothTwitch = 0;
      idleNeedsMoreFrames = false;
      kioskGroup.position.y = 0;
      kioskGroup.rotation.set(0, 0, 0);
      pressButton.position.z = 0.414;
      hemiLight.intensity = 0.74;
      keyLamp.intensity = 12.2;
      keyLamp.position.set(1.45, 3.95, 2.65);
      keyLamp.target.position.set(0, 0.45, 0.35);
      keyLamp.target.updateMatrixWorld();
      mouthLight.color.setHex(0xffcf7f);
      mouthLight.intensity = 0.32;
      ledMat.color.setHex(0xf4b956);
      ledMat.emissive.setHex(0xf4b956);
      applyStageVisualState(1, 1, 0, -1.12, 0);
      applyFooterAlpha(1);
      updatePaperMesh(0.09, 0, 0, 0);
      paused = false;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      renderAt(performance.now());
    },
    pause() {
      paused = true;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    },
    resume() {
      if (mode === 'done') return;
      paused = false;
      if (mode === 'printing' || needsIdleAnimation()) {
        startLoop();
      } else {
        renderAt(performance.now());
      }
    },
    refreshMastheadMetrics,
    samplePrintProgress,
    getDebugState() {
      return {
        rafActive: Boolean(rafId),
        minPaperZ: paperStats.minZ,
        maxPaperZ: paperStats.maxZ,
        stage: lastStage,
        stageT: +currentStageT.toFixed(4),
        extrudeAmt: +currentExtrudeAmt.toFixed(4),
        clearAlpha: +currentClearAlpha.toFixed(4),
        unlitOpacity: +currentUnlitOpacity.toFixed(4),
        tableOpacity: +currentTableOpacity.toFixed(4),
        lockPose: { ...latestLockPose },
        smoothPX: +smoothPX.toFixed(5),
        smoothPY: +smoothPY.toFixed(5),
        smoothTwitch: +smoothTwitch.toFixed(5),
        mode,
        paused,
        cameraPos: camera.position.toArray().map((n) => +n.toFixed(4)),
        targetPos: [+camera.rotation.x.toFixed(4), +camera.rotation.y.toFixed(4)],
        paperStats: { ...paperStats },
        projectedPaperRect: { ...projectedPaperRect },
        targetBroadsheetRect: { width: latestLockPose.B_w, topY: latestLockPose.P_top },
        zKioskFront: Z_KIOSK_FRONT,
        aerialEndSec: STAGE_AERIAL_END,
        stageTimes: {
          ignitionEnd: STAGE_IGNITION_END,
          extrudeEnd: STAGE_EXTRUDE_END,
          aerialEnd: STAGE_AERIAL_END,
        },
      };
    },
    dispose() {
      disposed = true;
      kuroImage.onload = null;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('click', onCanvasClick);
      overlayEl?.removeEventListener('click', onOverlayClick);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
      const disposedGeos = new Set();
      const disposedMats = new Set();
      const disposedTexs = new Set();
      scene.traverse((obj) => {
        if (obj.geometry && !disposedGeos.has(obj.geometry)) {
          disposedGeos.add(obj.geometry);
          obj.geometry.dispose();
        }
        const mats = [];
        if (obj.material) {
          if (Array.isArray(obj.material)) mats.push(...obj.material);
          else mats.push(obj.material);
        }
        if (obj.customDepthMaterial) mats.push(obj.customDepthMaterial);
        mats.forEach((m) => {
          if (disposedMats.has(m)) return;
          disposedMats.add(m);
          ['map', 'bumpMap', 'roughnessMap', 'alphaMap', 'normalMap'].forEach((k) => {
            if (m[k] && !disposedTexs.has(m[k])) {
              disposedTexs.add(m[k]);
              m[k].dispose();
            }
          });
          m.dispose();
        });
      });
      renderer.dispose();
    },
  };
}
