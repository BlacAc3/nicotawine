// Finding a bottle by whatever someone remembers of it: its name, who made it, a grape, a place or a dish.
// Accents, apostrophes and small spelling mistakes don't matter, and every word typed has to fit the bottle.
import { wines } from './wines.js'
import { producers } from './producers.js'
import { styles } from './styles.js'

const plain = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[’'`.]/g, '')
const words = (s) => plain(s).split(/[^a-z0-9]+/).filter(Boolean)

// Other words people use for the same thing.
const kinds = {
  red: 'rosso', white: 'bianco', rose: 'rosato pink blush', sparkling: 'bubbly bubbles fizz fizzy spumante frizzante champagne',
  fruit: 'fruity flavoured sweet cocktail', free: 'non alcoholic nonalcoholic no alcohol zero mocktail cocktail', brandy: 'spirit cognac',
}
const foods = {
  meat: 'meat beef steak lamb pork game', fish: 'fish seafood', poultry: 'poultry chicken turkey', cheese: 'cheese', pasta: 'pasta',
  dessert: 'dessert cake sweet', chocolate: 'chocolate', aperitif: 'aperitif aperitivo snacks',
}
const grapes = { traminer: 'gewurztraminer', syrah: 'shiraz' }
const skip = new Set('a an and by di del della e for from i in la of some the to wine wines bottle bottles with vino vini'.split(' '))

const cards = wines.map((w) => {
  const p = producers[w.producer], cards = [
    [12, w.name],
    [9, `${p.name} ${w.line ?? ''}`],
    [6, w.grapes && `${w.grapes} ${words(w.grapes).map((g) => grapes[g] ?? '').join(' ')}`, () => `Grape: ${w.grapes}`],
    [5, w.denomination, (v) => v],
    [4, `${w.region ?? ''} ${p.place ?? ''}`, () => w.region ?? p.place],
    [4, `${styles[w.group].label} ${kinds[w.group]} ${w.fizz ? 'sparkling fizzy' : ''}`, () => styles[w.group].label],
    [3, w.organic && 'organic bio', () => 'Organic'],
    [3, w.pairs?.map((k) => foods[k] ?? k).join(' '), () => w.food && `Good with: ${w.food}`],
    [1, `${w.aroma ?? ''} ${w.taste ?? ''} ${w.colour ?? ''}`, () => w.aroma ?? w.taste],
  ]
  return { w, fields: cards.filter(([, v]) => v).map(([weight, v, why]) => ({ weight, list: words(v), why: why?.(v) })) }
})

// How many letters are wrong, counting two swapped letters as one mistake.
function slips(a, b) {
  let two = [], one = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const row = [i]
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(one[j] + 1, row[j - 1] + 1, one[j - 1] + (a[i - 1] !== b[j - 1]))
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], two[j - 2] + 1)
    }
    two = one; one = row
  }
  return one[b.length]
}
const fit = (q, word) => (word === q ? 1 : word.startsWith(q) ? 0.8 : q.length > 2 && word.includes(q) ? 0.1 : 0)
const near = (q, word) => {
  const allowed = q.length > 6 ? 2 : q.length > 3 ? 1 : 0
  if (!allowed || word.length < 4 || q[0] !== word[0]) return 0
  // Compared with the start of a longer word too, as people are often still typing.
  return Math.min(slips(q, word), slips(q, word.slice(0, q.length))) <= allowed ? 0.35 : 0
}
const best = (q, list, how) => Math.max(0, ...list.map((x) => how(q, x)))

const asked = (text) => { const all = words(text), real = all.filter((x, i) => !skip.has(x) || (i === all.length - 1 && all.length === 1)); return real.length ? real : all }

// A producer, or one of its lines, with more than one bottle can be put on the shelf as a whole.
const all = Object.entries(producers).map(([k, p]) => ({ label: p.name, place: p.place, list: wines.filter((w) => w.producer === k) }))
for (const line of new Set(wines.map((w) => w.line).filter(Boolean))) {
  const list = wines.filter((w) => w.line === line), whole = all.find((b) => b.list.includes(list[0]))
  if (list.length > 1 && !all.some((b) => b.label === line)) all.push({ label: line, place: whole.label, list, line: true })
}
export const brands = all.filter((b) => !b.line)

export function search(text) {
  const qs = asked(text)
  if (!qs.length) return { brands: [], wines: [] }
  // A word is only read as a spelling mistake when no bottle has it as typed.
  const hows = qs.map((q) => (cards.some((c) => c.fields.some((f) => best(q, f.list, fit))) ? fit : near))
  const found = cards.map(({ w, fields }) => {
    let score = 0, why, top = Infinity
    for (const [i, q] of qs.entries()) {
      let most = 0, from
      for (const f of fields) { const s = f.weight * best(q, f.list, hows[i]); if (s > most) { most = s; from = f } }
      if (!most) return null
      score += most
      if (from.why && from.weight < top) { top = from.weight; why = from.why }
    }
    return { w, why, score }
  }).filter(Boolean).sort((a, b) => b.score - a.score)
  // Once something fits well, bottles that only mention the word in passing are noise.
  const good = found.filter((x) => x.score >= found[0].score * 0.34)
  const makers = all.filter((b) => b.list.length > 1 && qs.every((q, i) => best(q, words(b.label), hows[i])))
  return { brands: makers, wines: good }
}
