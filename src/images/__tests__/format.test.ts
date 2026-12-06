import { describe, expect, it } from 'vitest'
import { formatBytes } from '../format'

const NBSP = ' '
const plain = (text: string) => text.replaceAll(NBSP, ' ')

describe('file sizes', () => {
  it('picks a unit with decimal steps', () => {
    expect(plain(formatBytes(0, 'en'))).toBe('0 byte')
    expect(plain(formatBytes(999, 'en'))).toBe('999 byte')
    expect(plain(formatBytes(1000, 'en'))).toBe('1 kB')
    expect(plain(formatBytes(46_630, 'en'))).toBe('46.6 kB')
    expect(plain(formatBytes(50_000_000, 'en'))).toBe('50 MB')
    expect(plain(formatBytes(3_200_000_000, 'en'))).toBe('3.2 GB')
  })

  it('drops the decimal from three-digit numbers', () => {
    expect(plain(formatBytes(123_456, 'en'))).toBe('123 kB')
  })

  it('follows the language', () => {
    expect(plain(formatBytes(12_400_000, 'ru'))).toBe('12,4 МБ')
  })

  it('never breaks the line between the number and the unit', () => {
    expect(formatBytes(50_000_000, 'ru')).not.toMatch(/ /)
    expect(formatBytes(50_000_000, 'ru')).toContain(NBSP)
  })

  it('treats negative sizes as zero', () => {
    expect(plain(formatBytes(-5, 'en'))).toBe('0 byte')
  })
})
