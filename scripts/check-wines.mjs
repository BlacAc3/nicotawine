// node scripts/check-wines.mjs: is the portfolio complete and does every drink have what the site needs?
import { wines } from '../src/data/wines.js'
import { producers } from '../src/data/producers.js'
const want = { red: 13, white: 10, sparkling: 3, rose: 1, fruit: 4, free: 2, brandy: 1 }, wrong = []
const ok = (c, m) => c || wrong.push(m)
ok(wines.length === 34, `${wines.length} drinks, not 34`)
ok(new Set(wines.map((w) => w.slug)).size === wines.length, 'two drinks share a slug')
for (const [g, n] of Object.entries(want)) { const k = wines.filter((w) => w.group === g).length; ok(k === n, `${g}: ${k}, not ${n}`) }
for (const w of wines) {
  ok(producers[w.producer], `${w.slug}: unknown producer`)
  for (const k of ['name', 'page', 'shape', 'liquid', 'capsule', 'label', 'colour']) if (k !== 'colour' || w.slug !== 'fina-perricone') ok(w[k], `${w.slug}: no ${k}`)
  ok(w.bottleGlass || w.paint, `${w.slug}: no glass colour`)
}
const pages = new Set(wines.map((w) => w.page))
for (let p = 1; p <= 35; p++) if (![26, 27, 29, 30].includes(p)) ok(pages.has(p), `nothing from page ${p}`)
const gap = (t, f) => { const l = wines.filter(f); console.log(`${t}: ${l.length}  ${l.map((w) => w.slug).join(', ')}`) }
gap('No alcohol', (w) => w.abv === undefined && !w.alcoholFree); gap('No serving temperature', (w) => !w.serve); gap('No food', (w) => !w.food)
console.log(`${new Set(wines.map((w) => w.shape)).size} shapes`)
if (wrong.length) { console.error(wrong.join('\n')); process.exit(1) }
console.log('All good')
