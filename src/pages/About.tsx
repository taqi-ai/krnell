import { ArrowUpRight } from 'lucide-react'
import { useEffect } from 'react'
import BlurText from '@/components/BlurText'
import { GitHubIcon, Logo } from '@/components/brand/Logo'
import ClickSpark from '@/components/ClickSpark'
import LogoLoop from '@/components/LogoLoop'
import Magnet from '@/components/Magnet'
import { site } from '@/config/site'
import { toolNames } from '@/data/products'
import { useFinePointer, useReducedMotion } from '@/lib/motion'
import { themeColors, useTheme } from '@/lib/theme'

const statement = 'KRNELL is one developer, Taqi, making free software and publishing all of the source.'

const principles = [
  { title: 'Free, with the source open', body: 'Every tool is free and licensed under GPL-3.0. Read it, change it, or build it yourself.' },
  { title: 'Your files stay yours', body: 'No accounts, no ads and no tracking. The tools do their work on your computer.' },
  { title: 'Careful with files', body: 'The tools never overwrite a file, and where something could change, they show you first.' },
  { title: 'Honest about limits', body: 'Each project writes down what was tested, what was not, and what it cannot do yet.' },
]

const stack = [
  { name: 'Rust', href: 'https://www.rust-lang.org' },
  { name: 'Tauri', href: 'https://tauri.app' },
  { name: 'Svelte', href: 'https://svelte.dev' },
  { name: 'yt-dlp', href: 'https://github.com/yt-dlp/yt-dlp' },
  { name: 'FFmpeg', href: 'https://ffmpeg.org' },
  { name: 'SQLite', href: 'https://sqlite.org' },
  { name: 'BLAKE3', href: 'https://github.com/BLAKE3-team/BLAKE3' },
  { name: 'OmniGet', href: 'https://github.com/tonhowtf/omniget' },
]

export default function About() {
  const reduced = useReducedMotion()
  const fine = useFinePointer()
  const theme = useTheme()
  const statementClass = 'display max-w-[20ch] text-[clamp(2.25rem,6vw,4.75rem)]'

  useEffect(() => {
    document.title = 'About | KRNELL'
  }, [])

  return (
    <div className="pt-header pb-24">
      <section className="shell pt-14 sm:pt-20">
        <h1 className="sr-only">About KRNELL</h1>
        {reduced ? (
          <p className={statementClass}>{statement}</p>
        ) : (
          <BlurText text={statement} animateBy="words" direction="bottom" delay={45} stepDuration={0.28} className={statementClass} />
        )}
        <div className="mt-10 grid max-w-[60rem] gap-6 text-lg text-quiet md:grid-cols-2">
          <p>
            Each tool starts with an everyday job that existing software makes harder than it should be, and is built to do that job
            properly. {toolNames} are the first.
          </p>
          <p>
            RELAY is in pre-release and still growing, and new tools are in the works. Everything is developed in public on GitHub,
            where every release, change and known limit is written down.
          </p>
        </div>
      </section>

      <section className="shell mt-20">
        <ClickSpark sparkColor={themeColors[theme].background} sparkCount={10} sparkRadius={26} sparkSize={10} disabled={reduced}>
          <Magnet padding={24} magnetStrength={18} maxOffset={8} disabled={!fine} wrapperClassName="!block" innerClassName="w-full">
            <a
              href={site.portfolio}
              target="_blank"
              rel="noreferrer"
              data-portfolio
              className="group cut relative flex items-center gap-4 bg-foreground p-6 text-background transition-transform duration-150 ease-out [--c:24px] focus-visible:-outline-offset-8 focus-visible:outline-background active:scale-[0.99] sm:gap-6 sm:p-10"
            >
              <Logo name="krnellMark" className="size-10 shrink-0 transition-transform duration-300 ease-out group-hover:-rotate-90 sm:size-16" />
              <span className="min-w-0 flex-1">
                <span className="display block text-[clamp(1.375rem,4vw,3rem)]">See Taqi’s portfolio</span>
                <span className="mt-1 block truncate text-sm font-medium opacity-70">{site.portfolio.replace('https://', '')}</span>
              </span>
              <ArrowUpRight
                className="size-7 shrink-0 transition-transform duration-200 ease-out group-hover:translate-x-1 group-hover:-translate-y-1 sm:size-12"
                aria-hidden="true"
              />
            </a>
          </Magnet>
        </ClickSpark>
        <p className="mt-5 text-sm">
          <a className="link inline-flex items-center gap-2" href={site.githubProfile} target="_blank" rel="noreferrer">
            <GitHubIcon className="size-4" />
            Follow the work on GitHub
          </a>
        </p>
      </section>

      <section className="shell mt-24">
        <h2 className="wide text-2xl">How the tools are made</h2>
        <ul className="mt-8 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
          {principles.map((p) => (
            <li key={p.title} className="border-t border-foreground/40 pt-4">
              <h3 className="font-bold">{p.title}</h3>
              <p className="mt-1.5 text-[0.9375rem] text-quiet">{p.body}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-24">
        <h2 className="shell mb-6 text-sm text-quiet">Built with the work of these open-source projects, among others</h2>
        <LogoLoop
          logos={stack.map((s) => ({
            title: s.name,
            href: s.href,
            node: <span className="wide text-2xl whitespace-nowrap text-foreground/70">{s.name}</span>,
          }))}
          speed={reduced ? 0 : 44}
          gap={64}
          logoHeight={28}
          pauseOnHover
          fadeOut
          fadeOutColor={themeColors[theme].background}
          ariaLabel="Open-source projects used by the tools"
        />
      </section>
    </div>
  )
}
