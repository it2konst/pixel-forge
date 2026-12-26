<script setup lang="ts">
import { computed } from 'vue'
import { useDisplay } from 'vuetify'
import { useEventListener } from '@vueuse/core'
import { iconFormats, iconQuality, iconSizes } from '@/icons'
import { useLatch } from '@/composables/useLatch'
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

// On phones and tablets the panel starts closed, so its controls are built
// when it first opens instead of slowing down the start.
const built = useLatch(() => open.value)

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
    <template v-if="built">
      <PanelSection :title="$t('settings.formats')" :icon="iconFormats">
        <FormatPicker />
      </PanelSection>

      <PanelSection :title="$t('settings.quality')" :icon="iconQuality">
        <QualityPicker />
      </PanelSection>

      <PanelSection :title="$t('settings.sizes')" :icon="iconSizes">
        <SizesPicker />
      </PanelSection>
    </template>
  </v-navigation-drawer>
</template>
