import type { EncodeMessage, EncodeRequest } from './protocol'

/**
 * Talks to the encoding worker. One image at a time: `run` must not be
 * called again until the previous promise settles.
 *
 * If the worker dies (usually out of memory on a huge image), the current
 * run gets a `crashed` error and a fresh worker starts with the next one.
 */
export class Encoder {
  private worker: Worker | null = null

  run(request: EncodeRequest, onMessage: (message: EncodeMessage) => void): Promise<void> {
    const worker = (this.worker ??= new Worker(new URL('./encode.worker.ts', import.meta.url), {
      type: 'module',
    }))

    return new Promise((resolve) => {
      const finish = () => {
        worker.removeEventListener('message', handleMessage)
        worker.removeEventListener('error', handleCrash)
        resolve()
      }
      const handleMessage = (event: MessageEvent<EncodeMessage>) => {
        if (event.data.id !== request.id) return
        onMessage(event.data)
        if (event.data.type === 'done' || event.data.type === 'error') finish()
      }
      const handleCrash = (event: Event) => {
        event.preventDefault()
        worker.terminate()
        this.worker = null
        onMessage({ type: 'error', id: request.id, code: 'crashed' })
        finish()
      }
      worker.addEventListener('message', handleMessage)
      worker.addEventListener('error', handleCrash)
      worker.postMessage(request)
    })
  }

  dispose() {
    this.worker?.terminate()
    this.worker = null
  }
}
