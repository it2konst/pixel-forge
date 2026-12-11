import { encode } from '@/codecs/encode'
import { MAX_PIXELS, type Pixels } from '@/codecs/pixels'
import type { EncodeErrorCode, EncodeMessage, EncodeRequest } from './protocol'

/**
 * The worker's global scope. The app is type-checked with the DOM library,
 * where `self` is a Window; these two members are all the worker needs.
 */
const scope = self as unknown as {
  postMessage(message: EncodeMessage, transfer: Transferable[]): void
  addEventListener(type: 'message', listener: (event: MessageEvent<EncodeRequest>) => void): void
}

class CodedError extends Error {
  constructor(readonly code: EncodeErrorCode) {
    super(code)
  }
}

const post = (message: EncodeMessage, transfer: Transferable[] = []) =>
  scope.postMessage(message, transfer)

/** Any format the browser can show becomes RGBA pixels, with EXIF rotation applied. */
async function decode(file: Blob): Promise<Pixels> {
  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file, {
      // Keep exact colours in semi-transparent areas.
      premultiplyAlpha: 'none',
      imageOrientation: 'from-image',
    })
  } catch {
    throw new CodedError('decode')
  }
  const { width, height } = bitmap
  if (width * height > MAX_PIXELS) {
    bitmap.close()
    throw new CodedError('too-large')
  }
  const canvas = new OffscreenCanvas(width, height)
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) throw new CodedError('decode')
  context.drawImage(bitmap, 0, 0)
  bitmap.close()
  return context.getImageData(0, 0, width, height)
}

scope.addEventListener('message', async (event) => {
  const { id, file, jobs } = event.data
  let current: EncodeRequest['jobs'][number] | undefined
  try {
    const image = await decode(file)
    post({ type: 'decoded', id, width: image.width, height: image.height })

    for (const job of jobs) {
      current = job
      post({ type: 'started', id, format: job.format })
      const start = performance.now()
      let buffer: ArrayBuffer
      try {
        buffer = await encode(job.format, image, job.quality)
      } catch {
        throw new CodedError('encode')
      }
      const ms = Math.round(performance.now() - start)
      // Transferred, not copied: the worker gives the bytes away.
      post({ type: 'result', id, format: job.format, quality: job.quality, buffer, ms }, [buffer])
    }
    post({ type: 'done', id })
  } catch (error) {
    const code = error instanceof CodedError ? error.code : 'encode'
    post({ type: 'error', id, code, format: code === 'encode' ? current?.format : undefined })
  }
})
