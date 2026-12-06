import type {
  DifficultyMode,
  WeaponId,
  WeaponSlotState,
  WeaponSpec,
  ZoneState,
} from './types';

export const WEAPON_CATALOG: Record<WeaponId, WeaponSpec> = {
  m416: {
    id: 'm416',
    name: 'M416',
    caliber: '5.56mm',
    role: 'Tactical Assault Rifle',
    damage: 28,
    headshotMult: 1.95,
    fireRate: 9.6,
    magSize: 30,
    reloadTime: 1.85,
    spreadHip: 0.032,
    spreadAds: 0.007,
    recoilPitch: 0.015,
    recoilYaw: 0.008,
    range: 120,
    auto: true,
    scopeZoom: 44,
    scopeLabel: '2x Holo',
    bulletSpeed: 195,
  },
  kar98k: {
    id: 'kar98k',
    name: 'KAR98K',
    caliber: '7.62mm',
    role: 'Bolt-Action Sniper',
    damage: 78,
    headshotMult: 2.35,
    fireRate: 0.9,
    magSize: 5,
    reloadTime: 2.4,
    spreadHip: 0.055,
    spreadAds: 0.0012,
    recoilPitch: 0.048,
    recoilYaw: 0.01,
    range: 210,
    auto: false,
    scopeZoom: 18,
    scopeLabel: '6x Scope',
    bulletSpeed: 280,
  },
  ump45: {
    id: 'ump45',
    name: 'UMP45',
    caliber: '.45 ACP',
    role: 'Close-Quarters SMG',
    damage: 24,
    headshotMult: 1.75,
    fireRate: 11.2,
    magSize: 25,
    reloadTime: 1.5,
    spreadHip: 0.022,
    spreadAds: 0.01,
    recoilPitch: 0.011,
    recoilYaw: 0.007,
    range: 85,
    auto: true,
    scopeZoom: 50,
    scopeLabel: 'Red Dot',
    bulletSpeed: 165,
  },
  awm: {
    id: 'awm',
    name: 'AWM',
    caliber: '.300 Mag',
    role: 'Airdrop Anti-Materiel Sniper',
    damage: 118,
    headshotMult: 2.5,
    fireRate: 0.82,
    magSize: 5,
    reloadTime: 2.5,
    spreadHip: 0.05,
    spreadAds: 0.0006,
    recoilPitch: 0.056,
    recoilYaw: 0.009,
    range: 240,
    auto: false,
    scopeZoom: 14,
    scopeLabel: '8x Scope',
    bulletSpeed: 320,
  },
};

export function createStartingLoadout(): WeaponSlotState[] {
  return [
    { weaponId: 'm416', mag: 30, reserve: 150 },
    { weaponId: 'kar98k', mag: 5, reserve: 25 },
    { weaponId: 'ump45', mag: 25, reserve: 100 },
  ];
}

const HELMET_REDUCTION: Record<0 | 1 | 2 | 3, number> = {
  0: 0,
  1: 0.24,
  2: 0.38,
  3: 0.52,
};

const VEST_REDUCTION: Record<0 | 1 | 2 | 3, number> = {
  0: 0,
  1: 0.22,
  2: 0.36,
  3: 0.48,
};

export function computeBulletDamage(params: {
  weaponId: WeaponId;
  distance: number;
  headshot: boolean;
  helmetLevel: 0 | 1 | 2 | 3;
  vestLevel: 0 | 1 | 2 | 3;
}): number {
  const spec = WEAPON_CATALOG[params.weaponId];
  let dmg = spec.damage;

  if (params.headshot) {
    dmg *= spec.headshotMult;
    dmg *= 1 - HELMET_REDUCTION[params.helmetLevel];
  } else {
    dmg *= 1 - VEST_REDUCTION[params.vestLevel];
  }

  // Gentle distance dropoff beyond 65% of effective range
  const dropStart = spec.range * 0.65;
  if (params.distance > dropStart) {
    const over = Math.min(1, (params.distance - dropStart) / (spec.range * 0.7));
    dmg *= 1 - over * 0.35;
  }

  return Math.max(4, Math.round(dmg));
}

