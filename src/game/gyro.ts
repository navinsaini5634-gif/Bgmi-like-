import * as THREE from 'three';
import type { ControlSettings, GyroMode } from './types';

const CONTROLS_STORAGE_KEY = 'bg_zero_controls_v1';

export const DEFAULT_CONTROL_SETTINGS: ControlSettings = {
  cameraSensitivity: 0.85,
  adsSensitivity: 0.75,
  gyroMode: 'off',
  gyroSensitivity: 1.5, // 150% BGMI default — crisp wrist flicks & recoil control
  invertGyroX: false,
  invertGyroY: false,
};

const BASE_RAD_PER_PX = 0.00185;
const DEG_TO_RAD = Math.PI / 180;

// BGMI-calibrated base gain: at 100% (1.0), turning phone 30° pans camera ~66°
const GYRO_BASE_GAIN = 2.2;
const GYRO_QUAT_DEADZONE_RAD = 0.00035; // ~0.02° micro-tremor filter
const GYRO_QUAT_MAX_STEP_RAD = 0.55; // Guard against sudden sensor jump/sleep resume

const GYRO_RATE_DEADZONE_DEG_S = 0.6;
const GYRO_RATE_MAX_DEG_S = 420;

// Preallocated math scratch objects for zero-GC 60-120Hz sensor updates
const _zee = new THREE.Vector3(0, 0, 1);
const _q1 = new THREE.Quaternion(-Math.sqrt(0.5), 0, 0, Math.sqrt(0.5)); // -PI/2 around X
const _q0 = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _qRel = new THREE.Quaternion();
const _relEuler = new THREE.Euler();

export function clampControlSettings(partial?: Partial<ControlSettings> | null): ControlSettings {
  const mode: GyroMode =
    partial?.gyroMode === 'scope' || partial?.gyroMode === 'always' || partial?.gyroMode === 'off'
      ? partial.gyroMode
      : DEFAULT_CONTROL_SETTINGS.gyroMode;

  const cam =
    typeof partial?.cameraSensitivity === 'number' && Number.isFinite(partial.cameraSensitivity)
      ? Math.max(0.3, Math.min(2.0, Math.round(partial.cameraSensitivity * 20) / 20))
      : DEFAULT_CONTROL_SETTINGS.cameraSensitivity;

  const ads =
    typeof partial?.adsSensitivity === 'number' && Number.isFinite(partial.adsSensitivity)
      ? Math.max(0.2, Math.min(2.0, Math.round(partial.adsSensitivity * 20) / 20))
      : DEFAULT_CONTROL_SETTINGS.adsSensitivity;

  const gyroSens =
    typeof partial?.gyroSensitivity === 'number' && Number.isFinite(partial.gyroSensitivity)
      ? Math.max(0.5, Math.min(4.0, Math.round(partial.gyroSensitivity * 20) / 20))
      : DEFAULT_CONTROL_SETTINGS.gyroSensitivity;

  return {
    cameraSensitivity: cam,
    adsSensitivity: ads,
    gyroMode: mode,
    gyroSensitivity: gyroSens,
    invertGyroX: Boolean(partial?.invertGyroX),
    invertGyroY: Boolean(partial?.invertGyroY),
  };
}

