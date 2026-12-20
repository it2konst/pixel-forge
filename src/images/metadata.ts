/*
 * What a photo carries besides its pixels: EXIF (camera, date, location,
 * rotation), XMP and a colour profile. pixel-forge never copies any of it:
 * the worker decodes to plain pixels and the encoders write nothing else.
 * This reader only finds out what the original had, so the app can tell
 * the user what their compressed files leave out. Location in particular is
 * worth knowing about before a photo goes on a website.
 *
 * It reads JPEG (APP1 Exif and XMP, APP2 ICC), PNG (eXIf, iTXt XMP, iCCP)
 * and WebP (EXIF, XMP, ICCP chunks). Anything malformed ends the reading
 * quietly with what was found so far.
 */

export interface MetadataReport {
  /** GPS coordinates are present. */
  location: boolean
  /** "Canon EOS R5", from Make and Model. */
  camera?: string
  /** "2024-06-01 14:22", from DateTimeOriginal (or DateTime). */
  date?: string
  /** EXIF orientation, 1 to 8; anything but 1 means the photo is stored rotated. */
  orientation?: number
  exif: boolean
  xmp: boolean
  /** An embedded colour profile; the browser converts to sRGB when decoding. */
  profile: boolean
}

export const emptyReport = (): MetadataReport => ({
  location: false,
  exif: false,
  xmp: false,
  profile: false,
})

/** True when there is anything worth telling the user. */
export const hasMetadata = (report: MetadataReport) => report.exif || report.xmp || report.profile

const ascii = (bytes: Uint8Array, start: number, length: number) =>
  String.fromCharCode(...bytes.subarray(start, start + length))

const XMP_JPEG = 'http://ns.adobe.com/xap/1.0/\0'

/** Reads the TIFF structure inside an EXIF block into the report. */
export function readTiff(tiff: Uint8Array, report: MetadataReport) {
  report.exif = true
  if (tiff.length < 8) return
  const view = new DataView(tiff.buffer, tiff.byteOffset, tiff.byteLength)
  const order = ascii(tiff, 0, 2)
  if (order !== 'II' && order !== 'MM') return
  const little = order === 'II'
  const u16 = (at: number) => view.getUint16(at, little)
  const u32 = (at: number) => view.getUint32(at, little)
  if (u16(2) !== 42) return

  /** Tag → [type, count, value or offset position] for one IFD. */
  const readIfd = (offset: number) => {
    const tags = new Map<number, { type: number; count: number; at: number }>()
    if (offset < 8 || offset + 2 > tiff.length) return tags
    const count = u16(offset)
    for (let i = 0; i < count; i++) {
      const entry = offset + 2 + i * 12
      if (entry + 12 > tiff.length) break
      tags.set(u16(entry), { type: u16(entry + 2), count: u32(entry + 4), at: entry + 8 })
    }
    return tags
  }

  const text = (tag?: { type: number; count: number; at: number }) => {
    if (!tag || tag.type !== 2) return undefined
    const at = tag.count <= 4 ? tag.at : u32(tag.at)
    if (at + tag.count > tiff.length) return undefined
    return ascii(tiff, at, tag.count).replace(/\0.*$/s, '').trim() || undefined
  }

  const ifd0 = readIfd(u32(4))
  const make = text(ifd0.get(0x010f))
  const model = text(ifd0.get(0x0110))
  if (make || model) {
    report.camera =
      make && model && !model.toLowerCase().startsWith(make.toLowerCase())
        ? `${make} ${model}`
        : (model ?? make)
  }
  const orientation = ifd0.get(0x0112)
  if (orientation?.type === 3) report.orientation = u16(orientation.at)

  const exifPointer = ifd0.get(0x8769)
  const exifIfd = exifPointer ? readIfd(u32(exifPointer.at)) : new Map()
  const raw = text(exifIfd.get(0x9003)) ?? text(ifd0.get(0x0132))
  const date = raw && /^(\d{4}):(\d{2}):(\d{2}) (\d{2}):(\d{2})/.exec(raw)
  if (date) report.date = `${date[1]}-${date[2]}-${date[3]} ${date[4]}:${date[5]}`

  // A GPS IFD with a latitude or longitude: the photo says where it was taken.
  const gpsPointer = ifd0.get(0x8825)
  if (gpsPointer) {
    const gps = readIfd(u32(gpsPointer.at))
    report.location = gps.has(0x0002) || gps.has(0x0004)
  }
}

function readJpeg(bytes: Uint8Array, report: MetadataReport) {
  let at = 2
  while (at + 4 <= bytes.length && bytes[at] === 0xff) {
    const marker = bytes[at + 1]!
    // Start of scan: the image data begins, no more metadata after it.
    if (marker === 0xda || marker === 0xd9) return
    const length = (bytes[at + 2]! << 8) | bytes[at + 3]!
    const start = at + 4
    const end = Math.min(bytes.length, at + 2 + length)
    if (marker === 0xe1 && ascii(bytes, start, 6) === 'Exif\0\0') {
      readTiff(bytes.subarray(start + 6, end), report)
    } else if (marker === 0xe1 && ascii(bytes, start, XMP_JPEG.length) === XMP_JPEG) {
      report.xmp = true
    } else if (marker === 0xe2 && ascii(bytes, start, 12) === 'ICC_PROFILE\0') {
      report.profile = true
    }
    at += 2 + length
  }
}

function readPng(bytes: Uint8Array, report: MetadataReport) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  let at = 8
  while (at + 8 <= bytes.length) {
    const length = view.getUint32(at)
    const type = ascii(bytes, at + 4, 4)
    const start = at + 8
    const end = Math.min(bytes.length, start + length)
    if (type === 'eXIf') readTiff(bytes.subarray(start, end), report)
    else if (type === 'iTXt' && ascii(bytes, start, 17) === 'XML:com.adobe.xmp') report.xmp = true
    else if (type === 'iCCP') report.profile = true
    else if (type === 'IEND') return
    at = start + length + 4
  }
}

function readWebp(bytes: Uint8Array, report: MetadataReport) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  let at = 12
  while (at + 8 <= bytes.length) {
    const type = ascii(bytes, at, 4)
    const length = view.getUint32(at + 4, true)
    const start = at + 8
    const end = Math.min(bytes.length, start + length)
    if (type === 'EXIF') {
      // Some writers keep the JPEG-style "Exif\0\0" prefix here too.
      const skip = ascii(bytes, start, 6) === 'Exif\0\0' ? 6 : 0
      readTiff(bytes.subarray(start + skip, end), report)
    } else if (type === 'XMP ') report.xmp = true
    else if (type === 'ICCP') report.profile = true
    // Chunks are padded to an even length.
    at = start + length + (length % 2)
  }
}

/** Reads the start of a file (a few hundred kilobytes is plenty) and reports its metadata. */
export function readMetadata(bytes: Uint8Array): MetadataReport {
  const report = emptyReport()
  try {
    if (bytes[0] === 0xff && bytes[1] === 0xd8) readJpeg(bytes, report)
    else if (ascii(bytes, 1, 3) === 'PNG') readPng(bytes, report)
    else if (ascii(bytes, 0, 4) === 'RIFF' && ascii(bytes, 8, 4) === 'WEBP') readWebp(bytes, report)
  } catch {
    // Malformed data: keep what was found.
  }
  return report
}

/** How much of a file to read: metadata sits at the start, before the image data. */
export const METADATA_BYTES = 512 * 1024
