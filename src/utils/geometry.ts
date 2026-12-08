import type { PlacedItem, SpaceConfig } from '../types/interior';

/**
 * Converts real-world room width (cm) to canvas px/cm ratio.
 */
export function computePxPerCm(stageWidth: number, roomWidthCm: number): number {
  const safeRoomWidth = Math.max(180, roomWidthCm);
  return stageWidth / safeRoomWidth;
}

/**
 * Natural room depth perspective multiplier:
 * Objects closer to the back wall (y ~ 0.45) appear slightly smaller,
 * objects closer to foreground floor (y ~ 0.80) appear slightly larger.
 */
export function computePerspectiveMultiplier(normalizedY: number): number {
  const clampedY = Math.max(0.35, Math.min(0.86, normalizedY));
  return 0.76 + ((clampedY - 0.35) / (0.86 - 0.35)) * 0.38;
}

/**
 * Computes rendered pixel dimensions for a real furniture cutout on the Konva stage,
 * honoring real-world cm proportions, room scale calibration, perspective depth, and user scale.
 */
export function computeFurnitureDisplaySize(
  item: PlacedItem,
  stageWidth: number,
  roomWidthCm: number,
  naturalWidth: number,
  naturalHeight: number
): { width: number; height: number } {
  const pxPerCm = computePxPerCm(stageWidth, roomWidthCm);
  const depthFactor = computePerspectiveMultiplier(item.y);

  // Target width driven by actual widthCm * pxPerCm * perspective * user scale
  const baseWidthPx = item.product.widthCm * pxPerCm * depthFactor * item.scale;
  const aspect = naturalWidth > 0 && naturalHeight > 0 ? naturalHeight / naturalWidth : 1;

  // Clamp sensible bounds for smooth usability
  const width = Math.max(38, Math.min(stageWidth * 0.92, baseWidthPx));
  const height = width * aspect;
  return { width, height };
}

export interface FitCheckResult {
  isWarning: boolean;
  reason: string | null;
}

/**
 * Checks physical space constraints:
 * 1) Attic sloped ceiling collision on upper-left zone for tall furniture
 * 2) Furniture width exceeding room width
 */
export function checkPhysicalFit(
  item: PlacedItem,
  space: SpaceConfig
): FitCheckResult {
  const effectiveWidthCm = Math.round(item.product.widthCm * item.scale);
  const effectiveHeightCm = Math.round(item.product.heightCm * item.scale);

  if (effectiveWidthCm > space.estimatedWidthCm * 0.88) {
    const over = Math.max(5, effectiveWidthCm - Math.round(space.estimatedWidthCm * 0.85));
    return {
      isWarning: true,
      reason: `이 위치엔 가로가 약 ${over}cm 커요`,
    };
  }

  // Attic sloped ceiling zone (left wall slopes down sharply on left x < 0.24)
  if (
    space.analysis.hasSlopedCeiling &&
    item.product.category !== 'rug' &&
    item.x < 0.20 &&
    item.y < 0.56
  ) {
    const estimatedSlopeHeightCm = Math.round(
      space.estimatedCeilingCm * (0.48 + item.x * 1.4)
    );
    if (effectiveHeightCm > estimatedSlopeHeightCm) {
      const overCm = effectiveHeightCm - estimatedSlopeHeightCm;
      return {
        isWarning: true,
        reason: `경사 천장보다 ${overCm}cm 높아요`,
      };
    }
  }

  if (effectiveHeightCm > space.estimatedCeilingCm - 10) {
    const overCm = effectiveHeightCm - (space.estimatedCeilingCm - 10);
    return {
      isWarning: true,
      reason: `천장고보다 ${overCm}cm 높아요`,
    };
  }

  return { isWarning: false, reason: null };
}
