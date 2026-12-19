<script setup lang="ts">
import { useThemeSync } from '@/composables/useThemeMode'
import { useLocaleSync } from '@/composables/useLocale'
import { useImageIntake } from '@/composables/useImageIntake'
import { useFileDrop } from '@/composables/useFileDrop'
import { useCompression } from '@/composables/useCompression'
import { useImagesStore } from '@/stores/images'
import AppHeader from '@/components/layout/AppHeader.vue'
import SummaryBar from '@/components/layout/SummaryBar.vue'
import TotalSize from '@/components/layout/TotalSize.vue'
import SettingsPanel from '@/components/settings/SettingsPanel.vue'
import DropZone from '@/components/images/DropZone.vue'
import ImageList from '@/components/images/ImageList.vue'
import AppNotice from '@/components/feedback/AppNotice.vue'
import DropOverlay from '@/components/feedback/DropOverlay.vue'
import CompareDialog from '@/components/compare/CompareDialog.vue'
import MarkupDialog from '@/components/web/MarkupDialog.vue'

useThemeSync()
useLocaleSync()
const images = useImagesStore()
const intake = useImageIntake()
const { dragging } = useFileDrop()
useCompression()
</script>

<template>
  <v-app>
    <!-- Order matters: header and summary bar span the full width, the panel fits between. -->
    <AppHeader />
    <SummaryBar :busy="images.items.length > 0">
      <TotalSize v-if="images.items.length" />
    </SummaryBar>
    <SettingsPanel />
    <v-main class="app-main">
      <ImageList v-if="images.items.length" @pick="intake.pick" />
      <div v-else class="app-main__empty">
        <DropZone @pick="intake.pick" />
      </div>
    </v-main>
    <AppNotice />
    <DropOverlay :active="dragging" />
    <CompareDialog />
    <MarkupDialog />
  </v-app>
</template>

<style scoped>
.app-main {
  min-height: 100dvh;
  background: rgb(var(--v-theme-background));
}
.app-main__empty {
  display: grid;
  place-items: center;
  min-height: 100%;
  padding: 24px;
}
</style>
