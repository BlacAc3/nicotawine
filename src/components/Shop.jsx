import { useMemo } from 'react'
import { money } from '../config.js'
import { styles, styleKeys } from '../data/styles.js'
import { dishes, place, wines } from '../data/wines.js'
import { story as copy } from '../data/story.js'
import { Heading } from './ui.jsx'
import { useCart } from '../cart.jsx'

const prices = { all: ['Any price', 0, 1e9], low: ['Under $25', 0, 25], mid: ['$25 to $50', 25, 50.01], high: ['$50 to $200', 50.01, 200], top: ['Over $200', 200, 1e9] }
const sorts = {
  pick: ['Our order', () => 0], low: ['Price, low to high', (a, b) => a.price - b.price], high: ['Price, high to low', (a, b) => b.price - a.price],
  light: ['Lightest first', (a, b) => a.scale[0] - b.scale[0]], old: ['Oldest first', (a, b) => (+a.vintage || 9999) - (+b.vintage || 9999)],
}
export const noFilter = { style: 'all', food: 'all', price: 'all', sort: 'pick' }

const Select = ({ label, value, onChange, options }) => (
  <label className="min-w-0 last:col-span-2">
    <span className="mb-1 block text-[1.15rem] text-soft">{label}</span>
    <select value={value} onChange={(e) => onChange(e.target.value)} className="h-12 w-full rounded border-[1.5px] border-line bg-transparent px-2.5 font-semibold wide:w-52">
      {options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
    </select>
  </label>
)

export default function Shop({ filter, setFilter, onOpen }) {
  const { add } = useCart()
  const set = (k) => (v) => setFilter((f) => ({ ...f, [k]: v }))
  const list = useMemo(() => {
    const [, lo, hi] = prices[filter.price]
    return wines.filter((w) => (filter.style === 'all' || (filter.style === 'rare' ? w.rare : w.style === filter.style))
      && (filter.food === 'all' || w.food.includes(filter.food)) && w.price >= lo && w.price < hi).sort(sorts[filter.sort][1])
  }, [filter])

  return (
    <section id="wines" className="blush grain relative z-10 px-5 pt-24 pb-28 wide:px-[6.5vw] wide:pt-32 wide:pb-40">
      <Heading {...copy.shop} className="text-[clamp(2.4rem,6vw,5.5rem)]" />
      <div className="row-scroll mt-6 wide:flex-wrap" role="group" aria-label="Style">
        {[['all', 'All wines'], ...styleKeys.map((k) => [k, styles[k].label]), ['rare', 'Rare']].map(([k, t]) => (
          <button key={k} type="button" className="chip shrink-0" aria-pressed={filter.style === k} onClick={() => set('style')(k)}>{t}</button>
        ))}
      </div>
      <div className="mt-5 grid grid-cols-2 gap-3 wide:flex">
        <Select label="Eating" value={filter.food} onChange={set('food')} options={[['all', 'Anything'], ...Object.entries(dishes).map(([k, d]) => [k, d.label]), ['cheese', 'Hard cheese']]} />
        <Select label="Price" value={filter.price} onChange={set('price')} options={Object.entries(prices).map(([k, p]) => [k, p[0]])} />
        <Select label="Sort by" value={filter.sort} onChange={set('sort')} options={Object.entries(sorts).map(([k, p]) => [k, p[0]])} />
      </div>
      <p className="mt-5 text-soft" aria-live="polite">{list.length === 1 ? '1 wine' : `${list.length} wines`}</p>

      {list.length ? (
        <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-12 sm:grid-cols-3 sm:gap-x-8 lg:grid-cols-4 lg:gap-x-12 lg:gap-y-20 2xl:grid-cols-5">
          {list.map((w) => (
            <li key={w.slug} className="flex flex-col">
              <button type="button" onClick={() => onOpen(w.slug)} className="bottle-link flex grow flex-col text-left">
                <span className="block w-full border-b-[1.5px] border-ink text-center">
                  <img src={`/bottles/${w.slug}.webp`} alt="" width="260" height="720" loading="lazy" decoding="async" className="mx-auto h-auto w-[72%] max-w-40 transition-transform duration-300 ease-calm" />
                </span>
                <span className="mt-3 block font-label text-2xl leading-[1.1] lg:text-[1.75rem]">{w.name}</span>
                <span className="mt-1 block leading-snug font-semibold">{place(w)}, {w.vintage === 'NV' ? 'non-vintage' : w.vintage}</span>
                <span className="mt-1 block text-[1.15rem] leading-snug text-soft">{w.taste}</span>
              </button>
              <div className="mt-3 flex items-center justify-between gap-2">
                <span className="text-lg font-semibold tabular-nums">{money(w.price)}</span>
                <button type="button" className="chip" aria-label={`Add ${w.name} ${w.vintage} to cart`} onClick={() => add(w.slug)}>Add</button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-10 max-w-md py-10">
          <p className="text-xl font-semibold">Nothing on the shelf matches all of that.</p>
          <p className="mt-1">Try a wider price range or another dish.</p>
          <button type="button" className="btn mt-5" onClick={() => setFilter(noFilter)}>Clear filters</button>
        </div>
      )}
    </section>
  )
}
