import { computed, shallowRef } from 'vue'
import { createSharedComposable, useEventListener } from '@vueuse/core'

/**
 * Installing pixel-forge as an app. Chromium browsers fire
 * `beforeinstallprompt` when the page can be installed; the event is kept so
 * the header can offer an install button instead of the browser's own
 * banner. Other browsers never fire it and the button never shows; Safari
 * installs through the share menu.
 */
export const useInstallPrompt = createSharedComposable(() => {
  const deferred = shallowRef<BeforeInstallPromptEvent | null>(null)
  const installed = shallowRef(false)

  useEventListener(window, 'beforeinstallprompt', (event) => {
    event.preventDefault()
    deferred.value = event
  })
  useEventListener(window, 'appinstalled', () => {
    deferred.value = null
    installed.value = true
  })

  const canInstall = computed(() => deferred.value !== null)

  /** Shows the browser's install dialog. An event can prompt only once. */
  async function install(): Promise<'accepted' | 'dismissed' | null> {
    const event = deferred.value
    if (!event) return null
    deferred.value = null
    await event.prompt()
    const { outcome } = await event.userChoice
    return outcome
  }

  return { canInstall, installed, install }
})
