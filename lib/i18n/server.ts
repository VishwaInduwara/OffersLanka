import 'server-only'

import { cookies } from 'next/headers'
import { DEFAULT_LOCALE, LANGUAGE_COOKIE, isLocale, type Locale } from './config'
import { getDictionary, translator, type Dictionary, type Translator } from './dictionaries'

/** Reads the active locale from the request cookie. Missing or unsupported values fall back to English. */
export async function getLocale(): Promise<Locale> {
  const cookieStore = await cookies()
  const value = cookieStore.get(LANGUAGE_COOKIE)?.value
  return isLocale(value) ? value : DEFAULT_LOCALE
}

export interface Translation {
  locale: Locale
  dict: Dictionary
  t: Translator
}

/** Loads the active locale and its dictionary for Server Components, layouts and Route Handlers. */
export async function getTranslation(): Promise<Translation> {
  const locale = await getLocale()
  const dict = getDictionary(locale)
  return { locale, dict, t: translator(dict) }
}
