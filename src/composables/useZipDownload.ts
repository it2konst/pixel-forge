import { ref } from 'vue'
import { buildZip, zipEntries, zipName } from '@/batch/zip'
import { useImagesStore } from '@/stores/images'

/** Packs every finished result into one ZIP and hands it to the browser as a download. */
export function useZipDownload() {
  const images = useImagesStore()
  const building = ref(false)

  async function download() {
    if (building.value) return
    building.value = true
    try {
      const zip = await buildZip(zipEntries(images.items))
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
