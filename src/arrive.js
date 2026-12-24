import { useEffect } from 'react'

// Small movements as the page scrolls: a bottle is set down, a line is drawn. The styles are in index.css.
// Anything marked data-arrive that starts below the screen waits, then moves once when it comes into view.
// What is already on screen, or added later by a filter, is simply there. One observer, no scroll listener.
export function useArrivals() {
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const io = new IntersectionObserver((entries) => {
      const now = []
      for (const { target: el, isIntersecting, boundingClientRect: r } of entries) {
        if ('wait' in el.dataset) { if (isIntersecting) now.push([el, r.top, r.left]) }
        else if (r.top > innerHeight) el.dataset.wait = ''
        else io.unobserve(el)
      }
      // Things that arrive together go one after another, in reading order.
      now.sort((a, b) => a[1] - b[1] || a[2] - b[2]).forEach(([el], i) => { el.style.setProperty('--i', Math.min(i, 6)); delete el.dataset.wait; io.unobserve(el) })
    }, { rootMargin: '0px 0px -7% 0px' })
    document.querySelectorAll('[data-arrive]').forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [])
}
