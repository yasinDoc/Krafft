import 'server-only'
import { createAdminClient } from '@/lib/supabase/admin'
import { decryptCredentials } from './crypto'
import { getCourier } from './index'
import type { CourierClient, CourierCredentials, CourierId, PathaoCredentials, SteadfastCredentials } from './types'

/** Courier label used on order items and in messages. */
export function courierName(courier: CourierId) {
  return courier === 'steadfast' ? 'Steadfast' : 'Pathao'
}

export type LoadedAccount = { client: CourierClient; webhookSecret: string; label: string }

/**
 * Loads and decrypts one creator's courier account (service role). Returns null
 * if it isn't connected. Throws only on our own failures (DB, key, corrupt data).
 */
export async function loadCourierAccount(creatorId: string, courier: CourierId): Promise<LoadedAccount | null> {
  const { data, error } = await createAdminClient()
    .from('creator_courier_accounts')
    .select('credentials, webhook_secret, label')
    .eq('creator_id', creatorId)
    .eq('courier', courier)
    .maybeSingle()
  if (error) throw new Error(`Could not load courier account: ${error.message}`)
  if (!data) return null
  const account =
    courier === 'steadfast'
      ? ({ courier, credentials: decryptCredentials<SteadfastCredentials>(data.credentials) } satisfies CourierCredentials)
      : ({ courier, credentials: decryptCredentials<PathaoCredentials>(data.credentials) } satisfies CourierCredentials)
  return { client: getCourier(account), webhookSecret: data.webhook_secret, label: data.label }
}
