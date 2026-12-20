import { useEventListener } from '@vueuse/core'
import { namePasted } from '@/images/paste'
import { useImageIntake } from './useImageIntake'

/** True while the user types somewhere, where Ctrl+V and shortcuts belong to the field. */
export const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))

/**
 * Ctrl+V (Cmd+V) anywhere on the page adds the images on the clipboard: a
 * screenshot, an image copied in another app, or files copied in the file
 * manager. Pasting into a text field is left alone.
 */
export function usePaste() {
  const intake = useImageIntake()

  useEventListener(document, 'paste', (event: ClipboardEvent) => {
    if (isTyping(event.target)) return
    const files = [...(event.clipboardData?.files ?? [])]
    if (!files.length) return
    event.preventDefault()
    intake.add(namePasted(files))
  })
}
