import ScrollVelocity from '@/components/ScrollVelocity'
import { useReducedMotion } from '@/lib/motion'

const lines = ['Free to use. Open source. Runs on your PC.', 'No account. No ads. No tracking.']

export function Marquee() {
  const reduced = useReducedMotion()
  return (
    <section aria-label="What every tool has in common" className="overflow-hidden border-y border-line py-8 sm:py-10">
      <p className="sr-only">{lines.join(' ')}</p>
      {reduced ? (
        <p aria-hidden="true" className="shell display text-[clamp(1.75rem,5vw,3rem)]">
          {lines.join(' ')}
        </p>
      ) : (
        <div aria-hidden="true">
          <ScrollVelocity
            texts={lines}
            velocity={34}
            numCopies={4}
            gap={48}
            fontSize="clamp(2rem, 6vw, 4.5rem)"
            className="display"
            outlineAlternate
            separator={<span className="inline-block size-[0.4em] rotate-45 bg-current align-middle" />}
          />
        </div>
      )}
    </section>
  )
}
