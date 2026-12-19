import { watch, type Ref } from 'vue'

/**
 * Sends focus back to whatever had it when a dialog opened (usually the
 * button that opened it) once the dialog closes. Our dialogs open from
 * state rather than from a Vuetify activator, so Vuetify would otherwise
 * drop focus on <body> and keyboard users would lose their place.
 */
export function useReturnFocus(open: Ref<boolean>) {
  let opener: HTMLElement | null = null
  watch(open, (value) => {
    if (value) {
      opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
    } else if (opener?.isConnected) {
      // After the dialog's own focus handling has run.
      const target = opener
      requestAnimationFrame(() => target.focus())
    }
  })
}