export function computeBotHitChance(params: {
  archetype: 'rusher' | 'sniper' | 'rifleman' | 'juggernaut';
  distance: number;
  isPlayerCrouching: boolean;
  isPlayerMoving: boolean;
  difficulty: DifficultyMode;
}): number {
  const baseHit =
    params.archetype === 'sniper'
      ? 0.27
      : params.archetype === 'juggernaut'
        ? 0.21
        : params.archetype === 'rusher'
          ? 0.17
          : 0.19;
  const diffMult = params.difficulty === 'intense' ? 1.18 : 1.0;
  const distFactor = Math.max(0.25, 1 - params.distance / 95);
  const crouchFactor = params.isPlayerCrouching ? 0.74 : 1.0;
  const moveFactor = params.isPlayerMoving ? 0.72 : 1.0;
  return Math.max(0.05, Math.min(0.45, baseHit * distFactor * crouchFactor * moveFactor * diffMult));
}

export function computeBotPlayerDamage(params: {
  weaponId: WeaponId;
  distance: number;
  helmetLevel: 0 | 1 | 2 | 3;
  vestLevel: 0 | 1 | 2 | 3;
  difficulty: DifficultyMode;
}): number {
  const raw = computeBulletDamage({
    weaponId: params.weaponId,
    distance: params.distance,
    headshot: false,
    helmetLevel: params.helmetLevel,
    vestLevel: params.vestLevel,
  });
  const scale = params.difficulty === 'intense' ? 0.3 : 0.22;
  const maxPerHit = params.weaponId === 'kar98k' || params.weaponId === 'awm' ? 16 : 10;
  return Math.max(3, Math.min(maxPerHit, Math.round(raw * scale)));
}

export function performReload(slot: WeaponSlotState): WeaponSlotState {
  const spec = WEAPON_CATALOG[slot.weaponId];
  const needed = Math.max(0, spec.magSize - slot.mag);
  if (needed === 0 || slot.reserve <= 0) return slot;
  const loaded = Math.min(needed, slot.reserve);
  return {
    ...slot,
    mag: slot.mag + loaded,
    reserve: slot.reserve - loaded,
  };
}

interface ZonePhaseConfig {
  waitSec: number;
  shrinkSec: number;
  targetRadius: number;
  dps: number;
}

const ZONE_PHASES: ZonePhaseConfig[] = [
  { waitSec: 18, shrinkSec: 26, targetRadius: 62, dps: 2.5 },
  { waitSec: 15, shrinkSec: 22, targetRadius: 34, dps: 5.0 },
  { waitSec: 12, shrinkSec: 20, targetRadius: 14, dps: 8.5 },
  { waitSec: 10, shrinkSec: 18, targetRadius: 2, dps: 13.0 },
];

export function createInitialZone(seedOffsetX = 0, seedOffsetZ = 0): ZoneState {
  const first = ZONE_PHASES[0];
  return {
    phase: 1,
    maxPhases: ZONE_PHASES.length,
    status: 'waiting',
    timeRemaining: first.waitSec,
    blueCenterX: 0,
    blueCenterZ: 0,
    blueRadius: 106,
    safeCenterX: Math.max(-24, Math.min(24, seedOffsetX)),
    safeCenterZ: Math.max(-24, Math.min(24, seedOffsetZ)),
    safeRadius: first.targetRadius,
    dps: first.dps,
  };
}

