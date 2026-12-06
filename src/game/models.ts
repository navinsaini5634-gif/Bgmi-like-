import * as THREE from 'three';
import type { BotArchetype, LootKind, WeaponId } from './types';
import type { ProceduralTextureSet } from './textures';

export interface OperatorRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  headGroup: THREE.Group;
  weaponAnchor: THREE.Group;
  hitMeshes: THREE.Mesh[];
  muzzleFlash: THREE.Mesh;
  telegraphBeam?: THREE.Mesh;
}

export interface ViewmodelRig {
  root: THREE.Group;
  gunPivot: THREE.Group;
  models: Record<WeaponId, THREE.Group>;
  muzzleFlash: THREE.Mesh;
}

export interface SharedMaterials {
  concrete: THREE.MeshStandardMaterial;
  darkSteel: THREE.MeshStandardMaterial;
  rustSteel: THREE.MeshStandardMaterial;
  woodCrate: THREE.MeshStandardMaterial;
  sandbag: THREE.MeshStandardMaterial;
  glassDark: THREE.MeshStandardMaterial;
  tireRubber: THREE.MeshStandardMaterial;
  gunMetal: THREE.MeshStandardMaterial;
  gunPolymer: THREE.MeshStandardMaterial;
  gunWood: THREE.MeshStandardMaterial;
  containerColors: THREE.MeshStandardMaterial[];
  jeepOlive: THREE.MeshStandardMaterial;
  jeepTan: THREE.MeshStandardMaterial;
  airdropRed: THREE.MeshStandardMaterial;
  airdropBlue: THREE.MeshStandardMaterial;
  houseWalls: THREE.MeshStandardMaterial[];
  roofTile: THREE.MeshStandardMaterial;
  roofSlate: THREE.MeshStandardMaterial;
  fuelCanopy: THREE.MeshStandardMaterial;
  contactShadow: THREE.MeshBasicMaterial;
  dispose: () => void;
}

export function createSharedMaterials(tex: ProceduralTextureSet): SharedMaterials {
  const mats: THREE.Material[] = [];
  const reg = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };

  const concrete = reg(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.concrete,
      bumpMap: tex.concreteBump,
      bumpScale: 0.04,
      roughness: 0.88,
      metalness: 0.05,
    }),
  );

  const darkSteel = reg(
    new THREE.MeshStandardMaterial({
      color: 0x3b4248,
      roughness: 0.36,
      metalness: 0.72,
    }),
  );

  const rustSteel = reg(
    new THREE.MeshStandardMaterial({
      color: 0x6c4c3b,
      bumpMap: tex.corrugatedBump,
      bumpScale: 0.08,
      roughness: 0.76,
      metalness: 0.38,
    }),
  );

  const woodCrate = reg(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.woodCrate,
      roughness: 0.84,
      metalness: 0.04,
    }),
  );

  const sandbag = reg(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.sandbag,
      roughness: 0.94,
      metalness: 0.0,
    }),
  );

  const glassDark = reg(
    new THREE.MeshStandardMaterial({
      color: 0x1a2834,
      roughness: 0.14,
      metalness: 0.82,
    }),
  );

  const tireRubber = reg(
    new THREE.MeshStandardMaterial({
      color: 0x1d1f21,
      roughness: 0.92,
      metalness: 0.04,
    }),
  );

  const gunMetal = reg(
    new THREE.MeshStandardMaterial({
      color: 0x2c3035,
      roughness: 0.28,
      metalness: 0.84,
    }),
  );

  const gunPolymer = reg(
    new THREE.MeshStandardMaterial({
      color: 0x1c1e22,
      roughness: 0.72,
      metalness: 0.12,
    }),
  );

  const gunWood = reg(
    new THREE.MeshStandardMaterial({
      color: 0x6f4728,
      roughness: 0.68,
      metalness: 0.06,
    }),
  );

  const containerPalette = [0x2f5373, 0x8a3d31, 0x455c3d, 0x9b7a35];
  const containerColors = containerPalette.map((hex) =>
    reg(
      new THREE.MeshStandardMaterial({
        color: hex,
        bumpMap: tex.corrugatedBump,
        bumpScale: 0.09,
        roughness: 0.64,
        metalness: 0.35,
      }),
    ),
  );

  const jeepOlive = reg(
    new THREE.MeshStandardMaterial({
      color: 0x4d593c,
      roughness: 0.74,
      metalness: 0.18,
    }),
  );

  const jeepTan = reg(
    new THREE.MeshStandardMaterial({
      color: 0x8e7c58,
      roughness: 0.72,
      metalness: 0.16,
    }),
  );

  const airdropRed = reg(
    new THREE.MeshStandardMaterial({
      color: 0xb92b27,
      roughness: 0.42,
      metalness: 0.22,
    }),
  );

  const airdropBlue = reg(
    new THREE.MeshStandardMaterial({
      color: 0x21588f,
      roughness: 0.52,
      metalness: 0.15,
    }),
  );

  const housePalette = [0xc9beaa, 0xb89e7c, 0xa8b0a3];
  const houseWalls = housePalette.map((hex) =>
    reg(
      new THREE.MeshStandardMaterial({
        color: hex,
        map: tex.concrete,
        bumpMap: tex.concreteBump,
        bumpScale: 0.03,
        roughness: 0.9,
        metalness: 0.03,
      }),
    ),
  );

  const roofTile = reg(
    new THREE.MeshStandardMaterial({
      color: 0x8f4732,
      bumpMap: tex.corrugatedBump,
      bumpScale: 0.06,
      roughness: 0.78,
      metalness: 0.08,
    }),
  );

  const roofSlate = reg(
    new THREE.MeshStandardMaterial({
      color: 0x454d55,
      bumpMap: tex.corrugatedBump,
      bumpScale: 0.05,
      roughness: 0.72,
      metalness: 0.2,
    }),
  );

  const fuelCanopy = reg(
    new THREE.MeshStandardMaterial({
      color: 0xd99b26,
      roughness: 0.45,
      metalness: 0.25,
    }),
  );

  const contactShadow = reg(
    new THREE.MeshBasicMaterial({
      map: tex.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.55,
    }),
  );

  return {
    concrete,
    darkSteel,
    rustSteel,
    woodCrate,
    sandbag,
    glassDark,
    tireRubber,
    gunMetal,
    gunPolymer,
    gunWood,
    containerColors,
    jeepOlive,
    jeepTan,
    airdropRed,
    airdropBlue,
    houseWalls,
    roofTile,
    roofSlate,
    fuelCanopy,
    contactShadow,
    dispose: () => {
      mats.forEach((m) => m.dispose());
    },
  };
}

