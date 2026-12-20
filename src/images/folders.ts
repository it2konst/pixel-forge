/**
 * Walking dropped folders. Browsers expose a dropped folder through the
 * File and Directory Entries API: entries that are files or directories,
 * a reader that returns a directory's children in batches, and callbacks
 * everywhere. Only the parts used here are typed, so tests can pass plain
 * objects.
 */
export interface EntryLike {
  name: string
  isFile: boolean
  isDirectory: boolean
}

export interface FileEntryLike extends EntryLike {
  file(success: (file: File) => void, error?: (error: unknown) => void): void
}

export interface DirectoryEntryLike extends EntryLike {
  createReader(): {
    readEntries(success: (entries: EntryLike[]) => void, error?: (error: unknown) => void): void
  }
}

/** A folder can hold thousands of files; adding more than this at once is surely a mistake. */
export const MAX_FOLDER_FILES = 500

/** .DS_Store, Thumbs.db, ._photo.jpg and the like: never images anyone meant to add. */
export const isJunk = (name: string) =>
  name.startsWith('.') || /^(thumbs\.db|desktop\.ini)$/i.test(name)

const byName = (a: EntryLike, b: EntryLike) =>
  a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' })

/** All children of a directory: readEntries returns them in batches until an empty one. */
async function children(directory: DirectoryEntryLike): Promise<EntryLike[]> {
  const reader = directory.createReader()
  const all: EntryLike[] = []
  for (;;) {
    const batch = await new Promise<EntryLike[]>((resolve, reject) =>
      reader.readEntries(resolve, reject),
    )
    if (!batch.length) return all
    all.push(...batch)
  }
}

const toFile = (entry: FileEntryLike) =>
  new Promise<File>((resolve, reject) => entry.file(resolve, reject))

export interface Collected {
  files: File[]
  /** More files were there than MAX_FOLDER_FILES. */
  truncated: boolean
}

/**
 * Every file in the entries and their folders, depth first, in natural name
 * order (photo 2 before photo 10), skipping junk files. Unreadable entries
 * are skipped rather than failing the whole drop.
 */
export async function collectFiles(
  entries: readonly EntryLike[],
  limit = MAX_FOLDER_FILES,
): Promise<Collected> {
  const files: File[] = []
  let truncated = false

  async function visit(list: readonly EntryLike[]) {
    for (const entry of [...list].sort(byName)) {
      if (files.length >= limit) {
        truncated = true
        return
      }
      if (isJunk(entry.name)) continue
      try {
        if (entry.isFile) files.push(await toFile(entry as FileEntryLike))
        else if (entry.isDirectory) await visit(await children(entry as DirectoryEntryLike))
      } catch {
        // A file that vanished or cannot be read: skip it.
      }
    }
  }

  await visit(entries)
  return { files, truncated }
}
