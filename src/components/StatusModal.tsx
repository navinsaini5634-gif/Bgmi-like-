import { getMapConfig } from '../game/terrain';
import type {
  CameraMode,
  ControlSettings,
  GamePhase,
  GyroMode,
  GyroStatus,
  MapId,
  MatchStats,
} from '../game/types';
import { SensitivityPanel } from './SensitivityPanel';

interface StatusModalProps {
  phase: GamePhase;
  mapId: MapId;
  stats: MatchStats | null;
  bestPlacement: number;
  cameraMode: CameraMode;
  controlSettings: ControlSettings;
  gyroStatus: GyroStatus;
  gyroTilt?: { x: number; y: number };
  compact?: boolean;
  onResume: () => void;
  onRestart: () => void;
  onReturnTitle: () => void;
  onToggleCamera: () => void;
  onSelectGyroMode: (mode: GyroMode) => void;
  onUpdateControls: (partial: Partial<ControlSettings>) => void;
  onResetControls: () => void;
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}m ${s < 10 ? '0' : ''}${s}s`;
}

export function StatusModal({
  phase,
  mapId,
  stats,
  bestPlacement,
  cameraMode,
  controlSettings,
  gyroStatus,
  gyroTilt,
  compact = false,
  onResume,
  onRestart,
  onReturnTitle,
  onToggleCamera,
  onSelectGyroMode,
  onUpdateControls,
  onResetControls,
}: StatusModalProps) {
  if (phase !== 'paused' && phase !== 'victory' && phase !== 'defeat') {
    return null;
  }

  const isVictory = phase === 'victory';
  const isPaused = phase === 'paused';
  const mapConfig = getMapConfig(mapId);
  const accuracy =
    stats && stats.shotsFired > 0 ? Math.round((stats.shotsHit / stats.shotsFired) * 100) : 0;

  return (
    <div
      className="absolute inset-0 z-30 flex items-center justify-center p-3"
      style={{ backgroundColor: 'rgba(8, 10, 14, 0.78)' }}
      role="dialog"
      aria-modal="true"
      aria-label={isPaused ? 'Match Paused' : isVictory ? 'Victory' : 'Match Eliminated'}
    >
      <div
        className={`w-full bg-[#13171d] border border-white/18 rounded-sm shadow-2xl ${
          compact ? 'max-w-xl p-3.5' : 'max-w-md p-6 sm:p-7'
        }`}
      >
        {isPaused ? (
          <>
            <div className="flex items-center justify-between mb-2">
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#e89f1c]">
                  Tactical Settings
                </div>
                <h2
                  className={`font-display font-extrabold tracking-tight text-[#f5f2e9] leading-none ${
                    compact ? 'text-2xl' : 'text-4xl'
                  }`}
                >
                  MATCH PAUSED
                </h2>
              </div>
              <button
                type="button"
                onClick={onToggleCamera}
                className="px-3 py-1.5 text-xs font-semibold rounded-sm bg-[#1f2630] border border-white/18 text-[#f5f2e9] hover:border-[#e89f1c] cursor-pointer"
              >
                {cameraMode.toUpperCase()} View
              </button>
            </div>

            <div className={`${compact ? 'mb-2.5 pb-2.5' : 'mb-5 pb-4'} border-b border-white/12`}>
              <SensitivityPanel
                settings={controlSettings}
                gyroStatus={gyroStatus}
                gyroTilt={gyroTilt}
                compact={compact}
                onSelectGyroMode={onSelectGyroMode}
                onUpdateControls={onUpdateControls}
                onResetControls={onResetControls}
              />
            </div>

            <div className={`flex flex-col ${compact ? 'gap-2' : 'gap-2.5'}`}>
              <button
                type="button"
                onClick={onResume}
                className={`w-full font-display font-bold tracking-wider rounded-sm bg-[#e89f1c] hover:bg-[#f5b335] text-[#111317] transition-colors cursor-pointer ${
                  compact ? 'text-lg py-2' : 'text-xl py-2.5'
                }`}
              >
                RESUME MATCH
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={onRestart}
                  className={`${compact ? 'py-2' : 'py-2.5'} rounded-sm bg-[#1e242e] hover:bg-[#272f3c] border border-white/15 text-xs font-semibold tracking-wider uppercase text-[#f5f2e9] transition-colors cursor-pointer`}
                >
                  Restart
                </button>
                <button
                  type="button"
                  onClick={onReturnTitle}
                  className={`${compact ? 'py-2' : 'py-2.5'} rounded-sm bg-[#1e242e] hover:bg-[#272f3c] border border-white/15 text-xs font-semibold tracking-wider uppercase text-[#d2cec3] transition-colors cursor-pointer`}
                >
                  Lobby
                </button>
              </div>
            </div>
          </>
        ) : (
          <>
            <div className="flex items-baseline justify-between mb-1">
              <span
                className={`text-xs font-semibold uppercase tracking-[0.16em] ${
                  isVictory ? 'text-[#e89f1c]' : 'text-[#ef5350]'
                }`}
              >
                {isVictory ? `${mapConfig.name} Champion` : 'Match Summary'}
              </span>
              <span className="font-mono-hud text-sm font-bold text-[#f5f2e9]">
                #{stats?.placement ?? 1} / {stats?.totalPlayers ?? 16}
              </span>
            </div>

            <h2
              className={`font-display font-extrabold leading-[0.98] tracking-tight ${
                compact ? 'text-3xl mb-3' : 'text-4xl sm:text-[42px] mb-5'
              } ${isVictory ? 'text-[#e89f1c]' : 'text-[#f5f2e9]'}`}
            >
              {isVictory ? 'WINNER WINNER CHICKEN DINNER!' : 'BETTER LUCK NEXT TIME'}
            </h2>

            {stats && (
              <div className={`grid ${compact ? 'grid-cols-4 gap-2 mb-3.5' : 'grid-cols-2 gap-3 mb-6'}`}>
                <div className={`bg-[#1b2028] border border-white/10 rounded-sm ${compact ? 'p-2' : 'p-3'}`}>
                  <div className="text-[10px] uppercase tracking-wider text-[#9c998f]">
                    Eliminations
                  </div>
                  <div className={`font-display font-bold text-[#f5f2e9] tabular-nums ${compact ? 'text-2xl' : 'text-3xl'}`}>
                    {stats.kills}
                  </div>
                </div>
                <div className={`bg-[#1b2028] border border-white/10 rounded-sm ${compact ? 'p-2' : 'p-3'}`}>
                  <div className="text-[10px] uppercase tracking-wider text-[#9c998f]">
                    Damage
                  </div>
                  <div className={`font-display font-bold text-[#f5f2e9] tabular-nums ${compact ? 'text-2xl' : 'text-3xl'}`}>
                    {stats.damageDealt}
                  </div>
                </div>
                <div className={`bg-[#1b2028] border border-white/10 rounded-sm ${compact ? 'p-2' : 'p-3'}`}>
                  <div className="text-[10px] uppercase tracking-wider text-[#9c998f]">
                    Survived
                  </div>
                  <div className={`font-display font-bold text-[#f5f2e9] tabular-nums ${compact ? 'text-xl' : 'text-2xl'}`}>
                    {formatDuration(stats.survivalTime)}
                  </div>
                </div>
                <div className={`bg-[#1b2028] border border-white/10 rounded-sm ${compact ? 'p-2' : 'p-3'}`}>
                  <div className="text-[10px] uppercase tracking-wider text-[#9c998f]">
                    {isVictory ? 'Headshots' : 'Acc · Best'}
                  </div>
                  <div className={`font-display font-bold text-[#f5f2e9] tabular-nums ${compact ? 'text-xl' : 'text-2xl'}`}>
                    {isVictory ? stats.headshots : `${accuracy}% · #${bestPlacement}`}
                  </div>
                </div>
              </div>
            )}

            <div className={`flex ${compact ? 'flex-row gap-2' : 'flex-col gap-2.5'}`}>
              <button
                type="button"
                data-start="true"
                onClick={onRestart}
                className={`flex-1 font-display font-bold tracking-wider rounded-sm bg-[#e89f1c] hover:bg-[#f5b335] text-[#111317] transition-colors cursor-pointer ${
                  compact ? 'text-lg py-2' : 'text-xl py-3'
                }`}
              >
                {isVictory ? 'PLAY AGAIN' : 'DROP AGAIN'}
              </button>
              <button
                type="button"
                onClick={onReturnTitle}
                className={`${compact ? 'px-5 py-2' : 'w-full py-2.5'} rounded-sm bg-[#1e242e] hover:bg-[#272f3c] border border-white/15 text-xs font-semibold tracking-wider uppercase text-[#d2cec3] transition-colors cursor-pointer`}
              >
                Return to Lobby
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