/**
 * Composite 10-part Military Radar Tower (Central Erangel Landmark).
 * Returns the group + rotating radar dish reference.
 */
export function buildRadarTower(mats: SharedMaterials): { group: THREE.Group; dish: THREE.Object3D } {
  const group = new THREE.Group();

  // Concrete bunker pedestal
  const base = new THREE.Mesh(new THREE.BoxGeometry(5.2, 3.8, 5.2), mats.concrete);
  base.position.y = 1.9;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  // Heavy steel door recess
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.3, 0.2), mats.darkSteel);
  door.position.set(0, 1.15, 2.62);
  group.add(door);

  // 4 tapered steel lattice corner legs
  const legGeo = new THREE.CylinderGeometry(0.18, 0.26, 11.5, 6);
  const legOffsets: Array<[number, number]> = [
    [-1.6, -1.6],
    [1.6, -1.6],
    [-1.6, 1.6],
    [1.6, 1.6],
  ];
  legOffsets.forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(legGeo, mats.darkSteel);
    leg.position.set(lx * 0.85, 9.2, lz * 0.85);
    leg.rotation.z = lx > 0 ? 0.08 : -0.08;
    leg.rotation.x = lz > 0 ? -0.08 : 0.08;
    leg.castShadow = true;
    group.add(leg);
  });

  // Cross-brace rings along mast
  [6.5, 9.8, 13.0].forEach((h, idx) => {
    const s = 3.2 - idx * 0.55;
    const brace = new THREE.Mesh(new THREE.BoxGeometry(s, 0.24, s), mats.rustSteel);
    brace.position.y = h;
    group.add(brace);
  });

  // Upper observation catwalk deck + guardrails
  const deck = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.32, 4.4), mats.darkSteel);
  deck.position.y = 14.8;
  deck.castShadow = true;
  group.add(deck);

  const railGeo = new THREE.BoxGeometry(4.4, 0.85, 0.12);
  const railN = new THREE.Mesh(railGeo, mats.rustSteel);
  railN.position.set(0, 15.35, -2.14);
  const railS = railN.clone();
  railS.position.z = 2.14;
  group.add(railN, railS);

  // Rotating Radar Dish assembly
  const dishPivot = new THREE.Group();
  dishPivot.position.y = 16.4;

  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 2.2, 8), mats.darkSteel);
  dishPivot.add(mast);

  // Parabolic-like curved reflector panels
  const reflector = new THREE.Mesh(
    new THREE.CylinderGeometry(2.5, 2.5, 2.1, 12, 1, true, -Math.PI * 0.36, Math.PI * 0.72),
    mats.concrete,
  );
  reflector.rotation.z = Math.PI / 2;
  reflector.position.set(0, 1.3, -0.5);
  reflector.material = mats.concrete;
  dishPivot.add(reflector);

  const feedHorn = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 1.9, 6), mats.darkSteel);
  feedHorn.rotation.x = Math.PI / 2;
  feedHorn.position.set(0, 1.3, 0.9);
  dishPivot.add(feedHorn);

  // Aviation beacon light (static amber/red emissive orb)
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xff4526,
    emissive: 0xff3b1f,
    emissiveIntensity: 1.8,
    roughness: 0.2,
  });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), beaconMat);
  beacon.position.set(0, 2.8, 0);
  dishPivot.add(beacon);

  group.add(dishPivot);
  return { group, dish: dishPivot };
}

/**
 * Composite 7-part Military Arch Hangar (open front & back for walk-through gunfights).
 */
