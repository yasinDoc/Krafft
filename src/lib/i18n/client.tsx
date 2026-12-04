'use client'

import { createContext, useContext, useMemo } from 'react'
import { DEFAULT_LOCALE, translator, type Locale } from './core'

const LocaleContext = createContext<Locale>(DEFAULT_LOCALE)

export function LocaleProvider({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>
}

export function useLocale() {
  return useContext(LocaleContext)
}

/** Translator for client components. */
export function useT() {
  const locale = useLocale()
  return useMemo(() => translator(locale), [locale])
}
