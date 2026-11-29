import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { Logo } from '@/components/brand/Logo'
import { CreditSnippet } from '@/components/site/CreditSnippet'
import { repos, site, type ProductId } from '@/config/site'
import { products } from '@/data/products'
import { cn } from '@/lib/utils'

const UPDATED = '29 November 2026'

const sections = [
  { id: 'use', title: 'Using the software' },
  { id: 'license', title: 'The licence' },
  { id: 'credit', title: 'Credit when you build on it' },
  { id: 'trademarks', title: 'Names and logos' },
  { id: 'third-party', title: 'Other people’s work' },
  { id: 'privacy', title: 'Privacy' },
  { id: 'warranty', title: 'No warranty' },
  { id: 'responsibility', title: 'Using the tools responsibly' },
  { id: 'contact', title: 'Contact' },
]

function useActiveSection() {
  const [active, setActive] = useState(sections[0]!.id)
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        const hit = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0]
        if (hit) setActive(hit.target.id)
      },
      { rootMargin: '-20% 0px -70% 0px' },
    )
    sections.forEach((s) => {
      const el = document.getElementById(s.id)
      if (el) io.observe(el)
    })
    return () => io.disconnect()
  }, [])
  return active
}

function CreditPicker() {
  const [id, setId] = useState<ProductId>(products[0]!.id)
  const product = products.find((p) => p.id === id)!
  return (
    <div className="not-prose mt-6 bg-panel p-4 sm:p-5">
      <div role="group" aria-label="Tool to credit" className="mb-4 flex flex-wrap gap-2">
        {products.map((p) => (
          <button
            key={p.id}
            type="button"
            aria-pressed={p.id === id}
            onClick={() => setId(p.id)}
            className={cn('btn cut min-h-10 gap-2 px-3.5 text-sm [--c:7px]', p.id === id ? 'btn-solid' : 'btn-line')}
          >
            <Logo name={p.mark} className="size-3.5" />
            {p.name}
          </button>
        ))}
      </div>
      <CreditSnippet product={product} />
    </div>
  )
}

