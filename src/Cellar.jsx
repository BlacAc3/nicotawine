import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { bySlug, cellarLink, wines } from './data/wines.js'
import { producers } from './data/producers.js'
import { styleKeys, styles } from './data/styles.js'
import { story } from './data/story.js'
import { Footer, Header } from './components/Frame.jsx'
import { Heading, Icon, IconButton } from './components/ui.jsx'
import HeroPlay from './components/HeroPlay.jsx'
import WineDetails from './components/WineDetails.jsx'
import FindBottle from './components/FindBottle.jsx'
import AgeGate from './components/AgeGate.jsx'
import { useArrivals } from './arrive.js'

const copy = story.cellar, first = wines[0]
const groups = [['all', 'All'], ...styleKeys.map((k) => [k, styles[k].label])]

// The 3D bottle and its glass. While it loads, and where 3D isn't possible, the bottle's picture stands in.
function Stage({ wine, near, way, pouring, setPouring, step }) {
  const box = useRef(null), canvas = useRef(null), scene = useRef(null), toy = useRef(null), drag = useRef(null), now = useRef(null)
  const [state, setState] = useState('loading')
  now.current = { wine, near, way }

  useEffect(() => {
    let dead = false, off = () => {}
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    import('./three/cellar-scene.js').then(async ({ CellarScene }) => {
      const { fontsReady } = await import('./three/label.js'); await fontsReady()
      if (dead) return
      const s = new CellarScene(canvas.current, { reduced, onPlay: (x) => toy.current?.(x) })
      const fit = () => { const wide = matchMedia('(min-aspect-ratio: 1/1)').matches; innerHeight < 560 && wide ? s.fit(48, 62, 30) : wide ? s.fit(84, 92) : s.fit(92, 84, 26) }
      const ro = new ResizeObserver(fit), io = new IntersectionObserver(([e]) => { s.covered = !e.isIntersecting; s.dirty = true })
      off = () => { ro.disconnect(); io.disconnect(); s.dispose(); scene.current = null }
      fit()
      const was = now.current.wine
      await s.open(was)
      if (dead) return
      ro.observe(box.current); io.observe(box.current)
      scene.current = s; if (import.meta.env.DEV) window.wine = s
      s.start(); setState('ready')
      s.go(now.current.wine, now.current.way, now.current.near)
    }).catch((e) => { console.error(e); if (!dead) setState('flat') })
    return () => { dead = true; off() }
  }, [])
  useEffect(() => { scene.current?.go(wine, way, near) }, [wine])
  useEffect(() => { scene.current?.pour(pouring) }, [pouring])

  // Drag the bottle to turn it. Swipe beside it for the next one.
  const down = (e) => { if (e.button) return; const r = box.current.getBoundingClientRect(), at = (e.clientX - r.left) / r.width; drag.current = { x: e.clientX, x0: e.clientX, t: performance.now(), turn: at > 0.47 && at < 0.93 }; e.currentTarget.setPointerCapture(e.pointerId) }
  const move = (e) => { const d = drag.current; if (d?.turn) { scene.current?.turn((e.clientX - d.x) * 0.012); d.x = e.clientX } }
  const up = (e) => { const d = drag.current; drag.current = null; if (d && !d.turn && e.type === 'pointerup' && Math.abs(e.clientX - d.x0) > 45) step(e.clientX < d.x0 ? 1 : -1) }

  return (
    <div ref={box} className="cellar-stage" data-state={state}>
      <img src={`/bottles/${wine.slug}.webp`} alt="" className="cellar-still" />
      <canvas ref={canvas} role="img" aria-label={`3D bottle of ${wine.name} beside a glass of it`} />
      {state === 'ready' && !pouring && <div className="cellar-turn" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />}
      {state === 'ready' && <div inert={!pouring}><HeroPlay scene={scene} bind={toy} /></div>}
      <div className="cellar-keys">
        <IconButton name="left" label="Previous bottle" onClick={() => step(-1)} />
        <button type="button" className="btn" disabled={state !== 'ready'} aria-pressed={pouring} onClick={() => setPouring(!pouring)}>{pouring ? copy.stand : copy.pour}</button>
        <IconButton name="right" label="Next bottle" onClick={() => step(1)} />
      </div>
      {!pouring && <a href="#details" className="cellar-read link min-h-11">{copy.read}</a>}
      {state === 'ready' && !pouring && (
        <div className="cellar-spin">
          <button type="button" className="link min-h-11" onClick={() => scene.current?.turn(Math.PI / 2)}>{copy.turn}</button>
        </div>
      )}
    </div>
  )
}

