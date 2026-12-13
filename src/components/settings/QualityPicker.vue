<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { useI18n } from 'vue-i18n'
import { formatScore } from '@/images/format'
import { TARGET_SCORES, isSmartTarget } from '@/quality/targets'
import { QUALITY_TARGETS } from '@/settings/options'
import { useSettingsStore } from '@/stores/settings'

const { target, manualQuality, formats } = storeToRefs(useSettingsStore())
const { locale } = useI18n()
</script>

<template>
  <v-radio-group
    v-model="target"
    density="compact"
    color="primary"
    hide-details
    :aria-label="$t('settings.quality')"
  >
    <v-radio v-for="t in QUALITY_TARGETS" :key="t" :value="t" class="quality-option">
      <template #label>
        <span class="option">
          <span class="option__title">{{ $t(`quality.${t}.name`) }}</span>
          <span class="option__hint">{{ $t(`quality.${t}.hint`) }}</span>
          <span v-if="isSmartTarget(t)" class="option__score">
            SSIM ≥ {{ formatScore(TARGET_SCORES[t], locale) }}
          </span>
        </span>
      </template>
    </v-radio>
  </v-radio-group>

  <v-slider
    v-if="target === 'manual'"
    v-model="manualQuality"
    :min="1"
    :max="100"
    :step="1"
    color="primary"
    density="compact"
    hide-details
    class="mt-2"
    :aria-label="$t('quality.value')"
  >
    <template #append>
      <span class="value">{{ manualQuality }}</span>
    </template>
  </v-slider>

  <p v-if="isSmartTarget(target)" class="note">{{ $t('quality.searchNote') }}</p>
  <p v-if="formats.includes('png')" class="note">{{ $t('quality.pngNote') }}</p>
</template>

<style scoped>
.quality-option {
  /* The group shares its height equally by default, which pushed a short
     option's text down below its radio. Size each to its own text instead. */
  flex: 0 0 auto;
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
.option__score {
  font-family: var(--pf-font-mono);
  font-size: 0.75rem;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}
.option__hint {
  font-size: 0.8125rem;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}
.note {
  margin-top: 8px;
  font-size: 0.8125rem;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}
.value {
  min-width: 3ch;
  text-align: end;
  font-family: var(--pf-font-mono);
  font-variant-numeric: tabular-nums;
}
</style>
