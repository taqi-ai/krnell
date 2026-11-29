import { animate, stagger } from 'animejs'
import { useEffect } from 'react'
import RotatingText from '@/components/RotatingText'
import { PageIntro } from '@/components/site/PageIntro'
import { NextToolCard, ToolCard } from '@/components/tools/ToolCard'
import { products } from '@/data/products'
import { prefersReducedMotion, useReducedMotion, useSeen } from '@/lib/motion'

const shared = [
  { title: 'Free, with no account', body: 'No price, key, subscription or sign-up.' },
  { title: 'Open source', body: 'Licensed under GPL-3.0, with the full source on GitHub.' },
  { title: 'No tracking', body: 'No telemetry, advertising or analytics in the apps.' },
  { title: 'Careful with files', body: 'Your existing files are never overwritten.' },
]

export default function Tools() {
  const [grid, seen] = useSeen<HTMLDivElement>('0px')
  const reduced = useReducedMotion()

  useEffect(() => {
    document.title = 'Tools | KRNELL'
  }, [])

  useEffect(() => {
    const el = grid.current
    if (!seen || !el) return
    const items = el.querySelectorAll<HTMLElement>('[data-card]')
    const done = () => items.forEach((i) => i.removeAttribute('data-reveal'))
    if (prefersReducedMotion()) return done()
    const a = animate(items, { opacity: [0, 1], translateY: [40, 0], delay: stagger(90), duration: 700, ease: 'outExpo', onComplete: done })
    return () => {
      a.complete()
      done()
    }
  }, [grid, seen])

  return (
    <div className="pt-header pb-24">
      <PageIntro title="Tools">
        <p>
          Free Windows apps for{" "}
          <RotatingText
            texts={["your iPhone.", "your drives.", "your downloads.", "what comes next."]}
            auto={!reduced}
            rotationInterval={2600}
            staggerDuration={0.018}
            staggerFrom="last"
            mainClassName="inline-flex overflow-hidden font-semibold text-foreground"
            splitLevelClassName="overflow-hidden pb-[0.15em] -mb-[0.15em]"
          />
          <br />
          New ones join this list as they are ready.
        </p>
      </PageIntro>

      <div ref={grid} className="shell grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {products.map((p) => (
          <ToolCard key={p.id} product={p} />
        ))}
        <NextToolCard />
      </div>

      <section className="shell mt-24 border-t border-line pt-12">
        <h2 className="wide text-2xl">Every KRNELL tool</h2>
        <ul className="mt-8 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
          {shared.map((s) => (
            <li key={s.title} className="border-t border-foreground/40 pt-4">
              <h3 className="font-bold">{s.title}</h3>
              <p className="mt-1.5 text-[0.9375rem] text-quiet">{s.body}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
