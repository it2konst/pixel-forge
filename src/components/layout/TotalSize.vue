<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { formatBytes } from '@/images/format'
import { useImagesStore } from '@/stores/images'

const images = useImagesStore()
const { t, locale } = useI18n()

const text = computed(() =>
  t(
    'summary.total',
    { n: images.items.length, size: formatBytes(images.totalBytes, locale.value) },
    images.items.length,
  ),
)
</script>

<template>
  <span class="total" role="status">{{ text }}</span>
</template>

<style scoped>
.total {
  font-variant-numeric: tabular-nums;
}
</style>
