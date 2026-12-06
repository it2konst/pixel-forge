/**
 * Russian has three plural forms: 1 файл, 2 файла, 5 файлов (and 21 файл,
 * 12 файлов). Messages list them in that order, separated by `|`.
 */
export function russianPlural(choice: number, choicesLength: number): number {
  if (choicesLength < 3) return Math.abs(choice) === 1 ? 0 : 1
  const n = Math.abs(choice) % 100
  const last = n % 10
  if (n > 10 && n < 20) return 2
  if (last === 1) return 0
  if (last >= 2 && last <= 4) return 1
  return 2
}
