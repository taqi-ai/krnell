import { createTimeline, createDrawable, type Timeline } from 'animejs'
import { useEffect, useRef, useState } from 'react'
import Magnet from '@/components/Magnet'
import { repos } from '@/config/site'
import type { Product } from '@/data/products'
import { prefersReducedMotion, useFinePointer } from '@/lib/motion'
import { formatSize, installerOf, portableOf, useRelease } from '@/lib/releases'
import { play } from '@/lib/sound'
import { cn } from '@/lib/utils'

interface Props {
  product: Product
  kind?: 'installer' | 'portable'
  variant?: 'solid' | 'line'
  magnetic?: boolean
  className?: string
}

/**
 * A plain link to the asset on GitHub, so the browser downloads straight from GitHub.
 * The animation confirms the click. A web page cannot see download progress, so it
 * does not pretend to.
 */
export function DownloadButton({ product, kind = 'installer', variant = 'solid', magnetic = true, className }: Props) {
  const { release } = useRelease(product.id)
  const asset = kind === 'installer' ? installerOf(release) : portableOf(release)
  const fine = useFinePointer()
  const [started, setStarted] = useState(false)
  const root = useRef<HTMLAnchorElement>(null)
  const timeline = useRef<Timeline>(null)
  const timer = useRef<number>(undefined)

  useEffect(
    () => () => {
      window.clearTimeout(timer.current)
      timeline.current?.revert()
    },
    [],
  )

  const confirm = () => {
    play('chime')
    setStarted(true)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => {
      timeline.current?.revert()
      setStarted(false)
    }, 3600)

    const el = root.current
    if (!el || prefersReducedMotion()) return
    timeline.current?.revert()
    const check = el.querySelector<SVGPathElement>('[data-check]')!
    timeline.current = createTimeline({ defaults: { ease: 'outExpo' } })
      .add(el.querySelector('[data-sweep]')!, { scaleX: [0, 1], opacity: [1, 1], duration: 900, ease: 'inOutQuart' })
      .add(el.querySelector('[data-arrow]')!, { translateY: [0, 14], opacity: [1, 0], duration: 260, ease: 'inQuad' }, 0)
      .add(createDrawable(check), { draw: ['0 0', '0 1'], opacity: [1, 1], duration: 460 }, 420)
      .add(el.querySelector('[data-sweep]')!, { opacity: 0, duration: 500 }, 1100)
  }

  const label = kind === 'installer' ? `Download ${product.name}` : 'Portable zip'
  const href = asset?.browser_download_url ?? repos[product.id].releases

  const link = (
    <a
      ref={root}
      href={href}
      onClick={asset ? confirm : undefined}
      data-download={`${product.id}-${kind}`}
      className={cn('btn cut overflow-hidden', variant === 'solid' ? 'btn-solid' : 'btn-line', className)}
    >
      <span data-sweep className="absolute inset-0 -z-10 origin-left scale-x-0 bg-glow opacity-0" aria-hidden="true" />
      <svg viewBox="0 0 20 20" className="size-[1.125rem] shrink-0 overflow-hidden" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
        <path data-arrow d="M10 3v10M5 8.5l5 5 5-5M4 17h12" className={cn(started && 'motion-reduce:hidden')} />
        <path data-check d="M3 10.5 8 15.5 17 5" opacity="0" className={cn(started && 'motion-reduce:opacity-100')} />
      </svg>
      <span className="flex flex-col items-start" aria-live="polite">
        <span>{!asset ? `${product.name} on GitHub` : started ? 'Sent to your browser' : label}</span>
        {asset && (
          <span className="text-[0.75rem] leading-tight font-medium tabular-nums opacity-70">
            {started ? 'Downloading from GitHub' : `${kind === 'installer' ? 'Windows installer' : 'No install'}, ${formatSize(asset.size)}`}
          </span>
        )}
      </span>
    </a>
  )

  return magnetic ? (
    <Magnet padding={40} magnetStrength={5} maxOffset={8} wrapperClassName="max-w-full" disabled={!fine}>
      {link}
    </Magnet>
  ) : (
    link
  )
}
