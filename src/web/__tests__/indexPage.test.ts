// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { indexPage } from '../indexPage'

const texts = { lang: 'en', title: 'pixel-forge files', intro: 'Every image with its markup.' }
const images = [
  {
    name: '<cat>.png',
    width: 800,
    height: 600,
    results: [
      { format: 'avif' as const, variants: [{ width: 640 }] },
      { format: 'jpeg' as const, variants: [{ width: 640 }] },
    ],
  },
]

describe('index page', () => {
  const html = indexPage(images, { sizes: '100vw', placeholder: false }, texts)
  const doc = new DOMParser().parseFromString(html, 'text/html')

  it('renders every image with files next to the page', () => {
    const img = doc.querySelector('picture img')!
    expect(img.getAttribute('src')).toBe('%3Ccat%3E.jpg')
    expect(doc.querySelector('source')!.getAttribute('srcset')).toContain(
      '%3Ccat%3E-640w.avif 640w',
    )
  })

  it('shows the markup as text under each image', () => {
    expect(doc.querySelector('pre code')!.textContent).toContain('<picture>')
  })

  it('escapes names in headings', () => {
    expect(doc.querySelector('h2')!.textContent).toBe('<cat>.png')
    expect(doc.querySelectorAll('cat')).toHaveLength(0)
  })

  it('has a language and a title', () => {
    expect(doc.documentElement.lang).toBe('en')
    expect(doc.title).toBe('pixel-forge files')
  })
})
