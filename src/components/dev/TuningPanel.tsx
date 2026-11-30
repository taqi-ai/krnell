import { ChevronDown, ChevronUp, Copy, RotateCcw, Scissors, SlidersHorizontal } from 'lucide-react'
import { useEffect, useState } from 'react'
import { defaults, loadSavedTuning, saveTuning, specs, tuning, type Tuning } from '@/components/visuals/particles/tuning'
import { cn } from '@/lib/utils'

/*
 * Localhost only. Imported behind import.meta.env.DEV, so production builds leave it out
 * entirely. Sliders change the particle simulation live; the font list swaps the
 * display face across the site. Values are remembered between reloads, and "Copy
 * values" puts them on the clipboard to paste back into the conversation.
 */

interface FontChoice {
  name: string
  family: string
  /** Stylesheet to load, for faces that are not bundled with the site. */
  href?: string
  weight: number
  tracking: number
  stretch?: number
  note: string
}

const fonts: FontChoice[] = [
  { name: 'Clash Display', family: '"Clash Display"', weight: 600, tracking: -0.02, note: 'Fontshare, self-hosted. Current default' },
  { name: 'Satoshi', family: '"Satoshi"', href: 'https://api.fontshare.com/v2/css?f[]=satoshi@1&display=swap', weight: 700, tracking: -0.035, note: 'Fontshare. Clean modernist grotesk' },
  { name: 'General Sans', family: '"General Sans"', href: 'https://api.fontshare.com/v2/css?f[]=general-sans@1&display=swap', weight: 600, tracking: -0.03, note: 'Fontshare. Neutral, sharp' },
  { name: 'Cabinet Grotesk', family: '"Cabinet Grotesk"', href: 'https://api.fontshare.com/v2/css?f[]=cabinet-grotesk@400,500,700,800,900&display=swap', weight: 800, tracking: -0.03, note: 'Fontshare. Characterful, heavy' },
  { name: 'Space Grotesk', family: '"Space Grotesk"', href: 'https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@300..700&display=swap', weight: 600, tracking: -0.035, note: 'Google. Technical quirks' },
  { name: 'Geist', family: '"Geist"', href: 'https://fonts.googleapis.com/css2?family=Geist:wght@100..900&display=swap', weight: 600, tracking: -0.04, note: 'Google. Vercel’s tech sans' },
  { name: 'Unbounded', family: '"Unbounded"', href: 'https://fonts.googleapis.com/css2?family=Unbounded:wght@200..900&display=swap', weight: 600, tracking: -0.03, note: 'Google. Wide, round, bold' },
  { name: 'Syne', family: '"Syne"', href: 'https://fonts.googleapis.com/css2?family=Syne:wght@400..800&display=swap', weight: 700, tracking: -0.02, note: 'Google. Expressive, editorial' },
  { name: 'Michroma', family: '"Michroma"', href: 'https://fonts.googleapis.com/css2?family=Michroma&display=swap', weight: 400, tracking: -0.02, note: 'Google. Wide and square, close to the wordmark' },
  { name: 'Archivo Expanded', family: '"Archivo Variable"', weight: 800, tracking: -0.022, stretch: 125, note: 'Self-hosted. The first version' },
]

const FONT_STORE = 'krnell.tuning.font'

interface FontState {
  name: string
  weight: number
  tracking: number
  stretch: number
}

function applyFont(state: FontState) {
  const choice = fonts.find((f) => f.name === state.name) ?? fonts[0]!
  if (choice.href && !document.querySelector(`link[data-font="${choice.name}"]`)) {
    const link = document.createElement('link')
    link.rel = 'stylesheet'
    link.href = choice.href
    link.dataset.font = choice.name
    document.head.appendChild(link)
  }
  const root = document.documentElement.style
  root.setProperty('--font-display', `${choice.family}, "Archivo Variable", sans-serif`)
  root.setProperty('--display-weight', String(state.weight))
  root.setProperty('--wide-weight', String(Math.min(700, state.weight)))
  root.setProperty('--display-tracking', `${state.tracking}em`)
  document.querySelectorAll<HTMLElement>('.display, .wide').forEach((el) => (el.style.fontStretch = `${state.stretch}%`))
  // Canvas text (the hero's TechText) has to re-measure once the face has loaded.
  document.fonts.ready.then(() => window.dispatchEvent(new Event('krnell:font')))
  setTimeout(() => window.dispatchEvent(new Event('krnell:font')), 600)
}

function initialFont(): FontState {
  try {
    const saved = JSON.parse(localStorage.getItem(FONT_STORE) ?? 'null') as FontState | null
    if (saved && fonts.some((f) => f.name === saved.name)) return saved
  } catch {
    // Ignore a damaged entry.
  }
  return { name: fonts[0]!.name, weight: fonts[0]!.weight, tracking: fonts[0]!.tracking, stretch: 100 }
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
  const [values, setValues] = useState<Tuning>(() => {
    loadSavedTuning()
    return { ...tuning }
  })
  const [font, setFont] = useState<FontState>(initialFont)
  const [copied, setCopied] = useState(false)
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({})

  useEffect(() => {
    applyFont(font)
    try {
      localStorage.setItem(FONT_STORE, JSON.stringify(font))
    } catch {
      // Not remembered when storage is blocked.
    }
  }, [font])

  const set = (key: keyof Tuning, v: number) => {
    tuning[key] = v
    saveTuning()
    setValues({ ...tuning })
  }

  const reset = () => {
    Object.assign(tuning, defaults)
    saveTuning()
    setValues({ ...tuning })
    const first = fonts[0]!
    setFont({ name: first.name, weight: first.weight, tracking: first.tracking, stretch: 100 })
  }

  const copy = async () => {
    const changed = Object.fromEntries(Object.entries(values).filter(([k, v]) => defaults[k as keyof Tuning] !== v))
    const text = JSON.stringify({ font, particles: values, changedFromDefault: changed }, null, 2)
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      window.prompt('Copy these values', text)
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  const groups = [...new Set(specs.map((s) => s.group))]
  const choice = fonts.find((f) => f.name === font.name)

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
          <SlidersHorizontal className="size-3.5" /> Tuning (localhost only)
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
        <section className="border-b border-white/10 py-2">
          <h3 className="mb-1 text-[11px] font-semibold tracking-wide text-white/50">Display font</h3>
          <select
            value={font.name}
            onChange={(e) => {
              const next = fonts.find((f) => f.name === e.target.value)!
              setFont({ name: next.name, weight: next.weight, tracking: next.tracking, stretch: next.stretch ?? 100 })
            }}
            className="w-full rounded bg-white/10 px-2 py-1.5 text-xs text-white"
          >
            {fonts.map((f) => (
              <option key={f.name} value={f.name} className="bg-black">
                {f.name}
              </option>
            ))}
          </select>
          {choice && <p className="mt-1 text-[10px] text-white/45">{choice.note}</p>}
          <Slider label="Weight" value={font.weight} min={200} max={900} step={10} onChange={(v) => setFont({ ...font, weight: v })} />
          <Slider label="Tracking (em)" value={font.tracking} min={-0.08} max={0.06} step={0.002} onChange={(v) => setFont({ ...font, tracking: v })} />
          <Slider label="Width (%)" value={font.stretch} min={75} max={125} step={1} hint="Only fonts with a width axis respond" onChange={(v) => setFont({ ...font, stretch: v })} />
        </section>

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
