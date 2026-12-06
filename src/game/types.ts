export type GamePhase = 'title' | 'playing' | 'paused' | 'victory' | 'defeat';

export type CameraMode = 'tpp' | 'fpp';

export type DifficultyMode = 'classic' | 'intense';

export type MapId = 'erangel' | 'miramar' | 'sanhok';

export type GyroMode = 'off' | 'scope' | 'always';

export type GyroStatus = 'idle' | 'active' | 'denied' | 'unsupported';

export interface ControlSettings {
  cameraSensitivity: number;
  adsSensitivity: number;
  gyroMode: GyroMode;
  gyroSensitivity: number;
  invertGyroX: boolean;
  invertGyroY: boolean;
}

export type WeaponId = 'm416' | 'kar98k' | 'ump45' | 'awm';

export type BotArchetype = 'rusher' | 'sniper' | 'rifleman' | 'juggernaut';

export type LootKind = 'medkit' | 'boost' | 'ammo' | 'armor' | 'helmet' | 'awm' | 'airdrop';

export interface WaypointMarker {
  x: number;
  z: number;
}

export interface MapFootprint {
  x: number;
  z: number;
  w: number;
  d: number;
  rot: number;
  kind: 'building' | 'container' | 'tower' | 'vehicle';
}

export interface WeaponSpec {
  id: WeaponId;
  name: string;
  caliber: string;
  role: string;
  damage: number;
  headshotMult: number;
  fireRate: number; // shots per second
  magSize: number;
  reloadTime: number; // seconds
  spreadHip: number; // radians
  spreadAds: number; // radians
  recoilPitch: number;
  recoilYaw: number;
  range: number;
  auto: boolean;
  scopeZoom: number; // FOV when ADS
  scopeLabel: string;
  bulletSpeed: number;
}

export interface WeaponSlotState {
  weaponId: WeaponId;
  mag: number;
  reserve: number;
}

export interface ZoneState {
  phase: number;
  maxPhases: number;
  status: 'waiting' | 'shrinking' | 'final';
  timeRemaining: number;
  blueCenterX: number;
  blueCenterZ: number;
  blueRadius: number;
  safeCenterX: number;
  safeCenterZ: number;
  safeRadius: number;
  dps: number;
}

export interface KillFeedEntry {
  id: number;
  killer: string;
  victim: string;
  weapon: string;
  headshot: boolean;
  isPlayerKiller: boolean;
  isPlayerVictim: boolean;
  timestamp: number;
}

export interface MinimapBlip {
  x: number;
  z: number;
  kind: 'enemy' | 'airdrop' | 'loot';
  alert?: boolean;
}

export interface NearbyLootPrompt {
  id: string;
  label: string;
  sublabel: string;
  kind: LootKind;
}

export interface MatchStats {
  placement: number;
  totalPlayers: number;
  kills: number;
  headshots: number;
  damageDealt: number;
  shotsFired: number;
  shotsHit: number;
  survivalTime: number;
  lootCollected: number;
}

export interface HudSnapshot {
  phase: GamePhase;
  cameraMode: CameraMode;
  difficulty: DifficultyMode;
  mapId: MapId;
  currentLocation: string;
  waypoint: WaypointMarker | null;
  mapFootprints: MapFootprint[];
  hp: number;
  maxHp: number;
  boost: number;
  helmetLevel: 0 | 1 | 2 | 3;
  vestLevel: 0 | 1 | 2 | 3;
  aliveCount: number;
  totalPlayers: number;
  kills: number;
  damageDealt: number;
  headingDeg: number;
  playerX: number;
  playerZ: number;
  isCrouching: boolean;
  isSprinting: boolean;
  isAds: boolean;
  isReloading: boolean;
  reloadProgress: number;
  isHealing: boolean;
  healProgress: number;
  medkits: number;
  boostDrinks: number;
  activeSlot: number;
  slots: WeaponSlotState[];
  crosshairSpread: number;
  hitMarkerTimer: number;
  hitMarkerHeadshot: boolean;
  damageFlashTimer: number;
  damageFromAngleDeg: number | null;
  outsideZone: boolean;
  zone: ZoneState;
  killFeed: KillFeedEntry[];
  nearbyLoot: NearbyLootPrompt | null;
  airdropActive: boolean;
  airdropAnnouncement: string | null;
  minimapBlips: MinimapBlip[];
  pointerLocked: boolean;
  muted: boolean;
  gyroStatus: GyroStatus;
  gyroTilt: { x: number; y: number };
  controlSettings: ControlSettings;
  matchStats: MatchStats | null;
  bestPlacement: number;
  totalWins: number;
}

export interface WorldBoxCollider {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  minY: number;
  maxY: number;
  kind: 'building' | 'container' | 'vehicle' | 'bunker' | 'tower';
  label?: string;
}

export interface WorldCylinderCollider {
  x: number;
  z: number;
  radius: number;
  height: number;
  kind: 'tree' | 'rock' | 'pillar';
}
