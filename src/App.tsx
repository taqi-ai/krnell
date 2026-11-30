import { MotionConfig } from 'motion/react'
import { lazy, Suspense, useEffect, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { Footer } from '@/components/site/Footer'
import { Header } from '@/components/site/Header'
import { BottomBar } from '@/components/site/BottomBar'
import { TooltipProvider } from '@/components/ui/tooltip'
import { products, toolPath } from '@/data/products'
import { useRouteScroll, useSmoothScroll } from '@/lib/scroll'
import { installInterfaceSounds } from '@/lib/sound'
import Home from '@/pages/Home'
import NotFound from '@/pages/NotFound'

const Tools = lazy(() => import('@/pages/Tools'))
const Downloads = lazy(() => import('@/pages/Downloads'))
const About = lazy(() => import('@/pages/About'))
const Legal = lazy(() => import('@/pages/Legal'))
const ProductPage = lazy(() => import('@/pages/ProductPage'))
const CommandMenu = lazy(() => import('@/components/site/CommandMenu'))
const GradualBlur = lazy(() => import('@/components/GradualBlur'))
// Localhost only: the production build leaves this out.
const TuningPanel = import.meta.env.DEV ? lazy(() => import('@/components/dev/TuningPanel')) : null

function Shell() {
  const [search, setSearch] = useState(false)
  const [searchUsed, setSearchUsed] = useState(false)
  useSmoothScroll()
  useRouteScroll()
  useEffect(() => installInterfaceSounds(), [])

  const openSearch = (open: boolean) => {
    if (open) setSearchUsed(true)
    setSearch(open)
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        setSearchUsed(true)
        setSearch((s) => !s)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <>
      <a href="#main" className="btn btn-solid fixed top-2 left-2 z-50 -translate-y-24 focus-visible:translate-y-0">
        Skip to content
      </a>
      <Header onSearch={() => openSearch(true)} />
      <main id="main" tabIndex={-1} className="outline-none">
        <Suspense fallback={<div className="min-h-svh" />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/tools" element={<Tools />} />
            {products.map((p) => (
              <Route key={p.id} path={toolPath(p.id)} element={<ProductPage key={p.id} product={p} />} />
            ))}
            {products.map((p) => (
              <Route key={`old-${p.id}`} path={`/${p.id}`} element={<Navigate to={toolPath(p.id)} replace />} />
            ))}
            <Route path="/downloads" element={<Downloads />} />
            <Route path="/about" element={<About />} />
            <Route path="/legal" element={<Legal />} />
            <Route path="/license" element={<Navigate to="/legal#license" replace />} />
            <Route path="/privacy" element={<Navigate to="/legal#privacy" replace />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </main>
      <Footer />
      <Suspense fallback={null}>
        <GradualBlur target="page" position="bottom" height="4.5rem" strength={1.6} layers={5} curve="ease-in" zIndex={30} />
      </Suspense>
      <BottomBar />
      {TuningPanel && (
        <Suspense fallback={null}>
          <TuningPanel />
        </Suspense>
      )}
      {searchUsed && (
        <Suspense fallback={null}>
          <CommandMenu open={search} onOpenChange={openSearch} />
        </Suspense>
      )}
    </>
  )
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <TooltipProvider delayDuration={250}>
        <BrowserRouter>
          <Shell />
        </BrowserRouter>
      </TooltipProvider>
    </MotionConfig>
  )
}
