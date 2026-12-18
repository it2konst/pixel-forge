import type { ImageItem } from '@/stores/images'

/**
 * How many probes a quality search usually needs. Only for estimating
 * progress; the search itself stops when it has an answer.
 */
export const EXPECTED_PROBES = 6

type Progressing = Pick<ImageItem, 'status' | 'results' | 'jobCount' | 'probeCount' | 'encoding'>

/**
 * Share of one image's work done, from 0 to 1: finished formats count in
 * full, the format being encoded by its probes so far. An estimate, but it
 * only moves forward while an image is being worked on.
 */
export function itemProgress(item: Progressing): number {
  if (item.status === 'done' || item.status === 'error') return 1
  if (item.status === 'waiting') return 0
  const jobs = Math.max(1, item.jobCount ?? 1)
  const current = item.encoding
    ? Math.min(0.9, ((item.probeCount ?? 0) + 0.5) / (EXPECTED_PROBES + 1))
    : 0
  return Math.min(1, (item.results.length + current) / jobs)
}

export interface BatchProgress {
  total: number
  /** Finished, with results or with an error. */
  finished: number
  working: number
  /** 0 to 1, counting partly done images. */
  fraction: number
}

export function batchProgress(items: readonly Progressing[]): BatchProgress {
  let finished = 0
  let working = 0
  let sum = 0
  for (const item of items) {
    if (item.status === 'done' || item.status === 'error') finished++
    if (item.status === 'working') working++
    sum += itemProgress(item)
  }
  return { total: items.length, finished, working, fraction: items.length ? sum / items.length : 0 }
}
