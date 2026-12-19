import { defineStore } from 'pinia'
import { useLocalStorage } from '@vueuse/core'
import { computed } from 'vue'
import { jobsFor, settingsKey } from '@/compress/jobs'
import { parseWidths } from '@/settings/widths'
import {
  DEFAULT_FORMATS,
  DEFAULT_MANUAL_QUALITY,
  DEFAULT_TARGET,
  QUALITY_TARGETS,
  parseFormats,
  toggleFormat,
  type OutputFormat,
} from '@/settings/options'
import { isIntIn, isOneOf, persisted } from './persisted'

/** What to produce and how hard to compress. Kept between visits. */
export const useSettingsStore = defineStore('settings', () => {
  const formats = useLocalStorage<OutputFormat[]>('pf:formats', [...DEFAULT_FORMATS], {
    serializer: { read: parseFormats, write: (value) => value.join(',') },
    writeDefaults: false,
  })
  const target = persisted('target', DEFAULT_TARGET, isOneOf(QUALITY_TARGETS))
  const manualQuality = persisted('quality', DEFAULT_MANUAL_QUALITY, isIntIn(1, 100))

  /** Whether to also make smaller copies for `srcset`, and at which widths. */
  const responsive = useLocalStorage('pf:responsive', false, { writeDefaults: false })
  const widths = useLocalStorage<number[]>('pf:widths', parseWidths(null), {
    serializer: { read: parseWidths, write: (value) => value.join(',') },
    writeDefaults: false,
  })

  /** Markup options. They change only the HTML, never the files. */
  const sizesAttribute = useLocalStorage('pf:sizes', '100vw', { writeDefaults: false })
  const pathPrefix = useLocalStorage('pf:prefix', '', { writeDefaults: false })
  const placeholder = useLocalStorage('pf:placeholder', true, { writeDefaults: false })

  /** What to make from each image right now, and its fingerprint. */
  const jobs = computed(() => jobsFor(formats.value, target.value, manualQuality.value))
  /** Widths to request; empty when responsive copies are off. */
  const requestedWidths = computed(() => (responsive.value ? widths.value : []))
  const key = computed(() => settingsKey(jobs.value, requestedWidths.value))

  function toggle(format: OutputFormat) {
    formats.value = toggleFormat(formats.value, format)
  }

  return {
    formats,
    target,
    manualQuality,
    responsive,
    widths,
    requestedWidths,
    sizesAttribute,
    pathPrefix,
    placeholder,
    jobs,
    key,
    toggle,
  }
})
