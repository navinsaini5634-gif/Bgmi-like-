import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type {
  BotArchetype,
  CameraMode,
  ControlSettings,
  DifficultyMode,
  GamePhase,
  GyroMode,
  GyroStatus,
  HudSnapshot,
  KillFeedEntry,
  LootKind,
  MapId,
  MatchStats,
  MinimapBlip,
  NearbyLootPrompt,
  WaypointMarker,
  WeaponId,
  WeaponSlotState,
  ZoneState,
} from './types';
import {
  ISLAND_RADIUS,
  PLAYER_SPAWN,
  WATER_LEVEL,
  buildWorldLayout,
  getMapConfig,
  getNearestCompoundName,
  groundHeightAt,
  raycastObstacles,
  resolveEntityCollisions,
  roadWeightAt,
  type WorldLayout,
} from './terrain';
import {
  computeNormalizedLandscapeX,
  transformPointerDelta,
} from './orientation';
import {
  DEFAULT_CONTROL_SETTINGS,
  clampControlSettings,
  computeEffectiveLookScale,
  computeGyroAimDelta,
  computeGyroQuaternionDelta,
  computeOrientationQuaternion,
  isGyroActiveForState,
  loadControlSettings,
  saveControlSettings,
} from './gyro';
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
import { TacticalAudio } from './audio';
import { createProceduralTextures, type ProceduralTextureSet } from './textures';
import {
  buildAirdropCrate,
  buildCompoundHouse,
  buildCrateCluster,
  buildFuelStation,
  buildLootPickupMesh,
  buildMilitaryHangar,
  buildOperatorRig,
  buildRadarTower,
  buildSandbagBunker,
  buildShippingContainer,
  buildTransportPlane,
  buildUazJeep,
  buildViewmodelRig,
  buildWatchtower,
  buildWaterTower,
  createSharedMaterials,
  type OperatorRig,
  type SharedMaterials,
  type ViewmodelRig,
} from './models';

const BOT_CALLSIGNS = [
  'KRONOS_IN',
  'VIPER_77',
  'SHAKTI_OP',
  'GHOST_DEL',
  'RAVEN_99',
  'TIGER_BLR',
  'COBALT_4',
  'SHADOW_MUM',
  'ZERO_K',
  'STORM_GG',
  'ALPHA_IND',
  'BLITZ_88',
  'NOVA_X',
  'DELTA_6',
  'STRIKER_9',
];

const BOT_ARCHETYPES: BotArchetype[] = [
  'rifleman',
  'rusher',
  'sniper',
  'rifleman',
  'rusher',
  'juggernaut',
  'sniper',
  'rifleman',
  'rusher',
  'sniper',
  'rifleman',
  'juggernaut',
  'rusher',
  'rifleman',
  'sniper',
];

interface BotEntity {
  id: number;
  name: string;
  archetype: BotArchetype;
  weaponId: WeaponId;
  x: number;
  y: number;
  z: number;
  yaw: number;
  hp: number;
  maxHp: number;
  helmetLevel: 0 | 1 | 2 | 3;
  vestLevel: 0 | 1 | 2 | 3;
  alive: boolean;
  koTimer: number; // >0 while playing topple transition
  hitFlashTimer: number;
  fireCooldown: number;
  telegraphTimer: number; // >0 while sniper/heavy winds up shot
  strafeDir: number;
  strafeSwitchTimer: number;
  patrolX: number;
  patrolZ: number;
  gaitPhase: number;
  muzzleTimer: number;
  firingAlertTimer: number;
  rig: OperatorRig;
}

interface LootEntity {
  id: string;
  kind: LootKind;
  x: number;
  y: number;
  z: number;
  label: string;
  sublabel: string;
  collected: boolean;
  mesh: THREE.Group;
}

interface TracerSlot {
  mesh: THREE.Mesh;
  active: boolean;
  life: number;
  maxLife: number;
}

interface ParticleSlot {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  scale: number;
  color: THREE.Color;
  gravity: number;
}

