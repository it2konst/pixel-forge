import { defineStore } from 'pinia'
import { useLocalStorage } from '@vueuse/core'
import { LOCALE_KEY, detectLocale, isLocale, type Locale } from '@/i18n'

export const usePreferencesStore = defineStore('preferences', () => {
  // Not written until the user picks a language, so the browser
  // language keeps working for first-time visitors.
  const locale = useLocalStorage<Locale>(LOCALE_KEY, detectLocale(), {
    serializer: { read: (v) => (isLocale(v) ? v : detectLocale()), write: (v) => v },
    writeDefaults: false,
  })

  return { locale }
})
