import { useRef, useState } from 'react';
import { transformPointerDelta } from '../game/orientation';

interface VirtualJoystickProps {
  onMove: (mx: number, mz: number) => void;
  rotated?: boolean;
  compact?: boolean;
}

/**
 * BGMI-style virtual movement thumbstick supporting both touch and mouse drag.
 * Pushing up sends mz = -1 (walk/sprint forward); right sends mx = +1.
 */
export function VirtualJoystick({
  onMove,
  rotated = false,
  compact = false,
}: VirtualJoystickProps) {
  const padRef = useRef<HTMLDivElement | null>(null);
  const activePointerId = useRef<number | null>(null);
  const [knob, setKnob] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [active, setActive] = useState(false);

  const maxRadius = compact ? 30 : 36;

  const updateFromClient = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const local = transformPointerDelta(clientX - cx, clientY - cy, rotated);
    let dx = local.dx;
    let dy = local.dy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }
    setKnob({ x: dx, y: dy });
    onMove(dx / maxRadius, dy / maxRadius);
  };

  const reset = () => {
    activePointerId.current = null;
    setActive(false);
    setKnob({ x: 0, y: 0 });
    onMove(0, 0);
  };

  return (
    <div
      ref={padRef}
      role="group"
      aria-label="Movement joystick"
      data-testid="virtual-joystick"
      onPointerDown={(e) => {
        e.stopPropagation();
        e.preventDefault();
        activePointerId.current = e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
        setActive(true);
        updateFromClient(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (activePointerId.current !== e.pointerId) return;
        e.stopPropagation();
        updateFromClient(e.clientX, e.clientY);
      }}
      onPointerUp={(e) => {
        if (activePointerId.current !== e.pointerId) return;
        e.stopPropagation();
        reset();
      }}
      onPointerCancel={(e) => {
        if (activePointerId.current !== e.pointerId) return;
        reset();
      }}
      className={`relative rounded-full bg-[#0e1116]/62 border border-white/22 flex items-center justify-center touch-none cursor-grab active:cursor-grabbing select-none ${
        compact ? 'w-20 h-20' : 'w-24 h-24 sm:w-26 sm:h-26'
      }`}
    >
      {/* Directional N/S/E/W ticks */}
      <span className="absolute top-1 text-[9px] font-mono-hud font-bold text-[#e89f1c]/80">W</span>
      <span className="absolute bottom-1 text-[9px] font-mono-hud text-white/45">S</span>
      <span className="absolute left-1.5 text-[9px] font-mono-hud text-white/45">A</span>
      <span className="absolute right-1.5 text-[9px] font-mono-hud text-white/45">D</span>

      {/* Inner sprint guide ring */}
      <div
        className={`rounded-full border border-white/12 pointer-events-none ${
          compact ? 'w-10 h-10' : 'w-12 h-12'
        }`}
      />

      {/* Movable thumbstick knob */}
      <div
        className={`absolute rounded-full border-2 pointer-events-none transition-colors ${
          compact ? 'w-8 h-8' : 'w-10 h-10'
        } ${
          active
            ? 'bg-[#e89f1c]/90 border-[#fff4d4]'
            : 'bg-[#f3f1ea]/35 border-white/55'
        }`}
        style={{
          transform: `translate(${knob.x}px, ${knob.y}px)`,
        }}
      />
    </div>
  );
}