// Pre-allocated scratch math helpers (Zero-GC in animation loop)
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class BattlegroundEngine {
  private container: HTMLElement;
  private onHudUpdate: (snap: HudSnapshot) => void;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private textures: ProceduralTextureSet;
  private mats: SharedMaterials;
  private audio: TacticalAudio;
  private layout!: WorldLayout;

  // Dynamic world refs
  private worldGroup = new THREE.Group();
  private hemiLight!: THREE.HemisphereLight;
  private sunLight!: THREE.DirectionalLight;
  private radarDish: THREE.Object3D | null = null;
  private blueZoneMesh!: THREE.Mesh;
  private playerRig!: OperatorRig;
  private viewmodel!: ViewmodelRig;
  private bots: BotEntity[] = [];
  private loots: LootEntity[] = [];

  // Airdrop state
  private airdropPlane!: THREE.Group;
  private airdropCrate!: { group: THREE.Group; chute: THREE.Group };
  private airdropState: 'idle' | 'flying' | 'falling' | 'landed' | 'looted' = 'idle';
  private airdropTimer = 0;
  private airdropX = 8;
  private airdropZ = -18;
  private airdropY = 55;
  private airdropAnnouncement: string | null = null;
  private airdropAnnouncementTimer = 0;
  private airdropSmokeTimer = 0;

  // Pooled tracers & particles
  private tracers: TracerSlot[] = [];
  private particleMesh!: THREE.InstancedMesh;
  private particles: ParticleSlot[] = [];
  private particleCursor = 0;

  // Game state
  private phase: GamePhase = 'title';
  private cameraMode: CameraMode = 'tpp';
  private difficulty: DifficultyMode = 'classic';
  private mapId: MapId = 'erangel';
  private waypoint: WaypointMarker | null = null;
  private controlSettings: ControlSettings = loadControlSettings();
  private gyroStatus: GyroStatus = 'idle';
  private gyroListenersBound = false;
  private hasOrientationGyro = false;
  private hasGyroPrevQuat = false;
  private gyroPrevQuat = new THREE.Quaternion();
  private gyroCurrQuat = new THREE.Quaternion();
  private lastMotionMs = 0;
  private gyroPreviewX = 0;
  private gyroPreviewY = 0;
  private lastGyroPreviewEmitMs = 0;

  // Player state
  private px = PLAYER_SPAWN.x;
  private py = 0;
  private pz = PLAYER_SPAWN.z;
  private vy = 0;
  private grounded = true;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private yaw = PLAYER_SPAWN.yaw;
  private pitch = -0.04;
  private hp = 100;
  private maxHp = 100;
  private boost = 35;
  private helmetLevel: 0 | 1 | 2 | 3 = 1;
  private vestLevel: 0 | 1 | 2 | 3 = 1;
  private isCrouching = false;
  private isAds = false;
  private playerIsMoving = false;
  private playerHitCooldown = 0;
  private medkits = 3;
  private boostDrinks = 3;
  private isHealing = false;
  private healTimer = 0;
  private healDuration = 2.1;

  // Weapon state
  private slots: WeaponSlotState[] = createStartingLoadout();
  private activeSlot = 0;
  private fireCooldown = 0;
  private isReloading = false;
  private reloadTimer = 0;
  private recoilKickPitch = 0;
  private recoilKickZ = 0;
  private playerMuzzleTimer = 0;
  private gaitDist = 0;
  private lastStepDist = 0;

  // Camera smoothing & juice
  private camPos = new THREE.Vector3(0, 14, 72);
  private camLook = new THREE.Vector3(0, 4, 0);
  private currentFov = 68;
  private trauma = 0;
  private hitstopTimer = 0;
  private hitMarkerTimer = 0;
  private hitMarkerHeadshot = false;
  private damageFlashTimer = 0;
  private damageFromAngleDeg: number | null = null;
  private titleOrbitAngle = 0.55;

  // Match telemetry
  private matchTime = 0;
  private kills = 0;
  private headshots = 0;
  private damageDealt = 0;
  private shotsFired = 0;
  private shotsHit = 0;
  private lootCollected = 0;
  private zone: ZoneState = createInitialZone(6, -6);
  private killFeed: KillFeedEntry[] = [];
  private nextKillId = 1;
  private botSkirmishTimer = 8;
  private matchStats: MatchStats | null = null;
  private bestPlacement = 16;
  private totalWins = 0;
  private pendingDefeatTimer = 0;

  // Input state
  private keys = new Set<string>();
  private mouseFireHeld = false;
  private hasLastMousePos = false;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private mouseNormX = 0.5;
  private pointerOverCanvas = false;
  private pointerLocked = false;
  private lookTouchId: number | null = null;
  private lastTouchX = 0;
  private lastTouchY = 0;
  private virtualMoveX = 0;
  private virtualMoveZ = 0;
  private rotatedLandscape = false;

  // Loop & lifecycle
  private frameId = 0;
  private lastFrameMs = 0;
  private hudEmitAccum = 0;
  private disposed = false;
  private resizeObserver: ResizeObserver;

  constructor(container: HTMLElement, onHudUpdate: (snap: HudSnapshot) => void) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;
    this.audio = new TacticalAudio();
    this.isSoftwareGl = detectSoftwareWebGL();

    // Load local personal bests if available
    try {
      const savedBest = Number(localStorage.getItem('bgz_best_rank') || '16');
      const savedWins = Number(localStorage.getItem('bgz_total_wins') || '0');
      if (savedBest >= 1 && savedBest <= 16) this.bestPlacement = savedBest;
      if (savedWins >= 0) this.totalWins = savedWins;
    } catch {
      // Ignore storage errors in sandboxed iframes
    }

    // 1. Renderer setup (Software-WebGL aware)
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const initW = Math.max(320, this.container.clientWidth || Math.max(window.innerWidth, window.innerHeight));
    const initH = Math.max(240, this.container.clientHeight || Math.min(window.innerWidth, window.innerHeight));
    this.renderer.setSize(initW, initH);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.tabIndex = 0;
    this.container.appendChild(this.renderer.domElement);

    // 2. Scene, Environment, Sky & Fog
    this.scene = new THREE.Scene();
    const horizonHex = 0xc3d9ea;
    this.scene.background = new THREE.Color(horizonHex);
    this.scene.fog = new THREE.FogExp2(horizonHex, 0.0042);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(68, initW / initH, 0.12, 420);
    this.scene.add(this.camera);

    // 3. Textures & Shared PBR Materials
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTextures(maxAniso);
    this.mats = createSharedMaterials(this.textures);

    // 4. Lighting Rig (Warm Sun Key + Cool Sky/Ground Hemisphere + Subtle Rim)
    this.hemiLight = new THREE.HemisphereLight(0x9bc8f5, 0x4b593a, 0.92);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff1d6, 2.05);
    this.sunLight.position.set(62, 88, 46);
    if (!this.isSoftwareGl) {
      this.sunLight.castShadow = true;
      this.sunLight.shadow.mapSize.set(1024, 1024);
      this.sunLight.shadow.camera.near = 10;
      this.sunLight.shadow.camera.far = 230;
      const d = 82;
      this.sunLight.shadow.camera.left = -d;
      this.sunLight.shadow.camera.right = d;
      this.sunLight.shadow.camera.top = d;
      this.sunLight.shadow.camera.bottom = -d;
      this.sunLight.shadow.bias = -0.0005;
      this.sunLight.shadow.normalBias = 0.02;
    }
    this.scene.add(this.sunLight);

    const rim = new THREE.DirectionalLight(0x88b4e6, 0.42);
    rim.position.set(-55, 35, -60);
    this.scene.add(rim);

    // 5. Build Deterministic BGMI World inside disposable worldGroup
    this.scene.add(this.worldGroup);
    this.rebuildWorldForCurrentMap();
    this.buildBlueZoneBarrier();
    this.buildAirdropActors();
    this.buildPools();

    // 6. Build Player Rig (TPP) & First-Person Viewmodel (FPP)
    this.playerRig = buildOperatorRig(this.mats, 'player');
    this.scene.add(this.playerRig.root);

    this.viewmodel = buildViewmodelRig(this.mats);
    this.camera.add(this.viewmodel.root);
    this.viewmodel.root.visible = false;

    // 7. Spawn Initial Bots & Loot so the Title Tour already shows an alive Battleground!
    this.spawnBotsAndLoot();
    this.resetPlayerToSpawn();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // 8. Listeners & ResizeObserver
    this.bindEvents();
    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);

    // Emit initial snapshot, render first frame immediately, and start loop
    this.emitHud();
    this.updateTitleTour(0);
    this.renderer.render(this.scene, this.camera);
    this.lastFrameMs = performance.now();
    this.scheduleNextFrame();
  }

  private groundAt(x: number, z: number): number {
    return groundHeightAt(x, z, this.mapId);
  }

  private clearWorldGroup(): void {
    while (this.worldGroup.children.length > 0) {
      const child = this.worldGroup.children[0];
      this.worldGroup.remove(child);
      child.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry?.dispose();
        }
      });
    }
    this.radarDish = null;
  }

  private rebuildWorldForCurrentMap(): void {
    this.clearWorldGroup();
    const cfg = getMapConfig(this.mapId);
    const p = cfg.palette;

    this.scene.background = new THREE.Color(p.fogColor);
    this.scene.fog = new THREE.FogExp2(p.fogColor, p.fogDensity);
    this.hemiLight.color.setHex(p.hemiSky);
    this.hemiLight.groundColor.setHex(p.hemiGround);
    this.sunLight.color.setHex(p.sunColor);

    this.layout = buildWorldLayout(this.mapId);
    this.buildSkyAndOcean();
    this.buildTerrain();
    this.buildStructuresAndFoliage();
  }

  private buildSkyAndOcean(): void {
    const p = getMapConfig(this.mapId).palette;

    // Atmospheric sky gradient dome
    const skyGeo = new THREE.SphereGeometry(320, 20, 12);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        topColor: { value: new THREE.Color(p.skyTop) },
        horizonColor: { value: new THREE.Color(p.skyHorizon) },
        sunDir: { value: new THREE.Vector3(62, 88, 46).normalize() },
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 horizonColor;
        uniform vec3 sunDir;
        varying vec3 vWorldPos;
        void main() {
          vec3 dir = normalize(vWorldPos);
          float h = clamp(dir.y, 0.0, 1.0);
          vec3 col = mix(horizonColor, topColor, pow(h, 0.58));
          float sunAmt = max(dot(dir, sunDir), 0.0);
          col += vec3(1.0, 0.9, 0.72) * pow(sunAmt, 42.0) * 0.55;
          col += vec3(1.0, 0.85, 0.65) * pow(sunAmt, 6.0) * 0.14;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    const sky = new THREE.Mesh(skyGeo, skyMat);
    this.worldGroup.add(sky);

    // Surrounding sunlit coastal ocean extending to fog horizon
    const waterGeo = new THREE.PlaneGeometry(760, 760, 1, 1);
    const waterMat = new THREE.MeshStandardMaterial({
      color: p.waterColor,
      roughness: 0.22,
      metalness: 0.35,
    });
    const water = new THREE.Mesh(waterGeo, waterMat);
    water.rotation.x = -Math.PI / 2;
    water.position.y = WATER_LEVEL;
    this.worldGroup.add(water);
  }

  private buildTerrain(): void {
    const cfg = getMapConfig(this.mapId);
    const p = cfg.palette;
    const size = 260;
    const segs = 104;
    const geo = new THREE.PlaneGeometry(size, size, segs, segs);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const cGrass = new THREE.Color(p.grassBase);
    const cMeadow = new THREE.Color(p.grassAlt);
    const cRoad = new THREE.Color(p.roadColor);
    const cSand = new THREE.Color(p.sandColor);
    const cPad = new THREE.Color(p.padColor);
    const tmp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i);
      const vy = this.groundAt(vx, vz);
      pos.setY(i, vy);

      const dist = Math.hypot(vx, vz);
      const roadW = roadWeightAt(vx, vz);

      // Base biome terrain variation
      const patch = 0.5 + 0.5 * Math.sin(vx * 0.06) * Math.cos(vz * 0.07);
      tmp.copy(cGrass).lerp(cMeadow, patch * 0.65);

      // Subtle concrete/gravel blend near every compound pad
      for (let c = 0; c < cfg.compounds.length; c++) {
        const pad = cfg.compounds[c];
        const dPad = Math.hypot(vx - pad.x, vz - pad.z);
        if (dPad < pad.radius * 0.85) {
          tmp.lerp(cPad, (1 - dPad / (pad.radius * 0.85)) * 0.42);
        }
      }
      // Crossroads + perimeter ring road network
      if (roadW > 0.01) {
        tmp.lerp(cRoad, roadW * 0.84);
      }
      // Coastal beach sand near shore
      if (dist > 82 || vy < 0.15) {
        const sandW = Math.min(1, Math.max((dist - 80) / 18, (0.3 - vy) / 1.2));
        tmp.lerp(cSand, Math.max(0, sandW));
      }

      colors[i * 3] = tmp.r;
      colors[i * 3 + 1] = tmp.g;
      colors[i * 3 + 2] = tmp.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const terrainMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      map: this.textures.terrainDetail,
      bumpMap: this.textures.terrainBump,
      bumpScale: 0.18,
      roughness: 0.92,
      metalness: 0.02,
    });

    const terrainMesh = new THREE.Mesh(geo, terrainMat);
    terrainMesh.receiveShadow = true;
    this.worldGroup.add(terrainMesh);
  }

  private buildStructuresAndFoliage(): void {
    const p = getMapConfig(this.mapId).palette;

    // 1. Place all composite structures flush on groundHeightAt(x, z, mapId)
    for (const s of this.layout.structures) {
      let obj: THREE.Group;
      if (s.kind === 'radar_tower') {
        const built = buildRadarTower(this.mats);
        obj = built.group;
        this.radarDish = built.dish;
      } else if (s.kind === 'hangar') {
        obj = buildMilitaryHangar(this.mats);
      } else if (s.kind === 'container') {
        obj = buildShippingContainer(this.mats, s.colorVariant || 0);
      } else if (s.kind === 'watchtower') {
        obj = buildWatchtower(this.mats);
      } else if (s.kind === 'bunker') {
        obj = buildSandbagBunker(this.mats);
      } else if (s.kind === 'uaz_jeep') {
        obj = buildUazJeep(this.mats, s.colorVariant || 0);
      } else if (s.kind === 'house') {
        obj = buildCompoundHouse(this.mats, s.colorVariant || 0);
      } else if (s.kind === 'fuel_station') {
        obj = buildFuelStation(this.mats);
      } else if (s.kind === 'water_tower') {
        obj = buildWaterTower(this.mats);
      } else {
        obj = buildCrateCluster(this.mats);
      }

      const gy = this.groundAt(s.x, s.z);
      obj.position.set(s.x, gy - 0.06, s.z);
      obj.rotation.y = s.rotationY;
      this.worldGroup.add(obj);
    }

    // 2. Instanced Pine Trees, Oak Trees & Biome Boulders
    const pines = this.layout.props.filter((pr) => pr.kind === 'pine');
    const oaks = this.layout.props.filter((pr) => pr.kind === 'oak');
    const rocks = this.layout.props.filter((pr) => pr.kind === 'rock');

    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x523c28, roughness: 0.92 });
    const pineLeafMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.84 });
    const oakLeafMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.86 });
    const rockMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.88,
      metalness: 0.05,
      flatShading: true,
    });

    if (pines.length > 0) {
      const trunkGeo = new THREE.CylinderGeometry(0.18, 0.34, 3.2, 6);
      trunkGeo.translate(0, 1.6, 0);
      const coneLowGeo = new THREE.ConeGeometry(1.9, 3.4, 7);
      coneLowGeo.translate(0, 3.6, 0);
      const coneHighGeo = new THREE.ConeGeometry(1.35, 3.1, 7);
      coneHighGeo.translate(0, 5.5, 0);

      const imTrunk = new THREE.InstancedMesh(trunkGeo, trunkMat, pines.length);
      const imLow = new THREE.InstancedMesh(coneLowGeo, pineLeafMat, pines.length);
      const imHigh = new THREE.InstancedMesh(coneHighGeo, pineLeafMat, pines.length);
      imTrunk.castShadow = !this.isSoftwareGl;
      imLow.castShadow = !this.isSoftwareGl;
      imHigh.castShadow = !this.isSoftwareGl;

      const cA = new THREE.Color(p.pineA);
      const cB = new THREE.Color(p.pineB);
      const col = new THREE.Color();

      pines.forEach((pr, i) => {
        const gy = this.groundAt(pr.x, pr.z);
        _quat.setFromAxisAngle(_up, pr.rotationY);
        _scale.set(pr.scale, pr.scale, pr.scale);
        _mat4.compose(_v1.set(pr.x, gy - 0.1, pr.z), _quat, _scale);
        imTrunk.setMatrixAt(i, _mat4);
        imLow.setMatrixAt(i, _mat4);
        imHigh.setMatrixAt(i, _mat4);
        col.copy(cA).lerp(cB, pr.tint);
        imLow.setColorAt(i, col);
        imHigh.setColorAt(i, col.clone().offsetHSL(0, 0, 0.04));
      });
      imTrunk.instanceMatrix.needsUpdate = true;
      imLow.instanceMatrix.needsUpdate = true;
      imHigh.instanceMatrix.needsUpdate = true;
      if (imLow.instanceColor) imLow.instanceColor.needsUpdate = true;
      if (imHigh.instanceColor) imHigh.instanceColor.needsUpdate = true;
      imTrunk.computeBoundingSphere();
      imLow.computeBoundingSphere();
      imHigh.computeBoundingSphere();
      this.worldGroup.add(imTrunk, imLow, imHigh);
    }

    if (oaks.length > 0) {
      const trunkGeo = new THREE.CylinderGeometry(0.24, 0.38, 2.8, 6);
      trunkGeo.translate(0, 1.4, 0);
      const crownGeo = new THREE.DodecahedronGeometry(2.15, 0);
      crownGeo.translate(0, 4.1, 0);

      const imTrunk = new THREE.InstancedMesh(trunkGeo, trunkMat, oaks.length);
      const imCrown = new THREE.InstancedMesh(crownGeo, oakLeafMat, oaks.length);
      imTrunk.castShadow = !this.isSoftwareGl;
      imCrown.castShadow = !this.isSoftwareGl;

      const cA = new THREE.Color(p.oakA);
      const cB = new THREE.Color(p.oakB);
      const col = new THREE.Color();

      oaks.forEach((pr, i) => {
        const gy = this.groundAt(pr.x, pr.z);
        _quat.setFromAxisAngle(_up, pr.rotationY);
        _scale.set(pr.scale, pr.scale * 0.95, pr.scale);
        _mat4.compose(_v1.set(pr.x, gy - 0.1, pr.z), _quat, _scale);
        imTrunk.setMatrixAt(i, _mat4);
        imCrown.setMatrixAt(i, _mat4);
        col.copy(cA).lerp(cB, pr.tint);
        imCrown.setColorAt(i, col);
      });
      imTrunk.instanceMatrix.needsUpdate = true;
      imCrown.instanceMatrix.needsUpdate = true;
      if (imCrown.instanceColor) imCrown.instanceColor.needsUpdate = true;
      imTrunk.computeBoundingSphere();
      imCrown.computeBoundingSphere();
      this.worldGroup.add(imTrunk, imCrown);
    }

    if (rocks.length > 0) {
      const rockGeo = new THREE.DodecahedronGeometry(1.45, 0);
      rockGeo.scale(1.1, 0.72, 0.95);
      rockGeo.translate(0, 0.65, 0);
      const imRock = new THREE.InstancedMesh(rockGeo, rockMat, rocks.length);
      imRock.castShadow = !this.isSoftwareGl;
      imRock.receiveShadow = true;

      const cA = new THREE.Color(p.rockA);
      const cB = new THREE.Color(p.rockB);
      const col = new THREE.Color();

      rocks.forEach((r, i) => {
        const gy = this.groundAt(r.x, r.z);
        _quat.setFromAxisAngle(_up, r.rotationY);
        _scale.set(r.scale, r.scale * 0.88, r.scale * 1.05);
        _mat4.compose(_v1.set(r.x, gy - 0.2, r.z), _quat, _scale);
        imRock.setMatrixAt(i, _mat4);
        col.copy(cA).lerp(cB, r.tint);
        imRock.setColorAt(i, col);
      });
      imRock.instanceMatrix.needsUpdate = true;
      if (imRock.instanceColor) imRock.instanceColor.needsUpdate = true;
      imRock.computeBoundingSphere();
      this.worldGroup.add(imRock);
    }
  }

  private buildBlueZoneBarrier(): void {
    const geo = new THREE.CylinderGeometry(1, 1, 34, 48, 1, true);
    const mat = new THREE.MeshBasicMaterial({
      map: this.textures.blueZone,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
      fog: false,
    });
    this.blueZoneMesh = new THREE.Mesh(geo, mat);
    this.blueZoneMesh.position.y = 14.5;
    this.blueZoneMesh.scale.set(this.zone.blueRadius, 1, this.zone.blueRadius);
    this.scene.add(this.blueZoneMesh);
  }

  private buildAirdropActors(): void {
    this.airdropPlane = buildTransportPlane(this.mats);
    this.airdropPlane.visible = false;
    this.scene.add(this.airdropPlane);

    this.airdropCrate = buildAirdropCrate(this.mats);
    this.airdropCrate.group.visible = false;
    this.scene.add(this.airdropCrate.group);
  }

  private buildPools(): void {
    // 24 pooled tracer bolts
    const tracerGeo = new THREE.BoxGeometry(0.055, 0.055, 1);
    for (let i = 0; i < 24; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffe48f,
        transparent: true,
        opacity: 0.9,
      });
      const mesh = new THREE.Mesh(tracerGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.tracers.push({ mesh, active: false, life: 0, maxLife: 0.08 });
    }

    // 140 pooled InstancedMesh particles (sparks, dirt, blood bursts, red airdrop smoke)
    const pGeo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
    const pMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.particleMesh = new THREE.InstancedMesh(pGeo, pMat, 140);
    this.particleMesh.frustumCulled = false;
    const zeroMat = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < 140; i++) {
      this.particleMesh.setMatrixAt(i, zeroMat);
      this.particleMesh.setColorAt(i, new THREE.Color(0xffffff));
      this.particles.push({
        active: false,
        x: 0,
        y: -100,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 0.5,
        scale: 1,
        color: new THREE.Color(0xffffff),
        gravity: 9.8,
      });
    }
    this.particleMesh.instanceMatrix.needsUpdate = true;
    this.scene.add(this.particleMesh);
  }

  private spawnParticles(
    x: number,
    y: number,
    z: number,
    count: number,
    hex: number,
    speed: number,
    gravity = 9.8,
    baseScale = 0.7,
    maxLife = 0.45,
  ): void {
    for (let i = 0; i < count; i++) {
      const p = this.particles[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % this.particles.length;
      p.active = true;
      p.x = x;
      p.y = y;
      p.z = z;
      const a = Math.random() * Math.PI * 2;
      const up = 0.25 + Math.random() * 0.9;
      p.vx = Math.cos(a) * speed * (0.4 + Math.random() * 0.7);
      p.vy = up * speed;
      p.vz = Math.sin(a) * speed * (0.4 + Math.random() * 0.7);
      p.life = maxLife * (0.7 + Math.random() * 0.5);
      p.maxLife = p.life;
      p.scale = baseScale * (0.65 + Math.random() * 0.65);
      p.color.setHex(hex);
      p.gravity = gravity;
    }
  }

  private spawnTracer(
    sx: number,
    sy: number,
    sz: number,
    ex: number,
    ey: number,
    ez: number,
    hex = 0xffe48f,
  ): void {
    const slot = this.tracers.find((t) => !t.active) || this.tracers[0];
    slot.active = true;
    slot.life = 0.085;
    slot.maxLife = 0.085;
    _v1.set(sx, sy, sz);
    _v2.set(ex, ey, ez);
    const dist = Math.max(0.2, _v1.distanceTo(_v2));
    slot.mesh.position.copy(_v1).lerp(_v2, 0.5);
    slot.mesh.lookAt(_v2);
    slot.mesh.scale.set(1, 1, Math.min(dist, 95));
    (slot.mesh.material as THREE.MeshBasicMaterial).color.setHex(hex);
    (slot.mesh.material as THREE.MeshBasicMaterial).opacity = 0.9;
    slot.mesh.visible = true;
  }

  private clearBotsAndLoot(): void {
    for (const b of this.bots) {
      this.scene.remove(b.rig.root);
    }
    this.bots = [];
    for (const l of this.loots) {
      this.scene.remove(l.mesh);
    }
    this.loots = [];
  }

  private spawnBotsAndLoot(): void {
    this.clearBotsAndLoot();

    // Spawn 15 distinct tactical AI bots across compounds
    this.layout.botSpawns.forEach((sp, i) => {
      const archetype = BOT_ARCHETYPES[i % BOT_ARCHETYPES.length];
      const rig = buildOperatorRig(this.mats, archetype);
      const gy = this.groundAt(sp.x, sp.z);
      rig.root.position.set(sp.x, gy, sp.z);
      this.scene.add(rig.root);

      const maxHp = archetype === 'juggernaut' ? 140 : archetype === 'rusher' ? 95 : 100;
      const weaponId: WeaponId =
        archetype === 'sniper' ? 'kar98k' : archetype === 'rusher' ? 'ump45' : 'm416';

      this.bots.push({
        id: i + 1,
        name: BOT_CALLSIGNS[i % BOT_CALLSIGNS.length],
        archetype,
        weaponId,
        x: sp.x,
        y: gy,
        z: sp.z,
        yaw: Math.random() * Math.PI * 2,
        hp: maxHp,
        maxHp,
        helmetLevel: archetype === 'juggernaut' ? 3 : archetype === 'sniper' ? 2 : 1,
        vestLevel: archetype === 'juggernaut' ? 3 : 1,
        alive: true,
        koTimer: 0,
        hitFlashTimer: 0,
        fireCooldown: 1.5 + Math.random() * 2.5,
        telegraphTimer: 0,
        strafeDir: Math.random() < 0.5 ? -1 : 1,
        strafeSwitchTimer: 1.8 + Math.random() * 2.2,
        patrolX: sp.x + (Math.random() - 0.5) * 14,
        patrolZ: sp.z + (Math.random() - 0.5) * 14,
        gaitPhase: Math.random() * Math.PI * 2,
        muzzleTimer: 0,
        firingAlertTimer: 0,
        rig,
      });
    });

    // Spawn ground loot items
    this.layout.lootSpawns.forEach((ls, idx) => {
      const kind: LootKind = ls.preferred || 'ammo';
      this.addLootEntity(`loot_${idx}`, kind, ls.x, ls.z);
    });
  }

  private addLootEntity(id: string, kind: LootKind, x: number, z: number): void {
    const gy = this.groundAt(x, z);
    const mesh = buildLootPickupMesh(kind, this.mats);
    mesh.position.set(x, gy, z);
    this.scene.add(mesh);

    let label = 'Ammo Pack';
    let sublabel = '+60 5.56 / +10 7.62';
    if (kind === 'medkit') {
      label = 'First Aid Kit';
      sublabel = '+1 Medkit (+75 HP)';
    } else if (kind === 'boost') {
      label = 'Energy Drink';
      sublabel = '+1 Boost Drink';
    } else if (kind === 'armor') {
      label = 'Military Vest Lv.2/3';
      sublabel = 'Upgrades body armor';
    } else if (kind === 'helmet') {
      label = 'Spetsnaz Helmet Lv.2/3';
      sublabel = 'Upgrades head armor';
    } else if (kind === 'airdrop') {
      label = 'Supply Air Drop';
      sublabel = 'AWM Sniper + Lv.3 Gear + Medkit';
    }

    this.loots.push({ id, kind, x, y: gy, z, label, sublabel, collected: false, mesh });
  }

  private resetPlayerToSpawn(): void {
    this.px = PLAYER_SPAWN.x;
    this.pz = PLAYER_SPAWN.z;
    this.py = this.groundAt(this.px, this.pz);
    this.vy = 0;
    this.grounded = true;
    this.yaw = PLAYER_SPAWN.yaw;
    this.pitch = -0.04;
    this.hp = 100;
    this.maxHp = 100;
    this.boost = 35;
    this.helmetLevel = 1;
    this.vestLevel = 1;
    this.isCrouching = false;
    this.isAds = false;
    this.playerIsMoving = false;
    this.playerHitCooldown = 0;
    this.medkits = 3;
    this.boostDrinks = 3;
    this.isHealing = false;
    this.healTimer = 0;
    this.slots = createStartingLoadout();
    this.activeSlot = 0;
    this.fireCooldown = 0;
    this.isReloading = false;
    this.reloadTimer = 0;
    this.recoilKickPitch = 0;
    this.recoilKickZ = 0;
    this.trauma = 0;
    this.hitstopTimer = 0;
    this.hitMarkerTimer = 0;
    this.damageFlashTimer = 0;
    this.damageFromAngleDeg = null;
    this.hasGyroPrevQuat = false;
    this.lastMotionMs = 0;
    this.gyroPreviewX = 0;
    this.gyroPreviewY = 0;
    this.matchTime = 0;
    this.kills = 0;
    this.headshots = 0;
    this.damageDealt = 0;
    this.shotsFired = 0;
    this.shotsHit = 0;
    this.lootCollected = 0;
    this.killFeed = [];
    this.matchStats = null;
    this.pendingDefeatTimer = 0;

    // Reset zone with slight random center offset near Radar Base
    this.zone = createInitialZone((Math.random() - 0.5) * 20, (Math.random() - 0.5) * 20);
    this.blueZoneMesh.position.set(this.zone.blueCenterX, 14.5, this.zone.blueCenterZ);
    this.blueZoneMesh.scale.set(this.zone.blueRadius, 1, this.zone.blueRadius);

    // Reset Airdrop
    this.airdropState = 'idle';
    this.airdropTimer = 18;
    this.airdropAnnouncement = null;
    this.airdropAnnouncementTimer = 0;
    this.airdropPlane.visible = false;
    this.airdropCrate.group.visible = false;

    this.syncPlayerMeshes();
  }

  private syncPlayerMeshes(): void {
    const showTpp = this.cameraMode === 'tpp' && !this.isAds;
    this.playerRig.root.visible = showTpp || this.phase === 'title';
    this.playerRig.root.position.set(this.px, this.py, this.pz);
    this.playerRig.root.rotation.y = this.yaw;

    const showVm = this.phase === 'playing' && (!showTpp || this.cameraMode === 'fpp');
    const activeWeapon = this.slots[this.activeSlot].weaponId;
    const hideForSniperScope =
      this.isAds && (activeWeapon === 'kar98k' || activeWeapon === 'awm');
    this.viewmodel.root.visible = showVm && !hideForSniperScope;

    (Object.keys(this.viewmodel.models) as WeaponId[]).forEach((id) => {
      this.viewmodel.models[id].visible = id === activeWeapon;
    });
  }

  // ===== PUBLIC CONTROLS API =====

  public startMatch(): void {
    this.audio.unlock();
    this.keys.clear();
    this.mouseFireHeld = false;
    this.hasLastMousePos = false;
    this.virtualMoveX = 0;
    this.virtualMoveZ = 0;
    this.spawnBotsAndLoot();
    this.resetPlayerToSpawn();
    this.phase = 'playing';
    this.renderer.domElement.style.cursor = 'crosshair';

    // Re-request / re-bind gyro inside the DROP IN user gesture so saved iOS/Android gyro starts immediately
    if (this.controlSettings.gyroMode !== 'off' && this.gyroStatus !== 'active') {
      void this.setGyroMode(this.controlSettings.gyroMode);
    }

    // Snap camera immediately behind player facing the Radar Tower vista
    this.snapGameplayCamera();
    this.syncPlayerMeshes();
    try {
      window.focus();
      this.renderer.domElement.focus();
    } catch {
      // Ignore focus errors
    }
    this.emitHud();
  }

  public setPaused(paused: boolean): void {
    if (this.phase !== 'playing' && this.phase !== 'paused') return;
    this.phase = paused ? 'paused' : 'playing';
    this.keys.clear();
    this.mouseFireHeld = false;
    this.hasLastMousePos = false;
    this.hasGyroPrevQuat = false;
    this.virtualMoveX = 0;
    this.virtualMoveZ = 0;
    this.renderer.domElement.style.cursor = paused ? 'default' : 'crosshair';
    if (paused) {
      this.exitPointerLock();
    } else {
      try {
        window.focus();
        this.renderer.domElement.focus();
      } catch {
        // Ignore
      }
    }
    this.emitHud();
  }

  public returnToTitle(): void {
    this.exitPointerLock();
    this.keys.clear();
    this.mouseFireHeld = false;
    this.hasLastMousePos = false;
    this.virtualMoveX = 0;
    this.virtualMoveZ = 0;
    this.renderer.domElement.style.cursor = 'default';
    this.phase = 'title';
    this.resetPlayerToSpawn();
    this.emitHud();
  }

  public setCameraMode(mode: CameraMode): void {
    this.cameraMode = mode;
    this.syncPlayerMeshes();
    this.emitHud();
  }

  public toggleCameraMode(): void {
    this.setCameraMode(this.cameraMode === 'tpp' ? 'fpp' : 'tpp');
  }

  public setDifficulty(diff: DifficultyMode): void {
    this.difficulty = diff;
    this.emitHud();
  }

  public setMap(mapId: MapId): void {
    if (this.mapId === mapId) return;
    this.mapId = mapId;
    this.waypoint = null;
    this.rebuildWorldForCurrentMap();
    this.spawnBotsAndLoot();
    this.resetPlayerToSpawn();
    if (this.phase === 'title') {
      this.updateTitleTour(0);
    } else {
      this.snapGameplayCamera();
    }
    this.renderer.render(this.scene, this.camera);
    this.emitHud();
  }

  public setWaypoint(x: number, z: number): void {
    this.waypoint = { x, z };
    this.emitHud();
  }

  public clearWaypoint(): void {
    this.waypoint = null;
    this.emitHud();
  }

  public setSensitivity(val: number): void {
    this.updateControlSettings({ cameraSensitivity: val });
  }

  public updateControlSettings(partial: Partial<ControlSettings>): void {
    this.controlSettings = clampControlSettings({
      ...this.controlSettings,
      ...partial,
    });
    saveControlSettings(this.controlSettings);
    if (this.controlSettings.gyroMode === 'off') {
      this.unbindGyroListeners();
      this.gyroStatus = 'idle';
    } else if (!this.gyroListenersBound) {
      this.bindGyroListeners();
    }
    this.emitHud();
  }

  public resetControlSettings(): void {
    this.controlSettings = { ...DEFAULT_CONTROL_SETTINGS };
    saveControlSettings(this.controlSettings);
    this.unbindGyroListeners();
    this.gyroStatus = 'idle';
    this.emitHud();
  }

  public async setGyroMode(mode: GyroMode): Promise<GyroStatus> {
    if (mode === 'off') {
      this.unbindGyroListeners();
      this.gyroStatus = 'idle';
      this.controlSettings = clampControlSettings({
        ...this.controlSettings,
        gyroMode: 'off',
      });
      saveControlSettings(this.controlSettings);
      this.emitHud();
      return this.gyroStatus;
    }

    const hasSensorApi =
      typeof window !== 'undefined' &&
      ('DeviceMotionEvent' in window || 'DeviceOrientationEvent' in window);
    if (!hasSensorApi) {
      this.gyroStatus = 'unsupported';
      this.controlSettings = clampControlSettings({
        ...this.controlSettings,
        gyroMode: mode,
      });
      saveControlSettings(this.controlSettings);
      this.emitHud();
      return this.gyroStatus;
    }

    this.controlSettings = clampControlSettings({
      ...this.controlSettings,
      gyroMode: mode,
    });
    saveControlSettings(this.controlSettings);
    this.hasGyroPrevQuat = false;
    this.lastMotionMs = 0;

    // Request iOS 13+ Motion & Orientation permissions synchronously in the same gesture tick
    let explicitlyDenied = false;
    try {
      const dmCtor = window.DeviceMotionEvent as unknown as {
        requestPermission?: () => Promise<'granted' | 'denied'>;
      };
      const doCtor = window.DeviceOrientationEvent as unknown as {
        requestPermission?: () => Promise<'granted' | 'denied'>;
      };
      const requests: Array<Promise<'granted' | 'denied'>> = [];
      if (typeof dmCtor?.requestPermission === 'function') {
        requests.push(dmCtor.requestPermission());
      }
      if (typeof doCtor?.requestPermission === 'function') {
        requests.push(doCtor.requestPermission());
      }
      if (requests.length > 0) {
        const results = await Promise.allSettled(requests);
        const anyGranted = results.some(
          (r) => r.status === 'fulfilled' && r.value === 'granted',
        );
        const anyDenied = results.some(
          (r) => r.status === 'fulfilled' && r.value === 'denied',
        );
        if (!anyGranted && anyDenied) {
          explicitlyDenied = true;
        }
      }
    } catch {
      // Non-iOS or restricted iframe context — proceed with passive sensor listeners
    }

    this.bindGyroListeners();
    if (explicitlyDenied) {
      this.gyroStatus = 'denied';
    } else if (this.gyroStatus !== 'active') {
      this.gyroStatus = 'idle';
    }
    this.emitHud();
    return this.gyroStatus;
  }

  public toggleMute(): void {
    this.audio.toggleMute();
    this.emitHud();
  }

  public switchSlot(slotIndex: number): void {
    if (this.phase !== 'playing') return;
    if (slotIndex < 0 || slotIndex >= this.slots.length || slotIndex === this.activeSlot) return;
    this.activeSlot = slotIndex;
    this.isReloading = false;
    this.reloadTimer = 0;
    this.isAds = false;
    this.audio.playReloadClick('end');
    this.syncPlayerMeshes();
    this.emitHud();
  }

  public toggleAds(): void {
    if (this.phase !== 'playing') return;
    this.isAds = !this.isAds;
    this.hasGyroPrevQuat = false;
    this.syncPlayerMeshes();
    this.emitHud();
  }

  public toggleCrouch(): void {
    if (this.phase !== 'playing') return;
    this.isCrouching = !this.isCrouching;
    this.emitHud();
  }

  public jump(): void {
    if (this.phase !== 'playing') return;
    this.jumpBufferTimer = 0.14;
    this.isCrouching = false;
  }

  public triggerReload(): void {
    if (this.phase !== 'playing' || this.isReloading) return;
    const slot = this.slots[this.activeSlot];
    const spec = WEAPON_CATALOG[slot.weaponId];
    if (slot.mag >= spec.magSize || slot.reserve <= 0) return;
    this.isReloading = true;
    this.reloadTimer = spec.reloadTime;
    this.isAds = false;
    this.audio.playReloadClick('start');
    this.syncPlayerMeshes();
    this.emitHud();
  }

  public useMedkit(): void {
    if (this.phase !== 'playing' || this.isHealing) return;
    if (this.medkits <= 0 || this.hp >= this.maxHp) return;
    this.isHealing = true;
    this.healTimer = this.healDuration;
    this.isAds = false;
    this.audio.playLootPickup();
    this.emitHud();
  }

  public useBoostDrink(): void {
    if (this.phase !== 'playing' || this.boostDrinks <= 0 || this.boost >= 100) return;
    this.boostDrinks--;
    this.boost = Math.min(100, this.boost + 45);
    this.audio.playLootPickup();
    this.emitHud();
  }

  public fireStart(): void {
    if (this.phase !== 'playing') return;
    this.audio.unlock();
    this.mouseFireHeld = true;
    this.tryFirePlayerWeapon();
  }

  public fireStop(): void {
    this.mouseFireHeld = false;
  }

  public setVirtualMove(mx: number, mz: number): void {
    this.virtualMoveX = mx;
    this.virtualMoveZ = mz;
  }

  public setRotatedLandscape(rotated: boolean): void {
    if (this.rotatedLandscape === rotated) return;
    this.rotatedLandscape = rotated;
    this.hasLastMousePos = false;
    this.hasGyroPrevQuat = false;
    this.lookTouchId = null;
    this.handleResize();
  }

  public addLookDelta(dx: number, dy: number): void {
    if (this.phase !== 'playing') return;
    const sens = computeEffectiveLookScale({
      isAds: this.isAds,
      currentFov: this.currentFov,
      baseFov: 68,
      cameraSensitivity: this.controlSettings.cameraSensitivity,
      adsSensitivity: this.controlSettings.adsSensitivity,
    });
    this.yaw -= dx * sens;
    this.pitch = Math.max(-0.95, Math.min(0.82, this.pitch - dy * sens));
  }

  public lootNearby(): void {
    if (this.phase !== 'playing') return;
    const nearest = this.findNearestLoot();
    if (!nearest) return;

    nearest.collected = true;
    nearest.mesh.visible = false;
    this.lootCollected++;
    this.audio.playLootPickup();

    if (nearest.kind === 'medkit') {
      this.medkits++;
    } else if (nearest.kind === 'boost') {
      this.boostDrinks++;
      this.boost = Math.min(100, this.boost + 25);
    } else if (nearest.kind === 'armor') {
      this.vestLevel = Math.min(3, this.vestLevel + 1) as 0 | 1 | 2 | 3;
    } else if (nearest.kind === 'helmet') {
      this.helmetLevel = Math.min(3, this.helmetLevel + 1) as 0 | 1 | 2 | 3;
    } else if (nearest.kind === 'airdrop') {
      this.airdropState = 'looted';
      this.airdropCrate.group.visible = false;
      this.slots[1] = { weaponId: 'awm', mag: 5, reserve: 20 };
      this.helmetLevel = 3;
      this.vestLevel = 3;
      this.medkits += 2;
      this.boost = 100;
      this.activeSlot = 1;
      this.syncPlayerMeshes();
    } else {
      // Ammo / death crate
      this.slots[0].reserve += 60;
      this.slots[1].reserve += 10;
      this.slots[2].reserve += 50;
      if (this.hp < 85 && Math.random() < 0.65) {
        this.medkits++;
      }
    }

    this.emitHud();
  }

  public requestPointerLock(): void {
    if (this.phase !== 'playing') return;
    try {
      this.renderer.domElement.requestPointerLock?.();
    } catch {
      // Ignore if blocked in automated/iframe environment
    }
  }

  private exitPointerLock(): void {
    if (document.pointerLockElement) {
      try {
        document.exitPointerLock?.();
      } catch {
        // Ignore
      }
    }
  }

  private snapGameplayCamera(): void {
    const eyeY = this.py + (this.isCrouching ? 1.15 : 1.62);
    const sinY = Math.sin(this.yaw);
    const cosY = Math.cos(this.yaw);
    if (this.cameraMode === 'fpp' || this.isAds) {
      this.camPos.set(this.px, eyeY, this.pz);
      this.camLook.set(this.px - sinY * 20, eyeY + Math.sin(this.pitch) * 20, this.pz - cosY * 20);
    } else {
      const dist = 4.2;
      const rightOff = 0.72;
      this.camPos.set(
        this.px + sinY * dist + cosY * rightOff,
        eyeY + 0.85,
        this.pz + cosY * dist - sinY * rightOff,
      );
      this.camLook.set(this.px - sinY * 18, eyeY + Math.sin(this.pitch) * 14, this.pz - cosY * 18);
    }
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);
  }

  // ===== EVENT LISTENERS =====

  private isKeyHeld(code: string, charKey?: string): boolean {
    return this.keys.has(code) || (charKey ? this.keys.has(`char:${charKey}`) : false);
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    const code = e.code;
    const keyLower = (e.key || '').toLowerCase();

    if (this.phase === 'title') {
      if (code === 'Enter' || code === 'Space') {
        e.preventDefault();
        this.startMatch();
      }
      return;
    }

    if (code === 'KeyP' || code === 'Escape' || keyLower === 'p') {
      if (this.phase === 'playing') {
        e.preventDefault();
        this.setPaused(true);
      } else if (this.phase === 'paused') {
        e.preventDefault();
        this.setPaused(false);
      }
      return;
    }

    if (code === 'KeyM' || keyLower === 'm') {
      this.toggleMute();
      return;
    }

    if (this.phase !== 'playing') return;

    if (
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'Space'
    ) {
      e.preventDefault();
    }

    const alreadyHeld = this.keys.has(code);
    this.keys.add(code);
    if (keyLower.length === 1) {
      this.keys.add(`char:${keyLower}`);
    }

    if (!alreadyHeld) {
      if (code === 'Space') {
        this.jump();
      } else if (code === 'Digit1' || keyLower === '1') {
        this.switchSlot(0);
      } else if (code === 'Digit2' || keyLower === '2') {
        this.switchSlot(1);
      } else if (code === 'Digit3' || keyLower === '3') {
        this.switchSlot(2);
      } else if (code === 'KeyR' || keyLower === 'r') {
        this.triggerReload();
      } else if (code === 'KeyV' || keyLower === 'v') {
        this.toggleCameraMode();
      } else if (code === 'KeyQ' || keyLower === 'q') {
        this.toggleAds();
      } else if (code === 'KeyC' || keyLower === 'c') {
        this.toggleCrouch();
      } else if (code === 'KeyE' || keyLower === 'e') {
        this.lootNearby();
      } else if (code === 'KeyH' || keyLower === 'h') {
        this.useMedkit();
      } else if (code === 'KeyB' || keyLower === 'b') {
        this.useBoostDrink();
      } else if (code === 'KeyF' || keyLower === 'f') {
        this.tryFirePlayerWeapon();
      }
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
    const keyLower = (e.key || '').toLowerCase();
    if (keyLower.length === 1) {
      this.keys.delete(`char:${keyLower}`);
    }
  };

  private onMouseDown = (e: MouseEvent): void => {
    if (this.phase !== 'playing') return;
    if (e.target !== this.renderer.domElement) return;
    this.audio.unlock();
    try {
      window.focus();
      this.renderer.domElement.focus();
    } catch {
      // Ignore
    }

    if (e.button === 2) {
      e.preventDefault();
      this.toggleAds();
      return;
    }
    if (e.button === 0) {
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.hasLastMousePos = true;
      if (!this.pointerLocked) {
        this.requestPointerLock();
      }
      this.mouseFireHeld = true;
      this.tryFirePlayerWeapon();
    }
  };

  private onMouseUp = (e: MouseEvent): void => {
    if (e.button === 0) {
      this.mouseFireHeld = false;
    }
  };

  private onMouseMove = (e: MouseEvent): void => {
    if (this.phase !== 'playing') return;

    const rect = this.renderer.domElement.getBoundingClientRect();
    this.mouseNormX = computeNormalizedLandscapeX(
      e.clientX,
      e.clientY,
      rect,
      this.rotatedLandscape,
    );
    this.pointerOverCanvas = e.target === this.renderer.domElement;

    if (this.pointerLocked) {
      const delta = transformPointerDelta(e.movementX, e.movementY, this.rotatedLandscape);
      this.addLookDelta(delta.dx, delta.dy);
      return;
    }

    // Free-mouse cursor look: works seamlessly even inside iframes where PointerLock is unavailable!
    if (this.pointerOverCanvas) {
      if (!this.hasLastMousePos) {
        this.lastPointerX = e.clientX;
        this.lastPointerY = e.clientY;
        this.hasLastMousePos = true;
        return;
      }
      const rawDx = e.clientX - this.lastPointerX;
      const rawDy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      // Ignore sudden huge entry jumps (>180px in one event)
      if (Math.abs(rawDx) < 180 && Math.abs(rawDy) < 180) {
        const delta = transformPointerDelta(rawDx, rawDy, this.rotatedLandscape);
        this.addLookDelta(delta.dx * 1.12, delta.dy * 1.0);
      }
    } else {
      this.hasLastMousePos = false;
    }
  };

  private onMouseLeave = (): void => {
    this.hasLastMousePos = false;
    this.pointerOverCanvas = false;
  };

  private onTouchStart = (e: TouchEvent): void => {
    if (this.phase !== 'playing') return;
    if (e.target !== this.renderer.domElement) return;
    this.audio.unlock();
    if (this.lookTouchId === null && e.changedTouches.length > 0) {
      const t = e.changedTouches[0];
      this.lookTouchId = t.identifier;
      this.lastTouchX = t.clientX;
      this.lastTouchY = t.clientY;
    }
  };

  private onTouchMove = (e: TouchEvent): void => {
    if (this.phase !== 'playing' || this.lookTouchId === null) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === this.lookTouchId) {
        const rawDx = t.clientX - this.lastTouchX;
        const rawDy = t.clientY - this.lastTouchY;
        this.lastTouchX = t.clientX;
        this.lastTouchY = t.clientY;
        const delta = transformPointerDelta(rawDx, rawDy, this.rotatedLandscape);
        this.addLookDelta(delta.dx * 1.32, delta.dy * 1.12);
        break;
      }
    }
  };

  private onTouchEnd = (e: TouchEvent): void => {
    if (this.lookTouchId === null) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === this.lookTouchId) {
        this.lookTouchId = null;
        break;
      }
    }
  };

  private readScreenAngle(): number {
    if (typeof window === 'undefined') return 0;
    const screenAngle = window.screen?.orientation?.angle;
    if (typeof screenAngle === 'number') return screenAngle;
    const legacyAngle = (window as unknown as { orientation?: number }).orientation;
    return typeof legacyAngle === 'number' ? legacyAngle : 0;
  }

  private recordGyroPreview(dYaw: number, dPitch: number): void {
    // Visual tilt feedback for Settings tester dot (-1..1), even while in Lobby or Paused
    this.gyroPreviewX = Math.max(-1, Math.min(1, this.gyroPreviewX - dYaw * 2.8));
    this.gyroPreviewY = Math.max(-1, Math.min(1, this.gyroPreviewY - dPitch * 2.8));
    if (this.phase !== 'playing') {
      const now = performance.now();
      if (now - this.lastGyroPreviewEmitMs > 85) {
        this.lastGyroPreviewEmitMs = now;
        this.emitHud();
      }
    }
  }

  private onDeviceOrientation = (e: DeviceOrientationEvent): void => {
    if (typeof e.alpha !== 'number' || typeof e.beta !== 'number' || typeof e.gamma !== 'number') {
      return;
    }
    if (!Number.isFinite(e.alpha) || !Number.isFinite(e.beta) || !Number.isFinite(e.gamma)) {
      return;
    }

    if (!this.hasOrientationGyro || this.gyroStatus !== 'active') {
      this.hasOrientationGyro = true;
      this.gyroStatus = 'active';
      this.emitHud();
    }

    computeOrientationQuaternion(
      e.alpha,
      e.beta,
      e.gamma,
      this.rotatedLandscape,
      this.readScreenAngle(),
      this.gyroCurrQuat,
    );

    if (!this.hasGyroPrevQuat) {
      this.gyroPrevQuat.copy(this.gyroCurrQuat);
      this.hasGyroPrevQuat = true;
      return;
    }

    const { dYaw, dPitch } = computeGyroQuaternionDelta({
      prevQuat: this.gyroPrevQuat,
      currQuat: this.gyroCurrQuat,
      gyroSensitivity: this.controlSettings.gyroSensitivity,
      isAds: this.isAds,
      currentFov: this.currentFov,
      baseFov: 68,
      invertX: this.controlSettings.invertGyroX,
      invertY: this.controlSettings.invertGyroY,
    });

    this.gyroPrevQuat.copy(this.gyroCurrQuat);

    if (dYaw !== 0 || dPitch !== 0) {
      this.recordGyroPreview(dYaw, dPitch);
      if (this.phase === 'playing' && isGyroActiveForState(this.controlSettings.gyroMode, this.isAds)) {
        this.yaw += dYaw;
        this.pitch = Math.max(-0.95, Math.min(0.82, this.pitch + dPitch));
      }
    }
  };

  private onDeviceMotion = (e: DeviceMotionEvent): void => {
    // Primary path is 3D Quaternion DeviceOrientation (zero gimbal lock, consistent degree units across Android/iOS).
    // Only use DeviceMotion rotationRate as a fallback if DeviceOrientation is unavailable.
    if (this.hasOrientationGyro) return;
    const rate = e.rotationRate;
    if (!rate) return;
    const a = rate.alpha;
    const b = rate.beta;
    const g = rate.gamma;
    if (typeof a !== 'number' || typeof b !== 'number' || typeof g !== 'number') return;
    if (a === 0 && b === 0 && g === 0 && this.gyroStatus !== 'active') return;

    const now = performance.now();
    const dt = this.lastMotionMs > 0 ? Math.min(0.06, Math.max(0.004, (now - this.lastMotionMs) / 1000)) : 0.016;
    this.lastMotionMs = now;

    if (this.gyroStatus !== 'active') {
      this.gyroStatus = 'active';
      this.emitHud();
    }

    const { dYaw, dPitch } = computeGyroAimDelta({
      rateAlpha: a,
      rateBeta: b,
      rateGamma: g,
      dt,
      rotatedLandscape: this.rotatedLandscape,
      screenAngle: this.readScreenAngle(),
      gyroSensitivity: this.controlSettings.gyroSensitivity,
      isAds: this.isAds,
      currentFov: this.currentFov,
      baseFov: 68,
      invertX: this.controlSettings.invertGyroX,
      invertY: this.controlSettings.invertGyroY,
    });

    if (dYaw !== 0 || dPitch !== 0) {
      this.recordGyroPreview(dYaw, dPitch);
      if (this.phase === 'playing' && isGyroActiveForState(this.controlSettings.gyroMode, this.isAds)) {
        this.yaw += dYaw;
        this.pitch = Math.max(-0.95, Math.min(0.82, this.pitch + dPitch));
      }
    }
  };

  private onOrientationChange = (): void => {
    this.hasGyroPrevQuat = false;
    this.lastMotionMs = 0;
  };

  private bindGyroListeners(): void {
    if (this.gyroListenersBound || typeof window === 'undefined') return;
    this.gyroListenersBound = true;
    window.addEventListener('deviceorientation', this.onDeviceOrientation, { passive: true });
    window.addEventListener('devicemotion', this.onDeviceMotion, { passive: true });
    window.addEventListener('orientationchange', this.onOrientationChange);
  }

  private unbindGyroListeners(): void {
    if (!this.gyroListenersBound || typeof window === 'undefined') return;
    this.gyroListenersBound = false;
    window.removeEventListener('deviceorientation', this.onDeviceOrientation);
    window.removeEventListener('devicemotion', this.onDeviceMotion);
    window.removeEventListener('orientationchange', this.onOrientationChange);
    this.hasGyroPrevQuat = false;
    this.lastMotionMs = 0;
    this.gyroPreviewX = 0;
    this.gyroPreviewY = 0;
  }

  private onWheel = (e: WheelEvent): void => {
    if (this.phase !== 'playing') return;
    const dir = e.deltaY > 0 ? 1 : -1;
    const next = (this.activeSlot + dir + this.slots.length) % this.slots.length;
    this.switchSlot(next);
  };

  private onContextMenu = (e: MouseEvent): void => {
    if (this.phase === 'playing') e.preventDefault();
  };

  private onPointerLockChange = (): void => {
    this.pointerLocked = document.pointerLockElement === this.renderer.domElement;
    this.hasLastMousePos = false;
    this.emitHud();
  };

  private onBlur = (): void => {
    this.keys.clear();
    this.mouseFireHeld = false;
    this.hasLastMousePos = false;
    this.pointerOverCanvas = false;
    this.lookTouchId = null;
    this.hasGyroPrevQuat = false;
  };

  private bindEvents(): void {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mouseup', this.onMouseUp);
    window.addEventListener('mousemove', this.onMouseMove);
    this.renderer.domElement.addEventListener('mouseleave', this.onMouseLeave);
    this.renderer.domElement.addEventListener('touchstart', this.onTouchStart, { passive: true });
    this.renderer.domElement.addEventListener('touchmove', this.onTouchMove, { passive: true });
    this.renderer.domElement.addEventListener('touchend', this.onTouchEnd, { passive: true });
    this.renderer.domElement.addEventListener('touchcancel', this.onTouchEnd, { passive: true });
    window.addEventListener('wheel', this.onWheel, { passive: true });
    window.addEventListener('contextmenu', this.onContextMenu);
    window.addEventListener('blur', this.onBlur);
    document.addEventListener('visibilitychange', this.onBlur);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
    if (this.controlSettings.gyroMode !== 'off') {
      this.bindGyroListeners();
    }
  }

  private handleResize(): void {
    const w = Math.max(
      320,
      this.container.clientWidth || Math.max(window.innerWidth, window.innerHeight),
    );
    const h = Math.max(
      240,
      this.container.clientHeight || Math.min(window.innerWidth, window.innerHeight),
    );
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.renderer.render(this.scene, this.camera);
  }

  // ===== COMBAT & BALLISTICS =====

  private tryFirePlayerWeapon(): void {
    if (this.phase !== 'playing' || this.isReloading || this.fireCooldown > 0) return;

    const slot = this.slots[this.activeSlot];
    const spec = WEAPON_CATALOG[slot.weaponId];

    if (slot.mag <= 0) {
      this.triggerReload();
      return;
    }

    // Cancel healing when firing
    this.isHealing = false;

    slot.mag--;
    this.shotsFired++;
    this.fireCooldown = 1 / spec.fireRate;
    this.playerMuzzleTimer = 0.055;
    this.recoilKickPitch += spec.recoilPitch;
    this.recoilKickZ = Math.min(0.14, this.recoilKickZ + 0.06);
    this.pitch = Math.min(0.85, this.pitch + spec.recoilPitch * (this.isAds ? 0.55 : 0.85));
    this.yaw += (Math.random() - 0.5) * spec.recoilYaw;
    this.trauma = Math.min(1, this.trauma + (spec.id === 'kar98k' || spec.id === 'awm' ? 0.42 : 0.14));

    this.audio.playGunshot(spec.id, 1.0);

    // Ray from exact camera center with weapon spread
    const spread = this.isAds ? spec.spreadAds : spec.spreadHip;
    const rx = (Math.random() - 0.5) * spread;
    const ry = (Math.random() - 0.5) * spread;

    const origin = _v1.copy(this.camera.position);
    const dir = _v2.set(rx, ry, -1).normalize().applyQuaternion(this.camera.quaternion).normalize();

    const maxRange = spec.range;
    const obsDist = raycastObstacles(
      origin.x,
      origin.y,
      origin.z,
      dir.x,
      dir.y,
      dir.z,
      maxRange,
      this.layout.boxes,
      this.layout.cylinders,
      this.mapId,
    );
    let bestDist = obsDist !== null ? obsDist : maxRange;

    // Check enemy bot body & head hit spheres
    let hitBot: BotEntity | null = null;
    let isHeadshot = false;

    for (let i = 0; i < this.bots.length; i++) {
      const b = this.bots[i];
      if (!b.alive) continue;

      // Head sphere at (b.x, b.y + 1.68, b.z), radius 0.34
      const headDist = this.raySphere(origin, dir, b.x, b.y + 1.68, b.z, 0.34);
      if (headDist !== null && headDist < bestDist) {
        bestDist = headDist;
        hitBot = b;
        isHeadshot = true;
        continue;
      }

      // Torso/body sphere at (b.x, b.y + 1.02, b.z), radius 0.56
      const bodyDist = this.raySphere(origin, dir, b.x, b.y + 1.02, b.z, 0.56);
      if (bodyDist !== null && bodyDist < bestDist) {
        bestDist = bodyDist;
        hitBot = b;
        isHeadshot = false;
      }
    }

    const hitX = origin.x + dir.x * bestDist;
    const hitY = origin.y + dir.y * bestDist;
    const hitZ = origin.z + dir.z * bestDist;

    // Tracer start slightly offset from gun muzzle
    const startX = origin.x + dir.x * 1.1;
    const startY = origin.y + dir.y * 1.1 - 0.14;
    const startZ = origin.z + dir.z * 1.1;
    this.spawnTracer(startX, startY, startZ, hitX, hitY, hitZ, spec.id === 'awm' ? 0xfff3a0 : 0xffd778);

    if (hitBot) {
      this.shotsHit++;
      const dmg = computeBulletDamage({
        weaponId: spec.id,
        distance: bestDist,
        headshot: isHeadshot,
        helmetLevel: hitBot.helmetLevel,
        vestLevel: hitBot.vestLevel,
      });
      hitBot.hp -= dmg;
      hitBot.hitFlashTimer = 0.08;
      this.damageDealt += dmg;
      this.hitMarkerTimer = 0.18;
      this.hitMarkerHeadshot = isHeadshot;
      this.audio.playHitMarker(isHeadshot);

      this.spawnParticles(hitX, hitY, hitZ, isHeadshot ? 18 : 10, isHeadshot ? 0xff4030 : 0xffaa33, 4.5, 11, 0.75, 0.38);

      if (hitBot.hp <= 0) {
        this.eliminateBot(hitBot, 'YOU', spec.name, isHeadshot, true);
      } else if (isHeadshot) {
        this.hitstopTimer = 0.032;
      }
    } else if (obsDist !== null) {
      // Concrete/metal spark burst on world cover impact
      this.spawnParticles(hitX, hitY, hitZ, 6, 0xd8cdb8, 3.2, 12, 0.5, 0.28);
    }

    if (slot.mag === 0 && slot.reserve > 0) {
      this.triggerReload();
    }
    this.emitHud();
  }

  private raySphere(
    origin: THREE.Vector3,
    dir: THREE.Vector3,
    cx: number,
    cy: number,
    cz: number,
    r: number,
  ): number | null {
    const ocx = origin.x - cx;
    const ocy = origin.y - cy;
    const ocz = origin.z - cz;
    const b = ocx * dir.x + ocy * dir.y + ocz * dir.z;
    const c = ocx * ocx + ocy * ocy + ocz * ocz - r * r;
    const disc = b * b - c;
    if (disc < 0) return null;
    const t = -b - Math.sqrt(disc);
    return t > 0.3 ? t : null;
  }

  private eliminateBot(
    bot: BotEntity,
    killerName: string,
    weaponName: string,
    headshot: boolean,
    isPlayerKiller: boolean,
  ): void {
    if (!bot.alive) return;
    bot.alive = false;
    bot.hp = 0;
    bot.koTimer = 0.48;
    if (bot.rig.telegraphBeam) bot.rig.telegraphBeam.visible = false;
    bot.rig.muzzleFlash.visible = false;

    if (isPlayerKiller) {
      this.kills++;
      if (headshot) this.headshots++;
      this.hitstopTimer = 0.048;
      this.trauma = Math.min(1, this.trauma + 0.34);
      this.audio.playKillConfirm();
    }

    // Spawn classic BGMI death loot crate right where the bot fell!
    const dropKind: LootKind =
      bot.archetype === 'juggernaut'
        ? 'armor'
        : Math.random() < 0.45
          ? 'medkit'
          : 'ammo';
    this.addLootEntity(`death_${bot.id}_${Date.now()}`, dropKind, bot.x, bot.z);

    this.pushKillFeed({
      killer: killerName,
      victim: bot.name,
      weapon: weaponName,
      headshot,
      isPlayerKiller,
      isPlayerVictim: false,
    });

    this.checkMatchOutcome();
  }

  private pushKillFeed(entry: Omit<KillFeedEntry, 'id' | 'timestamp'>): void {
    this.killFeed.unshift({
      ...entry,
      id: this.nextKillId++,
      timestamp: this.matchTime,
    });
    if (this.killFeed.length > 5) {
      this.killFeed.length = 5;
    }
  }

  private damagePlayer(amount: number, fromX?: number, fromZ?: number, sourceLabel = 'ENEMY'): void {
    if (this.phase !== 'playing' || this.hp <= 0) return;
    this.hp = Math.max(0, this.hp - amount);
    this.damageFlashTimer = 0.32;
    this.trauma = Math.min(1, this.trauma + 0.32);
    this.audio.playPlayerHurt();

    if (fromX !== undefined && fromZ !== undefined) {
      // Relative angle from player's forward vector (-sin(yaw), -cos(yaw))
      const dx = fromX - this.px;
      const dz = fromZ - this.pz;
      const worldAngle = Math.atan2(dx, -dz);
      const playerHeadingRad = -this.yaw;
      let rel = ((worldAngle - playerHeadingRad) * 180) / Math.PI;
      rel = ((rel + 540) % 360) - 180;
      this.damageFromAngleDeg = rel;
    } else {
      this.damageFromAngleDeg = null;
    }

    if (this.hp <= 0) {
      this.pushKillFeed({
        killer: sourceLabel,
        victim: 'YOU',
        weapon: sourceLabel === 'BLUE ZONE' ? 'ZONE' : 'RIFLE',
        headshot: false,
        isPlayerKiller: false,
        isPlayerVictim: true,
      });
      this.pendingDefeatTimer = 0.45;
    }
    this.emitHud();
  }

  private checkMatchOutcome(): void {
    if (this.phase !== 'playing') return;
    const aliveEnemies = this.bots.filter((b) => b.alive).length;
    const outcome = evaluateMatchOutcome(this.hp, aliveEnemies);

    if (outcome === 'victory') {
      this.finalizeMatch('victory', 1);
    } else if (outcome === 'defeat' && this.pendingDefeatTimer <= 0) {
      this.finalizeMatch('defeat', aliveEnemies + 1);
    }
  }

  private finalizeMatch(outcome: 'victory' | 'defeat', placement: number): void {
    this.phase = outcome;
    this.exitPointerLock();
    this.keys.clear();
    this.mouseFireHeld = false;
    this.audio.playOutcomeSting(outcome === 'victory');

    if (placement < this.bestPlacement) {
      this.bestPlacement = placement;
      try {
        localStorage.setItem('bgz_best_rank', String(this.bestPlacement));
      } catch {
        // Ignore
      }
    }
    if (outcome === 'victory') {
      this.totalWins++;
      try {
        localStorage.setItem('bgz_total_wins', String(this.totalWins));
      } catch {
        // Ignore
      }
    }

    this.matchStats = {
      placement,
      totalPlayers: this.bots.length + 1,
      kills: this.kills,
      headshots: this.headshots,
      damageDealt: Math.round(this.damageDealt),
      shotsFired: this.shotsFired,
      shotsHit: this.shotsHit,
      survivalTime: Math.round(this.matchTime),
      lootCollected: this.lootCollected,
    };

    this.emitHud();
  }

  // ===== MAIN SIMULATION TICK =====

  private tick = (): void => {
    if (this.disposed) return;

    const now = performance.now();
    const rawDt = (now - this.lastFrameMs) / 1000;
    this.lastFrameMs = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

    // Real-time visual feedback timers (continue even during hitstop)
    if (this.hitstopTimer > 0) this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
    if (this.hitMarkerTimer > 0) this.hitMarkerTimer = Math.max(0, this.hitMarkerTimer - dt);
    if (this.damageFlashTimer > 0) this.damageFlashTimer = Math.max(0, this.damageFlashTimer - dt);
    if (this.trauma > 0) this.trauma = Math.max(0, this.trauma - dt * 1.9);

    const simDt = this.hitstopTimer > 0 ? 0 : dt;

    // Spin central radar dish continuously
    if (this.radarDish) {
      this.radarDish.rotation.y += dt * 0.55;
    }

    // Animate Blue Zone shimmer horizontally so vertical sky fade stays clean
    this.textures.blueZone.offset.x += dt * 0.08;

    // Smoothly recenter visual gyro preview dot when phone stops tilting
    const decay = Math.exp(-5.5 * dt);
    this.gyroPreviewX *= decay;
    this.gyroPreviewY *= decay;
    if (Math.abs(this.gyroPreviewX) < 0.01) this.gyroPreviewX = 0;
    if (Math.abs(this.gyroPreviewY) < 0.01) this.gyroPreviewY = 0;

    if (this.phase === 'title') {
      this.updateTitleTour(dt);
    } else if (this.phase === 'playing') {
      this.updateGameplay(simDt, dt);
    }

    this.updateTracersAndParticles(dt);

    // Render frame
    this.renderer.render(this.scene, this.camera);

    // Throttle React HUD updates to ~10 Hz (never 60Hz setState!)
    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.1) {
      this.hudEmitAccum = 0;
      if (this.phase === 'playing') {
        this.emitHud();
      }
    }

    this.scheduleNextFrame();
  };

  private scheduleNextFrame(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      const poll = () => {
        if (this.disposed) return;
        const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (status === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(this.tick, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  }

  private updateTitleTour(dt: number): void {
    this.titleOrbitAngle += dt * 0.14;
    const r = 46;
    const cx = Math.sin(this.titleOrbitAngle) * r;
    const cz = Math.cos(this.titleOrbitAngle) * r - 4;
    const cy = 17 + Math.sin(this.titleOrbitAngle * 1.4) * 3.2;

    this.camera.position.set(cx, cy, cz);
    this.camera.lookAt(0, 7.2, -4);
    this.camera.fov = 62;
    this.camera.updateProjectionMatrix();

    // Gentle bot patrol animation during title flyover
    for (const b of this.bots) {
      if (!b.alive) continue;
      b.gaitPhase += dt * 3;
      b.rig.leftLeg.rotation.x = Math.sin(b.gaitPhase) * 0.2;
      b.rig.rightLeg.rotation.x = -Math.sin(b.gaitPhase) * 0.2;
    }
  }

  private updateGameplay(simDt: number, realDt: number): void {
    this.matchTime += simDt;

    if (this.pendingDefeatTimer > 0) {
      this.pendingDefeatTimer -= realDt;
      if (this.pendingDefeatTimer <= 0) {
        const aliveEnemies = this.bots.filter((b) => b.alive).length;
        this.finalizeMatch('defeat', aliveEnemies + 1);
        return;
      }
    }

    // 1. Update Blue Zone
    this.zone = stepZone(this.zone, simDt, this.difficulty);
    this.blueZoneMesh.position.set(this.zone.blueCenterX, 14.5, this.zone.blueCenterZ);
    this.blueZoneMesh.scale.set(
      Math.max(0.5, this.zone.blueRadius),
      1,
      Math.max(0.5, this.zone.blueRadius),
    );

    if (isOutsideZone(this.px, this.pz, this.zone) && this.matchTime > 5 && this.hp > 0) {
      this.hp = Math.max(0, this.hp - this.zone.dps * simDt);
      if (this.hp <= 0) {
        this.damagePlayer(1, undefined, undefined, 'BLUE ZONE');
      }
    }

    // 2. Boost Regen & Medkit Channel
    const boostTick = tickBoostRegen(this.hp, this.maxHp, this.boost, simDt);
    this.hp = boostTick.hp;
    this.boost = boostTick.boost;

    if (this.isHealing) {
      this.healTimer -= simDt;
      if (this.healTimer <= 0) {
        this.isHealing = false;
        this.medkits = Math.max(0, this.medkits - 1);
        this.hp = applyHeal(this.hp, this.maxHp, 75);
        this.audio.playLootPickup();
      }
    }

    if (this.playerHitCooldown > 0) {
      this.playerHitCooldown = Math.max(0, this.playerHitCooldown - simDt);
    }

    // 3. Player Movement, Unlocked Edge-Turn & Keyboard Look Assist
    if (this.isKeyHeld('KeyJ', 'j')) this.addLookDelta(-6.5, 0);
    if (this.isKeyHeld('KeyL', 'l')) this.addLookDelta(6.5, 0);

    // Smooth continuous turn when unlocked cursor rests near far left/right 10% edge (360° aim in iframes!)
    const usingJoystick = Math.hypot(this.virtualMoveX, this.virtualMoveZ) > 0.05;
    if (!this.pointerLocked && this.pointerOverCanvas && this.hasLastMousePos && !usingJoystick) {
      const edgeZone = 0.1;
      const turnRate =
        1.8 *
        (this.isAds
          ? this.controlSettings.adsSensitivity * Math.max(0.22, this.currentFov / 68)
          : this.controlSettings.cameraSensitivity);
      if (this.mouseNormX < edgeZone) {
        const strength = (edgeZone - this.mouseNormX) / edgeZone;
        this.yaw += strength * turnRate * simDt;
      } else if (this.mouseNormX > 1 - edgeZone) {
        const strength = (this.mouseNormX - (1 - edgeZone)) / edgeZone;
        this.yaw -= strength * turnRate * simDt;
      }
    }

    let forwardIn = 0;
    let rightIn = 0;
    if (this.isKeyHeld('KeyW', 'w') || this.keys.has('ArrowUp')) forwardIn += 1;
    if (this.isKeyHeld('KeyS', 's') || this.keys.has('ArrowDown')) forwardIn -= 1;
    if (this.isKeyHeld('KeyD', 'd') || this.keys.has('ArrowRight')) rightIn += 1;
    if (this.isKeyHeld('KeyA', 'a') || this.keys.has('ArrowLeft')) rightIn -= 1;

    forwardIn += -this.virtualMoveZ;
    rightIn += this.virtualMoveX;

    const moveMag = Math.hypot(forwardIn, rightIn);
    this.playerIsMoving = moveMag > 0.12;
    if (moveMag > 1) {
      forwardIn /= moveMag;
      rightIn /= moveMag;
    }

    const sprinting =
      (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.virtualMoveZ < -0.82) &&
      forwardIn > 0.2 &&
      !this.isAds &&
      !this.isCrouching &&
      !this.isHealing;

    let moveSpeed = 7.6 * boostTick.speedMult;
    if (sprinting) moveSpeed *= 1.42;
    if (this.isCrouching) moveSpeed *= 0.54;
    if (this.isAds) moveSpeed *= 0.58;
    if (this.isHealing) moveSpeed *= 0.4;

    const sinY = Math.sin(this.yaw);
    const cosY = Math.cos(this.yaw);
    const moveX = (-sinY * forwardIn + cosY * rightIn) * moveSpeed * simDt;
    const moveZ = (-cosY * forwardIn - sinY * rightIn) * moveSpeed * simDt;

    if (moveMag > 0.05) {
      const resolved = resolveEntityCollisions(
        this.px + moveX,
        this.pz + moveZ,
        0.46,
        this.layout.boxes,
        this.layout.cylinders,
      );
      const moved = Math.hypot(resolved.x - this.px, resolved.z - this.pz);
      this.px = resolved.x;
      this.pz = resolved.z;

      if (this.grounded) {
        this.gaitDist += moved;
        if (this.gaitDist - this.lastStepDist > (sprinting ? 2.1 : 1.7)) {
          this.lastStepDist = this.gaitDist;
          this.audio.playFootstep(sprinting);
        }
      }
    }

    // Jump & Gravity with coyote time + input buffer
    if (this.grounded) {
      this.coyoteTimer = 0.11;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - simDt);
    }
    if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - simDt);
      if (this.coyoteTimer > 0) {
        this.vy = 6.9;
        this.grounded = false;
        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;
      }
    }

    const groundY = this.groundAt(this.px, this.pz);
    this.vy -= 18.5 * simDt;
    this.py += this.vy * simDt;
    if (this.py <= groundY) {
      this.py = groundY;
      this.vy = 0;
      this.grounded = true;
    }

    // Auto-clear tactical waypoint upon arrival
    if (this.waypoint && Math.hypot(this.px - this.waypoint.x, this.pz - this.waypoint.z) < 5.5) {
      this.waypoint = null;
    }

    // 4. Weapon Cooldown, Auto-Fire & Reload
    if (this.fireCooldown > 0) this.fireCooldown = Math.max(0, this.fireCooldown - simDt);
    if (this.playerMuzzleTimer > 0) this.playerMuzzleTimer = Math.max(0, this.playerMuzzleTimer - realDt);
    this.recoilKickPitch = THREE.MathUtils.damp(this.recoilKickPitch, 0, 14, realDt);
    this.recoilKickZ = THREE.MathUtils.damp(this.recoilKickZ, 0, 16, realDt);

    if (this.isReloading) {
      this.reloadTimer -= simDt;
      if (this.reloadTimer <= 0) {
        this.isReloading = false;
        this.slots[this.activeSlot] = performReload(this.slots[this.activeSlot]);
        this.audio.playReloadClick('end');
      }
    } else if (this.mouseFireHeld || this.keys.has('KeyF')) {
      const spec = WEAPON_CATALOG[this.slots[this.activeSlot].weaponId];
      if (spec.auto && this.fireCooldown <= 0) {
        this.tryFirePlayerWeapon();
      }
    }

    // 5. Animate Player Rig & First-Person Viewmodel
    this.syncPlayerMeshes();
    const legSwing = moveMag > 0.05 && this.grounded ? Math.sin(this.gaitDist * 2.5) * 0.65 : 0;
    this.playerRig.leftLeg.rotation.x = legSwing;
    this.playerRig.rightLeg.rotation.x = -legSwing;
    this.playerRig.bodyPivot.position.y = this.isCrouching ? -0.35 : 0;
    this.playerRig.muzzleFlash.visible = this.playerMuzzleTimer > 0;
    this.viewmodel.muzzleFlash.visible = this.playerMuzzleTimer > 0;

    // Position Viewmodel smoothly between hipfire & ADS
    const targetVmX = this.isAds ? 0 : 0.22;
    const targetVmY = this.isAds ? -0.14 : -0.21 - (this.isReloading ? 0.14 : 0);
    const targetVmZ = this.isAds ? -0.34 : -0.45;
    const bobX = moveMag > 0.05 && !this.isAds ? Math.cos(this.gaitDist * 1.4) * 0.012 : 0;
    const bobY = moveMag > 0.05 && !this.isAds ? Math.abs(Math.sin(this.gaitDist * 1.4)) * 0.014 : 0;

    this.viewmodel.gunPivot.position.x = THREE.MathUtils.damp(this.viewmodel.gunPivot.position.x, targetVmX + bobX, 16, realDt);
    this.viewmodel.gunPivot.position.y = THREE.MathUtils.damp(this.viewmodel.gunPivot.position.y, targetVmY + bobY, 16, realDt);
    this.viewmodel.gunPivot.position.z = THREE.MathUtils.damp(this.viewmodel.gunPivot.position.z, targetVmZ + this.recoilKickZ, 18, realDt);
    this.viewmodel.gunPivot.rotation.x = this.isReloading ? -0.48 : this.recoilKickPitch * 1.4;

    // 6. Camera Follow Rig with Wall Pull-In, ADS Zoom & Trauma Shake
    this.updateGameplayCamera(realDt, sprinting);

    // 7. Update Air Drop Sequence
    this.updateAirdrop(simDt);

    // 8. Update Bots (4 Distinct Archetypes + Token Pool + Distant Skirmishes)
    this.updateBots(simDt);

    // 9. Animate Loot Hover Spin
    for (let i = 0; i < this.loots.length; i++) {
      const l = this.loots[i];
      if (!l.collected) {
        l.mesh.rotation.y += realDt * 1.25;
      }
    }
  }

  private updateGameplayCamera(dt: number, sprinting: boolean): void {
    const activeSpec = WEAPON_CATALOG[this.slots[this.activeSlot].weaponId];
    const targetFov = this.isAds ? activeSpec.scopeZoom : sprinting ? 74 : 68;
    this.currentFov = THREE.MathUtils.damp(this.currentFov, targetFov, 14, dt);
    if (Math.abs(this.camera.fov - this.currentFov) > 0.05) {
      this.camera.fov = this.currentFov;
      this.camera.updateProjectionMatrix();
    }

    const eyeY = this.py + (this.isCrouching ? 1.15 : 1.62);
    const sinY = Math.sin(this.yaw);
    const cosY = Math.cos(this.yaw);
    const cosP = Math.cos(this.pitch);
    const sinP = Math.sin(this.pitch);

    const lookDirX = -sinY * cosP;
    const lookDirY = sinP;
    const lookDirZ = -cosY * cosP;

    if (this.cameraMode === 'fpp' || this.isAds) {
      this.camPos.set(this.px, eyeY, this.pz);
      this.camLook.set(this.px + lookDirX * 25, eyeY + lookDirY * 25, this.pz + lookDirZ * 25);
    } else {
      // Over-the-right-shoulder BGMI TPP camera with wall pull-in raycast!
      const anchorX = this.px + cosY * 0.45;
      const anchorY = eyeY + 0.25;
      const anchorZ = this.pz - sinY * 0.45;

      const desiredDist = 4.1;
      const desiredX = anchorX - lookDirX * desiredDist + cosY * 0.32;
      const desiredY = Math.max(this.groundAt(anchorX - lookDirX * desiredDist, anchorZ - lookDirZ * desiredDist) + 0.55, anchorY - lookDirY * desiredDist + 0.42);
      const desiredZ = anchorZ - lookDirZ * desiredDist - sinY * 0.32;

      const camDx = desiredX - anchorX;
      const camDy = desiredY - anchorY;
      const camDz = desiredZ - anchorZ;
      const camDist = Math.hypot(camDx, camDy, camDz);

      let pullDist = camDist;
      if (camDist > 0.2) {
        const hit = raycastObstacles(
          anchorX,
          anchorY,
          anchorZ,
          camDx / camDist,
          camDy / camDist,
          camDz / camDist,
          camDist,
          this.layout.boxes,
          this.layout.cylinders,
          this.mapId,
        );
        if (hit !== null) {
          pullDist = Math.max(0.8, hit - 0.35);
        }
      }

      const ratio = camDist > 0.01 ? pullDist / camDist : 1;
      const targetX = anchorX + camDx * ratio;
      const targetY = anchorY + camDy * ratio;
      const targetZ = anchorZ + camDz * ratio;

      const k = 1 - Math.exp(-22 * dt);
      this.camPos.lerp(_v3.set(targetX, targetY, targetZ), k);
      this.camLook.set(anchorX + lookDirX * 30, anchorY + lookDirY * 30, anchorZ + lookDirZ * 30);
    }

    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);

    // Trauma rotational camera shake
    if (this.trauma > 0.001) {
      const shake = this.trauma * this.trauma;
      this.camera.rotation.z += (Math.random() - 0.5) * 0.055 * shake;
      this.camera.rotation.x += (Math.random() - 0.5) * 0.04 * shake;
    }
  }

  private updateAirdrop(dt: number): void {
    if (this.airdropAnnouncementTimer > 0) {
      this.airdropAnnouncementTimer -= dt;
      if (this.airdropAnnouncementTimer <= 0) {
        this.airdropAnnouncement = null;
      }
    }

    if (this.airdropState === 'idle') {
      this.airdropTimer -= dt;
      if (this.airdropTimer <= 0) {
        this.airdropState = 'flying';
        this.airdropX = this.zone.safeCenterX + (Math.random() - 0.5) * 18;
        this.airdropZ = this.zone.safeCenterZ + (Math.random() - 0.5) * 18;
        this.airdropPlane.position.set(this.airdropX, 46, this.airdropZ + 120);
        this.airdropPlane.rotation.y = 0;
        this.airdropPlane.visible = true;
        this.airdropAnnouncement = 'SUPPLY DROP INBOUND — AWM + LV.3 GEAR';
        this.airdropAnnouncementTimer = 5.5;
      }
    } else if (this.airdropState === 'flying') {
      this.airdropPlane.position.z -= dt * 36;
      if (this.airdropPlane.position.z <= this.airdropZ) {
        this.airdropState = 'falling';
        this.airdropY = 44;
        this.airdropCrate.group.position.set(this.airdropX, this.airdropY, this.airdropZ);
        this.airdropCrate.chute.visible = true;
        this.airdropCrate.group.visible = true;
      }
    } else if (this.airdropState === 'falling') {
      this.airdropPlane.position.z -= dt * 36;
      if (this.airdropPlane.position.z < -160) this.airdropPlane.visible = false;

      const gy = this.groundAt(this.airdropX, this.airdropZ);
      this.airdropY = Math.max(gy, this.airdropY - dt * 6.5);
      this.airdropCrate.group.position.set(this.airdropX, this.airdropY, this.airdropZ);
      this.airdropCrate.group.rotation.y += dt * 0.45;

      if (this.airdropY <= gy + 0.05) {
        this.airdropState = 'landed';
        this.airdropCrate.chute.visible = false;
        this.airdropCrate.group.position.y = gy;
        this.addLootEntity('airdrop_crate', 'airdrop', this.airdropX, this.airdropZ);
        // Hide the duplicate small pickup ring so the big red/blue airdrop crate stands alone
        const added = this.loots[this.loots.length - 1];
        if (added) added.mesh.visible = false;
      }
    } else if (this.airdropState === 'landed') {
      this.airdropSmokeTimer -= dt;
      if (this.airdropSmokeTimer <= 0) {
        this.airdropSmokeTimer = 0.18;
        this.spawnParticles(
          this.airdropX + (Math.random() - 0.5) * 0.4,
          this.groundAt(this.airdropX, this.airdropZ) + 1.5,
          this.airdropZ + (Math.random() - 0.5) * 0.4,
          2,
          0xd93829,
          1.4,
          -1.8, // Negative gravity = rising red BGMI smoke plume!
          1.5,
          1.6,
        );
      }
    }
  }

  private updateBots(dt: number): void {
    const diffMult = this.difficulty === 'intense' ? 1.25 : 1.0;

    // Occasional distant bot-vs-bot elimination so match pacing stays authentic
    this.botSkirmishTimer -= dt * diffMult;
    if (this.botSkirmishTimer <= 0) {
      this.botSkirmishTimer = 9 + Math.random() * 8;
      const farBots = this.bots.filter(
        (b) => b.alive && Math.hypot(b.x - this.px, b.z - this.pz) > 36,
      );
      if (farBots.length >= 2) {
        const killer = farBots[0];
        const victim = farBots[farBots.length - 1];
        this.audio.playGunshot(killer.weaponId, 0.25);
        this.eliminateBot(victim, killer.name, WEAPON_CATALOG[killer.weaponId].name, Math.random() < 0.3, false);
      }
    }

    // Attack token pool: max 2 bots actively shooting player at once (3 in Intense) for fair tactical fights
    let attackTokens = this.difficulty === 'intense' ? 3 : 2;

    for (let i = 0; i < this.bots.length; i++) {
      const b = this.bots[i];

      // KO topple transition for newly eliminated bots
      if (!b.alive) {
        if (b.koTimer > 0) {
          b.koTimer = Math.max(0, b.koTimer - dt);
          const prog = 1 - b.koTimer / 0.48;
          b.rig.bodyPivot.rotation.x = -prog * (Math.PI * 0.48);
          b.rig.bodyPivot.position.y = -prog * 0.55;
          if (b.koTimer <= 0) {
            b.rig.root.visible = false;
          }
        }
        continue;
      }

      // Hit flash visual feedback
      if (b.hitFlashTimer > 0) {
        b.hitFlashTimer = Math.max(0, b.hitFlashTimer - dt);
        const flashIntensity = b.hitFlashTimer > 0 ? 0.85 : 0;
        b.rig.hitMeshes.forEach((m) => {
          const mat = m.material as THREE.MeshStandardMaterial;
          mat.emissive.setHex(0xffffff);
          mat.emissiveIntensity = flashIntensity;
        });
      }

      if (b.muzzleTimer > 0) {
        b.muzzleTimer -= dt;
        b.rig.muzzleFlash.visible = b.muzzleTimer > 0;
      }
      if (b.firingAlertTimer > 0) b.firingAlertTimer -= dt;

      // Zone tick damage on bots outside blue ring
      if (isOutsideZone(b.x, b.z, this.zone)) {
        b.hp -= this.zone.dps * 0.7 * dt;
        if (b.hp <= 0) {
          this.eliminateBot(b, 'BLUE ZONE', 'ZONE', false, false);
          continue;
        }
      }

      const dxP = this.px - b.x;
      const dzP = this.pz - b.z;
      const distP = Math.hypot(dxP, dzP);
      const detectRange = b.archetype === 'sniper' ? 66 : b.archetype === 'rusher' ? 38 : 48;

      // Line of sight check toward player
      let hasLos = false;
      if (distP < detectRange && distP > 1.2) {
        const bEyeY = b.y + 1.5;
        const pEyeY = this.py + (this.isCrouching ? 1.05 : 1.45);
        const dirX = dxP / distP;
        const dirY = (pEyeY - bEyeY) / distP;
        const dirZ = dzP / distP;
        const blocked = raycastObstacles(
          b.x,
          bEyeY,
          b.z,
          dirX,
          dirY,
          dirZ,
          distP - 0.6,
          this.layout.boxes,
          this.layout.cylinders,
          this.mapId,
        );
        hasLos = blocked === null;
      }

      // Movement Policy per Archetype
      b.strafeSwitchTimer -= dt;
      if (b.strafeSwitchTimer <= 0) {
        b.strafeSwitchTimer = 1.4 + Math.random() * 2.2;
        b.strafeDir = -b.strafeDir;
      }

      let moveX = 0;
      let moveZ = 0;
      const inSafe = Math.hypot(b.x - this.zone.safeCenterX, b.z - this.zone.safeCenterZ) < this.zone.safeRadius * 0.85;

      if (!inSafe) {
        // Rotate inward toward Safe Zone!
        const zx = this.zone.safeCenterX - b.x;
        const zz = this.zone.safeCenterZ - b.z;
        const zd = Math.max(0.1, Math.hypot(zx, zz));
        moveX = zx / zd;
        moveZ = zz / zd;
      } else if (hasLos) {
        const toPX = dxP / distP;
        const toPZ = dzP / distP;
        const perpX = -toPZ * b.strafeDir;
        const perpZ = toPX * b.strafeDir;

        if (b.archetype === 'rusher') {
          // Aggressive flank + close-distance rush
          moveX = toPX * 0.78 + perpX * 0.62;
          moveZ = toPZ * 0.78 + perpZ * 0.62;
        } else if (b.archetype === 'sniper') {
          // Kites backward if player gets within 24m, otherwise holds steady perch
          if (distP < 24) {
            moveX = -toPX * 0.75 + perpX * 0.45;
            moveZ = -toPZ * 0.75 + perpZ * 0.45;
          } else {
            moveX = perpX * 0.25;
            moveZ = perpZ * 0.25;
          }
        } else if (b.archetype === 'juggernaut') {
          // Slow implacable advance
          moveX = toPX * 0.45 + perpX * 0.35;
          moveZ = toPZ * 0.45 + perpZ * 0.35;
        } else {
          // Tactical rifleman: keeps optimal 18-32m midrange while strafing
          const radial = distP > 30 ? 0.55 : distP < 14 ? -0.5 : 0;
          moveX = toPX * radial + perpX * 0.8;
          moveZ = toPZ * radial + perpZ * 0.8;
        }
      } else {
        // Patrol toward waypoint inside safe zone
        const wx = b.patrolX - b.x;
        const wz = b.patrolZ - b.z;
        const wd = Math.hypot(wx, wz);
        if (wd < 3.5) {
          const a = Math.random() * Math.PI * 2;
          const r = Math.random() * Math.min(this.zone.safeRadius * 0.75, 55);
          b.patrolX = this.zone.safeCenterX + Math.cos(a) * r;
          b.patrolZ = this.zone.safeCenterZ + Math.sin(a) * r;
        } else {
          moveX = wx / wd;
          moveZ = wz / wd;
        }
      }

      const mLen = Math.hypot(moveX, moveZ);
      const baseSpeed =
        b.archetype === 'rusher'
          ? 5.6
          : b.archetype === 'juggernaut'
            ? 3.2
            : b.archetype === 'sniper'
              ? 3.8
              : 4.5;

      if (mLen > 0.05) {
        const stepX = (moveX / mLen) * baseSpeed * dt;
        const stepZ = (moveZ / mLen) * baseSpeed * dt;
        const res = resolveEntityCollisions(
          b.x + stepX,
          b.z + stepZ,
          0.46,
          this.layout.boxes,
          this.layout.cylinders,
        );
        const actual = Math.hypot(res.x - b.x, res.z - b.z);
        b.x = res.x;
        b.z = res.z;
        b.y = this.groundAt(b.x, b.z);
        b.gaitPhase += actual * 3.1;
      }

      // Face player when in sight, else face movement direction
      const targetYaw = hasLos ? Math.atan2(-dxP, -dzP) : Math.atan2(-moveX, -moveZ);
      let diffYaw = targetYaw - b.yaw;
      while (diffYaw > Math.PI) diffYaw -= Math.PI * 2;
      while (diffYaw < -Math.PI) diffYaw += Math.PI * 2;
      b.yaw += diffYaw * Math.min(1, dt * 7);

      b.rig.root.position.set(b.x, b.y, b.z);
      b.rig.root.rotation.y = b.yaw;
      const swing = mLen > 0.05 ? Math.sin(b.gaitPhase) * 0.6 : 0;
      b.rig.leftLeg.rotation.x = swing;
      b.rig.rightLeg.rotation.x = -swing;

      // Combat firing with grace period (opening 8s safe!) & attack token pool
      b.fireCooldown -= dt * diffMult;
      if (hasLos && this.matchTime > 8 && this.hp > 0 && attackTokens > 0) {
        attackTokens--;

        // Sniper & Juggernaut telegraph windup before high-impact shot
        if ((b.archetype === 'sniper' || b.archetype === 'juggernaut') && b.fireCooldown <= 0 && b.telegraphTimer <= 0) {
          b.telegraphTimer = b.archetype === 'sniper' ? 0.85 : 0.5;
          if (b.rig.telegraphBeam) b.rig.telegraphBeam.visible = true;
          if (b.archetype === 'sniper') this.audio.playSniperTelegraph();
        }

        if (b.telegraphTimer > 0) {
          b.telegraphTimer -= dt;
          if (b.telegraphTimer <= 0) {
            if (b.rig.telegraphBeam) b.rig.telegraphBeam.visible = false;
            this.fireBotWeapon(b, distP);
          }
        } else if (b.fireCooldown <= 0) {
          this.fireBotWeapon(b, distP);
        }
      } else if (b.rig.telegraphBeam) {
        b.rig.telegraphBeam.visible = false;
        b.telegraphTimer = 0;
      }
    }
  }

  private fireBotWeapon(b: BotEntity, distP: number): void {
    b.muzzleTimer = 0.07;
    b.rig.muzzleFlash.visible = true;
    b.firingAlertTimer = 2.6;

    const diffMult = this.difficulty === 'intense' ? 1.15 : 1.0;
    if (b.archetype === 'sniper') {
      b.fireCooldown = 3.8 / diffMult;
    } else if (b.archetype === 'rusher') {
      b.fireCooldown = 0.95 / diffMult;
    } else if (b.archetype === 'juggernaut') {
      b.fireCooldown = 1.05 / diffMult;
    } else {
      b.fireCooldown = 1.15 / diffMult;
    }

    const vol = Math.max(0.12, 1 - distP / 85);
    this.audio.playGunshot(b.weaponId, vol * 0.72);

    // Fair BGMI accuracy curve so sprinting, crouching, and cover give great survivability
    const hitChance = computeBotHitChance({
      archetype: b.archetype,
      distance: distP,
      isPlayerCrouching: this.isCrouching,
      isPlayerMoving: this.playerIsMoving,
      difficulty: this.difficulty,
    });
    const hitsPlayer = this.playerHitCooldown <= 0 && Math.random() < hitChance;

    const aimX = this.px + (hitsPlayer ? 0 : (Math.random() - 0.5) * 4.2);
    const aimY = this.py + (this.isCrouching ? 0.9 : 1.35) + (hitsPlayer ? 0 : (Math.random() - 0.5) * 1.2);
    const aimZ = this.pz + (hitsPlayer ? 0 : (Math.random() - 0.5) * 4.2);

    this.spawnTracer(b.x, b.y + 1.42, b.z, aimX, aimY, aimZ, b.archetype === 'sniper' ? 0xff6b4a : 0xffbe66);

    if (hitsPlayer) {
      const playerDmg = computeBotPlayerDamage({
        weaponId: b.weaponId,
        distance: distP,
        helmetLevel: this.helmetLevel,
        vestLevel: this.vestLevel,
        difficulty: this.difficulty,
      });
      this.playerHitCooldown = 0.35;
      this.damagePlayer(playerDmg, b.x, b.z, b.name);
    }
  }

  private updateTracersAndParticles(dt: number): void {
    for (let i = 0; i < this.tracers.length; i++) {
      const t = this.tracers[i];
      if (!t.active) continue;
      t.life -= dt;
      if (t.life <= 0) {
        t.active = false;
        t.mesh.visible = false;
      } else {
        (t.mesh.material as THREE.MeshBasicMaterial).opacity = (t.life / t.maxLife) * 0.9;
      }
    }

    let anyParticleDirty = false;
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      anyParticleDirty = true;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        _mat4.makeScale(0, 0, 0);
        this.particleMesh.setMatrixAt(i, _mat4);
      } else {
        p.vy -= p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        const s = p.scale * (p.life / p.maxLife);
        _mat4.makeTranslation(p.x, p.y, p.z);
        _mat4.scale(_scale.set(s, s, s));
        this.particleMesh.setMatrixAt(i, _mat4);
        this.particleMesh.setColorAt(i, p.color);
      }
    }
    if (anyParticleDirty) {
      this.particleMesh.instanceMatrix.needsUpdate = true;
      if (this.particleMesh.instanceColor) this.particleMesh.instanceColor.needsUpdate = true;
    }
  }

  private findNearestLoot(): LootEntity | null {
    let best: LootEntity | null = null;
    let bestDist = 3.6;
    for (let i = 0; i < this.loots.length; i++) {
      const l = this.loots[i];
      if (l.collected) continue;
      const d = Math.hypot(l.x - this.px, l.z - this.pz);
      if (d < bestDist) {
        bestDist = d;
        best = l;
      }
    }
    return best;
  }

  private emitHud(): void {
    const aliveBots = this.bots.filter((b) => b.alive);
    const blips: MinimapBlip[] = [];

    for (let i = 0; i < aliveBots.length; i++) {
      const b = aliveBots[i];
      const d = Math.hypot(b.x - this.px, b.z - this.pz);
      // Show nearby enemies or enemies that recently fired (BGMI gunfire radar!)
      if (d < 34 || b.firingAlertTimer > 0) {
        blips.push({ x: b.x, z: b.z, kind: 'enemy', alert: b.firingAlertTimer > 0 });
      }
    }
    if (this.airdropState === 'falling' || this.airdropState === 'landed') {
      blips.push({ x: this.airdropX, z: this.airdropZ, kind: 'airdrop' });
    }

    const nearLoot = this.findNearestLoot();
    const nearbyLoot: NearbyLootPrompt | null = nearLoot
      ? { id: nearLoot.id, label: nearLoot.label, sublabel: nearLoot.sublabel, kind: nearLoot.kind }
      : null;

    const activeSpec = WEAPON_CATALOG[this.slots[this.activeSlot].weaponId];
    const reloadProgress = this.isReloading
      ? Math.max(0, Math.min(1, 1 - this.reloadTimer / activeSpec.reloadTime))
      : 0;
    const healProgress = this.isHealing
      ? Math.max(0, Math.min(1, 1 - this.healTimer / this.healDuration))
      : 0;

    // Crosshair dynamic expansion
    const moving =
      this.keys.has('KeyW') ||
      this.keys.has('KeyA') ||
      this.keys.has('KeyS') ||
      this.keys.has('KeyD') ||
      Math.hypot(this.virtualMoveX, this.virtualMoveZ) > 0.1;
    const crosshairSpread = this.isAds
      ? 4
      : Math.round(10 + (moving ? 9 : 0) + this.recoilKickPitch * 220);

    this.onHudUpdate({
      phase: this.phase,
      cameraMode: this.cameraMode,
      difficulty: this.difficulty,
      mapId: this.mapId,
      currentLocation: getNearestCompoundName(this.px, this.pz, this.mapId),
      waypoint: this.waypoint ? { ...this.waypoint } : null,
      mapFootprints: this.layout.footprints,
      hp: Math.round(this.hp),
      maxHp: this.maxHp,
      boost: Math.round(this.boost),
      helmetLevel: this.helmetLevel,
      vestLevel: this.vestLevel,
      aliveCount: aliveBots.length + (this.hp > 0 ? 1 : 0),
      totalPlayers: this.bots.length + 1,
      kills: this.kills,
      damageDealt: Math.round(this.damageDealt),
      headingDeg: Math.round(normalizeHeadingDeg(this.yaw)),
      playerX: this.px,
      playerZ: this.pz,
      isCrouching: this.isCrouching,
      isSprinting: this.keys.has('ShiftLeft') && moving && !this.isAds,
      isAds: this.isAds,
      isReloading: this.isReloading,
      reloadProgress,
      isHealing: this.isHealing,
      healProgress,
      medkits: this.medkits,
      boostDrinks: this.boostDrinks,
      activeSlot: this.activeSlot,
      slots: this.slots.map((s) => ({ ...s })),
      crosshairSpread,
      hitMarkerTimer: this.hitMarkerTimer,
      hitMarkerHeadshot: this.hitMarkerHeadshot,
      damageFlashTimer: this.damageFlashTimer,
      damageFromAngleDeg: this.damageFromAngleDeg,
      outsideZone: isOutsideZone(this.px, this.pz, this.zone),
      zone: { ...this.zone },
      killFeed: this.killFeed.slice(0, 4),
      nearbyLoot,
      airdropActive: this.airdropState === 'falling' || this.airdropState === 'landed',
      airdropAnnouncement: this.airdropAnnouncement,
      minimapBlips: blips,
      pointerLocked: this.pointerLocked,
      muted: this.audio.isMuted(),
      gyroStatus: this.gyroStatus,
      gyroTilt: { x: this.gyroPreviewX, y: this.gyroPreviewY },
      controlSettings: { ...this.controlSettings },
      matchStats: this.matchStats,
      bestPlacement: this.bestPlacement,
      totalWins: this.totalWins,
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('mousedown', this.onMouseDown);
    window.removeEventListener('mouseup', this.onMouseUp);
    window.removeEventListener('mousemove', this.onMouseMove);
    this.renderer.domElement.removeEventListener('mouseleave', this.onMouseLeave);
    this.renderer.domElement.removeEventListener('touchstart', this.onTouchStart);
    this.renderer.domElement.removeEventListener('touchmove', this.onTouchMove);
    this.renderer.domElement.removeEventListener('touchend', this.onTouchEnd);
    this.renderer.domElement.removeEventListener('touchcancel', this.onTouchEnd);
    window.removeEventListener('wheel', this.onWheel);
    window.removeEventListener('contextmenu', this.onContextMenu);
    window.removeEventListener('blur', this.onBlur);
    document.removeEventListener('visibilitychange', this.onBlur);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
    this.unbindGyroListeners();
    this.exitPointerLock();
    this.textures.dispose();
    this.mats.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}

export { ISLAND_RADIUS };
