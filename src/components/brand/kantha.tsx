import { cn } from '@/components/ui/utils'

/** A line of running stitch. Decorative. */
export function StitchLine({ className, sew = false }: { className?: string; sew?: boolean }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 320 12"
      preserveAspectRatio="none"
      className={cn('block h-3 w-full', sew && 'sew-in', className)}
    >
      {/* A gentle hand-sewn wave rather than a ruler-straight rule. */}
      <path
        d="M2 7 C 60 3, 110 10, 170 6 S 280 4, 318 7"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeDasharray="11 7"
      />
    </svg>
  )
}

/** A stitched lotus, the most common centre motif of a nakshi kantha. Decorative. */
export function KanthaLotus({ className }: { className?: string }) {
  const petals = [0, 45, 90, 135, 180, 225, 270, 315]
  return (
    <svg aria-hidden viewBox="0 0 200 200" className={className}>
      <g fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeDasharray="7 6">
        {petals.map((deg) => (
          <path key={deg} d="M100 100 C 84 74, 88 42, 100 22 C 112 42, 116 74, 100 100" transform={`rotate(${deg} 100 100)`} />
        ))}
        <circle cx="100" cy="100" r="16" />
        <circle cx="100" cy="100" r="88" strokeDasharray="5 8" />
      </g>
    </svg>
  )
}

/** A shop's photo, or its initial on indigo cloth with a stitched ring. */
export function ShopMark({ name, className, textClassName }: { name: string; className?: string; textClassName?: string }) {
  const initial = [...name.trim()][0]?.toLocaleUpperCase() ?? 'K'
  return (
    <span
      aria-hidden
      className={cn('kantha-neel stitched flex items-center justify-center rounded-full text-thread', className)}
    >
      <span className={cn('font-display font-semibold', textClassName)}>{initial}</span>
    </span>
  )
}
