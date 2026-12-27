import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight, BadgeCheck, CreditCard, Radar, Sparkles } from 'lucide-react'
import { HomeHero } from '@/components/home/hero'
import { OfferSection } from '@/components/home/offer-section'
import { SyncFreshnessNote } from '@/components/sync-status'
import { SectionHeading } from '@/components/ui/section-heading'
import { CategoryIcon } from '@/components/category-icon'
import { getAuthContext } from '@/lib/auth'
import { getActiveOfferCounts, getSavedOfferIds, getUserCardProductIds, searchOffers } from '@/lib/data/offers'
import { getReferenceData } from '@/lib/data/reference'
import { getTranslation } from '@/lib/i18n/server'
import { BRAND } from '@/lib/brand'
import { initials } from '@/lib/format'

export const metadata: Metadata = {
  alternates: { canonical: '/' },
}

const FEATURED_CATEGORIES = [
  { slug: 'fashion', label: 'Fashion', image: '/images/categories/fashion.png' },
  { slug: 'electronics', label: 'Electronics', image: '/images/categories/electronics.png' },
  { slug: 'groceries', label: 'Groceries', image: '/images/categories/groceries.png' },
  { slug: 'restaurants', label: 'Dining', image: '/images/categories/dining.png' },
  { slug: 'hotels', label: 'Hotels & travel', image: '/images/categories/travel.png' },
  { slug: 'furniture', label: 'Home & living', image: '/images/categories/home.png' },
]

