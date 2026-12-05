import 'server-only'
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto'

/**
 * Encrypts creators' courier credentials before they are stored in
 * creator_courier_accounts.credentials.
 *
 * AES-256-GCM. Stored format: "v1:" + base64(iv(12) | authTag(16) | ciphertext).
 * The version prefix leaves room for key rotation later.
 * Key: COURIER_CREDENTIALS_KEY (base64 of exactly 32 random bytes).
 */
const VERSION = 'v1:'

/** The key, or null when courier booking isn't configured on this deployment. */
export function credentialsKey(raw = process.env.COURIER_CREDENTIALS_KEY): Buffer | null {
  if (!raw) return null
  const key = Buffer.from(raw, 'base64')
  return key.length === 32 ? key : null
}

function requireKey(key?: Buffer) {
  const k = key ?? credentialsKey()
  if (!k) throw new Error('COURIER_CREDENTIALS_KEY is missing or not 32 bytes (base64).')
  return k
}

export function encryptCredentials(plain: object, key?: Buffer): string {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', requireKey(key), iv)
  const body = Buffer.concat([cipher.update(JSON.stringify(plain), 'utf8'), cipher.final()])
  return VERSION + Buffer.concat([iv, cipher.getAuthTag(), body]).toString('base64')
}

export function decryptCredentials<T>(stored: string, key?: Buffer): T {
  // Errors deliberately say nothing about the content.
  if (!stored.startsWith(VERSION)) throw new Error('Unsupported credentials format.')
  const buf = Buffer.from(stored.slice(VERSION.length), 'base64')
  if (buf.length < 12 + 16 + 1) throw new Error('Stored credentials are corrupt.')
  try {
    const decipher = createDecipheriv('aes-256-gcm', requireKey(key), buf.subarray(0, 12))
    decipher.setAuthTag(buf.subarray(12, 28))
    const plain = Buffer.concat([decipher.update(buf.subarray(28)), decipher.final()]).toString('utf8')
    return JSON.parse(plain) as T
  } catch (err) {
    if (err instanceof Error && err.message.startsWith('COURIER_CREDENTIALS_KEY')) throw err
    throw new Error('Stored credentials could not be decrypted.')
  }
}
