// Act 1 — Compact Retro 3D Print-Kiosk ("ENUHRI PRESS · MK-IV"), Iteration 2
// Vendored Three.js r170, zero external CDN dependencies.
// Iteration 2 upgrades:
//  - Strictly straight-on camera (x = 0) through idle, ignition, and printing extrusion
//  - Slight up (+Δy) & forward (-Δz) camera shift angled straight down onto the mouth & mat
//  - Arc-length marched gravity-bend -> table-contact straightening J-curve on the 3D newsprint mesh
//  - Aerial top-down pan (x = 0) ONLY once the flat straightened sheet slides forward across the table
//  - Etched cm tick marks on the steel ruler + visible rubber feed rollers + soft tear-bar contact shadow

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
  tex.repeat.set(6, 6);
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

function createNewspaperTexture(THREE) {
  const w = 1024;
  const h = 1280;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#F4EEE1';
  ctx.fillRect(0, 0, w, h);

  for (let i = 0; i < 650; i++) {
    const x = (i * 197) % w;
    const y = (i * 353) % h;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(92, 74, 48, 0.045)' : 'rgba(255, 255, 255, 0.08)';
    ctx.fillRect(x, y, (i % 5) + 1, 2);
  }

  ctx.fillStyle = '#181A1F';
  ctx.fillRect(54, 48, w - 108, 6);
  ctx.fillRect(54, 62, w - 108, 2);

  ctx.font = '600 20px "IBM Plex Mono", Consolas, monospace';
  ctx.fillStyle = '#4A4E57';
  ctx.textBaseline = 'top';
  ctx.fillText('MANILA · VOL. 04', 56, 76);
  ctx.textAlign = 'right';
  ctx.fillText('INTERACTIVE EDITION', w - 56, 76);
  ctx.textAlign = 'left';

  ctx.font = '700 84px "Newsreader", Georgia, serif';
  ctx.fillStyle = '#181A1F';
  ctx.textAlign = 'center';
  ctx.fillText('THE DAILY ENUHRI', w / 2, 114);

  ctx.fillRect(54, 214, w - 108, 3);
  ctx.font = '500 25px "IBM Plex Sans", system-ui, sans-serif';
  ctx.fillStyle = '#B8322A';
  ctx.fillText('JENDRICK CONICONDE · UI · FRONT-END · QA · SYSTEMS', w / 2, 232);
  ctx.fillStyle = '#181A1F';
  ctx.fillRect(54, 272, w - 108, 2);

  ctx.textAlign = 'left';
  ctx.font = '700 42px "Newsreader", Georgia, serif';
  ctx.fillText('Fresh Off the Press:', 58, 306);
  ctx.fillText('Three Flagship Builds', 58, 358);

  ctx.fillStyle = '#31353D';
  ctx.font = '400 22px "IBM Plex Sans", system-ui, sans-serif';
  [
    'BSIT developer in Manila building',
    'clear interfaces, resilient AI flows,',
    'and verified QA workflows across',
    'web, mobile, and retro 3D scenes.',
  ].forEach((l, i) => ctx.fillText(l, 58, 434 + i * 32));

  ctx.fillStyle = '#1F2630';
  ctx.fillRect(540, 306, 428, 260);
  ctx.fillStyle = '#E4D0AE';
  ctx.fillRect(560, 326, 388, 36);
  ctx.fillStyle = '#181A1F';
  ctx.font = '700 20px "IBM Plex Mono", Consolas, monospace';
  ctx.fillText('01 KURO · SLAY HACKS 2026', 574, 334);
  ctx.fillStyle = '#68E0B4';
  ctx.fillRect(560, 382, 180, 14);
  ctx.fillStyle = '#F7E3B5';
  ctx.fillRect(560, 412, 320, 10);
  ctx.fillStyle = '#8FA0B5';
  ctx.fillRect(560, 434, 280, 10);
  ctx.fillRect(560, 456, 340, 10);
  ctx.fillStyle = '#B8322A';
  ctx.fillRect(560, 496, 150, 42);
  ctx.fillStyle = '#F4EEE1';
  ctx.font = '700 18px "IBM Plex Mono", Consolas, monospace';
  ctx.fillText('LIVE EDITION', 572, 508);

  ctx.fillStyle = '#181A1F';
  ctx.fillRect(54, 600, w - 108, 2);

  [
    { num: '01', name: 'KURO STUDIO', tag: 'Next.js · AI Failover' },
    { num: '02', name: 'UDM-RADAR', tag: 'PHP · MySQL · Python' },
    { num: '03', name: 'STUDYQUEST', tag: 'Django · Gamified' },
  ].forEach((col, i) => {
    const cx = 56 + i * 314;
    if (i > 0) {
      ctx.fillStyle = '#C9BFA9';
      ctx.fillRect(cx - 16, 624, 2, 460);
    }
    ctx.fillStyle = '#B8322A';
    ctx.font = '700 20px "IBM Plex Mono", Consolas, monospace';
    ctx.fillText(`ARTICLE ${col.num}`, cx, 636);
    ctx.fillStyle = '#181A1F';
    ctx.font = '700 30px "Newsreader", Georgia, serif';
    ctx.fillText(col.name, cx, 670);
    ctx.fillStyle = '#535862';
    ctx.font = '500 18px "IBM Plex Mono", Consolas, monospace';
    ctx.fillText(col.tag, cx, 712);

    ctx.fillStyle = '#DED4BE';
    ctx.fillRect(cx, 756, 276, 130);
    ctx.strokeStyle = '#181A1F';
    ctx.lineWidth = 2;
    ctx.strokeRect(cx + 1, 757, 274, 128);
    ctx.fillStyle = '#4E535B';
    for (let r = 0; r < 5; r++) {
      ctx.fillRect(cx, 910 + r * 26, r === 4 ? 190 : 272, 10);
    }
  });

  // Silver foil scratch-off strip preview graphic near bottom of printed edition
  ctx.fillStyle = '#BCC2CB';
  ctx.fillRect(54, 1104, w - 108, 92);
  ctx.strokeStyle = '#5D6470';
  ctx.lineWidth = 2;
  ctx.strokeRect(54, 1104, w - 108, 92);
  ctx.fillStyle = '#2B3038';
  ctx.font = '600 22px "IBM Plex Mono", Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.fillText('SCRATCH FOIL TO REVEAL HOW IT WAS BUILT', w / 2, 1140);

  // Subtle top lip shadow
  const lipShade = ctx.createLinearGradient(0, 0, 0, 74);
  lipShade.addColorStop(0, 'rgba(18, 20, 24, 0.28)');
  lipShade.addColorStop(1, 'rgba(18, 20, 24, 0)');
  ctx.fillStyle = lipShade;
  ctx.fillRect(0, 0, w, 74);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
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
  onHardwarePrint,
  onStageChange,
  onSequenceComplete,
  onFallbackRequired,
}) {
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
  scene.background = new THREE.Color(0x13171d);
  scene.fog = new THREE.Fog(0x13171d, 6.4, 14.0);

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
  const paperTex = createNewspaperTexture(THREE);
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

  function updatePaperMesh(extrudeAmt, slideFlatAmt, hoverTwitch = 0) {
    const visibleLen = paperL * Math.max(0.08, extrudeAmt) + hoverTwitch * 0.028;
    const flatShiftZ = lerp(0, 0.56, easeInOutCubic(slideFlatAmt));
    const centerShiftX = lerp(-0.14, 0.0, easeInOutCubic(slideFlatAmt));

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

      if (slideFlatAmt > 0) {
        const f = easeInOutCubic(slideFlatAmt);
        const flatZ = SLOT_Z + 0.08 + s + flatShiftZ;
        y = lerp(y, TABLE_Y, f);
        z = lerp(z, flatZ, f);
      }

      // Delicate side edge curl only while unsupported in mid-air
      const edgeCurl =
        !prof.onTable && outDist > 0 && slideFlatAmt < 0.8
          ? (1 - slideFlatAmt) * Math.max(0, Math.abs(bx) / (paperW / 2) - 0.55) * 0.015
          : 0;

      const finalY = y + edgeCurl;
      pAttr.setXYZ(i, bx, finalY, z);
      if (finalY < minY) minY = finalY;
      if (finalY > maxY) maxY = finalY;
      if (prof.onTable || slideFlatAmt > 0.9) flatCount += 1;
    }

    pAttr.needsUpdate = true;
    paperGeo.computeVertexNormals();

    paperStats.minY = +minY.toFixed(4);
    paperStats.maxY = +maxY.toFixed(4);
    paperStats.flatVertices = flatCount;
    paperStats.maxDrop = +(SLOT_Y - minY).toFixed(4);
  }

  updatePaperMesh(0.09, 0, 0);

  // ---- Strictly Straight-On Camera Presets (x = 0 across EVERY stage!) ----
  function getCameraPresets(vw, vh) {
    const portrait = vw < vh;
    if (portrait) {
      const aspect = Math.max(0.38, vw / Math.max(1, vh));
      const fov = 38;
      const tanHalf = Math.tan(THREE.MathUtils.degToRad(fov / 2));
      const idleZ = Math.max(3.55, 0.91 / (tanHalf * aspect));
      const extrudeZ = Math.max(2.95, idleZ - 0.56);
      const aerialY = Math.max(3.0, 0.74 / (tanHalf * aspect));
      return {
        idle: { pos: [0, 1.38 + (idleZ - 4.2) * 0.14, idleZ], target: [0, 0.56, 0.06], fov },
        extrude: { pos: [0, 1.66 + (idleZ - 4.2) * 0.10, extrudeZ], target: [0, 0.24, 0.52], fov: 36 },
        aerial: { pos: [0, aerialY, 1.24], target: [0, 0.0, 1.20], fov: 38 },
      };
    }
    if (vw <= 1300) {
      return {
        idle: { pos: [0, 1.38, 3.88], target: [0, 0.65, 0.04], fov: 34 },
        // Straight-on (x = 0): slightly UP (+0.28) & slightly FORWARD (-0.64)
        extrude: { pos: [0, 1.66, 3.24], target: [0, 0.28, 0.48], fov: 34 },
        aerial: { pos: [0, 3.30, 1.18], target: [0, 0.0, 1.14], fov: 36 },
      };
    }
    return {
      idle: { pos: [0, 1.38, 3.74], target: [0, 0.65, 0.04], fov: 34 },
      // Straight-on (x = 0): slightly UP (+0.28) & slightly FORWARD (-0.66)
      extrude: { pos: [0, 1.66, 3.08], target: [0, 0.26, 0.50], fov: 34 },
      aerial: { pos: [0, 3.16, 1.20], target: [0, 0.0, 1.16], fov: 35 },
    };
  }

  let width = Math.max(1, window.innerWidth);
  let height = Math.max(1, window.innerHeight);
  let paused = false;
  let disposed = false;
  let contextLost = false;
  let rafId = null;

  let mode = 'idle'; // 'idle' | 'printing' | 'done'
  let printStartMs = 0;
  let lastStage = 'idle';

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
      mouthLight.intensity = hoverPrint ? 0.52 : 0.32;

      const microJitter = hoverPrint ? Math.sin(now * 0.024) * 0.18 + 0.82 : 0;
      updatePaperMesh(0.09, 0, smoothTwitch * microJitter);
      overlayOpacity = 1;
    } else if (mode === 'printing') {
      const elapsed = (now - printStartMs) / 1000;
      // Lock rotation straight back to 0 immediately upon print so camera is 100% straight-on
      kioskGroup.rotation.y = 0;
      kioskGroup.rotation.x = 0;

      // Stage 1: Ignition (0.00 -> 0.30s)
      if (elapsed < 0.30) {
        if (lastStage !== 'ignition') {
          lastStage = 'ignition';
          onStageChange?.('ignition');
        }
        const t = easeOutCubic(elapsed / 0.30);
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
        updatePaperMesh(0.09 + t * 0.08, 0, 0);
        overlayOpacity = 1;
      }
      // Stage 2: Straight-On Slight Up+Forward + Live Gravity-Bend Extrusion (0.30 -> 1.55s)
      else if (elapsed < 1.55) {
        if (lastStage !== 'extrude') {
          lastStage = 'extrude';
          onStageChange?.('extrude');
        }
        const t = (elapsed - 0.30) / 1.25;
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

        // Smooth feed from 0.17 -> 1.00 (gravity bend -> tangent flat table straightening!)
        const extrudeAmt = lerp(0.17, 1.0, easeOutCubic(t));
        updatePaperMesh(extrudeAmt, 0, 0);
        overlayOpacity = Math.max(0, 1 - t * 1.9);
      }
      // Stage 3: Aerial Top-Down Pan ONLY Once Flat Sheet Slides Across Table (1.55 -> 2.45s)
      else if (elapsed < 2.45) {
        if (lastStage !== 'aerial') {
          lastStage = 'aerial';
          onStageChange?.('aerial');
        }
        const t = (elapsed - 1.55) / 0.90;
        const camT = easeInOutCubic(t);
        camX = 0;
        camY = lerp(presets.extrude.pos[1], presets.aerial.pos[1], camT);
        camZ = lerp(presets.extrude.pos[2], presets.aerial.pos[2], camT);
        tgtX = 0;
        tgtY = lerp(presets.extrude.target[1], presets.aerial.target[1], camT);
        tgtZ = lerp(presets.extrude.target[2], presets.aerial.target[2], camT);
        fov = lerp(presets.extrude.fov, presets.aerial.fov, camT);

        kioskGroup.position.y = 0;
        pressButton.position.z = 0.414;
        mouthLight.intensity = lerp(0.72, 0.24, t);
        updatePaperMesh(1.0, Math.min(1, t * 1.15), 0);
        overlayOpacity = 0;
      }
      // Stage 4: Seamless Hand-Off to Act 2 + Pause rAF
      else {
        mode = 'done';
        lastStage = 'done';
        overlayOpacity = 0;
        updatePaperMesh(1.0, 1.0, 0);
        onSequenceComplete?.();
      }
    }

    camera.position.set(camX, camY, camZ);
    camera.lookAt(tgtX, tgtY, tgtZ);
    if (Math.abs(camera.fov - fov) > 0.02) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }

    updateOverlayProjection(overlayOpacity);
    renderer.render(scene, camera);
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
    printStartMs = performance.now() - elapsedSec * 1000;
    if (freeze) {
      paused = true;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      renderAt(performance.now());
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
      mouthLight.color.setHex(0xffcf7f);
      mouthLight.intensity = 0.32;
      ledMat.color.setHex(0xf4b956);
      ledMat.emissive.setHex(0xf4b956);
      updatePaperMesh(0.09, 0, 0);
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
      };
    },
    dispose() {
      disposed = true;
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
