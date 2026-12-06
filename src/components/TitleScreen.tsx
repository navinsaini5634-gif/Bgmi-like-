import type { CameraMode, DifficultyMode, GyroMode, MapId } from '../game/types';
import { MAP_CONFIGS } from '../game/terrain';

interface TitleScreenProps {
  difficulty: DifficultyMode;
  cameraMode: CameraMode;
  mapId: MapId;
  gyroMode: GyroMode;
  bestPlacement: number;
  totalWins: number;
  compact?: boolean;
  onSelectDifficulty: (d: DifficultyMode) => void;
  onSelectCamera: (c: CameraMode) => void;
  onSelectMap: (m: MapId) => void;
  onSelectGyroMode: (mode: GyroMode) => void;
  onOpenSettings: () => void;
  onStart: () => void;
}

const MAP_LIST: MapId[] = ['erangel', 'miramar', 'sanhok'];
const GYRO_LIST: Array<{ id: GyroMode; label: string }> = [
  { id: 'off', label: 'Off' },
  { id: 'scope', label: 'Scope' },
  { id: 'always', label: 'Always' },
];

export function TitleScreen({
  difficulty,
  cameraMode,
  mapId,
  gyroMode,
  bestPlacement,
  totalWins,
  compact = false,
  onSelectDifficulty,
  onSelectCamera,
  onSelectMap,
  onSelectGyroMode,
  onOpenSettings,
  onStart,
}: TitleScreenProps) {
  const activeMap = MAP_CONFIGS[mapId];

  return (
    <div
      className="absolute inset-0 z-20 flex flex-col justify-between pointer-events-none"
      style={{
        background:
          'linear-gradient(95deg, rgba(10,12,15,0.92) 0%, rgba(10,12,15,0.74) 36%, rgba(10,12,15,0.18) 64%, rgba(10,12,15,0.06) 100%)',
      }}
    >
      {/* Top quiet brand strip */}
      <div className={`${compact ? 'px-5 pt-2.5' : 'px-6 sm:px-10 pt-6'} flex items-center justify-between`}>
        <div
          className={`flex items-center gap-2.5 tracking-[0.18em] text-[#d7d2c4]/85 font-medium uppercase ${
            compact ? 'text-[10px]' : 'text-xs'
          }`}
        >
          <span>{activeMap.sectorLabel}</span>
          <span aria-hidden="true">·</span>
          <span>16 Combatants</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">
            {totalWins > 0 ? `${totalWins} Chicken Dinners` : `Best #${bestPlacement}`}
          </span>
        </div>

        <button
          type="button"
          data-testid="open-settings-lobby"
          onClick={onOpenSettings}
          className={`pointer-events-auto inline-flex items-center gap-1.5 rounded-sm bg-[#14181e]/92 border border-white/20 hover:border-[#e89f1c] text-[#f5f2e9] hover:text-[#e89f1c] font-semibold uppercase tracking-wider transition-colors cursor-pointer ${
            compact ? 'px-2.5 py-1 text-[10px]' : 'px-3.5 py-1.5 text-xs'
          }`}
        >
          <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 .99-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h.01a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51.99H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
          </svg>
          <span>Gyro &amp; Sens</span>
        </button>
      </div>

      {/* Left-third anchored Title Lockup + Primary Action */}
      <div className={`${compact ? 'px-5 max-w-lg' : 'px-6 sm:px-10 max-w-xl'} pointer-events-auto my-auto`}>
        {/* Bespoke inline SVG Tactical Helmet & Crosshair Crest */}
        <div className={`${compact ? 'mb-1.5 gap-3' : 'mb-4 gap-4'} flex items-center`}>
          <svg
            viewBox="0 0 64 64"
            className={`${compact ? 'w-10 h-10' : 'w-14 h-14'} shrink-0`}
            aria-hidden="true"
          >
            <polygon
              points="32,3 58,17 58,47 32,61 6,47 6,17"
              fill="#171b20"
              stroke="#e89f1c"
              strokeWidth="2.5"
            />
            <path
              d="M19 36 C19 23 24 17 32 17 C40 17 45 23 45 36 L47 41 L17 41 Z"
              fill="#2b3138"
              stroke="#f3f1ea"
              strokeWidth="1.6"
            />
            <rect x="22" y="29" width="20" height="7" rx="1.5" fill="#0d1014" stroke="#e89f1c" strokeWidth="1.4" />
            <line x1="25" y1="32.5" x2="39" y2="32.5" stroke="#e89f1c" strokeWidth="1.6" />
            <line x1="32" y1="7" x2="32" y2="13" stroke="#e89f1c" strokeWidth="2" />
            <line x1="32" y1="48" x2="32" y2="55" stroke="#e89f1c" strokeWidth="2" />
            <line x1="10" y1="32" x2="15" y2="32" stroke="#e89f1c" strokeWidth="2" />
            <line x1="49" y1="32" x2="54" y2="32" stroke="#e89f1c" strokeWidth="2" />
          </svg>
          <div>
            <h1
              className={`font-display font-extrabold tracking-tight leading-[0.94] text-[#f5f2e9] hud-text-stroke ${
                compact ? 'text-3xl' : 'text-5xl sm:text-6xl'
              }`}
            >
              BATTLEGROUND
              <span className="block text-[#e89f1c]">ZERO</span>
            </h1>
          </div>
        </div>

        <p
          className={`leading-relaxed text-[#d6d2c7] max-w-md ${
            compact ? 'text-[11px] mb-2.5' : 'text-sm sm:text-[15px] mb-6'
          }`}
        >
          {activeMap.subtitle}. Loot compounds and air drops, stay inside the shrinking Blue Zone, and outlast 15 rivals for Chicken Dinner.
        </p>

        {/* Battleground Map Selector (Erangel / Miramar / Sanhok) */}
        <div className={compact ? 'mb-2.5' : 'mb-5'}>
          <div className={`text-[10px] font-semibold uppercase tracking-[0.14em] text-[#a7a295] ${compact ? 'mb-1' : 'mb-1.5'}`}>
            Battleground Map
          </div>
          <div className="inline-flex rounded bg-[#14181e]/95 border border-white/15 p-1 gap-1" role="group" aria-label="Select battleground map">
            {MAP_LIST.map((id) => {
              const cfg = MAP_CONFIGS[id];
              const active = mapId === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectMap(id)}
                  className={`${compact ? 'px-2.5 py-1 text-[11px]' : 'px-3.5 py-1.5 text-xs'} font-semibold rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#e89f1c] text-[#111317]'
                      : 'text-[#c9c5ba] hover:text-white'
                  }`}
                >
                  {cfg.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* Tactical Mode & Camera View Selectors */}
        <div className={`flex flex-wrap items-center ${compact ? 'gap-3 mb-3' : 'gap-6 mb-7'}`}>
          <div>
            <div className={`text-[10px] font-semibold uppercase tracking-[0.14em] text-[#a7a295] ${compact ? 'mb-1' : 'mb-1.5'}`}>
              Match Pace
            </div>
            <div className="inline-flex rounded bg-[#14181e]/95 border border-white/15 p-1">
              <button
                type="button"
                onClick={() => onSelectDifficulty('classic')}
                className={`${compact ? 'px-2.5 py-1 text-[11px]' : 'px-3.5 py-1.5 text-xs'} font-semibold rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  difficulty === 'classic'
                    ? 'bg-[#e89f1c] text-[#111317]'
                    : 'text-[#c9c5ba] hover:text-white'
                }`}
              >
                Classic
              </button>
              <button
                type="button"
                onClick={() => onSelectDifficulty('intense')}
                className={`${compact ? 'px-2.5 py-1 text-[11px]' : 'px-3.5 py-1.5 text-xs'} font-semibold rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  difficulty === 'intense'
                    ? 'bg-[#e89f1c] text-[#111317]'
                    : 'text-[#c9c5ba] hover:text-white'
                }`}
              >
                Intense
              </button>
            </div>
          </div>

          <div>
            <div className={`text-[10px] font-semibold uppercase tracking-[0.14em] text-[#a7a295] ${compact ? 'mb-1' : 'mb-1.5'}`}>
              Perspective
            </div>
            <div className="inline-flex rounded bg-[#14181e]/95 border border-white/15 p-1">
              <button
                type="button"
                onClick={() => onSelectCamera('tpp')}
                className={`${compact ? 'px-2.5 py-1 text-[11px]' : 'px-3.5 py-1.5 text-xs'} font-semibold rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  cameraMode === 'tpp'
                    ? 'bg-[#e89f1c] text-[#111317]'
                    : 'text-[#c9c5ba] hover:text-white'
                }`}
              >
                TPP
              </button>
              <button
                type="button"
                onClick={() => onSelectCamera('fpp')}
                className={`${compact ? 'px-2.5 py-1 text-[11px]' : 'px-3.5 py-1.5 text-xs'} font-semibold rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  cameraMode === 'fpp'
                    ? 'bg-[#e89f1c] text-[#111317]'
                    : 'text-[#c9c5ba] hover:text-white'
                }`}
              >
                FPP
              </button>
            </div>
          </div>

          <div>
            <div className={`text-[10px] font-semibold uppercase tracking-[0.14em] text-[#a7a295] ${compact ? 'mb-1' : 'mb-1.5'}`}>
              Gyroscope
            </div>
            <div className="inline-flex rounded bg-[#14181e]/95 border border-white/15 p-1" role="group" aria-label="Select gyroscope mode">
              {GYRO_LIST.map((g) => {
                const active = gyroMode === g.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => onSelectGyroMode(g.id)}
                    className={`${compact ? 'px-2 py-1 text-[11px]' : 'px-3 py-1.5 text-xs'} font-semibold rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[#e89f1c] text-[#111317]'
                        : 'text-[#c9c5ba] hover:text-white'
                    }`}
                  >
                    {g.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Single Dominant Primary CTA */}
        <div className="flex items-center gap-4">
          <button
            type="button"
            data-start="true"
            onClick={onStart}
            className={`font-display font-bold tracking-[0.08em] rounded bg-[#e89f1c] hover:bg-[#f5b335] active:bg-[#cf8a12] text-[#111317] shadow-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
              compact ? 'text-xl px-7 py-2' : 'text-2xl px-10 py-3.5'
            }`}
          >
            DROP IN
          </button>
          <span className="text-xs text-[#c7c2b6]">
            {compact ? 'Landscape Battle Mode' : 'Press Enter or Space'}
          </span>
        </div>
      </div>

      {/* Bottom flat borderless control hint */}
      <div
        className={`${
          compact ? 'px-5 pb-2 text-[10px]' : 'px-6 sm:px-10 pb-5 text-xs'
        } text-[#e0dcd0]/85 hud-text-stroke flex flex-wrap items-center gap-x-2 gap-y-0.5`}
      >
        <span>WASD / Joystick Move</span>
        <span aria-hidden="true">·</span>
        <span>Touch / Mouse Aim &amp; Fire</span>
        <span aria-hidden="true">·</span>
        <span>Tap Minimap for Full Map</span>
        <span aria-hidden="true">·</span>
        <span>Q Scope</span>
        <span aria-hidden="true">·</span>
        <span>V TPP/FPP</span>
        <span aria-hidden="true">·</span>
        <span>R Reload</span>
        <span aria-hidden="true">·</span>
        <span>P Pause</span>
      </div>
    </div>
  );
}
