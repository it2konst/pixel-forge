import type { EncodeMessage, EncodeRequest } from './protocol'

export type RunOutcome = 'finished' | 'cancelled'

/**
 * Talks to one encoding worker. One image at a time: `run` must not be
 * called again until the previous promise settles.
 *
 * If the worker dies (usually out of memory on a huge image), the current
 * run gets a `crashed` error and a fresh worker starts with the next one.
 * `cancel` works the same way from the outside: a codec cannot be
 * interrupted mid-encode, so the worker is terminated and replaced.
 */
export class Encoder {
  private worker: Worker | null = null
  private stop: (() => void) | null = null

  /** The image being worked on, if any. */
  current: number | null = null

  run(request: EncodeRequest, onMessage: (message: EncodeMessage) => void): Promise<RunOutcome> {
    const worker = (this.worker ??= new Worker(new URL('./encode.worker.ts', import.meta.url), {
      type: 'module',
    }))
    this.current = request.id

    return new Promise((resolve) => {
      const finish = (outcome: RunOutcome) => {
        worker.removeEventListener('message', handleMessage)
        worker.removeEventListener('error', handleCrash)
        this.current = null
        this.stop = null
        resolve(outcome)
      }
      const discard = () => {
        worker.terminate()
        if (this.worker === worker) this.worker = null
      }
      const handleMessage = (event: MessageEvent<EncodeMessage>) => {
        if (event.data.id !== request.id) return
        onMessage(event.data)
        if (event.data.type === 'done' || event.data.type === 'error') finish('finished')
      }
      const handleCrash = (event: Event) => {
        event.preventDefault()
        discard()
        onMessage({ type: 'error', id: request.id, code: 'crashed' })
        finish('finished')
      }
      this.stop = () => {
        discard()
        finish('cancelled')
      }
      worker.addEventListener('message', handleMessage)
      worker.addEventListener('error', handleCrash)
      worker.postMessage(request)
    })
  }

  /** Stops the current image at once. Nothing more is reported for it. */
  cancel() {
    this.stop?.()
  }

  dispose() {
    this.cancel()
    this.worker?.terminate()
    this.worker = null
  }
}
