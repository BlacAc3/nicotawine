import { useEffect, useRef, useState } from 'react'
import { money, shop } from '../config.js'
import { styles } from '../data/styles.js'
import { fillNotes, fills } from '../data/wines.js'
import { useCart } from '../cart.jsx'
import { IconButton, Quantity, Sheet } from './ui.jsx'

const words = {
  Body: ['Very light', 'Light', 'Medium', 'Full', 'Very full'], Acidity: ['Very soft', 'Soft', 'Balanced', 'Fresh', 'Sharp'],
  Tannin: ['None', 'Soft', 'Medium', 'Firm', 'Very firm'], Sweetness: ['Dry', 'Nearly dry', 'Off-dry', 'Medium sweet', 'Sweet'],
}
const foodWords = { steak: 'steak', oysters: 'oysters', chicken: 'roast chicken', spice: 'spicy food', mushroom: 'mushrooms', chocolate: 'chocolate', cheese: 'hard cheese' }

function Turntable({ wine }) {
  const box = useRef(null), canvas = useRef(null), view = useRef(null), drag = useRef(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let dead = false, ro
    Promise.all([import('../three/viewer.js'), import('../three/label.js').then((m) => m.fontsReady())]).then(([{ BottleViewer }]) => {
      if (dead) return
      const v = (view.current = new BottleViewer(canvas.current, wine, { reduced: matchMedia('(prefers-reduced-motion: reduce)').matches }))
      ro = new ResizeObserver(() => box.current && v.size(box.current.clientWidth, box.current.clientHeight))
      ro.observe(box.current); v.run()
    }).catch(() => setFailed(true))
    return () => { dead = true; ro?.disconnect(); view.current?.dispose(); view.current = null }
  }, [wine])
  const move = (e) => { if (drag.current !== null) { view.current?.turn((e.clientX - drag.current) * 0.013); drag.current = e.clientX } }
  return (
    <div className="grain relative h-full" style={{ background: `radial-gradient(circle at 50% 42%, #f8f5f1, ${styles[wine.style].ground} 75%)` }}>
      <div ref={box} className="!absolute inset-0 cursor-grab touch-pan-y active:cursor-grabbing"
        onPointerDown={(e) => { drag.current = e.clientX; e.currentTarget.setPointerCapture(e.pointerId) }} onPointerMove={move}
        onPointerUp={() => (drag.current = null)} onPointerCancel={() => (drag.current = null)}>
        {failed ? <img src={`/bottles/${wine.slug}.webp`} alt="" className="mx-auto h-full object-contain" /> : <canvas ref={canvas} className="block size-full" role="img" aria-label={`Bottle of ${wine.name}. Turn it to read the back label.`} />}
      </div>
      <div className="!absolute inset-x-0 bottom-2 flex items-center justify-between px-3 wide:bottom-5 wide:px-6">
        <IconButton name="left" label="Turn the bottle left" onClick={() => view.current?.turn(-Math.PI / 2)} />
        <button type="button" className="link min-h-11" onClick={() => view.current?.turn(Math.PI)}>Turn it round</button>
        <IconButton name="right" label="Turn the bottle right" onClick={() => view.current?.turn(Math.PI / 2)} />
      </div>
    </div>
  )
}

const Facts = ({ title, children }) => <section className="mt-9"><h3 className="display text-2xl">{title}</h3><div className="mt-3">{children}</div></section>

