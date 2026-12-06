import type { MapFootprint, MapId, WorldBoxCollider, WorldCylinderCollider } from './types';

export const PLAYABLE_RADIUS = 96;
export const ISLAND_RADIUS = 114;
export const WATER_LEVEL = -1.6;

export interface CompoundPad {
  id: string;
  name: string;
  x: number;
  z: number;
  radius: number;
  elevation: number;
}

export interface MapThemeConfig {
  id: MapId;
  name: string;
  subtitle: string;
  sectorLabel: string;
  compounds: CompoundPad[];
  seed: number;
  treeCount: number;
  rockCount: number;
  pineRatio: number;
  /** Visual palette for 3D scene & minimap consistency */
  palette: {
    skyTop: number;
    skyHorizon: number;
    fogColor: number;
    fogDensity: number;
    waterColor: number;
    sunColor: number;
    hemiSky: number;
    hemiGround: number;
    grassBase: number;
    grassAlt: number;
    roadColor: number;
    sandColor: number;
    padColor: number;
    pineA: number;
    pineB: number;
    oakA: number;
    oakB: number;
    rockA: number;
    rockB: number;
    minimapWater: string;
    minimapLand: string;
    minimapLandHigh: string;
    minimapBeach: string;
    minimapRoad: string;
  };
}

export const MAP_CONFIGS: Record<MapId, MapThemeConfig> = {
  erangel: {
    id: 'erangel',
    name: 'Erangel',
    subtitle: 'Classic Island · Pochinki & Sosnovka',
    sectorLabel: 'Erangel Sector',
    seed: 20260512,
    treeCount: 112,
    rockCount: 46,
    pineRatio: 0.72,
    compounds: [
      { id: 'radar', name: 'Sosnovka Radar', x: 0, z: -2, radius: 18, elevation: 2.3 },
      { id: 'docks', name: 'Georgopol Yard', x: 0, z: -52, radius: 18, elevation: 0.7 },
      { id: 'hangar', name: 'Military Base', x: -50, z: 4, radius: 17, elevation: 1.3 },
      { id: 'outpost', name: 'Pochinki', x: 48, z: 8, radius: 18, elevation: 2.9 },
      { id: 'south_camp', name: 'Novorepnoye', x: 0, z: 48, radius: 16, elevation: 1.4 },
    ],
    palette: {
      skyTop: 0x3f7ec2,
      skyHorizon: 0xc7dcec,
      fogColor: 0xc3d9ea,
      fogDensity: 0.004,
      waterColor: 0x265d7c,
      sunColor: 0xfff1d6,
      hemiSky: 0x9bc8f5,
      hemiGround: 0x4b593a,
      grassBase: 0x587542,
      grassAlt: 0x73864a,
      roadColor: 0x9a8564,
      sandColor: 0xc2b089,
      padColor: 0x7d8076,
      pineA: 0x2d4d2c,
      pineB: 0x416437,
      oakA: 0x4a6b33,
      oakB: 0x74853b,
      rockA: 0x6e716d,
      rockB: 0x8a877d,
      minimapWater: '#193d54',
      minimapLand: '#4c623b',
      minimapLandHigh: '#647949',
      minimapBeach: '#a69672',
      minimapRoad: '#c2ab82',
    },
  },
  miramar: {
    id: 'miramar',
    name: 'Miramar',
    subtitle: 'Desert Mesa · Pecado & Hacienda',
    sectorLabel: 'Miramar Basin',
    seed: 20260777,
    treeCount: 42,
    rockCount: 84,
    pineRatio: 0.25,
    compounds: [
      { id: 'radar', name: 'Pecado Plaza', x: 0, z: -2, radius: 18, elevation: 2.8 },
      { id: 'docks', name: 'El Pozo Yard', x: 0, z: -52, radius: 18, elevation: 1.4 },
      { id: 'hangar', name: 'Hacienda', x: -50, z: 4, radius: 18, elevation: 2.0 },
      { id: 'outpost', name: 'Los Leones', x: 48, z: 8, radius: 18, elevation: 3.6 },
      { id: 'south_camp', name: 'San Martin', x: 0, z: 48, radius: 16, elevation: 1.8 },
    ],
    palette: {
      skyTop: 0x4b87c4,
      skyHorizon: 0xebd7ba,
      fogColor: 0xe6d2b5,
      fogDensity: 0.0038,
      waterColor: 0x2a6980,
      sunColor: 0xffe6bd,
      hemiSky: 0xd6e6f5,
      hemiGround: 0x8f724d,
      grassBase: 0xc29e6c,
      grassAlt: 0xb18352,
      roadColor: 0x8a7254,
      sandColor: 0xd5ba8e,
      padColor: 0x998c7a,
      pineA: 0x4b6138,
      pineB: 0x627343,
      oakA: 0x6d7541,
      oakB: 0x8b864a,
      rockA: 0x9b7352,
      rockB: 0xb58a63,
      minimapWater: '#1e4b61',
      minimapLand: '#a88456',
      minimapLandHigh: '#bc9664',
      minimapBeach: '#cfb486',
      minimapRoad: '#d9c5a0',
    },
  },
  sanhok: {
    id: 'sanhok',
    name: 'Sanhok',
    subtitle: 'Rainforest · Bootcamp & Paradise',
    sectorLabel: 'Sanhok Jungle',
    seed: 20260999,
    treeCount: 138,
    rockCount: 54,
    pineRatio: 0.42,
    compounds: [
      { id: 'radar', name: 'Bootcamp', x: 0, z: -2, radius: 19, elevation: 2.2 },
      { id: 'docks', name: 'Paradise Resort', x: 0, z: -52, radius: 18, elevation: 1.0 },
      { id: 'hangar', name: 'Camp Alpha', x: -50, z: 4, radius: 17, elevation: 1.5 },
      { id: 'outpost', name: 'Ruins Ridge', x: 48, z: 8, radius: 18, elevation: 3.2 },
      { id: 'south_camp', name: 'Pai Nan', x: 0, z: 48, radius: 16, elevation: 1.3 },
    ],
    palette: {
      skyTop: 0x357db5,
      skyHorizon: 0xbce0d8,
      fogColor: 0xb7d9d0,
      fogDensity: 0.0046,
      waterColor: 0x1a727a,
      sunColor: 0xfff5dc,
      hemiSky: 0xa2e0dc,
      hemiGround: 0x355430,
      grassBase: 0x3d6b35,
      grassAlt: 0x527d3b,
      roadColor: 0x856d4c,
      sandColor: 0xcab98b,
      padColor: 0x6c7566,
      pineA: 0x1e4d28,
      pineB: 0x2d6933,
      oakA: 0x2b632d,
      oakB: 0x458035,
      rockA: 0x59645c,
      rockB: 0x727c72,
      minimapWater: '#14525c',
      minimapLand: '#355c31',
      minimapLandHigh: '#4b733e',
      minimapBeach: '#b2a376',
      minimapRoad: '#a68d66',
    },
  },
};

