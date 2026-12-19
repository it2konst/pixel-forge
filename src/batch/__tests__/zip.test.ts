import { describe, expect, it } from 'vitest'
import { unzipSync } from 'fflate'
import { buildZip, uniqueName, zipEntries, zipName } from '../zip'

describe('unique names', () => {
  it('keeps a free name and numbers the repeats', () => {
    const used = new Set<string>()
    expect(uniqueName('photo.avif', used)).toBe('photo.avif')
    expect(uniqueName('photo.avif', used)).toBe('photo (2).avif')
    expect(uniqueName('photo.avif', used)).toBe('photo (3).avif')
  })

  it('treats names that differ only in case as the same', () => {
    const used = new Set<string>()
    uniqueName('Photo.avif', used)
    expect(uniqueName('photo.AVIF', used)).toBe('photo (2).AVIF')
  })

  it('copes with names without an extension or starting with a dot', () => {
    const used = new Set<string>()
    expect(uniqueName('scan', used)).toBe('scan')
    expect(uniqueName('scan', used)).toBe('scan (2)')
    expect(uniqueName('.hidden', used)).toBe('.hidden')
    expect(uniqueName('.hidden', used)).toBe('.hidden (2)')
  })
})

const blob = (text: string) => new Blob([text])

describe('archive', () => {
  const items = [
    {
      status: 'done' as const,
      name: 'cat.png',
      results: [
        { format: 'avif', blob: blob('A1'), variants: [{ width: 640, blob: blob('A1s') }] },
        { format: 'webp', blob: blob('W1'), variants: [] },
      ] as never,
    },
    {
      status: 'working' as const,
      name: 'busy.jpg',
      results: [{ format: 'avif', blob: blob('X'), variants: [] }] as never,
    },
    // Same name from another folder.
    {
      status: 'done' as const,
      name: 'cat.jpg',
      results: [{ format: 'avif', blob: blob('A2'), variants: [] }] as never,
    },
  ]

  it('lists every result of finished images and their smaller copies, with names that cannot collide', () => {
    expect(zipEntries(items).map((e) => e.name)).toEqual([
      'cat.avif',
      'cat-640w.avif',
      'cat.webp',
      'cat (2).avif',
    ])
  })

  it('stores the files byte for byte', async () => {
    const zip = await buildZip(zipEntries(items))
    expect(zip.type).toBe('application/zip')
    const files = unzipSync(new Uint8Array(await zip.arrayBuffer()))
    expect(Object.keys(files)).toEqual(['cat.avif', 'cat-640w.avif', 'cat.webp', 'cat (2).avif'])
    expect(new TextDecoder().decode(files['cat (2).avif'])).toBe('A2')
  })

  it('is named after the local date', () => {
    expect(zipName(new Date(2026, 0, 5))).toBe('pixel-forge-2026-01-05.zip')
  })
})
