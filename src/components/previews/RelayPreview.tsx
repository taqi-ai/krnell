import { animate } from 'animejs'
import { useEffect, useRef, useState } from 'react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { prefersReducedMotion } from '@/lib/motion'
import { play } from '@/lib/sound'

const screens = [
  { id: 'device', label: 'Device', alt: 'RELAY device screen showing a connected and trusted demonstration iPhone with its free space.' },
  { id: 'photos', label: 'Photos', alt: 'RELAY photos screen with a grid of demonstration thumbnails, four selected for copying.' },
  { id: 'files', label: 'Files', alt: 'RELAY files screen listing documents shared by a demonstration app.' },
  { id: 'queue', label: 'Queue', alt: 'RELAY transfer queue with overall progress and per file progress bars.' },
  { id: 'add-to-music', label: 'Music & TV', alt: 'RELAY screen explaining how files are added to Music and TV through iTunes.' },
] as const

export default function RelayPreview() {
  const [screen, setScreen] = useState<string>('device')
  const frame = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const img = frame.current?.querySelector('[data-state="active"] img')
    if (!img || prefersReducedMotion()) return
    const a = animate(img, {
      clipPath: ['polygon(0% 0%, 0% 0%, -40% 100%, 0% 100%)', 'polygon(0% 0%, 140% 0%, 100% 100%, 0% 100%)'],
      duration: 520,
      ease: 'outQuart',
    })
    return () => {
      a.revert()
    }
  }, [screen])

  return (
    <Tabs
      value={screen}
      onValueChange={(v) => {
        play('whoosh')
        setScreen(v)
      }}
      className="gap-3"
    >
      <div ref={frame} className="bg-[#f3f3f1]">
        {screens.map((s) => (
          <TabsContent key={s.id} value={s.id}>
            <img
              src={`/screens/relay-${s.id}.webp`}
              alt={s.alt}
              width={1200}
              height={780}
              loading="lazy"
              decoding="async"
              className="aspect-[1200/780] h-auto w-full"
            />
          </TabsContent>
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <TabsList variant="line" className="h-auto max-w-full flex-wrap justify-start group-data-horizontal/tabs:h-auto">
          {screens.map((s) => (
            <TabsTrigger key={s.id} value={s.id} className="h-9 flex-none px-2.5">
              {s.label}
            </TabsTrigger>
          ))}
        </TabsList>
        <p className="text-xs text-quiet">Real screenshots of RELAY with demonstration data.</p>
      </div>
    </Tabs>
  )
}
