import { describe, expect, it } from 'vitest'
import {
  DEFAULT_WIDTHS,
  normalizeWidths,
  parseWidths,
  scaledHeight,
  variantWidths,
} from '../widths'

describe('widths', () => {
  it('reads a saved list, sorted, known widths only', () => {
    expect(parseWidths('1280,640')).toEqual([640, 1280])
    expect(parseWidths('640,999,abc,640')).toEqual([640])
  })

  it('falls back to the defaults for an empty or broken value', () => {
    expect(parseWidths(null)).toEqual(DEFAULT_WIDTHS)
    expect(parseWidths('1,2,3')).toEqual(DEFAULT_WIDTHS)
  })

  it('makes only copies smaller than the image', () => {
    expect(variantWidths([640, 1280, 1920], 1600)).toEqual([640, 1280])
    expect(variantWidths([640, 1280], 1280)).toEqual([640])
    expect(variantWidths([640, 1280], 500)).toEqual([])
  })

  it('ignores unknown widths', () => {
    expect(normalizeWidths([123, 640])).toEqual([640])
  })

  it('keeps the aspect ratio and never returns zero', () => {
    expect(scaledHeight(800, { width: 1600, height: 1067 })).toBe(534)
    expect(scaledHeight(480, { width: 10_000, height: 3 })).toBe(1)
  })
})
