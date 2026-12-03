import { describe, expect, it } from 'vitest'
import { isOwnUpload } from '@/lib/image-ownership'

const uid = '3f1c2b4a-5d6e-4f70-8a9b-0c1d2e3f4a5b'
const opts = { userId: uid, kind: 'products' as const, cloudName: 'krafftcloud' }

describe('isOwnUpload', () => {
  it('accepts our cloud + own folder, with or without a version', () => {
    expect(isOwnUpload(`https://res.cloudinary.com/krafftcloud/image/upload/v1796326628/krafft/products/${uid}/abc.jpg`, opts)).toBe(true)
    expect(isOwnUpload(`https://res.cloudinary.com/krafftcloud/image/upload/krafft/products/${uid}/abc.jpg`, opts)).toBe(true)
  })
  it.each([
    ['another cloud', `https://res.cloudinary.com/evil/image/upload/v1/krafft/products/${uid}/a.jpg`],
    ["another user's folder", 'https://res.cloudinary.com/krafftcloud/image/upload/v1/krafft/products/someone-else/a.jpg'],
    ['wrong kind', `https://res.cloudinary.com/krafftcloud/image/upload/v1/krafft/shops/${uid}/a.jpg`],
    ['nested path', `https://res.cloudinary.com/krafftcloud/image/upload/v1/krafft/products/${uid}/x/a.jpg`],
    ['traversal', `https://res.cloudinary.com/krafftcloud/image/upload/v1/krafft/products/${uid}/../other/a.jpg`],
    ['other host', `https://evil.com/krafftcloud/image/upload/v1/krafft/products/${uid}/a.jpg`],
    ['http', `http://res.cloudinary.com/krafftcloud/image/upload/v1/krafft/products/${uid}/a.jpg`],
    ['query string', `https://res.cloudinary.com/krafftcloud/image/upload/v1/krafft/products/${uid}/a.jpg?x=1`],
    ['video', `https://res.cloudinary.com/krafftcloud/video/upload/v1/krafft/products/${uid}/a.mp4`],
    ['not a url', 'javascript:alert(1)'],
  ])('rejects %s', (_label, url) => {
    expect(isOwnUpload(url, opts)).toBe(false)
  })
})