function Detail({ wine: w, onClose, onCart }) {
  const { add } = useCart()
  const [qty, setQty] = useState(1), [added, setAdded] = useState(false)
  const s = styles[w.style]
  const change = (n) => { setQty(Math.max(1, Math.min(w.stock, n))); setAdded(false) }
  return (
    <div className="wide:grid wide:h-full wide:grid-cols-[5fr_7fr]">
      <div className="h-[46svh] wide:h-full"><Turntable wine={w} /></div>
      <div className="px-5 pt-6 pb-[calc(2rem+env(safe-area-inset-bottom))] wide:overflow-y-auto wide:overscroll-contain wide:px-[5vw] wide:py-16">
        <h2 className="font-label text-[clamp(2.6rem,5vw,4.5rem)] leading-none">{w.name}</h2>
        <p className="mt-2 text-lg font-semibold">{w.producer}, {w.vintage === 'NV' ? 'non-vintage' : w.vintage}</p>
        <p className="text-soft">{w.region}</p>
        <p className="mt-5 max-w-[46ch] text-xl leading-snug">{w.taste}.</p>

        <p className="mt-6 text-3xl font-semibold tabular-nums">{money(w.price)}</p>
        <p className="mt-1 text-soft">{w.stock < 10 ? `Only ${w.stock} left` : 'In stock'}. {shop.caseDiscount * 100}% off when you buy {shop.caseSize} bottles or more, mixed.</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Quantity value={qty} max={w.stock} onChange={change} name={w.name} />
          {added ? <button type="button" className="btn grow wide:max-w-72" onClick={onCart}>Added, view cart</button>
            : <button type="button" className="btn grow wide:max-w-72" onClick={() => { add(w.slug, qty); setAdded(true) }}>Add to cart</button>}
        </div>

        {w.rare && (
          <Facts title="Condition">
            <dl className="max-w-xl">
              {[['Level', `${fills[w.fill]}. ${fillNotes[w.fill]}`], ['Bottle', `${w.condition}.`], ['Storage', `${w.storage}.`]].map(([k, v]) => (
                <div key={k} className="grid grid-cols-[5.5rem_1fr] gap-3 border-t border-line py-2.5"><dt className="text-soft">{k}</dt><dd>{v}</dd></div>
              ))}
            </dl>
          </Facts>
        )}
        <Facts title="How it feels">
          <dl className="max-w-xl">
            {Object.keys(words).map((k, i) => (
              <div key={k} className="grid grid-cols-[5.5rem_1fr_6.5rem] items-center gap-3 py-1.5">
                <dt className="text-soft">{k}</dt>
                <dd className="order-last font-semibold">{words[k][w.scale[i]]}</dd>
                <dd aria-hidden="true" className="relative h-[3px] bg-line"><span className="absolute top-1/2 size-3.5 -translate-1/2 rounded-full bg-claret" style={{ left: `${w.scale[i] * 25}%` }} /></dd>
              </div>
            ))}
          </dl>
        </Facts>
        <Facts title="How to serve it">
          <dl className="grid max-w-xl grid-cols-2 gap-x-6 gap-y-4">
            {[['Temperature', s.temp], ['Decant', w.rare ? 'Gently, just before serving' : s.decant], ['Glass', s.glassName], ['Good with', w.food.map((f) => foodWords[f]).join(' or ')]].map(([k, v]) => (
              <div key={k}><dt className="text-soft">{k}</dt><dd className="font-semibold">{v}</dd></div>
            ))}
          </dl>
        </Facts>
        <Facts title="Where it comes from">
          <p className="max-w-[58ch]">{w.story}</p>
          <p className="mt-3 max-w-[58ch] text-soft">{w.grape}. {w.abv}% alcohol, 750 ml. Contains sulphites.</p>
        </Facts>
      </div>
      <IconButton name="close" label="Close" onClick={onClose} className="!fixed top-[calc(.75rem+env(safe-area-inset-top))] right-3 z-10 bg-paper wide:right-5" />
    </div>
  )
}

export default function Product({ wine, onClose, onCart }) {
  return (
    <Sheet open={!!wine} onClose={onClose} label={wine?.name || 'Wine'} className="inset-0 h-dvh w-full overflow-y-auto wide:overflow-hidden">
      {wine && <Detail key={wine.slug} wine={wine} onClose={onClose} onCart={onCart} />}
    </Sheet>
  )
}
