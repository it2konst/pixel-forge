import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useImagesStore } from '../images'

const image = (name: string, size = 100) =>
  new File([new Uint8Array(size)], name, { type: 'image/jpeg', lastModified: 1 })

const result = (format: 'avif' | 'webp' | 'jpeg' | 'png', size = 10) => ({
  format,
  blob: new Blob([new Uint8Array(size)]),
  size,
  quality: format === 'png' ? null : 50,
  score: null,
  probes: 0,
  variants: [],
  ms: 5,
})

describe('images store', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('adds images as waiting, with no results', () => {
    const images = useImagesStore()
    images.add([image('a.jpg'), image('b.jpg', 50)])
    expect(images.items.map((i) => [i.name, i.status, i.results.length])).toEqual([
      ['a.jpg', 'waiting', 0],
      ['b.jpg', 'waiting', 0],
    ])
    expect(images.totalBytes).toBe(150)
  })

  it('keeps results in the order of the output formats', () => {
    const images = useImagesStore()
    images.add([image('a.jpg')])
    const id = images.items[0]!.id
    images.addResult(id, result('png'))
    images.addResult(id, result('avif'))
    images.addResult(id, result('webp'))
    expect(images.items[0]!.results.map((r) => r.format)).toEqual(['avif', 'webp', 'png'])
  })

  it('replaces a result for the same format', () => {
    const images = useImagesStore()
    images.add([image('a.jpg')])
    const id = images.items[0]!.id
    images.addResult(id, result('avif', 10))
    images.addResult(id, result('avif', 7))
    expect(images.items[0]!.results.map((r) => r.size)).toEqual([7])
  })

  it('ignores results for an image removed meanwhile', () => {
    const images = useImagesStore()
    images.add([image('a.jpg')])
    const id = images.items[0]!.id
    images.remove(id)
    expect(images.addResult(id, result('avif'))).toBe(false)
    images.patch(id, () => ({ status: 'done' }))
    expect(images.items).toHaveLength(0)
  })

  it('puts finished images back in the queue without their results', () => {
    const images = useImagesStore()
    images.add([image('a.jpg'), image('b.jpg')])
    const [a, b] = images.items.map((i) => i.id) as [number, number]
    images.addResult(a, result('avif'))
    images.patch(a, () => ({ status: 'done', settingsKey: 'avif:55' }))
    images.patch(b, () => ({ status: 'error', error: 'encode', errorFormat: 'avif' }))
    images.requeue([a, b])
    expect(images.items.map((i) => [i.status, i.results.length, i.error, i.settingsKey])).toEqual([
      ['waiting', 0, undefined, undefined],
      ['waiting', 0, undefined, undefined],
    ])
  })

  it('leaves an image that is being compressed alone', () => {
    const images = useImagesStore()
    images.add([image('a.jpg')])
    const id = images.items[0]!.id
    images.patch(id, () => ({ status: 'working' }))
    images.requeue([id])
    expect(images.items[0]!.status).toBe('working')
  })

  it('resets an image whatever its state, dropping partial results', () => {
    const images = useImagesStore()
    images.add([image('a.jpg')])
    const id = images.items[0]!.id
    images.patch(id, () => ({ status: 'working', jobCount: 2, probeCount: 3, encoding: 'webp' }))
    images.addResult(id, result('avif'))
    images.reset(id)
    expect(images.items[0]).toMatchObject({
      status: 'waiting',
      results: [],
      encoding: undefined,
      jobCount: undefined,
    })
  })
})
