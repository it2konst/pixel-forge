# pixel-forge

[Русская версия](README.ru.md)

[![CI](https://github.com/it2konst/pixel-forge/actions/workflows/ci.yml/badge.svg)](https://github.com/it2konst/pixel-forge/actions/workflows/ci.yml)

A smart image optimizer that runs entirely in the browser. Instead of a quality slider you pick a goal, such as "visually lossless", and pixel-forge looks for the smallest AVIF, WebP or JPEG that still meets it. It handles a whole batch at once and gives you files in several widths plus ready `<picture>` markup for your site. Images stay on your device and are never uploaded anywhere.

Written from scratch with Vue 3 and TypeScript. Part of a small series of browser tools, next to [svg-forge](https://github.com/it2konst/svg-forge) for SVG and [canvas-forge](https://github.com/it2konst/canvas-forge) for drawing.

![pixel-forge in light and dark themes](docs/screenshots/overview.png)

> **Work in progress.** The app shell is ready: adding images, the settings panel, themes and languages. Compression arrives in the next stage of the [roadmap](#roadmap).

## Features

**Ready**

- Add images with the file picker or by dropping them anywhere in the window, many at once
- JPEG, PNG, WebP, AVIF, GIF and BMP up to 50 MB each; anything else is skipped with a short note that says why (SVG points to svg-forge)
- A card for every image: preview over a checkerboard, so transparency is visible, format and size; the bottom bar shows the total
- Output formats: AVIF, WebP, JPEG and PNG, any combination
- Quality goal: visually lossless, balanced, smallest, or a manual encoder quality
- Settings are kept between visits
- Light, dark and system themes. The chrome is neutral grey so it does not tint the images you compare; no pure white or black, every accent passes WCAG AA
- English and Russian interface, including proper Russian plurals; the browser language is picked on the first visit
- Responsive down to phone width: on narrow screens the settings panel becomes a drawer
- Strict Content-Security-Policy on deploy

**Planned**

- Encoding with WebAssembly codecs from Squoosh (libavif, libwebp, MozJPEG, Oxipng) in Web Workers
- Before and after comparison with a slider, shared zoom and pan
- Smart quality: a binary search over the encoder quality, measured with SSIM against the original
- Batches: a pool of workers, progress for every file, cancel, total savings, download as ZIP
- Responsive sizes: several widths per image, ready `<picture>` markup with `srcset`, `sizes`, `width` and `height`, and a blurred placeholder (LQIP)
- Paste from the clipboard, drop folders, keyboard shortcuts, metadata removal
- Offline support and install as an app (PWA)

## Privacy and security

- Everything happens in the browser: no server, no accounts, no analytics, no cookies.
- Your images are read from your disk into the page and nowhere else. Previews use local `blob:` URLs, released when an image is removed.
- Only the settings, theme and language are kept, in `localStorage`.
- `v-html` is forbidden by the lint config, so file names are never injected as raw HTML.
- The deployed site sends a strict CSP: scripts, fonts and connections are limited to its own origin.

## Tech stack

| Area      | Choice                                                |
| --------- | ----------------------------------------------------- |
| Framework | Vue 3 (Composition API, `<script setup>`), TypeScript |
| Build     | Vite                                                  |
| UI        | Vuetify 4, Material Design Icons as SVG paths         |
| State     | Pinia, VueUse                                         |
| i18n      | vue-i18n, connected to Vuetify through its adapter    |
| Fonts     | Onest and JetBrains Mono, self-hosted via Fontsource  |
| Quality   | ESLint (flat config), Prettier, vue-tsc               |
| Tests     | Vitest, GitHub Actions CI                             |
| Packages  | pnpm                                                  |
| Hosting   | Vercel                                                |

## Getting started

Requires Node.js 22.15 or newer and pnpm 10.

```bash
pnpm install
pnpm dev
```

| Script              | What it does                         |
| ------------------- | ------------------------------------ |
| `pnpm dev`          | Start the dev server                 |
| `pnpm build`        | Type-check and build for production  |
| `pnpm preview`      | Serve the production build locally   |
| `pnpm test`         | Run the unit tests once              |
| `pnpm test:watch`   | Run the tests on every change        |
| `pnpm coverage`     | Run the tests with a coverage report |
| `pnpm lint`         | Lint and auto-fix                    |
| `pnpm lint:check`   | Lint without changing files          |
| `pnpm format`       | Format the project with Prettier     |
| `pnpm format:check` | Check formatting                     |
| `pnpm type-check`   | Run vue-tsc                          |

## Tests

The logic lives in plain TypeScript modules, so it is tested without a browser:

- output formats: canonical order, saved values that are broken or out of date, the last format cannot be turned off
- incoming files: accepted formats by MIME type and extension, why a file is skipped, duplicates in the list and within one drop
- file sizes in English and Russian, without a line break between the number and the unit
- Russian plural forms (1 файл, 2 файла, 5 файлов, 11 файлов, 21 файл)
- messages: the same keys and placeholders in both languages, the right number of plural forms, no long dashes
- the language picked on the first visit

CI runs lint, the format check, the tests and the production build on every push and pull request.

## Project structure

```text
src/
  components/
    feedback/    notices, the overlay shown while dragging files
    images/      drop zone, image list and cards
    layout/      header, logo, theme and language menus, bottom bar
    settings/    settings panel: output formats and quality
  composables/   theme and language sync, adding files, window-wide drop
  i18n/          vue-i18n setup, EN/RU messages, Russian plural rules
  images/        which files are accepted, file sizes for people
  plugins/       Vuetify setup
  settings/      output formats and quality goals
  stores/        Pinia: images, settings, preferences, notices, UI
  theme/         light and dark palettes
  icons.ts       every icon the app uses, in one place
```

## Roadmap

1. ~~Project shell: adding images, settings panel, themes, EN/RU, tests and CI~~ ✓
2. Encoding one image: jSquash codecs in a Web Worker, AVIF, WebP, JPEG and PNG with manual settings, size before and after
3. Before and after comparison: slider, shared zoom and pan, 100% view
4. Smart quality: SSIM in TypeScript, a binary search on a scaled-down copy, quality goals
5. Batches: a pool of workers, queue, progress, cancel, total savings, ZIP download
6. Ready for the web: several widths, `<picture>` markup, `width` and `height`, LQIP
7. Convenience: paste from the clipboard, drop folders, shortcuts, metadata removal with correct rotation
8. PWA and polish: offline, install, "Open with", link preview, accessibility audit, Lighthouse

## Author

Made by [it2konst](https://github.com/it2konst). Issues and suggestions are welcome in [GitHub Issues](https://github.com/it2konst/pixel-forge/issues).

## License

[MIT](LICENSE)
