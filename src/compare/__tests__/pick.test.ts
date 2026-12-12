import { describe, expect, it } from 'vitest'
import { neighbour, pickResult } from '../pick'

const results = [
  { format: 'avif' as const, size: 30 },
  { format: 'webp' as const, size: 20 },
  { format: 'jpeg' as const, size: 50 },
]

describe('picking the version to show', () => {
  it('keeps the format asked for', () => {
    expect(pickResult(results, 'jpeg')?.format).toBe('jpeg')
  })

  it('falls back to the smallest', () => {
    expect(pickResult(results, null)?.format).toBe('webp')
    expect(pickResult(results, 'png')?.format).toBe('webp')
  })

  it('has nothing to show without results', () => {
    expect(pickResult([], 'avif')).toBeUndefined()
  })
})

describe('neighbours', () => {
  it('steps forward and back', () => {
    expect(neighbour([1, 2, 3], 2, 1)).toBe(3)
    expect(neighbour([1, 2, 3], 2, -1)).toBe(1)
  })

  it('wraps around at both ends', () => {
    expect(neighbour([1, 2, 3], 3, 1)).toBe(1)
    expect(neighbour([1, 2, 3], 1, -1)).toBe(3)
  })

  it('stays put with a single item and gives nothing for none', () => {
    expect(neighbour([7], 7, 1)).toBe(7)
    expect(neighbour([], 7, 1)).toBeUndefined()
  })
})
