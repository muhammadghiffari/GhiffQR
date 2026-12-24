import { readFileSync } from 'node:fs'
import { defineConfig, type Plugin } from 'vite'

/** No connection, no script or style from elsewhere. Only in the build: the dev server needs a connection to reload. */
const policy = "default-src 'none'; script-src 'self'; worker-src 'self'; style-src 'self'; img-src 'self' blob:; " +
  "base-uri 'none'; form-action 'none'"

const finish: Plugin = {
  name: 'policy-and-licences',
  apply: 'build',
  transformIndexHtml: () => [
    { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: policy }, injectTo: 'head-prepend' },
  ],
  generateBundle() {
    const texts = ['LICENSE', 'node_modules/jsqr/LICENSE', 'node_modules/fflate/LICENSE']
    const names = ['GhiffQR and Project Nayuki’s QR code library', 'jsQR', 'fflate']
    const source = texts.map((file, at) => `${names[at]}\n\n${readFileSync(file, 'utf8')}`).join(`\n${'='.repeat(80)}\n\n`)
    this.emitFile({ type: 'asset', fileName: 'licenses.txt', source: `\uFEFF${source}` })
  },
}

export default defineConfig({
  base: './', // GitHub Pages serves the page from a folder
  plugins: [finish],
  build: { modulePreload: { polyfill: false } },
  worker: { format: 'es' },
  test: { include: ['test/**/*.test.ts'] },
} as Parameters<typeof defineConfig>[0])
