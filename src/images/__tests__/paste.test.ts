import { describe, expect, it } from 'vitest'
import { namePasted, pastedName } from '../paste'

const date = new Date(2026, 11, 20, 9, 5, 7)

describe('pasted images', () => {
  it('get a dated name by type', () => {
    expect(pastedName('image/png', date)).toBe('pasted-2026-12-20-090507.png')
    expect(pastedName('image/jpeg', date, 1)).toBe('pasted-2026-12-20-090507-2.jpg')
  })

  it('renames generic names and keeps real ones', () => {
    const files = [
      new File(['a'], 'image.png', { type: 'image/png' }),
      new File(['b'], '', { type: 'image/png' }),
      new File(['c'], 'holiday.jpg', { type: 'image/jpeg' }),
    ]
    expect(namePasted(files, date).map((f) => f.name)).toEqual([
      'pasted-2026-12-20-090507.png',
      'pasted-2026-12-20-090507-2.png',
      'holiday.jpg',
    ])
  })

  it('keeps the bytes and the type', async () => {
    const [renamed] = namePasted([new File(['abc'], 'image.png', { type: 'image/png' })], date)
    expect(renamed!.type).toBe('image/png')
    expect(await renamed!.text()).toBe('abc')
  })
})
