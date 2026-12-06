import { describe, expect, it } from 'vitest'
import { isIntIn, isOneOf } from '../persisted'

describe('stored setting checks', () => {
  it('accepts whole numbers in range', () => {
    const quality = isIntIn(1, 100)
    expect(quality(1)).toBe(true)
    expect(quality(100)).toBe(true)
    expect(quality(0)).toBe(false)
    expect(quality(101)).toBe(false)
    expect(quality(75.5)).toBe(false)
    expect(quality(Number.NaN)).toBe(false)
    expect(quality('75')).toBe(false)
  })

  it('accepts only listed options', () => {
    const target = isOneOf(['high', 'balanced', 'small', 'manual'] as const)
    expect(target('balanced')).toBe(true)
    expect(target('ultra')).toBe(false)
    expect(target(null)).toBe(false)
  })
})
