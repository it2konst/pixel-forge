import type { QualityTarget } from '@/settings/options'

export type SmartTarget = Exclude<QualityTarget, 'manual'>

/**
 * The SSIM each goal asks for, as measured by `SsimReference`.
 *
 * Calibrated on photos (coffee, a cat, a motorcycle, a rocket, the Hubble
 * deep field) and on a UI screenshot, a logo and a flat illustration, with
 * the real codecs at every quality from 20 to 95:
 *
 * - 0.975 is where photos land with JPEG at 90 to 95, WebP at 85 to 90 and
 *   AVIF at 70 to 75: the level usually called visually lossless.
 * - 0.955: JPEG 75 to 90, WebP 65 to 85, AVIF 50 to 60. Small differences
 *   only when looking closely.
 * - 0.93 still looks clean at normal size; artefacts show when zoomed in.
 *
 * Screenshots and flat graphics pass at much lower qualities, which is the
 * point of measuring each image instead of using one number for all.
 */
export const TARGET_SCORES: Record<SmartTarget, number> = {
  high: 0.975,
  balanced: 0.955,
  small: 0.93,
}

/**
 * Qualities the search may pick. Below 25 every codec falls apart on
 * photos; above 95 files grow fast for changes nobody can see.
 */
export const QUALITY_RANGE = { min: 25, max: 95 } as const

/** Qualities this close count as found: one more probe would save ~2% of size. */
export const SEARCH_TOLERANCE = 2

export const isSmartTarget = (target: QualityTarget): target is SmartTarget => target !== 'manual'
