<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { iconRemove } from '@/icons'
import { formatBytes } from '@/images/format'
import type { ImageItem } from '@/stores/images'

const props = defineProps<{ item: ImageItem }>()
defineEmits<{ remove: [] }>()

const { locale } = useI18n()
const size = computed(() => formatBytes(props.item.size, locale.value))
</script>

<template>
  <article class="image-card">
    <div class="image-card__preview">
      <!-- The name is right below, so the picture itself needs no alt text. -->
      <img :src="item.url" alt="" loading="lazy" decoding="async" />
    </div>
    <div class="image-card__body">
      <div class="image-card__text">
        <h2 class="image-card__name" :title="item.name">{{ item.name }}</h2>
        <p class="image-card__meta">{{ item.format }} · {{ size }}</p>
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
    <div class="image-card__status">
      <v-chip size="small" variant="tonal" label>{{ $t(`images.status.${item.status}`) }}</v-chip>
    </div>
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
.image-card__status {
  margin-top: auto;
  padding: 8px 12px 12px;
}
</style>
