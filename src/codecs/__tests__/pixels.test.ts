import { describe, expect, it } from 'vitest'
import { flattenOnWhite, hasTransparency, type Pixels } from '../pixels'

const pixels = (...rgba: number[]): Pixels => ({
  data: new Uint8ClampedArray(rgba),
  width: rgba.length / 4,
  height: 1,
})

describe('transparency', () => {
  it('spots any pixel that is not fully opaque', () => {
    expect(hasTransparency(pixels(1, 2, 3, 255, 4, 5, 6, 255))).toBe(false)
    expect(hasTransparency(pixels(1, 2, 3, 255, 4, 5, 6, 254))).toBe(true)
  })
})

describe('flattening for JPEG', () => {
  it('returns opaque images untouched', () => {
    const image = pixels(10, 20, 30, 255)
    expect(flattenOnWhite(image)).toBe(image)
  })

  it('turns transparent pixels white, not black', () => {
    expect([...flattenOnWhite(pixels(0, 0, 0, 0)).data]).toEqual([255, 255, 255, 255])
  })

  it('blends semi-transparent pixels with white', () => {
    // 50% black over white is mid grey; 50% red keeps full red.
    const out = flattenOnWhite(pixels(0, 0, 0, 128, 255, 0, 0, 128)).data
    expect([...out]).toEqual([127, 127, 127, 255, 255, 127, 127, 255])
  })

  it('keeps the size of a real ImageData, whose fields are getters', () => {
    class GetterImage {
      #data = new Uint8ClampedArray([0, 0, 0, 0, 0, 0, 0, 0])
      get data() {
        return this.#data
      }
      get width() {
        return 2
      }
      get height() {
        return 1
      }
    }
    const out = flattenOnWhite(new GetterImage())
    expect([out.width, out.height]).toEqual([2, 1])
  })

  it('leaves the original pixels alone', () => {
    const image = pixels(0, 0, 0, 0)
    flattenOnWhite(image)
    expect([...image.data]).toEqual([0, 0, 0, 0])
  })
})
