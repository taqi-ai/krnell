import { ChevronLeft, ChevronRight } from 'lucide-react'
import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { GitHubIcon } from '@/components/brand/Logo'
import type { LogoName } from '@/components/brand/paths'
import Magnet from '@/components/Magnet'
import { Brackets } from '@/components/site/Brackets'
import { site } from '@/config/site'
import { products, toolNames } from '@/data/products'
import { useFinePointer, useInView, useReducedMotion } from '@/lib/motion'
import { play } from '@/lib/sound'
import { themeColors, useTheme } from '@/lib/theme'
import { cn } from '@/lib/utils'

const ParticleSculpture = lazy(() => import('@/components/visuals/particles/ParticleSculpture'))
const Shuffle = lazy(() => import('@/components/Shuffle'))
const TechText = lazy(() => import('@/components/TechText'))
const Noise = lazy(() => import('@/components/Noise'))
const Beams = lazy(() => import('@/components/Beams'))

// Sized by width and height together, so short landscape screens get a smaller headline.
const heading = 'display pb-2 text-[clamp(2.25rem,min(6vw,10svh),5.25rem)]'

const headline = 'Software with nothing to hide.'
const lines = ['Software', 'with nothing', 'to hide.']
const LINE_GAP_MS = 380
// Shuffle brings its own capitals, size and pixel font; the headline keeps its own type.
const inheritType = {
  fontFamily: 'inherit',
  fontSize: 'inherit',
  fontWeight: 'inherit',
  fontStretch: 'inherit',
  letterSpacing: 'inherit',
  lineHeight: 'inherit',
  textTransform: 'none',
} as const

/**
 * One line of the headline, in two React Bits components that take turns:
 * Shuffle scrambles the letters in when the line arrives and each time the logo splits,
 * then TechText takes over the settled line, drawing the same letters on a canvas so
 * that under the cursor they open into dashed vector outlines with their metrics.
 */
function HeadlineLine({ text, round, delay, index }: { text: string; round: number; delay: number; index: number }) {
  const fine = useFinePointer()
  const line = useRef<HTMLSpanElement>(null)
  const [mode, setMode] = useState<'wait' | 'shuffle' | 'tech'>('wait')
  const [take, setTake] = useState(0)
  const [box, setBox] = useState<{ size: number; height: number; width: number; family: string; weight: number; tracking: number } | null>(null)

  useEffect(() => {
    const t = window.setTimeout(() => {
      setMode('shuffle')
      setTake((n) => n + 1)
    }, delay)
    return () => window.clearTimeout(t)
  }, [round, delay])

  // TechText needs the line's real size so its canvas lines up with the text exactly.
  useLayoutEffect(() => {
    const el = line.current
    if (!el) return
    const measure = () => {
      const cs = getComputedStyle(el)
      const size = parseFloat(cs.fontSize)
      const height = parseFloat(cs.lineHeight) || size
      const spacing = parseFloat(cs.letterSpacing)
      setBox({
        size,
        height,
        width: el.scrollWidth,
        family: cs.fontFamily,
        weight: parseFloat(cs.fontWeight) || 600,
        tracking: Number.isFinite(spacing) ? spacing / size : 0,
      })
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    window.addEventListener('krnell:font', measure)
    return () => {
      ro.disconnect()
      window.removeEventListener('krnell:font', measure)
    }
  }, [])

  const tech = mode === 'tech' && fine && box
  const padX = box ? box.size * 0.6 : 0
  const padY = box ? box.size * 0.55 : 0

  return (
    <span ref={line} className="relative block w-fit whitespace-nowrap">
      <span className={cn(tech && 'invisible')}>
        {mode === 'wait' ? (
          <span className="invisible">{text}</span>
        ) : (
          <Suspense fallback={<span>{text}</span>}>
            <Shuffle
              key={take}
              tag="span"
              text={text}
              style={inheritType}
              textAlign="left"
              shuffleDirection={index % 2 ? 'left' : 'right'}
              duration={0.5}
              animationMode="evenodd"
              shuffleTimes={2}
              ease="power3.out"
              stagger={0.03}
              threshold={0}
              triggerOnce
              respectReducedMotion
              onShuffleComplete={() => setMode('tech')}
            />
          </Suspense>
        )}
      </span>
      {tech && (
        <span
          className="absolute"
          style={{ left: -padX, top: -padY, width: box.width + padX * 2, height: box.height + padY * 2 }}
        >
          <Suspense fallback={null}>
            <TechText
              text={text}
              flush={{ x: padX, y: padY, lineHeight: box.height }}
              fontFamily={box.family}
              fontWeight={box.weight}
              fontSize={box.size}
              letterSpacing={box.tracking}
              align="left"
              reach={240}
              softness={0.6}
              dashLength={6}
              dashGap={3}
              strokeWidth={1.3}
              specks={18}
              labels
              guides
              sweep
              selection={false}
              draggable={false}
              clickKick={false}
              intro="metrics"
              introDuration={1.4}
            />
          </Suspense>
        </span>
      )}
    </span>
  )
}

/** The headline: each line arrives a beat after the one above it. */
function ShuffledHeadline({ round }: { round: number }) {
  return (
    <h1 className={heading} aria-label={headline}>
      {lines.map((text, i) => (
        <span key={i} className="block" aria-hidden="true">
          <HeadlineLine text={text} round={round} delay={i * LINE_GAP_MS} index={i} />
        </span>
      ))}
    </h1>
  )
}

const stops: { id: string; name: string; shape: LogoName }[] = [
  { id: 'krnell', name: 'KRNELL', shape: 'krnellMark' },
  ...products.map((p) => ({ id: p.id, name: p.name, shape: p.mark })),
]
const shapes = stops.map((s) => s.shape)
const CYCLE_MS = 9500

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
  const [section, heroVisible] = useInView<HTMLElement>()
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

  // The tuning panel on localhost can ask for a split.
  useEffect(() => {
    const split = () => setPulse((p) => p + 1)
    window.addEventListener('krnell:split', split)
    return () => window.removeEventListener('krnell:split', split)
  }, [])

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
    <section ref={section} className="pt-header relative isolate overflow-hidden lg:min-h-svh">
      <div
        className="pointer-events-none absolute inset-0 -z-20 bg-[radial-gradient(70%_42%_at_50%_30%,var(--fog),transparent_70%)] lg:bg-[radial-gradient(38%_55%_at_71%_50%,var(--fog),transparent_75%)]"
        aria-hidden="true"
      />

      {!reduced && (
        <div className="pointer-events-none absolute inset-0 -z-20" aria-hidden="true">
          <Suspense fallback={null}>
            <Beams
              color={themeColors[theme].glow}
              rotation={45}
              beamWidth={150}
              speed={0.55}
              brightness={theme === 'light' ? 1.1 : 1.3}
              glow={0.45}
              opacity={theme === 'light' ? 0.5 : 0.55}
              fade={0.5}
              lightMode={theme === 'light'}
              backgroundColor="transparent"
              mouseInteraction={false}
              paused={!heroVisible}
              dpr={1}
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
          {reduced ? <h1 className={heading}>{headline}</h1> : <ShuffledHeadline round={index + pulse * 100} />}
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
