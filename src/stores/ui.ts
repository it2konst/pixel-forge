import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useUiStore = defineStore('ui', () => {
  /** Only matters on narrow screens, where the settings panel is a drawer. */
  const settingsOpen = ref(false)

  return { settingsOpen }
})
