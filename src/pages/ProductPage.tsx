import { animate, createDrawable, stagger } from 'animejs'
import { ChevronLeft } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { Logo } from '@/components/brand/Logo'
import { logoPaths } from '@/components/brand/paths'
import CountUp from '@/components/CountUp'
import { ProductPreview } from '@/components/previews'
import Changelog from '@/components/release/Changelog'
import { DownloadButton } from '@/components/release/DownloadButton'
import { ReleaseDetails, VersionBadge } from '@/components/release/ReleaseMeta'
import { CopyButton } from '@/components/site/CopyButton'
import SpotlightCard from '@/components/SpotlightCard'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { repos } from '@/config/site'
import { products, toolPath, type Product } from '@/data/products'
import { prefersReducedMotion } from '@/lib/motion'
import { checksumsOf, installerOf, portableOf, useRelease } from '@/lib/releases'
import { play } from '@/lib/sound'
import { themeColors, useTheme } from '@/lib/theme'

function DrawnMark({ product }: { product: Product }) {
  const svg = useRef<SVGSVGElement>(null)
  const mark = logoPaths[product.mark]

  useEffect(() => {
    const el = svg.current
    if (!el || prefersReducedMotion()) return
    const lines = createDrawable(el.querySelectorAll('[data-line]'))
    const a = animate(lines, { draw: ['0 0', '0 1', '1 1'], delay: stagger(120), duration: 1500, ease: 'inOutQuart' })
    const b = animate(el.querySelector('[data-fill]')!, { opacity: [0, 1], delay: 620, duration: 520, ease: 'outQuad' })
    return () => {
      a.revert()
      b.revert()
    }
  }, [product.id])

  return (
    <svg ref={svg} viewBox={mark.viewBox} className="h-16 w-auto overflow-visible text-glow sm:h-24" aria-hidden="true">
      <path data-fill d={mark.d} fill="currentColor" />
      {mark.d.split(/(?=M)/).map((d, i) => (
        <path key={i} data-line d={d} fill="none" stroke="currentColor" strokeWidth="1.5" vectorEffect="non-scaling-stroke" className="motion-reduce:hidden" />
      ))}
    </svg>
  )
}

function Verify({ product }: { product: Product }) {
  const { release } = useRelease(product.id)
  const files = [installerOf(release), portableOf(release)].filter((a) => !!a)
  const sums = checksumsOf(release)
  return (
    <div className="max-w-[46rem]">
      <p className="text-quiet">
        The files are not code-signed yet, so Windows SmartScreen may warn you. Check the file first, then choose{' '}
        <strong className="text-foreground">More info</strong> and <strong className="text-foreground">Run anyway</strong>.
      </p>
      {files.map((file) => {
        const hash = file.digest?.replace(/^sha256:/, '')
        return (
          <div key={file.name} className="mt-8">
            <h3 className="wide text-lg [overflow-wrap:anywhere]">{file.name}</h3>
            <p className="mt-3 text-sm text-quiet">Run this in PowerShell, in the folder that holds the file:</p>
            <pre className="mt-2 bg-panel p-4 font-mono text-[0.8125rem] whitespace-pre-wrap [overflow-wrap:anywhere]">
              <code>{`Get-FileHash .\\${file.name} -Algorithm SHA256`}</code>
            </pre>
            {hash ? (
              <>
                <p className="mt-4 text-sm text-quiet">The result should match the SHA-256 that GitHub reports:</p>
                <pre data-digest className="mt-2 bg-panel p-4 font-mono text-[0.8125rem] whitespace-pre-wrap [overflow-wrap:anywhere]">
                  <code>{hash}</code>
                </pre>
                <CopyButton text={hash} label="Copy SHA-256" className="mt-3" />
              </>
            ) : (
              <p className="mt-4 text-sm text-quiet">Compare the result with the checksum file in the release.</p>
            )}
          </div>
        )
      })}
      {sums && (
        <p className="mt-8 text-sm">
          <a className="link" href={sums.browser_download_url}>
            Download {sums.name}
          </a>
        </p>
      )}
    </div>
  )
}

const tabs = [
  { id: 'features', label: 'Features' },
  { id: 'requirements', label: 'Requirements and limits' },
  { id: 'notes', label: 'Release notes' },
  { id: 'verify', label: 'Check your download' },
]