export const COMPOUNDS: CompoundPad[] = MAP_CONFIGS.erangel.compounds;

export function getMapConfig(mapId: MapId = 'erangel'): MapThemeConfig {
  return MAP_CONFIGS[mapId] ?? MAP_CONFIGS.erangel;
}

export const PLAYER_SPAWN = { x: 0, z: 50, yaw: 0 };

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Deterministic heightfield for the selected BGMI map island.
 * Guarantees flat graded compound pads, map-specific elevation character, and smooth coastal slope.
 */
export function groundHeightAt(x: number, z: number, mapId: MapId = 'erangel'): number {
  const dist = Math.hypot(x, z);
  const cfg = getMapConfig(mapId);

  // Rolling multi-octave terrain tailored slightly per biome
  const amp = mapId === 'miramar' ? 1.32 : mapId === 'sanhok' ? 1.12 : 1.0;
  let h =
    1.55 +
    Math.sin(x * 0.045) * Math.cos(z * 0.042) * 2.1 * amp +
    Math.sin(x * 0.095 + 1.2) * Math.sin(z * 0.088 - 0.7) * 0.85 * amp +
    Math.cos((x + z) * 0.028) * 1.1 * amp;

  // Blend smoothly into flat compound pads so buildings sit 100% flush
  for (let i = 0; i < cfg.compounds.length; i++) {
    const pad = cfg.compounds[i];
    const d = Math.hypot(x - pad.x, z - pad.z);
    if (d < pad.radius + 10) {
      const w = 1 - smoothstep(pad.radius * 0.72, pad.radius + 9, d);
      h = h * (1 - w) + pad.elevation * w;
    }
  }

  // Natural coastal rim and beach slope down into ocean
  if (dist > 82) {
    const shoreT = smoothstep(82, ISLAND_RADIUS + 20, dist);
    h = h * (1 - shoreT) + -4.2 * shoreT;
  }

  return h;
}

/**
 * Returns 0..1 road proximity weight along the main crossroads + perimeter ring road.
 */
