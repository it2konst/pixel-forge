import { OUTPUT_FORMATS, type OutputFormat } from '@/settings/options'
import type { ImageItem } from '@/stores/images'

export interface Totals {
  /** Finished images with at least one result; only these are counted. */
  images: number
  original: number
  /** The smallest result of each image, added up: what a site would ship. */
  best: number
  /** Per format: total size and how many images have it. */
  byFormat: { format: OutputFormat; bytes: number; images: number }[]
}

export function totals(items: readonly Pick<ImageItem, 'status' | 'size' | 'results'>[]): Totals {
  const counted = items.filter((i) => i.status === 'done' && i.results.length)
  const byFormat = new Map<OutputFormat, { bytes: number; images: number }>()
  let original = 0
  let best = 0
  for (const item of counted) {
    original += item.size
    best += Math.min(...item.results.map((r) => r.size))
    for (const result of item.results) {
      const entry = byFormat.get(result.format) ?? { bytes: 0, images: 0 }
      entry.bytes += result.size
      entry.images++
      byFormat.set(result.format, entry)
    }
  }
  return {
    images: counted.length,
    original,
    best,
    byFormat: OUTPUT_FORMATS.filter((f) => byFormat.has(f)).map((format) => ({
      format,
      ...byFormat.get(format)!,
    })),
  }
}
