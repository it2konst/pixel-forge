<script setup lang="ts">
import { useThemeSync } from '@/composables/useThemeMode'
import { useLocaleSync } from '@/composables/useLocale'
import AppHeader from '@/components/layout/AppHeader.vue'
import SummaryBar from '@/components/layout/SummaryBar.vue'
import SettingsPanel from '@/components/settings/SettingsPanel.vue'
import DropZone from '@/components/images/DropZone.vue'

useThemeSync()
useLocaleSync()
</script>

<template>
  <v-app>
    <!-- Order matters: header and summary bar span the full width, the panel fits between. -->
    <AppHeader />
    <SummaryBar />
    <SettingsPanel />
    <v-main class="app-main">
      <div class="app-main__empty">
        <DropZone />
      </div>
    </v-main>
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
