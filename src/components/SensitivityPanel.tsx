import type { ControlSettings, GyroMode, GyroStatus } from '../game/types';

interface SensitivityPanelProps {
  settings: ControlSettings;
  gyroStatus: GyroStatus;
  gyroTilt?: { x: number; y: number };
  compact?: boolean;
  onSelectGyroMode: (mode: GyroMode) => void;
  onUpdateControls: (partial: Partial<ControlSettings>) => void;
  onResetControls: () => void;
}

const GYRO_OPTIONS: Array<{ id: GyroMode; label: string }> = [
  { id: 'off', label: 'Off' },
  { id: 'scope', label: 'Scope On' },
  { id: 'always', label: 'Always On' },
];

export function SensitivityPanel({
  settings,
  gyroStatus,
  gyroTilt = { x: 0, y: 0 },
  compact = false,
  onSelectGyroMode,
  onUpdateControls,
  onResetControls,
}: SensitivityPanelProps) {
  const gyroHint =
    settings.gyroMode === 'off'
      ? 'Disabled'
      : gyroStatus === 'active'
        ? 'Live sensor active'
        : gyroStatus === 'denied'
          ? 'Allow motion sensor in browser'
          : gyroStatus === 'unsupported'
            ? 'Requires phone gyroscope'
            : settings.gyroMode === 'scope'
              ? 'Active on Scope · Tilt phone'
              : 'Always active · Tilt phone';

  const dotOffsetX = Math.max(-12, Math.min(12, Math.round(gyroTilt.x * 12)));
  const dotOffsetY = Math.max(-12, Math.min(12, Math.round(gyroTilt.y * 12)));

  return (
    <div className={compact ? 'space-y-2' : 'space-y-3.5'}>
      {/* Gyroscope Mode Selector + Live Tilt Indicator */}
      <div>
        <div className="flex items-center justify-between gap-2 mb-1">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#d6d2c7]">
              Gyroscope
            </span>
            {settings.gyroMode !== 'off' && (
              <div
                data-testid="gyro-live-indicator"
                title="Live gyroscope tilt tester"
                className="relative w-7 h-7 rounded-sm bg-[#0d1014] border border-white/20 flex items-center justify-center shrink-0 overflow-hidden"
              >
                <span className="absolute inset-x-1 h-[1px] bg-white/15" />
                <span className="absolute inset-y-1 w-[1px] bg-white/15" />
                <span
                  className={`w-2 h-2 rounded-full transition-transform duration-75 ${
                    gyroStatus === 'active' ? 'bg-[#34d399]' : 'bg-[#e89f1c]'
                  }`}
                  style={{ transform: `translate(${dotOffsetX}px, ${dotOffsetY}px)` }}
                />
              </div>
            )}
          </div>
          <span
            className={`text-[10px] font-mono-hud ${
              gyroStatus === 'active'
                ? 'text-[#34d399]'
                : gyroStatus === 'denied'
                  ? 'text-[#f87171]'
                  : 'text-[#a7a295]'
            }`}
          >
            {gyroHint}
          </span>
        </div>
        <div
          className="grid grid-cols-3 gap-1 rounded-sm bg-[#0d1014] border border-white/15 p-1"
          role="group"
          aria-label="Gyroscope mode"
        >
          {GYRO_OPTIONS.map((opt) => {
            const active = settings.gyroMode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                data-testid={`gyro-mode-${opt.id}`}
                onClick={() => onSelectGyroMode(opt.id)}
                className={`${
                  compact ? 'py-1 text-[11px]' : 'py-1.5 text-xs'
                } font-semibold rounded-[2px] transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#e89f1c] text-[#111317]'
                    : 'text-[#c9c5ba] hover:text-white hover:bg-white/5'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Sliders Grid: 2 columns in compact mobile landscape so modal never clips */}
      <div className={compact ? 'grid grid-cols-2 gap-x-4 gap-y-2' : 'space-y-3'}>
        <div>
          <div className="flex items-center justify-between text-xs text-[#d6d2c7] mb-0.5">
            <label htmlFor="camera-sens-slider">Camera Sensitivity</label>
            <span className="font-mono-hud text-[11px] font-bold text-[#e89f1c]">
              {Math.round(settings.cameraSensitivity * 100)}%
            </span>
          </div>
          <input
            id="camera-sens-slider"
            data-testid="slider-camera-sens"
            type="range"
            min={0.3}
            max={2.0}
            step={0.05}
            value={settings.cameraSensitivity}
            onChange={(e) => onUpdateControls({ cameraSensitivity: Number(e.target.value) })}
            className="w-full accent-[#e89f1c] cursor-pointer"
          />
        </div>

        <div>
          <div className="flex items-center justify-between text-xs text-[#d6d2c7] mb-0.5">
            <label htmlFor="ads-sens-slider">ADS / Scope Sens</label>
            <span className="font-mono-hud text-[11px] font-bold text-[#e89f1c]">
              {Math.round(settings.adsSensitivity * 100)}%
            </span>
          </div>
          <input
            id="ads-sens-slider"
            data-testid="slider-ads-sens"
            type="range"
            min={0.2}
            max={2.0}
            step={0.05}
            value={settings.adsSensitivity}
            onChange={(e) => onUpdateControls({ adsSensitivity: Number(e.target.value) })}
            className="w-full accent-[#e89f1c] cursor-pointer"
          />
        </div>

        <div className={compact ? 'col-span-2' : ''}>
          <div className="flex items-center justify-between text-xs text-[#d6d2c7] mb-0.5">
            <label htmlFor="gyro-sens-slider">Gyroscope Sensitivity (BGMI 50–400%)</label>
            <span className="font-mono-hud text-[11px] font-bold text-[#e89f1c]">
              {Math.round(settings.gyroSensitivity * 100)}%
            </span>
          </div>
          <input
            id="gyro-sens-slider"
            data-testid="slider-gyro-sens"
            type="range"
            min={0.5}
            max={4.0}
            step={0.05}
            value={settings.gyroSensitivity}
            onChange={(e) => onUpdateControls({ gyroSensitivity: Number(e.target.value) })}
            className="w-full accent-[#e89f1c] cursor-pointer"
          />
        </div>
      </div>

      {/* Flip Horizontal + Invert Vertical + Reset Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            data-testid="toggle-invert-gyro-x"
            onClick={() => onUpdateControls({ invertGyroX: !settings.invertGyroX })}
            className="inline-flex items-center gap-1.5 text-[11px] text-[#c9c5ba] hover:text-white cursor-pointer"
          >
            <span
              className={`w-3.5 h-3.5 rounded-[2px] border flex items-center justify-center text-[10px] font-bold ${
                settings.invertGyroX
                  ? 'bg-[#e89f1c] border-[#e89f1c] text-[#111317]'
                  : 'border-white/30 bg-[#0d1014]'
              }`}
            >
              {settings.invertGyroX ? '✓' : ''}
            </span>
            <span>Flip Gyro X</span>
          </button>

          <button
            type="button"
            data-testid="toggle-invert-gyro-y"
            onClick={() => onUpdateControls({ invertGyroY: !settings.invertGyroY })}
            className="inline-flex items-center gap-1.5 text-[11px] text-[#c9c5ba] hover:text-white cursor-pointer"
          >
            <span
              className={`w-3.5 h-3.5 rounded-[2px] border flex items-center justify-center text-[10px] font-bold ${
                settings.invertGyroY
                  ? 'bg-[#e89f1c] border-[#e89f1c] text-[#111317]'
                  : 'border-white/30 bg-[#0d1014]'
              }`}
            >
              {settings.invertGyroY ? '✓' : ''}
            </span>
            <span>Invert Gyro Y</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onResetControls}
          className="text-[11px] font-semibold uppercase tracking-wider text-[#a7a295] hover:text-[#e89f1c] transition-colors cursor-pointer"
        >
          Reset Default
        </button>
      </div>
    </div>
  );
}
