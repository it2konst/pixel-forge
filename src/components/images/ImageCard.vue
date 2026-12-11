<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { iconBroken, iconRemove } from '@/icons'
import { formatBytes } from '@/images/format'
import type { ImageItem } from '@/stores/images'
import ImageResults from './ImageResults.vue'

const props = defineProps<{ item: ImageItem }>()
defineEmits<{ remove: [] }>()

const { locale } = useI18n()

/** The browser could not show the file; the card then shows an icon instead. */
const broken = ref(false)
const meta = computed(() => {
  const { format, width, height, size } = props.item
  const parts = [format]
  if (width && height) parts.push(`${width}\u00D7${height}`)
  parts.push(formatBytes(size, locale.value))
  return parts.join(' · ')
})
</script>

<template>
  <article class="image-card">
    <div class="image-card__preview">
      <!-- The name is right below, so the picture itself needs no alt text. -->
      <v-icon v-if="broken" :icon="iconBroken" size="40" class="image-card__broken" />
      <img v-else :src="item.url" alt="" loading="lazy" decoding="async" @error="broken = true" />
    </div>
    <div class="image-card__body">
      <div class="image-card__text">
        <h2 class="image-card__name" :title="item.name">{{ item.name }}</h2>
        <p class="image-card__meta">{{ meta }}</p>
      </div>
      <v-btn
        :icon="iconRemove"
        :aria-label="$t('images.remove', { name: item.name })"
        size="small"
        density="comfortable"
        class="image-card__remove"
        @click="$emit('remove')"
      />
    </div>
    <ImageResults :item="item" class="image-card__results" />
  </article>
</template>

<style scoped>
.image-card {
  height: 100%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: thin solid rgba(var(--v-border-color), var(--v-border-opacity));
  border-radius: 12px;
  background: rgb(var(--v-theme-surface));
}
.image-card__preview {
  position: relative;
  aspect-ratio: 4 / 3;
  /* Transparent pixels show as a checkerboard, as in image editors. */
  background: repeating-conic-gradient(
      rgb(var(--v-theme-checker-b)) 0% 25%,
      rgb(var(--v-theme-checker-a)) 0% 50%
    )
    0 0 / 16px 16px;
}
/* Out of the flow, so a tall image cannot stretch the card. */
.image-card__preview img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: contain;
}
.image-card__broken {
  position: absolute;
  inset: 0;
  margin: auto;
  opacity: 0.5;
}
.image-card__body {
  display: flex;
  align-items: flex-start;
  gap: 4px;
  padding: 10px 6px 0 12px;
}
.image-card__text {
  flex: 1;
  min-width: 0;
}
.image-card__name {
  overflow: hidden;
  margin: 0;
  font-size: 0.875rem;
  font-weight: 600;
  line-height: 1.4;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.image-card__meta {
  margin: 0;
  font-size: 0.8125rem;
  font-variant-numeric: tabular-nums;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}
.image-card__remove {
  margin-top: -4px;
}
.image-card__results {
  margin-top: auto;
  padding: 6px 6px 10px 12px;
}
</style>
