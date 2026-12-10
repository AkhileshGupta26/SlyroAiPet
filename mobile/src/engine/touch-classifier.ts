import type { CharacterGesture, TouchIntensity } from '../types/slyro';

export interface TouchMetrics {
  durationMs: number;
  peakVelocity: number;
  distancePx: number;
  recentTapCount: number;
  force?: number; // 0..1 on pressure-capable hardware
}

export interface DirectionalTouchMetrics extends TouchMetrics {
  dx: number;
  dy: number;
}

/**
 * Classify a touch or stroke as soft (affectionate pet) or hard (poke/slap).
 * Runs deterministically without any network or AI calls.
 */
export function classifyTouchIntensity(metrics: TouchMetrics): TouchIntensity {
  if (typeof metrics.force === 'number' && metrics.force >= 0.65) {
    return 'hard';
  }
  if (metrics.peakVelocity >= 750) {
    return 'hard';
  }
  if (metrics.recentTapCount >= 3 && metrics.durationMs < 140) {
    return 'hard';
  }
  if (metrics.durationMs < 95 && metrics.distancePx < 12 && metrics.recentTapCount >= 2) {
    return 'hard';
  }
  return 'soft';
}

/**
 * Classify directional swipes, single live taps, strokes, and hard pokes on Slyro.
 * - Swipe up -> backflip
 * - Slide left / right -> spiral flip left / right
 * - Swipe down -> micro-duck special move
 * - Single tap -> live interactive greeting & play mode
 */
export function classifyCharacterGesture(
  metrics: DirectionalTouchMetrics
): CharacterGesture {
  const { dx, dy, durationMs, peakVelocity, recentTapCount } = metrics;
  const distancePx = Math.hypot(dx, dy);

  if (recentTapCount >= 3 && distancePx < 22 && durationMs < 220) {
    return 'poke_hard';
  }

  if (distancePx >= 40 && (durationMs <= 450 || peakVelocity >= 380)) {
    const absX = Math.abs(dx);
    const absY = Math.abs(dy);
    if (absY >= absX * 1.15) {
      return dy < 0 ? 'swipe_up' : 'swipe_down';
    }
    if (absX >= absY * 1.15) {
      return dx > 0 ? 'swipe_right' : 'swipe_left';
    }
  }

  if (distancePx < 14 && durationMs < 280) {
    return 'single_tap';
  }

  const intensity = classifyTouchIntensity({ ...metrics, distancePx });
  return intensity === 'hard' ? 'poke_hard' : 'stroke_soft';
}

export const SHAKE_G_THRESHOLD = 2.25;
export const SHAKE_COOLDOWN_MS = 1800;

export function isAccelerometerShake(
  x: number,
  y: number,
  z: number,
  nowMs: number,
  lastShakeAtMs: number
): boolean {
  if (nowMs - lastShakeAtMs < SHAKE_COOLDOWN_MS) {
    return false;
  }
  const totalG = Math.sqrt(x * x + y * y + z * z);
  return totalG >= SHAKE_G_THRESHOLD;
}
