/**
 * Pure orientation & coordinate-transform utilities for forcing true landscape
 * presentation on portrait viewports (e.g., mobile phones held vertically).
 */

export interface LandscapeStageMetrics {
  /** True when the browser viewport is portrait (height > width) and rotated 90deg CW. */
  isRotated: boolean;
  /** Logical landscape width of the game stage in CSS pixels. */
  width: number;
  /** Logical landscape height of the game stage in CSS pixels. */
  height: number;
  /** True when the logical landscape height is tight (typical mobile landscape <= 500px). */
  isCompact: boolean;
}

export interface RectLike {
  left: number;
  top: number;
  width: number;
  height: number;
}

/**
 * Computes the logical landscape stage dimensions for any viewport.
 * - Portrait viewport (h > w): rotates stage 90deg clockwise so width = h, height = w.
 * - Landscape viewport (w >= h): native full-bleed stage with width = w, height = h.
 */
export function computeLandscapeStage(
  viewportWidth: number,
  viewportHeight: number,
): LandscapeStageMetrics {
  const safeW = Math.max(240, Math.round(viewportWidth));
  const safeH = Math.max(240, Math.round(viewportHeight));
  const isRotated = safeH > safeW;
  const width = isRotated ? safeH : safeW;
  const height = isRotated ? safeW : safeH;
  const isCompact = height <= 500;
  return { isRotated, width, height, isCompact };
}

/**
 * Transforms a physical viewport pointer delta (dClientX, dClientY) into the
 * local landscape stage coordinate space.
 *
 * For a +90deg clockwise CSS rotation:
 * - Landscape +X (right) aligns with physical +Y (down)  => localDx = +dClientY
 * - Landscape +Y (down)  aligns with physical -X (left)  => localDy = -dClientX
 */
export function transformPointerDelta(
  dClientX: number,
  dClientY: number,
  isRotated: boolean,
): { dx: number; dy: number } {
  if (!isRotated) {
    return { dx: dClientX, dy: dClientY };
  }
  return {
    dx: dClientY === 0 ? 0 : dClientY,
    dy: dClientX === 0 ? 0 : -dClientX,
  };
}

/**
 * Computes normalized [0, 1] horizontal coordinate along the logical landscape width
 * from a physical pointer position and the element's bounding client rect.
 */
export function computeNormalizedLandscapeX(
  clientX: number,
  clientY: number,
  rect: RectLike,
  isRotated: boolean,
): number {
  if (!isRotated) {
    if (rect.width <= 0) return 0.5;
    return Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
  }
  if (rect.height <= 0) return 0.5;
  return Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
}
