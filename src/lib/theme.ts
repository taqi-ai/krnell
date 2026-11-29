/**
 * Day and night. The choice is applied before first paint by a script in index.html,
 * remembered in local storage, and otherwise follows the system setting.
 *
 * Switching cuts the page along a 45 degree line from the top right corner: the new
 * mode slides in along the cut while the old one recedes behind it.
 */
import { useSyncExternalStore } from 'react'
import { flushSync } from 'react-dom'
import { prefersReducedMotion } from './motion'

export type Theme = 'dark' | 'light'

const KEY = 'krnell.theme'
const listeners = new Set<() => void>()

const read = (): Theme => (document.documentElement.dataset.theme === 'light' ? 'light' : 'dark')
let theme: Theme = typeof document === 'undefined' ? 'dark' : read()

function apply(next: Theme) {
  theme = next
  const root = document.documentElement
  root.dataset.theme = next
  root.style.colorScheme = next
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', next === 'light' ? '#eceef1' : '#000000')
  listeners.forEach((l) => l())
}

type ViewTransitionDocument = Document & { startViewTransition?: (update: () => void) => { finished: Promise<void> } }

export function setTheme(next: Theme) {
  if (next === theme) return
  try {
    localStorage.setItem(KEY, next)
  } catch {
    // The choice is not remembered when storage is blocked.
  }
  const doc = document as ViewTransitionDocument
  if (!doc.startViewTransition || prefersReducedMotion()) return apply(next)
  const root = document.documentElement
  root.classList.add('theme-shift')
  const transition = doc.startViewTransition(() => flushSync(() => apply(next)))
  transition.finished.finally(() => root.classList.remove('theme-shift'))
}

export function useTheme(): Theme {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => theme,
    () => 'dark',
  )
}

/** Colours that JavaScript-drawn effects need as plain values. */
export const themeColors = {
  dark: { glow: '#dfe4ea', background: '#000000', foreground: '#ffffff', quiet: '#8f949b', dots: '#1f2226' },
  light: { glow: '#2a3038', background: '#eceef1', foreground: '#0b0d10', quiet: '#6b727c', dots: '#c9ced4' },
} as const

export const useThemeColors = () => themeColors[useTheme()]
