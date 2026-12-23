import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { shop } from './config.js'
import { bySlug } from './data/wines.js'

const Cart = createContext(null)
export const useCart = () => useContext(Cart)
const KEY = 'nicotine-wines-cart'
const empty = {}
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {} } catch { return {} } }

export function CartProvider({ children }) {
  const [items, setItems] = useState(empty)
  const [said, setSaid] = useState('')
  useEffect(() => setItems(read()), []) // after the first paint, so the built page and the browser agree
  useEffect(() => { if (items !== empty) try { localStorage.setItem(KEY, JSON.stringify(items)) } catch { /* private browsing */ } }, [items])

  const value = useMemo(() => {
    const lines = Object.entries(items).map(([slug, qty]) => ({ wine: bySlug(slug), qty })).filter((l) => l.wine)
    const count = lines.reduce((n, l) => n + l.qty, 0)
    const subtotal = lines.reduce((n, l) => n + l.qty * l.wine.price, 0)
    const discount = count >= shop.caseSize ? subtotal * shop.caseDiscount : 0
    const delivery = !count || subtotal - discount >= shop.freeDeliveryFrom ? 0 : shop.deliveryFee
    const set = (slug, qty) => setItems((c) => {
      const n = { ...c }, q = Math.min(bySlug(slug).stock, Math.max(0, qty))
      q ? (n[slug] = q) : delete n[slug]
      return n
    })
    const add = (slug, qty = 1) => {
      const now = items[slug] || 0, left = bySlug(slug).stock - now
      set(slug, now + qty)
      setSaid(left > 0 ? `${bySlug(slug).name} added to cart` : `That's all we have of ${bySlug(slug).name}`)
    }
    return { lines, count, subtotal, discount, delivery, total: subtotal - discount + delivery, set, add, said, hush: () => setSaid('') }
  }, [items, said])
  return <Cart.Provider value={value}>{children}</Cart.Provider>
}
