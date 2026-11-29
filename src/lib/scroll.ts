import Lenis from 'lenis'
import { useEffect } from 'react'
import { useLocation, useNavigationType } from 'react-router'
import { prefersReducedMotion, useReducedMotion } from './motion'

let lenis: Lenis | null = null

export function useSmoothScroll() {
  const reduced = useReducedMotion()
  useEffect(() => {
    if (reduced) return
    lenis = new Lenis({ autoRaf: true, lerp: 0.11 })
    return () => {
      lenis?.destroy()
      lenis = null
    }
  }, [reduced])
}

/** Stops page scrolling while an overlay is open. */
export function lockScroll(locked: boolean) {
  if (locked) lenis?.stop()
  else lenis?.start()
}

export function scrollToTop() {
  if (lenis) lenis.scrollTo(0, { duration: 1.1 })
  else window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
}

const OFFSET = 88

function scrollToTarget(id: string) {
  const el = document.getElementById(id)
  if (!el) return false
  if (lenis) {
    const target = () => el.getBoundingClientRect().top + window.scrollY - OFFSET
    // A page that has just loaded can still be settling, so measure again on arrival.
    lenis.resize()
    lenis.scrollTo(target(), {
      force: true,
      onComplete: () => {
        if (Math.abs(el.getBoundingClientRect().top - OFFSET) < 4) return
        lenis?.resize()
        lenis?.scrollTo(target(), { force: true, immediate: true })
      },
    })
  } else el.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
  return true
}

/** Moves to the top on a new page, or to the section named in the address. */
export function useRouteScroll() {
  const { pathname, hash, key } = useLocation()
  const type = useNavigationType()
  useEffect(() => {
    if (hash) {
      // Pages load on demand, so keep looking for the section for about a second.
      let tries = 0
      let frame = 0
      const attempt = () => {
        if (scrollToTarget(decodeURIComponent(hash.slice(1))) || ++tries > 60) return
        frame = requestAnimationFrame(attempt)
      }
      frame = requestAnimationFrame(attempt)
      return () => cancelAnimationFrame(frame)
    }
    if (type === 'POP') return
    if (lenis) lenis.scrollTo(0, { immediate: true, force: true })
    else window.scrollTo(0, 0)
  }, [pathname, hash, key, type])
}
