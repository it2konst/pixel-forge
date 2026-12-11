<script setup lang="ts">
import { useDisplay } from 'vuetify'
import { iconAdd, iconClear, iconRedo } from '@/icons'
import { computed } from 'vue'
import { useImagesStore } from '@/stores/images'
import { useSettingsStore } from '@/stores/settings'
import ImageCard from './ImageCard.vue'

defineEmits<{ pick: [] }>()

const images = useImagesStore()
const settings = useSettingsStore()
const { xs } = useDisplay()

/**
 * Finished images whose results came from settings that have changed since.
 * An image that could not be read stays out: new settings will not fix it.
 */
const stale = computed(() =>
  images.items
    .filter(
      (i) =>
        (i.status === 'done' ||
          (i.status === 'error' && i.error !== 'decode' && i.error !== 'too-large')) &&
        i.settingsKey !== settings.key,
    )
    .map((i) => i.id),
)
</script>

<template>
  <section class="image-list" aria-labelledby="image-list-title">
    <header class="image-list__toolbar">
      <h1 id="image-list-title" class="image-list__title">
        {{ $t('images.title') }}
        <span class="image-list__count">{{ images.items.length }}</span>
      </h1>
      <v-spacer />
      <v-btn :prepend-icon="iconAdd" color="primary" variant="tonal" @click="$emit('pick')">
        {{ $t('images.add') }}
      </v-btn>
      <v-btn
        v-if="xs"
        :icon="iconClear"
        :aria-label="$t('images.clear')"
        :title="$t('images.clear')"
        @click="images.clear()"
      />
      <v-btn v-else :prepend-icon="iconClear" @click="images.clear()">
        {{ $t('images.clear') }}
      </v-btn>
    </header>

    <v-alert
      v-if="stale.length"
      type="info"
      variant="tonal"
      density="compact"
      class="image-list__stale"
    >
      <div class="image-list__stale-body">
        <span>{{ $t('images.stale', { n: stale.length }, stale.length) }}</span>
        <v-btn
          :prepend-icon="iconRedo"
          size="small"
          variant="flat"
          color="info"
          @click="images.requeue(stale)"
        >
          {{ $t('images.redo') }}
        </v-btn>
      </div>
    </v-alert>

    <ul class="image-list__grid">
      <li v-for="item in images.items" :key="item.id">
        <ImageCard :item="item" @remove="images.remove(item.id)" />
      </li>
    </ul>
  </section>
</template>

<style scoped>
.image-list {
  padding: 16px 24px 32px;
}
.image-list__toolbar {
  position: sticky;
  top: 48px;
  z-index: 1;
  display: flex;
  flex-wrap: nowrap;
  align-items: center;
  gap: 8px;
  margin: -16px -24px 16px;
  padding: 12px 24px;
  background: rgb(var(--v-theme-background));
}
.image-list__title {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0;
  font-size: 1.125rem;
  font-weight: 600;
}
.image-list__count {
  padding: 0 8px;
  border-radius: 999px;
  background: rgba(var(--v-theme-on-surface), 0.08);
  font-size: 0.8125rem;
  font-variant-numeric: tabular-nums;
  line-height: 1.6;
}
.image-list__stale {
  margin-bottom: 16px;
}
.image-list__stale-body {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 16px;
}
.image-list__grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 16px;
  margin: 0;
  padding: 0;
  list-style: none;
}
@media (max-width: 600px) {
  .image-list {
    padding-inline: 12px;
  }
  .image-list__toolbar {
    margin-inline: -12px;
    padding-inline: 12px;
  }
  .image-list__grid {
    grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
    gap: 12px;
  }
}
</style>
