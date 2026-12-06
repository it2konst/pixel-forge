/** Formats the browser can decode and pixel-forge accepts as input. */
export const INPUT_FORMATS = ['JPEG', 'PNG', 'WebP', 'AVIF', 'GIF', 'BMP'] as const

/** For the file picker. */
export const ACCEPT = 'image/jpeg,image/png,image/webp,image/avif,image/gif,image/bmp'

/** Larger files are refused before decoding to keep memory in check. */
export const MAX_FILE_BYTES = 50 * 1000 * 1000