export function roadWeightAt(x: number, z: number): number {
  // North-South main axis road (with subtle curve)
  const nsCurveX = Math.sin(z * 0.032) * 5.5;
  const distNS = Math.abs(x - nsCurveX);
  const inNS = z >= -60 && z <= 60 ? 1 - smoothstep(2.3, 4.4, distNS) : 0;

  // East-West crossroad linking Military Base -> Radar -> Pochinki
  const ewCurveZ = 4 + Math.sin(x * 0.036) * 4.5;
  const distEW = Math.abs(z - ewCurveZ);
  const inEW = x >= -58 && x <= 58 ? 1 - smoothstep(2.3, 4.4, distEW) : 0;

  // Outer tactical ring highway connecting compounds around the island
  const ringR = Math.hypot(x, z - 2);
  const ringTarget = 52 + Math.sin(Math.atan2(z, x) * 3) * 3.2;
  const distRing = Math.abs(ringR - ringTarget);
  const inRing = 1 - smoothstep(2.0, 4.0, distRing);

  return Math.max(inNS, inEW, inRing * 0.92);
}

/**
 * Returns the nearest named BGMI POI / sector name for HUD callouts.
 */
export function getNearestCompoundName(x: number, z: number, mapId: MapId = 'erangel'): string {
  const cfg = getMapConfig(mapId);
  let bestName = cfg.sectorLabel;
  let bestDist = Infinity;
  for (const pad of cfg.compounds) {
    const d = Math.hypot(x - pad.x, z - pad.z);
    if (d < pad.radius + 14 && d < bestDist) {
      bestDist = d;
      bestName = pad.name;
    }
  }
  return bestName;
}

/**
 * Computes compass bearing in degrees [0, 360) from player (px, pz) to waypoint (wx, wz).
 * Matches engine heading convention where North = -Z (0 deg), East = +X (90 deg).
 */
export function computeWaypointBearingDeg(px: number, pz: number, wx: number, wz: number): number {
  const dx = wx - px;
  const dz = wz - pz;
  const rad = Math.atan2(dx, -dz);
  return ((rad * 180) / Math.PI + 360) % 360;
}

export interface StructurePlacement {
  id: string;
  kind:
    | 'radar_tower'
    | 'hangar'
    | 'container'
    | 'watchtower'
    | 'bunker'
    | 'uaz_jeep'
    | 'crate_cluster'
    | 'house'
    | 'fuel_station'
    | 'water_tower';
  x: number;
  z: number;
  rotationY: number;
  colorVariant?: number;
}

export interface PropPlacement {
  x: number;
  z: number;
  scale: number;
  rotationY: number;
  tint: number;
  kind: 'pine' | 'oak' | 'rock';
}

export interface WorldLayout {
  mapId: MapId;
  structures: StructurePlacement[];
  footprints: MapFootprint[];
  props: PropPlacement[];
  boxes: WorldBoxCollider[];
  cylinders: WorldCylinderCollider[];
  botSpawns: Array<{ x: number; z: number }>;
  lootSpawns: Array<{ x: number; z: number; preferred?: 'medkit' | 'boost' | 'ammo' | 'armor' | 'helmet' }>;
}

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function addRotatedBox(
  boxes: WorldBoxCollider[],
  id: string,
  cx: number,
  cz: number,
  w: number,
  d: number,
  h: number,
  rotY: number,
  kind: WorldBoxCollider['kind'],
  mapId: MapId,
  baseYOffset = 0,
): void {
  const c = Math.abs(Math.cos(rotY));
  const s = Math.abs(Math.sin(rotY));
  const halfX = (w * c + d * s) * 0.5;
  const halfZ = (w * s + d * c) * 0.5;
  const gy = groundHeightAt(cx, cz, mapId) + baseYOffset;
  boxes.push({
    id,
    minX: cx - halfX,
    maxX: cx + halfX,
    minZ: cz - halfZ,
    maxZ: cz + halfZ,
    minY: gy,
    maxY: gy + h,
    kind,
  });
}

