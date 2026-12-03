import 'server-only'
import { createHash } from 'node:crypto'
import { publicEnv, serverEnv } from '@/lib/env'

export const ALLOWED_FORMATS = 'jpg,jpeg,png,webp,heic,avif'
export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024

/**
 * Signs a direct-to-Cloudinary upload for one user. Only signed uploads are
 * accepted (configure the account with no unsigned presets), so random
 * visitors cannot upload to our account. Signature: SHA-1 of the sorted params
 * plus the API secret, per Cloudinary docs.
 */
export function signUpload(userId: string, kind: 'products' | 'shops') {
  const env = serverEnv()
  const cloudName = publicEnv().NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME
  if (!cloudName || !env.CLOUDINARY_API_KEY || !env.CLOUDINARY_API_SECRET) {
    throw new Error('Image uploads are not configured.')
  }
  const params = {
    allowed_formats: ALLOWED_FORMATS,
    folder: `krafft/${kind}/${userId}`,
    timestamp: String(Math.floor(Date.now() / 1000)),
  }
  const toSign = (Object.keys(params) as (keyof typeof params)[])
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join('&')
  const signature = createHash('sha1').update(toSign + env.CLOUDINARY_API_SECRET).digest('hex')
  return { cloudName, apiKey: env.CLOUDINARY_API_KEY, signature, ...params }
}
