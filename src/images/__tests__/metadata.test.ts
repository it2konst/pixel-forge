import { describe, expect, it } from 'vitest'
import { hasMetadata, readMetadata } from '../metadata'

/** Builds the TIFF block of an EXIF segment, in either byte order. */
function tiff(
  fields: { make?: string; model?: string; orientation?: number; date?: string; gps?: boolean },
  little = true,
): Uint8Array {
  const out: number[] = []
  const u16 = (v: number) => (little ? out.push(v & 255, v >> 8) : out.push(v >> 8, v & 255))
  const u32 = (v: number) =>
    little
      ? out.push(v & 255, (v >> 8) & 255, (v >> 16) & 255, v >>> 24)
      : out.push(v >>> 24, (v >> 16) & 255, (v >> 8) & 255, v & 255)
  const strings: { at: number; text: string }[] = []
  const data: number[] = []
  // Text goes into a data area after all IFDs; offsets are patched at the end.
  const entries0: [number, number, number, number | string][] = []
  if (fields.make) entries0.push([0x010f, 2, fields.make.length + 1, fields.make])
  if (fields.model) entries0.push([0x0110, 2, fields.model.length + 1, fields.model])
  if (fields.orientation) entries0.push([0x0112, 3, 1, fields.orientation])
  const exifEntries: typeof entries0 = fields.date ? [[0x9003, 2, 20, fields.date]] : []
  const gpsEntries: typeof entries0 = fields.gps
    ? [
        [0x0002, 5, 3, 0],
        [0x0004, 5, 3, 0],
      ]
    : []
  if (exifEntries.length) entries0.push([0x8769, 4, 1, -1])
  if (gpsEntries.length) entries0.push([0x8825, 4, 1, -2])

  const ifdSize = (n: number) => 2 + n * 12 + 4
  const ifd0At = 8
  const exifAt = ifd0At + ifdSize(entries0.length)
  const gpsAt = exifAt + (exifEntries.length ? ifdSize(exifEntries.length) : 0)
  let dataAt = gpsAt + (gpsEntries.length ? ifdSize(gpsEntries.length) : 0)

  out.push(...(little ? [0x49, 0x49] : [0x4d, 0x4d]))
  u16(42)
  u32(ifd0At)
  const writeIfd = (list: typeof entries0) => {
    u16(list.length)
    for (const [tag, type, count, value] of list) {
      u16(tag)
      u16(type)
      u32(count)
      if (typeof value === 'string') {
        const text = value + '\0'
        if (text.length <= 4) {
          for (let i = 0; i < 4; i++) out.push(text.charCodeAt(i) || 0)
        } else {
          strings.push({ at: dataAt, text })
          u32(dataAt)
          dataAt += text.length
        }
      } else if (value === -1) u32(exifAt)
      else if (value === -2) u32(gpsAt)
      else if (type === 3) {
        u16(value)
        u16(0)
      } else u32(value)
    }
    u32(0)
  }
  writeIfd(entries0)
  if (exifEntries.length) writeIfd(exifEntries)
  if (gpsEntries.length) writeIfd(gpsEntries)
  for (const { text } of strings) for (const c of text) data.push(c.charCodeAt(0))
  return Uint8Array.from([...out, ...data])
}

const bytes = (...parts: (number[] | Uint8Array | string)[]) =>
  Uint8Array.from(
    parts.flatMap((p) => (typeof p === 'string' ? [...p].map((c) => c.charCodeAt(0)) : [...p])),
  )
const be16 = (v: number) => [v >> 8, v & 255]
const be32 = (v: number) => [v >>> 24, (v >> 16) & 255, (v >> 8) & 255, v & 255]
const le32 = (v: number) => [v & 255, (v >> 8) & 255, (v >> 16) & 255, v >>> 24]

function jpeg(...segments: Uint8Array[]) {
  return bytes([0xff, 0xd8], ...segments, [0xff, 0xda, 0, 2], [1, 2, 3])
}
const app = (marker: number, body: Uint8Array) => bytes([0xff, marker], be16(body.length + 2), body)

const photo = {
  make: 'Canon',
  model: 'Canon EOS R5',
  orientation: 6,
  date: '2024:06:01 14:22:05',
  gps: true,
}

describe('reading metadata', () => {
  it('reads camera, date, rotation and location from a JPEG', () => {
    const report = readMetadata(jpeg(app(0xe1, bytes('Exif\0\0', tiff(photo)))))
    expect(report).toEqual({
      exif: true,
      xmp: false,
      profile: false,
      camera: 'Canon EOS R5',
      date: '2024-06-01 14:22',
      orientation: 6,
      location: true,
    })
  })

  it('reads big-endian EXIF just the same', () => {
    expect(readMetadata(jpeg(app(0xe1, bytes('Exif\0\0', tiff(photo, false)))))).toMatchObject({
      camera: 'Canon EOS R5',
      orientation: 6,
      location: true,
    })
  })

  it('joins make and model, without repeating the make', () => {
    const report = readMetadata(
      jpeg(app(0xe1, bytes('Exif\0\0', tiff({ make: 'SONY', model: 'ILCE-7M4' })))),
    )
    expect(report.camera).toBe('SONY ILCE-7M4')
  })

  it('notices XMP and a colour profile', () => {
    const report = readMetadata(
      jpeg(
        app(0xe1, bytes('http://ns.adobe.com/xap/1.0/\0<x/>')),
        app(0xe2, bytes('ICC_PROFILE\0', [1, 1])),
      ),
    )
    expect(report).toMatchObject({ exif: false, xmp: true, profile: true, location: false })
  })

  it('reads PNG chunks', () => {
    const chunk = (type: string, body: Uint8Array) =>
      bytes(be32(body.length), type, body, [0, 0, 0, 0])
    const png = bytes(
      [0x89],
      'PNG\r\n\x1a\n',
      chunk('IHDR', new Uint8Array(13)),
      chunk('eXIf', tiff({ make: 'Apple', model: 'iPhone 15', gps: true })),
      chunk('iCCP', bytes('icc\0', [0])),
      chunk('IEND', new Uint8Array(0)),
    )
    expect(readMetadata(png)).toMatchObject({
      camera: 'Apple iPhone 15',
      location: true,
      profile: true,
    })
  })

  it('reads WebP chunks, with or without the Exif prefix', () => {
    const webp = (exif: Uint8Array) => {
      const body = bytes('WEBP', 'EXIF', le32(exif.length), exif, exif.length % 2 ? [0] : [])
      return bytes('RIFF', le32(body.length), body)
    }
    const plain = tiff({ orientation: 3 })
    expect(readMetadata(webp(plain)).orientation).toBe(3)
    expect(readMetadata(webp(bytes('Exif\0\0', plain))).orientation).toBe(3)
  })

  it('finds nothing in a clean file and survives garbage', () => {
    const clean = readMetadata(jpeg())
    expect(hasMetadata(clean)).toBe(false)
    expect(hasMetadata(readMetadata(bytes([0xff, 0xd8, 0xff, 0xe1, 0, 200], 'Exif\0\0II')))).toBe(
      true,
    )
    expect(() => readMetadata(new Uint8Array([1, 2, 3]))).not.toThrow()
  })
})