export function loadControlSettings(): ControlSettings {
  try {
    const raw = window.localStorage.getItem(CONTROLS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_CONTROL_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<ControlSettings>;
    return clampControlSettings(parsed);
  } catch {
    return { ...DEFAULT_CONTROL_SETTINGS };
  }
}

export function saveControlSettings(settings: ControlSettings): void {
  try {
    window.localStorage.setItem(CONTROLS_STORAGE_KEY, JSON.stringify(clampControlSettings(settings)));
  } catch {
    // Ignore storage errors inside restricted iframes
  }
}

export function isGyroActiveForState(mode: GyroMode, isAds: boolean): boolean {
  if (mode === 'always') return true;
  if (mode === 'scope') return isAds;
  return false;
}

/**
 * Computes BGMI-grade radians-per-pixel sensitivity scaling.
 * While scoped (ADS), sensitivity automatically scales with the active scope FOV
 * so Red Dot, 2x Holo, 6x Sniper, and 8x AWM scopes each feel steady and surgical.
 */
export function computeEffectiveLookScale(params: {
  isAds: boolean;
  currentFov: number;
  baseFov?: number;
  cameraSensitivity: number;
  adsSensitivity: number;
}): number {
  const baseFov = params.baseFov ?? 68;
  if (!params.isAds) {
    return BASE_RAD_PER_PX * params.cameraSensitivity;
  }
  const zoomRatio = Math.max(0.18, Math.min(1.0, params.currentFov / baseFov));
  return BASE_RAD_PER_PX * params.adsSensitivity * zoomRatio;
}

/**
 * Resolves the effective physical screen rotation angle (degrees CW from portrait).
 * When our CSS stage rotates a portrait phone 90° CW into landscape, the user holds the phone
 * turned 90° CCW (earpiece on left, +X edge on top), which matches native landscape-primary (90°).
 */
export function resolveEffectiveScreenAngle(rotatedLandscape: boolean, screenAngle: number): number {
  const normalized = ((Math.round(screenAngle) % 360) + 360) % 360;
  if (rotatedLandscape) {
    return normalized === 180 ? 270 : 90;
  }
  return normalized;
}

/**
 * Converts W3C DeviceOrientationEvent (alpha, beta, gamma in degrees) into a Three.js
 * camera-space Quaternion (local -Z forward, +X right, +Y up) with zero gimbal lock.
 * Works identically upright, tilted 45° on a couch, lying in bed, or in any landscape orientation.
 */
export function computeOrientationQuaternion(
  alphaDeg: number,
  betaDeg: number,
  gammaDeg: number,
  rotatedLandscape: boolean,
  screenAngle: number,
  out: THREE.Quaternion = new THREE.Quaternion(),
): THREE.Quaternion {
  const alpha = alphaDeg * DEG_TO_RAD;
  const beta = betaDeg * DEG_TO_RAD;
  const gamma = gammaDeg * DEG_TO_RAD;
  const orient = resolveEffectiveScreenAngle(rotatedLandscape, screenAngle) * DEG_TO_RAD;

  // Official Three.js DeviceOrientationControls transform:
  // 'YXZ' intrinsic Euler (beta, alpha, -gamma), then -PI/2 around X (back camera), then -orient around Z
  _euler.set(beta, alpha, -gamma, 'YXZ');
  out.setFromEuler(_euler);
  out.multiply(_q1);
  _q0.setFromAxisAngle(_zee, -orient);
  out.multiply(_q0);
  return out;
}

/**
 * Computes frame-to-frame camera-local Yaw and Pitch deltas from two consecutive
 * DeviceOrientation Quaternions (qPrev -> qCurr).
 * - Continuous across 0°/360° compass North (zero jump)
 * - Continuous at any pitch/hold angle (zero gimbal lock)
 * - Returns { dYaw > 0 = look left, dPitch > 0 = look up } matching Three.js camera convention
 */
export function computeGyroQuaternionDelta(params: {
  prevQuat: THREE.Quaternion;
  currQuat: THREE.Quaternion;
  gyroSensitivity: number;
  isAds: boolean;
  currentFov: number;
  baseFov?: number;
  invertX?: boolean;
  invertY?: boolean;
}): { dYaw: number; dPitch: number } {
  _qRel.copy(params.prevQuat).invert().multiply(params.currQuat);
  _relEuler.setFromQuaternion(_qRel, 'YXZ');

  let rawYaw = _relEuler.y;
  let rawPitch = _relEuler.x;

  // Reject sudden discontinuity (e.g. sensor sleep/wake or screen flip)
  if (
    !Number.isFinite(rawYaw) ||
    !Number.isFinite(rawPitch) ||
    Math.abs(rawYaw) > GYRO_QUAT_MAX_STEP_RAD ||
    Math.abs(rawPitch) > GYRO_QUAT_MAX_STEP_RAD
  ) {
    return { dYaw: 0, dPitch: 0 };
  }

  // Micro-tremor deadzone so 6x sniper stays rock-steady when hands are still
  if (Math.abs(rawYaw) < GYRO_QUAT_DEADZONE_RAD) rawYaw = 0;
  if (Math.abs(rawPitch) < GYRO_QUAT_DEADZONE_RAD) rawPitch = 0;

  const baseFov = params.baseFov ?? 68;
  const fovScale = params.isAds
    ? Math.max(0.32, Math.min(0.95, params.currentFov / baseFov))
    : 1.0;

  const gain = GYRO_BASE_GAIN * params.gyroSensitivity * fovScale;
  const signX = params.invertX ? -1 : 1;
  const signY = params.invertY ? -1 : 1;

  const dYaw = rawYaw * gain * signX;
  const dPitch = rawPitch * gain * signY;

  return {
    dYaw: dYaw === 0 ? 0 : dYaw,
    dPitch: dPitch === 0 ? 0 : dPitch,
  };
}

function applyRateDeadzoneAndClamp(val: number): number {
  if (!Number.isFinite(val)) return 0;
  const abs = Math.abs(val);
  if (abs < GYRO_RATE_DEADZONE_DEG_S) return 0;
  const clamped = Math.min(GYRO_RATE_MAX_DEG_S, abs - GYRO_RATE_DEADZONE_DEG_S);
  return Math.sign(val) * clamped;
}

/**
 * Fallback gyro aim from DeviceMotion rotationRate (deg/s) for devices that emit
 * devicemotion without deviceorientation. Uses corrected landscape right-hand-rule axes
 * and blends screen-up/screen-normal so tilted couch/bed grip still turns smoothly.
 */
export function computeGyroAimDelta(params: {
  rateAlpha: number;
  rateBeta: number;
  rateGamma: number;
  dt: number;
  rotatedLandscape: boolean;
  screenAngle: number;
  gyroSensitivity: number;
  isAds: boolean;
  currentFov: number;
  baseFov?: number;
  invertX?: boolean;
  invertY?: boolean;
}): { dYaw: number; dPitch: number } {
  const dt = Math.max(0, Math.min(0.08, params.dt));
  if (dt <= 0) return { dYaw: 0, dPitch: 0 };

  const a = applyRateDeadzoneAndClamp(params.rateAlpha);
  const b = applyRateDeadzoneAndClamp(params.rateBeta);
  const g = applyRateDeadzoneAndClamp(params.rateGamma);

  const effectiveAngle = resolveEffectiveScreenAngle(params.rotatedLandscape, params.screenAngle);

  let yawDegPerSec = 0;
  let pitchDegPerSec = 0;

  if (effectiveAngle === 90) {
    // Landscape-primary (top/earpiece on LEFT, +X edge UP):
    // +beta (around +X up) turns LEFT (+yaw); -gamma (around +Y left) tilts UP (+pitch)
    yawDegPerSec = b + a * 0.35;
    pitchDegPerSec = -g;
  } else if (effectiveAngle === 270) {
    // Landscape-secondary (top/earpiece on RIGHT, -X edge UP):
    yawDegPerSec = -b + a * 0.35;
    pitchDegPerSec = g;
  } else {
    // Upright portrait / tabletop
    yawDegPerSec = g + a * 0.35;
    pitchDegPerSec = b;
  }

  const baseFov = params.baseFov ?? 68;
  const fovScale = params.isAds
    ? Math.max(0.32, Math.min(0.95, params.currentFov / baseFov))
    : 1.0;

  const mult = DEG_TO_RAD * dt * GYRO_BASE_GAIN * params.gyroSensitivity * fovScale;
  const signX = params.invertX ? -1 : 1;
  const signY = params.invertY ? -1 : 1;

  const dYaw = yawDegPerSec * mult * signX;
  const dPitch = pitchDegPerSec * mult * signY;

  return {
    dYaw: dYaw === 0 ? 0 : dYaw,
    dPitch: dPitch === 0 ? 0 : dPitch,
  };
}
