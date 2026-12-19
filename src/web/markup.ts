import { FORMAT_INFO, outputName, variantName } from '@/codecs/formats'
import type { OutputFormat } from '@/settings/options'

/** What the markup needs to know about an image and its results. */
export interface MarkupImage {
  name: string
  width: number
  height: number
  placeholder?: string
  results: readonly { format: OutputFormat; variants: readonly { width: number }[] }[]
}

export interface MarkupOptions {
  /** Where the files will live: "", "/images/" or "https://cdn.example.com/img". */
  prefix: string
  /** The `sizes` attribute, used when there are several widths. */
  sizes: string
  /** Use the placeholder as a background while the image loads. */
  placeholder: boolean
}

/**
 * The format for the plain <img>: the one most browsers understand. The
 * others become <source> elements, newest first, so a browser takes the
 * first it supports.
 */
export const FALLBACK_ORDER: readonly OutputFormat[] = ['jpeg', 'png', 'webp', 'avif']
const SOURCE_ORDER: readonly OutputFormat[] = ['avif', 'webp', 'png', 'jpeg']

export const escapeAttribute = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** The prefix with a trailing slash, unless it is empty. */
export const normalizePrefix = (prefix: string) => {
  const trimmed = prefix.trim()
  return trimmed && !trimmed.endsWith('/') ? `${trimmed}/` : trimmed
}

/**
 * A file's address. The name is percent-encoded: a space or a comma in a
 * name would otherwise break `srcset`, which separates candidates by them.
 */
const fileUrl = (prefix: string, name: string) => normalizePrefix(prefix) + encodeURIComponent(name)

/** "photo-640w.avif 640w, photo.avif 1600w", or just the file when there is one size. */
function srcset(
  image: MarkupImage,
  format: OutputFormat,
  variants: readonly { width: number }[],
  prefix: string,
) {
  const full = fileUrl(prefix, outputName(image.name, format))
  if (!variants.length) return full
  return [
    ...variants.map(
      (v) => `${fileUrl(prefix, variantName(image.name, format, v.width))} ${v.width}w`,
    ),
    `${full} ${image.width}w`,
  ].join(', ')
}

const attributes = (pairs: [string, string | undefined][]) =>
  pairs
    .filter((pair): pair is [string, string] => pair[1] !== undefined)
    .map(([name, value]) => `${name}="${escapeAttribute(value)}"`)

/**
 * Ready-to-paste HTML for one image: a <picture> with a <source> per modern
 * format and an <img> with the most compatible one, or a plain <img> when
 * there is a single format.
 *
 * `width` and `height` let the browser reserve the space before loading, so
 * nothing jumps; `loading="lazy"` and `decoding="async"` suit most images.
 * `alt` is left empty on purpose: only a person can describe the picture.
 */
export function pictureMarkup(image: MarkupImage, options: MarkupOptions): string {
  const { prefix } = options
  const fallback = FALLBACK_ORDER.map((f) => image.results.find((r) => r.format === f)).find(
    Boolean,
  )
  if (!fallback) return ''
  const responsive = fallback.variants.length > 0
  const sizes = responsive ? options.sizes.trim() || '100vw' : undefined

  const sources = SOURCE_ORDER.map((f) => image.results.find((r) => r.format === f))
    .filter((r) => r && r !== fallback)
    .map(
      (r) =>
        `<source ${attributes([
          ['type', FORMAT_INFO[r!.format].mime],
          ['srcset', srcset(image, r!.format, r!.variants, prefix)],
          ['sizes', sizes],
        ]).join(' ')}>`,
    )

  const img = attributes([
    ['src', fileUrl(prefix, outputName(image.name, fallback.format))],
    ['srcset', responsive ? srcset(image, fallback.format, fallback.variants, prefix) : undefined],
    ['sizes', sizes],
    ['width', String(image.width)],
    ['height', String(image.height)],
    ['alt', ''],
    ['loading', 'lazy'],
    ['decoding', 'async'],
    [
      'style',
      options.placeholder && image.placeholder
        ? `background: url(${image.placeholder}) center / cover no-repeat`
        : undefined,
    ],
  ])

  const indent = sources.length ? '  ' : ''
  const imgTag = `${indent}<img\n${img.map((a) => `${indent}  ${a}`).join('\n')}\n${indent}>`
  if (!sources.length) return imgTag
  return ['<picture>', ...sources.map((s) => `  ${s}`), imgTag, '</picture>'].join('\n')
}
