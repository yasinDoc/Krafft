import { cn } from '@/components/ui/utils'

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn('font-display text-2xl font-bold tracking-tight text-ink', className)}>
      Krafft<span className="text-accent">.</span>
    </span>
  )
}
