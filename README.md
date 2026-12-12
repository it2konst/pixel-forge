# pixel-forge

[Русская версия](README.ru.md)

[![CI](https://github.com/it2konst/pixel-forge/actions/workflows/ci.yml/badge.svg)](https://github.com/it2konst/pixel-forge/actions/workflows/ci.yml)

A smart image optimizer that runs entirely in the browser. Instead of a quality slider you pick a goal, such as "visually lossless", and pixel-forge looks for the smallest AVIF, WebP or JPEG that still meets it. It handles a whole batch at once and gives you files in several widths plus ready `<picture>` markup for your site. Images stay on your device and are never uploaded anywhere.

Written from scratch with Vue 3 and TypeScript. Part of a small series of browser tools, next to [svg-forge](https://github.com/it2konst/svg-forge) for SVG and [canvas-forge](https://github.com/it2konst/canvas-forge) for drawing.

![pixel-forge in light and dark themes](docs/screenshots/overview.png)

> **Work in progress.** Compression works: AVIF, WebP, JPEG and PNG right in the browser, with sizes before and after and downloads. A full-screen view compares every result with the original. Quality goals use fixed presets for now; the smart quality search arrives in the next stage of the [roadmap](#roadmap).

## Features

**Ready**

- Add images with the file picker or by dropping them anywhere in the window, many at once
- JPEG, PNG, WebP, AVIF, GIF and BMP up to 50 MB each; anything else is skipped with a short note that says why (SVG points to svg-forge)
- A card for every image: preview over a checkerboard, so transparency is visible, format and size; the bottom bar shows the total
- Compression with the WebAssembly codecs from Squoosh (libavif, libwebp, MozJPEG, Oxipng) in a Web Worker, so the page never freezes
- Output formats: AVIF, WebP, JPEG and PNG, any combination; every image is saved in each one
- Quality goal: visually lossless, balanced, smallest, or a manual encoder quality. For now the goals map to tuned presets per codec
- A row per format on every card: new size and change against the original (green when smaller, amber when it grew), the smallest one highlighted; the row downloads the file under the right name, and its tooltip shows the quality and encoding time
- Images are compressed one by one as soon as they are added; the card says which format is being encoded
- After a settings change, a note offers to compress the finished images again
- Clear messages for files that cannot be read, images over 40 megapixels and encoder crashes
- Transparent images saved as JPEG get a white background instead of a black one
- Settings are kept between visits
- Light, dark and system themes. The chrome is neutral grey so it does not tint the images you compare; no pure white or black, every accent passes WCAG AA
- English and Russian interface, including proper Russian plurals; the browser language is picked on the first visit
- Responsive down to phone width: on narrow screens the settings panel becomes a drawer
- A full-screen comparison: the original and a compressed version split by a divider you drag or move with the keyboard, zoom up to 1600% with the wheel, a pinch or buttons, pan by dragging, one click to 100% or to fit. Both halves always zoom and pan together, and from 200% pixels are drawn crisp, where artefacts show
- Switch between the compressed versions and flip through images without leaving the comparison; the chosen format is kept, so like is compared with like
- Checked with axe: no WCAG issues in either theme; focus returns to the card after the comparison closes
- Strict Content-Security-Policy on deploy

![Comparing an AVIF with the original at 400%](docs/screenshots/compare.png)

**Planned**

- Smart quality: a binary search over the encoder quality, measured with SSIM against the original
- Batches: a pool of workers so several images compress at once, progress, cancel, total savings, download as ZIP
- Responsive sizes: several widths per image, ready `<picture>` markup with `srcset`, `sizes`, `width` and `height`, and a blurred placeholder (LQIP)
- Paste from the clipboard, drop folders, keyboard shortcuts, metadata removal
- Offline support and install as an app (PWA)

## Privacy and security

- Everything happens in the browser: no server, no accounts, no analytics, no cookies.
- Your images are read from your disk into the page and nowhere else. Decoding and encoding run in a Web Worker on your device. Previews and results use local `blob:` URLs, released when an image is removed.
- Only the settings, theme and language are kept, in `localStorage`.
- `v-html` is forbidden by the lint config, so file names are never injected as raw HTML.
- The deployed site sends a strict CSP: scripts, fonts and connections are limited to its own origin. The only addition is `'wasm-unsafe-eval'`, which lets the browser compile the codecs' WebAssembly and still forbids `eval` in JavaScript.

## Tech stack

| Area      | Choice                                                      |
| --------- | ----------------------------------------------------------- |
| Framework | Vue 3 (Composition API, `<script setup>`), TypeScript       |
| Build     | Vite                                                        |
| UI        | Vuetify 4, Material Design Icons as SVG paths               |
| Codecs    | jSquash (libavif, libwebp, MozJPEG, Oxipng) in a Web Worker |
| State     | Pinia, VueUse                                               |
| i18n      | vue-i18n, connected to Vuetify through its adapter          |
| Fonts     | Onest and JetBrains Mono, self-hosted via Fontsource        |
| Quality   | ESLint (flat config), Prettier, vue-tsc                     |
| Tests     | Vitest, GitHub Actions CI                                   |
| Packages  | pnpm                                                        |
| Hosting   | Vercel                                                      |

## How compression works

1. The image goes to a Web Worker, which decodes it with the browser's own decoder (`createImageBitmap`, with EXIF rotation applied) into RGBA pixels.
2. For each picked format the worker loads its codec on first use and encodes the pixels. AVIF is the heaviest download (about 1.1 MB gzipped), so it is fetched only if AVIF is on.
3. Each result is sent back as soon as it is ready, transferred rather than copied, and becomes a download link.
4. The settings used are remembered with the results as a short fingerprint such as `avif:55,webp:78`. When the settings change, images made with other ones are offered for compressing again.

The codecs run single-threaded. Threads would need `SharedArrayBuffer`, which needs a cross-origin isolated page; that is a possible improvement for a later stage.

## Keyboard

In the comparison view:

| Keys                   | Action                                                                  |
| ---------------------- | ----------------------------------------------------------------------- |
| `←` `→`                | Previous or next image                                                  |
| `←` `→` on the divider | Move the divider by 1% (`Shift` for 10%), `Home` and `End` to the edges |
| `+` `-`                | Zoom in or out                                                          |
| `1`                    | Actual size (100%)                                                      |
| `0`                    | Fit to screen                                                           |
| `Esc`                  | Close                                                                   |

Double click zooms to 100% at that spot, and back to fit.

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

- the real codecs, run in Node: every format writes a valid file, lower quality gives smaller files, transparent images work, the input pixels are left alone
- flattening transparency onto white for JPEG, including a real `ImageData`, whose fields are getters
- quality presets per codec, output file names
- jobs and the settings fingerprint: unused settings do not mark results as outdated
- the images store: result order, replacing a result, ignoring results for removed images, putting images back in the queue
- the comparison view's geometry: fitting without enlarging small images, zooming so the pixel under the cursor stays put, panning that never opens a gap, zoom levels, wheel deltas from mice and trackpads
- which version to show and flipping through images with wrap-around
- output formats: canonical order, saved values that are broken or out of date, the last format cannot be turned off
- incoming files: accepted formats by MIME type and extension, why a file is skipped, duplicates in the list and within one drop
- file sizes, size changes with a real minus sign and durations in English and Russian, without a line break between the number and the unit
- Russian plural forms (1 файл, 2 файла, 5 файлов, 11 файлов, 21 файл)
- messages: the same keys and placeholders in both languages, the right number of plural forms, no long dashes
- the language picked on the first visit

CI runs lint, the format check, the tests and the production build on every push and pull request.

## Project structure

```text
src/
  codecs/        codec calls, quality presets, output names, JPEG flattening
  compare/       zoom and pan geometry, picking the version to show
  components/
    compare/     the comparison view and its stage with the divider
    feedback/    notices, the overlay shown while dragging files
    images/      drop zone, image list, cards and their results
    layout/      header, logo, theme and language menus, bottom bar
    settings/    settings panel: output formats and quality
  composables/   theme and language sync, adding files, window-wide drop, the compression queue
  compress/      jobs for the current settings and their fingerprint
  i18n/          vue-i18n setup, EN/RU messages, Russian plural rules
  images/        which files are accepted, sizes, changes and durations for people
  plugins/       Vuetify setup
  settings/      output formats and quality goals
  stores/        Pinia: images, settings, preferences, notices, UI
  theme/         light and dark palettes
  worker/        the encoding worker, its messages and the page-side client
  icons.ts       every icon the app uses, in one place
```

## Roadmap

1. ~~Project shell: adding images, settings panel, themes, EN/RU, tests and CI~~ ✓
2. ~~Compression: jSquash codecs in a Web Worker, AVIF, WebP, JPEG and PNG with presets or manual quality, size before and after~~ ✓
3. ~~Before and after comparison: slider, shared zoom and pan, 100% view~~ ✓
4. Smart quality: SSIM in TypeScript, a binary search on a scaled-down copy, quality goals
5. Batches: a pool of workers, queue, progress, cancel, total savings, ZIP download
6. Ready for the web: several widths, `<picture>` markup, `width` and `height`, LQIP
7. Convenience: paste from the clipboard, drop folders, shortcuts, metadata removal with correct rotation
8. PWA and polish: offline, install, "Open with", link preview, accessibility audit, Lighthouse

## Author

Made by [it2konst](https://github.com/it2konst). Issues and suggestions are welcome in [GitHub Issues](https://github.com/it2konst/pixel-forge/issues).

## License

[MIT](LICENSE)
