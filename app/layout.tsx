import type { Metadata, Viewport } from 'next'
import { Inter, Manrope, Noto_Sans_Sinhala, Noto_Sans_Tamil } from 'next/font/google'
import './globals.css'
import { BRAND } from '@/lib/brand'
import { htmlLang } from '@/lib/i18n'
import { getLocale } from '@/lib/i18n/server'
import { ThemeProvider, themeInitScript } from '@/components/theme-provider'
import { AppToaster } from '@/components/app-toaster'
import { SiteHeader } from '@/components/site-header'
import { SiteFooter } from '@/components/site-footer'
import { ServiceWorkerRegister } from '@/components/service-worker-register'
import { CompareBar } from '@/components/compare/compare-bar'
import { SyncWarningBanner } from '@/components/sync-status'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' })
const manrope = Manrope({ subsets: ['latin'], variable: '--font-manrope', display: 'swap' })
const sinhala = Noto_Sans_Sinhala({
  subsets: ['sinhala'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sinhala',
  display: 'swap',
})
const tamil = Noto_Sans_Tamil({
  subsets: ['tamil'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-tamil',
  display: 'swap',
})

export const metadata: Metadata = {
  metadataBase: new URL(BRAND.url),
  title: {
    default: `${BRAND.name} — ${BRAND.tagline}`,
    template: `%s · ${BRAND.name}`,
  },
  description: BRAND.description,
  applicationName: BRAND.name,
  keywords: [
    'Sri Lanka credit card offers',
    'card promotions Sri Lanka',
    'bank card discounts',
    '0% interest installments Sri Lanka',
    'cashback offers',
    'OffersLanka',
  ],
  authors: [{ name: BRAND.name }],
  openGraph: {
    type: 'website',
    siteName: BRAND.name,
    title: `${BRAND.name} — ${BRAND.tagline}`,
    description: BRAND.description,
    url: BRAND.url,
    locale: 'en_LK',
  },
  twitter: {
    card: 'summary_large_image',
    title: `${BRAND.name} — ${BRAND.tagline}`,
    description: BRAND.description,
  },
  alternates: { canonical: '/' },
  formatDetection: { telephone: false },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: BRAND.colors.light.background },
    { media: '(prefers-color-scheme: dark)', color: BRAND.colors.dark.background },
  ],
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale()

  return (
    <html
      lang={htmlLang(locale)}
      className={`${inter.variable} ${manrope.variable} ${sinhala.variable} ${tamil.variable} bg-background`}
      suppressHydrationWarning
      data-scroll-behavior="smooth"
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="flex min-h-dvh flex-col bg-background font-sans text-foreground antialiased">
        <ThemeProvider>
          <a
            href="#main"
            className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground"
          >
            Skip to content
          </a>
          <SiteHeader />
          <SyncWarningBanner />
          <main id="main" className="flex-1">
            {children}
          </main>
          <SiteFooter />
          <AppToaster />
          <CompareBar />
          <ServiceWorkerRegister />
        </ThemeProvider>
      </body>
    </html>
  )
}
