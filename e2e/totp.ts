import { createHmac } from 'node:crypto'

/** RFC 4648 base32 → bytes (authenticator setup keys are base32). */
function base32Decode(input: string) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'
  const clean = input.toUpperCase().replace(/[^A-Z2-7]/g, '')
  let bits = 0
  let value = 0
  const out: number[] = []
  for (const ch of clean) {
    value = (value << 5) | alphabet.indexOf(ch)
    bits += 5
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 0xff)
      bits -= 8
    }
  }
  return Buffer.from(out)
}

/** RFC 6238 TOTP (SHA-1, 30 s, 6 digits) — what authenticator apps compute. */
export function totp(secret: string, now = Date.now()) {
  const counter = Math.floor(now / 1000 / 30)
  const msg = Buffer.alloc(8)
  msg.writeBigUInt64BE(BigInt(counter))
  const hmac = createHmac('sha1', base32Decode(secret)).update(msg).digest()
  const offset = hmac[hmac.length - 1]! & 0x0f
  const code = (hmac.readUInt32BE(offset) & 0x7fffffff) % 1_000_000
  return code.toString().padStart(6, '0')
}

/** Waits if the current code is about to expire, so it isn't rejected mid-submit. */
export async function freshTotp(secret: string) {
  const remaining = 30 - (Math.floor(Date.now() / 1000) % 30)
  if (remaining < 4) await new Promise((r) => setTimeout(r, remaining * 1000 + 250))
  return totp(secret)
}
