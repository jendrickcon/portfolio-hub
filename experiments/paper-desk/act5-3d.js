// Station 05 — 100% 3D Texture-Native Striped Hinged Airmail Envelope Stationery (1024x686)
// w/ Live MANILA · COPIED ✓ Postmark Redraw + True Nested 3D 4-Quadrant Quarter-Fold Big Résumé (2.28x2.96).
// Pure zero-build vanilla ES module taking `THREE` as first argument.
// Zero DOM overlays, zero HTML <img> Résumé, zero dynamic shadow maps, 0 FPS idle sleep when settled.

import { PROFILE } from './desk-data.js';

const TABLE_Y = 0.012;
const DEFAULT_ANCHOR = { x: 1.38, z: 1.15 };
const DEFAULT_ROT_Y = -Math.PI / 2; // Aerial screen UP = +X, screen RIGHT = +Z -> flap hinges toward +X!
const ENV_ROT_Y = -0.18; // Tactile tabletop tilt peeking bottom striped corner into Act 4 top-left red zone!
const STACK_BASE_ELEV = 0.036; // Height of 2 slightly askew vintage sealed envelopes underneath Airmail
const DEFAULT_RESUME_PAN_SPAN_PX = 640;

// Striped airmail envelope dimensions
const ENV_W = 1.85;
const ENV_D = 1.24;
const ENV_T = 0.032;
const FLAP_LEN = 0.56;
const FLAP_MAX_OPEN_DEG = 176;

// True nested 4-quadrant quarter-fold big readable Résumé (shifted +X clear of Clipboard top X >= +0.18!)
const RESUME_W = 2.28;
const RESUME_H = 2.96;
const QW = RESUME_W / 2; // 1.14
const QH = RESUME_H / 2; // 1.48
const RESUME_GAP_RIGHT = 0.435;
const RESUME_LEFT_LOCAL_X = ENV_W / 2 + RESUME_GAP_RIGHT; // +1.36
const RESUME_CENTER_LOCAL_X = RESUME_LEFT_LOCAL_X + QW;   // +2.50 -> world Z = 1.15 + 2.50 = +3.65
const RESUME_TOP_LOCAL_Z = -1.80;                         // bottom localZ = +1.16 -> world X = 1.38 - 1.16 = +0.22!
const RESUME_CENTER_LOCAL_Z = RESUME_TOP_LOCAL_Z + QH;    // -0.32 -> world X = 1.38 + 0.32 = +1.70

// Choreographed timings (ms) — smooth refold totals ~580ms (520..620ms band)
const FLAP_OPEN_MS = 480;
const FLAP_CLOSE_MS = 420;
const PEEK_DELAY_AFTER_90_MS = 260;
const PEEK_SLIDE_MS = 340;
const SLIDE_OUT_MS = 360;
const UNFOLD_X_MS = 480;
const UNFOLD_Y_MS = 540;
const REFOLD_Y_MS = 210;
const REFOLD_X_MS = 200;
const REFOLD_SLIDE_MS = 170;
const NUDGE_MS = 260;

const FOLD_MAX_DEG = 178;
const FOLD_MESH_CLOSED_DEG = 179.85;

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

function createFallbackRectShadow(THREE) {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, size, size);
  [
    { inset: 14, alpha: 0.14 },
    { inset: 28, alpha: 0.24 },
    { inset: 44, alpha: 0.34 },
  ].forEach(({ inset, alpha }) => {
    ctx.fillStyle = `rgba(8, 5, 3, ${alpha})`;
    ctx.fillRect(inset, inset, size - inset * 2, size - inset * 2);
  });
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

// =============================================================================
// 100% 3D Airmail Envelope Open Stationery (1024x686) + UV Hit Rectangles
// =============================================================================

