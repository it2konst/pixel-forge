<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { iconPrivate } from '@/icons'
import { hasMetadata, type MetadataReport } from '@/images/metadata'

const props = defineProps<{ report: MetadataReport }>()
const { t, locale } = useI18n()

/** "Removed: location, camera, date taken", the things people care about first. */
const removed = computed(() => {
  const r = props.report
  const parts = [
    r.location && t('metadata.location'),
    r.camera && t('metadata.camera'),
    r.date && t('metadata.date'),
    r.exif && !r.location && !r.camera && !r.date && t('metadata.exif'),
    r.xmp && t('metadata.xmp'),
    r.profile && t('metadata.profile'),
  ].filter((part): part is string => !!part)
  return new Intl.ListFormat(locale.value, { type: 'conjunction' }).format(parts)
})

/** The details, for the tooltip and screen readers. */
const details = computed(() => {
  const r = props.report
  return [
    r.camera && t('metadata.cameraValue', { camera: r.camera }),
    r.date && t('metadata.dateValue', { date: r.date }),
    r.orientation && r.orientation !== 1 && t('metadata.rotated'),
    r.profile && t('metadata.profileValue'),
  ]
    .filter(Boolean)
    .join(' · ')
})
</script>

<template>
  <p v-if="hasMetadata(report)" class="note" :title="details || undefined">
    <v-icon :icon="iconPrivate" size="14" :color="report.location ? 'warning' : undefined" />
    <span>
      {{ $t('metadata.removed', { list: removed }) }}
      <span v-if="details" class="d-sr-only">. {{ details }}</span>
    </span>
  </p>
</template>

<style scoped>
.note {
  display: flex;
  align-items: flex-start;
  gap: 4px;
  margin: 4px 0 0;
  font-size: 0.75rem;
  line-height: 1.35;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}
.note .v-icon {
  margin-top: 1px;
}
</style>
