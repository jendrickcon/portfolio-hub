// Zero-build browser ESM port of Kuro procedural 3D plush rig (Three.js r170).
// Source: jendrickcon/kuro src/lib/experience/mascot-3d/*
import * as THREE from '/explore/vendor/three.module.min.js';
// === pointer-tracker.ts ===
export const TOUCH_HOLD_MIN_MS = 450;
export const TOUCH_HOLD_MAX_MS = 650;
export const TOUCH_HOLD_DEFAULT_MS = 550;
export function clampUnit(value) {
    if (!Number.isFinite(value))
        return 0;
    const clamped = Math.max(-1, Math.min(1, value));
    return clamped === 0 ? 0 : clamped;
}
/**
 * Frame-rate independent exponential damping (same formula as THREE.MathUtils.damp).
 */
export function dampValue(current, target, lambda, dtSec) {
    const safeDt = Math.max(0, Math.min(dtSec, 0.1));
    const factor = 1 - Math.exp(-lambda * safeDt);
    return current + (target - current) * factor;
}
/**
 * Normalizes client coordinates relative to a bounding rect into clamped [-1, 1]
 * space where +x is right and +y is up (matching 3D scene coordinates).
 */
export function normalizePointerToStage(clientX, clientY, rect) {
    if (rect.width <= 0 || rect.height <= 0) {
        return { x: 0, y: 0 };
    }
    const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -(((clientY - rect.top) / rect.height) * 2 - 1);
    return {
        x: clampUnit(nx),
        y: clampUnit(ny),
    };
}
/**
 * Normalizes any viewport-wide cursor coordinate relative to Kuro's live on-screen
 * canvas center into a smooth clamped [-1, 1] gaze vector (+x right, +y up).
 * Uses a responsive half-viewport reach radius so moving across the headline,
 * buttons, or top navigation smoothly directs Kuro's gaze all the way to full tilt.
 */
export function normalizeViewportPointerToMascot(clientX, clientY, mascotRect, viewportWidth, viewportHeight) {
    if (mascotRect.width <= 0 ||
        mascotRect.height <= 0 ||
        viewportWidth <= 0 ||
        viewportHeight <= 0) {
        return { x: 0, y: 0 };
    }
    const centerX = mascotRect.left + mascotRect.width * 0.5;
    const centerY = mascotRect.top + mascotRect.height * 0.5;
    const reachX = Math.max(mascotRect.width * 0.62, viewportWidth * 0.38);
    const reachY = Math.max(mascotRect.height * 0.62, viewportHeight * 0.4);
    const nx = (clientX - centerX) / reachX;
    const ny = -(clientY - centerY) / reachY;
    return {
        x: clampUnit(nx),
        y: clampUnit(ny),
    };
}
export function createInitialPointerState() {
    return {
        currentX: 0,
        currentY: 0,
        proximity: 0,
        touchHoldUntilMs: 0,
        targetX: 0,
        targetY: 0,
        active: false,
    };
}
/**
 * Steps damped pointer interpolation by dtSec. Respects touch hold duration
 * after pointerup before easing back to neutral center.
 */
export function stepPointerState(state, input, nowMs, dtSec) {
    const isHoldingTouch = nowMs < state.touchHoldUntilMs;
    const hasActiveInput = Boolean(input?.active);
    const desiredActive = hasActiveInput || isHoldingTouch;
    const desiredX = hasActiveInput
        ? clampUnit(input.x)
        : isHoldingTouch
            ? clampUnit(state.targetX)
            : 0;
    const desiredY = hasActiveInput
        ? clampUnit(input.y)
        : isHoldingTouch
            ? clampUnit(state.targetY)
            : 0;
    const trackLambda = desiredActive ? 7.5 : 4.2;
    const nextX = dampValue(state.currentX, desiredX, trackLambda, dtSec);
    const nextY = dampValue(state.currentY, desiredY, trackLambda, dtSec);
    const distFromCenter = Math.hypot(desiredX, desiredY);
    const desiredProximity = desiredActive
        ? Math.max(0.25, 1 - Math.min(distFromCenter, 1.35) * 0.45)
        : 0;
    const nextProximity = dampValue(state.proximity, desiredProximity, 5.5, dtSec);
    return {
        currentX: nextX,
        currentY: nextY,
        proximity: nextProximity,
        touchHoldUntilMs: state.touchHoldUntilMs,
        targetX: hasActiveInput ? desiredX : state.targetX,
        targetY: hasActiveInput ? desiredY : state.targetY,
        active: desiredActive,
    };
}
/**
 * Converts damped normalized pointer coordinates (-1..1) into constrained 3D rig
 * transforms:
 * - Eyes shift within a tight ~5-7px equivalent so they never detach from the grille
 * - Head/body tilts smoothly up to Â±4.8Â° yaw and Â±3.8Â° pitch
 * - Headset shifts slightly for subtle 3D parallax
 * - Golden floating halo shifts in the opposite direction
 */
export function computeMascotRigTargets(dampedX, dampedY, proximity, reducedMotion) {
    if (reducedMotion) {
        return {
            eyeOffsetX: 0,
            eyeOffsetY: 0,
            headYawRad: 0,
            headPitchRad: 0,
            headsetParallaxX: 0,
            headsetParallaxY: 0,
            haloOffsetX: 0,
            haloOffsetY: 0,
            smileGlowBoost: 0,
        };
    }
    const x = clampUnit(dampedX);
    const y = clampUnit(dampedY);
    const prox = Math.max(0, Math.min(1, proximity));
    const maxYawRad = (4.8 * Math.PI) / 180;
    const maxPitchRad = (3.8 * Math.PI) / 180;
    return {
        eyeOffsetX: x * 0.058,
        eyeOffsetY: y * 0.042,
        headYawRad: x * maxYawRad,
        headPitchRad: -y * maxPitchRad,
        headsetParallaxX: x * 0.024,
        headsetParallaxY: y * 0.016,
        haloOffsetX: -x * 0.055,
        haloOffsetY: -y * 0.026,
        smileGlowBoost: prox,
    };
}

// === plush-physics.ts ===
export const PLUSH_POKE_REACTIONS = Object.freeze([
    "squish-pop",
    "hop-twirl",
    "shy-lean",
    "giggle-wiggle",
    "camera-boop",
]);
export const PULL_ESCAPE_THRESHOLD_PX = 148;
export const WALL_ESCAPE_OVERSHOOT_PX = 76;
export const WALL_SQUISH_MAX_COMPRESS = 0.24;
export const WALL_SQUISH_CROSS_BULGE = 0.11;
export const DIZZY_RUB_THRESHOLD_RAD = Math.PI * 2.4;
export const POOF_COMBO_TARGET = 5;
export const POOF_COMBO_WINDOW_MS = 2500;
export const POOF_SPIN_DURATION_SEC = 0.68;
export function createInitialPoofComboState() {
    return { count: 0, lastClickMs: 0 };
}
/**
 * Tracks consecutive pokes/clicks on Kuro within a 2.5s rolling window.
 * Clicks 1-4 return rising combo steps (1..4); the 5th consecutive click
 * triggers `*POOF!*` (`triggered: true`) and resets the combo counter cleanly.
 */
export function registerKuroPokeCombo(state, nowMs, windowMs = POOF_COMBO_WINDOW_MS, targetCount = POOF_COMBO_TARGET) {
    const withinWindow = state.count > 0 && nowMs - state.lastClickMs <= windowMs;
    const nextCount = withinWindow ? state.count + 1 : 1;
    if (nextCount >= targetCount) {
        return {
            next: { count: 0, lastClickMs: nowMs },
            step: targetCount,
            triggered: true,
        };
    }
    return {
        next: { count: nextCount, lastClickMs: nowMs },
        step: nextCount,
        triggered: false,
    };
}
/**
 * Continuous unified 2D wall-pressure deformation formula shared by BOTH
 * `evaluateRoomWallPress` (0px edge anchoring) and `KuroMascot3D` (3D mesh scale).
 * Zero discrete edge/corner branches: sliding smoothly from any wall into a corner
 * and out onto the adjacent wall interpolates scale, diagonal wedge tilt, and
 * opposite-side room-center puff with zero snapping.
 *
 * @param sx Signed horizontal wall pressure in [-1, 1] (- left wall, + right wall)
 * @param sy Signed vertical wall pressure in [-1, 1] (- top wall, + bottom wall)
 */
export function computeWallSquishScale(sx, sy) {
    const cx = Math.max(-1, Math.min(1, sx));
    const cy = Math.max(-1, Math.min(1, sy));
    const ax = Math.abs(cx);
    const ay = Math.abs(cy);
    const diag = Math.min(1, Math.hypot(cx, cy));
    return {
        scaleX: 1 - ax * WALL_SQUISH_MAX_COMPRESS + ay * WALL_SQUISH_CROSS_BULGE,
        scaleY: 1 - ay * WALL_SQUISH_MAX_COMPRESS + ax * WALL_SQUISH_CROSS_BULGE,
        scaleZ: 1 + diag * 0.18,
        // Smoothly 0 on flat walls, continuously wedges diagonally in any corner, unwinds onto next wall
        cornerTiltZ: (-cx * cy * 0.22) || 0,
        // Opposite-side puff toward the open center of the studio room (3D +Y is up, screen +sy is bottom)
        puffX: (-cx * ay * 0.12) || 0,
        puffY: (cy * ax * 0.1) || 0,
    };
}
export function createInitialPlushPhysics() {
    return {
        squash: { value: 0, velocity: 0 },
        leanX: { value: 0, velocity: 0 },
        leanY: { value: 0, velocity: 0 },
        twistZ: { value: 0, velocity: 0 },
        earFlop: { value: 0, velocity: 0 },
        ringWobbleX: { value: 0, velocity: 0 },
        ringWobbleZ: { value: 0, velocity: 0 },
        pullX: 0,
        pullY: 0,
        pullTension: 0,
        isPulling: false,
        squintTimerSec: 0,
        happyTimerSec: 0,
        dizzyTimerSec: 0,
        shakeOffTimerSec: 0,
        celebrateTimerSec: 0,
        pokeStarryTimerSec: 0,
        poofSpinTimerSec: 0,
        lastPokeReaction: null,
        activePokeReaction: null,
        pokeReactionTimerSec: 0,
        pokeReactionDurationSec: 0.65,
        pokeReactionSign: 1,
        rubAngleAccum: 0,
        lastDragAngle: null,
    };
}
export function createInitialRoomRoamState() {
    return {
        x: 0.5,
        y: 0.56,
        vx: 0,
        vy: 0,
        dragging: false,
        pressedEdge: null,
        wallPress: 0,
        angleDeg: 0,
        angularVel: 0,
        impactScaleX: 1,
        impactScaleY: 1,
        impactVelX: 0,
        impactVelY: 0,
        hitEdge: null,
        impactStrength: 0,
    };
}
function normalizeAngleDeg(deg) {
    let a = ((deg + 180) % 360 + 360) % 360 - 180;
    if (Object.is(a, -0))
        a = 0;
    return a;
}
function stepImpactAndRagdoll(params) {
    const { dt, vx, vy, hitEdge, impactStrength } = params;
    let { angleDeg, angularVel, impactScaleX, impactScaleY, impactVelX, impactVelY } = params;
    // Apply crisp perpendicular elastic squash-and-stretch on wall/viewport bounce (~0.78 / 1.22)
    if (hitEdge && impactStrength > 0) {
        const s = Math.max(0.28, Math.min(1, impactStrength));
        if (hitEdge === "left" || hitEdge === "right") {
            impactScaleX = Math.max(0.76, 1 - 0.22 * s);
            impactScaleY = Math.min(1.24, 1 + 0.22 * s);
            impactVelX += 1.55 * s;
            impactVelY -= 1.55 * s;
            angularVel = -angularVel * 0.65 + (hitEdge === "left" ? 1 : -1) * vy * 240;
        }
        else {
            impactScaleY = Math.max(0.76, 1 - 0.22 * s);
            impactScaleX = Math.min(1.24, 1 + 0.22 * s);
            impactVelY += 1.55 * s;
            impactVelX -= 1.55 * s;
            angularVel = -angularVel * 0.65 + (hitEdge === "bottom" ? 1 : -1) * vx * 240;
        }
        angularVel = Math.max(-520, Math.min(520, angularVel));
    }
    // Elastic damped harmonic spring returning impactScale back to (1, 1) over ~260ms
    const sx = { value: impactScaleX, velocity: impactVelX };
    const sy = { value: impactScaleY, velocity: impactVelY };
    stepSpringInPlace(sx, 1, 290, 15.5, dt);
    stepSpringInPlace(sy, 1, 290, 15.5, dt);
    impactScaleX = Math.max(0.72, Math.min(1.28, sx.value));
    impactScaleY = Math.max(0.72, Math.min(1.28, sy.value));
    impactVelX = sx.velocity;
    impactVelY = sy.velocity;
    if (Math.abs(impactScaleX - 1) < 0.002 && Math.abs(impactVelX) < 0.02) {
        impactScaleX = 1;
        impactVelX = 0;
    }
    if (Math.abs(impactScaleY - 1) < 0.002 && Math.abs(impactVelY) < 0.02) {
        impactScaleY = 1;
        impactVelY = 0;
    }
    // Ragdoll flight tumble when moving fast; gentle shortest-path self-righting back to 0deg when slow
    const speed = Math.hypot(vx, vy);
    if (speed >= 0.14) {
        angularVel *= Math.exp(-1.65 * dt);
        angleDeg += angularVel * dt;
    }
    else {
        const shortest = normalizeAngleDeg(angleDeg);
        const restoreAccel = -shortest * 26 - angularVel * 6.0;
        angularVel += restoreAccel * dt;
        angleDeg = shortest + angularVel * dt;
        if (Math.abs(angleDeg) < 0.18 && Math.abs(angularVel) < 0.6) {
            angleDeg = 0;
            angularVel = 0;
        }
    }
    return {
        angleDeg,
        angularVel,
        impactScaleX,
        impactScaleY,
        impactVelX,
        impactVelY,
    };
}
/**
 * Steps a second-order damped harmonic spring in place (zero allocations).
 */
export function stepSpringInPlace(spring, target, stiffness, damping, dtSec) {
    const dt = Math.min(Math.max(dtSec, 0.001), 0.04);
    const force = (target - spring.value) * stiffness;
    spring.velocity += (force - spring.velocity * damping) * dt;
    spring.value += spring.velocity * dt;
    return spring.value;
}
/**
 * Picks a randomized non-repeating click reaction from the 5-reaction pool.
 */
export function pickNextPlushPokeReaction(lastReaction) {
    const candidates = PLUSH_POKE_REACTIONS.filter((r) => r !== lastReaction);
    return candidates[Math.floor(Math.random() * candidates.length)] ?? "squish-pop";
}
/**
 * Triggers a varied non-repeating plush click reaction (combo steps 1..4) across
 * squish-pop, hop-twirl, shy-lean, giggle-wiggle, and camera-boop.
 */
export function triggerPlushPoke(physics, hitOffsetX = 0, comboStep = 1) {
    const safeStep = Math.max(1, Math.min(POOF_COMBO_TARGET, comboStep));
    const boost = 1 + (safeStep - 1) * 0.1;
    const reaction = pickNextPlushPokeReaction(physics.lastPokeReaction);
    const sign = hitOffsetX >= 0 ? 1 : -1;
    physics.lastPokeReaction = reaction;
    physics.activePokeReaction = reaction;
    physics.pokeReactionSign = sign;
    physics.squintTimerSec = 0;
    physics.happyTimerSec = 0;
    physics.pokeStarryTimerSec = 0;
    switch (reaction) {
        case "squish-pop":
            physics.pokeReactionDurationSec = 0.62;
            physics.pokeReactionTimerSec = 0.62;
            physics.squash.velocity -= 7.2 * boost;
            physics.squash.value = Math.max(-0.28, physics.squash.value - 0.16 * Math.min(1.25, boost));
            physics.leanX.velocity += -hitOffsetX * 2.8 * boost;
            physics.earFlop.velocity += 5.8 * boost;
            physics.ringWobbleX.velocity += 4.2 * boost;
            physics.squintTimerSec = 0.66;
            break;
        case "hop-twirl":
            physics.pokeReactionDurationSec = 0.72;
            physics.pokeReactionTimerSec = 0.72;
            physics.squash.velocity += 6.2 * boost;
            physics.earFlop.velocity += 7.2 * boost;
            physics.twistZ.velocity += sign * 3.8;
            physics.ringWobbleZ.velocity += sign * 4.8;
            physics.happyTimerSec = 0.82;
            break;
        case "shy-lean":
            physics.pokeReactionDurationSec = 0.68;
            physics.pokeReactionTimerSec = 0.68;
            physics.squash.velocity -= 3.6 * boost;
            physics.leanX.velocity += -sign * 4.4 * boost;
            physics.leanY.velocity -= 3.4 * boost;
            physics.twistZ.velocity += -sign * 3.2;
            physics.earFlop.velocity += 8.6 * boost;
            physics.ringWobbleX.velocity -= 4.2;
            physics.squintTimerSec = 0.72;
            break;
        case "giggle-wiggle":
            physics.pokeReactionDurationSec = 0.7;
            physics.pokeReactionTimerSec = 0.7;
            physics.squash.velocity -= 4.4 * boost;
            physics.twistZ.velocity += sign * 5.6 * boost;
            physics.earFlop.velocity += 6.8 * boost;
            physics.ringWobbleZ.velocity += sign * 5.8;
            physics.happyTimerSec = 0.82;
            break;
        case "camera-boop":
            physics.pokeReactionDurationSec = 0.64;
            physics.pokeReactionTimerSec = 0.64;
            physics.squash.velocity += 4.8 * boost;
            physics.leanY.velocity += 3.8 * boost;
            physics.earFlop.velocity += 5.2 * boost;
            physics.ringWobbleX.velocity += 6.6 * boost;
            physics.ringWobbleZ.velocity += sign * 3.8;
            physics.pokeStarryTimerSec = 0.74;
            break;
    }
    return reaction;
}
/**
 * Triggers the 5-click `*POOF!*` transformation squash-and-360Â° celebratory spin pop!
 */
export function triggerPlushPoofSpin(physics) {
    physics.squash.value = -0.24;
    physics.squash.velocity = 9.2;
    physics.earFlop.velocity += 8.6;
    physics.twistZ.velocity += 5.2;
    physics.ringWobbleX.velocity -= 6.4;
    physics.ringWobbleZ.velocity += 6.2;
    physics.squintTimerSec = 0;
    physics.poofSpinTimerSec = POOF_SPIN_DURATION_SEC;
    physics.celebrateTimerSec = Math.max(physics.celebrateTimerSec, 1.45);
}
/**
 * Triggers a joyful starry bounce (e.g. Part 1 ready or docking back in).
 */
export function triggerPlushCelebrate(physics) {
    physics.squash.velocity += 5.6;
    physics.earFlop.velocity += 6.2;
    physics.ringWobbleX.velocity -= 4.8;
    physics.celebrateTimerSec = 1.65;
}
/**
 * Triggers a warm ^ ^ happy bounce (e.g. soft landing on the studio desk).
 */
export function triggerPlushHappy(physics) {
    physics.squash.velocity -= 3.8;
    physics.earFlop.velocity += 3.6;
    physics.happyTimerSec = 0.85;
}
/**
 * Feeds pointer drag or rapid circular hover deltas (relative to mascot center) to detect
 * rapid circular rubbing -> dizzy spiral eyes + twist. Returns true when dizzy triggers.
 */
export function feedCircularRubSample(physics, relX, relY, opts) {
    const radius = Math.hypot(relX, relY);
    if (radius < 14)
        return false;
    const angle = Math.atan2(relY, relX);
    if (physics.lastDragAngle === null) {
        physics.lastDragAngle = angle;
        return false;
    }
    let delta = angle - physics.lastDragAngle;
    while (delta > Math.PI)
        delta -= Math.PI * 2;
    while (delta < -Math.PI)
        delta += Math.PI * 2;
    physics.lastDragAngle = angle;
    const minSpeed = opts?.minAngularSpeedRadPerSec ?? 0;
    const dt = opts?.dtSec ?? 0;
    if (minSpeed > 0 && dt > 0) {
        const angularSpeed = Math.abs(delta) / Math.max(0.004, dt);
        if (angularSpeed < minSpeed) {
            physics.rubAngleAccum = Math.max(0, physics.rubAngleAccum - dt * 4.2);
            return false;
        }
    }
    if (Math.abs(delta) > 0.03 && Math.abs(delta) < 1.35) {
        physics.rubAngleAccum += Math.abs(delta);
        physics.twistZ.velocity += delta * (minSpeed > 0 ? 1.4 : 2.8);
        physics.earFlop.velocity += delta * (minSpeed > 0 ? 1.1 : 2.2);
    }
    const threshold = opts?.thresholdRad ?? DIZZY_RUB_THRESHOLD_RAD;
    if (physics.rubAngleAccum >= threshold) {
        physics.rubAngleAccum = 0;
        physics.dizzyTimerSec = 2.4;
        physics.shakeOffTimerSec = 0;
        physics.squintTimerSec = 0;
        physics.pokeStarryTimerSec = 0;
        physics.twistZ.velocity += 4.5;
        physics.ringWobbleZ.velocity += 5.5;
        return true;
    }
    return false;
}
/**
 * Updates pull-to-escape tension as the user drags Kuro toward any edge.
 */
export function evaluatePullToEscape(dragDxPx, dragDyPx, thresholdPx = PULL_ESCAPE_THRESHOLD_PX) {
    const dist = Math.hypot(dragDxPx, dragDyPx);
    if (dist < 10) {
        return { tension: 0, shouldEscape: false, normX: 0, normY: 0 };
    }
    const tension = dist / Math.max(40, thresholdPx);
    return {
        tension: Math.min(1.45, tension),
        shouldEscape: dist >= thresholdPx,
        normX: dragDxPx / dist,
        normY: -dragDyPx / dist,
    };
}
function normalizeVisualExtents(extents) {
    if (typeof extents === "number") {
        return {
            halfW: extents,
            topH: extents * 0.92,
            bottomH: extents * 0.92,
        };
    }
    return extents;
}
/**
 * Computes exact normalized center bounds where Kuro's rendered silhouette
 * touches the 0px inner edges of the panoramic studio room.
 */
export function computeRoomNormalizedBounds(roomWidth, roomHeight, extents) {
    const safeW = Math.max(120, roomWidth);
    const safeH = Math.max(120, roomHeight);
    const { halfW, topH, bottomH } = normalizeVisualExtents(extents);
    const clampedHalfW = Math.min(safeW * 0.44, Math.max(12, halfW));
    const clampedTopH = Math.min(safeH * 0.46, Math.max(12, topH));
    const clampedBottomH = Math.min(safeH * 0.48, Math.max(12, bottomH));
    return {
        minX: clampedHalfW / safeW,
        maxX: (safeW - clampedHalfW) / safeW,
        minY: clampedTopH / safeH,
        maxY: (safeH - clampedBottomH) / safeH,
    };
}
/**
 * Evaluates dragging crochet Kuro inside the panoramic studio room using a continuous
 * 2D signed wall-pressure vector (px, py) in [-1, 1]Â².
 * Accounts smoothly for perpendicular squash bulge so sliding edge -> corner -> edge
 * maintains exact 0px silhouette contact with ZERO positional or scale snapping,
 * and launches along the exact push vector (px, py) / hypot(px, py) at 100% pressure.
 */
export function evaluateRoomWallPress(pointerClientX, pointerClientY, roomRect, mascotExtents = 66, overshootThresholdPx = WALL_ESCAPE_OVERSHOOT_PX) {
    const safeW = Math.max(120, roomRect.width);
    const safeH = Math.max(120, roomRect.height);
    const safeThresh = Math.max(24, overshootThresholdPx);
    const { halfW, topH, bottomH } = normalizeVisualExtents(mascotExtents);
    // Exact center offsets where Kuro's un-squished outer silhouette touches 0px wall edges
    const effHalfW = Math.min(safeW * 0.44, Math.max(12, halfW));
    const effTopH = Math.min(safeH * 0.46, Math.max(12, topH));
    const effBottomH = Math.min(safeH * 0.48, Math.max(12, bottomH));
    const localX = pointerClientX - roomRect.left;
    const localY = pointerClientY - roomRect.top;
    // First pass: base un-bulged overshoot on each axis independently
    const baseLeftOver = effHalfW - localX;
    const baseRightOver = localX - (safeW - effHalfW);
    const baseTopOver = effTopH - localY;
    const baseBottomOver = localY - (safeH - effBottomH);
    const baseAx = Math.min(1, Math.max(baseLeftOver, baseRightOver, 0) / safeThresh);
    const baseAy = Math.min(1, Math.max(baseTopOver, baseBottomOver, 0) / safeThresh);
    // Second pass: bulge-aware contact boundaries guarantee C0 continuity across px=0 / py=0!
    const effLeftEdge = effHalfW * (1 + baseAy * WALL_SQUISH_CROSS_BULGE);
    const effRightEdge = safeW - effHalfW * (1 + baseAy * WALL_SQUISH_CROSS_BULGE);
    const effTopEdge = effTopH * (1 + baseAx * WALL_SQUISH_CROSS_BULGE);
    const effBottomEdge = safeH - effBottomH * (1 + baseAx * WALL_SQUISH_CROSS_BULGE);
    const pxRaw = localX < effLeftEdge
        ? -(effLeftEdge - localX) / safeThresh
        : localX > effRightEdge
            ? (localX - effRightEdge) / safeThresh
            : 0;
    const pyRaw = localY < effTopEdge
        ? -(effTopEdge - localY) / safeThresh
        : localY > effBottomEdge
            ? (localY - effBottomEdge) / safeThresh
            : 0;
    const px = Math.max(-1, Math.min(1, pxRaw));
    const py = Math.max(-1, Math.min(1, pyRaw));
    const edgeX = px < -0.001 ? "left" : px > 0.001 ? "right" : null;
    const edgeY = py < -0.001 ? "top" : py > 0.001 ? "bottom" : null;
    const corner = edgeX && edgeY ? `${edgeY}-${edgeX}` : null;
    const wallPressX = Math.abs(px);
    const wallPressY = Math.abs(py);
    let pressedEdge = null;
    if (wallPressX > 0 && wallPressX >= wallPressY) {
        pressedEdge = edgeX;
    }
    else if (wallPressY > 0) {
        pressedEdge = edgeY;
    }
    // Smooth combined radial pressure from (pxRaw, pyRaw) â€” breakout at hypot >= 1.0
    const rawMag = Math.hypot(pxRaw, pyRaw);
    const wallPress = Math.min(1, rawMag);
    const shouldEscape = rawMag >= 1.0;
    // Shared continuous 3D squish math pins outer silhouette flush at 0px with zero corner snap!
    const { scaleX, scaleY } = computeWallSquishScale(px, py);
    const liveHalfW = effHalfW * scaleX;
    const liveTopH = effTopH * scaleY;
    const liveBottomH = effBottomH * scaleY;
    const clampedXpx = Math.max(liveHalfW, Math.min(safeW - liveHalfW, localX));
    const clampedYpx = Math.max(liveTopH, Math.min(safeH - liveBottomH, localY));
    // Exact normalized outward push vector (screen coordinates: +X right, +Y down)
    const launchDir = rawMag > 0.001
        ? { x: pxRaw / rawMag, y: pyRaw / rawMag }
        : { x: 0, y: -1 };
    return {
        x: clampedXpx / safeW,
        y: clampedYpx / safeH,
        px,
        py,
        pressedEdge,
        edgeX,
        edgeY,
        corner,
        wallPressX,
        wallPressY,
        wallPress,
        shouldEscape,
        launchDir,
    };
}
/**
 * Steps free edge-to-edge room roaming inside the panoramic studio room
 * with soft wall & studio-desk bounces, elastic impact squash-and-stretch,
 * and ragdoll flight spin with gentle self-righting.
 */
