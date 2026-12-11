import type { OutputFormat } from '@/settings/options'

/** One output to make: a format and the quality to use (null for PNG). */
export interface EncodeJob {
  format: OutputFormat
  quality: number | null
}

/** Page → worker: compress one image into every listed format. */
export interface EncodeRequest {
  id: number
  file: Blob
  jobs: EncodeJob[]
}

export type EncodeErrorCode = 'decode' | 'too-large' | 'encode' | 'crashed'

/** Worker → page, in this order: decoded, then a started/result pair per job, then done. */
export type EncodeMessage =
  | { type: 'decoded'; id: number; width: number; height: number }
  | { type: 'started'; id: number; format: OutputFormat }
  | {
      type: 'result'
      id: number
      format: OutputFormat
      quality: number | null
      buffer: ArrayBuffer
      /** Encoding time in milliseconds. */
      ms: number
    }
  | { type: 'done'; id: number }
  | { type: 'error'; id: number; code: EncodeErrorCode; format?: OutputFormat }
