import { Star } from 'lucide-react'
import { cn } from '@/components/ui/utils'

export function Stars({ value, className }: { value: number; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-0.5', className)} aria-label={`${value} out of 5 stars`} role="img">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          aria-hidden
          className={cn('size-4', i <= Math.round(value) ? 'fill-gold text-gold' : 'fill-line text-line')}
        />
      ))}
    </span>
  )
}
