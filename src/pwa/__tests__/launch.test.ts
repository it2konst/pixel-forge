import { describe, expect, it, vi } from 'vitest'
import { filesFromLaunch, listenForLaunches } from '../launch'

const fileHandle = (name: string, fail = false) =>
  ({
    kind: 'file',
    name,
    getFile: () =>
      fail ? Promise.reject(new Error('gone')) : Promise.resolve(new File(['x'], name)),
  }) as unknown as FileSystemFileHandle

const dirHandle = { kind: 'directory', name: 'photos' } as unknown as FileSystemFileHandle

describe('opening files with the app', () => {
  it('reads every file handle, in order', async () => {
    const files = await filesFromLaunch({ files: [fileHandle('a.jpg'), fileHandle('b.png')] })
    expect(files.map((f) => f.name)).toEqual(['a.jpg', 'b.png'])
  })

  it('skips folders and files that cannot be read', async () => {
    const files = await filesFromLaunch({
      files: [dirHandle, fileHandle('gone.jpg', true), fileHandle('ok.webp')],
    })
    expect(files.map((f) => f.name)).toEqual(['ok.webp'])
  })

  it('treats a launch without files as empty', async () => {
    expect(await filesFromLaunch({})).toEqual([])
  })

  it('passes opened files on, and ignores plain launches', async () => {
    let consumer: ((params: LaunchParams) => void) | undefined
    const add = vi.fn()
    listenForLaunches({ setConsumer: (c) => (consumer = c) }, add)
    consumer!({})
    consumer!({ files: [fileHandle('a.jpg')] })
    await vi.waitFor(() => expect(add).toHaveBeenCalledTimes(1))
    expect(add.mock.calls[0]![0].map((f: File) => f.name)).toEqual(['a.jpg'])
  })

  it('does nothing where the API is missing', () => {
    expect(() => listenForLaunches(undefined, vi.fn())).not.toThrow()
  })
})
