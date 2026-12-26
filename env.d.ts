/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/vue" />

/** Chromium's install prompt, kept until the page offers to install. */
interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

interface WindowEventMap {
  beforeinstallprompt: BeforeInstallPromptEvent
}