export function buildWorldLayout(mapId: MapId = 'erangel'): WorldLayout {
  const cfg = getMapConfig(mapId);
  const structures: StructurePlacement[] = [];
  const footprints: MapFootprint[] = [];
  const boxes: WorldBoxCollider[] = [];
  const cylinders: WorldCylinderCollider[] = [];
  const props: PropPlacement[] = [];

  const pushFp = (x: number, z: number, w: number, d: number, rot: number, kind: MapFootprint['kind']) => {
    footprints.push({ x, z, w, d, rot, kind });
  };

  // 1. Central Landmark (Sosnovka Radar / Pecado Plaza / Bootcamp)
  structures.push({ id: 'central_radar', kind: 'radar_tower', x: 0, z: -4, rotationY: 0 });
  addRotatedBox(boxes, 'radar_base', 0, -4, 5.4, 5.4, 4.2, 0, 'tower', mapId);
  pushFp(0, -4, 5.4, 5.4, 0, 'tower');

  // Flanking Barracks/Houses around Central Compound
  structures.push({ id: 'central_house_w', kind: 'house', x: -13, z: -6, rotationY: Math.PI / 2, colorVariant: 0 });
  addRotatedBox(boxes, 'central_house_w_col', -13, -6, 7.2, 6.2, 5.8, Math.PI / 2, 'building', mapId);
  pushFp(-13, -6, 7.2, 6.2, Math.PI / 2, 'building');

  const radarBunkers: Array<[number, number, number]> = [
    [-11, 7, 0.25],
    [11, 5, -0.25],
    [-9, -15, 0.4],
    [12, -12, -0.35],
  ];
  radarBunkers.forEach(([bx, bz, rot], idx) => {
    structures.push({ id: `radar_bunker_${idx}`, kind: 'bunker', x: bx, z: bz, rotationY: rot });
    addRotatedBox(boxes, `radar_bunker_col_${idx}`, bx, bz, 4.4, 1.3, 1.35, rot, 'bunker', mapId);
  });
  structures.push({ id: 'radar_uaz', kind: 'uaz_jeep', x: 11, z: -2, rotationY: -0.65, colorVariant: mapId === 'miramar' ? 1 : 0 });
  addRotatedBox(boxes, 'radar_uaz_col', 11, -2, 2.3, 4.4, 2.0, -0.65, 'vehicle', mapId);
  pushFp(11, -2, 2.3, 4.4, -0.65, 'vehicle');

  // 2. North Compound (Georgopol Yard / El Pozo / Paradise Resort)
  const containers: Array<[number, number, number, number]> = [
    [-9, -54, 0, 0],
    [-9, -46, 0, 1],
    [0, -58, Math.PI / 2, 2],
    [9, -53, 0, 3],
    [10, -44, 0.15, 0],
    [-2, -45, Math.PI / 2, 1],
  ];
  containers.forEach(([cx, cz, rot, variant], i) => {
    structures.push({ id: `dock_cont_${i}`, kind: 'container', x: cx, z: cz, rotationY: rot, colorVariant: variant });
    addRotatedBox(boxes, `dock_cont_col_${i}`, cx, cz, 2.8, 6.4, 2.85, rot, 'container', mapId);
    pushFp(cx, cz, 2.8, 6.4, rot, 'container');
  });
  structures.push({ id: 'dock_tower', kind: 'watchtower', x: -16, z: -50, rotationY: 0.5 });
  addRotatedBox(boxes, 'dock_tower_col', -16, -50, 3.2, 3.2, 6.2, 0, 'tower', mapId);
  pushFp(-16, -50, 3.2, 3.2, 0, 'tower');

  structures.push({ id: 'dock_water_tower', kind: 'water_tower', x: 17, z: -56, rotationY: 0 });
  addRotatedBox(boxes, 'dock_water_tower_col', 17, -56, 3.8, 3.8, 12.5, 0, 'tower', mapId);
  pushFp(17, -56, 3.8, 3.8, 0, 'tower');

  // 3. West Military Hangar (Military Base / Hacienda / Camp Alpha)
  structures.push({ id: 'west_hangar', kind: 'hangar', x: -50, z: 4, rotationY: 0 });
  const hangarY = groundHeightAt(-50, 4, mapId);
  boxes.push(
    { id: 'hangar_wall_l', minX: -56.4, maxX: -55.2, minZ: -3.5, maxZ: 11.5, minY: hangarY, maxY: hangarY + 5.2, kind: 'building' },
    { id: 'hangar_wall_r', minX: -44.8, maxX: -43.6, minZ: -3.5, maxZ: 11.5, minY: hangarY, maxY: hangarY + 5.2, kind: 'building' },
  );
  pushFp(-50, 4, 12.6, 15.4, 0, 'building');
  structures.push({ id: 'hangar_crate_in', kind: 'crate_cluster', x: -51.5, z: 4, rotationY: 0.2 });
  addRotatedBox(boxes, 'hangar_crate_in_col', -51.5, 4, 2.4, 2.2, 1.5, 0.2, 'container', mapId);
  structures.push({ id: 'hangar_uaz', kind: 'uaz_jeep', x: -38, z: 10, rotationY: 0.45, colorVariant: 1 });
  addRotatedBox(boxes, 'hangar_uaz_col', -38, 10, 2.3, 4.4, 2.0, 0.45, 'vehicle', mapId);
  pushFp(-38, 10, 2.3, 4.4, 0.45, 'vehicle');
  structures.push({ id: 'hangar_house', kind: 'house', x: -46, z: -11, rotationY: 0, colorVariant: 1 });
  addRotatedBox(boxes, 'hangar_house_col', -46, -11, 7.2, 6.2, 5.8, 0, 'building', mapId);
  pushFp(-46, -11, 7.2, 6.2, 0, 'building');

  // 4. East Town Compound (Pochinki / Los Leones / Ruins Ridge — true BGMI town cluster!)
  structures.push({ id: 'east_house_1', kind: 'house', x: 46, z: 4, rotationY: -Math.PI / 2, colorVariant: 0 });
  addRotatedBox(boxes, 'east_house_1_col', 46, 4, 7.2, 6.2, 5.8, -Math.PI / 2, 'building', mapId);
  pushFp(46, 4, 7.2, 6.2, -Math.PI / 2, 'building');

  structures.push({ id: 'east_house_2', kind: 'house', x: 56, z: 14, rotationY: Math.PI, colorVariant: 2 });
  addRotatedBox(boxes, 'east_house_2_col', 56, 14, 7.2, 6.2, 5.8, Math.PI, 'building', mapId);
  pushFp(56, 14, 7.2, 6.2, Math.PI, 'building');

  structures.push({ id: 'east_hangar', kind: 'hangar', x: 44, z: 19, rotationY: Math.PI / 2 });
  const eastY = groundHeightAt(44, 19, mapId);
  boxes.push(
    { id: 'east_wall_n', minX: 36.5, maxX: 51.5, minZ: 12.6, maxZ: 13.8, minY: eastY, maxY: eastY + 5.2, kind: 'building' },
    { id: 'east_wall_s', minX: 36.5, maxX: 51.5, minZ: 24.2, maxZ: 25.4, minY: eastY, maxY: eastY + 5.2, kind: 'building' },
  );
  pushFp(44, 19, 15.4, 12.6, 0, 'building');

  structures.push({ id: 'east_tower', kind: 'watchtower', x: 36, z: -4, rotationY: -0.7 });
  addRotatedBox(boxes, 'east_tower_col', 36, -4, 3.2, 3.2, 6.2, 0, 'tower', mapId);
  pushFp(36, -4, 3.2, 3.2, 0, 'tower');
  structures.push({ id: 'east_bunker', kind: 'bunker', x: 35, z: 12, rotationY: Math.PI / 2 });
  addRotatedBox(boxes, 'east_bunker_col', 35, 12, 4.4, 1.3, 1.35, Math.PI / 2, 'bunker', mapId);

  // 5. South Drop Camp (Novorepnoye / San Martin / Pai Nan — framing spawn with clear sightline north!)
  structures.push({ id: 'south_house_l', kind: 'house', x: -16, z: 42, rotationY: 0.2, colorVariant: 1 });
  addRotatedBox(boxes, 'south_house_l_col', -16, 42, 7.2, 6.2, 5.8, 0.2, 'building', mapId);
  pushFp(-16, 42, 7.2, 6.2, 0.2, 'building');

  structures.push({ id: 'south_fuel', kind: 'fuel_station', x: 15, z: 41, rotationY: -0.25 });
  addRotatedBox(boxes, 'south_fuel_col', 15, 41, 2.2, 5.2, 3.2, -0.25, 'building', mapId);
  pushFp(15, 41, 8.6, 5.6, -0.25, 'building');

  structures.push({ id: 'south_uaz', kind: 'uaz_jeep', x: 9.5, z: 46, rotationY: -0.5, colorVariant: mapId === 'miramar' ? 1 : 0 });
  addRotatedBox(boxes, 'south_uaz_col', 9.5, 46, 2.3, 4.4, 2.0, -0.5, 'vehicle', mapId);
  pushFp(9.5, 46, 2.3, 4.4, -0.5, 'vehicle');

  structures.push({ id: 'south_bunker', kind: 'bunker', x: -7, z: 33, rotationY: 0.1 });
  addRotatedBox(boxes, 'south_bunker_col', -7, 33, 4.4, 1.3, 1.35, 0.1, 'bunker', mapId);
  structures.push({ id: 'south_crates', kind: 'crate_cluster', x: 7.5, z: 33, rotationY: -0.2 });
  addRotatedBox(boxes, 'south_crates_col', 7.5, 33, 2.4, 2.2, 1.5, -0.2, 'container', mapId);

  // 6. Mid-field Micro-Vignettes & Roadside Landmarks (rich cover every 15-25m!)
  const midVignettes: Array<{ kind: StructurePlacement['kind']; x: number; z: number; rot: number; v?: number }> = [
    { kind: 'bunker', x: -22, z: 24, rot: 0.5 },
    { kind: 'crate_cluster', x: 24, z: 26, rot: -0.4 },
    { kind: 'house', x: -30, z: -28, rot: 0.45, v: 2 },
    { kind: 'watchtower', x: 26, z: -28, rot: -0.4 },
    { kind: 'fuel_station', x: -25, z: -5, rot: Math.PI / 2 },
    { kind: 'bunker', x: 24, z: -6, rot: -0.5 },
    { kind: 'crate_cluster', x: 5, z: 20, rot: 0.2 },
    { kind: 'water_tower', x: -12, z: -26, rot: 0 },
    { kind: 'container', x: -54, z: -34, rot: 0.6, v: 2 },
    { kind: 'house', x: 52, z: -32, rot: -0.6, v: 0 },
    { kind: 'crate_cluster', x: -34, z: 54, rot: 0.3 },
    { kind: 'watchtower', x: 34, z: 50, rot: -0.9 },
  ];

  midVignettes.forEach((m, i) => {
    structures.push({ id: `mid_${i}`, kind: m.kind, x: m.x, z: m.z, rotationY: m.rot, colorVariant: m.v });
    if (m.kind === 'bunker') {
      addRotatedBox(boxes, `mid_col_${i}`, m.x, m.z, 4.4, 1.3, 1.35, m.rot, 'bunker', mapId);
    } else if (m.kind === 'crate_cluster') {
      addRotatedBox(boxes, `mid_col_${i}`, m.x, m.z, 2.4, 2.2, 1.5, m.rot, 'container', mapId);
    } else if (m.kind === 'container') {
      addRotatedBox(boxes, `mid_col_${i}`, m.x, m.z, 2.8, 6.4, 2.85, m.rot, 'container', mapId);
      pushFp(m.x, m.z, 2.8, 6.4, m.rot, 'container');
    } else if (m.kind === 'watchtower') {
      addRotatedBox(boxes, `mid_col_${i}`, m.x, m.z, 3.2, 3.2, 6.2, 0, 'tower', mapId);
      pushFp(m.x, m.z, 3.2, 3.2, 0, 'tower');
    } else if (m.kind === 'water_tower') {
      addRotatedBox(boxes, `mid_col_${i}`, m.x, m.z, 3.8, 3.8, 12.5, 0, 'tower', mapId);
      pushFp(m.x, m.z, 3.8, 3.8, 0, 'tower');
    } else if (m.kind === 'house') {
      addRotatedBox(boxes, `mid_col_${i}`, m.x, m.z, 7.2, 6.2, 5.8, m.rot, 'building', mapId);
      pushFp(m.x, m.z, 7.2, 6.2, m.rot, 'building');
    } else if (m.kind === 'fuel_station') {
      addRotatedBox(boxes, `mid_col_${i}`, m.x, m.z, 2.2, 5.2, 3.2, m.rot, 'building', mapId);
      pushFp(m.x, m.z, 8.6, 5.6, m.rot, 'building');
    } else if (m.kind === 'uaz_jeep') {
      addRotatedBox(boxes, `mid_col_${i}`, m.x, m.z, 2.3, 4.4, 2.0, m.rot, 'vehicle', mapId);
      pushFp(m.x, m.z, 2.3, 4.4, m.rot, 'vehicle');
    }
  });

  // 7. Procedural Forest Groves & Granite/Sandstone Boulders (never blocking roads or spawn corridor!)
  const rng = seededRand(cfg.seed);
  let placedTrees = 0;
  let attempts = 0;

  const isClearForProp = (px: number, pz: number, clearance: number): boolean => {
    const r = Math.hypot(px, pz);
    if (r > PLAYABLE_RADIUS + 4) return false;
    // Keep spawn vista corridor crystal clear
    if (Math.abs(px) < 9 && pz > 8 && pz < 58) return false;
    if (roadWeightAt(px, pz) > 0.14) return false;
    // Keep away from compound centers
    for (const c of cfg.compounds) {
      if (Math.hypot(px - c.x, pz - c.z) < c.radius - 2) return false;
    }
    for (const b of boxes) {
      if (
        px > b.minX - clearance &&
        px < b.maxX + clearance &&
        pz > b.minZ - clearance &&
        pz < b.maxZ + clearance
      ) {
        return false;
      }
    }
    for (const cyl of cylinders) {
      if (Math.hypot(px - cyl.x, pz - cyl.z) < cyl.radius + clearance) return false;
    }
    return true;
  };

  while (placedTrees < cfg.treeCount && attempts < 1800) {
    attempts++;
    const angle = rng() * Math.PI * 2;
    const ringBias = placedTrees < cfg.treeCount * 0.42 ? 73 + rng() * 21 : 18 + rng() * 68;
    const px = Math.cos(angle) * ringBias;
    const pz = Math.sin(angle) * ringBias;
    if (!isClearForProp(px, pz, 3.4)) continue;

    const isPine = rng() < cfg.pineRatio;
    const scale = 0.85 + rng() * 0.38;
    props.push({
      x: px,
      z: pz,
      scale,
      rotationY: rng() * Math.PI * 2,
      tint: rng(),
      kind: isPine ? 'pine' : 'oak',
    });
    cylinders.push({
      x: px,
      z: pz,
      radius: 0.55 * scale,
      height: 7 * scale,
      kind: 'tree',
    });
    placedTrees++;
  }

  let placedRocks = 0;
  attempts = 0;
  while (placedRocks < cfg.rockCount && attempts < 1000) {
    attempts++;
    const angle = rng() * Math.PI * 2;
    const rad = placedRocks < cfg.rockCount * 0.4 ? 76 + rng() * 19 : 16 + rng() * 66;
    const rx = Math.cos(angle) * rad;
    const rz = Math.sin(angle) * rad;
    if (!isClearForProp(rx, rz, 2.8)) continue;

    const scale = 0.85 + rng() * 0.72;
    props.push({
      x: rx,
      z: rz,
      scale,
      rotationY: rng() * Math.PI * 2,
      tint: rng(),
      kind: 'rock',
    });
    cylinders.push({
      x: rx,
      z: rz,
      radius: 1.35 * scale,
      height: 1.9 * scale,
      kind: 'rock',
    });
    placedRocks++;
  }

  // 8. Tactical Bot Spawn Coordinates (safe distance >= 28m from player spawn)
  const botSpawns: Array<{ x: number; z: number }> = [
    { x: -12, z: 14 },
    { x: 14, z: 10 },
    { x: -6, z: -16 },
    { x: 16, z: -18 },
    { x: -46, z: 6 },
    { x: -34, z: -14 },
    { x: -56, z: -24 },
    { x: 38, z: 6 },
    { x: 32, z: -14 },
    { x: 52, z: -20 },
    { x: -6, z: -50 },
    { x: 14, z: -52 },
    { x: -24, z: -48 },
    { x: 30, z: 36 },
    { x: -30, z: 34 },
  ];

  // 9. Ground Loot Spawns
  const lootSpawns: WorldLayout['lootSpawns'] = [
    { x: 4.5, z: 38, preferred: 'armor' },
    { x: -5, z: 37, preferred: 'medkit' },
    { x: 8, z: 30, preferred: 'ammo' },
    { x: -7, z: 10, preferred: 'helmet' },
    { x: 8, z: -10, preferred: 'boost' },
    { x: 0, z: -14, preferred: 'ammo' },
    { x: -49, z: 2, preferred: 'armor' },
    { x: -47, z: 8, preferred: 'medkit' },
    { x: 39, z: 18, preferred: 'helmet' },
    { x: 41, z: 9, preferred: 'boost' },
    { x: 2, z: -50, preferred: 'armor' },
    { x: -6, z: -42, preferred: 'medkit' },
    { x: 12, z: -48, preferred: 'ammo' },
    { x: -24, z: 22, preferred: 'boost' },
    { x: 26, z: 22, preferred: 'medkit' },
    { x: -24, z: -22, preferred: 'ammo' },
    { x: 28, z: -24, preferred: 'helmet' },
  ];

  return { mapId, structures, footprints, props, boxes, cylinders, botSpawns, lootSpawns };
}

