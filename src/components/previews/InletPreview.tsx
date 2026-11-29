import { useEffect, useState } from 'react'
import { useReducedMotion, useSeen } from '@/lib/motion'
import { play } from '@/lib/sound'
import { cn } from '@/lib/utils'

const formats = [
  { id: 'best', label: 'Best video', detail: 'MP4, highest on offer' },
  { id: '1080', label: '1080p', detail: 'MP4 with sound' },
  { id: 'audio', label: 'Audio', detail: 'Original track' },
] as const

const files = [
  { title: 'Field recording, morning market', size: 412, speed: 7.5, start: 64 },
  { title: 'Workshop talk, part 2', size: 268, speed: 5.5, start: 31 },
  { title: 'Cover art session', size: 96, speed: 3.5, start: 8 },
]

export default function InletPreview({ active }: { active: boolean }) {
  const [format, setFormat] = useState<string>('best')
  const [paused, setPaused] = useState(false)
  const [progress, setProgress] = useState(() => files.map((f) => f.start))
  const [ref, seen] = useSeen<HTMLDivElement>()
  const reduced = useReducedMotion()

  useEffect(() => {
    if (!active || !seen || paused || reduced) return
    const id = window.setInterval(() => {
      if (document.hidden) return
      setProgress((list) => list.map((p, i) => (p >= 100 ? 0 : Math.min(100, p + files[i]!.speed / 4))))
    }, 250)
    return () => window.clearInterval(id)
  }, [active, seen, paused, reduced])

  return (
    <div ref={ref} className="flex flex-col gap-3">
      <div className="flex min-h-0 flex-col gap-4 bg-raised p-3 sm:aspect-[1200/780] sm:p-5">
        <div className="flex items-center gap-2 bg-background p-3 text-sm">
          <span className="min-w-0 flex-1 truncate text-quiet">https://example.com/watch/your-video</span>
          <span className="shrink-0 font-semibold text-glow">3 formats found</span>
        </div>

        <fieldset className="grid grid-cols-3 gap-2">
          <legend className="sr-only">Example format choice</legend>
          {formats.map((f) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={format === f.id}
              onClick={() => setFormat(f.id)}
              className={cn(
                'cut p-3 text-left transition-colors duration-150 [--c:8px] focus-visible:-outline-offset-4',
                format === f.id ? 'bg-glow text-background focus-visible:outline-background' : 'bg-background text-foreground',
              )}
            >
              <span className="block text-sm font-bold">{f.label}</span>
              <span className="block text-xs opacity-75">{f.detail}</span>
            </button>
          ))}
        </fieldset>

        <ul className="flex flex-col gap-2">
          {files.map((f, i) => {
            const p = progress[i]!
            return (
              <li key={f.title} className="bg-background p-3">
                <div className="flex justify-between gap-3 text-sm">
                  <span className="truncate font-semibold">{f.title}</span>
                  <span className="shrink-0 text-quiet tabular-nums">{p >= 100 ? 'Saved' : paused ? 'Paused' : `${Math.floor(p)}%`}</span>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden bg-foreground/10">
                  <div
                    className="h-full origin-left bg-glow transition-transform duration-300 ease-linear"
                    style={{ transform: `scaleX(${p / 100})` }}
                  />
                </div>
                <p className="mt-1.5 text-xs text-quiet tabular-nums">
                  {Math.round((f.size * p) / 100)} of {f.size} MB
                </p>
              </li>
            )
          })}
        </ul>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-quiet">Illustration of the queue. Nothing is downloaded here.</p>
        <button
          type="button"
          onClick={() => {
            play('whoosh')
            setPaused((p) => !p)
          }}
          className="btn btn-line cut min-h-10 px-4 text-sm"
        >
          {paused ? 'Resume queue' : 'Pause queue'}
        </button>
      </div>
    </div>
  )
}
