import { nextTick } from 'vue'
import { useEventListener } from '@vueuse/core'
import { matchShortcut, type ShortcutAction } from '@/shortcuts/keymap'
import { batchProgress } from '@/batch/progress'
import { useBatchStore } from '@/stores/batch'
import { useImagesStore } from '@/stores/images'
import { useUiStore } from '@/stores/ui'
import { useImageIntake } from './useImageIntake'
import { isTyping } from './usePaste'
import { useZipDownload } from './useZipDownload'

/** The card that holds keyboard focus, if any. */
const focusedCard = () =>
  document.activeElement instanceof HTMLElement
    ? document.activeElement.closest<HTMLElement>('[data-image-id]')
    : null

/**
 * Removes the focused card and moves focus to the card that takes its
 * place (or the one before it, at the end of the list), so a keyboard user
 * can clear a list by pressing Delete repeatedly.
 */
async function removeFocused(remove: (id: number) => void) {
  const card = focusedCard()
  if (!card) return
  const cards = [...document.querySelectorAll<HTMLElement>('[data-image-id]')]
  const index = cards.indexOf(card)
  remove(Number(card.dataset.imageId))
  await nextTick()
  const rest = [...document.querySelectorAll<HTMLElement>('[data-image-id]')]
  const next = rest[Math.min(index, rest.length - 1)]
  const target =
    next?.querySelector<HTMLElement>('button') ??
    document.querySelector<HTMLElement>('.drop-zone button')
  target?.focus()
}

/**
 * The image list's keyboard shortcuts (see keymap.ts). They stay out of the
 * way while the user types in a field or a dialog is open: the comparison
 * view has its own keys. Call once, in App.vue.
 */
export function useShortcuts() {
  const images = useImagesStore()
  const batch = useBatchStore()
  const ui = useUiStore()
  const intake = useImageIntake()
  const zip = useZipDownload()

  const hasResults = () => images.items.some((i) => i.status === 'done' && i.results.length)
  const pending = () => {
    const { finished, total } = batchProgress(images.items)
    return finished < total
  }

  /**
   * Whether an action applies right now, and what it does. Checked before
   * anything else, so a key that does nothing here (Ctrl+S with no results)
   * still reaches the browser.
   */
  const actions: Record<ShortcutAction, { when: () => boolean; run: () => unknown }> = {
    open: { when: () => true, run: () => intake.pick() },
    openFolder: { when: () => true, run: () => intake.pickFolder() },
    downloadAll: { when: hasResults, run: () => zip.download() },
    pause: {
      when: () => pending() || batch.paused,
      run: () => (batch.paused = !batch.paused),
    },
    remove: { when: () => !!focusedCard(), run: () => removeFocused((id) => images.remove(id)) },
    help: { when: () => true, run: () => (ui.helpOpen = true) },
  }

  useEventListener(document, 'keydown', (event: KeyboardEvent) => {
    if (event.defaultPrevented || isTyping(event.target)) return
    if (ui.compareId !== null || ui.markupId !== null || ui.helpOpen) return
    const action = matchShortcut(event)
    if (!action || !actions[action].when()) return
    event.preventDefault()
    void actions[action].run()
  })
}
