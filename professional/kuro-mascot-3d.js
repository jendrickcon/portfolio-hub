// On-demand procedural 3D Kuro controller for Portfolio Hub (zero-build ESM, Three.js r170).
// Loaded lazily via dynamic import() only when the visitor explicitly launches 3D Kuro.

import * as THREE from '/explore/vendor/three.module.min.js';
import {
  POOF_COMBO_TARGET,
  POOF_SPIN_DURATION_SEC,
  buildKuroMascotRig,
  computeMascotRigTargets,
  createInitialPlushPhysics,
  createInitialPointerState,
  createInitialPoofComboState,
  dampValue,
  disposeSharedPlushFurTexture,
  feedCircularRubSample,
  normalizePointerToStage,
  normalizeViewportPointerToMascot,
  registerKuroPokeCombo,
  resolveActiveEyeExpression,
  stepPlushPhysics,
  stepPointerState,
  TOUCH_HOLD_DEFAULT_MS,
  triggerPlushPoke,
  triggerPlushPoofSpin,
} from './kuro-mascot-rig.js';

const _eqDummy = new THREE.Object3D();

function detectWebGLSupport() {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return { supported: false, isSoftwareGl: false };
  }
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return { supported: false, isSoftwareGl: false };
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    const isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return { supported: true, isSoftwareGl };
  } catch {
    return { supported: false, isSoftwareGl: false };
  }
}

/**
 * Self-contained procedural studio PMREM environment matching RoomEnvironment lighting
 * with zero external addon imports (100% compatible with vendored Three.js r170).
 */
function createProceduralStudioEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x1e1915);

  const disposableGeos = [];
  const disposableMats = [];

  const addPanel = (w, h, d, color, pos, rot = null) => {
    const geo = new THREE.BoxGeometry(w, h, d);
    const mat = new THREE.MeshBasicMaterial({ color });
    disposableGeos.push(geo);
    disposableMats.push(mat);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(pos[0], pos[1], pos[2]);
    if (rot) mesh.rotation.set(rot[0], rot[1], rot[2]);
    envScene.add(mesh);
  };

  // Warm softbox key wall (upper front-left)
  addPanel(6, 5, 0.2, 0xfff0d8, [-4.5, 3.2, 4.2], [0, 0.65, 0]);
  // Cool rim fill panel (right-back)
  addPanel(5.5, 4.5, 0.2, 0xcbe9ff, [5.0, 2.2, -3.4], [0, -0.8, 0]);
  // Overhead studio skylight diffuser
  addPanel(7, 0.2, 7, 0xfaf3e8, [0, 5.8, 0.5]);
  // Warm golden bounce floor
  addPanel(9, 0.2, 9, 0x5c442c, [0, -4.5, 0]);
  // Subtle front soft fill so metallic/visor highlights stay crisp
  addPanel(4, 3, 0.2, 0xe8e0d6, [1.2, 0.6, 6.2]);

  const envTarget = pmrem.fromScene(envScene, 0.04);

  disposableGeos.forEach((g) => g.dispose());
  disposableMats.forEach((m) => m.dispose());
  pmrem.dispose();

  return envTarget;
}

const POOF_CLOUDS = Array.from({ length: 8 }, (_, idx) => {
  const angle = (idx / 8) * Math.PI * 2 - Math.PI / 5;
  const dist = idx % 2 === 0 ? 78 : 60;
  const tones = [
    { fill: '#FFF8EC', shade: '#E9D9BF' },
    { fill: '#F5E9D3', shade: '#D8C29F' },
    { fill: '#DFF9FF', shade: '#9FE8FA' },
    { fill: '#FFFDF6', shade: '#EFE0C4' },
  ];
  const tone = tones[idx % tones.length];
  return {
    dx: Math.round(Math.cos(angle) * dist),
    dy: Math.round(Math.sin(angle) * dist * 0.88),
    size: idx % 2 === 0 ? 38 : 30,
    fill: tone.fill,
    shade: tone.shade,
    delayMs: (idx % 3) * 24,
  };
});

const POOF_SPARKLES = Array.from({ length: 6 }, (_, idx) => {
  const angle = (idx / 6) * Math.PI * 2 + Math.PI / 6;
  const dist = idx % 2 === 0 ? 92 : 76;
  const palette = ['#FFE08A', '#5CE8FF', '#FFFBF0', '#F6C25B'];
  return {
    dx: Math.round(Math.cos(angle) * dist),
    dy: Math.round(Math.sin(angle) * dist * 0.88),
    size: idx % 2 === 0 ? 18 : 13,
    color: palette[idx % palette.length],
    delayMs: 24 + (idx % 3) * 20,
  };
});

