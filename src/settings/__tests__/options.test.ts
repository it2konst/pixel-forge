import { describe, expect, it } from 'vitest'
import { DEFAULT_FORMATS, normalizeFormats, parseFormats, toggleFormat } from '../options'

describe('output formats', () => {
  it('keeps the canonical order and drops unknown or repeated formats', () => {
    expect(normalizeFormats(['png', 'avif', 'gif', 'avif'])).toEqual(['avif', 'png'])
  })

  it('reads a saved list', () => {
    expect(parseFormats('webp,jpeg')).toEqual(['webp', 'jpeg'])
    expect(parseFormats(' jpeg , avif ')).toEqual(['avif', 'jpeg'])
  })

  it('falls back to the defaults for an empty or broken value', () => {
    expect(parseFormats(null)).toEqual(DEFAULT_FORMATS)
    expect(parseFormats('')).toEqual(DEFAULT_FORMATS)
    expect(parseFormats('tiff,heic')).toEqual(DEFAULT_FORMATS)
  })

  it('turns formats on in the canonical order', () => {
    expect(toggleFormat(['webp'], 'avif')).toEqual(['avif', 'webp'])
    expect(toggleFormat(['avif', 'webp'], 'png')).toEqual(['avif', 'webp', 'png'])
  })

  it('turns formats off but never the last one', () => {
    expect(toggleFormat(['avif', 'webp'], 'avif')).toEqual(['webp'])
    expect(toggleFormat(['jpeg'], 'jpeg')).toEqual(['jpeg'])
  })
})
