import DecryptedText from '@/components/DecryptedText'
import ShinyText from '@/components/ShinyText'
import { useThemeColors } from '@/lib/theme'
import { repos } from '@/config/site'
import type { Product } from '@/data/products'
import { formatDate, useRelease, versionOf } from '@/lib/releases'
import { cn } from '@/lib/utils'

export function VersionBadge({ product, className }: { product: Product; className?: string }) {
  const { release } = useRelease(product.id)
  const colors = useThemeColors()
  return (
    <span data-version={product.id} className={cn('inline-flex flex-wrap items-center gap-2 text-sm tabular-nums', className)}>
      <span className="cut bg-raised px-2.5 py-1 font-semibold [--c:6px]">
        <DecryptedText
          key={release.tag_name}
          text={`Version ${versionOf(release)}`}
          animateOn="view"
          sequential
          speed={32}
          useOriginalCharsOnly
        />
      </span>
      {release.prerelease && <ShinyText text="Pre-release" color={colors.quiet} shineColor={colors.foreground} speed={2.8} className="font-medium" />}
    </span>
  )
}

export function ReleaseDetails({ product, className }: { product: Product; className?: string }) {
  const { release, source, problem } = useRelease(product.id)
  const repo = repos[product.id]
  return (
    <div className={cn('text-sm text-quiet', className)}>
      <p>Released {formatDate(release.published_at)}</p>
      <p className="mt-2 flex flex-wrap gap-x-5 gap-y-1">
        <a className="link text-foreground" href={repo.releases} target="_blank" rel="noreferrer">
          All releases
        </a>
        <a className="link text-foreground" href={repo.url} target="_blank" rel="noreferrer">
          Source code
        </a>
      </p>
      {problem && source !== 'live' && (
        <p className="mt-2" role="status">
          {problem === 'rate-limit' ? 'GitHub is limiting requests from your network.' : 'GitHub could not be reached.'} Showing the
          last version this page knows about.
        </p>
      )}
    </div>
  )
}
