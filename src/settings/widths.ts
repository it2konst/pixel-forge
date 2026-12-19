/**
 * Widths offered for responsive images, in CSS pixels of the file. They
 * cover the usual layout widths at 1× and 2× (a 640-pixel column on a
 * phone, 1280 for that column on a 2× screen, and so on).
 */
export const WIDTH_OPTIONS = [480, 640, 800, 1024, 1280, 1600, 1920, 2560] as const

export const DEFAULT_WIDTHS: readonly number[] = [640, 1280]

const isWidthOption = (value: number) => (WIDTH_OPTIONS as readonly number[]).includes(value)

/** Known widths only, ascending, no repeats. */
export const normalizeWidths = (widths: readonly number[]): number[] =>
  WIDTH_OPTIONS.filter((w) => widths.includes(w))

/** Reads a saved list such as "640,1280". Anything unusable gives the defaults. */
export function parseWidths(raw: string | null | undefined): number[] {
  const widths = normalizeWidths(
    (raw ?? '')
      .split(',')
      .map(Number)
      .filter((w) => Number.isInteger(w) && isWidthOption(w)),
  )
  return widths.length ? widths : [...DEFAULT_WIDTHS]
}

/**
 * The smaller copies to make of an image: every chosen width below the
 * image's own. The image itself is always kept at full size as the largest
 * candidate, and nothing is ever enlarged.
 */
export const variantWidths = (widths: readonly number[], imageWidth: number): number[] =>
  normalizeWidths(widths).filter((w) => w < imageWidth)

/** Height for a width, keeping the aspect ratio; never zero. */
export const scaledHeight = (width: number, image: { width: number; height: number }) =>
  Math.max(1, Math.round((image.height * width) / image.width))