export default async function HomePage() {
  const [{ t }, ctx, ref, counts] = await Promise.all([
    getTranslation(),
    getAuthContext(),
    getReferenceData(),
    getActiveOfferCounts(),
  ])

  const [myCards, savedIds] = ctx
    ? await Promise.all([getUserCardProductIds(ctx.user.id), getSavedOfferIds(ctx.user.id)])
    : [[], []]
  const saved = new Set(savedIds)
  const signedIn = Boolean(ctx)

  const [recommended, spotlight, endingSoon, weekend, installments, upcoming, trending, latest] = await Promise.all([
    myCards.length > 0
      ? searchOffers({ myCards, verified: true, perPage: 6 })
      : searchOffers({ perPage: 6 }),
    searchOffers({ perPage: 1 }),
    searchOffers({ expiringDays: 3, sort: 'expiring', verified: true, perPage: 3 }),
    searchOffers({ weekend: true, verified: true, sort: 'savings', perPage: 3 }),
    searchOffers({ installments: true, sort: 'savings', perPage: 3 }),
    searchOffers({ onlyUpcoming: true, sort: 'expiring', perPage: 3 }),
    searchOffers({ sort: 'popular', perPage: 3 }),
    searchOffers({ sort: 'newest', perPage: 6 }),
  ])

  const topBanks = [...ref.banks]
    .map((b) => ({ ...b, count: counts.byBank[b.id] ?? 0 }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8)
  const topMerchants = [...ref.merchants]
    .map((m) => ({ ...m, count: counts.byMerchant[m.id] ?? 0, category: ref.categories.find((c) => c.id === m.category_id) }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6)

  const categoriesBySlug = new Map(ref.categories.map((c) => [c.slug, c]))

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: BRAND.name,
    url: BRAND.url,
    description: BRAND.description,
    potentialAction: {
      '@type': 'SearchAction',
      target: `${BRAND.url}/explore?q={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  }

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <HomeHero
        labels={{
          badge: t('home.badge'),
          title: t('home.title'),
          subtitle: t('home.subtitle'),
          searchPlaceholder: t('home.searchPlaceholder'),
          searchButton: t('home.searchButton'),
          popular: t('home.popular'),
        }}
        stats={{
          offers: counts.total,
          banks: ref.banks.length,
          merchants: topMerchants.filter((m) => m.count > 0).length,
        }}
        spotlight={spotlight.items[0] ?? null}
      />

      <div className="page-container flex justify-center pt-4">
        <SyncFreshnessNote />
      </div>

      {/* Categories */}
      <section className="page-container pt-12">
        <SectionHeading title={t('home.browseCategories')} href="/explore" linkLabel={t('common.viewAll')} />
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {FEATURED_CATEGORIES.map((tile) => {
            const cat = categoriesBySlug.get(tile.slug)
            const count = tile.slug === 'furniture'
              ? (cat ? (counts.byCategory[cat.id] ?? 0) : 0) + (categoriesBySlug.get('home-appliances') ? (counts.byCategory[categoriesBySlug.get('home-appliances')!.id] ?? 0) : 0)
              : cat
                ? counts.byCategory[cat.id] ?? 0
                : 0
            return (
              <Link
                key={tile.slug}
                href={`/categories/${tile.slug}`}
                className="group overflow-hidden rounded-2xl border border-border bg-card transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                <div className="relative aspect-[4/3] overflow-hidden">
                  <Image
                    src={tile.image}
                    alt=""
                    fill
                    sizes="(min-width: 1024px) 16vw, (min-width: 640px) 33vw, 50vw"
                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <div className="flex items-center justify-between gap-2 px-3 py-2.5">
                  <span className="truncate text-sm font-semibold">{tile.label}</span>
                  <span className="text-xs text-muted-foreground tabular-nums">{count}</span>
                </div>
              </Link>
            )
          })}
        </div>
      </section>

      {signedIn && myCards.length > 0 ? (
        <OfferSection
          eyebrow="Personalised"
          title={t('home.recommended')}
          description="Matched to the cards in your wallet, ranked by savings, location, category fit and urgency."
          href="/dashboard"
          linkLabel="Open dashboard"
          offers={recommended.items}
          savedIds={saved}
          signedIn={signedIn}
        />
      ) : (
        <OfferSection
          title={signedIn ? t('home.recommended') : 'Featured offers this week'}
          description={
            signedIn
              ? 'Add your cards to unlock recommendations matched to your wallet.'
              : 'The strongest verified promotions right now. Sign in and add your cards for personalised matches.'
          }
          href={signedIn ? '/my-cards' : '/explore'}
          linkLabel={signedIn ? 'Add your cards' : 'Explore all'}
          offers={recommended.items}
          savedIds={saved}
          signedIn={signedIn}
        />
      )}

      <OfferSection
        eyebrow="Act fast"
        title={t('home.endingSoon')}
        href="/explore?expiring=3&sort=expiring"
        offers={endingSoon.items}
        savedIds={saved}
        signedIn={signedIn}
      />

      <OfferSection
        eyebrow="Saturday & Sunday"
        title={t('home.weekend')}
        href="/explore?valid=weekend"
        offers={weekend.items}
        savedIds={saved}
        signedIn={signedIn}
      />

      <OfferSection
        eyebrow="Pay in easy instalments"
        title={t('home.installments')}
        href="/explore?installments=1"
        offers={installments.items}
        savedIds={saved}
        signedIn={signedIn}
      />

      <OfferSection
        eyebrow="On the horizon"
        title={t('home.upcoming')}
        href="/explore?upcoming=1"
        offers={upcoming.items}
        savedIds={saved}
        signedIn={signedIn}
      />

      <OfferSection
        eyebrow="Most viewed & saved"
        title={t('home.trending')}
        href="/explore?sort=popular"
        offers={trending.items}
        savedIds={saved}
        signedIn={signedIn}
      />

      {/* Banks */}
      <section className="page-container mt-16">
        <SectionHeading title={t('home.banksHeading')} href="/banks" linkLabel={t('common.viewAll')} />
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {topBanks.map((bank) => (
            <Link
              key={bank.id}
              href={`/banks/${bank.slug}`}
              className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3.5 transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <span
                className="flex size-10 shrink-0 items-center justify-center rounded-xl text-xs font-bold text-white"
                style={{ backgroundColor: bank.accent_color ?? undefined }}
                aria-hidden="true"
              >
                {bank.short_name.slice(0, 3).toUpperCase()}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold">{bank.name}</span>
                <span className="block text-xs text-muted-foreground">{bank.count} live offers</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Merchants */}
      <section className="page-container mt-14">
        <SectionHeading title={t('home.merchantsHeading')} href="/merchants" linkLabel={t('common.viewAll')} />
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {topMerchants.map((merchant) => (
            <Link
              key={merchant.id}
              href={`/merchants/${merchant.slug}`}
              className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4 transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-accent text-sm font-bold text-accent-foreground">
                {initials(merchant.name)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{merchant.name}</span>
                <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <CategoryIcon name={merchant.category?.icon} className="size-3.5" />
                  {merchant.category?.name ?? 'Merchant'} · {merchant.count} offers
                </span>
              </span>
              <ArrowRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            </Link>
          ))}
        </div>
      </section>

      <OfferSection
        eyebrow="Freshly added"
        title={t('home.latest')}
        href="/explore?sort=newest"
        offers={latest.items}
        savedIds={saved}
        signedIn={signedIn}
      />

      {/* How it works */}
      <section className="page-container mt-16">
        <div className="relative overflow-hidden rounded-3xl border border-border bg-card p-6 sm:p-10">
          <div className="ledger-grid pointer-events-none absolute inset-0 opacity-50" aria-hidden="true" />
          <div className="relative">
            <SectionHeading title={t('home.howItWorks')} description="Three steps between you and the card benefits you already pay for." />
            <ol className="mt-8 grid gap-6 md:grid-cols-3">
              {[
                {
                  icon: Radar,
                  title: 'Search or pick your bank',
                  body: 'Type what you are shopping for, or choose your bank or category. Only verified offers from official sources are shown.',
                },
                {
                  icon: BadgeCheck,
                  title: 'Compare the verified offers',
                  body: 'Each offer shows the discount, caps, validity and the date it was last checked — filter further only if you need to.',
                },
                {
                  icon: CreditCard,
                  title: 'Confirm on the official page',
                  body: 'Every offer links to the bank or merchant source. Check the terms with your bank before you pay, and report anything that looks off.',
                },
              ].map((step, index) => (
                <li key={step.title} className="flex gap-4">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                    <step.icon className="size-5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase">Step {index + 1}</p>
                    <h3 className="mt-0.5 font-display text-base font-bold">{step.title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{step.body}</p>
                  </div>
                </li>
              ))}
            </ol>

            <div className="mt-8 flex flex-col gap-3 rounded-2xl border border-ai/25 bg-ai-soft p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <Sparkles className="mt-0.5 size-5 shrink-0 text-ai" aria-hidden="true" />
                <div>
                  <p className="text-sm font-semibold text-ai-foreground">Not sure which card to use?</p>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    Ask the AI assistant in plain English — it answers from live offers and links its sources.
                  </p>
                </div>
              </div>
              <Link
                href="/assistant"
                className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-ai px-4 text-sm font-semibold text-white transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none dark:text-[#1b0b3a]"
              >
                <CreditCard className="size-4" aria-hidden="true" />
                Try the assistant
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
