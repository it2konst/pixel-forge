/**
 * Finds the lowest encoder quality whose result still scores at least
 * `target`. Lower quality means a smaller file, so the lowest passing
 * quality is the smallest file that meets the goal.
 *
 * A binary search that starts from a good guess (the codec's preset for the
 * goal). Interpolating between scores was tried and measured on real photos:
 * it saved under half a probe on average and made the worst case worse, so
 * plain bisection stayed.
 *
 * Codecs have small bumps in their curves, so the answer is the lowest
 * quality actually measured as passing, never an assumed one. If nothing
 * passes, the top of the range is the best it can do.
 */
export interface SearchOptions {
  min: number
  max: number
  /** First quality to try: a good guess saves probes. */
  start: number
  target: number
  /** Encode at this quality and measure the result. */
  probe: (quality: number) => Promise<number>
  /** Stop once the passing and failing qualities are this close. */
  tolerance?: number
  /** Called after every probe, for progress. */
  onProbe?: (quality: number, score: number) => void
}

export interface SearchResult {
  quality: number
  score: number
  /** Every quality tried, in order, with its score. */
  probes: { quality: number; score: number }[]
}

export async function searchQuality(options: SearchOptions): Promise<SearchResult> {
  const { min, max, target, probe, tolerance = 1, onProbe } = options
  const probes: SearchResult['probes'] = []
  const seen = new Map<number, number>()

  const measure = async (quality: number) => {
    const known = seen.get(quality)
    if (known !== undefined) return known
    const score = await probe(quality)
    seen.set(quality, score)
    probes.push({ quality, score })
    onProbe?.(quality, score)
    return score
  }

  // Invariant: `high` passes (or is max, untested), `low` fails (or is below min).
  let low = min - 1
  let high = max
  let next = Math.min(max, Math.max(min, Math.round(options.start)))
  while (high - low > tolerance) {
    if ((await measure(next)) >= target) high = next
    else low = next
    next = Math.floor((low + high) / 2)
    if (next <= low) next = low + 1
  }

  const passing = [...seen].filter(([, score]) => score >= target).sort((a, b) => a[0] - b[0])
  if (passing.length) {
    const [quality, score] = passing[0]!
    return { quality, score, probes }
  }
  return { quality: max, score: await measure(max), probes }
}
