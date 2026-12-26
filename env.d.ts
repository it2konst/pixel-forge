/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/vue" />

/** Chromium's install prompt, kept until the page offers to install. */
interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

/** Files opened with an installed app (File Handling API, Chromium). */
interface LaunchParams {
  readonly files?: readonly FileSystemFileHandle[]
}

interface LaunchQueue {
  setConsumer(consumer: (params: LaunchParams) => void): void
}

interface Window {
  readonly launchQueue?: LaunchQueue
}

interface WindowEventMap {
  beforeinstallprompt: BeforeInstallPromptEvent
}
