import { useRef } from 'react';
import type { HudSnapshot } from '../game/types';
import { WEAPON_CATALOG } from '../game/rules';
import { computeWaypointBearingDeg } from '../game/terrain';
import { VirtualJoystick } from './VirtualJoystick';
import { TacticalMapCanvas } from './TacticalMapCanvas';

interface BattleHudProps {
  hud: HudSnapshot;
  rotated?: boolean;
  compact?: boolean;
  onSwitchSlot: (idx: number) => void;
  onReload: () => void;
  onToggleAds: () => void;
  onToggleCamera: () => void;
  onUseMedkit: () => void;
  onUseBoost: () => void;
  onLoot: () => void;
  onToggleMute: () => void;
  onPause: () => void;
  onOpenFullMap: () => void;
  onCycleGyroMode: () => void;
  onFireStart: () => void;
  onFireStop: () => void;
  onVirtualMove: (mx: number, mz: number) => void;
  onJump: () => void;
  onToggleCrouch: () => void;
}

const COMPASS_MARKS: Array<{ deg: number; label: string; major?: boolean }> = [
  { deg: 0, label: 'N', major: true },
  { deg: 30, label: '30' },
  { deg: 45, label: 'NE' },
  { deg: 60, label: '60' },
  { deg: 90, label: 'E', major: true },
  { deg: 120, label: '120' },
  { deg: 135, label: 'SE' },
  { deg: 150, label: '150' },
  { deg: 180, label: 'S', major: true },
  { deg: 210, label: '210' },
  { deg: 225, label: 'SW' },
  { deg: 240, label: '240' },
  { deg: 270, label: 'W', major: true },
  { deg: 300, label: '300' },
  { deg: 315, label: 'NW' },
  { deg: 330, label: '330' },
];

