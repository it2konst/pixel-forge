import { useRegisterSW } from 'virtual:pwa-register/vue'
import { useI18n } from 'vue-i18n'
import { useNotificationsStore } from '@/stores/notifications'

/** How often an open tab asks whether a new version was released. */
const CHECK_EVERY_MS = 60 * 60 * 1000

/**
 * Registers the service worker. It downloads the whole app, codecs
 * included, so pixel-forge works offline after the first visit. A new
 * version waits until the user reloads: reloading on its own would wipe the
 * image list, perhaps in the middle of a batch.
 */
export function useAppUpdate() {
  const notifications = useNotificationsStore()
  const { t } = useI18n()

  const { needRefresh, updateServiceWorker } = useRegisterSW({
    onRegisteredSW(_url, registration) {
      if (!registration) return
      setInterval(() => {
        if (navigator.onLine) registration.update().catch(() => {})
      }, CHECK_EVERY_MS)
    },
    onOfflineReady() {
      notifications.notify(t('pwa.offlineReady'))
    },
  })

  return {
    needRefresh,
    /** Activates the new version and reloads the page. */
    update: () => updateServiceWorker(true),
    dismiss: () => (needRefresh.value = false),
  }
}
