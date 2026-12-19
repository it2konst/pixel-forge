import { encode } from './encode'
import { hasTransparency, type Pixels } from './pixels'

/** Longest side of the placeholder image. Blurred by the browser, 16 pixels is plenty. */
export const PLACEHOLDER_SIZE = 16

/** Shrinks pixels to a size; the worker passes the browser's own scaler, tests the WebAssembly one. */
export type Shrink = (image: Pixels, width: number, height: number) => Promise<Pixels>

/** Bytes as base64, for a data: URL. Only for small buffers. */
export function toBase64(bytes: Uint8Array): string {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary)
}

/**
 * A tiny blurred stand-in shown while the real image loads (LQIP): the
 * image shrunk to 16 pixels on its longest side, saved as WebP at low
 * quality and inlined as a data: URL of a few hundred bytes.
 *
 * Images with transparency get none: the placeholder is a CSS background,
 * and it would keep showing through the transparent areas after the image
 * has loaded.
 */
export async function makePlaceholder(image: Pixels, shrink: Shrink): Promise<string | null> {
  if (hasTransparency(image)) return null
  const scale = Math.min(1, PLACEHOLDER_SIZE / Math.max(image.width, image.height))
  const width = Math.max(1, Math.round(image.width * scale))
  const height = Math.max(1, Math.round(image.height * scale))
  const small = await shrink(image, width, height)
  const buffer = await encode('webp', small, 40)
  return `data:image/webp;base64,${toBase64(new Uint8Array(buffer))}`
}
