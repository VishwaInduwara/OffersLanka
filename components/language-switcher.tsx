'use client'

import { useRouter } from 'next/navigation'
import { Globe } from 'lucide-react'
import { SUPPORTED_LANGUAGES, type LanguageCode } from '@/lib/brand'
import { LANGUAGE_COOKIE } from '@/lib/i18n/constants'
import { cn } from '@/lib/utils'

export function LanguageSwitcher({ locale, className }: { locale: LanguageCode; className?: string }) {
  const router = useRouter()

  function onChange(next: LanguageCode) {
    document.cookie = `${LANGUAGE_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`
    router.refresh()
  }

  return (
    <label className={cn('relative inline-flex items-center', className)}>
      <span className="sr-only">Language</span>
      <Globe className="pointer-events-none absolute left-2.5 size-3.5 text-muted-foreground" aria-hidden="true" />
      <select
        value={locale}
        onChange={(e) => onChange(e.target.value as LanguageCode)}
        className="h-8 appearance-none rounded-full border border-border bg-card py-1 pr-2.5 pl-7 text-xs font-medium text-foreground transition-colors hover:border-primary/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        {SUPPORTED_LANGUAGES.map((l) => (
          <option key={l.code} value={l.code}>
            {l.label}
          </option>
        ))}
      </select>
    </label>
  )
}
