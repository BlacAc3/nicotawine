import { useEffect, useRef, useState } from 'react'
import { price } from '../config.js'
import { styles, styleKeys } from '../data/styles.js'
import { story as copy } from '../data/story.js'
import { Heading } from './ui.jsx'
import HeroPlay from './HeroPlay.jsx'
import { byStyle, bySlug, dishes, fillNotes, fills, place, rares } from '../data/wines.js'

const aroma = { red: 'cherries', rose: 'cherries', white: 'lemon', sparkling: 'lemon', fortified: 'barrel' }
// Sketches behind each stop. Positions: portrait first, then wide.
const sketches = [
  { stop: 0, img: 'vine', cls: 'w-[100vw] -right-[12vw] top-[19svh] aspect-[1.3] wide:w-[66vw] wide:right-[14vw] wide:top-[4svh]' },
  { stop: 1, img: 'leaf', cls: 'w-[76vw] -left-[18vw] top-[14svh] aspect-square wide:w-[40vw] wide:-left-[5vw] wide:top-[18svh]' },
  { stop: 2, img: 'candle', cls: 'h-[46svh] -left-[4vw] top-[8svh] aspect-[.8] wide:h-[74svh] wide:left-[44vw] wide:top-[20svh]' },
  { stop: 3, img: 'aroma', cls: 'w-[58vw] -right-[12vw] top-[9svh] aspect-square wide:w-[27vw] wide:right-[45vw] wide:top-[9svh]' },
  { stop: 3, img: 'leaf', cls: 'w-[42vw] -left-[10vw] top-[31svh] aspect-square wide:w-[21vw] wide:-left-[4vw] wide:top-[58svh]' },
  { stop: 4, img: 'decanter', cls: 'w-[62vw] -left-[20vw] top-[13svh] aspect-square wide:w-[33vw] wide:left-[69vw] wide:top-[34svh]' },
  { stop: 5, img: 'cheese', cls: 'w-[56vw] -right-[14vw] top-[22svh] aspect-[1.3] wide:w-[27vw] wide:-left-[4vw] wide:top-[56svh]' },
  { stop: 5, img: 'vine', cls: 'w-[90vw] -left-[24vw] top-[2svh] aspect-[1.3] wide:w-[40vw] wide:left-[6vw] wide:top-[6svh]' },
  { stop: 6, img: 'candle', cls: 'h-[34svh] -left-[3vw] top-[15svh] aspect-[.8] wide:h-[58svh] wide:left-[45vw] wide:top-[34svh]' },
]

// Every wine the 3D scene can show, the first one first.
const cast = () => [...new Set([...styleKeys.map(byStyle), ...Object.values(dishes).map((d) => bySlug(d.wine)), ...rares])]

const Tip = ({ children }) => (
  <p className="tip mt-4 max-w-[44ch] border-l-[3px] border-claret pl-3.5 text-ink/90 wide:mt-6">{children}</p>
)

const Stop = ({ id, height, side, label, corners, extra, children }) => (
  <section id={id} data-stop={id} aria-label={label} style={{ height }} className="relative">
    <div className="stage" data-side={side}><div className={`copy ${corners ? 'corners' : ''}`}>{children}</div>{extra}</div>
  </section>
)

// A small shelf. The bottle you pick steps forward, and its wine glides into the hero.
const Shelf = ({ value, onChange, wine, onOpen, show }) => (
  <div className="shelf">
    <div className="shelf-head">
      <p id="shelf-title" className="font-semibold">{copy.hero.pick}</p>
      <button type="button" className="link min-h-11" onClick={() => onOpen(wine.slug)}>{wine.name}{price(wine, ', ')}</button>
    </div>
    <div className="shelf-row" role="radiogroup" aria-labelledby="shelf-title">
      {styleKeys.map((k) => (
        <label key={k} className="shelf-item">
          <input type="radio" className="sr-only" name="hero-style" checked={value === k} onChange={() => onChange(k)} />
          <img src={show ? `/bottles/${byStyle(k).slug}.webp` : undefined} alt="" width="26" height="72" fetchPriority="low" decoding="async" draggable="false" />
          <span>{styles[k].label}</span>
        </label>
      ))}
    </div>
  </div>
)

