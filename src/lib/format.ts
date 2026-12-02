const tk = new Intl.NumberFormat('en-BD', { maximumFractionDigits: 2, minimumFractionDigits: 0 })

/** ৳1,250 */
export function formatTk(amount: number | string | null | undefined) {
  const n = typeof amount === 'string' ? Number(amount) : (amount ?? 0)
  return `৳${tk.format(Number.isFinite(n) ? n : 0)}`
}

const dateFmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Dhaka' })
const dateTimeFmt = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  timeZone: 'Asia/Dhaka',
})

export function formatDate(value: string | Date | null | undefined) {
  return value ? dateFmt.format(new Date(value)) : '—'
}

export function formatDateTime(value: string | Date | null | undefined) {
  return value ? dateTimeFmt.format(new Date(value)) : '—'
}

/** ISO timestamp `days` ago (for date-range queries). */
export function daysAgoIso(days: number) {
  return new Date(Date.now() - days * 24 * 3600 * 1000).toISOString()
}

export function titleCase(value: string) {
  return value.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
}
