/**
 * How many images to compress at once.
 *
 * Each worker runs one image on one core, so more workers than cores only
 * adds switching. One core is left for the page, so scrolling and the
 * comparison view stay smooth. Memory sets the other limit: a worker keeps
 * its own copy of the codecs and of the image it is working on, and AVIF on
 * a large photo can take several hundred megabytes, so devices that report
 * little memory get fewer workers. Four is enough to keep a laptop busy
 * without the fans taking over.
 *
 * `cores` is navigator.hardwareConcurrency; `memory` is
 * navigator.deviceMemory in gigabytes, which only Chromium browsers report.
 */
export const MAX_WORKERS = 4

export function poolSize(cores?: number, memory?: number): number {
  const byCores = Math.max(1, (cores && cores > 0 ? cores : 2) - 1)
  const byMemory =
    memory === undefined ? MAX_WORKERS : memory <= 2 ? 1 : memory <= 4 ? 2 : MAX_WORKERS
  return Math.min(MAX_WORKERS, byCores, byMemory)
}
