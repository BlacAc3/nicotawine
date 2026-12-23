import { useState } from 'react'
import { money, shop } from '../config.js'
import { useCart } from '../cart.jsx'
import { IconButton, Quantity, Sheet } from './ui.jsx'

// Looking down into a wooden case: one round capsule per bottle.
function Case({ lines, count }) {
  const caps = lines.flatMap((l) => Array(l.qty).fill(l.wine.label.f)), size = shop.caseSize
  const shown = count && count % size === 0 ? size : count % size, left = size - shown
  return (
    <div className="mt-5">
      <div aria-hidden="true" className="grid max-w-60 grid-cols-3 gap-2 rounded bg-[#c7a878] p-3">
        {Array.from({ length: size }, (_, i) => (
          <span key={i} className="grid aspect-square place-items-center rounded-full bg-[#9d7d50]">
            {i < shown && <span className="size-[78%] rounded-full ring-4 ring-black/15 ring-inset" style={{ background: caps[count - shown + i] }} />}
          </span>
        ))}
      </div>
      <p className="mt-3 font-semibold">{count >= size ? `Your ${shop.caseDiscount * 100}% case discount is on.` : `Add ${left} more ${left === 1 ? 'bottle' : 'bottles'} for ${shop.caseDiscount * 100}% off the lot.`}</p>
    </div>
  )
}

export default function CartSheet({ open, onClose, onOpenWine }) {
  const { lines, count, subtotal, discount, delivery, total, set } = useCart()
  const [note, setNote] = useState(false)
  const rows = [['Bottles', money(subtotal)], discount && ['Case discount', `−${money(discount)}`], ['Delivery', delivery ? money(delivery) : 'Free']].filter(Boolean)
  return (
    <Sheet open={open} onClose={onClose} label="Cart" className="inset-0 h-dvh w-full wide:left-auto wide:w-[30rem]">
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between pt-[calc(.75rem+env(safe-area-inset-top))] pr-3 pl-5">
          <h2 className="display text-3xl">Your cart</h2><IconButton name="close" label="Close cart" onClick={onClose} />
        </div>
        {count ? (
          <>
            <div className="grow overflow-y-auto overscroll-contain px-5 pb-6">
              <Case lines={lines} count={count} />
              <ul className="mt-6">
                {lines.map(({ wine: w, qty }) => (
                  <li key={w.slug} className="flex gap-4 border-t border-line py-4">
                    <img src={`/bottles/${w.slug}.webp`} alt="" width="260" height="720" className="h-28 w-auto" />
                    <div className="min-w-0 grow">
                      <button type="button" onClick={() => onOpenWine(w.slug)} className="text-left font-label text-2xl leading-tight">{w.name}</button>
                      <p className="text-soft">{w.vintage === 'NV' ? 'Non-vintage' : w.vintage}</p>
                      <div className="mt-2 flex items-center justify-between"><Quantity value={qty} max={w.stock} name={w.name} onChange={(n) => set(w.slug, n)} /><span className="font-semibold tabular-nums">{money(qty * w.price)}</span></div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
            <div className="border-t border-line px-5 pt-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
              <dl>{rows.map(([k, v]) => <div key={k} className="flex justify-between"><dt className="text-soft">{k}</dt><dd className="tabular-nums">{v}</dd></div>)}
                <div className="mt-1 flex justify-between text-xl font-semibold"><dt>Total</dt><dd className="tabular-nums">{money(total)}</dd></div></dl>
              <button type="button" className="btn mt-4 w-full" onClick={() => (shop.checkoutUrl ? location.assign(shop.checkoutUrl) : setNote(true))}>Check out</button>
              <p role="status" className="mt-2 text-[1.15rem] text-soft">{note ? 'Checkout isn’t connected yet. Your cart is saved on this device.' : 'An adult must show ID and sign at the door.'}</p>
            </div>
          </>
        ) : (
          <div className="px-5 pt-8">
            <p className="text-xl font-semibold">Your cart is empty.</p>
            <p className="mt-1 max-w-[36ch]">Any {shop.caseSize} bottles make a case, and a case is {shop.caseDiscount * 100}% off.</p>
            <a href="#wines" className="btn mt-5" onClick={onClose}>Shop all wines</a>
          </div>
        )}
      </div>
    </Sheet>
  )
}
