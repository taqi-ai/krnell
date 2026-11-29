import { animate, morphTo } from 'animejs'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { Logo } from '@/components/brand/Logo'
import { ProductPreview } from '@/components/previews'
import { DownloadButton } from '@/components/release/DownloadButton'
import { ReleaseDetails, VersionBadge } from '@/components/release/ReleaseMeta'
import { ProximityTitle } from '@/components/site/ProximityTitle'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import type { ProductId } from '@/config/site'
import { products, toolPath, type Product } from '@/data/products'
import { prefersReducedMotion, useReducedMotion, useSeen, useWideScreen } from '@/lib/motion'
import { play } from '@/lib/sound'
import { cn } from '@/lib/utils'
import { themeColors, useTheme } from '@/lib/theme'

const LightRays = lazy(() => import('@/components/LightRays'))

// The plate behind each large mark. Every shape has the same number of corners so they
// morph into one another. A new tool without its own plate uses the first one.
const plates: Partial<Record<ProductId, string>> = {
  relay: 'M48 0 L200 0 L200 100 L200 152 L152 200 L0 200 L0 100 L0 48 Z',
  atlas: 'M0 0 L128 0 L200 72 L200 200 L200 200 L72 200 L0 200 L0 0 Z',
  inlet: 'M24 24 L176 24 L176 24 L176 128 L100 200 L24 128 L24 24 L24 24 Z',
}
const plateOf = (id: ProductId) => plates[id] ?? plates.relay!

function Plate({ active }: { active: Product }) {
  const path = useRef<SVGPathElement>(null)
  const targets = useRef<Partial<Record<ProductId, SVGPathElement | null>>>({})
  const [first] = useState(() => plateOf(active.id))

  useEffect(() => {
    const el = path.current
    const target = targets.current[active.id]
    if (!el || !target) return
    if (prefersReducedMotion()) {
      el.setAttribute('d', plateOf(active.id))
      return
    }
    const a = animate(el, { d: morphTo(target), duration: 620, ease: 'inOutQuart' })
    return () => {
      a.pause()
    }
  }, [active.id])

  return (
    <div className="relative aspect-square w-24 shrink-0 sm:w-28 lg:w-32">
      <svg viewBox="0 0 200 200" className="absolute inset-0" aria-hidden="true">
        <defs>
          {products.map((p) => (
            <path
              key={p.id}
              d={plateOf(p.id)}
              ref={(el) => {
                targets.current[p.id] = el
              }}
            />
          ))}
        </defs>
        <path ref={path} d={first} className="fill-glow" />
      </svg>
      <Logo name={active.mark} className="absolute inset-[26%] size-[48%] text-background" />
    </div>
  )
}

export function Showcase() {
  const [id, setId] = useState<ProductId>(products[0]!.id)
  const active = products.find((p) => p.id === id)!
  const reduced = useReducedMotion()
  const theme = useTheme()
  const wide = useWideScreen()
  const [stageRef, stageSeen] = useSeen<HTMLDivElement>('200px')
  const isWindows = /Windows/.test(navigator.userAgent)

  return (
    <section
      id="showcase"
      className="relative isolate overflow-hidden py-20 transition-[--glow] duration-500 sm:py-28"
     
    >
      <div ref={stageRef} className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[56rem]" aria-hidden="true">
        <div className="absolute inset-0 bg-[radial-gradient(60%_55%_at_50%_0%,color-mix(in_oklab,var(--glow)_24%,transparent),transparent)]" />
        {stageSeen && wide && !reduced && (
          <Suspense fallback={null}>
            <LightRays
              raysOrigin="top-center"
              raysColor={themeColors[theme].glow}
              lightMode={theme === 'light'}
              raysSpeed={0.6}
              lightSpread={0.9}
              rayLength={1.6}
              intensity={0.75}
              opacity={0.4}
              followMouse
              mouseInfluence={0.1}
              maxDevicePixelRatio={1}
            />
          </Suspense>
        )}
      </div>

      <div className="shell">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <h2 className="display text-[clamp(2.25rem,6vw,4.5rem)]">
              <ProximityTitle text="Take a look inside" />
            </h2>
            <p className="mt-4 max-w-[36rem] text-quiet">
              Pick a tool to see it at work. Every download comes straight from its GitHub release.
              {!isWindows && ' The tools run on Windows 10 and 11.'}
            </p>
          </div>
          <Link to="/tools" className="btn btn-line cut">
            All tools
          </Link>
        </div>

        <Tabs
          value={id}
          onValueChange={(v) => {
            play(v as ProductId)
            setId(v as ProductId)
          }}
          className="mt-10 gap-4"
        >
          <TabsList className="no-scrollbar -mx-[var(--gutter)] flex h-auto w-auto justify-start gap-2 overflow-x-auto bg-transparent px-[var(--gutter)] py-0 group-data-horizontal/tabs:h-auto sm:mx-0 sm:px-0">
            {products.map((p) => (
              <TabsTrigger
                key={p.id}
                value={p.id}
                data-sound="own"
                className="cut h-12 flex-none gap-2.5 rounded-none! border-0 bg-raised px-5 text-foreground! [--c:9px] data-active:bg-foreground! data-active:text-background! sm:px-6 dark:data-active:bg-foreground!"
              >
                <Logo name={p.mark} className="size-4! text-current" />
                <span className="wide">{p.name}</span>
              </TabsTrigger>
            ))}
          </TabsList>

          <div className="frame cut [--c:28px]">
            <div className="frame-in cut grid [--c:27.6px]">
              {/* Every panel shares one grid cell, so the stage keeps its height while switching. */}
              {products.map((p) => (
                <TabsContent
                  key={p.id}
                  value={p.id}
                  forceMount
                  inert={p.id !== id}
                  className={cn(
                    '[grid-area:1/1] grid items-start gap-8 p-3 transition-[opacity,visibility] duration-300 ease-out sm:p-6 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)] lg:p-8',
                    p.id !== id && 'invisible opacity-0',
                  )}
                >
                  <div className="min-w-0">
                    <ProductPreview id={p.id} active={p.id === id} />
                  </div>
                  <div className="flex min-w-0 flex-col gap-5 px-1 pb-2 sm:px-0">
                    <div className="flex items-center gap-5">
                      {p.id === id ? <Plate active={active} /> : <div className="aspect-square w-24 sm:w-28 lg:w-32" />}
                      <div className="min-w-0">
                        <h3>
                          <Logo name={p.wordmark} title={p.name} className="h-6 w-auto sm:h-7" />
                        </h3>
                        <p className="mt-2 text-sm text-quiet">{p.category}</p>
                      </div>
                    </div>
                    <p className="text-lg leading-snug font-semibold">{p.tagline}</p>
                    <VersionBadge product={p} />
                    <ul className="space-y-2 text-sm text-quiet">
                      {p.promises.map((line) => (
                        <li key={line} className="flex gap-3">
                          <span className="mt-[0.45em] size-1.5 shrink-0 rotate-45 bg-glow" aria-hidden="true" />
                          {line}
                        </li>
                      ))}
                    </ul>
                    <div className="flex flex-wrap gap-3">
                      <DownloadButton product={p} />
                      <Link to={toolPath(p.id)} className="btn btn-line cut min-h-[3.25rem]">
                        More about {p.name}
                      </Link>
                    </div>
                    <ReleaseDetails product={p} />
                  </div>
                </TabsContent>
              ))}
            </div>
          </div>
        </Tabs>
      </div>
    </section>
  )
}