/**
 * Resolves XZ circle collisions against island perimeter, AABB structures, and cylinder trees/rocks.
 */
export function resolveEntityCollisions(
  x: number,
  z: number,
  radius: number,
  boxes: WorldBoxCollider[],
  cylinders: WorldCylinderCollider[],
): { x: number; z: number } {
  let nx = x;
  let nz = z;

  const dist = Math.hypot(nx, nz);
  const maxR = PLAYABLE_RADIUS - radius;
  if (dist > maxR && dist > 0.0001) {
    const s = maxR / dist;
    nx *= s;
    nz *= s;
  }

  for (let iter = 0; iter < 2; iter++) {
    for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i];
      const closestX = Math.max(b.minX, Math.min(nx, b.maxX));
      const closestZ = Math.max(b.minZ, Math.min(nz, b.maxZ));
      const dx = nx - closestX;
      const dz = nz - closestZ;
      const dSq = dx * dx + dz * dz;
      if (dSq < radius * radius) {
        if (dSq > 1e-6) {
          const d = Math.sqrt(dSq);
          const push = radius - d;
          nx += (dx / d) * push;
          nz += (dz / d) * push;
        } else {
          const penLeft = Math.abs(nx - b.minX);
          const penRight = Math.abs(b.maxX - nx);
          const penTop = Math.abs(nz - b.minZ);
          const penBottom = Math.abs(b.maxZ - nz);
          const minPen = Math.min(penLeft, penRight, penTop, penBottom);
          if (minPen === penLeft) nx = b.minX - radius;
          else if (minPen === penRight) nx = b.maxX + radius;
          else if (minPen === penTop) nz = b.minZ - radius;
          else nz = b.maxZ + radius;
        }
      }
    }

    for (let i = 0; i < cylinders.length; i++) {
      const c = cylinders[i];
      const dx = nx - c.x;
      const dz = nz - c.z;
      const minDist = radius + c.radius;
      const dSq = dx * dx + dz * dz;
      if (dSq < minDist * minDist) {
        if (dSq > 1e-6) {
          const d = Math.sqrt(dSq);
          const push = minDist - d;
          nx += (dx / d) * push;
          nz += (dz / d) * push;
        } else {
          nx += minDist;
        }
      }
    }
  }

  return { x: nx, z: nz };
}

