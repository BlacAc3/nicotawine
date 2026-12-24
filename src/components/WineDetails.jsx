import { producers } from '../data/producers.js'
import { glassName, styles, through } from '../data/styles.js'

const rows = (w, list) => list.map(([k, v]) => [k, typeof v === 'function' ? v(w) : w[v]]).filter(([, v]) => v !== undefined && v !== '')
const alcohol = (w) => (w.alcoholFree ? 'None' : w.abv === undefined ? undefined : `${w.abv}%`)
const grams = (k) => (w) => (w[k] === undefined ? undefined : w[k] === 0 ? 'None' : `${w[k]} g/l`)

const card = [['Grape', 'grapes'], ['Region', 'region'], ['Class', 'denomination'], ['Alcohol', alcohol], ['Serve at', 'serve'], ['Glass', 'glass'], ['Decant', 'decant'], ['Sugar', grams('sugar')], ['Acidity', grams('acidity')], ['Keeps', 'keeps'], ['Size', (w) => w.ml && `${w.ml} ml`]]
const senses = [['To look at', 'colour'], ['On the nose', 'aroma'], ['In the mouth', 'taste']]
const making = [['Vineyard', 'vineyard'], ['Soil', 'soil'], ['Altitude', 'altitude'], ['Vines', (w) => w.vineAge && `${w.vineAge} old`], ['Training', 'training'], ['Harvest', 'harvest'], ['Making', 'vinification'], ['Ageing', 'ageing'], ['Ingredients', 'ingredients']]
const full = (s) => (/[.!?]$/.test(s) ? s : `${s}.`)

const Part = ({ title, children }) => <section className="mt-10"><h3 className="display text-2xl">{title}</h3><div className="mt-3">{children}</div></section>

// One page of the portfolio: the photograph of the bottle with its specs beside it, then everything else we know.
// A fact the producer doesn't give is simply not there.
export default function WineDetails({ wine: w }) {
  const from = producers[w.producer], made = rows(w, making)
  const swatches = [[through(w.liquid, 3), styles[w.group].label === 'Brandy' ? 'Brandy' : w.alcoholFree ? 'Drink' : 'Wine'], [w.paint || through(w.bottleGlass, 0.82), glassName(w)], [w.capsule, 'Capsule']]
  return (
    <article aria-label={w.name}>
      <p className="font-semibold text-claret">{[from.name, w.line].filter(Boolean).join(', ')}</p>
      <h2 className="mt-1 font-label text-[clamp(2.7rem,4.6vw,4.6rem)] leading-[.98]">{w.name}</h2>
      {(w.kind || w.organic) && <p className="mt-2 text-lg">{[w.kind, w.organic && 'Organic'].filter(Boolean).join('. ')}</p>}

      <div className="plate mt-6">
        <img key={w.slug} src={`/photos/${w.slug}.webp`} alt={`Photograph of the ${w.name} bottle`} decoding="async" />
        <dl>{rows(w, card).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      </div>

      <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2" aria-label="Colours">
        {swatches.map(([c, t]) => <li key={t} className="flex items-center gap-2.5"><span className="size-7 rounded-full shadow-[inset_0_0_0_1.5px_rgb(51_37_42/.22)]" style={{ background: c }} />{t}</li>)}
      </ul>

      <a href={`/contact/?wine=${w.slug}`} className="btn mt-6 w-full sm:w-auto">Order or ask about this</a>

      <Part title="How it tastes">
        <dl className="specs">{rows(w, senses).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{full(v)}</dd></div>)}</dl>
      </Part>
      {w.food && <Part title={w.alcoholFree ? 'How to serve it' : 'Good with'}><p className="max-w-[54ch]">{w.food}</p></Part>}
      {w.story && <Part title="Its story"><p className="max-w-[54ch]">{w.story}</p></Part>}
      {w.awards && <Part title="Awards"><ul className="max-w-[54ch]">{w.awards.map((a) => <li key={a} className="border-t border-line py-2">{a}</li>)}</ul></Part>}
      {!!made.length && <Part title="How it’s made"><dl className="specs">{made.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{full(v)}</dd></div>)}</dl></Part>}
      {w.sulphites && <p className="mt-6 text-soft">Contains sulphites.</p>}
    </article>
  )
}