export function stepRoomRoam(room, dtSec, elapsedSec, bounds) {
    if (room.dragging) {
        return { next: room, bouncedEdge: null, impactStrength: 0 };
    }
    const dt = Math.min(Math.max(dtSec, 0.001), 0.05);
    let { x, y, vx, vy } = room;
    // Cozy studio air drag + tiny buoyant drift
    const drag = Math.exp(-2.6 * dt);
    vx *= drag;
    vy *= drag;
    const speed = Math.hypot(vx, vy);
    if (speed < 0.04) {
        x += Math.sin(elapsedSec * 0.7) * 0.004 * dt;
        y += Math.cos(elapsedSec * 1.1) * 0.006 * dt;
    }
    else {
        x += vx * dt;
        y += vy * dt;
    }
    // Edge-to-edge inner bounds matching Kuro's visual silhouette
    const minX = bounds?.minX ?? 0.09;
    const maxX = bounds?.maxX ?? 0.91;
    const minY = bounds?.minY ?? 0.24;
    const maxY = bounds?.maxY ?? 0.74;
    let bouncedEdge = null;
    let impactStrength = 0;
    if (x < minX) {
        impactStrength = Math.max(impactStrength, Math.min(1, Math.abs(vx) / 0.85));
        x = minX;
        vx = Math.abs(vx) * 0.62;
        bouncedEdge = "left";
    }
    else if (x > maxX) {
        impactStrength = Math.max(impactStrength, Math.min(1, Math.abs(vx) / 0.85));
        x = maxX;
        vx = -Math.abs(vx) * 0.62;
        bouncedEdge = "right";
    }
    if (y < minY) {
        impactStrength = Math.max(impactStrength, Math.min(1, Math.abs(vy) / 0.85));
        y = minY;
        vy = Math.abs(vy) * 0.56;
        bouncedEdge = "top";
    }
    else if (y > maxY) {
        impactStrength = Math.max(impactStrength, Math.min(1, Math.abs(vy) / 0.85));
        y = maxY;
        vy = -Math.abs(vy) * 0.56;
        bouncedEdge = "bottom";
    }
    const dyn = stepImpactAndRagdoll({
        dt,
        vx,
        vy,
        angleDeg: room.angleDeg ?? 0,
        angularVel: room.angularVel ?? 0,
        impactScaleX: room.impactScaleX ?? 1,
        impactScaleY: room.impactScaleY ?? 1,
        impactVelX: room.impactVelX ?? 0,
        impactVelY: room.impactVelY ?? 0,
        hitEdge: bouncedEdge,
        impactStrength: bouncedEdge ? Math.max(0.32, impactStrength) : 0,
    });
    return {
        next: {
            x,
            y,
            vx,
            vy,
            dragging: false,
            pressedEdge: null,
            wallPress: 0,
            angleDeg: dyn.angleDeg,
            angularVel: dyn.angularVel,
            impactScaleX: dyn.impactScaleX,
            impactScaleY: dyn.impactScaleY,
            impactVelX: dyn.impactVelX,
            impactVelY: dyn.impactVelY,
            hitEdge: bouncedEdge,
            impactStrength: bouncedEdge ? Math.max(0.32, impactStrength) : 0,
        },
        bouncedEdge,
        impactStrength: bouncedEdge ? Math.max(0.32, impactStrength) : 0,
    };
}
/**
 * Steps all plush soft-body springs and expression timers in place.
 */
export function stepPlushPhysics(physics, dtSec, reducedMotion) {
    const dt = Math.min(Math.max(dtSec, 0.001), 0.05);
    if (physics.squintTimerSec > 0) {
        physics.squintTimerSec = Math.max(0, physics.squintTimerSec - dt);
    }
    if (physics.happyTimerSec > 0) {
        physics.happyTimerSec = Math.max(0, physics.happyTimerSec - dt);
    }
    if (physics.celebrateTimerSec > 0) {
        physics.celebrateTimerSec = Math.max(0, physics.celebrateTimerSec - dt);
    }
    if (physics.pokeStarryTimerSec > 0) {
        physics.pokeStarryTimerSec = Math.max(0, physics.pokeStarryTimerSec - dt);
    }
    if (physics.pokeReactionTimerSec > 0) {
        physics.pokeReactionTimerSec = Math.max(0, physics.pokeReactionTimerSec - dt);
        if (physics.pokeReactionTimerSec === 0) {
            physics.activePokeReaction = null;
        }
    }
    if (physics.poofSpinTimerSec > 0) {
        physics.poofSpinTimerSec = Math.max(0, physics.poofSpinTimerSec - dt);
    }
    if (physics.dizzyTimerSec > 0) {
        const prev = physics.dizzyTimerSec;
        physics.dizzyTimerSec = Math.max(0, physics.dizzyTimerSec - dt);
        if (prev > 0 && physics.dizzyTimerSec === 0) {
            physics.shakeOffTimerSec = 0.52;
            physics.earFlop.velocity += 7.5;
        }
    }
    else if (physics.shakeOffTimerSec > 0) {
        physics.shakeOffTimerSec = Math.max(0, physics.shakeOffTimerSec - dt);
    }
    physics.rubAngleAccum = Math.max(0, physics.rubAngleAccum - dt * 2.4);
    if (reducedMotion) {
        physics.squash.value = 0;
        physics.squash.velocity = 0;
        physics.leanX.value = 0;
        physics.leanY.value = 0;
        physics.twistZ.value = 0;
        physics.earFlop.value = 0;
        physics.ringWobbleX.value = 0;
        physics.ringWobbleZ.value = 0;
        return;
    }
    const targetSquash = physics.isPulling ? physics.pullTension * 0.24 : 0;
    const targetLeanX = physics.isPulling
        ? physics.pullX * physics.pullTension * 0.42
        : 0;
    const targetLeanY = physics.isPulling
        ? physics.pullY * physics.pullTension * 0.36
        : 0;
    stepSpringInPlace(physics.squash, targetSquash, 185, 11.5, dt);
    stepSpringInPlace(physics.leanX, targetLeanX, 130, 10.5, dt);
    stepSpringInPlace(physics.leanY, targetLeanY, 130, 10.5, dt);
    stepSpringInPlace(physics.twistZ, 0, 115, 9.2, dt);
    stepSpringInPlace(physics.earFlop, -physics.squash.velocity * 0.08, 105, 7.8, dt);
    stepSpringInPlace(physics.ringWobbleX, -physics.leanY.value * 0.5, 88, 6.4, dt);
    stepSpringInPlace(physics.ringWobbleZ, -physics.leanX.value * 0.65, 88, 6.4, dt);
}
/**
 * Resolves the highest-priority facial eye expression from active physics
 * triggers and any external stage/wall-squish override.
 */
export function resolveActiveEyeExpression(physics, override) {
    if (physics.dizzyTimerSec > 0)
        return "dizzy";
    if (physics.pokeStarryTimerSec > 0)
        return "starry";
    if (physics.squintTimerSec > 0)
        return "squint";
    if (physics.celebrateTimerSec > 0)
        return "starry";
    if (physics.happyTimerSec > 0)
        return "happy";
    return override ?? "normal";
}
/**
 * Steps free-roaming escaped plush Kuro floating/toss physics with soft
 * viewport edge bouncing, elastic impact squash-and-stretch, and ragdoll spin.
 */
export function stepFreeRoamBody(body, dtSec, elapsedSec) {
    if (body.dragging) {
        return body;
    }
    const dt = Math.min(Math.max(dtSec, 0.001), 0.05);
    let { x, y, vx, vy, spinVel } = body;
    const drag = Math.exp(-2.1 * dt);
    vx *= drag;
    vy *= drag;
    spinVel *= Math.exp(-3.2 * dt);
    x += vx * dt + Math.sin(elapsedSec * 0.65) * 0.006 * dt;
    y += vy * dt + Math.cos(elapsedSec * 1.15) * 0.009 * dt;
    const minX = 0.09;
    const maxX = 0.91;
    const minY = 0.13;
    const maxY = 0.84;
    let hitEdge = null;
    let impactStrength = 0;
    if (x < minX) {
        impactStrength = Math.max(impactStrength, Math.min(1, Math.abs(vx) / 0.85));
        x = minX;
        vx = Math.abs(vx) * 0.72 + 0.04;
        hitEdge = "left";
    }
    else if (x > maxX) {
        impactStrength = Math.max(impactStrength, Math.min(1, Math.abs(vx) / 0.85));
        x = maxX;
        vx = -Math.abs(vx) * 0.72 - 0.04;
        hitEdge = "right";
    }
    if (y < minY) {
        impactStrength = Math.max(impactStrength, Math.min(1, Math.abs(vy) / 0.85));
        y = minY;
        vy = Math.abs(vy) * 0.72 + 0.04;
        hitEdge = "top";
    }
    else if (y > maxY) {
        impactStrength = Math.max(impactStrength, Math.min(1, Math.abs(vy) / 0.85));
        y = maxY;
        vy = -Math.abs(vy) * 0.72 - 0.04;
        hitEdge = "bottom";
    }
    const dyn = stepImpactAndRagdoll({
        dt,
        vx,
        vy,
        angleDeg: body.angleDeg ?? 0,
        angularVel: body.angularVel ?? spinVel * 95,
        impactScaleX: body.impactScaleX ?? 1,
        impactScaleY: body.impactScaleY ?? 1,
        impactVelX: body.impactVelX ?? 0,
        impactVelY: body.impactVelY ?? 0,
        hitEdge,
        impactStrength: hitEdge ? Math.max(0.32, impactStrength) : 0,
    });
    return {
        x,
        y,
        vx,
        vy,
        dragging: false,
        spinVel,
        angleDeg: dyn.angleDeg,
        angularVel: dyn.angularVel,
        impactScaleX: dyn.impactScaleX,
        impactScaleY: dyn.impactScaleY,
        impactVelX: dyn.impactVelX,
        impactVelY: dyn.impactVelY,
        hitEdge,
        impactStrength: hitEdge ? Math.max(0.32, impactStrength) : 0,
    };
}

