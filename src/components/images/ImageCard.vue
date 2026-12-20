<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { iconBroken, iconCode, iconCompare, iconRemove } from '@/icons'
import { formatBytes } from '@/images/format'
import type { ImageItem } from '@/stores/images'
import { useUiStore } from '@/stores/ui'
import ImageResults from './ImageResults.vue'
import MetadataNote from './MetadataNote.vue'

const props = defineProps<{ item: ImageItem }>()
defineEmits<{ remove: [] }>()

const { locale } = useI18n()
const ui = useUiStore()

/** Once there is a result, the preview opens the comparison view. */
const comparable = computed(() => props.item.results.length > 0 && !!props.item.width)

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
  <article class="image-card" :data-image-id="item.id">
    <component
      :is="comparable ? 'button' : 'div'"
      class="image-card__preview"
      :type="comparable ? 'button' : undefined"
      :aria-label="comparable ? $t('compare.open', { name: item.name }) : undefined"
      @click="comparable && ui.openCompare(item.id)"
    >
      <!-- The name is right below, so the picture itself needs no alt text. -->
      <v-icon v-if="broken" :icon="iconBroken" size="40" class="image-card__broken" />
      <img v-else :src="item.url" alt="" loading="lazy" decoding="async" @error="broken = true" />
      <span v-if="comparable" class="image-card__hint" aria-hidden="true">
        <v-icon :icon="iconCompare" size="18" />
        {{ $t('compare.hint') }}
      </span>
    </component>
    <div class="image-card__body">
      <div class="image-card__text">
        <h2 class="image-card__name" :title="item.name">{{ item.name }}</h2>
        <p class="image-card__meta">{{ meta }}</p>
        <MetadataNote v-if="item.metadata && item.status === 'done'" :report="item.metadata" />
      </div>
      <v-btn
        v-if="comparable && item.status === 'done'"
        :icon="iconCode"
        :aria-label="$t('markup.open', { name: item.name })"
        :title="$t('markup.title')"
        size="small"
        density="comfortable"
        class="image-card__remove"
        @click="ui.markupId = item.id"
      />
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
button.image-card__preview {
  display: block;
  width: 100%;
  padding: 0;
  border: 0;
  cursor: zoom-in;
}
button.image-card__preview:focus-visible {
  outline: 3px solid rgb(var(--v-theme-primary));
  outline-offset: -3px;
}
.image-card__hint {
  position: absolute;
  right: 8px;
  bottom: 8px;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 10px 2px 8px;
  border-radius: 999px;
  background: rgba(20, 21, 23, 0.72);
  color: #f2f2f3;
  font-size: 0.75rem;
  opacity: 0;
  transition: opacity 0.15s;
}
.image-card__preview:hover .image-card__hint,
.image-card__preview:focus-visible .image-card__hint {
  opacity: 1;
}
/* Touch screens have no hover: keep the hint visible. */
@media (hover: none) {
  .image-card__hint {
    opacity: 1;
  }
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
