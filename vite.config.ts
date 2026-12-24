import { readFileSync } from 'node:fs'
import { defineConfig, type Plugin } from 'vite'

/** No connection, no script or style from elsewhere. Only in the build: the dev server needs a connection to reload. */
const policy = "default-src 'none'; script-src 'self'; worker-src blob:; style-src 'self'; img-src 'self' blob:; font-src 'self'; " +
  "base-uri 'none'; form-action 'none'"

const finish: Plugin = {
  name: 'policy-and-licences',
  apply: 'build',
  transformIndexHtml: () => [
    { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: policy }, injectTo: 'head-prepend' },
  ],
  generateBundle() {
    const texts = ['LICENSE', ...['jsqr', 'fflate', 'three', '@fontsource/syne', '@fontsource/dm-mono'].map((name) => `node_modules/${name}/LICENSE`)]
    const names = ['GhiffQR and Project Nayuki’s QR code library', 'jsQR', 'fflate', 'three.js', 'Syne (font)', 'DM Mono (font)']
    // GSAP brings no licence file, only this notice.
    const gsap = 'GSAP\n\nCopyright 2008-2026, GreenSock. All rights reserved.\nSubject to the terms at https://gsap.com/standard-license\n'
    const source = [...texts.map((file, at) => `${names[at]}\n\n${readFileSync(file, 'utf8')}`), gsap].join(`\n${'='.repeat(80)}\n\n`)
    this.emitFile({ type: 'asset', fileName: 'licenses.txt', source: `\uFEFF${source}` })
  },
}

export default defineConfig({
  base: './', // GitHub Pages serves the page from a folder
  plugins: [finish],
  build: {
    modulePreload: { polyfill: false },
    assetsInlineLimit: 0, // the policy allows no pictures or fonts inside the style sheet
    chunkSizeWarningLimit: 600, // three, which is loaded after the page is ready
  },
  worker: { format: 'es' },
  test: { include: ['test/**/*.test.ts'] },
} as Parameters<typeof defineConfig>[0])
