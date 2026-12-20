/**
 * Names browsers give pasted images. A screenshot pasted in Chrome is
 * "image.png"; some browsers give an empty name. Ten pastes of "image.png"
 * would make ten "image.avif" downloads, so these get a dated name instead.
 */
const GENERIC = /^(image|blob|clipboard|untitled)?(\.[a-z0-9]+)?$/i

const EXTENSIONS: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/avif': 'avif',
  'image/gif': 'gif',
  'image/bmp': 'bmp',
}

const pad = (n: number) => String(n).padStart(2, '0')

/** "pasted-2026-12-20-113800.png", with "-2", "-3" for several images in one paste. */
export function pastedName(type: string, date: Date, index = 0): string {
  const stamp = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}-${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`
  const suffix = index ? `-${index + 1}` : ''
  return `pasted-${stamp}${suffix}.${EXTENSIONS[type] ?? 'png'}`
}

/** Keeps real file names (a file copied in the file manager) and renames generic ones. */
export function namePasted(files: readonly File[], date = new Date()): File[] {
  let generic = 0
  return files.map((file) =>
    GENERIC.test(file.name)
      ? new File([file], pastedName(file.type, date, generic++), {
          type: file.type,
          lastModified: file.lastModified,
        })
      : file,
  )
}
