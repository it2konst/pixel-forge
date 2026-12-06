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
