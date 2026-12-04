import { bn, en, type MessageKey, type Messages } from './messages'

export const LOCALES = ['en', 'bn'] as const
export type Locale = (typeof LOCALES)[number]
export const DEFAULT_LOCALE: Locale = 'en'
export const LOCALE_COOKIE = 'krafft-lang'

const dictionaries: Record<Locale, Messages> = { en, bn }

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (LOCALES as readonly string[]).includes(value)
}

export type Translate = (key: MessageKey, vars?: Record<string, string | number>) => string

/** Builds a translator; falls back to English for any missing string. */
export function translator(locale: Locale): Translate {
  const dict = dictionaries[locale]
  return (key, vars) => {
    const template = dict[key] ?? en[key] ?? key
    return vars ? template.replace(/\{(\w+)\}/g, (m, name: string) => (name in vars ? String(vars[name]) : m)) : template
  }
}
