import type { Pixels } from '@/codecs/pixels'

/*
 * SSIM (structural similarity, Wang et al. 2004): how alike two images look
 * to a person, from 1 (identical) down. It compares local brightness,
 * contrast and structure in an 11 × 11 Gaussian window instead of raw pixel
 * differences, so it punishes blocks, blur and ringing and shrugs off
 * changes the eye does not notice.
 *
 * Three adjustments make it a better judge of compressed images:
 *
 * - Colour counts. Luma (Y) and both chroma planes (Cb, Cr) are measured
 *   and blended 80/10/10, so colour bleeding at edges lowers the score.
 *
 * - Chroma is compared at half resolution. The eye resolves colour detail
 *   far less finely than brightness, which is why AVIF, WebP and JPEG store
 *   colour at half size (4:2:0) in the first place. Compared pixel by pixel,
 *   that alone kept WebP below 0.96 on some photos at quality 95, a
 *   difference nobody can see.
 *
 * - Flat areas are left out. On screenshots and graphics most windows are
 *   flat colour, which every codec keeps perfectly, so they drowned out the
 *   damage around text and edges: JPEG at quality 26 passed as "visually
 *   lossless" on a UI screenshot. Only windows with some structure in the
 *   original's luma count. Photos are almost all structure, so their scores
 *   barely change.
 */

const WINDOW = 11
const SIGMA = 1.5
const C1 = (0.01 * 255) ** 2
const C2 = (0.03 * 255) ** 2

/**
 * Local variance below which a window counts as flat: a standard deviation
 * of 2 levels out of 255, invisible as texture.
 */
const FLAT_VARIANCE = 4

export const CHANNEL_WEIGHTS = [0.8, 0.1, 0.1] as const

const KERNEL = (() => {
  const half = (WINDOW - 1) / 2
  const k = Array.from({ length: WINDOW }, (_, i) =>
    Math.exp(-((i - half) ** 2) / (2 * SIGMA ** 2)),
  )
  const sum = k.reduce((a, b) => a + b, 0)
  return Float32Array.from(k, (v) => v / sum)
})()

export interface Plane {
  values: Float32Array
  width: number
  height: number
}

/** Y at full size, Cb and Cr at half size. */
export type Planes = [Plane, Plane, Plane]

/** Averages 2 × 2 blocks: how the eye, and 4:2:0 codecs, see colour. */
function half(plane: Plane): Plane {
  const width = plane.width >> 1
  const height = plane.height >> 1
  const values = new Float32Array(width * height)
  const src = plane.values
  const w = plane.width
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = 2 * y * w + 2 * x
      values[y * width + x] = (src[i]! + src[i + 1]! + src[i + w]! + src[i + w + 1]!) / 4
    }
  }
  return { values, width, height }
}

/**
 * RGBA to full-range YCbCr (BT.601). Transparent pixels are blended over
 * mid grey first, so errors in the alpha channel count too.
 */
export function toPlanes(image: Pixels): Planes {
  const { data, width, height } = image
  const n = width * height
  const y = new Float32Array(n)
  const cb = new Float32Array(n)
  const cr = new Float32Array(n)
  for (let i = 0, p = 0; i < n; i++, p += 4) {
    const a = data[p + 3]! / 255
    const grey = 128 * (1 - a)
    const r = data[p]! * a + grey
    const g = data[p + 1]! * a + grey
    const b = data[p + 2]! * a + grey
    y[i] = 0.299 * r + 0.587 * g + 0.114 * b
    cb[i] = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b
    cr[i] = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b
  }
  return [
    { values: y, width, height },
    half({ values: cb, width, height }),
    half({ values: cr, width, height }),
  ]
}

/**
 * Gaussian blur keeping only "valid" positions, where the whole window fits:
 * no guessing beyond the edges. Output is (width − 10) × (height − 10).
 */
function blur(src: Float32Array, width: number, height: number): Float32Array {
  const ow = width - WINDOW + 1
  const oh = height - WINDOW + 1
  const rows = new Float32Array(ow * height)
  for (let y = 0; y < height; y++) {
    const row = y * width
    for (let x = 0; x < ow; x++) {
      let sum = 0
      for (let k = 0; k < WINDOW; k++) sum += src[row + x + k]! * KERNEL[k]!
      rows[y * ow + x] = sum
    }
  }
  const out = new Float32Array(ow * oh)
  for (let y = 0; y < oh; y++) {
    for (let x = 0; x < ow; x++) {
      let sum = 0
      for (let k = 0; k < WINDOW; k++) sum += rows[(y + k) * ow + x]! * KERNEL[k]!
      out[y * ow + x] = sum
    }
  }
  return out
}