function formatTimer(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r < 10 ? '0' : ''}${r}`;
}

export function BattleHud({
  hud,
  rotated = false,
  compact = false,
  onSwitchSlot,
  onReload,
  onToggleAds,
  onToggleCamera,
  onUseMedkit,
  onUseBoost,
  onLoot,
  onToggleMute,
  onPause,
  onOpenFullMap,
  onCycleGyroMode,
  onFireStart,
  onFireStop,
  onVirtualMove,
  onJump,
  onToggleCrouch,
}: BattleHudProps) {
  const trailingHpRef = useRef<number>(hud.hp);

  // Smooth trailing damage ghost bar value
  if (hud.hp > trailingHpRef.current) {
    trailingHpRef.current = hud.hp;
  } else {
    trailingHpRef.current = Math.max(hud.hp, trailingHpRef.current - (trailingHpRef.current - hud.hp) * 0.25);
  }

  // Compute compass waypoint bearing if a yellow tactical pin is active
  let waypointCompassPct: number | null = null;
  if (hud.waypoint) {
    const bearing = computeWaypointBearingDeg(hud.playerX, hud.playerZ, hud.waypoint.x, hud.waypoint.z);
    let delta = bearing - hud.headingDeg;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    waypointCompassPct = Math.max(4, Math.min(96, 50 + (delta / 75) * 50));
  }

  const activeSlot = hud.slots[hud.activeSlot] || hud.slots[0];
  const activeSpec = WEAPON_CATALOG[activeSlot.weaponId];
  const isSniperScoped = hud.isAds && (activeSlot.weaponId === 'kar98k' || activeSlot.weaponId === 'awm');
  const isHoloScoped = hud.isAds && !isSniperScoped;

  const hpPct = Math.max(0, Math.min(100, (hud.hp / hud.maxHp) * 100));
  const ghostPct = Math.max(hpPct, Math.min(100, (trailingHpRef.current / hud.maxHp) * 100));
  const lowHp = hpPct <= 30;

  return (
    <div className="absolute inset-0 z-10 pointer-events-none select-none overflow-hidden">
      {/* Low HP / Damage / Blue Zone peripheral screen vignettes */}
      {(hud.damageFlashTimer > 0 || lowHp) && (
        <div
          className="absolute inset-0 pointer-events-none transition-opacity duration-150"
          style={{
            background:
              'radial-gradient(circle at center, transparent 56%, rgba(196, 30, 26, 0.48) 100%)',
            opacity: hud.damageFlashTimer > 0 ? 0.95 : 0.45,
          }}
        />
      )}
      {hud.outsideZone && (
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at center, transparent 62%, rgba(30, 136, 255, 0.42) 100%)',
          }}
        />
      )}

      {/* 6x / 8x Sniper Scope Overlay when ADS with KAR98K or AWM */}
      {isSniperScoped && (
        <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
          <svg viewBox="0 0 1000 1000" className="w-full h-full" preserveAspectRatio="xMidYMid slice">
            <defs>
              <mask id="scope-aperture">
                <rect width="1000" height="1000" fill="white" />
                <circle cx="500" cy="500" r="310" fill="black" />
              </mask>
            </defs>
            <rect width="1000" height="1000" fill="#07090b" mask="url(#scope-aperture)" />
            <circle cx="500" cy="500" r="310" fill="none" stroke="#181c22" strokeWidth="14" />
            <circle cx="500" cy="500" r="303" fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="1.5" />
            {/* Fine Mil-Dot Crosshair */}
            <line x1="190" y1="500" x2="810" y2="500" stroke="#0d1014" strokeWidth="2.2" />
            <line x1="500" y1="190" x2="500" y2="810" stroke="#0d1014" strokeWidth="2.2" />
            {/* Heavy outer stadia bars */}
            <line x1="190" y1="500" x2="360" y2="500" stroke="#0b0d10" strokeWidth="7" />
            <line x1="640" y1="500" x2="810" y2="500" stroke="#0b0d10" strokeWidth="7" />
            <line x1="500" y1="640" x2="500" y2="810" stroke="#0b0d10" strokeWidth="7" />
            {/* Rangefinder mildots */}
            {[420, 460, 540, 580].map((v) => (
              <g key={v}>
                <circle cx={v} cy="500" r="3" fill="#0d1014" />
                <circle cx="500" cy={v} r="3" fill="#0d1014" />
              </g>
            ))}
            {/* Illuminated Center Dot */}
            <circle cx="500" cy="500" r="3.5" fill="#ff3b30" />
          </svg>
          <div className={`absolute ${compact ? 'top-14' : 'top-20'} left-1/2 -translate-x-1/2 font-mono-hud text-xs tracking-widest text-[#e89f1c] bg-[#0e1116]/82 border border-white/15 px-3 py-1 rounded-sm`}>
            {activeSpec.scopeLabel} · {activeSpec.name}
          </div>
        </div>
      )}

      {/* Center Reticle (Dynamic Hipfire or Red-Dot Holo) + Hitmarker + Damage Direction */}
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none">
        {!isSniperScoped && (
          <div className="relative w-16 h-16 flex items-center justify-center">
            {isHoloScoped ? (
              <svg viewBox="0 0 48 48" className="w-10 h-10">
                <circle cx="24" cy="24" r="14" fill="none" stroke="rgba(255,62,48,0.85)" strokeWidth="1.6" />
                <line x1="24" y1="6" x2="24" y2="11" stroke="rgba(255,62,48,0.9)" strokeWidth="1.8" />
                <line x1="24" y1="37" x2="24" y2="42" stroke="rgba(255,62,48,0.9)" strokeWidth="1.8" />
                <line x1="6" y1="24" x2="11" y2="24" stroke="rgba(255,62,48,0.9)" strokeWidth="1.8" />
                <line x1="37" y1="24" x2="42" y2="24" stroke="rgba(255,62,48,0.9)" strokeWidth="1.8" />
                <circle cx="24" cy="24" r="2.2" fill="#ff3b30" />
              </svg>
            ) : (
              <>
                <span className="w-1 h-1 rounded-full bg-white shadow-[0_0_2px_rgba(0,0,0,0.95)]" />
                <span
                  className="absolute w-2.5 h-[2px] bg-white shadow-[0_0_2px_#000]"
                  style={{ transform: `translateX(-${hud.crosshairSpread}px)` }}
                />
                <span
                  className="absolute w-2.5 h-[2px] bg-white shadow-[0_0_2px_#000]"
                  style={{ transform: `translateX(${hud.crosshairSpread}px)` }}
                />
                <span
                  className="absolute h-2.5 w-[2px] bg-white shadow-[0_0_2px_#000]"
                  style={{ transform: `translateY(-${hud.crosshairSpread}px)` }}
                />
                <span
                  className="absolute h-2.5 w-[2px] bg-white shadow-[0_0_2px_#000]"
                  style={{ transform: `translateY(${hud.crosshairSpread}px)` }}
                />
              </>
            )}
          </div>
        )}

        {/* Hitmarker X */}
        {hud.hitMarkerTimer > 0 && (
          <svg
            viewBox="0 0 36 36"
            className="w-9 h-9 absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
          >
            <g stroke={hud.hitMarkerHeadshot ? '#ff3b30' : '#ffffff'} strokeWidth="2.6" strokeLinecap="round">
              <line x1="6" y1="6" x2="13" y2="13" />
              <line x1="30" y1="6" x2="23" y2="13" />
              <line x1="6" y1="30" x2="13" y2="23" />
              <line x1="30" y1="30" x2="23" y2="23" />
            </g>
          </svg>
        )}

        {/* Directional Incoming Damage Arc */}
        {hud.damageFlashTimer > 0 && hud.damageFromAngleDeg !== null && (
          <div
            className="absolute left-1/2 top-1/2 w-36 h-36 -translate-x-1/2 -translate-y-1/2"
            style={{ transform: `translate(-50%, -50%) rotate(${hud.damageFromAngleDeg}deg)` }}
          >
            <svg viewBox="0 0 100 100" className="w-full h-full">
              <path
                d="M 32 10 Q 50 3 68 10"
                fill="none"
                stroke="#ff3b30"
                strokeWidth="5"
                strokeLinecap="round"
              />
            </svg>
          </div>
        )}

        {/* Reloading or Healing Progress Cue */}
        {(hud.isReloading || hud.isHealing) && (
          <div className="absolute left-1/2 top-12 -translate-x-1/2 w-36 bg-[#0d1014]/88 border border-white/15 px-2.5 py-1.5 rounded">
            <div className="flex justify-between text-[11px] font-semibold tracking-wider uppercase text-[#f2eee4] mb-1">
              <span>{hud.isHealing ? 'First Aid' : 'Reloading'}</span>
              <span className="font-mono-hud">
                {Math.round((hud.isHealing ? hud.healProgress : hud.reloadProgress) * 100)}%
              </span>
            </div>
            <div className="h-1.5 bg-white/15 rounded-sm overflow-hidden">
              <div
                className="h-full transition-all duration-75"
                style={{
                  width: `${Math.round((hud.isHealing ? hud.healProgress : hud.reloadProgress) * 100)}%`,
                  backgroundColor: hud.isHealing ? '#34d399' : '#e89f1c',
                }}
              />
            </div>
          </div>
        )}
      </div>

      {/* TOP-LEFT CLUSTER: ALIVE / KILLS + KILL FEED */}
      <div className={`absolute ${compact ? 'top-2.5 left-3 gap-1.5' : 'top-4 left-4 gap-2'} flex flex-col`}>
        <div className="flex items-stretch gap-1.5">
          <div
            className="flex items-center bg-[#0e1116]/85 border border-white/15 rounded-sm overflow-hidden"
            data-testid="hud-alive"
          >
            <span className={`bg-[#e89f1c] text-[#111317] font-display font-extrabold leading-none tabular-nums ${compact ? 'text-base px-2 py-0.5' : 'text-xl px-2.5 py-1'}`}>
              {hud.aliveCount}
            </span>
            <span className={`${compact ? 'px-2 text-[10px]' : 'px-2.5 text-[11px]'} font-semibold tracking-[0.14em] uppercase text-[#e6e1d5]`}>
              Alive
            </span>
          </div>

          <div
            className="flex items-center bg-[#0e1116]/85 border border-white/15 rounded-sm overflow-hidden"
            data-testid="hud-kills"
          >
            <span className={`bg-[#232932] text-[#f5f2e9] font-display font-extrabold leading-none tabular-nums ${compact ? 'text-base px-2 py-0.5' : 'text-xl px-2.5 py-1'}`}>
              {hud.kills}
            </span>
            <span className={`${compact ? 'px-2 text-[10px]' : 'px-2.5 text-[11px]'} font-semibold tracking-[0.14em] uppercase text-[#b9b4a8]`}>
              Kills
            </span>
          </div>
        </div>

        {/* Live Kill Feed */}
        {hud.killFeed.length > 0 && (
          <div className="flex flex-col gap-1 max-w-xs">
            {hud.killFeed.map((item) => (
              <div
                key={item.id}
                className="bg-[#0e1116]/78 border border-white/10 px-2 py-0.5 rounded-sm text-[11px] flex items-center gap-1.5 whitespace-nowrap"
              >
                <span className={item.isPlayerKiller ? 'text-[#e89f1c] font-bold' : 'text-[#d7d2c6]'}>
                  {item.killer}
                </span>
                <span className="text-[10px] font-mono-hud text-[#9ba1ab] uppercase">
                  [{item.weapon}{item.headshot ? ' HS' : ''}]
                </span>
                <span className={item.isPlayerVictim ? 'text-[#ff5c52] font-bold' : 'text-[#efece4]'}>
                  {item.victim}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* TOP-CENTER: BGMI BEARING COMPASS + AIR DROP BANNER */}
      <div className={`absolute ${compact ? 'top-2 gap-1' : 'top-3 gap-1.5'} left-1/2 -translate-x-1/2 flex flex-col items-center`}>
        <div className={`relative ${compact ? 'w-60 h-7' : 'w-72 sm:w-88 h-9'} overflow-hidden bg-[#0e1116]/72 border-b border-white/20 rounded-sm`}>
          {/* Center Pointer Triangle */}
          <div className="absolute left-1/2 top-0 -translate-x-1/2 w-0 h-0 border-l-[5px] border-r-[5px] border-t-[6px] border-l-transparent border-r-transparent border-t-[#e89f1c]" />
          <div className="relative w-full h-full">
            {COMPASS_MARKS.map((m) => {
              let delta = m.deg - hud.headingDeg;
              if (delta > 180) delta -= 360;
              if (delta < -180) delta += 360;
              if (Math.abs(delta) > 78) return null;
              const pct = 50 + (delta / 75) * 50;
              return (
                <div
                  key={m.deg}
                  className="absolute top-2 -translate-x-1/2 flex flex-col items-center"
                  style={{ left: `${pct}%` }}
                >
                  <span
                    className={`font-display leading-none hud-text-stroke ${
                      m.major
                        ? 'text-sm font-bold text-[#e89f1c]'
                        : 'text-[11px] font-semibold text-[#e6e2d6]/85'
                    }`}
                  >
                    {m.label}
                  </span>
                  <span className="w-[1px] h-1.5 bg-white/45 mt-0.5" />
                </div>
              );
            })}
            {/* Yellow Tactical Waypoint Diamond on Compass */}
            {waypointCompassPct !== null && (
              <div
                data-testid="compass-waypoint"
                className="absolute top-1.5 -translate-x-1/2 w-2.5 h-2.5 bg-[#facc15] border border-[#0e1116] rotate-45 shadow"
                style={{ left: `${waypointCompassPct}%` }}
              />
            )}
          </div>
        </div>
        <div
          className="font-mono-hud text-[11px] text-[#f2eee4] bg-[#0e1116]/82 px-2 py-0.5 rounded-sm border border-white/12"
          data-testid="hud-heading"
          data-pos={`${hud.playerX.toFixed(1)},${hud.playerZ.toFixed(1)}`}
        >
          {hud.headingDeg % 360}° · {hud.currentLocation}
        </div>
        {!compact && !isSniperScoped && !hud.pointerLocked && !hud.airdropAnnouncement && !hud.outsideZone && (
          <div className="text-[11px] text-[#e6e2d6]/85 hud-text-stroke">
            Move mouse to aim · Left-Click Fire · WASD or Joystick to move
          </div>
        )}

        {hud.airdropAnnouncement && (
          <div className="mt-1 bg-[#8a1e1a]/92 border border-[#f59e0b]/70 px-3.5 py-1 rounded-sm text-xs font-semibold tracking-wider text-[#fff7e6]">
            {hud.airdropAnnouncement}
          </div>
        )}
        {hud.outsideZone && (
          <div className="mt-0.5 bg-[#12467c]/92 border border-[#60b6ff] px-3 py-1 rounded-sm text-xs font-semibold tracking-wide text-white">
            Outside Blue Zone — Move to Safe Ring
          </div>
        )}
      </div>

      {/* TOP-RIGHT CLUSTER: MINIMAP + BLUE ZONE TIMER + UTILITY BUTTONS */}
      <div className={`absolute ${compact ? 'top-2.5 right-3' : 'top-4 right-4'} flex flex-col items-end gap-2`}>
        <div className="flex items-start gap-1.5">
          {/* Compact Utility Buttons */}
          <div className="flex flex-col gap-1.5 pointer-events-auto">
            <button
              type="button"
              tabIndex={-1}
              aria-label={hud.muted ? 'Unmute audio (M)' : 'Mute audio (M)'}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              className={`${compact ? 'w-7 h-7' : 'w-9 h-9'} flex items-center justify-center rounded-sm bg-[#0e1116]/86 border border-white/18 text-[#e6e2d6] hover:border-[#e89f1c] hover:text-[#e89f1c] transition-colors cursor-pointer`}
            >
              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2">
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                {hud.muted ? (
                  <>
                    <line x1="23" y1="9" x2="17" y2="15" />
                    <line x1="17" y1="9" x2="23" y2="15" />
                  </>
                ) : (
                  <path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14" />
                )}
              </svg>
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label="Pause and sensitivity settings (P)"
              onClick={(e) => {
                e.currentTarget.blur();
                onPause();
              }}
              className={`${compact ? 'w-7 h-7' : 'w-9 h-9'} flex items-center justify-center rounded-sm bg-[#0e1116]/86 border border-white/18 text-[#e6e2d6] hover:border-[#e89f1c] hover:text-[#e89f1c] transition-colors cursor-pointer`}
            >
              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="currentColor">
                <rect x="6" y="5" width="4" height="14" rx="1" />
                <rect x="14" y="5" width="4" height="14" rx="1" />
              </svg>
            </button>

            <button
              type="button"
              tabIndex={-1}
              data-testid="hud-gyro-toggle"
              aria-label={`Gyroscope: ${hud.controlSettings.gyroMode}. Click to cycle mode`}
              title={`Gyroscope: ${hud.controlSettings.gyroMode.toUpperCase()}`}
              onClick={(e) => {
                e.currentTarget.blur();
                onCycleGyroMode();
              }}
              className={`${compact ? 'w-7 h-7 text-[8px]' : 'w-9 h-9 text-[9px]'} flex flex-col items-center justify-center rounded-sm border font-mono-hud font-bold leading-none transition-colors cursor-pointer ${
                hud.controlSettings.gyroMode !== 'off'
                  ? 'bg-[#e89f1c]/22 border-[#e89f1c] text-[#ffd166]'
                  : 'bg-[#0e1116]/86 border-white/18 text-[#c9c5ba] hover:border-[#e89f1c] hover:text-[#e89f1c]'
              }`}
            >
              <span>GYRO</span>
              <span className="mt-0.5 text-[7px] uppercase">
                {hud.controlSettings.gyroMode === 'always'
                  ? 'ON'
                  : hud.controlSettings.gyroMode === 'scope'
                    ? 'ADS'
                    : 'OFF'}
              </span>
            </button>
          </div>

          {/* Clickable Tactical Minimap Frame (Tap/Click to open Full Map) */}
          <button
            type="button"
            tabIndex={-1}
            data-testid="minimap-button"
            aria-label="Open full tactical map"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenFullMap();
            }}
            className="pointer-events-auto text-left bg-[#0e1116]/90 border border-white/22 hover:border-[#e89f1c] p-1 rounded-sm shadow-lg transition-colors cursor-pointer"
          >
            <div className="relative">
              <TacticalMapCanvas
                hud={hud}
                size={156}
                cssClassName={`block rounded-[2px] ${compact ? 'w-[92px] h-[92px]' : 'w-[144px] h-[144px]'}`}
                ariaLabel="Tactical minimap showing terrain, roads, buildings, safe zone, and blue zone"
              />
              <span className="absolute top-1 left-1 bg-[#0e1116]/82 text-[8px] font-mono-hud font-bold tracking-wider uppercase text-[#e89f1c] px-1 py-0.5 rounded-[2px]">
                MAP
              </span>
            </div>
            <div className={`flex items-center justify-between px-0.5 pt-1 font-mono-hud ${compact ? 'text-[9px]' : 'text-[11px]'}`}>
              <span className={hud.zone.status === 'shrinking' ? 'text-[#5cb8ff] font-bold' : 'text-[#d9d4c7]'}>
                {hud.zone.status === 'shrinking'
                  ? 'SHRINKING'
                  : hud.zone.status === 'final'
                    ? 'FINAL'
                    : `P${hud.zone.phase}`}
              </span>
              <span className="text-[#f5f2e9]">{formatTimer(hud.zone.timeRemaining)}</span>
            </div>
          </button>
        </div>
      </div>

      {/* CONTEXTUAL LOOT INTERACTION PROMPT */}
      {hud.nearbyLoot && (
        <div className={`absolute left-1/2 ${compact ? 'bottom-24' : 'bottom-40'} -translate-x-1/2 pointer-events-auto`}>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onLoot();
            }}
            className="flex items-center gap-2.5 bg-[#10141a]/92 border border-[#e89f1c]/75 hover:bg-[#19202a] px-3.5 py-1.5 rounded-sm shadow-lg cursor-pointer transition-colors"
          >
            <span className="font-mono-hud text-xs font-bold bg-[#e89f1c] text-[#111317] px-1.5 py-0.5 rounded-[2px]">
              E
            </span>
            <div className="text-left">
              <div className="text-xs font-bold text-[#f5f2e9] leading-tight">{hud.nearbyLoot.label}</div>
              <div className="text-[11px] text-[#c3bfb2] leading-tight">{hud.nearbyLoot.sublabel}</div>
            </div>
          </button>
        </div>
      )}

      {/* BOTTOM-CENTER CLUSTER: HEALTH / BOOST / ARMOR + WEAPON SLOTS + TACTICAL ACTIONS */}
      <div className={`absolute ${compact ? 'bottom-2 gap-1' : 'bottom-4 gap-2'} left-1/2 -translate-x-1/2 flex flex-col items-center max-w-[96%]`}>
        {/* Health & Boost Bar + Armor Sockets */}
        <div
          className={`flex items-center bg-[#0e1116]/86 border border-white/15 rounded-sm ${
            compact ? 'gap-2 px-2.5 py-1 w-[310px]' : 'gap-3 px-3.5 py-2 w-[min(420px,90%)]'
          }`}
        >
          {/* Helmet & Vest Tier Readout */}
          <div className="flex items-center gap-2 shrink-0 pr-1 border-r border-white/12">
            <div className="flex items-center gap-1" title={`Helmet Level ${hud.helmetLevel}`}>
              <svg viewBox="0 0 24 24" className="w-4 h-4 text-[#e89f1c]" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M5 15 C5 8 8 5 12 5 C16 5 19 8 19 15 L20 18 L4 18 Z" />
              </svg>
              <span className="font-mono-hud text-[11px] font-bold text-[#f2eee4]">
                L{hud.helmetLevel}
              </span>
            </div>
            <div className="flex items-center gap-1" title={`Vest Level ${hud.vestLevel}`}>
              <svg viewBox="0 0 24 24" className="w-4 h-4 text-[#60a5fa]" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M7 4 L17 4 L19 10 L17 20 L7 20 L5 10 Z" />
              </svg>
              <span className="font-mono-hud text-[11px] font-bold text-[#f2eee4]">
                L{hud.vestLevel}
              </span>
            </div>
          </div>

          {/* Boost + HP Bars */}
          <div className="flex-1 min-w-0">
            {/* Orange Boost Bar */}
            <div className="h-1 bg-white/12 rounded-[1px] overflow-hidden mb-1.5">
              <div
                className="h-full bg-[#f59e0b] transition-all duration-150"
                style={{ width: `${Math.max(0, Math.min(100, hud.boost))}%` }}
              />
            </div>

            {/* HP Bar with delayed trailing ghost damage bar */}
            <div className="relative h-3.5 bg-[#1c2128] rounded-[2px] overflow-hidden border border-white/10">
              <div
                className="absolute inset-y-0 left-0 bg-[#f5f2e9]/55 transition-all duration-300"
                style={{ width: `${ghostPct}%` }}
              />
              <div
                className="absolute inset-y-0 left-0 transition-all duration-100"
                style={{
                  width: `${hpPct}%`,
                  backgroundColor: lowHp ? '#ef4444' : '#e8e4d8',
                }}
              />
            </div>
          </div>

          {/* Numeric HP */}
          <div
            className={`font-display text-2xl font-bold leading-none tabular-nums w-10 text-right ${
              lowHp ? 'text-[#ff5b52]' : 'text-[#f5f2e9]'
            }`}
            data-testid="hud-hp"
          >
            {hud.hp}
          </div>
        </div>

        {/* Weapon Slots & Quick Tactical Controls — Single Clean Horizontal Row */}
        <div className={`flex items-center justify-center ${compact ? 'gap-1' : 'gap-1.5'} pointer-events-auto flex-nowrap`}>
          {hud.slots.map((slot, idx) => {
            const spec = WEAPON_CATALOG[slot.weaponId];
            const active = idx === hud.activeSlot;
            return (
              <button
                key={`${slot.weaponId}_${idx}`}
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onSwitchSlot(idx);
                }}
                className={`${compact ? 'px-2 py-1' : 'px-2.5 py-1.5'} rounded-sm border text-left transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#1a2029]/95 border-[#e89f1c] text-[#f5f2e9]'
                    : 'bg-[#0e1116]/84 border-white/14 text-[#b5b0a4] hover:text-white hover:border-white/30'
                }`}
              >
                <div className={`flex items-center justify-between ${compact ? 'gap-1.5' : 'gap-2.5'}`}>
                  <span className={`font-display font-bold tracking-wide ${compact ? 'text-xs' : 'text-sm'}`}>
                    <span className="text-[#e89f1c] mr-1">{idx + 1}</span>
                    {spec.name}
                  </span>
                  <span className={`font-mono-hud font-bold text-[#f5f2e9] ${compact ? 'text-[10px]' : 'text-xs'}`}>
                    {slot.mag}
                    <span className="text-[#969ba6] font-normal">/{slot.reserve}</span>
                  </span>
                </div>
                {!compact && (
                  <div className="text-[10px] text-[#9b988e] leading-tight">
                    {spec.caliber} · {spec.scopeLabel}
                  </div>
                )}
              </button>
            );
          })}

          {/* Compact Tactical Action Buttons */}
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onUseMedkit();
            }}
            disabled={hud.medkits <= 0 || hud.hp >= hud.maxHp || hud.isHealing}
            className={`${compact ? 'px-1.5 py-1 text-[10px]' : 'px-2 py-2 text-xs'} rounded-sm bg-[#0e1116]/88 border border-white/16 hover:border-[#34d399] disabled:opacity-40 font-semibold text-[#e6e2d6] transition-colors whitespace-nowrap shrink-0 cursor-pointer`}
          >
            <span className="text-[#34d399] font-mono-hud mr-0.5">H</span>
            {compact ? `(${hud.medkits})` : `Heal (${hud.medkits})`}
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onUseBoost();
            }}
            disabled={hud.boostDrinks <= 0 || hud.boost >= 100}
            className={`${compact ? 'px-1.5 py-1 text-[10px]' : 'px-2 py-2 text-xs'} rounded-sm bg-[#0e1116]/88 border border-white/16 hover:border-[#f59e0b] disabled:opacity-40 font-semibold text-[#e6e2d6] transition-colors whitespace-nowrap shrink-0 cursor-pointer`}
          >
            <span className="text-[#f59e0b] font-mono-hud mr-0.5">B</span>
            {compact ? `(${hud.boostDrinks})` : `Boost (${hud.boostDrinks})`}
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleAds();
            }}
            className={`${compact ? 'px-1.5 py-1 text-[10px]' : 'px-2 py-2 text-xs'} rounded-sm border font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              hud.isAds
                ? 'bg-[#e89f1c] text-[#111317] border-[#e89f1c]'
                : 'bg-[#0e1116]/88 border-white/16 text-[#e6e2d6] hover:border-[#e89f1c]'
            }`}
          >
            <span className="font-mono-hud mr-0.5">Q</span>
            Scope
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleCamera();
            }}
            className={`${compact ? 'px-1.5 py-1 text-[10px]' : 'px-2 py-2 text-xs'} rounded-sm bg-[#0e1116]/88 border border-white/16 hover:border-[#e89f1c] font-semibold text-[#e6e2d6] transition-colors whitespace-nowrap shrink-0 cursor-pointer`}
          >
            <span className="text-[#e89f1c] font-mono-hud mr-0.5">V</span>
            {hud.cameraMode.toUpperCase()}
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onReload();
            }}
            className={`${compact ? 'px-1.5 py-1 text-[10px]' : 'px-2 py-2 text-xs'} rounded-sm bg-[#0e1116]/88 border border-white/16 hover:border-[#e89f1c] font-semibold text-[#e6e2d6] transition-colors whitespace-nowrap shrink-0 cursor-pointer`}
          >
            <span className="text-[#e89f1c] font-mono-hud mr-0.5">R</span>
            {compact ? 'Rel' : 'Reload'}
          </button>
        </div>
      </div>

      {/* Bottom-Left BGMI Virtual Joystick (works on Touch AND Mouse Drag alongside WASD!) */}
      <div className={`absolute ${compact ? 'left-3 bottom-3' : 'left-4 bottom-6 sm:left-6 sm:bottom-6'} pointer-events-auto`}>
        <VirtualJoystick onMove={onVirtualMove} rotated={rotated} compact={compact} />
      </div>

      {/* Bottom-Right BGMI Action Pad (Fire, Jump, Crouch) */}
      <div className={`absolute ${compact ? 'right-3 bottom-3 gap-1.5' : 'right-4 bottom-6 sm:right-6 sm:bottom-6 gap-2.5'} flex items-end pointer-events-auto`}>
        <div className="flex flex-col gap-1.5">
          <button
            type="button"
            tabIndex={-1}
            aria-label="Jump (Space)"
            onClick={(e) => {
              e.currentTarget.blur();
              onJump();
            }}
            className={`${compact ? 'w-10 h-8 text-[10px]' : 'w-11 h-10 text-[11px]'} rounded-sm bg-[#0e1116]/84 border border-white/18 hover:border-[#e89f1c] font-semibold text-[#e6e2d6] cursor-pointer`}
          >
            Jump
          </button>
          <button
            type="button"
            tabIndex={-1}
            aria-label="Crouch (C)"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleCrouch();
            }}
            className={`${compact ? 'w-10 h-8 text-[10px]' : 'w-11 h-10 text-[11px]'} rounded-sm border font-semibold cursor-pointer ${
              hud.isCrouching
                ? 'bg-[#e89f1c] text-[#111317] border-[#e89f1c]'
                : 'bg-[#0e1116]/84 border-white/18 text-[#e6e2d6] hover:border-[#e89f1c]'
            }`}
          >
            Crouch
          </button>
        </div>

        <button
          type="button"
          tabIndex={-1}
          aria-label="Fire weapon"
          onPointerDown={(e) => {
            e.stopPropagation();
            e.preventDefault();
            e.currentTarget.blur();
            onFireStart();
          }}
          onPointerUp={(e) => {
            e.stopPropagation();
            onFireStop();
          }}
          onPointerLeave={onFireStop}
          onPointerCancel={onFireStop}
          className={`${compact ? 'w-14 h-14 text-sm' : 'w-16 h-16 text-base'} rounded-full bg-[#e89f1c]/90 hover:bg-[#f5b335] border-2 border-[#fff4d4] text-[#111317] font-display font-extrabold tracking-wider shadow-lg active:scale-95 cursor-pointer touch-none`}
        >
          FIRE
        </button>
      </div>
    </div>
  );
}
