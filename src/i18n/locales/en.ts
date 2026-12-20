import { en as vuetifyEn } from 'vuetify/locale'

export default {
  $vuetify: vuetifyEn,
  app: {
    name: 'pixel-forge',
    tagline: 'Smart image optimizer in your browser',
  },
  theme: {
    label: 'Theme',
    light: 'Light',
    dark: 'Dark',
    system: 'System',
  },
  header: {
    source: 'Source code on GitHub',
  },
  language: {
    label: 'Language',
  },
  settings: {
    title: 'Settings',
    formats: 'Output formats',
    quality: 'Quality',
    sizes: 'For the web',
  },
  formats: {
    avif: {
      name: 'AVIF',
      hint: 'The smallest files. Every current browser shows them.',
    },
    webp: {
      name: 'WebP',
      hint: 'Small files and a safe fallback for older browsers.',
    },
    jpeg: {
      name: 'JPEG',
      hint: 'For photos. Opens anywhere, even in email.',
    },
    png: {
      name: 'PNG',
      hint: 'Lossless, for screenshots and graphics.',
    },
    note: 'Each image is saved in every format you pick. At least one stays on.',
  },
  sizes: {
    toggle: 'Smaller copies for srcset',
    hint: 'Every format is also saved at the widths below, when they are smaller than the image. Browsers then load only the size they need.',
    widths: 'Widths, px',
    widthsHint: 'The full-size image is always kept as the largest. Nothing is enlarged.',
    list: 'Sizes: {list} px',
  },
  quality: {
    high: {
      name: 'Visually lossless',
      hint: 'No visible difference from the original, even side by side.',
    },
    balanced: {
      name: 'Balanced',
      hint: 'Tiny differences only up close, much smaller files.',
    },
    small: {
      name: 'Smallest',
      hint: 'As light as possible while the picture still looks clean.',
    },
    manual: {
      name: 'Manual',
      hint: 'Set the encoder quality yourself.',
    },
    value: 'Encoder quality',
    pngNote: 'PNG is lossless, so quality does not apply to it.',
    searchNote:
      'The quality is found for each image and format: the image (or four full-resolution tiles of a large one) is compressed at different qualities and compared with the original by SSIM.',
  },
  intake: {
    title: 'Drop images here',
    or: 'or',
    choose: 'Choose images',
    chooseFolder: 'or a whole folder',
    paste: 'You can also paste a screenshot with {keys}.',
    truncated: 'Only the first {n} files of the folder were taken.',
    hint: '{formats}, up to {max} each. You can add many at once.',
    dropTitle: 'Drop to add the images',
    dropHint: 'They stay on your device',
    skipped: {
      message: 'Skipped {list}.',
      svg: '{n} SVG file | {n} SVG files',
      type: '{n} unsupported file | {n} unsupported files',
      size: '{n} file over {max} | {n} files over {max}',
      duplicate: '{n} already in the list | {n} already in the list',
      svgHint: 'For SVG, try svg-forge.',
    },
  },
  images: {
    title: 'Images',
    add: 'Add',
    clear: 'Clear list',
    remove: 'Remove {name}',
    status: {
      waiting: 'Waiting',
    },
    stale:
      'Settings changed. {n} image was compressed with the old ones. | Settings changed. {n} images were compressed with the old ones.',
    redo: 'Compress again',
  },
  results: {
    title: 'Compressed versions',
    decoding: 'Reading the image…',
    encoding: 'Encoding {format}…',
    quality: 'quality {q}',
    found:
      'quality {q}, found in {n} try, SSIM {score} | quality {q}, found in {n} tries, SSIM {score}',
    searching: '{format}: trying quality {q}…',
    lossless: 'lossless',
    grew: 'Larger than the original',
    download: 'Download',
    error: {
      decode: 'Could not read the image: the file is damaged or the browser cannot open it.',
      'too-large': 'Too large: over 40 megapixels.',
      encode: 'Could not compress the image.',
      encodeFormat: 'Could not compress to {format}.',
      crashed: 'The browser ran out of memory. Try a smaller image.',
    },
  },
  compare: {
    open: 'Compare {name} with the original',
    hint: 'Compare',
    original: 'Original',
    originalAlt: 'Original: {name}',
    resultAlt: 'Compressed to {format}',
    count: '{n} of {total}',
    close: 'Close comparison',
    previous: 'Previous image',
    next: 'Next image',
    divider: 'Divider: original on the left, compressed on the right',
    dividerValue: '{n}% original',
    zoom: 'Zoom',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    actualSize: 'Actual size (100%)',
    fit: 'Fit to screen',
    formats: 'Compressed version',
    download: 'Download',
  },
  batch: {
    pause: 'Pause',
    resume: 'Resume',
    pauseHint: 'Images in progress start over when you resume',
    zip: 'Download all',
    zipHint: 'Every compressed file in one ZIP',
    progress: 'Progress',
  },
  markup: {
    open: 'HTML for {name}',
    title: 'HTML for your site',
    close: 'Close',
    prefix: 'Path to the files',
    prefixHint: 'Where you will put the files, such as /images/. Empty means next to the page.',
    sizes: 'sizes',
    sizesHint: 'How wide the image is shown, so the browser picks the right file.',
    sizesOff: 'Turn on smaller copies in "For the web" to use srcset and sizes.',
    placeholder: 'Blurred placeholder while loading',
    placeholderHint: 'A few hundred bytes inlined as the background of the img.',
    placeholderNone:
      'No blurred placeholder: this image has transparency, and the placeholder would show through it.',
    code: 'HTML code',
    copy: 'Copy',
    copied: 'Copied',
    copyFailed: 'Could not copy. Select the code and copy it by hand.',
    tipAlt:
      'Fill in alt: describe the picture for people who cannot see it, or leave it empty if it is decorative.',
    tipLcp:
      'For the main image at the top of the page, remove loading="lazy" and add fetchpriority="high".',
    tipFiles: '"Download all" gives every file named in this code.',
  },
  zipPage: {
    title: 'Images from pixel-forge',
    intro:
      'Every image shown through its own markup, with the code to copy. Your browser picks the format and size it supports.',
  },
  shortcuts: {
    title: 'Keyboard shortcuts',
    close: 'Close',
    list: 'Image list',
    compare: 'Comparison',
    actions: {
      paste: 'Paste images from the clipboard',
      open: 'Choose images',
      openFolder: 'Choose a folder',
      downloadAll: 'Download all as ZIP',
      pause: 'Pause or resume',
      remove: 'Remove the focused image',
      help: 'Show this list',
    },
    compareActions: {
      flip: 'Previous or next image (on the divider: move it)',
      zoom: 'Zoom in or out',
      actual: 'Actual size (100%)',
      fit: 'Fit to screen',
      close: 'Close',
    },
  },
  summary: {
    total: '{n} image, {size} | {n} images, {size}',
    saved: '{best} ({change}) in the best format',
    progress: '{n} of {total} done',
    paused: 'paused',
    format: '{format}: {size} for {n} image | {format}: {size} for {n} images',
    private: 'Images never leave your device',
  },
  notice: {
    close: 'Close',
  },
}
