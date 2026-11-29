import type { ReactNode } from 'react'

/** The heading block every inner page opens with. */
export function PageIntro({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="shell pt-14 pb-12 sm:pt-20 sm:pb-16">
      <h1 className="display text-[clamp(2.75rem,8vw,6rem)]">{title}</h1>
      {children && <div className="mt-5 max-w-[40rem] text-lg text-quiet">{children}</div>}
    </header>
  )
}
