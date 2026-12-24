import { useEffect, useRef, useState } from 'react'
import { story } from '../data/story.js'

const copy = story.hero.play
const live = typeof window !== 'undefined' // false while the page is being built
const touch = live && matchMedia('(pointer: coarse)').matches
// Browsers only share movement with secure (https) pages.
const canFeel = touch && window.isSecureContext && 'DeviceMotionEvent' in window
const mustAsk = canFeel && typeof DeviceMotionEvent.requestPermission === 'function'
const still = live && matchMedia('(prefers-reduced-motion: reduce)').matches

// Words that slide out of the icon beside them and back into it. New words wait until the old ones are in.
// Plain transitions, so a quick second tap turns the movement round instead of restarting it.
function Words({ children: text }) {
  const [now, set] = useState({ text: '', open: false })
  const out = useRef(false)
  useEffect(() => {
    let frame = 0
    set((s) => ({ ...s, open: false }))
    const wait = text && setTimeout(() => {
      set({ text, open: false }) // first drawn inside the icon, then let out
      frame = requestAnimationFrame(() => { frame = requestAnimationFrame(() => { out.current = true; set({ text, open: true }) }) })
    }, out.current ? 240 : 0)
    if (!text) out.current = false
    return () => { clearTimeout(wait); cancelAnimationFrame(frame) }
  }, [text])
  return <span className="cue-words" data-open={now.open}><span>{now.text}</span></span>
}

