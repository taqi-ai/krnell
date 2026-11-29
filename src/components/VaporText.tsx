import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils'

/*
 * Words that condense out of vapour and drift away again, in the manner of React Bits
 * Pro's Vapor Type, written for this site.
 *
 * The words are real text, so they stay crisp, selectable and readable by screen
 * readers. A canvas laid over them takes over only while a phrase forms or evaporates,
 * or while the pointer sweeps through it: each filled pixel becomes a particle.
 *
 * Kept light: particles are drawn in a few opacity batches rather than one state change
 * each, the canvas sleeps whenever the text is at rest, and the pointer acts as a gust
 * along its path rather than a bubble around it.
 */

interface Props {
  phrases: string[]
  /** Which phrase to show. Changing it evaporates the current phrase and condenses the next. */
  index: number
  className?: string
  textClassName?: string
  condense?: number
  dissolve?: number
  spread?: number
  rise?: number
}

type Phase = 'idle' | 'condense' | 'hold' | 'dissolve' | 'gust'

interface Cloud {
  count: number
  hx: Float32Array
  hy: Float32Array
  vx: Float32Array
  vy: Float32Array
  ox: Float32Array
  oy: Float32Array
  dx: Float32Array
  dy: Float32Array
  delay: Float32Array
  seed: Float32Array
  /** Per-frame scratch: drawn position and opacity batch. */
  px: Float32Array
  py: Float32Array
  batch: Uint8Array
}

const BATCHES = 6
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3)
const easeIn = (t: number) => t * t * t

