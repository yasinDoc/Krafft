'use client'

import { useRouter } from 'next/navigation'
import { useTransition } from 'react'
import { Languages } from 'lucide-react'
import { setLocale } from '@/lib/actions/locale'
import { useLocale, useT } from '@/lib/i18n/client'
import { cn } from '@/components/ui/utils'

/** Switches between English and Bangla (stored in a cookie for a year). */
export function LanguageToggle({ className }: { className?: string }) {
  const locale = useLocale()
  const t = useT()
  const router = useRouter()
  const [pending, start] = useTransition()
  const next = locale === 'bn' ? 'en' : 'bn'
  return (
    <button
      type="button"
      lang={next}
      aria-label={t('nav.languageLabel')}
      disabled={pending}
      onClick={() =>
        start(async () => {
          await setLocale(next)
          router.refresh()
        })
      }
      className={cn(
        'inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-ink-soft hover:bg-paper disabled:opacity-50',
        className,
      )}
    >
      <Languages className="size-4" aria-hidden />
      {t('nav.language')}
    </button>
  )
}
