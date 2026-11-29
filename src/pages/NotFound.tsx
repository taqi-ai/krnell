import { lazy, Suspense, useEffect } from 'react'
import { Link } from 'react-router'
import { useReducedMotion } from '@/lib/motion'

const FuzzyText = lazy(() => import('@/components/FuzzyText'))

export default function NotFound() {
  const reduced = useReducedMotion()
  useEffect(() => {
    document.title = 'Page not found | KRNELL'
  }, [])
  const big = 'display text-[clamp(5rem,22vw,13rem)] leading-none'
  return (
    <div className="shell flex min-h-svh flex-col items-start justify-center gap-6 pt-[calc(var(--header)+4rem)] pb-24">
      <div aria-hidden="true">
        {reduced ? (
          <span className={big}>404</span>
        ) : (
          <Suspense fallback={<span className={`invisible ${big}`}>404</span>}>
            <FuzzyText fontSize="clamp(5rem,22vw,13rem)" fontWeight={800} baseIntensity={0.12} hoverIntensity={0.45} fps={40}>
              404
            </FuzzyText>
          </Suspense>
        )}
      </div>
      <h1 className="display text-[clamp(2rem,6vw,4rem)]">There is no page here</h1>
      <p className="max-w-[30rem] text-quiet">The address may be mistyped, or the page has moved. Every tool is listed on the Tools page.</p>
      <Link to="/tools" className="btn btn-solid cut">
        See the tools
      </Link>
    </div>
  )
}
