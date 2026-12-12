import { describe, expect, it } from 'vitest'
import {
  FIT_PADDING,
  MAX_SCALE,
  clampScale,
  clampSplit,
  clampView,
  fitScale,
  fitView,
  panBy,
  stepScale,
  wheelFactor,
  zoomTo,
  type Size,
  type View,
} from '../viewport'

const stage: Size = { width: 1000, height: 600 }
const photo: Size = { width: 4000, height: 3000 }
const icon: Size = { width: 64, height: 64 }

/** Where an image pixel lands on screen. */
const toScreen = (view: View, x: number, y: number) => ({
  x: view.x + x * view.scale,
  y: view.y + y * view.scale,
})

describe('fitting', () => {
  it('scales a large image down to fit inside the padding', () => {
    // 552 px of height available for 3000 px: the height decides.
    expect(fitScale(photo, stage)).toBeCloseTo((600 - 2 * FIT_PADDING) / 3000)
  })

  it('never enlarges a small image', () => {
    expect(fitScale(icon, stage)).toBe(1)
  })

  it('centres the fitted image', () => {
    const view = fitView(photo, stage)
    const width = photo.width * view.scale
    expect(view.x).toBeCloseTo((stage.width - width) / 2)
    expect(view.y).toBeCloseTo(FIT_PADDING)
  })

  it('copes with a stage smaller than the padding', () => {
    expect(fitScale(photo, { width: 10, height: 10 })).toBeGreaterThan(0)
  })
})

describe('zoom limits', () => {
  it('stops zooming out at the fitted size', () => {
    expect(clampScale(0.01, photo, stage)).toBeCloseTo(fitScale(photo, stage))
  })

  it('stops zooming in at the maximum', () => {
    expect(clampScale(100, photo, stage)).toBe(MAX_SCALE)
  })
})

describe('zooming at a point', () => {
  it('keeps the image point under the cursor in place', () => {
    const start = zoomTo(fitView(photo, stage), 1, { x: 500, y: 300 }, photo, stage)
    const focus = { x: 420, y: 250 }
    // Image pixel currently under the focus point:
    const px = (focus.x - start.x) / start.scale
    const py = (focus.y - start.y) / start.scale
    const zoomed = zoomTo(start, 2, focus, photo, stage)
    expect(zoomed.scale).toBe(2)
    expect(toScreen(zoomed, px, py).x).toBeCloseTo(focus.x)
    expect(toScreen(zoomed, px, py).y).toBeCloseTo(focus.y)
  })

  it('shows 100% around the centre of the screen', () => {
    const view = zoomTo(fitView(photo, stage), 1, { x: 500, y: 300 }, photo, stage)
    expect(view.scale).toBe(1)
    // The image centre stays in the middle of the stage.
    expect(toScreen(view, 2000, 1500).x).toBeCloseTo(500)
    expect(toScreen(view, 2000, 1500).y).toBeCloseTo(300)
  })

  it('keeps a small image centred at any zoom that still fits', () => {
    const view = zoomTo(fitView(icon, stage), 4, { x: 0, y: 0 }, icon, stage)
    expect(view).toEqual({ scale: 4, x: (1000 - 256) / 2, y: (600 - 256) / 2 })
  })
})

describe('panning', () => {
  const zoomed: View = { scale: 1, x: -1000, y: -1000 }

  it('moves the image with the pointer', () => {
    expect(panBy(zoomed, 30, -20, photo, stage)).toEqual({ scale: 1, x: -970, y: -1020 })
  })

  it('never opens a gap at an edge', () => {
    expect(panBy(zoomed, 5000, 5000, photo, stage)).toEqual({ scale: 1, x: 0, y: 0 })
    expect(panBy(zoomed, -9000, -9000, photo, stage)).toEqual({
      scale: 1,
      x: stage.width - photo.width,
      y: stage.height - photo.height,
    })
  })

  it('centres an axis where the image is smaller than the stage', () => {
    const wide: Size = { width: 3000, height: 400 }
    const view = clampView({ scale: 1, x: -500, y: 77 }, wide, stage)
    expect(view).toEqual({ scale: 1, x: -500, y: 100 })
  })
})

describe('zoom buttons', () => {
  it('steps through the levels', () => {
    expect(stepScale(1, 1)).toBe(1.5)
    expect(stepScale(1, -1)).toBe(0.67)
    expect(stepScale(0.4, 1)).toBe(0.5)
    expect(stepScale(0.4, -1)).toBe(0.33)
  })

  it('stops at the ends', () => {
    expect(stepScale(16, 1)).toBe(MAX_SCALE)
    expect(stepScale(0.1, -1)).toBe(0.1)
  })

  it('treats a scale a hair off a level as that level', () => {
    expect(stepScale(0.9999999, 1)).toBe(1.5)
  })
})

describe('wheel', () => {
  it('zooms in when scrolling up and out when scrolling down', () => {
    expect(wheelFactor(-100)).toBeGreaterThan(1)
    expect(wheelFactor(100)).toBeLessThan(1)
    expect(wheelFactor(0)).toBe(1)
  })

  it('makes opposite scrolls cancel out', () => {
    expect(wheelFactor(-60) * wheelFactor(60)).toBeCloseTo(1)
  })

  it('treats a line as 16 pixels', () => {
    expect(wheelFactor(3, 1)).toBeCloseTo(wheelFactor(48))
  })

  it('limits a single huge jump', () => {
    expect(wheelFactor(-10_000)).toBeCloseTo(wheelFactor(-200))
  })
})

describe('divider', () => {
  it('stays within the stage', () => {
    expect(clampSplit(-0.2)).toBe(0)
    expect(clampSplit(0.4)).toBe(0.4)
    expect(clampSplit(1.7)).toBe(1)
  })
})
