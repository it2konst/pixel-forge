import { describe, expect, it } from 'vitest'
import { PRESETS } from '@/codecs/presets'
import { jobsFor, jobsKey } from '../jobs'

describe('jobs', () => {
  it('makes one job per format, with each codec on its own scale', () => {
    expect(jobsFor(['avif', 'webp', 'png'], 'balanced', 75)).toEqual([
      { format: 'avif', quality: PRESETS.avif.balanced },
      { format: 'webp', quality: PRESETS.webp.balanced },
      { format: 'png', quality: null },
    ])
  })

  it('uses the manual quality for every lossy format', () => {
    expect(jobsFor(['avif', 'jpeg'], 'manual', 42).map((j) => j.quality)).toEqual([42, 42])
  })
})

describe('settings fingerprint', () => {
  it('lists formats and qualities', () => {
    expect(jobsKey(jobsFor(['avif', 'png'], 'manual', 60))).toBe('avif:60,png:-')
  })

  it('changes when anything that affects the files changes', () => {
    const base = jobsKey(jobsFor(['avif'], 'balanced', 75))
    expect(jobsKey(jobsFor(['avif'], 'small', 75))).not.toBe(base)
    expect(jobsKey(jobsFor(['avif', 'webp'], 'balanced', 75))).not.toBe(base)
  })

  it('stays the same when only an unused setting changes', () => {
    // The manual number does not matter for a preset, nor quality for PNG.
    expect(jobsKey(jobsFor(['avif'], 'balanced', 10))).toBe(
      jobsKey(jobsFor(['avif'], 'balanced', 90)),
    )
    expect(jobsKey(jobsFor(['png'], 'high', 75))).toBe(jobsKey(jobsFor(['png'], 'small', 75)))
  })

  it('matches when manual lands on a preset number', () => {
    const preset = jobsKey(jobsFor(['avif'], 'balanced', 75))
    expect(jobsKey(jobsFor(['avif'], 'manual', PRESETS.avif.balanced))).toBe(preset)
  })
})
