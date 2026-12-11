/** Pixels in the shape the codecs take: RGBA, 8 bits per channel, not premultiplied. */
export interface Pixels {
  data: Uint8ClampedArray
  width: number
  height: number
}

/** Decoding stops above this; AVIF in WebAssembly runs out of memory well before 100 MP. */
export const MAX_PIXELS = 40_000_000

export const hasTransparency = (image: Pixels): boolean => {
  const { data } = image
  for (let i = 3; i < data.length; i += 4) if (data[i] !== 255) return true
  return false
}

/**
 * JPEG has no alpha channel. Encoders drop it, so transparent areas turn
 * black (their RGB is usually 0). Blend onto white instead, like most image
 * editors do when saving a JPEG. Returns the same object when nothing is
 * transparent.
 */
export function flattenOnWhite(image: Pixels): Pixels {
  if (!hasTransparency(image)) return image
  const src = image.data
  const out = new Uint8ClampedArray(src.length)
  for (let i = 0; i < src.length; i += 4) {
    const a = src[i + 3]! / 255
    const white = 255 * (1 - a)
    out[i] = src[i]! * a + white
    out[i + 1] = src[i + 1]! * a + white
    out[i + 2] = src[i + 2]! * a + white
    out[i + 3] = 255
  }
  // Fields spelled out: on a real ImageData they are getters, which a
  // spread would not copy.
  return { data: out, width: image.width, height: image.height }
}
