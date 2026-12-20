import { defineStore } from 'pinia'
import { computed, markRaw, shallowRef } from 'vue'
import { fileKey, inputFormat, sortIncoming, type Sorted } from '@/images/accept'
import { OUTPUT_FORMATS, type OutputFormat } from '@/settings/options'
import type { MetadataReport } from '@/images/metadata'
import type { EncodeErrorCode } from '@/worker/protocol'

export type ImageStatus = 'waiting' | 'working' | 'done' | 'error'

/** A smaller copy of a result, for `srcset`. */
export interface OutputVariant {
  width: number
  height: number
  blob: Blob
  size: number
  /** blob: URL; revoked with its result. */
  url: string
}

/** One compressed version of an image. */
export interface OutputResult {
  format: OutputFormat
  blob: Blob
  size: number
  /** blob: URL for downloading; revoked when the result goes away. */
  url: string
  /** The encoder quality used, or null for PNG. */
  quality: number | null
  /** SSIM on the sample when the quality was searched for, else null. */
  score: number | null
  /** Qualities the search tried; 0 when there was no search. */
  probes: number
  /** Smaller copies at the same quality, narrowest first; empty when none were asked for. */
  variants: readonly OutputVariant[]
  /** Time for the search and every encode of this format, in milliseconds. */
  ms: number
}

/** A result as the worker delivers it, before it gets its URLs. */
export type NewResult = Omit<OutputResult, 'url' | 'variants'> & {
  variants: Omit<OutputVariant, 'url'>[]
}

export interface ImageItem {
  id: number
  /** The original, never changed or uploaded. */
  file: File
  name: string
  size: number
  /** "JPEG", "PNG"… */
  format: string
  /** blob: URL for the thumbnail; revoked when the item goes away. */
  url: string
  status: ImageStatus
  /** Known once the worker has decoded the image. */
  width?: number
  height?: number
  /** A tiny blurred data: URL to show while the image loads; none for transparent images. */
  placeholder?: string
  /** What the original carried besides pixels; none of it reaches the results. */
  metadata?: MetadataReport
  /** In the order of the output formats. */
  results: readonly OutputResult[]
  /** The format being encoded right now. */
  encoding?: OutputFormat
  /** The last quality the search tried for that format, and its score. */
  probe?: { quality: number; score: number }
  /** Qualities tried so far for the format being encoded, for progress. */
  probeCount?: number
  /** How many formats this run makes, for progress. */
  jobCount?: number
  error?: EncodeErrorCode
  /** The format that failed, when the error is about one. */
  errorFormat?: OutputFormat
  /** Fingerprint of the settings the results were made with (see jobsKey). */
  settingsKey?: string
}

const revokeResults = (item: ImageItem) => {
  for (const result of item.results) {
    URL.revokeObjectURL(result.url)
    for (const variant of result.variants) URL.revokeObjectURL(variant.url)
  }
}

/** The images the user added, in the order they came. */
export const useImagesStore = defineStore('images', () => {
  // Items are replaced, never mutated in place, so a shallow ref is enough
  // and the File and Blob objects stay out of Vue's reactivity.
  const items = shallowRef<readonly ImageItem[]>([])
  let nextId = 1

  const totalBytes = computed(() => items.value.reduce((sum, item) => sum + item.size, 0))

  function add(files: Iterable<File>): Sorted<File> {
    const sorted = sortIncoming(files, new Set(items.value.map((item) => fileKey(item.file))))
    if (sorted.accepted.length) {
      items.value = [
        ...items.value,
        ...sorted.accepted.map((file) =>
          markRaw<ImageItem>({
            id: nextId++,
            file,
            name: file.name,
            size: file.size,
            format: inputFormat(file) ?? '',
            url: URL.createObjectURL(file),
            status: 'waiting',
            results: [],
          }),
        ),
      ]
    }
    return sorted
  }

  /** Replaces one item with a changed copy. Does nothing if it was removed meanwhile. */
  function patch(id: number, change: (item: ImageItem) => Partial<ImageItem>) {
    items.value = items.value.map((item) =>
      item.id === id ? markRaw({ ...item, ...change(item) }) : item,
    )
  }

  /** Stores a finished result. Returns false if the image is gone. */
  function addResult(id: number, result: NewResult): boolean {
    if (!items.value.some((item) => item.id === id)) return false
    const full: OutputResult = {
      ...result,
      url: URL.createObjectURL(result.blob),
      variants: result.variants.map((v) => ({ ...v, url: URL.createObjectURL(v.blob) })),
    }
    const order = (r: OutputResult) => OUTPUT_FORMATS.indexOf(r.format)
    patch(id, (item) => ({
      results: [...item.results.filter((r) => r.format !== result.format), full].sort(
        (a, b) => order(a) - order(b),
      ),
    }))
    return true
  }

  /** Throws away the results of these images and puts them back in the queue. */
  function requeue(ids: readonly number[]) {
    const set = new Set(ids)
    items.value = items.value.map((item) => {
      if (!set.has(item.id) || item.status === 'working') return item
      revokeResults(item)
      return markRaw<ImageItem>({
        ...item,
        status: 'waiting',
        results: [],
        error: undefined,
        errorFormat: undefined,
        settingsKey: undefined,
      })
    })
  }

  /**
   * Back to waiting, whatever the state, with any partial results thrown
   * away: used when work on an image is cancelled.
   */
  function reset(id: number) {
    const item = items.value.find((i) => i.id === id)
    if (!item) return
    revokeResults(item)
    patch(id, () => ({
      status: 'waiting',
      results: [],
      encoding: undefined,
      probe: undefined,
      probeCount: undefined,
      jobCount: undefined,
      error: undefined,
      errorFormat: undefined,
      settingsKey: undefined,
    }))
  }

  function remove(id: number) {
    const item = items.value.find((i) => i.id === id)
    if (!item) return
    URL.revokeObjectURL(item.url)
    revokeResults(item)
    items.value = items.value.filter((i) => i.id !== id)
  }

  function clear() {
    for (const item of items.value) {
      URL.revokeObjectURL(item.url)
      revokeResults(item)
    }
    items.value = []
  }

  return { items, totalBytes, add, patch, addResult, requeue, reset, remove, clear }
})
