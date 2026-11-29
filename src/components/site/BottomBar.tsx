import { Download, LayoutGrid, UserRound } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router'
import { Logo } from '@/components/brand/Logo'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { products, toolPath } from '@/data/products'
import { cn } from '@/lib/utils'
import { Brackets } from './Brackets'

function Item({ to, label, active, children }: { to: string; label: string; active: boolean; children: ReactNode }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Link
          to={to}
          aria-label={label}
          aria-current={active ? 'page' : undefined}
          className={cn(
            'relative flex size-11 items-center justify-center transition-colors duration-150 max-[379px]:size-10 max-[359px]:size-9 focus-visible:-outline-offset-2 [&_svg]:size-[18px]',
            active ? 'text-foreground' : 'text-foreground/45 hover:text-foreground',
          )}
        >
          {active && <Brackets layoutId="bar-active" size={6} />}
          {children}
        </Link>
      </TooltipTrigger>
      <TooltipContent side="top" sideOffset={12}>
        {label}
      </TooltipContent>
    </Tooltip>
  )
}

/** Quick navigation along the bottom. Slides away while reading down, returns on the way up. */
export function BottomBar() {
  const { pathname } = useLocation()
  const [hidden, setHidden] = useState(false)

  useEffect(() => {
    let last = window.scrollY
    const onScroll = () => {
      const y = window.scrollY
      const atEnd = window.innerHeight + y >= document.documentElement.scrollHeight - 48
      if (y < 160 || atEnd || y < last - 8) setHidden(false)
      else if (y > last + 8) setHidden(true)
      last = y
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => setHidden(false), [pathname])

  const pages = [
    { to: '/', label: 'Home', icon: <Logo name="krnellMark" /> },
    { to: '/tools', label: 'Tools', icon: <LayoutGrid /> },
    { to: '/downloads', label: 'Downloads', icon: <Download /> },
    { to: '/about', label: 'About', icon: <UserRound /> },
  ]

  return (
    <nav
      aria-label="Quick navigation"
      className={cn(
        'fixed left-1/2 z-40 -translate-x-1/2 drop-shadow-[0_14px_28px_rgba(0,0,0,0.35)] transition-[translate,opacity] duration-300 ease-out focus-within:translate-y-0 focus-within:opacity-100',
        hidden && 'translate-y-[calc(100%+28px)] opacity-0',
      )}
      style={{ bottom: 'calc(12px + env(safe-area-inset-bottom, 0px))' }}
    >
      <div className="cut bg-foreground/14 p-px [--c:12px]">
        <div className="cut flex items-center gap-0.5 bg-panel p-1.5 [--c:11.6px]">
          {pages.map((p) => (
            <Item key={p.to} to={p.to} label={p.label} active={pathname === p.to}>
              {p.icon}
            </Item>
          ))}
          <span className="mx-1.5 h-5 w-px bg-foreground/15" aria-hidden="true" />
          {products.map((p) => (
            <Item key={p.id} to={toolPath(p.id)} label={p.name} active={pathname === toolPath(p.id)}>
              <Logo name={p.mark} />
            </Item>
          ))}
        </div>
      </div>
    </nav>
  )
}
