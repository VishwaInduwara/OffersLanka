// Centralised brand configuration. Change values here to re-brand the platform.
export const BRAND = {
  name: 'OffersLanka',
  shortName: 'OffersLanka',
  domain: 'offerslanka.lk',
  url: process.env.NEXT_PUBLIC_SITE_URL ?? 'https://offerslanka.lk',
  tagline: "Sri Lanka's credit & debit card offer finder",
  description:
    'Discover credit and debit card promotions from banks across Sri Lanka. Compare discounts, cashback and 0% interest installment plans for the cards you already hold.',
  colors: {
    light: {
      background: '#F8FAFC',
      royal: '#2563EB',
      emerald: '#047857',
      violet: '#6D28D9',
      warning: '#B45309',
      danger: '#DC2626',
    },
    dark: {
      background: '#080D17',
      royal: '#60A5FA',
      emerald: '#34D399',
      violet: '#A78BFA',
      warning: '#FBBF24',
      danger: '#F87171',
    },
  },
  supportEmail: 'hello@offerslanka.lk',
} as const

export const SUPPORTED_LANGUAGES = [
  { code: 'en', label: 'English', short: 'EN', htmlLang: 'en' },
  { code: 'si', label: 'සිංහල', short: 'සිං', htmlLang: 'si' },
  { code: 'ta', label: 'தமிழ்', short: 'தமி', htmlLang: 'ta' },
] as const

export type LanguageCode = (typeof SUPPORTED_LANGUAGES)[number]['code']
