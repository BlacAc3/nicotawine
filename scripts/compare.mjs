// node scripts/compare.mjs <output folder> [slug ...]: photographs the 3D bottles on white, to hold beside the producers' photos.
import { createServer } from 'vite'
import puppeteer from 'puppeteer-core'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
const [out, ...only] = process.argv.slice(2); mkdirSync(out, { recursive: true })
const port = +(process.env.PORT || 5198)
const chrome = process.env.CHROME || ['/usr/bin/chromium', '/usr/bin/google-chrome-stable'].find(existsSync)
const server = await createServer({ server: { port }, logLevel: 'error' }); await server.listen()
const browser = await puppeteer.launch({ executablePath: chrome, protocolTimeout: 300000, args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
try {
  const page = await browser.newPage()
  page.on('pageerror', (e) => console.error(e.message)); page.on('console', (m) => ['error', 'warn'].includes(m.type()) && console.error(m.text()))
  await page.goto(`http://localhost:${port}/scripts/studio.html`); await page.waitForFunction('window.sketches'); await page.evaluate('window.ready')
  for (const s of only.length ? only : await page.evaluate('slugs')) for (const turn of [0, 0.6]) {
    const url = await page.evaluate((x, t) => shootReal(x, t), s, turn); writeFileSync(`${out}/${s}${turn ? '-turned' : ''}.png`, Buffer.from(url.split(',')[1], 'base64')); console.log(s, turn)
  }
} finally { await browser.close(); await server.close() }
