import { qualityFor } from '@/codecs/presets'
import type { OutputFormat, QualityTarget } from '@/settings/options'
import type { EncodeJob } from '@/worker/protocol'

/** What to make from each image with the current settings: one job per format. */
export const jobsFor = (
  formats: readonly OutputFormat[],
  target: QualityTarget,
  manualQuality: number,
): EncodeJob[] =>
  formats.map((format) => ({ format, quality: qualityFor(format, target, manualQuality) }))

/**
 * A short fingerprint of the jobs, such as "avif:55,webp:78,png:-". Results
 * remember it, so the app can tell which images were made with settings
 * that have changed since. Two targets that end up with the same numbers
 * give the same key, so nothing is redone for no reason.
 */
export const jobsKey = (jobs: readonly EncodeJob[]): string =>
  jobs.map((job) => `${job.format}:${job.quality ?? '-'}`).join(',')
