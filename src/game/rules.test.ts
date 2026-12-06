import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COMPOUNDS,
  MAP_CONFIGS,
  PLAYABLE_RADIUS,
  PLAYER_SPAWN,
  buildWorldLayout,
  computeWaypointBearingDeg,
  getMapConfig,
  getNearestCompoundName,
  groundHeightAt,
  raycastObstacles,
  resolveEntityCollisions,
} from './terrain';
import type { MapId } from './types';
import {
  WEAPON_CATALOG,
  applyHeal,
  computeBotHitChance,
  computeBotPlayerDamage,
  computeBulletDamage,
  createInitialZone,
  createStartingLoadout,
  evaluateMatchOutcome,
  isOutsideZone,
  normalizeHeadingDeg,
  performReload,
  stepZone,
  tickBoostRegen,
} from './rules';

test('terrain compound pads stay flat and spawn corridor is clear', () => {
  const layout = buildWorldLayout();
  assert.ok(layout.structures.length >= 20, 'world should have rich compounds and vignettes');
  assert.ok(layout.botSpawns.length === 15, 'should spawn 15 rival combatants for 16-player match');

  // Verify player spawn has clear line of sight straight north for >= 15m (never facing a wall)
  const spawnY = groundHeightAt(PLAYER_SPAWN.x, PLAYER_SPAWN.z);
  const hitDist = raycastObstacles(
    PLAYER_SPAWN.x,
    spawnY + 1.5,
    PLAYER_SPAWN.z,
    0,
    0,
    -1,
    18,
    layout.boxes,
    layout.cylinders,
  );
  assert.equal(hitDist, null, 'player spawn must face a clear open path');

  // Verify central radar pad is nearly flat near center
  const radarPad = COMPOUNDS[0];
  const hCenter = groundHeightAt(radarPad.x, radarPad.z);
  const hOffset = groundHeightAt(radarPad.x + 5, radarPad.z + 5);
  assert.ok(Math.abs(hCenter - hOffset) < 0.25, 'compound pad should be graded flat');
});

test('all three BGMI maps build rich structures, footprints, distinct POIs, and clear spawn sightlines', () => {
  const mapIds: MapId[] = ['erangel', 'miramar', 'sanhok'];
  const centerNames = new Set<string>();

  for (const mapId of mapIds) {
    const cfg = getMapConfig(mapId);
    assert.equal(cfg.id, mapId);
    assert.equal(MAP_CONFIGS[mapId].compounds.length, 5, `${mapId} should have 5 named POIs`);

    const layout = buildWorldLayout(mapId);
    const kinds = new Set(layout.structures.map((s) => s.kind));
    assert.ok(kinds.has('house'), `${mapId} must include compound houses`);
    assert.ok(kinds.has('fuel_station'), `${mapId} must include roadside fuel station`);
    assert.ok(kinds.has('water_tower'), `${mapId} must include water tower landmark`);
    assert.ok(kinds.has('radar_tower'), `${mapId} must include central landmark`);
    assert.ok(layout.footprints.length >= 25, `${mapId} should export building footprints for minimap`);

    const spawnY = groundHeightAt(PLAYER_SPAWN.x, PLAYER_SPAWN.z, mapId);
    const hitDist = raycastObstacles(
      PLAYER_SPAWN.x,
      spawnY + 1.5,
      PLAYER_SPAWN.z,
      0,
      0,
      -1,
      18,
      layout.boxes,
      layout.cylinders,
      mapId,
    );
    assert.equal(hitDist, null, `${mapId} player spawn must have unobstructed forward corridor`);

    centerNames.add(getNearestCompoundName(0, -2, mapId));
  }

  assert.equal(centerNames.size, 3, 'each map should have its own distinct central POI name');
  assert.equal(getNearestCompoundName(0, -2, 'erangel'), 'Sosnovka Radar');
  assert.equal(getNearestCompoundName(0, -2, 'miramar'), 'Pecado Plaza');
  assert.equal(getNearestCompoundName(0, -2, 'sanhok'), 'Bootcamp');
});

test('waypoint bearing calculation matches BGMI compass cardinal directions', () => {
  assert.equal(Math.round(computeWaypointBearingDeg(0, 0, 0, -50)), 0); // North (-Z)
  assert.equal(Math.round(computeWaypointBearingDeg(0, 0, 50, 0)), 90); // East (+X)
  assert.equal(Math.round(computeWaypointBearingDeg(0, 0, 0, 50)), 180); // South (+Z)
  assert.equal(Math.round(computeWaypointBearingDeg(0, 0, -50, 0)), 270); // West (-X)
});

