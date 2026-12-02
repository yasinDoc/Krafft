'use client'

/**
 * next/image loader. Cloudinary images are resized/converted by Cloudinary's
 * CDN (no Next.js image optimizer needed); other sources pass through.
 */
export default function imageLoader({ src, width, quality }: { src: string; width: number; quality?: number }) {
  if (src.startsWith('https://res.cloudinary.com/') && src.includes('/image/upload/')) {
    const q = quality ? `q_${quality}` : 'q_auto'
    return src.replace('/image/upload/', `/image/upload/f_auto,${q},c_limit,w_${width}/`)
  }
  return src
}
