// Client-safe shared exports only. Server-only locale detection lives in ./server.ts.
export {
  LOCALES,
  LANGUAGES,
  DEFAULT_LOCALE,
  LANGUAGE_COOKIE,
  LANGUAGE_COOKIE_MAX_AGE,
  isLocale,
  resolveLocale,
  getLanguage,
  htmlLang,
  textDirection,
  type Locale,
  type Language,
} from './config'

export { getDictionary, translator, createTranslator, type Dictionary, type Translator } from './dictionaries'
