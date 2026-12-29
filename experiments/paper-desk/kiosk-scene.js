// Act 1 — Compact Retro 3D Print-Kiosk ("ENUHRI PRESS · MK-IV")
// Vendored Three.js r170, zero external CDN dependencies.
// Features:
//  - Molded putty CRT terminal tilted ~9 deg upward with recessed bezel & rear CRT ribs
//  - Compact lower printing mouth directly under chin with rotating ribbed rubber rollers
//  - Brushed anodized tear-bar lip, pre-loaded cream newsprint lip, chunky 3D press button & LED
//  - Exact 4-corner CSS matrix3d homography locking sharp HTML monitor UI inside the bezel
//  - 4-stage choreographed print-to-table sequence: Ignition -> Crane Down + Curved Paper Extrusion -> Aerial Overhead Pan -> Act 2 Handoff

function solveHomography(src, dst) {
  // Maps 4 src points [(x,y)...] to 4 dst points [(x,y)...] -> CSS matrix3d string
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
  // Column-major 4x4 CSS matrix3d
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

  // Subtle architectural corner crosshairs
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

function createNewspaperTexture(THREE) {
  const w = 1024;
  const h = 1280;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  // Warm newsprint stock
  ctx.fillStyle = '#F4EEE1';
  ctx.fillRect(0, 0, w, h);

  // Subtle paper fibers
  for (let i = 0; i < 650; i++) {
    const x = ((i * 197) % w);
    const y = ((i * 353) % h);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(92, 74, 48, 0.045)' : 'rgba(255, 255, 255, 0.08)';
    ctx.fillRect(x, y, (i % 5) + 1, 2);
  }

  // Top double broadsheet rules
  ctx.fillStyle = '#181A1F';
  ctx.fillRect(54, 48, w - 108, 6);
  ctx.fillRect(54, 62, w - 108, 2);

  // Meta bar
  ctx.font = '600 20px "IBM Plex Mono", Consolas, monospace';
  ctx.fillStyle = '#4A4E57';
  ctx.textBaseline = 'top';
  ctx.fillText('MANILA · VOL. 04', 56, 76);
  ctx.textAlign = 'right';
  ctx.fillText('INTERACTIVE EDITION', w - 56, 76);
  ctx.textAlign = 'left';

  // Masthead
  ctx.font = '700 84px "Newsreader", Georgia, serif';
  ctx.fillStyle = '#181A1F';
  ctx.textAlign = 'center';
  ctx.fillText('THE DAILY ENUHRI', w / 2, 114);

  // Masthead underline + subtitle
  ctx.fillRect(54, 214, w - 108, 3);
  ctx.font = '500 25px "IBM Plex Sans", system-ui, sans-serif';
  ctx.fillStyle = '#B8322A';
  ctx.fillText('JENDRICK CONICONDE · UI · FRONT-END · QA · SYSTEMS', w / 2, 232);
  ctx.fillStyle = '#181A1F';
  ctx.fillRect(54, 272, w - 108, 2);

  // Lead headline
  ctx.textAlign = 'left';
  ctx.font = '700 42px "Newsreader", Georgia, serif';
  ctx.fillText('Fresh Off the Press:', 58, 306);
  ctx.fillText('Three Flagship Builds', 58, 358);

  // Lead body mock columns
  ctx.fillStyle = '#31353D';
  ctx.font = '400 22px "IBM Plex Sans", system-ui, sans-serif';
  const lines = [
    'BSIT developer in Manila building',
    'clear interfaces, resilient AI flows,',
    'and verified QA workflows across',
    'web, mobile, and retro 3D scenes.',
  ];
  lines.forEach((l, i) => ctx.fillText(l, 58, 434 + i * 32));

  // Column halftone visual frame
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

  // Horizontal rule
  ctx.fillStyle = '#181A1F';
  ctx.fillRect(54, 600, w - 108, 2);

  // 3 broadsheet columns below
  const cols = [
    { num: '01', name: 'KURO STUDIO', tag: 'Next.js · AI Failover' },
    { num: '02', name: 'UDM-RADAR', tag: 'PHP · MySQL · Python' },
    { num: '03', name: 'STUDYQUEST', tag: 'Django · Gamified' },
  ];
  cols.forEach((col, i) => {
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

  // Dashed perforation line near bottom
  ctx.strokeStyle = '#B8322A';
  ctx.lineWidth = 3;
  ctx.setLineDash([14, 10]);
  ctx.beginPath();
  ctx.moveTo(54, 1110);
  ctx.lineTo(w - 54, 1110);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = '#B8322A';
  ctx.font = '600 22px "IBM Plex Mono", Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.fillText('DRAG OR CLICK PERFORATION TO INSPECT', w / 2, 1140);

  // Subtle top lip shadow darkening
  const lipShade = ctx.createLinearGradient(0, 0, 0, 68);
  lipShade.addColorStop(0, 'rgba(18, 20, 24, 0.22)');
  lipShade.addColorStop(1, 'rgba(18, 20, 24, 0)');
  ctx.fillStyle = lipShade;
  ctx.fillRect(0, 0, w, 68);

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
  // Crisp horizontal ribs so spinning reads clearly
  for (let y = 0; y < c.height; y += 16) {
    ctx.fillStyle = '#323842';
    ctx.fillRect(0, y, c.width, 6);
    ctx.fillStyle = '#111418';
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
  scene.fog = new THREE.Fog(0x13171d, 6.2, 13.5);

  const camera = new THREE.PerspectiveCamera(34, 16 / 9, 0.08, 28);

  // ---- Lighting: Warm studio desk lamp + cool slate bounce ----
  const hemiLight = new THREE.HemisphereLight(0xc2d0e0, 0x26211a, 0.72);
  scene.add(hemiLight);

  const keyLamp = new THREE.SpotLight(0xfff1d6, 11.5, 16, Math.PI * 0.36, 0.58, 1.3);
  keyLamp.position.set(1.65, 3.85, 2.55);
  keyLamp.target.position.set(0, 0.52, 0.25);
  keyLamp.castShadow = true;
  keyLamp.shadow.mapSize.set(1024, 1024);
  keyLamp.shadow.bias = -0.0005;
  keyLamp.shadow.normalBias = 0.025;
  scene.add(keyLamp);
  scene.add(keyLamp.target);

  const rimLight = new THREE.DirectionalLight(0x7ba1d8, 0.85);
  rimLight.position.set(-2.6, 2.4, -1.8);
  scene.add(rimLight);

  const mouthLight = new THREE.PointLight(0xffcf7f, 0.35, 1.8, 1.8);
  mouthLight.position.set(0, 0.32, 0.85);
  scene.add(mouthLight);

  // ---- Shared Materials ----
  const matTex = createCuttingMatTexture(THREE);
  const tableMat = new THREE.MeshStandardMaterial({
    map: matTex,
    roughness: 0.82,
    metalness: 0.06,
  });
  const puttyMat = new THREE.MeshStandardMaterial({
    color: 0xddd3c1,
    roughness: 0.62,
    metalness: 0.04,
  });
  const puttyTrimMat = new THREE.MeshStandardMaterial({
    color: 0xc4b8a3,
    roughness: 0.68,
    metalness: 0.04,
  });
  const bezelMat = new THREE.MeshStandardMaterial({
    color: 0x1a1f27,
    roughness: 0.52,
    metalness: 0.14,
  });
  const cavityMat = new THREE.MeshStandardMaterial({
    color: 0x0b0e12,
    roughness: 0.94,
    metalness: 0.05,
  });
  const tearBarMat = new THREE.MeshStandardMaterial({
    color: 0xa2a7b0,
    roughness: 0.30,
    metalness: 0.78,
  });
  const rubberMat = new THREE.MeshStandardMaterial({
    color: 0x16191e,
    roughness: 0.88,
    metalness: 0.02,
  });
  const rollerTex = createRollerTexture(THREE);
  const rollerMat = new THREE.MeshStandardMaterial({
    map: rollerTex,
    roughness: 0.65,
    metalness: 0.12,
  });
  const buttonMat = new THREE.MeshStandardMaterial({
    color: 0xc74233,
    emissive: new THREE.Color(0x3a0b07),
    emissiveIntensity: 0.25,
    roughness: 0.38,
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

  // ---- Studio Cutting-Mat Desk Surface ----
  const tableMesh = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), tableMat);
  tableMesh.rotation.x = -Math.PI / 2;
  tableMesh.receiveShadow = true;
  scene.add(tableMesh);

  // Subtle decorative ruler strip to left of kiosk grounding scale
  const rulerMat = new THREE.MeshStandardMaterial({ color: 0x3b434e, roughness: 0.42, metalness: 0.62 });
  const rulerMesh = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.008, 1.38), rulerMat);
  rulerMesh.position.set(-1.16, 0.004, 0.18);
  rulerMesh.rotation.y = 0.08;
  rulerMesh.castShadow = true;
  rulerMesh.receiveShadow = true;
  scene.add(rulerMesh);

  // ---- Compact Print-Kiosk Root Group ----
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

  // 4 rubber desk feet seated cleanly at y = 0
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

  // ---- Lower Compact Printer Plinth Base (y: 0.04 -> 0.42) ----
  const plinthShape = roundedRect(1.48, 0.36, 0.045);
  const plinthGeo = new THREE.ExtrudeGeometry(plinthShape, {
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

  // Subtle recessed waist shadow collar separating printer mouth from CRT head
  const collarMesh = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.036, 0.76), bezelMat);
  collarMesh.position.set(0, 0.435, -0.02);
  kioskGroup.add(collarMesh);

  // ---- Recessed Front Printing Mouth (directly under monitor chin) ----
  const mouthFrameShape = roundedRect(1.06, 0.172, 0.024);
  mouthFrameShape.holes.push(roundedRect(0.95, 0.104, 0.012));
  const mouthFrameGeo = new THREE.ExtrudeGeometry(mouthFrameShape, {
    depth: 0.038,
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

  // Dark inner throat cavity
  const throatMesh = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.10, 0.12), cavityMat);
  throatMesh.position.set(-0.14, 0.215, 0.335);
  kioskGroup.add(throatMesh);

  // Two ribbed rotating dark-rubber printing rollers clearly visible above/below paper lip
  const rollerGeo = new THREE.CylinderGeometry(0.028, 0.028, 0.91, 20);
  rollerGeo.rotateZ(Math.PI / 2);
  const topRoller = new THREE.Mesh(rollerGeo, rollerMat);
  topRoller.position.set(-0.14, 0.236, 0.382);
  kioskGroup.add(topRoller);

  const botRoller = new THREE.Mesh(rollerGeo, rollerMat);
  botRoller.position.set(-0.14, 0.180, 0.382);
  kioskGroup.add(botRoller);

  // Brushed metallic tear-bar lip framing upper front edge of slot
  const tearBarMesh = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.014, 0.036), tearBarMat);
  tearBarMesh.position.set(-0.14, 0.264, 0.415);
  tearBarMesh.rotation.x = 0.28;
  tearBarMesh.castShadow = true;
  kioskGroup.add(tearBarMesh);

  // Subtle front paper-guide tray lip below slot
  const trayLip = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.016, 0.095), puttyMat);
  trayLip.position.set(-0.14, 0.142, 0.415);
  trayLip.rotation.x = 0.14;
  trayLip.receiveShadow = true;
  kioskGroup.add(trayLip);

  // ---- Front-Right Chin Hardware Button & Status LED ----
  const btnCollar = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.14, 0.036), bezelMat);
  btnCollar.position.set(0.54, 0.215, 0.388);
  kioskGroup.add(btnCollar);

  const pressButton = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.095, 0.056), buttonMat);
  pressButton.position.set(0.54, 0.215, 0.412);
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

  // Tiny brass nameplate on lower front-left chin
  const badgeMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.065), nameplateMat);
  badgeMesh.position.set(-0.37, 0.352, 0.411);
  kioskGroup.add(badgeMesh);

  // ---- Upper Monitor Head (tilted upward ~9 deg toward viewer) ----
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.90, -0.02);
  headGroup.rotation.x = -0.155; // ~9 deg upward tilt
  kioskGroup.add(headGroup);

  const shellShape = roundedRect(1.52, 0.98, 0.065);
  const shellGeo = new THREE.ExtrudeGeometry(shellShape, {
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

  // Molded rear CRT hump for unmistakable retro desktop silhouette
  const humpGeo = new THREE.CylinderGeometry(0.46, 0.32, 0.48, 4, 1);
  humpGeo.rotateY(Math.PI / 4);
  humpGeo.rotateX(Math.PI / 2);
  humpGeo.scale(1.42, 0.90, 1.0);
  const humpMesh = new THREE.Mesh(humpGeo, puttyTrimMat);
  humpMesh.position.set(0, 0.02, -0.40);
  humpMesh.castShadow = true;
  headGroup.add(humpMesh);

  // Side cooling vent slots (instanced on left & right cheeks)
  const ventGeo = new THREE.BoxGeometry(0.018, 0.026, 0.30);
  const ventInst = new THREE.InstancedMesh(ventGeo, bezelMat, 12);
  const dummy = new THREE.Object3D();
  let vIdx = 0;
  for (let side of [-1, 1]) {
    for (let row = 0; row < 6; row++) {
      dummy.position.set(side * 0.794, -0.18 + row * 0.075, -0.02);
      dummy.updateMatrix();
      ventInst.setMatrixAt(vIdx++, dummy.matrix);
    }
  }
  ventInst.instanceMatrix.needsUpdate = true;
  headGroup.add(ventInst);

  // Recessed dark charcoal CRT bezel frame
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

  // Slightly curved CRT glass surface sitting cleanly inside bezel recess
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

  // 4 Exact Corner Markers for CSS matrix3d Homography Overlay (tucked neatly inside bezel recess)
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

  // ---- Dynamic Curved 3D Newsprint Sheet Mesh ----
  // UV row v=0 is bottom (peeks out first!), v=1 is top masthead emerging after?
  // Better: flip layout so v=1 (top masthead) peeks FIRST out of the printing mouth!
  const paperW = 0.88;
  const paperL = 1.12;
  const segX = 4;
  const segZ = 34;
  const paperGeo = new THREE.PlaneGeometry(paperW, paperL, segX, segZ);
  const paperMesh = new THREE.Mesh(paperGeo, paperMat);
  paperMesh.position.set(-0.14, 0, 0);
  paperMesh.castShadow = true;
  paperMesh.receiveShadow = true;
  kioskGroup.add(paperMesh);

  // Precompute base grid coordinates:
  // v=1 (masthead THE DAILY ENUHRI) stays toward -Z (top on both crane & aerial views),
  // v=0 (bottom columns & perforation) feeds first toward +Z so it reads right-side-up!
  const pAttr = paperGeo.attributes.position;
  const uvAttr = paperGeo.attributes.uv;
  const basePaper = [];
  for (let i = 0; i < pAttr.count; i++) {
    const bx = pAttr.getX(i);
    const v = uvAttr.getY(i);
    const distFromLead = v;
    basePaper.push({ bx, distFromLead });
  }

  function updatePaperMesh(extrudeAmt, flattenAmt, hoverTwitch = 0) {
    // extrudeAmt: 0.08 (rest peek) -> 1.0 (full broadsheet fed out)
    // flattenAmt: 0 (curled from mouth) -> 1 (flat on desk gliding forward into center frame)
    const mouthY = 0.208;
    const mouthZ = 0.36;
    const visibleLen = paperL * Math.max(0.06, extrudeAmt) + hoverTwitch * 0.032;
    const slideCenterZ = lerp(0.0, 0.72, flattenAmt);
    const slideCenterX = lerp(-0.14, 0.0, flattenAmt);

    paperMesh.position.x = slideCenterX;

    for (let i = 0; i < pAttr.count; i++) {
      const { bx, distFromLead } = basePaper[i];
      // Distance along sheet from the mouth (s = 0 at mouth, s = visibleLen at leading edge)
      const s = (1 - distFromLead) * paperL; // 0 at trailing end, paperL at masthead lead
      const outDist = s - (paperL - visibleLen); // >0 means outside the slot

      let y;
      let z;
      if (flattenAmt < 1) {
        if (outDist <= 0) {
          // Still inside the throat/printer body — stay flat inside
          y = mouthY;
          z = mouthZ + outDist;
        } else {
          // Graceful physical droop over the front tray onto the cutting mat (never below y=0.008)
          const t = outDist;
          const dropCurve = Math.sin(Math.min(Math.PI * 0.5, t * 2.1));
          const settledY = Math.max(0.012, mouthY - dropCurve * 0.205);
          const forwardZ = mouthZ + t * 0.94 + Math.sin(t * 2.6) * 0.015;
          y = settledY;
          z = forwardZ;
        }
      } else {
        y = 0.012;
        z = mouthZ + (1 - distFromLead) * paperL;
      }

      if (flattenAmt > 0 && flattenAmt < 1) {
        const flatZ = 0.42 + (1 - distFromLead) * paperL * 0.96 + slideCenterZ * 0.55;
        const flatY = 0.012;
        const f = easeInOutCubic(flattenAmt);
        y = lerp(y, flatY, f);
        z = lerp(z, flatZ, f);
      } else if (flattenAmt >= 1) {
        y = 0.012;
        z = 0.42 + (1 - distFromLead) * paperL * 0.96 + slideCenterZ * 0.55;
      }

      // Gentle paper curl at edges before flattening
      const edgeCurl =
        (1 - flattenAmt) *
        Math.max(0, Math.abs(bx) / (paperW / 2) - 0.55) *
        (outDist > 0 ? 0.018 : 0);
      pAttr.setXYZ(i, bx, y + edgeCurl, z);
    }
    pAttr.needsUpdate = true;
    paperGeo.computeVertexNormals();
  }

  // Initial rest paper lip (~7.5% peeking out of the mouth!)
  updatePaperMesh(0.08, 0, 0);

  // ---- Camera Framing Presets (Desktop breathing room clear of Pull-Ribbon + Aspect-Fit Portrait) ----
  function getCameraPresets(vw, vh) {
    const portrait = vw < vh;
    if (portrait) {
      const aspect = Math.max(0.38, vw / Math.max(1, vh));
      const fov = 38;
      const tanHalf = Math.tan(THREE.MathUtils.degToRad(fov / 2));
      const idleZ = Math.max(3.55, 0.91 / (tanHalf * aspect));
      const craneZ = Math.max(2.0, 0.68 / (tanHalf * aspect));
      const aerialY = Math.max(2.8, 0.72 / (tanHalf * aspect));
      return {
        idle: { pos: [0, 1.38 + (idleZ - 4.2) * 0.14, idleZ], target: [0, 0.56, 0.06], fov },
        crane: { pos: [0.34, 0.62, craneZ], target: [-0.08, 0.22, 0.48], fov: 36 },
        aerial: { pos: [0, aerialY, 1.32], target: [0, 0.0, 1.18], fov: 38 },
      };
    }
    if (vw <= 1300) {
      return {
        idle: { pos: [0, 1.38, 3.88], target: [0, 0.65, 0.04], fov: 34 },
        crane: { pos: [0.68, 0.66, 1.72], target: [-0.06, 0.22, 0.50], fov: 35 },
        aerial: { pos: [0, 3.25, 1.24], target: [0, 0.0, 1.16], fov: 36 },
      };
    }
    return {
      idle: { pos: [0, 1.38, 3.74], target: [0, 0.65, 0.04], fov: 34 },
      crane: { pos: [0.72, 0.66, 1.66], target: [-0.06, 0.22, 0.52], fov: 35 },
      aerial: { pos: [0, 3.18, 1.22], target: [0, 0.0, 1.14], fov: 35 },
    };
  }

  // ---- Runtime State ----
  let width = Math.max(1, window.innerWidth);
  let height = Math.max(1, window.innerHeight);
  let paused = false;
  let disposed = false;
  let contextLost = false;
  let rafId = null;

  let mode = 'idle'; // 'idle' | 'printing' | 'done'
  let printStartMs = 0;
  let lastStage = 'idle';

  // Idle pointer parallax & hover twitch
  let pointerNDCX = 0;
  let pointerNDCY = 0;
  let smoothPX = 0;
  let smoothPY = 0;
  let hoverPrint = false;
  let smoothTwitch = 0;

  const raycaster = new THREE.Raycaster();
  const clickVec = new THREE.Vector2();

  // Base HTML monitor logical size for homography transform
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

    let camX = presets.idle.pos[0];
    let camY = presets.idle.pos[1];
    let camZ = presets.idle.pos[2];
    let tgtX = presets.idle.target[0];
    let tgtY = presets.idle.target[1];
    let tgtZ = presets.idle.target[2];
    let fov = presets.idle.fov;
    let overlayOpacity = 1;

    if (mode === 'idle') {
      smoothPX = lerp(smoothPX, pointerNDCX, 0.08);
      smoothPY = lerp(smoothPY, pointerNDCY, 0.08);
      smoothTwitch = lerp(smoothTwitch, hoverPrint ? 1 : 0, 0.14);

      kioskGroup.rotation.y = smoothPX * 0.042;
      kioskGroup.rotation.x = -smoothPY * 0.020;
      kioskGroup.position.y = 0;

      pressButton.position.z = 0.412;
      ledMat.color.setHex(hoverPrint ? 0x8af0c4 : 0xf4b956);
      ledMat.emissive.setHex(hoverPrint ? 0x4ad89d : 0xf4b956);
      ledMat.emissiveIntensity = hoverPrint ? 1.8 : 1.35;
      mouthLight.intensity = hoverPrint ? 0.52 : 0.30;

      const microJitter = hoverPrint ? Math.sin(now * 0.024) * 0.18 + 0.82 : 0;
      updatePaperMesh(0.08, 0, smoothTwitch * microJitter);
      overlayOpacity = 1;
    } else if (mode === 'printing') {
      const elapsed = (now - printStartMs) / 1000;
      kioskGroup.rotation.y = lerp(kioskGroup.rotation.y, 0, 0.16);
      kioskGroup.rotation.x = lerp(kioskGroup.rotation.x, 0, 0.16);

      // Stage 1: Ignition (0.00 -> 0.35s)
      if (elapsed < 0.35) {
        if (lastStage !== 'ignition') {
          lastStage = 'ignition';
          onStageChange?.('ignition');
        }
        const t = easeOutCubic(elapsed / 0.35);
        pressButton.position.z = lerp(0.412, 0.386, t);
        ledMat.color.setHex(0x68e0b4);
        ledMat.emissive.setHex(0x68e0b4);
        ledMat.emissiveIntensity = 2.0;
        mouthLight.color.setHex(0x68e0b4);
        mouthLight.intensity = 0.72;
        kioskGroup.position.y = Math.sin(t * Math.PI) * -0.014;
        kioskGroup.rotation.x = Math.sin(t * Math.PI) * 0.018;
        topRoller.rotation.x += 0.16;
        botRoller.rotation.x -= 0.16;
        rollerTex.offset.y += 0.025;
        updatePaperMesh(0.08 + t * 0.06, 0, 0);
        overlayOpacity = 1;
      }
      // Stage 2: Crane Down + Live 3D Paper Extrusion (0.35 -> 1.45s)
      else if (elapsed < 1.45) {
        if (lastStage !== 'extrude') {
          lastStage = 'extrude';
          onStageChange?.('extrude');
        }
        const t = (elapsed - 0.35) / 1.10;
        const camT = easeInOutCubic(Math.min(1, t * 1.12));
        camX = lerp(presets.idle.pos[0], presets.crane.pos[0], camT);
        camY = lerp(presets.idle.pos[1], presets.crane.pos[1], camT);
        camZ = lerp(presets.idle.pos[2], presets.crane.pos[2], camT);
        tgtX = lerp(presets.idle.target[0], presets.crane.target[0], camT);
        tgtY = lerp(presets.idle.target[1], presets.crane.target[1], camT);
        tgtZ = lerp(presets.idle.target[2], presets.crane.target[2], camT);
        fov = lerp(presets.idle.fov, presets.crane.fov, camT);

        pressButton.position.z = lerp(0.386, 0.402, Math.min(1, t * 2));
        kioskGroup.position.y = Math.sin(elapsed * 28) * 0.002;
        topRoller.rotation.x += 0.24;
        botRoller.rotation.x -= 0.24;
        rollerTex.offset.y += 0.036;

        const extrudeAmt = lerp(0.18, 0.98, easeOutCubic(t));
        updatePaperMesh(extrudeAmt, 0, 0);
        overlayOpacity = Math.max(0, 1 - t * 1.9);
      }
      // Stage 3: Aerial Overhead Pan + Newspaper Slides Flat (1.45 -> 2.35s)
      else if (elapsed < 2.35) {
        if (lastStage !== 'aerial') {
          lastStage = 'aerial';
          onStageChange?.('aerial');
        }
        const t = (elapsed - 1.45) / 0.90;
        const camT = easeInOutCubic(t);
        camX = lerp(presets.crane.pos[0], presets.aerial.pos[0], camT);
        camY = lerp(presets.crane.pos[1], presets.aerial.pos[1], camT);
        camZ = lerp(presets.crane.pos[2], presets.aerial.pos[2], camT);
        tgtX = lerp(presets.crane.target[0], presets.aerial.target[0], camT);
        tgtY = lerp(presets.crane.target[1], presets.aerial.target[1], camT);
        tgtZ = lerp(presets.crane.target[2], presets.aerial.target[2], camT);
        fov = lerp(presets.crane.fov, presets.aerial.fov, camT);

        kioskGroup.position.y = 0;
        pressButton.position.z = 0.412;
        mouthLight.intensity = lerp(0.72, 0.25, t);
        updatePaperMesh(1.0, Math.min(1, t * 1.15), 0);
        overlayOpacity = 0;
      }
      // Stage 4: Complete -> Seamless Hand-Off to Live Act 2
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

  // Expose tiny QA time-scrub hook (never runs in normal user browsing)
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

  // ---- Input Handlers ----
  const onPointerMove = (e) => {
    if (mode !== 'idle') return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const rect = canvas.getBoundingClientRect();
    pointerNDCX = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    pointerNDCY = -(((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1);
    // Subtle hover cursor when pointing at 3D red button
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
      smoothTwitch = 0;
      kioskGroup.position.y = 0;
      kioskGroup.rotation.set(0, 0, 0);
      pressButton.position.z = 0.412;
      mouthLight.color.setHex(0xffcf7f);
      mouthLight.intensity = 0.30;
      ledMat.color.setHex(0xf4b956);
      ledMat.emissive.setHex(0xf4b956);
      updatePaperMesh(0.08, 0, 0);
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
        cameraPos: camera.position.toArray().map((n) => +n.toFixed(2)),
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
