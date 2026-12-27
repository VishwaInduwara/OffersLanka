import { describe, expect, it } from 'vitest'
import { DEFAULT_LOCALE, LANGUAGES, LOCALES, htmlLang, isLocale, resolveLocale, textDirection } from '@/lib/i18n/config'
import { createTranslator, getDictionary } from '@/lib/i18n/dictionaries'

describe('i18n config', () => {
  it('exposes English, Sinhala and Tamil with English as default', () => {
    expect(LOCALES).toEqual(['en', 'si', 'ta'])
    expect(DEFAULT_LOCALE).toBe('en')
    expect(LANGUAGES.map((language) => language.code)).toEqual(['en', 'si', 'ta'])
    expect(LANGUAGES.map((language) => language.label)).toEqual(['English', 'සිංහල', 'தமிழ்'])
  })

  it('validates and falls back unsupported locale values', () => {
    expect(isLocale('si')).toBe(true)
    expect(isLocale('fr')).toBe(false)
    expect(isLocale(undefined)).toBe(false)
    expect(resolveLocale('ta')).toBe('ta')
    expect(resolveLocale('fr')).toBe('en')
    expect(resolveLocale(null)).toBe('en')
  })

  it('maps locales to html lang attributes and text direction', () => {
    expect(htmlLang('en')).toBe('en')
    expect(htmlLang('si')).toBe('si')
    expect(htmlLang('ta')).toBe('ta')
    expect(textDirection('si')).toBe('ltr')
  })
})

describe('i18n dictionaries', () => {
  it('resolves keys for every supported locale', () => {
    for (const locale of LOCALES) {
      const t = createTranslator(locale)
      expect(t('nav.home').length).toBeGreaterThan(0)
      expect(t('home.title').length).toBeGreaterThan(0)
    }
  })

  it('falls back to English for unknown keys', () => {
    const si = getDictionary('si')
    const t = createTranslator('si')
    expect(t('common.search')).toBe(si['common.search'])
    expect(t('missing.key')).toBe('missing.key')
  })
})
