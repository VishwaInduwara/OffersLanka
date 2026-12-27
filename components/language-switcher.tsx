'use client'

import { useEffect, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Globe, Loader2 } from 'lucide-react'
import { LANGUAGES, getLanguage, isLocale, type Locale } from '@/lib/i18n/config'
import { setLanguageAction } from '@/lib/i18n/actions'
import { cn } from '@/lib/utils'

export function LanguageSwitcher({ locale, className }: { locale: Locale; className?: string }) {
  const router = useRouter()
  const [selected, setSelected] = useState<Locale>(locale)
  const [isPending, startTransition] = useTransition()

  useEffect(() => {
    setSelected(locale)
  }, [locale])

  function onChange(value: string) {
    if (!isLocale(value) || value === locale) {
      setSelected(locale)
      return
    }

    const next = value
    setSelected(next)
    startTransition(async () => {
      const result = await setLanguageAction(next)
      if (!result.ok) {
        setSelected(locale)
        return
      }
      document.documentElement.lang = getLanguage(next).htmlLang
      router.refresh()
    })
  }

  return (
    <label className={cn('relative inline-flex items-center', className)}>
      <span className="sr-only">Language</span>
      <Globe className="pointer-events-none absolute left-2.5 size-3.5 text-muted-foreground" aria-hidden="true" />
      <select
        value={selected}
        onChange={(event) => onChange(event.target.value)}
        disabled={isPending}
        aria-busy={isPending}
        className="h-8 appearance-none rounded-full border border-border bg-card py-1 pr-2.5 pl-7 text-xs font-medium text-foreground transition-colors hover:border-primary/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:cursor-wait disabled:opacity-70"
      >
        {LANGUAGES.map((language) => (
          <option key={language.code} value={language.code} lang={language.htmlLang}>
            {language.label}
          </option>
        ))}
      </select>
      {isPending ? (
        <Loader2 className="pointer-events-none absolute right-1.5 size-3 animate-spin text-muted-foreground" aria-hidden="true" />
      ) : null}
    </label>
  )
}
