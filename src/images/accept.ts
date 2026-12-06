/** Formats the browser can decode and pixel-forge accepts as input. */
export const INPUT_FORMATS = ['JPEG', 'PNG', 'WebP', 'AVIF', 'GIF', 'BMP'] as const

/** For the file picker. */
export const ACCEPT = 'image/jpeg,image/png,image/webp,image/avif,image/gif,image/bmp'

/** Larger files are refused before decoding to keep memory in check. */
export const MAX_FILE_BYTES = 50 * 1000 * 1000

const TYPES: Record<string, string> = {
  'image/jpeg': 'JPEG',
  'image/pjpeg': 'JPEG',
  'image/png': 'PNG',
  'image/webp': 'WebP',
  'image/avif': 'AVIF',
  'image/gif': 'GIF',
  'image/bmp': 'BMP',
  'image/x-ms-bmp': 'BMP',
}

const EXTENSIONS: Record<string, string> = {
  jpg: 'JPEG',
  jpeg: 'JPEG',
  jfif: 'JPEG',
  png: 'PNG',
  webp: 'WebP',
  avif: 'AVIF',
  gif: 'GIF',
  bmp: 'BMP',
}

/** The parts of a File that matter here; plain objects in tests. */
export interface FileInfo {
  name: string
  type: string
  size: number
  lastModified: number
}

const extension = (name: string) => /\.([^./\\]+)$/.exec(name)?.[1]?.toLowerCase() ?? ''

/**
 * "JPEG", "PNG"… or null when the file is not an accepted image. The MIME
 * type wins; the extension covers systems that report none.
 */
export function inputFormat(file: Pick<FileInfo, 'name' | 'type'>): string | null {
  return (
    TYPES[file.type.toLowerCase()] ??
    (file.type ? null : (EXTENSIONS[extension(file.name)] ?? null))
  )
}

export type SkipReason = 'svg' | 'type' | 'size' | 'duplicate'

export const SKIP_REASONS: readonly SkipReason[] = ['svg', 'type', 'size', 'duplicate']

const isSvg = (file: FileInfo) => file.type === 'image/svg+xml' || extension(file.name) === 'svg'

/** Same name, size and date: almost certainly the same file added twice. */
export const fileKey = (file: FileInfo) => `${file.name}|${file.size}|${file.lastModified}`

export interface Sorted<T extends FileInfo> {
  accepted: T[]
  skipped: Record<SkipReason, number>
}

/** Splits incoming files into the ones to add and counts of the rest, by reason. */
export function sortIncoming<T extends FileInfo>(
  files: Iterable<T>,
  known: ReadonlySet<string>,
): Sorted<T> {
  const accepted: T[] = []
  const skipped: Record<SkipReason, number> = { svg: 0, type: 0, size: 0, duplicate: 0 }
  const seen = new Set(known)
  for (const file of files) {
    const key = fileKey(file)
    let reason: SkipReason | null = null
    if (isSvg(file)) reason = 'svg'
    else if (!inputFormat(file)) reason = 'type'
    else if (file.size > MAX_FILE_BYTES) reason = 'size'
    else if (seen.has(key)) reason = 'duplicate'

    if (reason) {
      skipped[reason]++
    } else {
      seen.add(key)
      accepted.push(file)
    }
  }
  return { accepted, skipped }
}
