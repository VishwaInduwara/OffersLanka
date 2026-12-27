// Client-safe i18n module: language metadata, dictionaries and pure helpers only.
// Request-scoped locale detection lives in ./server.ts and is never re-exported from here.
import en from './messages/en.json'
import si from './messages/si.json'
import ta from './messages/ta.json'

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

/** Validated fallback: missing or unsupported values resolve to the default locale. */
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

export type Dictionary = Record<string, string>

export type Translator = (key: string) => string

const EN = en as Dictionary

// Non-English dictionaries are partial: any missing key falls back to English.
const DICTIONARIES: Record<Locale, Dictionary> = {
  en: EN,
  si: { ...EN, ...(si as Dictionary) },
  ta: { ...EN, ...(ta as Dictionary) },
}

export function getDictionary(locale: Locale): Dictionary {
  return DICTIONARIES[locale] ?? EN
}

/** Creates a translator bound to a dictionary; falls back to English keys, then the key itself. */
export function translator(dict: Dictionary): Translator {
  return (key: string): string => dict[key] ?? EN[key] ?? key
}

export function createTranslator(locale: Locale = DEFAULT_LOCALE): Translator {
  return translator(getDictionary(locale))
}
