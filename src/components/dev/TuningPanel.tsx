import { ChevronDown, ChevronUp, Copy, RotateCcw, Scissors, SlidersHorizontal } from 'lucide-react'
import { useState } from 'react'
import { defaults, loadSavedTuning, saveTuning, specs, tuning, type Tuning } from '@/components/visuals/particles/tuning'
import { cn } from '@/lib/utils'

/*
 * Localhost only. Imported behind import.meta.env.DEV, so production builds leave it out
 * entirely. Sliders change the logo's particle simulation live; values are remembered
 * between reloads, and "Copy values" puts them on the clipboard to paste back.
 */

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
        onClick={() => setOpen(true)}
        className="fixed top-20 right-3 z-[60] flex items-center gap-2 rounded-md bg-black/85 px-3 py-2 text-xs text-white shadow-lg ring-1 ring-white/15 backdrop-blur"
      >
        <SlidersHorizontal className="size-3.5" /> Tune
      </button>
    )
  }

  return (
    <aside
      data-lenis-prevent
      className="fixed top-20 right-3 z-[60] flex max-h-[calc(100svh-6.5rem)] w-72 flex-col overflow-hidden rounded-lg bg-black/85 text-white shadow-2xl ring-1 ring-white/15 backdrop-blur-md"
      aria-label="Tuning panel"
    >
      <div className="flex items-center justify-between border-b border-white/10 px-3 py-2">
        <span className="flex items-center gap-2 text-xs font-semibold">
          <SlidersHorizontal className="size-3.5" /> Logo disintegration (localhost)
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
