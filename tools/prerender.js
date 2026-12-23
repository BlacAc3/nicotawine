import { readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { createServer } from 'vite'
import { createElement } from 'react'
import { renderToString } from 'react-dom/server'

// After a build, writes the finished page into index.html with its styles, so text shows (and search
// engines can read it) before any script has loaded. React then takes over the same markup.
export default function prerender() {
  let root, out
  return {
    name: 'prerender', apply: 'build', enforce: 'post',
    configResolved(c) { root = c.root; out = join(c.root, c.build.outDir) },
    async closeBundle() {
      const dev = await createServer({ root, server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } })
      let body
      try { const { default: App } = await dev.ssrLoadModule('/src/App.jsx'); body = renderToString(createElement(App)) } finally { await dev.close() }
      const files = readdirSync(join(out, 'assets')), css = files.find((f) => /^index-.*\.css$/.test(f))
      const early = [
        ...files.filter((f) => f.endsWith('.woff2')).map((f) => `<link rel="preload" as="font" type="font/woff2" crossorigin href="/assets/${f}">`),
        ...files.filter((f) => /^(three|scene|props|label)-.*\.js$/.test(f)).map((f) => `<link rel="modulepreload" crossorigin href="/assets/${f}">`),
      ].join('')
      let html = readFileSync(join(out, 'index.html'), 'utf8')
      html = html.replace(/<link rel="stylesheet"[^>]*>/, () => `<style>${readFileSync(join(out, 'assets', css), 'utf8').trim()}</style>`)
        .replace('</head>', () => early + '</head>').replace('<div id="root"></div>', () => `<div id="root">${body}</div>`)
      writeFileSync(join(out, 'index.html'), html)
      rmSync(join(out, 'assets', css))
    },
  }
}