// === plush-fur.ts ===
// =============================================================================
// SINGLE CACHED SEAMLESS 256x256 PROCEDURAL FLUFFY PLUSH STRAND FIELD
//   R = finely tapered conical micro-strand peak height (0..1) — airy plush tips!
//   G = per-strand warm/cool fiber micro-variation (0..1)
//   B = subtle organic pile clumping & combing flow variation (0..1)
// =============================================================================
let cachedFurFieldTexture = null;
function mulberry32Fur(seed) {
    let a = seed >>> 0;
    return () => {
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}
function getSharedPlushFurFieldTexture() {
    if (cachedFurFieldTexture)
        return cachedFurFieldTexture;
    const size = 256;
    const data = new Uint8Array(size * size * 4);
    const heightField = new Float32Array(size * size);
    const tintField = new Float32Array(size * size);
    const clumpField = new Float32Array(size * size);
    const rand = mulberry32Fur(918273);
    // Subtle low-frequency organic plush tuft clumping (2D periodic harmonics so 100% tileable!)
    for (let y = 0; y < size; y++) {
        const ty = (y / size) * Math.PI * 2;
        for (let x = 0; x < size; x++) {
            const tx = (x / size) * Math.PI * 2;
            const idx = y * size + x;
            const clump = 0.5 +
                0.22 * Math.sin(tx * 4 + ty * 3 + 0.7) +
                0.16 * Math.cos(tx * 7 - ty * 5 + 1.9) +
                0.12 * Math.sin(tx * 11 + ty * 9 + 0.3);
            clumpField[idx] = Math.max(0, Math.min(1, clump));
            tintField[idx] = 0.5;
            heightField[idx] = 0.04;
        }
    }
    // Scatter ~11,664 jittered overlapping fine plush hairs (toroidally wrapped for 100% seamless tiling).
    // Stratified jittered grid guarantees lush uniform coverage with ZERO bald spots and ZERO grid lines,
    // while 30% wispy taller guard hairs create the signature Plush Octopus airy edge halo!
    const gridCells = 108;
    const cellStep = size / gridCells;
    for (let gy = 0; gy < gridCells; gy++) {
        for (let gx = 0; gx < gridCells; gx++) {
            const cx = (gx + 0.06 + rand() * 0.88) * cellStep;
            const cy = (gy + 0.06 + rand() * 0.88) * cellStep;
            const rPick = rand();
            const isGuardHair = rPick > 0.7;
            const peakH = isGuardHair
                ? 0.82 + rand() * 0.18
                : 0.42 + rand() * 0.44;
            const radius = isGuardHair
                ? 1.28 + rand() * 0.44
                : 1.48 + rand() * 0.64;
            const strandTint = 0.28 + rand() * 0.72;
            const rCeil = Math.ceil(radius);
            const baseX = Math.floor(cx);
            const baseY = Math.floor(cy);
            for (let dy = -rCeil; dy <= rCeil; dy++) {
                const py = (baseY + dy + size * 2) % size;
                const distY = baseY + dy + 0.5 - cy;
                for (let dx = -rCeil; dx <= rCeil; dx++) {
                    const px = (baseX + dx + size * 2) % size;
                    const distX = baseX + dx + 0.5 - cx;
                    const dist = Math.hypot(distX, distY);
                    if (dist >= radius)
                        continue;
                    // Finer, softer tapered plush needle cone (plump fuzzy base -> whisper-thin airy tip!)
                    const normDist = dist / radius;
                    const taper = Math.pow(1 - normDist * normDist, 0.84);
                    const h = peakH * taper;
                    const idx = py * size + px;
                    if (h > heightField[idx]) {
                        heightField[idx] = h;
                        tintField[idx] = strandTint;
                    }
                }
            }
        }
    }
    for (let i = 0; i < size * size; i++) {
        const o = i * 4;
        data[o] = Math.round(Math.max(0, Math.min(1, heightField[i])) * 255);
        data[o + 1] = Math.round(Math.max(0, Math.min(1, tintField[i])) * 255);
        data[o + 2] = Math.round(Math.max(0, Math.min(1, clumpField[i])) * 255);
        data[o + 3] = 255;
    }
    const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    tex.needsUpdate = true;
    cachedFurFieldTexture = tex;
    return tex;
}
const PLUSH_FUR_VERTEX_SHADER = /* glsl */ `
  attribute float aShellHeight;

  uniform float uFurLength;
  uniform float uGravityDroop;

  varying float vShellHeight;
  varying vec3 vSurfacePos;
  varying vec3 vSurfaceNormal;
  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;

  void main() {
    vShellHeight = aShellHeight;
    vSurfacePos = position;
    vSurfaceNormal = normalize(normal);

    // Smooth shell progression gives dense velvety plush body + airy wispy outer halo
    float baseOffset = 0.0025;
    float hCurve = pow(aShellHeight, 0.86);
    vec3 displaced = position + vSurfaceNormal * (baseOffset + uFurLength * hCurve);

    // Gentle organic combing flow projected onto surface tangent plane + subtle plush gravity droop
    float combCurve = aShellHeight * aShellHeight;
    vec3 downVec = vec3(0.0, -1.0, 0.0);
    vec3 tangentDown = downVec - vSurfaceNormal * dot(downVec, vSurfaceNormal);
    vec3 swirlDir = cross(vSurfaceNormal, vec3(0.0, 1.0, 0.0));
    float combWave = sin(position.y * 14.0 + position.x * 11.0 - position.z * 9.0);
    float combWave2 = cos(position.x * 17.0 - position.y * 12.0 + position.z * 13.0);

    displaced += tangentDown * (uGravityDroop * combCurve);
    displaced += swirlDir * (uFurLength * 0.14 * combWave * combCurve);
    displaced.y -= uGravityDroop * 0.35 * combCurve;
    displaced += vSurfaceNormal * (uFurLength * 0.05 * combWave2 * combCurve);

    vec4 worldPosition = modelMatrix * instanceMatrix * vec4(displaced, 1.0);
    vWorldPos = worldPosition.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * vSurfaceNormal);

    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;
const PLUSH_FUR_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uFurField;
  uniform vec3 uBaseColor;
  uniform vec3 uRootColor;
  uniform vec3 uRimColor;
  uniform float uDensity;
  uniform float uRootAO;
  uniform float uRimStrength;
  uniform float uContactAOMode;
  uniform vec3 uKeyLightDir;
  uniform vec3 uRimLightDir;

  varying float vShellHeight;
  varying vec3 vSurfacePos;
  varying vec3 vSurfaceNormal;
  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;

  // Seamless isotropic 3D triplanar sampling on UN-EXTRUDED surface position:
  // guarantees 100% continuous strands from root to wispy tip with ZERO UV seam & ZERO stretch!
  vec3 sampleTriplanarFur(vec3 p, vec3 n, float density, float h) {
    vec3 an = abs(normalize(n));
    vec3 w = smoothstep(0.28, 0.57, an);

    // Gentle organic combing curl along shell height so tall hairs arc gracefully
    vec2 curl = vec2(
      sin(p.y * 12.0 + p.z * 9.0) * 0.016,
      cos(p.x * 11.0 - p.y * 8.0) * 0.016 - 0.012
    ) * (h * h);

    vec3 sX = texture2D(uFurField, p.yz * density + curl).rgb;
    vec3 sY = texture2D(uFurField, p.xz * density + curl).rgb;
    vec3 sZ = texture2D(uFurField, p.xy * density + curl).rgb;

    float hX = sX.r * w.x;
    float hY = sY.r * w.y;
    float hZ = sZ.r * w.z;

    float bestH = hX;
    float bestTint = sX.g;
    float bestClump = sX.b;

    if (hY > bestH) {
      bestH = hY;
      bestTint = sY.g;
      bestClump = sY.b;
    }
    if (hZ > bestH) {
      bestH = hZ;
      bestTint = sZ.g;
      bestClump = sZ.b;
    }

    return vec3(bestH, bestTint, bestClump);
  }

  // Analytical soft ambient-occlusion contact shadows where headset & accents press into plush fur
  float computeContactAO(vec3 p) {
    float ao = 1.0;

    if (uContactAOMode > 0.5 && uContactAOMode < 1.5) {
      // Mode 1: Fluffy Cream-White Microphone Body Capsule
      // 1) Soft plush crease shadow right underneath the navy cat-ear headband arch
      float bandZ = 1.0 - smoothstep(0.08, 0.28, abs(p.z));
      float bandCrown = smoothstep(0.54, 0.80, p.y);
      float bandShoulders = smoothstep(0.46, 0.68, abs(p.x)) * smoothstep(0.26, 0.56, p.y);
      float headbandShadow = clamp(max(bandCrown, bandShoulders * 0.92) * bandZ, 0.0, 1.0);
      ao *= mix(1.0, 0.60, headbandShadow);

      // 2) Soft circular plush contact halo around BOTH left & right cream earpad cushions
      vec2 earDelta = vec2((p.y - 0.075) / 0.44, p.z / 0.38);
      float earRadial = length(earDelta);
      float earFlank = smoothstep(0.44, 0.67, abs(p.x));
      float earpadShadow = earFlank * (1.0 - smoothstep(0.70, 1.24, earRadial));
      ao *= mix(1.0, 0.58, earpadShadow);

      // 3) Gentle recess tuck shadow along the 3D braided navy waist yarn cord
      float waistTuck = 1.0 - smoothstep(0.012, 0.074, abs(p.y + 0.215));
      ao *= mix(1.0, 0.78, waistTuck);

      // 4) Soft crease shadow hugging the 3D braided cream visor rope frame
      vec2 visorDelta = vec2(abs(p.x) - 0.43, abs(p.y - 0.195) - 0.30);
      float visorDist = abs(length(max(visorDelta, 0.0)) + min(max(visorDelta.x, visorDelta.y), 0.0));
      float visorTuck = smoothstep(0.32, 0.48, p.z) * (1.0 - smoothstep(0.015, 0.095, visorDist));
      ao *= mix(1.0, 0.80, visorTuck);

      // 5) Gentle warm under-belly shadow above U-yoke
      float underBelly = 1.0 - smoothstep(-0.76, -0.44, p.y);
      ao *= mix(1.0, 0.84, underBelly);
    } else if (uContactAOMode > 1.5 && uContactAOMode < 2.5) {
      // Mode 2: Cream Earpad Cushions (lathe +Y points outward from capsule to blue dome)
      float innerCrease = 1.0 - smoothstep(-0.10, 0.015, p.y);
      float outerCrease = smoothstep(0.055, 0.135, p.y);
      ao *= mix(1.0, 0.66, innerCrease);
      ao *= mix(1.0, 0.75, outerCrease);
    } else if (uContactAOMode > 2.5) {
      // Mode 3: Navy Headband (soft shadow on underside resting against body crown)
      float underArch = smoothstep(0.55, 0.92, p.y) * (1.0 - smoothstep(-0.08, 0.06, vSurfaceNormal.y));
      ao *= mix(1.0, 0.74, underArch);
    }

    return ao;
  }

  void main() {
    float h = vShellHeight;
    float localHeightScale = 1.0;

    // Keep the recessed dark wool-felt visor window AND lower EQ felt patch 100% free of poking body fur!
    if (uContactAOMode > 0.5 && uContactAOMode < 1.5 && vSurfacePos.z > 0.34) {
      vec2 q = abs(vec2(vSurfacePos.x, vSurfacePos.y - 0.195)) - vec2(0.295, 0.165);
      float visorSdf = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.135;
      if (visorSdf < 0.0) {
        discard;
      }
      // Gently trim fur height right over the lower charcoal EQ felt patch & coral knots
      vec2 eqQ = abs(vec2(vSurfacePos.x, vSurfacePos.y + 0.455)) - vec2(0.175, 0.045);
      float eqSdf = length(max(eqQ, 0.0)) + min(max(eqQ.x, eqQ.y), 0.0) - 0.05;
      if (eqSdf < 0.0 && h > 0.18) {
        discard;
      }
      // Gently hug shorter plush right around the visor rope perimeter so rope sits crisp & snug
      localHeightScale = mix(0.68, 1.0, smoothstep(0.0, 0.075, visorSdf));
    }

    vec3 furData = sampleTriplanarFur(vSurfacePos, vSurfaceNormal, uDensity, h);
    float strandHeight = furData.r;
    float strandTint = furData.g;
    float clump = furData.b;

    // Shell 0 (h < 0.001) is the opaque velvety plush root coat; outer shells taper into wispy hairs!
    if (h > 0.001) {
      float modulatedPeak = strandHeight * mix(0.84, 1.10, clump) * localHeightScale;
      if (h > modulatedPeak) {
        discard;
      }
    }

    vec3 N = normalize(vWorldNormal);
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 L_key = normalize(uKeyLightDir);
    vec3 L_rim = normalize(uRimLightDir);

    // 1. Warm Half-Lambert diffuse lighting (plush velvet scatter wrap — zero plastic sheen!)
    float ndlKey = dot(N, L_key) * 0.5 + 0.5;
    float warmDiffuse = mix(0.36, 1.12, ndlKey * ndlKey);

    // Soft hemisphere sky/ground fill + warm studio bounce from below
    float hemiMix = N.y * 0.5 + 0.5;
    vec3 hemiLight = mix(vec3(0.40, 0.31, 0.24), vec3(1.06, 1.01, 0.95), hemiMix);
    float underBounce = max(0.0, -N.y) * 0.16;

    // 2. Soft warm root-to-tip plush AO + airy tip lift (matching Plush Octopus fluffy pile!)
    float rootFactor = pow(h, 0.68);
    float rootAO = mix(uRootAO, 1.0, rootFactor);
    float airyTipLift = mix(1.0, 1.13, h * h);

    // 3. Analytical soft contact shadows (headband arch, earpad rings, waist & visor tucks)
    float contactAO = computeContactAO(vSurfacePos);

    // Subtle per-fiber tonal variation + root-to-tip plush warmth gradient
    vec3 fiberBase = mix(uRootColor, uBaseColor, smoothstep(0.0, 0.80, rootFactor));
    fiberBase *= mix(0.93, 1.07, strandTint);
    fiberBase *= mix(0.95, 1.05, clump);

    // Combine soft studio lighting
    vec3 keyTint = vec3(1.05, 0.98, 0.90);
    vec3 litColor = fiberBase * (
      keyTint * warmDiffuse * 0.76 +
      hemiLight * 0.36 +
      vec3(0.94, 0.76, 0.50) * underBounce
    );
    litColor *= rootAO * contactAO * airyTipLift;

    // 4. Lush backlit Fresnel silhouette fuzz halo (signature Plush Octopus fuzzy edge glow!)
    float ndv = max(dot(N, V), 0.0);
    float fresnel = pow(1.0 - ndv, 1.98);
    float backRimBoost = 0.62 + 0.38 * (dot(N, L_rim) * 0.5 + 0.5);
    float tipRimWeight = mix(0.22, 1.0, pow(h, 0.75));
    vec3 rimGlow = uRimColor * fresnel * uRimStrength * backRimBoost * tipRimWeight * contactAO;

    vec3 finalColor = litColor + rimGlow;

    gl_FragColor = vec4(finalColor, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;
/**
 * Creates a single-draw-call multi-layer GLSL Shell-Texturing Plush Fur InstancedMesh
 * over any source BufferGeometry (body capsule, headband, cat ears, cushions, base ring).
 */
export function createPlushFurShellMesh(sourceGeometry, config) {
    const shellCount = Math.max(4, Math.min(28, config.shellCount ?? 20));
    const furField = getSharedPlushFurFieldTexture();
    const instGeo = new THREE.InstancedBufferGeometry();
    instGeo.index = sourceGeometry.index;
    instGeo.attributes.position = sourceGeometry.attributes.position;
    instGeo.attributes.normal = sourceGeometry.attributes.normal;
    if (sourceGeometry.attributes.uv) {
        instGeo.attributes.uv = sourceGeometry.attributes.uv;
    }
    instGeo.instanceCount = shellCount;
    const shellHeights = new Float32Array(shellCount);
    for (let i = 0; i < shellCount; i++) {
        shellHeights[i] = shellCount > 1 ? i / (shellCount - 1) : 0;
    }
    instGeo.setAttribute("aShellHeight", new THREE.InstancedBufferAttribute(shellHeights, 1));
    sourceGeometry.computeBoundingSphere();
    if (sourceGeometry.boundingSphere) {
        instGeo.boundingSphere = sourceGeometry.boundingSphere.clone();
        instGeo.boundingSphere.radius += (config.furLength ?? 0.06) + 0.06;
    }
    const material = new THREE.ShaderMaterial({
        uniforms: {
            uFurField: { value: furField },
            uBaseColor: { value: new THREE.Color(config.color) },
            uRootColor: { value: new THREE.Color(config.rootColor) },
            uRimColor: { value: new THREE.Color(config.rimColor) },
            uFurLength: { value: config.furLength ?? 0.06 },
            uDensity: { value: config.density ?? 1.88 },
            uGravityDroop: { value: config.gravityDroop ?? 0.018 },
            uRootAO: { value: config.rootAO ?? 0.54 },
            uRimStrength: { value: config.rimStrength ?? 0.56 },
            uContactAOMode: { value: config.contactAOMode ?? 0 },
            uKeyLightDir: { value: new THREE.Vector3(-2.9, 3.1, 3.35).normalize() },
            uRimLightDir: { value: new THREE.Vector3(3.1, 1.8, -2.5).normalize() },
        },
        vertexShader: PLUSH_FUR_VERTEX_SHADER,
        fragmentShader: PLUSH_FUR_FRAGMENT_SHADER,
        side: THREE.FrontSide,
        depthTest: true,
        depthWrite: true,
        transparent: false,
    });
    const mesh = new THREE.InstancedMesh(instGeo, material, shellCount);
    const identity = new THREE.Matrix4();
    for (let i = 0; i < shellCount; i++) {
        mesh.setMatrixAt(i, identity);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.frustumCulled = false;
    const dispose = () => {
        instGeo.deleteAttribute("position");
        instGeo.deleteAttribute("normal");
        instGeo.deleteAttribute("uv");
        instGeo.index = null;
        instGeo.dispose();
        material.dispose();
    };
    return { mesh, material, dispose };
}
export function disposeSharedPlushFurTexture() {
    if (cachedFurFieldTexture) {
        cachedFurFieldTexture.dispose();
        cachedFurFieldTexture = null;
    }
}

// === crochet-materials.ts ===
// Module-level source canvas caches so 1024px procedural synthesis happens only ONCE per session,
// keeping remounts (breakout overlay, async pill, view transitions) instantaneous at 60fps.
const crochetCanvasCache = new Map();
const simpleCanvasCache = new Map();
let fuzzNoiseCanvasCache = null;
function mulberry32Crochet(seed) {
    let a = seed >>> 0;
    return () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}
function configureTexture(canvas, repeatX, repeatY, maxAnisotropy, isColor) {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
    if (isColor) {
        tex.colorSpace = THREE.SRGBColorSpace;
    }
    tex.needsUpdate = true;
    return tex;
}
/**
 * Fast tangent-space Sobel normal map computed directly from a grayscale height canvas.
 * Runs at 512x512 (downsampled smoothly if input is 1024) for rapid initialization while
 * preserving crisp yarn ridge & ply-twist micro-relief.
 */
function buildNormalCanvasFromHeight(heightCanvas, strength, targetSize = 512) {
    const w = Math.min(targetSize, heightCanvas.width);
    const h = Math.min(targetSize, heightCanvas.height);
    const sampleCanvas = document.createElement("canvas");
    sampleCanvas.width = w;
    sampleCanvas.height = h;
    const sCtx = sampleCanvas.getContext("2d");
    const out = document.createElement("canvas");
    out.width = w;
    out.height = h;
    const dstCtx = out.getContext("2d");
    if (!sCtx || !dstCtx)
        return out;
    sCtx.drawImage(heightCanvas, 0, 0, w, h);
    const src = sCtx.getImageData(0, 0, w, h).data;
    const dstImg = dstCtx.createImageData(w, h);
    const dst = dstImg.data;
    const sample = (x, y) => {
        const wx = ((x % w) + w) % w;
        const wy = ((y % h) + h) % h;
        return src[(wy * w + wx) * 4] / 255;
    };
    for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
            const tl = sample(x - 1, y - 1);
            const t = sample(x, y - 1);
            const tr = sample(x + 1, y - 1);
            const l = sample(x - 1, y);
            const r = sample(x + 1, y);
            const bl = sample(x - 1, y + 1);
            const b = sample(x, y + 1);
            const br = sample(x + 1, y + 1);
            const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
            const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
            const dz = 1.0;
            const invLen = 1 / Math.hypot(dx, dy, dz);
            const idx = (y * w + x) * 4;
            dst[idx] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
            dst[idx + 1] = Math.round((-dy * invLen * 0.5 + 0.5) * 255);
            dst[idx + 2] = Math.round((dz * invLen * 0.5 + 0.5) * 255);
            dst[idx + 3] = 255;
        }
    }
    dstCtx.putImageData(dstImg, 0, 0);
    return out;
}
/**
 * Draws a single curved twisted-ply yarn leg (with 4-ply diagonal twist fibers)
 * onto both the albedo canvas and the bump heightfield canvas.
 */
function drawTwistedYarnStrand(aCtx, bCtx, x0, y0, cx, cy, x1, y1, thickness, baseColor, highlightColor, creviceColor, plyCount) {
    // 1) Deep AO shadow rim under the yarn strand
    aCtx.save();
    aCtx.lineCap = "round";
    aCtx.strokeStyle = creviceColor;
    aCtx.lineWidth = thickness * 1.24;
    aCtx.beginPath();
    aCtx.moveTo(x0, y0 + thickness * 0.14);
    aCtx.quadraticCurveTo(cx, cy + thickness * 0.14, x1, y1 + thickness * 0.14);
    aCtx.stroke();
    // 2) Plump core cotton yarn body
    aCtx.strokeStyle = baseColor;
    aCtx.lineWidth = thickness;
    aCtx.beginPath();
    aCtx.moveTo(x0, y0);
    aCtx.quadraticCurveTo(cx, cy, x1, y1);
    aCtx.stroke();
    // 3) Soft crest highlight along the upper fiber curve
    aCtx.strokeStyle = highlightColor;
    aCtx.globalAlpha = 0.55;
    aCtx.lineWidth = thickness * 0.44;
    aCtx.beginPath();
    aCtx.moveTo(x0 - thickness * 0.08, y0 - thickness * 0.12);
    aCtx.quadraticCurveTo(cx - thickness * 0.08, cy - thickness * 0.14, x1 - thickness * 0.06, y1 - thickness * 0.1);
    aCtx.stroke();
    // 4) Fine diagonal twisted-ply fiber grooves wrapping around the yarn strand
    const steps = Math.max(3, plyCount);
    for (let i = 0; i < steps; i++) {
        const t = (i + 0.5) / steps;
        const inv = 1 - t;
        const px = inv * inv * x0 + 2 * inv * t * cx + t * t * x1;
        const py = inv * inv * y0 + 2 * inv * t * cy + t * t * y1;
        // Tangent vector along quadratic Bezier
        const tx = 2 * inv * (cx - x0) + 2 * t * (x1 - cx);
        const ty = 2 * inv * (cy - y0) + 2 * t * (y1 - cy);
        const len = Math.max(0.001, Math.hypot(tx, ty));
        const ux = tx / len;
        const uy = ty / len;
        const nx = -uy;
        const ny = ux;
        // Diagonal 4-ply twist slash
        const halfW = thickness * 0.48;
        const skew = thickness * 0.34;
        const sx0 = px - nx * halfW - ux * skew;
        const sy0 = py - ny * halfW - uy * skew;
        const sx1 = px + nx * halfW + ux * skew;
        const sy1 = py + ny * halfW + uy * skew;
        aCtx.globalAlpha = 0.34;
        aCtx.strokeStyle = creviceColor;
        aCtx.lineWidth = Math.max(1.2, thickness * 0.13);
        aCtx.beginPath();
        aCtx.moveTo(sx0, sy0);
        aCtx.lineTo(sx1, sy1);
        aCtx.stroke();
        aCtx.globalAlpha = 0.38;
        aCtx.strokeStyle = highlightColor;
        aCtx.lineWidth = Math.max(1.0, thickness * 0.1);
        aCtx.beginPath();
        aCtx.moveTo(sx0 + ux * 1.4, sy0 + uy * 1.4);
        aCtx.lineTo(sx1 + ux * 1.4, sy1 + uy * 1.4);
        aCtx.stroke();
        // Matching heightfield ply-twist micro-groove
        bCtx.save();
        bCtx.lineCap = "round";
        bCtx.strokeStyle = "rgba(42,42,42,0.45)";
        bCtx.lineWidth = Math.max(1.1, thickness * 0.14);
        bCtx.beginPath();
        bCtx.moveTo(sx0, sy0);
        bCtx.lineTo(sx1, sy1);
        bCtx.stroke();
        bCtx.restore();
    }
    aCtx.restore();
    // Heightfield rounded yarn ridge
    bCtx.save();
    bCtx.lineCap = "round";
    bCtx.strokeStyle = "#888888";
    bCtx.lineWidth = thickness * 1.05;
    bCtx.beginPath();
    bCtx.moveTo(x0, y0);
    bCtx.quadraticCurveTo(cx, cy, x1, y1);
    bCtx.stroke();
    bCtx.strokeStyle = "#E8E8E8";
    bCtx.lineWidth = thickness * 0.56;
    bCtx.beginPath();
    bCtx.moveTo(x0, y0);
    bCtx.quadraticCurveTo(cx, cy, x1, y1);
    bCtx.stroke();
    bCtx.restore();
}
/**
 * Generates an authentic 1024x1024 plump rounded single-crochet cotton pebble texture set
 * (albedo + bump + Sobel normal + high-roughness + smooth vertex displacement + subtle AO map).
 * Every stitch is a puffy, softly rounded horizontal cotton pebble loop with delicate
 * diagonal 2-ply twist shading and handmade organic wobble (zero pointy triangles or waffle grids).
 */
export function createTwistedCrochetBundle(palette, repeatX, repeatY, maxAnisotropy) {
    if (typeof document === "undefined")
        return null;
    let cached = crochetCanvasCache.get(palette.key);
    if (!cached) {
        const size = 1024;
        const dispSize = 256;
        const aoSize = 512;
        const cols = palette.cols ?? 16;
        const rows = palette.rows ?? 16;
        const cellW = size / cols;
        const cellH = size / rows;
        const rand = mulberry32Crochet(palette.seed ?? 42019);
        const albedoCanvas = document.createElement("canvas");
        const bumpCanvas = document.createElement("canvas");
        const roughCanvas = document.createElement("canvas");
        const dispCanvas = document.createElement("canvas");
        const aoCanvas = document.createElement("canvas");
        albedoCanvas.width = bumpCanvas.width = roughCanvas.width = size;
        albedoCanvas.height = bumpCanvas.height = roughCanvas.height = size;
        dispCanvas.width = dispCanvas.height = dispSize;
        aoCanvas.width = aoCanvas.height = aoSize;
        const aCtx = albedoCanvas.getContext("2d");
        const bCtx = bumpCanvas.getContext("2d");
        const rCtx = roughCanvas.getContext("2d");
        const dCtx = dispCanvas.getContext("2d");
        const aoCtx = aoCanvas.getContext("2d");
        if (!aCtx || !bCtx || !rCtx || !dCtx || !aoCtx)
            return null;
        // Warm soft shadow valley base (cozy crochet depth, never harsh black voids)
        aCtx.fillStyle = palette.creviceHex;
        aCtx.fillRect(0, 0, size, size);
        if (palette.lowerHalf) {
            const splitY = Math.round(size * palette.lowerHalf.splitRowFraction);
            aCtx.fillStyle = palette.lowerHalf.creviceHex;
            aCtx.fillRect(0, splitY, size, size - splitY);
        }
        bCtx.fillStyle = "#1E1E1E";
        bCtx.fillRect(0, 0, size, size);
        rCtx.fillStyle = "#F6F6F6"; // ultra-matte crevices
        rCtx.fillRect(0, 0, size, size);
        dCtx.fillStyle = "#282828";
        dCtx.fillRect(0, 0, dispSize, dispSize);
        aoCtx.fillStyle = "#B2B2B2"; // soft warm valley AO (~0.70)
        aoCtx.fillRect(0, 0, aoSize, aoSize);
        const dispScaleX = dispSize / size;
        const dispScaleY = dispSize / size;
        const aoScaleX = aoSize / size;
        const aoScaleY = aoSize / size;
        // Pre-generate seamless-wrapping handmade organic stitch wobble
        const jitterGrid = [];
        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                jitterGrid.push({
                    dx: (rand() - 0.5) * cellW * 0.08,
                    dy: (rand() - 0.5) * cellH * 0.075,
                    wScale: 0.94 + rand() * 0.12,
                    hScale: 0.94 + rand() * 0.12,
                    tilt: (rand() - 0.5) * 0.1,
                    tonePick: rand(),
                });
            }
        }
        for (let row = 0; row < rows; row++) {
            const rowFrac = (row + 0.5) / rows;
            const useLower = palette.lowerHalf && rowFrac >= palette.lowerHalf.splitRowFraction;
            const baseTone = useLower ? palette.lowerHalf.baseHex : palette.baseHex;
            const warmTone = useLower ? palette.lowerHalf.warmHex : palette.warmHex;
            const hiTone = useLower
                ? palette.lowerHalf.highlightHex
                : palette.highlightHex;
            const crevTone = useLower
                ? palette.lowerHalf.creviceHex
                : palette.creviceHex;
            // Subtle half-stitch stagger matching continuous spiral amigurumi rounds
            const stagger = (row % 2) * (cellW * 0.24);
            const baseY = (row + 0.5) * cellH;
            // Gentle horizontal groove between crochet rows
            aCtx.fillStyle = "rgba(0,0,0,0.085)";
            aCtx.fillRect(0, row * cellH - 1.5, size, 3);
            for (let col = -1; col <= cols; col++) {
                const wCol = ((col % cols) + cols) % cols;
                const jit = jitterGrid[row * cols + wCol];
                const cx = (col + 0.5) * cellW + stagger + jit.dx;
                const cy = baseY + jit.dy;
                const sw = cellW * jit.wScale;
                const sh = cellH * jit.hScale;
                const stitchColor = jit.tonePick < 0.34
                    ? warmTone
                    : jit.tonePick > 0.72
                        ? hiTone
                        : baseTone;
                // 1) Plump puffy rounded cotton pebble core (fills the stitch cell softly!)
                aCtx.save();
                aCtx.translate(cx, cy);
                aCtx.rotate(jit.tilt);
                const pebbleRx = sw * 0.48;
                const pebbleRy = sh * 0.44;
                const pGrad = aCtx.createRadialGradient(-pebbleRx * 0.18, -pebbleRy * 0.26, pebbleRx * 0.08, 0, pebbleRy * 0.08, pebbleRx * 1.15);
                pGrad.addColorStop(0, hiTone);
                pGrad.addColorStop(0.45, stitchColor);
                pGrad.addColorStop(0.84, warmTone);
                pGrad.addColorStop(1, crevTone);
                aCtx.fillStyle = pGrad;
                aCtx.beginPath();
                aCtx.ellipse(0, 0, pebbleRx, pebbleRy, 0, 0, Math.PI * 2);
                aCtx.fill();
                // 2) Delicate diagonal 2-ply cotton twist fibers curving across the plump pebble
                aCtx.save();
                aCtx.beginPath();
                aCtx.ellipse(0, 0, pebbleRx * 0.94, pebbleRy * 0.92, 0, 0, Math.PI * 2);
                aCtx.clip();
                // Left-tucked & right-tucked plump crochet loop pillows meeting softly in the middle
                aCtx.strokeStyle = crevTone;
                aCtx.globalAlpha = 0.22;
                aCtx.lineWidth = Math.max(1.5, sw * 0.055);
                aCtx.beginPath();
                aCtx.moveTo(-pebbleRx * 0.04, -pebbleRy * 0.72);
                aCtx.quadraticCurveTo(0, 0, -pebbleRx * 0.02, pebbleRy * 0.78);
                aCtx.stroke();
                // 2-ply twisted cotton grooves wrapped diagonally across the stitch
                const plyOffsets = [-0.56, -0.18, 0.2, 0.56];
                for (const pOff of plyOffsets) {
                    const px = pOff * pebbleRx;
                    aCtx.strokeStyle = crevTone;
                    aCtx.globalAlpha = 0.24;
                    aCtx.lineWidth = Math.max(1.4, sw * 0.05);
                    aCtx.beginPath();
                    aCtx.moveTo(px - pebbleRx * 0.22, -pebbleRy * 0.95);
                    aCtx.quadraticCurveTo(px + pebbleRx * 0.06, 0, px + pebbleRx * 0.26, pebbleRy * 0.95);
                    aCtx.stroke();
                    aCtx.strokeStyle = hiTone;
                    aCtx.globalAlpha = 0.34;
                    aCtx.lineWidth = Math.max(1.2, sw * 0.045);
                    aCtx.beginPath();
                    aCtx.moveTo(px - pebbleRx * 0.14, -pebbleRy * 0.95);
                    aCtx.quadraticCurveTo(px + pebbleRx * 0.14, 0, px + pebbleRx * 0.34, pebbleRy * 0.95);
                    aCtx.stroke();
                }
                aCtx.restore();
                aCtx.restore();
                // 3) Soft plump horizontal top chain loop tucked neatly along top of pebble (~)
                const ridgeY = cy - sh * 0.3;
                drawTwistedYarnStrand(aCtx, bCtx, cx - sw * 0.42, ridgeY + sh * 0.06, cx, ridgeY - sh * 0.12, cx + sw * 0.42, ridgeY + sh * 0.06, sh * 0.27, stitchColor, hiTone, crevTone, 3);
                // 4) Smooth pillowy dome heightfield for normalMap (no harsh waffle edges!)
                bCtx.save();
                bCtx.translate(cx, cy);
                bCtx.rotate(jit.tilt);
                const bRad = Math.max(pebbleRx, pebbleRy);
                const bGrad = bCtx.createRadialGradient(0, -pebbleRy * 0.08, bRad * 0.05, 0, 0, bRad * 1.05);
                bGrad.addColorStop(0, "#F5F5F5");
                bGrad.addColorStop(0.55, "#CCCCCC");
                bGrad.addColorStop(0.84, "#747474");
                bGrad.addColorStop(1, "rgba(30,30,30,0)");
                bCtx.fillStyle = bGrad;
                bCtx.beginPath();
                bCtx.ellipse(0, 0, pebbleRx * 0.96, pebbleRy * 0.92, 0, 0, Math.PI * 2);
                bCtx.fill();
                // Subtle diagonal 2-ply micro-groove in heightfield
                bCtx.strokeStyle = "rgba(52,52,52,0.32)";
                bCtx.lineWidth = Math.max(1.2, sw * 0.045);
                for (const pOff of [-0.36, 0.02, 0.4]) {
                    const px = pOff * pebbleRx;
                    bCtx.beginPath();
                    bCtx.moveTo(px - pebbleRx * 0.16, -pebbleRy * 0.7);
                    bCtx.lineTo(px + pebbleRx * 0.2, pebbleRy * 0.7);
                    bCtx.stroke();
                }
                bCtx.restore();
                // 5) Soft stitch-crest roughness relief (yarn tops ~0.92, valleys ~0.98)
                rCtx.fillStyle = "#ECECEC";
                rCtx.beginPath();
                rCtx.ellipse(cx, cy, pebbleRx * 0.85, pebbleRy * 0.82, jit.tilt, 0, Math.PI * 2);
                rCtx.fill();
                // 6) Smooth rounded dome in vertex displacement map (real puffy silhouette!)
                const dCx = cx * dispScaleX;
                const dCy = cy * dispScaleY;
                const dRad = Math.max(sw * dispScaleX, sh * dispScaleY) * 0.54;
                const dGrad = dCtx.createRadialGradient(dCx, dCy, 0.5, dCx, dCy, dRad);
                dGrad.addColorStop(0, "#FFFFFF");
                dGrad.addColorStop(0.62, "#BEBEBE");
                dGrad.addColorStop(1, "rgba(40,40,40,0)");
                dCtx.fillStyle = dGrad;
                dCtx.beginPath();
                dCtx.arc(dCx, dCy, dRad, 0, Math.PI * 2);
                dCtx.fill();
                // 7) Soft Ambient Occlusion map (bright puffy pebble centers, warm shaded valleys)
                const aoCx = cx * aoScaleX;
                const aoCy = cy * aoScaleY;
                const aoRad = Math.max(sw * aoScaleX, sh * aoScaleY) * 0.52;
                const aoGrad = aoCtx.createRadialGradient(aoCx, aoCy, 1, aoCx, aoCy, aoRad);
                aoGrad.addColorStop(0, "#FFFFFF");
                aoGrad.addColorStop(0.66, "#EAEAEA");
                aoGrad.addColorStop(1, "rgba(156,156,156,0)");
                aoCtx.fillStyle = aoGrad;
                aoCtx.beginPath();
                aoCtx.arc(aoCx, aoCy, aoRad, 0, Math.PI * 2);
                aoCtx.fill();
            }
        }
        // Scatter fine wispy cotton stray fibers across yarn surface for tactile close-up realism
        aCtx.save();
        aCtx.lineCap = "round";
        for (let i = 0; i < 1800; i++) {
            const fx = rand() * size;
            const fy = rand() * size;
            const ang = rand() * Math.PI * 2;
            const len = 5 + rand() * 12;
            const useLower = palette.lowerHalf && fy / size >= palette.lowerHalf.splitRowFraction;
            aCtx.strokeStyle =
                i % 3 === 0
                    ? useLower
                        ? palette.lowerHalf.creviceHex
                        : palette.creviceHex
                    : useLower
                        ? palette.lowerHalf.highlightHex
                        : palette.highlightHex;
            aCtx.globalAlpha = i % 3 === 0 ? 0.09 : 0.17;
            aCtx.lineWidth = 0.75 + rand() * 0.7;
            aCtx.beginPath();
            aCtx.moveTo(fx, fy);
            aCtx.quadraticCurveTo(fx + Math.cos(ang + 0.35) * (len * 0.5), fy + Math.sin(ang + 0.35) * (len * 0.5), fx + Math.cos(ang) * len, fy + Math.sin(ang) * len);
            aCtx.stroke();
        }
        aCtx.restore();
        const normalCanvas = buildNormalCanvasFromHeight(bumpCanvas, palette.normalStrength ?? 3.6, 512);
        cached = {
            albedo: albedoCanvas,
            bump: bumpCanvas,
            normal: normalCanvas,
            roughness: roughCanvas,
            displacement: dispCanvas,
            ao: aoCanvas,
        };
        crochetCanvasCache.set(palette.key, cached);
    }
    return {
        albedo: configureTexture(cached.albedo, repeatX, repeatY, maxAnisotropy, true),
        bump: configureTexture(cached.bump, repeatX, repeatY, maxAnisotropy, false),
        normal: configureTexture(cached.normal, repeatX, repeatY, maxAnisotropy, false),
        roughness: configureTexture(cached.roughness, repeatX, repeatY, maxAnisotropy, false),
        displacement: configureTexture(cached.displacement, repeatX, repeatY, maxAnisotropy, false),
        ao: cached.ao
            ? configureTexture(cached.ao, repeatX, repeatY, maxAnisotropy, false)
            : undefined,
    };
}
/**
 * Generates a high-resolution 1024x1024 flush concentric coiled-spiral crochet earcup disc
 * (turquoise outer rope -> cobalt mid coil -> sky-cyan inner spiral rounds with individual
 * twisted yarn stitch wraps & deep stitch grooves). Replaces the old detached cyan ring!
 */
export function createCoiledSpiralEarcupBundle(maxAnisotropy) {
    if (typeof document === "undefined")
        return null;
    const cacheKey = "coiled-spiral-earcup-1024";
    let cached = crochetCanvasCache.get(cacheKey);
    if (!cached) {
        const size = 1024;
        const dispSize = 256;
        const albedoCanvas = document.createElement("canvas");
        const bumpCanvas = document.createElement("canvas");
        const roughCanvas = document.createElement("canvas");
        const dispCanvas = document.createElement("canvas");
        albedoCanvas.width = bumpCanvas.width = roughCanvas.width = size;
        albedoCanvas.height = bumpCanvas.height = roughCanvas.height = size;
        dispCanvas.width = dispCanvas.height = dispSize;
        const aCtx = albedoCanvas.getContext("2d");
        const bCtx = bumpCanvas.getContext("2d");
        const rCtx = roughCanvas.getContext("2d");
        const dCtx = dispCanvas.getContext("2d");
        if (!aCtx || !bCtx || !rCtx || !dCtx)
            return null;
        const cx = size / 2;
        const cy = size / 2;
        const rand = mulberry32Crochet(99173);
        aCtx.fillStyle = "#12294D";
        aCtx.fillRect(0, 0, size, size);
        bCtx.fillStyle = "#181818";
        bCtx.fillRect(0, 0, size, size);
        rCtx.fillStyle = "#F6F6F6";
        rCtx.fillRect(0, 0, size, size);
        dCtx.fillStyle = "#262626";
        dCtx.fillRect(0, 0, dispSize, dispSize);
        // Finer concentric coiled-spiral crochet rounds from outside -> center matching fine-gauge body
        const rounds = [
            { r: 482, color: "#1E4282", hi: "#3A64AB", dark: "#122952", w: 42, stitches: 62 },
            { r: 440, color: "#25B5D6", hi: "#5EE0F8", dark: "#146B84", w: 41, stitches: 56 },
            { r: 398, color: "#36CBE8", hi: "#78E8FA", dark: "#1B7E99", w: 40, stitches: 50 },
            { r: 356, color: "#2A72B2", hi: "#529CE0", dark: "#184673", w: 40, stitches: 45 },
            { r: 314, color: "#3EA2D4", hi: "#74CAF0", dark: "#1E5B80", w: 39, stitches: 40 },
            { r: 272, color: "#58C4DE", hi: "#90E6F6", dark: "#24728A", w: 38, stitches: 34 },
            { r: 230, color: "#2F80BA", hi: "#5EAAE0", dark: "#194C74", w: 38, stitches: 29 },
            { r: 188, color: "#4EB4DA", hi: "#84D8F4", dark: "#226885", w: 37, stitches: 24 },
            { r: 146, color: "#62CEE4", hi: "#9CEBF9", dark: "#277A90", w: 36, stitches: 19 },
            { r: 105, color: "#3C90C0", hi: "#70BAE4", dark: "#1C567A", w: 34, stitches: 14 },
            { r: 65, color: "#58BED8", hi: "#90E0F2", dark: "#236D85", w: 32, stitches: 10 },
            { r: 28, color: "#3286B5", hi: "#68B4DC", dark: "#1A4F72", w: 28, stitches: 6 },
        ];
        for (const round of rounds) {
            // Spiral crevice bed
            aCtx.strokeStyle = round.dark;
            aCtx.lineWidth = round.w + 10;
            aCtx.beginPath();
            aCtx.arc(cx, cy, round.r, 0, Math.PI * 2);
            aCtx.stroke();
            // Draw plump crocheted stitches all the way around this spiral round
            for (let s = 0; s < round.stitches; s++) {
                const a0 = (s / round.stitches) * Math.PI * 2;
                const a1 = ((s + 0.92) / round.stitches) * Math.PI * 2;
                const aMid = (a0 + a1) * 0.5;
                const jitterR = (rand() - 0.5) * 4.5;
                const rr = round.r + jitterR;
                const x0 = cx + Math.cos(a0) * rr;
                const y0 = cy + Math.sin(a0) * rr;
                const xm = cx + Math.cos(aMid) * (rr + 3.5);
                const ym = cy + Math.sin(aMid) * (rr + 3.5);
                const x1 = cx + Math.cos(a1) * rr;
                const y1 = cy + Math.sin(a1) * rr;
                drawTwistedYarnStrand(aCtx, bCtx, x0, y0, xm, ym, x1, y1, round.w * 0.72, round.color, round.hi, round.dark, 3);
                // Radial stitch notch between adjacent loops
                const nx0 = cx + Math.cos(a0) * (rr - round.w * 0.48);
                const ny0 = cy + Math.sin(a0) * (rr - round.w * 0.48);
                const nx1 = cx + Math.cos(a0) * (rr + round.w * 0.48);
                const ny1 = cy + Math.sin(a0) * (rr + round.w * 0.48);
                aCtx.strokeStyle = round.dark;
                aCtx.lineWidth = 6;
                aCtx.beginPath();
                aCtx.moveTo(nx0, ny0);
                aCtx.lineTo(nx1, ny1);
                aCtx.stroke();
                bCtx.strokeStyle = "#222222";
                bCtx.lineWidth = 7;
                bCtx.beginPath();
                bCtx.moveTo(nx0, ny0);
                bCtx.lineTo(nx1, ny1);
                bCtx.stroke();
            }
            // Smooth concentric ridge in displacement canvas
            dCtx.strokeStyle = "#E6E6E6";
            dCtx.lineWidth = (round.w * 0.65) * (dispSize / size);
            dCtx.beginPath();
            dCtx.arc(dispSize / 2, dispSize / 2, round.r * (dispSize / size), 0, Math.PI * 2);
            dCtx.stroke();
        }
        // Center yarn knot button
        aCtx.fillStyle = "#5BC4DC";
        aCtx.beginPath();
        aCtx.arc(cx, cy, 18, 0, Math.PI * 2);
        aCtx.fill();
        // Fine stray cotton fibers around the coiled spiral
        aCtx.save();
        for (let i = 0; i < 700; i++) {
            const fx = rand() * size;
            const fy = rand() * size;
            const ang = rand() * Math.PI * 2;
            const len = 5 + rand() * 10;
            aCtx.strokeStyle = i % 2 === 0 ? "#AEEFF9" : "#6AA5DB";
            aCtx.globalAlpha = 0.14;
            aCtx.lineWidth = 0.9;
            aCtx.beginPath();
            aCtx.moveTo(fx, fy);
            aCtx.lineTo(fx + Math.cos(ang) * len, fy + Math.sin(ang) * len);
            aCtx.stroke();
        }
        aCtx.restore();
        const normalCanvas = buildNormalCanvasFromHeight(bumpCanvas, 3.4, 512);
        cached = {
            albedo: albedoCanvas,
            bump: bumpCanvas,
            normal: normalCanvas,
            roughness: roughCanvas,
            displacement: dispCanvas,
        };
        crochetCanvasCache.set(cacheKey, cached);
    }
    return {
        albedo: configureTexture(cached.albedo, 1, 1, maxAnisotropy, true),
        bump: configureTexture(cached.bump, 1, 1, maxAnisotropy, false),
        normal: configureTexture(cached.normal, 1, 1, maxAnisotropy, false),
        roughness: configureTexture(cached.roughness, 1, 1, maxAnisotropy, false),
        displacement: configureTexture(cached.displacement, 1, 1, maxAnisotropy, false),
    };
}
/**
 * Generates high-detail 512x512 fuzzy speckled charcoal or dark-navy wool felt
 * (roughness 1.0, dense crisscrossing fibers + fine lint flecks, zero glossy specular).
 */
export function createSpeckledWoolFeltBundle(key, baseHex, fiberLightHex, fiberDarkHex, speckleHex, maxAnisotropy) {
    if (typeof document === "undefined")
        return null;
    let cached = simpleCanvasCache.get(key);
    if (!cached) {
        const size = 512;
        const albedoCanvas = document.createElement("canvas");
        const bumpCanvas = document.createElement("canvas");
        albedoCanvas.width = bumpCanvas.width = size;
        albedoCanvas.height = bumpCanvas.height = size;
        const aCtx = albedoCanvas.getContext("2d");
        const bCtx = bumpCanvas.getContext("2d");
        if (!aCtx || !bCtx)
            return null;
        const rand = mulberry32Crochet(key.length * 7331 + 19);
        aCtx.fillStyle = baseHex;
        aCtx.fillRect(0, 0, size, size);
        bCtx.fillStyle = "#7D7D7D";
        bCtx.fillRect(0, 0, size, size);
        // Subtle matte felt tonal clouds
        for (let i = 0; i < 160; i++) {
            const x = rand() * size;
            const y = rand() * size;
            const r = 16 + rand() * 34;
            aCtx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.025)" : "rgba(0,0,0,0.05)";
            aCtx.beginPath();
            aCtx.arc(x, y, r, 0, Math.PI * 2);
            aCtx.fill();
        }
        // Dense crisscrossing wool felt hairs + matte heightfield
        for (let i = 0; i < 4200; i++) {
            const x = rand() * size;
            const y = rand() * size;
            const ang = rand() * Math.PI * 2;
            const len = 4 + rand() * 10;
            aCtx.strokeStyle =
                i % 9 === 0 ? speckleHex : i % 3 === 0 ? fiberLightHex : fiberDarkHex;
            aCtx.globalAlpha = i % 9 === 0 ? 0.22 : i % 3 === 0 ? 0.16 : 0.28;
            aCtx.lineWidth = i % 9 === 0 ? 0.85 : 1.05;
            aCtx.beginPath();
            aCtx.moveTo(x, y);
            aCtx.quadraticCurveTo(x + Math.cos(ang + 0.4) * (len * 0.5), y + Math.sin(ang + 0.4) * (len * 0.5), x + Math.cos(ang) * len, y + Math.sin(ang) * len);
            aCtx.stroke();
            const shade = 70 + Math.floor(rand() * 115);
            bCtx.strokeStyle = `rgb(${shade},${shade},${shade})`;
            bCtx.lineWidth = 1.25;
            bCtx.beginPath();
            bCtx.moveTo(x, y);
            bCtx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
            bCtx.stroke();
        }
        aCtx.globalAlpha = 1;
        // Fine wool felt micro-specks
        for (let i = 0; i < 240; i++) {
            const x = rand() * size;
            const y = rand() * size;
            aCtx.fillStyle = speckleHex;
            aCtx.globalAlpha = 0.18 + rand() * 0.16;
            aCtx.beginPath();
            aCtx.arc(x, y, 0.7 + rand() * 1.1, 0, Math.PI * 2);
            aCtx.fill();
        }
        aCtx.globalAlpha = 1;
        const normalCanvas = buildNormalCanvasFromHeight(bumpCanvas, 2.2, 256);
        cached = { albedo: albedoCanvas, bump: bumpCanvas, normal: normalCanvas };
        simpleCanvasCache.set(key, cached);
    }
    return {
        albedo: configureTexture(cached.albedo, 2, 2, maxAnisotropy, true),
        bump: configureTexture(cached.bump, 2, 2, maxAnisotropy, false),
        normal: cached.normal
            ? configureTexture(cached.normal, 2, 2, maxAnisotropy, false)
            : undefined,
    };
}
/**
 * Generates crisp 512x512 horizontal satin-stitch embroidery floss texture
 * (fine parallel matte embroidery threads & stitch valleys, zero glossy plastic).
 */
export function createSatinStitchEmbroideryBundle(key, baseHex, brightHex, shadeHex, repeatX, repeatY, maxAnisotropy) {
    if (typeof document === "undefined")
        return null;
    let cached = simpleCanvasCache.get(key);
    if (!cached) {
        const size = 512;
        const albedoCanvas = document.createElement("canvas");
        const bumpCanvas = document.createElement("canvas");
        albedoCanvas.width = bumpCanvas.width = size;
        albedoCanvas.height = bumpCanvas.height = size;
        const aCtx = albedoCanvas.getContext("2d");
        const bCtx = bumpCanvas.getContext("2d");
        if (!aCtx || !bCtx)
            return null;
        const rand = mulberry32Crochet(key.length * 1013 + 7);
        aCtx.fillStyle = shadeHex;
        aCtx.fillRect(0, 0, size, size);
        bCtx.fillStyle = "#222222";
        bCtx.fillRect(0, 0, size, size);
        // Tightly packed horizontal satin-stitch embroidery floss threads with delicate hand-sewn wobble
        const threadPitch = 10;
        for (let y = -12; y < size + 12; y += threadPitch) {
            const jitter = (rand() - 0.5) * 1.4;
            const bow = (rand() - 0.5) * 4.5;
            // Soft valley shadow between horizontal satin floss rows
            aCtx.strokeStyle = shadeHex;
            aCtx.lineWidth = 2.6;
            aCtx.beginPath();
            aCtx.moveTo(0, y + jitter);
            aCtx.quadraticCurveTo(size * 0.5, y + jitter + bow, size, y + jitter);
            aCtx.stroke();
            // Main matte satin embroidery thread
            aCtx.strokeStyle = baseHex;
            aCtx.lineWidth = 6.2;
            aCtx.beginPath();
            aCtx.moveTo(0, y + 4.2 + jitter);
            aCtx.quadraticCurveTo(size * 0.5, y + 4.2 + jitter + bow, size, y + 4.2 + jitter);
            aCtx.stroke();
            // Soft spun-thread crest highlight filament
            aCtx.strokeStyle = brightHex;
            aCtx.globalAlpha = 0.48;
            aCtx.lineWidth = 2.0;
            aCtx.beginPath();
            aCtx.moveTo(0, y + 3.0 + jitter);
            aCtx.quadraticCurveTo(size * 0.5, y + 3.0 + jitter + bow, size, y + 3.0 + jitter);
            aCtx.stroke();
            aCtx.globalAlpha = 1;
            // Matching bump ridge
            bCtx.strokeStyle = "#F0F0F0";
            bCtx.lineWidth = 5.8;
            bCtx.beginPath();
            bCtx.moveTo(0, y + 4.2 + jitter);
            bCtx.quadraticCurveTo(size * 0.5, y + 4.2 + jitter + bow, size, y + 4.2 + jitter);
            bCtx.stroke();
        }
        // Subtle spun floss micro-grain across threads so it reads as soft cotton embroidery, not plastic
        for (let i = 0; i < 420; i++) {
            const x = rand() * size;
            const y = rand() * size;
            aCtx.fillStyle = i % 2 === 0 ? brightHex : shadeHex;
            aCtx.globalAlpha = 0.16;
            aCtx.fillRect(x, y, 4 + rand() * 8, 1.3);
        }
        aCtx.globalAlpha = 1;
        const normalCanvas = buildNormalCanvasFromHeight(bumpCanvas, 3.6, 256);
        cached = { albedo: albedoCanvas, bump: bumpCanvas, normal: normalCanvas };
        simpleCanvasCache.set(key, cached);
    }
    return {
        albedo: configureTexture(cached.albedo, repeatX, repeatY, maxAnisotropy, true),
        bump: configureTexture(cached.bump, repeatX, repeatY, maxAnisotropy, false),
        normal: cached.normal
            ? configureTexture(cached.normal, repeatX, repeatY, maxAnisotropy, false)
            : undefined,
    };
}
/**
 * Generates tightly wound diagonal light-grey cotton cord texture for the U-yoke & stem
 * (completely matte, zero chrome metal).
 */
export function createWrappedCottonCordBundle(maxAnisotropy) {
    if (typeof document === "undefined")
        return null;
    const cacheKey = "wrapped-cotton-cord-512";
    let cached = crochetCanvasCache.get(cacheKey);
    if (!cached) {
        const size = 512;
        const dispSize = 128;
        const albedoCanvas = document.createElement("canvas");
        const bumpCanvas = document.createElement("canvas");
        const roughCanvas = document.createElement("canvas");
        const dispCanvas = document.createElement("canvas");
        albedoCanvas.width = bumpCanvas.width = roughCanvas.width = size;
        albedoCanvas.height = bumpCanvas.height = roughCanvas.height = size;
        dispCanvas.width = dispCanvas.height = dispSize;
        const aCtx = albedoCanvas.getContext("2d");
        const bCtx = bumpCanvas.getContext("2d");
        const rCtx = roughCanvas.getContext("2d");
        const dCtx = dispCanvas.getContext("2d");
        if (!aCtx || !bCtx || !rCtx || !dCtx)
            return null;
        aCtx.fillStyle = "#7D8B99";
        aCtx.fillRect(0, 0, size, size);
        bCtx.fillStyle = "#3E3E3E";
        bCtx.fillRect(0, 0, size, size);
        rCtx.fillStyle = "#F5F5F5";
        rCtx.fillRect(0, 0, size, size);
        dCtx.fillStyle = "#686868";
        dCtx.fillRect(0, 0, dispSize, dispSize);
        const strandStep = 14;
        for (let x = -size; x < size * 2; x += strandStep) {
            aCtx.strokeStyle = "#485460";
            aCtx.lineWidth = 3.5;
            aCtx.beginPath();
            aCtx.moveTo(x, 0);
            aCtx.lineTo(x + 92, size);
            aCtx.stroke();
            aCtx.strokeStyle = "#A2AEB9";
            aCtx.lineWidth = 6.2;
            aCtx.beginPath();
            aCtx.moveTo(x + 5.5, 0);
            aCtx.lineTo(x + 97.5, size);
            aCtx.stroke();
            aCtx.strokeStyle = "#C0CBD6";
            aCtx.lineWidth = 1.6;
            aCtx.beginPath();
            aCtx.moveTo(x + 4.8, 0);
            aCtx.lineTo(x + 96.8, size);
            aCtx.stroke();
            bCtx.strokeStyle = "#1E1E1E";
            bCtx.lineWidth = 3.8;
            bCtx.beginPath();
            bCtx.moveTo(x, 0);
            bCtx.lineTo(x + 92, size);
            bCtx.stroke();
            bCtx.strokeStyle = "#EEEEEE";
            bCtx.lineWidth = 6.5;
            bCtx.beginPath();
            bCtx.moveTo(x + 5.5, 0);
            bCtx.lineTo(x + 97.5, size);
            bCtx.stroke();
        }
        const normalCanvas = buildNormalCanvasFromHeight(bumpCanvas, 3.8, 256);
        cached = {
            albedo: albedoCanvas,
            bump: bumpCanvas,
            normal: normalCanvas,
            roughness: roughCanvas,
            displacement: dispCanvas,
        };
        crochetCanvasCache.set(cacheKey, cached);
    }
    return {
        albedo: configureTexture(cached.albedo, 10, 2, maxAnisotropy, true),
        bump: configureTexture(cached.bump, 10, 2, maxAnisotropy, false),
        normal: configureTexture(cached.normal, 10, 2, maxAnisotropy, false),
        roughness: configureTexture(cached.roughness, 10, 2, maxAnisotropy, false),
        displacement: configureTexture(cached.displacement, 10, 2, maxAnisotropy, false),
    };
}
/**
 * Generates soft matte plush golden-mustard velour/fleece texture for the base ring.
 */
export function createVelourFleeceBundle(maxAnisotropy) {
    if (typeof document === "undefined")
        return null;
    const cacheKey = "mustard-velour-512";
    let cached = simpleCanvasCache.get(cacheKey);
    if (!cached) {
        const size = 512;
        const albedoCanvas = document.createElement("canvas");
        const bumpCanvas = document.createElement("canvas");
        albedoCanvas.width = bumpCanvas.width = size;
        albedoCanvas.height = bumpCanvas.height = size;
        const aCtx = albedoCanvas.getContext("2d");
        const bCtx = bumpCanvas.getContext("2d");
        if (!aCtx || !bCtx)
            return null;
        const rand = mulberry32Crochet(55213);
        aCtx.fillStyle = "#D4A349";
        aCtx.fillRect(0, 0, size, size);
        bCtx.fillStyle = "#808080";
        bCtx.fillRect(0, 0, size, size);
        for (let i = 0; i < 900; i++) {
            const x = rand() * size;
            const y = rand() * size;
            const r = 5 + rand() * 14;
            aCtx.fillStyle =
                i % 2 === 0 ? "rgba(238, 202, 122, 0.18)" : "rgba(154, 106, 30, 0.2)";
            aCtx.beginPath();
            aCtx.arc(x, y, r, 0, Math.PI * 2);
            aCtx.fill();
            const s = i % 2 === 0 ? 158 : 96;
            bCtx.fillStyle = `rgba(${s},${s},${s},0.34)`;
            bCtx.beginPath();
            bCtx.arc(x, y, r * 0.72, 0, Math.PI * 2);
            bCtx.fill();
        }
        // Subtle fleece seam line
        aCtx.strokeStyle = "rgba(128, 86, 22, 0.35)";
        aCtx.lineWidth = 3;
        aCtx.beginPath();
        aCtx.moveTo(size * 0.5, 0);
        aCtx.lineTo(size * 0.5, size);
        aCtx.stroke();
        cached = { albedo: albedoCanvas, bump: bumpCanvas };
        simpleCanvasCache.set(cacheKey, cached);
    }
    return {
        albedo: configureTexture(cached.albedo, 5, 2, maxAnisotropy, true),
        bump: configureTexture(cached.bump, 5, 2, maxAnisotropy, false),
    };
}
/**
 * Generates radial coiled orange-coral yarn knot texture for the two lower buttons.
 */
export function createCoralYarnKnotBundle(maxAnisotropy) {
    if (typeof document === "undefined")
        return null;
    const cacheKey = "coral-yarn-knot-256";
    let cached = simpleCanvasCache.get(cacheKey);
    if (!cached) {
        const size = 256;
        const albedoCanvas = document.createElement("canvas");
        const bumpCanvas = document.createElement("canvas");
        albedoCanvas.width = bumpCanvas.width = size;
        albedoCanvas.height = bumpCanvas.height = size;
        const aCtx = albedoCanvas.getContext("2d");
        const bCtx = bumpCanvas.getContext("2d");
        if (!aCtx || !bCtx)
            return null;
        const cx = size / 2;
        const cy = size / 2;
        aCtx.fillStyle = "#B8491B";
        aCtx.fillRect(0, 0, size, size);
        bCtx.fillStyle = "#2E2E2E";
        bCtx.fillRect(0, 0, size, size);
        const knotRings = [108, 76, 44, 18];
        for (const r of knotRings) {
            aCtx.strokeStyle = "#8C330F";
            aCtx.lineWidth = 28;
            aCtx.beginPath();
            aCtx.arc(cx, cy, r, 0, Math.PI * 2);
            aCtx.stroke();
            aCtx.strokeStyle = "#E0682F";
            aCtx.lineWidth = 20;
            aCtx.beginPath();
            aCtx.arc(cx, cy, r, 0, Math.PI * 2);
            aCtx.stroke();
            aCtx.strokeStyle = "#F4945F";
            aCtx.lineWidth = 6;
            aCtx.beginPath();
            aCtx.arc(cx - 2, cy - 2, r, 0, Math.PI * 2);
            aCtx.stroke();
            bCtx.strokeStyle = "#EAEAEA";
            bCtx.lineWidth = 20;
            bCtx.beginPath();
            bCtx.arc(cx, cy, r, 0, Math.PI * 2);
            bCtx.stroke();
        }
        // Radial satin stitch grooves
        for (let i = 0; i < 16; i++) {
            const ang = (i / 16) * Math.PI * 2;
            aCtx.strokeStyle = "rgba(116, 38, 10, 0.5)";
            aCtx.lineWidth = 3.2;
            aCtx.beginPath();
            aCtx.moveTo(cx + Math.cos(ang) * 14, cy + Math.sin(ang) * 14);
            aCtx.lineTo(cx + Math.cos(ang) * 124, cy + Math.sin(ang) * 124);
            aCtx.stroke();
        }
        const normalCanvas = buildNormalCanvasFromHeight(bumpCanvas, 3.4, 128);
        cached = { albedo: albedoCanvas, bump: bumpCanvas, normal: normalCanvas };
        simpleCanvasCache.set(cacheKey, cached);
    }
    return {
        albedo: configureTexture(cached.albedo, 1, 1, maxAnisotropy, true),
        bump: configureTexture(cached.bump, 1, 1, maxAnisotropy, false),
        normal: cached.normal
            ? configureTexture(cached.normal, 1, 1, maxAnisotropy, false)
            : undefined,
    };
}
/**
 * Builds a seamless 256x256 cotton-fiber alpha noise canvas for our Wool Fuzz Shell Shader.
 */
function getWoolFuzzAlphaCanvas() {
    if (fuzzNoiseCanvasCache)
        return fuzzNoiseCanvasCache;
    const size = 256;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx)
        return canvas;
    const rand = mulberry32Crochet(88421);
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, size, size);
    // Sparse crisp micro-tufts & curved wool strands so shells read as real fuzzy cotton hairs!
    ctx.lineCap = "round";
    for (let i = 0; i < 1400; i++) {
        const x = rand() * size;
        const y = rand() * size;
        const ang = rand() * Math.PI * 2;
        const len = 3 + rand() * 8;
        const bright = 140 + Math.floor(rand() * 115);
        ctx.strokeStyle = `rgb(${bright},${bright},${bright})`;
        ctx.lineWidth = 0.9 + rand() * 1.1;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + Math.cos(ang + 0.5) * (len * 0.5), y + Math.sin(ang + 0.5) * (len * 0.5), x + Math.cos(ang) * len, y + Math.sin(ang) * len);
        ctx.stroke();
        // Fine tuft tip dot
        ctx.fillStyle = `rgb(${bright},${bright},${bright})`;
        ctx.beginPath();
        ctx.arc(x, y, 0.9 + rand() * 0.8, 0, Math.PI * 2);
        ctx.fill();
    }
    fuzzNoiseCanvasCache = canvas;
    return canvas;
}
/**
 * Lightweight custom GLSL Wool-Fuzz Shell ShaderMaterial (60fps friendly).
 * Inflates a mesh gently outward along vertex normals and renders delicate rim-lit
 * fuzzy cotton fibers fading smoothly via Fresnel edge falloff — zero muddy haze on front!
 */
export function createWoolFuzzShellMaterial(tintHex, shellIndex, totalShells, uvTile, maxAnisotropy) {
    const fuzzCanvas = getWoolFuzzAlphaCanvas();
    const fuzzTexture = configureTexture(fuzzCanvas, uvTile, uvTile, maxAnisotropy, false);
    // Layer fraction 0..1 from inner shell -> outer airy tip shell (subtle backing behind real 3D LineSegments!)
    const layerT = (shellIndex + 1) / Math.max(1, totalShells);
    const shellOffset = 0.009 + shellIndex * 0.0095;
    const maxOpacity = Math.max(0.14, 0.3 - shellIndex * 0.09);
    const material = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.FrontSide,
        uniforms: {
            uFuzzMap: { value: fuzzTexture },
            uColor: { value: new THREE.Color(tintHex) },
            uRimWarm: { value: new THREE.Color("#FFE9C8") },
            uShellOffset: { value: shellOffset },
            uUvScale: { value: uvTile },
            uLayerT: { value: layerT },
            uOpacity: { value: maxOpacity },
        },
        vertexShader: /* glsl */ `
      uniform float uShellOffset;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;

      void main() {
        vUv = uv;
        vec3 displaced = position + normal * uShellOffset;
        vec4 mvPosition = modelViewMatrix * vec4(displaced, 1.0);
        vViewPos = -mvPosition.xyz;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
        fragmentShader: /* glsl */ `
      uniform sampler2D uFuzzMap;
      uniform vec3 uColor;
      uniform vec3 uRimWarm;
      uniform float uUvScale;
      uniform float uLayerT;
      uniform float uOpacity;

      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;

      void main() {
        vec3 N = normalize(vNormalView);
        vec3 V = normalize(vViewPos);
        float ndotv = clamp(abs(dot(N, V)), 0.0, 1.0);

        // Concentrate delicate fuzzy cotton hairs around grazing rim silhouette!
        float fresnel = pow(1.0 - ndotv, 1.6);
        float rimMask = smoothstep(0.18, 0.88, fresnel);

        // Sample crisp procedural cotton strand alpha
        vec2 tiledUv = vUv * uUvScale + vec2(uLayerT * 0.37, uLayerT * 0.23);
        float fiber = texture2D(uFuzzMap, tiledUv).r;
        float strandAlpha = smoothstep(0.28 + uLayerT * 0.24, 0.9, fiber);

        float alpha = strandAlpha * rimMask * uOpacity;
        if (alpha < 0.025) discard;

        // Catch warm keylight & soft backlight on grazing fuzz fibers
        vec3 keyDir = normalize(vec3(0.45, 0.65, 0.6));
        float keyCatch = clamp(dot(N, keyDir) * 0.5 + 0.5, 0.0, 1.0);
        vec3 finalCol = mix(uColor * 0.85, mix(uColor, uRimWarm, 0.42), keyCatch * 0.75 + fresnel * 0.25);
        gl_FragColor = vec4(finalCol, alpha);
      }
    `,
    });
    return { material, fuzzTexture };
}
/**
 * Generates real 3D curved stray wool micro-fibers (`THREE.LineSegments`) sprouting
 * 2-5mm outward along the surface normals of a crocheted mesh.
 * Each hair is a 2-segment curved fiber with soft vertex-color root->tip rim lighting,
 * delivering authentic hand-crocheted fuzzy silhouette hairs at 60fps in a single draw call!
 */
