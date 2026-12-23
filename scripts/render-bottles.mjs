// npm run bottles: redraws every image in public/ from the 3D models. Run it after changing a wine or a label.
// Set CHROME to your browser if it isn't found.
import { createServer } from 'vite'
import puppeteer from 'puppeteer-core'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'

const chrome = process.env.CHROME || ['/usr/bin/chromium', '/usr/bin/google-chrome-stable', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(existsSync)
const server = await createServer({ server: { port: 5199 }, logLevel: 'error' })
await server.listen()
const browser = await puppeteer.launch({ executablePath: chrome, protocolTimeout: 300000, args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
const page = await browser.newPage()
page.on('pageerror', (e) => console.error(e.message))
page.on('console', (m) => m.type() === 'error' && console.error(m.text()))
await page.goto('http://localhost:5199/scripts/studio.html')
await page.waitForFunction('window.sketches'); await page.evaluate('window.ready')
const save = (path, url) => { const b = Buffer.from(url.split(',')[1], 'base64'); writeFileSync(path, b); console.log(path, (b.length / 1024).toFixed(1) + ' kB') }
mkdirSync('public/bottles', { recursive: true }); mkdirSync('public/sketches', { recursive: true })
const only = process.argv[2]
if (!only || only === 'bottles') for (const s of await page.evaluate('slugs')) save(`public/bottles/${s}.webp`, await page.evaluate((x) => shoot(x), s))
if (!only || only === 'sketches') for (const s of await page.evaluate('sketches')) save(`public/sketches/${s}.webp`, await page.evaluate((x) => engrave(x), s))
if (!only || only === 'paper') save('public/paper.webp', await page.evaluate('paper()'))
await browser.close(); await server.close()
