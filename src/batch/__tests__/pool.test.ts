import { describe, expect, it } from 'vitest'
import { MAX_WORKERS, poolSize } from '../pool'

describe('pool size', () => {
  it('leaves one core for the page', () => {
    expect(poolSize(4)).toBe(3)
    expect(poolSize(2)).toBe(1)
  })

  it('never goes below one', () => {
    expect(poolSize(1)).toBe(1)
    expect(poolSize(0)).toBe(1)
  })

  it('assumes two cores when the browser does not say', () => {
    expect(poolSize(undefined)).toBe(1)
  })

  it('stops at the maximum on big machines', () => {
    expect(poolSize(16)).toBe(MAX_WORKERS)
    expect(poolSize(16, 32)).toBe(MAX_WORKERS)
  })

  it('uses fewer workers on devices with little memory', () => {
    expect(poolSize(8, 2)).toBe(1)
    expect(poolSize(8, 4)).toBe(2)
    expect(poolSize(8, 8)).toBe(MAX_WORKERS)
  })
})