export function buildMilitaryHangar(mats: SharedMaterials): THREE.Group {
  const group = new THREE.Group();

  // Concrete slab floor (offset slightly above ground so no Z-fighting)
  const floor = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.2, 15.4), mats.concrete);
  floor.position.y = 0.08;
  floor.receiveShadow = true;
  group.add(floor);

  // Left & Right concrete/steel walls
  const wallGeo = new THREE.BoxGeometry(0.95, 5.1, 15.0);
  const wallL = new THREE.Mesh(wallGeo, mats.concrete);
  wallL.position.set(-5.8, 2.6, 0);
  wallL.castShadow = true;
  wallL.receiveShadow = true;
  const wallR = wallL.clone();
  wallR.position.x = 5.8;
  group.add(wallL, wallR);

  // Corrugated arched roof shell
  const roof = new THREE.Mesh(
    new THREE.CylinderGeometry(6.35, 6.35, 15.2, 14, 1, true, 0, Math.PI),
    mats.rustSteel,
  );
  roof.rotation.z = Math.PI / 2;
  roof.rotation.y = Math.PI / 2;
  roof.position.y = 4.95;
  roof.material.side = THREE.DoubleSide;
  roof.castShadow = true;
  roof.receiveShadow = true;
  group.add(roof);

  // Steel structural arch ribs at front, middle, back
  [-7.2, 0, 7.2].forEach((rz) => {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(6.15, 0.22, 6, 16, Math.PI), mats.darkSteel);
    rib.position.set(0, 4.95, rz);
    group.add(rib);
  });

  // Doorway header beams framing both wide entryways
  [-7.35, 7.35].forEach((ez) => {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.55, 0.45), mats.darkSteel);
    beam.position.set(0, 4.9, ez);
    group.add(beam);
  });

  return group;
}

/**
 * Composite 5-part Corrugated Shipping Container (Georgopol style).
 */
export function buildShippingContainer(mats: SharedMaterials, colorIdx = 0): THREE.Group {
  const group = new THREE.Group();
  const bodyMat = mats.containerColors[colorIdx % mats.containerColors.length];

  const main = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.75, 6.2), bodyMat);
  main.position.y = 1.42;
  main.castShadow = true;
  main.receiveShadow = true;
  group.add(main);

  // Top & bottom corner steel framing rails
  const frameGeo = new THREE.BoxGeometry(2.74, 0.18, 6.32);
  const topFrame = new THREE.Mesh(frameGeo, mats.darkSteel);
  topFrame.position.y = 2.78;
  const botFrame = new THREE.Mesh(frameGeo, mats.darkSteel);
  botFrame.position.y = 0.09;
  group.add(topFrame, botFrame);

  // Locking bars on front doors
  [-0.55, 0.55].forEach((bx) => {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.5, 6), mats.darkSteel);
    bar.position.set(bx, 1.42, 3.13);
    group.add(bar);
  });

  return group;
}

/**
 * Composite 6-part Elevated Wooden/Steel Watchtower.
 */
export function buildWatchtower(mats: SharedMaterials): THREE.Group {
  const group = new THREE.Group();

  const postGeo = new THREE.BoxGeometry(0.28, 6.2, 0.28);
  const corners: Array<[number, number]> = [
    [-1.35, -1.35],
    [1.35, -1.35],
    [-1.35, 1.35],
    [1.35, 1.35],
  ];
  corners.forEach(([x, z]) => {
    const post = new THREE.Mesh(postGeo, mats.darkSteel);
    post.position.set(x, 3.1, z);
    post.castShadow = true;
    group.add(post);
  });

  // Elevated guard deck
  const deck = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.24, 3.2), mats.woodCrate);
  deck.position.y = 4.1;
  deck.castShadow = true;
  deck.receiveShadow = true;
  group.add(deck);

  // Sandbag parapet waist wall around deck
  const wallFB = new THREE.BoxGeometry(3.2, 1.05, 0.22);
  const wF = new THREE.Mesh(wallFB, mats.sandbag);
  wF.position.set(0, 4.7, 1.5);
  const wB = wF.clone();
  wB.position.z = -1.5;
  const wallLR = new THREE.BoxGeometry(0.22, 1.05, 2.8);
  const wL = new THREE.Mesh(wallLR, mats.sandbag);
  wL.position.set(-1.5, 4.7, 0);
  const wR = wL.clone();
  wR.position.x = 1.5;
  group.add(wF, wB, wL, wR);

  // Sloped corrugated roof canopy
  const roof = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.16, 3.8), mats.rustSteel);
  roof.position.y = 6.35;
  roof.rotation.x = 0.08;
  roof.castShadow = true;
  group.add(roof);

  return group;
}

/**
 * Composite 4-part Sandbag Tactical Barricade Bunker.
 */
export function buildSandbagBunker(mats: SharedMaterials): THREE.Group {
  const group = new THREE.Group();

  const lower = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.72, 1.15), mats.sandbag);
  lower.position.y = 0.36;
  lower.castShadow = true;
  lower.receiveShadow = true;
  group.add(lower);

  const upper = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.56, 0.85), mats.sandbag);
  upper.position.y = 0.98;
  upper.castShadow = true;
  upper.receiveShadow = true;
  group.add(upper);

  // Corner wooden reinforcement posts
  [-1.95, 1.95].forEach((px) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 1.45, 6), mats.woodCrate);
    post.position.set(px, 0.72, 0);
    group.add(post);
  });

  return group;
}

/**
 * Composite 4-part Stacked Military Wooden Supply Crates.
 */
