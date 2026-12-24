import { useMemo } from 'react'
import { price, shop } from '../config.js'
import { styles, styleKeys } from '../data/styles.js'
import { cellarLink, dishes, wines } from '../data/wines.js'
import { producers } from '../data/producers.js'
import { story as copy } from '../data/story.js'
import { Heading } from './ui.jsx'

const maker = (w) => producers[w.producer].name
const sorts = {
  pick: ['Our order', () => 0], name: ['By name', (a, b) => a.name.localeCompare(b.name)], maker: ['By producer', (a, b) => maker(a).localeCompare(maker(b))],
}
export const noFilter = { style: 'all', food: 'all', sort: 'pick' }

const Select = ({ label, value, onChange, options }) => (
  <label className="min-w-0">
    <span className="mb-1 block text-[1.15rem] text-soft">{label}</span>
    <select value={value} onChange={(e) => onChange(e.target.value)} className="h-12 w-full rounded border-[1.5px] border-line bg-transparent px-2.5 font-semibold wide:w-52">
      {options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
    </select>
  </label>
)

export default function Collection({ filter, setFilter }) {
  const set = (k) => (v) => setFilter((f) => ({ ...f, [k]: v }))
  const list = useMemo(() => wines.filter((w) => (filter.style === 'all' || w.group === filter.style)
      && (filter.food === 'all' || w.pairs?.includes(filter.food))).sort(sorts[filter.sort][1]), [filter])

  return (
    <section id="wines" data-solid className="blush grain relative z-10 px-5 pt-24 pb-28 wide:px-[6.5vw] wide:pt-32 wide:pb-40">
      <Heading {...copy.collection} className="text-[clamp(2.4rem,6vw,5.5rem)]" />
      <div className="row-scroll mt-6 wide:flex-wrap" role="group" aria-label="Style">
        {[['all', 'Everything'], ...styleKeys.map((k) => [k, styles[k].label])].map(([k, t]) => (
          <button key={k} type="button" className="chip shrink-0" aria-pressed={filter.style === k} onClick={() => set('style')(k)}>{t}</button>
        ))}
      </div>
      <div className="mt-5 grid grid-cols-2 gap-3 wide:flex">
        <Select label="Goes with" value={filter.food} onChange={set('food')} options={[['all', 'Anything'], ...Object.entries(dishes).map(([k, d]) => [k, d.label])]} />
        <Select label="Sort by" value={filter.sort} onChange={set('sort')} options={Object.entries(sorts).map(([k, p]) => [k, p[0]])} />
      </div>
      <p className="mt-5 text-soft" aria-live="polite">{list.length === 1 ? '1 bottle' : `${list.length} bottles`}</p>

      {list.length ? (
        <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-12 sm:grid-cols-3 sm:gap-x-8 lg:grid-cols-4 lg:gap-x-12 lg:gap-y-20 2xl:grid-cols-5">
          {list.map((w) => (
            <li key={w.slug} data-arrive className="flex flex-col">
              <a href={cellarLink(w)} className="bottle-link flex grow flex-col">
                <span className="ledge block w-full text-center">
                  <img src={`/bottles/${w.slug}.webp`} alt="" width="260" height="720" loading="lazy" decoding="async" className="mx-auto h-auto w-[72%] max-w-40" />
                </span>
                <span className="mt-3 block font-label text-2xl leading-[1.1] lg:text-[1.75rem]">{w.name}</span>
                <span className="mt-1 block leading-snug font-semibold">{maker(w)}</span>
                <span className="mt-1 block text-[1.15rem] leading-snug text-soft">{w.taste}</span>
              </a>
              {shop.showPrices && <span className="mt-3 text-lg font-semibold tabular-nums">{price(w)}</span>}
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-10 max-w-md py-10">
          <p className="text-xl font-semibold">Nothing on the shelf matches all of that.</p>
          <p className="mt-1">Try another style or another dish.</p>
          <button type="button" className="btn mt-5" onClick={() => setFilter(noFilter)}>Clear filters</button>
        </div>
      )}
    </section>
  )
}
