import { FORMAT_INFO } from './formats'
import type { OutputFormat, QualityTarget } from '@/settings/options'

/**
 * Encoder quality for each goal. The scales differ between codecs: AVIF 55
 * looks about as good as WebP 78 or JPEG 75, so one number cannot serve all.
 *
 * These are fixed starting points. The smart search planned for stage 4
 * will measure each image instead and pick the smallest quality that still
 * meets the goal.
 */
export const PRESETS: Record<
  Exclude<OutputFormat, 'png'>,
  Record<Exclude<QualityTarget, 'manual'>, number>
> = {
  avif: { high: 72, balanced: 55, small: 40 },
  webp: { high: 90, balanced: 78, small: 62 },
  jpeg: { high: 88, balanced: 75, small: 60 },
}

/** The quality to encode with, or null for formats where it does not apply. */
export function qualityFor(
  format: OutputFormat,
  target: QualityTarget,
  manualQuality: number,
): number | null {
  if (format === 'png' || !FORMAT_INFO[format].lossy) return null
  return target === 'manual' ? manualQuality : PRESETS[format][target]
}
