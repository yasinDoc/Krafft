import { cn } from './utils'

const tones = {
  neutral: 'bg-paper text-ink-soft border-line',
  accent: 'bg-accent-soft text-accent-dark border-accent/20',
  success: 'bg-sage-soft text-sage border-sage/20',
  warning: 'bg-gold-soft text-gold border-gold/20',
  danger: 'bg-danger-soft text-danger border-danger/20',
  dark: 'bg-ink text-cream border-ink',
} as const

export type BadgeTone = keyof typeof tones

export function Badge({
  tone = 'neutral',
  className,
  children,
}: {
  tone?: BadgeTone
  className?: string
  children: React.ReactNode
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap',
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}

const STATUS_TONES: Record<string, BadgeTone> = {
  // orders
  pending_payment: 'warning',
  confirmed: 'accent',
  completed: 'success',
  cancelled: 'danger',
  // payment
  unpaid: 'warning',
  paid: 'success',
  failed: 'danger',
  refunded: 'neutral',
  // fulfilment
  pending: 'warning',
  processing: 'accent',
  shipped: 'accent',
  delivered: 'success',
  // products
  draft: 'neutral',
  active: 'success',
  paused: 'warning',
  sold_out: 'danger',
  archived: 'dark',
  // creators
  approved: 'success',
  rejected: 'danger',
  suspended: 'danger',
}

const STATUS_LABELS: Record<string, string> = {
  pending_payment: 'Awaiting payment',
  sold_out: 'Sold out',
  cod: 'Cash on delivery',
  sslcommerz: 'Online',
  bank_transfer: 'Bank transfer',
  bkash: 'bKash',
  nagad: 'Nagad',
}

export function statusLabel(status: string) {
  return STATUS_LABELS[status] ?? status.charAt(0).toUpperCase() + status.slice(1).replace(/_/g, ' ')
}

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  return (
    <Badge tone={STATUS_TONES[status] ?? 'neutral'} className={className}>
      {statusLabel(status)}
    </Badge>
  )
}
