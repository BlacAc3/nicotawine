import { useEffect, useRef } from 'react'

const paths = {
  close: 'M5 5l14 14M19 5L5 19', menu: 'M4 8h16M4 16h16', plus: 'M12 5v14M5 12h14',
  left: 'M14 6l-6 6 6 6', right: 'M10 6l6 6-6 6', search: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM15.3 15.3L20 20',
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
  <div data-arrive><p className="kicker">{kicker}</p><H className={`display ${className}`}><Marked text={title} /></H></div>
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