export function buildCrateCluster(mats: SharedMaterials): THREE.Group {
  const group = new THREE.Group();

  const c1 = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.15, 1.3), mats.woodCrate);
  c1.position.set(-0.55, 0.58, 0.15);
  c1.rotation.y = 0.12;
  c1.castShadow = true;
  c1.receiveShadow = true;
  group.add(c1);

  const c2 = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.95, 1.15), mats.woodCrate);
  c2.position.set(0.68, 0.48, -0.2);
  c2.rotation.y = -0.25;
  c2.castShadow = true;
  c2.receiveShadow = true;
  group.add(c2);

  const c3 = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.78, 0.88), mats.woodCrate);
  c3.position.set(-0.35, 1.54, 0.05);
  c3.rotation.y = 0.4;
  c3.castShadow = true;
  group.add(c3);

  // Fuel drum accent
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 1.0, 10), mats.airdropRed);
  drum.position.set(0.75, 0.5, 0.75);
  drum.castShadow = true;
  group.add(drum);

  return group;
}

/**
 * Composite 10-part Classic BGMI UAZ Tactical Military Jeep Prop (Hard Cover).
 */
export function buildUazJeep(mats: SharedMaterials, colorVariant = 0): THREE.Group {
  const group = new THREE.Group();
  const bodyMat = colorVariant % 2 === 0 ? mats.jeepOlive : mats.jeepTan;

  // Lower chassis hull
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.72, 4.15), bodyMat);
  chassis.position.y = 0.82;
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  group.add(chassis);

  // Hood slope
  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.35, 1.45), bodyMat);
  hood.position.set(0, 1.24, 1.28);
  hood.castShadow = true;
  group.add(hood);

  // Upper cabin canopy
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.78, 2.35), bodyMat);
  cabin.position.set(0, 1.56, -0.58);
  cabin.castShadow = true;
  group.add(cabin);

  // Glossy dark windshield & side windows
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.52, 0.08), mats.glassDark);
  windshield.position.set(0, 1.54, 0.58);
  windshield.rotation.x = -0.22;
  group.add(windshield);

  // Front steel bullbar bumper
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.24, 0.24), mats.darkSteel);
  bumper.position.set(0, 0.62, 2.18);
  group.add(bumper);

  // Headlights
  const lightMat = new THREE.MeshStandardMaterial({
    color: 0xf4ecd0,
    emissive: 0xffe4a0,
    emissiveIntensity: 0.45,
    roughness: 0.15,
  });
  [-0.64, 0.64].forEach((hx) => {
    const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.1, 8), lightMat);
    hl.rotation.x = Math.PI / 2;
    hl.position.set(hx, 1.02, 2.09);
    group.add(hl);
  });

  // 4 Wheels + metallic hubs
  const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.3, 12);
  const rimGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.32, 8);
  const wheelPos: Array<[number, number]> = [
    [-0.98, 1.32],
    [0.98, 1.32],
    [-0.98, -1.28],
    [0.98, -1.28],
  ];
  wheelPos.forEach(([wx, wz]) => {
    const wheel = new THREE.Mesh(wheelGeo, mats.tireRubber);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(wx, 0.42, wz);
    wheel.castShadow = true;
    const rim = new THREE.Mesh(rimGeo, mats.darkSteel);
    rim.rotation.z = Math.PI / 2;
    rim.position.set(wx, 0.42, wz);
    group.add(wheel, rim);
  });

  // Rear spare tire
  const spare = new THREE.Mesh(wheelGeo, mats.tireRubber);
  spare.rotation.x = Math.PI / 2;
  spare.position.set(0, 1.08, -2.18);
  group.add(spare);

  // Ground contact shadow
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(2.6, 16), mats.contactShadow);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  group.add(shadow);

  return group;
}

/**
 * Composite 10-part Classic BGMI Two-Story Pochinki / Miramar Compound House.
 */
export function buildCompoundHouse(mats: SharedMaterials, colorVariant = 0): THREE.Group {
  const group = new THREE.Group();
  const wallMat = mats.houseWalls[colorVariant % mats.houseWalls.length];
  const roofMat = colorVariant % 2 === 0 ? mats.roofTile : mats.roofSlate;

  // Stone foundation plinth
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(7.3, 0.55, 6.3), mats.concrete);
  plinth.position.y = 0.275;
  plinth.receiveShadow = true;
  group.add(plinth);

  // Two-story plastered walls
  const body = new THREE.Mesh(new THREE.BoxGeometry(6.9, 5.1, 5.9), wallMat);
  body.position.y = 3.1;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Second-floor belt cornice trim
  const trim = new THREE.Mesh(new THREE.BoxGeometry(7.1, 0.22, 6.1), mats.concrete);
  trim.position.y = 3.0;
  group.add(trim);

  // Pitched hip roof pyramid + eaves overhang
  const roof = new THREE.Mesh(new THREE.ConeGeometry(5.35, 2.25, 4), roofMat);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.04, 1, 0.9);
  roof.position.y = 6.72;
  roof.castShadow = true;
  roof.receiveShadow = true;
  group.add(roof);

  // Brick chimney
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.5, 0.7), mats.rustSteel);
  chimney.position.set(1.8, 7.15, -1.1);
  group.add(chimney);

  // Front wooden doorway + doorstep
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.15, 0.16), mats.gunWood);
  door.position.set(0, 1.62, 2.98);
  group.add(door);

  const awning = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.14, 0.85), mats.darkSteel);
  awning.position.set(0, 2.78, 3.28);
  group.add(awning);

  // Dark tactical windows across ground & upper floors (front, back, sides)
  const winGeoFB = new THREE.BoxGeometry(1.1, 1.05, 0.14);
  const winGeoLR = new THREE.BoxGeometry(0.14, 1.05, 1.1);
  const fbCoords: Array<[number, number, number]> = [
    [-2.05, 1.85, 2.96],
    [2.05, 1.85, 2.96],
    [-2.05, 4.3, 2.96],
    [0, 4.3, 2.96],
    [2.05, 4.3, 2.96],
    [-1.8, 4.3, -2.96],
    [1.8, 4.3, -2.96],
  ];
  fbCoords.forEach(([wx, wy, wz]) => {
    const win = new THREE.Mesh(winGeoFB, mats.glassDark);
    win.position.set(wx, wy, wz);
    group.add(win);
  });

  const lrCoords: Array<[number, number, number]> = [
    [-3.46, 4.3, -1.3],
    [-3.46, 4.3, 1.3],
    [3.46, 4.3, -1.3],
    [3.46, 4.3, 1.3],
  ];
  lrCoords.forEach(([wx, wy, wz]) => {
    const win = new THREE.Mesh(winGeoLR, mats.glassDark);
    win.position.set(wx, wy, wz);
    group.add(win);
  });

  return group;
}

