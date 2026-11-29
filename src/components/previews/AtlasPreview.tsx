import { animate, stagger } from 'animejs'
import { useEffect, useState } from 'react'
import { prefersReducedMotion, useSeen } from '@/lib/motion'
import { play } from '@/lib/sound'
import { cn } from '@/lib/utils'

// Invented example figures. Layout is a hand-built treemap in percentages.
const blocks = [
  { name: 'Videos', size: 164, x: 0, y: 0, w: 46, h: 62, tone: 100 },
  { name: 'Games', size: 92, x: 46, y: 0, w: 34, h: 47, tone: 78 },
  { name: 'Pictures', size: 61, x: 0, y: 62, w: 29, h: 38, tone: 62 },
  { name: 'Old installers', size: 24, x: 29, y: 62, w: 17, h: 38, tone: 40, clean: 'Large and old files' },
  { name: 'Projects', size: 41, x: 46, y: 47, w: 34, h: 32, tone: 52 },
  { name: 'Duplicate photos', size: 18, x: 46, y: 79, w: 22, h: 21, tone: 30, clean: 'Identical copies' },
  { name: 'Temporary files', size: 9, x: 68, y: 79, w: 12, h: 21, tone: 22, clean: 'Cleanup rule' },
  { name: 'Documents', size: 33, x: 80, y: 0, w: 20, h: 58, tone: 46 },
  { name: 'Music', size: 21, x: 80, y: 58, w: 20, h: 42, tone: 34 },
] as const

const total = blocks.reduce((n, b) => n + b.size, 0)

export default function AtlasPreview({ active: shown }: { active: boolean }) {
  const [focus, setFocus] = useState<number>(0)
  const [review, setReview] = useState(false)
  const [map, seen] = useSeen<HTMLDivElement>()
  const active = blocks[focus]!
  const reclaim = blocks.reduce((n, b) => n + ('clean' in b ? b.size : 0), 0)

  useEffect(() => {
    const el = map.current
    if (!el || !shown || !seen || prefersReducedMotion()) return
    const a = animate(el.children, { opacity: [0, 1], scale: [0.86, 1], delay: stagger(45), duration: 520, ease: 'outQuart' })
    return () => {
      a.revert()
    }
  }, [map, shown, seen])

  return (
    <div className="flex flex-col gap-3">
      <div ref={map} className="relative aspect-[1200/780] w-full" role="group" aria-label="Example storage map">
        {blocks.map((b, i) => {
          const flagged = review && 'clean' in b
          return (
            <button
              key={b.name}
              type="button"
              onPointerEnter={() => setFocus(i)}
              onFocus={() => setFocus(i)}
              onClick={() => setFocus(i)}
              aria-label={`${b.name}, ${b.size} gigabytes`}
              className="absolute p-[2px] text-left focus-visible:z-10"
              style={{ left: `${b.x}%`, top: `${b.y}%`, width: `${b.w}%`, height: `${b.h}%` }}
            >
              <span
                className={cn(
                  'flex h-full w-full flex-col justify-end overflow-hidden p-2 text-black transition-[filter,opacity] duration-200',
                  review && !flagged && 'opacity-30',
                  focus === i && 'brightness-125',
                )}
                style={{
                  background: flagged
                    ? 'repeating-linear-gradient(45deg, #ffffff 0 6px, #7d858f 6px 12px)'
                    : `color-mix(in oklab, #dfe4ea ${b.tone}%, #16181b)`,
                  color: b.tone < 50 && !flagged ? '#fff' : '#000',
                }}
              >
                {b.w >= 20 && (
                  <span className={cn('w-fit max-w-full text-[clamp(0.625rem,1.5vw,0.875rem)] leading-tight', flagged && 'bg-black px-1 text-white')}>
                    <span className="block truncate font-bold">{b.name}</span>
                    <span className="block tabular-nums">{b.size} GB</span>
                  </span>
                )}
              </span>
            </button>
          )
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm tabular-nums" aria-live="polite">
          <strong>{active.name}</strong>{' '}
          <span className="text-quiet">
            {active.size} GB, {Math.round((active.size / total) * 100)}% of this example
            {review && 'clean' in active ? `. Found by: ${active.clean}` : ''}
          </span>
        </p>
        <button
          type="button"
          aria-pressed={review}
          onClick={() => {
            play('whoosh')
            setReview((r) => !r)
          }}
          className="btn btn-line cut min-h-10 px-4 text-sm"
        >
          {review ? `Back to the map` : `Review ${reclaim} GB of clutter`}
        </button>
      </div>
      <p className="text-xs text-quiet">Illustration with invented figures. In ATLAS nothing is removed until you approve it.</p>
    </div>
  )
}
