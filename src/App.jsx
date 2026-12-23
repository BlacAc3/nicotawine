import { useCallback, useEffect, useRef, useState } from 'react'
import { money, shop } from './config.js'
import { CartProvider, useCart } from './cart.jsx'
import { bySlug, rares } from './data/wines.js'
import Story from './components/Story.jsx'
import Shop, { noFilter } from './components/Shop.jsx'
import Product from './components/Product.jsx'
import CartSheet from './components/CartSheet.jsx'
import { story as copy } from './data/story.js'
import { Heading, Icon, IconButton, Sheet } from './components/ui.jsx'

const links = [['#wines', 'Wines'], ['#pair', 'Pair with food'], ['#rare', 'Rare bottles'], ['#delivery', 'Delivery']]
const slugInUrl = () => new URLSearchParams(location.search).get('wine')
const adult = () => { try { return localStorage.getItem('nicotine-wines-adult') === 'yes' } catch { return false } }

function Header({ onCart, onMenu }) {
  const { count } = useCart()
  const [solid, setSolid] = useState(false)
  useEffect(() => {
    // The bar turns solid over ordinary sections and clears over the 3D ones.
    const seen = new Set()
    const io = new IntersectionObserver((es) => { es.forEach((e) => (e.isIntersecting ? seen.add(e.target) : seen.delete(e.target))); setSolid(seen.size > 0) }, { rootMargin: '-32px 0px -95% 0px' })
    document.querySelectorAll('#wines, #delivery, footer').forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [])
  return (
    <header className={`fixed inset-x-0 top-0 z-20 pt-[env(safe-area-inset-top)] transition-colors duration-300 ${solid ? 'blush grain text-ink' : 'text-ink'}`}>
      <div className="flex h-15 items-center justify-between pr-2 pl-5 wide:h-18 wide:px-[6.5vw]">
        <a href="#pour" className="flex min-h-11 items-center font-label text-[1.6rem] leading-none wide:text-3xl">{shop.name}</a>
        <nav aria-label="Main" className="ml-auto hidden md:block"><ul className="flex">{links.map(([h, t]) => <li key={h}><a href={h} className="nav-link flex min-h-11 items-center px-3.5 font-semibold">{t}</a></li>)}</ul></nav>
        <button type="button" onClick={onCart} className="ml-auto flex min-h-12 items-center gap-1.5 px-3 font-semibold md:ml-2" aria-label={`Cart, ${count} ${count === 1 ? 'bottle' : 'bottles'}`}><Icon name="cart" /><span className="tabular-nums">{count}</span></button>
        <IconButton name="menu" label="Menu" onClick={onMenu} className="md:hidden" />
      </div>
    </header>
  )
}

const questions = [
  ['Is there nicotine in the wine?', 'No. Nicotine is only our name. There is no nicotine or tobacco in anything we sell.'],
  ['Who can order?', 'Anyone of legal drinking age where they live. The driver checks ID at the door and can’t leave wine with a neighbour or on the step.'],
  ['What if a bottle is corked or damaged?', 'Tell us, keep the bottle and what’s left in it, and we’ll replace it or refund you.'],
  ['Why does the fill level matter?', 'A little wine is lost through the cork every year. The gap shows how well the cork has held and how the bottle was kept.'],
  ['How should I store wine at home?', 'Somewhere dark and steady, away from the oven. Lay bottles with a real cork on their side so it stays moist.'],
]

function Delivery() {
  return (
    <section id="delivery" className="blush grain relative z-10 px-5 pt-24 pb-24 wide:px-[6.5vw] wide:pt-36 wide:pb-36">
      <div className="grid gap-14 wide:grid-cols-[5fr_7fr] wide:gap-[7vw]">
        <div>
          <Heading {...copy.delivery} className="text-[clamp(2.4rem,5vw,4.6rem)]" />
          <p className="mt-5 max-w-[48ch]">{copy.delivery.text}</p>
          <p className="mt-4 max-w-[48ch]">Delivery is {money(shop.deliveryFee)}, or free from {money(shop.freeDeliveryFrom)}. Let the wine rest for a day before you open it.</p>
        </div>
        <div>
          {questions.map(([q, a]) => (
            <details key={q} className="group border-t border-line last:border-b">
              <summary className="flex min-h-16 list-none items-center justify-between gap-4 py-3 text-lg font-semibold [&::-webkit-details-marker]:hidden">{q}<span className="transition-transform duration-300 group-open:rotate-45"><Icon name="plus" /></span></summary>
              <p className="max-w-[60ch] pb-6">{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}

function AgeGate() {
  const [ok, setOk] = useState(true), [no, setNo] = useState(false), ref = useRef(null)
  useEffect(() => { // asked once the loading screen has lifted
    const ask = () => setOk(adult())
    if (!window.vine) return ask()
    addEventListener('lifted', ask, { once: true }); return () => removeEventListener('lifted', ask)
  }, [])
  useEffect(() => { if (!ok) ref.current?.showModal() }, [ok])
  if (ok) return null
  const yes = () => { try { localStorage.setItem('nicotine-wines-adult', 'yes') } catch { /* asks again next visit */ } setOk(true) }
  return (
    <dialog ref={ref} aria-labelledby="age" onCancel={(e) => e.preventDefault()} onKeyDown={(e) => e.key === 'Escape' && e.preventDefault()} className="sheet inset-x-0 top-auto bottom-0 w-full px-5 pt-8 pb-[calc(1.5rem+env(safe-area-inset-bottom))] wide:right-auto wide:bottom-[6vh] wide:left-[6.5vw] wide:w-[27rem] wide:rounded wide:p-9">
      <h2 id="age" className="display text-3xl">{no ? 'Come back when you’re old enough' : 'Are you old enough to buy wine?'}</h2>
      <p className="mt-3">{no ? 'We can only sell to people of legal drinking age.' : 'You need to be of legal drinking age where you live. We check ID on delivery too.'}</p>
      <div className="mt-6 flex gap-3">
        <button type="button" className="btn grow" onClick={yes}>Yes, I am</button>
        {!no && <button type="button" className="btn btn-line grow" onClick={() => setNo(true)}>No</button>}
      </div>
    </dialog>
  )
}

function Toast() {
  const { said, hush } = useCart()
  useEffect(() => { if (!said) return; const t = setTimeout(hush, 2600); return () => clearTimeout(t) }, [said])
  return <div role="status" className={`pointer-events-none fixed bottom-[calc(1rem+env(safe-area-inset-bottom))] left-1/2 z-40 w-max max-w-[92vw] -translate-x-1/2 rounded bg-ink px-5 py-3 font-semibold text-chalk transition-[opacity,transform] duration-300 ease-calm ${said ? '' : 'translate-y-3 opacity-0'}`}>{said}</div>
}

function Page() {
  const [style, setStyle] = useState('red'), [dish, setDish] = useState('steak'), [rare, setRare] = useState(rares[0].slug)
  const [filter, setFilter] = useState(noFilter)
  const [slug, setSlug] = useState(null), [cart, setCart] = useState(false), [menu, setMenu] = useState(false)

  useEffect(() => { const back = () => setSlug(slugInUrl()); back(); addEventListener('popstate', back); return () => removeEventListener('popstate', back) }, [])
  const open = useCallback((s) => { setCart(false); setSlug(s); history.pushState({ wine: s }, '', `?wine=${s}`) }, [])
  const close = useCallback(() => {
    if (!slugInUrl()) return setSlug(null)
    if (history.state?.wine) history.back()
    else { history.replaceState(null, '', location.pathname); setSlug(null) }
  }, [])
  const shopStyle = useCallback((s) => { setFilter({ ...noFilter, style: s }); document.getElementById('wines').scrollIntoView() }, [])

  return (
    <>
      <a href="#wines" className="btn fixed top-2 left-2 z-50 -translate-y-24 focus:translate-y-0">Skip to the wines</a>
      <Header onCart={() => setCart(true)} onMenu={() => setMenu(true)} />
      <main>
        <Story covered={!!slug} {...{ style, setStyle, dish, setDish, rare, setRare }} onOpen={open} onShop={shopStyle} shopSection={<Shop filter={filter} setFilter={setFilter} onOpen={open} />} />
        <Delivery />
      </main>
      <footer className="relative z-10 bg-ink px-5 pt-16 pb-[calc(2.5rem+env(safe-area-inset-bottom))] text-chalk wide:px-[6.5vw]">
        <p className="font-label text-[clamp(3rem,13vw,12rem)] leading-[.9]">{shop.name}</p>
        <div className="mt-10 flex flex-wrap items-center justify-between gap-x-10 gap-y-4">
          <ul className="flex flex-wrap gap-x-6">{links.map(([h, t]) => <li key={h}><a href={h} className="nav-link flex min-h-11 items-center">{t}</a></li>)}<li><a className="nav-link flex min-h-11 items-center" href={`mailto:${shop.email}`}>Email us</a></li></ul>
          <p className="text-chalk/80">Please drink responsibly.</p>
        </div>
      </footer>
      <Product wine={bySlug(slug)} onClose={close} onCart={() => { close(); setTimeout(() => setCart(true), 60) }} />
      <CartSheet open={cart} onClose={() => setCart(false)} onOpenWine={open} />
      <Sheet open={menu} onClose={() => setMenu(false)} label="Menu" className="inset-x-0 top-0 w-full pt-[env(safe-area-inset-top)] pb-6">
        <div className="flex h-15 items-center justify-between pr-2 pl-5"><span className="font-label text-[1.6rem]">{shop.name}</span><IconButton name="close" label="Close menu" onClick={() => setMenu(false)} /></div>
        <ul className="px-5">{links.map(([h, t]) => <li key={h}><a href={h} onClick={() => setMenu(false)} className="display flex min-h-16 items-center border-t border-line text-3xl">{t}</a></li>)}</ul>
      </Sheet>
      <Toast />
      <AgeGate />
    </>
  )
}

export default function App() { return <CartProvider><Page /></CartProvider> }
