import { useEffect } from 'react'
import { Hero } from '@/sections/Hero'
import { HomeTeasers } from '@/sections/HomeTeasers'
import { Marquee } from '@/sections/Marquee'
import { ReleaseRail } from '@/sections/ReleaseRail'
import { Showcase } from '@/sections/Showcase'

export default function Home() {
  useEffect(() => {
    document.title = 'KRNELL: free, open-source software for Windows'
  }, [])
  return (
    <>
      <Hero />
      <ReleaseRail />
      <Showcase />
      <Marquee />
      <HomeTeasers />
    </>
  )
}
