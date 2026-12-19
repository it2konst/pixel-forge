import { zipSync, type Zippable } from 'fflate'
import { outputName, variantName } from '@/codecs/formats'
import type { ImageItem } from '@/stores/images'

/**
 * "photo.avif", then "photo (2).avif" if that name is taken. Compared
 * without case, since Windows and macOS would put both in one file.
 */
export function uniqueName(name: string, used: Set<string>): string {
  const dot = name.lastIndexOf('.')
  const base = dot > 0 ? name.slice(0, dot) : name
  const extension = dot > 0 ? name.slice(dot) : ''
  let candidate = name
  for (let n = 2; used.has(candidate.toLowerCase()); n++) candidate = `${base} (${n})${extension}`
  used.add(candidate.toLowerCase())
  return candidate
}

export interface ZipEntry {
  name: string
  blob: Blob
}

/**
 * Every result of every finished image and its smaller copies, in list
 * order, with names that cannot collide.
 */
export function zipEntries(
  items: readonly Pick<ImageItem, 'status' | 'name' | 'results'>[],
): ZipEntry[] {
  const used = new Set<string>()
  return items
    .filter((item) => item.status === 'done')
    .flatMap((item) =>
      item.results.flatMap((result) => [
        { name: uniqueName(outputName(item.name, result.format), used), blob: result.blob },
        ...result.variants.map((variant) => ({
          name: uniqueName(variantName(item.name, result.format, variant.width), used),
          blob: variant.blob,
        })),
      ]),
    )
}

/**
 * The archive. Images are stored, not deflated: AVIF, WebP, JPEG and PNG
 * are compressed already, so deflate would cost time and save nothing.
 * Text files such as index.html are deflated.
 */
export async function buildZip(entries: readonly ZipEntry[]): Promise<Blob> {
  const files: Zippable = {}
  for (const entry of entries) {
    const text = entry.blob.type.startsWith('text/')
    files[entry.name] = [new Uint8Array(await entry.blob.arrayBuffer()), { level: text ? 6 : 0 }]
  }
  return new Blob([zipSync(files)], { type: 'application/zip' })
}

/** "pixel-forge-2026-12-18.zip", by the local date. */
export function zipName(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `pixel-forge-${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}.zip`
}
