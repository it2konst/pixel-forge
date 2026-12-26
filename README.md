# pixel-forge

[Русская версия](README.ru.md)

[![CI](https://github.com/it2konst/pixel-forge/actions/workflows/ci.yml/badge.svg)](https://github.com/it2konst/pixel-forge/actions/workflows/ci.yml)

**Live demo: [pixel-forge-two-lemon.vercel.app](https://pixel-forge-two-lemon.vercel.app)**

A smart image optimizer that runs entirely in the browser. Instead of a quality slider you pick a goal, such as "visually lossless", and pixel-forge looks for the smallest AVIF, WebP or JPEG that still meets it. It handles a whole batch at once and gives you files in several widths plus ready `<picture>` markup for your site. Images stay on your device and are never uploaded anywhere.

Written from scratch with Vue 3 and TypeScript. Part of a small series of browser tools, next to [svg-forge](https://github.com/it2konst/svg-forge) for SVG and [canvas-forge](https://github.com/it2konst/canvas-forge) for drawing.

![pixel-forge in light and dark themes](docs/screenshots/overview.png)

All eight stages of the [roadmap](#roadmap) are done. Lighthouse scores 95 for performance on a throttled phone and 100 on a desktop, and 100 for accessibility, best practices and SEO.

## Features

- Add images with the file picker or by dropping them anywhere in the window, many at once
- Paste an image from the clipboard (a screenshot, a picture copied in a browser) with `Ctrl+V`; it gets a name with the date and time
- Pick or drop a whole folder: images in its subfolders are found too and added in natural order (photo 2 before photo 10), hidden and system files are skipped, at most 500 files per folder
- Keyboard shortcuts for the list and a help dialog with all of them, opened with `?` or the keyboard button in the header
- No metadata in the results: EXIF (camera, date taken, location), XMP and colour profiles are never copied. Every finished card says what the original carried and was removed, with the location marked; photos turned by their EXIF rotation come out upright, the colours converted to sRGB
- JPEG, PNG, WebP, AVIF, GIF and BMP up to 50 MB each; anything else is skipped with a short note that says why (SVG points to svg-forge)
- A card for every image: preview over a checkerboard, so transparency is visible, format and size; the bottom bar shows the total
- Compression with the WebAssembly codecs from Squoosh (libavif, libwebp, MozJPEG, Oxipng) in a Web Worker, so the page never freezes
- Output formats: AVIF, WebP, JPEG and PNG, any combination; every image is saved in each one
- Quality goal: visually lossless, balanced or smallest. For every image and format pixel-forge searches for the lowest encoder quality whose result still meets the goal, measured by SSIM against the original; or set the encoder quality yourself
- While searching, the card shows the quality being tried; each result says which quality was found, in how many tries and its SSIM
- A row per format on every card: new size and change against the original (green when smaller, amber when it grew), the smallest one highlighted; the row downloads the file under the right name, and its tooltip shows the quality and encoding time
- Several images are compressed at once, one per processor core (leaving one for the page, at most four), as soon as they are added
- Progress on every card (each format finished and each quality tried moves it) and for the whole batch, with how many are done
- Pause and resume the queue; removing an image that is being compressed stops its worker at once
- Savings in the bottom bar: the originals against the smallest result of each image, with a total per format in its tooltip
- Download all: every result in one ZIP named after the date, with an `index.html` that shows each image through its own markup; names that would collide get a number
- Smaller copies for `srcset`: every format is also saved at the chosen widths (480 to 2560 px) below the image's own, scaled with Lanczos3 in linear light and encoded at the quality found for the full size
- Ready-to-paste HTML for every image: `<picture>` with a `<source>` per modern format and an `<img>` with the most compatible one, `srcset` and `sizes`, `width` and `height` so nothing jumps, `loading="lazy"`, and the path to the files set in the dialog
- A blurred placeholder (LQIP) of a few hundred bytes inlined as the image's background while it loads; skipped for transparent images, where it would show through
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
- Works offline: after the first visit the whole app, codecs included, is stored on the device, and compression needs no network
- Install as an app from the header button in Chrome and Edge, or from the share menu in Safari. A new version waits until you reload, so it never interrupts a batch
- Open with pixel-forge: once installed in Chrome or Edge, it is offered for images in the system's Open with menu
- A link preview card for messengers and social sites
- Strict Content-Security-Policy on deploy

![Comparing an AVIF with the original at 400%](docs/screenshots/compare.png)

## Privacy and security

- Everything happens in the browser: no server, no accounts, no analytics, no cookies.
- Your images are read from your disk into the page and nowhere else. Decoding and encoding run in a Web Worker on your device. Previews and results use local `blob:` URLs, released when an image is removed.
- Only the settings, theme and language are kept, in `localStorage`. The service worker stores the app's own files for offline use, never your images.
- The results carry pixels only. Metadata of the original is read just to tell you what was dropped; nothing of it is written into any file.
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
| Offline   | vite-plugin-pwa with Workbox                                |
| Hosting   | Vercel                                                      |

## How compression works

Images wait in a queue and go to a pool of Web Workers in the order they were added. The pool has one worker per processor core, minus one left for the page, at most four, and fewer on devices that report 4 GB of memory or less, since each worker keeps its own codecs and image. A codec cannot be stopped mid-encode, so pausing or removing an image terminates its worker; the next image gets a fresh one. For each image:

1. The image goes to a Web Worker, which decodes it with the browser's own decoder (`createImageBitmap`, with EXIF rotation applied) into RGBA pixels.
2. For each picked format the worker loads its codec on first use and encodes the pixels. AVIF is the heaviest download (about 1.1 MB gzipped), so it is fetched only if AVIF is on.
3. Each result is sent back as soon as it is ready, transferred rather than copied, and becomes a download link.
4. The settings used are remembered with the results as a short fingerprint such as `avif:balanced,webp:78`. When the settings change, images made with other ones are offered for compressing again.

## Markup for the web

For an image saved as AVIF, WebP and JPEG with copies at 640 and 1280 pixels, the dialog gives:

```html
<picture>
  <source
    type="image/avif"
    srcset="/images/photo-640w.avif 640w, /images/photo-1280w.avif 1280w, /images/photo.avif 1600w"
    sizes="100vw"
  />
  <source
    type="image/webp"
    srcset="/images/photo-640w.webp 640w, /images/photo-1280w.webp 1280w, /images/photo.webp 1600w"
    sizes="100vw"
  />
  <img
    src="/images/photo.jpg"
    srcset="/images/photo-640w.jpg 640w, /images/photo-1280w.jpg 1280w, /images/photo.jpg 1600w"
    sizes="100vw"
    width="1600"
    height="1067"
    alt=""
    loading="lazy"
    decoding="async"
    style="background: url(data:image/webp;base64,…) center / cover no-repeat"
  />
</picture>
```

- The browser takes the first `<source>` whose format it supports, so AVIF goes first; the `<img>` carries the format every browser opens.
- `srcset` with `w` descriptors and `sizes` let the browser pick the smallest file that is sharp enough for the layout and the screen.
- `width` and `height` let the page reserve the space before the image arrives, so the layout does not jump.
- File names are percent-encoded: a space or a comma in a name would otherwise break `srcset`.
- `alt` is left empty on purpose: only a person can describe the picture. For the main image at the top of a page, remove `loading="lazy"` and add `fetchpriority="high"`.
- The placeholder is a data: URL, so a site with a Content-Security-Policy needs `data:` in `img-src`.

## How the quality is found

One quality number does not fit all images: for the balanced goal, JPEG needed quality 58 on the Hubble deep field and 88 on a photo of coffee, and AVIF 26 on a UI screenshot but 60 on a photo of a rocket. So pixel-forge measures each image.

1. **A sample.** Small images are used whole. From large ones, four 384 × 384 tiles are cut at full resolution from the middle of each quadrant. A scaled-down copy would be cheaper but would mislead: shrinking changes the detail the encoder works on.
2. **A probe.** The sample is encoded at some quality, decoded back by the browser (exactly as visitors will see it) and compared with the original by SSIM.
3. **A search.** A binary search starting from the codec's typical quality for the goal finds the lowest quality that still passes, usually in 4 to 6 probes. The answer is always a quality that was actually measured as passing. Interpolating between scores was tried and measured: it saved under half a probe on average and made the worst case worse, so it was dropped.
4. **The file.** The whole image is encoded at that quality. For a small image the probe's file is the result.

The SSIM here is adjusted for judging compression:

- Luma and both colour planes count, 80/10/10, so colour bleeding at edges lowers the score.
- Colour is compared at half size, as the eye sees it and as 4:2:0 codecs store it. Compared pixel by pixel, WebP could not pass on some photos even at quality 95.
- Flat areas are left out. On screenshots they drowned out the damage around text: JPEG at quality 26 passed as "visually lossless".
- JPEG is compared with the original flattened onto white, the way JPEG itself is saved.

| Goal              | SSIM    | On photos, roughly                          |
| ----------------- | ------- | ------------------------------------------- |
| Visually lossless | ≥ 0.975 | JPEG 90 to 95, WebP 85 to 90, AVIF 70 to 75 |
| Balanced          | ≥ 0.955 | JPEG 75 to 90, WebP 65 to 85, AVIF 50 to 60 |
| Smallest          | ≥ 0.930 | JPEG 50 to 85, WebP 40 to 75, AVIF 40 to 55 |

The goals were calibrated with the real codecs at every quality from 20 to 95 on photos (coffee, a cat, a motorcycle, a rocket, the Hubble deep field), a UI screenshot, a logo and a flat illustration. Screenshots and graphics pass at much lower qualities, which is the point of measuring.

The search costs time. In tests AVIF, the slowest codec, took 1 to 4 seconds per photo of under 0.4 megapixels and about 10 seconds for a 7.8-megapixel image, search and final encode included; WebP and JPEG are several times faster.

Each codec runs single-threaded; the parallelism comes from the pool. Threads inside a codec would need `SharedArrayBuffer`, which needs a cross-origin isolated page.

## Keyboard

In the image list (`Cmd` instead of `Ctrl` on a Mac):

| Keys                    | Action                   |
| ----------------------- | ------------------------ |
| `Ctrl+O`                | Add images               |
| `Ctrl+Shift+O`          | Add a folder             |
| `Ctrl+V`                | Paste an image           |
| `Ctrl+S`                | Download all as ZIP      |
| `P`                     | Pause or resume          |
| `Delete` or `Backspace` | Remove the focused image |
| `?`                     | All shortcuts            |

Shortcuts without `Ctrl` are ignored while typing in a field.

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

## Offline and installing

A service worker downloads the app on the first visit: about 5.7 MB, most of it the AVIF encoder. After that pixel-forge opens and compresses with no network. The codecs also ship builds that use threads; those need a cross-origin isolated page, never load here, and are left out of the download (the build puts them in `assets/threads`).

A new release is installed in the background. A notice then offers to reload, and says the list will be cleared if it has images; nothing reloads on its own. Open tabs check for a release every hour.

In Chrome and Edge the header shows an install button when the browser allows it. The installed app registers for JPEG, PNG, WebP, AVIF, GIF and BMP in the system's Open with menu; the files arrive through the File Handling API (`window.launchQueue`).

The link preview uses absolute URLs, taken from `VITE_SITE_URL` in `.env`. Change it if the site is deployed to another domain.

## Performance

The app's own code, Vue with its companions and Vuetify are separate chunks (76, 156 and 306 KB before compression), and the codecs load only when the first image arrives. The dialogs and, on phones, the settings drawer are built the first time they open. Lighthouse, measured on the production build with compression: performance 95 on a throttled phone and 100 on a desktop; accessibility, best practices and SEO 100.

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
- SSIM: identical images score 1, noise and blur lower it, colour damage and transparency changes count, half-size colour (4:2:0) is forgiven, large flat areas do not hide damaged detail, a reused reference gives the same answer
- the quality search: the exact lowest passing quality, few probes, no repeated probes, bumps in the curve, nothing or everything passing
- the search with the real codecs in Node: the answer passes and one quality lower fails, a stricter goal needs more quality, JPEG on a transparent image
- the sample: small images whole, four non-overlapping full-resolution tiles from large ones, exact pixel copies
- quality presets per codec, output file names
- jobs and the settings fingerprint: unused settings do not mark results as outdated
- the images store: result order, replacing a result, ignoring results for removed images, putting images back in the queue, resetting an image whose work was cancelled
- smaller copies: which widths are made, sizes and names; resizing with the real WebAssembly scaler keeps the colour and the transparency
- the placeholder: a tiny WebP data URL, 16 pixels on the longest side, none for transparent images
- the markup: sources and fallback, srcset and sizes, a plain img for one format, path and encoded names, the placeholder, escaping, and that a browser parses it as intended; the index page in the ZIP
- metadata: camera, date, rotation and location from EXIF in both byte orders, XMP and colour profiles in JPEG, PNG and WebP, broken files
- folders: subfolders, natural order, hidden files skipped, the 500 file limit, unreadable entries; names of pasted images
- shortcuts: matching with Ctrl or Cmd, letters in either case, symbols typed with Shift, how they are written on a Mac and elsewhere
- the pool size from cores and memory; progress of an image and of the batch; totals per image and per format; the ZIP: unique names regardless of case, files stored byte for byte, its name
- the comparison view's geometry: fitting without enlarging small images, zooming so the pixel under the cursor stays put, panning that never opens a gap, zoom levels, wheel deltas from mice and trackpads
- which version to show and flipping through images with wrap-around
- output formats: canonical order, saved values that are broken or out of date, the last format cannot be turned off
- incoming files: accepted formats by MIME type and extension, why a file is skipped, duplicates in the list and within one drop
- file sizes, size changes with a real minus sign and durations in English and Russian, without a line break between the number and the unit
- Russian plural forms (1 файл, 2 файла, 5 файлов, 11 файлов, 21 файл)
- messages: the same keys and placeholders in both languages, the right number of plural forms, no long dashes
- the language picked on the first visit
- the install prompt: kept instead of the browser's banner, prompts once, hidden after installing; files opened with the app, skipping folders and unreadable files
- building a hidden part on first use and keeping it

CI runs lint, the format check, the tests and the production build on every push and pull request.

## Project structure

```text
src/
  batch/         pool size, progress, totals and the ZIP
  codecs/        codec calls, quality presets, output names, JPEG flattening
  compare/       zoom and pan geometry, picking the version to show
  components/
    compare/     the comparison view and its stage with the divider
    feedback/    notices, the overlay shown while dragging files
    images/      drop zone, image list, cards and their results
    layout/      header, logo, theme and language menus, bottom bar
    settings/    settings panel: output formats, quality and sizes for the web
    web/         the markup dialog
  composables/   theme and language sync, adding files, drop, paste, shortcuts, the compression queue
  compress/      jobs for the current settings and their fingerprint
  i18n/          vue-i18n setup, EN/RU messages, Russian plural rules
  images/        accepted files, pasting, folders, the metadata reader, sizes and durations for people
  plugins/       Vuetify setup
  pwa/           install prompt, update notice, files opened with the app
  shortcuts/     the list's keyboard shortcuts, shared by the handler and the help dialog
  quality/       SSIM, the sample, the quality search and the goals
  settings/      output formats, quality goals and widths
  stores/        Pinia: images, settings, preferences, notices, UI
  theme/         light and dark palettes
  web/           picture markup and the index page for the ZIP
  worker/        the encoding worker, its messages and the page-side client
  icons.ts       every icon the app uses, in one place
```

## Roadmap

1. ~~Project shell: adding images, settings panel, themes, EN/RU, tests and CI~~ ✓
2. ~~Compression: jSquash codecs in a Web Worker, AVIF, WebP, JPEG and PNG with presets or manual quality, size before and after~~ ✓
3. ~~Before and after comparison: slider, shared zoom and pan, 100% view~~ ✓
4. ~~Smart quality: SSIM in TypeScript, a binary search on a full-resolution sample, quality goals~~ ✓
5. ~~Batches: a pool of workers, queue, progress, pause, total savings, ZIP download~~ ✓
6. ~~Ready for the web: several widths, `<picture>` markup, `width` and `height`, LQIP~~ ✓
7. ~~Convenience: paste from the clipboard, drop folders, shortcuts, metadata removal with correct rotation~~ ✓
8. ~~PWA and polish: offline, install, "Open with", link preview, accessibility audit, Lighthouse~~ ✓

## Author

Made by [it2konst](https://github.com/it2konst). Issues and suggestions are welcome in [GitHub Issues](https://github.com/it2konst/pixel-forge/issues).

## Credits

The photos in the screenshots: the coffee cup (Rachel Michetti) and Chelsea the cat (Stefan van der Walt), both CC0, the DSCOVR launch by SpaceX and the Hubble Deep Field by NASA, public domain, all from the scikit-image sample data. The other images are drawn for the tests.

## License

[MIT](LICENSE)
