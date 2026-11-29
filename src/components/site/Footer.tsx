import { createDrawable, createTimeline, stagger } from 'animejs'
import { ArrowUp } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { Link } from 'react-router'
import { GitHubIcon } from '@/components/brand/Logo'
import CircularText from '@/components/CircularText'
import { logoPaths } from '@/components/brand/paths'
import { site } from '@/config/site'
import { products, toolPath } from '@/data/products'
import { useReducedMotion, useSeen } from '@/lib/motion'
import { scrollToTop } from '@/lib/scroll'

const wordmark = logoPaths.krnellWordmark

type Item = { label: string; to?: string; href?: string }

const columns: { title: string; items: Item[] }[] = [
  {
    title: 'Tools',
    items: [...products.map((p) => ({ label: p.name, to: toolPath(p.id) })), { label: 'All tools', to: '/tools' }],
  },
  {
    title: 'KRNELL',
    items: [
      { label: 'Downloads', to: '/downloads' },
      { label: 'About', to: '/about' },
      { label: 'GitHub', href: site.githubProfile },
      { label: 'Source of this website', href: site.source },
    ],
  },
  {
    title: 'Legal',
    items: [
      { label: 'Licence', to: '/legal#license' },
      { label: 'Credit and attribution', to: '/legal#credit' },
      { label: 'Privacy', to: '/legal#privacy' },
      { label: 'Names and logos', to: '/legal#trademarks' },
    ],
  },
]

/** The KRNELL wordmark across the full width, outlined and then filled as it comes into view. */
function Signature() {
  const svg = useRef<SVGSVGElement>(null)
  const reduced = useReducedMotion()
  const [box, seen] = useSeen<HTMLDivElement>('0px 0px -10% 0px')

  useEffect(() => {
    const el = svg.current
    if (!el || !seen || reduced) return
    const timeline = createTimeline()
      .add(createDrawable(el.querySelectorAll('[data-line]')), { draw: ['0 0', '0 1'], opacity: [1, 1], duration: 1300, delay: stagger(45), ease: 'inOutQuart' })
      .add(el.querySelector('[data-fill]')!, { opacity: [0, 1], duration: 900, ease: 'outQuad' }, 900)
      .add(el.querySelectorAll('[data-line]'), { opacity: [1, 0.25], duration: 700 }, 1300)
    return () => {
      timeline.pause()
    }
  }, [seen, reduced])

  return (
    <div ref={box} className="shell" aria-hidden="true">
      <svg ref={svg} viewBox={wordmark.viewBox} className="block h-auto w-full overflow-visible text-foreground">
        <defs>
          <linearGradient id="signature-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="currentColor" stopOpacity="0.95" />
            <stop offset="1" stopColor="currentColor" stopOpacity="0.08" />
          </linearGradient>
        </defs>
        <path data-fill d={wordmark.d} fill="url(#signature-fill)" opacity={reduced ? 1 : 0} />
        {!reduced &&
          wordmark.d.split(/(?=M)/).map((d, i) => (
            <path key={i} data-line d={d} fill="none" stroke="currentColor" strokeWidth="1" vectorEffect="non-scaling-stroke" opacity="0" />
          ))}
      </svg>
    </div>
  )
}

export function Footer() {
  const reduced = useReducedMotion()
  return (
    <footer className="relative overflow-hidden border-t border-line">
      <div className="shell grid gap-14 pt-20 pb-14 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,2fr)]">
        <div>
          <p className="display max-w-[14ch] text-[clamp(1.875rem,3.6vw,3rem)]">Made in public, one tool at a time.</p>
          <p className="mt-4 max-w-[28rem] text-quiet">New tools and releases appear on GitHub first.</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <a href={site.githubProfile} target="_blank" rel="noreferrer" className="btn btn-solid cut">
              <GitHubIcon className="size-4" />
              Follow on GitHub
            </a>
            <a href={site.portfolio} target="_blank" rel="noreferrer" className="btn btn-line cut">
              Taqi’s portfolio
            </a>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3">
          {columns.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <h2 className="mb-4 text-sm font-bold">{col.title}</h2>
              <ul className="space-y-1 text-[0.9375rem]">
                {col.items.map((item) => (
                  <li key={item.label}>
                    {item.to ? (
                      <Link to={item.to} className="inline-flex min-h-9 items-center text-quiet transition-colors duration-150 hover:text-foreground">
                        {item.label}
                      </Link>
                    ) : (
                      <a
                        href={item.href}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex min-h-9 items-center text-quiet transition-colors duration-150 hover:text-foreground"
                      >
                        {item.label}
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
      </div>

      <Signature />

      <div className="shell flex flex-col gap-4 border-t border-line pt-6 pb-[calc(7rem+env(safe-area-inset-bottom))] text-xs text-quiet sm:flex-row sm:items-start sm:justify-between">
        <div className="max-w-[46rem] space-y-2 leading-relaxed">
          <p>
            © {new Date().getFullYear()} Taqi (KRNELL). The tools are free software under GPL-3.0; their names and logos are not
            covered by that licence.
          </p>
          <p>
            KRNELL is not affiliated with or endorsed by Apple, Microsoft, Google, Meta or any site named here. iPhone, iPad, iTunes and
            Apple Music are trademarks of Apple Inc.
          </p>
        </div>
        <button type="button" onClick={scrollToTop} aria-label="Back to top" className="-mt-2 shrink-0 self-end rounded-full text-foreground sm:self-auto">
          {reduced ? (
            <span className="inline-flex min-h-9 items-center gap-1.5 font-semibold">
              <ArrowUp className="size-3.5" aria-hidden="true" />
              Back to top
            </span>
          ) : (
            <span aria-hidden="true">
              <CircularText text="BACK TO TOP • BACK TO TOP • " size={88} fontSize={9} fontWeight={700} letterSpacing={1} spinDuration={18} onHover="speedUp" color="currentColor">
                <ArrowUp className="size-4" />
              </CircularText>
            </span>
          )}
        </button>
      </div>
    </footer>
  )
}
