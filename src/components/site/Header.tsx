import { Search } from 'lucide-react'
import { motion } from 'motion/react'
import { Link, useLocation } from 'react-router'
import { GitHubIcon, Logo } from '@/components/brand/Logo'
import { site } from '@/config/site'
import { cn } from '@/lib/utils'
import { SoundToggle } from './SoundToggle'
import { ThemeToggle } from './ThemeToggle'

export const mainNav = [
  { to: '/tools', label: 'Tools' },
  { to: '/downloads', label: 'Downloads' },
  { to: '/about', label: 'About' },
]

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.userAgent)

export function Header({ onSearch }: { onSearch: () => void }) {
  const { pathname } = useLocation()
  const current = mainNav.find((n) => pathname === n.to || pathname.startsWith(`${n.to}/`))

  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-line bg-background/80 pt-[env(safe-area-inset-top)] backdrop-blur-md">
      <div className="shell flex h-16 items-center gap-3">
        <Link to="/" className="mr-auto flex h-10 items-center" aria-label="KRNELL home">
          <Logo name="krnellLockup" className="h-7 w-auto" />
        </Link>
        <nav aria-label="Main" className="cut mr-1 hidden items-center gap-1 bg-panel p-1 [--c:9px] md:flex">
          {mainNav.map((n) => {
            const active = current === n
            return (
              <Link
                key={n.to}
                to={n.to}
                aria-current={active ? 'page' : undefined}
                className="relative px-4 py-2 text-sm font-semibold focus-visible:-outline-offset-2"
              >
                {active && (
                  <motion.span
                    layoutId="nav-active"
                    className="cut absolute inset-0 bg-foreground [--c:7px]"
                    transition={{ type: 'spring', stiffness: 520, damping: 40 }}
                  />
                )}
                <span className={cn('relative transition-colors duration-150', active ? 'text-background' : 'text-quiet hover:text-foreground')}>
                  {n.label}
                </span>
              </Link>
            )
          })}
        </nav>
        <button
          type="button"
          onClick={onSearch}
          className="btn btn-line cut min-h-10 gap-2 px-3 text-sm [--c:8px]"
          aria-label="Search and quick actions"
          aria-keyshortcuts="Control+K Meta+K"
        >
          <Search className="size-4" aria-hidden="true" />
          <kbd className="hidden font-sans text-xs text-quiet lg:inline">{isMac ? '⌘ K' : 'Ctrl K'}</kbd>
        </button>
        <ThemeToggle />
        <SoundToggle />
        <a
          href={site.githubProfile}
          target="_blank"
          rel="noreferrer"
          className="btn btn-line cut hidden min-h-10 w-10 p-0 [--c:8px] sm:inline-flex"
          aria-label="KRNELL on GitHub"
        >
          <GitHubIcon className="size-4" />
        </a>
      </div>
    </header>
  )
}
