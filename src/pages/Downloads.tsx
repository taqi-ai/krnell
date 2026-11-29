import { ChevronDown } from 'lucide-react'
import { lazy, Suspense, useEffect, useState } from 'react'
import { Link } from 'react-router'
import { Logo } from '@/components/brand/Logo'
import Changelog from '@/components/release/Changelog'
import { DownloadButton } from '@/components/release/DownloadButton'
import { VersionBadge } from '@/components/release/ReleaseMeta'
import { PageIntro } from '@/components/site/PageIntro'
import { repos } from '@/config/site'
import { products, toolPath, type Product } from '@/data/products'
import { checksumsOf, formatDate, formatSize, installerOf, portableOf, useRelease } from '@/lib/releases'
import { play } from '@/lib/sound'
import { useFinePointer } from '@/lib/motion'
import { useThemeColors } from '@/lib/theme'
import { cn } from '@/lib/utils'

const DotGrid = lazy(() => import('@/components/DotGrid'))

function Row({ product }: { product: Product }) {
  const { release } = useRelease(product.id)
  const [open, setOpen] = useState(false)
  const files = [installerOf(release), portableOf(release), checksumsOf(release)].filter((a) => !!a)
  const repo = repos[product.id]

  return (
    <li className="frame cut">
      <div className="frame-in cut p-5 sm:p-8">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_auto] lg:items-start">
          <div className="flex gap-4">
            <Logo name={product.mark} className="size-10 shrink-0 text-glow" />
            <div className="min-w-0">
              <h2>
                <Logo name={product.wordmark} title={product.name} className="h-5 w-auto" />
              </h2>
              <p className="mt-2 text-[0.9375rem] text-quiet">{product.tagline}</p>
              <Link to={toolPath(product.id)} className="link mt-3 inline-block text-sm font-semibold">
                About {product.name}
              </Link>
            </div>
          </div>

          <div className="min-w-0">
            <VersionBadge product={product} />
            <p className="mt-2 text-sm text-quiet">Released {formatDate(release.published_at)}</p>
            <ul className="mt-4 space-y-1.5 text-sm">
              {files.map((f) => (
                <li key={f.name} className="flex justify-between gap-4 border-b border-line pb-1.5">
                  <a className="link min-w-0 truncate" href={f.browser_download_url}>
                    {f.name}
                  </a>
                  <span className="shrink-0 text-quiet tabular-nums">{f.size < 10_000 ? `${f.size} B` : formatSize(f.size)}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row lg:flex-col">
            <DownloadButton product={product} className="w-full justify-start" />
            <DownloadButton product={product} kind="portable" variant="line" className="w-full justify-start" />
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-line pt-4 text-sm">
          <button
            type="button"
            aria-expanded={open}
            aria-controls={`notes-${product.id}`}
            onClick={() => {
              play('whoosh')
              setOpen((o) => !o)
            }}
            className="inline-flex min-h-10 items-center gap-1.5 font-semibold"
          >
            Release notes
            <ChevronDown className={cn('size-4 transition-transform duration-200', open && 'rotate-180')} aria-hidden="true" />
          </button>
          <a className="link text-quiet" href={repo.releases} target="_blank" rel="noreferrer">
            Earlier releases
          </a>
          <Link className="link text-quiet" to={`${toolPath(product.id)}#verify`}>
            Check a download
          </Link>
        </div>
        <div
          id={`notes-${product.id}`}
          className={cn('grid transition-[grid-template-rows] duration-300 ease-out', open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]')}
        >
          <div className="overflow-hidden" inert={!open}>
            <div className="pt-6">
              <Changelog release={release} />
            </div>
          </div>
        </div>
      </div>
    </li>
  )
}

export default function Downloads() {
  useEffect(() => {
    document.title = 'Downloads | KRNELL'
  }, [])
  const isWindows = /Windows/.test(navigator.userAgent)
  const colors = useThemeColors()
  const fine = useFinePointer()

  return (
    <div className="pt-header pb-24">
      <PageIntro
        title="Downloads"
        backdrop={
          <Suspense fallback={null}>
            <DotGrid
              dotSize={3}
              gap={22}
              baseColor={colors.dots}
              activeColor={colors.glow}
              proximity={140}
              shockRadius={260}
              shockStrength={3}
              mouseInteraction={fine}
              clickShock={fine}
              dpr={1.5}
            />
          </Suspense>
        }
      >
        <p>
          Every file comes straight from the tool’s GitHub release. KRNELL does not host, change or repackage them.
          {!isWindows && ' The tools run on Windows 10 and 11, 64-bit.'}
        </p>
      </PageIntro>

      <ul className="shell flex flex-col gap-5">
        {products.map((p) => (
          <Row key={p.id} product={p} />
        ))}
      </ul>

      <section className="shell mt-16 grid gap-8 border-t border-line pt-12 md:grid-cols-2">
        <div>
          <h2 className="wide text-xl">Installer or portable</h2>
          <p className="mt-3 text-[0.9375rem] text-quiet">
            The installer adds a Start menu entry and an uninstaller, and needs no administrator rights. The portable zip runs from any
            folder or USB stick without installing.
          </p>
        </div>
        <div>
          <h2 className="wide text-xl">If Windows warns you</h2>
          <p className="mt-3 text-[0.9375rem] text-quiet">
            The files are not code-signed yet, so SmartScreen may say the publisher is unknown. Compare the file’s SHA-256 with the one
            on the tool’s page, then choose More info and Run anyway.
          </p>
        </div>
      </section>
    </div>
  )
}
