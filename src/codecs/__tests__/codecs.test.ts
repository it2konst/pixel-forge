/**
 * The real WebAssembly codecs, run in Node. In the browser they fetch their
 * .wasm files themselves; here each one gets its compiled module up front.
 */
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { beforeAll, describe, expect, it } from 'vitest'
import { init as initAvif } from '@jsquash/avif/encode'
import { init as initJpeg } from '@jsquash/jpeg/encode'
import { init as initWebp } from '@jsquash/webp/encode'
import { init as initOxipng } from '@jsquash/oxipng/optimise'
import { initResize } from '@jsquash/resize'
import { encode } from '../encode'
import { resizePixels } from '../resize'
import { makePlaceholder, toBase64 } from '../placeholder'
import type { Pixels } from '../pixels'

const require = createRequire(import.meta.url)
const compile = async (file: string) =>
  WebAssembly.compile(await readFile(require.resolve(`@jsquash/${file}`)))

beforeAll(async () => {
  await Promise.all([
    initAvif(await compile('avif/codec/enc/avif_enc.wasm')),
    initJpeg(await compile('jpeg/codec/enc/mozjpeg_enc.wasm')),
    initWebp(await compile('webp/codec/enc/webp_enc_simd.wasm')),
    initOxipng(await compile('oxipng/codec/pkg/squoosh_oxipng_bg.wasm')),
    initResize(await compile('resize/lib/resize/pkg/squoosh_resize_bg.wasm')),
  ])
}, 30_000)

/**
 * Oxipng takes raw pixels only when they are an `ImageData`. Node has no such
 * class, so the test defines a minimal one with the same fields.
 */
class NodeImageData {
  constructor(
    readonly data: Uint8ClampedArray,
    readonly width: number,
    readonly height: number,
  ) {}
}
globalThis.ImageData ??= NodeImageData as unknown as typeof ImageData

/** A smooth gradient with a transparent left half: compressible but not trivial. */
function sample(width = 96, height = 64, transparent = false): Pixels {
  const data = new Uint8ClampedArray(width * height * 4)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4
      data[i] = (x * 255) / width
      data[i + 1] = (y * 255) / height
      data[i + 2] = 128 + 60 * Math.sin(x / 5) * Math.cos(y / 7)
      data[i + 3] = transparent && x < width / 2 ? 0 : 255
    }
  }
  return new ImageData(data, width, height)
}

const bytes = (buffer: ArrayBuffer) => new Uint8Array(buffer)
const ascii = (buffer: ArrayBuffer, from: number, to: number) =>
  String.fromCharCode(...bytes(buffer).slice(from, to))

describe('codecs', () => {
  it('writes AVIF', async () => {
    const out = await encode('avif', sample(), 55)
    expect(ascii(out, 4, 12)).toBe('ftypavif')
  })

  it('writes WebP', async () => {
    const out = await encode('webp', sample(), 78)
    expect(ascii(out, 0, 4)).toBe('RIFF')
    expect(ascii(out, 8, 12)).toBe('WEBP')
  })

  it('writes JPEG', async () => {
    const out = bytes(await encode('jpeg', sample(), 75))
    expect([out[0], out[1]]).toEqual([0xff, 0xd8])
    expect([out.at(-2), out.at(-1)]).toEqual([0xff, 0xd9])
  })

  it('writes PNG with the right dimensions', async () => {
    const out = await encode('png', sample(96, 64, true), null)
    expect(ascii(out, 1, 4)).toBe('PNG')
    const view = new DataView(out)
    // IHDR: width and height right after the chunk type, at bytes 16 and 20.
    expect([view.getUint32(16), view.getUint32(20)]).toEqual([96, 64])
  })

  it('makes smaller files at lower quality', async () => {
    const image = sample(160, 120)
    for (const format of ['avif', 'webp', 'jpeg'] as const) {
      const high = await encode(format, image, 90)
      const low = await encode(format, image, 30)
      expect(low.byteLength, format).toBeLessThan(high.byteLength)
    }
  })

  it('accepts transparent images in every format', async () => {
    const image = sample(64, 64, true)
    for (const format of ['avif', 'webp', 'jpeg', 'png'] as const) {
      expect((await encode(format, image, 75)).byteLength, format).toBeGreaterThan(0)
    }
  })

  it('does not change the pixels it was given', async () => {
    const image = sample(32, 32, true)
    const copy = image.data.slice()
    await encode('jpeg', image, 75)
    expect(image.data).toEqual(copy)
  })
})

describe('resizing', () => {
  it('scales to the requested size', async () => {
    const out = await resizePixels(sample(160, 120), 80, 60)
    expect([out.width, out.height, out.data.length]).toEqual([80, 60, 80 * 60 * 4])
  })

  it('keeps the overall colour', async () => {
    const image = sample(160, 120)
    const out = await resizePixels(image, 40, 30)
    const mean = (p: Pixels, c: number) => {
      let sum = 0
      for (let i = c; i < p.data.length; i += 4) sum += p.data[i]!
      return sum / (p.width * p.height)
    }
    for (const c of [0, 1, 2]) expect(Math.abs(mean(out, c) - mean(image, c))).toBeLessThan(6)
  })

  it('keeps transparent areas transparent', async () => {
    const out = await resizePixels(sample(160, 120, true), 40, 30)
    // The left half of the sample is fully transparent.
    expect(out.data[(15 * 40 + 2) * 4 + 3]).toBe(0)
  })
})

describe('placeholder', () => {
  it('is a tiny WebP inlined as a data URL', async () => {
    const url = await makePlaceholder(sample(160, 120), resizePixels)
    expect(url).toMatch(/^data:image\/webp;base64,[A-Za-z0-9+/]+=*$/)
    expect(url!.length).toBeLessThan(800)
  })

  it('keeps the longest side at 16 pixels, whatever the shape', async () => {
    const sizes: [number, number][] = []
    const spy = async (image: Pixels, width: number, height: number) => {
      sizes.push([width, height])
      return resizePixels(image, width, height)
    }
    await makePlaceholder(sample(400, 100), spy)
    await makePlaceholder(sample(30, 600), spy)
    expect(sizes).toEqual([
      [16, 4],
      [1, 16],
    ])
  })

  it('is skipped for transparent images, where it would show through', async () => {
    expect(await makePlaceholder(sample(64, 64, true), resizePixels)).toBeNull()
  })

  it('encodes bytes as base64', () => {
    expect(toBase64(new Uint8Array([104, 105, 255]))).toBe('aGn/')
  })
})
