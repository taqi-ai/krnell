import { ChevronLeft, ChevronRight } from 'lucide-react'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { GitHubIcon } from '@/components/brand/Logo'
import type { LogoName } from '@/components/brand/paths'
import Magnet from '@/components/Magnet'
import { Brackets } from '@/components/site/Brackets'
import { site } from '@/config/site'
import { products, toolNames } from '@/data/products'
import { useFinePointer, useReducedMotion } from '@/lib/motion'
import { play } from '@/lib/sound'
import { themeColors, useTheme } from '@/lib/theme'
import { cn } from '@/lib/utils'

const ParticleSculpture = lazy(() => import('@/components/visuals/particles/ParticleSculpture'))
const VaporText = lazy(() => import('@/components/VaporText'))
const Noise = lazy(() => import('@/components/Noise'))
const Threads = lazy(() => import('@/components/Threads'))

// Sized by width and height together, so short landscape screens get a smaller headline.
const heading = 'display pb-2 max-w-[12ch] text-[clamp(2.5rem,min(6.4vw,10svh),5.5rem)]'

// One phrase per shape; each logo split carries the next one in on vapour.
const phrases = ['nothing to hide.', 'no tracking.', 'no account needed.', 'its source open.']

const stops: { id: string; name: string; shape: LogoName }[] = [
  { id: 'krnell', name: 'KRNELL', shape: 'krnellMark' },
  ...products.map((p) => ({ id: p.id, name: p.name, shape: p.mark })),
]
const shapes = stops.map((s) => s.shape)
const CYCLE_MS = 7500

function ShapeSelector({ index, onSelect, className }: { index: number; onSelect: (i: number) => void; className?: string }) {
  const step = (d: number) => onSelect((index + d + stops.length) % stops.length)
  return (
    <div className={cn('flex items-center justify-center gap-1', className)}>
      <button
        type="button"
        onClick={() => step(-1)}
        aria-label="Previous shape"
        className="hidden size-10 items-center justify-center text-foreground/50 transition-colors hover:text-foreground sm:inline-flex"
      >
        <ChevronLeft className="size-4" />
      </button>
      <div role="group" aria-label="Shape of the sculpture" className="no-scrollbar flex max-w-full overflow-x-auto">
        {stops.map((s, i) => (
          <button
            key={s.id}
            type="button"
            aria-pressed={i === index}
            data-sound="own"
            onClick={() => onSelect(i)}
            className="wide relative flex-none px-3.5 py-2.5 text-xs tracking-wide sm:px-4 sm:text-sm"
          >
            {i === index && <Brackets layoutId="hero-shape" />}
            <span className={cn('transition-colors duration-200', i === index ? 'text-foreground' : 'text-foreground/35 hover:text-foreground/70')}>
              {s.name}
            </span>
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={() => step(1)}
        aria-label="Next shape"
        className="hidden size-10 items-center justify-center text-foreground/50 transition-colors hover:text-foreground sm:inline-flex"
      >
        <ChevronRight className="size-4" />
      </button>
    </div>
  )
}

export function Hero() {
  const reduced = useReducedMotion()
  const fine = useFinePointer()
  const theme = useTheme()
  const [index, setIndex] = useState(0)
  const [pulse, setPulse] = useState(0)
  const touched = useRef(0)
  const firstTheme = useRef(theme)

  // Moves through the shapes on its own until someone picks one.
  useEffect(() => {
    if (reduced) return
    const id = window.setInterval(() => {
      if (document.hidden || performance.now() - touched.current < 20000) return
      setIndex((i) => (i + 1) % stops.length)
    }, CYCLE_MS)
    return () => window.clearInterval(id)
  }, [reduced])

  // A change of day or night splits the logo and rebuilds it in the new light.
  useEffect(() => {
    if (theme === firstTheme.current) return
    firstTheme.current = theme
    setPulse((p) => p + 1)
  }, [theme])


  const select = (i: number) => {
    touched.current = performance.now()
    if (i === index) return
    const id = stops[i]!.id
    play(id === 'relay' || id === 'atlas' || id === 'inlet' ? id : 'whoosh')
    setIndex(i)
  }

  return (
    <section className="pt-header relative isolate overflow-hidden lg:min-h-svh">
      <div
        className="pointer-events-none absolute inset-0 -z-20 bg-[radial-gradient(70%_42%_at_50%_30%,var(--fog),transparent_70%)] lg:bg-[radial-gradient(38%_55%_at_71%_50%,var(--fog),transparent_75%)]"
        aria-hidden="true"
      />

      {!reduced && (
        <div className="pointer-events-none absolute inset-0 -z-20" aria-hidden="true">
          <Suspense fallback={null}>
            <Threads
              color={themeColors[theme].glow}
              amplitude={0.9}
              distance={0.15}
              lineCount={22}
              speed={0.35}
              thickness={0.8}
              opacity={theme === "light" ? 0.45 : 0.32}
              fade={0.6}
              enableMouseInteraction={false}
              className="h-full w-full"
            />
          </Suspense>
        </div>
      )}

      <div className="relative h-[52svh] max-h-[34rem] min-h-[18rem] lg:absolute lg:inset-0 lg:-z-10 lg:h-auto lg:max-h-none">
        <Suspense fallback={null}>
          <ParticleSculpture shapes={shapes} index={index} day={theme === 'light'} pulse={pulse} className="absolute inset-0" />
        </Suspense>
      </div>

      {!reduced && (
        <Suspense fallback={null}>
          <Noise opacity={theme === "light" ? 0.035 : 0.045} fps={12} size={1.3} contrast={0.5} className="!absolute inset-0 -z-10" />
        </Suspense>
      )}

      <ShapeSelector
        index={index}
        onSelect={select}
        className="relative -mt-6 px-[var(--gutter)] lg:absolute lg:top-[84%] lg:left-[72%] lg:mt-0 lg:-translate-x-1/2 lg:px-0"
      />

      <div className="shell flex flex-col gap-7 pt-8 pb-20 lg:min-h-[calc(100svh-var(--header))] lg:justify-center lg:py-12">
        <div className="lg:max-w-[50%]">
          <h1 className={heading}>
            <span className={cn(!reduced && 'split-in')}>Software with</span>{' '}
            <Suspense fallback={<span className="block">{phrases[0]}</span>}>
              <VaporText phrases={phrases} index={index % phrases.length} />
            </Suspense>
          </h1>
          <p className="mt-6 max-w-[34rem] text-lg text-quiet">
            KRNELL makes free, open-source apps for Windows. No accounts, no ads, no tracking, and the source of every line on GitHub.{' '}
            {toolNames} are the first; more are on the way.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Magnet padding={48} magnetStrength={4} maxOffset={10} disabled={!fine}>
            <Link to="/tools" className="btn btn-solid cut">
              Browse the tools
            </Link>
          </Magnet>
          <Magnet padding={48} magnetStrength={4} maxOffset={10} disabled={!fine}>
            <a href={site.githubProfile} target="_blank" rel="noreferrer" className="btn btn-line cut">
              <GitHubIcon className="size-4" />
              Follow on GitHub
            </a>
          </Magnet>
        </div>
      </div>
    </section>
  )
}
