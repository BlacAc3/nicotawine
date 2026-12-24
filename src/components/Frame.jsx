import { useEffect, useState } from 'react'
import { shop } from '../config.js'
import { IconButton, Sheet } from './ui.jsx'

// The bar at the top, the menu and the footer, the same on every page. `home` is '' on the main page.
const links = (home) => [[`${home}#wines`, 'Wines'], [`${home}#pair`, 'Pair with food'], ['/cellar/', 'The Cellar'], ['/contact/', 'Contact']]

export function Header({ home = '', page = '' }) {
  const [solid, setSolid] = useState(false), [passing, setPassing] = useState(false), [menu, setMenu] = useState(false)
  useEffect(() => {
    // The bar turns solid over ordinary sections and clears over the 3D ones.
    const seen = new Set()
    const io = new IntersectionObserver((es) => { es.forEach((e) => (e.isIntersecting ? seen.add(e.target) : seen.delete(e.target))); setSolid(seen.size > 0) }, { rootMargin: '-32px 0px -95% 0px' })
    document.querySelectorAll('[data-solid], footer').forEach((el) => io.observe(el))
    // It also turns solid while words slide under it (data-under), so nothing is ever read through the name. 56px: where the name ends.
    const under = new Set()
    let low = null
    const watch = () => {
      low?.disconnect(); under.clear()
      low = new IntersectionObserver((es) => { es.forEach((e) => (e.isIntersecting ? under.add(e.target) : under.delete(e.target))); setPassing(under.size > 0) }, { rootMargin: `0px 0px ${56 - innerHeight}px 0px` })
      document.querySelectorAll('[data-under]').forEach((el) => low.observe(el))
    }
    watch(); addEventListener('resize', watch)
    return () => { io.disconnect(); low.disconnect(); removeEventListener('resize', watch) }
  }, [])
  const here = (h) => (h === page ? 'page' : undefined)
  return (
    <>
      <header className={`fixed inset-x-0 top-0 z-20 pt-[env(safe-area-inset-top)] transition-colors duration-300 ${solid || passing ? 'blush grain text-ink' : 'text-ink'}`}>
        <div className="flex h-15 items-center justify-between pr-2 pl-5 wide:h-18 wide:px-[6.5vw]">
          <a href={home || '#pour'} className="flex min-h-11 items-center font-label text-[1.6rem] leading-none wide:text-3xl">{shop.name}</a>
          <nav aria-label="Main" className="-mr-3.5 ml-auto hidden md:block"><ul className="flex">{links(home).map(([h, t]) => <li key={h}><a href={h} aria-current={here(h)} className="nav-link flex min-h-11 items-center px-3.5 font-semibold aria-[current]:text-claret">{t}</a></li>)}</ul></nav>
          <IconButton name="menu" label="Menu" onClick={() => setMenu(true)} className="md:hidden" />
        </div>
      </header>
      <Sheet open={menu} onClose={() => setMenu(false)} label="Menu" className="inset-x-0 top-0 w-full pt-[env(safe-area-inset-top)] pb-6">
        <div className="flex h-15 items-center justify-between pr-2 pl-5"><span className="font-label text-[1.6rem]">{shop.name}</span><IconButton name="close" label="Close menu" onClick={() => setMenu(false)} /></div>
        <ul className="px-5">{links(home).map(([h, t]) => <li key={h}><a href={h} aria-current={here(h)} onClick={() => setMenu(false)} className="display flex min-h-16 items-center border-t border-line text-3xl">{t}</a></li>)}</ul>
      </Sheet>
    </>
  )
}

export const Footer = ({ home = '' }) => (
  <footer className="relative z-10 bg-ink px-5 pt-16 pb-[calc(2.5rem+env(safe-area-inset-bottom))] text-chalk wide:px-[6.5vw]">
    <p className="font-label text-[clamp(3rem,13vw,12rem)] leading-[.9]" data-arrive><span className="rise"><span>{shop.name}</span></span></p>
    <div className="mt-10 flex flex-wrap items-center justify-between gap-x-10 gap-y-4">
      <ul className="flex flex-wrap gap-x-6">{links(home).map(([h, t]) => <li key={h}><a href={h} className="nav-link flex min-h-11 items-center">{t}</a></li>)}</ul>
      <p className="text-chalk/80">Please drink responsibly.</p>
    </div>
  </footer>
)
