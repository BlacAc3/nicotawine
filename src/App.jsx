import { useCallback, useEffect, useState } from 'react'
import { bySlug, cellarLink, favourites } from './data/wines.js'
import Story from './components/Story.jsx'
import Collection, { noFilter } from './components/Collection.jsx'
import AgeGate from './components/AgeGate.jsx'
import { Footer, Header } from './components/Frame.jsx'
import { story as copy } from './data/story.js'
import { useArrivals } from './arrive.js'
import { Heading, Icon } from './components/ui.jsx'

const questions = [
  ['How do I order?', 'Send us a message with the wines you like and where they should go. We’ll reply with what’s available, the price and delivery, and nothing is charged until you say yes.'],
  ['Is there nicotine in the wine?', 'No. Nicotawines is only our name. There is no nicotine or tobacco in anything we sell.'],
  ['Who can order?', 'Anyone of legal drinking age where they live. An adult has to show ID when the wine arrives.'],
  ['What if a bottle is corked or damaged?', 'Tell us, keep the bottle and what’s left in it, and we’ll replace it or refund you.'],
  ['Do you have anything without alcohol?', 'Yes. The two Dolce Vita cocktails, a strawberry margarita and a blackberry daiquiri, are made from grape juice.'],
  ['How should I store wine at home?', 'Somewhere dark and steady, away from the oven. Lay bottles with a real cork on their side so it stays moist.'],
]

function Ordering() {
  return (
    <section id="order" data-solid className="blush grain relative z-10 px-5 pt-24 pb-24 wide:px-[6.5vw] wide:pt-36 wide:pb-36">
      <div className="grid gap-14 wide:grid-cols-[5fr_7fr] wide:gap-[7vw]">
        <div>
          <Heading {...copy.order} className="text-[clamp(2.4rem,5vw,4.6rem)]" />
          <p className="mt-5 max-w-[48ch]">{copy.order.text}</p>
          <a href="/contact/" className="btn mt-7">{copy.order.cta}</a>
        </div>
        <div>
          {questions.map(([q, a]) => (
            <details key={q} data-arrive className="rule group border-line last:border-b">
              <summary className="flex min-h-16 list-none items-center justify-between gap-4 py-3 text-lg font-semibold [&::-webkit-details-marker]:hidden">{q}<span className="transition-transform duration-300 group-open:rotate-45"><Icon name="plus" /></span></summary>
              <p className="max-w-[60ch] pb-6">{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}

export default function App() {
  const [style, setStyle] = useState('red'), [dish, setDish] = useState('meat'), [pick, setPick] = useState(favourites[0].slug), [filter, setFilter] = useState(noFilter)
  useArrivals()
  // Older links opened a wine on this page. Each wine now has its place in The Cellar.
  useEffect(() => {
    const slug = new URLSearchParams(location.search).get('wine'), w = bySlug(slug)
    if (w) location.replace(cellarLink(w))
    else if (slug) { history.replaceState(null, '', '/'); document.getElementById('wines').scrollIntoView() }
  }, [])
  const showStyle = useCallback((s) => { setFilter({ ...noFilter, style: s }); document.getElementById('wines').scrollIntoView() }, [])

  return (
    <>
      <a href="#wines" className="btn fixed top-2 left-2 z-50 -translate-y-24 focus:translate-y-0">Skip to the wines</a>
      <Header />
      <main>
        <Story {...{ style, setStyle, dish, setDish, pick, setPick }} onStyle={showStyle} collection={<Collection filter={filter} setFilter={setFilter} />} />
        <Ordering />
      </main>
      <Footer />
      <AgeGate />
    </>
  )
}
