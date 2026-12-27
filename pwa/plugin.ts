import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import type { Plugin } from 'vite'

/** Vorschaubild, große Symbole und vietnamesische Schriftzeichen braucht ohne Netz niemand. */
const isNeeded = (name: string) => !/^index\.html$|^vorschau|^icon-(180|512|maskable)|\.map$|vietnamese/.test(name)

/** Schreibt den Service Worker mit der Liste aller Dateien, die FocusDesk ohne Netz braucht. */
export function offline(): Plugin {
  return {
    name: 'focusdesk-offline',
    apply: 'build',
    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        const hash = createHash('sha256')
        const built = Object.keys(bundle).filter(isNeeded)
        const fixed = readdirSync('public').filter(isNeeded)
        for (const file of Object.values(bundle)) hash.update(file.type === 'chunk' ? file.code : file.source)
        for (const name of fixed) hash.update(readFileSync(`public/${name}`))

        const files = ['./', ...built, ...fixed]
        this.emitFile({
          type: 'asset',
          fileName: 'sw.js',
          source: readFileSync('pwa/sw.js', 'utf8')
            .replace('__FILES__', JSON.stringify(files))
            .replace('__VERSION__', hash.digest('hex').slice(0, 12)),
        })
      },
    },
  }
}

/** Lädt die Schrift zusammen mit der Seite, damit der Text nicht erst in einer anderen erscheint. */
export function preloadFont(name: string): Plugin {
  let base = '/'
  return {
    name: 'focusdesk-preload-font',
    apply: 'build',
    configResolved(config) {
      base = config.base
    },
    transformIndexHtml: {
      order: 'post',
      handler(_, { bundle = {} }) {
        const file = Object.keys(bundle).find((fileName) => fileName.includes(name) && fileName.endsWith('.woff2'))
        if (!file) return []
        const attrs = { rel: 'preload', as: 'font', type: 'font/woff2', href: base + file, crossorigin: '' }
        return [{ tag: 'link', attrs, injectTo: 'head' }]
      },
    },
  }
}
