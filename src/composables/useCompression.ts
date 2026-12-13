import { onScopeDispose, watch } from 'vue'
import { FORMAT_INFO } from '@/codecs/formats'
import { useImagesStore } from '@/stores/images'
import { useSettingsStore } from '@/stores/settings'
import { Encoder } from '@/worker/encoder'
import type { EncodeMessage } from '@/worker/protocol'

/**
 * Compresses waiting images one at a time, in the order they were added,
 * with the settings of the moment each one starts. Call once, in App.vue.
 */
export function useCompression() {
  const images = useImagesStore()
  const settings = useSettingsStore()
  const encoder = new Encoder()
  let busy = false

  function apply(message: EncodeMessage) {
    const { id } = message
    switch (message.type) {
      case 'decoded':
        images.patch(id, () => ({ width: message.width, height: message.height }))
        break
      case 'started':
        images.patch(id, () => ({ encoding: message.format, probe: undefined }))
        break
      case 'probe':
        images.patch(id, () => ({ probe: { quality: message.quality, score: message.score } }))
        break
      case 'result': {
        const blob = new Blob([message.buffer], { type: FORMAT_INFO[message.format].mime })
        images.addResult(id, {
          format: message.format,
          blob,
          size: blob.size,
          quality: message.quality,
          score: message.score,
          probes: message.probes,
          ms: message.ms,
        })
        break
      }
      case 'done':
        images.patch(id, () => ({ status: 'done', encoding: undefined, probe: undefined }))
        break
      case 'error':
        images.patch(id, () => ({
          status: 'error',
          encoding: undefined,
          probe: undefined,
          error: message.code,
          errorFormat: message.format,
        }))
        break
    }
  }

  async function next() {
    if (busy) return
    const item = images.items.find((i) => i.status === 'waiting')
    if (!item) return

    busy = true
    const jobs = settings.jobs
    images.patch(item.id, () => ({ status: 'working', settingsKey: settings.key }))
    try {
      await encoder.run({ id: item.id, file: item.file, jobs: [...jobs] }, apply)
    } finally {
      busy = false
    }
    void next()
  }

  watch(() => images.items, next, { immediate: true })
  onScopeDispose(() => encoder.dispose())
}
