/** Only allow same-site relative redirects (prevents open redirects). */
export function safeNext(next: unknown, fallback = '/') {
  if (typeof next !== 'string' || next.length > 2048) return fallback
  if (!next.startsWith('/') || next.startsWith('//')) return fallback
  // Reject control characters and backslashes, which browsers may normalise into '//'.
  if (/[\u0000-\u001f\\]/.test(next)) return fallback
  return next
}
