<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { iconInstall } from '@/icons'
import { useInstallPrompt } from '@/pwa/install'
import { useNotificationsStore } from '@/stores/notifications'

const { canInstall, install } = useInstallPrompt()
const notifications = useNotificationsStore()
const { t } = useI18n()

async function onClick() {
  if ((await install()) === 'accepted') notifications.notify(t('pwa.installed'))
}
</script>

<template>
  <v-tooltip
    v-if="canInstall"
    :text="$t('pwa.install')"
    :aria-label="$t('pwa.install')"
    location="bottom"
  >
    <template #activator="{ props }">
      <v-btn
        v-bind="props"
        :icon="iconInstall"
        :aria-label="$t('pwa.install')"
        size="small"
        @click="onClick"
      />
    </template>
  </v-tooltip>
</template>
