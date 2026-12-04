/**
 * Operational alerts to a chat webhook (Slack or Discord incoming webhook URL in
 * ALERT_WEBHOOK_URL). Best-effort and rate-limited per server instance, so an
 * outage produces a handful of messages rather than thousands.
 */
const WINDOW_MS = 10 * 60 * 1000
const MAX_PER_WINDOW = 20
const recent = new Map<string, number>() // dedupe key -> last sent
let windowStart = Date.now()
let sentInWindow = 0

export type AlertLevel = 'error' | 'warning'

export async function sendAlert(title: string, detail: Record<string, unknown> = {}, opts: { level?: AlertLevel; key?: string } = {}) {
  const url = process.env.ALERT_WEBHOOK_URL
  if (!url) return false

  const now = Date.now()
  if (now - windowStart > WINDOW_MS) {
    windowStart = now
    sentInWindow = 0
    for (const [k, t] of recent) if (now - t > WINDOW_MS) recent.delete(k)
  }
  const key = opts.key ?? title
  const last = recent.get(key)
  if ((last && now - last < WINDOW_MS) || sentInWindow >= MAX_PER_WINDOW) return false
  recent.set(key, now)
  sentInWindow++

  const env = process.env.VERCEL_ENV ?? process.env.NODE_ENV ?? 'unknown'
  const lines = Object.entries(detail)
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => `• ${k}: ${String(v).slice(0, 300)}`)
  const text = `${opts.level === 'warning' ? '⚠️' : '🚨'} [Krafft ${env}] ${title}${lines.length ? `\n${lines.join('\n')}` : ''}`

  try {
    // `text` for Slack, `content` for Discord.
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, content: text.slice(0, 1900) }),
      signal: AbortSignal.timeout(5000),
    })
    return res.ok
  } catch {
    return false
  }
}

/** Test hook: reset rate-limit state. */
export function _resetAlerts() {
  recent.clear()
  sentInWindow = 0
  windowStart = Date.now()
}
