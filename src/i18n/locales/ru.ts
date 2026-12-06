import { ru as vuetifyRu } from 'vuetify/locale'
import type { Messages } from '..'

export default {
  $vuetify: vuetifyRu,
  app: {
    name: 'pixel-forge',
    tagline: 'Умный оптимизатор изображений в браузере',
  },
  header: {
    source: 'Исходный код на GitHub',
  },
  language: {
    label: 'Язык',
  },
} satisfies Messages