export default function Story({ style, setStyle, dish, setDish, rare, setRare, onOpen, onStyle, collection, covered }) {
  const root = useRef(null), canvas = useRef(null), paper = useRef(null), scene = useRef(null), toy = useRef(null), bar = useRef(null)
  const [active, setActive] = useState('pour')
  const [flat, setFlat] = useState(false)
  const [near, setNear] = useState(0) // pictures load after the 3D code: the loading screen hides them until then
  const s = styles[style], wine = byStyle(style), d = dishes[dish], paired = bySlug(d.wine), old = bySlug(rare)

  useEffect(() => {
    let dead = false, off = () => {}
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    Promise.all([import('../three/scene.js'), import('../three/label.js').then((m) => m.fontsReady())]).then(async ([{ WineScene }]) => {
      if (dead) return
      const sections = [...root.current.querySelectorAll('[data-stop]')]
      const copies = sections.map((x) => x.querySelector('.copy'))
      const drawings = [...paper.current.querySelectorAll('[data-at]')]
      const candle = paper.current.querySelector('.candlelight')
      const fade = (a, b, v) => Math.min(1, Math.max(0, (v - a) / (b - a)))
      let was = ''
      const onFrame = (L) => {
        const w = scene.current, at = w.reduced ? L.a + Math.round(L.out) : L.a + L.out
        copies.forEach((c, i) => {
          let o = 1
          if (L.linked && i === L.a) o = 1 - fade(0.04, 0.34, L.out)
          if (L.linked && i === L.a + 1) o = fade(0.62, 0.94, L.out)
          if (c.o !== o) { c.o = o; c.style.opacity = o }
          if (c.w !== o < 0.5) c.classList.toggle('waiting', (c.w = o < 0.5))
        })
        for (const el of drawings) {
          const rel = +el.dataset.at - w.T - w.holds[+el.dataset.at] * 0.1, show = Math.abs(rel) < 1.1 && (+el.dataset.at < 5) === (L.a < 5)
          if (el.on !== show) { el.on = show; el.style.visibility = show ? 'visible' : 'hidden' }
          const at = show && (rel * 92).toFixed(2)
          if (show && el.at !== at) { el.at = at; el.style.transform = `translate3d(0,${at}svh,0)` }
        }
        const deep = Math.max(0, w.T - 5) ** 1.4
        if (candle.o !== deep) { candle.o = deep; candle.style.opacity = Math.min(1, deep) }
        const spot = w.centre && w.centre.map((k) => (k * 100).toFixed(1) + '%')
        if (spot && spot.join() !== paper.current.spot) { paper.current.spot = spot.join(); paper.current.style.setProperty('--hx', spot[0]); paper.current.style.setProperty('--hy', spot[1]) }
        const now = sections[Math.min(sections.length - 1, Math.round(at))].id
        if (now !== was) { was = now; setActive(now) }
        const far = Math.min(1, (L.a + L.hold * 0.4 + L.out * 0.6) / 5).toFixed(4)
        if (bar.current && bar.current.far !== far) { bar.current.far = far; bar.current.style.transform = `scaleX(${far})` }
        if (canvas.current && w.wine && !canvas.current.dataset.ready) { canvas.current.dataset.ready = 'true' }
      }
      let w
      try { w = new WineScene(canvas.current, { reduced, onFrame, onPlay: (x) => toy.current?.(x) }) } catch { setFlat(true); window.vine?.lift(); setNear(9); return }
      scene.current = w
      if (import.meta.env.DEV) window.wine = w
      w.setWines(wants.current)
      const measure = () => w.measure(sections, copies)
      const ro = new ResizeObserver(measure)
      copies.forEach((c) => ro.observe(c)); ro.observe(document.body)
      // Keep each hidden step reachable: moving focus into it scrolls it on screen.
      const focus = (e) => { const i = copies.findIndex((c) => c.contains(e.target)); if (i > -1 && copies[i].o < 1) sections[i].scrollIntoView() }
      root.current.addEventListener('focusin', focus)
      off = () => { ro.disconnect(); w.dispose(); scene.current = null }
      measure()
      window.vine?.to(0.4); setNear(9)
      await w.prepare(() => dead, cast(), (f) => window.vine?.to(0.4 + f * 0.58))
      if (dead) return
      await window.vine?.to(1)
      if (dead) return
      w.start(); requestAnimationFrame(() => window.vine?.lift())
    }).catch((e) => { console.error(e); setFlat(true); setNear(9); window.vine?.lift() })
    return () => { dead = true; off() }
  }, [])

  const wants = useRef({})
  wants.current = { story: wine, pair: paired, rare: old }
  const last = useRef(style)
  useEffect(() => {
    const way = styleKeys.indexOf(style) < styleKeys.indexOf(last.current) ? -1 : 1
    last.current = style
    scene.current?.setWines(wants.current, way)
  }, [style, dish, rare])

  // A bottle's own page covers everything, so the scene behind it rests.
  useEffect(() => { const t = setTimeout(() => { if (scene.current) scene.current.covered = covered }, covered ? 450 : 0); return () => clearTimeout(t) }, [covered])

  return (
    <>
      <div ref={paper} aria-hidden="true" className="ground grain" style={{ '--tint': s.ground }}>
        <div className="pool" /><div className="candlelight" />
        {sketches.map((k, i) => (
          <div key={i} data-at={k.stop} className={`sketch opacity-[.3] ${k.cls}`} style={{ '--img': k.stop < near ? `url(/sketches/${k.img === 'aroma' ? aroma[style] : k.img}.webp)` : 'none', visibility: k.stop ? 'hidden' : 'visible' }} />
        ))}
      </div>
      <canvas ref={canvas} className="stage3d" aria-hidden="true" />
      {flat && <img src={`/bottles/${wine.slug}.webp`} alt="" className="fixed top-[28svh] left-1/2 h-[40svh] -translate-x-1/2 wide:top-[12svh] wide:left-[52%] wide:h-[80svh]" />}

      <div aria-hidden="true" className="fixed inset-x-0 top-0 z-30 h-[3px] wide:hidden"><div ref={bar} className="h-full origin-left scale-x-0 bg-claret" /></div>
      <nav aria-label="Steps" className={`fixed top-1/2 right-3 z-20 rail hidden -translate-y-1/2 transition-opacity wide:block ${['pair', 'rare'].includes(active) ? 'pointer-events-none invisible opacity-0' : ''}`}>
        <ul>
          {[['pour', 'Welcome'], ['choose', 'Our shelf'], ['growers', 'Growers'], ['taste', 'Tasting'], ['ready', 'Arrival']].map(([id, name]) => (
            <li key={id}><a href={`#${id}`} aria-current={active === id ? 'step' : undefined} className="group flex h-11 items-center justify-end gap-3 pr-1 font-semibold">
              <span className="text-sm opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 group-aria-[current]:opacity-100">{name}</span>
              <span className="size-2.5 rounded-full ring-[1.5px] ring-ink transition-transform group-aria-[current]:scale-125 group-aria-[current]:bg-claret group-aria-[current]:ring-claret" />
            </a></li>
          ))}
        </ul>
      </nav>

      <div ref={root} className="relative">
        <Stop id="pour" height="135svh" label="Welcome" corners extra={!flat && <HeroPlay scene={scene} bind={toy} />}>
          <Heading as="h1" {...copy.hero} />
          <p className="hide-short max-w-[46ch]">{copy.hero.text}</p>
          <Shelf value={style} onChange={setStyle} wine={wine} onOpen={onOpen} show={near > 0} />
          <a href="#wines" className="btn mt-4 wide:mt-6">{copy.hero.cta}</a>
        </Stop>

        <Stop id="choose" height="175svh" side="right" label="How we choose">
          <Heading {...copy.choose} />
          <p className="mt-3 max-w-[46ch] wide:mt-6">{copy.choose.text}</p>
          <Tip>{copy.choose.tip}</Tip>
        </Stop>

        <Stop id="growers" height="165svh" label="Our growers">
          <Heading {...copy.growers} />
          <p className="mt-3 max-w-[46ch] wide:mt-6">{copy.growers.text}</p>
          <Tip>{copy.growers.tip}</Tip>
        </Stop>

        <Stop id="taste" height="245svh" side="right" label="How we taste">
          <Heading {...copy.taste} />
          <p className="mt-3 max-w-[46ch] wide:mt-6">{copy.taste.text}</p>
          <Tip>{copy.taste.tip}</Tip>
          <button type="button" className="btn btn-line mt-4 wide:mt-6" onClick={() => scene.current?.swirl()}>{copy.taste.action}</button>
        </Stop>

        <Stop id="ready" height="135svh" label="When it arrives">
          <Heading {...copy.ready} />
          <p className="mt-3 max-w-[46ch] wide:mt-6">{copy.ready.text}</p>
          <Tip>{wine.name} is best at {s.headTemp}. {s.chill} does it.</Tip>
          <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 wide:mt-6">
            <button type="button" className="btn" onClick={() => onStyle(style)}>See our {s.plural}</button>
            <button type="button" className="link min-h-11" onClick={() => onOpen(wine.slug)}>See {wine.name}</button>
          </div>
        </Stop>

        {collection}

        <Stop id="pair" height="140svh" side="right" label="Pair with food">
          <Heading {...copy.pair} />
          <div className="row-scroll mt-4 wide:mt-6 wide:flex-wrap" role="group" aria-label="Dish">
            {Object.entries(dishes).map(([k, v]) => <button key={k} type="button" className="chip shrink-0" aria-pressed={dish === k} onClick={() => setDish(k)}>{v.label}</button>)}
          </div>
          <div aria-live="polite" className="mt-4 min-h-[8.5rem] wide:mt-8">
            <p className="font-label text-3xl leading-tight wide:text-4xl">{paired.name}</p>
            <p className="font-semibold">{paired.grape.split(',')[0]} from {place(paired)}{price(paired, ', ')}</p>
            <p className="mt-2 max-w-[42ch]">{d.why}</p>
          </div>
          <button type="button" className="btn mt-3" onClick={() => onOpen(paired.slug)}>See {paired.name}</button>
        </Stop>

        <Stop id="rare" height="140svh" label="Rare bottles">
          <div>
            <Heading {...copy.rare} />
            <p className="hide-short mt-3 hidden max-w-[48ch] wide:block">{copy.rare.text}</p>
            <div className="row-scroll mt-4 wide:flex-wrap" role="group" aria-label="Rare bottle">
              {rares.map((w) => <button key={w.slug} type="button" className="chip shrink-0" aria-pressed={rare === w.slug} onClick={() => setRare(w.slug)}>{place(w)} {w.vintage}</button>)}
            </div>
            <div aria-live="polite" className="mt-3 wide:mt-5">
              <p><strong className="font-semibold">{fills[old.fill]}.</strong> {fillNotes[old.fill]}</p>
              <p className="mt-1.5 text-ink/90">{old.condition}. {old.storage}.</p>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2">
              <button type="button" className="btn" onClick={() => onOpen(old.slug)}>See this bottle</button>
              <a className="link inline-flex min-h-11 items-center" href={`/contact/?wine=${old.slug}`}>Ask about it</a>
            </div>
          </div>
        </Stop>
      </div>
    </>
  )
}
