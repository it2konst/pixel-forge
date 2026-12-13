import { describe, expect, it } from 'vitest'
import type { Pixels } from '@/codecs/pixels'
import { TILE, buildSample, sampleRects } from '../sample'

/** Every pixel's red and green hold its own x and y, so copies can be traced. */
function coordinates(width: number, height: number): Pixels {
  const data = new Uint8ClampedArray(width * height * 4)
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) data.set([x % 256, y % 256, 0, 255], (y * width + x) * 4)
  return { data, width, height }
}

describe('sample', () => {
  it('uses small images whole', () => {
    expect(sampleRects(600, 400)).toEqual([{ x: 0, y: 0, width: 600, height: 400 }])
    const image = coordinates(40, 30)
    expect(buildSample(image, sampleRects(40, 30))).toBe(image)
  })

  it('takes four full-resolution tiles from large images', () => {
    const rects = sampleRects(4000, 3000)
    expect(rects).toHaveLength(4)
    for (const r of rects) {
      expect([r.width, r.height]).toEqual([TILE, TILE])
      expect(r.x).toBeGreaterThanOrEqual(0)
      expect(r.y).toBeGreaterThanOrEqual(0)
      expect(r.x + r.width).toBeLessThanOrEqual(4000)
      expect(r.y + r.height).toBeLessThanOrEqual(3000)
    }
  })

  it('never overlaps tiles, even on a long thin image', () => {
    const rects = sampleRects(3000, 500)
    for (const a of rects)
      for (const b of rects)
        if (a !== b) {
          const apart =
            a.x + a.width <= b.x ||
            b.x + b.width <= a.x ||
            a.y + a.height <= b.y ||
            b.y + b.height <= a.y
          expect(apart).toBe(true)
        }
  })

  it('copies the exact pixels into a 2 × 2 grid', () => {
    const image = coordinates(1000, 900)
    const rects = sampleRects(1000, 900)
    const sample = buildSample(image, rects)
    expect([sample.width, sample.height]).toEqual([TILE * 2, TILE * 2])
    // Top-left pixel of the bottom-right tile comes from the last rect's corner.
    const last = rects[3]!
    const i = (TILE * sample.width + TILE) * 4
    expect([sample.data[i], sample.data[i + 1]]).toEqual([last.x % 256, last.y % 256])
  })
})
