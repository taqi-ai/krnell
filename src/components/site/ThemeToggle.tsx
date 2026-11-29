import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { play } from '@/lib/sound'
import { setTheme, useTheme } from '@/lib/theme'

/** A sun that sets into a moon. The rays fold away and a bite is taken from the disc. */
export function ThemeToggle() {
  const theme = useTheme()
  const day = theme === 'light'
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          data-sound="own"
          aria-label={day ? 'Switch to night mode' : 'Switch to day mode'}
          onClick={() => {
            play('whoosh')
            setTheme(day ? 'dark' : 'light')
          }}
          className="btn btn-line cut min-h-10 w-10 p-0 [--c:8px]"
        >
          <svg viewBox="0 0 24 24" className="size-[18px] overflow-visible" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <mask id="theme-bite">
              <rect x="-4" y="-4" width="32" height="32" fill="white" />
              <circle
                cx={day ? 30 : 17}
                cy={day ? -6 : 7}
                r="7"
                fill="black"
                className="transition-[cx,cy] duration-500 ease-[cubic-bezier(0.77,0,0.175,1)]"
              />
            </mask>
            <circle
              cx="12"
              cy="12"
              r={day ? 4.5 : 8}
              fill="currentColor"
              stroke="none"
              mask="url(#theme-bite)"
              className="transition-[r] duration-500 ease-[cubic-bezier(0.77,0,0.175,1)]"
            />
            <g
              className="origin-center transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.77,0,0.175,1)]"
              style={{ opacity: day ? 1 : 0, transform: day ? 'rotate(0deg) scale(1)' : 'rotate(-60deg) scale(0.4)' }}
            >
              {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
                <line key={a} x1="12" y1="2.5" x2="12" y2="4.5" strokeLinecap="round" transform={`rotate(${a} 12 12)`} />
              ))}
            </g>
          </svg>
        </button>
      </TooltipTrigger>
      <TooltipContent side="bottom">{day ? 'Night mode' : 'Day mode'}</TooltipContent>
    </Tooltip>
  )
}
