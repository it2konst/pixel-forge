/**
 * The whole search with the real codecs, run in Node: encode, decode back,
 * measure, repeat. In the browser the decoding is done by the browser
 * itself; here jSquash's decoders stand in.
 */
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { beforeAll, describe, expect, it } from 'vitest'
import { init as initAvif } from '@jsquash/avif/encode'
import { init as initJpeg } from '@jsquash/jpeg/encode'
import { init as initWebp } from '@jsquash/webp/encode'
import decodeAvif, { init as initAvifDecoder } from '@jsquash/avif/decode'
import decodeJpeg, { init as initJpegDecoder } from '@jsquash/jpeg/decode'
import decodeWebp, { init as initWebpDecoder } from '@jsquash/webp/decode'
import { encode } from '@/codecs/encode'
import { flattenOnWhite, type Pixels } from '@/codecs/pixels'
import { PRESETS } from '@/codecs/presets'
import { searchQuality } from '../search'
import { SsimReference, toPlanes } from '../ssim'
import { QUALITY_RANGE, TARGET_SCORES } from '../targets'

class NodeImageData {
  constructor(
    readonly data: Uint8ClampedArray,
    readonly width: number,
    readonly height: number,
  ) {}
}
globalThis.ImageData ??= NodeImageData as unknown as typeof ImageData

const require = createRequire(import.meta.url)
const compile = async (file: string) =>
  WebAssembly.compile(await readFile(require.resolve(`@jsquash/${file}`)))

const decoders = { avif: decodeAvif, webp: decodeWebp, jpeg: decodeJpeg } as const

beforeAll(async () => {
  await Promise.all([
    initAvif(await compile('avif/codec/enc/avif_enc.wasm')),
    initJpeg(await compile('jpeg/codec/enc/mozjpeg_enc.wasm')),
    initWebp(await compile('webp/codec/enc/webp_enc_simd.wasm')),
    initAvifDecoder(await compile('avif/codec/dec/avif_dec.wasm')),
    initJpegDecoder(await compile('jpeg/codec/dec/mozjpeg_dec.wasm')),
    initWebpDecoder(await compile('webp/codec/dec/webp_dec.wasm')),
  ])
}, 30_000)

/** Photo-like: smooth light, textured surfaces and fine noise. */
function photo(width = 160, height = 120, transparent = false): Pixels {
  const data = new Uint8ClampedArray(width * height * 4)
  let seed = 7
  const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4
      const light = 120 + 60 * Math.sin(x / 23) * Math.cos(y / 17)
      const grain = 18 * random()
      const weave = 25 * Math.sin(x / 2.5) * Math.sin(y / 3.1)
      data[i] = light + weave + grain
      data[i + 1] = light * 0.8 + grain + y / 2
      data[i + 2] = 200 - light * 0.6 + weave / 2 + grain
      data[i + 3] = transparent && (x - 80) ** 2 + (y - 60) ** 2 > 50 ** 2 ? 0 : 255
    }
  }
  return new ImageData(data, width, height)
}

async function search(format: 'avif' | 'webp' | 'jpeg', image: Pixels, target: number) {
  const reference = new SsimReference(toPlanes(format === 'jpeg' ? flattenOnWhite(image) : image))
  const measure = async (quality: number) => {
    const decoded = await decoders[format](await encode(format, image, quality))
    return reference.compare(toPlanes(decoded as Pixels))
  }
  const result = await searchQuality({
    ...QUALITY_RANGE,
    start: PRESETS[format].balanced,
    target,
    probe: measure,
  })
  return { ...result, measure }
}

describe('quality search with the real codecs', () => {
  for (const format of ['avif', 'webp', 'jpeg'] as const) {
    it(`finds the lowest passing quality for ${format.toUpperCase()}`, async () => {
      const target = TARGET_SCORES.balanced
      const { quality, score, measure } = await search(format, photo(), target)
      expect(score).toBeGreaterThanOrEqual(target)
      // One step lower fails, unless the answer is already the minimum.
      if (quality > QUALITY_RANGE.min) expect(await measure(quality - 1)).toBeLessThan(target)
    }, 60_000)
  }

  it('asks for more quality for a stricter goal', async () => {
    const image = photo()
    const relaxed = await search('webp', image, TARGET_SCORES.small)
    const strict = await search('webp', image, TARGET_SCORES.high)
    expect(strict.quality).toBeGreaterThan(relaxed.quality)
  }, 60_000)

  it('can meet a goal with JPEG on a transparent image', async () => {
    // Against the transparent original JPEG could never pass; against the
    // original flattened onto white, like JPEG itself, it does.
    const { score } = await search('jpeg', photo(160, 120, true), TARGET_SCORES.balanced)
    expect(score).toBeGreaterThanOrEqual(TARGET_SCORES.balanced)
  }, 60_000)
})
