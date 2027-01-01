// Station 01 — Retro Wide-Carriage 3D Print-Kiosk Sub-Builder ("ENUHRI PRESS · MK-IV")
// Pass 3: Rotated rotation.y = -Math.PI/2 at (+3.35, 0, -2.20) facing -X along desk.
// Renders crisp 1024x700 recessed CRT CanvasTexture directly on curved 3D glass mesh
// with UV hover highlight & UV click raycasting (ZERO DOM slab over screen).

export function solveHomography(src, dst) {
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

function roundedRectShape(THREE, w, h, r) {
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
    const v = Math.floor(172 + (rand() - 0.5) * 30 + (rand() - 0.5) * 14);
    img.data[i] = v;
    img.data[i + 1] = v;
    img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 6);
  tex.needsUpdate = true;
  return tex;
}

function createNameplateTexture(THREE) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 72;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#1A1F27';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = '#CFA968';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, c.width - 8, c.height - 8);
  ctx.fillStyle = '#F0D9A6';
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
  ctx.fillStyle = '#1E2228';
  ctx.fillRect(0, 0, c.width, c.height);
  for (let y = 0; y < c.height; y += 16) {
    ctx.fillStyle = '#38404C';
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

function createRulerTexture(THREE) {
  const w = 128;
  const h = 1024;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, w, 0);
  g.addColorStop(0, '#6B7482');
  g.addColorStop(0.48, '#8E98A6');
  g.addColorStop(1, '#58616E');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#1A1E24';
  ctx.font = '600 22px "IBM Plex Mono", Consolas, monospace';
  ctx.textBaseline = 'middle';
  for (let i = 0; i <= 30; i++) {
    const y = 32 + i * 32;
    const isMajor = i % 5 === 0;
    const tickW = isMajor ? 50 : i % 2 === 0 ? 32 : 20;
    ctx.fillRect(w - tickW, y - 1.5, tickW, isMajor ? 3 : 2);
    if (isMajor && i > 0) {
      ctx.fillText(String(i), 14, y);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createFallbackShadowTexture(THREE) {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, size * 0.14, size / 2, size / 2, size * 0.48);
  g.addColorStop(0, 'rgba(8, 5, 3, 0.72)');
  g.addColorStop(0.55, 'rgba(8, 5, 3, 0.36)');
  g.addColorStop(1, 'rgba(8, 5, 3, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

// =============================================================================
// Crisp 1024x700 Recessed 3D Kiosk CRT CanvasTexture (Zero DOM Slab!)
// =============================================================================
const SCREEN_W = 1024;
const SCREEN_H = 700;

const BTN_PRINT_PX = { x: 64, y: 472, w: 400, h: 112 };
const BTN_SKIP_PX = { x: 492, y: 478, w: 356, h: 100 };

function createKioskScreenBundle(THREE, maxAniso) {
  const c = document.createElement('canvas');
  c.width = SCREEN_W;
  c.height = SCREEN_H;
  const ctx = c.getContext('2d');

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = Math.min(8, maxAniso || 4);

  let curStage = 'idle';
  let curHover = null; // null | 'print' | 'skip-hub'

  function paint(stage = curStage, hover = curHover, force = false) {
    if (!force && stage === curStage && hover === curHover) return false;
    curStage = stage;
    curHover = hover;

    // 1. Recessed CRT phosphor radial backdrop
    const bg = ctx.createRadialGradient(
      SCREEN_W * 0.5,
      SCREEN_H * 0.42,
      20,
      SCREEN_W * 0.5,
      SCREEN_H * 0.5,
      SCREEN_W * 0.65
    );
    bg.addColorStop(0, '#28231A');
    bg.addColorStop(0.75, '#171B22');
    bg.addColorStop(1, '#0F1217');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);

    // Subtle phosphor horizontal scanlines
    ctx.fillStyle = 'rgba(247, 227, 181, 0.038)';
    for (let y = 0; y < SCREEN_H; y += 5) {
      ctx.fillRect(0, y, SCREEN_W, 1.5);
    }

    // Inner recessed bezel shadow vignette
    const vig = ctx.createRadialGradient(
      SCREEN_W * 0.5,
      SCREEN_H * 0.5,
      SCREEN_W * 0.34,
      SCREEN_W * 0.5,
      SCREEN_H * 0.5,
      SCREEN_W * 0.68
    );
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(0,0,0,0.62)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);

    // Diagonal curved glass specular sheen
    const sheen = ctx.createLinearGradient(0, 0, SCREEN_W, SCREEN_H);
    sheen.addColorStop(0, 'rgba(255, 250, 238, 0.075)');
    sheen.addColorStop(0.26, 'rgba(255, 250, 238, 0.015)');
    sheen.addColorStop(0.5, 'rgba(255, 250, 238, 0.0)');
    sheen.addColorStop(1, 'rgba(255, 250, 238, 0.035)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);

    const isRewinding = stage === 'rewinding';
    const isBusy = stage !== 'idle';

    // 2. Top status bar
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(247, 227, 181, 0.90)';
    ctx.font = '600 24px "IBM Plex Mono", Consolas, monospace';
    ctx.fillText('ENUHRI PRESS · ISSUE 04', 64, 72);

    const ledColor = isRewinding ? '#F4B956' : isBusy ? '#F4B956' : '#68E0B4';
    const statusLabel = isRewinding ? 'REWINDING' : isBusy ? 'PRINTING' : 'READY';
    ctx.textAlign = 'right';
    ctx.fillStyle = ledColor;
    ctx.font = '600 22px "IBM Plex Mono", Consolas, monospace';
    ctx.fillText(statusLabel, SCREEN_W - 64, 72);

    const labelW = ctx.measureText(statusLabel).width;
    ctx.beginPath();
    ctx.arc(SCREEN_W - 64 - labelW - 22, 72, 8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(247, 227, 181, 0.28)';
    ctx.fillRect(64, 114, SCREEN_W - 128, 2);

    // 3. Headline & Subline
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = isRewinding ? '#F4B956' : '#F7E3B5';
    ctx.font = isRewinding
      ? '700 62px "Newsreader", Georgia, serif'
      : '700 72px "Newsreader", Georgia, serif';
    const headline =
      isRewinding
        ? 'REWINDING EDITION...'
        : stage === 'extrude'
          ? 'FEEDING NEWSPRINT...'
          : stage === 'aerial'
            ? 'ALIGNING BROADSHEET...'
            : isBusy
              ? 'PRINTING ISSUE 04...'
              : 'JENDRICK CONICONDE';
    ctx.fillText(headline, 64, isRewinding ? 196 : 188);

    ctx.fillStyle = isRewinding ? 'rgba(244, 185, 86, 0.88)' : 'rgba(247, 227, 181, 0.86)';
    ctx.font = '400 29px "IBM Plex Sans", system-ui, sans-serif';
    const subline = isRewinding
      ? 'Retracting broadsheet back into feed rollers'
      : isBusy
        ? 'The Daily Enuhri · Manila Interactive Edition'
        : 'UI · Front-end · QA · Systems · Manila';
    ctx.fillText(subline, 64, 294);

    // 4. Interactive Buttons (strictly when idle)
    if (!isBusy) {
      // Primary Amber Button: TAP TO PRINT
      const pHover = hover === 'print';
      const pb = BTN_PRINT_PX;
      roundRectPath(ctx, pb.x, pb.y, pb.w, pb.h, 14);
      ctx.fillStyle = pHover ? '#68E0B4' : '#F7E3B5';
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = pHover ? '#8DF0CC' : '#FFEAC2';
      ctx.stroke();

      // Printer icon glyph inside button
      ctx.strokeStyle = '#14171C';
      ctx.lineWidth = 3.5;
      ctx.strokeRect(pb.x + 38, pb.y + 34, 34, 16);
      ctx.strokeRect(pb.x + 30, pb.y + 48, 50, 22);
      ctx.fillStyle = '#14171C';
      ctx.fillRect(pb.x + 38, pb.y + 62, 34, 16);

      ctx.fillStyle = '#14171C';
      ctx.font = '700 28px "IBM Plex Mono", Consolas, monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('TAP TO PRINT', pb.x + 98, pb.y + pb.h / 2 + 1);

      // Secondary Button: Skip to Desk Hub
      const sHover = hover === 'skip-hub';
      const sb = BTN_SKIP_PX;
      roundRectPath(ctx, sb.x, sb.y, sb.w, sb.h, 14);
      ctx.fillStyle = sHover ? 'rgba(247, 227, 181, 0.18)' : 'rgba(22, 26, 33, 0.72)';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = sHover ? '#F7E3B5' : 'rgba(247, 227, 181, 0.48)';
      ctx.stroke();

      ctx.fillStyle = sHover ? '#FFFFFF' : '#F7E3B5';
      ctx.font = '600 24px "IBM Plex Mono", Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Skip to Desk Hub ↗', sb.x + sb.w / 2, sb.y + sb.h / 2 + 1);
    }

    tex.needsUpdate = true;
    return true;
  }

  paint('idle', null, true);

  return {
    tex,
    paint,
    getStage() {
      return curStage;
    },
    hitTestUV(uv) {
      if (!uv || curStage !== 'idle') return null;
      const px = uv.x * SCREEN_W;
      const py = (1 - uv.y) * SCREEN_H;
      if (
        px >= BTN_PRINT_PX.x - 10 &&
        px <= BTN_PRINT_PX.x + BTN_PRINT_PX.w + 10 &&
        py >= BTN_PRINT_PX.y - 10 &&
        py <= BTN_PRINT_PX.y + BTN_PRINT_PX.h + 10
      ) {
        return 'print';
      }
      if (
        px >= BTN_SKIP_PX.x - 10 &&
        px <= BTN_SKIP_PX.x + BTN_SKIP_PX.w + 10 &&
        py >= BTN_SKIP_PX.y - 10 &&
        py <= BTN_SKIP_PX.y + BTN_SKIP_PX.h + 10
      ) {
        return 'skip-hub';
      }
      return 'screen';
    },
  };
}

export function buildKioskRig(THREE, opts = {}) {
  const [posX, posY, posZ] = opts.position || [3.35, 0, -2.20];
  const rotationY = opts.rotationY !== undefined ? opts.rotationY : -Math.PI / 2;
  const maxAniso = opts.renderer?.capabilities?.getMaxAnisotropy?.() || 4;

  const ownedTextures = [];
  const absGrainTex = opts.absGrainTex || (() => {
    const t = createAbsGrainTexture(THREE);
    ownedTextures.push(t);
    return t;
  })();
  const shadowTex = opts.contactShadowTex || (() => {
    const t = createFallbackShadowTexture(THREE);
    ownedTextures.push(t);
    return t;
  })();
  const rollerTex = createRollerTexture(THREE);
  const nameplateTex = createNameplateTexture(THREE);
  const rulerTex = createRulerTexture(THREE);
  const screenBundle = createKioskScreenBundle(THREE, maxAniso);
  ownedTextures.push(rollerTex, nameplateTex, rulerTex, screenBundle.tex);

  const rootGroup = new THREE.Group();
  rootGroup.name = 'station-01-kiosk';
  rootGroup.position.set(posX, posY, posZ);
  rootGroup.rotation.y = rotationY;

  const machineGroup = new THREE.Group();
  machineGroup.name = 'kiosk-machine';
  rootGroup.add(machineGroup);

  const puttyMat = new THREE.MeshStandardMaterial({
    color: 0xddd2be,
    roughness: 0.90,
    roughnessMap: absGrainTex,
    bumpMap: absGrainTex,
    bumpScale: 0.0024,
    metalness: 0.04,
  });
  const puttyTrimMat = new THREE.MeshStandardMaterial({
    color: 0xc5b8a2,
    roughness: 0.95,
    roughnessMap: absGrainTex,
    bumpMap: absGrainTex,
    bumpScale: 0.0026,
    metalness: 0.04,
  });
  const bezelMat = new THREE.MeshStandardMaterial({ color: 0x1a1f27, roughness: 0.50, metalness: 0.16 });
  const cavityMat = new THREE.MeshStandardMaterial({ color: 0x0a0d11, roughness: 0.94, metalness: 0.04 });
  const tearBarMat = new THREE.MeshStandardMaterial({ color: 0xb4bcc6, roughness: 0.28, metalness: 0.80 });
  const rubberMat = new THREE.MeshStandardMaterial({ color: 0x16191e, roughness: 0.88, metalness: 0.02 });
  const rollerMat = new THREE.MeshStandardMaterial({ map: rollerTex, roughness: 0.62, metalness: 0.14 });
  const buttonMat = new THREE.MeshStandardMaterial({
    color: 0xc84233,
    emissive: new THREE.Color(0x3a0c08),
    emissiveIntensity: 0.24,
    roughness: 0.34,
    metalness: 0.08,
  });
  const ledMat = new THREE.MeshStandardMaterial({
    color: 0xf4b956,
    emissive: new THREE.Color(0xf4b956),
    emissiveIntensity: 1.45,
    roughness: 0.20,
    metalness: 0.10,
  });
  const screenGlassMat = new THREE.MeshBasicMaterial({
    map: screenBundle.tex,
    toneMapped: false,
  });
  const nameplateMat = new THREE.MeshStandardMaterial({
    map: nameplateTex,
    roughness: 0.40,
    metalness: 0.44,
  });
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
  });

  // Baked soft contact shadow directly under Kiosk plinth
  const kioskShadow = new THREE.Mesh(new THREE.PlaneGeometry(3.70, 1.56), shadowMat);
  kioskShadow.rotation.x = -Math.PI / 2;
  kioskShadow.position.set(0, 0.002, 0.04);
  kioskShadow.renderOrder = 1;
  rootGroup.add(kioskShadow);

  // 4 rubber feet
  const footGeo = new THREE.CylinderGeometry(0.10, 0.115, 0.045, 16);
  [
    [-1.34, 0.0225, 0.28],
    [1.34, 0.0225, 0.28],
    [-1.32, 0.0225, -0.32],
    [1.32, 0.0225, -0.32],
  ].forEach(([fx, fy, fz]) => {
    const foot = new THREE.Mesh(footGeo, rubberMat);
    foot.position.set(fx, fy, fz);
    machineGroup.add(foot);
  });

  // Lower wide-carriage broadsheet printer plinth
  const plinthGeo = new THREE.ExtrudeGeometry(roundedRectShape(THREE, 3.06, 0.37, 0.048), {
    depth: 0.80,
    bevelEnabled: true,
    bevelThickness: 0.024,
    bevelSize: 0.024,
    bevelSegments: 2,
    curveSegments: 4,
  });
  plinthGeo.translate(0, 0, -0.385);
  const plinthMesh = new THREE.Mesh(plinthGeo, puttyTrimMat);
  plinthMesh.position.set(0, 0.235, 0.0);
  machineGroup.add(plinthMesh);

  // Dark upper collar strip
  const collarMesh = new THREE.Mesh(new THREE.BoxGeometry(3.00, 0.038, 0.78), bezelMat);
  collarMesh.position.set(0, 0.442, 0.0);
  machineGroup.add(collarMesh);

  // Wide front broadsheet print mouth (generously clears PAPER_W = 2.38 with zero bracket clipping!)
  const mouthFrameShape = roundedRectShape(THREE, 2.74, 0.196, 0.024);
  mouthFrameShape.holes.push(roundedRectShape(THREE, 2.62, 0.124, 0.012));
  const mouthFrameGeo = new THREE.ExtrudeGeometry(mouthFrameShape, {
    depth: 0.040,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 1,
    curveSegments: 3,
  });
  const mouthFrame = new THREE.Mesh(mouthFrameGeo, bezelMat);
  mouthFrame.position.set(0, 0.22, 0.412);
  machineGroup.add(mouthFrame);

  // Recessed throat cavity
  const throatMesh = new THREE.Mesh(new THREE.BoxGeometry(2.61, 0.120, 0.14), cavityMat);
  throatMesh.position.set(0, 0.22, 0.375);
  machineGroup.add(throatMesh);

  // Ribbed feed rollers
  const rollerGeo = new THREE.CylinderGeometry(0.027, 0.027, 2.58, 18);
  rollerGeo.rotateZ(Math.PI / 2);
  const topRoller = new THREE.Mesh(rollerGeo, rollerMat);
  topRoller.position.set(0, 0.258, 0.454);
  machineGroup.add(topRoller);

  const botRoller = new THREE.Mesh(rollerGeo, rollerMat);
  botRoller.position.set(0, 0.180, 0.450);
  machineGroup.add(botRoller);

  // Brushed metallic tear bar & angled lower tray lip (clears emerging top of broadsheet cleanly)
  const tearBarMesh = new THREE.Mesh(new THREE.BoxGeometry(2.62, 0.014, 0.046), tearBarMat);
  tearBarMesh.position.set(0, 0.286, 0.474);
  tearBarMesh.rotation.x = 0.24;
  machineGroup.add(tearBarMesh);

  const trayLip = new THREE.Mesh(new THREE.BoxGeometry(2.68, 0.014, 0.150), puttyMat);
  trayLip.position.set(0, 0.138, 0.506);
  trayLip.rotation.x = 0.14;
  machineGroup.add(trayLip);

  const slotShadeMat = new THREE.MeshBasicMaterial({
    color: 0x05070a,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  const slotShade = new THREE.Mesh(new THREE.PlaneGeometry(2.58, 0.022), slotShadeMat);
  slotShade.position.set(0, 0.264, 0.464);
  machineGroup.add(slotShade);

  // Right-cheek hardware control cluster: chamfered collar, beveled red press button, status LED
  const btnCollarGeo = new THREE.ExtrudeGeometry(roundedRectShape(THREE, 0.20, 0.145, 0.018), {
    depth: 0.036,
    bevelEnabled: true,
    bevelThickness: 0.007,
    bevelSize: 0.007,
    bevelSegments: 2,
  });
  const btnCollar = new THREE.Mesh(btnCollarGeo, bezelMat);
  btnCollar.position.set(1.425, 0.22, 0.415);
  machineGroup.add(btnCollar);

  const pressButtonGeo = new THREE.ExtrudeGeometry(roundedRectShape(THREE, 0.132, 0.084, 0.012), {
    depth: 0.044,
    bevelEnabled: true,
    bevelThickness: 0.007,
    bevelSize: 0.006,
    bevelSegments: 2,
    curveSegments: 3,
  });
  pressButtonGeo.translate(0, 0, -0.022);
  const pressButton = new THREE.Mesh(pressButtonGeo, buttonMat);
  pressButton.position.set(1.425, 0.22, 0.456);
  pressButton.name = 'print-hardware-button';
  machineGroup.add(pressButton);

  const ledBezel = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.02, 16), bezelMat);
  ledBezel.rotation.x = Math.PI / 2;
  ledBezel.position.set(1.425, 0.348, 0.442);
  machineGroup.add(ledBezel);

  const ledDome = new THREE.Mesh(new THREE.SphereGeometry(0.022, 14, 10), ledMat);
  ledDome.position.set(1.425, 0.348, 0.452);
  machineGroup.add(ledDome);

  // Left-cheek decorative paper-feed knob
  const knobMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.062, 0.05, 16), bezelMat);
  knobMesh.rotation.z = Math.PI / 2;
  knobMesh.position.set(-1.56, 0.24, 0.16);
  machineGroup.add(knobMesh);

  // Brass-trimmed nameplate on upper front plinth lip
  const badgeMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.092), nameplateMat);
  badgeMesh.position.set(-0.92, 0.365, 0.448);
  machineGroup.add(badgeMesh);

  // ---- Upper CRT Monitor Head (tilted upward ~8 deg toward viewer) ----
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.13, -0.02);
  headGroup.rotation.x = -0.14;
  machineGroup.add(headGroup);

  const apW = 1.66;
  const apH = 1.12;

  const shellShape = roundedRectShape(THREE, 2.12, 1.38, 0.075);
  shellShape.holes.push(roundedRectShape(THREE, apW - 0.02, apH - 0.02, 0.036));
  const shellGeo = new THREE.ExtrudeGeometry(shellShape, {
    depth: 0.48,
    bevelEnabled: true,
    bevelThickness: 0.042,
    bevelSize: 0.042,
    bevelSegments: 2,
    curveSegments: 5,
  });
  shellGeo.translate(0, 0, -0.20);
  const shellMesh = new THREE.Mesh(shellGeo, puttyMat);
  headGroup.add(shellMesh);

  // Dark matte CRT cathode backing well inside the hollowed front bezel
  const crtWellBack = new THREE.Mesh(new THREE.PlaneGeometry(apW + 0.08, apH + 0.08), cavityMat);
  crtWellBack.position.set(0, 0, 0.275);
  headGroup.add(crtWellBack);

  // Classic tapered rear CRT cathode hump
  const humpGeo = new THREE.CylinderGeometry(0.58, 0.38, 0.52, 4, 1);
  humpGeo.rotateY(Math.PI / 4);
  humpGeo.rotateX(Math.PI / 2);
  humpGeo.scale(1.52, 0.96, 1.0);
  const humpMesh = new THREE.Mesh(humpGeo, puttyTrimMat);
  humpMesh.position.set(0, 0.03, -0.46);
  headGroup.add(humpMesh);

  // Instanced side cooling vents
  const ventInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.02, 0.032, 0.34), bezelMat, 12);
  const dummy = new THREE.Object3D();
  let vIdx = 0;
  for (const side of [-1, 1]) {
    for (let row = 0; row < 6; row++) {
      dummy.position.set(side * 1.10, -0.26 + row * 0.105, -0.04);
      dummy.updateMatrix();
      ventInst.setMatrixAt(vIdx++, dummy.matrix);
    }
  }
  ventInst.instanceMatrix.needsUpdate = true;
  headGroup.add(ventInst);

  // Recessed charcoal screen bezel (extends cleanly past glass edge at Z = 0.362)
  const bezelShape = roundedRectShape(THREE, 1.92, 1.24, 0.048);
  bezelShape.holes.push(roundedRectShape(THREE, apW, apH, 0.032));
  const bezelGeo = new THREE.ExtrudeGeometry(bezelShape, {
    depth: 0.062,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.014,
    bevelSegments: 2,
    curveSegments: 4,
  });
  bezelGeo.translate(0, 0, 0.286);
  const bezelMesh = new THREE.Mesh(bezelGeo, bezelMat);
  headGroup.add(bezelMesh);

  // Gently curved CRT phosphor glass displaying crisp 1024x700 CanvasTexture directly in 3D
  const glassGeo = new THREE.PlaneGeometry(apW + 0.02, apH + 0.02, 16, 12);
  const gPos = glassGeo.attributes.position;
  for (let i = 0; i < gPos.count; i++) {
    const gx = gPos.getX(i) / (apW / 2);
    const gy = gPos.getY(i) / (apH / 2);
    gPos.setZ(i, 0.020 * Math.max(0, 1 - gx * gx) * Math.max(0, 1 - gy * gy));
  }
  glassGeo.computeVertexNormals();
  const glassMesh = new THREE.Mesh(glassGeo, screenGlassMat);
  glassMesh.position.set(0, 0, 0.318);
  glassMesh.name = 'kiosk-crt-glass';
  headGroup.add(glassMesh);

  // Helper to create 4 corner markers matching pixel rect on the 1024x700 screen
  function makeButtonCorners(rectPx) {
    const fullW = apW + 0.02;
    const fullH = apH + 0.02;
    const u0 = rectPx.x / SCREEN_W;
    const u1 = (rectPx.x + rectPx.w) / SCREEN_W;
    const vTop = 1 - rectPx.y / SCREEN_H;
    const vBot = 1 - (rectPx.y + rectPx.h) / SCREEN_H;
    const x0 = (u0 - 0.5) * fullW;
    const x1 = (u1 - 0.5) * fullW;
    const yTop = (vTop - 0.5) * fullH;
    const yBot = (vBot - 0.5) * fullH;
    const z = 0.338;
    const tl = new THREE.Object3D();
    const tr = new THREE.Object3D();
    const br = new THREE.Object3D();
    const bl = new THREE.Object3D();
    tl.position.set(x0, yTop, z);
    tr.position.set(x1, yTop, z);
    br.position.set(x1, yBot, z);
    bl.position.set(x0, yBot, z);
    headGroup.add(tl, tr, br, bl);
    return [tl, tr, br, bl];
  }

  const printButtonCorners = makeButtonCorners(BTN_PRINT_PX);
  const skipButtonCorners = makeButtonCorners(BTN_SKIP_PX);

  // 4 full-screen corners (also preserved for compatibility)
  const cZ = 0.340;
  const cornerTL = new THREE.Object3D();
  const cornerTR = new THREE.Object3D();
  const cornerBR = new THREE.Object3D();
  const cornerBL = new THREE.Object3D();
  cornerTL.position.set(-apW / 2 + 0.016, apH / 2 - 0.016, cZ);
  cornerTR.position.set(apW / 2 - 0.016, apH / 2 - 0.016, cZ);
  cornerBR.position.set(apW / 2 - 0.016, -apH / 2 + 0.016, cZ);
  cornerBL.position.set(-apW / 2 + 0.016, -apH / 2 + 0.016, cZ);
  headGroup.add(cornerTL, cornerTR, cornerBR, cornerBL);

  // ---- Companion Desk Props on Walnut Table (safely positioned beside Kiosk) ----
  const rulerGroup = new THREE.Group();
  rulerGroup.position.set(-1.78, 0, 0.35);
  rulerGroup.rotation.y = 0.055;
  rootGroup.add(rulerGroup);

  const rulerShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.24, 1.66),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0.56, depthWrite: false })
  );
  rulerShadow.rotation.x = -Math.PI / 2;
  rulerShadow.position.set(0.01, 0.002, 0.01);
  rulerShadow.renderOrder = 1;
  rulerGroup.add(rulerShadow);

  const rulerMat = new THREE.MeshStandardMaterial({
    map: rulerTex,
    roughness: 0.36,
    metalness: 0.62,
  });
  const rulerMesh = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.014, 1.56), rulerMat);
  rulerMesh.position.set(0, 0.008, 0);
  rulerGroup.add(rulerMesh);

  const penGroup = new THREE.Group();
  penGroup.position.set(1.72, 0, 0.25);
  penGroup.rotation.y = -0.18;
  rootGroup.add(penGroup);

  const penShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.14, 0.96),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0.52, depthWrite: false })
  );
  penShadow.rotation.x = -Math.PI / 2;
  penShadow.position.set(0.012, 0.002, 0.01);
  penShadow.renderOrder = 1;
  penGroup.add(penShadow);

  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd0a85b, roughness: 0.26, metalness: 0.84 });
  const barrelMat = new THREE.MeshStandardMaterial({ color: 0x1b2622, roughness: 0.34, metalness: 0.18 });

  const penBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.64, 14), barrelMat);
  penBarrel.rotation.x = Math.PI / 2;
  penBarrel.position.set(0, 0.025, -0.05);
  penGroup.add(penBarrel);

  const penRing = new THREE.Mesh(new THREE.CylinderGeometry(0.0275, 0.0275, 0.045, 14), brassMat);
  penRing.rotation.x = Math.PI / 2;
  penRing.position.set(0, 0.025, 0.14);
  penGroup.add(penRing);

  const penCapTip = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.023, 0.09, 14), brassMat);
  penCapTip.rotation.x = Math.PI / 2;
  penCapTip.position.set(0, 0.025, -0.39);
  penGroup.add(penCapTip);

  const penNib = new THREE.Mesh(new THREE.ConeGeometry(0.020, 0.14, 12), brassMat);
  penNib.rotation.x = Math.PI / 2;
  penNib.position.set(0, 0.024, 0.34);
  penGroup.add(penNib);

  const penClip = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, 0.26), brassMat);
  penClip.position.set(0.026, 0.036, -0.18);
  penGroup.add(penClip);

  // Repaint crisp CRT texture once self-hosted fonts finish loading
  let disposed = false;
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    document.fonts.ready.then(() => {
      if (disposed) return;
      screenBundle.paint(undefined, undefined, true);
      opts.onTextureUpdated?.();
    }).catch(() => {});
  }

  return {
    group: rootGroup,
    machineGroup,
    headGroup,
    pressButton,
    glassMesh,
    bezelMesh,
    ledDome,
    topRoller,
    botRoller,
    rulerGroup,
    penGroup,
    screenCorners: [cornerTL, cornerTR, cornerBR, cornerBL],
    printButtonCorners,
    skipButtonCorners,
    clickTargets: [pressButton, glassMesh, bezelMesh],
    slotLocal: { x: 0, y: 0.22, z: 0.46 },
    hitTestGlassUV(uv) {
      return screenBundle.hitTestUV(uv);
    },
    setScreenState({ stage, hoverTarget } = {}) {
      const changed = screenBundle.paint(stage, hoverTarget, false);
      if (changed) opts.onTextureUpdated?.();
      return changed;
    },
    getScreenStage() {
      return screenBundle.getStage();
    },
    repaintScreen() {
      screenBundle.paint(undefined, undefined, true);
      opts.onTextureUpdated?.();
    },
    setButtonPress(amount) {
      const a = Math.max(0, Math.min(1, amount));
      pressButton.position.z = 0.456 - a * 0.026;
    },
    setLedState(mode) {
      if (mode === 'hover') {
        ledMat.color.setHex(0x8af0c4);
        ledMat.emissive.setHex(0x4ad89d);
        ledMat.emissiveIntensity = 1.85;
      } else if (mode === 'rewinding') {
        ledMat.color.setHex(0xf4b956);
        ledMat.emissive.setHex(0xe89624);
        ledMat.emissiveIntensity = 1.95;
      } else if (mode === 'printing') {
        ledMat.color.setHex(0x68e0b4);
        ledMat.emissive.setHex(0x68e0b4);
        ledMat.emissiveIntensity = 2.0;
      } else if (mode === 'done') {
        ledMat.color.setHex(0x7ad6a8);
        ledMat.emissive.setHex(0x3ba874);
        ledMat.emissiveIntensity = 1.1;
      } else {
        ledMat.color.setHex(0xf4b956);
        ledMat.emissive.setHex(0xf4b956);
        ledMat.emissiveIntensity = 1.4;
      }
    },
    spinRollers(deltaRad) {
      topRoller.rotation.x += deltaRad;
      botRoller.rotation.x -= deltaRad;
      rollerTex.offset.y += deltaRad * 0.14;
    },
    setIdleTilt() {
      // Pass 4B: Heavy Print Kiosk sits 100% planted and rock-solid — zero cursor-follow tilt!
      machineGroup.rotation.x = 0;
      machineGroup.rotation.y = 0;
    },
    setVibration(yOffset) {
      machineGroup.position.y = yOffset;
    },
    dispose() {
      disposed = true;
      const geos = new Set();
      const mats = new Set();
      rootGroup.traverse((obj) => {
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
