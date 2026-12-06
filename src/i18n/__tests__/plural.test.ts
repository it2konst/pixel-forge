import { describe, expect, it } from 'vitest'
import { russianPlural } from '../plural'

const form = (n: number) => russianPlural(n, 3)

describe('Russian plural forms', () => {
  it('uses the first form for 1, 21, 101 (файл)', () => {
    for (const n of [1, 21, 31, 101]) expect(form(n)).toBe(0)
  })

  it('uses the second form for 2 to 4 and 22 to 24 (файла)', () => {
    for (const n of [2, 3, 4, 22, 34, 102]) expect(form(n)).toBe(1)
  })

  it('uses the third form for 0, 5 to 20 and their kin (файлов)', () => {
    for (const n of [0, 5, 9, 11, 12, 14, 19, 20, 25, 111, 112]) expect(form(n)).toBe(2)
  })

  it('copes with messages that have only two forms', () => {
    expect(russianPlural(1, 2)).toBe(0)
    expect(russianPlural(5, 2)).toBe(1)
  })
})
