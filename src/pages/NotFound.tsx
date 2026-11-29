import { useEffect } from 'react'
import { Link } from 'react-router'
import { Logo } from '@/components/brand/Logo'

export default function NotFound() {
  useEffect(() => {
    document.title = 'Page not found | KRNELL'
  }, [])
  return (
    <div className="shell flex min-h-svh flex-col items-start justify-center gap-6 pt-[calc(var(--header)+4rem)] pb-24">
      <Logo name="krnellMark" className="h-12 w-auto" />
      <h1 className="display text-[clamp(2.25rem,7vw,5rem)]">There is no page here</h1>
      <p className="max-w-[30rem] text-quiet">The address may be mistyped, or the page has moved. Every tool is listed on the Tools page.</p>
      <Link to="/tools" className="btn btn-solid cut">
        See the tools
      </Link>
    </div>
  )
}
