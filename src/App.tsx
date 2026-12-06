import { useEffect, useRef, useState } from 'react';
import { BattlegroundEngine } from './game/engine';
import { DEFAULT_CONTROL_SETTINGS } from './game/gyro';
import { computeLandscapeStage, type LandscapeStageMetrics } from './game/orientation';
import { createInitialZone, createStartingLoadout } from './game/rules';
import type {
  CameraMode,
  ControlSettings,
  DifficultyMode,
  GyroMode,
  HudSnapshot,
  MapId,
} from './game/types';
import { TitleScreen } from './components/TitleScreen';
import { BattleHud } from './components/BattleHud';
import { StatusModal } from './components/StatusModal';
import { FullMapModal } from './components/FullMapModal';
import { SensitivityPanel } from './components/SensitivityPanel';

const INITIAL_HUD: HudSnapshot = {
  phase: 'title',
  cameraMode: 'tpp',
  difficulty: 'classic',
  mapId: 'erangel',
  currentLocation: 'Novorepnoye',
  waypoint: null,
  mapFootprints: [],
  hp: 100,
  maxHp: 100,
  boost: 35,
  helmetLevel: 1,
  vestLevel: 1,
  aliveCount: 16,
  totalPlayers: 16,
  kills: 0,
  damageDealt: 0,
  headingDeg: 0,
  playerX: 0,
  playerZ: 50,
  isCrouching: false,
  isSprinting: false,
  isAds: false,
  isReloading: false,
  reloadProgress: 0,
  isHealing: false,
  healProgress: 0,
  medkits: 3,
  boostDrinks: 3,
  activeSlot: 0,
  slots: createStartingLoadout(),
  crosshairSpread: 10,
  hitMarkerTimer: 0,
  hitMarkerHeadshot: false,
  damageFlashTimer: 0,
  damageFromAngleDeg: null,
  outsideZone: false,
  zone: createInitialZone(),
  killFeed: [],
  nearbyLoot: null,
  airdropActive: false,
  airdropAnnouncement: null,
  minimapBlips: [],
  pointerLocked: false,
  muted: false,
  gyroStatus: 'idle',
  gyroTilt: { x: 0, y: 0 },
  controlSettings: DEFAULT_CONTROL_SETTINGS,
  matchStats: null,
  bestPlacement: 16,
  totalWins: 0,
};