/**
 * Composite 9-part BGMI Roadside Fuel Station / Guard Canopy.
 */
export function buildFuelStation(mats: SharedMaterials): THREE.Group {
  const group = new THREE.Group();

  // Concrete forecourt apron
  const pad = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.16, 5.8), mats.concrete);
  pad.position.y = 0.08;
  pad.receiveShadow = true;
  group.add(pad);

  // Raised center pump island
  const island = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.28, 4.4), mats.concrete);
  island.position.y = 0.24;
  group.add(island);

  // Two steel support columns
  [-1.7, 1.7].forEach((cz) => {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.42, 4.1, 0.42), mats.darkSteel);
    col.position.set(0, 2.2, cz);
    col.castShadow = true;
    group.add(col);
  });

  // Two red/steel fuel dispensers
  [-0.75, 0.75].forEach((pz) => {
    const pump = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.55, 0.55), mats.airdropRed);
    pump.position.set(0, 1.12, pz);
    pump.castShadow = true;
    group.add(pump);

    const screen = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.4, 0.36), mats.glassDark);
    screen.position.set(0, 1.48, pz);
    group.add(screen);
  });

  // Overhead canopy roof + signature amber BGMI roadside fascia stripe
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.55, 5.6), mats.concrete);
  canopy.position.y = 4.45;
  canopy.castShadow = true;
  canopy.receiveShadow = true;
  group.add(canopy);

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(8.72, 0.22, 5.72), mats.fuelCanopy);
  stripe.position.y = 4.56;
  group.add(stripe);

  return group;
}

/**
 * Composite 8-part Industrial Steel Water Tower (Long-range skyline navigation landmark).
 */
export function buildWaterTower(mats: SharedMaterials): THREE.Group {
  const group = new THREE.Group();

  // Concrete pad
  const pad = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.3, 4.2), mats.concrete);
  pad.position.y = 0.15;
  group.add(pad);

  // 4 angled steel legs
  const legGeo = new THREE.CylinderGeometry(0.14, 0.18, 9.2, 6);
  const corners: Array<[number, number]> = [
    [-1.4, -1.4],
    [1.4, -1.4],
    [-1.4, 1.4],
    [1.4, 1.4],
  ];
  corners.forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(legGeo, mats.darkSteel);
    leg.position.set(lx * 0.85, 4.7, lz * 0.85);
    leg.rotation.z = lx > 0 ? 0.06 : -0.06;
    leg.rotation.x = lz > 0 ? -0.06 : 0.06;
    leg.castShadow = true;
    group.add(leg);
  });

  // Mid cross-brace collar
  const collar = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.22, 2.6), mats.rustSteel);
  collar.position.y = 4.8;
  group.add(collar);

  // Cylindrical steel tank body
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.15, 3.2, 14), mats.rustSteel);
  tank.position.y = 10.6;
  tank.castShadow = true;
  tank.receiveShadow = true;
  group.add(tank);

  // Conical steel roof cap
  const cap = new THREE.Mesh(new THREE.ConeGeometry(2.35, 1.35, 14), mats.darkSteel);
  cap.position.y = 12.85;
  cap.castShadow = true;
  group.add(cap);

  return group;
}

/**
 * Builds composite 3D gun models used both in First-Person Viewmodel and held by characters.
 */
