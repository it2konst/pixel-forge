<script setup lang="ts">
import { computed } from 'vue'
import { iconClose } from '@/icons'
import { COMPARE_SHORTCUTS, SHORTCUTS, formatShortcut, isApple } from '@/shortcuts/keymap'
import { useReturnFocus } from '@/composables/useReturnFocus'
import { useUiStore } from '@/stores/ui'

const ui = useUiStore()
const open = computed({
  get: () => ui.helpOpen,
  set: (value) => (ui.helpOpen = value),
})
useReturnFocus(open)

const mac = isApple()
const list = SHORTCUTS.map((s) => ({ action: s.action, keys: formatShortcut(s, mac) }))
const pasteKeys = [mac ? '\u2318V' : 'Ctrl+V']
</script>

<template>
  <v-dialog v-model="open" max-width="520" aria-labelledby="shortcuts-title">
    <v-card color="surface">
      <div class="head">
        <h2 id="shortcuts-title" class="head__title">{{ $t('shortcuts.title') }}</h2>
        <v-btn
          :icon="iconClose"
          :aria-label="$t('shortcuts.close')"
          size="small"
          @click="open = false"
        />
      </div>
      <v-card-text>
        <h3 class="group">{{ $t('shortcuts.list') }}</h3>
        <dl class="keys">
          <div class="keys__row">
            <dt>
              <kbd v-for="k in pasteKeys" :key="k">{{ k }}</kbd>
            </dt>
            <dd>{{ $t('shortcuts.actions.paste') }}</dd>
          </div>
          <div v-for="s in list" :key="s.action" class="keys__row">
            <dt>
              <kbd v-for="k in s.keys" :key="k">{{ k }}</kbd>
            </dt>
            <dd>{{ $t(`shortcuts.actions.${s.action}`) }}</dd>
          </div>
        </dl>

        <h3 class="group">{{ $t('shortcuts.compare') }}</h3>
        <dl class="keys">
          <div v-for="s in COMPARE_SHORTCUTS" :key="s.action" class="keys__row">
            <dt>
              <kbd v-for="k in s.keys" :key="k">{{ k }}</kbd>
            </dt>
            <dd>{{ $t(`shortcuts.compareActions.${s.action}`) }}</dd>
          </div>
        </dl>
      </v-card-text>
    </v-card>
  </v-dialog>
</template>

<style scoped>
.head {
  display: flex;
  align-items: center;
  padding: 12px 8px 0 24px;
}
.head__title {
  flex: 1;
  margin: 0;
  font-size: 1.125rem;
  font-weight: 600;
}
.group {
  margin: 8px 0 6px;
  font-size: 0.8125rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}
.keys {
  margin: 0 0 12px;
}
.keys__row {
  display: grid;
  grid-template-columns: 11rem 1fr;
  align-items: center;
  gap: 12px;
  padding: 5px 0;
  border-bottom: thin solid rgba(var(--v-border-color), var(--v-border-opacity));
}
.keys__row dt {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}
.keys__row dd {
  margin: 0;
  font-size: 0.875rem;
}
kbd {
  min-width: 1.75rem;
  padding: 1px 6px;
  border: thin solid rgba(var(--v-border-color), 0.24);
  border-bottom-width: 2px;
  border-radius: 5px;
  background: rgb(var(--v-theme-surface-light));
  font-family: var(--pf-font-mono);
  font-size: 0.75rem;
  text-align: center;
}
@media (max-width: 480px) {
  .keys__row {
    grid-template-columns: 8.5rem 1fr;
  }
}
</style>
