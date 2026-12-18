import { describe, expect, it } from 'vitest'
import { EXPECTED_PROBES, batchProgress, itemProgress } from '../progress'

const result = { format: 'avif' } as never
type Item = Parameters<typeof itemProgress>[0]
const item = (patch: Partial<Item>): Item => ({ status: 'working', results: [], ...patch })

describe('progress of one image', () => {
  it('is 0 while waiting and 1 when finished, with or without an error', () => {
    expect(itemProgress(item({ status: 'waiting' }))).toBe(0)
    expect(itemProgress(item({ status: 'done' }))).toBe(1)
    expect(itemProgress(item({ status: 'error' }))).toBe(1)
  })

  it('counts finished formats in full', () => {
    expect(itemProgress(item({ jobCount: 4, results: [result, result] }))).toBe(0.5)
  })

  it('moves forward with each probe but never reaches the next format by itself', () => {
    const steps = Array.from({ length: 20 }, (_, probeCount) =>
      itemProgress(item({ jobCount: 2, encoding: 'avif', probeCount })),
    )
    for (let i = 1; i < steps.length; i++) expect(steps[i]).toBeGreaterThanOrEqual(steps[i - 1]!)
    expect(steps.at(-1)).toBeLessThan(0.5)
    expect(steps[EXPECTED_PROBES]).toBeGreaterThan(0.4)
  })
})

describe('progress of the batch', () => {
  it('counts finished and working images and averages the rest', () => {
    const progress = batchProgress([
      item({ status: 'done' }),
      item({ status: 'error' }),
      item({ status: 'working', jobCount: 2, results: [result] }),
      item({ status: 'waiting' }),
    ])
    expect(progress).toEqual({ total: 4, finished: 2, working: 1, fraction: (1 + 1 + 0.5 + 0) / 4 })
  })

  it('is empty without images', () => {
    expect(batchProgress([])).toEqual({ total: 0, finished: 0, working: 0, fraction: 0 })
  })
})
