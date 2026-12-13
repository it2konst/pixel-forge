const UNITS = ['byte', 'kilobyte', 'megabyte', 'gigabyte'] as const

/**
 * A file size for people: "840 KB", "12.4 MB" in English, "12,4 МБ" in
 * Russian. Decimal units (1 KB = 1000 bytes), the same as the unit names say
 * and the same as macOS shows.
 */
export function formatBytes(bytes: number, locale: string): string {
  let value = Math.max(0, bytes)
  let unit = 0
  while (value >= 1000 && unit < UNITS.length - 1) {
    value /= 1000
    unit++
  }
  // One decimal while the number is small, so 1.2 MB and 1.25 MB differ.
  const digits = unit === 0 || value >= 100 ? 0 : 1
  const text = new Intl.NumberFormat(locale, {
    style: 'unit',
    unit: UNITS[unit],
    unitDisplay: 'short',
    maximumFractionDigits: digits,
  }).format(value)
  // Keep "50 MB" on one line.
  return text.replace(/ /g, '\u00A0')
}

/**
 * How much a file changed, as a percentage: "−82%" for a result five times
 * smaller, "+12%" for one that grew. `ratio` is new size / old size.
 */
export function formatChange(ratio: number, locale: string): string {
  return new Intl.NumberFormat(locale, {
    style: 'percent',
    signDisplay: 'exceptZero',
    maximumFractionDigits: 0,
  })
    .format(ratio - 1)
    .replace('-', '−')
}

/** "0.98 s" or "240 ms". */
export function formatDuration(ms: number, locale: string): string {
  const seconds = ms >= 1000
  return new Intl.NumberFormat(locale, {
    style: 'unit',
    unit: seconds ? 'second' : 'millisecond',
    unitDisplay: 'short',
    maximumFractionDigits: seconds ? 1 : 0,
  })
    .format(seconds ? ms / 1000 : ms)
    .replace(/ /g, ' ')
}

/** An SSIM score with three decimals: "0.957", "0,957". */
export const formatScore = (score: number, locale: string): string =>
  new Intl.NumberFormat(locale, { minimumFractionDigits: 3, maximumFractionDigits: 3 }).format(
    score,
  )
