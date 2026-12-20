import { onScopeDispose, watch } from 'vue'
import { FORMAT_INFO } from '@/codecs/formats'
import { poolSize } from '@/batch/pool'
import { useBatchStore } from '@/stores/batch'
import { useImagesStore, type ImageItem } from '@/stores/images'
import { useSettingsStore } from '@/stores/settings'
import { Encoder } from '@/worker/encoder'
import type { EncodeMessage } from '@/worker/protocol'

/**
 * Compresses waiting images in the order they were added, several at once
 * (see poolSize), each with the settings of the moment it starts.
 *
 * Pausing cancels the images in progress and puts them back in the queue;
 * removing an image that is being compressed stops its worker at once, so
 * no core keeps working on something nobody wants. Call once, in App.vue.
 */
export function useCompression() {
  const images = useImagesStore()
  const settings = useSettingsStore()
  const batch = useBatchStore()
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory
  const encoders = Array.from(
    { length: poolSize(navigator.hardwareConcurrency, memory) },
    () => new Encoder(),
  )

  function apply(message: EncodeMessage) {
    const { id } = message
    switch (message.type) {
      case 'decoded':
        images.patch(id, () => ({ width: message.width, height: message.height }))
        break
      case 'metadata':
        images.patch(id, () => ({ metadata: message.report }))
        break
      case 'placeholder':
        images.patch(id, () => ({ placeholder: message.url }))
        break
      case 'started':
        images.patch(id, () => ({ encoding: message.format, probe: undefined, probeCount: 0 }))
        break
      case 'probe':
        images.patch(id, (item) => ({
          probe: { quality: message.quality, score: message.score },
          probeCount: (item.probeCount ?? 0) + 1,
        }))
        break
      case 'result': {
        const { mime } = FORMAT_INFO[message.format]
        const blob = new Blob([message.buffer], { type: mime })
        images.addResult(id, {
          format: message.format,
          blob,
          size: blob.size,
          quality: message.quality,
          score: message.score,
          probes: message.probes,
          variants: message.variants.map(({ width, height, buffer }) => {
            const variant = new Blob([buffer], { type: mime })
            return { width, height, blob: variant, size: variant.size }
          }),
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

  async function start(encoder: Encoder, item: ImageItem) {
    const jobs = [...settings.jobs]
    images.patch(item.id, () => ({
      status: 'working',
      settingsKey: settings.key,
      jobCount: jobs.length,
      probeCount: 0,
    }))
    const widths = [...settings.requestedWidths]
    const outcome = await encoder.run({ id: item.id, file: item.file, jobs, widths }, apply)
    // Cancelled: back in the queue (does nothing if the image was removed).
    if (outcome === 'cancelled') images.reset(item.id)
    fill()
  }

  /** Gives every idle worker the next waiting image. */
  function fill() {
    if (batch.paused) return
    for (const encoder of encoders) {
      if (encoder.current !== null) continue
      const item = images.items.find((i) => i.status === 'waiting')
      if (!item) return
      void start(encoder, item)
    }
  }

  /** Stops workers whose image is no longer in the list. */
  function dropOrphans() {
    const ids = new Set(images.items.map((i) => i.id))
    for (const encoder of encoders) {
      if (encoder.current !== null && !ids.has(encoder.current)) encoder.cancel()
    }
  }

  watch(
    () => images.items,
    () => {
      dropOrphans()
      fill()
    },
    { immediate: true },
  )

  watch(
    () => batch.paused,
    (paused) => {
      if (paused) for (const encoder of encoders) encoder.cancel()
      else fill()
    },
  )

  onScopeDispose(() => {
    for (const encoder of encoders) encoder.dispose()
  })

  return { workers: encoders.length }
}
