import { ref, watch, type Ref } from 'vue'

/**
 * False until `condition` is first true, then true for good. Lets a part of
 * the page that is hidden at first, such as a dialog, be built only when it
 * is first needed and then kept, so its closing animation still plays.
 */
export function useLatch(condition: () => boolean): Readonly<Ref<boolean>> {
  const latched = ref(condition())
  const stop = watch(condition, (value) => {
    if (!value) return
    latched.value = true
    stop()
  })
  if (latched.value) stop()
  return latched
}
