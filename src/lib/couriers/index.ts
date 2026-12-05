import 'server-only'
import { createPathaoClient } from './pathao'
import { createSteadfastClient } from './steadfast'
import { COURIER_IDS, type CourierClient, type CourierCredentials, type CourierId } from './types'

export * from './types'
export { codAmountFor } from './cod'

export function isCourierId(value: unknown): value is CourierId {
  return typeof value === 'string' && (COURIER_IDS as readonly string[]).includes(value)
}

/** Builds a client from one creator's decrypted credentials. */
export function getCourier(account: CourierCredentials): CourierClient {
  switch (account.courier) {
    case 'steadfast':
      return createSteadfastClient(account.credentials)
    case 'pathao':
      return createPathaoClient(account.credentials)
  }
}
