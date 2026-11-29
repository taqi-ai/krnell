import VariableProximity from '@/components/VariableProximity'
import { useFinePointer, useReducedMotion } from '@/lib/motion'

/**
 * A display heading whose letters thin and narrow as the pointer passes, using
 * Archivo's own weight and width axes. Plain text on touch screens and with reduced motion.
 */
export function ProximityTitle({ text }: { text: string }) {
  const fine = useFinePointer()
  const reduced = useReducedMotion()
  if (!fine || reduced) return <>{text}</>
  return (
    <VariableProximity
      label={text}
      fromFontVariationSettings="'wght' 800, 'wdth' 125"
      toFontVariationSettings="'wght' 260, 'wdth' 80"
      radius={170}
      falloff="gaussian"
      smoothing={0.18}
    />
  )
}
