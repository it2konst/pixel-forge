import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { buildZip, zipEntries, zipName } from '@/batch/zip'
import { indexPage } from '@/web/indexPage'
import { useImagesStore } from '@/stores/images'
import { useSettingsStore } from '@/stores/settings'

/**
 * Packs every finished result into one ZIP, with an index.html that shows
 * each image through its own markup, and hands it to the browser.
 */
export function useZipDownload() {
  const images = useImagesStore()
  const settings = useSettingsStore()
  const { t, locale } = useI18n()
  const building = ref(false)

  async function download() {
    if (building.value) return
    building.value = true
    try {
      const done = images.items.filter((i) => i.status === 'done' && i.results.length && i.width)
      const page = indexPage(
        done.map((i) => ({ ...i, width: i.width!, height: i.height! })),
        { sizes: settings.sizesAttribute, placeholder: settings.placeholder },
        { lang: locale.value, title: t('zipPage.title'), intro: t('zipPage.intro') },
      )
      const zip = await buildZip([
        ...zipEntries(images.items),
        { name: 'index.html', blob: new Blob([page], { type: 'text/html' }) },
      ])
      const url = URL.createObjectURL(zip)
      const link = document.createElement('a')
      link.href = url
      link.download = zipName()
      link.click()
      // Long enough for the browser to start reading the blob.
      setTimeout(() => URL.revokeObjectURL(url), 60_000)
    } finally {
      building.value = false
    }
  }

  return { building, download }
}
