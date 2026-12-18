import { describe, expect, it } from 'vitest'
import { totals } from '../totals'

type Format = 'avif' | 'webp' | 'jpeg' | 'png'
const done = (size: number, results: [Format, number][]) => ({
  status: 'done' as const,
  size,
  results: results.map(([format, bytes]) => ({ format, size: bytes })) as never,
})

describe('totals', () => {
  it('adds up the originals and the smallest result of each image', () => {
    const t = totals([
      done(1000, [
        ['avif', 100],
        ['webp', 150],
      ]),
      done(2000, [
        ['avif', 300],
        ['webp', 250],
      ]),
    ])
    expect(t).toMatchObject({ images: 2, original: 3000, best: 100 + 250 })
  })

  it('totals each format in the usual order, with how many images have it', () => {
    const t = totals([
      done(1000, [
        ['webp', 150],
        ['avif', 100],
      ]),
      done(2000, [['webp', 250]]),
    ])
    expect(t.byFormat).toEqual([
      { format: 'avif', bytes: 100, images: 1 },
      { format: 'webp', bytes: 400, images: 2 },
    ])
  })

  it('leaves out images that are not finished or have no results', () => {
    const t = totals([
      { status: 'waiting', size: 500, results: [] },
      { status: 'error', size: 700, results: [] },
      { status: 'working', size: 900, results: [{ format: 'avif', size: 10 }] as never },
    ])
    expect(t).toEqual({ images: 0, original: 0, best: 0, byFormat: [] })
  })
})
