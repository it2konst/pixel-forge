<script setup lang="ts">
import { computed, onMounted, ref, shallowRef, watch } from 'vue'
import { useResizeObserver } from '@vueuse/core'
import {
  center,
  clampSplit,
  clampView,
  distance,
  fitView,
  midpoint,
  panBy,
  stepScale,
  wheelFactor,
  zoomTo,
  type Point,
  type Size,
  type View,
} from '@/compare/viewport'

const props = defineProps<{
  /** Both images have these pixel dimensions. */
  image: Size
  originalUrl: string
  resultUrl: string
  originalLabel: string
  resultLabel: string
  originalAlt: string
  resultAlt: string
}>()

const emit = defineEmits<{ scale: [number] }>()

/** Share of the width where the compressed image starts. */
const split = defineModel<number>('split', { default: 0.5 })

const stage = ref<HTMLElement>()
const stageSize = shallowRef<Size>({ width: 1, height: 1 })
const view = shallowRef<View>({ scale: 1, x: 0, y: 0 })
/** While true, the image refits whenever the window changes size. */
const fitted = ref(true)

watch(
  () => view.value.scale,
  (scale) => emit('scale', scale),
  { immediate: true },
)

function measure() {
  const rect = stage.value?.getBoundingClientRect()
  if (rect) stageSize.value = { width: rect.width, height: rect.height }
}

function setView(next: View, fit = false) {
  view.value = next
  fitted.value = fit
}

function fit() {
  setView(fitView(props.image, stageSize.value), true)
}

const zoomAround = (scale: number, focus: Point = center(stageSize.value)) =>
  setView(zoomTo(view.value, scale, focus, props.image, stageSize.value))

defineExpose({
  fit,
  actualSize: () => zoomAround(1),
  zoomIn: () => zoomAround(stepScale(view.value.scale, 1)),
  zoomOut: () => zoomAround(stepScale(view.value.scale, -1)),
})

useResizeObserver(stage, () => {
  measure()
  if (fitted.value) fit()
  else view.value = clampView(view.value, props.image, stageSize.value)
})

onMounted(() => {
  measure()
  fit()
})

// Another image (or one with other dimensions) starts fitted again.
watch(
  () => [props.image.width, props.image.height, props.originalUrl],
  () => fit(),
)

const local = (event: { clientX: number; clientY: number }): Point => {
  const rect = stage.value!.getBoundingClientRect()
  return { x: event.clientX - rect.left, y: event.clientY - rect.top }
}

// --- Pointer input. ---
//
// One pointer pans, two pinch to zoom. A pointer that starts on the divider
// drags it instead, until a second finger lands: then both pinch, so a
// pinch is never lost just because one finger touched the divider.

const pointers = new Map<number, Point>()
let pinch: { distance: number; scale: number; mid: Point } | null = null
let dividerPointer: number | null = null

const onDivider = (event: Event) =>
  event.target instanceof Element && !!event.target.closest('.stage__divider')

function startPinch() {
  const [a, b] = [...pointers.values()] as [Point, Point]
  pinch = { distance: distance(a, b), scale: view.value.scale, mid: midpoint(a, b) }
}

function onPointerDown(event: PointerEvent) {
  if (event.button !== 0) return
  stage.value!.setPointerCapture(event.pointerId)
  pointers.set(event.pointerId, local(event))
  if (pointers.size === 1 && onDivider(event)) {
    dividerPointer = event.pointerId
    return
  }
  dividerPointer = null
  if (pointers.size === 2) startPinch()
}

function onPointerMove(event: PointerEvent) {
  const previous = pointers.get(event.pointerId)
  if (!previous) return
  const point = local(event)
  pointers.set(event.pointerId, point)

  if (event.pointerId === dividerPointer) {
    split.value = clampSplit(point.x / stageSize.value.width)
  } else if (pointers.size === 1) {
    setView(
      panBy(view.value, point.x - previous.x, point.y - previous.y, props.image, stageSize.value),
    )
  } else if (pinch && pointers.size === 2) {
    const [a, b] = [...pointers.values()] as [Point, Point]
    const mid = midpoint(a, b)
    const scale = (pinch.scale * distance(a, b)) / pinch.distance
    // Zoom around the fingers, then follow them as they move together.
    const zoomed = zoomTo(view.value, scale, mid, props.image, stageSize.value)
    setView(panBy(zoomed, mid.x - pinch.mid.x, mid.y - pinch.mid.y, props.image, stageSize.value))
    pinch.mid = mid
  }
}

function onPointerUp(event: PointerEvent) {
  pointers.delete(event.pointerId)
  if (event.pointerId === dividerPointer) dividerPointer = null
  pinch = null
  // One finger left pans from where it is; two left (a third was lifted) pinch again.
  if (pointers.size === 2) startPinch()
}

function onWheel(event: WheelEvent) {
  zoomAround(view.value.scale * wheelFactor(event.deltaY, event.deltaMode), local(event))
}

