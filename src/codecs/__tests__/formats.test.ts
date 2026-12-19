import { describe, expect, it } from 'vitest'
import { outputName, variantName } from '../formats'
import { PRESETS, qualityFor } from '../presets'

describe('output names', () => {
  it('swaps the extension', () => {
    expect(outputName('photo.jpeg', 'avif')).toBe('photo.avif')
    expect(outputName('photo.png', 'jpeg')).toBe('photo.jpg')
    expect(outputName('my.holiday.photo.webp', 'png')).toBe('my.holiday.photo.png')
  })

  it('adds one when the name has none', () => {
    expect(outputName('scan', 'webp')).toBe('scan.webp')
  })

  it('keeps names that start with a dot', () => {
    expect(outputName('.hidden', 'avif')).toBe('.hidden.avif')
  })
})

describe('names of smaller copies', () => {
  it('add the width the way srcset writes it', () => {
    expect(variantName('photo.jpeg', 'avif', 640)).toBe('photo-640w.avif')
    expect(variantName('my.trip.png', 'jpeg', 1280)).toBe('my.trip-1280w.jpg')
  })
})

describe('quality presets', () => {
  it('gives each lossy format its own scale', () => {
    expect(qualityFor('avif', 'balanced', 75)).toBe(PRESETS.avif.balanced)
    expect(qualityFor('webp', 'high', 75)).toBe(PRESETS.webp.high)
    expect(qualityFor('jpeg', 'small', 75)).toBe(PRESETS.jpeg.small)
  })

  it('goes down from high to small in every format', () => {
    for (const preset of Object.values(PRESETS)) {
      expect(preset.high).toBeGreaterThan(preset.balanced)
      expect(preset.balanced).toBeGreaterThan(preset.small)
    }
  })

  it('uses the manual number as is', () => {
    expect(qualityFor('avif', 'manual', 33)).toBe(33)
    expect(qualityFor('jpeg', 'manual', 90)).toBe(90)
  })

  it('has no quality for PNG', () => {
    expect(qualityFor('png', 'balanced', 75)).toBeNull()
    expect(qualityFor('png', 'manual', 75)).toBeNull()
  })
})