const squares = (a: Float32Array) => a.map((v) => v * v)

/** What SSIM needs from the reference plane, computed once and reused for every candidate. */
interface ChannelStats {
  plane: Plane
  mean: Float32Array
  /** Local variance: blur(x²) − mean². */
  variance: Float32Array
  /** 1 where a window counts (see the mask in SsimReference). */
  mask: Uint8Array
}

/**
 * Windows with structure in the luma plane. A chroma window at half size
 * looks up the luma window with the same centre. If nothing has structure,
 * every window counts.
 */
function masks(luma: Plane, lumaVariance: Float32Array, chroma: Plane): [Uint8Array, Uint8Array] {
  const lw = luma.width - WINDOW + 1
  const lh = luma.height - WINDOW + 1
  const flat = lumaVariance.every((v) => v <= FLAT_VARIANCE)
  const lumaMask = Uint8Array.from(lumaVariance, (v) => (flat || v > FLAT_VARIANCE ? 1 : 0))

  const cw = chroma.width - WINDOW + 1
  const ch = chroma.height - WINDOW + 1
  const chromaMask = new Uint8Array(Math.max(0, cw * ch))
  // Chroma window (x, y) covers luma pixels from 2x to 2x + 21, centred on
  // 2x + 11; the luma window with that centre starts at 2x + 6.
  const offset = (WINDOW + 1) / 2
  for (let y = 0; y < ch; y++) {
    const ly = Math.min(lh - 1, 2 * y + offset)
    for (let x = 0; x < cw; x++) {
      const lx = Math.min(lw - 1, 2 * x + offset)
      chromaMask[y * cw + x] = lumaMask[ly * lw + lx]!
    }
  }
  if (!chromaMask.some(Boolean)) chromaMask.fill(1)
  return [lumaMask, chromaMask]
}

/**
 * The original, prepared for comparing many compressed candidates against
 * it: half the work of each SSIM depends only on the original.
 */
export class SsimReference {
  readonly width: number
  readonly height: number
  private readonly stats: ChannelStats[]

  constructor(planes: Planes) {
    const [luma, chroma] = planes
    // Chroma is half size and needs a whole window too.
    if (chroma.width < WINDOW || chroma.height < WINDOW) {
      throw new RangeError(`SSIM needs at least ${WINDOW * 2} × ${WINDOW * 2} pixels`)
    }
    this.width = luma.width
    this.height = luma.height
    const partial = planes.map((plane) => {
      const mean = blur(plane.values, plane.width, plane.height)
      const meanSq = blur(squares(plane.values), plane.width, plane.height)
      return { plane, mean, variance: meanSq.map((v, i) => v - mean[i]! ** 2) }
    })
    const [lumaMask, chromaMask] = masks(luma, partial[0]!.variance, chroma)
    this.stats = partial.map((stats, i) => ({ ...stats, mask: i === 0 ? lumaMask : chromaMask }))
  }

  /** Mean SSIM of one plane against the candidate's same plane, over the masked windows. */
  private channel(index: number, other: Plane): number {
    const { plane, mean: muX, variance: varX, mask } = this.stats[index]!
    const { width, height } = plane
    const values = plane.values
    const muY = blur(other.values, width, height)
    const meanYY = blur(squares(other.values), width, height)
    const meanXY = blur(
      values.map((v, i) => v * other.values[i]!),
      width,
      height,
    )
    let total = 0
    let count = 0
    for (let i = 0; i < muY.length; i++) {
      if (!mask[i]) continue
      count++
      const mx = muX[i]!
      const my = muY[i]!
      const varY = meanYY[i]! - my * my
      const cov = meanXY[i]! - mx * my
      total +=
        ((2 * mx * my + C1) * (2 * cov + C2)) / ((mx * mx + my * my + C1) * (varX[i]! + varY + C2))
    }
    return total / count
  }

  /** Weighted SSIM of a candidate the same size as the reference. */
  compare(candidate: Planes): number {
    if (candidate[0].width !== this.width || candidate[0].height !== this.height) {
      throw new RangeError('SSIM compares images of the same size')
    }
    return CHANNEL_WEIGHTS.reduce(
      (sum, weight, i) => sum + weight * this.channel(i, candidate[i]!),
      0,
    )
  }
}

/** One-off SSIM of two images. */
export const ssim = (a: Pixels, b: Pixels): number =>
  new SsimReference(toPlanes(a)).compare(toPlanes(b))
