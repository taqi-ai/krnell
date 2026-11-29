import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router'
import { Logo } from '@/components/brand/Logo'
import ShinyText from '@/components/ShinyText'
import { useThemeColors } from '@/lib/theme'
import { site } from '@/config/site'
import { products, toolPath, type Product } from '@/data/products'
import { formatShortDate, useRelease, versionOf } from '@/lib/releases'
import { play } from '@/lib/sound'

function RailItem({ product }: { product: Product }) {
  const { release } = useRelease(product.id)
  const colors = useThemeColors()
  return (
    <Link
      to={toolPath(product.id)}
      data-sound="own"
      onPointerEnter={(e) => e.pointerType === 'mouse' && play(product.id)}
      className="group cut relative flex h-full min-w-[16rem] snap-start items-center gap-3 bg-panel p-4 transition-colors duration-200 [--c:12px] before:absolute before:inset-x-0 before:top-0 before:h-px before:origin-left before:scale-x-0 before:bg-foreground before:transition-transform before:duration-300 hover:bg-raised hover:before:scale-x-100 focus-visible:-outline-offset-4 sm:min-w-0"
    >
      <Logo name={product.mark} className="size-8 shrink-0 transition-transform duration-300 ease-out group-hover:-translate-y-0.5" />
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline gap-2">
          <span className="wide">{product.name}</span>
          {release.prerelease && <ShinyText text="Pre-release" color={colors.quiet} shineColor={colors.foreground} speed={2.8} className="text-xs font-medium" />}
        </span>
        <span className="block truncate text-xs text-quiet tabular-nums">
          Version {versionOf(release)}, {formatShortDate(release.published_at)}
        </span>
      </span>
      <ChevronRight className="size-4 shrink-0 text-quiet transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
    </Link>
  )
}

export function ReleaseRail() {
  return (
    <section aria-labelledby="latest-releases" className="shell pb-8">
      <div className="mb-3 flex items-baseline justify-between gap-4">
        <h2 id="latest-releases" className="text-sm text-quiet">
          Latest releases
        </h2>
        <Link to="/downloads" className="link inline-flex min-h-10 items-center text-sm">
          All downloads
        </Link>
      </div>
      <ul className="no-scrollbar -mx-[var(--gutter)] flex snap-x gap-3 overflow-x-auto px-[var(--gutter)] pb-1 sm:mx-0 sm:grid sm:grid-cols-[repeat(auto-fit,minmax(15rem,1fr))] sm:overflow-visible sm:px-0">
        {products.map((p) => (
          <li key={p.id}>
            <RailItem product={p} />
          </li>
        ))}
        <li>
          <a
            href={site.githubProfile}
            target="_blank"
            rel="noreferrer"
            className="cut flex h-full min-w-[16rem] snap-start flex-col justify-center gap-0.5 border border-dashed border-foreground/20 p-4 text-sm transition-colors duration-200 [--c:12px] hover:border-foreground/50 sm:min-w-0"
          >
            <span className="font-semibold">More tools are on the way</span>
            <span className="text-xs text-quiet">Follow on GitHub to hear first</span>
          </a>
        </li>
      </ul>
    </section>
  )
}
