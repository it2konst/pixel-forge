<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { OUTPUT_FORMATS } from '@/settings/options'
import { useSettingsStore } from '@/stores/settings'

const settings = useSettingsStore()
const { formats } = storeToRefs(settings)
</script>

<template>
  <div class="format-picker">
    <v-checkbox
      v-for="format in OUTPUT_FORMATS"
      :key="format"
      :model-value="formats.includes(format)"
      :disabled="formats.length === 1 && formats.includes(format)"
      density="compact"
      color="primary"
      hide-details
      class="format-picker__item"
      @update:model-value="settings.toggle(format)"
    >
      <template #label>
        <span class="option">
          <span class="option__title">{{ $t(`formats.${format}.name`) }}</span>
          <span class="option__hint">{{ $t(`formats.${format}.hint`) }}</span>
        </span>
      </template>
    </v-checkbox>
    <p class="note">{{ $t('formats.note') }}</p>
  </div>
</template>

<style scoped>
.format-picker__item :deep(.v-selection-control) {
  align-items: flex-start;
  min-height: 0;
  padding-block: 4px;
}
.option {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding-top: 8px;
  line-height: 1.3;
}
.option__title {
  font-weight: 600;
  color: rgb(var(--v-theme-on-surface));
}
.option__hint,
.note {
  font-size: 0.8125rem;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}
.note {
  margin-top: 8px;
}
</style>
