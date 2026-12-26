/**
 * "Open with pixel-forge": an installed app is listed for images in the
 * system's Open with menu (file_handlers in the manifest). The chosen files
 * arrive through `window.launchQueue`, as handles to be read.
 */
export async function filesFromLaunch(params: LaunchParams): Promise<File[]> {
  const handles = params.files ?? []
  const files = await Promise.all(
    handles.map((handle) => (handle.kind === 'file' ? handle.getFile().catch(() => null) : null)),
  )
  return files.filter((file): file is File => file !== null)
}

/**
 * Passes files opened with the app to `add`. `queue` is `window.launchQueue`,
 * which is missing outside Chromium: then nothing happens.
 */
export function listenForLaunches(queue: LaunchQueue | undefined, add: (files: File[]) => void) {
  queue?.setConsumer(async (params) => {
    const files = await filesFromLaunch(params)
    if (files.length) add(files)
  })
}