// The parts of the hero you can hold. Two invisible handles follow the 3D bottle and glass, so
// they work with a mouse, a finger and a keyboard, and the page still scrolls everywhere else.
export default function HeroPlay({ scene, bind }) {
  const layer = useRef(null), bottle = useRef(null), glass = useRef(null), pourHint = useRef(null), hud = useRef(null), ml = useRef(null), gauge = useRef(null), mark = useRef(null), proper = useRef(null)
  const [state, setState] = useState('start')
  const [tried, setTried] = useState({ bottle: false, glass: false })
  const [feel, setFeel] = useState(canFeel && !mustAsk && !still)
  const [off, setOff] = useState(false) // turned off by the visitor, or refused by the browser
  const [said, say] = useState('')
  const nudged = useRef(false)
  const [small, setSmall] = useState(false), [pourKnown, setPourKnown] = useState(false) // on phones the pouring note shrinks to its arrow too
  useEffect(() => setSmall(touch), [])
  const [known, setKnown] = useState(false) // the hint has been read or the phone shaken: from now on the icon is enough
  const word = said || (known || off ? '' : feel ? copy.phone.try : copy.phone.ask)
  const toy = () => scene.current?.play
  const drag = useRef(null)

  // Called once a frame with where things are on screen.
  useEffect(() => {
    let was = '', shown = -1, tick = 0, title = null, low = 0, wide = 0, room = 0, stale = 0, text = 0
    // Writing the same value again still costs the browser work, so write only what changed.
    const put = (node, key, value) => { const o = (node.put ||= {}); if (o[key] !== value) { o[key] = value; key === 'text' ? (node.textContent = value) : key.startsWith('aria') || key.startsWith('data') ? node.setAttribute(key, value) : (node.style[key] = value) } }
    bind.current = ({ hit, play, opacity }) => {
      const el = layer.current
      if (!el) return
      const on = opacity > 0.05
      put(el, 'visibility', on ? 'visible' : 'hidden'); put(el, 'opacity', opacity.toFixed(3))
      if (!on) return
      const { mouth, base, foot, rim, half, bowl } = hit
      const len = Math.hypot(base.x - mouth.x, base.y - mouth.y), a = Math.atan2(base.y - mouth.y, base.x - mouth.x)
      const w = Math.max(half * 2.3, 52)
      put(bottle.current, 'width', `${len.toFixed(1)}px`); put(bottle.current, 'height', `${w.toFixed(1)}px`); put(bottle.current, 'transform', `translate(${mouth.x.toFixed(1)}px,${(mouth.y - w / 2).toFixed(1)}px) rotate(${a.toFixed(4)}rad)`)
      put(glass.current, 'width', `${(bowl * 2.2).toFixed(1)}px`); put(glass.current, 'height', `${(foot.y - rim.y + 14).toFixed(1)}px`); put(glass.current, 'transform', `translate(${(foot.x - bowl * 1.1).toFixed(1)}px,${(rim.y - 8).toFixed(1)}px)`)
      put(bottle.current, 'aria-valuenow', Math.round((play.th * 180) / Math.PI))
      // The note sits above the shoulder of the resting bottle.
      put(pourHint.current, 'transform', `translate(${Math.min(hit.note.x, room ? room - 92 : hit.note.x).toFixed(1)}px,${hit.note.y.toFixed(1)}px)`)
      if (tick % 20 === 0 || stale-- > 0) { wide = hud.current.offsetWidth; room = el.clientWidth; text = mark.current.offsetWidth }
      const left = Math.max(12, Math.min(hit.hud.x - wide / 2, room - 12 - wide))
      put(hud.current, 'transform', `translate(${left.toFixed(1)}px,${hit.hud.y.toFixed(1)}px)`)
      // The scale stands beside the resting glass and steps aside while the glass is moved.
      const gx = Math.max(hit.gauge.x, text + 12) // the figure never leaves the screen
      put(gauge.current, 'transform', `translate(${gx.toFixed(1)}px,${hit.gauge.y.toFixed(1)}px)`)
      put(gauge.current, 'height', `${(hit.low - hit.gauge.y).toFixed(1)}px`)
      put(gauge.current, 'data-away', String(play.held === 'glass' || Math.abs(play.gx) > 0.8))
      put(mark.current, 'transform', `translateY(${(hit.level - hit.gauge.y).toFixed(1)}px)`)
      // Near the brim the figure hangs lower on its mark, so it never sits on the headline.
      if (tick++ % 40 === 0) { const h = el.parentElement.querySelector('h1')?.getBoundingClientRect(), o = el.getBoundingClientRect(); title = h && { right: h.right - o.left, bottom: h.bottom - o.top } }
      const under = title && title.right > hit.gauge.x - 150 ? Math.max(0, Math.round(title.bottom + 14 - hit.level)) : 0
      if (under !== low) { low = under; mark.current.style.setProperty('--under', `${Math.min(under, 90)}px`) }
      put(proper.current, 'transform', `translateY(${(hit.proper - hit.gauge.y).toFixed(1)}px)`)
      const n = Math.round(play.ml / 5) * 5
      if (n !== shown) { shown = n; ml.current.textContent = n }
      const pour = play.g.style.pour
      put(pourHint.current, 'opacity', play.th > 1.16 || play.used.bottle ? 0 : 1)
      const now = play.wiping || play.auto ? 'start' : play.spilt > 1.5 ? 'spilt' : play.left < 0.01 ? 'empty' : play.ml > play.cap * 0.86 ? 'brim' : play.ml > pour * 1.3 ? 'generous' : play.ml < pour * 0.8 ? 'small' : 'proper'
      if (now !== was) { was = now; stale = 8; setState(now) }
      if (play.used.bottle !== seen.current.bottle || play.used.glass !== seen.current.glass) { stale = 8; seen.current = { ...play.used }; setTried(seen.current) }
    }
    return () => { bind.current = null }
  }, [])
  const seen = useRef({ bottle: false, glass: false })

  // Shake the phone and the wine shakes too. Lean it and the wine stays level with the room.
  useEffect(() => {
    if (!feel) return
    let slow = 0
    const move = (e) => {
      const g = e.accelerationIncludingGravity, p = toy()
      if (!g || g.x === null || !p) return
      const turn = screen.orientation?.angle ?? 0
      const [x, y] = turn === 90 ? [-g.y, g.x] : turn === 270 ? [g.y, -g.x] : [g.x, g.y]
      const lean = (-x * Math.sign(y || 1)) / Math.max(6, Math.abs(y))
      slow += (lean - slow) * 0.12
      // The glass stays behind when the phone moves, as a loose one would, then swings back.
      // Phones without a separate reading for movement give it mixed with gravity, as a change in lean.
      const a = e.acceleration, raw = a && a.x !== null ? (turn === 90 ? -a.y : turn === 270 ? a.y : a.x) : (lean - slow) * 9
      const push = Math.abs(raw) < 0.9 ? 0 : raw // a hand is never quite still
      p.motion = Math.max(-1.1, Math.min(1.1, slow * 0.55))
      if (push) p.shove = Math.max(-5, Math.min(5, p.shove * 0.5 - push * 0.32))
      if (Math.abs(push) > 7) { p.used.glass = true; setKnown(true) }
    }
    addEventListener('devicemotion', move)
    return () => { removeEventListener('devicemotion', move); const p = toy(); if (p) p.motion = 0 }
  }, [feel])
  // Where permission was given before, or is given freely, no button is needed.
  useEffect(() => { if (mustAsk && !still) DeviceMotionEvent.requestPermission().then((x) => x === 'granted' && setFeel(true), () => {}) }, [])
  const askFeel = async () => {
    if (feel) { setFeel(false); setOff(true); return say(copy.phone.off) }
    if (mustAsk) {
      const answer = await DeviceMotionEvent.requestPermission().catch(() => 'denied')
      if (answer !== 'granted') { setOff(true); return say(copy.phone.blocked) }
    }
    setOff(false); setFeel(true); say(known ? copy.phone.on : '')
    // A gentle nudge shows what was turned on. It is not the visitor's own shake, so the hint stays.
    // Only the first time: tapping on and off must never spill the wine.
    const p = toy()
    if (p && !nudged.current) { nudged.current = true; const was = p.used.glass; p.jolt(34); p.used.glass = was }
  }
  useEffect(() => { if (!said) return; const t = setTimeout(say, 2600, ''); return () => clearTimeout(t) }, [said])

  // The hint shows for four seconds. Where the phone must ask first, it stays until it is tapped.
  const messy = ['spilt', 'empty', 'brim', 'generous'].includes(state), hinting = feel && !known && !messy && state !== 'start'
  useEffect(() => { if (!hinting) return; const t = setTimeout(setKnown, 4000, true); return () => clearTimeout(t) }, [hinting])

  const pouring = small && !pourKnown && state !== 'start'
  useEffect(() => { if (!pouring) return; const t = setTimeout(setPourKnown, 4000, true); return () => clearTimeout(t) }, [pouring])

  const down = (what) => (e) => {
    if (e.button || !toy()) return
    e.currentTarget.setPointerCapture(e.pointerId)
    const hit = scene.current.hit, o = layer.current.getBoundingClientRect() // the scene measures from its own corner, the pointer from the window's
    drag.current = { what, x: e.clientX, y: e.clientY, mouth: { x: hit.mouth.x + o.left, y: hit.mouth.y + o.top }, len: Math.hypot(hit.base.x - hit.mouth.x, hit.base.y - hit.mouth.y), t: performance.now(), far: 0 }
    drag.current.a = Math.atan2(e.clientX - drag.current.mouth.x, e.clientY - drag.current.mouth.y)
    toy().grab(what)
  }
  const move = (e) => {
    const d = drag.current, p = toy()
    if (!d || !p) return
    d.far = Math.max(d.far, Math.hypot(e.clientX - d.x, e.clientY - d.y))
    if (d.what === 'glass') return p.pull((e.clientX - d.x) / scene.current.scale, (e.clientY - d.y) / scene.current.scale * 0.7)
    // The part you grabbed stays under your finger: the bottle turns about its mouth.
    const dx = e.clientX - d.mouth.x, dy = e.clientY - d.mouth.y, a = Math.atan2(dx, dy)
    let by = a - d.a
    if (by > Math.PI) by -= 2 * Math.PI; if (by < -Math.PI) by += 2 * Math.PI
    d.a = a; p.swing(by * Math.min(1, Math.hypot(dx, dy) / (d.len * 0.3)))
  }
  const up = (e) => {
    const d = drag.current, p = toy()
    if (!d || !p) return
    drag.current = null; p.drop()
    if (e.type === 'pointerup' && d.far < 6 && performance.now() - d.t < 350) d.what === 'bottle' ? p.tapBottle() : p.jolt()
  }
  const hands = (what) => ({ onPointerDown: down(what), onPointerMove: move, onPointerUp: up, onPointerCancel: up })
  const bottleKeys = (e) => {
    const p = toy(), step = { ArrowUp: 5, ArrowRight: 5, ArrowDown: -5, ArrowLeft: -5 }[e.key]
    if (!p) return
    if (step) { e.preventDefault(); if (p.held !== 'bottle') p.grab('bottle'); p.swing((step * Math.PI) / 180) }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); p.drop(); p.tapBottle() }
    else if (e.key === 'Escape') p.drop()
  }
  const glassKeys = (e) => {
    const v = { ArrowLeft: -95, ArrowRight: 95, Enter: 120, ' ': 120 }[e.key]
    if (v && toy()) { e.preventDefault(); toy().jolt(v) }
  }

  return (
    <div ref={layer} className="toy" style={{ visibility: 'hidden' }}>
      <div ref={bottle} className="grab touch-none" role="slider" tabIndex={0} aria-label={copy.bottle} aria-orientation="vertical" aria-valuemin={26} aria-valuemax={112} aria-valuenow={58}
        aria-describedby="toy-help" onKeyDown={bottleKeys} onBlur={() => toy()?.held === 'bottle' && !drag.current && toy().drop()} {...hands('bottle')} />
      <div ref={glass} className="grab touch-pan-y" role="button" tabIndex={0} aria-label={copy.glass} onKeyDown={glassKeys} {...hands('glass')} />
      <span id="toy-help" className="sr-only">{copy.help}</span>

      <p ref={pourHint} aria-hidden="true" className="toy-note">
        <span className="note-words" data-open={!small || pouring}><span>{copy.pour}</span></span>
        <svg viewBox="0 0 60 44" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M47 41C53 25 44 9 17 9" /><path d="M26 2 16 9l9 8" /></svg>
      </p>

      <div ref={gauge} className="gauge">
        <i ref={proper} className="gauge-proper" />
        <div ref={mark} className="gauge-mark">
          <p aria-hidden="true"><b ref={ml} /> ml</p>
          <p role="status">{copy.states[state]}</p>
        </div>
      </div>

      <span role="status" className="sr-only">{said === copy.phone.blocked ? said : ''}</span>
      <div ref={hud} className="toy-foot">
        {messy ? (
          <button key="reset" type="button" className="cue" onClick={() => scene.current?.again()}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M4.8 12.5a7.4 7.4 0 1 0 2.3-5.4L4.8 9.3M4.8 4.6v4.7h4.7" />
            </svg>
            <Words>{state === 'spilt' ? copy.wipe : copy.again}</Words>
          </button>
        ) : state === 'start' ? null : canFeel ? (
          // A few words at first, then only the icon. A tap turns it off or on and says so for a moment.
          <button key="phone" type="button" role="switch" aria-checked={feel} aria-label={copy.phone.name} className="cue cue-phone" data-off={off} onClick={askFeel}>
            <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <g><rect x="10.500" y="6" width="11" height="20" rx="2.4" /><path d="M14.800 22.800h2.400" /></g>
              <path className="waves" d="M6.500 12c-1.300 2.600-1.300 5.400 0 8M25.500 12c1.300 2.600 1.300 5.400 0 8M3 10.500c-1.900 3.700-1.900 7.300 0 11M29 10.500c1.900 3.700 1.900 7.300 0 11" />
              <path className="slash" pathLength="1" d="M5 5l22 22" />
            </svg>
            <Words>{word}</Words>
          </button>
        ) : !tried.glass ? (
          <p aria-hidden="true" className="toy-shake">
            <svg viewBox="0 0 64 16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M4 9c16-5 40-5 56-1M11 2 4 9l8 5M53 2l7 6-8 6" /></svg>
            {copy.shake}
          </p>
        ) : null}
      </div>
    </div>
  )
}
