import { FORMAT_INFO } from './formats'
import type { OutputFormat, QualityTarget } from '@/settings/options'

/**
 * Typical encoder quality for each goal, from measuring photos. The scales
 * differ between codecs: AVIF 56 looks about as good as WebP 78 or JPEG 82,
 * so one number cannot serve all.
 *
 * The quality search starts here, which saves probes, and falls back to
 * these numbers if it cannot measure (when the browser cannot decode the
 * result back, for example).
 */
export const PRESETS: Record<
  Exclude<OutputFormat, 'png'>,
  Record<Exclude<QualityTarget, 'manual'>, number>
> = {
  avif: { high: 72, balanced: 56, small: 48 },
  webp: { high: 88, balanced: 78, small: 60 },
  jpeg: { high: 92, balanced: 82, small: 65 },
}

/** The quality to start from or to encode with, or null where it does not apply. */
export function qualityFor(
  format: OutputFormat,
  target: QualityTarget,
  manualQuality: number,
): number | null {
  if (format === 'png' || !FORMAT_INFO[format].lossy) return null
  return target === 'manual' ? manualQuality : PRESETS[format][target]
}
