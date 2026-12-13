import type { Pixels } from '@/codecs/pixels'

export interface Rect {
  x: number
  y: number
  width: number
  height: number
}

/** Side of one sample tile, in pixels. */
export const TILE = 384

/**
 * Where to take the sample that the quality search encodes over and over.
 *
 * Small images are used whole. From larger ones, four tiles are cut at full
 * resolution, one from the middle of each quadrant, and set side by side.
 * A scaled-down copy would be cheaper to make but would mislead: shrinking
 * an image changes its detail, and the encoder would then behave differently
 * from how it behaves on the real thing.
 */
export function sampleRects(width: number, height: number, tile = TILE): Rect[] {
  if (width <= tile * 2 && height <= tile * 2) return [{ x: 0, y: 0, width, height }]
  const w = Math.min(tile, Math.floor(width / 2))
  const h = Math.min(tile, Math.floor(height / 2))
  // Centres of the four quadrants, so the tiles never overlap.
  const xs = [width / 4, (width * 3) / 4].map((c) => Math.round(c - w / 2))
  const ys = [height / 4, (height * 3) / 4].map((c) => Math.round(c - h / 2))
  return ys.flatMap((y) => xs.map((x) => ({ x, y, width: w, height: h })))
}

/** Copies the rects into one image: a single rect as is, four as a 2 × 2 grid. */
export function buildSample(image: Pixels, rects: readonly Rect[]): Pixels {
  const first = rects[0]!
  if (rects.length === 1 && first.width === image.width && first.height === image.height) {
    return image
  }
  const columns = rects.length === 1 ? 1 : 2
  const rowsCount = Math.ceil(rects.length / columns)
  const width = first.width * columns
  const height = first.height * rowsCount
  const data = new Uint8ClampedArray(width * height * 4)
  rects.forEach((rect, index) => {
    const ox = (index % columns) * first.width
    const oy = Math.floor(index / columns) * first.height
    for (let row = 0; row < rect.height; row++) {
      const from = ((rect.y + row) * image.width + rect.x) * 4
      data.set(image.data.subarray(from, from + rect.width * 4), ((oy + row) * width + ox) * 4)
    }
  })
  return { data, width, height }
}
