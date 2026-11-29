import { motion } from 'motion/react'

/** Four corner marks that frame the active item and glide to the next one. */
export function Brackets({ layoutId, size = 8 }: { layoutId: string; size?: number }) {
  const corner = 'absolute border-foreground'
  const s = { width: size, height: size }
  return (
    <motion.span
      layoutId={layoutId}
      className="pointer-events-none absolute inset-0"
      transition={{ type: 'spring', stiffness: 480, damping: 38 }}
      aria-hidden="true"
    >
      <span className={`${corner} top-0 left-0 border-t border-l`} style={s} />
      <span className={`${corner} top-0 right-0 border-t border-r`} style={s} />
      <span className={`${corner} bottom-0 left-0 border-b border-l`} style={s} />
      <span className={`${corner} right-0 bottom-0 border-r border-b`} style={s} />
    </motion.span>
  )
}
