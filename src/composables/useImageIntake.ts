import { useI18n } from 'vue-i18n'
import { ACCEPT, MAX_FILE_BYTES, SKIP_REASONS } from '@/images/accept'
import { MAX_FOLDER_FILES, isJunk } from '@/images/folders'
import { formatBytes } from '@/images/format'
import { useImagesStore } from '@/stores/images'
import { useNotificationsStore } from '@/stores/notifications'

/** Adding images from the file picker, a folder, a drop or a paste, with a note about anything skipped. */
export function useImageIntake() {
  const images = useImagesStore()
  const notifications = useNotificationsStore()
  const { t, locale } = useI18n()

  /** `truncated`: a folder held more files than are taken at once. */
  function add(files: Iterable<File>, truncated = false) {
    const { skipped } = images.add(files)
    const max = formatBytes(MAX_FILE_BYTES, locale.value)
    const parts = SKIP_REASONS.filter((reason) => skipped[reason] > 0).map((reason) =>
      t(`intake.skipped.${reason}`, { n: skipped[reason], max }, skipped[reason]),
    )
    const notes: string[] = []
    if (truncated) notes.push(t('intake.truncated', { n: MAX_FOLDER_FILES }))
    if (parts.length) {
      const list = new Intl.ListFormat(locale.value, { type: 'conjunction' }).format(parts)
      notes.push(t('intake.skipped.message', { list }))
      if (skipped.svg) notes.push(t('intake.skipped.svgHint'))
    }
    if (notes.length) notifications.notify(notes.join(' '))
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

  /**
   * Shows the system folder picker. Every file inside, at any depth, comes
   * back; junk files are dropped quietly and the rest is sorted as usual.
   */
  function pickFolder() {
    const input = document.createElement('input')
    input.type = 'file'
    input.webkitdirectory = true
    input.addEventListener('change', () => {
      // Same order as a dropped folder: natural, path by path.
      const files = [...(input.files ?? [])]
        .filter((file) => !file.webkitRelativePath.split('/').some(isJunk))
        .sort((a, b) =>
          a.webkitRelativePath.localeCompare(b.webkitRelativePath, undefined, {
            numeric: true,
            sensitivity: 'base',
          }),
        )
      add(files.slice(0, MAX_FOLDER_FILES), files.length > MAX_FOLDER_FILES)
    })
    input.click()
  }

  return { add, pick, pickFolder }
}
