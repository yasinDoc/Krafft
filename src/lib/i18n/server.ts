import 'server-only'
import { cookies } from 'next/headers'
import { cache } from 'react'
import { DEFAULT_LOCALE, isLocale, LOCALE_COOKIE, translator, type Locale } from './core'

/** The visitor's chosen language (cookie), deduped per request. */
export const getLocale = cache(async (): Promise<Locale> => {
  const value = (await cookies()).get(LOCALE_COOKIE)?.value
  return isLocale(value) ? value : DEFAULT_LOCALE
})

export async function getT() {
  return translator(await getLocale())
}
