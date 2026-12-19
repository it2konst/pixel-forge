import { describe, expect, it } from 'vitest'
import { PRESETS } from '@/codecs/presets'
import { jobsFor, jobsKey, settingsKey } from '../jobs'

describe('jobs', () => {
  it('asks lossy formats to search for the goal, starting from their preset', () => {
    expect(jobsFor(['avif', 'webp', 'png'], 'balanced', 75)).toEqual([
      { format: 'avif', quality: PRESETS.avif.balanced, target: 'balanced' },
      { format: 'webp', quality: PRESETS.webp.balanced, target: 'balanced' },
      { format: 'png', quality: null },
    ])
  })

  it('uses the manual quality as is, with no search', () => {
    expect(jobsFor(['avif', 'jpeg'], 'manual', 42)).toEqual([
      { format: 'avif', quality: 42 },
      { format: 'jpeg', quality: 42 },
    ])
  })
})

describe('settings fingerprint', () => {
  it('lists formats with their goal or quality', () => {
    expect(jobsKey(jobsFor(['avif', 'png'], 'manual', 60))).toBe('avif:60,png:-')
    expect(jobsKey(jobsFor(['avif', 'webp'], 'high', 60))).toBe('avif:high,webp:high')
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

  it('tells a goal from a manual number that happens to equal its preset', () => {
    // The goal searches per image, so its results differ from a fixed number.
    const goal = jobsKey(jobsFor(['avif'], 'balanced', 75))
    expect(jobsKey(jobsFor(['avif'], 'manual', PRESETS.avif.balanced))).not.toBe(goal)
  })
})

describe('fingerprint with widths', () => {
  it('adds the widths only when copies are made', () => {
    const jobs = jobsFor(['avif'], 'balanced', 75)
    expect(settingsKey(jobs, [])).toBe('avif:balanced')
    expect(settingsKey(jobs, [640, 1280])).toBe('avif:balanced|w:640,1280')
  })
})