export function buildWeaponMesh(weaponId: WeaponId, mats: SharedMaterials): THREE.Group {
  const g = new THREE.Group();

  if (weaponId === 'kar98k' || weaponId === 'awm') {
    const stockMat = weaponId === 'awm' ? mats.jeepOlive : mats.gunWood;
    // Long sniper stock & receiver
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.1, 0.62), stockMat);
    stock.position.set(0, -0.02, 0.16);
    g.add(stock);

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.72, 8), mats.gunMetal);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.025, -0.34);
    g.add(barrel);

    // High-power optic scope tube + objective bell
    const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.024, 0.34, 10), mats.gunPolymer);
    scope.rotation.x = Math.PI / 2;
    scope.position.set(0, 0.092, -0.02);
    g.add(scope);

    const scopeLens = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.026, 0.07, 10), mats.gunMetal);
    scopeLens.rotation.x = Math.PI / 2;
    scopeLens.position.set(0, 0.092, -0.19);
    g.add(scopeLens);

    // Muzzle brake on AWM
    if (weaponId === 'awm') {
      const brake = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.044, 0.09), mats.gunMetal);
      brake.position.set(0, 0.025, -0.71);
      g.add(brake);
    }
  } else if (weaponId === 'ump45') {
    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.11, 0.42), mats.gunPolymer);
    receiver.position.set(0, 0.01, -0.04);
    g.add(receiver);

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.24, 8), mats.gunMetal);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.02, -0.32);
    g.add(barrel);

    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.22, 0.055), mats.gunMetal);
    mag.position.set(0, -0.13, -0.1);
    mag.rotation.x = 0.14;
    g.add(mag);

    const optic = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.048, 0.09), mats.gunMetal);
    optic.position.set(0, 0.088, -0.02);
    g.add(optic);
  } else {
    // M416 Tactical Assault Rifle (Desert Tan + Gunmetal Rail + Holo Sight)
    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.105, 0.42), mats.gunPolymer);
    receiver.position.set(0, 0.01, 0.0);
    g.add(receiver);

    const upperRail = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.022, 0.64), mats.gunMetal);
    upperRail.position.set(0, 0.072, -0.14);
    g.add(upperRail);

    const handguard = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.074, 0.3), mats.jeepTan);
    handguard.position.set(0, 0.018, -0.34);
    g.add(handguard);

    const foregrip = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.09, 0.044), mats.gunPolymer);
    foregrip.position.set(0, -0.055, -0.32);
    foregrip.rotation.x = 0.25;
    g.add(foregrip);

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.018, 0.26, 8), mats.gunMetal);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.02, -0.58);
    g.add(barrel);

    const compensator = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.02, 0.065, 8), mats.darkSteel);
    compensator.rotation.x = Math.PI / 2;
    compensator.position.set(0, 0.02, -0.72);
    g.add(compensator);

    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.1, 0.24), mats.jeepTan);
    stock.position.set(0, 0.0, 0.31);
    g.add(stock);

    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.19, 0.072), mats.gunMetal);
    mag.position.set(0, -0.12, -0.08);
    mag.rotation.x = 0.18;
    g.add(mag);

    // Open-frame Holo sight housing + glowing red center bead
    const holoBase = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.022, 0.1), mats.gunPolymer);
    holoBase.position.set(0, 0.088, 0.02);
    const holoL = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.048, 0.085), mats.gunMetal);
    holoL.position.set(-0.024, 0.118, 0.02);
    const holoR = holoL.clone();
    holoR.position.x = 0.024;
    const holoTop = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.009, 0.085), mats.gunMetal);
    holoTop.position.set(0, 0.142, 0.02);
    g.add(holoBase, holoL, holoR, holoTop);
  }

  return g;
}

export function buildViewmodelRig(mats: SharedMaterials): ViewmodelRig {
  const root = new THREE.Group();
  const gunPivot = new THREE.Group();
  gunPivot.scale.setScalar(0.84);
  root.add(gunPivot);

  const ids: WeaponId[] = ['m416', 'kar98k', 'ump45', 'awm'];
  const models = {} as Record<WeaponId, THREE.Group>;
  ids.forEach((id) => {
    const m = buildWeaponMesh(id, mats);
    m.visible = id === 'm416';
    gunPivot.add(m);
    models[id] = m;
  });

  const flashMat = new THREE.MeshBasicMaterial({
    color: 0xffd26a,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
  });
  const muzzleFlash = new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 0), flashMat);
  muzzleFlash.position.set(0, 0.025, -0.76);
  muzzleFlash.visible = false;
  gunPivot.add(muzzleFlash);

  return { root, gunPivot, models, muzzleFlash };
}

/**
 * Composite 10-part Tactical Operator (used for Player TPP avatar and 4 distinct AI Bot archetypes).
 */