export function createStrayWoolFuzzLines(sourceGeo, rootHex, tipHex, fiberCount, minLen, maxLen, seed, opacity = 0.42) {
    const posAttr = sourceGeo.attributes.position;
    const normAttr = sourceGeo.attributes.normal;
    const rand = mulberry32Crochet(seed);
    const vertCount = posAttr ? posAttr.count : 0;
    const safeCount = vertCount > 0 ? fiberCount : 0;
    // 2 segments per curved micro-fiber -> 4 vertices (12 floats) per fiber
    const positions = new Float32Array(safeCount * 4 * 3);
    const colors = new Float32Array(safeCount * 4 * 3);
    const rootCol = new THREE.Color(rootHex);
    const midCol = rootCol.clone().lerp(new THREE.Color(tipHex), 0.58);
    const tipCol = new THREE.Color(tipHex);
    const p = new THREE.Vector3();
    const n = new THREE.Vector3();
    const t1 = new THREE.Vector3();
    const t2 = new THREE.Vector3();
    const upRef = new THREE.Vector3(0, 1, 0);
    const altRef = new THREE.Vector3(1, 0, 0);
    let writeIdx = 0;
    for (let i = 0; i < safeCount; i++) {
        const vIdx = Math.floor(rand() * vertCount);
        p.fromBufferAttribute(posAttr, vIdx);
        if (normAttr) {
            n.fromBufferAttribute(normAttr, vIdx).normalize();
        }
        else {
            n.copy(p).normalize();
        }
        if (n.lengthSq() < 0.0001)
            n.set(0, 1, 0);
        // Build orthonormal tangent basis around vertex normal for organic micro-curl
        const ref = Math.abs(n.y) > 0.9 ? altRef : upRef;
        t1.crossVectors(n, ref).normalize();
        t2.crossVectors(n, t1).normalize();
        const len = minLen + rand() * (maxLen - minLen);
        const curlAngle = rand() * Math.PI * 2;
        const curlAmt = len * (0.35 + rand() * 0.55);
        const cx = Math.cos(curlAngle);
        const cy = Math.sin(curlAngle);
        // Base slightly tucked inside yarn surface so hairs never look detached
        const bx = p.x - n.x * 0.003;
        const by = p.y - n.y * 0.003;
        const bz = p.z - n.z * 0.003;
        // Midpoint curving gently outward
        const mx = p.x + n.x * (len * 0.58) + (t1.x * cx + t2.x * cy) * (curlAmt * 0.35);
        const my = p.y + n.y * (len * 0.58) + (t1.y * cx + t2.y * cy) * (curlAmt * 0.35);
        const mz = p.z + n.z * (len * 0.58) + (t1.z * cx + t2.z * cy) * (curlAmt * 0.35);
        // Wispy curled tip catching studio rim light
        const tx = p.x + n.x * len + (t1.x * cx + t2.x * cy) * curlAmt;
        const ty = p.y + n.y * len + (t1.y * cx + t2.y * cy) * curlAmt;
        const tz = p.z + n.z * len + (t1.z * cx + t2.z * cy) * curlAmt;
        // Segment 1: base -> mid
        positions[writeIdx] = bx;
        positions[writeIdx + 1] = by;
        positions[writeIdx + 2] = bz;
        colors[writeIdx] = rootCol.r;
        colors[writeIdx + 1] = rootCol.g;
        colors[writeIdx + 2] = rootCol.b;
        positions[writeIdx + 3] = mx;
        positions[writeIdx + 4] = my;
        positions[writeIdx + 5] = mz;
        colors[writeIdx + 3] = midCol.r;
        colors[writeIdx + 4] = midCol.g;
        colors[writeIdx + 5] = midCol.b;
        // Segment 2: mid -> tip
        positions[writeIdx + 6] = mx;
        positions[writeIdx + 7] = my;
        positions[writeIdx + 8] = mz;
        colors[writeIdx + 6] = midCol.r;
        colors[writeIdx + 7] = midCol.g;
        colors[writeIdx + 8] = midCol.b;
        positions[writeIdx + 9] = tx;
        positions[writeIdx + 10] = ty;
        positions[writeIdx + 11] = tz;
        colors[writeIdx + 9] = tipCol.r;
        colors[writeIdx + 10] = tipCol.g;
        colors[writeIdx + 11] = tipCol.b;
        writeIdx += 12;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    geometry.computeBoundingSphere();
    const material = new THREE.LineBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity,
        depthWrite: false,
    });
    return { geometry, material };
}

