import { describe, expect, it } from 'vitest'
import type { Pixels } from '@/codecs/pixels'
import { CHANNEL_WEIGHTS, SsimReference, ssim, toPlanes } from '../ssim'

/** A textured test image: gradients, a soft pattern and pixel-fine detail, like a photo. */
function texture(width = 64, height = 48): Pixels {
  const data = new Uint8ClampedArray(width * height * 4)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4
      const pattern = 60 * Math.sin(x / 3) * Math.cos(y / 4) + 24 * ((x + y) % 2)
      data[i] = 100 + pattern + x
      data[i + 1] = 90 + y * 2
      data[i + 2] = 140 - pattern
      data[i + 3] = 255
    }
  }
  return { data, width, height }
}

const map = (image: Pixels, change: (value: number, i: number) => number): Pixels => ({
  ...image,
  data: image.data.map((v, i) => (i % 4 === 3 ? v : change(v, i))),
})

/** Deterministic noise, so the tests never flake. */
const noise = (amount: number) => (v: number, i: number) =>
  v + ((amount * Math.sin(i * 12.9898) * 43758.5453) % 1)

function boxBlur(image: Pixels): Pixels {
  const { width, height, data } = image
  const out = new Uint8ClampedArray(data)
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      for (let c = 0; c < 3; c++) {
        let sum = 0
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -1; dx <= 1; dx++) sum += data[((y + dy) * width + x + dx) * 4 + c]!
        out[(y * width + x) * 4 + c] = sum / 9
      }
    }
  }
  return { ...image, data: out }
}

describe('SSIM', () => {
  const original = texture()

  it('is 1 for identical images', () => {
    expect(ssim(original, original)).toBeCloseTo(1, 6)
  })

  it('drops with noise, more noise lower', () => {
    const light = ssim(original, map(original, noise(6)))
    const heavy = ssim(original, map(original, noise(30)))
    expect(light).toBeLessThan(1)
    expect(heavy).toBeLessThan(light)
  })

  it('notices blur, the typical artefact of strong compression', () => {
    expect(ssim(original, boxBlur(original))).toBeLessThan(0.97)
  })

  it('cares less about a small uniform brightness shift than about noise of the same size', () => {
    const shifted = ssim(
      original,
      map(original, (v) => v + 6),
    )
    const noisy = ssim(original, map(original, noise(12)))
    expect(shifted).toBeGreaterThan(noisy)
  })

  it('notices colour damage that luma alone would miss', () => {
    // Swap red and blue but keep luma nearly the same: chroma changes.
    const swapped: Pixels = {
      ...original,
      data: original.data.map((v, i, d) => (i % 4 === 0 ? d[i + 2]! : i % 4 === 2 ? d[i - 2]! : v)),
    }
    expect(ssim(original, swapped)).toBeLessThan(0.99)
  })

  it('forgives colour stored at half size, as 4:2:0 codecs do', () => {
    // Average Cb and Cr over 2 × 2 blocks and convert back, like AVIF and WebP.
    const { width, height, data } = original
    const out = new Uint8ClampedArray(data)
    for (let y = 0; y < height; y += 2) {
      for (let x = 0; x < width; x += 2) {
        const px = [0, 1, width, width + 1].map((d) => (y * width + x + d) * 4)
        const ycc = px.map((p) => {
          const [r, g, b] = [data[p]!, data[p + 1]!, data[p + 2]!]
          return [
            0.299 * r + 0.587 * g + 0.114 * b,
            -0.168736 * r - 0.331264 * g + 0.5 * b,
            0.5 * r - 0.418688 * g - 0.081312 * b,
          ]
        })
        const cb = ycc.reduce((s, v) => s + v[1]!, 0) / 4
        const cr = ycc.reduce((s, v) => s + v[2]!, 0) / 4
        px.forEach((p, k) => {
          const l = ycc[k]![0]!
          out[p] = l + 1.402 * cr
          out[p + 1] = l - 0.344136 * cb - 0.714136 * cr
          out[p + 2] = l + 1.772 * cb
        })
      }
    }
    expect(ssim(original, { width, height, data: out })).toBeGreaterThan(0.99)
  })

  it('notices changes in transparency', () => {
    const faded = { ...original, data: original.data.map((v, i) => (i % 4 === 3 ? 128 : v)) }
    expect(ssim(original, faded)).toBeLessThan(0.95)
  })

  it('is not fooled by large flat areas around damaged detail', () => {
    // A textured patch in the middle of a big flat canvas, like text on a UI screenshot.
    const patch = texture(40, 40)
    const canvas: Pixels = {
      width: 200,
      height: 200,
      data: new Uint8ClampedArray(200 * 200 * 4).fill(200),
    }
    const place = (into: Pixels, from: Pixels) => {
      const out = { ...into, data: into.data.slice() }
      for (let y = 0; y < from.height; y++)
        out.data.set(
          from.data.subarray(y * from.width * 4, (y + 1) * from.width * 4),
          ((80 + y) * into.width + 80) * 4,
        )
      return out
    }
    const whole = ssim(place(canvas, patch), place(canvas, boxBlur(patch)))
    const alone = ssim(patch, boxBlur(patch))
    // Flat windows are left out, so the damage weighs about as much as on the
    // patch alone. Averaged over every window it would read about 0.997.
    expect(Math.abs(whole - alone)).toBeLessThan(0.03)
    expect(whole).toBeLessThan(0.99)
  })

  it('still compares images that are flat all over', () => {
    const flat: Pixels = {
      width: 32,
      height: 32,
      data: new Uint8ClampedArray(32 * 32 * 4).map((_, i) => (i % 4 === 3 ? 255 : 90)),
    }
    expect(ssim(flat, flat)).toBeCloseTo(1, 6)
    expect(
      ssim(
        flat,
        map(flat, (v) => v + 40),
      ),
    ).toBeLessThan(0.99)
  })

  it('gives the same answer when one reference is reused for many candidates', () => {
    const reference = new SsimReference(toPlanes(original))
    const candidate = map(original, noise(10))
    expect(reference.compare(toPlanes(candidate))).toBeCloseTo(ssim(original, candidate), 10)
    expect(reference.compare(toPlanes(original))).toBeCloseTo(1, 6)
  })

  it('refuses images of different sizes or smaller than the window', () => {
    expect(() => ssim(original, texture(60, 48))).toThrow(RangeError)
    expect(() => ssim(texture(8, 8), texture(8, 8))).toThrow(RangeError)
  })

  it('weights add up to one', () => {
    expect(CHANNEL_WEIGHTS.reduce((a, b) => a + b, 0)).toBeCloseTo(1)
  })
})