function createPoofOverlayElement(reducedMotion) {
  const wrap = document.createElement('div');
  wrap.className = 'kuro-poof-burst';
  wrap.setAttribute('aria-hidden', 'true');
  wrap.dataset.poofBurst = 'active';

  const parts = [];
  for (const c of POOF_CLOUDS) {
    const h = Math.round(c.size * 0.82);
    parts.push(
      `<svg class="kuro-poof-cloud${reducedMotion ? ' is-static' : ''}" viewBox="0 0 64 52" width="${c.size}" height="${h}" style="--poof-x:${c.dx}px;--poof-y:${c.dy}px;animation-delay:${c.delayMs}ms">` +
        `<path d="M16 42 C8 42 4 35 6 28 C7 22 13 19 18 20 C21 12 31 9 39 13 C45 11 54 15 56 23 C61 26 62 34 57 39 C53 43 46 44 41 42 C35 46 23 46 16 42 Z" fill="${c.shade}" transform="translate(1.5,2.5)" opacity="0.78"/>` +
        `<path d="M16 41 C8 41 4 34 6 27 C7 21 13 18 18 19 C21 11 31 8 39 12 C45 10 54 14 56 22 C61 25 62 33 57 38 C53 42 46 43 41 41 C35 45 23 45 16 41 Z" fill="${c.fill}" stroke="#FFFFFF" stroke-width="1.5" stroke-opacity="0.65"/>` +
      `</svg>`
    );
  }
  for (const s of POOF_SPARKLES) {
    parts.push(
      `<svg class="kuro-poof-sparkle${reducedMotion ? ' is-static' : ''}" viewBox="0 0 28 28" width="${s.size}" height="${s.size}" style="--spark-x:${s.dx}px;--spark-y:${s.dy}px;animation-delay:${s.delayMs}ms">` +
        `<path d="M11 2 C12.1 8.8 14.2 10.9 21 12 C14.2 13.1 12.1 15.2 11 22 C9.9 15.2 7.8 13.1 1 12 C7.8 10.9 9.9 8.8 11 2 Z" fill="${s.color}"/>` +
      `</svg>`
    );
  }
  wrap.innerHTML = parts.join('');
  return wrap;
}

