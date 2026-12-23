import { useEffect, useRef } from 'react'

const paths = {
  close: 'M5 5l14 14M19 5L5 19', menu: 'M4 8h16M4 16h16', minus: 'M5 12h14', plus: 'M12 5v14M5 12h14',
  left: 'M14 6l-6 6 6 6', right: 'M10 6l6 6-6 6', cart: 'M4 5h2l2 10h9l2-7H7M9 19.500h.01M16 19.500h.01',
}
export const Icon = ({ name }) => (
  <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]} /></svg>
)
export const IconButton = ({ name, label, className = '', ...p }) => (
  <button type="button" aria-label={label} className={`grid size-12 shrink-0 place-items-center rounded active:scale-95 disabled:opacity-35 ${className}`} {...p}><Icon name={name} /></button>
)

// Turns "We buy from *small growers*" into a heading with a brush stroke under the marked words.
export const Marked = ({ text }) => text.split('*').map((t, i) => i % 2 ? (
  <span key={i} className="stroke">{t}<svg aria-hidden="true" viewBox="0 0 200 12" preserveAspectRatio="none"><path pathLength="1" d="M2 7C38 2 72 3 104 6s62 5 94 0" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" vectorEffect="none" /></svg></span>
) : t)
export const Heading = ({ kicker, title, as: H = 'h2', className = 'big' }) => (
  <div><p className="kicker">{kicker}</p><H className={`display ${className}`}><Marked text={title} /></H></div>
)

// Native dialog: focus trap, Escape and screen reader behaviour come from the browser.
export function Sheet({ open, onClose, label, className = '', children }) {
  const ref = useRef(null)
  useEffect(() => {
    const d = ref.current
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])
  return (
    <dialog ref={ref} aria-label={label} className={`sheet ${className}`} onClose={onClose} onClick={(e) => e.target === ref.current && onClose()}>
      {open && children}
    </dialog>
  )
}

export const Quantity = ({ value, max, onChange, name }) => (
  <div className="flex items-center rounded ring-[1.5px] ring-line ring-inset">
    <IconButton name="minus" label={`Remove one ${name}`} onClick={() => onChange(value - 1)} />
    <span className="w-7 text-center font-semibold tabular-nums" aria-live="polite">{value}</span>
    <IconButton name="plus" label={`Add one ${name}`} disabled={value >= max} onClick={() => onChange(value + 1)} />
  </div>
)
