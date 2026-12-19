import { FORMAT_INFO } from '@/codecs/formats'
import { qualityFor } from '@/codecs/presets'
import { isSmartTarget } from '@/quality/targets'
import type { OutputFormat, QualityTarget } from '@/settings/options'
import type { EncodeJob } from '@/worker/protocol'

/**
 * What to make from each image with the current settings: one job per
 * format. With a quality goal, lossy formats get the goal to search for and
 * the codec's preset as the starting guess; manual quality is used as is.
 */
export const jobsFor = (
  formats: readonly OutputFormat[],
  target: QualityTarget,
  manualQuality: number,
): EncodeJob[] =>
  formats.map((format) => {
    const quality = qualityFor(format, target, manualQuality)
    return FORMAT_INFO[format].lossy && isSmartTarget(target)
      ? { format, quality, target }
      : { format, quality }
  })

/**
 * A short fingerprint of the jobs, such as "avif:balanced,webp:78,png:-".
 * Results remember it, so the app can tell which images were made with
 * settings that have changed since. Settings that do not affect a job (the
 * manual number under a goal, any quality for PNG) leave it unchanged, so
 * nothing is redone for no reason.
 */
export const jobsKey = (jobs: readonly EncodeJob[]): string =>
  jobs.map((job) => `${job.format}:${job.target ?? job.quality ?? '-'}`).join(',')

/**
 * The fingerprint of everything that changes the files: the jobs and, when
 * smaller copies are made, their widths ("avif:balanced|w:640,1280").
 */
export const settingsKey = (jobs: readonly EncodeJob[], widths: readonly number[]): string =>
  widths.length ? `${jobsKey(jobs)}|w:${widths.join(',')}` : jobsKey(jobs)