function readStageMetrics(): LandscapeStageMetrics {
  if (typeof window === 'undefined') {
    return { isRotated: false, width: 1280, height: 720, isCompact: false };
  }
  return computeLandscapeStage(window.innerWidth, window.innerHeight);
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<BattlegroundEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [stage, setStage] = useState<LandscapeStageMetrics>(readStageMetrics);
  const [fullMapOpen, setFullMapOpen] = useState(false);
  const [lobbySettingsOpen, setLobbySettingsOpen] = useState(false);

  // Track viewport size & orientation to keep the game in true landscape at all times
  useEffect(() => {
    const syncStage = () => {
      setStage(readStageMetrics());
    };
    window.addEventListener('resize', syncStage);
    window.addEventListener('orientationchange', syncStage);
    return () => {
      window.removeEventListener('resize', syncStage);
      window.removeEventListener('orientationchange', syncStage);
    };
  }, []);

  // Keyboard toggle for Full Tactical Map (Tab or N during gameplay)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (hud.phase !== 'playing') return;
      if (e.code === 'Tab' || e.code === 'KeyN') {
        e.preventDefault();
        setFullMapOpen((prev) => !prev);
      } else if (e.code === 'Escape' && fullMapOpen) {
        e.preventDefault();
        e.stopImmediatePropagation();
        setFullMapOpen(false);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [hud.phase, fullMapOpen]);

  // Close full map automatically if phase leaves 'playing'
  useEffect(() => {
    if (hud.phase !== 'playing' && fullMapOpen) {
      setFullMapOpen(false);
    }
  }, [hud.phase, fullMapOpen]);

  // Mount Three.js engine once in isolated sibling container
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const engine = new BattlegroundEngine(container, (snapshot) => {
      setHud(snapshot);
    });
    engineRef.current = engine;
    engine.setRotatedLandscape(readStageMetrics().isRotated);

    const params = new URLSearchParams(window.location.search);
    const mapParam = params.get('map') as MapId | null;
    if (mapParam === 'erangel' || mapParam === 'miramar' || mapParam === 'sanhok') {
      engine.setMap(mapParam);
    }
    if (params.get('autostart') === '1') {
      engine.startMatch();
    }

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Propagate orientation changes to engine for pointer coordinate transforms & resize
  useEffect(() => {
    engineRef.current?.setRotatedLandscape(stage.isRotated);
  }, [stage.isRotated, stage.width, stage.height]);

  // Mirror state machine to document.body.dataset.state
  useEffect(() => {
    const bodyState =
      hud.phase === 'victory' || hud.phase === 'defeat' ? 'gameover' : hud.phase;
    document.body.dataset.state = bodyState;
  }, [hud.phase]);

  const handleStart = () => {
    (document.activeElement as HTMLElement | null)?.blur?.();
    setFullMapOpen(false);
    setLobbySettingsOpen(false);
    // Best-effort native landscape orientation lock on mobile browsers that support it
    try {
      const orientationApi = screen.orientation as ScreenOrientation & {
        lock?: (orientation: string) => Promise<void>;
      };
      orientationApi?.lock?.('landscape')?.catch(() => {});
    } catch {
      // Fallback CSS 90deg landscape stage handles portrait viewports automatically
    }
    engineRef.current?.startMatch();
  };

  const handleSelectDifficulty = (d: DifficultyMode) => {
    engineRef.current?.setDifficulty(d);
  };

  const handleSelectCamera = (c: CameraMode) => {
    engineRef.current?.setCameraMode(c);
  };

  const handleSelectMap = (m: MapId) => {
    engineRef.current?.setMap(m);
  };

  const handleSelectGyroMode = (mode: GyroMode) => {
    void engineRef.current?.setGyroMode(mode);
  };

  const handleCycleGyroMode = () => {
    const cur = hud.controlSettings.gyroMode;
    const next: GyroMode = cur === 'off' ? 'scope' : cur === 'scope' ? 'always' : 'off';
    void engineRef.current?.setGyroMode(next);
  };

  const handleUpdateControls = (partial: Partial<ControlSettings>) => {
    engineRef.current?.updateControlSettings(partial);
  };

  const handleResetControls = () => {
    engineRef.current?.resetControlSettings();
  };

  const stageStyle = stage.isRotated
    ? ({
        position: 'fixed',
        top: '50%',
        left: '50%',
        width: `${stage.width}px`,
        height: `${stage.height}px`,
        transform: 'translate(-50%, -50%) rotate(90deg)',
        transformOrigin: 'center center',
      } as const)
    : undefined;

  return (
    <main
      data-orientation={stage.isRotated ? 'rotated-landscape' : 'native-landscape'}
      data-map={hud.mapId}
      data-gyro={hud.controlSettings.gyroMode}
      style={stageStyle}
      className={
        stage.isRotated
          ? 'overflow-hidden bg-[#0c0e11]'
          : 'relative w-screen h-screen overflow-hidden bg-[#0c0e11]'
      }
    >
      {/* Isolated WebGL Canvas Mount */}
      <div
        ref={mountRef}
        data-testid="battleground-canvas-mount"
        className="absolute inset-0 w-full h-full"
      />

      {/* Title Screen Overlay */}
      {hud.phase === 'title' && (
        <TitleScreen
          difficulty={hud.difficulty}
          cameraMode={hud.cameraMode}
          mapId={hud.mapId}
          gyroMode={hud.controlSettings.gyroMode}
          bestPlacement={hud.bestPlacement}
          totalWins={hud.totalWins}
          compact={stage.isCompact}
          onSelectDifficulty={handleSelectDifficulty}
          onSelectCamera={handleSelectCamera}
          onSelectMap={handleSelectMap}
          onSelectGyroMode={handleSelectGyroMode}
          onOpenSettings={() => setLobbySettingsOpen(true)}
          onStart={handleStart}
        />
      )}

      {/* Lobby Gyroscope & Sensitivity Settings Dialog */}
      {hud.phase === 'title' && lobbySettingsOpen && (
        <div
          data-testid="lobby-settings-modal"
          className="absolute inset-0 z-30 flex items-center justify-center p-3"
          style={{ backgroundColor: 'rgba(8, 10, 14, 0.78)' }}
          role="dialog"
          aria-modal="true"
          aria-label="Gyroscope and Sensitivity Settings"
        >
          <div
            className={`w-full bg-[#13171d] border border-white/18 rounded-sm shadow-2xl ${
              stage.isCompact ? 'max-w-xl p-4' : 'max-w-md p-6'
            }`}
          >
            <div className="flex items-center justify-between mb-3">
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#e89f1c]">
                  BGMI Controls
                </div>
                <h2 className="font-display font-extrabold text-2xl sm:text-3xl tracking-tight text-[#f5f2e9] leading-none">
                  GYRO &amp; SENSITIVITY
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setLobbySettingsOpen(false)}
                className="px-3 py-1.5 text-xs font-semibold uppercase tracking-wider rounded-sm bg-[#1f2630] border border-white/18 text-[#f5f2e9] hover:border-[#e89f1c] cursor-pointer"
              >
                Done
              </button>
            </div>
            <SensitivityPanel
              settings={hud.controlSettings}
              gyroStatus={hud.gyroStatus}
              gyroTilt={hud.gyroTilt}
              compact={stage.isCompact}
              onSelectGyroMode={handleSelectGyroMode}
              onUpdateControls={handleUpdateControls}
              onResetControls={handleResetControls}
            />
          </div>
        </div>
      )}

      {/* Active Gameplay BGMI HUD */}
      {hud.phase === 'playing' && (
        <BattleHud
          hud={hud}
          rotated={stage.isRotated}
          compact={stage.isCompact}
          onSwitchSlot={(idx) => engineRef.current?.switchSlot(idx)}
          onReload={() => engineRef.current?.triggerReload()}
          onToggleAds={() => engineRef.current?.toggleAds()}
          onToggleCamera={() => engineRef.current?.toggleCameraMode()}
          onUseMedkit={() => engineRef.current?.useMedkit()}
          onUseBoost={() => engineRef.current?.useBoostDrink()}
          onLoot={() => engineRef.current?.lootNearby()}
          onToggleMute={() => engineRef.current?.toggleMute()}
          onPause={() => engineRef.current?.setPaused(true)}
          onOpenFullMap={() => setFullMapOpen(true)}
          onCycleGyroMode={handleCycleGyroMode}
          onFireStart={() => engineRef.current?.fireStart()}
          onFireStop={() => engineRef.current?.fireStop()}
          onVirtualMove={(mx, mz) => engineRef.current?.setVirtualMove(mx, mz)}
          onJump={() => engineRef.current?.jump()}
          onToggleCrouch={() => engineRef.current?.toggleCrouch()}
        />
      )}

      {/* Interactive Full Tactical Map Overlay */}
      <FullMapModal
        hud={hud}
        open={fullMapOpen}
        rotated={stage.isRotated}
        compact={stage.isCompact}
        onClose={() => setFullMapOpen(false)}
        onPlaceWaypoint={(x, z) => engineRef.current?.setWaypoint(x, z)}
        onClearWaypoint={() => engineRef.current?.clearWaypoint()}
      />

      {/* Pause / Victory / Defeat Status Modal */}
      <StatusModal
        phase={hud.phase}
        mapId={hud.mapId}
        stats={hud.matchStats}
        bestPlacement={hud.bestPlacement}
        cameraMode={hud.cameraMode}
        controlSettings={hud.controlSettings}
        gyroStatus={hud.gyroStatus}
        gyroTilt={hud.gyroTilt}
        compact={stage.isCompact}
        onResume={() => engineRef.current?.setPaused(false)}
        onRestart={handleStart}
        onReturnTitle={() => engineRef.current?.returnToTitle()}
        onToggleCamera={() => engineRef.current?.toggleCameraMode()}
        onSelectGyroMode={handleSelectGyroMode}
        onUpdateControls={handleUpdateControls}
        onResetControls={handleResetControls}
      />
    </main>
  );
}
