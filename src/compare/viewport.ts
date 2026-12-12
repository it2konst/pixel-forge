/*
 * Geometry of the comparison view: how big the image is drawn and where.
 * Plain functions over plain numbers, so every rule here is unit tested.
 *
 * A view is a scale and the position of the image's top-left corner in
 * stage pixels. Both images (original and compressed) share one view, so
 * they always zoom and pan together.
 */

export interface Size {
  width: number
  height: number
}

export interface Point {
  x: number
  y: number
}

export interface View {
  scale: number
  x: number
  y: number
}

/** 1600%: one image pixel becomes a 16 × 16 block, enough to judge artefacts. */
export const MAX_SCALE = 16

/** Room around a fitted image, in CSS pixels. */
export const FIT_PADDING = 24

/** Zoom levels the + and − buttons step through. */
export const ZOOM_LEVELS = [0.1, 0.25, 0.33, 0.5, 0.67, 1, 1.5, 2, 3, 4, 6, 8, 12, 16] as const

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

/** The scale at which the whole image fits; never above 100%, so small images stay sharp. */
export function fitScale(image: Size, stage: Size, padding = FIT_PADDING): number {
  const width = Math.max(1, stage.width - padding * 2)
  const height = Math.max(1, stage.height - padding * 2)
  return Math.min(1, width / image.width, height / image.height)
}

/** Zooming out stops at the fitted size: smaller would only waste the screen. */
export const clampScale = (scale: number, image: Size, stage: Size) =>
  clamp(scale, fitScale(image, stage), MAX_SCALE)

/**
 * Keeps the image on screen. Along an axis where it is smaller than the
 * stage it is centred; where it is larger, no empty gap may open at an edge.
 */
export function clampView(view: View, image: Size, stage: Size): View {
  const width = image.width * view.scale
  const height = image.height * view.scale
  const x = width <= stage.width ? (stage.width - width) / 2 : clamp(view.x, stage.width - width, 0)
  const y =
    height <= stage.height ? (stage.height - height) / 2 : clamp(view.y, stage.height - height, 0)
  return { scale: view.scale, x, y }
}

/** The whole image, centred. */
export const fitView = (image: Size, stage: Size): View =>
  clampView({ scale: fitScale(image, stage), x: 0, y: 0 }, image, stage)

/** Changes the scale while the image point under `focus` stays under it. */
export function zoomTo(view: View, scale: number, focus: Point, image: Size, stage: Size): View {
  const next = clampScale(scale, image, stage)
  const k = next / view.scale
  return clampView(
    { scale: next, x: focus.x - (focus.x - view.x) * k, y: focus.y - (focus.y - view.y) * k },
    image,
    stage,
  )
}

export const panBy = (view: View, dx: number, dy: number, image: Size, stage: Size): View =>
  clampView({ scale: view.scale, x: view.x + dx, y: view.y + dy }, image, stage)

/** The next zoom level up (+1) or down (−1) from the current scale. */
export function stepScale(scale: number, direction: 1 | -1): number {
  if (direction > 0) return ZOOM_LEVELS.find((level) => level > scale * 1.001) ?? MAX_SCALE
  return [...ZOOM_LEVELS].reverse().find((level) => level < scale * 0.999) ?? ZOOM_LEVELS[0]
}

/**
 * How much one wheel event zooms. Trackpads send many small deltas, mice a
 * few big ones; an exponent treats both smoothly. Line-based deltas (Firefox
 * with a mouse) are converted to pixels first.
 */
export function wheelFactor(deltaY: number, deltaMode = 0): number {
  const pixels = deltaMode === 1 ? deltaY * 16 : deltaMode === 2 ? deltaY * 400 : deltaY
  return Math.exp(clamp(-pixels, -200, 200) * 0.002)
}

export const center = (stage: Size): Point => ({ x: stage.width / 2, y: stage.height / 2 })

/** The divider between original and compressed, as a share of the stage width. */
export const clampSplit = (split: number) => clamp(split, 0, 1)

export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)

export const midpoint = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })
