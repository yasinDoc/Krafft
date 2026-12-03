import 'server-only'
import { revalidateTag } from 'next/cache'

/** Tag on every cached public catalog read (products, shops, reviews). */
export const CATALOG_TAG = 'catalog'

/** Seconds a cached catalog read may live without an explicit invalidation. */
export const CATALOG_TTL = 300

/**
 * Call after anything that changes what shoppers see: product edits, stock
 * changes (orders, cancellations, expiry), reviews, shop approval.
 * Expires immediately so the next visitor gets fresh data.
 */
export function invalidateCatalog() {
  try {
    revalidateTag(CATALOG_TAG, { expire: 0 })
  } catch (err) {
    // Outside a request context (e.g. tests) there is nothing to invalidate.
    console.warn('[cache] invalidateCatalog skipped', err instanceof Error ? err.message : err)
  }
}
