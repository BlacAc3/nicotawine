import { existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { createServer } from 'vite'
import { createElement } from 'react'
import { renderToString } from 'react-dom/server'

const pages = [['index.html', '/src/App.jsx', /^(three|scene|props|label)-.*\.js$/], ['contact/index.html', '/src/Contact.jsx'],
  ['cellar/index.html', '/src/Cellar.jsx', /^(three|scene|cellar-scene|label)-.*\.js$/]]

// After a build, writes the finished text into each page with its styles, so it shows (and search
// engines can read it) before any script has loaded. React then takes over the same markup.
export default function prerender() {
  let root, out
  return {
    name: 'prerender', apply: 'build', enforce: 'post',
    configResolved(c) { root = c.root; out = join(c.root, c.build.outDir) },
    async closeBundle() {
      const files = readdirSync(join(out, 'assets')), used = new Set()
      const dev = await createServer({ root, server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } })
      try {
        for (const [page, app, scripts] of pages) {
          const { default: App } = await dev.ssrLoadModule(app), body = renderToString(createElement(App))
          const early = [
            ...files.filter((f) => f.endsWith('.woff2')).map((f) => `<link rel="preload" as="font" type="font/woff2" crossorigin href="/assets/${f}">`),
            ...files.filter((f) => scripts?.test(f)).map((f) => `<link rel="modulepreload" crossorigin href="/assets/${f}">`),
          ].join('')
          let html = readFileSync(join(out, page), 'utf8'), css = ''
          html = html.replace(/<link rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/g, (_, href) => { used.add(href); css += readFileSync(join(out, href), 'utf8').trim(); return '' })
          // The loading screen has its own few styles and comes first, so it shows before the rest arrives.
          const late = html.includes('id="vine"'), styles = `<style>${css}</style>`
          html = html.replace(late ? '<div id="root">' : '</head>', (tag) => styles + tag)
            .replace('</head>', () => early + '</head>').replace('<div id="root"></div>', () => `<div id="root">${body}</div>`)
          writeFileSync(join(out, page), html)
        }
      } finally { await dev.close() }
      for (const href of used) rmSync(join(out, href))
      // Scripts that load others later also list the style files to fetch first, and stop if one is missing.
      // Those styles are in the page now, so each entry becomes a script from the same list (the list is
      // read by position, and a repeated entry is loaded once).
      for (const f of files.filter((f) => f.endsWith('.js'))) {
        const path = join(out, 'assets', f), code = readFileSync(path, 'utf8')
        const next = code.replace(/m\.f=\[([^\]]*)\]/, (all, list) => {
          const script = list.match(/"[^"]+\.js"/)?.[0]
          return [...used].reduce((text, href) => text.replaceAll(`"${href.slice(1)}"`, script), all)
        })
        if (next !== code) writeFileSync(path, next)
        for (const [, name] of next.matchAll(/["'`]\/?(assets\/[\w.-]+\.\w+)["'`]/g)) if (!existsSync(join(out, name))) throw new Error(`${f} asks for ${name}, which is not in the build`)
      }
    },
  }
}
