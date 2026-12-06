<script setup lang="ts">
import { iconPrivate } from '@/icons'
</script>

<template>
  <v-footer app height="32" color="surface" border="t" class="summary-bar">
    <slot />
    <v-spacer />
    <span class="private">
      <v-icon :icon="iconPrivate" size="14" />
      {{ $t('summary.private') }}
    </span>
  </v-footer>
</template>

<style scoped>
.summary-bar {
  gap: 16px;
  padding-inline: 12px;
  font-size: 0.8125rem;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
  white-space: nowrap;
  overflow: hidden;
}
.private {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
</style>
