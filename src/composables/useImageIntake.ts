import { useI18n } from 'vue-i18n'
import { ACCEPT, MAX_FILE_BYTES, SKIP_REASONS } from '@/images/accept'
import { formatBytes } from '@/images/format'
import { useImagesStore } from '@/stores/images'
import { useNotificationsStore } from '@/stores/notifications'

/** Adding images from the file picker or a drop, with a note about anything skipped. */
export function useImageIntake() {
  const images = useImagesStore()
  const notifications = useNotificationsStore()
  const { t, locale } = useI18n()

  function add(files: Iterable<File>) {
    const { skipped } = images.add(files)
    const max = formatBytes(MAX_FILE_BYTES, locale.value)
    const parts = SKIP_REASONS.filter((reason) => skipped[reason] > 0).map((reason) =>
      t(`intake.skipped.${reason}`, { n: skipped[reason], max }, skipped[reason]),
    )
    if (!parts.length) return
    const list = new Intl.ListFormat(locale.value, { type: 'conjunction' }).format(parts)
    let text = t('intake.skipped.message', { list })
    if (skipped.svg) text += ` ${t('intake.skipped.svgHint')}`
    notifications.notify(text)
  }

  /** Shows the system file picker; several images can be chosen at once. */
  function pick() {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = ACCEPT
    input.multiple = true
    input.addEventListener('change', () => {
      if (input.files?.length) add(input.files)
    })
    input.click()
  }

  return { add, pick }
}
