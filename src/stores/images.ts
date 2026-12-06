import { defineStore } from 'pinia'
import { computed, markRaw, shallowRef } from 'vue'
import { fileKey, inputFormat, sortIncoming, type Sorted } from '@/images/accept'

export type ImageStatus = 'waiting'

export interface ImageItem {
  id: number
  /** The original, never changed or uploaded. */
  file: File
  name: string
  size: number
  /** "JPEG", "PNG"… */
  format: string
  /** blob: URL for the thumbnail; revoked when the item goes away. */
  url: string
  status: ImageStatus
}

/** The images the user added, in the order they came. */
export const useImagesStore = defineStore('images', () => {
  // Items are replaced, never mutated in place, so a shallow ref is enough
  // and the File objects stay out of Vue's reactivity.
  const items = shallowRef<readonly ImageItem[]>([])
  let nextId = 1

  const totalBytes = computed(() => items.value.reduce((sum, item) => sum + item.size, 0))

  function add(files: Iterable<File>): Sorted<File> {
    const sorted = sortIncoming(files, new Set(items.value.map((item) => fileKey(item.file))))
    if (sorted.accepted.length) {
      items.value = [
        ...items.value,
        ...sorted.accepted.map((file) =>
          markRaw({
            id: nextId++,
            file,
            name: file.name,
            size: file.size,
            format: inputFormat(file) ?? '',
            url: URL.createObjectURL(file),
            status: 'waiting' as const,
          }),
        ),
      ]
    }
    return sorted
  }

  function remove(id: number) {
    const item = items.value.find((i) => i.id === id)
    if (!item) return
    URL.revokeObjectURL(item.url)
    items.value = items.value.filter((i) => i.id !== id)
  }

  function clear() {
    for (const item of items.value) URL.revokeObjectURL(item.url)
    items.value = []
  }

  return { items, totalBytes, add, remove, clear }
})