export function buildOperatorRig(
  mats: SharedMaterials,
  role: 'player' | BotArchetype,
): OperatorRig {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  // Distinct readable tactical palettes per archetype
  let vestHex = 0x2c3b4a;
  let clothHex = 0x3b4340;
  let helmetHex = 0x262c30;
  let accentHex = 0xe3a83b;
  let weaponId: WeaponId = 'm416';
  let heavyHelmet = false;

  if (role === 'player') {
    vestHex = 0x26323d;
    clothHex = 0x3f4a3c;
    helmetHex = 0x2d3438;
    accentHex = 0xf0b23a;
    weaponId = 'm416';
  } else if (role === 'rusher') {
    vestHex = 0x8c2a24;
    clothHex = 0x2b2d30;
    helmetHex = 0x451f1e;
    accentHex = 0xff5a36;
    weaponId = 'ump45';
  } else if (role === 'sniper') {
    vestHex = 0x4e5e3b;
    clothHex = 0x626b49;
    helmetHex = 0x434f32;
    accentHex = 0x99d959;
    weaponId = 'kar98k';
  } else if (role === 'juggernaut') {
    vestHex = 0x1e2024;
    clothHex = 0x2d3036;
    helmetHex = 0x181b1f;
    accentHex = 0xf59e0b;
    weaponId = 'm416';
    heavyHelmet = true;
  } else {
    // rifleman
    vestHex = 0x2f4b6e;
    clothHex = 0x4d4a40;
    helmetHex = 0x2b3b4e;
    accentHex = 0x4da6ff;
    weaponId = 'm416';
  }

  const vestMat = new THREE.MeshStandardMaterial({ color: vestHex, roughness: 0.72, metalness: 0.14 });
  const clothMat = new THREE.MeshStandardMaterial({ color: clothHex, roughness: 0.88, metalness: 0.04 });
  const helmetMat = new THREE.MeshStandardMaterial({ color: helmetHex, roughness: 0.42, metalness: 0.45 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xc89a78, roughness: 0.78, metalness: 0.02 });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    roughness: 0.45,
    metalness: 0.25,
  });

  const hitMeshes: THREE.Mesh[] = [];

  // Ground contact shadow
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.68, 12), mats.contactShadow);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.025;
  root.add(shadow);

  // Legs (articulated at hip height 0.86m)
  const makeLeg = (xOff: number): THREE.Group => {
    const leg = new THREE.Group();
    leg.position.set(xOff, 0.84, 0);
    const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.72, 0.24), clothMat);
    thigh.position.y = -0.36;
    thigh.castShadow = true;
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.2, 0.32), mats.tireRubber);
    boot.position.set(0, -0.74, -0.04);
    leg.add(thigh, boot);
    hitMeshes.push(thigh);
    return leg;
  };
  const leftLeg = makeLeg(-0.16);
  const rightLeg = makeLeg(0.16);
  bodyPivot.add(leftLeg, rightLeg);

  // Torso + Armor Vest + Tactical Backpack
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.64, 0.32), vestMat);
  torso.position.y = 1.18;
  torso.castShadow = true;
  torso.receiveShadow = true;
  bodyPivot.add(torso);
  hitMeshes.push(torso);

  const shoulderBand = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.1, 0.34), accentMat);
  shoulderBand.position.y = 1.42;
  bodyPivot.add(shoulderBand);

  const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.48, 0.22), clothMat);
  backpack.position.set(0, 1.2, 0.24);
  backpack.castShadow = true;
  bodyPivot.add(backpack);

  // Head + Tactical Helmet (Spetsnaz Lv.3 visor on Juggernaut!)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.54, 0);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.28, 0.27), skinMat);
  head.position.y = 0.14;
  head.castShadow = true;
  headGroup.add(head);
  hitMeshes.push(head);

  const helmet = new THREE.Mesh(
    new THREE.SphereGeometry(heavyHelmet ? 0.22 : 0.195, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.62),
    helmetMat,
  );
  helmet.position.y = 0.18;
  helmet.castShadow = true;
  headGroup.add(helmet);
  hitMeshes.push(helmet);

  const visor = new THREE.Mesh(
    new THREE.BoxGeometry(heavyHelmet ? 0.26 : 0.22, heavyHelmet ? 0.15 : 0.08, 0.06),
    mats.glassDark,
  );
  visor.position.set(0, heavyHelmet ? 0.13 : 0.18, -0.15);
  headGroup.add(visor);
  bodyPivot.add(headGroup);

  // Arms + Weapon anchor
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.35, 1.4, 0);
  const lMesh = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.56, 0.16), clothMat);
  lMesh.position.y = -0.22;
  lMesh.rotation.x = 0.72;
  lMesh.position.z = -0.16;
  leftArm.add(lMesh);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.35, 1.4, 0);
  const rMesh = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.56, 0.16), clothMat);
  rMesh.position.y = -0.22;
  rMesh.rotation.x = 0.95;
  rMesh.position.z = -0.18;
  rightArm.add(rMesh);

  const weaponAnchor = new THREE.Group();
  weaponAnchor.position.set(-0.08, -0.22, -0.34);
  const gun = buildWeaponMesh(weaponId, mats);
  gun.scale.setScalar(0.95);
  weaponAnchor.add(gun);
  rightArm.add(weaponAnchor);

  const flashMat = new THREE.MeshBasicMaterial({
    color: 0xffd26a,
    transparent: true,
    opacity: 0.95,
  });
  const muzzleFlash = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), flashMat);
  muzzleFlash.position.set(0, 0.02, -0.68);
  muzzleFlash.visible = false;
  weaponAnchor.add(muzzleFlash);

  let telegraphBeam: THREE.Mesh | undefined;
  if (role === 'sniper' || role === 'juggernaut') {
    const beamMat = new THREE.MeshBasicMaterial({
      color: role === 'sniper' ? 0xff2a2a : 0xffaa22,
      transparent: true,
      opacity: 0.8,
    });
    telegraphBeam = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), beamMat);
    telegraphBeam.position.set(0, 0.08, -0.58);
    telegraphBeam.visible = false;
    weaponAnchor.add(telegraphBeam);
  }

  bodyPivot.add(leftArm, rightArm);

  return {
    root,
    bodyPivot,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    headGroup,
    weaponAnchor,
    hitMeshes,
    muzzleFlash,
    telegraphBeam,
  };
}

/**
 * Iconic BGMI Red & Blue Air Drop Crate + Canopy Parachute.
 */
