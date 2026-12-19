// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { escapeAttribute, normalizePrefix, pictureMarkup, type MarkupImage } from '../markup'

const options = { prefix: '', sizes: '100vw', placeholder: true }
const image = (results: MarkupImage['results'], extra: Partial<MarkupImage> = {}): MarkupImage => ({
  name: 'photo.png',
  width: 1600,
  height: 1067,
  results,
  ...extra,
})
const parse = (html: string) => new DOMParser().parseFromString(html, 'text/html')

describe('picture markup', () => {
  it('puts modern formats in sources and the most compatible one in the img', () => {
    const html = pictureMarkup(
      image([
        { format: 'webp', variants: [] },
        { format: 'avif', variants: [] },
        { format: 'jpeg', variants: [] },
      ]),
      options,
    )
    expect(html).toBe(
      [
        '<picture>',
        '  <source type="image/avif" srcset="photo.avif">',
        '  <source type="image/webp" srcset="photo.webp">',
        '  <img',
        '    src="photo.jpg"',
        '    width="1600"',
        '    height="1067"',
        '    alt=""',
        '    loading="lazy"',
        '    decoding="async"',
        '  >',
        '</picture>',
      ].join('\n'),
    )
  })

  it('uses a plain img for a single format', () => {
    const html = pictureMarkup(image([{ format: 'avif', variants: [] }]), options)
    expect(html.startsWith('<img')).toBe(true)
    expect(html).toContain('src="photo.avif"')
  })

  it('lists every width in srcset with sizes when copies exist', () => {
    const variants = [{ width: 640 }, { width: 1280 }]
    const html = pictureMarkup(
      image([
        { format: 'avif', variants },
        { format: 'jpeg', variants },
      ]),
      { ...options, sizes: '(max-width: 800px) 100vw, 800px' },
    )
    expect(html).toContain(
      'srcset="photo-640w.avif 640w, photo-1280w.avif 1280w, photo.avif 1600w" sizes="(max-width: 800px) 100vw, 800px"',
    )
    expect(html).toContain('srcset="photo-640w.jpg 640w, photo-1280w.jpg 1280w, photo.jpg 1600w"')
  })

  it('falls back to 100vw for empty sizes', () => {
    const html = pictureMarkup(image([{ format: 'webp', variants: [{ width: 640 }] }]), {
      ...options,
      sizes: ' ',
    })
    expect(html).toContain('sizes="100vw"')
  })

  it('adds the prefix and encodes names that would break srcset', () => {
    const html = pictureMarkup(
      image([{ format: 'webp', variants: [{ width: 640 }] }], { name: 'my trip, day 1.png' }),
      { ...options, prefix: '/img' },
    )
    expect(html).toContain('src="/img/my%20trip%2C%20day%201.webp"')
    expect(html).toContain('/img/my%20trip%2C%20day%201-640w.webp 640w')
  })

  it('uses the placeholder as a background only when asked and available', () => {
    const lqip = 'data:image/webp;base64,AAAA'
    expect(
      pictureMarkup(image([{ format: 'jpeg', variants: [] }], { placeholder: lqip }), options),
    ).toContain(`style="background: url(${lqip}) center / cover no-repeat"`)
    expect(
      pictureMarkup(image([{ format: 'jpeg', variants: [] }], { placeholder: lqip }), {
        ...options,
        placeholder: false,
      }),
    ).not.toContain('style=')
    expect(pictureMarkup(image([{ format: 'jpeg', variants: [] }]), options)).not.toContain(
      'style=',
    )
  })

  it('escapes attribute values', () => {
    const html = pictureMarkup(image([{ format: 'webp', variants: [{ width: 640 }] }]), {
      ...options,
      sizes: '"><script>',
    })
    expect(html).toContain('sizes="&quot;&gt;&lt;script&gt;"')
    expect(html).not.toContain('<script')
  })

  it('is valid HTML that a browser reads back as intended', () => {
    const html = pictureMarkup(
      image([
        { format: 'avif', variants: [{ width: 640 }] },
        { format: 'jpeg', variants: [{ width: 640 }] },
      ]),
      options,
    )
    const doc = parse(html)
    const img = doc.querySelector('picture > img')!
    expect(doc.querySelectorAll('picture > source')).toHaveLength(1)
    expect(img.getAttribute('width')).toBe('1600')
    expect(img.getAttribute('srcset')).toBe('photo-640w.jpg 640w, photo.jpg 1600w')
  })

  it('gives nothing without results', () => {
    expect(pictureMarkup(image([]), options)).toBe('')
  })
})

describe('helpers', () => {
  it('escapes the characters that matter in attributes', () => {
    expect(escapeAttribute('a & "b" <c>')).toBe('a &amp; &quot;b&quot; &lt;c&gt;')
  })

  it('adds a trailing slash to a prefix, but not to an empty one', () => {
    expect(normalizePrefix('')).toBe('')
    expect(normalizePrefix(' /images ')).toBe('/images/')
    expect(normalizePrefix('https://cdn.example.com/img/')).toBe('https://cdn.example.com/img/')
  })
})
