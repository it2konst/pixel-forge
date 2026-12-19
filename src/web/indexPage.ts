import { escapeAttribute, pictureMarkup, type MarkupImage, type MarkupOptions } from './markup'

export interface IndexTexts {
  lang: string
  title: string
  intro: string
}

const escapeText = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/**
 * index.html for the ZIP: every image rendered with its own markup, and the
 * markup under it to copy. The files sit next to the page, so the prefix is
 * empty, and opening the page straight from the unpacked folder shows the
 * browser picking formats and sizes for real.
 */
export function indexPage(
  images: readonly MarkupImage[],
  options: Omit<MarkupOptions, 'prefix'>,
  texts: IndexTexts,
): string {
  const sections = images
    .map((image) => {
      const markup = pictureMarkup(image, { ...options, prefix: '' })
      return [
        '<section>',
        `<h2>${escapeText(image.name)}</h2>`,
        markup,
        `<pre><code>${escapeText(markup)}</code></pre>`,
        '</section>',
      ].join('\n')
    })
    .join('\n\n')

  return `<!doctype html>
<html lang="${escapeAttribute(texts.lang)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeText(texts.title)}</title>
<style>
  body { max-width: 960px; margin: 0 auto; padding: 24px; font: 16px/1.5 system-ui, sans-serif; color: #1e1f22; background: #f9f9f8; }
  section { margin: 40px 0; }
  h2 { font-size: 1.1rem; word-break: break-all; }
  img { display: block; max-width: 100%; height: auto; }
  pre { overflow: auto; padding: 16px; border-radius: 8px; background: #e2e2df; font-size: 13px; }
</style>
</head>
<body>
<h1>${escapeText(texts.title)}</h1>
<p>${escapeText(texts.intro)}</p>

${sections}
</body>
</html>
`
}