// === plush-geometry.ts ===
function createBrushedMetalTexture(maxAnisotropy) {
    if (typeof document === "undefined")
        return null;
    const size = 256;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx)
        return null;
    ctx.fillStyle = "#808080";
    ctx.fillRect(0, 0, size, size);
    for (let y = 0; y < size; y++) {
        const shade = 114 + Math.floor(Math.sin(y * 1.45) * 14 + (y % 5) * 4);
        ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
        ctx.fillRect(0, y, size, 1);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 4);
    tex.anisotropy = Math.min(4, Math.max(1, maxAnisotropy));
    tex.needsUpdate = true;
    return tex;
}
function createSoftRadialGlowTexture(innerColor, midColor) {
    if (typeof document === "undefined")
        return null;
    const size = 128;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx)
        return null;
    const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0, innerColor);
    grad.addColorStop(0.45, midColor);
    grad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
}
function createRoundedRectShape(width, height, radius) {
    const shape = new THREE.Shape();
    const hw = width / 2;
    const hh = height / 2;
    const r = Math.min(radius, hw, hh);
    shape.moveTo(-hw + r, -hh);
    shape.lineTo(hw - r, -hh);
    shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
    shape.lineTo(hw, hh - r);
    shape.quadraticCurveTo(hw, hh, hw - r, hh);
    shape.lineTo(-hw + r, hh);
    shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
    shape.lineTo(-hw, -hh + r);
    shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
    return shape;
}
function createCatPointShape() {
    const s = new THREE.Shape();
    // Gently concave base anchored cleanly to the outer half of the curving headband arch
    // (y=0 at center, sloping gently to -0.018 at Â±0.175 so corners hug the outer shoulder
    // with zero underside poke-through!)
    s.moveTo(-0.175, -0.018);
    s.quadraticCurveTo(-0.135, 0.145, -0.024, 0.258);
    s.quadraticCurveTo(0.0, 0.284, 0.024, 0.258);
    s.quadraticCurveTo(0.135, 0.145, 0.175, -0.018);
    s.quadraticCurveTo(0.0, 0.012, -0.175, -0.018);
    s.closePath();
    return s;
}
function createFourPointStarShape(outerR, innerR) {
    const shape = new THREE.Shape();
    for (let i = 0; i < 8; i++) {
        const r = i % 2 === 0 ? outerR : innerR;
        const angle = (i * Math.PI) / 4 - Math.PI / 2;
        const x = Math.cos(angle) * r;
        const y = Math.sin(angle) * r;
        if (i === 0)
            shape.moveTo(x, y);
        else
            shape.lineTo(x, y);
    }
    shape.closePath();
    return shape;
}
function createDizzySpiralGeo() {
    const pts = [];
    const turns = 2.15;
    const samples = 24;
    for (let i = 0; i <= samples; i++) {
        const u = i / samples;
        const theta = u * turns * Math.PI * 2;
        const r = 0.01 + u * 0.076;
        pts.push(new THREE.Vector3(Math.cos(theta) * r, Math.sin(theta) * r, 0.01));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    return new THREE.TubeGeometry(curve, 24, 0.013, 5, false);
}
function createSquintChevronGeo(side) {
    const tipX = -side * 0.056;
    const outerX = side * 0.056;
    const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(outerX, 0.058, 0.01),
        new THREE.Vector3(tipX, 0.0, 0.016),
        new THREE.Vector3(outerX, -0.058, 0.01),
    ]);
    return new THREE.TubeGeometry(curve, 14, 0.018, 6, false);
}
/** Happy `^ ^` arched stitched eyes */
function createHappyArchGeo() {
    const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.068, -0.024, 0.01),
        new THREE.Vector3(-0.032, 0.042, 0.014),
        new THREE.Vector3(0.0, 0.06, 0.016),
        new THREE.Vector3(0.032, 0.042, 0.014),
        new THREE.Vector3(0.068, -0.024, 0.01),
    ]);
    return new THREE.TubeGeometry(curve, 16, 0.018, 6, false);
}
/** Sleepy `- -` cozy flat stitched eyes */
function createSleepyDashGeo() {
    const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.072, -0.004, 0.012),
        new THREE.Vector3(0.0, -0.016, 0.015),
        new THREE.Vector3(0.072, -0.004, 0.012),
    ]);
    return new THREE.TubeGeometry(curve, 12, 0.017, 6, false);
}
export function buildSmileCurvePoints(amplitudeScale = 1, smileLift = 1, phase = 0, targetPoints) {
    const count = 21;
    const out = targetPoints ?? new Array(count);
    for (let i = 0; i < count; i++) {
        const t = i / (count - 1);
        const u = t * 2 - 1;
        const x = u * 0.255;
        const smileArch = (u * u - 0.52) * 0.078 * smileLift;
        const envelope = Math.pow(Math.max(0, 1 - u * u), 0.72);
        const wave = Math.cos(u * Math.PI * 2.25 + phase) * 0.03 * amplitudeScale * envelope;
        const y = smileArch + wave;
        const z = 0.012;
        if (out[i]) {
            out[i].set(x, y, z);
        }
        else {
            out[i] = new THREE.Vector3(x, y, z);
        }
    }
    return out;
}
/**
 * Remaps spherical-cap UVs radially from the cap apex (+Y) so concentric spiral
 * crochet textures map onto curved earcup faces with zero polar pinching.
 */
function applyPlanarRadialUvs(geo, maxRadius) {
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    if (!pos || !uv)
        return;
    const safeR = Math.max(0.001, maxRadius);
    for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const z = pos.getZ(i);
        const u = 0.5 + (x / safeR) * 0.49;
        const v = 0.5 + (z / safeR) * 0.49;
        uv.setXY(i, u, v);
    }
    uv.needsUpdate = true;
}
/**
 * Duplicates primary UV attribute into `uv2` so MeshPhysicalMaterial.aoMap renders cleanly.
 */
function ensureUv2(geo) {
    if (geo.attributes.uv && !geo.attributes.uv1) {
        geo.setAttribute("uv1", geo.attributes.uv);
    }
    if (geo.attributes.uv && !geo.attributes.uv2) {
        geo.setAttribute("uv2", geo.attributes.uv);
    }
}
/**
 * Applies clean seam-free front-facing planar UVs centered at (0.5, 0.5) so felt visors
 * and horizontally embroidered eyes have zero vertical UV wrap seams.
 */
function applyFrontPlanarUvs(geo, width, height) {
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    if (!pos || !uv)
        return;
    const invW = 1 / Math.max(0.001, width);
    const invH = 1 / Math.max(0.001, height);
    for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        uv.setXY(i, 0.5 + x * invW, 0.5 + y * invH);
    }
    uv.needsUpdate = true;
}
/**
 * Applies uniform world-scale triplanar UVs so extruded pieces (like cat ears & crown cuffs)
 * render tiny, uniform, completely unstretched single-crochet stitches on front, back, and bevel sides.
 */
function applyTriplanarScaleUvs(geo, worldUnitsPerTile) {
    const pos = geo.attributes.position;
    const norm = geo.attributes.normal;
    const uv = geo.attributes.uv;
    if (!pos || !uv)
        return;
    if (!norm)
        geo.computeVertexNormals();
    const normalAttr = geo.attributes.normal;
    const invTile = 1 / Math.max(0.01, worldUnitsPerTile);
    for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        const z = pos.getZ(i);
        const ax = normalAttr ? Math.abs(normalAttr.getX(i)) : 0;
        const ay = normalAttr ? Math.abs(normalAttr.getY(i)) : 0;
        const az = normalAttr ? Math.abs(normalAttr.getZ(i)) : 1;
        if (az >= ax && az >= ay) {
            uv.setXY(i, 0.5 + x * invTile, 0.5 + y * invTile);
        }
        else if (ax >= ay) {
            uv.setXY(i, 0.5 + z * invTile, 0.5 + y * invTile);
        }
        else {
            uv.setXY(i, 0.5 + x * invTile, 0.5 + z * invTile);
        }
    }
    uv.needsUpdate = true;
}
/**
 * Modulates TubeGeometry vertices radially along a 2-ply helical braid so yarn ropes,
 * visor frames, waist cords, and earcup spirals have authentic 3D twisted strand relief.
 */