export default function ProductPage({ product }: { product: Product }) {
  const { release, loading } = useRelease(product.id)
  const theme = useTheme()
  const { hash } = useLocation()
  const installer = installerOf(release)
  const [tab, setTab] = useState(() => (hash === '#verify' ? 'verify' : 'features'))
  const others = products.filter((p) => p.id !== product.id)
  const repo = repos[product.id]

  useEffect(() => {
    document.title = `${product.name} by KRNELL`
    play(product.id)
  }, [product])

  useEffect(() => {
    if (hash === '#verify') setTab('verify')
  }, [hash])

  return (
    <div className="pt-header relative isolate pb-24">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[48rem] bg-[radial-gradient(65%_60%_at_70%_0%,color-mix(in_oklab,var(--glow)_26%,transparent),transparent)]"
        aria-hidden="true"
      />

      <div className="shell pt-8 sm:pt-12">
        <Link to="/tools" className="inline-flex min-h-10 items-center gap-1 text-sm text-quiet transition-colors hover:text-foreground">
          <ChevronLeft className="size-4" aria-hidden="true" />
          All tools
        </Link>

        <div className="mt-6 grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-12">
          <div className="flex min-w-0 flex-col items-start gap-6">
            <DrawnMark key={product.id} product={product} />
            <div>
              <h1>
                <Logo name={product.wordmark} title={product.name} className="h-9 w-auto sm:h-12" />
              </h1>
              <p className="mt-3 text-sm text-quiet">{product.category}</p>
            </div>
            <p className="wide max-w-[24ch] text-2xl leading-tight sm:text-3xl">{product.tagline}</p>
            <p className="max-w-[34rem] text-quiet">{product.summary}</p>
            <VersionBadge product={product} />
            <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:flex-wrap">
              <DownloadButton product={product} className="w-full justify-start sm:w-auto" />
              <DownloadButton product={product} kind="portable" variant="line" className="w-full justify-start sm:w-auto" />
            </div>
            <ReleaseDetails product={product} />
          </div>
          <div className="frame cut min-w-0">
            <div className="frame-in cut p-3 sm:p-5">
              <ProductPreview id={product.id} />
            </div>
          </div>
        </div>

        {installer && (
          <dl className="mt-16 grid grid-cols-2 gap-6 border-y border-line py-8 md:grid-cols-4">
            {[
              {
                term: 'Installer size',
                value: (
                  <>
                    <CountUp to={Number((installer.size / 1_048_576).toFixed(1))} decimals={1} duration={1.2} /> MB
                  </>
                ),
              },
              { term: 'Price', value: 'Free' },
              { term: 'Licence', value: 'GPL-3.0' },
              { term: 'System', value: 'Windows 10, 11' },
            ].map((fact) => (
              <div key={fact.term}>
                <dt className="text-sm text-quiet">{fact.term}</dt>
                <dd className="display mt-2 text-xl tabular-nums sm:text-3xl">{fact.value}</dd>
              </div>
            ))}
          </dl>
        )}

        <Tabs
          id="verify"
          value={tab}
          onValueChange={(v) => {
            play('whoosh')
            setTab(v)
          }}
          className="mt-14 gap-10"
        >
          <TabsList
            variant="line"
            className="no-scrollbar -mx-[var(--gutter)] h-auto w-auto justify-start gap-x-2 overflow-x-auto px-[var(--gutter)] group-data-horizontal/tabs:h-auto sm:mx-0 sm:w-full sm:px-0"
          >
            {tabs.map((t) => (
              <TabsTrigger key={t.id} value={t.id} className="wide h-11 flex-none px-3 text-base after:bg-glow">
                {t.label}
              </TabsTrigger>
            ))}
          </TabsList>

          <TabsContent value="features" className="animate-in fade-in-0 slide-in-from-bottom-2 duration-300">
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {product.features.map((f) => (
                <li key={f.title}>
                  <SpotlightCard spotlightColor={themeColors[theme].glow} theme={theme} intensity={0.18} className="cut h-full rounded-none! p-6!">
                    <h3 className="wide text-lg">{f.title}</h3>
                    <p className="mt-2 text-[0.9375rem] text-quiet">{f.body}</p>
                  </SpotlightCard>
                </li>
              ))}
            </ul>
            {release.prerelease && (
              <p className="mt-6 text-sm text-quiet">
                {product.name} is in pre-release, so this list will grow. Follow the{' '}
                <a className="link text-foreground" href={repo.releases} target="_blank" rel="noreferrer">
                  releases on GitHub
                </a>{' '}
                to see what lands next.
              </p>
            )}
          </TabsContent>

          <TabsContent value="requirements" className="animate-in fade-in-0 slide-in-from-bottom-2 duration-300">
            <div className="grid gap-12 lg:grid-cols-2">
              <div>
                <h3 className="wide text-xl">What you need</h3>
                <dl className="mt-5">
                  {product.requirements.map((r) => (
                    <div key={r.label} className="grid gap-1 border-t border-line py-3 sm:grid-cols-[11rem_1fr]">
                      <dt className="text-sm text-quiet">{r.label}</dt>
                      <dd className="text-[0.9375rem]">{r.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
              <div>
                <h3 className="wide text-xl">Good to know</h3>
                <ul className="mt-5">
                  {product.limits.map((line) => (
                    <li key={line} className="border-t border-line py-3 text-[0.9375rem]">
                      {line}
                    </li>
                  ))}
                </ul>
                <a className="link mt-4 inline-block text-sm" href={repo.readme} target="_blank" rel="noreferrer">
                  Full documentation on GitHub
                </a>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="notes" className="animate-in fade-in-0 slide-in-from-bottom-2 duration-300">
            {loading && <p className="mb-4 text-sm text-quiet">Checking GitHub for newer notes</p>}
            <Changelog release={release} />
          </TabsContent>

          <TabsContent value="verify" className="animate-in fade-in-0 slide-in-from-bottom-2 duration-300">
            <Verify product={product} />
          </TabsContent>
        </Tabs>

        <p className="mt-16 border-t border-line pt-6 text-sm text-quiet">
          {product.name} is free software under GPL-3.0. Building on it or sharing it?{' '}
          <Link to="/legal#credit" className="link text-foreground">
            See the licence and credit terms
          </Link>
          .
        </p>

        {others.length > 0 && (
          <nav aria-label="Other tools" className="mt-16">
            <h2 className="mb-4 text-sm text-quiet">More from KRNELL</h2>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {others.map((p) => (
                <Link
                  key={p.id}
                  to={toolPath(p.id)}
                 
                  className="group cut flex items-center gap-5 bg-panel p-5 transition-colors duration-200 [--c:16px] hover:bg-raised focus-visible:-outline-offset-4 sm:p-6"
                >
                  <Logo name={p.mark} className="size-10 shrink-0 text-glow transition-transform duration-200 ease-out group-hover:scale-110" />
                  <span className="min-w-0">
                    <Logo name={p.wordmark} title={p.name} className="h-4 w-auto" />
                    <span className="mt-2 block text-sm text-quiet">{p.tagline}</span>
                  </span>
                </Link>
              ))}
            </div>
          </nav>
        )}
      </div>
    </div>
  )
}
