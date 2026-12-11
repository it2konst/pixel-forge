import type { OutputFormat } from '@/settings/options'
import { flattenOnWhite, type Pixels } from './pixels'

/*
 * Each codec is imported on first use, so its WebAssembly is downloaded only
 * when that format is actually picked. Encoders run single-threaded: threads
 * need SharedArrayBuffer, which needs a cross-origin isolated page.
 */

/** AVIF effort, 0 (slowest, smallest) to 10. 6 is libavif's own default. */
const AVIF_SPEED = 6
/** Oxipng effort, 0 to 6. 2 keeps big screenshots under a few seconds. */
const OXIPNG_LEVEL = 2

/** Encodes pixels into one format. `quality` is ignored for PNG. */
export async function encode(
  format: OutputFormat,
  image: Pixels,
  quality: number | null,
): Promise<ArrayBuffer> {
  // The codecs' types expect a real ImageData; a plain object with the same
  // fields is what they read, which also lets tests run in Node.
  const pixels = image as ImageData
  switch (format) {
    case 'avif': {
      const { default: encodeAvif } = await import('@jsquash/avif/encode')
      return encodeAvif(pixels, { quality: quality ?? 50, speed: AVIF_SPEED })
    }
    case 'webp': {
      const { default: encodeWebp } = await import('@jsquash/webp/encode')
      return encodeWebp(pixels, { quality: quality ?? 75 })
    }
    case 'jpeg': {
      const { default: encodeJpeg } = await import('@jsquash/jpeg/encode')
      return encodeJpeg(flattenOnWhite(image) as ImageData, { quality: quality ?? 75 })
    }
    case 'png': {
      const { default: optimise } = await import('@jsquash/oxipng/optimise')
      return optimise(pixels, { level: OXIPNG_LEVEL })
    }
  }
}