export function stepZone(zone: ZoneState, dt: number, difficulty: DifficultyMode = 'classic'): ZoneState {
  const speedMult = difficulty === 'intense' ? 1.25 : 1.0;
  const effDt = dt * speedMult;

  if (zone.status === 'final') {
    return zone;
  }

  const cfg = ZONE_PHASES[Math.min(zone.phase - 1, ZONE_PHASES.length - 1)];

  if (zone.status === 'waiting') {
    const nextTime = zone.timeRemaining - effDt;
    if (nextTime <= 0) {
      return {
        ...zone,
        status: 'shrinking',
        timeRemaining: cfg.shrinkSec,
      };
    }
    return { ...zone, timeRemaining: nextTime };
  }

  // Shrinking state
  const prevTime = Math.max(0.001, zone.timeRemaining);
  const nextTime = Math.max(0, zone.timeRemaining - effDt);
  const frac = Math.min(1, effDt / prevTime);

  const nextBlueX = zone.blueCenterX + (zone.safeCenterX - zone.blueCenterX) * frac;
  const nextBlueZ = zone.blueCenterZ + (zone.safeCenterZ - zone.blueCenterZ) * frac;
  const nextBlueR = zone.blueRadius + (zone.safeRadius - zone.blueRadius) * frac;

  if (nextTime <= 0) {
    if (zone.phase >= ZONE_PHASES.length) {
      return {
        ...zone,
        status: 'final',
        timeRemaining: 0,
        blueCenterX: zone.safeCenterX,
        blueCenterZ: zone.safeCenterZ,
        blueRadius: zone.safeRadius,
      };
    }
    const nextPhase = zone.phase + 1;
    const nextCfg = ZONE_PHASES[nextPhase - 1];
    // Shift next safe center slightly within current safe ring
    const shiftAngle = nextPhase * 2.15;
    const shiftMag = Math.max(0, (zone.safeRadius - nextCfg.targetRadius) * 0.35);
    return {
      ...zone,
      phase: nextPhase,
      status: 'waiting',
      timeRemaining: nextCfg.waitSec,
      blueCenterX: zone.safeCenterX,
      blueCenterZ: zone.safeCenterZ,
      blueRadius: zone.safeRadius,
      safeCenterX: zone.safeCenterX + Math.cos(shiftAngle) * shiftMag,
      safeCenterZ: zone.safeCenterZ + Math.sin(shiftAngle) * shiftMag,
      safeRadius: nextCfg.targetRadius,
      dps: nextCfg.dps,
    };
  }

  return {
    ...zone,
    timeRemaining: nextTime,
    blueCenterX: nextBlueX,
    blueCenterZ: nextBlueZ,
    blueRadius: nextBlueR,
  };
}

export function isOutsideZone(x: number, z: number, zone: ZoneState): boolean {
  const dist = Math.hypot(x - zone.blueCenterX, z - zone.blueCenterZ);
  return dist > zone.blueRadius;
}

export function applyHeal(hp: number, maxHp: number, amount = 75): number {
  return Math.min(maxHp, Math.max(0, hp) + amount);
}

export function tickBoostRegen(
  hp: number,
  maxHp: number,
  boost: number,
  dt: number,
): { hp: number; boost: number; speedMult: number } {
  if (boost <= 0) {
    return { hp, boost: 0, speedMult: 1 };
  }
  const nextBoost = Math.max(0, boost - dt * 1.4);
  const regenRate = boost > 60 ? 3.4 : 1.8;
  const nextHp = hp > 0 ? Math.min(maxHp, hp + regenRate * dt) : 0;
  const speedMult = boost > 60 ? 1.1 : 1.0;
  return { hp: nextHp, boost: nextBoost, speedMult };
}

export function evaluateMatchOutcome(
  playerHp: number,
  aliveEnemies: number,
): 'playing' | 'victory' | 'defeat' {
  if (playerHp <= 0) return 'defeat';
  if (aliveEnemies <= 0) return 'victory';
  return 'playing';
}

export function normalizeHeadingDeg(yawRad: number): number {
  // yaw = 0 faces -Z (North = 0°), turning right (-yaw) increases bearing toward East (90°)
  const raw = ((-yawRad * 180) / Math.PI) % 360;
  const wrapped = (raw + 360) % 360;
  return wrapped >= 359.5 ? 0 : wrapped;
}
