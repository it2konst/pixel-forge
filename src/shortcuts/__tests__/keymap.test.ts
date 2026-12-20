import { describe, expect, it } from 'vitest'
import { SHORTCUTS, formatShortcut, matchShortcut, type KeyLike } from '../keymap'

const press = (key: string, extra: Partial<KeyLike> = {}): KeyLike => ({
  key,
  ctrlKey: false,
  metaKey: false,
  shiftKey: false,
  altKey: false,
  ...extra,
})

describe('matching shortcuts', () => {
  it('opens files with Ctrl+O or Cmd+O', () => {
    expect(matchShortcut(press('o', { ctrlKey: true }))).toBe('open')
    expect(matchShortcut(press('o', { metaKey: true }))).toBe('open')
  })

  it('tells Ctrl+Shift+O apart, whatever case the key arrives in', () => {
    expect(matchShortcut(press('O', { ctrlKey: true, shiftKey: true }))).toBe('openFolder')
  })

  it('handles single keys and their alternatives', () => {
    expect(matchShortcut(press('p'))).toBe('pause')
    expect(matchShortcut(press('Delete'))).toBe('remove')
    expect(matchShortcut(press('Backspace'))).toBe('remove')
  })

  it('accepts ? with the Shift it needs', () => {
    expect(matchShortcut(press('?', { shiftKey: true }))).toBe('help')
  })

  it('does not fire for the wrong modifiers', () => {
    expect(matchShortcut(press('o'))).toBeNull()
    expect(matchShortcut(press('p', { ctrlKey: true }))).toBeNull()
    expect(matchShortcut(press('s', { ctrlKey: true, altKey: true }))).toBeNull()
    expect(matchShortcut(press('x'))).toBeNull()
  })

  it('has no two shortcuts on the same keys', () => {
    const keys = SHORTCUTS.flatMap((s) =>
      [s.key, ...(s.also ?? [])].map((k) => `${s.mod}:${s.shift}:${k}`),
    )
    expect(new Set(keys).size).toBe(keys.length)
  })
})

describe('writing shortcuts', () => {
  const folder = SHORTCUTS.find((s) => s.action === 'openFolder')!
  const remove = SHORTCUTS.find((s) => s.action === 'remove')!

  it('uses Ctrl and Shift words off Apple devices', () => {
    expect(formatShortcut(folder, false)).toEqual(['Ctrl+Shift+O'])
  })

  it('uses Apple symbols on a Mac', () => {
    expect(formatShortcut(folder, true)).toEqual(['\u21E7\u2318O'])
  })

  it('lists alternative keys', () => {
    expect(formatShortcut(remove, false)).toEqual(['Delete', 'Backspace'])
  })
})
