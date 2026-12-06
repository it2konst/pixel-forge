<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { iconAddImages } from '@/icons'
import { INPUT_FORMATS, MAX_FILE_BYTES } from '@/images/accept'
import { formatBytes } from '@/images/format'

defineEmits<{ pick: [] }>()

const { locale } = useI18n()

/** "JPEG, PNG, WebP, AVIF, GIF or BMP, up to 50 MB each", in the current language. */
const hint = computed(() => ({
  formats: new Intl.ListFormat(locale.value, { type: 'disjunction' }).format(INPUT_FORMATS),
  max: formatBytes(MAX_FILE_BYTES, locale.value),
}))
</script>

<template>
  <section class="drop-zone" :aria-label="$t('intake.title')">
    <v-icon :icon="iconAddImages" size="48" color="primary" class="drop-zone__icon" />
    <h1 class="drop-zone__title">{{ $t('intake.title') }}</h1>
    <p class="drop-zone__or">{{ $t('intake.or') }}</p>
    <v-btn color="primary" variant="flat" size="large" @click="$emit('pick')">
      {{ $t('intake.choose') }}
    </v-btn>
    <p class="drop-zone__hint">{{ $t('intake.hint', hint) }}</p>
  </section>
</template>

<style scoped>
.drop-zone {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  width: min(560px, 100%);
  padding: 48px 32px;
  border: 2px dashed rgba(var(--v-border-color), 0.28);
  border-radius: 20px;
  background: rgb(var(--v-theme-surface));
  text-align: center;
}
.drop-zone > * {
  margin: 0;
}
.drop-zone__icon {
  margin-bottom: 8px;
}
.drop-zone__title {
  font-size: 1.375rem;
  font-weight: 600;
  letter-spacing: -0.01em;
  line-height: 1.3;
}
.drop-zone__or {
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}
.drop-zone__hint {
  max-width: 40ch;
  margin-top: 12px;
  font-size: 0.875rem;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}
@media (max-width: 600px) {
  .drop-zone {
    padding: 32px 20px;
  }
}
</style>