export default function Legal() {
  const active = useActiveSection()

  useEffect(() => {
    document.title = 'Licence, terms and privacy | KRNELL'
  }, [])

  return (
    <div className="pt-header pb-24">
      <header className="shell pt-14 pb-10 sm:pt-20">
        <h1 className="display text-[clamp(2.25rem,6vw,4rem)]">Licence, terms and privacy</h1>
        <p className="mt-4 text-sm text-quiet">Last updated {UPDATED}</p>
      </header>

      <div className="shell grid gap-10 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-16">
        <nav aria-label="On this page" className="lg:sticky lg:top-[calc(var(--header)+2rem)] lg:self-start">
          <p className="mb-3 text-sm font-semibold">On this page</p>
          <ol className="grid gap-x-6 border-l border-line text-sm sm:grid-cols-2 lg:grid-cols-1">
            {sections.map((s) => (
              <li key={s.id}>
                <Link
                  to={{ hash: s.id }}
                  aria-current={active === s.id ? 'location' : undefined}
                  className={cn(
                    '-ml-px block border-l py-1.5 pl-4 transition-colors duration-150',
                    active === s.id ? 'border-foreground text-foreground' : 'border-transparent text-quiet hover:text-foreground',
                  )}
                >
                  {s.title}
                </Link>
              </li>
            ))}
          </ol>
        </nav>

        <article className="doc">
          <p className="!mt-0 text-[1.0625rem]">
            This page explains, in plain words, the terms that come with KRNELL software and how this website handles information. The{' '}
            <strong>LICENSE</strong> and <strong>NOTICE.md</strong> files in each tool’s repository are the binding terms. Where this
            summary and those files differ, the files apply.
          </p>

          <section id="use">
            <h2>Using the software</h2>
            <p>
              Every KRNELL tool is free to download and use, at home or at work. You do not need an account, a key or anyone’s
              permission, and you do not need to give credit simply for using a tool.
            </p>
          </section>

          <section id="license">
            <h2>The licence</h2>
            <p>
              The tools are free software under the GNU General Public License, version 3 (GPL-3.0). You may run, study, change and
              share them, including for commercial purposes.
            </p>
            <p>
              If you distribute a tool, or a program based on one, you must make its complete source code available under the same
              licence and keep the existing copyright and licence notices.
            </p>
            <ul>
              {products.map((p) => (
                <li key={p.id}>
                  <a href={repos[p.id].license} target="_blank" rel="noreferrer">
                    {p.name} licence
                  </a>
                </li>
              ))}
            </ul>
          </section>

          <section id="credit">
            <h2>Credit when you build on it</h2>
            <p>
              Each tool adds terms that section 7 of GPL-3.0 allows. They apply when you share a tool or build on it, not when you use
              it.
            </p>
            <ul>
              <li>Keep the tool’s attribution in your program’s legal notices or About screen, and in its documentation.</li>
              <li>Mark a changed version as changed, and do not present it as the original or as approved by Taqi or KRNELL.</li>
            </ul>
            <p>The attribution for each tool:</p>
            <CreditPicker />
          </section>

          <section id="trademarks">
            <h2>Names and logos</h2>
            <p>
              The KRNELL, {products.map((p) => p.name).join(', ')} names and logos are not licensed under GPL-3.0. A changed version
              must use its own name and logo. You may pass on the logo files unchanged as part of unchanged copies of a tool, and use the
              names to give credit.
            </p>
          </section>

          <section id="third-party">
            <h2>Other people’s work</h2>
            <p>
              The tools are built with open-source software by others, which keeps its own licence. Each repository lists it in its
              credits and third-party notices.
            </p>
          </section>

          <section id="privacy">
            <h2>Privacy</h2>
            <h3>This website</h3>
            <ul>
              <li>Uses no cookies, analytics or advertising trackers.</li>
              <li>
                Asks GitHub’s public API for each tool’s latest release, directly from your browser. GitHub receives your IP address and
                browser details as it would for any visit; see the{' '}
                <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement" target="_blank" rel="noreferrer">
                  GitHub privacy statement
                </a>
                .
              </li>
              <li>
                Keeps two things in your browser’s local storage: whether interface sounds are on, and a copy of the release details for
                ten minutes so pages load faster. Clearing this site’s data removes both.
              </li>
              <li>
                Is hosted by Vercel, which processes standard request data, such as IP addresses, to deliver and protect the site; see the{' '}
                <a href="https://vercel.com/legal/privacy-policy" target="_blank" rel="noreferrer">
                  Vercel privacy policy
                </a>
                .
              </li>
              <li>Sends downloads from GitHub’s servers, not its own.</li>
            </ul>
            <h3>The tools</h3>
            <p>
              KRNELL tools run on your computer. They collect no telemetry and do not send your files to KRNELL. Some features contact
              other services when you use them: INLET talks to the sites you download from and fetches its download tools from their
              official releases, and ATLAS downloads an optional AI model only if you ask it to. Each tool’s documentation has the
              details.
            </p>
          </section>

          <section id="warranty">
            <h2>No warranty</h2>
            <p>
              The tools are provided as they are, without warranty of any kind, as sections 15 and 16 of GPL-3.0 set out. Each tool’s
              notes say what has and has not been tested. Keep backups of files you cannot afford to lose.
            </p>
          </section>

          <section id="responsibility">
            <h2>Using the tools responsibly</h2>
            <p>
              Use the tools lawfully. Download only media you have the right to download, and respect each site’s terms. Copy-protected
              services are not supported.
            </p>
          </section>

          <section id="contact">
            <h2>Contact</h2>
            <p>
              Questions, problems and suggestions go to the issue tracker of the tool’s repository on{' '}
              <a href={site.githubProfile} target="_blank" rel="noreferrer">
                GitHub
              </a>
              . Where a repository has a security policy, it explains how to report a vulnerability privately.
            </p>
          </section>
        </article>
      </div>
    </div>
  )
}
