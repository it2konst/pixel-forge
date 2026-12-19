<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { storeToRefs } from 'pinia'
import { iconCheck, iconClose, iconCopy } from '@/icons'
import { useReturnFocus } from '@/composables/useReturnFocus'
import { pictureMarkup } from '@/web/markup'
import { useImagesStore } from '@/stores/images'
import { useNotificationsStore } from '@/stores/notifications'
import { useSettingsStore } from '@/stores/settings'
import { useUiStore } from '@/stores/ui'

const images = useImagesStore()
const ui = useUiStore()
const notifications = useNotificationsStore()
const { sizesAttribute, pathPrefix, placeholder } = storeToRefs(useSettingsStore())
const { t } = useI18n()

const item = computed(() =>
  images.items.find(
    (i) => i.id === ui.markupId && i.status === 'done' && i.results.length && i.width,
  ),
)

const open = computed({
  get: () => !!item.value,
  set: (value) => {
    if (!value) ui.markupId = null
  },
})

useReturnFocus(open)

// Compressed again or removed: nothing to show.
watch(item, (value) => {
  if (!value && ui.markupId !== null) ui.markupId = null
})

const responsive = computed(() => !!item.value?.results.some((r) => r.variants.length))

const markup = computed(() => {
  const i = item.value
  if (!i) return ''
  return pictureMarkup(
    {
      name: i.name,
      width: i.width!,
      height: i.height!,
      placeholder: i.placeholder,
      results: i.results,
    },
    { prefix: pathPrefix.value, sizes: sizesAttribute.value, placeholder: placeholder.value },
  )
})

const copied = ref(false)
let copiedTimer: ReturnType<typeof setTimeout> | undefined

async function copy() {
  try {
    await navigator.clipboard.writeText(markup.value)
    copied.value = true
    clearTimeout(copiedTimer)
    copiedTimer = setTimeout(() => (copied.value = false), 2000)
  } catch {
    notifications.notify(t('markup.copyFailed'))
  }
}
</script>

<template>
  <v-dialog v-model="open" max-width="760" scrollable aria-labelledby="markup-title">
    <v-card v-if="item" class="markup" color="surface">
      <div class="markup__head">
        <h2 id="markup-title" class="markup__title">
          {{ $t('markup.title') }}
          <span class="markup__name">{{ item.name }}</span>
        </h2>
        <v-btn
          :icon="iconClose"
          :aria-label="$t('markup.close')"
          size="small"
          @click="open = false"
        />
      </div>

      <v-card-text class="markup__body">
        <div class="markup__options">
          <v-text-field
            v-model="pathPrefix"
            :label="$t('markup.prefix')"
            :hint="$t('markup.prefixHint')"
            placeholder="/images/"
            persistent-hint
            density="compact"
            variant="outlined"
            spellcheck="false"
          />
          <v-text-field
            v-if="responsive"
            v-model="sizesAttribute"
            :label="$t('markup.sizes')"
            :hint="$t('markup.sizesHint')"
            placeholder="100vw"
            persistent-hint
            density="compact"
            variant="outlined"
            spellcheck="false"
          />
          <!-- A field that does nothing would only confuse: say how to make it useful. -->
          <p v-else class="markup__note">{{ $t('markup.sizesOff') }}</p>
        </div>
        <v-switch
          v-if="item.placeholder"
          v-model="placeholder"
          :label="$t('markup.placeholder')"
          :hint="$t('markup.placeholderHint')"
          persistent-hint
          color="primary"
          density="compact"
          inset
          class="mb-2"
        />
        <p v-else class="markup__note mb-3">{{ $t('markup.placeholderNone') }}</p>

        <div class="markup__code-wrap">
          <pre
            class="markup__code"
            tabindex="0"
            :aria-label="$t('markup.code')"
          ><code>{{ markup }}</code></pre>
          <v-btn
            :prepend-icon="copied ? iconCheck : iconCopy"
            color="primary"
            variant="flat"
            size="small"
            class="markup__copy"
            @click="copy"
          >
            {{ copied ? $t('markup.copied') : $t('markup.copy') }}
          </v-btn>
        </div>

        <ul class="markup__tips">
          <li>{{ $t('markup.tipAlt') }}</li>
          <li>{{ $t('markup.tipLcp') }}</li>
          <li>{{ $t('markup.tipFiles') }}</li>
        </ul>
      </v-card-text>
    </v-card>
  </v-dialog>
</template>

<style scoped>
.markup__head {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 8px 4px 24px;
}
.markup__title {
  flex: 1;
  min-width: 0;
  margin: 0;
  font-size: 1.125rem;
  font-weight: 600;
}
.markup__name {
  display: block;
  overflow: hidden;
  font-size: 0.875rem;
  font-weight: 400;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}
.markup__options {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px 16px;
  margin-bottom: 8px;
}
.markup__note {
  margin: 0;
  font-size: 0.8125rem;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}
.markup__code-wrap {
  position: relative;
}
.markup__code {
  max-height: 320px;
  overflow: auto;
  margin: 0;
  padding: 16px;
  padding-top: 48px;
  border-radius: 8px;
  background: rgb(var(--v-theme-workspace));
  font-family: var(--pf-font-mono);
  font-size: 0.8125rem;
  line-height: 1.6;
  white-space: pre;
}
.markup__code:focus-visible {
  outline: 2px solid rgb(var(--v-theme-primary));
}
.markup__copy {
  position: absolute;
  top: 8px;
  right: 8px;
}
.markup__tips {
  margin: 12px 0 0;
  padding-left: 20px;
  font-size: 0.8125rem;
  line-height: 1.5;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}
.markup__tips li + li {
  margin-top: 4px;
}
@media (max-width: 600px) {
  .markup__options {
    grid-template-columns: 1fr;
  }
}
</style>