/** Double click: fitted → 100% at that spot; otherwise back to fitted. */
function onDoubleClick(event: MouseEvent) {
  if (onDivider(event)) return
  if (view.value.scale < 1) zoomAround(1, local(event))
  else fit()
}

// --- The divider. ---

function onDividerKey(event: KeyboardEvent) {
  const step = event.shiftKey ? 0.1 : 0.01
  const keys: Record<string, number> = {
    ArrowLeft: split.value - step,
    ArrowDown: split.value - step,
    ArrowRight: split.value + step,
    ArrowUp: split.value + step,
    Home: 0,
    End: 1,
  }
  if (!(event.key in keys)) return
  event.preventDefault()
  // The dialog uses arrows to switch images; here they move the divider.
  event.stopPropagation()
  split.value = clampSplit(keys[event.key]!)
}

// --- Drawing. ---

const imageStyle = computed(() => ({
  width: `${props.image.width}px`,
  height: `${props.image.height}px`,
  transform: `translate(${view.value.x}px, ${view.value.y}px) scale(${view.value.scale})`,
}))

/** The checkerboard sits under the image but is not scaled with it. */
const backdropStyle = computed(() => ({
  left: `${view.value.x}px`,
  top: `${view.value.y}px`,
  width: `${props.image.width * view.value.scale}px`,
  height: `${props.image.height * view.value.scale}px`,
}))

/** From 200% up, show crisp pixels instead of a blur: that is where artefacts live. */
const pixelated = computed(() => view.value.scale >= 2)
const percent = computed(() => Math.round(split.value * 100))
</script>

<template>
  <div
    ref="stage"
    class="stage"
    :class="{ 'is-pixelated': pixelated }"
    @pointerdown="onPointerDown"
    @pointermove="onPointerMove"
    @pointerup="onPointerUp"
    @pointercancel="onPointerUp"
    @wheel.prevent="onWheel"
    @dblclick="onDoubleClick"
  >
    <div class="stage__backdrop" :style="backdropStyle" />
    <div class="stage__layer">
      <img :src="originalUrl" :alt="originalAlt" :style="imageStyle" draggable="false" />
    </div>
    <div class="stage__layer" :style="{ clipPath: `inset(0 0 0 ${split * 100}%)` }">
      <img :src="resultUrl" :alt="resultAlt" :style="imageStyle" draggable="false" />
    </div>

    <span class="stage__tag stage__tag--start">{{ originalLabel }}</span>
    <span class="stage__tag stage__tag--end">{{ resultLabel }}</span>

    <div
      class="stage__divider"
      :style="{ left: `${split * 100}%` }"
      role="slider"
      tabindex="0"
      :aria-label="$t('compare.divider')"
      aria-valuemin="0"
      aria-valuemax="100"
      :aria-valuenow="percent"
      :aria-valuetext="$t('compare.dividerValue', { n: percent })"
      @keydown="onDividerKey"
    >
      <span class="stage__grip" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="18" height="18">
          <path d="M9 6 3 12l6 6M15 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" />
        </svg>
      </span>
    </div>
  </div>
</template>

<style scoped>
.stage {
  position: relative;
  overflow: hidden;
  background: rgb(var(--v-theme-workspace));
  cursor: grab;
  touch-action: none;
  user-select: none;
}
.stage:active {
  cursor: grabbing;
}
.stage__backdrop {
  position: absolute;
  background: repeating-conic-gradient(
      rgb(var(--v-theme-checker-b)) 0% 25%,
      rgb(var(--v-theme-checker-a)) 0% 50%
    )
    0 0 / 16px 16px;
}
.stage__layer {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
.stage__layer img {
  position: absolute;
  top: 0;
  left: 0;
  max-width: none;
  transform-origin: 0 0;
}
.is-pixelated .stage__layer img {
  image-rendering: pixelated;
}
.stage__tag {
  position: absolute;
  top: 12px;
  max-width: calc(50% - 32px);
  overflow: hidden;
  padding: 2px 10px;
  border-radius: 999px;
  background: rgba(20, 21, 23, 0.72);
  color: #f2f2f3;
  font-size: 0.8125rem;
  font-variant-numeric: tabular-nums;
  text-overflow: ellipsis;
  white-space: nowrap;
  pointer-events: none;
}
.stage__tag--start {
  left: 12px;
}
.stage__tag--end {
  right: 12px;
}
.stage__divider {
  position: absolute;
  top: 0;
  bottom: 0;
  /* A wide invisible strip makes the thin line easy to grab. */
  width: 32px;
  margin-left: -16px;
  cursor: ew-resize;
  touch-action: none;
  outline: none;
}
.stage__divider::before {
  content: '';
  position: absolute;
  top: 0;
  bottom: 0;
  left: 15px;
  width: 2px;
  background: #fff;
  box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.35);
}
.stage__grip {
  position: absolute;
  top: 50%;
  left: 50%;
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: #fff;
  color: #1e1f22;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.35);
  transform: translate(-50%, -50%);
}
.stage__divider:focus-visible .stage__grip {
  outline: 3px solid rgb(var(--v-theme-primary));
  outline-offset: 2px;
}
</style>
