// Station 05 — Real 3D Striped Hinged Airmail Envelope + True Nested 3D 4-Quadrant Quarter-Fold Big Résumé.
// Pure zero-build vanilla ES module taking `THREE` as first argument.
// ZERO HTML <img> overlay for the Résumé (2048px anisotropic crisp CanvasTexture directly on 4-quadrant 3D mesh).
// Zero external CDNs, zero dynamic shadow maps (baked contact shadows only), 0 FPS idle sleep when settled.

const TABLE_Y = 0.012;

// Striped airmail envelope dimensions
const ENV_W = 1.85;
const ENV_D = 1.24;
const ENV_T = 0.032;
const FLAP_LEN = 0.56;
const FLAP_MAX_OPEN_DEG = 176; // Swings 0 deg -> -176 deg onto walnut wood
const LETTER_INSET = 0.12;

// True nested 4-quadrant quarter-fold big readable Résumé dimensions
const RESUME_W = 2.28;
const RESUME_H = 2.96;
const QW = RESUME_W / 2; // 1.14
const QH = RESUME_H / 2; // 1.48
const RESUME_GAP_RIGHT = 0.36; // Exact gap between open envelope right edge and unfolded résumé left edge
const RESUME_LEFT_LOCAL_X = ENV_W / 2 + RESUME_GAP_RIGHT; // +1.285
const RESUME_CENTER_LOCAL_X = RESUME_LEFT_LOCAL_X + QW;   // +2.425
const RESUME_TOP_LOCAL_Z = -0.72; // Aligns upper half (1.48 tall) cleanly beside open envelope (-0.62..+0.62)
const RESUME_CENTER_LOCAL_Z = RESUME_TOP_LOCAL_Z + QH;    // +0.76

// Choreographed timings (ms)
const FLAP_OPEN_MS = 480;
const FLAP_CLOSE_MS = 420;
const PEEK_DELAY_AFTER_90_MS = 260;
const PEEK_SLIDE_MS = 340;
const SLIDE_OUT_MS = 360;
const UNFOLD_X_MS = 480;
const UNFOLD_Y_MS = 540;
const REFOLD_Y_MS = 380;
const REFOLD_X_MS = 360;
const REFOLD_SLIDE_MS = 320;
const NUDGE_MS = 260;

const FOLD_MAX_DEG = 178; // Reported debug angle convention
const FOLD_MESH_CLOSED_DEG = 179.85; // Tight physical crease thickness so 4-layer packet fits cleanly inside 0.032 envelope pocket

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
// Procedural Airmail Envelope, Flap & Cotton Back Textures
// =============================================================================

function createAirmailFrontBundle(THREE) {
  const W = 1024;
  const H = 686;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  function paint(emailCopied = false) {
    // Exact sRGB warm cream cotton stationery bed (#f7f2e6) — UNPRINTED inside the striped border!
    ctx.fillStyle = '#f7f2e6';
    ctx.fillRect(0, 0, W, H);

    // Subtle matte cotton paper tooth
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

    // Crisp red & cobalt blue diagonal perimeter airmail stripes (~0.098 world units wide -> 54px border)
    const border = 52;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, H);
    ctx.rect(border, border, W - border * 2, H - border * 2);
    ctx.clip('evenodd');

    ctx.fillStyle = '#f4ede0';
    ctx.fillRect(0, 0, W, H);

    const stripeW = 36;
    for (let x = -H; x < W + H; x += stripeW * 2) {
      ctx.fillStyle = '#b8322a';
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + stripeW * 0.72, 0);
      ctx.lineTo(x - H * 0.45 + stripeW * 0.72, H);
      ctx.lineTo(x - H * 0.45, H);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#1f4b8f';
      ctx.beginPath();
      ctx.moveTo(x + stripeW, 0);
      ctx.lineTo(x + stripeW * 1.72, 0);
      ctx.lineTo(x - H * 0.45 + stripeW * 1.72, H);
      ctx.lineTo(x - H * 0.45 + stripeW, H);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Inner hairline border framing the unprinted stationery bed
    ctx.strokeStyle = 'rgba(28, 30, 36, 0.18)';
    ctx.lineWidth = 2;
    ctx.strokeRect(border, border, W - border * 2, H - border * 2);

    // Very subtle back-seam envelope pocket throat shadow at top rim (never conflicts with HTML text)
    const throatG = ctx.createLinearGradient(0, border, 0, border + 28);
    throatG.addColorStop(0, 'rgba(64, 48, 32, 0.11)');
    throatG.addColorStop(1, 'rgba(64, 48, 32, 0.0)');
    ctx.fillStyle = throatG;
    ctx.fillRect(border + 1, border + 1, W - border * 2 - 2, 28);

    // Subtle envelope diagonal back-seam creases near bottom corners (kept ultra-light)
    ctx.strokeStyle = 'rgba(92, 74, 52, 0.075)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(border, H - border);
    ctx.lineTo(border + 86, H - border - 72);
    ctx.moveTo(W - border, H - border);
    ctx.lineTo(W - border - 86, H - border - 72);
    ctx.stroke();

    // Physical crimson/cobalt 'MANILA · COPIED ✓' ink postmark stamped onto envelope corner/border when copied
    if (emailCopied) {
      ctx.save();
      ctx.translate(W - 194, H - 62);
      ctx.rotate(-0.07);
      // Outer crimson/cobalt stamp rim
      ctx.fillStyle = 'rgba(247, 242, 230, 0.88)';
      ctx.fillRect(-132, -26, 264, 52);
      ctx.strokeStyle = '#b8322a';
      ctx.lineWidth = 3.5;
      ctx.strokeRect(-132, -26, 264, 52);
      ctx.strokeStyle = '#1f4b8f';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(-126, -20, 252, 40);

      // Wavy cancellation lines to the left
      ctx.strokeStyle = 'rgba(31, 75, 143, 0.52)';
      ctx.lineWidth = 2;
      for (let line = -10; line <= 10; line += 10) {
        ctx.beginPath();
        for (let sx = -182; sx <= -138; sx += 8) {
          const sy = line + Math.sin(sx * 0.28) * 2.5;
          if (sx === -182) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.stroke();
      }

      ctx.fillStyle = '#b8322a';
      ctx.font = '700 22px "IBM Plex Mono", Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('MANILA · COPIED ✓', 0, 1);
      ctx.restore();
    }

    tex.needsUpdate = true;
  }

  paint(false);
  return { tex, paint };
}

