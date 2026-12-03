/**
 * An image URL is accepted only if it was uploaded through Krafft's signed
 * uploads: our Cloudinary cloud, inside the uploader's own folder
 * (krafft/<kind>/<userId>/). This stops creators from embedding images hosted
 * on other Cloudinary accounts or in another user's folder.
 */
export function isOwnUpload(
  url: string,
  opts: { userId: string; kind: 'products' | 'shops'; cloudName?: string },
) {
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    return false
  }
  if (parsed.protocol !== 'https:' || parsed.hostname !== 'res.cloudinary.com') return false
  if (parsed.search || parsed.hash) return false

  const segments = parsed.pathname.split('/').filter(Boolean)
  // /<cloud>/image/upload/[v123/]krafft/<kind>/<userId>/<file>
  const [cloud, resource, type, ...rest] = segments
  if (opts.cloudName && cloud !== opts.cloudName) return false
  if (resource !== 'image' || type !== 'upload') return false
  const path = rest[0] && /^v\d+$/.test(rest[0]) ? rest.slice(1) : rest
  return path.length === 4 && path[0] === 'krafft' && path[1] === opts.kind && path[2] === opts.userId
}
