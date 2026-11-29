import type { ReactNode } from 'react'
import GlareHover from '@/components/GlareHover'
import { useFinePointer } from '@/lib/motion'
import { useTheme } from '@/lib/theme'
import { cn } from '@/lib/utils'

/** A streak of light across a surface on hover. Nothing extra is rendered on touch screens. */
export function Glare({ children, className }: { children: ReactNode; className?: string }) {
  const fine = useFinePointer()
  const theme = useTheme()
  if (!fine) return <div className={className}>{children}</div>
  return (
    <GlareHover
      width="100%"
      height="100%"
      background="transparent"
      borderRadius="0"
      borderColor="transparent"
      glareColor="#ffffff"
      glareOpacity={theme === 'light' ? 0.55 : 0.22}
      blendMode={theme === 'light' ? 'normal' : 'screen'}
      glareAngle={-45}
      glareSize={260}
      rimGlint={false}
      className={cn('!grid !place-items-stretch border-0', className)}
    >
      {children}
    </GlareHover>
  )
}
