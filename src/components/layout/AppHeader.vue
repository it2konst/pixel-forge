<script setup lang="ts">
import { useDisplay } from 'vuetify'
import { iconGithub, iconKeyboard, iconSettings } from '@/icons'
import { useUiStore } from '@/stores/ui'
import AppLogo from './AppLogo.vue'
import InstallButton from './InstallButton.vue'
import LanguageMenu from './LanguageMenu.vue'
import ThemeMenu from './ThemeMenu.vue'

const ui = useUiStore()
const { smAndDown, xs } = useDisplay()

const REPO_URL = 'https://github.com/it2konst/pixel-forge'
</script>

<template>
  <v-app-bar density="compact" flat border="b" color="surface">
    <div class="d-flex align-center ga-2" :class="xs ? 'px-2' : 'px-3'">
      <AppLogo />
      <span class="app-title">{{ $t('app.name') }}</span>
    </div>

    <v-spacer />

    <InstallButton />
    <v-btn
      v-if="!xs"
      :href="REPO_URL"
      target="_blank"
      rel="noopener"
      :icon="iconGithub"
      :aria-label="$t('header.source')"
      size="small"
    />
    <v-btn
      v-if="!smAndDown"
      :icon="iconKeyboard"
      :aria-label="$t('shortcuts.title')"
      :title="`${$t('shortcuts.title')} (?)`"
      size="small"
      @click="ui.helpOpen = true"
    />
    <LanguageMenu />
    <ThemeMenu />
    <v-btn
      v-if="smAndDown"
      :icon="iconSettings"
      :aria-label="$t('settings.title')"
      :active="ui.settingsOpen"
      size="small"
      @click="ui.settingsOpen = !ui.settingsOpen"
    />
  </v-app-bar>
</template>

<style scoped>
.app-title {
  font-weight: 600;
  letter-spacing: -0.01em;
}
</style>
