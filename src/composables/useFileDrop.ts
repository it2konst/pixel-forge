import { ref } from 'vue'
import { useEventListener } from '@vueuse/core'
import { collectFiles, type EntryLike } from '@/images/folders'
import { useImageIntake } from './useImageIntake'

const hasFiles = (event: DragEvent) => event.dataTransfer?.types.includes('Files') ?? false

/**
 * Dropping files or folders anywhere in the window adds them; an overlay
 * shows while dragging. Folders are walked to any depth.
 */
export function useFileDrop() {
  const intake = useImageIntake()
  const dragging = ref(false)
  // dragenter / dragleave fire for every child element; count them.
  let depth = 0

  useEventListener(window, 'dragenter', (event: DragEvent) => {
    if (!hasFiles(event)) return
    event.preventDefault()
    depth++
    dragging.value = true
  })

  useEventListener(window, 'dragover', (event: DragEvent) => {
    if (!hasFiles(event)) return
    // Without this the browser would open the file in the tab.
    event.preventDefault()
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy'
  })

  useEventListener(window, 'dragleave', (event: DragEvent) => {
    if (!hasFiles(event)) return
    depth = Math.max(0, depth - 1)
    if (!depth) dragging.value = false
  })

  useEventListener(window, 'drop', async (event: DragEvent) => {
    if (!hasFiles(event) || !event.dataTransfer) return
    event.preventDefault()
    depth = 0
    dragging.value = false
    // Entries must be taken now: the drop data is gone once the handler returns.
    const entries = [...event.dataTransfer.items]
      .map((item) => item.webkitGetAsEntry?.() as EntryLike | null)
      .filter((entry): entry is EntryLike => !!entry)
    if (entries.some((entry) => entry.isDirectory)) {
      const { files, truncated } = await collectFiles(entries)
      intake.add(files, truncated)
    } else if (event.dataTransfer.files.length) {
      intake.add(event.dataTransfer.files)
    }
  })

  return { dragging }
}
