<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useDisplay } from 'vuetify'
import { useEventListener } from '@vueuse/core'
import {
  iconClose,
  iconDownload,
  iconFit,
  iconNext,
  iconPrevious,
  iconZoomIn,
  iconZoomOut,
} from '@/icons'
import { FORMAT_INFO, outputName } from '@/codecs/formats'
import { neighbour, pickResult } from '@/compare/pick'
import { formatBytes, formatChange, formatScore } from '@/images/format'
import { useImagesStore } from '@/stores/images'
import { useUiStore } from '@/stores/ui'
import CompareStage from './CompareStage.vue'

const images = useImagesStore()
const ui = useUiStore()
const { t, locale } = useI18n()
const { xs } = useDisplay()

const stage = ref<InstanceType<typeof CompareStage>>()
/** Focus goes back here when the view closes: usually the card that opened it. */
let opener: HTMLElement | null = null
const scale = ref(1)
const split = ref(0.5)

/** Images that have something to compare, in list order. */
const comparable = computed(() => images.items.filter((i) => i.results.length && i.width))
const item = computed(() => comparable.value.find((i) => i.id === ui.compareId))
const result = computed(() => item.value && pickResult(item.value.results, ui.compareFormat))
const position = computed(() => (item.value ? comparable.value.indexOf(item.value) + 1 : 0))

const open = computed({
  get: () => ui.compareId !== null && !!item.value,
  set: (value) => {
    if (!value) ui.closeCompare()
  },
})

watch(open, (value) => {
  if (value) {
    opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
  } else if (opener?.isConnected) {
    // After the dialog's own focus handling, which would send it to <body>.
    requestAnimationFrame(() => opener?.focus())
  }
})

// The image lost its results (compressed again) or was removed: nothing to show.
watch(item, (value) => {
  if (!value && ui.compareId !== null) ui.closeCompare()
})

const size = (bytes: number) => formatBytes(bytes, locale.value)

const info = computed(() => {
  const i = item.value
  const r = result.value
  if (!i || !r) return null
  const label = FORMAT_INFO[r.format].label
  return {
    image: { width: i.width!, height: i.height! },
    original: `${i.format} · ${i.width}×${i.height} · ${size(i.size)}`,
    originalTag: t('compare.original'),
    resultTag: `${label} · ${size(r.size)}`,
    result: [
      size(r.size),
      formatChange(r.size / i.size, locale.value),
      r.quality === null ? t('results.lossless') : t('results.quality', { q: r.quality }),
      ...(r.score === null ? [] : [`SSIM ${formatScore(r.score, locale.value)}`]),
    ].join(' · '),
    grew: r.size > i.size,
    download: outputName(i.name, r.format),
    alt: {
      original: t('compare.originalAlt', { name: i.name }),
      result: t('compare.resultAlt', { format: label }),
    },
  }
})

const zoomText = computed(() =>
  new Intl.NumberFormat(locale.value, { style: 'percent', maximumFractionDigits: 0 }).format(
    scale.value,
  ),
)

function go(step: 1 | -1) {
  const next = item.value && neighbour(comparable.value, item.value, step)
  // Keep the format: flipping through images then compares like with like.
  if (next) ui.openCompare(next.id, result.value?.format ?? ui.compareFormat)
}

// On the document, not the card: clicking the image moves focus out of the
// dialog, and the shortcuts must keep working. The divider handles its own
// arrows and stops them from reaching here.
useEventListener(document, 'keydown', (event: KeyboardEvent) => {
  if (!open.value || event.altKey || event.ctrlKey || event.metaKey) return
  if (event.target instanceof HTMLInputElement) return
  const actions: Record<string, () => void> = {
    ArrowLeft: () => go(-1),
    ArrowRight: () => go(1),
    '+': () => stage.value?.zoomIn(),
    '=': () => stage.value?.zoomIn(),
    '-': () => stage.value?.zoomOut(),
    '0': () => stage.value?.fit(),
    '1': () => stage.value?.actualSize(),
  }
  const action = actions[event.key]
  if (!action) return
  event.preventDefault()
  action()
})
</script>

