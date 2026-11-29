import { useEffect, useRef, useState, useSyncExternalStore } from 'react'

function mediaStore(query: string) {
  return {
    subscribe(listener: () => void) {
      const mq = window.matchMedia(query)
      mq.addEventListener('change', listener)
      return () => mq.removeEventListener('change', listener)
    },
    get: () => window.matchMedia(query).matches,
  }
}

const reduced = mediaStore('(prefers-reduced-motion: reduce)')
const wide = mediaStore('(min-width: 768px)')
const fine = mediaStore('(hover: hover) and (pointer: fine)')

/** True for a mouse or trackpad. Pointer-following effects are skipped on touch screens. */
export const useFinePointer = () => useSyncExternalStore(fine.subscribe, fine.get)

export const prefersReducedMotion = () => reduced.get()
export const useReducedMotion = () => useSyncExternalStore(reduced.subscribe, reduced.get)
export const useWideScreen = () => useSyncExternalStore(wide.subscribe, wide.get)

/** Becomes true once the element comes near the viewport, and stays true. */
export function useSeen<T extends Element>(rootMargin = '0px 0px -12% 0px') {
  const ref = useRef<T>(null)
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || seen) return
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) setSeen(true)
      },
      { rootMargin },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [rootMargin, seen])
  return [ref, seen] as const
}

/** Whether the element is on screen right now, for pausing effects that do not pause themselves. */
export function useInView<T extends Element>() {
  const ref = useRef<T>(null)
  const [inView, setInView] = useState(true)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([entry]) => setInView(!!entry?.isIntersecting))
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return [ref, inView] as const
}