/**
 * Fast slab-test raycast against world AABB boxes and vertical cylinders.
 */
export function raycastObstacles(
  ox: number,
  oy: number,
  oz: number,
  dx: number,
  dy: number,
  dz: number,
  maxDist: number,
  boxes: WorldBoxCollider[],
  cylinders: WorldCylinderCollider[],
  mapId: MapId = 'erangel',
): number | null {
  let closest = maxDist;
  let hit = false;

  const invX = Math.abs(dx) > 1e-7 ? 1 / dx : 1e12;
  const invY = Math.abs(dy) > 1e-7 ? 1 / dy : 1e12;
  const invZ = Math.abs(dz) > 1e-7 ? 1 / dz : 1e12;

  for (let i = 0; i < boxes.length; i++) {
    const b = boxes[i];
    const t1 = (b.minX - ox) * invX;
    const t2 = (b.maxX - ox) * invX;
    const t3 = (b.minY - oy) * invY;
    const t4 = (b.maxY - oy) * invY;
    const t5 = (b.minZ - oz) * invZ;
    const t6 = (b.maxZ - oz) * invZ;

    const tmin = Math.max(Math.min(t1, t2), Math.min(t3, t4), Math.min(t5, t6));
    const tmax = Math.min(Math.max(t1, t2), Math.max(t3, t4), Math.max(t5, t6));

    if (tmax >= 0 && tmin <= tmax && tmin >= 0 && tmin < closest) {
      closest = tmin;
      hit = true;
    }
  }

  const a = dx * dx + dz * dz;
  if (a > 1e-7) {
    for (let i = 0; i < cylinders.length; i++) {
      const c = cylinders[i];
      const fx = ox - c.x;
      const fz = oz - c.z;
      const b = 2 * (fx * dx + fz * dz);
      const cc = fx * fx + fz * fz - c.radius * c.radius;
      const disc = b * b - 4 * a * cc;
      if (disc < 0) continue;
      const t = (-b - Math.sqrt(disc)) / (2 * a);
      if (t >= 0 && t < closest) {
        const hy = oy + dy * t;
        const gy = groundHeightAt(c.x, c.z, mapId);
        if (hy >= gy && hy <= gy + c.height) {
          closest = t;
          hit = true;
        }
      }
    }
  }

  return hit ? closest : null;
}
