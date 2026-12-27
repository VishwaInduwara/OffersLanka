// Client-safe locale configuration. Never import server-only APIs (next/headers, server-only) here.

export const LOCALES = ['en', 'si', 'ta'] as const

export type Locale = (typeof LOCALES)[number]

export const DEFAULT_LOCALE: Locale = 'en'

export const LANGUAGE_COOKIE = 'ol_lang'

export const LANGUAGE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365

export interface Language {
  code: Locale
  /** Endonym shown in the language switcher. */
  label: string
  short: string
  /** Value for the <html lang> attribute. */
  htmlLang: string
  dir: 'ltr' | 'rtl'
}

export const LANGUAGES: readonly Language[] = [
  { code: 'en', label: 'English', short: 'EN', htmlLang: 'en', dir: 'ltr' },
  { code: 'si', label: 'සිංහල', short: 'සිං', htmlLang: 'si', dir: 'ltr' },
  { code: 'ta', label: 'தமிழ்', short: 'தமி', htmlLang: 'ta', dir: 'ltr' },
]

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (LOCALES as readonly string[]).includes(value)
}

/** Validated fallback: anything missing or unsupported resolves to the default locale. */
export function resolveLocale(value: unknown): Locale {
  return isLocale(value) ? value : DEFAULT_LOCALE
}

export function getLanguage(locale: Locale): Language {
  return LANGUAGES.find((language) => language.code === locale) ?? LANGUAGES[0]
}

export function htmlLang(locale: Locale): string {
  return getLanguage(locale).htmlLang
}

export function textDirection(locale: Locale): Language['dir'] {
  return getLanguage(locale).dir
}
