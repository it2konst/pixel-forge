<script setup lang="ts">
import { defineAsyncComponent } from 'vue'
import { useThemeSync } from '@/composables/useThemeMode'
import { useLocaleSync } from '@/composables/useLocale'
import { useImageIntake } from '@/composables/useImageIntake'
import { useFileDrop } from '@/composables/useFileDrop'
import { useCompression } from '@/composables/useCompression'
import { usePaste } from '@/composables/usePaste'
import { useShortcuts } from '@/composables/useShortcuts'
import { useLatch } from '@/composables/useLatch'
import { useImagesStore } from '@/stores/images'
import { useUiStore } from '@/stores/ui'
import AppHeader from '@/components/layout/AppHeader.vue'
import SummaryBar from '@/components/layout/SummaryBar.vue'
import TotalSize from '@/components/layout/TotalSize.vue'
import SettingsPanel from '@/components/settings/SettingsPanel.vue'
import DropZone from '@/components/images/DropZone.vue'
import ImageList from '@/components/images/ImageList.vue'
import AppNotice from '@/components/feedback/AppNotice.vue'
import DropOverlay from '@/components/feedback/DropOverlay.vue'
import UpdateNotice from '@/components/feedback/UpdateNotice.vue'
import { useInstallPrompt } from '@/pwa/install'
import { listenForLaunches } from '@/pwa/launch'

// The dialogs load in their own chunks and are built the first time they
// open, which keeps both the first download and the start-up work small.
const CompareDialog = defineAsyncComponent(() => import('@/components/compare/CompareDialog.vue'))
const MarkupDialog = defineAsyncComponent(() => import('@/components/web/MarkupDialog.vue'))
const ShortcutsDialog = defineAsyncComponent(
  () => import('@/components/layout/ShortcutsDialog.vue'),
)

useThemeSync()
useLocaleSync()
const images = useImagesStore()
const ui = useUiStore()
const compareUsed = useLatch(() => ui.compareId !== null)
const markupUsed = useLatch(() => ui.markupId !== null)
const helpUsed = useLatch(() => ui.helpOpen)
const intake = useImageIntake()
const { dragging } = useFileDrop()
useCompression()
usePaste()
useShortcuts()
// Started here, at once: the browser may offer installing before the header needs it.
useInstallPrompt()
listenForLaunches(window.launchQueue, (files) => intake.add(files))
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
        <DropZone @pick="intake.pick" @pick-folder="intake.pickFolder" />
      </div>
    </v-main>
    <AppNotice />
    <UpdateNotice />
    <DropOverlay :active="dragging" />
    <CompareDialog v-if="compareUsed" />
    <MarkupDialog v-if="markupUsed" />
    <ShortcutsDialog v-if="helpUsed" />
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
