import { useEffect } from 'react'
import { useNavigate } from 'react-router'
import { Command, CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command'
import { repos, site } from '@/config/site'
import { products, toolPath, type Product } from '@/data/products'
import { installerOf, useRelease } from '@/lib/releases'
import { lockScroll } from '@/lib/scroll'
import { play, setSoundEnabled, useSoundEnabled } from '@/lib/sound'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
}

function DownloadItem({ product, onDone }: { product: Product; onDone: () => void }) {
  const { release } = useRelease(product.id)
  const asset = installerOf(release)
  return (
    <CommandItem
      value={`download ${product.name} installer`}
      onSelect={() => {
        onDone()
        if (!asset) return void window.open(repos[product.id].releases, '_blank', 'noopener,noreferrer')
        play('chime')
        window.location.assign(asset.browser_download_url)
      }}
    >
      Download {product.name} {release.tag_name}
    </CommandItem>
  )
}

/** Opened with the keyboard dozens of times, so it appears without animation. */
export default function CommandMenu({ open, onOpenChange }: Props) {
  const navigate = useNavigate()
  const soundOn = useSoundEnabled()

  useEffect(() => {
    if (!open) return
    play('whoosh')
    lockScroll(true)
    return () => lockScroll(false)
  }, [open])

  const close = () => onOpenChange(false)
  const go = (to: string) => () => {
    close()
    navigate(to)
  }
  const external = (url: string) => () => {
    close()
    window.open(url, '_blank', 'noopener,noreferrer')
  }

  return (
    <CommandDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Quick actions"
      description="Go to a page or download a tool"
      className="duration-0 data-closed:animate-none data-open:animate-none sm:max-w-lg"
    >
      <Command data-lenis-prevent>
        <CommandInput placeholder="Search pages and downloads" />
        <CommandList className="max-h-[min(24rem,55svh)]">
          <CommandEmpty>Nothing matches. Try a tool name.</CommandEmpty>
          <CommandGroup heading="Go to">
            <CommandItem value="home" onSelect={go('/')}>
              Home
            </CommandItem>
            <CommandItem value="tools catalogue" onSelect={go('/tools')}>
              Tools
            </CommandItem>
            <CommandItem value="downloads releases" onSelect={go('/downloads')}>
              Downloads
            </CommandItem>
            <CommandItem value="about creator taqi" onSelect={go('/about')}>
              About
            </CommandItem>
            {products.map((p) => (
              <CommandItem key={p.id} value={`${p.name} details`} onSelect={go(toolPath(p.id))}>
                {p.name} details
              </CommandItem>
            ))}
            <CommandItem value="licence license terms credit attribution" onSelect={go('/legal')}>
              Licence and terms
            </CommandItem>
            <CommandItem value="privacy" onSelect={go('/legal#privacy')}>
              Privacy
            </CommandItem>
          </CommandGroup>
          <CommandGroup heading="Download">
            {products.map((p) => (
              <DownloadItem key={p.id} product={p} onDone={close} />
            ))}
          </CommandGroup>
          <CommandGroup heading="More">
            <CommandItem
              value="sound toggle mute"
              onSelect={() => {
                close()
                setSoundEnabled(!soundOn)
              }}
            >
              Turn sound {soundOn ? 'off' : 'on'}
            </CommandItem>
            <CommandItem value="portfolio taqi" onSelect={external(site.portfolio)}>
              Open Taqi’s portfolio
            </CommandItem>
            <CommandItem value="github source" onSelect={external(site.githubProfile)}>
              Open GitHub
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </Command>
    </CommandDialog>
  )
}
