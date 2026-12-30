// Station 01 — Retro Wide-Carriage 3D Print-Kiosk Sub-Builder ("ENUHRI PRESS · MK-IV")
// Exports: solveHomography(src, dst), buildKioskRig(THREE, opts)
// Pure zero-build ES module — zero dynamic shadows (uses baked soft contact-shadow decals).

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

export function buildKioskRig(THREE, opts = {}) {
  const [posX, posY, posZ] = opts.position || [0, 0, -3.80];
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
  ownedTextures.push(rollerTex, nameplateTex, rulerTex);

  const rootGroup = new THREE.Group();
  rootGroup.name = 'station-01-kiosk';
  rootGroup.position.set(posX, posY, posZ);

  // Machine body sub-group (supports subtle idle parallax & print vibration while desk props stay planted)
  const machineGroup = new THREE.Group();
  machineGroup.name = 'kiosk-machine';
  rootGroup.add(machineGroup);

  // Materials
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
  const screenGlassMat = new THREE.MeshStandardMaterial({
    color: 0x171c22,
    emissive: new THREE.Color(0x241d13),
    emissiveIntensity: 0.44,
    roughness: 0.18,
    metalness: 0.16,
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

  // Baked soft contact shadow directly under Kiosk plinth (y = 0.002)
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
  // Local Z spans [-0.415, +0.445] -> world front face Z = -3.80 + 0.45 = -3.35!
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

  // Wide front broadsheet print mouth (centered at X = 0, opening width 2.56 for 2.50 newspaper)
  const mouthFrameShape = roundedRectShape(THREE, 2.66, 0.184, 0.024);
  mouthFrameShape.holes.push(roundedRectShape(THREE, 2.56, 0.110, 0.012));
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
  const throatMesh = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.106, 0.14), cavityMat);
  throatMesh.position.set(0, 0.22, 0.375);
  machineGroup.add(throatMesh);

  // Ribbed feed rollers at local Z = +0.46 (world Z = -3.34), Y = 0.22
  const rollerGeo = new THREE.CylinderGeometry(0.029, 0.029, 2.52, 18);
  rollerGeo.rotateZ(Math.PI / 2);
  const topRoller = new THREE.Mesh(rollerGeo, rollerMat);
  topRoller.position.set(0, 0.252, 0.454);
  machineGroup.add(topRoller);

  const botRoller = new THREE.Mesh(rollerGeo, rollerMat);
  botRoller.position.set(0, 0.186, 0.450);
  machineGroup.add(botRoller);

  // Brushed metallic tear bar & angled lower tray lip (chin visible above newspaper top!)
  const tearBarMesh = new THREE.Mesh(new THREE.BoxGeometry(2.56, 0.015, 0.046), tearBarMat);
  tearBarMesh.position.set(0, 0.278, 0.474);
  tearBarMesh.rotation.x = 0.24;
  machineGroup.add(tearBarMesh);

  const trayLip = new THREE.Mesh(new THREE.BoxGeometry(2.60, 0.016, 0.155), puttyMat);
  trayLip.position.set(0, 0.145, 0.505);
  trayLip.rotation.x = 0.12;
  machineGroup.add(trayLip);

  // Subtle feed-shadow strip safely above emerging paper (y = 0.260)
  const slotShadeMat = new THREE.MeshBasicMaterial({
    color: 0x05070a,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  const slotShade = new THREE.Mesh(new THREE.PlaneGeometry(2.52, 0.024), slotShadeMat);
  slotShade.position.set(0, 0.260, 0.464);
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

  const shellGeo = new THREE.ExtrudeGeometry(roundedRectShape(THREE, 2.12, 1.38, 0.075), {
    depth: 0.48,
    bevelEnabled: true,
    bevelThickness: 0.042,
    bevelSize: 0.042,
    bevelSegments: 2,
    curveSegments: 5,
  });
  shellGeo.translate(0, 0, -0.18);
  const shellMesh = new THREE.Mesh(shellGeo, puttyMat);
  headGroup.add(shellMesh);

  // Classic tapered rear CRT cathode hump
  const humpGeo = new THREE.CylinderGeometry(0.58, 0.38, 0.52, 4, 1);
  humpGeo.rotateY(Math.PI / 4);
  humpGeo.rotateX(Math.PI / 2);
  humpGeo.scale(1.52, 0.96, 1.0);
  const humpMesh = new THREE.Mesh(humpGeo, puttyTrimMat);
  humpMesh.position.set(0, 0.03, -0.44);
  headGroup.add(humpMesh);

  // Instanced side cooling vents
  const ventInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.02, 0.032, 0.34), bezelMat, 12);
  const dummy = new THREE.Object3D();
  let vIdx = 0;
  for (const side of [-1, 1]) {
    for (let row = 0; row < 6; row++) {
      dummy.position.set(side * 1.10, -0.26 + row * 0.105, -0.02);
      dummy.updateMatrix();
      ventInst.setMatrixAt(vIdx++, dummy.matrix);
    }
  }
  ventInst.instanceMatrix.needsUpdate = true;
  headGroup.add(ventInst);

  // Recessed charcoal screen bezel — aperture 1.66 x 1.12 matches 520 x 352 overlay (1.482 vs 1.477)
  const apW = 1.66;
  const apH = 1.12;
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
  bezelGeo.translate(0, 0, 0.282);
  const bezelMesh = new THREE.Mesh(bezelGeo, bezelMat);
  headGroup.add(bezelMesh);

  // Gently curved CRT phosphor glass
  const glassGeo = new THREE.PlaneGeometry(apW + 0.02, apH + 0.02, 16, 12);
  const gPos = glassGeo.attributes.position;
  for (let i = 0; i < gPos.count; i++) {
    const gx = gPos.getX(i) / (apW / 2);
    const gy = gPos.getY(i) / (apH / 2);
    gPos.setZ(i, 0.020 * Math.max(0, 1 - gx * gx) * Math.max(0, 1 - gy * gy));
  }
  glassGeo.computeVertexNormals();
  const glassMesh = new THREE.Mesh(glassGeo, screenGlassMat);
  glassMesh.position.set(0, 0, 0.306);
  glassMesh.name = 'kiosk-crt-glass';
  headGroup.add(glassMesh);

  // 4 Exact homography corners tucked cleanly inside CRT bezel aperture
  const cZ = 0.328;
  const cornerTL = new THREE.Object3D();
  const cornerTR = new THREE.Object3D();
  const cornerBR = new THREE.Object3D();
  const cornerBL = new THREE.Object3D();
  cornerTL.position.set(-apW / 2 + 0.016, apH / 2 - 0.016, cZ);
  cornerTR.position.set(apW / 2 - 0.016, apH / 2 - 0.016, cZ);
  cornerBR.position.set(apW / 2 - 0.016, -apH / 2 + 0.016, cZ);
  cornerBL.position.set(-apW / 2 + 0.016, -apH / 2 + 0.016, cZ);
  headGroup.add(cornerTL, cornerTR, cornerBR, cornerBL);

  // ---- Companion Desk Props on the Walnut Table (planted strictly on Y = 0) ----
  // 1. Etched Steel Metric Ruler at world (X = -1.78, Z = -3.45) -> local (-1.78, 0, +0.35)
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

  // 2. Vintage Brass & Ebony Fountain Pen at world (X = +1.72, Z = -3.55) -> local (+1.72, 0, +0.25)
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
    clickTargets: [pressButton, glassMesh, bezelMesh],
    slotLocal: { x: 0, y: 0.22, z: 0.46 },
    setButtonPress(amount) {
      const a = Math.max(0, Math.min(1, amount));
      pressButton.position.z = 0.456 - a * 0.026;
    },
    setLedState(mode) {
      if (mode === 'hover') {
        ledMat.color.setHex(0x8af0c4);
        ledMat.emissive.setHex(0x4ad89d);
        ledMat.emissiveIntensity = 1.85;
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
    setIdleTilt(rx, ry) {
      machineGroup.rotation.x = rx;
      machineGroup.rotation.y = ry;
    },
    setVibration(yOffset) {
      machineGroup.position.y = yOffset;
    },
    dispose() {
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
