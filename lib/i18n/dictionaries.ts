// Client-safe dictionary loading. Pure functions over static JSON, no request APIs.
import en from './messages/en.json'
import si from './messages/si.json'
import ta from './messages/ta.json'
import { DEFAULT_LOCALE, type Locale } from './config'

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