export default function Cellar() {
  const [slug, setSlug] = useState(first.slug), [group, setGroup] = useState('all'), [pouring, setPouring] = useState(false)
  const [found, setFound] = useState(null) // bottles put on the shelf by a search: { label, list }
  useArrivals()
  const way = useRef(1), strip = useRef(null), sheet = useRef(null)
  const wine = bySlug(slug), list = useMemo(() => found?.list ?? (group === 'all' ? wines : wines.filter((w) => w.group === group)), [group, found])
  const at = list.indexOf(wine), beside = [1, -1].map((d) => list[(at + d + list.length) % list.length]).filter((w, i, a) => w !== wine && a.indexOf(w) === i)

  // The address always names the bottle on show, so it can be shared.
  const pick = useCallback((w, dir) => { way.current = dir; setSlug(w.slug); history.replaceState(null, '', cellarLink(w)) }, [])
  const step = (d) => pick(list[(at + d + list.length) % list.length], d)
  const filter = (g) => { setGroup(g); setFound(null); const l = wines.filter((w) => w.group === g); if (g !== 'all' && !l.includes(wine)) pick(l[0], 1) }
  const choose = (w) => pick(w, wines.indexOf(w) < wines.indexOf(wine) ? -1 : 1)
  // From the search: one wine is brought out, several fill the shelf with the first of them brought out.
  const bring = (w) => { if (!list.includes(w)) filter('all'); choose(w); scrollTo({ top: 0 }) }
  const shelve = (label, l) => { setGroup('all'); setFound(l.length < wines.length ? { label, list: l } : null); if (!l.includes(wine)) choose(l[0]); scrollTo({ top: 0 }) }

  useEffect(() => { const w = bySlug(new URLSearchParams(location.search).get('wine')); if (w) setSlug(w.slug) }, [])
  useEffect(() => { document.title = `${wine.name}, ${producers[wine.producer].name} | The Cellar | Nicotawine` }, [wine])
  useEffect(() => {
    const el = strip.current, on = el.querySelector('[aria-current]')
    if (on) el.scrollTo({ left: on.offsetLeft - (el.clientWidth - on.offsetWidth) / 2, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
    // Beside the bottle the words have their own height: a new wine starts at its name.
    if (matchMedia('(min-aspect-ratio: 1/1)').matches && sheet.current.getBoundingClientRect().top < 0 && sheet.current.getBoundingClientRect().bottom > innerHeight * 0.3) scrollTo({ top: 0, behavior: 'auto' })
  }, [slug, group, found])
  const keys = useRef(null); keys.current = step
  useEffect(() => {
    const key = (e) => {
      const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
      if (!d || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.target.closest('input, select, textarea, dialog, .grab') || document.querySelector('dialog[open]')) return
      e.preventDefault(); keys.current(d)
    }
    addEventListener('keydown', key); return () => removeEventListener('keydown', key)
  }, [])

  return (
    <>
      <Header home="/" page="/cellar/" />
      <main>
        <div className="cellar" style={{ '--tint': styles[wine.group].ground }}>
          <div className="cellar-left">
            <div className="cellar-title">
              <h1 data-under>{copy.name}</h1>
              <p aria-live="polite"><span className="sr-only">{wine.name}, </span>{at + 1} of {list.length}</p>
              <FindBottle onPick={bring} onShelve={shelve} filtered={list.length < wines.length} />
            </div>
            <Stage {...{ wine, pouring, setPouring, step }} near={beside} way={way.current} />
            <div data-under className="cellar-shelf">
              <div className="row-scroll" role="group" aria-label="Kind of drink">
                {found && <button type="button" className="cellar-tab cellar-found" aria-label={`Showing ${found.label}. Show every bottle again`} onClick={() => filter('all')}>{found.label}<Icon name="close" /></button>}
                {groups.map(([k, t]) => <button key={k} type="button" className="cellar-tab" aria-pressed={!found && group === k} onClick={() => filter(k)}>{t}</button>)}
              </div>
              <ul ref={strip} className="cellar-strip" aria-label="Bottles">
                {list.map((w) => (
                  <li key={w.slug}><button type="button" aria-label={`${w.name}, ${producers[w.producer].name}`} aria-current={w === wine || undefined} onClick={() => choose(w)}>
                    <img src={`/bottles/${w.slug}.webp`} alt="" width="36" height="100" loading="lazy" decoding="async" draggable="false" />
                  </button></li>
                ))}
              </ul>
            </div>
          </div>
          <div ref={sheet} id="details" className="cellar-sheet"><div data-solid data-under><div key={wine.slug} className="cellar-page"><WineDetails wine={wine} /></div></div></div>
        </div>

        <section data-solid className="blush grain relative z-10 px-5 pt-20 pb-24 wide:px-[6.5vw] wide:pt-32 wide:pb-36">
          <Heading kicker={copy.index.kicker} title={copy.index.title} className="text-[clamp(2.4rem,5vw,4.6rem)]" />
          <div className="mt-10 gap-x-[5vw] sm:columns-2 lg:columns-3">
            {Object.entries(producers).map(([k, p]) => (
              <section key={k} data-arrive className="mb-10 break-inside-avoid">
                <h3 className="display text-2xl">{p.name}</h3>
                {(p.place || p.since) && <p className="text-soft">{[p.place, p.since && `since ${p.since}`].filter(Boolean).join(', ')}</p>}
                <ul className="mt-2">{wines.filter((w) => w.producer === k).map((w) => (
                  <li key={w.slug}><a href={cellarLink(w)} className="rule group flex min-h-12 items-baseline justify-between gap-4 py-2"
                    onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); bring(w) }}>
                    <span className="font-label text-xl leading-tight group-hover:underline">{w.name}</span><span className="shrink-0 text-[1.1rem] text-soft">{styles[w.group].label}</span>
                  </a></li>
                ))}</ul>
              </section>
            ))}
          </div>
        </section>
      </main>
      <Footer home="/" />
      <AgeGate />
    </>
  )
}
