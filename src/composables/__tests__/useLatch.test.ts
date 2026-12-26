import { describe, expect, it } from 'vitest'
import { nextTick, ref } from 'vue'
import { useLatch } from '../useLatch'

describe('a latch', () => {
  it('stays false until the condition holds, then stays true', async () => {
    const open = ref(false)
    const latched = useLatch(() => open.value)
    expect(latched.value).toBe(false)
    open.value = true
    await nextTick()
    expect(latched.value).toBe(true)
    open.value = false
    await nextTick()
    expect(latched.value).toBe(true)
  })

  it('starts true when the condition already holds', () => {
    expect(useLatch(() => true).value).toBe(true)
  })
})
