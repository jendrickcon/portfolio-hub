// Cozy Late-Night Manila Indie Dev Room + Rectangular Walnut Desk (24 x 11.4)
// + 3D Retro CRT PC Monitor, Mechanical Keyboard, Studio Chair, Framed Posters,
// Perforated Pegboard, Floating Walnut Shelf, Articulated Brass Lamp & Left Playground Mat.
// Pure zero-build ES module — ZERO dynamic shadow maps (baked decals + 1 non-shadow PointLight).

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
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
// Procedural Canvas Textures (Generated ONCE at Init for 60+ FPS)
// =============================================================================

function createWalnutWoodTextures(THREE, maxAniso) {
  const size = 1024;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#2A1E17';
  ctx.fillRect(0, 0, size, size);

  const rand = makeSeededRand(42071);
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

    ctx.fillStyle = 'rgba(12, 7, 4, 0.68)';
    ctx.fillRect(0, py, size, 2);
    ctx.fillStyle = 'rgba(110, 80, 58, 0.14)';
    ctx.fillRect(0, py + 2, size, 1);
  }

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
  colorTex.repeat.set(5.6, 2.7);
  colorTex.anisotropy = Math.min(8, maxAniso);

  const rc = document.createElement('canvas');
  rc.width = 256;
  rc.height = 256;
  const rctx = rc.getContext('2d');
  rctx.fillStyle = 'rgb(196, 196, 196)';
  rctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 640; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const v = Math.floor(184 + (rand() - 0.5) * 18);
    rctx.fillStyle = `rgb(${v},${v},${v})`;
    rctx.fillRect(x, y, 8 + rand() * 16, 1.5);
  }
  const roughTex = new THREE.CanvasTexture(rc);
  roughTex.wrapS = THREE.RepeatWrapping;
  roughTex.wrapT = THREE.RepeatWrapping;
  roughTex.repeat.set(5.6, 2.7);

  return { colorTex, roughTex };
}

function createHardwoodFloorTexture(THREE, maxAniso) {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#130D0A';
  ctx.fillRect(0, 0, size, size);

  const rand = makeSeededRand(91423);
  const rows = 6;
  const rowH = size / rows;
  const tones = ['#160F0B', '#1A120E', '#130C09', '#1D1510', '#150E0B', '#18110D'];

  for (let r = 0; r < rows; r++) {
    const py = r * rowH;
    ctx.fillStyle = tones[r % tones.length];
    ctx.fillRect(0, py, size, rowH);
    for (let s = 0; s < 16; s++) {
      ctx.strokeStyle = s % 2 === 0 ? 'rgba(6, 4, 2, 0.24)' : 'rgba(54, 38, 28, 0.08)';
      ctx.lineWidth = 1 + rand() * 1.4;
      const sy = py + (s / 16) * rowH;
      ctx.beginPath();
      ctx.moveTo(0, sy);
      ctx.lineTo(size, sy + (rand() - 0.5) * 3);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(5, 3, 2, 0.72)';
    ctx.fillRect(0, py, size, 2);
    const jointX = Math.floor(((r * 173 + 90) % (size - 80)) + 40);
    ctx.fillRect(jointX, py, 2, rowH);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 7);
  tex.anisotropy = Math.min(4, maxAniso);
  return tex;
}

function createPlasterWallTexture(THREE) {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  // Deep muted charcoal-slate plaster (#161920 - #1E222C)
  const g = ctx.createLinearGradient(0, 0, 0, size);
  g.addColorStop(0, '#1B1F28');
  g.addColorStop(0.55, '#191D25');
  g.addColorStop(1, '#14171E');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  const rand = makeSeededRand(55109);
  for (let i = 0; i < 95; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 18 + rand() * 54;
    const pg = ctx.createRadialGradient(x, y, 1, x, y, r);
    const light = i % 2 === 0;
    pg.addColorStop(0, light ? 'rgba(42, 48, 62, 0.10)' : 'rgba(12, 14, 19, 0.12)');
    pg.addColorStop(1, 'rgba(24, 28, 36, 0.0)');
    ctx.fillStyle = pg;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < 3200; i++) {
    const x = rand() * size;
    const y = rand() * size;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 255, 255, 0.018)' : 'rgba(6, 8, 12, 0.035)';
    ctx.fillRect(x, y, 1.5, 1.5);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 2);
  return tex;
}

