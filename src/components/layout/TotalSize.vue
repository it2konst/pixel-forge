<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { FORMAT_INFO } from '@/codecs/formats'
import { batchProgress } from '@/batch/progress'
import { totals } from '@/batch/totals'
import { formatBytes, formatChange } from '@/images/format'
import { useBatchStore } from '@/stores/batch'
import { useImagesStore } from '@/stores/images'

const images = useImagesStore()
const batch = useBatchStore()
const { t, locale } = useI18n()

const size = (bytes: number) => formatBytes(bytes, locale.value)

/** "8 images, 3.6 MB → 412 kB (−89%) in the best format · 5 of 8 done". */
const text = computed(() => {
  const count = images.items.length
  const parts = [t('summary.total', { n: count, size: size(images.totalBytes) }, count)]
  const sum = totals(images.items)
  if (sum.images) {
    parts[0] += ` \u2192 ${t('summary.saved', {
      best: size(sum.best),
      change: formatChange(sum.best / sum.original, locale.value),
    })}`
  }
  const progress = batchProgress(images.items)
  if (progress.finished < progress.total) {
    parts.push(t('summary.progress', { n: progress.finished, total: progress.total }))
    if (batch.paused) parts.push(t('summary.paused'))
  }
  return parts.join(' · ')
})

/** Each format's total, one per line, for the tooltip. */
const details = computed(() => {
  const sum = totals(images.items)
  return sum.byFormat
    .map(({ format, bytes, images: n }) =>
      t('summary.format', { format: FORMAT_INFO[format].label, size: size(bytes), n }, n),
    )
    .join('\n')
})
</script>

<template>
  <span class="total" role="status" :title="details || undefined">{{ text }}</span>
</template>

<style scoped>
.total {
  overflow: hidden;
  font-variant-numeric: tabular-nums;
  text-overflow: ellipsis;
}
</style>
