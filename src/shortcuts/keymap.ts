/**
 * Keyboard shortcuts of the image list, in one place: the handler matches
 * against this list and the help dialog is drawn from it, so the two can
 * never disagree.
 */
export type ShortcutAction = 'open' | 'openFolder' | 'downloadAll' | 'pause' | 'remove' | 'help'

export interface Shortcut {
  action: ShortcutAction
  key: string
  /** Ctrl, or Cmd on Apple devices. */
  mod?: boolean
  shift?: boolean
  /** Other keys that do the same. */
  also?: string[]
}

export const SHORTCUTS: readonly Shortcut[] = [
  { action: 'open', key: 'o', mod: true },
  { action: 'openFolder', key: 'o', mod: true, shift: true },
  { action: 'downloadAll', key: 's', mod: true },
  { action: 'pause', key: 'p' },
  { action: 'remove', key: 'Delete', also: ['Backspace'] },
  { action: 'help', key: '?' },
]

/** Shortcuts of the comparison view, which handles them itself. Listed for the help dialog. */
export const COMPARE_SHORTCUTS = [
  { keys: ['\u2190', '\u2192'], action: 'flip' },
  { keys: ['+', '-'], action: 'zoom' },
  { keys: ['1'], action: 'actual' },
  { keys: ['0'], action: 'fit' },
  { keys: ['Esc'], action: 'close' },
] as const

export interface KeyLike {
  key: string
  ctrlKey: boolean
  metaKey: boolean
  shiftKey: boolean
  altKey: boolean
}

/**
 * The action for a key press, or null. Letters match in either case, since
 * Shift turns "o" into "O". Symbols such as "?" need Shift on most
 * keyboards, so Shift is not checked for them.
 */
export function matchShortcut(
  event: KeyLike,
  list: readonly Shortcut[] = SHORTCUTS,
): ShortcutAction | null {
  if (event.altKey) return null
  const mod = event.ctrlKey || event.metaKey
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key
  for (const shortcut of list) {
    const keys = [shortcut.key, ...(shortcut.also ?? [])]
    if (!keys.includes(key)) continue
    if (!!shortcut.mod !== mod) continue
    const letter = /^[a-z]$/.test(shortcut.key)
    if (letter && !!shortcut.shift !== event.shiftKey) continue
    return shortcut.action
  }
  return null
}

/** How to write a shortcut: "Ctrl+Shift+O" on Windows and Linux, "⇧⌘O" on a Mac. */
export function formatShortcut(shortcut: Shortcut, mac: boolean): string[] {
  const main = shortcut.key.length === 1 ? shortcut.key.toUpperCase() : shortcut.key
  const keys = [main, ...(shortcut.also ?? [])]
  if (!shortcut.mod) return keys
  if (mac) return [`${shortcut.shift ? '\u21E7' : ''}\u2318${main}`]
  return [`Ctrl+${shortcut.shift ? 'Shift+' : ''}${main}`]
}

export const isApple = () => /Mac|iPhone|iPad/.test(navigator.platform)
