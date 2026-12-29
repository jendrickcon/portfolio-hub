// Act 1 — Compact Retro 3D Print-Kiosk ("ENUHRI PRESS · MK-IV"), Iteration 3
// Vendored Three.js r170, zero external CDN dependencies.
// Iteration 3 upgrades:
//  - Mirror-matched 3D newsprint broadsheet top fold (The Daily Enuhri + Kuro Article 01 + silver foil bar)
//  - Dynamic straight-down Stage 3 aerial pan (x = 0) matched 1:1 to Act 2 .broadsheet { width, topY }
//  - Two-phase Stage 3 flatten-clear -> forward slide so the kiosk glides off-screen before crossfade
//  - Exact aerial frame rendered before onSequenceComplete() and held steady while Act 2 fades in
//  - projectedPaperRect exposed from the 4 projected world corners of the 3D paper mesh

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

  // Left editorial column inside Kuro capture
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

  // Orange primary pill
  roundRectPath(ctx, lx, y + h * 0.59, 82, 22, 11);
  ctx.fillStyle = '#F48A4D';
  ctx.fill();
  ctx.fillStyle = '#1C110A';
  ctx.font = '700 8px "IBM Plex Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Create a new episode →', lx + 41, y + h * 0.59 + 11);

  // Secondary outline pill
  roundRectPath(ctx, lx + 87, y + h * 0.59, 76, 22, 11);
  ctx.fillStyle = 'rgba(28, 17, 10, 0.72)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(247, 241, 232, 0.28)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = '#F2EAE0';
  ctx.font = '600 7.5px "IBM Plex Sans", system-ui, sans-serif';
  ctx.fillText('Your Kuro Episodes  1', lx + 87 + 38, y + h * 0.59 + 11);

  // Continue listening card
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

  // Speech bubble above plush Kuro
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

  // Yellow felt stand base
  roundRectPath(ctx, kx - 24, ky + 48, 48, 13, 6.5);
  ctx.fillStyle = '#DFC470';
  ctx.fill();

  // U-shaped light blue mic cradle
  ctx.strokeStyle = '#B8CADB';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(kx, ky + 16, 36, 0.25, Math.PI - 0.25, false);
  ctx.stroke();

  // Navy cat ears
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

  // Cyan side headphone muffs
  roundRectPath(ctx, kx - 42, ky - 14, 14, 34, 7);
  ctx.fillStyle = '#6FC1DE';
  ctx.fill();
  roundRectPath(ctx, kx + 28, ky - 14, 14, 34, 7);
  ctx.fill();

  // Navy headphone band arc
  ctx.strokeStyle = '#173768';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.arc(kx, ky + 2, 34, Math.PI + 0.15, -0.15, false);
  ctx.stroke();

  // Plush cream body
  roundRectPath(ctx, kx - 29, ky - 27, 58, 70, 22);
  ctx.fillStyle = '#EAE0CE';
  ctx.fill();
  ctx.strokeStyle = '#1A3A6A';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Navy horizontal stripe
  ctx.fillStyle = '#1E4378';
  ctx.fillRect(kx - 28, ky + 17, 56, 3.5);

  // Dark stitched screen face
  roundRectPath(ctx, kx - 20, ky - 17, 40, 29, 7);
  ctx.fillStyle = '#171C24';
  ctx.fill();
  ctx.strokeStyle = '#E6DFD2';
  ctx.lineWidth = 1.6;
  ctx.setLineDash([2.5, 2]);
  ctx.stroke();
  ctx.setLineDash([]);

  // Cyan glowing eyes & wavy smile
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

  // Tiny voice equalizer grille + orange buttons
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
  // 1024 x 1414 matches exact paperW/paperL aspect (0.84 / 1.16 = 0.7241)
  const w = 1024;
  const h = 1414;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  function drawMaskingTape(tx, ty, angleDeg) {
    ctx.save();
    ctx.translate(tx, ty);
    ctx.rotate((angleDeg * Math.PI) / 180);
    ctx.fillStyle = 'rgba(232, 217, 174, 0.88)';
    ctx.strokeStyle = 'rgba(138, 120, 82, 0.35)';
    ctx.lineWidth = 1;
    ctx.fillRect(-30, -9.5, 60, 19);
    ctx.strokeRect(-30, -9.5, 60, 19);
    ctx.restore();
  }

  function paint(kuroImg = null) {
    // Base warm newsprint gradient matching .broadsheet-inner
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#F6F1E5');
    bg.addColorStop(0.55, '#F4EEE1');
    bg.addColorStop(1, '#EFE6D5');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle newsprint fiber speckle
    for (let i = 0; i < 900; i++) {
      const fx = (i * 197 + 13) % w;
      const fy = (i * 353 + 29) % h;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(82, 66, 42, 0.042)' : 'rgba(255, 255, 255, 0.09)';
      ctx.fillRect(fx, fy, (i % 4) + 1, 1.5);
    }

    const padX = 46;
    const cw = w - padX * 2; // 932

    // Top double editorial rule (.masthead-rule-top)
    ctx.fillStyle = '#181A1F';
    ctx.fillRect(padX, 48, cw, 4);
    ctx.fillRect(padX, 54, cw, 1.5);

    // Dateline bar (.masthead-meta)
    ctx.font = '600 13px "IBM Plex Mono", Consolas, monospace';
    ctx.fillStyle = '#434A54';
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    ctx.fillText('MANILA · VOL. 04', padX, 65);
    ctx.textAlign = 'center';
    ctx.fillText('INTERACTIVE EDITION', w / 2, 65);
    ctx.textAlign = 'right';
    ctx.fillText('ENUHRI PRESS', w - padX, 65);

    // Centered bold Newsreader masthead (.masthead-title)
    ctx.textAlign = 'center';
    ctx.fillStyle = '#181A1F';
    ctx.font = '700 75px "Newsreader", Georgia, serif';
    ctx.fillText('The Daily Enuhri', w / 2, 92);

    // Mid rule (.masthead-rule-mid)
    ctx.fillStyle = '#181A1F';
    ctx.fillRect(padX, 180, cw, 2);

    // Centered 2-line subtitle (.masthead-lead)
    ctx.textBaseline = 'top';
    const leadPartA = 'Jendrick A. Coniconde';
    const leadPartB = ' — BSIT developer in Manila completing his 486-hour OJT placement.';
    ctx.font = '700 16.5px "IBM Plex Sans", system-ui, sans-serif';
    const wA = ctx.measureText(leadPartA).width;
    ctx.font = '400 16.5px "IBM Plex Sans", system-ui, sans-serif';
    const wB = ctx.measureText(leadPartB).width;
    const startX = (w - (wA + wB)) / 2;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#292D34';
    ctx.font = '700 16.5px "IBM Plex Sans", system-ui, sans-serif';
    ctx.fillText(leadPartA, startX, 196);
    ctx.font = '400 16.5px "IBM Plex Sans", system-ui, sans-serif';
    ctx.fillText(leadPartB, startX + wA, 196);

    ctx.textAlign = 'center';
    ctx.fillText(
      'Building clear UI architecture, resilient front-end systems, QA workflows, and full-stack integrations.',
      w / 2,
      222
    );

    // Double / bottom divider rule separating masthead from Article 01
    ctx.fillStyle = '#181A1F';
    ctx.fillRect(padX, 256, cw, 2);
    ctx.fillRect(padX, 261, cw, 1);

    // ---- Article 01: Kuro (Two-column layout matching live Act 2) ----
    const artY = 286;
    const colGap = 25;
    const lw = Math.round((cw - colGap) * (1.05 / 2.05)); // ~465
    const rx = padX + lw + colGap;
    const rw = cw - lw - colGap; // ~442

    // Left column
    ctx.textAlign = 'left';
    ctx.fillStyle = '#B8322A';
    ctx.font = '600 12.5px "IBM Plex Mono", Consolas, monospace';
    ctx.fillText('01 · Hackathon flagship · SLAY HACKS 2026', padX, artY);

    ctx.fillStyle = '#181A1F';
    ctx.font = '700 42px "Newsreader", Georgia, serif';
    ctx.fillText('Kuro', padX, artY + 20);

    ctx.fillStyle = '#434A54';
    ctx.font = '400 15.5px "IBM Plex Sans", system-ui, sans-serif';
    ctx.fillText('AI multi-host animated podcast studio & 3D plush guide', padX, artY + 70);

    const rows = [
      { k: 'Role', v: 'Co-Creator & Lead (with John Rae Osorio / zap1104)', maxLines: 2 },
      { k: 'Built', v: 'Studio UI/UX, 3-tier AI failover (Gemini 3.8 → 3.5 Lite → Groq), Deepgram Aura-2 24 kHz WAV, WebCodecs MP4 export, and QA.', maxLines: 3 },
      { k: 'Evidence', v: '30/30 suites (500+ assertions), 14/14 Chromium QA checks (0 errors, 0px overflow at 320px), 8/8 injection defenses, 9.5s live Groq failover.', maxLines: 4 },
      { k: 'Stack', v: 'Next.js 16 · React · TypeScript · Three.js · Zod', maxLines: 1 },
    ];
    let ry = artY + 102;
    const dtW = 104;
    rows.forEach((row) => {
      ctx.fillStyle = '#434A54';
      ctx.font = '600 12.5px "IBM Plex Mono", Consolas, monospace';
      ctx.fillText(row.k, padX, ry + 2);
      ctx.fillStyle = '#181A1F';
      ctx.font = '400 14.2px "IBM Plex Sans", system-ui, sans-serif';
      ry = drawWrappedText(ctx, row.v, padX + dtW, ry, lw - dtW, 21.5, row.maxLines) + 9;
    });

    // Outline "View repository" & dark "Launch Live App" buttons
    const btnY = Math.max(ry + 8, artY + 304);
    const btnH = 42;
    roundRectPath(ctx, padX, btnY, 144, btnH, 6);
    ctx.strokeStyle = '#181A1F';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = '#181A1F';
    ctx.font = '600 13.5px "IBM Plex Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('View repository', padX + 72, btnY + btnH / 2);

    roundRectPath(ctx, padX + 154, btnY, 142, btnH, 6);
    ctx.fillStyle = '#181A1F';
    ctx.fill();
    ctx.fillStyle = '#F4EEE1';
    ctx.fillText('Launch Live App', padX + 154 + 71, btnY + btnH / 2);
    ctx.textBaseline = 'top';

    // Right column: white taped Kuro photo card
    const cardPad = 8.5;
    const imgW = rw - cardPad * 2;
    const imgH = Math.round(imgW * (10 / 16)); // exact 16:10
    const cardH = cardPad + imgH + 46;

    ctx.save();
    ctx.shadowColor = 'rgba(24, 26, 31, 0.16)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 9;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(rx, artY, rw, cardH);
    ctx.restore();
    ctx.strokeStyle = 'rgba(24, 26, 31, 0.22)';
    ctx.lineWidth = 1;
    ctx.strokeRect(rx + 0.5, artY + 0.5, rw - 1, cardH - 1);

    const imgX = rx + cardPad;
    const imgY = artY + cardPad;
    ctx.fillStyle = '#14161A';
    ctx.fillRect(imgX, imgY, imgW, imgH);
    if (kuroImg && kuroImg.complete && kuroImg.naturalWidth > 0) {
      // object-fit: contain matching live .taped-photo img
      const natRatio = kuroImg.naturalWidth / kuroImg.naturalHeight;
      const boxRatio = imgW / imgH;
      let dw = imgW;
      let dh = imgH;
      if (natRatio > boxRatio) {
        dh = imgW / natRatio;
      } else {
        dw = imgH * natRatio;
      }
      ctx.drawImage(kuroImg, imgX + (imgW - dw) / 2, imgY + (imgH - dh) / 2, dw, dh);
    } else {
      drawKuroFallbackStudio(ctx, imgX, imgY, imgW, imgH);
    }
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.12)';
    ctx.lineWidth = 1;
    ctx.strokeRect(imgX + 0.5, imgY + 0.5, imgW - 1, imgH - 1);

    drawMaskingTape(rx + 46, artY + 2, -8);
    drawMaskingTape(rx + rw - 46, artY + 2, 7);

    // Caption beneath thumbnail
    ctx.textAlign = 'left';
    ctx.fillStyle = '#434A54';
    ctx.font = '400 11.2px "IBM Plex Mono", Consolas, monospace';
    drawWrappedText(
      ctx,
      'Kuro · verified capture · Early preview enforces a 3/day generation quota under free-tier Gemini limits; the 2:09 Meet Kuro showcase runs with zero keys.',
      imgX,
      imgY + imgH + 8,
      imgW,
      14.5,
      2
    );

    // ---- Silver Scratch-Off Foil Bar (matching paper-physics.js paintFoil) ----
    const foilY = btnY + btnH + 22;
    const foilH = 169;
    ctx.save();
    roundRectPath(ctx, padX, foilY, cw, foilH, 6);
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
    ctx.lineWidth = 2;
    for (let sx = padX - foilH; sx < padX + cw + foilH; sx += 14) {
      ctx.beginPath();
      ctx.moveTo(sx, foilY);
      ctx.lineTo(sx + foilH * 0.72, foilY + foilH);
      ctx.stroke();
    }
    for (let i = 0; i < 420; i++) {
      const px = padX + ((i * 173) % cw);
      const py = foilY + ((i * 97) % foilH);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.28)' : 'rgba(28,34,42,0.12)';
      ctx.fillRect(px, py, (i % 3) + 1, 2);
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#1E232B';
    ctx.font = '600 15px "IBM Plex Mono", Consolas, monospace';
    ctx.fillText('SCRATCH TO REVEAL HOW IT WAS BUILT', w / 2, foilY + foilH / 2 - 9);
    ctx.font = '400 12.5px "IBM Plex Sans", system-ui, sans-serif';
    ctx.fillStyle = '#3B424E';
    ctx.fillText('Drag across foil or use Quick reveal', w / 2, foilY + foilH / 2 + 16);

    // Top-right 0% + Quick reveal pills matching live Act 2
    roundRectPath(ctx, padX + cw - 144, foilY + 9, 32, 24, 4);
    ctx.fillStyle = 'rgba(24, 26, 31, 0.72)';
    ctx.fill();
    ctx.fillStyle = '#F4EEE1';
    ctx.font = '600 11px "IBM Plex Mono", Consolas, monospace';
    ctx.fillText('0%', padX + cw - 128, foilY + 21);

    roundRectPath(ctx, padX + cw - 106, foilY + 9, 98, 28, 4);
    ctx.fillStyle = '#F4EEE1';
    ctx.fill();
    ctx.strokeStyle = '#181A1F';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = '#181A1F';
    ctx.font = '600 11px "IBM Plex Mono", Consolas, monospace';
    ctx.fillText('Quick reveal', padX + cw - 57, foilY + 23);

    ctx.restore();
    roundRectPath(ctx, padX, foilY, cw, foilH, 6);
    ctx.strokeStyle = 'rgba(24, 26, 31, 0.34)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // ---- Lower Broadsheet Fold Continuity (Article 02: UDM-RADAR) ----
    const divY = foilY + foilH + 26;
    ctx.fillStyle = 'rgba(24, 26, 31, 0.25)';
    ctx.fillRect(padX, divY, cw, 1.5);

    const a2Y = divY + 24;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#B8322A';
    ctx.font = '600 12.5px "IBM Plex Mono", Consolas, monospace';
    ctx.fillText('02 · Academic capstone · Synthetic advisory data', padX, a2Y);

    ctx.fillStyle = '#181A1F';
    ctx.font = '700 40px "Newsreader", Georgia, serif';
    ctx.fillText('UDM-RADAR', padX, a2Y + 20);

    ctx.fillStyle = '#434A54';
    ctx.font = '400 15px "IBM Plex Sans", system-ui, sans-serif';
    ctx.fillText('Role-based academic analytics & advisory trend portal', padX, a2Y + 68);

    ctx.fillStyle = '#181A1F';
    ctx.font = '400 14px "IBM Plex Sans", system-ui, sans-serif';
    drawWrappedText(
      ctx,
      'Project Leader · PHP · MySQL · Python decision-tree regressor presenting advisory estimates alongside recorded grades for human review.',
      padX,
      a2Y + 100,
      lw,
      21,
      3
    );

    roundRectPath(ctx, padX, a2Y + 188, 144, 40, 6);
    ctx.strokeStyle = '#181A1F';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#181A1F';
    ctx.font = '600 13px "IBM Plex Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('View repository', padX + 72, a2Y + 208);

    // Subtle dashboard thumbnail placeholder for UDM-RADAR
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(rx, a2Y, rw, 224);
    ctx.strokeStyle = 'rgba(24, 26, 31, 0.22)';
    ctx.lineWidth = 1;
    ctx.strokeRect(rx + 0.5, a2Y + 0.5, rw - 1, 223);
    ctx.fillStyle = '#182230';
    ctx.fillRect(rx + 8, a2Y + 8, rw - 16, 186);
    ctx.fillStyle = '#2B3B52';
    ctx.fillRect(rx + 22, a2Y + 24, 130, 14);
    ctx.fillStyle = '#5CA0E6';
    ctx.fillRect(rx + 22, a2Y + 52, 86, 48);
    ctx.fillStyle = '#365882';
    ctx.fillRect(rx + 120, a2Y + 52, 136, 48);
    ctx.fillStyle = '#263952';
    ctx.fillRect(rx + 268, a2Y + 52, 140, 48);
    ctx.fillStyle = '#8AA7C7';
    for (let b = 0; b < 5; b++) {
      ctx.fillRect(rx + 26 + b * 74, a2Y + 168 - (b % 3) * 18 - 16, 42, 16 + (b % 3) * 18);
    }
    drawMaskingTape(rx + 44, a2Y + 2, -6);
    drawMaskingTape(rx + rw - 44, a2Y + 2, 8);

    // Secondary muted silver foil strip for Article 02
    const f2Y = a2Y + 250;
    const f2H = Math.min(169, h - f2Y - 40);
    if (f2H > 60) {
      const fg2 = ctx.createLinearGradient(padX, f2Y, padX + cw, f2Y + f2H);
      fg2.addColorStop(0, '#B9C0C9');
      fg2.addColorStop(0.5, '#DCE1E7');
      fg2.addColorStop(1, '#9BA4B1');
      ctx.fillStyle = fg2;
      ctx.fillRect(padX, f2Y, cw, f2H);
      ctx.strokeStyle = 'rgba(24, 26, 31, 0.30)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(padX, f2Y, cw, f2H);
      ctx.fillStyle = '#1E232B';
      ctx.font = '600 14px "IBM Plex Mono", Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('SCRATCH TO REVEAL HOW IT WAS BUILT', w / 2, f2Y + f2H / 2);
    }

    tex.needsUpdate = true;
  }

  paint(null);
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
  getTargetBroadsheetRect,
  onHardwarePrint,
  onStageChange,
  onSequenceComplete,
  onFallbackRequired,
}) {
  const STAGE_IGNITION_END = 0.30;
  const STAGE_EXTRUDE_END = 1.55;
  const STAGE_AERIAL_END = 2.45;
  const FLAT_SHIFT_Z = 1.32;

  const THREE = await import('/explore/vendor/three.module.min.js');

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
  } catch (err) {
    throw new Error(`WebGL initialization failed: ${err?.message || String(err)}`);
  }

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x151a20);
  scene.fog = new THREE.Fog(0x151a20, 6.8, 14.5);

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

  const matTex = createCuttingMatTexture(THREE);
  const tableMat = new THREE.MeshStandardMaterial({ map: matTex, roughness: 0.82, metalness: 0.06 });
  const puttyMat = new THREE.MeshStandardMaterial({ color: 0xddd3c1, roughness: 0.62, metalness: 0.04 });
  const puttyTrimMat = new THREE.MeshStandardMaterial({ color: 0xc4b8a3, roughness: 0.68, metalness: 0.04 });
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
    roughness: 0.36,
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
    side: THREE.DoubleSide,
  });

  // Studio cutting-mat table plane (y = 0)
  const tableMesh = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), tableMat);
  tableMesh.rotation.x = -Math.PI / 2;
  tableMesh.receiveShadow = true;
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

  // Lower printer plinth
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

  // Soft dark feed-shadow strip right under the tear-bar inside the slot opening
  const slotShadeMat = new THREE.MeshBasicMaterial({ color: 0x05070a, transparent: true, opacity: 0.42 });
  const slotShade = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.03), slotShadeMat);
  slotShade.position.set(-0.14, 0.216, 0.415);
  kioskGroup.add(slotShade);

  // Right-side chamfered button collar, chunky red press button, and status LED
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

  const pressButton = new THREE.Mesh(new THREE.BoxGeometry(0.142, 0.092, 0.056), buttonMat);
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

  // ---- Dynamic Subdivided 3D Newsprint Mesh (Arc-Length J-Curve -> Flat Table) ----
  const paperW = 0.84;
  const paperL = 1.16;
  const segX = 4;
  const segZ = 42;
  const paperGeo = new THREE.PlaneGeometry(paperW, paperL, segX, segZ);
  const paperMesh = new THREE.Mesh(paperGeo, paperMat);
  paperMesh.castShadow = true;
  paperMesh.receiveShadow = true;
  paperMesh.frustumCulled = false;
  kioskGroup.add(paperMesh);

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
  const paperStats = { minY: 0, maxY: 0, flatVertices: 0, totalVertices: pAttr.count, maxDrop: 0 };

  const TABLE_Y = 0.012;
  const SLOT_Y = 0.210;
  const SLOT_Z = 0.390;

  function marchPaperProfile(outDist) {
    // True arc-length march so paper never stretches like rubber:
    // gravity curves the unsupported span smoothly downward, then tangent contact flattens along TABLE_Y!
    if (outDist <= 0) {
      return { y: SLOT_Y, z: SLOT_Z + outDist, onTable: false };
    }
    const step = 0.008;
    let remaining = outDist;
    let cy = SLOT_Y;
    let cz = SLOT_Z;
    let angle = 0; // radians below horizontal (+Z -> -Y)

    while (remaining > 0) {
      const ds = Math.min(step, remaining);
      remaining -= ds;
      if (cy > TABLE_Y + 0.0005) {
        const clearance = cy - TABLE_Y;
        if (clearance > 0.044) {
          // Firm natural gravity bend downward out of the rollers
          angle = Math.min(0.95, angle + ds * 4.2);
        } else {
          // Smooth paper stiffness ease straightening tangent onto cutting mat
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

    let minY = Infinity;
    let maxY = -Infinity;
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

      // Delicate side edge curl only while unsupported in mid-air
      const edgeCurl =
        !prof.onTable && outDist > 0 && flattenAmt < 0.85
          ? (1 - flattenAmt) * Math.max(0, Math.abs(bx) / (paperW / 2) - 0.55) * 0.015
          : 0;

      const finalY = y + edgeCurl;
      pAttr.setXYZ(i, bx, finalY, z);
      if (finalY < minY) minY = finalY;
      if (finalY > maxY) maxY = finalY;
      if (prof.onTable || flattenAmt > 0.9) flatCount += 1;
    }

    pAttr.needsUpdate = true;
    paperGeo.computeVertexNormals();
    paperGeo.computeBoundingSphere();

    paperStats.minY = +minY.toFixed(4);
    paperStats.maxY = +maxY.toFixed(4);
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

  function resolveTargetBroadsheetRect(vw, vh) {
    const fallbackW = Math.min(980, Math.max(280, vw - 32));
    const fallback = { width: fallbackW, topY: 68 };
    if (typeof getTargetBroadsheetRect !== 'function') return fallback;
    try {
      const rect = getTargetBroadsheetRect();
      const w = Number(rect?.width);
      const topY = Number(rect?.topY);
      if (
        Number.isFinite(w) &&
        w > 80 &&
        Number.isFinite(topY) &&
        topY >= 0 &&
        topY < vh * 0.7
      ) {
        return { width: w, topY };
      }
    } catch {
      // Fallback safely if caller rect read throws
    }
    return fallback;
  }

  // ---- Strictly Straight-On Camera Presets (x = 0 across EVERY stage!) ----
  function getCameraPresets(vw, vh) {
    const portrait = vw < vh;
    const targetRect = resolveTargetBroadsheetRect(vw, vh);
    const zTopFinal = SLOT_Z + 0.08 + FLAT_SHIFT_Z;
    const aerialFov = portrait ? 32 : 22;
    const aerialTanHalf = Math.tan(THREE.MathUtils.degToRad(aerialFov / 2));
    // Exact distance from camera to TABLE_Y so projected paperW === targetRect.width
    const aerialDist = (paperW * vh) / (2 * Math.max(80, targetRect.width) * aerialTanHalf);
    const aerialY = TABLE_Y + aerialDist;
    const visH = 2 * aerialDist * aerialTanHalf;
    // Exact target Z so projected top edge (zTopFinal) === targetRect.topY
    const aerialTargetZ = zTopFinal + (vh * 0.5 - targetRect.topY) * (visH / vh);
    // Tiny +0.002 Z offset keeps lookAt up vector well-conditioned with ~0.06 deg tilt
    const aerialPos = [0, aerialY, aerialTargetZ + 0.002];
    const aerialTarget = [0, TABLE_Y, aerialTargetZ];

    if (portrait) {
      const aspect = Math.max(0.38, vw / Math.max(1, vh));
      const fov = 38;
      const tanHalf = Math.tan(THREE.MathUtils.degToRad(fov / 2));
      const idleZ = Math.max(3.55, 0.91 / (tanHalf * aspect));
      const extrudeZ = Math.max(2.95, idleZ - 0.56);
      return {
        idle: { pos: [0, 1.38 + (idleZ - 4.2) * 0.14, idleZ], target: [0, 0.56, 0.06], fov },
        extrude: { pos: [0, 1.66 + (idleZ - 4.2) * 0.10, extrudeZ], target: [0, 0.24, 0.52], fov: 36 },
        aerial: { pos: aerialPos, target: aerialTarget, fov: aerialFov },
        targetRect,
        zTopFinal,
      };
    }
    if (vw <= 1300) {
      return {
        idle: { pos: [0, 1.38, 3.88], target: [0, 0.65, 0.04], fov: 34 },
        // Straight-on (x = 0): slightly UP (+0.28) & slightly FORWARD (-0.64)
        extrude: { pos: [0, 1.66, 3.24], target: [0, 0.28, 0.48], fov: 34 },
        aerial: { pos: aerialPos, target: aerialTarget, fov: aerialFov },
        targetRect,
        zTopFinal,
      };
    }
    return {
      idle: { pos: [0, 1.38, 3.74], target: [0, 0.65, 0.04], fov: 34 },
      // Straight-on (x = 0): slightly UP (+0.28) & slightly FORWARD (-0.66)
      extrude: { pos: [0, 1.66, 3.08], target: [0, 0.26, 0.50], fov: 34 },
      aerial: { pos: aerialPos, target: aerialTarget, fov: aerialFov },
      targetRect,
      zTopFinal,
    };
  }

  let width = Math.max(1, window.innerWidth);
  let height = Math.max(1, window.innerHeight);
  let paused = false;
  let disposed = false;
  let contextLost = false;
  let isFrozenSample = false;
  let rafId = null;

  let mode = 'idle'; // 'idle' | 'printing' | 'done'
  let printStartMs = 0;
  let lastStage = 'idle';
  let loadedKuroImg = null;

  const refreshPaperTexture = () => {
    if (disposed || contextLost) return;
    paperBundle.repaint(loadedKuroImg);
    if (!document.hidden && (paused || mode === 'done')) {
      renderer.render(scene, camera);
    }
  };

  if (typeof document !== 'undefined' && document.fonts?.ready) {
    document.fonts.ready.then(refreshPaperTexture).catch(() => {});
  }

  const kuroImage = new Image();
  kuroImage.decoding = 'async';
  kuroImage.onload = () => {
    if (disposed) return;
    loadedKuroImg = kuroImage;
    refreshPaperTexture();
  };
  kuroImage.src = '/assets/projects/kuro.webp';

  let pointerNDCX = 0;
  let pointerNDCY = 0;
  let smoothPX = 0;
  let smoothPY = 0;
  let hoverPrint = false;
  let smoothTwitch = 0;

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
    if (!paused && !contextLost) renderAt(performance.now());
  }

  function renderAt(now) {
    if (disposed || contextLost) return;
    const presets = getCameraPresets(width, height);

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
      smoothPX = lerp(smoothPX, pointerNDCX, 0.08);
      smoothPY = lerp(smoothPY, pointerNDCY, 0.08);
      smoothTwitch = lerp(smoothTwitch, hoverPrint ? 1 : 0, 0.14);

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
      updatePaperMesh(0.09, 0, 0, smoothTwitch * microJitter);
      overlayOpacity = 1;
    } else if (mode === 'done') {
      // Hold exact matched aerial frame cleanly while Act 2 crossfades in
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
      applyAerialLights(1);
      updatePaperMesh(1.0, 1.0, 1.0, 0);
      overlayOpacity = 0;
    } else if (mode === 'printing') {
      const elapsed = (now - printStartMs) / 1000;
      // Lock rotation straight back to 0 immediately upon print so camera is 100% straight-on
      kioskGroup.rotation.y = 0;
      kioskGroup.rotation.x = 0;

      // Stage 1: Ignition (0.00 -> 0.30s)
      if (elapsed < STAGE_IGNITION_END) {
        if (lastStage !== 'ignition') {
          lastStage = 'ignition';
          onStageChange?.('ignition');
        }
        const t = easeOutCubic(elapsed / STAGE_IGNITION_END);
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
        updatePaperMesh(0.09 + t * 0.08, 0, 0, 0);
        overlayOpacity = 1;
      }
      // Stage 2: Straight-On Slight Up+Forward + Live Gravity-Bend Extrusion (0.30 -> 1.55s)
      else if (elapsed < STAGE_EXTRUDE_END) {
        if (lastStage !== 'extrude') {
          lastStage = 'extrude';
          onStageChange?.('extrude');
        }
        const t = (elapsed - STAGE_IGNITION_END) / (STAGE_EXTRUDE_END - STAGE_IGNITION_END);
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

        // Smooth feed from 0.17 -> 1.00 (gravity bend -> tangent flat table straightening!)
        const extrudeAmt = lerp(0.17, 1.0, easeOutCubic(t));
        updatePaperMesh(extrudeAmt, 0, 0, 0);
        overlayOpacity = Math.max(0, 1 - t * 1.9);
      }
      // Stage 3: Flatten-clear then forward slide + matched straight-down aerial pan (1.55 -> 2.45s)
      else if (elapsed < STAGE_AERIAL_END) {
        if (lastStage !== 'aerial') {
          lastStage = 'aerial';
          onStageChange?.('aerial');
        }
        const t = (elapsed - STAGE_EXTRUDE_END) / (STAGE_AERIAL_END - STAGE_EXTRUDE_END);
        const camT = easeInOutCubic(t);
        // Trailing masthead clears rollers & flattens first, then flat sheet glides forward to FLAT_SHIFT_Z
        const flattenAmt = easeOutCubic(Math.min(1, t / 0.34));
        const slideAmt = easeInOutCubic(Math.min(1, Math.max(0, (t - 0.12) / 0.78)));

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
        updatePaperMesh(1.0, flattenAmt, slideAmt, 0);
        overlayOpacity = 0;
      }
      // Stage 4: Render exact matched aerial frame FIRST, then notify crossfade hand-off
      else {
        mode = 'done';
        lastStage = 'done';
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
        updatePaperMesh(1.0, 1.0, 1.0, 0);
        overlayOpacity = 0;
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
      onSequenceComplete?.();
    }
  }

  function loop(now) {
    rafId = null;
    if (paused || disposed || contextLost || document.hidden) return;
    renderAt(now);
    if (!paused && !disposed && !contextLost && mode !== 'done') {
      rafId = requestAnimationFrame(loop);
    }
  }

  function startLoop() {
    if (rafId || paused || disposed || contextLost || document.hidden) return;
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

  const onPointerMove = (e) => {
    if (mode !== 'idle') return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const rect = canvas.getBoundingClientRect();
    pointerNDCX = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    pointerNDCY = -(((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1);
    clickVec.set(pointerNDCX, pointerNDCY);
    raycaster.setFromCamera(clickVec, camera);
    const hits = raycaster.intersectObject(pressButton, false);
    canvas.style.cursor = hits.length ? 'pointer' : 'default';
  };

  const onCanvasClick = (e) => {
    if (mode !== 'idle') return;
    const rect = canvas.getBoundingClientRect();
    clickVec.x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    clickVec.y = -(((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1);
    raycaster.setFromCamera(clickVec, camera);
    const hits = raycaster.intersectObject(pressButton, false);
    if (hits.length) onHardwarePrint?.();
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
    } else if (!document.hidden && !paused && mode !== 'done') {
      startLoop();
    }
  };

  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('click', onCanvasClick);
  canvas.addEventListener('webglcontextlost', onContextLost, false);
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', onVisibility);

  resize();
  startLoop();

  return {
    setHoverPrint(active) {
      hoverPrint = Boolean(active);
    },
    triggerPrint() {
      if (mode !== 'idle') return false;
      mode = 'printing';
      printStartMs = performance.now();
      lastStage = 'none';
      paused = false;
      startLoop();
      return true;
    },
    skipSequence() {
      if (mode === 'printing') {
        mode = 'done';
        lastStage = 'done';
        renderAt(performance.now());
        onSequenceComplete?.();
      }
    },
    resetToIdle() {
      mode = 'idle';
      lastStage = 'idle';
      pointerNDCX = 0;
      pointerNDCY = 0;
      smoothPX = 0;
      smoothPY = 0;
      smoothTwitch = 0;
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
      updatePaperMesh(0.09, 0, 0, 0);
      paused = false;
      renderAt(performance.now());
      startLoop();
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
      startLoop();
    },
    samplePrintProgress,
    getDebugState() {
      return {
        mode,
        stage: lastStage,
        paused,
        rafActive: Boolean(rafId),
        cameraPos: camera.position.toArray().map((n) => +n.toFixed(3)),
        targetPos: [+camera.rotation.x.toFixed(3), +camera.rotation.y.toFixed(3)],
        paperStats: { ...paperStats },
        projectedPaperRect: { ...projectedPaperRect },
        targetBroadsheetRect: resolveTargetBroadsheetRect(width, height),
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
      if (rafId) cancelAnimationFrame(rafId);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('click', onCanvasClick);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => {
            if (m.map) m.map.dispose();
            m.dispose();
          });
        }
      });
      renderer.dispose();
    },
  };
}
