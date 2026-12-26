// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest'
import { effectScope } from 'vue'

/** A stand-in for Chromium's event, with the user's answer. */
function promptEvent(outcome: 'accepted' | 'dismissed') {
  const event = new Event('beforeinstallprompt', { cancelable: true }) as BeforeInstallPromptEvent
  Object.assign(event, {
    prompt: vi.fn(() => Promise.resolve()),
    userChoice: Promise.resolve({ outcome }),
  })
  return event
}

async function setup() {
  vi.resetModules()
  const { useInstallPrompt } = await import('../install')
  const scope = effectScope()
  const api = scope.run(() => useInstallPrompt())!
  return { api, scope, again: () => scope.run(() => useInstallPrompt())! }
}

describe('the install prompt', () => {
  it('offers nothing until the browser allows installing', async () => {
    const { api, scope } = await setup()
    expect(api.canInstall.value).toBe(false)
    expect(await api.install()).toBeNull()
    scope.stop()
  })

  it('keeps the event instead of the browser banner, and prompts once', async () => {
    const { api, scope } = await setup()
    const event = promptEvent('accepted')
    window.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(true)
    expect(api.canInstall.value).toBe(true)
    expect(await api.install()).toBe('accepted')
    expect(event.prompt).toHaveBeenCalledOnce()
    expect(api.canInstall.value).toBe(false)
    scope.stop()
  })

  it('reports a dismissed dialog', async () => {
    const { api, scope } = await setup()
    window.dispatchEvent(promptEvent('dismissed'))
    expect(await api.install()).toBe('dismissed')
    scope.stop()
  })

  it('hides the button once installed from the browser menu', async () => {
    const { api, scope } = await setup()
    window.dispatchEvent(promptEvent('accepted'))
    window.dispatchEvent(new Event('appinstalled'))
    expect(api.canInstall.value).toBe(false)
    expect(api.installed.value).toBe(true)
    scope.stop()
  })

  it('is shared: the header sees the event that App caught', async () => {
    const { api, scope, again } = await setup()
    window.dispatchEvent(promptEvent('accepted'))
    expect(again().canInstall.value).toBe(true)
    expect(api).toBe(again())
    scope.stop()
  })
})