function createFlapOuterTexture(THREE) {
  const W = 512;
  const H = 256;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');

  // Warm cream cotton outer flap
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#f4ede0');
  g.addColorStop(0.65, '#f6f0e4');
  g.addColorStop(1, '#ebe2cf');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Subtle top airmail stripe hint along hinge shoulder
  const stripeW = 18;
  for (let x = -32; x < W + 32; x += stripeW * 2) {
    ctx.fillStyle = '#b8322a';
    ctx.fillRect(x, 0, stripeW * 0.72, 16);
    ctx.fillStyle = '#1f4b8f';
    ctx.fillRect(x + stripeW, 0, stripeW * 0.72, 16);
  }

  // Crisp red/blue accent line along triangular seam
  ctx.strokeStyle = 'rgba(31, 75, 143, 0.42)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(8, 16);
  ctx.lineTo(W / 2, H - 14);
  ctx.lineTo(W - 8, 16);
  ctx.stroke();

  // Embossed PAR AVION badge & circular Manila wax seal near tip (visible ONLY while envelope is closed!)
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

  // Subtle crimson airmail seal circle near flap apex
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

  // Refined warm cream with vintage cobalt-slate diagonal envelope security lining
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

  // Gummed V-edge highlight along outer triangle sides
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

function createCottonPaperBackTexture(THREE) {
  const s = 256;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d');

  // Warm cotton paper backface (#f2ebdc) — never mirrored text!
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

  // Subtle folded paper edge shade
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

function createResumeCanvasBundle(THREE, renderer) {
  const W = 1578; // Matches 2.28 / 2.96 aspect cleanly at 2048px height
  const H = 2048;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer && renderer.capabilities ? renderer.capabilities.getMaxAnisotropy() : 8;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;

  function drawQuarterFoldCreases() {
    // Realistic subtle vertical & horizontal center paper-fold crease shading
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

    // Subtle cotton paper edge border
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
    ctx.fillText('Jendrick A. Coniconde', 110, 120);

    ctx.fillStyle = '#4a5260';
    ctx.font = '600 26px "IBM Plex Mono", Consolas, monospace';
    ctx.fillText('BSIT · UI · FRONT-END · QA · SYSTEMS · MANILA', 110, 206);

    ctx.fillStyle = '#181a1f';
    ctx.fillRect(110, 258, W - 220, 4);

    // Crisp placeholder layout sections until WebP finishes decoding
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
    if (imgRatio > boxRatio) {
      dh = boxW / imgRatio;
    } else {
      dw = boxH * imgRatio;
    }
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
// Subdivided Hinged Triangular Flap Geometry (Zero Gap, Gravity Settle When Open)
// =============================================================================

function createTriangularFlapGeometry(THREE, width, length) {
  // 4-row subdivided triangle in local XZ plane:
  // row 0 at z = 0 (hinge joined tightly to z = -ENV_D / 2), row 4 at z = +length (apex)
  const rows = 4;
  const cols = 4;
  const positions = [];
  const uvs = [];
  const indices = [];
  const halfW = width * 0.5;

  for (let r = 0; r <= rows; r++) {
    const v = r / rows; // 0 at hinge, 1 at apex
    const z = v * length;
    // Slight beveled shoulder & blunt tip so triangle looks like real cut paper
    const rowHalfW = lerp(halfW, 0.035, v);
    for (let c = 0; c <= cols; c++) {
      const u = c / cols; // 0..1 across width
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
      // Front face (+Y normal when closed at rotation.x = 0)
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
  // At openT = 0 (closed): flat at y = 0.
  // Past 120 deg open: gently relaxes the flap apex downward in local +Y (which maps to -Y world at -176 deg!)
  // so the open flap lays peacefully flat on the walnut table BELOW the peeking Résumé packet!
  const pos = flapInfo.geo.attributes.position;
  const settle = clamp01((openT - 0.65) / 0.35);
  const settleEase = easeOutCubic(settle);
  const stride = flapInfo.cols + 1;

  for (let r = 0; r <= flapInfo.rows; r++) {
    const v = r / flapInfo.rows;
    // At rotation.x = -176 deg, local +Y points almost straight DOWN (-Y world).
    // Adding +0.044 * v^1.3 in local Y settles the outer tip cleanly onto y_world ~ 0.010!
    const localY = settleEase * 0.044 * Math.pow(v, 1.3);
    for (let c = 0; c <= flapInfo.cols; c++) {
      pos.setY(r * stride + c, localY);
    }
  }
  pos.needsUpdate = true;
  flapInfo.geo.computeVertexNormals();
}

// =============================================================================
// Quadrant Geometry Helper (Sub-UV Slice of Full Résumé Texture)
// =============================================================================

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
  const isReducedMotion = typeof opts.isReducedMotion === 'function' ? opts.isReducedMotion : () => false;
  const onDirty = typeof opts.onDirty === 'function' ? opts.onDirty : null;
  const onStateChange = typeof opts.onStateChange === 'function' ? opts.onStateChange : null;
  const resumePreviewUrl = opts.resumePreviewUrl || '/assets/resume/Jendrick_Coniconde_Resume-preview.webp';

  let anchorX = opts.anchorPos?.x ?? 4.60;
  let anchorZ = opts.anchorPos?.z ?? 6.40;

  const ownedTextures = [];
  let contactShadowTex = opts.contactShadowTex;
  if (!contactShadowTex) {
    contactShadowTex = createFallbackRectShadow(THREE);
    ownedTextures.push(contactShadowTex);
  }

  const root = new THREE.Group();
  root.name = 'station-05-act5-props';
  root.position.set(anchorX, 0, anchorZ);

  // ---------------------------------------------------------------------------
  // 1. Real 3D Striped Hinged Airmail Envelope (at local 0, 0, 0)
  // ---------------------------------------------------------------------------
  const nudgeGroup = new THREE.Group();
  nudgeGroup.name = 'act5-envelope-nudge-group';
  root.add(nudgeGroup);

  const envShadowMat = new THREE.MeshBasicMaterial({
    map: contactShadowTex,
    color: 0x090604,
    transparent: true,
    opacity: 0.74,
    depthWrite: false,
  });
  const envShadowMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(ENV_W + 0.30, ENV_D + 0.30),
    envShadowMat
  );
  envShadowMesh.rotation.x = -Math.PI / 2;
  envShadowMesh.position.set(0.02, TABLE_Y - 0.009, 0.022);
  envShadowMesh.renderOrder = 1;
  nudgeGroup.add(envShadowMesh);

  // Envelope back wall (y = TABLE_Y .. TABLE_Y + 0.008)
  const envBackMat = new THREE.MeshStandardMaterial({ color: 0xe6decb, roughness: 0.92, metalness: 0.0 });
  const envBackMesh = new THREE.Mesh(new THREE.BoxGeometry(ENV_W, 0.008, ENV_D), envBackMat);
  envBackMesh.position.set(0, TABLE_Y + 0.004, 0);
  envBackMesh.name = 'airmail-envelope-back';
  envBackMesh.userData = { propId: 'contact', part: 'envelope' };
  nudgeGroup.add(envBackMesh);

  // Left, right & bottom physical pocket rim walls enclosing the tucked folded Résumé packet
  const rimSideMat = new THREE.MeshStandardMaterial({ color: 0xebe3d2, roughness: 0.90, metalness: 0.0 });
  const leftRim = new THREE.Mesh(new THREE.BoxGeometry(0.022, ENV_T - 0.008, ENV_D), rimSideMat);
  leftRim.position.set(-ENV_W / 2 + 0.011, TABLE_Y + 0.008 + (ENV_T - 0.008) / 2, 0);
  const rightRim = new THREE.Mesh(new THREE.BoxGeometry(0.022, ENV_T - 0.008, ENV_D), rimSideMat);
  rightRim.position.set(ENV_W / 2 - 0.011, TABLE_Y + 0.008 + (ENV_T - 0.008) / 2, 0);
  const bottomRim = new THREE.Mesh(new THREE.BoxGeometry(ENV_W, ENV_T - 0.008, 0.022), rimSideMat);
  bottomRim.position.set(0, TABLE_Y + 0.008 + (ENV_T - 0.008) / 2, ENV_D / 2 - 0.011);
  nudgeGroup.add(leftRim, rightRim, bottomRim);

  // Envelope top front face (striped perimeter + unprinted blank cream inner stationery bed #f7f2e6)
  // Sits at y = TABLE_Y + ENV_T (0.044) so peeking Résumé at y = TABLE_Y + 0.016 slides genuinely OUT from inside!
  const airmailFrontBundle = createAirmailFrontBundle(THREE);
  ownedTextures.push(airmailFrontBundle.tex);

  const envTopFaceMat = new THREE.MeshBasicMaterial({
    map: airmailFrontBundle.tex,
    toneMapped: false,
  });
  // Top pocket front body sits cleanly at y = TABLE_Y + ENV_T - 0.004 .. TABLE_Y + ENV_T (0.040..0.044),
  // leaving real interior pocket clearance (0.020..0.039) for the peeking 4-layer folded Résumé packet!
  const envBodyMesh = new THREE.Mesh(new THREE.BoxGeometry(ENV_W, 0.004, ENV_D), [
    rimSideMat,
    rimSideMat,
    envTopFaceMat, // +Y face (striped rim + unprinted cream bed)
    envBackMat,
    rimSideMat,
    rimSideMat,
  ]);
  envBodyMesh.position.set(0, TABLE_Y + ENV_T - 0.002, 0);
  envBodyMesh.name = 'airmail-envelope-body';
  envBodyMesh.userData = { propId: 'contact', part: 'envelope' };
  nudgeGroup.add(envBodyMesh);

  // Real 3D Triangular Hinged Top Flap strictly joined at top edge z = -ENV_D / 2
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

  // letterCorners: [TL, TR, BR, BL] strictly inset 0.12 INSIDE the striped 3D envelope rim
  const letterHalfW = ENV_W / 2 - LETTER_INSET; // 0.805
  const letterHalfD = ENV_D / 2 - LETTER_INSET; // 0.50
  const letterY = TABLE_Y + ENV_T + 0.003;
  const lTL = new THREE.Object3D();
  const lTR = new THREE.Object3D();
  const lBR = new THREE.Object3D();
  const lBL = new THREE.Object3D();
  lTL.position.set(-letterHalfW, letterY, -letterHalfD);
  lTR.position.set(letterHalfW, letterY, -letterHalfD);
  lBR.position.set(letterHalfW, letterY, letterHalfD);
  lBL.position.set(-letterHalfW, letterY, letterHalfD);
  nudgeGroup.add(lTL, lTR, lBR, lBL);
  const letterCorners = [lTL, lTR, lBR, lBL];

  const envelopeClickMeshes = [envBodyMesh, flapMesh, flapInnerMesh, envBackMesh];

  // ---------------------------------------------------------------------------
  // 2. True Nested 3D 4-Quadrant Quarter-Fold Big Readable Résumé
  // ---------------------------------------------------------------------------
  const resumeContainer = new THREE.Group();
  resumeContainer.name = 'act5-quarter-fold-resume';
  resumeContainer.visible = false;
  root.add(resumeContainer);

  // Soft baked shadow beneath unfolded/sliding résumé on walnut wood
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

  // Flat-on-table frame for the nested 4-quadrant rig (origin at center fold cross of full 2.28 x 2.96 sheet):
  // Local +X = right, local +Y = screen UP (-Z world), local +Z = UP (+Y world)
  const resumeFlat = new THREE.Group();
  resumeFlat.rotation.x = -Math.PI / 2;
  resumeContainer.add(resumeFlat);

  const resumeBundle = createResumeCanvasBundle(THREE, opts.renderer);
  const cottonBackTex = createCottonPaperBackTexture(THREE);
  ownedTextures.push(resumeBundle.tex, cottonBackTex);

  const resumeFrontMat = new THREE.MeshBasicMaterial({
    map: resumeBundle.tex,
    toneMapped: false,
    side: THREE.FrontSide,
  });
  const cottonBackMat = new THREE.MeshBasicMaterial({
    map: cottonBackTex,
    toneMapped: false,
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

  // q-tl: static top-left quadrant (x: [-QW, 0], y: [0, +QH], UV u:[0,0.5], v:[0.5,1])
  const qTL = buildQuadrantLeaf('q-tl', 0, 0.5, 0.5, 1, -QW * 0.5, QH * 0.5);
  resumeFlat.add(qTL.group);

  // bottomLeftPivot: hinged at bottom edge of q-tl (y = 0) -> holds q-bl (UV u:[0,0.5], v:[0,0.5])
  const bottomLeftPivot = new THREE.Group();
  bottomLeftPivot.name = 'resume-bottom-left-pivot';
  bottomLeftPivot.position.set(0, 0, 0.0025);
  resumeFlat.add(bottomLeftPivot);

  const qBL = buildQuadrantLeaf('q-bl', 0, 0.5, 0, 0.5, -QW * 0.5, -QH * 0.5);
  bottomLeftPivot.add(qBL.group);

  // rightLeafPivot: hinged at right edge of q-tl (x = 0) -> folds on top (-178 deg -> 0 deg)
  const rightLeafPivot = new THREE.Group();
  rightLeafPivot.name = 'resume-right-leaf-pivot';
  rightLeafPivot.position.set(0, 0, 0.012);
  resumeFlat.add(rightLeafPivot);

  // q-tr: top-right quadrant (x: [0, +QW], y: [0, +QH], UV u:[0.5,1], v:[0.5,1])
  const qTR = buildQuadrantLeaf('q-tr', 0.5, 1, 0.5, 1, QW * 0.5, QH * 0.5);
  rightLeafPivot.add(qTR.group);

  // bottomRightPivot: hinged at bottom edge of q-tr (y = 0) -> holds q-br (UV u:[0.5,1], v:[0,0.5])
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

  // Load crisp real Résumé WebP asynchronously off-path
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
  let flapProgress = 0; // 0 = closed, 1 = open (-176 deg)
  let flapTarget = 0;
  let flapPassed90 = false;
  let peekDelayElapsedMs = 0;

  // resumeStage: 'hidden' | 'peeking' | 'sliding' | 'unfoldX' | 'unfoldY' | 'unfolded'
  let resumeStage = 'hidden';
  let resumeTarget = 'hidden'; // 'hidden' | 'peeking' | 'unfolded'
  let resumePeekProgress = 0;  // 0 = inside pocket, 1 = peeking ~32% above top rim
  let slideProgress = 0;       // 0 = peeking in pocket, 1 = resting at unfold origin right of envelope
  let unfoldXProgress = 0;     // 0 = -178 deg folded, 1 = 0 deg open horizontally (2.28 x 1.48)
  let unfoldYProgress = 0;     // 0 = +178 deg folded, 1 = 0 deg open vertically (2.28 x 2.96)
  let resumeHalfWidthBeforeX = QW; // Recorded as 1.14 before horizontal unfold

  let emailCopied = false;
  let nudgeElapsedMs = -1;

  function emitStateChange() {
    onStateChange?.(getDebugState());
  }

  function applyFlapPose() {
    const t = clamp01(flapProgress);
    const eased = easeOutCubic(t);
    const angleRad = -(eased * FLAP_MAX_OPEN_DEG * Math.PI) / 180;
    flapPivot.rotation.x = angleRad;
    // Smoothly seat hinge Y from top envelope face (closed) down onto back-wall plane (open, y = 0.018)
    // so open flap rests cleanly at y = 0.013..0.018 BELOW peeking Résumé packet (y = 0.022..0.038)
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

    // 1. Nested 4-quadrant fold angles (swing UP through +Z air above walnut wood — zero table clipping!)
    // Tight 179.85 deg physical fold keeps 4-layer packet thickness to 0.016 units so tucked portion
    // stays strictly underneath the front envelope face (y = 0.040..0.044) while peeking cleanly above open flap!
    const xAngleRad = -((1 - uxT) * FOLD_MESH_CLOSED_DEG * Math.PI) / 180;
    const yAngleRad = -((1 - uyT) * FOLD_MESH_CLOSED_DEG * Math.PI) / 180;

    rightLeafPivot.rotation.y = xAngleRad;
    // Spine thickness offset relaxes smoothly to 0 as right leaf opens flat (zero inter-layer Z-fighting!)
    rightLeafPivot.position.z = lerp(0.013, 0.0, uxT);

    bottomLeftPivot.rotation.x = yAngleRad;
    bottomLeftPivot.position.z = lerp(0.002, 0.0, uyT);

    bottomRightPivot.rotation.x = yAngleRad;
    bottomRightPivot.position.z = lerp(0.002, 0.0, uyT);

    // 2. Packet world transform:
    // Compact packet occupies q-tl footprint: x in [-QW, 0], localY in [0, +QH] (worldZ in [-QH, 0]).
    // So packet geometric center in resumeContainer local space is (-QW/2, 0, -QH/2) = (-0.57, 0, -0.74)!
    // Wait: when oriented landscape inside envelope (rotY = +PI/2):
    //   local (-0.57, 0, -0.74) rotated +PI/2 around Y -> (-0.74, 0, +0.57)!
    //   Let's position the compact packet cleanly by computing its center directly:
    //   - Inside pocket (hidden): center at (0, TABLE_Y + 0.014, +0.01), rotY = PI/2 (1.48 wide x 1.14 tall inside 1.85 x 1.24!)
    //   - Peeking (~32% of 1.14 = 0.365 above top edge z = -0.62 -> top edge at z = -0.99, center at z = -0.42!):
    //     Wait: at z = -0.42, bottom edge of 1.14-tall landscape packet is -0.42 + 0.57 = +0.15 (neatly inside pocket!),
    //     top edge is -0.42 - 0.57 = -0.99 (peeking 0.37 units = 32.5% above top rim z = -0.62!).
    //   - Unfold anchor (slideT = 1):
    //     q-tl left edge must sit at RESUME_LEFT_LOCAL_X (+1.285), top edge at RESUME_TOP_LOCAL_Z (-0.72),
    //     so resumeContainer origin (center crease of full 2.28 x 2.96) sits at:
    //     (RESUME_CENTER_LOCAL_X = +2.425, TABLE_Y + 0.004, RESUME_CENTER_LOCAL_Z = +0.76), rotY = 0!
    //     Its compact packet center is at (2.425 - 0.57, y, 0.76 - 0.74) = (+1.855, y, +0.02)!

    // Compute desired compact-packet center & rotY across peek -> slide
    const rotY = lerp(Math.PI / 2, 0, slideT);
    const pocketCenterX = 0;
    const pocketCenterZ = lerp(0.02, -0.42, peekT);
    const unfoldPacketCenterX = RESUME_LEFT_LOCAL_X + QW * 0.5; // +1.855
    const unfoldPacketCenterZ = RESUME_TOP_LOCAL_Z + QH * 0.5;  // +0.02

    const curPacketCenterX = lerp(pocketCenterX, unfoldPacketCenterX, slideT);
    const curPacketCenterZ = lerp(pocketCenterZ, unfoldPacketCenterZ, slideT);

    // Lift smoothly over the front envelope lip during 'sliding' (parabolic arc), then settle flat on walnut wood!
    // Pocket Y = 0.022 -> 4-layer packet spans y = 0.022..0.038 (strictly > open flap 0.018 and < front pocket 0.040!)
    const pocketY = TABLE_Y + 0.010;
    const tableY = TABLE_Y + 0.004;
    const slideArcLift = Math.sin(Math.PI * slideT) * 0.085;
    const curY = lerp(pocketY, tableY, slideT) + slideArcLift;

    // Offset from resumeContainer origin to compact packet center in local space is (-QW/2, 0, -QH/2).
    // Rotate that offset by rotY to derive exact resumeContainer position so packet center lands precisely at curPacketCenter!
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

    // 3. Soft baked contact shadow under sliding/unfolding résumé on walnut wood
    const shadowFade = clamp01((slideT - 0.35) / 0.65);
    resumeShadowMesh.visible = visible && shadowFade > 0.01;
    if (resumeShadowMesh.visible) {
      const curW = lerp(QW, RESUME_W, uxT);
      const curH = lerp(QH, RESUME_H, uyT);
      const curLeft = RESUME_LEFT_LOCAL_X;
      const curTop = RESUME_TOP_LOCAL_Z;
      resumeShadowMesh.scale.set(curW + 0.24, curH + 0.24, 1);
      resumeShadowMesh.position.set(
        lerp(curPacketCenterX, curLeft + curW * 0.5, shadowFade) + 0.025,
        TABLE_Y - 0.008,
        lerp(curPacketCenterZ, curTop + curH * 0.5, shadowFade) + 0.03
      );
      resumeShadowMat.opacity = 0.64 * shadowFade * (1 - slideArcLift * 3.2);
    }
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
    envelopeOpen = true;
    flapTarget = 1;
    resumeTarget = 'unfolded';
    resumeHalfWidthBeforeX = QW; // Explicitly record 1.14 half-width before X-unfold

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

    // Ensure flap is clear if unfoldResume is triggered directly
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
      onDirty?.();
      return;
    }

    if (resumeStage === 'unfolded') {
      resumeStage = 'unfoldY';
    }
    emitStateChange();
    onDirty?.();
  }

  function setEmailCopied(copied) {
    const next = Boolean(copied);
    if (next === emailCopied) return;
    emailCopied = next;
    airmailFrontBundle.paint(emailCopied);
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
  // Frame Update (Returns true while animating, false -> 0 FPS idle sleep)
  // ---------------------------------------------------------------------------
  function update(dt, nowMs) {
    void nowMs; // Use clamped dt for deterministic pause-safe frame progression
    const dtMs = Math.min(50, Math.max(1, (Number(dt) || 0.016) * 1000));
    const rm = isReducedMotion();
    let anyActive = false;
    let stageChanged = false;

    // 1. Envelope Nudge Wiggle (~260ms)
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

    // 2. Hinged 3D Triangular Flap Animation (0 deg <-> -176 deg)
    // When closing envelope, wait for résumé to retract first before swinging flap shut
    const canCloseFlap = flapTarget > 0.5 || (resumeStage === 'hidden' && resumePeekProgress <= 0.001);
    if (canCloseFlap && Math.abs(flapProgress - flapTarget) > 0.0005) {
      const dur = flapTarget > flapProgress ? FLAP_OPEN_MS : FLAP_CLOSE_MS;
      const step = rm ? 1 : dtMs / dur;
      if (flapTarget > flapProgress) {
        flapProgress = Math.min(1, flapProgress + step);
      } else {
        flapProgress = Math.max(0, flapProgress - step);
      }
      if (Math.abs(flapProgress - flapTarget) > 0.0005) {
        anyActive = true;
      }
    }

    const currentFlapDeg = -(easeOutCubic(flapProgress) * FLAP_MAX_OPEN_DEG);
    if (envelopeOpen && !flapPassed90 && Math.abs(currentFlapDeg) >= 90) {
      flapPassed90 = true;
      peekDelayElapsedMs = 0;
    }

    // 3. Choreographed 3D Quarter-Fold Résumé State Machine
    if (resumeTarget === 'peeking' || resumeTarget === 'unfolded') {
      // Forward path: hidden -> (wait 260ms after 90 deg) -> peeking -> sliding -> unfoldX -> unfoldY -> unfolded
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
        // Reverse path: unfolded -> unfoldY -> unfoldX -> sliding -> peeking
        if (resumeStage === 'unfolded' || resumeStage === 'unfoldY') {
          resumeStage = 'unfoldY';
          unfoldYProgress = rm ? 0 : Math.max(0, unfoldYProgress - dtMs / REFOLD_Y_MS);
          if (unfoldYProgress <= 0) {
            unfoldYProgress = 0;
            resumeStage = 'unfoldX';
            stageChanged = true;
          }
          anyActive = true;
        } else if (resumeStage === 'unfoldX') {
          unfoldXProgress = rm ? 0 : Math.max(0, unfoldXProgress - dtMs / REFOLD_X_MS);
          if (unfoldXProgress <= 0) {
            unfoldXProgress = 0;
            resumeStage = 'sliding';
            stageChanged = true;
          }
          anyActive = true;
        } else if (resumeStage === 'sliding') {
          slideProgress = rm ? 0 : Math.max(0, slideProgress - dtMs / REFOLD_SLIDE_MS);
          if (slideProgress <= 0) {
            slideProgress = 0;
            resumeStage = 'peeking';
            stageChanged = true;
          } else {
            anyActive = true;
          }
        }
      }
    } else if (resumeTarget === 'hidden') {
      // Full retraction back inside envelope before shutting flap
      if (unfoldYProgress > 0) {
        unfoldYProgress = rm ? 0 : Math.max(0, unfoldYProgress - dtMs / REFOLD_Y_MS);
        resumeStage = 'unfoldY';
        anyActive = true;
      } else if (unfoldXProgress > 0) {
        unfoldXProgress = rm ? 0 : Math.max(0, unfoldXProgress - dtMs / REFOLD_X_MS);
        resumeStage = 'unfoldX';
        anyActive = true;
      } else if (slideProgress > 0) {
        slideProgress = rm ? 0 : Math.max(0, slideProgress - dtMs / REFOLD_SLIDE_MS);
        resumeStage = 'sliding';
        anyActive = true;
      } else if (resumePeekProgress > 0) {
        resumePeekProgress = rm ? 0 : Math.max(0, resumePeekProgress - dtMs / PEEK_SLIDE_MS);
        if (resumePeekProgress <= 0) {
          resumePeekProgress = 0;
          resumeStage = 'hidden';
          flapPassed90 = false;
          peekDelayElapsedMs = 0;
          stageChanged = true;
        }
        anyActive = true;
      } else if (resumeStage !== 'hidden') {
        resumeStage = 'hidden';
        stageChanged = true;
      }
    }

    applyFlapPose();
    applyResumePose();

    if (stageChanged) {
      emitStateChange();
    }

    return anyActive;
  }

  // ---------------------------------------------------------------------------
  // World-Space Query Helpers for Camera Framing & Badges
  // ---------------------------------------------------------------------------
  function getResumePeekBadgeWorldPos() {
    // Centered cleanly on the peeking 32% top margin of the folded 3D Résumé packet above envelope top rim
    return new THREE.Vector3(anchorX, TABLE_Y + 0.08, anchorZ - 0.84);
  }

  function resumeWorldBounds() {
    return {
      minX: anchorX + RESUME_LEFT_LOCAL_X,
      maxX: anchorX + RESUME_LEFT_LOCAL_X + RESUME_W,
      minZ: anchorZ + RESUME_TOP_LOCAL_Z,
      maxZ: anchorZ + RESUME_TOP_LOCAL_Z + RESUME_H,
      centerX: anchorX + RESUME_CENTER_LOCAL_X,
      centerZ: anchorZ + RESUME_CENTER_LOCAL_Z,
      upperCenterZ: anchorZ + RESUME_TOP_LOCAL_Z + QH * 0.5,
      width: RESUME_W,
      height: RESUME_H,
      envelopeCenterX: anchorX,
      envelopeCenterZ: anchorZ,
      envelopeWidth: ENV_W,
      envelopeDepth: ENV_D,
    };
  }

  function getResumeProjectedCorners() {
    // Returns [TL, TR, BR, BL] THREE.Vector3 world corners of the live unfolded / unfolding Résumé sheet
    const uxT = easeInOutCubic(unfoldXProgress);
    const uyT = easeInOutCubic(unfoldYProgress);
    const curW = lerp(QW, RESUME_W, uxT);
    const curH = lerp(QH, RESUME_H, uyT);
    const y = TABLE_Y + 0.014;

    if (resumeStage === 'hidden' || resumeStage === 'peeking') {
      // Compact peeking landscape packet bounds (1.48 wide x 1.14 tall centered at z = -0.42)
      const hw = QH * 0.5;
      const hd = QW * 0.5;
      const cz = anchorZ + lerp(0.02, -0.42, easeOutCubic(resumePeekProgress));
      return [
        new THREE.Vector3(anchorX - hw, y, cz - hd),
        new THREE.Vector3(anchorX + hw, y, cz - hd),
        new THREE.Vector3(anchorX + hw, y, cz + hd),
        new THREE.Vector3(anchorX - hw, y, cz + hd),
      ];
    }

    const minX = anchorX + RESUME_LEFT_LOCAL_X;
    const maxX = minX + curW;
    const minZ = anchorZ + RESUME_TOP_LOCAL_Z;
    const maxZ = minZ + curH;
    return [
      new THREE.Vector3(minX, y, minZ),
      new THREE.Vector3(maxX, y, minZ),
      new THREE.Vector3(maxX, y, maxZ),
      new THREE.Vector3(minX, y, maxZ),
    ];
  }

  function getDebugState() {
    const uxT = easeInOutCubic(unfoldXProgress);
    const uyT = easeInOutCubic(unfoldYProgress);
    const flapAngleDeg = +( -easeOutCubic(flapProgress) * FLAP_MAX_OPEN_DEG ).toFixed(2);
    const unfoldXDeg = +( -(1 - uxT) * FOLD_MAX_DEG ).toFixed(2);
    const unfoldYDeg = +( (1 - uyT) * FOLD_MAX_DEG ).toFixed(2);

    return {
      envelopeOpen,
      flapAngleDeg,
      resumeStage,
      resumePeekProgress: +resumePeekProgress.toFixed(4),
      peekDelayElapsedMs: Math.round(peekDelayElapsedMs),
      unfoldXDeg,
      unfoldYDeg,
      resumeHalfWidthBeforeX: +resumeHalfWidthBeforeX.toFixed(4),
      resumeFullWidth: RESUME_W,
      resumeFullHeight: RESUME_H,
      emailCopied,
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
    envelopeClickMeshes,
    resumeClickMeshes,
    letterCorners,
    getResumePeekBadgeWorldPos,
    resumeWorldBounds,
    getResumeProjectedCorners,
    setAnchor,
    openEnvelope,
    closeEnvelope,
    unfoldResume,
    refoldResume,
    setEmailCopied,
    nudgeEnvelope,
    update,
    getDebugState,
    dispose,
  };
}
