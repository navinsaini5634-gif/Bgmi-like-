import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_CONTROL_SETTINGS,
  clampControlSettings,
  computeEffectiveLookScale,
  computeGyroAimDelta,
  computeGyroQuaternionDelta,
  computeOrientationQuaternion,
  isGyroActiveForState,
  resolveEffectiveScreenAngle,
} from './gyro';

test('gyro mode activation obeys Off, Scope On, and Always On rules', () => {
  assert.equal(isGyroActiveForState('off', false), false);
  assert.equal(isGyroActiveForState('off', true), false);
  assert.equal(isGyroActiveForState('scope', false), false);
  assert.equal(isGyroActiveForState('scope', true), true);
  assert.equal(isGyroActiveForState('always', false), true);
  assert.equal(isGyroActiveForState('always', true), true);
});

test('effective screen angle maps CSS-rotated landscape to 90deg landscape-primary', () => {
  assert.equal(resolveEffectiveScreenAngle(true, 0), 90);
  assert.equal(resolveEffectiveScreenAngle(false, 90), 90);
  assert.equal(resolveEffectiveScreenAngle(false, 270), 270);
  assert.equal(resolveEffectiveScreenAngle(false, -90), 270);
});

test('3D quaternion gyro turns left/right cleanly in CSS-rotated landscape and across 360deg North', () => {
  // Phone held sideways in landscape-primary (earpiece on left, comfortable 60deg tilt: gamma = -60)
  const qCenter = computeOrientationQuaternion(0, 0, -60, true, 0);
  const qTurnLeft = computeOrientationQuaternion(10, 0, -60, true, 0); // CCW from above = turn left
  const qTurnRight = computeOrientationQuaternion(350, 0, -60, true, 0); // CW from above = turn right

  const leftDelta = computeGyroQuaternionDelta({
    prevQuat: qCenter,
    currQuat: qTurnLeft,
    gyroSensitivity: 1.5,
    isAds: false,
    currentFov: 68,
  });
  const rightDelta = computeGyroQuaternionDelta({
    prevQuat: qCenter,
    currQuat: qTurnRight,
    gyroSensitivity: 1.5,
    isAds: false,
    currentFov: 68,
  });

  assert.ok(leftDelta.dYaw > 0.25, `turning phone left must increase yaw (+left), got ${leftDelta.dYaw}`);
  assert.ok(rightDelta.dYaw < -0.25, `turning phone right must decrease yaw (-right), got ${rightDelta.dYaw}`);

  // Crossing compass 359deg -> 1deg (2deg left turn) produces small smooth positive yaw with zero wrap snap
  const q359 = computeOrientationQuaternion(359, 0, -60, true, 0);
  const q1 = computeOrientationQuaternion(1, 0, -60, true, 0);
  const wrapDelta = computeGyroQuaternionDelta({
    prevQuat: q359,
    currQuat: q1,
    gyroSensitivity: 1.0,
    isAds: false,
    currentFov: 68,
  });
  assert.ok(wrapDelta.dYaw > 0.04 && wrapDelta.dYaw < 0.2, `359->1 wrap should be smooth, got ${wrapDelta.dYaw}`);
});

test('3D quaternion gyro tilts pitch up/down accurately in landscape and respects invertX/invertY', () => {
  // In landscape-primary (earpiece on left, upright gamma=-90, flat on table gamma=0):
  // Tilting screen more flat (gamma -70 -> -60) means screen faces MORE UPWARD (top tilts away/down? Let's verify):
  // When held upright at gamma=-90 (looking at horizon), tilting top of phone AWAY from you to aim DOWN moves screen face toward floor,
  // whereas tilting top TOWARD you to aim UP moves screen face toward ceiling (gamma -80 -> -70 -> more horizontal face-up).
  const qStart = computeOrientationQuaternion(0, 0, -80, true, 0);
  const qFaceUp = computeOrientationQuaternion(0, 0, -70, true, 0); // 10 deg more upward tilt

  const upDelta = computeGyroQuaternionDelta({
    prevQuat: qStart,
    currQuat: qFaceUp,
    gyroSensitivity: 1.5,
    isAds: false,
    currentFov: 68,
  });
  const invDelta = computeGyroQuaternionDelta({
    prevQuat: qStart,
    currQuat: qFaceUp,
    gyroSensitivity: 1.5,
    isAds: false,
    currentFov: 68,
    invertX: true,
    invertY: true,
  });

  assert.ok(Math.abs(upDelta.dPitch) > 0.25, `10deg pitch tilt should produce strong responsive pitch delta, got ${upDelta.dPitch}`);
  assert.ok(Math.abs(upDelta.dYaw) < 0.02, `pure pitch tilt should not leak into yaw, got ${upDelta.dYaw}`);
  assert.equal(invDelta.dPitch, -upDelta.dPitch);
});

test('FOV-scaled ADS sensitivity slows down smoothly for 6x and 8x scopes', () => {
  const hip = computeEffectiveLookScale({
    isAds: false,
    currentFov: 68,
    cameraSensitivity: 1.0,
    adsSensitivity: 1.0,
  });
  const holo2x = computeEffectiveLookScale({
    isAds: true,
    currentFov: 44,
    cameraSensitivity: 1.0,
    adsSensitivity: 1.0,
  });
  const scope6x = computeEffectiveLookScale({
    isAds: true,
    currentFov: 18,
    cameraSensitivity: 1.0,
    adsSensitivity: 1.0,
  });

  assert.ok(holo2x < hip, '2x ADS should be steadier than hipfire');
  assert.ok(scope6x < holo2x * 0.5, '6x sniper scope should scale down for precision aim');
});

test('fallback DeviceMotion rotationRate obeys deadzone, landscape sign, and 400% BGMI slider clamp', () => {
  const jitter = computeGyroAimDelta({
    rateAlpha: 0.2,
    rateBeta: 0.3,
    rateGamma: -0.2,
    dt: 0.016,
    rotatedLandscape: true,
    screenAngle: 0,
    gyroSensitivity: 1.5,
    isAds: false,
    currentFov: 68,
  });
  assert.equal(jitter.dYaw, 0);
  assert.equal(jitter.dPitch, 0);

  const turnLeft = computeGyroAimDelta({
    rateAlpha: 0,
    rateBeta: 50,
    rateGamma: -30,
    dt: 0.02,
    rotatedLandscape: true,
    screenAngle: 0,
    gyroSensitivity: 1.5,
    isAds: false,
    currentFov: 68,
  });
  assert.ok(turnLeft.dYaw > 0, 'positive beta around +X up turns camera left (+yaw)');
  assert.ok(turnLeft.dPitch > 0, 'negative gamma around +Y left tilts camera up (+pitch)');

  const clamped = clampControlSettings({
    cameraSensitivity: 99,
    adsSensitivity: -5,
    gyroSensitivity: 10,
    gyroMode: 'scope',
    invertGyroX: true,
  });
  assert.equal(clamped.cameraSensitivity, 2.0);
  assert.equal(clamped.adsSensitivity, 0.2);
  assert.equal(clamped.gyroSensitivity, 4.0);
  assert.equal(clamped.gyroMode, 'scope');
  assert.equal(clamped.invertGyroX, true);
  assert.equal(DEFAULT_CONTROL_SETTINGS.gyroMode, 'off');
});
