import { describe, expect, it } from 'vitest'
import en from '../locales/en'
import ru from '../locales/ru'
import { pickLocale } from '..'

type Tree = { [key: string]: string | Tree }

/** Every message as "path.to.key" → text, without Vuetify's own strings. */
function flatten(tree: Tree, prefix = ''): Map<string, string> {
  const out = new Map<string, string>()
  for (const [key, value] of Object.entries(tree)) {
    if (key === '$vuetify') continue
    const path = prefix ? `${prefix}.${key}` : key
    if (typeof value === 'string') out.set(path, value)
    else for (const [k, v] of flatten(value, path)) out.set(k, v)
  }
  return out
}

const enMessages = flatten(en as unknown as Tree)
const ruMessages = flatten(ru as unknown as Tree)
const placeholders = (text: string) =>
  [...new Set([...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]))].sort()

describe('messages', () => {
  it('have the same keys in English and Russian', () => {
    expect([...ruMessages.keys()].sort()).toEqual([...enMessages.keys()].sort())
  })

  it('use the same placeholders in both languages', () => {
    for (const [key, text] of enMessages) {
      expect(placeholders(ruMessages.get(key) ?? ''), key).toEqual(placeholders(text))
    }
  })

  it('give Russian three plural forms wherever English has two', () => {
    for (const [key, text] of enMessages) {
      if (!text.includes(' | ')) continue
      expect(text.split(' | '), key).toHaveLength(2)
      expect(ruMessages.get(key)?.split(' | '), key).toHaveLength(3)
    }
  })

  it('contain no long dashes', () => {
    for (const text of [...enMessages.values(), ...ruMessages.values()]) {
      expect(text).not.toMatch(/[\u2013\u2014]/)
    }
  })
})

describe('first-visit language', () => {
  it('takes the first supported browser language', () => {
    expect(pickLocale(['de-DE', 'ru-RU', 'en'])).toBe('ru')
    expect(pickLocale(['en-GB'])).toBe('en')
  })

  it('falls back to English', () => {
    expect(pickLocale(['de', 'fr'])).toBe('en')
    expect(pickLocale([])).toBe('en')
  })
})
