<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { WIDTH_OPTIONS, normalizeWidths } from '@/settings/widths'
import { useSettingsStore } from '@/stores/settings'

const { responsive, widths } = storeToRefs(useSettingsStore())
</script>

<template>
  <v-switch
    v-model="responsive"
    color="primary"
    density="compact"
    hide-details
    inset
    :label="$t('sizes.toggle')"
  />
  <p class="note">{{ $t('sizes.hint') }}</p>

  <fieldset v-if="responsive" class="widths">
    <legend class="widths__legend">{{ $t('sizes.widths') }}</legend>
    <!-- mandatory: the last width cannot be turned off. -->
    <v-chip-group
      :model-value="widths"
      multiple
      mandatory
      filter
      column
      selected-class="widths__chip--on"
      @update:model-value="widths = normalizeWidths($event)"
    >
      <v-chip
        v-for="w in WIDTH_OPTIONS"
        :key="w"
        :value="w"
        tag="button"
        type="button"
        :aria-pressed="widths.includes(w)"
        label
        size="small"
        variant="outlined"
        class="widths__chip"
      >
        {{ w }}
      </v-chip>
    </v-chip-group>
    <p class="note">{{ $t('sizes.widthsHint') }}</p>
  </fieldset>
</template>

<style scoped>
.note {
  margin-top: 8px;
  font-size: 0.8125rem;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}
.widths {
  margin: 12px 0 0;
  padding: 0;
  border: 0;
}
.widths__legend {
  margin-bottom: 6px;
  font-size: 0.8125rem;
  font-weight: 600;
}
.widths__chip {
  font-family: var(--pf-font-mono);
  font-variant-numeric: tabular-nums;
}
.widths__chip--on {
  color: rgb(var(--v-theme-primary));
  font-weight: 600;
}
</style>
