import { describe, expect, it } from 'vitest'
import { collectFiles, isJunk, type EntryLike } from '../folders'

const file = (name: string): EntryLike =>
  ({
    name,
    isFile: true,
    isDirectory: false,
    file: (ok: (f: File) => void) => ok(new File(['x'], name)),
  }) as EntryLike

/** A directory whose reader hands out children two at a time, like real browsers do in batches. */
const dir = (name: string, entries: EntryLike[]): EntryLike =>
  ({
    name,
    isFile: false,
    isDirectory: true,
    createReader: () => {
      let offset = 0
      return {
        readEntries: (ok: (e: EntryLike[]) => void) => {
          ok(entries.slice(offset, offset + 2))
          offset += 2
        },
      }
    },
  }) as EntryLike

const names = async (entries: EntryLike[], limit?: number) => {
  const { files, truncated } = await collectFiles(entries, limit)
  return { names: files.map((f) => f.name), truncated }
}

describe('collecting dropped folders', () => {
  it('walks nested folders and reads every batch', async () => {
    const tree = [
      dir('trip', [file('a.jpg'), file('b.jpg'), file('c.jpg'), dir('day 2', [file('d.jpg')])]),
    ]
    expect((await names(tree)).names).toEqual(['a.jpg', 'b.jpg', 'c.jpg', 'd.jpg'])
  })

  it('keeps natural order, so photo 2 comes before photo 10', async () => {
    const tree = [dir('x', [file('photo 10.jpg'), file('photo 2.jpg'), file('Photo 1.jpg')])]
    expect((await names(tree)).names).toEqual(['Photo 1.jpg', 'photo 2.jpg', 'photo 10.jpg'])
  })

  it('skips junk files and hidden folders', async () => {
    const tree = [
      file('.DS_Store'),
      file('Thumbs.db'),
      file('._a.jpg'),
      dir('.git', [file('x.png')]),
      file('a.jpg'),
    ]
    expect((await names(tree)).names).toEqual(['a.jpg'])
  })

  it('stops at the limit and says so', async () => {
    const tree = [
      dir(
        'many',
        Array.from({ length: 7 }, (_, i) => file(`${i}.jpg`)),
      ),
    ]
    expect(await names(tree, 5)).toEqual({
      names: ['0.jpg', '1.jpg', '2.jpg', '3.jpg', '4.jpg'],
      truncated: true,
    })
  })

  it('skips an entry it cannot read instead of failing', async () => {
    const broken = {
      name: 'gone.jpg',
      isFile: true,
      isDirectory: false,
      file: (_: unknown, fail: (e: Error) => void) => fail(new Error('gone')),
    } as EntryLike
    expect((await names([broken, file('a.jpg')])).names).toEqual(['a.jpg'])
  })

  it('knows junk names', () => {
    expect(isJunk('desktop.ini')).toBe(true)
    expect(isJunk('photo.jpg')).toBe(false)
  })
})
