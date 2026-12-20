import type { MetadataReport } from '@/images/metadata'
import type { SmartTarget } from '@/quality/targets'
import type { OutputFormat } from '@/settings/options'

/**
 * One output to make. With a `target`, the worker searches for the lowest
 * quality that meets it, starting from `quality`. Without one, `quality` is
 * used as is (null for PNG, which is lossless).
 */
export interface EncodeJob {
  format: OutputFormat
  quality: number | null
  target?: SmartTarget
}

/** Page → worker: compress one image into every listed format. */
export interface EncodeRequest {
  id: number
  file: Blob
  jobs: EncodeJob[]
  /** Widths for smaller copies of every format; those not below the image's own are skipped. */
  widths: number[]
}

/** A smaller copy of a result, for `srcset`. */
export interface EncodedVariant {
  width: number
  height: number
  buffer: ArrayBuffer
}

export type EncodeErrorCode = 'decode' | 'too-large' | 'encode' | 'crashed'

/**
 * Worker → page, in this order: metadata found in the original; decoded; a placeholder unless the image is
 * transparent; for each job started, any number
 * of probes while searching, then its result; finally done.
 */
export type EncodeMessage =
  | { type: 'decoded'; id: number; width: number; height: number }
  | { type: 'metadata'; id: number; report: MetadataReport }
  | { type: 'placeholder'; id: number; url: string }
  | { type: 'started'; id: number; format: OutputFormat }
  | { type: 'probe'; id: number; format: OutputFormat; quality: number; score: number }
  | {
      type: 'result'
      id: number
      format: OutputFormat
      quality: number | null
      buffer: ArrayBuffer
      /** SSIM measured on the sample when the quality was searched for. */
      score: number | null
      /** How many qualities the search tried; 0 when there was no search. */
      probes: number
      /** Smaller copies at the same quality, narrowest first. */
      variants: EncodedVariant[]
      /** Time for the search and every encode of this format, in milliseconds. */
      ms: number
    }
  | { type: 'done'; id: number }
  | { type: 'error'; id: number; code: EncodeErrorCode; format?: OutputFormat }
