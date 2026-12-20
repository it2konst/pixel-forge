import { encode } from '@/codecs/encode'
import { FORMAT_INFO } from '@/codecs/formats'
import { MAX_PIXELS, flattenOnWhite, type Pixels } from '@/codecs/pixels'
import { makePlaceholder, type Shrink } from '@/codecs/placeholder'
import { resizePixels } from '@/codecs/resize'
import { scaledHeight, variantWidths } from '@/settings/widths'
import { METADATA_BYTES, readMetadata } from '@/images/metadata'
import { buildSample, sampleRects } from '@/quality/sample'
import { searchQuality } from '@/quality/search'
import { SsimReference, toPlanes } from '@/quality/ssim'
import { QUALITY_RANGE, SEARCH_TOLERANCE, TARGET_SCORES } from '@/quality/targets'
import type {
  EncodedVariant,
  EncodeErrorCode,
  EncodeJob,
  EncodeMessage,
  EncodeRequest,
} from './protocol'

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
async function toPixels(blob: Blob, limit = MAX_PIXELS): Promise<Pixels> {
  const bitmap = await createImageBitmap(blob, {
    // Keep exact colours in semi-transparent areas.
    premultiplyAlpha: 'none',
    imageOrientation: 'from-image',
  })
  const { width, height } = bitmap
  if (width * height > limit) {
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

async function decode(file: Blob): Promise<Pixels> {
  try {
    return await toPixels(file)
  } catch (error) {
    throw error instanceof CodedError ? error : new CodedError('decode')
  }
}

/**
 * Everything the quality search needs for one image, made on first use and
 * shared by all formats: the sample, and the original prepared for SSIM.
 * JPEG gets its own reference flattened onto white, the way JPEG itself is
 * saved; against the transparent original it could never score well.
 */
function searchContext(image: Pixels) {
  let sample: Pixels | undefined
  const references = new Map<'alpha' | 'flat', SsimReference>()
  return {
    get sample() {
      return (sample ??= buildSample(image, sampleRects(image.width, image.height)))
    },
    reference(flat: boolean) {
      const key = flat ? 'flat' : 'alpha'
      let reference = references.get(key)
      if (!reference) {
        const pixels = flat ? flattenOnWhite(this.sample) : this.sample
        reference = new SsimReference(toPlanes(pixels))
        references.set(key, reference)
      }
      return reference
    },
  }
}

interface Encoded {
  buffer: ArrayBuffer
  quality: number | null
  score: number | null
  probes: number
}

/**
 * Searches for the lowest quality that meets the job's goal on the sample,
 * then encodes the whole image at that quality. When the sample is the
 * whole image, the probe's own file is the result: no extra encode.
 */
async function searchAndEncode(
  id: number,
  image: Pixels,
  job: EncodeJob & { target: NonNullable<EncodeJob['target']> },
  context: ReturnType<typeof searchContext>,
): Promise<Encoded> {
  const { format } = job
  const sample = context.sample
  const reference = context.reference(format === 'jpeg')
  const whole = sample === image
  const files = new Map<number, ArrayBuffer>()

  const result = await searchQuality({
    ...QUALITY_RANGE,
    start: job.quality ?? 50,
    target: TARGET_SCORES[job.target],
    tolerance: SEARCH_TOLERANCE,
    probe: async (quality) => {
      const buffer = await encode(format, sample, quality)
      if (whole) files.set(quality, buffer)
      // Decoded by the browser, exactly as a visitor's browser will show it.
      const decoded = await toPixels(new Blob([buffer], { type: FORMAT_INFO[format].mime }))
      return reference.compare(toPlanes(decoded))
    },
    onProbe: (quality, score) => post({ type: 'probe', id, format, quality, score }),
  })

  const buffer = files.get(result.quality) ?? (await encode(format, image, result.quality))
  return {
    buffer,
    quality: result.quality,
    score: result.score,
    probes: result.probes.length,
  }
}

async function run(
  id: number,
  image: Pixels,
  job: EncodeJob,
  context: ReturnType<typeof searchContext>,
) {
  const { target } = job
  if (target) {
    try {
      return await searchAndEncode(id, image, { ...job, target }, context)
    } catch {
      // Measuring failed (most likely the browser cannot decode this format
      // back, or the image is too small for SSIM): fall back to the preset.
    }
  }
  return {
    buffer: await encode(job.format, image, job.quality),
    quality: job.quality,
    score: null,
    probes: 0,
  }
}

/** The browser's own scaler: plenty for a 16-pixel placeholder, and fast even on 40 megapixels. */
const shrink: Shrink = async (image, width, height) => {
  const bitmap = await createImageBitmap(image as ImageData, {
    resizeWidth: width,
    resizeHeight: height,
    resizeQuality: 'high',
    premultiplyAlpha: 'none',
  })
  const canvas = new OffscreenCanvas(width, height)
  const context = canvas.getContext('2d')!
  context.drawImage(bitmap, 0, 0)
  bitmap.close()
  return context.getImageData(0, 0, width, height)
}

/**
 * Smaller copies of the image, made once and shared by every format: the
 * resize is the same whatever the codec.
 */
function resizer(image: Pixels) {
  const copies = new Map<number, Promise<Pixels>>()
  return (width: number) => {
    let copy = copies.get(width)
    if (!copy) {
      copy = resizePixels(image, width, scaledHeight(width, image))
      copies.set(width, copy)
    }
    return copy
  }
}

/** Every requested smaller copy in one format, at the quality the full size got. */
async function encodeVariants(
  image: Pixels,
  job: EncodeJob,
  quality: number | null,
  widths: number[],
  resized: ReturnType<typeof resizer>,
): Promise<EncodedVariant[]> {
  const variants: EncodedVariant[] = []
  for (const width of variantWidths(widths, image.width)) {
    const pixels = await resized(width)
    variants.push({
      width,
      height: pixels.height,
      buffer: await encode(job.format, pixels, quality),
    })
  }
  return variants
}

scope.addEventListener('message', async (event) => {
  const { id, file, jobs, widths } = event.data
  let current: EncodeJob | undefined
  try {
    // Only to report what the compressed files leave out: none of it is copied.
    const head = new Uint8Array(await file.slice(0, METADATA_BYTES).arrayBuffer())
    post({ type: 'metadata', id, report: readMetadata(head) })

    const image = await decode(file)
    post({ type: 'decoded', id, width: image.width, height: image.height })
    const context = searchContext(image)
    const resized = resizer(image)

    // A nice extra: if it fails, the markup simply goes without one.
    const placeholder = await makePlaceholder(image, shrink).catch(() => null)
    if (placeholder) post({ type: 'placeholder', id, url: placeholder })

    for (const job of jobs) {
      current = job
      post({ type: 'started', id, format: job.format })
      const start = performance.now()
      let encoded: Encoded
      let variants: EncodedVariant[]
      try {
        encoded = await run(id, image, job, context)
        // The quality found for the full size serves the smaller copies too.
        variants = await encodeVariants(image, job, encoded.quality, widths, resized)
      } catch {
        throw new CodedError('encode')
      }
      const ms = Math.round(performance.now() - start)
      // Transferred, not copied: the worker gives the bytes away.
      post({ type: 'result', id, format: job.format, ms, variants, ...encoded }, [
        encoded.buffer,
        ...variants.map((v) => v.buffer),
      ])
    }
    post({ type: 'done', id })
  } catch (error) {
    const code = error instanceof CodedError ? error.code : 'encode'
    post({ type: 'error', id, code, format: code === 'encode' ? current?.format : undefined })
  }
})