export function mountKuroMascot3D(hostEl, options = {}) {
  const {
    finishMode: initialFinishMode = 'plush',
    reducedMotion: initialReducedMotion = false,
    onReady = null,
    onTelemetry = null,
    onFinishChange = null,
    onPoke = null,
    onPoof = null,
    onFallback = null,
  } = options;

  const { supported, isSoftwareGl } = detectWebGLSupport();
  if (!supported) {
    onFallback?.('webgl-unavailable', 'WebGL is unavailable in this browser; keeping the 2D Kuro guide.');
    return null;
  }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
  } catch {
    onFallback?.('webgl-init-error', 'Could not initialize WebGL; keeping the 2D Kuro guide.');
    return null;
  }

  let finishMode = initialFinishMode === 'studio' ? 'studio' : 'plush';
  let reducedMotion = Boolean(initialReducedMotion);

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = finishMode === 'plush' ? 0.94 : 1.1;
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.setClearColor(0x000000, 0);

  const applyPixelRatio = () => {
    const cap = isSoftwareGl ? 1 : 1.5;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, cap));
  };
  applyPixelRatio();

  const canvas = renderer.domElement;
  canvas.className = 'kuro-3d-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  canvas.style.display = 'block';
  hostEl.replaceChildren(canvas);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(33, 1, 0.1, 30);
  camera.position.set(0, 0.01, 6.35);
  camera.lookAt(0, -0.04, 0);

  const envTarget = createProceduralStudioEnvironment(renderer);
  scene.environment = envTarget.texture;

  const hemiLight = new THREE.HemisphereLight(0xf6ead8, 0x2a1d14, 0.54);
  scene.add(hemiLight);

  const warmKeyLight = new THREE.DirectionalLight(0xffe1bc, 2.18);
  warmKeyLight.position.set(-2.9, 3.1, 3.35);
  if (!isSoftwareGl) {
    warmKeyLight.castShadow = true;
    warmKeyLight.shadow.mapSize.set(512, 512);
    warmKeyLight.shadow.camera.near = 0.5;
    warmKeyLight.shadow.camera.far = 9.5;
    warmKeyLight.shadow.camera.left = -1.65;
    warmKeyLight.shadow.camera.right = 1.65;
    warmKeyLight.shadow.camera.top = 1.65;
    warmKeyLight.shadow.camera.bottom = -1.65;
    warmKeyLight.shadow.bias = -0.0006;
    warmKeyLight.shadow.normalBias = 0.018;
    warmKeyLight.shadow.radius = 3.5;
  }
  scene.add(warmKeyLight);

  const rimLight = new THREE.DirectionalLight(0xf0c589, 0.96);
  rimLight.position.set(3.1, 1.8, -2.5);
  scene.add(rimLight);

  const warmUnderBounce = new THREE.PointLight(0xd99e4e, 0.65, 5.5, 1.8);
  warmUnderBounce.position.set(0.3, -1.65, 1.2);
  scene.add(warmUnderBounce);

  const syncLightingForFinish = (mode) => {
    if (mode === 'plush') {
      renderer.toneMappingExposure = 0.94;
      hemiLight.intensity = 0.54;
      warmKeyLight.intensity = 2.18;
      rimLight.color.set('#F2C98A');
      rimLight.intensity = 0.96;
      warmUnderBounce.intensity = 0.65;
    } else {
      renderer.toneMappingExposure = 1.1;
      hemiLight.intensity = 0.95;
      warmKeyLight.intensity = 2.05;
      rimLight.color.set('#52E8FF');
      rimLight.intensity = 1.35;
      warmUnderBounce.intensity = 1.35;
    }
  };
  syncLightingForFinish(finishMode);

  const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
  const rig = buildKuroMascotRig(maxAnisotropy, finishMode);
  scene.add(rig.root);

  let disposed = false;
  let isContextLost = false;
  let isIntersecting = true;
  let isPaused = false;
  let rafId = 0;
  let timeoutId = 0;
  let poofTimerId = 0;
  let poofOverlayEl = null;

  let localPointer = { x: 0, y: 0, active: false };
  let pointerState = createInitialPointerState();
  const physics = createInitialPlushPhysics();
  let poofCombo = createInitialPoofComboState();
  let lastClickMs = 0;
  let pointerDownPos = null;
  let hoverOrbitLastMs = 0;

  let lastTimeMs = performance.now();
  let elapsedSec = 0;
  let nextBlinkAtSec = 2.8 + Math.random() * 2.2;
  let blinkTimerSec = -1;
  let appliedExpr = 'normal';
  let poofCount = 0;
  let lastReaction = 'none';

  // Sustained low-FPS guard on hardware WebGL
  let fpsFrames = 0;
  let fpsWindowStart = performance.now();
  let lowFpsStrikeSec = 0;
  const startGraceUntilMs = performance.now() + 4000;
  const telemetry = {
    fps: 0,
    triangles: 0,
    drawCalls: 0,
    mode: isSoftwareGl ? 'software-webgl' : 'webgl',
  };

  const stateMix = {
    smileScaleY: 1,
    smileScaleX: 1,
    eyeGlow: 1.45,
    haloGlow: 0.62,
  };

  const renderFrame = (dt) => {
    if (disposed || isContextLost) return;
    elapsedSec += dt;

    pointerState = stepPointerState(pointerState, localPointer, performance.now(), dt);
    const rigTargets = computeMascotRigTargets(
      pointerState.currentX,
      pointerState.currentY,
      pointerState.proximity,
      reducedMotion
    );

    stepPlushPhysics(physics, dt, reducedMotion);

    const activeExpr = resolveActiveEyeExpression(physics, undefined);
    if (activeExpr !== appliedExpr) {
      appliedExpr = activeExpr;
      rig.setEyeExpression(activeExpr);
      hostEl.dataset.eyeExpression = activeExpr;
    }

    const targetSmileScaleY = physics.squintTimerSec > 0 ? 1.28 : 1.0;
    const targetSmileScaleX = physics.squintTimerSec > 0 ? 1.1 : 1.0;
    const targetEyeGlow = activeExpr === 'starry' ? 1.95 : 1.45;
    stateMix.smileScaleY = dampValue(stateMix.smileScaleY, targetSmileScaleY, 7, dt);
    stateMix.smileScaleX = dampValue(stateMix.smileScaleX, targetSmileScaleX, 7, dt);
    stateMix.eyeGlow = dampValue(stateMix.eyeGlow, targetEyeGlow, 6, dt);

    let blinkScaleY = 1;
    if (!reducedMotion) {
      if (blinkTimerSec < 0 && elapsedSec >= nextBlinkAtSec) blinkTimerSec = 0;
      if (blinkTimerSec >= 0) {
        blinkTimerSec += dt;
        const blinkDur = 0.17;
        if (blinkTimerSec >= blinkDur) {
          blinkTimerSec = -1;
          nextBlinkAtSec = elapsedSec + 4.0 + Math.random() * 3.0;
        } else if (activeExpr === 'normal') {
          blinkScaleY = 1 - Math.sin((blinkTimerSec / blinkDur) * Math.PI) * 0.92;
        }
      }
    }

    const squashVal = Math.max(-0.28, Math.min(0.32, physics.squash.value));
    const scaleY = 1 + squashVal;
    const scaleX = 1 / Math.sqrt(Math.max(0.68, scaleY));
    const scaleZ = scaleX;

    const shakeOffYaw =
      physics.shakeOffTimerSec > 0
        ? Math.sin(physics.shakeOffTimerSec * 36) * 0.22 * (physics.shakeOffTimerSec / 0.52)
        : 0;
    const celebrateHopY =
      !reducedMotion && physics.celebrateTimerSec > 0
        ? Math.abs(Math.sin(physics.celebrateTimerSec * 7.2)) * 0.2 * Math.min(1, physics.celebrateTimerSec)
        : 0;
    const floatY = reducedMotion ? 0 : Math.sin(elapsedSec * 1.45) * 0.036;

    const poofProgress =
      !reducedMotion && physics.poofSpinTimerSec > 0
        ? 1 - physics.poofSpinTimerSec / POOF_SPIN_DURATION_SEC
        : 0;
    const poofSpinYaw =
      poofProgress > 0
        ? (1 - Math.pow(1 - poofProgress, 3)) * Math.PI * 2 + Math.sin(poofProgress * Math.PI) * 0.22
        : 0;
    const poofPopHopY = poofProgress > 0 ? Math.sin(poofProgress * Math.PI) * 0.22 : 0;

    let reactHopY = 0;
    let reactYaw = 0;
    let reactPitch = 0;
    let reactTiltZ = 0;
    let reactZ = 0;
    if (!reducedMotion && physics.activePokeReaction && physics.pokeReactionTimerSec > 0) {
      const dur = Math.max(0.2, physics.pokeReactionDurationSec);
      const p = Math.max(0, Math.min(1, 1 - physics.pokeReactionTimerSec / dur));
      const env = Math.sin(p * Math.PI);
      const rSign = physics.pokeReactionSign || 1;
      switch (physics.activePokeReaction) {
        case 'squish-pop':
          reactHopY = Math.sin(p * Math.PI * 2) * 0.055 * (1 - p);
          break;
        case 'hop-twirl':
          reactHopY = env * 0.24;
          reactYaw = (1 - Math.pow(1 - p, 2.4)) * Math.PI * 2 * rSign;
          break;
        case 'shy-lean':
          reactPitch = -env * 0.2;
          reactTiltZ = env * 0.16 * -rSign;
          reactZ = -env * 0.2;
          break;
        case 'giggle-wiggle':
          reactYaw = Math.sin(p * Math.PI * 4) * 0.26 * (1 - p * 0.65);
          reactTiltZ = Math.sin(p * Math.PI * 4) * 0.14 * (1 - p * 0.65);
          break;
        case 'camera-boop':
          reactZ = env * 0.42;
          reactPitch = env * 0.12;
          reactHopY = env * 0.07;
          break;
      }
    }

    const dizzyWobbleZ = !reducedMotion && physics.dizzyTimerSec > 0 ? Math.sin(elapsedSec * 9.5) * 0.14 : 0;
    const pivotY = floatY + celebrateHopY + poofPopHopY + reactHopY + physics.leanY.value * 0.22 + squashVal * 0.12;

    rig.micPivot.position.set(physics.leanX.value * 0.26, pivotY, reactZ);
    rig.micPivot.rotation.set(
      rigTargets.headPitchRad + reactPitch - physics.leanY.value * 0.2,
      rigTargets.headYawRad + shakeOffYaw + poofSpinYaw + reactYaw + physics.twistZ.value * 0.2,
      reactTiltZ + dizzyWobbleZ - physics.leanX.value * 0.22 + physics.twistZ.value * 0.22
    );
    rig.micPivot.scale.set(scaleX, scaleY, scaleZ);

    const earTipBounce = Math.max(-0.06, Math.min(0.06, physics.earFlop.value * 0.14));
    rig.catEarsGroup.rotation.x = earTipBounce;
    rig.catEarsGroup.rotation.z = -earTipBounce * 0.45;

    const haloSpinSpeed = reducedMotion ? 0 : (finishMode === 'plush' ? 0.05 : 0.22);
    const desiredHaloY = -1.155 + rigTargets.haloOffsetY * 0.24 + floatY * 0.55;
    const bodyBottomFloorY = pivotY - 1.07 * scaleY;
    rig.haloGroup.position.set(rigTargets.haloOffsetX * 0.38, Math.min(desiredHaloY, bodyBottomFloorY - 0.08), -0.01);
    rig.haloGroup.rotation.set(
      physics.ringWobbleX.value * 0.2,
      elapsedSec * haloSpinSpeed,
      physics.ringWobbleZ.value * 0.2
    );

    const showSparks = physics.celebrateTimerSec > 0;
    rig.sparksGroup.visible = showSparks;
    if (showSparks && !reducedMotion) {
      rig.sparksGroup.rotation.y = elapsedSec * 1.1;
      rig.sparksGroup.rotation.z = Math.sin(elapsedSec * 1.4) * 0.16;
    }

    const eyeBreath = reducedMotion ? 1 : 1 + Math.sin(elapsedSec * 2.1) * 0.022;
    rig.eyesGroup.position.set(rigTargets.eyeOffsetX, 0.26 + rigTargets.eyeOffsetY, 0.624);
    const starryPulse = !reducedMotion && activeExpr === 'starry' ? 1 + Math.sin(elapsedSec * 9.5) * 0.1 : 1;
    rig.leftEyePivot.scale.set(eyeBreath * starryPulse, eyeBreath * blinkScaleY * starryPulse, 1);
    rig.rightEyePivot.scale.set(eyeBreath * starryPulse, eyeBreath * blinkScaleY * starryPulse, 1);

    if (!reducedMotion && activeExpr === 'dizzy') {
      rig.leftEyeExpressions.dizzy.rotation.z = elapsedSec * 7.2;
      rig.rightEyeExpressions.dizzy.rotation.z = -elapsedSec * 7.2;
    } else if (!reducedMotion && activeExpr === 'starry') {
      rig.leftEyeExpressions.starry.rotation.z = Math.sin(elapsedSec * 3.8) * 0.14;
      rig.rightEyeExpressions.starry.rotation.z = -Math.sin(elapsedSec * 3.8) * 0.14;
    }

    if (finishMode === 'plush') {
      rig.eyeMaterial.emissiveIntensity = 0.09 + (activeExpr === 'starry' ? 0.1 : 0) + rigTargets.smileGlowBoost * 0.03;
      rig.eyeGlowMaterial.opacity = 0;
      rig.smileMaterial.emissiveIntensity = 0.08 + rigTargets.smileGlowBoost * 0.03;
      rig.smileGlowMaterial.opacity = 0;
      rig.earcupAccentMaterial.emissiveIntensity = 0.1;
      rig.haloMaterial.emissiveIntensity = 0.02;
      rig.haloUnderGlowMaterial.opacity = 0.12;
    } else {
      rig.eyeMaterial.emissiveIntensity = stateMix.eyeGlow * 0.62 + rigTargets.smileGlowBoost * 0.16;
      rig.eyeGlowMaterial.opacity = 0.42 + rigTargets.smileGlowBoost * 0.16;
      rig.smileMaterial.emissiveIntensity = 0.86 + rigTargets.smileGlowBoost * 0.24;
      rig.smileGlowMaterial.opacity = 0.24 + rigTargets.smileGlowBoost * 0.18;
      rig.earcupAccentMaterial.emissiveIntensity = 0.72 + rigTargets.smileGlowBoost * 0.25;
      rig.haloMaterial.emissiveIntensity = stateMix.haloGlow;
      rig.haloUnderGlowMaterial.opacity = 0.34;
    }

    rig.smileGroup.position.set(rigTargets.eyeOffsetX * 0.45, 0.045 + rigTargets.eyeOffsetY * 0.35, 0.618);
    rig.smileGroup.scale.set(stateMix.smileScaleX, stateMix.smileScaleY, 1);

    const eqPos = rig.eqBarBasePositions;
    for (let i = 0; i < eqPos.length; i++) {
      const bar = eqPos[i];
      const wave = reducedMotion ? 0.72 : 0.55 + 0.45 * Math.sin(elapsedSec * 4.0 + i * 0.85);
      const syBar = Math.max(0.25, bar.baseScale * (0.45 + wave * 0.68));
      _eqDummy.position.set(bar.x, bar.y, bar.z);
      _eqDummy.rotation.set(0, 0, 0);
      _eqDummy.scale.set(1, syBar, 1);
      _eqDummy.updateMatrix();
      rig.eqBarsMesh.setMatrixAt(i, _eqDummy.matrix);
    }
    rig.eqBarsMesh.instanceMatrix.needsUpdate = true;

    renderer.render(scene, camera);
    telemetry.triangles = renderer.info.render.triangles;
    telemetry.drawCalls = renderer.info.render.calls;
  };

  const updateSize = () => {
    if (disposed || isContextLost) return;
    const w = hostEl.clientWidth;
    const h = hostEl.clientHeight;
    if (w < 8 || h < 8) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    applyPixelRatio();
    renderer.setSize(w, h, false);
    renderFrame(0.001);
  };

  const isRectOnScreen = () => {
    const r = hostEl.getBoundingClientRect();
    if (r.width < 4 || r.height < 4) return false;
    return r.bottom > 0 && r.top < (window.innerHeight || 900) && r.right > 0 && r.left < (window.innerWidth || 1440);
  };

  const shouldPause = () => disposed || isContextLost || document.hidden || !isIntersecting || reducedMotion;

  const stopLoop = () => {
    cancelAnimationFrame(rafId);
    clearTimeout(timeoutId);
    rafId = 0;
    timeoutId = 0;
    isPaused = true;
    hostEl.dataset.loopPaused = 'true';
  };

  const scheduleNext = () => {
    if (shouldPause()) {
      stopLoop();
      return;
    }
    isPaused = false;
    hostEl.dataset.loopPaused = 'false';
    if (isSoftwareGl) {
      timeoutId = window.setTimeout(() => {
        if (!shouldPause()) rafId = requestAnimationFrame(tick);
      }, 85);
    } else {
      rafId = requestAnimationFrame(tick);
    }
  };

  const tick = () => {
    if (!isRectOnScreen()) {
      isIntersecting = false;
    }
    if (shouldPause()) {
      stopLoop();
      return;
    }
    const nowMs = performance.now();
    const rawDt = (nowMs - lastTimeMs) / 1000;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.08);
    lastTimeMs = nowMs;

    renderFrame(dt);

    fpsFrames++;
    const fpsElapsed = nowMs - fpsWindowStart;
    if (fpsElapsed >= 600) {
      telemetry.fps = Math.round((fpsFrames * 1000) / fpsElapsed);
      onTelemetry?.({ ...telemetry });

      if (!isSoftwareGl && document.hasFocus() && nowMs >= startGraceUntilMs && rawDt <= 0.25) {
        if (telemetry.fps < 12) {
          lowFpsStrikeSec += fpsElapsed / 1000;
          if (lowFpsStrikeSec >= 3.5) {
            dispose();
            onFallback?.('low-fps', '3D frame rate dropped below smooth threshold; restored 2D Kuro guide.');
            return;
          }
        } else {
          lowFpsStrikeSec = Math.max(0, lowFpsStrikeSec - 0.5);
        }
      }

      fpsFrames = 0;
      fpsWindowStart = nowMs;
    }

    scheduleNext();
  };

  const resumeLoop = () => {
    if (disposed || isContextLost) return;
    if (reducedMotion) {
      renderFrame(0.001);
      stopLoop();
      return;
    }
    if (shouldPause()) {
      stopLoop();
      return;
    }
    cancelAnimationFrame(rafId);
    clearTimeout(timeoutId);
    lastTimeMs = performance.now();
    fpsFrames = 0;
    fpsWindowStart = lastTimeMs;
    isPaused = false;
    hostEl.dataset.loopPaused = 'false';
    scheduleNext();
  };

  const triggerPoofBurstVisual = () => {
    if (poofOverlayEl) {
      poofOverlayEl.remove();
      poofOverlayEl = null;
    }
    clearTimeout(poofTimerId);
    poofOverlayEl = createPoofOverlayElement(reducedMotion);
    hostEl.appendChild(poofOverlayEl);
    poofTimerId = window.setTimeout(() => {
      if (poofOverlayEl) {
        poofOverlayEl.remove();
        poofOverlayEl = null;
      }
    }, 860);
  };

  const setFinishMode = (nextMode, { viaPoof = false } = {}) => {
    const normalized = nextMode === 'studio' ? 'studio' : 'plush';
    finishMode = normalized;
    hostEl.dataset.finishMode = finishMode;
    syncLightingForFinish(finishMode);
    rig.setFinishMode(finishMode);
    if (reducedMotion) renderFrame(0.001);
    onFinishChange?.(finishMode, { viaPoof });
  };

  const handleTapInteraction = (hitOffsetX = 0) => {
    if (disposed || isContextLost) return;
    const nowMs = performance.now();
    if (nowMs - lastClickMs < 45) return;
    lastClickMs = nowMs;

    const combo = registerKuroPokeCombo(poofCombo, nowMs);
    poofCombo = combo.next;

    if (combo.triggered) {
      poofCount += 1;
      const nextFinish = finishMode === 'plush' ? 'studio' : 'plush';
      triggerPlushPoofSpin(physics);
      triggerPoofBurstVisual();
      rig.setEyeExpression('starry');
      appliedExpr = 'starry';
      hostEl.dataset.eyeExpression = 'starry';
      hostEl.dataset.poofCount = String(poofCount);
      setFinishMode(nextFinish, { viaPoof: true });
      onPoof?.({ nextFinishMode: nextFinish, poofCount });
      if (reducedMotion) renderFrame(0.016);
    } else {
      lastReaction = triggerPlushPoke(physics, hitOffsetX, combo.step);
      const nextExpr = resolveActiveEyeExpression(physics, undefined);
      rig.setEyeExpression(nextExpr);
      appliedExpr = nextExpr;
      hostEl.dataset.eyeExpression = nextExpr;
      hostEl.dataset.pokeReaction = lastReaction;
      onPoke?.({ reaction: lastReaction, step: combo.step, comboTarget: POOF_COMBO_TARGET });
      if (reducedMotion) renderFrame(0.016);
    }
  };

  const onWindowPointerMove = (e) => {
    if (disposed || isPaused || reducedMotion) return;
    const rect = hostEl.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const { x, y } = normalizeViewportPointerToMascot(
      e.clientX,
      e.clientY,
      rect,
      window.innerWidth || 1280,
      window.innerHeight || 800
    );
    localPointer = { x, y, active: true };

    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    const relX = e.clientX - cx;
    const relY = e.clientY - cy;
    const dist = Math.hypot(relX, relY);
    const nowMs = performance.now();
    const dtSec = Math.min(0.25, Math.max(0.008, (nowMs - (hoverOrbitLastMs || nowMs)) / 1000));
    hoverOrbitLastMs = nowMs;
    if (dist >= 16 && dist <= 130 && physics.dizzyTimerSec <= 0) {
      feedCircularRubSample(physics, relX, relY, {
        dtSec,
        minAngularSpeedRadPerSec: 4.5,
        thresholdRad: Math.PI * 3.8,
      });
    } else if (dist > 130) {
      physics.lastDragAngle = null;
    }
  };

  const onPointerReset = () => {
    localPointer.active = false;
  };

  const onHostPointerDown = (e) => {
    const rect = hostEl.getBoundingClientRect();
    const { x, y } = normalizePointerToStage(e.clientX, e.clientY, rect);
    localPointer = { x, y, active: true };
    pointerState.targetX = x;
    pointerState.targetY = y;
    pointerDownPos = { x: e.clientX, y: e.clientY };
  };

  const onHostPointerUp = (e) => {
    if (e.pointerType === 'touch' || e.pointerType === 'pen') {
      pointerState.touchHoldUntilMs = performance.now() + TOUCH_HOLD_DEFAULT_MS;
      localPointer.active = false;
    }
    const start = pointerDownPos;
    pointerDownPos = null;
    if (!start) return;
    if (Math.hypot(e.clientX - start.x, e.clientY - start.y) <= 18) {
      handleTapInteraction(localPointer.x);
    }
  };

  const onHostKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleTapInteraction(0);
    }
  };

  const onVisibilityChange = () => {
    if (document.hidden) stopLoop();
    else resumeLoop();
  };

  const onContextLost = (e) => {
    e.preventDefault();
    isContextLost = true;
    stopLoop();
    onFallback?.('webgl-context-lost', 'WebGL context was lost; restored the 2D Kuro guide.');
    dispose();
  };

  const resizeObserver = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateSize) : null;
  resizeObserver?.observe(hostEl);

  const intersectionObserver =
    typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver(
          (entries) => {
            const visibleNow = entries.some((entry) => entry.isIntersecting);
            const changed = visibleNow !== isIntersecting;
            isIntersecting = visibleNow;
            if (!visibleNow) stopLoop();
            else if (changed) resumeLoop();
          },
          { threshold: 0.01 }
        )
      : null;
  intersectionObserver?.observe(hostEl);

  const onScrollCheck = () => {
    const visibleNow = isRectOnScreen();
    if (!visibleNow && isIntersecting) {
      isIntersecting = false;
      stopLoop();
    } else if (visibleNow && !isIntersecting) {
      isIntersecting = true;
      resumeLoop();
    }
  };

  window.addEventListener('pointermove', onWindowPointerMove, { passive: true });
  window.addEventListener('scroll', onScrollCheck, { passive: true });
  document.addEventListener('pointerleave', onPointerReset);
  window.addEventListener('blur', onPointerReset);
  document.addEventListener('visibilitychange', onVisibilityChange);
  hostEl.addEventListener('pointerdown', onHostPointerDown);
  hostEl.addEventListener('pointerup', onHostPointerUp);
  hostEl.addEventListener('keydown', onHostKeyDown);
  canvas.addEventListener('webglcontextlost', onContextLost);

  hostEl.dataset.kuroMascotRenderer = 'three';
  hostEl.dataset.finishMode = finishMode;
  hostEl.dataset.eyeExpression = appliedExpr;
  hostEl.dataset.poofCount = '0';

  updateSize();
  onReady?.({ ...telemetry });
  resumeLoop();

  function dispose() {
    if (disposed) return;
    disposed = true;
    stopLoop();
    clearTimeout(poofTimerId);
    if (poofOverlayEl) {
      poofOverlayEl.remove();
      poofOverlayEl = null;
    }

    window.removeEventListener('pointermove', onWindowPointerMove);
    window.removeEventListener('scroll', onScrollCheck);
    document.removeEventListener('pointerleave', onPointerReset);
    window.removeEventListener('blur', onPointerReset);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    hostEl.removeEventListener('pointerdown', onHostPointerDown);
    hostEl.removeEventListener('pointerup', onHostPointerUp);
    hostEl.removeEventListener('keydown', onHostKeyDown);
    canvas.removeEventListener('webglcontextlost', onContextLost);

    resizeObserver?.disconnect();
    intersectionObserver?.disconnect();

    try {
      rig.dispose();
    } catch {}
    try {
      disposeSharedPlushFurTexture();
    } catch {}
    try {
      envTarget.dispose();
    } catch {}
    try {
      const gl = renderer.getContext();
      renderer.dispose();
      if (!isContextLost) {
        gl?.getExtension('WEBGL_lose_context')?.loseContext();
      }
    } catch {}

    if (canvas.parentElement === hostEl) {
      hostEl.removeChild(canvas);
    }
    delete hostEl.dataset.kuroMascotRenderer;
    delete hostEl.dataset.loopPaused;
    delete hostEl.dataset.pokeReaction;
  }

  return {
    setFinishMode,
    setReducedMotion(next) {
      reducedMotion = Boolean(next);
      if (reducedMotion) {
        renderFrame(0.001);
        stopLoop();
      } else {
        resumeLoop();
      }
    },
    triggerPoke: () => handleTapInteraction(0),
    getState: () => ({
      active: !disposed && !isContextLost,
      paused: isPaused,
      isIntersecting,
      finishMode,
      reducedMotion,
      poofCount,
      comboCount: poofCombo.count,
      ...telemetry,
    }),
    dispose,
  };
}