export default function VaporText({ phrases, index, className, textClassName, condense = 1.5, dissolve = 1.2, spread = 1.1, rise = 0.9 }: Props) {
  const box = useRef<HTMLSpanElement>(null)
  const words = useRef<HTMLSpanElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [shown, setShown] = useState(index)
  const [textVisible, setTextVisible] = useState(false)
  const api = useRef<{ evaporate: (then: () => void) => void; form: () => void } | null>(null)

  const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

  useLayoutEffect(() => {
    if (reduced) setTextVisible(true)
  }, [reduced])

  useEffect(() => {
    if (index === shown) return
    if (reduced || !api.current) {
      setShown(index)
      return
    }
    api.current.evaporate(() => setShown(index))
  }, [index, shown, reduced])

  useEffect(() => {
    api.current?.form()
  }, [shown])

  useEffect(() => {
    if (reduced) return
    const host = box.current
    const cvs = canvas.current
    const text = words.current
    if (!host || !cvs || !text) return
    const ctx = cvs.getContext('2d', { alpha: true, desynchronized: true })
    if (!ctx) {
      setTextVisible(true)
      return
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
    let cloud: Cloud | null = null
    let phase: Phase = 'idle'
    let phaseStart = 0
    let onDone: (() => void) | null = null
    let raf = 0
    let visible = true
    let fontPx = 16
    let colour = '#fff'
    let clearTimer = 0
    const pointer = { x: -9999, y: -9999, vx: 0, vy: 0, last: 0, active: false }

    const sample = () => {
      const hostRect = host.getBoundingClientRect()
      const style = getComputedStyle(text)
      fontPx = parseFloat(style.fontSize) || 16
      const pad = { x: fontPx * 1.6, y: fontPx * 1.4 }
      const w = Math.ceil(hostRect.width + pad.x * 2)
      const h = Math.ceil(hostRect.height + pad.y * 2)
      cvs.width = Math.ceil(w * dpr)
      cvs.height = Math.ceil(h * dpr)
      cvs.style.width = `${w}px`
      cvs.style.height = `${h}px`
      cvs.style.left = `${-pad.x}px`
      cvs.style.top = `${-pad.y}px`

      const off = document.createElement('canvas')
      off.width = w
      off.height = h
      const octx = off.getContext('2d', { willReadFrequently: true })!
      octx.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
      ;(octx as CanvasRenderingContext2D & { fontStretch?: string }).fontStretch = 'expanded'
      octx.letterSpacing = style.letterSpacing === 'normal' ? '0px' : style.letterSpacing
      octx.fillStyle = '#fff'
      octx.textBaseline = 'alphabetic'
      for (const span of text.querySelectorAll<HTMLSpanElement>('[data-word]')) {
        const r = span.getBoundingClientRect()
        const m = octx.measureText(span.textContent ?? '')
        octx.fillText(span.textContent ?? '', r.left - hostRect.left + pad.x, r.top - hostRect.top + pad.y + m.fontBoundingBoxAscent)
      }
      const data = octx.getImageData(0, 0, w, h).data
      // Coarser on large type; a particle stands for a small patch of pixels.
      const step = Math.max(2, fontPx / 34)
      const xs: number[] = []
      const ys: number[] = []
      for (let y = 0; y < h; y += step)
        for (let x = 0; x < w; x += step) {
          if (data[(Math.floor(y) * w + Math.floor(x)) * 4 + 3]! > 110) {
            xs.push(x + (Math.random() - 0.5) * step * 0.7)
            ys.push(y + (Math.random() - 0.5) * step * 0.7)
          }
        }
      const count = xs.length
      let minX = Infinity
      let maxX = -Infinity
      for (const x of xs) {
        if (x < minX) minX = x
        if (x > maxX) maxX = x
      }
      const c: Cloud = {
        count,
        hx: Float32Array.from(xs),
        hy: Float32Array.from(ys),
        vx: new Float32Array(count),
        vy: new Float32Array(count),
        ox: new Float32Array(count),
        oy: new Float32Array(count),
        dx: new Float32Array(count),
        dy: new Float32Array(count),
        delay: new Float32Array(count),
        seed: new Float32Array(count),
        px: new Float32Array(count),
        py: new Float32Array(count),
        batch: new Uint8Array(count),
      }
      for (let i = 0; i < count; i++) {
        c.delay[i] = ((c.hx[i]! - minX) / Math.max(1, maxX - minX)) * 0.55 + Math.random() * 0.25
        c.seed[i] = Math.random()
        const a = Math.random() * Math.PI * 2
        const r = Math.pow(Math.random(), 0.6) * fontPx * spread
        c.dx[i] = Math.cos(a) * r + fontPx * 0.4
        c.dy[i] = Math.sin(a) * r * 0.6 - fontPx * rise * (0.4 + Math.random() * 0.8)
      }
      cloud = c
    }

    const draw = (now: number) => {
      raf = 0
      const c = cloud
      if (!c) return
      const t = (now - phaseStart) / 1000
      const time = now / 1000
      let busy = false

      const duration = phase === 'condense' ? condense : dissolve
      const gustSpeed = Math.hypot(pointer.vx, pointer.vy)
      const gx = gustSpeed > 0.01 ? pointer.vx / gustSpeed : 0
      const gy = gustSpeed > 0.01 ? pointer.vy / gustSpeed : 0
      const reach = fontPx * 0.55
      const live = pointer.active && now - pointer.last < 120

      for (let i = 0; i < c.count; i++) {
        let x = c.hx[i]!
        let y = c.hy[i]!
        let a = 1
        const s = c.seed[i]!
        if (phase === 'condense' || phase === 'dissolve') {
          const local = Math.min(1, Math.max(0, (t / duration - c.delay[i]! * 0.6) / 0.4))
          const k = phase === 'condense' ? easeOut(local) : 1 - easeIn(local)
          const drift = (1 - k) * fontPx * 0.25
          x += c.dx[i]! * (1 - k) + Math.sin(time * 1.7 + s * 40) * drift
          y += c.dy[i]! * (1 - k) + Math.cos(time * 1.3 + s * 70) * drift
          a = phase === 'condense' ? Math.min(1, local * 1.6) : 1 - local
          if (local < 1) busy = true
        } else if (phase === 'gust') {
          // A gust along the pointer's path: only particles in a narrow band beside its
          // line of travel, chosen unevenly, are carried off in that direction.
          if (live) {
            const rx = x + c.ox[i]! - pointer.x
            const ry = y + c.oy[i]! - pointer.y
            const along = rx * gx + ry * gy
            const across = -rx * gy + ry * gx
            if (Math.abs(across) < reach && along > -reach * 3 && along < reach * 0.6 && s < 0.85) {
              const f = (1 - Math.abs(across) / reach) * Math.min(gustSpeed, 40) * 0.05 * (0.4 + s)
              c.vx[i] = c.vx[i]! + gx * f + Math.sin(s * 90 + time * 4) * f * 0.5
              c.vy[i] = c.vy[i]! + gy * f - f * 0.35
            }
          }
          c.vx[i] = (c.vx[i]! - c.ox[i]! * 0.01) * 0.92
          c.vy[i] = (c.vy[i]! - c.oy[i]! * 0.01) * 0.92
          c.ox[i] = c.ox[i]! + c.vx[i]!
          c.oy[i] = c.oy[i]! + c.vy[i]!
          const off = Math.abs(c.ox[i]!) + Math.abs(c.oy[i]!)
          if (off > 0.2) busy = true
          x += c.ox[i]!
          y += c.oy[i]!
          a = Math.max(0.2, 1 - off / (fontPx * 2))
        }
        c.px[i] = x
        c.py[i] = y
        c.batch[i] = a <= 0.03 ? 0 : Math.min(BATCHES, Math.ceil(a * BATCHES))
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, cvs.width, cvs.height)
      ctx.fillStyle = colour
      const size = Math.max(1.4, fontPx / 40)
      for (let b = 1; b <= BATCHES; b++) {
        ctx.globalAlpha = b / BATCHES
        ctx.beginPath()
        for (let i = 0; i < c.count; i++) if (c.batch[i] === b) ctx.rect(c.px[i]!, c.py[i]!, size, size)
        ctx.fill()
      }
      ctx.globalAlpha = 1

      if (phase === 'gust') {
        if (busy || live) return schedule()
        settle()
        return
      }
      if (busy) return schedule()
      if (phase === 'condense') settle()
      else if (phase === 'dissolve') {
        ctx.clearRect(0, 0, cvs.width, cvs.height)
        phase = 'idle'
        const done = onDone
        onDone = null
        done?.()
      }
    }

    // Hand back to the crisp text, then clear the particles beneath it.
    const settle = () => {
      setTextVisible(true)
      phase = 'hold'
      window.clearTimeout(clearTimer)
      clearTimer = window.setTimeout(() => {
        if (phase === 'hold') ctx.clearRect(0, 0, cvs.width, cvs.height)
      }, 220)
    }

    const schedule = () => {
      if (!raf && visible) raf = requestAnimationFrame(draw)
    }
    const begin = (next: Phase) => {
      phase = next
      phaseStart = performance.now()
      colour = getComputedStyle(document.documentElement).getPropertyValue('--foreground').trim() || colour
      schedule()
    }

    api.current = {
      form() {
        setTextVisible(false)
        requestAnimationFrame(() => {
          sample()
          begin('condense')
        })
      },
      evaporate(then) {
        if (!cloud || phase === 'idle') return then()
        onDone = then
        setTextVisible(false)
        cloud.ox.fill(0)
        cloud.oy.fill(0)
        cloud.vx.fill(0)
        cloud.vy.fill(0)
        begin('dissolve')
      },
    }

    let lastMove = 0
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || !cloud) return
      const now = performance.now()
      const r = cvs.getBoundingClientRect()
      const x = e.clientX - r.left
      const y = e.clientY - r.top
      const dt = Math.max(8, now - lastMove)
      lastMove = now
      pointer.vx = ((x - pointer.x) / dt) * 16
      pointer.vy = ((y - pointer.y) / dt) * 16
      pointer.x = x
      pointer.y = y
      const box = text.getBoundingClientRect()
      pointer.active = e.clientX > box.left && e.clientX < box.right && e.clientY > box.top && e.clientY < box.bottom
      pointer.last = now
      if (!pointer.active || Math.hypot(pointer.vx, pointer.vy) < 2) return
      if (phase === 'hold') {
        setTextVisible(false)
        begin('gust')
      } else if (phase === 'gust') schedule()
    }

    const io = new IntersectionObserver(([entry]) => {
      visible = !!entry?.isIntersecting
      if (visible && (phase === 'condense' || phase === 'dissolve' || phase === 'gust')) schedule()
    })
    io.observe(host)

    let resizeTimer = 0
    const ro = new ResizeObserver(() => {
      window.clearTimeout(resizeTimer)
      resizeTimer = window.setTimeout(() => {
        if (phase === 'hold') sample()
      }, 150)
    })
    ro.observe(host)
    window.addEventListener('pointermove', onMove, { passive: true })

    let cancelled = false
    document.fonts.ready.then(() => {
      if (!cancelled) api.current?.form()
    })

    return () => {
      cancelled = true
      cancelAnimationFrame(raf)
      io.disconnect()
      ro.disconnect()
      window.clearTimeout(resizeTimer)
      window.clearTimeout(clearTimer)
      window.removeEventListener('pointermove', onMove)
      api.current = null
    }
  }, [reduced, condense, dissolve, spread, rise])

  // Every phrase sits in the same grid cell, so the block is as tall as the longest one
  // and nothing below it moves when the phrase changes.
  return (
    <span ref={box} className={cn('relative grid', className)}>
      {phrases.map((phrase, p) =>
        p === shown ? (
          <span
            key={p}
            ref={words}
            className={cn('[grid-area:1/1] transition-opacity duration-200', textVisible ? 'opacity-100' : 'opacity-0')}
          >
            <span className={textClassName}>
              {phrase.split(' ').map((w, i, all) => (
                <span key={i}>
                  <span data-word>{w}</span>
                  {i < all.length - 1 ? ' ' : ''}
                </span>
              ))}
            </span>
          </span>
        ) : (
          <span key={p} aria-hidden="true" className="invisible [grid-area:1/1]">
            <span className={textClassName}>{phrase}</span>
          </span>
        ),
      )}
      {!reduced && <canvas ref={canvas} aria-hidden="true" className="pointer-events-none absolute" />}
    </span>
  )
}
