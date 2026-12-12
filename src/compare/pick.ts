import type { OutputFormat } from '@/settings/options'

interface Sized {
  format: OutputFormat
  size: number
}

/**
 * The version to show: the one asked for if this image has it, so flipping
 * through images keeps comparing the same format; otherwise the smallest.
 */
export function pickResult<T extends Sized>(
  results: readonly T[],
  wanted: OutputFormat | null,
): T | undefined {
  return (
    results.find((r) => r.format === wanted) ??
    results.reduce<T | undefined>((best, r) => (!best || r.size < best.size ? r : best), undefined)
  )
}

/** The neighbour in a list, wrapping around at both ends. */
export function neighbour<T>(list: readonly T[], current: T, step: 1 | -1): T | undefined {
  if (!list.length) return undefined
  const index = list.indexOf(current)
  return list[(index + step + list.length) % list.length]
}
