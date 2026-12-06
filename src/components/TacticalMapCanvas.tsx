import { useEffect, useRef } from 'react';
import type { HudSnapshot } from '../game/types';
import { getMapConfig, PLAYABLE_RADIUS } from '../game/terrain';
import { transformPointerDelta } from '../game/orientation';

interface TacticalMapCanvasProps {
  hud: HudSnapshot;
  size: number;
  cssClassName?: string;
  showLabels?: boolean;
  showGridCoords?: boolean;
  interactive?: boolean;
  rotated?: boolean;
  onPlaceWaypoint?: (x: number, z: number) => void;
  ariaLabel?: string;
}

/**
 * High-detail BGMI tactical map canvas shared by both the live corner minimap
 * and the interactive Full Tactical Map modal.
 */
export function TacticalMapCanvas({
  hud,
  size,
  cssClassName,
  showLabels = false,
  showGridCoords = false,
  interactive = false,
  rotated = false,
  onPlaceWaypoint,
  ariaLabel = 'Tactical map showing terrain, compounds, roads, safe zone, and blue zone',
}: TacticalMapCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const cfg = getMapConfig(hud.mapId);
    const pal = cfg.palette;
    const w = canvas.width;
    const h = canvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const scale = (w * 0.44) / PLAYABLE_RADIUS;

    const toX = (wx: number) => cx + wx * scale;
    const toY = (wz: number) => cy + wz * scale;

    // 1. Ocean background + subtle coastal depth ring
    ctx.fillStyle = pal.minimapWater;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.beginPath();
    ctx.arc(cx, cy, PLAYABLE_RADIUS * scale * 1.11, 0, Math.PI * 2);
    ctx.fill();

    // 2. Beach rim + Island landmass + elevated ridge contours
    ctx.fillStyle = pal.minimapBeach;
    ctx.beginPath();
    ctx.arc(cx, cy, PLAYABLE_RADIUS * scale * 1.05, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = pal.minimapLand;
    ctx.beginPath();
    ctx.arc(cx, cy, PLAYABLE_RADIUS * scale * 0.96, 0, Math.PI * 2);
    ctx.fill();

    // Subtle elevation plateaus around major compounds
    ctx.fillStyle = pal.minimapLandHigh;
    for (const pad of cfg.compounds) {
      ctx.beginPath();
      ctx.arc(toX(pad.x), toY(pad.z), pad.radius * scale * 1.05, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Tactical coordinate grid (A-D / 1-4)
    const cells = 4;
    const step = w / cells;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.lineWidth = 1;
    for (let i = 1; i < cells; i++) {
      const p = Math.round(i * step) + 0.5;
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, h);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(w, p);
      ctx.stroke();
    }

    if (showGridCoords) {
      ctx.fillStyle = 'rgba(245, 242, 233, 0.55)';
      ctx.font = 'bold 10px "JetBrains Mono", monospace';
      const cols = ['A', 'B', 'C', 'D'];
      for (let i = 0; i < cells; i++) {
        ctx.fillText(cols[i], i * step + 6, 13);
        ctx.fillText(String(i + 1), 6, i * step + 26);
      }
    }

    // 4. Curved Crossroads + Perimeter Ring Highway (matching roadWeightAt)
    ctx.strokeStyle = pal.minimapRoad;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Perimeter ring highway
    ctx.lineWidth = showLabels ? 3.5 : 2;
    ctx.beginPath();
    for (let i = 0; i <= 64; i++) {
      const a = (i / 64) * Math.PI * 2;
      const r = 52 + Math.sin(a * 3) * 3.2;
      const rx = Math.cos(a) * r;
      const rz = 2 + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(toX(rx), toY(rz));
      else ctx.lineTo(toX(rx), toY(rz));
    }
    ctx.closePath();
    ctx.stroke();

    // North-South curved main axis road
    ctx.lineWidth = showLabels ? 4 : 2.4;
    ctx.beginPath();
    for (let z = -58; z <= 58; z += 4) {
      const rx = Math.sin(z * 0.032) * 5.5;
      if (z === -58) ctx.moveTo(toX(rx), toY(z));
      else ctx.lineTo(toX(rx), toY(z));
    }
    ctx.stroke();

    // East-West curved crossroad
    ctx.beginPath();
    for (let x = -56; x <= 56; x += 4) {
      const rz = 4 + Math.sin(x * 0.036) * 4.5;
      if (x === -56) ctx.moveTo(toX(x), toY(rz));
      else ctx.lineTo(toX(x), toY(rz));
    }
    ctx.stroke();

    // 5. Actual Scaled Building & Container Footprints
    for (const fp of hud.mapFootprints) {
      ctx.save();
      ctx.translate(toX(fp.x), toY(fp.z));
      ctx.rotate(-fp.rot);
      const fw = Math.max(2.5, fp.w * scale);
      const fd = Math.max(2.5, fp.d * scale);
      if (fp.kind === 'building') {
        ctx.fillStyle = '#e7dfd0';
        ctx.strokeStyle = 'rgba(18, 22, 28, 0.75)';
        ctx.lineWidth = 0.8;
      } else if (fp.kind === 'container') {
        ctx.fillStyle = '#c58f55';
        ctx.strokeStyle = 'rgba(18, 22, 28, 0.65)';
        ctx.lineWidth = 0.7;
      } else if (fp.kind === 'tower') {
        ctx.fillStyle = '#f59e0b';
        ctx.strokeStyle = '#111317';
        ctx.lineWidth = 0.8;
      } else {
        ctx.fillStyle = '#9aa88c';
        ctx.strokeStyle = '#111317';
        ctx.lineWidth = 0.6;
      }
      ctx.fillRect(-fw / 2, -fd / 2, fw, fd);
      ctx.strokeRect(-fw / 2, -fd / 2, fw, fd);
      ctx.restore();
    }

    // 6. Named BGMI Compound POI Labels (Full Map or clean mini labels)
    if (showLabels) {
      ctx.font = '700 11px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      for (const pad of cfg.compounds) {
        const lx = toX(pad.x);
        const ly = toY(pad.z) - pad.radius * scale * 0.52;
        const label = pad.name.toUpperCase();
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(10, 13, 18, 0.92)';
        ctx.strokeText(label, lx, ly);
        ctx.fillStyle = '#f5f2e9';
        ctx.fillText(label, lx, ly);
      }
      ctx.textAlign = 'start';
    }

    // 7. Dashed white Safe-Zone Guidance Line from Player -> Safe Ring Center (BGMI signature!)
    const distToSafe = Math.hypot(
      hud.playerX - hud.zone.safeCenterX,
      hud.playerZ - hud.zone.safeCenterZ,
    );
    if (distToSafe > hud.zone.safeRadius * 0.88) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.lineWidth = showLabels ? 1.8 : 1.2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(toX(hud.playerX), toY(hud.playerZ));
      ctx.lineTo(toX(hud.zone.safeCenterX), toY(hud.zone.safeCenterZ));
      ctx.stroke();
      ctx.restore();
    }

    // 8. White Safe Zone Circle
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
    ctx.lineWidth = showLabels ? 2 : 1.5;
    ctx.beginPath();
    ctx.arc(
      toX(hud.zone.safeCenterX),
      toY(hud.zone.safeCenterZ),
      Math.max(2, hud.zone.safeRadius * scale),
      0,
      Math.PI * 2,
    );
    ctx.stroke();

    // 9. Shrinking Electric Blue Zone Circle + Outside Tint
    ctx.strokeStyle = '#38a6ff';
    ctx.lineWidth = showLabels ? 2.6 : 2;
    ctx.beginPath();
    ctx.arc(
      toX(hud.zone.blueCenterX),
      toY(hud.zone.blueCenterZ),
      Math.max(2, hud.zone.blueRadius * scale),
      0,
      Math.PI * 2,
    );
    ctx.stroke();

    // 10. Custom Tactical Yellow Waypoint Pin + Route Line
    if (hud.waypoint) {
      const wx = toX(hud.waypoint.x);
      const wy = toY(hud.waypoint.z);
      ctx.save();
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.65)';
      ctx.lineWidth = showLabels ? 1.5 : 1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(toX(hud.playerX), toY(hud.playerZ));
      ctx.lineTo(wx, wy);
      ctx.stroke();
      ctx.restore();

      const r = showLabels ? 6 : 4;
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#0e1116';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(wx, wy - r);
      ctx.lineTo(wx + r, wy);
      ctx.lineTo(wx, wy + r);
      ctx.lineTo(wx - r, wy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // 11. Enemy Gunfire & Airdrop Blips
    for (const blip of hud.minimapBlips) {
      const bx = toX(blip.x);
      const by = toY(blip.z);
      if (blip.kind === 'airdrop') {
        const s = showLabels ? 5 : 3.5;
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(bx - s, by - s, s * 2, s * 2);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(bx - s, by - s, s * 2, s * 2);
      } else {
        ctx.fillStyle = blip.alert ? '#ff4438' : '#f59e0b';
        ctx.beginPath();
        ctx.arc(bx, by, blip.alert ? (showLabels ? 4.5 : 3.2) : (showLabels ? 3.2 : 2.2), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 12. Player Chevron + Facing FOV Cone
    const px = toX(hud.playerX);
    const py = toY(hud.playerZ);
    const rad = ((hud.headingDeg - 90) * Math.PI) / 180;

    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(rad);

    ctx.fillStyle = 'rgba(245, 198, 72, 0.28)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, showLabels ? 24 : 15, -0.45, 0.45);
    ctx.closePath();
    ctx.fill();

    const arrowScale = showLabels ? 1.35 : 1;
    ctx.fillStyle = '#f5c648';
    ctx.strokeStyle = '#0e1116';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(6 * arrowScale, 0);
    ctx.lineTo(-4 * arrowScale, -4 * arrowScale);
    ctx.lineTo(-2 * arrowScale, 0);
    ctx.lineTo(-4 * arrowScale, 4 * arrowScale);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }, [hud, size, showLabels, showGridCoords]);

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!interactive || !onPlaceWaypoint) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const local = transformPointerDelta(e.clientX - cx, e.clientY - cy, rotated);
    // In rotated mode rect.height is logical canvas display width; in native mode rect.width is display width
    const displaySize = rotated ? rect.height : rect.width;
    if (displaySize <= 0) return;
    const worldScale = (displaySize * 0.44) / PLAYABLE_RADIUS;
    const wx = Math.max(-PLAYABLE_RADIUS, Math.min(PLAYABLE_RADIUS, local.dx / worldScale));
    const wz = Math.max(-PLAYABLE_RADIUS, Math.min(PLAYABLE_RADIUS, local.dy / worldScale));
    onPlaceWaypoint(wx, wz);
  };

  return (
    <canvas
      ref={canvasRef}
      width={size}
      height={size}
      onClick={handleClick}
      className={cssClassName ?? 'block rounded-[2px]'}
      aria-label={ariaLabel}
    />
  );
}