function createPegboardTexture(THREE) {
  const w = 512;
  const h = 448;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#222731');
  g.addColorStop(1, '#181C24');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Clean chamfer border
  ctx.strokeStyle = '#313847';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, w - 6, h - 6);

  // Perforated metal grid holes
  const step = 22;
  for (let y = 26; y <= h - 22; y += step) {
    for (let x = 26; x <= w - 22; x += step) {
      ctx.fillStyle = '#0C0F14';
      ctx.beginPath();
      ctx.arc(x, y, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.beginPath();
      ctx.arc(x, y + 1.2, 4.2, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPosterArtTexture(THREE, variant, maxAniso) {
  const w = 512;
  const h = 680;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  // Cream archival museum mat
  ctx.fillStyle = '#EFE7D6';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(28, 24, 20, 0.14)';
  ctx.lineWidth = 2;
  ctx.strokeRect(42, 46, w - 84, h - 108);

  const px = 44;
  const py = 48;
  const pw = w - 88;
  const ph = h - 112;

  ctx.save();
  ctx.beginPath();
  ctx.rect(px, py, pw, ph);
  ctx.clip();

  if (variant === 'manila') {
    // Manila architectural colonnade & blueprint drafting lines
    ctx.fillStyle = '#1B2534';
    ctx.fillRect(px, py, pw, ph);

    // Subtle blueprint grid
    ctx.strokeStyle = 'rgba(138, 178, 224, 0.12)';
    ctx.lineWidth = 1;
    for (let x = px; x < px + pw; x += 26) {
      ctx.beginPath();
      ctx.moveTo(x, py);
      ctx.lineTo(x, py + ph);
      ctx.stroke();
    }
    for (let y = py; y < py + ph; y += 26) {
      ctx.beginPath();
      ctx.moveTo(px, y);
      ctx.lineTo(px + pw, y);
      ctx.stroke();
    }

    // Warm golden setting sun disc
    ctx.fillStyle = '#E5A852';
    ctx.beginPath();
    ctx.arc(px + pw * 0.68, py + ph * 0.28, 56, 0, Math.PI * 2);
    ctx.fill();

    // Manila Intramuros / Post Office architectural arches in cream linework
    ctx.strokeStyle = '#F3EAD7';
    ctx.lineWidth = 3;
    ctx.strokeRect(px + 38, py + ph * 0.42, pw - 76, ph * 0.42);
    const cols = 4;
    const colW = (pw - 96) / cols;
    for (let i = 0; i < cols; i++) {
      const ax = px + 48 + i * colW + colW * 0.5;
      const ay = py + ph * 0.60;
      ctx.beginPath();
      ctx.arc(ax, ay, colW * 0.34, Math.PI, 0);
      ctx.lineTo(ax + colW * 0.34, py + ph * 0.84);
      ctx.moveTo(ax - colW * 0.34, ay);
      ctx.lineTo(ax - colW * 0.34, py + ph * 0.84);
      ctx.stroke();
    }

    ctx.fillStyle = '#F3EAD7';
    ctx.font = '600 18px "IBM Plex Mono", Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('MANILA · 14.5995° N', px + pw / 2, py + ph - 32);
  } else if (variant === 'geo') {
    // Warm mid-century geometric studio print
    ctx.fillStyle = '#F6EFE0';
    ctx.fillRect(px, py, pw, ph);

    ctx.fillStyle = '#204578';
    ctx.beginPath();
    ctx.arc(px + pw * 0.52, py + ph * 0.38, 128, Math.PI, 0);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#B83D2A';
    ctx.beginPath();
    ctx.arc(px + pw * 0.46, py + ph * 0.54, 102, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#E09F42';
    ctx.fillRect(px + 48, py + ph * 0.66, pw - 96, 86);

    ctx.strokeStyle = '#181A1F';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(px + 44, py + ph * 0.38);
    ctx.lineTo(px + pw - 44, py + ph * 0.38);
    ctx.stroke();

    ctx.fillStyle = '#181A1F';
    ctx.font = '600 16px "IBM Plex Mono", Consolas, monospace';
    ctx.textAlign = 'left';
    ctx.fillText('FORM & SYSTEM · 02', px + 48, py + ph - 28);
  } else if (variant === 'type') {
    // Minimal editorial typography poster
    ctx.fillStyle = '#1A1E26';
    ctx.fillRect(px, py, pw, ph);

    ctx.strokeStyle = 'rgba(243, 234, 215, 0.25)';
    ctx.lineWidth = 2;
    ctx.strokeRect(px + 24, py + 24, pw - 48, ph - 48);

    ctx.fillStyle = '#F3EAD7';
    ctx.textAlign = 'left';
    ctx.font = '700 58px "Newsreader", Georgia, serif';
    ctx.fillText('BUILD', px + 44, py + 126);
    ctx.fillText('TEST', px + 44, py + 196);
    ctx.fillStyle = '#E8B86B';
    ctx.fillText('SHIP.', px + 44, py + 266);

    ctx.fillStyle = 'rgba(243, 234, 215, 0.28)';
    ctx.fillRect(px + 44, py + 306, pw - 88, 2);

    ctx.fillStyle = '#B8C2D1';
    ctx.font = '600 18px "IBM Plex Mono", Consolas, monospace';
    ctx.fillText('ENUHRI STUDIO', px + 44, py + 346);
    ctx.fillText('ISSUE 04 // MANILA', px + 44, py + 378);

    ctx.fillStyle = '#68E0B4';
    ctx.fillRect(px + 44, py + ph - 66, 92, 10);
  } else if (variant === 'schematic') {
    ctx.fillStyle = '#16212E';
    ctx.fillRect(px, py, pw, ph);
    ctx.strokeStyle = 'rgba(130, 185, 235, 0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(px + 34, py + 44, pw - 68, ph - 88);
    ctx.beginPath();
    ctx.arc(px + pw / 2, py + ph * 0.44, 96, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(px + 54, py + ph * 0.44);
    ctx.lineTo(px + pw - 54, py + ph * 0.44);
    ctx.moveTo(px + pw / 2, py + 84);
    ctx.lineTo(px + pw / 2, py + ph - 124);
    ctx.stroke();
    ctx.fillStyle = '#D9E8F6';
    ctx.font = '600 17px "IBM Plex Mono", Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('MK-IV SCHEMATIC', px + pw / 2, py + ph - 62);
  } else {
    // Minimal botanical grid
    ctx.fillStyle = '#EAE2D2';
    ctx.fillRect(px, py, pw, ph);
    ctx.strokeStyle = 'rgba(38, 72, 56, 0.24)';
    ctx.lineWidth = 1.5;
    for (let x = px + 40; x < px + pw - 20; x += 36) {
      ctx.beginPath();
      ctx.moveTo(x, py + 24);
      ctx.lineTo(x, py + ph - 24);
      ctx.stroke();
    }
    ctx.fillStyle = '#245842';
    ctx.beginPath();
    ctx.ellipse(px + pw * 0.48, py + ph * 0.46, 52, 118, -0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#316E54';
    ctx.beginPath();
    ctx.ellipse(px + pw * 0.58, py + ph * 0.56, 38, 86, 0.32, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Mat title caption below print
  ctx.fillStyle = '#3C362E';
  ctx.font = '600 14px "IBM Plex Mono", Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.fillText('STUDIO ARCHIVE · MANILA', w / 2, h - 32);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(4, maxAniso);
  return tex;
}

function createCrtStandbyBundle(THREE, maxAniso) {
  const w = 768;
  const h = 576;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAniso);

  function paint(hovered = false) {
    // Deep dark CRT glass base with gentle emerald phosphor glow
    const bg = ctx.createRadialGradient(w * 0.5, h * 0.46, 40, w * 0.5, h * 0.5, w * 0.65);
    bg.addColorStop(0, hovered ? '#142A24' : '#0E201B');
    bg.addColorStop(0.65, hovered ? '#0D1B17' : '#091411');
    bg.addColorStop(1, '#050809');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle phosphor scanlines
    ctx.fillStyle = 'rgba(104, 224, 180, 0.045)';
    for (let y = 0; y < h; y += 4) {
      ctx.fillRect(0, y, w, 1.4);
    }

    // Bezel vignette
    const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.30, w * 0.5, h * 0.5, w * 0.64);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(0,0,0,0.68)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);

    // Terminal border & header
    ctx.strokeStyle = hovered ? 'rgba(116, 240, 194, 0.68)' : 'rgba(104, 224, 180, 0.36)';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(36, 36, w - 72, h - 72);

    ctx.fillStyle = hovered ? '#88F4CB' : '#68E0B4';
    ctx.font = '600 24px "IBM Plex Mono", Consolas, monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('ENUHRI CRT · EXPLORE', 64, 84);

    ctx.fillStyle = '#F2C063';
    ctx.textAlign = 'right';
    ctx.fillText('STANDBY', w - 64, 84);

    ctx.fillStyle = 'rgba(104, 224, 180, 0.28)';
    ctx.fillRect(64, 114, w - 128, 2);

    // Center minimal terminal frame
    ctx.strokeStyle = 'rgba(104, 224, 180, 0.30)';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(64, 152, w - 128, 246);

    ctx.textAlign = 'center';
    ctx.fillStyle = hovered ? '#A6F7D8' : '#7CE8C0';
    ctx.font = '700 34px "IBM Plex Mono", Consolas, monospace';
    ctx.fillText('ENUHRI CRT WORKSTATION', w / 2, 232);

    ctx.fillStyle = 'rgba(247, 227, 181, 0.82)';
    ctx.font = '400 20px "IBM Plex Mono", Consolas, monospace';
    ctx.fillText('3D / PIXEL 2D SHELL · /explore/', w / 2, 286);

    ctx.fillStyle = hovered ? '#F2C063' : 'rgba(104, 224, 180, 0.72)';
    ctx.font = '600 20px "IBM Plex Mono", Consolas, monospace';
    ctx.fillText(hovered ? '> CLICK TO OPEN /explore/ ↗' : '> CLICK MONITOR TO EXPLORE ↗', w / 2, 344);

    // Bottom status line
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(104, 224, 180, 0.65)';
    ctx.font = '600 17px "IBM Plex Mono", Consolas, monospace';
    ctx.fillText('CATALOG: 06 SLOTS  |  SANDBOX.SYS', 64, h - 72);

    tex.needsUpdate = true;
  }

  paint(false);
  return { tex, paint };
}

function createPlaygroundMatTexture(THREE, maxAniso) {
  const w = 1024;
  const h = 1536;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  // Matte charcoal-slate cutting/drafting mat
  ctx.fillStyle = '#1D222B';
  ctx.fillRect(0, 0, w, h);

  // Subtle surface tooth
  const rand = makeSeededRand(66231);
  for (let i = 0; i < 2400; i++) {
    const x = rand() * w;
    const y = rand() * h;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.022)' : 'rgba(0,0,0,0.05)';
    ctx.fillRect(x, y, 2, 1.5);
  }

  // Fine architectural drafting grid
  const step = 64;
  for (let x = step; x < w; x += step) {
    ctx.strokeStyle = x % 256 === 0 ? 'rgba(196, 208, 228, 0.14)' : 'rgba(196, 208, 228, 0.055)';
    ctx.lineWidth = x % 256 === 0 ? 1.5 : 1;
    ctx.beginPath();
    ctx.moveTo(x, 36);
    ctx.lineTo(x, h - 36);
    ctx.stroke();
  }
  for (let y = step; y < h; y += step) {
    ctx.strokeStyle = y % 256 === 0 ? 'rgba(196, 208, 228, 0.14)' : 'rgba(196, 208, 228, 0.055)';
    ctx.lineWidth = y % 256 === 0 ? 1.5 : 1;
    ctx.beginPath();
    ctx.moveTo(36, y);
    ctx.lineTo(w - 36, y);
    ctx.stroke();
  }

  // Outer drafting border & registration marks
  ctx.strokeStyle = 'rgba(220, 228, 240, 0.24)';
  ctx.lineWidth = 3;
  ctx.strokeRect(36, 36, w - 72, h - 72);

  // Subtle etched corner legend ("PLAYGROUND · PASS 4")
  ctx.fillStyle = 'rgba(232, 222, 198, 0.62)';
  ctx.font = '600 26px "IBM Plex Mono", Consolas, monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'bottom';
  ctx.fillText('PLAYGROUND · PASS 4', 58, h - 54);

  ctx.fillStyle = 'rgba(182, 194, 214, 0.42)';
  ctx.font = '600 18px "IBM Plex Mono", Consolas, monospace';
  ctx.textAlign = 'right';
  ctx.fillText('5.0 × 7.6 · RESERVED', w - 58, h - 56);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

function createBrassRulerTexture(THREE) {
  const w = 128;
  const h = 768;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, w, 0);
  g.addColorStop(0, '#9E7B3A');
  g.addColorStop(0.5, '#D2AF64');
  g.addColorStop(1, '#8E6D30');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#2A1D0B';
  ctx.font = '600 18px "IBM Plex Mono", Consolas, monospace';
  for (let i = 0; i <= 20; i++) {
    const y = 32 + i * 35;
    const major = i % 5 === 0;
    ctx.fillRect(w - (major ? 44 : 24), y - 1, major ? 44 : 24, major ? 3 : 1.5);
    if (major && i > 0) ctx.fillText(String(i), 14, y + 6);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createGlowDecalTexture(THREE, rgbStr, innerAlpha = 0.24) {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 6, size / 2, size / 2, size * 0.48);
  g.addColorStop(0, `rgba(${rgbStr}, ${innerAlpha})`);
  g.addColorStop(0.45, `rgba(${rgbStr}, ${innerAlpha * 0.46})`);
  g.addColorStop(1, `rgba(${rgbStr}, 0.0)`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// =============================================================================
// Main Factory — createRoom3D(THREE, opts)
// =============================================================================

export function createRoom3D(THREE, opts = {}) {
  const DESK_W = 24.0;
  const DESK_D = 11.4;
  const DESK_THICKNESS = 0.36;
  const TABLE_Y = 0.012;
  const FLOOR_Y = -3.2;

  const maxAniso = opts.renderer?.capabilities?.getMaxAnisotropy?.() || 4;
  const ownedTextures = [];

  const walnut = createWalnutWoodTextures(THREE, maxAniso);
  const floorTex = createHardwoodFloorTexture(THREE, maxAniso);
  const plasterTex = createPlasterWallTexture(THREE);
  const pegboardTex = createPegboardTexture(THREE);
  const crtBundle = createCrtStandbyBundle(THREE, maxAniso);
  const playgroundTex = createPlaygroundMatTexture(THREE, maxAniso);
  const brassRulerTex = createBrassRulerTexture(THREE);
  const lampPoolTex = createGlowDecalTexture(THREE, '255, 184, 107', 0.24);
  const crtSpillTex = createGlowDecalTexture(THREE, '72, 232, 168', 0.16);
  const floorShadowTex = opts.rectShadowTex || createGlowDecalTexture(THREE, '6, 4, 2', 0.65);

  ownedTextures.push(
    walnut.colorTex,
    walnut.roughTex,
    floorTex,
    plasterTex,
    pegboardTex,
    crtBundle.tex,
    playgroundTex,
    brassRulerTex,
    lampPoolTex,
    crtSpillTex
  );
  if (!opts.rectShadowTex) ownedTextures.push(floorShadowTex);

  const root = new THREE.Group();
  root.name = 'manila-studio-room';

  // ---------------------------------------------------------------------------
  // 1. Dark Hardwood Studio Floor (Y = -3.2) & Walls (Z = -6.4, X = +13.0)
  // ---------------------------------------------------------------------------
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex,
    roughness: 0.78,
    metalness: 0.04,
  });
  const floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(60, 50), floorMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.set(0, FLOOR_Y, 2);
  floorMesh.name = 'studio-floor';
  root.add(floorMesh);

  // Soft baked floor shadow beneath the 24 x 11.4 desk
  const deskFloorShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(25.8, 13.2),
    new THREE.MeshBasicMaterial({ map: floorShadowTex, transparent: true, opacity: 0.74, depthWrite: false })
  );
  deskFloorShadow.rotation.x = -Math.PI / 2;
  deskFloorShadow.position.set(0, FLOOR_Y + 0.004, 0.2);
  root.add(deskFloorShadow);

  const wallMat = new THREE.MeshStandardMaterial({
    map: plasterTex,
    roughness: 0.94,
    metalness: 0.02,
  });
  const baseboardMat = new THREE.MeshStandardMaterial({
    color: 0x101217,
    roughness: 0.65,
    metalness: 0.08,
  });

  // Back wall at Z = -6.4
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(48, 14.5), wallMat);
  backWall.position.set(0, FLOOR_Y + 7.25, -6.4);
  backWall.name = 'studio-back-wall';
  root.add(backWall);

  const backBaseboard = new THREE.Mesh(new THREE.BoxGeometry(48, 0.28, 0.08), baseboardMat);
  backBaseboard.position.set(0, FLOOR_Y + 0.14, -6.36);
  root.add(backBaseboard);

  // Right side wall at X = +13.0 (facing -X directly behind CRT in Act 1!)
  const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(26, 14.5), wallMat);
  rightWall.rotation.y = -Math.PI / 2;
  rightWall.position.set(13.0, FLOOR_Y + 7.25, 4.0);
  rightWall.name = 'studio-right-wall';
  root.add(rightWall);

  const rightBaseboard = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.28, 26), baseboardMat);
  rightBaseboard.position.set(12.96, FLOOR_Y + 0.14, 4.0);
  root.add(rightBaseboard);

  // Subtle Left side wall at X = -16.5 (encloses room cleanly without clipping Act 1 camera)
  const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(26, 14.5), wallMat);
  leftWall.rotation.y = Math.PI / 2;
  leftWall.position.set(-16.5, FLOOR_Y + 7.25, 4.0);
  leftWall.name = 'studio-left-wall';
  root.add(leftWall);

  // ---------------------------------------------------------------------------
  // 2. Finite Rectangular Walnut Desk (24.0 x 11.4 x 0.36, surface at Y = 0.0)
  // ---------------------------------------------------------------------------
  const deskGroup = new THREE.Group();
  deskGroup.name = 'rectangular-walnut-desk';
  root.add(deskGroup);

  const walnutTopMat = new THREE.MeshStandardMaterial({
    map: walnut.colorTex,
    roughnessMap: walnut.roughTex,
    roughness: 0.78,
    metalness: 0.02,
  });
  const walnutTrimMat = new THREE.MeshStandardMaterial({
    color: 0x221711,
    roughness: 0.56,
    metalness: 0.06,
  });
  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: 0x191d24,
    roughness: 0.44,
    metalness: 0.68,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd4ad62,
    roughness: 0.30,
    metalness: 0.82,
  });

  // Main tabletop slab (top face strictly at Y = 0.0, bottom at Y = -0.36)
  const slabMesh = new THREE.Mesh(new THREE.BoxGeometry(DESK_W, DESK_THICKNESS, DESK_D), walnutTopMat);
  slabMesh.position.set(0, -DESK_THICKNESS / 2, 0);
  slabMesh.name = 'walnut-desk-top';
  deskGroup.add(slabMesh);

  // Beveled walnut rim strips around all 4 edges (flush with top Y = 0.002)
  const rimH = 0.14;
  const rimT = 0.12;
  const rimNorth = new THREE.Mesh(new THREE.BoxGeometry(DESK_W + rimT * 2, rimH, rimT), walnutTrimMat);
  rimNorth.position.set(0, -rimH / 2 + 0.002, -DESK_D / 2 - rimT / 2);
  const rimSouth = new THREE.Mesh(new THREE.BoxGeometry(DESK_W + rimT * 2, rimH, rimT), walnutTrimMat);
  rimSouth.position.set(0, -rimH / 2 + 0.002, DESK_D / 2 + rimT / 2);
  const rimWest = new THREE.Mesh(new THREE.BoxGeometry(rimT, rimH, DESK_D), walnutTrimMat);
  rimWest.position.set(-DESK_W / 2 - rimT / 2, -rimH / 2 + 0.002, 0);
  const rimEast = new THREE.Mesh(new THREE.BoxGeometry(rimT, rimH, DESK_D), walnutTrimMat);
  rimEast.position.set(DESK_W / 2 + rimT / 2, -rimH / 2 + 0.002, 0);
  deskGroup.add(rimNorth, rimSouth, rimWest, rimEast);

  // Recessed under-desk dark-steel apron frame
  const apronMesh = new THREE.Mesh(new THREE.BoxGeometry(DESK_W - 1.2, 0.10, DESK_D - 1.2), darkSteelMat);
  apronMesh.position.set(0, -DESK_THICKNESS - 0.05, 0);
  deskGroup.add(apronMesh);

  // 4 Tapered dark-steel / walnut legs descending cleanly from Y = -0.36 to FLOOR_Y = -3.2
  const legH = Math.abs(FLOOR_Y) - DESK_THICKNESS; // 2.84
  const legShaftGeo = new THREE.CylinderGeometry(0.22, 0.12, legH - 0.16, 16);
  const legCollarGeo = new THREE.CylinderGeometry(0.26, 0.24, 0.14, 16);
  const legFootGeo = new THREE.CylinderGeometry(0.125, 0.135, 0.16, 16);
  [
    [-11.05, -4.90],
    [11.05, -4.90],
    [-11.05, 4.90],
    [11.05, 4.90],
  ].forEach(([lx, lz]) => {
    const legGroup = new THREE.Group();
    legGroup.position.set(lx, 0, lz);
    const collar = new THREE.Mesh(legCollarGeo, darkSteelMat);
    collar.position.y = -DESK_THICKNESS - 0.07;
    const shaft = new THREE.Mesh(legShaftGeo, walnutTrimMat);
    shaft.position.y = FLOOR_Y + 0.16 + (legH - 0.16) / 2;
    const ferrule = new THREE.Mesh(legFootGeo, brassMat);
    ferrule.position.y = FLOOR_Y + 0.08;
    legGroup.add(collar, shaft, ferrule);
    deskGroup.add(legGroup);
  });

  // ---------------------------------------------------------------------------
  // 3. Right-Wall Framed Art Posters (X = +12.88, facing -X) + Pegboard
  // ---------------------------------------------------------------------------
  const wallDecorGroup = new THREE.Group();
  wallDecorGroup.name = 'manila-wall-decor';
  root.add(wallDecorGroup);

  const wallFrameCenters = [];

  function buildFramedPoster({ id, pos, rotY = -Math.PI / 2, w, h, variant }) {
    const fg = new THREE.Group();
    fg.name = id;
    fg.position.set(pos[0], pos[1], pos[2]);
    fg.rotation.y = rotY;

    // Soft wall shadow behind frame
    const sh = new THREE.Mesh(
      new THREE.PlaneGeometry(w + 0.22, h + 0.22),
      new THREE.MeshBasicMaterial({ map: floorShadowTex, transparent: true, opacity: 0.45, depthWrite: false })
    );
    sh.position.set(0.02, -0.02, -0.03);
    fg.add(sh);

    // Walnut wood frame molding
    const frameDepth = 0.065;
    const frameRim = 0.055;
    const frameBox = new THREE.Mesh(new THREE.BoxGeometry(w, h, frameDepth), walnutTrimMat);
    frameBox.position.z = 0;
    fg.add(frameBox);

    const artTex = createPosterArtTexture(THREE, variant, maxAniso);
    ownedTextures.push(artTex);
    const artMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(w - frameRim * 2, h - frameRim * 2),
      new THREE.MeshStandardMaterial({ map: artTex, roughness: 0.72, metalness: 0.0 })
    );
    artMesh.position.z = frameDepth * 0.5 + 0.002;
    fg.add(artMesh);

    wallDecorGroup.add(fg);
    wallFrameCenters.push({
      id,
      centerWorld: new THREE.Vector3(pos[0], pos[1], pos[2]),
    });
    return fg;
  }

  // 3 Right-wall framed posters (clearly visible beside & above CRT & Printer in Act 1!)
  buildFramedPoster({
    id: 'wall-frame-manila',
    pos: [12.88, 2.94, -3.95],
    rotY: -Math.PI / 2,
    w: 1.04,
    h: 1.32,
    variant: 'manila',
  });
  buildFramedPoster({
    id: 'wall-frame-geo',
    pos: [12.88, 2.48, -1.78],
    rotY: -Math.PI / 2,
    w: 0.98,
    h: 1.30,
    variant: 'geo',
  });
  buildFramedPoster({
    id: 'wall-frame-type',
    pos: [12.88, 2.42, -0.68],
    rotY: -Math.PI / 2,
    w: 0.94,
    h: 1.24,
    variant: 'type',
  });

  // 2 Subtle framed prints on back wall (Z = -6.28, facing +Z)
  buildFramedPoster({
    id: 'back-frame-schematic',
    pos: [2.15, 2.42, -6.28],
    rotY: 0,
    w: 1.16,
    h: 1.46,
    variant: 'schematic',
  });
  buildFramedPoster({
    id: 'back-frame-botanical',
    pos: [5.25, 2.48, -6.28],
    rotY: 0,
    w: 1.08,
    h: 1.38,
    variant: 'botanical',
  });

  // Soft warm ambient bounce near the right-wall gallery corner (dialed down ~70% for moody late-night CRT side!)
  const wallBounceLight = new THREE.PointLight(0xffe0b8, 3.2, 13.0, 1.75);
  wallBounceLight.position.set(9.4, 3.25, -1.55);
  wallDecorGroup.add(wallBounceLight);

  // Dark Perforated Metal Pegboard beside the 3 right-wall frames (X = +12.88, Z = +0.52, Y = 2.24)
  const pegGroup = new THREE.Group();
  pegGroup.name = 'studio-pegboard';
  pegGroup.position.set(12.88, 2.24, 0.52);
  pegGroup.rotation.y = -Math.PI / 2;
  wallDecorGroup.add(pegGroup);

  const pegPanel = new THREE.Mesh(
    new THREE.BoxGeometry(1.56, 1.36, 0.045),
    new THREE.MeshStandardMaterial({ map: pegboardTex, roughness: 0.54, metalness: 0.46 })
  );
  pegGroup.add(pegPanel);

  // Miniature 3D accessories on pegboard
  // 1. Studio headphones on steel peg
  const hpPeg = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.14, 10), darkSteelMat);
  hpPeg.rotation.x = Math.PI / 2;
  hpPeg.position.set(-0.34, 0.36, 0.08);
  pegGroup.add(hpPeg);

  const hpBand = new THREE.Mesh(
    new THREE.TorusGeometry(0.18, 0.022, 10, 22, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0x20252d, roughness: 0.62, metalness: 0.18 })
  );
  hpBand.position.set(-0.34, 0.22, 0.11);
  pegGroup.add(hpBand);

  const earGeo = new THREE.CylinderGeometry(0.085, 0.085, 0.06, 14);
  earGeo.rotateZ(Math.PI / 2);
  [-0.50, -0.18].forEach((ex) => {
    const cup = new THREE.Mesh(earGeo, darkSteelMat);
    cup.position.set(ex, 0.14, 0.11);
    pegGroup.add(cup);
  });

  // 2. Coiled USB-C cable loop
  const cableCoil = new THREE.Mesh(
    new THREE.TorusGeometry(0.14, 0.018, 8, 22),
    new THREE.MeshStandardMaterial({ color: 0x2c3440, roughness: 0.68, metalness: 0.1 })
  );
  cableCoil.position.set(0.28, 0.24, 0.07);
  pegGroup.add(cableCoil);

  // 3. Brass drafting triangle
  const rulerHang = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.56, 0.015), brassMat);
  rulerHang.position.set(0.42, -0.22, 0.05);
  rulerHang.rotation.z = 0.06;
  pegGroup.add(rulerHang);

  // 4. Warm sticky-note accents pinned on pegboard
  const sticky1 = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.22, 0.008),
    new THREE.MeshStandardMaterial({ color: 0xe6c888, roughness: 0.9 })
  );
  sticky1.position.set(-0.22, -0.28, 0.032);
  sticky1.rotation.z = -0.07;
  const sticky2 = new THREE.Mesh(
    new THREE.BoxGeometry(0.20, 0.20, 0.008),
    new THREE.MeshStandardMaterial({ color: 0xd88c72, roughness: 0.9 })
  );
  sticky2.position.set(0.06, -0.24, 0.034);
  sticky2.rotation.z = 0.09;
  pegGroup.add(sticky1, sticky2);

  // ---------------------------------------------------------------------------
  // 4. Floating Dark Walnut Wall Shelf (Back Wall: X = +8.45, Y = 2.30, Z = -6.08)
  // ---------------------------------------------------------------------------
  const shelfGroup = new THREE.Group();
  shelfGroup.name = 'floating-walnut-shelf';
  shelfGroup.position.set(8.45, 2.30, -6.08);
  wallDecorGroup.add(shelfGroup);

  const shelfPlank = new THREE.Mesh(new THREE.BoxGeometry(3.20, 0.085, 0.58), walnutTrimMat);
  shelfGroup.add(shelfPlank);

  [-1.12, 1.12].forEach((bx) => {
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.44), darkSteelMat);
    bracket.position.set(bx, -0.16, -0.05);
    shelfGroup.add(bracket);
  });

  // Miniature shelf books
  const bookColors = [0x213554, 0x8d332a, 0x2a5c44, 0xd8cbb0];
  bookColors.forEach((col, idx) => {
    const bh = 0.42 - (idx % 2) * 0.05;
    const bk = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, bh, 0.34),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.82 })
    );
    bk.position.set(-1.18 + idx * 0.125, 0.042 + bh / 2, 0.02);
    shelfGroup.add(bk);
  });

  // Ceramic mug on shelf
  const mugMat = new THREE.MeshStandardMaterial({ color: 0xe6dfd0, roughness: 0.42 });
  const mugBody = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.105, 0.22, 16), mugMat);
  mugBody.position.set(-0.08, 0.042 + 0.11, 0.04);
  const mugHandle = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.018, 8, 16, Math.PI), mugMat);
  mugHandle.rotation.z = -Math.PI / 2;
  mugHandle.position.set(0.035, 0.042 + 0.11, 0.04);
  shelfGroup.add(mugBody, mugHandle);

  // Low-poly trailing studio plant on right end of shelf
  const potMat = new THREE.MeshStandardMaterial({ color: 0xa25a3c, roughness: 0.84 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x386e4c, roughness: 0.72, side: THREE.DoubleSide });
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.11, 0.24, 12), potMat);
  pot.position.set(0.95, 0.042 + 0.12, 0.06);
  shelfGroup.add(pot);

  const leafGeo = new THREE.ConeGeometry(0.085, 0.18, 5);
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const leaf = new THREE.Mesh(leafGeo, leafMat);
    leaf.position.set(0.95 + Math.cos(ang) * 0.11, 0.28 + (i % 3) * 0.04, 0.06 + Math.sin(ang) * 0.11);
    leaf.rotation.set(Math.sin(ang) * 0.7, ang, -Math.cos(ang) * 0.7);
    shelfGroup.add(leaf);
  }
  // Trailing vine leaves spilling slightly over shelf front edge
  for (let v = 0; v < 4; v++) {
    const trail = new THREE.Mesh(leafGeo, leafMat);
    trail.position.set(0.86 + (v % 2) * 0.16, 0.20 - v * 0.11, 0.26 + v * 0.04);
    trail.rotation.set(1.4, v * 0.5, 0.2);
    shelfGroup.add(trail);
  }

  // ---------------------------------------------------------------------------
  // 5. Articulated Brass / Matte-Black Studio Desk Lamp (X = +4.6, Z = -4.6)
  //    Aimed directly toward front of Print Kiosk & slightly toward camera!
  // ---------------------------------------------------------------------------
  const lampGroup = new THREE.Group();
  lampGroup.name = 'studio-desk-lamp';
  lampGroup.position.set(4.60, 0, -4.60);
  root.add(lampGroup);

  const lampShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.76, 0.76),
    new THREE.MeshBasicMaterial({ map: floorShadowTex, transparent: true, opacity: 0.72, depthWrite: false })
  );
  lampShadow.rotation.x = -Math.PI / 2;
  lampShadow.position.y = 0.002;
  lampGroup.add(lampShadow);

  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.31, 0.09, 20), darkSteelMat);
  lampBase.position.y = 0.045;
  const lampBaseRing = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.08, 16), brassMat);
  lampBaseRing.position.y = 0.12;
  lampGroup.add(lampBase, lampBaseRing);

  function buildArmSegment(fromPt, toPt, rTop, rBot) {
    const dir = new THREE.Vector3().subVectors(toPt, fromPt);
    const len = dir.length();
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, len, 10), darkSteelMat);
    mesh.position.copy(fromPt).addScaledVector(dir, 0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    return mesh;
  }

  const basePivotPt = new THREE.Vector3(0, 0.14, 0);
  const elbowPt = new THREE.Vector3(-0.48, 1.50, 0.52);
  const swivelPt = new THREE.Vector3(-1.58, 2.04, 1.32); // world (3.02, 2.04, -3.28)
  const lampTargetLocal = new THREE.Vector3(-1.98, 0.58, 2.40); // world (2.62, 0.58, -2.20) — front of Kiosk & lip

  const armLower = buildArmSegment(basePivotPt, elbowPt, 0.032, 0.036);
  const elbowJoint = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), brassMat);
  elbowJoint.position.copy(elbowPt);
  const armUpper = buildArmSegment(elbowPt, swivelPt, 0.028, 0.032);
  const headSwivel = new THREE.Mesh(new THREE.SphereGeometry(0.058, 12, 10), brassMat);
  headSwivel.position.copy(swivelPt);
  lampGroup.add(armLower, elbowJoint, armUpper, headSwivel);

  // Aim shade opening (+Z of inner container) directly toward Print Kiosk front & slightly toward camera
  const shadeGroup = new THREE.Group();
  shadeGroup.position.copy(swivelPt);
  shadeGroup.lookAt(
    lampGroup.position.x + lampTargetLocal.x,
    lampGroup.position.y + lampTargetLocal.y,
    lampGroup.position.z + lampTargetLocal.z
  );
  lampGroup.add(shadeGroup);

  const shadeInner = new THREE.Group();
  shadeInner.rotation.x = -Math.PI / 2; // Maps cone open mouth (-Y) onto shadeGroup +Z aim axis
  shadeGroup.add(shadeInner);

  const shadeMat = new THREE.MeshStandardMaterial({
    color: 0x1b1e24,
    roughness: 0.40,
    metalness: 0.58,
    side: THREE.DoubleSide,
  });
  const shadeCap = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.145, 0.16, 18), brassMat);
  shadeCap.position.y = 0.14;
  const shadeCone = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.40, 22, 1, true), shadeMat);
  shadeCone.position.y = -0.05;
  const bulbMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.095, 12, 10),
    new THREE.MeshBasicMaterial({ color: 0xffd79e, toneMapped: false })
  );
  bulbMesh.position.y = -0.14;
  shadeInner.add(shadeCap, shadeCone, bulbMesh);

  // Focused warm amber pool on Print Kiosk face, deckled paper lip & nearby walnut wood
  const lampTargetWorld = new THREE.Vector3(
    lampGroup.position.x + lampTargetLocal.x,
    lampGroup.position.y + lampTargetLocal.y,
    lampGroup.position.z + lampTargetLocal.z
  );
  const lampPointLight = new THREE.PointLight(0xffb86b, 17.5, 10.5, 1.7);
  lampPointLight.position.set(2.74, 1.56, -2.86);
  root.add(lampPointLight);

  const lampSpotLight = new THREE.SpotLight(0xffb462, 24.0, 9.5, 0.68, 0.85, 1.45);
  lampSpotLight.position.set(2.86, 1.94, -3.14);
  lampSpotLight.target.position.copy(lampTargetWorld);
  root.add(lampSpotLight);
  root.add(lampSpotLight.target);

  const lampGlowDecal = new THREE.Mesh(
    new THREE.PlaneGeometry(4.6, 4.2),
    new THREE.MeshBasicMaterial({ map: lampPoolTex, transparent: true, opacity: 0.96, depthWrite: false })
  );
  lampGlowDecal.rotation.x = -Math.PI / 2;
  lampGlowDecal.position.set(2.60, 0.003, -2.28);
  lampGlowDecal.renderOrder = 1;
  root.add(lampGlowDecal);

  // ---------------------------------------------------------------------------
  // 6. Right Zone (X: +5.8..+11.4): 1.5x Retro CRT PC + Keyboard + 1.55x Chair
  // ---------------------------------------------------------------------------
  const CRT_SCALE = 1.5;
  const CRT_POS = [8.45, 0, 0.55];
  const crtPcGroup = new THREE.Group();
  crtPcGroup.name = 'retro-crt-workstation';
  crtPcGroup.position.set(CRT_POS[0], CRT_POS[1], CRT_POS[2]); // Faces +Z toward Keyboard & Chair!
  crtPcGroup.scale.setScalar(CRT_SCALE);
  root.add(crtPcGroup);

  const crtWoodShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.55, 3.15),
    new THREE.MeshBasicMaterial({ map: floorShadowTex, transparent: true, opacity: 0.74, depthWrite: false })
  );
  crtWoodShadow.rotation.x = -Math.PI / 2;
  crtWoodShadow.position.set(0.04, 0.0014, 0.02);
  crtWoodShadow.renderOrder = 1;
  crtPcGroup.add(crtWoodShadow);

  // Muted late-night CRT cabinet tones so beige body doesn't steal focus from the warm Printer
  const puttyMat = new THREE.MeshStandardMaterial({ color: 0x8e8679, roughness: 0.90, metalness: 0.04 });
  const puttyDarkMat = new THREE.MeshStandardMaterial({ color: 0x746d62, roughness: 0.94, metalness: 0.04 });
  const crtBezelMat = new THREE.MeshStandardMaterial({ color: 0x1a1e25, roughness: 0.62, metalness: 0.12 });
  const crtScreenMat = new THREE.MeshBasicMaterial({ map: crtBundle.tex, color: 0xc8d8d0, toneMapped: false });

  // Swivel base plate & pedestal neck (Y = 0..0.34)
  const crtBasePlate = new THREE.Mesh(new THREE.BoxGeometry(2.10, 0.12, 1.80), puttyDarkMat);
  crtBasePlate.position.set(0, 0.06, 0.05);
  const crtNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.68, 0.24, 18), puttyDarkMat);
  crtNeck.position.set(0, 0.22, 0.05);
  crtPcGroup.add(crtBasePlate, crtNeck);

  // Main front CRT cabinet (width 2.86 X, height 2.18 Y, front face at Z = +1.18)
  const crtFrontBox = new THREE.Mesh(new THREE.BoxGeometry(2.86, 2.18, 1.48), puttyMat);
  crtFrontBox.position.set(0, 1.42, 0.44);
  crtFrontBox.name = 'crt-pc-cabinet';
  crtPcGroup.add(crtFrontBox);

  // Side cooling louver fins along +/-X cheeks (visible in Act 1 side profile!)
  const crtVentInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.03, 0.045, 0.96), crtBezelMat, 14);
  const dummy = new THREE.Object3D();
  let cIdx = 0;
  for (const side of [-1, 1]) {
    for (let r = 0; r < 7; r++) {
      dummy.position.set(side * 1.435, 0.96 + r * 0.16, 0.36);
      dummy.updateMatrix();
      crtVentInst.setMatrixAt(cIdx++, dummy.matrix);
    }
  }
  crtVentInst.instanceMatrix.needsUpdate = true;
  crtPcGroup.add(crtVentInst);

  // Unmistakable tapered Rear Cathode-Ray Tube Housing facing -Z (Z = -1.28..-0.28)
  const cathodeTaperGeo = new THREE.CylinderGeometry(1.38, 0.72, 0.72, 4, 1);
  cathodeTaperGeo.rotateY(Math.PI / 4);
  cathodeTaperGeo.rotateX(Math.PI / 2);
  cathodeTaperGeo.scale(1.36, 0.98, 1.0);
  const cathodeMid = new THREE.Mesh(cathodeTaperGeo, puttyDarkMat);
  cathodeMid.position.set(0, 1.38, -0.62);
  const cathodeNeck = new THREE.Mesh(new THREE.BoxGeometry(1.22, 1.00, 0.38), puttyDarkMat);
  cathodeNeck.position.set(0, 1.34, -1.08);
  const cathodeCap = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.76, 0.14), crtBezelMat);
  cathodeCap.position.set(0, 1.34, -1.28);
  crtPcGroup.add(cathodeMid, cathodeNeck, cathodeCap);

  // Front recessed bezel collar (Z = +1.18..+1.26)
  const bezelTop = new THREE.Mesh(new THREE.BoxGeometry(2.64, 0.22, 0.14), crtBezelMat);
  bezelTop.position.set(0, 2.34, 1.20);
  const bezelBot = new THREE.Mesh(new THREE.BoxGeometry(2.64, 0.36, 0.14), crtBezelMat);
  bezelBot.position.set(0, 0.56, 1.20);
  const bezelLeft = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.70, 0.14), crtBezelMat);
  bezelLeft.position.set(-1.20, 1.48, 1.20);
  const bezelRight = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.70, 0.14), crtBezelMat);
  bezelRight.position.set(1.20, 1.48, 1.20);
  crtPcGroup.add(bezelTop, bezelBot, bezelLeft, bezelRight);

  // Curved phosphor glass screen facing +Z (2.16 x 1.56)
  const crtGlassGeo = new THREE.PlaneGeometry(2.16, 1.56, 14, 10);
  const cgPos = crtGlassGeo.attributes.position;
  for (let i = 0; i < cgPos.count; i++) {
    const gx = cgPos.getX(i) / 1.08;
    const gy = cgPos.getY(i) / 0.78;
    cgPos.setZ(i, 0.042 * Math.max(0, 1 - gx * gx) * Math.max(0, 1 - gy * gy));
  }
  crtGlassGeo.computeVertexNormals();
  const crtScreenMesh = new THREE.Mesh(crtGlassGeo, crtScreenMat);
  crtScreenMesh.position.set(0, 1.48, 1.17);
  crtScreenMesh.name = 'crt-pc-screen';
  crtPcGroup.add(crtScreenMesh);

  // Tiny amber power LED + power rocker switch on front bezel
  const crtLedMat = new THREE.MeshBasicMaterial({ color: 0xf4b956, toneMapped: false });
  const crtLed = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), crtLedMat);
  crtLed.position.set(0.92, 0.56, 1.28);
  const crtSwitch = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.075, 0.05), puttyDarkMat);
  crtSwitch.position.set(1.08, 0.56, 1.27);
  crtPcGroup.add(crtLed, crtSwitch);

  // Subtle baked emerald phosphor spill decal on walnut wood & keyboard
  const crtPhosphorSpill = new THREE.Mesh(
    new THREE.PlaneGeometry(3.45, 2.30),
    new THREE.MeshBasicMaterial({ map: crtSpillTex, transparent: true, opacity: 0.52, depthWrite: false })
  );
  crtPhosphorSpill.rotation.x = -Math.PI / 2;
  crtPhosphorSpill.position.set(0, 0.0026, 1.98);
  crtPhosphorSpill.renderOrder = 1;
  crtPcGroup.add(crtPhosphorSpill);

  // Projected hit corners for CRT Monitor (world-space Object3Ds so Overhead Hub & Act 1 hit-rects work)
  const crtCornerTL = new THREE.Object3D();
  const crtCornerTR = new THREE.Object3D();
  const crtCornerBR = new THREE.Object3D();
  const crtCornerBL = new THREE.Object3D();
  crtCornerTL.position.set(-1.35, 2.45, -1.25);
  crtCornerTR.position.set(1.35, 2.45, -1.25);
  crtCornerBR.position.set(1.35, 0.25, 1.25);
  crtCornerBL.position.set(-1.35, 0.25, 1.25);
  crtPcGroup.add(crtCornerTL, crtCornerTR, crtCornerBR, crtCornerBL);

  // ---- 3D Mechanical Keyboard (X = +8.45, Z = +3.95, 1.18x, facing +Z) ----
  const KB_SCALE = 1.18;
  const KB_POS = [8.45, 0, 3.95];
  const kbGroup = new THREE.Group();
  kbGroup.name = 'mechanical-keyboard';
  kbGroup.position.set(KB_POS[0], KB_POS[1], KB_POS[2]);
  kbGroup.scale.setScalar(KB_SCALE);
  root.add(kbGroup);

  const kbShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.35, 1.12),
    new THREE.MeshBasicMaterial({ map: floorShadowTex, transparent: true, opacity: 0.65, depthWrite: false })
  );
  kbShadow.rotation.x = -Math.PI / 2;
  kbShadow.position.set(0.02, 0.002, 0.02);
  kbShadow.renderOrder = 1;
  kbGroup.add(kbShadow);

  const kbDeck = new THREE.Group();
  kbDeck.position.set(0, 0.06, 0);
  kbDeck.rotation.x = 0.09; // Tilted toward viewer
  kbGroup.add(kbDeck);

  const kbBody = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.11, 0.84), puttyMat);
  kbDeck.add(kbBody);

  const keyMatLight = new THREE.MeshStandardMaterial({ color: 0xebe4d4, roughness: 0.72 });
  const keyMatMod = new THREE.MeshStandardMaterial({ color: 0x454d59, roughness: 0.74 });
  const keyMatAccent = new THREE.MeshStandardMaterial({ color: 0xc24938, roughness: 0.62 });

  const keyGeo = new THREE.BoxGeometry(0.115, 0.055, 0.115);
  const lightKeys = new THREE.InstancedMesh(keyGeo, keyMatLight, 46);
  const modKeys = new THREE.InstancedMesh(keyGeo, keyMatMod, 15);
  let lkIdx = 0;
  let mkIdx = 0;
  for (let row = 0; row < 4; row++) {
    const kz = -0.25 + row * 0.165;
    for (let col = 0; col < 15; col++) {
      const kx = -0.92 + col * 0.132;
      if (row === 0 && col === 0) {
        const esc = new THREE.Mesh(keyGeo, keyMatAccent);
        esc.position.set(kx, 0.075, kz);
        kbDeck.add(esc);
        continue;
      }
      dummy.position.set(kx, 0.075, kz);
      dummy.updateMatrix();
      if (col === 0 || col === 14 || row === 3 && (col < 2 || col > 11)) {
        if (mkIdx < 15) modKeys.setMatrixAt(mkIdx++, dummy.matrix);
      } else if (lkIdx < 46) {
        lightKeys.setMatrixAt(lkIdx++, dummy.matrix);
      }
    }
  }
  lightKeys.count = lkIdx;
  modKeys.count = mkIdx;
  lightKeys.instanceMatrix.needsUpdate = true;
  modKeys.instanceMatrix.needsUpdate = true;
  kbDeck.add(lightKeys, modKeys);

  // Sculpted spacebar
  const spaceBar = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.055, 0.115), keyMatLight);
  spaceBar.position.set(-0.08, 0.075, 0.245);
  kbDeck.add(spaceBar);

  // Coiled retro cable from Keyboard back (8.45, 3.45) to CRT base (8.45, 1.35)
  const cablePts = [];
  for (let i = 0; i <= 56; i++) {
    const t = i / 56;
    const z = 3.46 - t * 2.12;
    const coil = t > 0.16 && t < 0.78 ? Math.sin(t * Math.PI * 20) * 0.068 : 0;
    const y = 0.044 + (t > 0.16 && t < 0.78 ? Math.abs(Math.cos(t * Math.PI * 20)) * 0.036 : 0);
    cablePts.push(new THREE.Vector3(8.45 + coil, y, z));
  }
  const cableGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cablePts), 48, 0.024, 7, false);
  const cableMesh = new THREE.Mesh(cableGeo, crtBezelMat);
  root.add(cableMesh);

  // Retro mouse + dark felt mousepad beside keyboard (X = +10.25, Z = +3.95)
  const mousePad = new THREE.Mesh(
    new THREE.BoxGeometry(0.96, 0.012, 1.08),
    new THREE.MeshStandardMaterial({ color: 0x1b2028, roughness: 0.92 })
  );
  mousePad.position.set(10.25, 0.006, 3.95);
  const retroMouse = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.10, 0.50), puttyMat);
  retroMouse.position.set(10.25, 0.056, 3.95);
  root.add(mousePad, retroMouse);

  // ---- 3D Studio Chair (1.55x at X = +8.45, Z = +7.35, casters anchored on Y = -3.2) ----
  const CHAIR_SCALE = 1.55;
  const CHAIR_POS = [8.45, FLOOR_Y, 7.35];
  const chairGroup = new THREE.Group();
  chairGroup.name = 'studio-desk-chair';
  chairGroup.position.set(CHAIR_POS[0], CHAIR_POS[1], CHAIR_POS[2]);
  chairGroup.scale.setScalar(CHAIR_SCALE);
  root.add(chairGroup);

  const chairShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.7, 2.7),
    new THREE.MeshBasicMaterial({ map: floorShadowTex, transparent: true, opacity: 0.72, depthWrite: false })
  );
  chairShadow.rotation.x = -Math.PI / 2;
  chairShadow.position.set(0, 0.004, 0);
  chairGroup.add(chairShadow);

  const leatherMat = new THREE.MeshStandardMaterial({ color: 0x20242c, roughness: 0.56, metalness: 0.08 });

  // 5-star caster base resting strictly on local Y = 0 (world Y = FLOOR_Y = -3.2)
  const hubCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.16, 14), darkSteelMat);
  hubCyl.position.y = 0.24;
  chairGroup.add(hubCyl);

  const casterGeo = new THREE.CylinderGeometry(0.07, 0.07, 0.06, 10);
  casterGeo.rotateZ(Math.PI / 2);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.07, 0.92), darkSteelMat);
    arm.position.set(Math.sin(a) * 0.44, 0.16, Math.cos(a) * 0.44);
    arm.rotation.y = a;
    arm.rotation.x = 0.08;
    const wheel = new THREE.Mesh(casterGeo, crtBezelMat);
    wheel.position.set(Math.sin(a) * 0.86, 0.07, Math.cos(a) * 0.86);
    wheel.rotation.y = a;
    chairGroup.add(arm, wheel);
  }

  // Hydraulic cylinder (local Y = 0.24..1.36 -> world Y = -2.83..-1.09)
  const piston = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.10, 1.12, 14), darkSteelMat);
  piston.position.y = 0.80;
  chairGroup.add(piston);

  // Wide ergonomic cushioned charcoal leather seat (world Y ≈ -1.19..-0.81)
  const seatBase = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.88, 0.24, 24), leatherMat);
  seatBase.position.y = 1.42;
  const seatTop = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.95, 0.08, 24), leatherMat);
  seatTop.position.y = 1.54;
  chairGroup.add(seatBase, seatTop);

  // Armrests
  [-1.00, 1.00].forEach((ax) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.56, 0.10), darkSteelMat);
    post.position.set(ax, 1.66, 0.02);
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 0.66), leatherMat);
    pad.position.set(ax, 1.94, -0.02);
    chairGroup.add(post, pad);
  });

  // Curved backrest spine & padded cushion rising cleanly to world Y ≈ +1.40
  const spinePost = new THREE.Mesh(new THREE.BoxGeometry(0.20, 1.38, 0.10), darkSteelMat);
  spinePost.position.set(0, 1.96, 0.94);
  spinePost.rotation.x = 0.08;
  chairGroup.add(spinePost);

  const backrestGeo = new THREE.CylinderGeometry(0.94, 0.96, 1.18, 20, 1, false, -0.85, 1.70);
  const backrest = new THREE.Mesh(backrestGeo, leatherMat);
  backrest.position.set(0, 2.38, 0.04); // Outer curved arc visible in front of walnut edge!
  chairGroup.add(backrest);

  // ---------------------------------------------------------------------------
  // 7. Left Zone (X: -11.4..-4.8): Reserved Clean PLAYGROUND Drafting Mat
  // ---------------------------------------------------------------------------
  const playgroundGroup = new THREE.Group();
  playgroundGroup.name = 'playground-pass4-zone';
  playgroundGroup.position.set(-8.10, TABLE_Y, 0.0);
  root.add(playgroundGroup);

  const matMesh = new THREE.Mesh(
    new THREE.BoxGeometry(5.0, 0.006, 7.6),
    new THREE.MeshStandardMaterial({ map: playgroundTex, roughness: 0.88, metalness: 0.02 })
  );
  matMesh.position.set(0, 0.002, 0);
  matMesh.name = 'playground-drafting-mat';
  playgroundGroup.add(matMesh);

  // Small brass drafting ruler & wooden hexagonal pencil along right edge of Playground mat
  const pgRuler = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.014, 2.20),
    new THREE.MeshStandardMaterial({ map: brassRulerTex, roughness: 0.34, metalness: 0.72 })
  );
  pgRuler.position.set(2.05, 0.012, 1.85);
  pgRuler.rotation.y = 0.04;
  playgroundGroup.add(pgRuler);

  const pencilGroup = new THREE.Group();
  pencilGroup.position.set(1.68, 0.026, 2.25);
  pencilGroup.rotation.y = -0.18;
  const pencilShaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.024, 0.024, 1.24, 6),
    new THREE.MeshStandardMaterial({ color: 0xc98a4b, roughness: 0.70 })
  );
  pencilShaft.rotation.x = Math.PI / 2;
  const pencilTip = new THREE.Mesh(
    new THREE.ConeGeometry(0.024, 0.14, 6),
    new THREE.MeshStandardMaterial({ color: 0xe6cda6, roughness: 0.82 })
  );
  pencilTip.rotation.x = -Math.PI / 2;
  pencilTip.position.z = -0.69;
  const pencilEraser = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.025, 0.09, 10),
    new THREE.MeshStandardMaterial({ color: 0xd47872, roughness: 0.86 })
  );
  pencilEraser.rotation.x = Math.PI / 2;
  pencilEraser.position.z = 0.66;
  pencilGroup.add(pencilShaft, pencilTip, pencilEraser);
  playgroundGroup.add(pencilGroup);

  // Tag CRT PC click targets cleanly
  const crtClickMeshes = [crtFrontBox, crtScreenMesh, cathodeMid, kbBody];
  crtClickMeshes.forEach((m) => {
    m.userData = { propId: 'crt-pc' };
  });

  let crtHovered = false;
  function setCrtHover(hovered) {
    const next = Boolean(hovered);
    if (next === crtHovered) return;
    crtHovered = next;
    crtBundle.paint(crtHovered);
    crtPhosphorSpill.material.opacity = crtHovered ? 0.78 : 0.52;
    opts.onTextureUpdated?.();
  }

  return {
    group: root,
    crtPcGroup,
    chairGroup,
    kbGroup,
    clickTargets: {
      crtPc: crtClickMeshes,
    },
    crtScale: CRT_SCALE,
    crtPosition: CRT_POS,
    kbScale: KB_SCALE,
    kbPosition: KB_POS,
    chairScale: CHAIR_SCALE,
    chairPosition: CHAIR_POS,
    crtCenterWorld: new THREE.Vector3(CRT_POS[0], 1.48 * CRT_SCALE, CRT_POS[2]),
    crtHitCorners: [crtCornerTL, crtCornerTR, crtCornerBR, crtCornerBL],
    wallFrameCenters,
    studioChairCenterWorld: new THREE.Vector3(CHAIR_POS[0], -0.35, CHAIR_POS[2]),
    playgroundCenterWorld: new THREE.Vector3(-8.10, TABLE_Y, 0.0),
    playgroundBounds: {
      minX: -10.60,
      maxX: -5.60,
      minZ: -3.80,
      maxZ: 3.80,
      width: 5.0,
      depth: 7.6,
    },
    deskBounds: {
      width: DESK_W,
      depth: DESK_D,
      thickness: DESK_THICKNESS,
      tableY: TABLE_Y,
      floorY: FLOOR_Y,
    },
    lampPosition: new THREE.Vector3(3.02, 2.04, -3.28),
    lampInfo: {
      shadePos: [3.02, 2.04, -3.28],
      targetWorld: [2.62, 0.58, -2.20],
      wallBounceIntensity: wallBounceLight.intensity,
      lampPointIntensity: lampPointLight.intensity,
      lampSpotIntensity: lampSpotLight.intensity,
    },
    setCrtHover,
    dispose() {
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
    },
  };
}
