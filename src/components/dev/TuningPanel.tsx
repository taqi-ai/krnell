import { ChevronDown, ChevronUp, Copy, GripVertical, RotateCcw, Scissors, SlidersHorizontal } from 'lucide-react'
import { useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { defaults, loadSavedTuning, saveTuning, specs, tuning, type Tuning } from '@/components/visuals/particles/tuning'
import { cn } from '@/lib/utils'

/*
 * Localhost only. Imported behind import.meta.env.DEV, so production builds leave it out
 * entirely. Sliders change the logo's particle simulation live; values are remembered
 * between reloads, and "Copy values" puts them on the clipboard to paste back.
 * Drag the panel (or the collapsed toggle) by its grip to move it anywhere.
 */

const POS_STORE = 'krnell.tuning.pos'

/** Where the panel sits. Dragged by its handle and remembered between reloads. */
function usePosition() {
  const [pos, setPos] = useState<{ x: number; y: number }>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(POS_STORE) ?? 'null') as { x: number; y: number } | null
      if (saved) return saved
    } catch {
      // Ignore a damaged entry.
    }
    return { x: window.innerWidth - 300, y: 80 }
  })
  const drag = useRef<{ dx: number; dy: number; moved: boolean } | null>(null)
  const latest = useRef(pos)

  const onPointerDown = (e: ReactPointerEvent<HTMLElement>) => {
    if (e.button !== 0) return
    drag.current = { dx: e.clientX - pos.x, dy: e.clientY - pos.y, moved: false }
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const onPointerMove = (e: ReactPointerEvent<HTMLElement>) => {
    const d = drag.current
    if (!d) return
    const next = {
      x: Math.min(Math.max(8, e.clientX - d.dx), window.innerWidth - 80),
      y: Math.min(Math.max(8, e.clientY - d.dy), window.innerHeight - 40),
    }
    if (Math.abs(next.x - latest.current.x) + Math.abs(next.y - latest.current.y) > 2) d.moved = true
    latest.current = next
    setPos(next)
  }

  const onPointerUp = () => {
    if (!drag.current?.moved) return
    try {
      localStorage.setItem(POS_STORE, JSON.stringify(latest.current))
    } catch {
      // Not remembered when storage is blocked.
    }
  }

  /** True when the press that just ended was a drag, so it should not count as a click. */
  const wasDrag = () => {
    const moved = !!drag.current?.moved
    drag.current = null
    return moved
  }

  return { pos, handle: { onPointerDown, onPointerMove, onPointerUp }, wasDrag }
}

function Slider({ label, value, min, max, step, hint, changed, onChange }: { label: string; value: number; min: number; max: number; step: number; hint?: string; changed?: boolean; onChange: (v: number) => void }) {
  return (
    <label className="block py-1.5" title={hint}>
      <span className="flex items-baseline justify-between gap-2 text-[11px]">
        <span className={cn('text-white/70', changed && 'text-white')}>
          {label}
          {changed && <span className="ml-1 text-[#7cc4ff]">•</span>}
        </span>
        <span className="font-mono text-white/90 tabular-nums">{value}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-1 h-1 w-full cursor-pointer accent-white"
      />
    </label>
  )
}

export default function TuningPanel() {
  const [open, setOpen] = useState(true)
  const { pos, handle, wasDrag } = usePosition()
  const [values, setValues] = useState<Tuning>(() => {
    loadSavedTuning()
    return { ...tuning }
  })
  const [copied, setCopied] = useState(false)
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({})

  const set = (key: keyof Tuning, v: number) => {
    tuning[key] = v
    saveTuning()
    setValues({ ...tuning })
  }

  const reset = () => {
    Object.assign(tuning, defaults)
    saveTuning()
    setValues({ ...tuning })
  }

  const copy = async () => {
    const changed = Object.fromEntries(Object.entries(values).filter(([k, v]) => defaults[k as keyof Tuning] !== v))
    const text = JSON.stringify({ particles: values, changedFromDefault: changed }, null, 2)
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      window.prompt('Copy these values', text)
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  const groups = [...new Set(specs.map((s) => s.group))]

  if (!open) {
    return (
      <button
        type="button"
        {...handle}
        onClick={() => {
          if (!wasDrag()) setOpen(true)
        }}
        style={{ left: pos.x, top: pos.y }}
        title="Click to open, drag to move"
        className="fixed z-[60] flex cursor-grab touch-none items-center gap-2 rounded-md bg-black/85 px-3 py-2 text-xs text-white shadow-lg ring-1 ring-white/15 backdrop-blur select-none active:cursor-grabbing"
      >
        <GripVertical className="size-3.5 text-white/50" />
        <SlidersHorizontal className="size-3.5" /> Tune
      </button>
    )
  }

  return (
    <aside
      data-lenis-prevent
      style={{ left: pos.x, top: pos.y, maxHeight: `calc(100svh - ${pos.y + 16}px)` }}
      className="fixed z-[60] flex w-72 flex-col overflow-hidden rounded-lg bg-black/85 text-white shadow-2xl ring-1 ring-white/15 backdrop-blur-md"
      aria-label="Tuning panel"
    >
      <div className="flex items-center justify-between gap-2 border-b border-white/10 px-3 py-2">
        <span
          {...handle}
          onClick={wasDrag}
          title="Drag to move"
          className="flex flex-1 cursor-grab touch-none items-center gap-2 text-xs font-semibold select-none active:cursor-grabbing"
        >
          <GripVertical className="size-3.5 text-white/50" />
          <SlidersHorizontal className="size-3.5" /> Logo disintegration
        </span>
        <button type="button" onClick={() => setOpen(false)} className="text-[11px] text-white/60 hover:text-white">
          Hide
        </button>
      </div>

      <div className="flex gap-1.5 border-b border-white/10 px-3 py-2">
        <button
          type="button"
          onClick={() => window.dispatchEvent(new Event('krnell:split'))}
          className="flex flex-1 items-center justify-center gap-1.5 rounded bg-white px-2 py-1.5 text-[11px] font-semibold text-black"
        >
          <Scissors className="size-3" /> Split now
        </button>
        <button type="button" onClick={copy} className="flex flex-1 items-center justify-center gap-1.5 rounded bg-white/10 px-2 py-1.5 text-[11px] hover:bg-white/20">
          <Copy className="size-3" /> {copied ? 'Copied' : 'Copy values'}
        </button>
        <button type="button" onClick={reset} title="Reset everything" className="rounded bg-white/10 px-2 py-1.5 hover:bg-white/20">
          <RotateCcw className="size-3" />
        </button>
      </div>

      <div className="overflow-y-auto overscroll-contain px-3 pb-3">
        {groups.map((g) => (
          <section key={g} className="border-b border-white/10 py-2 last:border-0">
            <button
              type="button"
              onClick={() => setCollapsed((c) => ({ ...c, [g]: !c[g] }))}
              className="flex w-full items-center justify-between text-[11px] font-semibold tracking-wide text-white/50 hover:text-white"
            >
              {g}
              {collapsed[g] ? <ChevronDown className="size-3" /> : <ChevronUp className="size-3" />}
            </button>
            {!collapsed[g] &&
              specs
                .filter((s) => s.group === g)
                .map((s) => (
                  <Slider
                    key={s.key}
                    label={s.label}
                    value={values[s.key]}
                    min={s.min}
                    max={s.max}
                    step={s.step}
                    hint={s.hint}
                    changed={values[s.key] !== defaults[s.key]}
                    onChange={(v) => set(s.key, v)}
                  />
                ))}
          </section>
        ))}
      </div>
    </aside>
  )
}
