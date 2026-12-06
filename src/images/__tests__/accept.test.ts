import { describe, expect, it } from 'vitest'
import { MAX_FILE_BYTES, fileKey, inputFormat, sortIncoming, type FileInfo } from '../accept'

const file = (name: string, type: string, size = 1000, lastModified = 1): FileInfo => ({
  name,
  type,
  size,
  lastModified,
})

describe('input formats', () => {
  it('names formats by MIME type', () => {
    expect(inputFormat(file('a.jpg', 'image/jpeg'))).toBe('JPEG')
    expect(inputFormat(file('a', 'image/png'))).toBe('PNG')
    expect(inputFormat(file('a', 'image/avif'))).toBe('AVIF')
    expect(inputFormat(file('a', 'IMAGE/WEBP'))).toBe('WebP')
  })

  it('falls back to the extension only when there is no type', () => {
    expect(inputFormat(file('photo.JPEG', ''))).toBe('JPEG')
    expect(inputFormat(file('scan.bmp', ''))).toBe('BMP')
    expect(inputFormat(file('notes.txt', ''))).toBeNull()
    expect(inputFormat(file('noextension', ''))).toBeNull()
  })

  it('trusts a known wrong type over the extension', () => {
    expect(inputFormat(file('fake.jpg', 'text/plain'))).toBeNull()
  })

  it('refuses formats it cannot encode from', () => {
    expect(inputFormat(file('a.tiff', 'image/tiff'))).toBeNull()
    expect(inputFormat(file('a.heic', 'image/heic'))).toBeNull()
  })
})

describe('sorting incoming files', () => {
  it('accepts images and counts the rest by reason', () => {
    const { accepted, skipped } = sortIncoming(
      [
        file('a.jpg', 'image/jpeg'),
        file('icon.svg', 'image/svg+xml'),
        file('logo.SVG', ''),
        file('notes.txt', 'text/plain'),
        file('huge.png', 'image/png', MAX_FILE_BYTES + 1),
        file('b.png', 'image/png', MAX_FILE_BYTES),
      ],
      new Set(),
    )
    expect(accepted.map((f) => f.name)).toEqual(['a.jpg', 'b.png'])
    expect(skipped).toEqual({ svg: 2, type: 1, size: 1, duplicate: 0 })
  })

  it('skips files already in the list and repeats within one batch', () => {
    const a = file('a.jpg', 'image/jpeg', 10, 5)
    const known = new Set([fileKey(a)])
    const { accepted, skipped } = sortIncoming(
      [a, file('b.jpg', 'image/jpeg'), file('b.jpg', 'image/jpeg')],
      known,
    )
    expect(accepted.map((f) => f.name)).toEqual(['b.jpg'])
    expect(skipped.duplicate).toBe(2)
  })

  it('treats a changed file with the same name as a new one', () => {
    const before = file('a.jpg', 'image/jpeg', 10, 5)
    const after = file('a.jpg', 'image/jpeg', 12, 6)
    const { accepted } = sortIncoming([after], new Set([fileKey(before)]))
    expect(accepted).toEqual([after])
  })

  it('does not change the list of known files', () => {
    const known = new Set<string>()
    sortIncoming([file('a.jpg', 'image/jpeg')], known)
    expect(known.size).toBe(0)
  })
})
