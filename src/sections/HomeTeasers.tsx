import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router'
import { Glare } from '@/components/site/Glare'

const teasers = [
  {
    to: '/about',
    title: 'Made by one developer',
    body: 'KRNELL is where Taqi publishes useful, honest software. Every tool is built in public, with its source on GitHub.',
    link: 'About KRNELL',
  },
  {
    to: '/downloads',
    title: 'Straight from GitHub',
    body: 'Each download comes from the tool’s own GitHub release, with its version, size and checksum shown.',
    link: 'Downloads',
  },
  {
    to: '/legal',
    title: 'Free to use, open to build on',
    body: 'Use any tool without paying or signing up. Sharing or building on one comes with the GPL-3.0 licence and a short credit line.',
    link: 'Licence and terms',
  },
]

export function HomeTeasers() {
  return (
    <section aria-label="More about KRNELL" className="py-20 sm:py-28">
      <ul className="shell grid gap-4 md:grid-cols-3">
        {teasers.map((t) => (
          <li key={t.to}>
            <Link
              to={t.to}
              className="group cut block h-full bg-panel transition-colors duration-200 [--c:18px] hover:bg-raised focus-visible:-outline-offset-4"
            >
              <Glare className="h-full">
              <div className="flex h-full flex-col gap-3 p-6 sm:p-8">
              <h2 className="wide text-xl">{t.title}</h2>
              <p className="flex-1 text-[0.9375rem] text-quiet">{t.body}</p>
              <span className="mt-2 inline-flex items-center gap-2 text-sm font-semibold">
                {t.link}
                <ArrowRight className="size-4 transition-transform duration-200 ease-out group-hover:translate-x-1" aria-hidden="true" />
              </span>
              </div>
              </Glare>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