<template>
  <v-dialog
    v-model="open"
    fullscreen
    :scrim="false"
    transition="fade-transition"
    aria-labelledby="compare-title"
  >
    <v-card v-if="item && result && info" class="compare" color="surface">
      <div class="compare__bar compare__bar--top">
        <v-btn
          :icon="iconClose"
          :aria-label="$t('compare.close')"
          size="small"
          @click="ui.closeCompare()"
        />
        <h2 id="compare-title" class="compare__title">
          <span class="compare__name" :title="item.name">{{ item.name }}</span>
          <span v-if="comparable.length > 1" class="compare__count">
            {{ $t('compare.count', { n: position, total: comparable.length }) }}
          </span>
        </h2>
        <v-spacer />
        <template v-if="comparable.length > 1">
          <v-btn
            :icon="iconPrevious"
            :aria-label="$t('compare.previous')"
            size="small"
            @click="go(-1)"
          />
          <v-btn :icon="iconNext" :aria-label="$t('compare.next')" size="small" @click="go(1)" />
        </template>
      </div>

      <div class="compare__main">
        <CompareStage
          ref="stage"
          v-model:split="split"
          class="compare__stage"
          :image="info.image"
          :original-url="item.url"
          :result-url="result.url"
          :original-label="info.originalTag"
          :result-label="info.resultTag"
          :original-alt="info.alt.original"
          :result-alt="info.alt.result"
          @scale="scale = $event"
        />

        <div class="compare__zoom" role="group" :aria-label="$t('compare.zoom')">
          <v-btn
            :icon="iconZoomOut"
            :aria-label="$t('compare.zoomOut')"
            size="small"
            @click="stage?.zoomOut()"
          />
          <v-btn
            class="compare__percent"
            size="small"
            :title="$t('compare.actualSize')"
            @click="stage?.actualSize()"
          >
            {{ zoomText }}<span class="d-sr-only">: {{ $t('compare.actualSize') }}</span>
          </v-btn>
          <v-btn
            :icon="iconZoomIn"
            :aria-label="$t('compare.zoomIn')"
            size="small"
            @click="stage?.zoomIn()"
          />
          <v-btn
            :icon="iconFit"
            :aria-label="$t('compare.fit')"
            :title="$t('compare.fit')"
            size="small"
            @click="stage?.fit()"
          />
        </div>
      </div>

      <div class="compare__bar compare__bar--bottom">
        <p v-if="!xs" class="compare__side">
          <span class="compare__label">{{ $t('compare.original') }}</span>
          <span class="compare__value">{{ info.original }}</span>
        </p>

        <v-btn-toggle
          :model-value="result.format"
          mandatory
          density="compact"
          variant="outlined"
          divided
          color="primary"
          class="compare__formats"
          :aria-label="$t('compare.formats')"
          @update:model-value="ui.compareFormat = $event"
        >
          <v-btn v-for="r in item.results" :key="r.format" :value="r.format" size="small">
            {{ FORMAT_INFO[r.format].label }}
          </v-btn>
        </v-btn-toggle>

        <p class="compare__side compare__side--end">
          <span class="compare__value" :class="info.grew ? 'text-warning' : 'text-success'">{{
            info.result
          }}</span>
          <v-btn
            :href="result.url"
            :download="info.download"
            :prepend-icon="iconDownload"
            color="primary"
            variant="tonal"
            size="small"
          >
            {{ $t('compare.download') }}
          </v-btn>
        </p>
      </div>
    </v-card>
  </v-dialog>
</template>

<style scoped>
.compare {
  display: flex;
  flex-direction: column;
  height: 100dvh;
  border-radius: 0;
}
.compare__bar {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: none;
  padding: 6px 8px;
  background: rgb(var(--v-theme-surface));
}
.compare__bar--top {
  min-height: 48px;
  border-bottom: thin solid rgba(var(--v-border-color), var(--v-border-opacity));
}
.compare__bar--bottom {
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 8px 16px;
  padding-inline: 16px;
  border-top: thin solid rgba(var(--v-border-color), var(--v-border-opacity));
}
.compare__title {
  display: flex;
  align-items: baseline;
  gap: 10px;
  min-width: 0;
  margin: 0;
  font-size: 1rem;
  font-weight: 600;
}
.compare__name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.compare__count {
  flex: none;
  font-size: 0.8125rem;
  font-weight: 400;
  font-variant-numeric: tabular-nums;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}
.compare__main {
  position: relative;
  flex: 1;
  min-height: 0;
}
.compare__stage {
  position: absolute;
  inset: 0;
}
.compare__zoom {
  position: absolute;
  bottom: 16px;
  left: 50%;
  display: flex;
  align-items: center;
  padding: 2px;
  border: thin solid rgba(var(--v-border-color), var(--v-border-opacity));
  border-radius: 999px;
  background: rgb(var(--v-theme-surface));
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.18);
  transform: translateX(-50%);
}
.compare__percent {
  min-width: 4.5rem;
  font-variant-numeric: tabular-nums;
}
.compare__side {
  display: flex;
  align-items: center;
  gap: 8px 12px;
  flex: 1 1 0;
  min-width: 0;
  margin: 0;
  font-size: 0.8125rem;
}
.compare__side--end {
  justify-content: flex-end;
}
.compare__label {
  font-weight: 600;
}
.compare__value {
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.compare__formats {
  flex: none;
}
@media (max-width: 600px) {
  .compare__bar--bottom {
    padding-inline: 8px;
  }
  .compare__formats {
    order: -1;
    width: 100%;
    justify-content: center;
  }
  .compare__side--end {
    justify-content: space-between;
  }
}
</style>
