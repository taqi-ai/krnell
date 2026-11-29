import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { setSoundEnabled, useSoundEnabled } from '@/lib/sound'
import { cn } from '@/lib/utils'

const bars = [0.45, 1, 0.7, 0.9]

export function SoundToggle() {
  const on = useSoundEnabled()
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          data-sound="own"
          aria-pressed={on}
          aria-label="Interface sound"
          onClick={() => setSoundEnabled(!on)}
          className="btn btn-line cut min-h-10 gap-2 px-3 text-sm [--c:8px]"
        >
          <span className="flex h-3.5 items-end gap-[2px]" aria-hidden="true">
            {bars.map((h, i) => (
              <span
                key={i}
                className={cn('w-[3px] origin-bottom bg-current transition-transform duration-200', on && 'text-glow')}
                style={{ height: '100%', transform: `scaleY(${on ? h : 0.18})`, transitionDelay: `${i * 30}ms` }}
              />
            ))}
          </span>
          <span className="w-[4.5em] text-left tabular-nums max-sm:sr-only">Sound {on ? 'on' : 'off'}</span>
        </button>
      </TooltipTrigger>
      <TooltipContent side="bottom">{on ? 'Turn interface sounds off' : 'Turn interface sounds on'}</TooltipContent>
    </Tooltip>
  )
}
