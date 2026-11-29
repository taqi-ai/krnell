import type { ReactNode } from 'react'
import { ProximityTitle } from './ProximityTitle'

/** The heading block every inner page opens with. `backdrop` sits behind it. */
export function PageIntro({ title, children, backdrop }: { title: string; children?: ReactNode; backdrop?: ReactNode }) {
  return (
    <header className="relative isolate">
      {backdrop && (
        <div className="pointer-events-none absolute inset-0 -z-10 [mask-image:linear-gradient(to_bottom,#000_40%,transparent)]" aria-hidden="true">
          {backdrop}
        </div>
      )}
      <div className="shell pt-14 pb-12 sm:pt-20 sm:pb-16">
        <h1 className="display text-[clamp(2.75rem,8vw,6rem)]">
          <ProximityTitle text={title} />
        </h1>
        {children && <div className="mt-5 max-w-[40rem] text-lg text-quiet">{children}</div>}
      </div>
    </header>
  )
}
