/** Formats pixel-forge can write. Order here is the order shown and saved. */
export const OUTPUT_FORMATS = ['avif', 'webp', 'jpeg', 'png'] as const
export type OutputFormat = (typeof OUTPUT_FORMATS)[number]

/** AVIF for the smallest files plus WebP as the fallback: what most sites ship. */
export const DEFAULT_FORMATS: readonly OutputFormat[] = ['avif', 'webp']

/**
 * How the quality is chosen. The first three are targets: pixel-forge will
 * search for the smallest file that still meets them. `manual` passes the
 * number straight to the encoder.
 */
export const QUALITY_TARGETS = ['high', 'balanced', 'small', 'manual'] as const
export type QualityTarget = (typeof QUALITY_TARGETS)[number]

export const DEFAULT_TARGET: QualityTarget = 'balanced'
export const DEFAULT_MANUAL_QUALITY = 75

export const isOutputFormat = (value: unknown): value is OutputFormat =>
  OUTPUT_FORMATS.includes(value as OutputFormat)

/** Puts formats in the canonical order and drops unknown or repeated ones. */
export const normalizeFormats = (formats: readonly unknown[]): OutputFormat[] =>
  OUTPUT_FORMATS.filter((format) => formats.includes(format))

/** Reads a saved list such as "avif,webp". Anything unusable gives the defaults. */
export function parseFormats(raw: string | null | undefined): OutputFormat[] {
  const formats = normalizeFormats((raw ?? '').split(',').map((part) => part.trim()))
  return formats.length ? formats : [...DEFAULT_FORMATS]
}

/** Turns a format on or off, but never leaves the list empty. */
export function toggleFormat(
  formats: readonly OutputFormat[],
  format: OutputFormat,
): OutputFormat[] {
  if (!formats.includes(format)) return normalizeFormats([...formats, format])
  const rest = formats.filter((f) => f !== format)
  return rest.length ? rest : [...formats]
}