test('collision resolution keeps entities inside playable island and pushes out of boxes', () => {
  const layout = buildWorldLayout();

  // Out of island bounds gets clamped back inside PLAYABLE_RADIUS
  const clamped = resolveEntityCollisions(200, 0, 0.5, layout.boxes, layout.cylinders);
  assert.ok(Math.hypot(clamped.x, clamped.z) <= PLAYABLE_RADIUS);

  // Inside a structure box gets pushed outside
  const firstBox = layout.boxes[0];
  const cx = (firstBox.minX + firstBox.maxX) / 2;
  const cz = (firstBox.minZ + firstBox.maxZ) / 2;
  const resolved = resolveEntityCollisions(cx, cz, 0.45, [firstBox], []);
  const stillInside =
    resolved.x > firstBox.minX &&
    resolved.x < firstBox.maxX &&
    resolved.z > firstBox.minZ &&
    resolved.z < firstBox.maxZ;
  assert.equal(stillInside, false, 'entity must be pushed out of solid box collider');
});

test('armor and headshot damage calculation obeys BGMI tier mitigation', () => {
  const rawHead = computeBulletDamage({
    weaponId: 'kar98k',
    distance: 40,
    headshot: true,
    helmetLevel: 0,
    vestLevel: 0,
  });
  const lv3Head = computeBulletDamage({
    weaponId: 'kar98k',
    distance: 40,
    headshot: true,
    helmetLevel: 3,
    vestLevel: 0,
  });
  assert.ok(rawHead > 150, 'unarmored KAR98K headshot should be lethal');
  assert.ok(lv3Head < rawHead * 0.55, 'Lv.3 Spetsnaz helmet should halve headshot damage');

  const awmLv3Head = computeBulletDamage({
    weaponId: 'awm',
    distance: 50,
    headshot: true,
    helmetLevel: 3,
    vestLevel: 3,
  });
  assert.ok(awmLv3Head >= 100, 'AWM headshot should one-shot even through Lv.3 helmet');
});

test('reload transfers reserve ammo up to mag capacity', () => {
  const loadout = createStartingLoadout();
  const spent = { ...loadout[0], mag: 10, reserve: 40 };
  const reloaded = performReload(spent);
  assert.equal(reloaded.mag, WEAPON_CATALOG.m416.magSize);
  assert.equal(reloaded.reserve, 20);

  const partial = performReload({ weaponId: 'm416', mag: 25, reserve: 3 });
  assert.equal(partial.mag, 28);
  assert.equal(partial.reserve, 0);
});

test('blue zone transitions from waiting to shrinking and detects outside players', () => {
  let zone = createInitialZone(8, -8);
  assert.equal(zone.status, 'waiting');
  assert.equal(isOutsideZone(0, 0, zone), false);
  assert.equal(isOutsideZone(130, 0, zone), true);

  // Advance past waiting phase
  zone = stepZone(zone, 20, 'classic');
  assert.equal(zone.status, 'shrinking');

  const initialR = zone.blueRadius;
  zone = stepZone(zone, 10, 'classic');
  assert.ok(zone.blueRadius < initialR, 'blue zone radius must contract during shrinking');
});

test('healing, boost regen, heading normalization, and match outcomes work accurately', () => {
  assert.equal(applyHeal(40, 100, 75), 100);
  const boosted = tickBoostRegen(70, 100, 80, 1);
  assert.ok(boosted.hp > 70);
  assert.equal(boosted.speedMult, 1.1);

  assert.equal(normalizeHeadingDeg(0), 0);
  assert.equal(Math.round(normalizeHeadingDeg(0.0001)), 0);
  assert.equal(Math.round(normalizeHeadingDeg(-Math.PI / 2)), 90);
  assert.equal(Math.round(normalizeHeadingDeg(Math.PI / 2)), 270);

  assert.equal(evaluateMatchOutcome(100, 5), 'playing');
  assert.equal(evaluateMatchOutcome(80, 0), 'victory');
  assert.equal(evaluateMatchOutcome(0, 4), 'defeat');
});

test('rebalanced bot accuracy rewards dodging/crouching and caps per-hit damage fairly', () => {
  const stillChance = computeBotHitChance({
    archetype: 'rifleman',
    distance: 25,
    isPlayerCrouching: false,
    isPlayerMoving: false,
    difficulty: 'classic',
  });
  const movingCrouchChance = computeBotHitChance({
    archetype: 'rifleman',
    distance: 25,
    isPlayerCrouching: true,
    isPlayerMoving: true,
    difficulty: 'classic',
  });
  assert.ok(stillChance < 0.25, 'classic rifleman should not laser the player');
  assert.ok(movingCrouchChance < stillChance * 0.6, 'moving and crouching should sharply lower bot hit chance');

  const arDmg = computeBotPlayerDamage({
    weaponId: 'm416',
    distance: 20,
    helmetLevel: 1,
    vestLevel: 1,
    difficulty: 'classic',
  });
  const sniperDmg = computeBotPlayerDamage({
    weaponId: 'kar98k',
    distance: 45,
    helmetLevel: 1,
    vestLevel: 1,
    difficulty: 'classic',
  });
  assert.ok(arDmg <= 10 && arDmg >= 3, 'AR bot bullet should deal gentle 3-10 damage');
  assert.ok(sniperDmg <= 16 && sniperDmg >= 5, 'sniper bot bullet should be capped <= 16 so player can react');
});
