import { defineStore } from 'pinia'
import { useLocalStorage } from '@vueuse/core'
import { computed } from 'vue'
import { jobsFor, jobsKey } from '@/compress/jobs'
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

  /** What to make from each image right now, and its fingerprint. */
  const jobs = computed(() => jobsFor(formats.value, target.value, manualQuality.value))
  const key = computed(() => jobsKey(jobs.value))

  function toggle(format: OutputFormat) {
    formats.value = toggleFormat(formats.value, format)
  }

  return { formats, target, manualQuality, jobs, key, toggle }
})
