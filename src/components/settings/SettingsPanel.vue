<script setup lang="ts">
import { computed } from 'vue'
import { useDisplay } from 'vuetify'
import { useEventListener } from '@vueuse/core'
import { iconFormats, iconQuality, iconSizes } from '@/icons'
import { useUiStore } from '@/stores/ui'
import PanelSection from './PanelSection.vue'
import FormatPicker from './FormatPicker.vue'
import QualityPicker from './QualityPicker.vue'
import SizesPicker from './SizesPicker.vue'

const ui = useUiStore()
const { smAndDown } = useDisplay()

// Docked on wide screens, a sliding drawer on tablets and phones.
const open = computed({
  get: () => !smAndDown.value || ui.settingsOpen,
  set: (value) => (ui.settingsOpen = value),
})

// The drawer covers the page on phones; Esc closes it, like a dialog.
useEventListener(document, 'keydown', (event: KeyboardEvent) => {
  if (event.key === 'Escape' && smAndDown.value && ui.settingsOpen) ui.settingsOpen = false
})
</script>

<template>
  <v-navigation-drawer
    v-model="open"
    location="end"
    width="320"
    :temporary="smAndDown"
    :permanent="!smAndDown"
    color="surface"
    :aria-label="$t('settings.title')"
    tag="aside"
  >
    <PanelSection :title="$t('settings.formats')" :icon="iconFormats">
      <FormatPicker />
    </PanelSection>

    <PanelSection :title="$t('settings.quality')" :icon="iconQuality">
      <QualityPicker />
    </PanelSection>

    <PanelSection :title="$t('settings.sizes')" :icon="iconSizes">
      <SizesPicker />
    </PanelSection>
  </v-navigation-drawer>
</template>
