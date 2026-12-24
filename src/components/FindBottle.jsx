import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { producers } from '../data/producers.js'
import { brands, search } from '../data/search.js'
import { story } from '../data/story.js'
import { wines } from '../data/wines.js'
import { Icon } from './ui.jsx'

const copy = story.cellar.find, MOST = 6
const picture = (w) => <img src={`/bottles/${w.slug}.webp`} alt="" width="36" height="100" decoding="async" />
const maker = (b) => (b.list.length > 1 ? { key: 'b-' + b.label, brand: b } : { key: b.list[0].slug, wine: b.list[0], label: b.label })

// Type a wine, a producer, a grape, a place or a dish. Picking a wine brings its bottle out;
// picking a producer puts all of its bottles on the shelf.
export default function FindBottle({ onPick, onShelve, filtered }) {
  const [text, setText] = useState(''), [open, setOpen] = useState(false), [on, setOn] = useState(-1) // -1: nothing chosen yet
  const id = useId(), box = useRef(null), input = useRef(null), list = useRef(null)
  const query = text.trim(), found = useMemo(() => search(query), [query]), none = !!query && !found.wines.length

  const rows = useMemo(() => {
    if (!query || none) return [...(filtered && !none ? [{ key: 'every', text: copy.every, shelve: ['', wines] }] : []), ...brands.map(maker)]
    const few = found.wines.slice(0, MOST), rest = found.wines.length > MOST && !found.brands.some((b) => b.list.length === found.wines.length)
    return [...found.brands.map(maker), ...few.map(({ w, why }) => ({ key: w.slug, wine: w, why })),
      ...(rest ? [{ key: 'all', text: copy.all(found.wines.length), shelve: [query, found.wines.map((x) => x.w)] }] : [])]
  }, [query, none, found, filtered])
  const at = Math.min(query && !none ? Math.max(on, 0) : on, rows.length - 1) // the best answer is ready for Enter

  const close = () => { setOpen(false); setText(''); setOn(-1) }
  const take = (r) => { close(); input.current.blur(); r.wine ? onPick(r.wine) : r.brand ? onShelve(r.brand.label, r.brand.list) : onShelve(...r.shelve) }

  // The list ends above the phone's keyboard.
  useEffect(() => {
    if (!open) return
    const v = window.visualViewport
    const room = () => box.current.style.setProperty('--find-room', `${Math.max(150, (v ? v.height + v.offsetTop : innerHeight) - box.current.getBoundingClientRect().bottom - 16)}px`)
    const away = (e) => { if (!box.current.contains(e.target)) close() }
    room(); v?.addEventListener('resize', room); addEventListener('pointerdown', away)
    return () => { v?.removeEventListener('resize', room); removeEventListener('pointerdown', away) }
  }, [open])
  useEffect(() => { list.current?.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' }) }, [at, rows, open])
  useEffect(() => { // "/" goes to the search, as on many sites
    const key = (e) => { if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && !e.target.closest('input, select, textarea, dialog') && !document.querySelector('dialog[open]')) { e.preventDefault(); scrollTo({ top: 0 }); input.current.focus() } }
    addEventListener('keydown', key); return () => removeEventListener('keydown', key)
  }, [])

  const keys = (e) => {
    if (e.nativeEvent.isComposing) return
    const move = { ArrowDown: 1, ArrowUp: -1 }[e.key]
    if (move) { e.preventDefault(); if (!open) setOpen(true); else setOn(at < 0 && move < 0 ? rows.length - 1 : (at + move + rows.length) % rows.length) }
    else if (e.key === 'Enter') { e.preventDefault(); if (open && rows[at]) take(rows[at]) }
    else if (e.key === 'Escape') { e.preventDefault(); if (text) { setText(''); setOn(-1) } else { close(); input.current.blur() } }
    else if (e.key === 'Tab') close()
  }

  return (
    <div ref={box} className="find" role="search" data-open={open || undefined}>
      <div className="find-line">
        <Icon name="search" />
        <input ref={input} type="search" role="combobox" aria-label={copy.label} aria-expanded={open} aria-controls={id} aria-autocomplete="list" aria-activedescendant={open && rows[at] ? `${id}-${at}` : undefined}
          placeholder={copy.hint} autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck="false" enterKeyHint="search"
          value={text} onChange={(e) => { setText(e.target.value); setOn(-1); setOpen(true) }} onFocus={() => setOpen(true)} onClick={() => setOpen(true)} onKeyDown={keys} />
        {open && <button type="button" tabIndex={-1} aria-label={text ? copy.clear : copy.close} onClick={() => { if (text) { setText(''); setOn(-1); input.current.focus() } else close() }}><Icon name="close" /></button>}
      </div>
      <p className="sr-only" role="status">{open && query ? (none ? copy.none(query) : copy.count(found.wines.length)) : ''}</p>
      {open && (
        <div className="find-list" onPointerDown={(e) => e.pointerType === 'mouse' && e.preventDefault()}>
          {none && <p className="px-2.5 pt-2 pb-1"><strong className="font-semibold">{copy.none(query)}</strong> {copy.tip}</p>}
          {!query && <p className="find-head">{copy.makers}</p>}
          <ul ref={list} id={id} role="listbox" aria-label={query ? copy.hint : copy.makers}>
            {rows.map((r, i) => (
              <li key={r.key} id={`${id}-${i}`} role="option" aria-selected={i === at} className={`find-row ${r.text ? 'is-text' : ''}`} onPointerMove={() => i !== at && setOn(i)} onClick={() => take(r)}>
                {r.text ?? (r.brand
                  ? <><span className="find-trio" aria-hidden="true">{r.brand.list.slice(0, 3).map((w) => <span key={w.slug}>{picture(w)}</span>)}</span><span className="min-w-0"><b>{r.brand.label}</b>{r.brand.place && <small>{r.brand.place}</small>}</span><span>{copy.count(r.brand.list.length)}</span></>
                  : <>{picture(r.wine)}<span className="min-w-0"><b>{r.label ?? r.wine.name}</b><small>{r.label ? r.wine.name : [producers[r.wine.producer].name, r.why].filter(Boolean).join('. ')}</small></span><span>{r.label ? copy.count(1) : ''}</span></>)}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
