import type { OutputFormat } from '@/settings/options'

export interface FormatInfo {
  /** Shown in the interface. */
  label: string
  mime: string
  /** Without the dot. */
  extension: string
  /** Whether a quality setting applies. PNG is always lossless. */
  lossy: boolean
}

export const FORMAT_INFO: Record<OutputFormat, FormatInfo> = {
  avif: { label: 'AVIF', mime: 'image/avif', extension: 'avif', lossy: true },
  webp: { label: 'WebP', mime: 'image/webp', extension: 'webp', lossy: true },
  jpeg: { label: 'JPEG', mime: 'image/jpeg', extension: 'jpg', lossy: true },
  png: { label: 'PNG', mime: 'image/png', extension: 'png', lossy: false },
}

/** "photo.jpeg" as AVIF is "photo.avif"; a name without an extension gets one. */
export function outputName(name: string, format: OutputFormat): string {
  const base = name.replace(/\.[^./\\]*$/, '') || name
  return `${base}.${FORMAT_INFO[format].extension}`
}
