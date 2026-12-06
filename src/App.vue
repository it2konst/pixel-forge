<script setup lang="ts">
import { useLocaleSync } from '@/composables/useLocale'
import AppHeader from '@/components/layout/AppHeader.vue'

useLocaleSync()
</script>

<template>
  <v-app>
    <AppHeader />
    <v-main>
      <p class="pa-4">{{ $t('app.tagline') }}</p>
    </v-main>
  </v-app>
</template>
