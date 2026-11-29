import { animate, createDrawable } from 'animejs'
import { useEffect, useRef, useState } from 'react'
import { prefersReducedMotion } from '@/lib/motion'
import { play } from '@/lib/sound'
import { cn } from '@/lib/utils'

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    const area = document.createElement('textarea')
    area.value = text
    area.style.position = 'fixed'
    area.style.opacity = '0'
    document.body.appendChild(area)
    area.select()
    const ok = document.execCommand('copy')
    area.remove()
    return ok
  }
}

interface Props {
  text: string
  label?: string
  className?: string
}

/** Copies text, then draws a tick and chimes. */
export function CopyButton({ text, label = 'Copy', className }: Props) {
  const [state, setState] = useState<'idle' | 'done' | 'failed'>('idle')
  const tick = useRef<SVGPathElement>(null)
  const timer = useRef<number>(undefined)

  useEffect(() => () => window.clearTimeout(timer.current), [])
  useEffect(() => setState('idle'), [text])

  useEffect(() => {
    if (state !== 'done' || !tick.current || prefersReducedMotion()) return
    const animation = animate(createDrawable(tick.current), { draw: ['0 0', '0 1'], duration: 420, ease: 'outExpo' })
    return () => {
      animation.cancel()
    }
  }, [state])

  const onClick = async () => {
    const ok = await copyText(text)
    if (ok) play('chime')
    setState(ok ? 'done' : 'failed')
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setState('idle'), 2600)
  }

  return (
    <button type="button" onClick={onClick} className={cn('btn btn-line cut', className)}>
      <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        {state === 'done' ? (
          <path ref={tick} d="M3 10.5 8 15.5 17 5" className="text-glow" stroke="currentColor" />
        ) : (
          <path d="M7 7h9v10H7zM4 13V3h9" />
        )}
      </svg>
      <span aria-live="polite">{state === 'done' ? 'Copied' : state === 'failed' ? 'Select the text to copy' : label}</span>
    </button>
  )
}
