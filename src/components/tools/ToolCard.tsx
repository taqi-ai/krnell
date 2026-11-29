import { Link } from 'react-router'
import { Logo } from '@/components/brand/Logo'
import { Glare } from '@/components/site/Glare'
import Magnet from '@/components/Magnet'
import { DownloadButton } from '@/components/release/DownloadButton'
import { VersionBadge } from '@/components/release/ReleaseMeta'
import SpotlightCard from '@/components/SpotlightCard'
import { repos, site } from '@/config/site'
import { toolPath, type Product } from '@/data/products'
import { useFinePointer } from '@/lib/motion'
import { play } from '@/lib/sound'
import { themeColors, useTheme } from '@/lib/theme'

/** A tool in the catalogue: a spotlight that follows the pointer and a slight tilt. */
export function ToolCard({ product }: { product: Product }) {
  const fine = useFinePointer()
  const repo = repos[product.id]
  const theme = useTheme()
  return (
    <div
      data-card
      data-reveal="pending"
      className="h-full"
     
      onPointerEnter={(e) => e.pointerType === 'mouse' && play(product.id)}
    >
      <Magnet padding={0} tilt={5} magnetStrength={14} maxOffset={5} disabled={!fine} wrapperClassName="!block h-full" innerClassName="h-full">
        <div className="frame cut h-full transition-colors duration-300 hover:bg-glow/70">
          <SpotlightCard
            spotlightColor={themeColors[theme].glow} theme={theme}
            intensity={0.2}
            spotlightSize={280}
            className="frame-in cut flex! flex-col gap-4 rounded-none! p-6! shadow-none!"
          >
            <div className="flex items-start justify-between gap-4">
              <Logo name={product.mark} className="h-10 w-auto text-glow" />
              <VersionBadge product={product} className="justify-end" />
            </div>
            <div>
              <h2>
                <Logo name={product.wordmark} title={product.name} className="h-5 w-auto" />
              </h2>
              <p className="mt-2 text-sm text-quiet">{product.category}</p>
            </div>
            <p className="flex-1 text-[0.9375rem]">{product.tagline}</p>
            <DownloadButton product={product} variant="line" magnetic={false} className="w-full justify-start" />
            <p className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
              <Link to={toolPath(product.id)} className="link font-semibold" aria-label={`${product.name} details`}>
                Details
              </Link>
              <a className="link text-quiet" href={repo.releases} target="_blank" rel="noreferrer" aria-label={`${product.name} releases on GitHub`}>
                Releases
              </a>
              <a className="link text-quiet" href={repo.url} target="_blank" rel="noreferrer" aria-label={`${product.name} source code on GitHub`}>
                Source
              </a>
            </p>
          </SpotlightCard>
        </div>
      </Magnet>
    </div>
  )
}

/** The open slot at the end of the catalogue. */
export function NextToolCard() {
  return (
    <div data-card data-reveal="pending" className="h-full">
      <a
        href={site.githubProfile}
        target="_blank"
        rel="noreferrer"
        className="group cut block h-full min-h-64 border border-dashed border-foreground/20 transition-colors duration-200 [--c:22px] hover:border-foreground/50 focus-visible:-outline-offset-4"
      >
        <Glare className="h-full">
        <div className="flex h-full flex-col justify-between gap-6 p-6">
        <Logo name="krnellMark" className="h-10 w-auto opacity-40 transition-opacity duration-200 group-hover:opacity-80" />
        <div>
          <h2 className="wide text-xl">The next tool</h2>
          <p className="mt-2 text-[0.9375rem] text-quiet">
            More are in the works. Follow KRNELL on GitHub to see new tools and releases as they ship.
          </p>
          <p className="mt-4 text-sm font-semibold">Follow on GitHub</p>
        </div>
        </div>
        </Glare>
      </a>
    </div>
  )
}
