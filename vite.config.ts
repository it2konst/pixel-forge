import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vuetify from 'vite-plugin-vuetify'
import { VitePWA } from 'vite-plugin-pwa'

/** Modules of the codecs' threaded builds. */
const isThreaded = (id: string | null) => !!id && /avif_enc_mt|pkg-parallel|workerHelpers/.test(id)

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    // Tree-shakes Vuetify: only components that are actually used get bundled.
    vuetify({ autoImport: true }),
    VitePWA({
      // The page registers the worker itself (useAppUpdate), so it can ask
      // before reloading: an update must not wipe a batch in progress.
      registerType: 'prompt',
      injectRegister: false,
      // The icons are already matched by globPatterns.
      includeManifestIcons: false,
      manifest: {
        id: '/',
        name: 'pixel-forge',
        short_name: 'pixel-forge',
        description:
          'Compress images to AVIF, WebP or JPEG in the browser, at the smallest size that still looks right.',
        lang: 'en',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        background_color: '#EEEEEC',
        theme_color: '#F9F9F8',
        categories: ['photo', 'productivity', 'utilities'],
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          {
            src: '/icons/maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
        screenshots: [
          {
            src: '/screenshots/wide.webp',
            sizes: '1280x800',
            type: 'image/webp',
            form_factor: 'wide',
            label: 'Images compressed to AVIF, WebP and JPEG with the size saved',
          },
          {
            src: '/screenshots/narrow.webp',
            sizes: '412x915',
            type: 'image/webp',
            form_factor: 'narrow',
            label: 'The same on a phone',
          },
        ],
        // "Open with" for installed apps in Chromium browsers; the files
        // arrive through window.launchQueue (useLaunchQueue).
        file_handlers: [
          {
            action: '/',
            accept: {
              'image/jpeg': ['.jpg', '.jpeg', '.jfif'],
              'image/png': ['.png'],
              'image/webp': ['.webp'],
              'image/avif': ['.avif'],
              'image/gif': ['.gif'],
              'image/bmp': ['.bmp'],
            },
          },
        ],
        launch_handler: { client_mode: 'focus-existing' },
      },
      workbox: {
        // Everything the app needs offline, codecs included. The threaded
        // codec builds are left out: they need a cross-origin isolated page
        // and never load here (see worker.rolldownOptions below).
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,wasm}'],
        globIgnores: [
          'assets/threads/**',
          'assets/avif_enc_mt.worker-*',
          'assets/workerHelpers.worker-*',
          'screenshots/**',
        ],
        // The AVIF encoder alone is 3.5 MB.
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  // The codecs load their .wasm with `new URL(..., import.meta.url)`, which
  // breaks if Vite pre-bundles them, and they split into chunks inside the
  // worker, which needs ES module workers.
  optimizeDeps: {
    exclude: [
      '@jsquash/avif',
      '@jsquash/jpeg',
      '@jsquash/oxipng',
      '@jsquash/resize',
      '@jsquash/webp',
    ],
  },
  worker: {
    format: 'es',
    // The codecs also ship builds that use threads, which need
    // SharedArrayBuffer and so a cross-origin isolated page. pixel-forge is
    // not one, so those builds never load: they go to their own folder, which
    // the service worker does not download.
    rolldownOptions: {
      output: {
        chunkFileNames: (chunk) =>
          isThreaded(chunk.facadeModuleId)
            ? 'assets/threads/[name]-[hash].js'
            : 'assets/[name]-[hash].js',
        assetFileNames: (asset) =>
          asset.originalFileNames.some(isThreaded)
            ? 'assets/threads/[name]-[hash][extname]'
            : 'assets/[name]-[hash][extname]',
      },
    },
  },
  build: {
    // Small font subsets would be inlined as data: URIs, which the strict
    // CSP (font-src 'self') blocks. Keep fonts as real files.
    assetsInlineLimit: (file) => (/\.woff2?$/.test(file) ? false : undefined),
    // Libraries change less often than the app, so they get their own
    // chunks: a new release then downloads only the app's code again, and no
    // single file is over 500 KB.
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'vuetify', test: /[\\/]node_modules[\\/]vuetify[\\/]/, priority: 1 },
            {
              name: 'vue',
              priority: 2,
              test: /[\\/]node_modules[\\/].*(@vue|vue|pinia|vue-i18n|@intlify|@vueuse)[\\/]/,
            },
          ],
        },
      },
    },
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
