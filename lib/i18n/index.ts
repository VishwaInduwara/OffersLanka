import { cookies } from 'next/headers'
import en from './messages/en.json'
import si from './messages/si.json'
import ta from './messages/ta.json'
import { SUPPORTED_LANGUAGES, type LanguageCode } from '@/lib/brand'
import { LANGUAGE_COOKIE } from './constants'

export { LANGUAGE_COOKIE }

export type Dictionary = Record<string, string>

const EN = en as Dictionary
const DICTS: Record<LanguageCode, Dictionary> = {
  en: EN,
  si: { ...EN, ...(si as Dictionary) },
  ta: { ...EN, ...(ta as Dictionary) },
}

export function isLanguage(value: string | undefined | null): value is LanguageCode {
  return value === 'en' || value === 'si' || value === 'ta'
}

export function getDictionary(locale: LanguageCode): Dictionary {
  return DICTS[locale] ?? EN
}

/** Creates a translator bound to a dictionary; falls back to English keys. */
export function translator(dict: Dictionary) {
  return (key: string): string => dict[key] ?? EN[key] ?? key
}

export function htmlLang(locale: LanguageCode): string {
  return SUPPORTED_LANGUAGES.find((l) => l.code === locale)?.htmlLang ?? 'en'
}

export async function getLocale(): Promise<LanguageCode> {
  const store = await cookies()
  const value = store.get(LANGUAGE_COOKIE)?.value
  return isLanguage(value) ? value : 'en'
}

export async function getTranslation() {
  const locale = await getLocale()
  const dict = getDictionary(locale)
  return { locale, dict, t: translator(dict) }
}
