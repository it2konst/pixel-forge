import type { Pixels } from './pixels'

/**
 * Scales pixels down with Lanczos3 in linear light, alpha premultiplied:
 * the same as Squoosh. Averaging in linear light keeps fine bright detail
 * from turning grey, and premultiplying keeps transparent pixels from
 * bleeding their hidden colour into the edges. Loaded on first use.
 */
export async function resizePixels(image: Pixels, width: number, height: number): Promise<Pixels> {
  const { default: resize } = await import('@jsquash/resize')
  return resize(image as ImageData, {
    width,
    height,
    method: 'lanczos3',
    premultiply: true,
    linearRGB: true,
  })
}
