import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vuetify from 'vite-plugin-vuetify'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    // Tree-shakes Vuetify: only components that are actually used get bundled.
    vuetify({ autoImport: true }),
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
