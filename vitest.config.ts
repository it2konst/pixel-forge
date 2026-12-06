import { fileURLToPath } from 'node:url'
import { defineConfig, mergeConfig } from 'vitest/config'
import viteConfig from './vite.config.ts'

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      environment: 'node',
      root: fileURLToPath(new URL('./', import.meta.url)),
      include: ['src/**/*.test.ts'],
      coverage: {
        include: ['src/images/**', 'src/settings/**', 'src/i18n/**', 'src/stores/persisted.ts'],
        exclude: ['src/**/__tests__/**'],
        reporter: ['text', 'html'],
      },
    },
  }),
)
