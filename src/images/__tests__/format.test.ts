import { describe, expect, it } from 'vitest'
import { formatBytes, formatChange, formatDuration, formatScore } from '../format'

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

describe('size changes', () => {
  it('shows savings with a real minus sign', () => {
    expect(formatChange(0.18, 'en')).toBe('−82%')
    expect(plain(formatChange(0.18, 'ru'))).toBe('−82 %')
  })

  it('shows growth with a plus', () => {
    expect(formatChange(1.12, 'en')).toBe('+12%')
  })

  it('shows no sign when nothing changed', () => {
    expect(formatChange(1, 'en')).toBe('0%')
    expect(formatChange(1.001, 'en')).toBe('0%')
  })
})

describe('durations', () => {
  it('uses milliseconds below a second and seconds above', () => {
    expect(plain(formatDuration(240, 'en'))).toBe('240 ms')
    expect(plain(formatDuration(1450, 'en'))).toBe('1.5 sec')
    expect(plain(formatDuration(2000, 'ru'))).toBe('2 с')
  })
})

describe('SSIM scores', () => {
  it('always shows three decimals, in the local style', () => {
    expect(formatScore(0.955, 'en')).toBe('0.955')
    expect(formatScore(0.93, 'ru')).toBe('0,930')
    expect(formatScore(0.99987, 'en')).toBe('1.000')
  })
})