function createAirmailFrontBundle(THREE, maxAniso) {
  const W = 1024;
  const H = 686;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;

  const emailLinkPx = { x0: 80, y0: 294, x1: 632, y1: 368 };
  ctx.font = '600 25px "IBM Plex Mono", Consolas, monospace';
  const measuredEmailW = Math.min(548, Math.round(ctx.measureText(PROFILE.email).width));
  const copyIconCx = 82 + measuredEmailW + 46;
  const copyIconCy = 330;
  const copyIconPx = {
    x0: copyIconCx - 34,
    y0: copyIconCy - 34,
    x1: copyIconCx + 34,
    y1: copyIconCy + 34,
  };
  const stampSpecs = [
    { id: 'github', hitId: 'act5-stamp-github', code: 'GH', label: 'GitHub', color: '#B8322A', href: PROFILE.githubUrl, external: true },
    { id: 'linkedin', hitId: 'act5-stamp-linkedin', code: 'IN', label: 'LinkedIn', color: '#1F4EA3', href: PROFILE.linkedinUrl, external: true },
    { id: 'classic', hitId: 'act5-stamp-classic', code: '01', label: 'Classic /', color: '#181A1F', href: '/', external: false },
    { id: 'crt', hitId: 'act5-stamp-crt', code: 'CRT', label: 'Explore', color: '#1F6A4A', href: '/explore/', external: false },
  ];

  const stampColsPx = stampSpecs.map((spec, idx) => {
    const startX = 82;
    const gap = 22;
    const colW = Math.round((W - startX * 2 - gap * 3) / 4);
    const x0 = startX + idx * (colW + gap);
    return {
      ...spec,
      x0,
      y0: 438,
      x1: x0 + colW,
      y1: 590,
    };
  });

  const pxToUv = (r) => ({
    uMin: r.x0 / W,
    uMax: r.x1 / W,
    vMin: 1 - r.y1 / H,
    vMax: 1 - r.y0 / H,
  });

  function drawPerforatedStamp(s) {
    const w = s.x1 - s.x0;
    const h = s.y1 - s.y0;
    ctx.save();

    // Stamp backing paper
    ctx.fillStyle = 'rgba(255, 254, 250, 0.92)';
    ctx.fillRect(s.x0, s.y0, w, h);

    // Dotted stamp perforation border
    ctx.strokeStyle = s.color;
    ctx.lineWidth = 4;
    ctx.setLineDash([5, 7]);
    ctx.strokeRect(s.x0 + 4, s.y0 + 4, w - 8, h - 8);
    ctx.setLineDash([]);

    // Inner hairline frame
    ctx.lineWidth = 1.5;
    ctx.globalAlpha = 0.45;
    ctx.strokeRect(s.x0 + 12, s.y0 + 12, w - 24, h - 24);
    ctx.globalAlpha = 1;

    ctx.fillStyle = s.color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 38px "IBM Plex Mono", Consolas, monospace';
    ctx.fillText(s.code, (s.x0 + s.x1) / 2, s.y0 + h * 0.42);

    ctx.font = '600 22px "IBM Plex Mono", Consolas, monospace';
    ctx.fillText(s.label, (s.x0 + s.x1) / 2, s.y0 + h * 0.74);
    ctx.restore();
  }

  function paint(emailCopied = false, copyHovered = false) {
    // Warm cream cotton stationery bed (#f7f2e6)
    ctx.fillStyle = '#F7F2E6';
    ctx.fillRect(0, 0, W, H);

    let seed = 31991;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < 1800; i++) {
      const x = rand() * W;
      const y = rand() * H;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(98, 78, 52, 0.022)' : 'rgba(255, 254, 250, 0.08)';
      ctx.fillRect(x, y, 1.5, 1.2);
    }

    // Crisp red & cobalt blue diagonal perimeter airmail stripes
    const border = 52;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, H);
    ctx.rect(border, border, W - border * 2, H - border * 2);
    ctx.clip('evenodd');

    ctx.fillStyle = '#F4EDE0';
    ctx.fillRect(0, 0, W, H);

    const stripeW = 36;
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

    // Inner hairline border framing the stationery card
    ctx.strokeStyle = 'rgba(28, 30, 36, 0.22)';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(border, border, W - border * 2, H - border * 2);

    // Subtle envelope pocket throat shadow along top seam
    const throatG = ctx.createLinearGradient(0, border, 0, border + 32);
    throatG.addColorStop(0, 'rgba(64, 48, 32, 0.12)');
    throatG.addColorStop(1, 'rgba(64, 48, 32, 0.0)');
    ctx.fillStyle = throatG;
    ctx.fillRect(border + 1, border + 1, W - border * 2 - 2, 32);

    // ---- Complete Open Stationery Content ----
    // 1. OPEN LETTER · CONTACT cobalt tag
    ctx.strokeStyle = '#1F4EA3';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(82, 82, 268, 36);
    ctx.fillStyle = '#1F4EA3';
    ctx.font = '700 18px "IBM Plex Mono", Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('OPEN LETTER · CONTACT', 82 + 134, 82 + 18);

    // 2. Identity
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#181A1F';
    ctx.font = '700 46px "Newsreader", Georgia, serif';
    ctx.fillText(PROFILE.name, 82, 136);

    ctx.fillStyle = '#434A54';
    ctx.font = '500 23px "IBM Plex Sans", system-ui, sans-serif';
    ctx.fillText(PROFILE.roleLine, 82, 196);

    // 3. Email link + clean inline two-overlapping-sheets Copy SVG icon (dark pill removed!)
    ctx.fillStyle = '#181A1F';
    ctx.font = '600 25px "IBM Plex Mono", Consolas, monospace';
    ctx.textBaseline = 'middle';
    ctx.fillText(PROFILE.email, 82, 330);
    const liveEmailW = Math.min(548, ctx.measureText(PROFILE.email).width);
    ctx.fillRect(82, 349, liveEmailW, 2.5);

    const icx = Math.round(82 + liveEmailW + 46);
    const icy = 330;
    copyIconPx.x0 = icx - 34;
    copyIconPx.x1 = icx + 34;
    copyIconPx.y0 = icy - 34;
    copyIconPx.y1 = icy + 34;

    if (copyHovered || emailCopied) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(icx, icy, 26, 0, Math.PI * 2);
      ctx.fillStyle = emailCopied ? 'rgba(31, 106, 74, 0.14)' : 'rgba(31, 78, 163, 0.11)';
      ctx.fill();
      ctx.strokeStyle = emailCopied ? 'rgba(31, 106, 74, 0.56)' : 'rgba(31, 78, 163, 0.55)';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    if (emailCopied) {
      // Crisp emerald checkmark ✓ morph
      ctx.strokeStyle = '#1F6A4A';
      ctx.lineWidth = 4.6;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(icx - 11, icy + 1);
      ctx.lineTo(icx - 3, icy + 9);
      ctx.lineTo(icx + 12, icy - 9);
      ctx.stroke();
    } else {
      // Clean two-overlapping-sheets vector Copy icon
      ctx.strokeStyle = copyHovered ? '#1F4EA3' : '#181A1F';
      ctx.lineWidth = 3;
      ctx.lineJoin = 'round';
      // Back sheet
      roundRectPath(ctx, icx - 12, icy - 14, 17, 21, 3);
      ctx.stroke();
      // Front sheet masking overlap
      ctx.fillStyle = '#F7F2E6';
      roundRectPath(ctx, icx - 5, icy - 7, 17, 21, 3);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();

    // Dashed rule above stamps
    ctx.save();
    ctx.strokeStyle = 'rgba(24, 26, 31, 0.25)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.moveTo(82, 408);
    ctx.lineTo(W - 82, 408);
    ctx.stroke();
    ctx.restore();

    // 4. 4 Perforated Postage Stamps
    stampColsPx.forEach(drawPerforatedStamp);

    // 5. Physical crimson/cobalt 'MANILA · COPIED ✓' cancellation postmark when copied!
    if (emailCopied) {
      ctx.save();
      ctx.translate(W - 210, 148);
      ctx.rotate(-0.10);

      // Wavy cancellation ink bars left of seal
      ctx.strokeStyle = 'rgba(31, 75, 143, 0.65)';
      ctx.lineWidth = 3;
      for (let line = -18; line <= 18; line += 18) {
        ctx.beginPath();
        for (let sx = -152; sx <= -84; sx += 10) {
          const sy = line + Math.sin(sx * 0.24) * 4;
          if (sx === -152) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.stroke();
      }

      // Circular postmark ring
      ctx.fillStyle = 'rgba(184, 50, 42, 0.06)';
      ctx.beginPath();
      ctx.arc(0, 0, 70, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#B8322A';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, 70, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#1F4B8F';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 58, 0, Math.PI * 2);
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#B8322A';
      ctx.font = '700 17px "IBM Plex Mono", Consolas, monospace';
      ctx.fillText('MANILA', 0, -24);
      ctx.fillStyle = '#1F4B8F';
      ctx.font = '700 19px "IBM Plex Mono", Consolas, monospace';
      ctx.fillText('COPIED ✓', 0, 2);
      ctx.fillStyle = '#B8322A';
      ctx.font = '700 15px "IBM Plex Mono", Consolas, monospace';
      ctx.fillText('2026', 0, 26);

      ctx.restore();
    }

    tex.needsUpdate = true;
  }

  paint(false, false);

  return {
    tex,
    paint,
    emailUv: pxToUv(emailLinkPx),
    get copyUv() { return pxToUv(copyIconPx); },
    get copyIconUv() { return pxToUv(copyIconPx); },
    copyIconPx,
    stamps: stampColsPx.map((s) => ({
      id: s.id,
      hitId: s.hitId,
      href: s.href,
      external: s.external,
      label: s.label,
      ...pxToUv(s),
    })),
  };
}

function createFlapOuterTexture(THREE) {
  const W = 512;
  const H = 256;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');

  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#f4ede0');
  g.addColorStop(0.65, '#f6f0e4');
  g.addColorStop(1, '#ebe2cf');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  const stripeW = 18;
  for (let x = -32; x < W + 32; x += stripeW * 2) {
    ctx.fillStyle = '#b8322a';
    ctx.fillRect(x, 0, stripeW * 0.72, 16);
    ctx.fillStyle = '#1f4b8f';
    ctx.fillRect(x + stripeW, 0, stripeW * 0.72, 16);
  }

  ctx.strokeStyle = 'rgba(31, 75, 143, 0.42)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(8, 16);
  ctx.lineTo(W / 2, H - 14);
  ctx.lineTo(W - 8, 16);
  ctx.stroke();

  ctx.fillStyle = '#1f4b8f';
  ctx.fillRect(W / 2 - 74, 48, 148, 34);
  ctx.strokeStyle = '#f6f0e4';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(W / 2 - 70, 52, 140, 26);
  ctx.fillStyle = '#f6f0e4';
  ctx.font = '700 13px "IBM Plex Mono", Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('PAR AVION · OPEN', W / 2, 65);

  ctx.save();
  ctx.translate(W / 2, 152);
  ctx.fillStyle = '#b8322a';
  ctx.beginPath();
  ctx.arc(0, 0, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#f5ede0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 18, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#f5ede0';
  ctx.font = '700 12px "Newsreader", Georgia, serif';
  ctx.fillText('05', 0, 1);
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createFlapInnerTexture(THREE) {
  const W = 512;
  const H = 256;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#ede5d4';
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = 'rgba(34, 62, 102, 0.13)';
  ctx.lineWidth = 1.4;
  for (let x = -H; x < W + H; x += 14) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + H, H);
    ctx.moveTo(x + H, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(255, 251, 240, 0.65)';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(W / 2, H);
  ctx.lineTo(W, 0);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createUnderEnvelopeTexture(THREE, variant = 'kraft') {
  const W = 512;
  const H = 344;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');

  const isKraft = variant === 'kraft';
  ctx.fillStyle = isKraft ? '#C3A278' : '#E9DFC9';
  ctx.fillRect(0, 0, W, H);

  let seed = isKraft ? 19231 : 78113;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 1200; i++) {
    ctx.fillStyle = i % 2 === 0
      ? (isKraft ? 'rgba(72, 46, 20, 0.08)' : 'rgba(98, 78, 52, 0.04)')
      : 'rgba(255, 250, 238, 0.08)';
    ctx.fillRect(rand() * W, rand() * H, 1.5 + rand() * 3.5, 1.4);
  }

  // Folded triangular flap crease seams
  ctx.strokeStyle = isKraft ? 'rgba(66, 44, 22, 0.36)' : 'rgba(84, 68, 48, 0.24)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(W / 2, H * 0.54);
  ctx.lineTo(W, 0);
  ctx.stroke();

  // Inner subtle edge vignette
  ctx.strokeStyle = isKraft ? 'rgba(54, 34, 14, 0.28)' : 'rgba(74, 58, 38, 0.18)';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, W - 10, H - 10);

  if (isKraft) {
    // Classic wax seal & faint string stamp
    ctx.fillStyle = '#8A2A24';
    ctx.beginPath();
    ctx.arc(W / 2, H * 0.54, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(248, 236, 214, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(W / 2, H * 0.54, 15, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    // Vintage cream postage border + cobalt cancellation stripe
    ctx.strokeStyle = 'rgba(31, 75, 143, 0.42)';
    ctx.lineWidth = 4;
    ctx.strokeRect(W - 92, 24, 66, 80);
    ctx.fillStyle = 'rgba(184, 50, 42, 0.72)';
    ctx.fillRect(W - 82, 34, 46, 60);
    ctx.fillStyle = 'rgba(31, 75, 143, 0.65)';
    ctx.font = '700 18px "IBM Plex Mono", Consolas, monospace';
    ctx.textAlign = 'left';
    ctx.fillText('MANILA · ARCHIVE', 28, H - 28);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createCottonPaperBackTexture(THREE) {
  const s = 256;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#f2ebdc';
  ctx.fillRect(0, 0, s, s);

  let seed = 55213;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 950; i++) {
    const x = rand() * s;
    const y = rand() * s;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(98, 80, 56, 0.032)' : 'rgba(255, 253, 247, 0.12)';
    ctx.fillRect(x, y, 1 + rand() * 3, 1.2);
  }

  ctx.strokeStyle = 'rgba(98, 80, 56, 0.16)';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, s - 6, s - 6);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// =============================================================================
// High-Resolution 2048px Crisp Résumé Texture (Placeholder -> Loaded WebP)
// =============================================================================

function createResumeCanvasBundle(THREE, maxAniso) {
  const W = 1578;
  const H = 2048;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;

  function drawQuarterFoldCreases() {
    const vHalf = W * 0.5;
    const hHalf = H * 0.5;

    const vg = ctx.createLinearGradient(vHalf - 24, 0, vHalf + 24, 0);
    vg.addColorStop(0.0, 'rgba(46, 34, 22, 0.0)');
    vg.addColorStop(0.45, 'rgba(46, 34, 22, 0.085)');
    vg.addColorStop(0.50, 'rgba(255, 255, 255, 0.24)');
    vg.addColorStop(0.56, 'rgba(46, 34, 22, 0.065)');
    vg.addColorStop(1.0, 'rgba(46, 34, 22, 0.0)');
    ctx.fillStyle = vg;
    ctx.fillRect(vHalf - 24, 0, 48, H);

    const hg = ctx.createLinearGradient(0, hHalf - 24, 0, hHalf + 24);
    hg.addColorStop(0.0, 'rgba(46, 34, 22, 0.0)');
    hg.addColorStop(0.45, 'rgba(46, 34, 22, 0.085)');
    hg.addColorStop(0.50, 'rgba(255, 255, 255, 0.24)');
    hg.addColorStop(0.56, 'rgba(46, 34, 22, 0.065)');
    hg.addColorStop(1.0, 'rgba(46, 34, 22, 0.0)');
    ctx.fillStyle = hg;
    ctx.fillRect(0, hHalf - 24, W, 48);

    ctx.strokeStyle = 'rgba(72, 56, 38, 0.14)';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, W - 4, H - 4);
  }

  function paintPlaceholder() {
    ctx.fillStyle = '#fbf8f1';
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = '#181a1f';
    ctx.font = '700 66px "Newsreader", Georgia, serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(PROFILE.name, 110, 120);

    ctx.fillStyle = '#4a5260';
    ctx.font = '600 26px "IBM Plex Mono", Consolas, monospace';
    ctx.fillText('BSIT · UI · FRONT-END · QA · SYSTEMS · MANILA', 110, 206);

    ctx.fillStyle = '#181a1f';
    ctx.fillRect(110, 258, W - 220, 4);

    const sections = ['PROFILE & EDUCATION', 'SELECTED PROJECTS', 'TECHNICAL SKILLS', 'CERTIFICATIONS'];
    let y = 310;
    sections.forEach((title) => {
      ctx.fillStyle = '#1f4b8f';
      ctx.font = '700 24px "IBM Plex Mono", Consolas, monospace';
      ctx.fillText(title, 110, y);
      y += 46;
      for (let line = 0; line < 5; line++) {
        ctx.fillStyle = line === 0 ? 'rgba(24, 26, 31, 0.45)' : 'rgba(24, 26, 31, 0.18)';
        const lw = (W - 240) * (line === 4 ? 0.68 : 0.94 - (line % 2) * 0.08);
        ctx.fillRect(110, y, lw, line === 0 ? 18 : 12);
        y += 42;
      }
      y += 58;
    });

    drawQuarterFoldCreases();
    tex.needsUpdate = true;
  }

  function paintLoadedImage(img) {
    ctx.fillStyle = '#fcfaf4';
    ctx.fillRect(0, 0, W, H);

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    const nw = img.naturalWidth || W;
    const nh = img.naturalHeight || H;
    const imgRatio = nw / nh;
    const pad = 12;
    const boxW = W - pad * 2;
    const boxH = H - pad * 2;
    const boxRatio = boxW / boxH;

    let dw = boxW;
    let dh = boxH;
    if (imgRatio > boxRatio) dh = boxW / imgRatio;
    else dw = boxH * imgRatio;

    const dx = (W - dw) * 0.5;
    const dy = (H - dh) * 0.5;

    ctx.drawImage(img, dx, dy, dw, dh);
    drawQuarterFoldCreases();
    tex.needsUpdate = true;
  }

  paintPlaceholder();
  return { tex, paintPlaceholder, paintLoadedImage };
}

// =============================================================================
// Subdivided Hinged Triangular Flap Geometry
// =============================================================================

function createTriangularFlapGeometry(THREE, width, length) {
  const rows = 4;
  const cols = 4;
  const positions = [];
  const uvs = [];
  const indices = [];
  const halfW = width * 0.5;

  for (let r = 0; r <= rows; r++) {
    const v = r / rows;
    const z = v * length;
    const rowHalfW = lerp(halfW, 0.035, v);
    for (let c = 0; c <= cols; c++) {
      const u = c / cols;
      const x = lerp(-rowHalfW, rowHalfW, u);
      positions.push(x, 0, z);
      uvs.push(lerp(0.5 - (rowHalfW / width), 0.5 + (rowHalfW / width), u), 1 - v);
    }
  }

  const stride = cols + 1;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const a = r * stride + c;
      const b = a + 1;
      const d = (r + 1) * stride + c;
      const e = d + 1;
      indices.push(a, d, b);
      indices.push(b, d, e);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  geo.computeBoundingSphere();

  return { geo, rows, cols, length };
}

function updateFlapGravityCurve(flapInfo, openT) {
  const pos = flapInfo.geo.attributes.position;
  const settle = clamp01((openT - 0.65) / 0.35);
  const settleEase = easeOutCubic(settle);
  const stride = flapInfo.cols + 1;

  for (let r = 0; r <= flapInfo.rows; r++) {
    const v = r / flapInfo.rows;
    const localY = settleEase * 0.044 * Math.pow(v, 1.3);
    for (let c = 0; c <= flapInfo.cols; c++) {
      pos.setY(r * stride + c, localY);
    }
  }
  pos.needsUpdate = true;
  flapInfo.geo.computeVertexNormals();
}

function createQuadrantGeometry(THREE, uMin, uMax, vMin, vMax) {
  const geo = new THREE.PlaneGeometry(QW, QH, 1, 1);
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i);
    const v = uv.getY(i);
    uv.setXY(i, lerp(uMin, uMax, u), lerp(vMin, vMax, v));
  }
  uv.needsUpdate = true;
  return geo;
}

// =============================================================================
// Main Factory — createAct5Props3D(THREE, opts)
// =============================================================================

export function createAct5Props3D(THREE, opts = {}) {
  const maxAniso = Math.min(8, opts.renderer?.capabilities?.getMaxAnisotropy?.() || 8);
  const isReducedMotion = typeof opts.isReducedMotion === 'function' ? opts.isReducedMotion : () => false;
  const onDirty = typeof opts.onDirty === 'function' ? opts.onDirty : null;
  const onStateChange = typeof opts.onStateChange === 'function' ? opts.onStateChange : null;
  const onCopyEmail = typeof opts.onCopyEmail === 'function' ? opts.onCopyEmail : null;
  const onStationeryLink = typeof opts.onStationeryLink === 'function' ? opts.onStationeryLink : null;
  const onResumePanChange = typeof opts.onResumePanChange === 'function' ? opts.onResumePanChange : null;
  const resumePreviewUrl = opts.resumePreviewUrl || PROFILE.resumePreview;
  const envRotY = typeof opts.envRotY === 'number' ? opts.envRotY : ENV_ROT_Y;

  let anchorX = opts.anchorPos?.x ?? DEFAULT_ANCHOR.x;
  let anchorZ = opts.anchorPos?.z ?? DEFAULT_ANCHOR.z;

  const ownedTextures = [];
  let contactShadowTex = opts.contactShadowTex;
  if (!contactShadowTex) {
    contactShadowTex = createFallbackRectShadow(THREE);
    ownedTextures.push(contactShadowTex);
  }

  const root = new THREE.Group();
  root.name = 'station-05-act5-props';
  root.position.set(anchorX, 0, anchorZ);
  root.rotation.y = opts.rotationY ?? DEFAULT_ROT_Y;

  // ---------------------------------------------------------------------------
  // 1. Messy Tactile 3-Envelope Stack (2 askew vintage kraft/cream sealed letters
  //    underneath + main striped hinged Airmail Envelope right on top!)
  // ---------------------------------------------------------------------------
  const mailStackGroup = new THREE.Group();
  mailStackGroup.name = 'act5-mail-stack-under-group';
  root.add(mailStackGroup);

  const kraftTex = createUnderEnvelopeTexture(THREE, 'kraft');
  const creamTex = createUnderEnvelopeTexture(THREE, 'cream');
  ownedTextures.push(kraftTex, creamTex);

  const underShadowMat = new THREE.MeshBasicMaterial({
    map: contactShadowTex,
    color: 0x090604,
    transparent: true,
    opacity: 0.76,
    depthWrite: false,
  });

  // Envelope #1 (Bottom): vintage sealed kraft letter, tilted +0.21 rad
  const kraftGroup = new THREE.Group();
  kraftGroup.name = 'act5-under-envelope-kraft';
  kraftGroup.position.set(0.16, TABLE_Y, -0.10);
  kraftGroup.rotation.y = 0.21;
  const kraftShadow = new THREE.Mesh(new THREE.PlaneGeometry(2.14, 1.54), underShadowMat);
  kraftShadow.rotation.x = -Math.PI / 2;
  kraftShadow.position.set(0.02, -0.008, 0.025);
  kraftShadow.renderOrder = 0;
  const kraftSideMat = new THREE.MeshStandardMaterial({ color: 0xA8885F, roughness: 0.94, metalness: 0.0 });
  const kraftTopMat = new THREE.MeshStandardMaterial({ map: kraftTex, roughness: 0.92, metalness: 0.0 });
  const kraftMesh = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.018, 1.32), [
    kraftSideMat, kraftSideMat, kraftTopMat, kraftSideMat, kraftSideMat, kraftSideMat,
  ]);
  kraftMesh.position.set(0, 0.009, 0);
  kraftMesh.userData = { propId: 'contact', part: 'envelope', layer: 'kraft' };
  kraftGroup.add(kraftShadow, kraftMesh);
  mailStackGroup.add(kraftGroup);

  // Envelope #2 (Middle): slightly askew vintage cream archive letter, tilted -0.32 rad
  const creamGroup = new THREE.Group();
  creamGroup.name = 'act5-under-envelope-cream';
  creamGroup.position.set(-0.14, TABLE_Y + 0.018, 0.16);
  creamGroup.rotation.y = -0.32;
  const creamShadow = new THREE.Mesh(new THREE.PlaneGeometry(2.06, 1.48), underShadowMat);
  creamShadow.rotation.x = -Math.PI / 2;
  creamShadow.position.set(0.02, -0.006, 0.022);
  creamShadow.renderOrder = 1;
  const creamSideMat = new THREE.MeshStandardMaterial({ color: 0xD2C6AE, roughness: 0.92, metalness: 0.0 });
  const creamTopMat = new THREE.MeshStandardMaterial({ map: creamTex, roughness: 0.90, metalness: 0.0 });
  const creamMesh = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.018, 1.26), [
    creamSideMat, creamSideMat, creamTopMat, creamSideMat, creamSideMat, creamSideMat,
  ]);
  creamMesh.position.set(0, 0.009, 0);
  creamMesh.userData = { propId: 'contact', part: 'envelope', layer: 'cream' };
  creamGroup.add(creamShadow, creamMesh);
  mailStackGroup.add(creamGroup);

  // Envelope #3 (Top): Main Striped Hinged Airmail Envelope (tilted ENV_ROT_Y = -0.18 rad!)
  const envTiltGroup = new THREE.Group();
  envTiltGroup.name = 'act5-envelope-tilt-group';
  envTiltGroup.position.y = STACK_BASE_ELEV;
  envTiltGroup.rotation.y = envRotY;
  root.add(envTiltGroup);

  const nudgeGroup = new THREE.Group();
  nudgeGroup.name = 'act5-envelope-nudge-group';
  envTiltGroup.add(nudgeGroup);

  const envShadowMat = new THREE.MeshBasicMaterial({
    map: contactShadowTex,
    color: 0x090604,
    transparent: true,
    opacity: 0.56,
    depthWrite: false,
  });
  const envShadowMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(ENV_W + 0.24, ENV_D + 0.24),
    envShadowMat
  );
  envShadowMesh.rotation.x = -Math.PI / 2;
  envShadowMesh.position.set(0.02, TABLE_Y - 0.004, 0.022);
  envShadowMesh.renderOrder = 2;
  nudgeGroup.add(envShadowMesh);

  const envBackMat = new THREE.MeshStandardMaterial({ color: 0xe6decb, roughness: 0.92, metalness: 0.0 });
  const envBackMesh = new THREE.Mesh(new THREE.BoxGeometry(ENV_W, 0.008, ENV_D), envBackMat);
  envBackMesh.position.set(0, TABLE_Y + 0.004, 0);
  envBackMesh.name = 'airmail-envelope-back';
  envBackMesh.userData = { propId: 'contact', part: 'envelope' };
  nudgeGroup.add(envBackMesh);

  const rimSideMat = new THREE.MeshStandardMaterial({ color: 0xebe3d2, roughness: 0.90, metalness: 0.0 });
  const leftRim = new THREE.Mesh(new THREE.BoxGeometry(0.022, ENV_T - 0.008, ENV_D), rimSideMat);
  leftRim.position.set(-ENV_W / 2 + 0.011, TABLE_Y + 0.008 + (ENV_T - 0.008) / 2, 0);
  const rightRim = new THREE.Mesh(new THREE.BoxGeometry(0.022, ENV_T - 0.008, ENV_D), rimSideMat);
  rightRim.position.set(ENV_W / 2 - 0.011, TABLE_Y + 0.008 + (ENV_T - 0.008) / 2, 0);
  const bottomRim = new THREE.Mesh(new THREE.BoxGeometry(ENV_W, ENV_T - 0.008, 0.022), rimSideMat);
  bottomRim.position.set(0, TABLE_Y + 0.008 + (ENV_T - 0.008) / 2, ENV_D / 2 - 0.011);
  nudgeGroup.add(leftRim, rightRim, bottomRim);

  // 100% 3D 1024x686 Envelope Open Stationery Face
  const airmailFrontBundle = createAirmailFrontBundle(THREE, maxAniso);
  ownedTextures.push(airmailFrontBundle.tex);

  const envTopFaceMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: airmailFrontBundle.tex,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: airmailFrontBundle.tex,
    emissiveIntensity: 0.30,
    roughness: 0.90,
    metalness: 0.0,
  });

  const envBodyMesh = new THREE.Mesh(new THREE.BoxGeometry(ENV_W, 0.004, ENV_D), [
    rimSideMat,
    rimSideMat,
    envTopFaceMat, // +Y face
    envBackMat,
    rimSideMat,
    rimSideMat,
  ]);
  envBodyMesh.position.set(0, TABLE_Y + ENV_T - 0.002, 0);
  envBodyMesh.name = 'airmail-envelope-body';
  envBodyMesh.userData = { propId: 'contact', part: 'envelope' };
  nudgeGroup.add(envBodyMesh);

  // Hinged Triangular Top Flap joined at z = -ENV_D / 2 (hinges toward +X_world!)
  const flapPivot = new THREE.Group();
  flapPivot.name = 'airmail-flap-pivot';
  flapPivot.position.set(0, TABLE_Y + ENV_T + 0.002, -ENV_D / 2);
  nudgeGroup.add(flapPivot);

  const flapOuterTex = createFlapOuterTexture(THREE);
  const flapInnerTex = createFlapInnerTexture(THREE);
  ownedTextures.push(flapOuterTex, flapInnerTex);

  const flapOuterInfo = createTriangularFlapGeometry(THREE, ENV_W - 0.016, FLAP_LEN);
  const flapOuterMat = new THREE.MeshStandardMaterial({
    map: flapOuterTex,
    roughness: 0.88,
    metalness: 0.0,
    side: THREE.FrontSide,
  });
  const flapInnerMat = new THREE.MeshStandardMaterial({
    map: flapInnerTex,
    roughness: 0.90,
    metalness: 0.0,
    side: THREE.BackSide,
  });

  const flapMesh = new THREE.Mesh(flapOuterInfo.geo, flapOuterMat);
  flapMesh.name = 'airmail-flap-outer';
  flapMesh.userData = { propId: 'contact', part: 'envelope' };

  const flapInnerMesh = new THREE.Mesh(flapOuterInfo.geo, flapInnerMat);
  flapInnerMesh.name = 'airmail-flap-inner';
  flapInnerMesh.position.y = -0.0012;
  flapInnerMesh.userData = { propId: 'contact', part: 'envelope' };

  flapPivot.add(flapMesh, flapInnerMesh);

  const envelopeClickMeshes = [envBodyMesh, flapMesh, flapInnerMesh, envBackMesh, kraftMesh, creamMesh];

  // ---------------------------------------------------------------------------
  // 2. True Nested 3D 4-Quadrant Quarter-Fold Big Readable Résumé (2.28 x 2.96)
  // ---------------------------------------------------------------------------
  const resumeContainer = new THREE.Group();
  resumeContainer.name = 'act5-quarter-fold-resume';
  resumeContainer.visible = false;
  root.add(resumeContainer);

  const resumeShadowMat = new THREE.MeshBasicMaterial({
    map: contactShadowTex,
    color: 0x090604,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
  });
  const resumeShadowMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), resumeShadowMat);
  resumeShadowMesh.rotation.x = -Math.PI / 2;
  resumeShadowMesh.position.set(RESUME_CENTER_LOCAL_X + 0.025, TABLE_Y - 0.008, RESUME_CENTER_LOCAL_Z + 0.03);
  resumeShadowMesh.renderOrder = 1;
  resumeShadowMesh.visible = false;
  root.add(resumeShadowMesh);

  const resumeFlat = new THREE.Group();
  resumeFlat.rotation.x = -Math.PI / 2;
  resumeContainer.add(resumeFlat);

  const resumeBundle = createResumeCanvasBundle(THREE, maxAniso);
  const cottonBackTex = createCottonPaperBackTexture(THREE);
  ownedTextures.push(resumeBundle.tex, cottonBackTex);

  const resumeFrontMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: resumeBundle.tex,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: resumeBundle.tex,
    emissiveIntensity: 0.30,
    roughness: 0.90,
    metalness: 0.0,
    side: THREE.FrontSide,
  });
  const cottonBackMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: cottonBackTex,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: cottonBackTex,
    emissiveIntensity: 0.20,
    roughness: 0.92,
    metalness: 0.0,
    side: THREE.BackSide,
  });

  function buildQuadrantLeaf(name, uMin, uMax, vMin, vMax, offsetX, offsetY) {
    const leafGroup = new THREE.Group();
    leafGroup.name = name;
    const frontGeo = createQuadrantGeometry(THREE, uMin, uMax, vMin, vMax);
    const backGeo = createQuadrantGeometry(THREE, 0, 1, 0, 1);

    const frontMesh = new THREE.Mesh(frontGeo, resumeFrontMat);
    frontMesh.position.set(offsetX, offsetY, 0.0005);
    frontMesh.name = `${name}-front`;
    frontMesh.userData = { propId: 'contact', part: 'resume', quadrant: name };

    const backMesh = new THREE.Mesh(backGeo, cottonBackMat);
    backMesh.position.set(offsetX, offsetY, -0.0005);
    backMesh.name = `${name}-back`;
    backMesh.userData = { propId: 'contact', part: 'resume', quadrant: name };

    leafGroup.add(frontMesh, backMesh);
    return { group: leafGroup, frontMesh, backMesh };
  }

  const qTL = buildQuadrantLeaf('q-tl', 0, 0.5, 0.5, 1, -QW * 0.5, QH * 0.5);
  resumeFlat.add(qTL.group);

  const bottomLeftPivot = new THREE.Group();
  bottomLeftPivot.name = 'resume-bottom-left-pivot';
  bottomLeftPivot.position.set(0, 0, 0.0025);
  resumeFlat.add(bottomLeftPivot);

  const qBL = buildQuadrantLeaf('q-bl', 0, 0.5, 0, 0.5, -QW * 0.5, -QH * 0.5);
  bottomLeftPivot.add(qBL.group);

  const rightLeafPivot = new THREE.Group();
  rightLeafPivot.name = 'resume-right-leaf-pivot';
  rightLeafPivot.position.set(0, 0, 0.012);
  resumeFlat.add(rightLeafPivot);

  const qTR = buildQuadrantLeaf('q-tr', 0.5, 1, 0.5, 1, QW * 0.5, QH * 0.5);
  rightLeafPivot.add(qTR.group);

  const bottomRightPivot = new THREE.Group();
  bottomRightPivot.name = 'resume-bottom-right-pivot';
  bottomRightPivot.position.set(0, 0, 0.0025);
  rightLeafPivot.add(bottomRightPivot);

  const qBR = buildQuadrantLeaf('q-br', 0.5, 1, 0, 0.5, QW * 0.5, -QH * 0.5);
  bottomRightPivot.add(qBR.group);

  const resumeClickMeshes = [
    qTL.frontMesh, qTL.backMesh,
    qTR.frontMesh, qTR.backMesh,
    qBL.frontMesh, qBL.backMesh,
    qBR.frontMesh, qBR.backMesh,
  ];

  // Load crisp real 2048px Résumé WebP asynchronously off-path
  let disposed = false;
  let textureLoaded = false;
  const resumeImg = new Image();
  resumeImg.decoding = 'async';
  resumeImg.onload = () => {
    if (disposed) return;
    resumeBundle.paintLoadedImage(resumeImg);
    textureLoaded = true;
    onDirty?.();
  };
  resumeImg.src = resumePreviewUrl;

  // ---------------------------------------------------------------------------
  // State Machine
  // ---------------------------------------------------------------------------
  let envelopeOpen = false;
  let flapProgress = 0;
  let flapTarget = 0;
  let flapPassed90 = false;
  let peekDelayElapsedMs = 0;

  let resumeStage = 'hidden';
  let resumeTarget = 'hidden';
  let resumePeekProgress = 0;
  let slideProgress = 0;
  let unfoldXProgress = 0;
  let unfoldYProgress = 0;
  let resumeHalfWidthBeforeX = QW;

  let emailCopied = false;
  let copyIconHovered = false;
  let resumePanProgress = 0;
  let textureVersion = 1;
  let nudgeElapsedMs = -1;
  let refoldResolvers = [];

  function resolveRefoldWaiters() {
    if (refoldResolvers.length === 0) return;
    const list = refoldResolvers;
    refoldResolvers = [];
    list.forEach((fn) => fn());
  }

  if (typeof document !== 'undefined' && document.fonts?.ready) {
    document.fonts.ready
      .then(() => {
        if (disposed) return;
        airmailFrontBundle.paint(emailCopied, copyIconHovered);
        if (!textureLoaded) resumeBundle.paintPlaceholder();
        onDirty?.();
      })
      .catch(() => {});
  }

  function emitStateChange() {
    onStateChange?.(getDebugState());
  }

  function applyFlapPose() {
    const t = clamp01(flapProgress);
    const eased = easeOutCubic(t);
    const angleRad = -(eased * FLAP_MAX_OPEN_DEG * Math.PI) / 180;
    flapPivot.rotation.x = angleRad;
    flapPivot.position.y = lerp(TABLE_Y + ENV_T + 0.002, TABLE_Y + 0.006, eased);
    updateFlapGravityCurve(flapOuterInfo, eased);
  }

  function applyResumePose() {
    const peekT = easeOutCubic(resumePeekProgress);
    const slideT = easeInOutCubic(slideProgress);
    const uxT = easeInOutCubic(unfoldXProgress);
    const uyT = easeInOutCubic(unfoldYProgress);

    const visible = resumeStage !== 'hidden' || resumePeekProgress > 0.01 || slideProgress > 0.01;
    resumeContainer.visible = visible;

    const xAngleRad = -((1 - uxT) * FOLD_MESH_CLOSED_DEG * Math.PI) / 180;
    const yAngleRad = -((1 - uyT) * FOLD_MESH_CLOSED_DEG * Math.PI) / 180;

    rightLeafPivot.rotation.y = xAngleRad;
    rightLeafPivot.position.z = lerp(0.013, 0.0, uxT);

    bottomLeftPivot.rotation.x = yAngleRad;
    bottomLeftPivot.position.z = lerp(0.002, 0.0, uyT);

    bottomRightPivot.rotation.x = yAngleRad;
    bottomRightPivot.position.z = lerp(0.002, 0.0, uyT);

    const rotY = lerp(Math.PI / 2, 0, slideT);
    const pocketCenterX = 0;
    const pocketCenterZ = lerp(0.02, -0.42, peekT);
    const unfoldPacketCenterX = RESUME_LEFT_LOCAL_X + QW * 0.5;
    const unfoldPacketCenterZ = RESUME_TOP_LOCAL_Z + QH * 0.5;

    const curPacketCenterX = lerp(pocketCenterX, unfoldPacketCenterX, slideT);
    const curPacketCenterZ = lerp(pocketCenterZ, unfoldPacketCenterZ, slideT);

    const pocketY = TABLE_Y + STACK_BASE_ELEV + 0.010;
    const tableY = TABLE_Y + 0.004;
    const slideArcLift = Math.sin(Math.PI * slideT) * 0.085;
    const curY = lerp(pocketY, tableY, slideT) + slideArcLift;

    const offX = -QW * 0.5;
    const offZ = -QH * 0.5;
    const cosR = Math.cos(rotY);
    const sinR = Math.sin(rotY);
    const rotOffX = offX * cosR + offZ * sinR;
    const rotOffZ = -offX * sinR + offZ * cosR;

    resumeContainer.position.set(
      curPacketCenterX - rotOffX,
      curY,
      curPacketCenterZ - rotOffZ
    );
    resumeContainer.rotation.y = rotY;

    const shadowFade = clamp01((slideT - 0.35) / 0.65);
    resumeShadowMesh.visible = visible && shadowFade > 0.01;
    if (resumeShadowMesh.visible) {
      const curW = lerp(QW, RESUME_W, uxT);
      const curH = lerp(QH, RESUME_H, uyT);
      resumeShadowMesh.scale.set(curW + 0.24, curH + 0.24, 1);
      resumeShadowMesh.position.set(
        lerp(curPacketCenterX, RESUME_LEFT_LOCAL_X + curW * 0.5, shadowFade) + 0.025,
        TABLE_Y - 0.008,
        lerp(curPacketCenterZ, RESUME_TOP_LOCAL_Z + curH * 0.5, shadowFade) + 0.03
      );
      resumeShadowMat.opacity = 0.64 * shadowFade * (1 - slideArcLift * 3.2);
    }
  }

  // ---------------------------------------------------------------------------
  // UV Hit-Testing & World-Space Hit-Rects for Open 3D Stationery
  // ---------------------------------------------------------------------------
  function matchUvRect(uv, r) {
    return Boolean(uv && uv.x >= r.uMin && uv.x <= r.uMax && uv.y >= r.vMin && uv.y <= r.vMax);
  }

  function envUvToWorldCorners(r) {
    root.updateMatrixWorld(true);
    const y = TABLE_Y + ENV_T + 0.002;
    const x0 = (r.uMin - 0.5) * ENV_W;
    const x1 = (r.uMax - 0.5) * ENV_W;
    const zTop = (0.5 - r.vMax) * ENV_D;
    const zBot = (0.5 - r.vMin) * ENV_D;
    return [
      envTiltGroup.localToWorld(new THREE.Vector3(x0, y, zTop)),
      envTiltGroup.localToWorld(new THREE.Vector3(x1, y, zTop)),
      envTiltGroup.localToWorld(new THREE.Vector3(x1, y, zBot)),
      envTiltGroup.localToWorld(new THREE.Vector3(x0, y, zBot)),
    ];
  }

  function getCopyIconUv() {
    return airmailFrontBundle.copyIconUv;
  }

  function getCopyIconScreenRect(camera, vw = 1440, vh = 900) {
    if (!camera) return null;
    const corners = envUvToWorldCorners(airmailFrontBundle.copyIconUv);
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    const tmp = new THREE.Vector3();
    for (let i = 0; i < 4; i++) {
      tmp.copy(corners[i]).project(camera);
      const sx = ((tmp.x + 1) * 0.5) * vw;
      const sy = ((-tmp.y + 1) * 0.5) * vh;
      if (sx < minX) minX = sx;
      if (sx > maxX) maxX = sx;
      if (sy < minY) minY = sy;
      if (sy > maxY) maxY = sy;
    }
    return {
      left: +minX.toFixed(1),
      top: +minY.toFixed(1),
      width: +(maxX - minX).toFixed(1),
      height: +(maxY - minY).toFixed(1),
      cx: +((minX + maxX) * 0.5).toFixed(1),
      cy: +((minY + maxY) * 0.5).toFixed(1),
    };
  }

  function getEnvelopeCenterWorld() {
    root.updateMatrixWorld(true);
    return envTiltGroup.localToWorld(new THREE.Vector3(0, TABLE_Y + ENV_T * 0.5, 0));
  }

  function setCopyIconHovered(hovered) {
    const next = Boolean(hovered);
    if (next === copyIconHovered) return false;
    copyIconHovered = next;
    airmailFrontBundle.paint(emailCopied, copyIconHovered);
    onDirty?.();
    return true;
  }

  function setHoverFromRaycast(hit) {
    if (!envelopeOpen || !hit || hit.object !== envBodyMesh || !hit.uv) {
      return setCopyIconHovered(false);
    }
    return setCopyIconHovered(matchUvRect(hit.uv, airmailFrontBundle.copyIconUv));
  }

  function handleRaycastClick(hit) {
    if (!hit || !hit.object) return null;
    const part = hit.object.userData?.part;

    if (part === 'resume' && resumeStage === 'peeking') {
      unfoldResume();
      return { handled: true, type: 'unfold-resume' };
    }

    if (part === 'envelope') {
      if (!envelopeOpen) {
        openEnvelope();
        return { handled: true, type: 'open-envelope' };
      }

      if (hit.object === envBodyMesh && hit.uv) {
        if (matchUvRect(hit.uv, airmailFrontBundle.copyUv)) {
          setEmailCopied(true);
          onCopyEmail?.();
          return { handled: true, type: 'copy-email', emailCopied: true };
        }
        if (matchUvRect(hit.uv, airmailFrontBundle.emailUv)) {
          onStationeryLink?.({ id: 'email', href: `mailto:${PROFILE.email}`, external: false });
          return { handled: true, type: 'email-mailto' };
        }
        for (let i = 0; i < airmailFrontBundle.stamps.length; i++) {
          const st = airmailFrontBundle.stamps[i];
          if (matchUvRect(hit.uv, st)) {
            onStationeryLink?.({ id: st.id, href: st.href, external: st.external });
            return { handled: true, type: 'stamp-link', id: st.id, href: st.href };
          }
        }
      }
    }
    return null;
  }

  function getInteractiveHitRects() {
    root.updateMatrixWorld(true);
    const out = [];

    if (!envelopeOpen) {
      out.push({
        id: 'act5-open-envelope',
        kind: 'button',
        label: 'Open Airmail Envelope',
        corners: envUvToWorldCorners({ uMin: 0.05, uMax: 0.95, vMin: 0.05, vMax: 0.95 }),
      });
      return out;
    }

    out.push({
      id: 'act5-email-mailto',
      kind: 'link',
      href: `mailto:${PROFILE.email}`,
      label: `Email ${PROFILE.email}`,
      corners: envUvToWorldCorners(airmailFrontBundle.emailUv),
    });

    out.push({
      id: 'act5-copy-email',
      kind: 'button',
      label: emailCopied ? 'Email copied' : 'Copy email address',
      corners: envUvToWorldCorners(airmailFrontBundle.copyUv),
    });

    airmailFrontBundle.stamps.forEach((st) => {
      out.push({
        id: st.hitId,
        kind: 'link',
        href: st.href,
        external: st.external,
        label: st.label,
        corners: envUvToWorldCorners(st),
      });
    });

    if (resumeStage === 'peeking') {
      const hw = QH * 0.5;
      const cz = -0.78;
      const y = TABLE_Y + 0.05;
      out.push({
        id: 'act5-resume-peek',
        kind: 'button',
        label: 'Pull out and unfold 3D Résumé',
        corners: [
          root.localToWorld(new THREE.Vector3(-hw, y, cz - 0.22)),
          root.localToWorld(new THREE.Vector3(hw, y, cz - 0.22)),
          root.localToWorld(new THREE.Vector3(hw, y, cz + 0.22)),
          root.localToWorld(new THREE.Vector3(-hw, y, cz + 0.22)),
        ],
      });
    }

    return out;
  }

  // ---------------------------------------------------------------------------
  // Public Control API
  // ---------------------------------------------------------------------------
  function openEnvelope({ instant = false } = {}) {
    envelopeOpen = true;
    flapTarget = 1;
    if (resumeTarget === 'hidden') {
      resumeTarget = 'peeking';
    }

    if (instant || isReducedMotion()) {
      flapProgress = 1;
      flapPassed90 = true;
      peekDelayElapsedMs = PEEK_DELAY_AFTER_90_MS;
      if (resumeStage === 'hidden') {
        resumePeekProgress = 1;
        resumeStage = 'peeking';
      }
      applyFlapPose();
      applyResumePose();
      emitStateChange();
      onDirty?.();
      return;
    }

    emitStateChange();
    onDirty?.();
  }

  function closeEnvelope({ instant = false } = {}) {
    envelopeOpen = false;
    flapTarget = 0;
    resumeTarget = 'hidden';

    if (instant || isReducedMotion()) {
      flapProgress = 0;
      flapPassed90 = false;
      peekDelayElapsedMs = 0;
      resumePeekProgress = 0;
      slideProgress = 0;
      unfoldXProgress = 0;
      unfoldYProgress = 0;
      resumeStage = 'hidden';
      applyFlapPose();
      applyResumePose();
      emitStateChange();
      onDirty?.();
      return;
    }

    emitStateChange();
    onDirty?.();
  }

  function unfoldResume({ instant = false } = {}) {
    resolveRefoldWaiters();
    envelopeOpen = true;
    flapTarget = 1;
    resumeTarget = 'unfolded';
    resumeHalfWidthBeforeX = QW;

    if (instant || isReducedMotion()) {
      flapProgress = 1;
      flapPassed90 = true;
      peekDelayElapsedMs = Math.max(peekDelayElapsedMs, PEEK_DELAY_AFTER_90_MS);
      resumePeekProgress = 1;
      slideProgress = 1;
      unfoldXProgress = 1;
      unfoldYProgress = 1;
      resumeStage = 'unfolded';
      applyFlapPose();
      applyResumePose();
      emitStateChange();
      onDirty?.();
      return;
    }

    if (flapProgress < 0.65) {
      flapProgress = 0.65;
      flapPassed90 = true;
    }
    peekDelayElapsedMs = Math.max(peekDelayElapsedMs, PEEK_DELAY_AFTER_90_MS);
    resumePeekProgress = 1;

    if (resumeStage === 'hidden' || resumeStage === 'peeking') {
      resumeStage = 'sliding';
    }
    applyFlapPose();
    applyResumePose();
    emitStateChange();
    onDirty?.();
  }

  function refoldResume({ instant = false } = {}) {
    envelopeOpen = true;
    flapTarget = 1;
    resumeTarget = 'peeking';

    if (instant || isReducedMotion()) {
      flapProgress = 1;
      flapPassed90 = true;
      peekDelayElapsedMs = Math.max(peekDelayElapsedMs, PEEK_DELAY_AFTER_90_MS);
      resumePeekProgress = 1;
      slideProgress = 0;
      unfoldXProgress = 0;
      unfoldYProgress = 0;
      resumeStage = 'peeking';
      applyFlapPose();
      applyResumePose();
      emitStateChange();
      resolveRefoldWaiters();
      onDirty?.();
      return;
    }

    if (resumeStage === 'unfolded' || resumeStage === 'unfoldY') {
      resumeStage = 'refoldY';
    } else if (resumeStage === 'unfoldX') {
      resumeStage = 'refoldX';
    } else if (resumeStage === 'sliding') {
      resumeStage = 'refoldSlide';
    }
    emitStateChange();
    onDirty?.();
  }

  function refoldSmooth() {
    resumePanProgress = 0;
    if (
      isReducedMotion() ||
      resumeStage === 'hidden' ||
      resumeStage === 'peeking' ||
      (unfoldYProgress <= 0 && unfoldXProgress <= 0 && slideProgress <= 0)
    ) {
      if (isReducedMotion() && resumeStage !== 'hidden' && resumeStage !== 'peeking') {
        refoldResume({ instant: true });
      }
      return Promise.resolve(resumeStage);
    }
    refoldResume({ instant: false });
    return new Promise((resolve) => {
      refoldResolvers.push(() => resolve(resumeStage));
    });
  }

  function isResumeOpenFn() {
    return (
      resumeStage === 'unfolded' ||
      resumeStage === 'unfoldY' ||
      resumeStage === 'unfoldX' ||
      resumeStage === 'sliding'
    );
  }

  function setResumePanProgress(p) {
    resumePanProgress = clamp01(Number(p) || 0);
    return resumePanProgress;
  }

  function panResumeBy(deltaPx) {
    if (!isResumeOpenFn()) {
      return { progress: resumePanProgress, clampedDelta: 0, atTop: false, atBottom: false };
    }
    const prev = resumePanProgress;
    const next = clamp01(prev + (Number(deltaPx) || 0) / DEFAULT_RESUME_PAN_SPAN_PX);
    resumePanProgress = next;
    onResumePanChange?.(resumePanProgress);
    onDirty?.();
    return {
      progress: resumePanProgress,
      clampedDelta: next - prev,
      atTop: resumePanProgress <= 0.015,
      atBottom: resumePanProgress >= 0.985,
    };
  }

  function closeResume(opts = {}) {
    resumePanProgress = 0;
    refoldResume(opts);
  }

  function setEmailCopied(copied) {
    const next = Boolean(copied);
    if (next === emailCopied) return;
    emailCopied = next;
    textureVersion += 1;
    airmailFrontBundle.paint(emailCopied, copyIconHovered);
    emitStateChange();
    onDirty?.();
  }

  function nudgeEnvelope() {
    if (isReducedMotion()) return;
    nudgeElapsedMs = 0;
    onDirty?.();
  }

  function setAnchor(x, z) {
    anchorX = Number(x) || 0;
    anchorZ = Number(z) || 0;
    root.position.set(anchorX, 0, anchorZ);
    onDirty?.();
  }

  // ---------------------------------------------------------------------------
  // Frame Update (0 FPS Idle Sleep When Settled)
  // ---------------------------------------------------------------------------
  function update(dt, nowMs) {
    void nowMs;
    const dtMs = Math.min(50, Math.max(1, (Number(dt) || 0.016) * 1000));
    const rm = isReducedMotion();
    let anyActive = false;
    let stageChanged = false;

    if (nudgeElapsedMs >= 0) {
      if (rm) {
        nudgeElapsedMs = -1;
        nudgeGroup.rotation.set(0, 0, 0);
        nudgeGroup.position.set(0, 0, 0);
      } else {
        nudgeElapsedMs += dtMs;
        if (nudgeElapsedMs >= NUDGE_MS) {
          nudgeElapsedMs = -1;
          nudgeGroup.rotation.set(0, 0, 0);
          nudgeGroup.position.set(0, 0, 0);
        } else {
          const u = nudgeElapsedMs / NUDGE_MS;
          const env = Math.sin(Math.PI * u);
          nudgeGroup.rotation.y = Math.sin(u * Math.PI * 4) * 0.045 * env;
          nudgeGroup.position.y = Math.sin(Math.PI * u) * 0.014;
          anyActive = true;
        }
      }
    }

    const canCloseFlap = flapTarget > 0.5 || (resumeStage === 'hidden' && resumePeekProgress <= 0.001);
    if (canCloseFlap && Math.abs(flapProgress - flapTarget) > 0.0005) {
      const dur = flapTarget > flapProgress ? FLAP_OPEN_MS : FLAP_CLOSE_MS;
      const step = rm ? 1 : dtMs / dur;
      if (flapTarget > flapProgress) flapProgress = Math.min(1, flapProgress + step);
      else flapProgress = Math.max(0, flapProgress - step);
      if (Math.abs(flapProgress - flapTarget) > 0.0005) anyActive = true;
    }

    const currentFlapDeg = -(easeOutCubic(flapProgress) * FLAP_MAX_OPEN_DEG);
    if (envelopeOpen && !flapPassed90 && Math.abs(currentFlapDeg) >= 90) {
      flapPassed90 = true;
      peekDelayElapsedMs = 0;
    }

    if (resumeTarget === 'peeking' || resumeTarget === 'unfolded') {
      if (resumeStage === 'hidden') {
        if (flapPassed90) {
          if (peekDelayElapsedMs < PEEK_DELAY_AFTER_90_MS) {
            peekDelayElapsedMs = rm
              ? PEEK_DELAY_AFTER_90_MS
              : Math.min(PEEK_DELAY_AFTER_90_MS, peekDelayElapsedMs + dtMs);
            anyActive = true;
          }
          if (peekDelayElapsedMs >= PEEK_DELAY_AFTER_90_MS) {
            resumePeekProgress = rm ? 1 : Math.min(1, resumePeekProgress + dtMs / PEEK_SLIDE_MS);
            if (resumePeekProgress >= 1) {
              resumePeekProgress = 1;
              resumeStage = resumeTarget === 'unfolded' ? 'sliding' : 'peeking';
              stageChanged = true;
            }
            anyActive = true;
          }
        } else if (envelopeOpen) {
          anyActive = true;
        }
      } else if (resumeStage === 'peeking') {
        if (resumePeekProgress < 1) {
          resumePeekProgress = rm ? 1 : Math.min(1, resumePeekProgress + dtMs / PEEK_SLIDE_MS);
          if (resumePeekProgress < 1) anyActive = true;
        }
        if (resumeTarget === 'unfolded' && resumePeekProgress >= 1) {
          resumeStage = 'sliding';
          stageChanged = true;
          anyActive = true;
        }
      } else if (resumeTarget === 'unfolded') {
        if (resumeStage === 'sliding') {
          slideProgress = rm ? 1 : Math.min(1, slideProgress + dtMs / SLIDE_OUT_MS);
          if (slideProgress >= 1) {
            slideProgress = 1;
            resumeHalfWidthBeforeX = QW;
            resumeStage = 'unfoldX';
            stageChanged = true;
          }
          anyActive = true;
        } else if (resumeStage === 'unfoldX') {
          unfoldXProgress = rm ? 1 : Math.min(1, unfoldXProgress + dtMs / UNFOLD_X_MS);
          if (unfoldXProgress >= 1) {
            unfoldXProgress = 1;
            resumeStage = 'unfoldY';
            stageChanged = true;
          }
          anyActive = true;
        } else if (resumeStage === 'unfoldY') {
          unfoldYProgress = rm ? 1 : Math.min(1, unfoldYProgress + dtMs / UNFOLD_Y_MS);
          if (unfoldYProgress >= 1) {
            unfoldYProgress = 1;
            resumeStage = 'unfolded';
            stageChanged = true;
          } else {
            anyActive = true;
          }
        }
      } else if (resumeTarget === 'peeking') {
        if (resumeStage === 'unfolded' || resumeStage === 'unfoldY' || resumeStage === 'refoldY') {
          if (resumeStage !== 'refoldY') {
            resumeStage = 'refoldY';
            stageChanged = true;
          }
          unfoldYProgress = rm ? 0 : Math.max(0, unfoldYProgress - dtMs / REFOLD_Y_MS);
          if (unfoldYProgress <= 0) {
            unfoldYProgress = 0;
            resumeStage = unfoldXProgress > 0 ? 'refoldX' : slideProgress > 0 ? 'refoldSlide' : 'peeking';
            stageChanged = true;
          }
          anyActive = true;
        } else if (resumeStage === 'unfoldX' || resumeStage === 'refoldX') {
          if (resumeStage !== 'refoldX') {
            resumeStage = 'refoldX';
            stageChanged = true;
          }
          unfoldXProgress = rm ? 0 : Math.max(0, unfoldXProgress - dtMs / REFOLD_X_MS);
          if (unfoldXProgress <= 0) {
            unfoldXProgress = 0;
            resumeStage = slideProgress > 0 ? 'refoldSlide' : 'peeking';
            stageChanged = true;
          }
          anyActive = true;
        } else if (resumeStage === 'sliding' || resumeStage === 'refoldSlide') {
          if (resumeStage !== 'refoldSlide') {
            resumeStage = 'refoldSlide';
            stageChanged = true;
          }
          slideProgress = rm ? 0 : Math.max(0, slideProgress - dtMs / REFOLD_SLIDE_MS);
          if (slideProgress <= 0) {
            slideProgress = 0;
            resumeStage = 'peeking';
            stageChanged = true;
            resolveRefoldWaiters();
          } else {
            anyActive = true;
          }
        }
      }
    } else if (resumeTarget === 'hidden') {
      if (unfoldYProgress > 0) {
        unfoldYProgress = rm ? 0 : Math.max(0, unfoldYProgress - dtMs / REFOLD_Y_MS);
        if (resumeStage !== 'refoldY') stageChanged = true;
        resumeStage = 'refoldY';
        anyActive = true;
      } else if (unfoldXProgress > 0) {
        unfoldXProgress = rm ? 0 : Math.max(0, unfoldXProgress - dtMs / REFOLD_X_MS);
        if (resumeStage !== 'refoldX') stageChanged = true;
        resumeStage = 'refoldX';
        anyActive = true;
      } else if (slideProgress > 0) {
        slideProgress = rm ? 0 : Math.max(0, slideProgress - dtMs / REFOLD_SLIDE_MS);
        if (resumeStage !== 'refoldSlide') stageChanged = true;
        resumeStage = 'refoldSlide';
        anyActive = true;
      } else if (resumePeekProgress > 0) {
        resumePeekProgress = rm ? 0 : Math.max(0, resumePeekProgress - dtMs / PEEK_SLIDE_MS);
        if (resumePeekProgress <= 0) {
          resumePeekProgress = 0;
          resumeStage = 'hidden';
          flapPassed90 = false;
          peekDelayElapsedMs = 0;
          stageChanged = true;
          resolveRefoldWaiters();
        }
        anyActive = true;
      } else if (resumeStage !== 'hidden') {
        resumeStage = 'hidden';
        stageChanged = true;
        resolveRefoldWaiters();
      }
    }

    applyFlapPose();
    applyResumePose();

    if (stageChanged) emitStateChange();
    return anyActive;
  }

  // ---------------------------------------------------------------------------
  // True World-Space Query Helpers (Uses root.localToWorld to Respect rotY = -PI/2!)
  // ---------------------------------------------------------------------------
  function getResumePeekBadgeWorldPos() {
    root.updateMatrixWorld(true);
    return envTiltGroup.localToWorld(new THREE.Vector3(0, TABLE_Y + 0.08, -0.84));
  }

  function resumeWorldBounds() {
    root.updateMatrixWorld(true);
    const p1 = root.localToWorld(new THREE.Vector3(RESUME_LEFT_LOCAL_X, TABLE_Y, RESUME_TOP_LOCAL_Z));
    const p2 = root.localToWorld(new THREE.Vector3(RESUME_LEFT_LOCAL_X + RESUME_W, TABLE_Y, RESUME_TOP_LOCAL_Z + RESUME_H));
    const center = root.localToWorld(new THREE.Vector3(RESUME_CENTER_LOCAL_X, TABLE_Y, RESUME_CENTER_LOCAL_Z));
    const upperCenter = root.localToWorld(new THREE.Vector3(RESUME_CENTER_LOCAL_X, TABLE_Y, RESUME_TOP_LOCAL_Z + QH * 0.5));
    return {
      minX: Math.min(p1.x, p2.x),
      maxX: Math.max(p1.x, p2.x),
      minZ: Math.min(p1.z, p2.z),
      maxZ: Math.max(p1.z, p2.z),
      centerX: center.x,
      centerZ: center.z,
      upperCenterX: upperCenter.x,
      upperCenterZ: upperCenter.z,
      width: RESUME_W,
      height: RESUME_H,
      envelopeCenterX: anchorX,
      envelopeCenterZ: anchorZ,
      envelopeWidth: ENV_W,
      envelopeDepth: ENV_D,
    };
  }

  function getResumeProjectedCorners() {
    root.updateMatrixWorld(true);
    const uxT = easeInOutCubic(unfoldXProgress);
    const uyT = easeInOutCubic(unfoldYProgress);
    const curW = lerp(QW, RESUME_W, uxT);
    const curH = lerp(QH, RESUME_H, uyT);
    const y = TABLE_Y + 0.014;

    if (resumeStage === 'hidden' || resumeStage === 'peeking') {
      const hw = QH * 0.5;
      const hd = QW * 0.5;
      const cz = lerp(0.02, -0.42, easeOutCubic(resumePeekProgress));
      return [
        root.localToWorld(new THREE.Vector3(-hw, y, cz - hd)),
        root.localToWorld(new THREE.Vector3(hw, y, cz - hd)),
        root.localToWorld(new THREE.Vector3(hw, y, cz + hd)),
        root.localToWorld(new THREE.Vector3(-hw, y, cz + hd)),
      ];
    }

    const minX = RESUME_LEFT_LOCAL_X;
    const maxX = minX + curW;
    const minZ = RESUME_TOP_LOCAL_Z;
    const maxZ = minZ + curH;
    return [
      root.localToWorld(new THREE.Vector3(minX, y, minZ)),
      root.localToWorld(new THREE.Vector3(maxX, y, minZ)),
      root.localToWorld(new THREE.Vector3(maxX, y, maxZ)),
      root.localToWorld(new THREE.Vector3(minX, y, maxZ)),
    ];
  }

  function getDebugState() {
    const uxT = easeInOutCubic(unfoldXProgress);
    const uyT = easeInOutCubic(unfoldYProgress);
    const flapAngleDeg = +(-easeOutCubic(flapProgress) * FLAP_MAX_OPEN_DEG).toFixed(2);
    const unfoldXDeg = +(-(1 - uxT) * FOLD_MAX_DEG).toFixed(2);
    const unfoldYDeg = +((1 - uyT) * FOLD_MAX_DEG).toFixed(2);
    const rb = resumeWorldBounds();

    return {
      envelopeOpen,
      envRotY,
      envelopeRotY: envRotY,
      envelopeStackCount: 3,
      mailStackLayers: ['kraft', 'cream', 'airmail'],
      flapAngleDeg,
      resumeStage,
      isResumeOpen: isResumeOpenFn(),
      resumePanProgress: +resumePanProgress.toFixed(4),
      isAtResumeBottom: isResumeOpenFn() && resumePanProgress >= 0.985,
      isAtResumeTop: isResumeOpenFn() && resumePanProgress <= 0.015,
      resumePeekProgress: +resumePeekProgress.toFixed(4),
      peekDelayElapsedMs: Math.round(peekDelayElapsedMs),
      unfoldXDeg,
      unfoldYDeg,
      resumeHalfWidthBeforeX: +resumeHalfWidthBeforeX.toFixed(4),
      resumeFullWidth: RESUME_W,
      resumeFullHeight: RESUME_H,
      resumeCenterWorld: { x: +rb.centerX.toFixed(4), z: +rb.centerZ.toFixed(4) },
      copyIconUv: airmailFrontBundle.copyIconUv,
      copyIconHovered,
      emailCopied,
      postmarkStamped: emailCopied,
      textureVersion,
      textureLoaded,
    };
  }

  function dispose() {
    disposed = true;
    resumeImg.onload = null;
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

  applyFlapPose();
  applyResumePose();

  return {
    group: root,
    envTiltGroup,
    envRotY,
    envelopeClickMeshes,
    resumeClickMeshes,
    get isResumeOpen() { return isResumeOpenFn(); },
    get resumePanProgress() { return resumePanProgress; },
    get isAtResumeBottom() { return isResumeOpenFn() && resumePanProgress >= 0.985; },
    get isAtResumeTop() { return isResumeOpenFn() && resumePanProgress <= 0.015; },
    getEnvelopeCenterWorld,
    getCopyIconUv,
    getCopyIconScreenRect,
    setCopyIconHovered,
    setHoverFromRaycast,
    panResumeBy,
    setResumePanProgress,
    closeResume,
    getResumePeekBadgeWorldPos,
    resumeWorldBounds,
    getResumeProjectedCorners,
    handleRaycastClick,
    getInteractiveHitRects,
    setAnchor,
    openEnvelope,
    closeEnvelope,
    unfoldResume,
    refoldResume,
    refoldSmooth,
    setEmailCopied,
    nudgeEnvelope,
    mailStackMeshes: [kraftMesh, creamMesh, envBodyMesh],
    getMailStackObb: () => ({
      cx: anchorX,
      cz: anchorZ,
      halfX: 0.78, // along world X (~ENV_D/2 + askew slack)
      halfZ: 1.08, // along world Z (~ENV_W/2 + askew slack)
      rotY: envRotY,
    }),
    update,
    getDebugState,
    dispose,
  };
}