export function buildAirdropCrate(mats: SharedMaterials): { group: THREE.Group; chute: THREE.Group } {
  const group = new THREE.Group();

  const crateBase = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.35, 1.6), mats.airdropRed);
  crateBase.position.y = 0.68;
  crateBase.castShadow = true;
  crateBase.receiveShadow = true;
  group.add(crateBase);

  const tarp = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.42, 1.68), mats.airdropBlue);
  tarp.position.y = 1.24;
  tarp.castShadow = true;
  group.add(tarp);

  // Corner steel straps
  const strap = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.14, 1.7), mats.darkSteel);
  strap.position.y = 0.22;
  group.add(strap);

  // Parachute canopy (hidden once landed)
  const chute = new THREE.Group();
  chute.position.y = 1.45;
  const canopy = new THREE.Mesh(
    new THREE.SphereGeometry(3.2, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.46),
    new THREE.MeshStandardMaterial({ color: 0xe6e1d3, roughness: 0.9, side: THREE.DoubleSide }),
  );
  canopy.position.y = 4.2;
  chute.add(canopy);

  const cordGeo = new THREE.CylinderGeometry(0.015, 0.015, 4.4, 4);
  [
    [-1.4, -1.4],
    [1.4, -1.4],
    [-1.4, 1.4],
    [1.4, 1.4],
  ].forEach(([cx, cz]) => {
    const cord = new THREE.Mesh(cordGeo, mats.darkSteel);
    cord.position.set(cx * 0.55, 2.3, cz * 0.55);
    cord.rotation.z = cx > 0 ? -0.32 : 0.32;
    cord.rotation.x = cz > 0 ? 0.32 : -0.32;
    chute.add(cord);
  });

  group.add(chute);
  return { group, chute };
}

/**
 * Composite C-130 Tactical Transport Plane flying overhead during Air Drop!
 */
export function buildTransportPlane(mats: SharedMaterials): THREE.Group {
  const group = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({ color: 0x4c544f, roughness: 0.65, metalness: 0.35 });

  const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.15, 13, 10), hullMat);
  fuselage.rotation.x = Math.PI / 2;
  group.add(fuselage);

  const nose = new THREE.Mesh(new THREE.ConeGeometry(1.1, 2.8, 10), hullMat);
  nose.rotation.x = -Math.PI / 2;
  nose.position.z = -7.8;
  group.add(nose);

  const wings = new THREE.Mesh(new THREE.BoxGeometry(19, 0.28, 2.4), hullMat);
  wings.position.set(0, 0.65, -0.5);
  group.add(wings);

  const tailFin = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.2, 2.2), hullMat);
  tailFin.position.set(0, 1.8, 5.4);
  group.add(tailFin);

  const hStab = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.22, 1.4), hullMat);
  hStab.position.set(0, 0.8, 5.6);
  group.add(hStab);

  // 4 turboprop engines
  [-5.6, -2.8, 2.8, 5.6].forEach((ex) => {
    const eng = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 1.8, 8), mats.darkSteel);
    eng.rotation.x = Math.PI / 2;
    eng.position.set(ex, 0.35, -1.6);
    group.add(eng);
  });

  return group;
}

/**
 * Distinct grounded 3D pickup meshes (Medkit, Energy Boost, Armor Vest, Spetsnaz Helmet, Ammo Crate).
 */
export function buildLootPickupMesh(kind: LootKind, mats: SharedMaterials): THREE.Group {
  const g = new THREE.Group();

  // Subtle glowing ground ring so loot reads clearly at a glance
  const ringColor =
    kind === 'medkit'
      ? 0x38d399
      : kind === 'boost'
        ? 0xf59e0b
        : kind === 'armor' || kind === 'helmet'
          ? 0x60a5fa
          : kind === 'awm' || kind === 'airdrop'
            ? 0xef4444
            : 0xeab308;

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.42, 0.56, 16),
    new THREE.MeshBasicMaterial({
      color: ringColor,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.04;
  g.add(ring);

  if (kind === 'medkit') {
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(0.54, 0.24, 0.42),
      new THREE.MeshStandardMaterial({ color: 0xebeae4, roughness: 0.48 }),
    );
    box.position.y = 0.24;
    const crossH = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.04, 0.08),
      new THREE.MeshStandardMaterial({ color: 0xd93025, roughness: 0.4 }),
    );
    crossH.position.y = 0.37;
    const crossV = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.04, 0.24),
      new THREE.MeshStandardMaterial({ color: 0xd93025, roughness: 0.4 }),
    );
    crossV.position.y = 0.37;
    g.add(box, crossH, crossV);
  } else if (kind === 'boost') {
    const can = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.34, 10),
      new THREE.MeshStandardMaterial({ color: 0xe68a19, roughness: 0.25, metalness: 0.65 }),
    );
    can.position.y = 0.28;
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.1, 0.05, 10),
      mats.darkSteel,
    );
    cap.position.y = 0.47;
    g.add(can, cap);
  } else if (kind === 'helmet') {
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.65),
      new THREE.MeshStandardMaterial({ color: 0x2b3640, roughness: 0.35, metalness: 0.55 }),
    );
    dome.position.y = 0.24;
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.08), mats.glassDark);
    visor.position.set(0, 0.22, -0.18);
    g.add(dome, visor);
  } else if (kind === 'armor') {
    const vest = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.46, 0.22),
      new THREE.MeshStandardMaterial({ color: 0x2f3c4c, roughness: 0.65, metalness: 0.2 }),
    );
    vest.position.y = 0.32;
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.26), mats.darkSteel);
    plate.position.y = 0.34;
    g.add(vest, plate);
  } else {
    // Ammo / Death Loot Box
    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.34, 0.4), mats.woodCrate);
    crate.position.y = 0.24;
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.08, 0.42), mats.darkSteel);
    band.position.y = 0.28;
    g.add(crate, band);
  }

  return g;
}
