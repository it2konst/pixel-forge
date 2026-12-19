<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { iconDownload } from '@/icons'
import { FORMAT_INFO, outputName } from '@/codecs/formats'
import { itemProgress } from '@/batch/progress'
import { formatBytes, formatChange, formatDuration, formatScore } from '@/images/format'
import type { ImageItem } from '@/stores/images'

const props = defineProps<{ item: ImageItem }>()

const { t, locale } = useI18n()

const rows = computed(() => {
  const smallest = Math.min(...props.item.results.map((r) => r.size))
  return props.item.results.map((result) => {
    const ratio = result.size / props.item.size
    return {
      ...result,
      label: FORMAT_INFO[result.format].label,
      name: outputName(props.item.name, result.format),
      sizeText: formatBytes(result.size, locale.value),
      change: formatChange(ratio, locale.value),
      grew: ratio > 1,
      best: props.item.results.length > 1 && result.size === smallest,
      details: [
        result.quality === null
          ? t('results.lossless')
          : result.score === null
            ? t('results.quality', { q: result.quality })
            : t(
                'results.found',
                {
                  q: result.quality,
                  score: formatScore(result.score, locale.value),
                  n: result.probes,
                },
                result.probes,
              ),
        formatDuration(result.ms, locale.value),
      ].join(' · '),
    }
  })
})

/** "Encoding AVIF…", or while searching "AVIF: trying quality 58…". */
const progress = computed(() => {
  const { encoding, probe } = props.item
  if (!encoding) return t('results.decoding')
  const format = FORMAT_INFO[encoding].label
  return probe
    ? t('results.searching', { format, q: probe.quality })
    : t('results.encoding', { format })
})

/** "Sizes: 640 · 1280 · 1600 px" when smaller copies were made. */
const sizes = computed(() => {
  const variants = props.item.results[0]?.variants ?? []
  if (!variants.length || !props.item.width) return ''
  const list = [...variants.map((v) => v.width), props.item.width].join(' · ')
  return t('sizes.list', { list })
})

const errorText = computed(() => {
  const { error, errorFormat } = props.item
  if (!error) return ''
  if (error === 'encode' && errorFormat) {
    return t('results.error.encodeFormat', { format: FORMAT_INFO[errorFormat].label })
  }
  return t(`results.error.${error}`)
})
</script>

<template>
  <div class="results">
    <ul v-if="rows.length" class="results__list" :aria-label="$t('results.title')">
      <li v-for="row in rows" :key="row.format" :class="{ 'is-best': row.best }">
        <!-- The whole row downloads: a bigger target than an icon, and it fits narrow cards. -->
        <a
          :href="row.url"
          :download="row.name"
          class="results__link"
          :title="`${row.details}${row.grew ? ` · ${$t('results.grew')}` : ''}`"
        >
          <!-- Read as "Download AVIF 2.3 kB −96%": the visible text stays part of the name. -->
          <span class="d-sr-only">{{ $t('results.download') }}</span>
          <span class="results__format">{{ row.label }}</span>
          <span class="results__size">{{ row.sizeText }}</span>
          <span class="results__change" :class="row.grew ? 'text-warning' : 'text-success'">{{
            row.change
          }}</span>
          <v-icon :icon="iconDownload" size="16" class="results__icon" />
        </a>
      </li>
    </ul>

    <p v-if="sizes" class="results__sizes">{{ sizes }}</p>

    <p v-if="item.status === 'working'" class="results__progress" role="status">
      <v-progress-circular indeterminate size="14" width="2" color="primary" />
      {{ progress }}
    </p>
    <v-progress-linear
      v-if="item.status === 'working'"
      :model-value="itemProgress(item) * 100"
      color="primary"
      height="3"
      rounded
      class="results__bar"
      :aria-label="$t('batch.progress')"
    />
    <v-chip v-else-if="item.status === 'waiting'" size="small" variant="tonal" label>
      {{ $t('images.status.waiting') }}
    </v-chip>
    <p v-else-if="item.status === 'error'" class="results__error text-error" role="alert">
      {{ errorText }}
    </p>
  </div>
</template>

<style scoped>
.results {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 6px;
  container-type: inline-size;
}
.results__list {
  width: 100%;
  margin: 0;
  padding: 0;
  list-style: none;
}
.results__link {
  display: grid;
  grid-template-columns: 2.75rem 1fr auto 16px;
  align-items: center;
  gap: 6px;
  min-height: 30px;
  margin-inline: -6px;
  padding-inline: 6px;
  border-radius: 6px;
  color: inherit;
  font-size: 0.8125rem;
  font-variant-numeric: tabular-nums;
  text-decoration: none;
}
.results__link:hover {
  background: rgba(var(--v-theme-on-surface), var(--v-hover-opacity));
}
.results__link:focus-visible {
  outline: 2px solid rgb(var(--v-theme-primary));
  outline-offset: -2px;
}
.results__icon {
  opacity: var(--v-medium-emphasis-opacity);
}
.results__link:hover .results__icon,
.results__link:focus-visible .results__icon {
  opacity: 1;
}
/* Two cards side by side on a phone: tighter numbers. */
@container (max-width: 170px) {
  .results__link {
    grid-template-columns: 2.5rem 1fr auto 14px;
    gap: 3px;
  }
  .results__size,
  .results__change {
    font-size: 0.6875rem;
  }
}
.results__format {
  font-size: 0.8125rem;
  font-weight: 600;
}
.results__size {
  font-family: var(--pf-font-mono);
  font-size: 0.75rem;
}
.is-best .results__size {
  color: rgb(var(--v-theme-primary));
  font-weight: 600;
}
.results__change {
  font-family: var(--pf-font-mono);
  font-size: 0.75rem;
  text-align: end;
}
.results__progress {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0;
  min-height: 24px;
  font-size: 0.8125rem;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}
.results__sizes {
  margin: 0;
  font-size: 0.75rem;
  font-variant-numeric: tabular-nums;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}
.results__bar {
  width: 100%;
}
.results__error {
  margin: 0;
  font-size: 0.8125rem;
  line-height: 1.4;
}
</style>
