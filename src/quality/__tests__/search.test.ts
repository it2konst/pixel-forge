import { describe, expect, it } from 'vitest'
import { searchQuality } from '../search'

/** A fake codec whose score rises with quality and passes 0.98 from `threshold` up. */
const steady = (threshold: number) => async (q: number) =>
  q >= threshold ? 0.98 + q / 10_000 : 0.9

describe('quality search', () => {
  it('finds the lowest passing quality', async () => {
    for (const threshold of [1, 2, 37, 50, 99, 100]) {
      const result = await searchQuality({
        min: 1,
        max: 100,
        start: 60,
        target: 0.98,
        probe: steady(threshold),
      })
      expect(result.quality, `threshold ${threshold}`).toBe(threshold)
    }
  })

  it('needs few probes', async () => {
    const result = await searchQuality({
      min: 1,
      max: 100,
      start: 60,
      target: 0.98,
      probe: steady(43),
    })
    // log2(100) is under 7; one more for the first guess.
    expect(result.probes.length).toBeLessThanOrEqual(8)
  })

  it('needs even fewer with a good first guess and a looser tolerance', async () => {
    const result = await searchQuality({
      min: 20,
      max: 90,
      start: 55,
      target: 0.98,
      tolerance: 2,
      probe: steady(54),
    })
    expect(result.quality - 54).toBeLessThanOrEqual(1)
    expect(result.probes.length).toBeLessThanOrEqual(6)
  })

  it('never probes the same quality twice', async () => {
    const result = await searchQuality({
      min: 1,
      max: 100,
      start: 100,
      target: 0.98,
      probe: steady(100),
    })
    const qualities = result.probes.map((p) => p.quality)
    expect(new Set(qualities).size).toBe(qualities.length)
  })

  it('returns the top of the range when nothing passes', async () => {
    const result = await searchQuality({
      min: 10,
      max: 90,
      start: 50,
      target: 0.99,
      probe: async () => 0.5,
    })
    expect(result).toMatchObject({ quality: 90, score: 0.5 })
  })

  it('returns the bottom when everything passes', async () => {
    const result = await searchQuality({
      min: 10,
      max: 90,
      start: 50,
      target: 0.5,
      probe: async () => 0.99,
    })
    expect(result.quality).toBe(10)
  })

  it('answers with a quality it actually measured as passing, despite bumps', async () => {
    // Passes from 40 up, except a dip at 45 and 46.
    const bumpy = async (q: number) => (q >= 40 && q !== 45 && q !== 46 ? 0.985 : 0.97)
    const result = await searchQuality({ min: 1, max: 100, start: 45, target: 0.98, probe: bumpy })
    expect(result.score).toBeGreaterThanOrEqual(0.98)
    expect(result.probes).toContainEqual({ quality: result.quality, score: result.score })
  })

  it('finds the exact answer on a smooth curve, like real photos give', async () => {
    // Shaped like AVIF on a photo: steep at low quality, flattening out.
    const smooth = async (q: number) => 1 - 0.25 * Math.exp(-q / 28)
    // The exact answer for 0.955 is the lowest q with score >= target.
    const exact = Math.ceil(-28 * Math.log((1 - 0.955) / 0.25))
    const result = await searchQuality({
      min: 25,
      max: 95,
      start: 55,
      target: 0.955,
      probe: smooth,
    })
    expect(result.quality).toBe(exact)
    expect(result.probes.length).toBeLessThanOrEqual(8)
  })

  it('reports each probe as it goes', async () => {
    const seen: number[] = []
    const result = await searchQuality({
      min: 1,
      max: 100,
      start: 50,
      target: 0.98,
      probe: steady(30),
      onProbe: (q) => seen.push(q),
    })
    expect(seen).toEqual(result.probes.map((p) => p.quality))
  })

  it('keeps a first guess outside the range inside it', async () => {
    const tried: number[] = []
    await searchQuality({
      min: 20,
      max: 80,
      start: 300,
      target: 0.98,
      probe: async (q) => (tried.push(q), steady(50)(q)),
    })
    expect(tried[0]).toBe(80)
    expect(Math.min(...tried)).toBeGreaterThanOrEqual(20)
  })
})
