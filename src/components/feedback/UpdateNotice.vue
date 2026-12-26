<script setup lang="ts">
import { useAppUpdate } from '@/pwa/update'
import { useImagesStore } from '@/stores/images'

const images = useImagesStore()
const { needRefresh, update, dismiss } = useAppUpdate()
</script>

<template>
  <v-snackbar
    :model-value="needRefresh"
    :timeout="-1"
    location="bottom end"
    role="status"
    multi-line
  >
    {{ $t('pwa.updateReady') }}
    <template v-if="images.items.length"> {{ $t('pwa.updateClears') }}</template>
    <template #actions>
      <v-btn variant="text" @click="dismiss">{{ $t('pwa.later') }}</v-btn>
      <v-btn variant="text" color="primary" @click="update">{{ $t('pwa.reload') }}</v-btn>
    </template>
  </v-snackbar>
</template>
