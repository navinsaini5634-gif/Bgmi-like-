import type { HudSnapshot } from '../game/types';
import { getMapConfig } from '../game/terrain';
import { TacticalMapCanvas } from './TacticalMapCanvas';

interface FullMapModalProps {
  hud: HudSnapshot;
  open: boolean;
  rotated: boolean;
  compact: boolean;
  onClose: () => void;
  onPlaceWaypoint: (x: number, z: number) => void;
  onClearWaypoint: () => void;
}

export function FullMapModal({
  hud,
  open,
  rotated,
  compact,
  onClose,
  onPlaceWaypoint,
  onClearWaypoint,
}: FullMapModalProps) {
  if (!open || hud.phase !== 'playing') return null;

  const cfg = getMapConfig(hud.mapId);
  const waypointDist = hud.waypoint
    ? Math.round(Math.hypot(hud.waypoint.x - hud.playerX, hud.waypoint.z - hud.playerZ))
    : null;

  return (
    <div
      className="absolute inset-0 z-30 flex items-center justify-center p-3"
      style={{ backgroundColor: 'rgba(8, 11, 15, 0.84)' }}
      role="dialog"
      aria-modal="true"
      aria-label={`${cfg.name} Full Tactical Map`}
      data-testid="full-map-modal"
      onClick={onClose}
    >
      <div
        className={`bg-[#11151b] border border-white/20 rounded-sm shadow-2xl flex ${
          compact ? 'flex-row items-center gap-4 p-3' : 'flex-col gap-3 p-4'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative border border-white/20 rounded-[2px] overflow-hidden shrink-0">
          <TacticalMapCanvas
            hud={hud}
            size={420}
            cssClassName={`block cursor-crosshair ${
              compact ? 'w-[300px] h-[300px]' : 'w-[min(460px,74vh)] h-[min(460px,74vh)]'
            }`}
            showLabels
            showGridCoords
            interactive
            rotated={rotated}
            onPlaceWaypoint={onPlaceWaypoint}
            ariaLabel={`${cfg.name} interactive full tactical map — click to set waypoint`}
          />
        </div>

        <div className={`flex flex-col justify-between ${compact ? 'w-56 h-[300px]' : 'w-full'}`}>
          <div>
            <div className="flex items-center justify-between gap-3 mb-1">
              <div>
                <div className="text-[10px] font-mono-hud uppercase tracking-[0.16em] text-[#e89f1c]">
                  {cfg.sectorLabel}
                </div>
                <h2 className="font-display text-2xl font-extrabold text-[#f5f2e9] leading-none">
                  {cfg.name.toUpperCase()} MAP
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close tactical map"
                className="px-2.5 py-1 rounded-sm bg-[#1e242e] hover:bg-[#2a3342] border border-white/18 text-xs font-semibold text-[#f5f2e9] cursor-pointer"
              >
                Close
              </button>
            </div>

            <p className="text-[11px] text-[#c3bfb2] mb-2.5">
              Click or tap anywhere on the map to place a yellow tactical waypoint on your compass.
            </p>

            {/* Map Legend */}
            <div className={`grid ${compact ? 'grid-cols-1 gap-1.5' : 'grid-cols-4 gap-2'} text-[11px] text-[#dedad0] mb-2.5`}>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full border-2 border-white inline-block" />
                <span>Safe Zone</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full border-2 border-[#38a6ff] inline-block" />
                <span>Blue Zone</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 bg-[#facc15] rotate-45 inline-block" />
                <span>
                  {waypointDist !== null ? `Marker (${waypointDist}m)` : 'Waypoint Pin'}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 bg-[#ef4444] border border-white inline-block" />
                <span>Air Drop</span>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/12">
            <div className="text-[11px] text-[#a7a295]">
              Zone: <span className="text-[#f5f2e9] font-semibold">{hud.currentLocation}</span>
            </div>
            {hud.waypoint && (
              <button
                type="button"
                onClick={onClearWaypoint}
                className="px-2.5 py-1 rounded-sm bg-[#2a1f16] hover:bg-[#3a2a1c] border border-[#facc15]/50 text-[11px] font-semibold text-[#facc15] cursor-pointer"
              >
                Clear Pin
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
