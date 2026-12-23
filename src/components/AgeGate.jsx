import { useEffect, useRef, useState } from 'react'
import { shop } from '../config.js'

const KEY = 'nicotine-wines-adult'
const adult = () => { try { return localStorage.getItem(KEY) === 'yes' } catch { return false } }

// Asked once, after the loading screen has lifted. One question, two plain answers, and a way back.
export default function AgeGate() {
  const [ask, setAsk] = useState(false), [no, setNo] = useState(false), [leaving, setLeaving] = useState(false), ref = useRef(null)
  useEffect(() => {
    const start = () => setAsk(!adult())
    if (!window.vine) return start()
    addEventListener('lifted', start, { once: true }); return () => removeEventListener('lifted', start)
  }, [])
  useEffect(() => {
    if (!ask) return
    const { dataset } = document.documentElement
    ref.current?.showModal(); dataset.gate = 'open'
    return () => { delete dataset.gate }
  }, [ask])
  if (!ask) return null
  const yes = () => {
    try { localStorage.setItem(KEY, 'yes') } catch { /* asks again next visit */ }
    setLeaving(true); setTimeout(() => { ref.current?.close(); setAsk(false) }, 240)
  }
  const age = shop.minimumAge
  return (
    <dialog ref={ref} aria-labelledby="age" aria-describedby="age-why" data-leaving={leaving || undefined} onCancel={(e) => e.preventDefault()} onKeyDown={(e) => e.key === 'Escape' && e.preventDefault()} className="sheet age grain">
      <div aria-hidden="true" className="age-mark">
        <span className="sketch" style={{ '--img': 'url(/sketches/vine.webp)' }} />
        <b>{age}</b>
      </div>
      <div className="age-words" aria-live="polite">
        <h2 id="age" className="display text-3xl">{no ? 'Then this one has to wait' : `Are you ${age} or older?`}</h2>
        <p id="age-why" className="mt-2.5">{no ? `Our wines are only for people aged ${age} or older. Come back when you are.` : 'This site is about wine. You also need to be of legal drinking age where you live.'}</p>
        {no ? <button type="button" className="btn btn-line mt-6 w-full" onClick={() => setNo(false)}>Go back, I chose wrong</button> : (
          <div className="mt-6 grid gap-3 min-[360px]:grid-cols-2">
            <button type="button" className="btn" onClick={yes}>Yes, I am</button>
            <button type="button" className="btn btn-line" onClick={() => setNo(true)}>No, I’m not</button>
          </div>
        )}
        {!no && <p className="mt-4 text-center text-[1.1rem] text-soft">We’ll remember your answer on this device.</p>}
      </div>
    </dialog>
  )
}
