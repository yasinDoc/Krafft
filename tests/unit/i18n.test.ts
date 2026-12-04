import { describe, expect, it } from 'vitest'
import { isLocale, translator } from '@/lib/i18n/core'
import { bn, en } from '@/lib/i18n/messages'

const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort()

describe('i18n', () => {
  it('Bangla has every English key and nothing extra', () => {
    expect(Object.keys(bn).sort()).toEqual(Object.keys(en).sort())
  })

  it('every translation keeps the same {placeholders}', () => {
    for (const key of Object.keys(en) as (keyof typeof en)[]) {
      expect(placeholders(bn[key]), key).toEqual(placeholders(en[key]))
    }
  })

  it('no Bangla string is empty or left in English by accident', () => {
    const allowedSame = new Set(['nav.language']) // the toggle shows the *other* language
    for (const key of Object.keys(en) as (keyof typeof en)[]) {
      expect(bn[key].trim(), key).not.toBe('')
      if (!allowedSame.has(key) && /[a-z]{4,}/i.test(en[key])) {
        expect(/[\u0980-\u09FF]/.test(bn[key]), `${key} should contain Bangla`).toBe(true)
      }
    }
  })

  it('interpolates and falls back safely', () => {
    expect(translator('en')('list.pieces', { n: 3 })).toBe('3 pieces')
    expect(translator('bn')('list.pieces', { n: 3 })).toBe('3টি পণ্য')
    expect(translator('en')('nav.hi', {})).toBe('Hi, {name}')
  })

  it('only accepts supported locales', () => {
    expect(isLocale('bn')).toBe(true)
    expect(isLocale('fr')).toBe(false)
    expect(isLocale(undefined)).toBe(false)
  })
})
