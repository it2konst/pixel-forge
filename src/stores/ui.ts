import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { OutputFormat } from '@/settings/options'

export const useUiStore = defineStore('ui', () => {
  /** Only matters on narrow screens, where the settings panel is a drawer. */
  const settingsOpen = ref(false)

  /** The image open in the comparison view, if any, and the version shown. */
  const compareId = ref<number | null>(null)
  const compareFormat = ref<OutputFormat | null>(null)

  function openCompare(id: number, format: OutputFormat | null = null) {
    compareId.value = id
    compareFormat.value = format
  }

  function closeCompare() {
    compareId.value = null
  }

  /** The image whose HTML markup is shown, if any. */
  const markupId = ref<number | null>(null)

  /** The keyboard shortcuts dialog. */
  const helpOpen = ref(false)

  return {
    settingsOpen,
    compareId,
    compareFormat,
    openCompare,
    closeCompare,
    markupId,
    helpOpen,
  }
})