function modulateHelicalBraidTube(geo, tubularSegs, radialSegs, twists, amp) {
    const pos = geo.attributes.position;
    const norm = geo.attributes.normal;
    if (!pos || !norm)
        return;
    const stride = radialSegs + 1;
    for (let i = 0; i <= tubularSegs; i++) {
        const t = i / tubularSegs;
        for (let j = 0; j <= radialSegs; j++) {
            const idx = i * stride + j;
            if (idx >= pos.count)
                continue;
            const theta = (j / radialSegs) * Math.PI * 2;
            const braid = Math.sin(t * twists * Math.PI * 2 + theta * 2) * amp +
                Math.cos(t * twists * Math.PI * 4 - theta) * (amp * 0.25);
            pos.setXYZ(idx, pos.getX(idx) + norm.getX(idx) * braid, pos.getY(idx) + norm.getY(idx) * braid, pos.getZ(idx) + norm.getZ(idx) * braid);
        }
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
}
/**
 * Generates a closed smooth rounded-rectangle 3D curve that conforms tightly to the
 * curved front surface of the oatmeal capsule around the charcoal wool felt visor.
 */
function createCurvedVisorRopeCurve(width, height, radius, samples = 84, zFront = 0.562, zCurve = 0.145) {
    const shape = createRoundedRectShape(width, height, radius);
    const pts2d = shape.getSpacedPoints(samples);
    // Drop closing duplicate so CatmullRomCurve3(..., true) wraps smoothly without kink
    if (pts2d.length > 1)
        pts2d.pop();
    const pts3d = pts2d.map((p) => {
        const z = zFront - p.x * p.x * zCurve - p.y * p.y * 0.055;
        return new THREE.Vector3(p.x, 0.195 + p.y, z);
    });
    return new THREE.CatmullRomCurve3(pts3d, true, "centripetal");
}
/**
 * Builds a real 3D raised Archimedean spiral yarn coil hugging the curved outer face
 * of each knitted earcup dome (aligned with spiralCapGeo's +X outward dome axis).
 */
function createEarcupSpiralCoilGeo() {
    const capRadius = 0.354;
    const turns = 4.25;
    const samples = 136;
    const pts = [];
    for (let i = 0; i <= samples; i++) {
        const u = i / samples;
        const theta = u * turns * Math.PI * 2;
        const r = 0.024 + u * 0.242;
        const domeX = Math.sqrt(Math.max(0.01, capRadius * capRadius - r * r)) * 0.74 + 0.011;
        const y = Math.sin(theta) * r * 1.12;
        const z = Math.cos(theta) * r * 0.9;
        pts.push(new THREE.Vector3(domeX, y, z));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const tubularSegs = 148;
    const radialSegs = 8;
    const geo = new THREE.TubeGeometry(curve, tubularSegs, 0.0125, radialSegs, false);
    modulateHelicalBraidTube(geo, tubularSegs, radialSegs, 48, 0.0014);
    ensureUv2(geo);
    return geo;
}
export function buildKuroMascotRig(maxAnisotropy, initialFinishMode = "plush") {
    const disposables = {
        geometries: [],
        materials: [],
        textures: [],
    };
    const trackGeo = (g) => {
        disposables.geometries.push(g);
        return g;
    };
    const trackMat = (m) => {
        disposables.materials.push(m);
        return m;
    };
    const trackTex = (t) => {
        if (t)
            disposables.textures.push(t);
        return t;
    };
    // ===========================================================================
    // HANDCRAFTED CROCHET & EMBROIDERY ACCENT TEXTURES
    // (Main plush body, headband, cat ears, earpads & base ring now use the
    //  16-18 layer real-time GLSL Shell-Texturing Plush Fur shader!)
    // ===========================================================================
    const brushedTex = trackTex(createBrushedMetalTexture(maxAnisotropy));
    // 1. Slim 3D braided cream visor rope border (fine-stitched to hug felt screen smoothly)
    const creamRopeCrochet = createTwistedCrochetBundle({
        key: "cream-rope-fine-pebble-1024",
        baseHex: "#EAE0CC",
        warmHex: "#D4C3A8",
        highlightHex: "#F5ECDC",
        creviceHex: "#97846E",
        cols: 16,
        rows: 16,
        normalStrength: 2.7,
        seed: 22901,
    }, 4.8, 0.58, maxAnisotropy);
    // 2. Two-tone blue knitted earcup dome: 34x34 fine grid so two-tone split stays single-band!
    const twoToneEarcupCrochet = createTwistedCrochetBundle({
        key: "earcup-twotone-fine-pebble-1024",
        baseHex: "#214078",
        warmHex: "#1C3666",
        highlightHex: "#3C64AA",
        creviceHex: "#15294E",
        lowerHalf: {
            splitRowFraction: 0.56,
            baseHex: "#5599E0",
            warmHex: "#4789CE",
            highlightHex: "#7DBAF4",
            creviceHex: "#2E5A8A",
        },
        cols: 34,
        rows: 34,
        normalStrength: 2.8,
        seed: 44107,
    }, 0.92, 0.92, maxAnisotropy);
    // 3. Raised 3D turquoise/sky-cyan coiled spiral yarn on outer earcup faces
    const cyanSpiralYarnCrochet = createTwistedCrochetBundle({
        key: "cyan-spiral-coil-fine-pebble-1024",
        baseHex: "#2BBCE0",
        warmHex: "#209BC0",
        highlightHex: "#78E4F7",
        creviceHex: "#176B86",
        cols: 16,
        rows: 16,
        normalStrength: 2.7,
        seed: 55103,
    }, 5.6, 0.44, maxAnisotropy);
    // 4. Flush concentric coiled-spiral crochet earcup backing disc
    const spiralEarcup = createCoiledSpiralEarcupBundle(maxAnisotropy);
    // 5. Tightly wound light-grey cotton yarn for U-yoke & stem
    const wrappedCotton = createWrappedCottonCordBundle(maxAnisotropy);
    // 6. Speckled fuzzy dark charcoal wool felt (#1E2126) & dark-navy inner cat-ear felt
    const charcoalFelt = createSpeckledWoolFeltBundle("charcoal-wool-felt-512", "#1E2126", "#3A3E48", "#111317", "#6B707C", maxAnisotropy);
    const navyFelt = createSpeckledWoolFeltBundle("navy-wool-felt-512", "#1B2D52", "#334E84", "#0E1930", "#5874A8", maxAnisotropy);
    // 7. Fine horizontal satin-stitch embroidery floss (cyan eyes/smile, navy cheek dashes, coral yarn knots)
    const cyanSatinStitch = createSatinStitchEmbroideryBundle("cyan-satin-stitch-512", "#32C5E9", "#7CE5FA", "#157E9E", 1.8, 2.0, maxAnisotropy);
    const navySatinStitch = createSatinStitchEmbroideryBundle("navy-satin-stitch-512", "#1D335B", "#3A578B", "#0E1B33", 2.4, 1.8, maxAnisotropy);
    const coralKnot = createCoralYarnKnotBundle(maxAnisotropy);
    [
        creamRopeCrochet,
        twoToneEarcupCrochet,
        cyanSpiralYarnCrochet,
        spiralEarcup,
        wrappedCotton,
    ].forEach((b) => {
        if (!b)
            return;
        trackTex(b.albedo);
        trackTex(b.bump);
        trackTex(b.normal);
        trackTex(b.roughness);
        trackTex(b.displacement);
        if (b.ao)
            trackTex(b.ao);
    });
    [charcoalFelt, navyFelt, cyanSatinStitch, navySatinStitch, coralKnot].forEach((b) => {
        if (!b)
            return;
        trackTex(b.albedo);
        trackTex(b.bump);
        if (b.normal)
            trackTex(b.normal);
    });
    const cyanGlowTex = trackTex(createSoftRadialGlowTexture("rgba(56, 232, 255, 0.72)", "rgba(56, 232, 255, 0.22)"));
    const warmHaloGlowTex = trackTex(createSoftRadialGlowTexture("rgba(231, 189, 101, 0.34)", "rgba(217, 99, 43, 0.1)"));
    const contactShadowTex = trackTex(createSoftRadialGlowTexture("rgba(6, 4, 3, 0.68)", "rgba(6, 4, 3, 0.24)"));
    // ===========================================================================
    // SHARED PBR MATERIALS
    // ===========================================================================
    const bodyShellMat = trackMat(new THREE.MeshPhysicalMaterial({
        color: new THREE.Color("#FFFFFF"),
        metalness: 0.0,
        roughness: 0.96,
        sheen: 0.38,
        sheenRoughness: 0.88,
        sheenColor: new THREE.Color("#F3E7D2"),
        normalScale: new THREE.Vector2(1.45, 1.45),
        envMapIntensity: 0.2,
    }));
    const bezelMat = trackMat(new THREE.MeshPhysicalMaterial({
        color: new THREE.Color("#FFFFFF"),
        metalness: 0.0,
        roughness: 0.94,
        sheen: 0.4,
        sheenRoughness: 0.86,
        sheenColor: new THREE.Color("#F4EAD7"),
        normalScale: new THREE.Vector2(1.25, 1.25),
        envMapIntensity: 0.2,
    }));
    // Dedicated 3D braided cream visor yarn rope material (matched yarn gauge)
    const visorRopeMat = trackMat(new THREE.MeshPhysicalMaterial({
        color: new THREE.Color("#FFFFFF"),
        metalness: 0.0,
        roughness: 0.94,
        sheen: 0.42,
        sheenRoughness: 0.86,
        sheenColor: new THREE.Color("#F6ECDA"),
        normalScale: new THREE.Vector2(1.28, 1.28),
        envMapIntensity: 0.2,
    }));
    // Raised 3D turquoise/sky-cyan coiled spiral yarn on outer earcups
    const spiralCoilMat = trackMat(new THREE.MeshPhysicalMaterial({
        color: new THREE.Color("#FFFFFF"),
        metalness: 0.0,
        roughness: 0.94,
        sheen: 0.36,
        sheenRoughness: 0.86,
        sheenColor: new THREE.Color("#96EAFA"),
        normalScale: new THREE.Vector2(1.25, 1.25),
        envMapIntensity: 0.2,
    }));
    const yokeMat = trackMat(new THREE.MeshPhysicalMaterial({
        color: new THREE.Color("#FFFFFF"),
        metalness: 0.0,
        roughness: 0.95,
        sheen: 0.28,
        sheenRoughness: 0.9,
        sheenColor: new THREE.Color("#D6DEE6"),
        normalScale: new THREE.Vector2(1.25, 1.25),
        envMapIntensity: 0.18,
    }));
    // Fuzzy speckled charcoal wool felt (roughness: 1.0, zero plastic shine)
    const darkRecessMat = trackMat(new THREE.MeshPhysicalMaterial({
        color: new THREE.Color("#FFFFFF"),
        metalness: 0.0,
        roughness: 1.0,
        sheen: 0.14,
        sheenRoughness: 0.98,
        sheenColor: new THREE.Color("#323740"),
        envMapIntensity: 0.04,
    }));
    // Satin-stitched dark-navy yarn dashes & waist cord
    const stitchedYarnDashMat = trackMat(new THREE.MeshPhysicalMaterial({
        color: new THREE.Color("#FFFFFF"),
        metalness: 0.0,
        roughness: 0.92,
        sheen: 0.26,
        sheenRoughness: 0.88,
        sheenColor: new THREE.Color("#48679C"),
        envMapIntensity: 0.14,
    }));
    const louverRibMat = trackMat(new THREE.MeshPhysicalMaterial({
        color: new THREE.Color("#8FA5BD"),
        metalness: 0.8,
        roughness: 0.28,
        envMapIntensity: 1.0,
    }));
    // Solid two-tone blue knitted earcup dome (dark denim-navy top -> cornflower-blue lower)
    const earcupTwoToneMat = trackMat(new THREE.MeshPhysicalMaterial({
        color: new THREE.Color("#FFFFFF"),
        metalness: 0.0,
        roughness: 0.95,
        sheen: 0.36,
        sheenRoughness: 0.86,
        sheenColor: new THREE.Color("#84B8EA"),
        normalScale: new THREE.Vector2(1.4, 1.4),
        envMapIntensity: 0.22,
    }));
    // Flush concentric coiled-spiral crochet disc on outer earcup face
    const spiralEarcupMat = trackMat(new THREE.MeshPhysicalMaterial({
        color: new THREE.Color("#FFFFFF"),
        metalness: 0.0,
        roughness: 0.94,
        sheen: 0.34,
        sheenRoughness: 0.86,
        sheenColor: new THREE.Color("#8BE2F4"),
        normalScale: new THREE.Vector2(1.45, 1.45),
        envMapIntensity: 0.22,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
    }));
    // Flush plump knitted cream earpads
    const creamCushionMat = trackMat(new THREE.MeshPhysicalMaterial({
        color: new THREE.Color("#FFFFFF"),
        metalness: 0.0,
        roughness: 0.96,
        sheen: 0.36,
        sheenRoughness: 0.88,
        sheenColor: new THREE.Color("#F4E9D6"),
        normalScale: new THREE.Vector2(1.35, 1.35),
        envMapIntensity: 0.2,
    }));
    // Fine-gauge denim-navy knitted headband
    const navyBandMat = trackMat(new THREE.MeshPhysicalMaterial({
        color: new THREE.Color("#FFFFFF"),
        metalness: 0.0,
        roughness: 0.95,
        sheen: 0.34,
        sheenRoughness: 0.88,
        sheenColor: new THREE.Color("#587DB8"),
        normalScale: new THREE.Vector2(1.0, 1.0),
        envMapIntensity: 0.2,
    }));
    // Dedicated isotropic fine-gauge navy crochet material for outer cat ears & crown cuffs (zero vertical stretch!)
    const catEarMat = trackMat(new THREE.MeshPhysicalMaterial({
        color: new THREE.Color("#FFFFFF"),
        metalness: 0.0,
        roughness: 0.95,
        sheen: 0.34,
        sheenRoughness: 0.88,
        sheenColor: new THREE.Color("#587DB8"),
        normalScale: new THREE.Vector2(0.98, 0.98),
        envMapIntensity: 0.2,
    }));
    // Matte dark-navy wool felt inner cat-ear triangles (roughness: 1.0)
    const navyInnerEarMat = trackMat(new THREE.MeshPhysicalMaterial({
        color: new THREE.Color("#FFFFFF"),
        metalness: 0.0,
        roughness: 1.0,
        sheen: 0.14,
        sheenRoughness: 0.96,
        sheenColor: new THREE.Color("#334F84"),
        envMapIntensity: 0.06,
    }));
    // Radial coiled knitted orange-coral yarn knots (#D9632B)
    const coralButtonMat = trackMat(new THREE.MeshPhysicalMaterial({
        color: new THREE.Color("#FFFFFF"),
        metalness: 0.0,
        roughness: 0.92,
        sheen: 0.28,
        sheenRoughness: 0.88,
        sheenColor: new THREE.Color("#F49F70"),
        envMapIntensity: 0.16,
    }));
    // Soft matte horizontal satin-stitch embroidered cyan yarn eyes, smile & EQ bars
    const eyeMaterial = trackMat(new THREE.MeshStandardMaterial({
        color: new THREE.Color("#FFFFFF"),
        emissive: new THREE.Color("#1AA2C7"),
        emissiveIntensity: 0.09,
        roughness: 0.88,
        metalness: 0.0,
        envMapIntensity: 0.08,
    }));
    const eyeOuterRingMat = trackMat(new THREE.MeshStandardMaterial({
        color: new THREE.Color("#168EB0"),
        emissive: new THREE.Color("#0E5D75"),
        emissiveIntensity: 0.07,
        roughness: 0.9,
        metalness: 0.0,
    }));
    const eyeCatchlightMat = trackMat(new THREE.MeshStandardMaterial({
        color: new THREE.Color("#E8F8FE"),
        emissive: new THREE.Color("#B8E4F2"),
        emissiveIntensity: 0.06,
        roughness: 0.88,
        metalness: 0.0,
    }));
    const eyeGlowMaterial = trackMat(new THREE.MeshBasicMaterial({
        map: cyanGlowTex ?? undefined,
        color: new THREE.Color("#1EE0FF"),
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
    }));
    const smileMaterial = trackMat(new THREE.MeshStandardMaterial({
        color: new THREE.Color("#FFFFFF"),
        emissive: new THREE.Color("#1AA2C7"),
        emissiveIntensity: 0.18,
        roughness: 0.76,
        metalness: 0.0,
        envMapIntensity: 0.12,
    }));
    const smileGlowMaterial = trackMat(new THREE.MeshBasicMaterial({
        color: new THREE.Color("#1CD8FF"),
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
    }));
    // Retained for Studio-mode spine accent compatibility on rig interface
    const earcupAccentMaterial = trackMat(new THREE.MeshStandardMaterial({
        color: new THREE.Color("#2EBAD8"),
        emissive: new THREE.Color("#188AA6"),
        emissiveIntensity: 0.16,
        roughness: 0.82,
        metalness: 0.0,
    }));
    const eqBarMaterial = trackMat(new THREE.MeshStandardMaterial({
        color: new THREE.Color("#FFFFFF"),
        emissive: new THREE.Color("#1AA2C7"),
        emissiveIntensity: 0.18,
        roughness: 0.76,
        metalness: 0.0,
    }));
    // Soft matte golden-mustard fleece base ring
    const haloMaterial = trackMat(new THREE.MeshPhysicalMaterial({
        color: new THREE.Color("#FFFFFF"),
        emissive: new THREE.Color("#5E4112"),
        emissiveIntensity: 0.0,
        metalness: 0.0,
        roughness: 0.96,
        sheen: 0.44,
        sheenRoughness: 0.86,
        sheenColor: new THREE.Color("#FBE2A4"),
        envMapIntensity: 0.14,
    }));
    const haloUnderGlowMaterial = trackMat(new THREE.MeshBasicMaterial({
        map: warmHaloGlowTex ?? undefined,
        color: new THREE.Color("#E7BD65"),
        transparent: true,
        opacity: 0.12,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
    }));
    const contactShadowMat = trackMat(new THREE.MeshBasicMaterial({
        map: contactShadowTex ?? undefined,
        transparent: true,
        opacity: 0.52,
        depthWrite: false,
    }));
    const sparkMaterial = trackMat(new THREE.MeshBasicMaterial({
        color: new THREE.Color("#F5BE58"),
        transparent: true,
        opacity: 0.9,
        toneMapped: false,
    }));
    // ===========================================================================
    // ROOT HIERARCHY
    // ===========================================================================
    const root = new THREE.Group();
    root.name = "KuroMascotRoot";
    const micPivot = new THREE.Group();
    micPivot.name = "KuroMicPivot";
    root.add(micPivot);
    const bodyGroup = new THREE.Group();
    bodyGroup.name = "KuroBodyGroup";
    micPivot.add(bodyGroup);
    // Rigid single-pivot head+headset hierarchy: parenting headsetGroup directly inside bodyGroup
    // guarantees ZERO rotation lag and ZERO cheek/visor clipping at any cursor turn angle or squish!
    const headsetGroup = new THREE.Group();
    headsetGroup.name = "KuroHeadsetGroup";
    bodyGroup.add(headsetGroup);
    const catEarsGroup = new THREE.Group();
    catEarsGroup.name = "KuroCatEarsGroup";
    headsetGroup.add(catEarsGroup);
    const yokeGroup = new THREE.Group();
    yokeGroup.name = "KuroYokeGroup";
    micPivot.add(yokeGroup);
    const haloGroup = new THREE.Group();
    haloGroup.name = "KuroHaloGroup";
    root.add(haloGroup);
    const sparksGroup = new THREE.Group();
    sparksGroup.name = "KuroOrbitSparks";
    sparksGroup.visible = false;
    root.add(sparksGroup);
    // Track all plush fur shell InstancedMeshes AND craft wool-fuzz accents
    // so Studio finish mode hides ALL plush fur cleanly!
    const woolFuzzObjects = [];
    const plushFurRigs = [];
    const attachPlushFur = (parent, geometry, config, position, rotation, scale) => {
        const furRig = createPlushFurShellMesh(geometry, config);
        if (position)
            furRig.mesh.position.copy(position);
        if (rotation)
            furRig.mesh.rotation.copy(rotation);
        if (scale)
            furRig.mesh.scale.copy(scale);
        parent.add(furRig.mesh);
        woolFuzzObjects.push(furRig.mesh);
        plushFurRigs.push(furRig);
        return furRig;
    };
    const attachWoolFuzzShells = (parent, geometry, tintHex, shellCount, uvTile, position, rotation) => {
        for (let s = 0; s < shellCount; s++) {
            const { material, fuzzTexture } = createWoolFuzzShellMaterial(tintHex, s, shellCount, uvTile, maxAnisotropy);
            trackMat(material);
            trackTex(fuzzTexture);
            const fuzzMesh = new THREE.Mesh(geometry, material);
            fuzzMesh.castShadow = false;
            fuzzMesh.receiveShadow = false;
            if (position)
                fuzzMesh.position.copy(position);
            if (rotation)
                fuzzMesh.rotation.copy(rotation);
            fuzzMesh.renderOrder = 3 + s;
            parent.add(fuzzMesh);
            woolFuzzObjects.push(fuzzMesh);
        }
    };
    const attachWoolFuzzLines = (parent, sourceGeo, rootHex, tipHex, fiberCount, minLen, maxLen, seed, opacity = 0.42, position, rotation) => {
        const { geometry, material } = createStrayWoolFuzzLines(sourceGeo, rootHex, tipHex, fiberCount, minLen, maxLen, seed, opacity);
        trackGeo(geometry);
        trackMat(material);
        const lines = new THREE.LineSegments(geometry, material);
        lines.castShadow = false;
        lines.receiveShadow = false;
        lines.renderOrder = 5;
        if (position)
            lines.position.copy(position);
        if (rotation)
            lines.rotation.copy(rotation);
        parent.add(lines);
        woolFuzzObjects.push(lines);
    };
    // ===========================================================================
    // 1. PRIMARY SILHOUETTE: Subdivided Warm Oatmeal Single-Crochet Capsule Body
    // ===========================================================================
    const rawBodyProfile = [
        new THREE.Vector2(0.0, -0.78),
        new THREE.Vector2(0.32, -0.78),
        new THREE.Vector2(0.52, -0.74),
        new THREE.Vector2(0.64, -0.64),
        new THREE.Vector2(0.695, -0.48),
        new THREE.Vector2(0.71, -0.26),
        new THREE.Vector2(0.695, -0.22),
        new THREE.Vector2(0.715, -0.18),
        new THREE.Vector2(0.72, 0.16),
        new THREE.Vector2(0.705, 0.44),
        new THREE.Vector2(0.645, 0.64),
        new THREE.Vector2(0.51, 0.775),
        new THREE.Vector2(0.31, 0.845),
        new THREE.Vector2(0.0, 0.865),
    ];
    const smoothBodyCurve = new THREE.SplineCurve(rawBodyProfile);
    const smoothBodyPts = smoothBodyCurve.getPoints(36);
    // Keep exact pole closure at top/bottom
    smoothBodyPts[0].x = 0;
    smoothBodyPts[smoothBodyPts.length - 1].x = 0;
    // Rotate LatheGeometry phiStart = Math.PI so the UV wrap seam sits strictly on the REAR (-Z),
    // leaving Kuro's forehead and front face 100% seamless!
    const shellGeo = trackGeo(new THREE.LatheGeometry(smoothBodyPts, 52, Math.PI, Math.PI * 2));
    shellGeo.scale(1.0, 1.0, 0.76);
    shellGeo.computeVertexNormals();
    ensureUv2(shellGeo);
    const shellMesh = new THREE.Mesh(shellGeo, bodyShellMat);
    shellMesh.castShadow = true;
    shellMesh.receiveShadow = true;
    bodyGroup.add(shellMesh);
    // 24-layer GLSL Shell-Texturing fluffy cream-white plush fur (Plush Octopus silhouette halo!)
    attachPlushFur(bodyGroup, shellGeo, {
        color: "#F4ECE0",
        rootColor: "#C8B7A0",
        rimColor: "#FFFDF8",
        shellCount: 24,
        furLength: 0.082,
        density: 1.88,
        gravityDroop: 0.024,
        rootAO: 0.56,
        rimStrength: 0.64,
        contactAOMode: 1,
    });
    // Helper to sample exact capsule body surface X-radius & outward normal at any Y in [-0.78, 0.865]
    const sampleBodyRadiusAtY = (targetY) => {
        for (let i = 0; i < smoothBodyPts.length - 1; i++) {
            const a = smoothBodyPts[i];
            const b = smoothBodyPts[i + 1];
            if ((targetY >= a.y && targetY <= b.y) ||
                (targetY >= b.y && targetY <= a.y)) {
                const span = b.y - a.y;
                const t = Math.abs(span) > 1e-5 ? (targetY - a.y) / span : 0;
                return a.x + (b.x - a.x) * t;
            }
        }
        return 0.72;
    };
    const sampleFrontDomePoint = (x, y, normalOffset) => {
        const rx = Math.max(0.12, sampleBodyRadiusAtY(y));
        const rz = rx * 0.76;
        const clampedX = Math.max(-rx * 0.96, Math.min(rx * 0.96, x));
        const ratioX = clampedX / rx;
        const zSurf = rz * Math.sqrt(Math.max(0.04, 1 - ratioX * ratioX));
        // Analytical outward normal of body surface (includes vertical dome slope dr/dy)
        const eps = 0.015;
        const rAbove = sampleBodyRadiusAtY(Math.min(0.86, y + eps));
        const rBelow = sampleBodyRadiusAtY(Math.max(-0.77, y - eps));
        const drDy = (rAbove - rBelow) / (2 * eps);
        const nx = clampedX / (rx * rx);
        const nz = zSurf / (rz * rz);
        const ny = -drDy / rx;
        const nLen = Math.hypot(nx, ny, nz) || 1;
        return new THREE.Vector3(clampedX + (nx / nLen) * normalOffset, y + (ny / nLen) * normalOffset, zSurf + (nz / nLen) * normalOffset);
    };
    // 3D helical-braided dark-navy waist yarn cord nestled proudly around the fluffy belly
    const waistPts = [];
    for (let i = 0; i < 40; i++) {
        const a = (i / 40) * Math.PI * 2;
        waistPts.push(new THREE.Vector3(Math.cos(a) * 0.762, -0.215, Math.sin(a) * 0.762 * 0.76));
    }
    const waistCurve = new THREE.CatmullRomCurve3(waistPts, true);
    const seamGeo = trackGeo(new THREE.TubeGeometry(waistCurve, 72, 0.023, 10, true));
    modulateHelicalBraidTube(seamGeo, 72, 10, 32, 0.0038);
    ensureUv2(seamGeo);
    const seamMesh = new THREE.Mesh(seamGeo, stitchedYarnDashMat);
    seamMesh.castShadow = true;
    seamMesh.receiveShadow = true;
    bodyGroup.add(seamMesh);
    const collarGeo = trackGeo(new THREE.TorusGeometry(0.712, 0.014, 6, 28));
    collarGeo.rotateX(Math.PI / 2);
    collarGeo.scale(1.0, 1.0, 0.76);
    const collarMesh = new THREE.Mesh(collarGeo, bezelMat);
    collarMesh.position.y = -0.245;
    bodyGroup.add(collarMesh);
    // ===========================================================================
    // 2. SPECKLED CHARCOAL WOOL FELT VISOR + 3D BRAIDED CREAM YARN ROPE FRAME
    // ===========================================================================
    // Studio-mode machined metallic bezel (hidden in Plush mode in favor of the 3D yarn rope!)
    const bezelShape = createRoundedRectShape(0.98, 0.71, 0.22);
    const bezelHole = createRoundedRectShape(0.84, 0.57, 0.16);
    bezelShape.holes.push(bezelHole);
    const bezelGeo = trackGeo(new THREE.ExtrudeGeometry(bezelShape, {
        depth: 0.078,
        bevelEnabled: true,
        bevelThickness: 0.032,
        bevelSize: 0.026,
        bevelSegments: 4,
        curveSegments: 14,
    }));
    bezelGeo.center();
    const bezelMesh = new THREE.Mesh(bezelGeo, bezelMat);
    bezelMesh.position.set(0, 0.195, 0.562);
    bodyGroup.add(bezelMesh);
    // Plush-mode real 3D twisted/braided cream yarn rope frame hugging the recessed felt visor!
    const plushVisorFrameGroup = new THREE.Group();
    plushVisorFrameGroup.name = "KuroPlushBraidedVisorFrame";
    bodyGroup.add(plushVisorFrameGroup);
    const outerRopeCurve = createCurvedVisorRopeCurve(0.895, 0.625, 0.185, 112, 0.606, 0.145);
    const plushVisorRopeGeo = trackGeo(new THREE.TubeGeometry(outerRopeCurve, 112, 0.035, 16, true));
    modulateHelicalBraidTube(plushVisorRopeGeo, 112, 16, 62, 0.0018);
    ensureUv2(plushVisorRopeGeo);
    const plushVisorRopeMesh = new THREE.Mesh(plushVisorRopeGeo, visorRopeMat);
    plushVisorRopeMesh.castShadow = true;
    plushVisorRopeMesh.receiveShadow = true;
    plushVisorFrameGroup.add(plushVisorRopeMesh);
    // Inner tuck yarn cord seated right behind the outer rope so zero gap or notch shows against the felt visor
    const innerTuckCurve = createCurvedVisorRopeCurve(0.855, 0.585, 0.165, 84, 0.578, 0.125);
    const plushVisorTuckGeo = trackGeo(new THREE.TubeGeometry(innerTuckCurve, 84, 0.026, 10, true));
    modulateHelicalBraidTube(plushVisorTuckGeo, 84, 10, 44, 0.001);
    ensureUv2(plushVisorTuckGeo);
    const plushVisorTuckMesh = new THREE.Mesh(plushVisorTuckGeo, visorRopeMat);
    plushVisorTuckMesh.receiveShadow = true;
    plushVisorFrameGroup.add(plushVisorTuckMesh);
    // 48 delicate stray cream wool hairs along the 3D braided visor rope
    attachWoolFuzzLines(plushVisorFrameGroup, plushVisorRopeGeo, "#EFE6D6", "#FFFDF8", 48, 0.014, 0.028, 80205, 0.34);
    // Seam-free planar-UV dark charcoal wool felt visor (receives real soft shadow from braided rope!)
    const faceShape = createRoundedRectShape(0.86, 0.59, 0.16);
    const faceGeo = trackGeo(new THREE.ExtrudeGeometry(faceShape, {
        depth: 0.095,
        bevelEnabled: false,
        curveSegments: 12,
    }));
    faceGeo.center();
    applyFrontPlanarUvs(faceGeo, 0.86, 0.59);
    const faceScreenMesh = new THREE.Mesh(faceGeo, darkRecessMat);
    faceScreenMesh.position.set(0, 0.195, 0.558);
    faceScreenMesh.receiveShadow = true;
    bodyGroup.add(faceScreenMesh);
    // ===========================================================================
    // 2B. EXACT 4-LEFT / 4-RIGHT / 3-TOP OUTER-FRAME GRILLE (BOTH FINISHES!)
    //     - Plush Fur: satin-stitched navy yarn dashes seated proudly over pile
    //     - Original Studio: sculpted recessed broadcast vents with metallic rim
    // ===========================================================================
    const plushGrilleGroup = new THREE.Group();
    plushGrilleGroup.name = "KuroPlushGrille443";
    bodyGroup.add(plushGrilleGroup);
    const studioGrilleGroup = new THREE.Group();
    studioGrilleGroup.name = "KuroStudioGrille443";
    bodyGroup.add(studioGrilleGroup);
    const dummy = new THREE.Object3D();
    const buildCurvedLouver = (parent, points, radius, material, castShadow = false) => {
        const curve = new THREE.CatmullRomCurve3(points);
        const tubeGeo = trackGeo(new THREE.TubeGeometry(curve, 12, radius, 8, false));
        const mesh = new THREE.Mesh(tubeGeo, material);
        mesh.castShadow = castShadow;
        mesh.receiveShadow = true;
        parent.add(mesh);
        // Rounded end-caps for clean pill silhouette (no open flat tube ends)
        const capGeo = trackGeo(new THREE.SphereGeometry(radius, 8, 6));
        const startCap = new THREE.Mesh(capGeo, material);
        startCap.position.copy(points[0]);
        const endCap = new THREE.Mesh(capGeo, material);
        endCap.position.copy(points[points.length - 1]);
        parent.add(startCap, endCap);
    };
    // 4 balanced horizontal louvers on LEFT + 4 matching horizontal louvers on RIGHT
    const sideLouverSpecs = [
        { y: 0.008, xInner: 0.514, xOuter: 0.618 },
        { y: 0.132, xInner: 0.514, xOuter: 0.634 },
        { y: 0.258, xInner: 0.514, xOuter: 0.634 },
        { y: 0.382, xInner: 0.514, xOuter: 0.608 },
    ];
    for (const spec of sideLouverSpecs) {
        for (const side of [-1, 1]) {
            const plushPts = [];
            const studioSlotPts = [];
            const studioRimPts = [];
            const samples = 5;
            for (let s = 0; s <= samples; s++) {
                const u = s / samples;
                const x = side * (spec.xInner + (spec.xOuter - spec.xInner) * u);
                plushPts.push(sampleFrontDomePoint(x, spec.y, 0.052));
                studioSlotPts.push(sampleFrontDomePoint(x, spec.y, 0.008));
                studioRimPts.push(sampleFrontDomePoint(x, spec.y + 0.022, 0.015));
            }
            buildCurvedLouver(plushGrilleGroup, plushPts, 0.0155, stitchedYarnDashMat, true);
            buildCurvedLouver(studioGrilleGroup, studioSlotPts, 0.0135, stitchedYarnDashMat, false);
            buildCurvedLouver(studioGrilleGroup, studioRimPts, 0.0095, louverRibMat, false);
        }
    }
    // 3 centered horizontal louvers along the top forehead arc above the visor
    const topLouverSpecs = [
        { y: 0.598, halfW: 0.228 },
        { y: 0.676, halfW: 0.176 },
        { y: 0.748, halfW: 0.122 },
    ];
    for (const spec of topLouverSpecs) {
        const plushPts = [];
        const studioSlotPts = [];
        const studioRimPts = [];
        const samples = 7;
        for (let s = 0; s <= samples; s++) {
            const u = s / samples;
            const x = -spec.halfW + spec.halfW * 2 * u;
            plushPts.push(sampleFrontDomePoint(x, spec.y, 0.054));
            studioSlotPts.push(sampleFrontDomePoint(x, spec.y, 0.009));
            studioRimPts.push(sampleFrontDomePoint(x, spec.y + 0.021, 0.016));
        }
        buildCurvedLouver(plushGrilleGroup, plushPts, 0.015, stitchedYarnDashMat, true);
        buildCurvedLouver(studioGrilleGroup, studioSlotPts, 0.013, stitchedYarnDashMat, false);
        buildCurvedLouver(studioGrilleGroup, studioRimPts, 0.009, louverRibMat, false);
    }
    // ===========================================================================
    // 3. SATIN-STITCH EMBROIDERED CYAN EYES WITH ALL 6 EXPRESSIONS
    // ===========================================================================
    const eyesGroup = new THREE.Group();
    eyesGroup.name = "KuroEyesGroup";
    eyesGroup.position.set(0, 0.26, 0.624);
    bodyGroup.add(eyesGroup);
    const eyeCoreGeo = trackGeo(new THREE.SphereGeometry(0.088, 18, 14));
    eyeCoreGeo.scale(1.04, 1.0, 0.34);
    applyFrontPlanarUvs(eyeCoreGeo, 0.185, 0.185);
    const eyeRimGeo = trackGeo(new THREE.TorusGeometry(0.094, 0.015, 8, 22));
    const eyeCatchGeo = trackGeo(new THREE.SphereGeometry(0.024, 10, 8));
    eyeCatchGeo.scale(1.15, 0.9, 0.42);
    const eyeGlowGeo = trackGeo(new THREE.PlaneGeometry(0.34, 0.34));
    const leftSquintGeo = trackGeo(createSquintChevronGeo(-1));
    const rightSquintGeo = trackGeo(createSquintChevronGeo(1));
    const dizzySpiralGeo = trackGeo(createDizzySpiralGeo());
    const happyArchGeo = trackGeo(createHappyArchGeo());
    const sleepyDashGeo = trackGeo(createSleepyDashGeo());
    const starShape = createFourPointStarShape(0.11, 0.036);
    const starGeo = trackGeo(new THREE.ExtrudeGeometry(starShape, {
        depth: 0.018,
        bevelEnabled: false,
    }));
    starGeo.center();
    const miniGlintGeo = trackGeo(new THREE.SphereGeometry(0.016, 6, 6));
    const createEyeWithExpressions = (side) => {
        const pivot = new THREE.Group();
        pivot.position.set(side * 0.205, 0, 0);
        const glowPlane = new THREE.Mesh(eyeGlowGeo, eyeGlowMaterial);
        glowPlane.position.set(0, 0, -0.008);
        pivot.add(glowPlane);
        const normal = new THREE.Group();
        const rim = new THREE.Mesh(eyeRimGeo, eyeOuterRingMat);
        rim.position.set(0, 0, 0.005);
        const eyeMesh = new THREE.Mesh(eyeCoreGeo, eyeMaterial);
        const catchlight = new THREE.Mesh(eyeCatchGeo, eyeCatchlightMat);
        catchlight.position.set(0.024, 0.028, 0.027);
        normal.add(rim, eyeMesh, catchlight);
        pivot.add(normal);
        const squint = new THREE.Group();
        const squintMesh = new THREE.Mesh(side === -1 ? leftSquintGeo : rightSquintGeo, eyeMaterial);
        squint.add(squintMesh);
        squint.visible = false;
        pivot.add(squint);
        const dizzy = new THREE.Group();
        const spiralMesh = new THREE.Mesh(dizzySpiralGeo, eyeMaterial);
        if (side === 1)
            spiralMesh.scale.x = -1;
        dizzy.add(spiralMesh);
        dizzy.visible = false;
        pivot.add(dizzy);
        const starry = new THREE.Group();
        const starMesh = new THREE.Mesh(starGeo, eyeMaterial);
        starMesh.position.z = 0.012;
        const starCore = new THREE.Mesh(miniGlintGeo, eyeCatchlightMat);
        starCore.position.set(0, 0, 0.024);
        const starCorner = new THREE.Mesh(miniGlintGeo, eyeCatchlightMat);
        starCorner.scale.setScalar(0.65);
        starCorner.position.set(0.068, 0.065, 0.02);
        starry.add(starMesh, starCore, starCorner);
        starry.visible = false;
        pivot.add(starry);
        const happy = new THREE.Group();
        const happyMesh = new THREE.Mesh(happyArchGeo, eyeMaterial);
        happy.add(happyMesh);
        happy.visible = false;
        pivot.add(happy);
        const sleepy = new THREE.Group();
        const sleepyMesh = new THREE.Mesh(sleepyDashGeo, eyeMaterial);
        sleepy.add(sleepyMesh);
        sleepy.visible = false;
        pivot.add(sleepy);
        return {
            pivot,
            expressions: { normal, squint, dizzy, starry, happy, sleepy },
        };
    };
    const leftEye = createEyeWithExpressions(-1);
    const rightEye = createEyeWithExpressions(1);
    const leftEyePivot = leftEye.pivot;
    const rightEyePivot = rightEye.pivot;
    const leftEyeExpressions = leftEye.expressions;
    const rightEyeExpressions = rightEye.expressions;
    eyesGroup.add(leftEyePivot, rightEyePivot);
    let currentExpr = "normal";
    const setEyeExpression = (expr) => {
        if (expr === currentExpr)
            return;
        currentExpr = expr;
        for (const set of [leftEyeExpressions, rightEyeExpressions]) {
            set.normal.visible = expr === "normal";
            set.squint.visible = expr === "squint";
            set.dizzy.visible = expr === "dizzy";
            set.starry.visible = expr === "starry";
            set.happy.visible = expr === "happy";
            set.sleepy.visible = expr === "sleepy";
        }
    };
    // ===========================================================================
    // 4. SATIN-STITCH EMBROIDERED WAVY CYAN SMILE
    // ===========================================================================
    const smileGroup = new THREE.Group();
    smileGroup.name = "KuroSmileGroup";
    smileGroup.position.set(0, 0.045, 0.618);
    bodyGroup.add(smileGroup);
    const smileBaseCurvePoints = buildSmileCurvePoints(1, 1, 0);
    const initialCurve = new THREE.CatmullRomCurve3(smileBaseCurvePoints);
    const smileTubeGeo = trackGeo(new THREE.TubeGeometry(initialCurve, 28, 0.022, 8, false));
    const smileGlowGeo = trackGeo(new THREE.TubeGeometry(initialCurve, 20, 0.04, 6, false));
    const smileTubeMesh = new THREE.Mesh(smileTubeGeo, smileMaterial);
    const smileGlowMesh = new THREE.Mesh(smileGlowGeo, smileGlowMaterial);
    smileGlowMesh.position.z = -0.006;
    smileGroup.add(smileGlowMesh, smileTubeMesh);
    // ===========================================================================
    // 5. SPECKLED CHARCOAL FELT EQ PATCH + 7 CYAN BARS + 2 CORAL YARN KNOTS
    // ===========================================================================
    const stripShape = createRoundedRectShape(0.46, 0.145, 0.07);
    const stripGeo = trackGeo(new THREE.ExtrudeGeometry(stripShape, {
        depth: 0.036,
        bevelEnabled: true,
        bevelThickness: 0.012,
        bevelSize: 0.01,
        bevelSegments: 2,
        curveSegments: 8,
    }));
    stripGeo.center();
    applyFrontPlanarUvs(stripGeo, 0.46, 0.145);
    const stripMesh = new THREE.Mesh(stripGeo, darkRecessMat);
    stripMesh.position.set(0, -0.455, 0.558);
    stripMesh.receiveShadow = true;
    bodyGroup.add(stripMesh);
    const eqBarGeo = trackGeo(new THREE.CapsuleGeometry(0.012, 0.044, 4, 6));
    const eqCount = 7;
    const eqBarsMesh = new THREE.InstancedMesh(eqBarGeo, eqBarMaterial, eqCount);
    const eqBarBasePositions = [];
    const eqBaseWeights = [0.38, 0.68, 0.96, 1.0, 0.88, 0.62, 0.36];
    for (let i = 0; i < eqCount; i++) {
        const x = (i - (eqCount - 1) / 2) * 0.046;
        const y = -0.455;
        const z = 0.588;
        const baseScale = eqBaseWeights[i];
        eqBarBasePositions.push({ x, y, z, baseScale });
        dummy.position.set(x, y, z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, baseScale, 1);
        dummy.updateMatrix();
        eqBarsMesh.setMatrixAt(i, dummy.matrix);
    }
    eqBarsMesh.instanceMatrix.needsUpdate = true;
    eqBarsMesh.frustumCulled = false;
    bodyGroup.add(eqBarsMesh);
    const btnBezelGeo = trackGeo(new THREE.CylinderGeometry(0.052, 0.058, 0.032, 12));
    btnBezelGeo.rotateX(Math.PI / 2);
    const btnCapGeo = trackGeo(new THREE.SphereGeometry(0.05, 16, 12));
    btnCapGeo.scale(1, 1, 0.62);
    const btnBezels = new THREE.InstancedMesh(btnBezelGeo, yokeMat, 2);
    const btnCaps = new THREE.InstancedMesh(btnCapGeo, coralButtonMat, 2);
    [-1, 1].forEach((side, i) => {
        dummy.position.set(side * 0.372, -0.46, 0.51);
        dummy.rotation.set(0, side * 0.42, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        btnBezels.setMatrixAt(i, dummy.matrix);
        dummy.position.set(side * 0.38, -0.46, 0.526);
        dummy.rotation.set(0, side * 0.42, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        btnCaps.setMatrixAt(i, dummy.matrix);
    });
    btnBezels.instanceMatrix.needsUpdate = true;
    btnCaps.instanceMatrix.needsUpdate = true;
    btnBezels.computeBoundingSphere();
    btnCaps.computeBoundingSphere();
    bodyGroup.add(btnBezels, btnCaps);
    // ===========================================================================
    // 6. FLUSH ZERO-GAP HEADSET GEOMETRY (MATCHING CLOSE-UP CROCHET REFERENCE!)
    //    - Chunky knitted headband plugs cleanly into the TOP crown of each earcup
    //    - Solid closed-back cream earpad pressed deeply into mic capsule sides
    //    - Solid two-tone blue knitted dome seated flush on outer face of earpad
    //    - Flush curved concentric coiled-spiral crochet disc (ZERO floating ring!)
    // ===========================================================================
    // A) Analytical Elliptical Denim-Navy Headband Arch seated over Kuro's fluffy crown & into each earcup dome
    const bandArchA = 0.882;
    const bandArchB = 0.712;
    const bandArchYc = 0.35;
    const bandControlPoints = [];
    const bandArchSamples = 16;
    for (let i = 0; i <= bandArchSamples; i++) {
        const theta = (i / bandArchSamples) * Math.PI;
        bandControlPoints.push(new THREE.Vector3(-bandArchA * Math.cos(theta), bandArchYc + bandArchB * Math.sin(theta), 0.0));
    }
    const bandCurve = new THREE.CatmullRomCurve3(bandControlPoints);
    const bandGeo = trackGeo(new THREE.TubeGeometry(bandCurve, 64, 0.092, 16, false));
    bandGeo.scale(1.0, 1.0, 1.72);
    bandGeo.computeVertexNormals();
    ensureUv2(bandGeo);
    const bandMesh = new THREE.Mesh(bandGeo, navyBandMat);
    bandMesh.castShadow = true;
    bandMesh.receiveShadow = true;
    headsetGroup.add(bandMesh);
    // 20-layer GLSL Shell-Texturing soft navy plush fur over headband!
    attachPlushFur(headsetGroup, bandGeo, {
        color: "#27467B",
        rootColor: "#14274A",
        rimColor: "#9AC4FF",
        shellCount: 20,
        furLength: 0.054,
        density: 1.94,
        gravityDroop: 0.014,
        rootAO: 0.5,
        rimStrength: 0.58,
        contactAOMode: 3,
    });
    // Plush navy crown collar cuffs where headband plugs into the top of each blue earcup dome
    const crownCuffGeo = trackGeo(new THREE.CylinderGeometry(0.108, 0.138, 0.115, 22, 4));
    crownCuffGeo.scale(1.0, 1.0, 1.48);
    applyTriplanarScaleUvs(crownCuffGeo, 0.64);
    ensureUv2(crownCuffGeo);
    [-1, 1].forEach((side) => {
        const cuffPos = new THREE.Vector3(side * 0.88, 0.422, 0.0);
        const cuffRot = new THREE.Euler(0, 0, -side * 0.07);
        const cuff = new THREE.Mesh(crownCuffGeo, catEarMat);
        cuff.position.copy(cuffPos);
        cuff.rotation.copy(cuffRot);
        cuff.castShadow = true;
        cuff.receiveShadow = true;
        headsetGroup.add(cuff);
        attachPlushFur(headsetGroup, crownCuffGeo, {
            color: "#27467B",
            rootColor: "#14274A",
            rimColor: "#92BCFA",
            shellCount: 16,
            furLength: 0.042,
            density: 1.92,
            gravityDroop: 0.01,
            rootAO: 0.5,
            rimStrength: 0.48,
            contactAOMode: 0,
        }, cuffPos, cuffRot);
    });
    // Studio-mode only cyan headband spine accent (hidden in Plush mode)
    const spinePts = bandCurve.getPoints(18).slice(4, 15).map((p) => {
        const dir = p.clone().sub(new THREE.Vector3(0, 0.25, 0)).normalize();
        return p.clone().addScaledVector(dir, 0.068);
    });
    const spineCurve = new THREE.CatmullRomCurve3(spinePts);
    const spineGeo = trackGeo(new THREE.TubeGeometry(spineCurve, 18, 0.022, 6, false));
    spineGeo.scale(1.0, 1.0, 1.35);
    const spineMesh = new THREE.Mesh(spineGeo, earcupAccentMaterial);
    headsetGroup.add(spineMesh);
    // Established Cat-Ear Alignment: seated at earTheta = Math.PI * 0.305 (~55Â°),
    // tilted naturally outward along the elliptical headband normal with concave base
    // anchored strictly to the outer half of the headband (ZERO underside poke-through!)
    const catOuterShape = createCatPointShape();
    const catEarGeo = trackGeo(new THREE.ExtrudeGeometry(catOuterShape, {
        depth: 0.12,
        bevelEnabled: true,
        bevelThickness: 0.036,
        bevelSize: 0.026,
        bevelSegments: 3,
        curveSegments: 10,
    }));
    // Center ONLY X and Z, keeping y = 0 strictly at the concave base anchor!
    catEarGeo.computeBoundingBox();
    if (catEarGeo.boundingBox) {
        const cx = (catEarGeo.boundingBox.min.x + catEarGeo.boundingBox.max.x) * 0.5;
        const cz = (catEarGeo.boundingBox.min.z + catEarGeo.boundingBox.max.z) * 0.5;
        catEarGeo.translate(-cx, 0, -cz);
    }
    applyTriplanarScaleUvs(catEarGeo, 0.64);
    ensureUv2(catEarGeo);
    const catInnerShape = createCatPointShape();
    const catInnerGeo = trackGeo(new THREE.ExtrudeGeometry(catInnerShape, {
        depth: 0.028,
        bevelEnabled: true,
        bevelThickness: 0.01,
        bevelSize: 0.008,
        bevelSegments: 2,
        curveSegments: 8,
    }));
    catInnerGeo.computeBoundingBox();
    if (catInnerGeo.boundingBox) {
        const cx = (catInnerGeo.boundingBox.min.x + catInnerGeo.boundingBox.max.x) * 0.5;
        const cz = (catInnerGeo.boundingBox.min.z + catInnerGeo.boundingBox.max.z) * 0.5;
        catInnerGeo.translate(-cx, 0, -cz);
    }
    catInnerGeo.scale(0.56, 0.56, 1.0);
    applyFrontPlanarUvs(catInnerGeo, 0.24, 0.24);
    const earTheta = Math.PI * 0.305;
    [-1, 1].forEach((side) => {
        const archX = side * bandArchA * Math.cos(earTheta);
        const archY = bandArchYc + bandArchB * Math.sin(earTheta);
        const rawNx = (side * Math.cos(earTheta)) / bandArchA;
        const rawNy = Math.sin(earTheta) / bandArchB;
        const nLen = Math.hypot(rawNx, rawNy) || 1;
        const earNx = rawNx / nLen;
        const earNy = rawNy / nLen;
        const earTiltZ = Math.atan2(earNx, earNy);
        const earPivot = new THREE.Group();
        earPivot.name = side === -1 ? "KuroLeftCatEar" : "KuroRightCatEar";
        // Anchor strictly to outer half (+0.048 along outward normal from 0.092 tube centerline)
        earPivot.position.set(archX + earNx * 0.048, archY + earNy * 0.048, -0.004);
        earPivot.rotation.set(0, side * 0.05, -earTiltZ);
        catEarsGroup.add(earPivot);
        const earMesh = new THREE.Mesh(catEarGeo, catEarMat);
        earMesh.castShadow = true;
        earMesh.receiveShadow = true;
        earPivot.add(earMesh);
        attachPlushFur(earPivot, catEarGeo, {
            color: "#27467B",
            rootColor: "#14274A",
            rimColor: "#9AC4FF",
            shellCount: 20,
            furLength: 0.048,
            density: 1.96,
            gravityDroop: 0.011,
            rootAO: 0.49,
            rimStrength: 0.58,
            contactAOMode: 0,
        });
        const innerEarMesh = new THREE.Mesh(catInnerGeo, navyInnerEarMat);
        innerEarMesh.position.set(0, 0.056, 0.088);
        innerEarMesh.receiveShadow = true;
        earPivot.add(innerEarMesh);
    });
    // B) Solid Closed-Back Plump Cream Earpad Cushion (pressed deeply into mic body â€” ZERO air gap!)
    const rawCushionProfile = [
        new THREE.Vector2(0.0, -0.13), // Solid inner seal deeply embedded inside capsule wall
        new THREE.Vector2(0.28, -0.13),
        new THREE.Vector2(0.355, -0.075),
        new THREE.Vector2(0.382, 0.0), // Thick plush knitted donut roll
        new THREE.Vector2(0.372, 0.078),
        new THREE.Vector2(0.315, 0.132),
        new THREE.Vector2(0.18, 0.14),
        new THREE.Vector2(0.0, 0.14), // Solid outer backing so earcup dome seats completely flush
    ];
    const smoothCushionPts = new THREE.SplineCurve(rawCushionProfile).getPoints(22);
    smoothCushionPts[0].x = 0;
    smoothCushionPts[smoothCushionPts.length - 1].x = 0;
    const cushionGeo = trackGeo(new THREE.LatheGeometry(smoothCushionPts, 40, Math.PI, Math.PI * 2));
    // Lathe axis is +Y; scale X (front/back depth) and Z (vertical height after Â±90deg Z rotation)
    cushionGeo.scale(1.14, 1.0, 0.91);
    cushionGeo.computeVertexNormals();
    ensureUv2(cushionGeo);
    // C) Solid Plump Two-Tone Blue Knitted Earcup Dome (pole axis = +Y so top=dark navy, lower=cornflower!)
    const earcupDomeGeo = trackGeo(new THREE.SphereGeometry(0.348, 40, 26, Math.PI * 0.46, Math.PI * 1.08, 0, Math.PI));
    // Dome bulges along +X (thickness 0.74), tall along +Y (1.13), front/back Z (0.91)
    earcupDomeGeo.scale(0.74, 1.13, 0.91);
    earcupDomeGeo.computeVertexNormals();
    ensureUv2(earcupDomeGeo);
    // Solid inner closure disc behind earcup dome so it is 100% solid even from grazing rear angles
    const earcupBackCapGeo = trackGeo(new THREE.CircleGeometry(0.345, 28));
    earcupBackCapGeo.scale(0.91, 1.13, 1.0);
    earcupBackCapGeo.rotateY(-Math.PI / 2);
    // D) Flush Curved Concentric Coiled-Spiral Crochet Outer Disc + Real 3D Raised Spiral Yarn Coils!
    const capRadius = 0.354;
    const capAngle = Math.PI * 0.36;
    const spiralCapGeo = trackGeo(new THREE.SphereGeometry(capRadius, 40, 14, 0, Math.PI * 2, 0, capAngle));
    applyPlanarRadialUvs(spiralCapGeo, capRadius * Math.sin(capAngle));
    // Before rotating apex +Y -> +X: X maps to vertical height, Z maps to front/back depth, Y is dome bulge
    spiralCapGeo.scale(1.13, 0.74, 0.91);
    spiralCapGeo.rotateZ(-Math.PI / 2); // Apex now points squarely along +X, matching earcupDomeGeo!
    spiralCapGeo.computeVertexNormals();
    ensureUv2(spiralCapGeo);
    const spiralCoilGeo = trackGeo(createEarcupSpiralCoilGeo());
    // Studio-mode only metal earcup pivot button (hidden in Plush mode)
    const pivotCapGeo = trackGeo(new THREE.CylinderGeometry(0.064, 0.07, 0.055, 12));
    const pivotsInst = new THREE.InstancedMesh(pivotCapGeo, yokeMat, 2);
    const earcupDomeMeshes = [];
    const spiralCapMeshes = [];
    const spiralCoilMeshes = [];
    [-1, 1].forEach((side, i) => {
        const cupGroup = new THREE.Group();
        cupGroup.name = side === -1 ? "KuroLeftEarcup" : "KuroRightEarcup";
        // Seat cleanly outside the capsule's fluffier cream-white fur flanks with a deep solid inner seal!
        cupGroup.position.set(side * 0.768, 0.075, 0.0);
        cupGroup.rotation.set(0, -side * 0.05, 0);
        headsetGroup.add(cupGroup);
        // 1. Flush Soft Cream-White Plush Earpad Cushion (20-layer GLSL shell fur with inner/outer crease AO!)
        const cushionRot = new THREE.Euler(0, 0, -side * (Math.PI / 2));
        const cushionMesh = new THREE.Mesh(cushionGeo, creamCushionMat);
        cushionMesh.rotation.copy(cushionRot);
        cushionMesh.castShadow = true;
        cushionMesh.receiveShadow = true;
        cupGroup.add(cushionMesh);
        attachPlushFur(cupGroup, cushionGeo, {
            color: "#F6EFE4",
            rootColor: "#CAB8A0",
            rimColor: "#FFFDF9",
            shellCount: 20,
            furLength: 0.056,
            density: 1.9,
            gravityDroop: 0.015,
            rootAO: 0.55,
            rimStrength: 0.6,
            contactAOMode: 2,
        }, undefined, cushionRot);
        // 2. Solid Two-Tone Blue Knitted Dome Housing (embedded 0.06 inside outer face of cream cushion!)
        const domeHolder = new THREE.Group();
        domeHolder.position.set(side * 0.088, 0, 0);
        // Rotate PI around Y for left side so +X points outward (-X) while keeping +Y UP (navy top, cornflower bottom)!
        if (side === -1) {
            domeHolder.rotation.y = Math.PI;
        }
        cupGroup.add(domeHolder);
        const domeMesh = new THREE.Mesh(earcupDomeGeo, earcupTwoToneMat);
        domeMesh.castShadow = true;
        domeMesh.receiveShadow = true;
        const backCapMesh = new THREE.Mesh(earcupBackCapGeo, earcupTwoToneMat);
        backCapMesh.position.set(0.005, 0, 0);
        domeHolder.add(domeMesh, backCapMesh);
        earcupDomeMeshes.push(domeMesh);
        // Subtle blue wool halo shell + 40 real 3D curved cornflower wool micro-fibers per dome!
        attachWoolFuzzShells(domeHolder, earcupDomeGeo, "#70A8E4", 1, 7.5);
        attachWoolFuzzLines(domeHolder, earcupDomeGeo, "#5492D4", "#B2DCFF", 40, 0.015, 0.034, side === -1 ? 80521 : 80522, 0.4);
        // 3. Flush Curved Concentric Coiled-Spiral Crochet Disc + Real 3D Raised Yarn Spiral Coil!
        const spiralMesh = new THREE.Mesh(spiralCapGeo, spiralEarcupMat);
        spiralMesh.position.set(0.006, 0, 0);
        spiralMesh.receiveShadow = true;
        domeHolder.add(spiralMesh);
        spiralCapMeshes.push(spiralMesh);
        const spiralCoilMesh = new THREE.Mesh(spiralCoilGeo, spiralCoilMat);
        spiralCoilMesh.castShadow = true;
        spiralCoilMesh.receiveShadow = true;
        domeHolder.add(spiralCoilMesh);
        spiralCoilMeshes.push(spiralCoilMesh);
        // Studio-mode only metal pivot cap
        const worldPivot = new THREE.Object3D();
        worldPivot.position.set(side * 0.34, 0, 0);
        worldPivot.rotation.set(0, 0, Math.PI / 2);
        cupGroup.add(worldPivot);
        cupGroup.updateMatrixWorld(true);
        pivotsInst.setMatrixAt(i, worldPivot.matrixWorld);
        cupGroup.remove(worldPivot);
    });
    pivotsInst.instanceMatrix.needsUpdate = true;
    pivotsInst.computeBoundingSphere();
    headsetGroup.add(pivotsInst);
    // ===========================================================================
    // 7. WRAPPED LIGHT-GREY COTTON YARN U-YOKE + SNUG STEM (zero metal in Plush!)
    // ===========================================================================
    const yokeCurvePoints = [
        new THREE.Vector3(-0.745, -0.22, 0.0),
        new THREE.Vector3(-0.745, -0.55, 0.0),
        new THREE.Vector3(-0.6, -0.82, 0.0),
        new THREE.Vector3(-0.33, -0.94, 0.0),
        new THREE.Vector3(0.0, -0.965, 0.0),
        new THREE.Vector3(0.33, -0.94, 0.0),
        new THREE.Vector3(0.6, -0.82, 0.0),
        new THREE.Vector3(0.745, -0.55, 0.0),
        new THREE.Vector3(0.745, -0.22, 0.0),
    ];
    const yokeCurve = new THREE.CatmullRomCurve3(yokeCurvePoints);
    const yokeTubeGeo = trackGeo(new THREE.TubeGeometry(yokeCurve, 36, 0.058, 12, false));
    const yokeMesh = new THREE.Mesh(yokeTubeGeo, yokeMat);
    yokeMesh.castShadow = true;
    yokeMesh.receiveShadow = true;
    yokeGroup.add(yokeMesh);
    const bossGeo = trackGeo(new THREE.CylinderGeometry(0.07, 0.07, 0.14, 14));
    bossGeo.rotateZ(Math.PI / 2);
    const bossesInst = new THREE.InstancedMesh(bossGeo, yokeMat, 2);
    [-1, 1].forEach((side, i) => {
        dummy.position.set(side * 0.7, -0.23, 0.0);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        bossesInst.setMatrixAt(i, dummy.matrix);
    });
    bossesInst.instanceMatrix.needsUpdate = true;
    bossesInst.computeBoundingSphere();
    yokeGroup.add(bossesInst);
    const stemGeo = trackGeo(new THREE.CylinderGeometry(0.092, 0.115, 0.18, 16));
    const stemMesh = new THREE.Mesh(stemGeo, yokeMat);
    stemMesh.position.set(0, -1.045, 0.0);
    stemMesh.castShadow = true;
    stemMesh.receiveShadow = true;
    yokeGroup.add(stemMesh);
    // ===========================================================================
    // 8. SNUG PLUSH GOLDEN-MUSTARD FLEECE BASE RING + CONTACT SHADOW
    // ===========================================================================
    // Seated directly beneath the wrapped-cotton stem so it never detaches or clips awkwardly
    haloGroup.position.set(0, -1.145, 0.0);
    const haloRingGeo = trackGeo(new THREE.TorusGeometry(0.54, 0.068, 16, 42));
    const haloRingMesh = new THREE.Mesh(haloRingGeo, haloMaterial);
    haloRingMesh.rotation.x = Math.PI * 0.455;
    haloRingMesh.castShadow = true;
    haloRingMesh.receiveShadow = true;
    haloGroup.add(haloRingMesh);
    // 18-layer velvety plush golden-mustard fleece fur over the base ring!
    attachPlushFur(haloGroup, haloRingGeo, {
        color: "#EBC570",
        rootColor: "#B38532",
        rimColor: "#FFF6D6",
        shellCount: 18,
        furLength: 0.044,
        density: 2.02,
        gravityDroop: 0.01,
        rootAO: 0.54,
        rimStrength: 0.56,
        contactAOMode: 0,
    }, undefined, new THREE.Euler(Math.PI * 0.455, 0, 0), new THREE.Vector3(1, 1, 1.36));
    const haloGlowDiscGeo = trackGeo(new THREE.PlaneGeometry(1.82, 0.7));
    const haloGlowDisc = new THREE.Mesh(haloGlowDiscGeo, haloUnderGlowMaterial);
    haloGlowDisc.position.set(0, 0.02, -0.18);
    haloGroup.add(haloGlowDisc);
    const contactShadowGeo = trackGeo(new THREE.PlaneGeometry(2.05, 0.72));
    const contactShadowMesh = new THREE.Mesh(contactShadowGeo, contactShadowMat);
    contactShadowMesh.position.set(0, -0.15, -0.1);
    haloGroup.add(contactShadowMesh);
    // ===========================================================================
    // 9. OPTIONAL ORBITING WARM SPARKS
    // ===========================================================================
    const sparkGeo = trackGeo(new THREE.OctahedronGeometry(0.034, 0));
    const sparkCount = 8;
    const sparksInst = new THREE.InstancedMesh(sparkGeo, sparkMaterial, sparkCount);
    for (let i = 0; i < sparkCount; i++) {
        const angle = (i / sparkCount) * Math.PI * 2;
        const radius = 1.24 + (i % 2) * 0.18;
        const y = Math.sin(angle * 2) * 0.48 + 0.12;
        dummy.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius * 0.7);
        dummy.rotation.set(angle, angle * 0.7, 0);
        dummy.scale.setScalar(i % 2 === 0 ? 1.1 : 0.75);
        dummy.updateMatrix();
        sparksInst.setMatrixAt(i, dummy.matrix);
    }
    sparksInst.instanceMatrix.needsUpdate = true;
    sparksInst.computeBoundingSphere();
    sparksGroup.add(sparksInst);
    // ===========================================================================
    // LIVE SWITCHER: Authentic 1024px Amigurumi Plush Crochet vs Original Studio
    // ===========================================================================
    const setFinishMode = (mode) => {
        const isPlush = mode === "plush";
        plushGrilleGroup.visible = isPlush;
        studioGrilleGroup.visible = !isPlush;
        seamMesh.visible = isPlush;
        collarMesh.visible = !isPlush;
        btnBezels.visible = !isPlush;
        pivotsInst.visible = !isPlush;
        spineMesh.visible = !isPlush;
        bezelMesh.visible = !isPlush;
        plushVisorFrameGroup.visible = isPlush;
        spiralCapMeshes.forEach((m) => {
            m.visible = isPlush;
        });
        spiralCoilMeshes.forEach((m) => {
            m.visible = isPlush;
        });
        woolFuzzObjects.forEach((obj) => {
            obj.visible = isPlush;
        });
        if (isPlush) {
            // 1. Solid inner shadow-casting core under the 24-layer GLSL fluffy cream-white plush fur shells
            bodyShellMat.color.set("#D3C3AE");
            bodyShellMat.map = null;
            bodyShellMat.bumpMap = null;
            bodyShellMat.bumpScale = 0;
            bodyShellMat.normalMap = null;
            bodyShellMat.roughnessMap = null;
            bodyShellMat.aoMap = null;
            bodyShellMat.displacementMap = null;
            bodyShellMat.displacementScale = 0;
            bodyShellMat.displacementBias = 0;
            bodyShellMat.roughness = 0.98;
            bodyShellMat.metalness = 0.0;
            bodyShellMat.clearcoat = 0.0;
            bodyShellMat.sheen = 0.22;
            bodyShellMat.sheenRoughness = 0.92;
            bodyShellMat.sheenColor.set("#F8F1E4");
            bodyShellMat.envMapIntensity = 0.08;
            bodyShellMat.needsUpdate = true;
            // 2. Slim 3D braided cream yarn visor rope border (handcrafted crochet accent framing the felt screen!)
            visorRopeMat.color.set(creamRopeCrochet ? "#FFFFFF" : "#EAE0CC");
            visorRopeMat.map = creamRopeCrochet?.albedo ?? null;
            visorRopeMat.bumpMap = creamRopeCrochet?.bump ?? null;
            visorRopeMat.bumpScale = 0.016;
            visorRopeMat.normalMap = creamRopeCrochet?.normal ?? null;
            visorRopeMat.normalScale.set(0.96, 0.96);
            visorRopeMat.roughnessMap = creamRopeCrochet?.roughness ?? null;
            visorRopeMat.aoMap = creamRopeCrochet?.ao ?? null;
            visorRopeMat.aoMapIntensity = 0.34;
            visorRopeMat.roughness = 0.94;
            visorRopeMat.metalness = 0.0;
            visorRopeMat.sheen = 0.42;
            visorRopeMat.sheenRoughness = 0.86;
            visorRopeMat.envMapIntensity = 0.2;
            visorRopeMat.needsUpdate = true;
            // 2b. Raised 3D turquoise/sky-cyan earcup spiral yarn coils
            spiralCoilMat.color.set(cyanSpiralYarnCrochet ? "#FFFFFF" : "#2BBCE0");
            spiralCoilMat.map = cyanSpiralYarnCrochet?.albedo ?? null;
            spiralCoilMat.bumpMap = cyanSpiralYarnCrochet?.bump ?? null;
            spiralCoilMat.bumpScale = 0.016;
            spiralCoilMat.normalMap = cyanSpiralYarnCrochet?.normal ?? null;
            spiralCoilMat.normalScale.set(0.96, 0.96);
            spiralCoilMat.roughnessMap = cyanSpiralYarnCrochet?.roughness ?? null;
            spiralCoilMat.aoMap = cyanSpiralYarnCrochet?.ao ?? null;
            spiralCoilMat.aoMapIntensity = 0.34;
            spiralCoilMat.roughness = 0.94;
            spiralCoilMat.metalness = 0.0;
            spiralCoilMat.sheen = 0.36;
            spiralCoilMat.sheenRoughness = 0.86;
            spiralCoilMat.envMapIntensity = 0.2;
            spiralCoilMat.needsUpdate = true;
            // 3. Fuzzy speckled dark charcoal wool felt visor & EQ patch (roughness: 1.0)
            darkRecessMat.color.set(charcoalFelt ? "#FFFFFF" : "#1E2126");
            darkRecessMat.map = charcoalFelt?.albedo ?? null;
            darkRecessMat.bumpMap = charcoalFelt?.bump ?? null;
            darkRecessMat.bumpScale = 0.02;
            darkRecessMat.normalMap = charcoalFelt?.normal ?? null;
            darkRecessMat.normalScale.set(0.82, 0.82);
            darkRecessMat.roughness = 1.0;
            darkRecessMat.metalness = 0.0;
            darkRecessMat.sheen = 0.14;
            darkRecessMat.sheenRoughness = 0.98;
            darkRecessMat.envMapIntensity = 0.04;
            darkRecessMat.needsUpdate = true;
            // 4. Satin-stitched dark-navy side cheek dashes & 3D braided waist cord
            stitchedYarnDashMat.color.set(navySatinStitch ? "#FFFFFF" : "#1D335B");
            stitchedYarnDashMat.map = navySatinStitch?.albedo ?? null;
            stitchedYarnDashMat.bumpMap = navySatinStitch?.bump ?? null;
            stitchedYarnDashMat.bumpScale = 0.02;
            stitchedYarnDashMat.normalMap = navySatinStitch?.normal ?? null;
            stitchedYarnDashMat.normalScale.set(0.92, 0.92);
            stitchedYarnDashMat.roughness = 0.92;
            stitchedYarnDashMat.metalness = 0.0;
            stitchedYarnDashMat.sheen = 0.26;
            stitchedYarnDashMat.needsUpdate = true;
            // 5. Solid matte root core under the 16-layer navy headband plush fur shells
            navyBandMat.color.set("#182C54");
            navyBandMat.map = null;
            navyBandMat.bumpMap = null;
            navyBandMat.bumpScale = 0;
            navyBandMat.normalMap = null;
            navyBandMat.roughnessMap = null;
            navyBandMat.aoMap = null;
            navyBandMat.displacementMap = null;
            navyBandMat.displacementScale = 0;
            navyBandMat.displacementBias = 0;
            navyBandMat.roughness = 0.98;
            navyBandMat.metalness = 0.0;
            navyBandMat.sheen = 0.18;
            navyBandMat.sheenRoughness = 0.92;
            navyBandMat.envMapIntensity = 0.08;
            navyBandMat.needsUpdate = true;
            // 5b. Solid matte root core under the 16-layer navy cat-ear & cuff plush fur shells
            catEarMat.color.set("#182C54");
            catEarMat.map = null;
            catEarMat.bumpMap = null;
            catEarMat.bumpScale = 0;
            catEarMat.normalMap = null;
            catEarMat.roughnessMap = null;
            catEarMat.aoMap = null;
            catEarMat.displacementMap = null;
            catEarMat.displacementScale = 0;
            catEarMat.displacementBias = 0;
            catEarMat.roughness = 0.98;
            catEarMat.metalness = 0.0;
            catEarMat.sheen = 0.18;
            catEarMat.sheenRoughness = 0.92;
            catEarMat.envMapIntensity = 0.08;
            catEarMat.needsUpdate = true;
            // 6. Matte dark-navy wool felt inner cat-ear triangles
            navyInnerEarMat.color.set(navyFelt ? "#FFFFFF" : "#1B2D52");
            navyInnerEarMat.map = navyFelt?.albedo ?? null;
            navyInnerEarMat.bumpMap = navyFelt?.bump ?? null;
            navyInnerEarMat.bumpScale = 0.016;
            navyInnerEarMat.normalMap = navyFelt?.normal ?? null;
            navyInnerEarMat.roughness = 1.0;
            navyInnerEarMat.metalness = 0.0;
            navyInnerEarMat.sheen = 0.14;
            navyInnerEarMat.needsUpdate = true;
            // 7. Handcrafted two-tone blue knitted earcup dome accent (fine 34x34 single-split gauge!)
            earcupTwoToneMat.color.set(twoToneEarcupCrochet ? "#FFFFFF" : "#2D5B9E");
            earcupTwoToneMat.map = twoToneEarcupCrochet?.albedo ?? null;
            earcupTwoToneMat.bumpMap = twoToneEarcupCrochet?.bump ?? null;
            earcupTwoToneMat.bumpScale = 0.018;
            earcupTwoToneMat.normalMap = twoToneEarcupCrochet?.normal ?? null;
            earcupTwoToneMat.normalScale.set(1.02, 1.02);
            earcupTwoToneMat.roughnessMap = twoToneEarcupCrochet?.roughness ?? null;
            earcupTwoToneMat.aoMap = twoToneEarcupCrochet?.ao ?? null;
            earcupTwoToneMat.aoMapIntensity = 0.36;
            earcupTwoToneMat.displacementMap = twoToneEarcupCrochet?.displacement ?? null;
            earcupTwoToneMat.displacementScale = 0.0065;
            earcupTwoToneMat.displacementBias = -0.0032;
            earcupTwoToneMat.roughness = 0.94;
            earcupTwoToneMat.metalness = 0.0;
            earcupTwoToneMat.clearcoat = 0.0;
            earcupTwoToneMat.sheen = 0.38;
            earcupTwoToneMat.sheenRoughness = 0.86;
            earcupTwoToneMat.envMapIntensity = 0.22;
            earcupTwoToneMat.needsUpdate = true;
            // 8. Flush curved concentric coiled-spiral crochet earcup backing disc
            spiralEarcupMat.color.set(spiralEarcup ? "#FFFFFF" : "#2BB3D4");
            spiralEarcupMat.map = spiralEarcup?.albedo ?? null;
            spiralEarcupMat.bumpMap = spiralEarcup?.bump ?? null;
            spiralEarcupMat.bumpScale = 0.018;
            spiralEarcupMat.normalMap = spiralEarcup?.normal ?? null;
            spiralEarcupMat.normalScale.set(1.0, 1.0);
            spiralEarcupMat.roughnessMap = spiralEarcup?.roughness ?? null;
            spiralEarcupMat.displacementMap = spiralEarcup?.displacement ?? null;
            spiralEarcupMat.displacementScale = 0.0045;
            spiralEarcupMat.displacementBias = -0.0022;
            spiralEarcupMat.roughness = 0.94;
            spiralEarcupMat.metalness = 0.0;
            spiralEarcupMat.sheen = 0.36;
            spiralEarcupMat.envMapIntensity = 0.22;
            spiralEarcupMat.needsUpdate = true;
            // 9. Solid matte root core under the 20-layer cream-white earpad plush fur shells
            creamCushionMat.color.set("#D8CBB8");
            creamCushionMat.map = null;
            creamCushionMat.bumpMap = null;
            creamCushionMat.bumpScale = 0;
            creamCushionMat.normalMap = null;
            creamCushionMat.roughnessMap = null;
            creamCushionMat.aoMap = null;
            creamCushionMat.displacementMap = null;
            creamCushionMat.displacementScale = 0;
            creamCushionMat.displacementBias = 0;
            creamCushionMat.roughness = 0.98;
            creamCushionMat.metalness = 0.0;
            creamCushionMat.sheen = 0.2;
            creamCushionMat.envMapIntensity = 0.08;
            creamCushionMat.needsUpdate = true;
            // 10. Radial coiled orange-coral yarn knots (#D9632B)
            coralButtonMat.color.set(coralKnot ? "#FFFFFF" : "#D9632B");
            coralButtonMat.map = coralKnot?.albedo ?? null;
            coralButtonMat.bumpMap = coralKnot?.bump ?? null;
            coralButtonMat.bumpScale = 0.03;
            coralButtonMat.normalMap = coralKnot?.normal ?? null;
            coralButtonMat.normalScale.set(1.12, 1.12);
            coralButtonMat.roughness = 0.92;
            coralButtonMat.metalness = 0.0;
            coralButtonMat.sheen = 0.28;
            coralButtonMat.needsUpdate = true;
            // 11. Tightly wound warm-grey cotton yarn U-yoke & stem
            yokeMat.color.set(wrappedCotton ? "#D0D4D8" : "#8B98A6");
            yokeMat.map = wrappedCotton?.albedo ?? null;
            yokeMat.bumpMap = wrappedCotton?.bump ?? null;
            yokeMat.bumpScale = 0.034;
            yokeMat.normalMap = wrappedCotton?.normal ?? null;
            yokeMat.normalScale.set(1.22, 1.22);
            yokeMat.roughnessMap = wrappedCotton?.roughness ?? null;
            yokeMat.roughness = 0.95;
            yokeMat.metalness = 0.0;
            yokeMat.sheen = 0.24;
            yokeMat.envMapIntensity = 0.12;
            yokeMat.needsUpdate = true;
            // 12. Solid matte root core under the 14-layer velvety golden-mustard plush fleece base ring
            haloMaterial.color.set("#B88938");
            haloMaterial.map = null;
            haloMaterial.bumpMap = null;
            haloMaterial.bumpScale = 0;
            haloMaterial.emissive.set("#5E4112");
            haloMaterial.emissiveIntensity = 0.0;
            haloMaterial.roughness = 0.98;
            haloMaterial.metalness = 0.0;
            haloMaterial.sheen = 0.24;
            haloMaterial.sheenRoughness = 0.9;
            haloMaterial.envMapIntensity = 0.08;
            haloMaterial.needsUpdate = true;
            haloRingMesh.scale.set(1, 1, 1.36);
            // 13. Soft matte horizontal satin-stitch embroidered cyan eyes, smile & EQ bars
            eyeMaterial.color.set(cyanSatinStitch ? "#FFFFFF" : "#32C5E9");
            eyeMaterial.map = cyanSatinStitch?.albedo ?? null;
            eyeMaterial.bumpMap = cyanSatinStitch?.bump ?? null;
            eyeMaterial.bumpScale = 0.024;
            eyeMaterial.normalMap = cyanSatinStitch?.normal ?? null;
            eyeMaterial.normalScale.set(1.05, 1.05);
            eyeMaterial.emissive.set("#199EC4");
            eyeMaterial.emissiveIntensity = 0.09;
            eyeMaterial.roughness = 0.88;
            eyeMaterial.metalness = 0.0;
            eyeMaterial.toneMapped = true;
            eyeMaterial.needsUpdate = true;
            eyeOuterRingMat.color.set("#168EB0");
            eyeOuterRingMat.emissive.set("#0E5D75");
            eyeOuterRingMat.emissiveIntensity = 0.07;
            eyeOuterRingMat.roughness = 0.9;
            eyeOuterRingMat.needsUpdate = true;
            eyeCatchlightMat.color.set("#E8F8FE");
            eyeCatchlightMat.emissive.set("#B8E4F2");
            eyeCatchlightMat.emissiveIntensity = 0.06;
            eyeCatchlightMat.roughness = 0.88;
            eyeCatchlightMat.needsUpdate = true;
            eyeGlowMaterial.opacity = 0.0;
            smileGlowMaterial.opacity = 0.0;
            smileMaterial.color.set(cyanSatinStitch ? "#FFFFFF" : "#32C5E9");
            smileMaterial.map = cyanSatinStitch?.albedo ?? null;
            smileMaterial.bumpMap = cyanSatinStitch?.bump ?? null;
            smileMaterial.bumpScale = 0.024;
            smileMaterial.normalMap = cyanSatinStitch?.normal ?? null;
            smileMaterial.normalScale.set(1.05, 1.05);
            smileMaterial.emissive.set("#199EC4");
            smileMaterial.emissiveIntensity = 0.08;
            smileMaterial.roughness = 0.88;
            smileMaterial.metalness = 0.0;
            smileMaterial.toneMapped = true;
            smileMaterial.needsUpdate = true;
            eqBarMaterial.color.set(cyanSatinStitch ? "#FFFFFF" : "#32C5E9");
            eqBarMaterial.map = cyanSatinStitch?.albedo ?? null;
            eqBarMaterial.bumpMap = cyanSatinStitch?.bump ?? null;
            eqBarMaterial.bumpScale = 0.02;
            eqBarMaterial.emissive.set("#199EC4");
            eqBarMaterial.emissiveIntensity = 0.08;
            eqBarMaterial.roughness = 0.88;
            eqBarMaterial.toneMapped = true;
            eqBarMaterial.needsUpdate = true;
            earcupDomeMeshes.forEach((m) => {
                m.material = earcupTwoToneMat;
            });
        }
        else {
            // Original Studio brushed silver-blue metal + glossy cobalt earcups + glowing cyan LEDs
            bodyShellMat.color.set("#C9D9E8");
            bodyShellMat.map = null;
            bodyShellMat.bumpMap = brushedTex ?? null;
            bodyShellMat.bumpScale = 0.004;
            bodyShellMat.normalMap = null;
            bodyShellMat.roughnessMap = null;
            bodyShellMat.aoMap = null;
            bodyShellMat.displacementMap = null;
            bodyShellMat.displacementScale = 0;
            bodyShellMat.roughness = 0.28;
            bodyShellMat.metalness = 0.72;
            bodyShellMat.clearcoat = 0.32;
            bodyShellMat.clearcoatRoughness = 0.24;
            bodyShellMat.sheen = 0;
            bodyShellMat.envMapIntensity = 1.15;
            bodyShellMat.needsUpdate = true;
            bezelMat.color.set("#DCE7F2");
            bezelMat.map = null;
            bezelMat.bumpMap = null;
            bezelMat.normalMap = null;
            bezelMat.roughnessMap = null;
            bezelMat.aoMap = null;
            bezelMat.roughness = 0.22;
            bezelMat.metalness = 0.82;
            bezelMat.sheen = 0;
            bezelMat.envMapIntensity = 1.25;
            bezelMat.needsUpdate = true;
            darkRecessMat.color.set("#101928");
            darkRecessMat.map = null;
            darkRecessMat.bumpMap = null;
            darkRecessMat.normalMap = null;
            darkRecessMat.roughness = 0.54;
            darkRecessMat.metalness = 0.16;
            darkRecessMat.sheen = 0;
            darkRecessMat.envMapIntensity = 0.35;
            darkRecessMat.needsUpdate = true;
            stitchedYarnDashMat.color.set("#1D2A3D");
            stitchedYarnDashMat.map = null;
            stitchedYarnDashMat.bumpMap = null;
            stitchedYarnDashMat.normalMap = null;
            stitchedYarnDashMat.roughness = 0.48;
            stitchedYarnDashMat.metalness = 0.38;
            stitchedYarnDashMat.sheen = 0;
            stitchedYarnDashMat.needsUpdate = true;
            navyBandMat.color.set("#132042");
            navyBandMat.map = null;
            navyBandMat.bumpMap = null;
            navyBandMat.normalMap = null;
            navyBandMat.roughnessMap = null;
            navyBandMat.aoMap = null;
            navyBandMat.displacementMap = null;
            navyBandMat.displacementScale = 0;
            navyBandMat.roughness = 0.46;
            navyBandMat.metalness = 0.2;
            navyBandMat.sheen = 0;
            navyBandMat.needsUpdate = true;
            catEarMat.color.set("#132042");
            catEarMat.map = null;
            catEarMat.bumpMap = null;
            catEarMat.normalMap = null;
            catEarMat.roughnessMap = null;
            catEarMat.aoMap = null;
            catEarMat.displacementMap = null;
            catEarMat.displacementScale = 0;
            catEarMat.roughness = 0.46;
            catEarMat.metalness = 0.2;
            catEarMat.sheen = 0;
            catEarMat.needsUpdate = true;
            navyInnerEarMat.color.set("#0C152B");
            navyInnerEarMat.map = null;
            navyInnerEarMat.bumpMap = null;
            navyInnerEarMat.normalMap = null;
            navyInnerEarMat.roughness = 0.85;
            navyInnerEarMat.needsUpdate = true;
            earcupTwoToneMat.color.set("#1E4ED8");
            earcupTwoToneMat.map = null;
            earcupTwoToneMat.bumpMap = null;
            earcupTwoToneMat.normalMap = null;
            earcupTwoToneMat.roughnessMap = null;
            earcupTwoToneMat.aoMap = null;
            earcupTwoToneMat.displacementMap = null;
            earcupTwoToneMat.displacementScale = 0;
            earcupTwoToneMat.roughness = 0.28;
            earcupTwoToneMat.metalness = 0.22;
            earcupTwoToneMat.clearcoat = 0.52;
            earcupTwoToneMat.sheen = 0;
            earcupTwoToneMat.envMapIntensity = 0.9;
            earcupTwoToneMat.needsUpdate = true;
            creamCushionMat.color.set("#E8D6B5");
            creamCushionMat.map = null;
            creamCushionMat.bumpMap = null;
            creamCushionMat.normalMap = null;
            creamCushionMat.roughnessMap = null;
            creamCushionMat.aoMap = null;
            creamCushionMat.displacementMap = null;
            creamCushionMat.displacementScale = 0;
            creamCushionMat.roughness = 0.78;
            creamCushionMat.sheen = 0;
            creamCushionMat.needsUpdate = true;
            earcupAccentMaterial.color.set("#38E8FF");
            earcupAccentMaterial.emissive.set("#1BD4FA");
            earcupAccentMaterial.emissiveIntensity = 0.85;
            earcupAccentMaterial.roughness = 0.22;
            earcupAccentMaterial.toneMapped = false;
            earcupAccentMaterial.needsUpdate = true;
            coralButtonMat.color.set("#F06449");
            coralButtonMat.map = null;
            coralButtonMat.bumpMap = null;
            coralButtonMat.normalMap = null;
            coralButtonMat.roughness = 0.32;
            coralButtonMat.metalness = 0.08;
            coralButtonMat.sheen = 0;
            coralButtonMat.needsUpdate = true;
            yokeMat.color.set("#7387A0");
            yokeMat.map = null;
            yokeMat.bumpMap = brushedTex ?? null;
            yokeMat.bumpScale = 0.004;
            yokeMat.normalMap = null;
            yokeMat.roughnessMap = null;
            yokeMat.roughness = 0.34;
            yokeMat.metalness = 0.78;
            yokeMat.sheen = 0;
            yokeMat.envMapIntensity = 1.05;
            yokeMat.needsUpdate = true;
            haloMaterial.color.set("#E9A93B");
            haloMaterial.map = null;
            haloMaterial.bumpMap = null;
            haloMaterial.emissive.set("#C97D1E");
            haloMaterial.emissiveIntensity = 0.5;
            haloMaterial.roughness = 0.26;
            haloMaterial.metalness = 0.58;
            haloMaterial.sheen = 0;
            haloMaterial.envMapIntensity = 1.15;
            haloMaterial.needsUpdate = true;
            haloRingMesh.scale.set(1, 1, 0.65);
            eyeMaterial.color.set("#38E8FF");
            eyeMaterial.map = null;
            eyeMaterial.bumpMap = null;
            eyeMaterial.normalMap = null;
            eyeMaterial.emissive.set("#22E4FF");
            eyeMaterial.emissiveIntensity = 0.92;
            eyeMaterial.roughness = 0.18;
            eyeMaterial.toneMapped = false;
            eyeMaterial.needsUpdate = true;
            eyeOuterRingMat.color.set("#00B4DF");
            eyeOuterRingMat.emissive.set("#008EB8");
            eyeOuterRingMat.emissiveIntensity = 0.4;
            eyeOuterRingMat.roughness = 0.22;
            eyeOuterRingMat.needsUpdate = true;
            eyeCatchlightMat.color.set("#FFFFFF");
            eyeCatchlightMat.emissive.set("#DDF7FF");
            eyeCatchlightMat.emissiveIntensity = 0.45;
            eyeCatchlightMat.roughness = 0.2;
            eyeCatchlightMat.needsUpdate = true;
            eyeGlowMaterial.opacity = 0.44;
            smileGlowMaterial.opacity = 0.24;
            smileMaterial.color.set("#38E8FF");
            smileMaterial.map = null;
            smileMaterial.bumpMap = null;
            smileMaterial.normalMap = null;
            smileMaterial.emissive.set("#24E4FF");
            smileMaterial.emissiveIntensity = 0.9;
            smileMaterial.roughness = 0.2;
            smileMaterial.toneMapped = false;
            smileMaterial.needsUpdate = true;
            eqBarMaterial.color.set("#38E8FF");
            eqBarMaterial.map = null;
            eqBarMaterial.bumpMap = null;
            eqBarMaterial.emissive.set("#1EE0FF");
            eqBarMaterial.emissiveIntensity = 0.88;
            eqBarMaterial.roughness = 0.2;
            eqBarMaterial.toneMapped = false;
            eqBarMaterial.needsUpdate = true;
            earcupDomeMeshes.forEach((m) => {
                m.material = earcupTwoToneMat;
            });
        }
    };
    setFinishMode(initialFinishMode);
    const dispose = () => {
        plushFurRigs.forEach((r) => r.dispose());
        disposables.geometries.forEach((g) => g.dispose());
        disposables.materials.forEach((m) => m.dispose());
        disposables.textures.forEach((t) => t.dispose());
    };
    return {
        root,
        micPivot,
        bodyGroup,
        headsetGroup,
        catEarsGroup,
        yokeGroup,
        haloGroup,
        sparksGroup,
        eyesGroup,
        leftEyePivot,
        rightEyePivot,
        leftEyeExpressions,
        rightEyeExpressions,
        smileGroup,
        smileTubeMesh,
        smileGlowMesh,
        eyeMaterial,
        eyeGlowMaterial,
        smileMaterial,
        smileGlowMaterial,
        earcupAccentMaterial,
        haloMaterial,
        haloUnderGlowMaterial,
        eqBarsMesh,
        eqBarBasePositions,
        smileBaseCurvePoints,
        setFinishMode,
        setEyeExpression,
        dispose,
    };
}
