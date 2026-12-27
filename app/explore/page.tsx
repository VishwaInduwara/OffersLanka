import type { Metadata } from 'next'
import { Suspense } from 'react'
import { SearchX } from 'lucide-react'
import { ShareBar } from '@/components/explore/share-bar'
import { ActiveFilterChips, FilterPanel, type ActiveChip } from '@/components/explore/filter-panel'
import { SortSelect } from '@/components/explore/sort-select'
import { Pagination } from '@/components/explore/pagination'
import { OfferGrid } from '@/components/offer/offer-grid'
import { getAuthContext } from '@/lib/auth'
import { getReferenceData } from '@/lib/data/reference'
import { getSavedOfferIds, getUserCardProductIds, searchOffers } from '@/lib/data/offers'
import { getTranslation } from '@/lib/i18n/server'
import { formatCurrency } from '@/lib/format'
import {
  countActiveFilters,
  exploreQueryToSearchParamsForRpc,
  parseExploreParams,
  type RawSearchParams,
} from '@/lib/search-params'

type PageProps = { searchParams: Promise<RawSearchParams> }

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const raw = await searchParams
  const q = parseExploreParams(raw)
  const parts: string[] = []
  if (q.q) parts.push(`“${q.q}”`)
  if (q.bank) parts.push('bank offers')
  if (q.category) parts.push('category')
  const title = q.q ? `Offers matching ${q.q}` : 'Explore card offers in Sri Lanka'
  return {
    title,
    description:
      'Filter credit and debit card offers by bank, card type, category, location and validity — discounts, cashback and 0% interest installments.',
    alternates: { canonical: '/explore' },
    robots: parts.length > 1 ? { index: false, follow: true } : undefined,
  }
}

export default async function ExplorePage({ searchParams }: PageProps) {
  const raw = await searchParams
  const query = parseExploreParams(raw)

  const [{ t }, ctx, ref] = await Promise.all([getTranslation(), getAuthContext(), getReferenceData()])
  const [myCards, savedIds] = ctx
    ? await Promise.all([getUserCardProductIds(ctx.user.id), getSavedOfferIds(ctx.user.id)])
    : [[], []]

  const rpcParams = exploreQueryToSearchParamsForRpc(query, myCards)
  const result = await searchOffers(rpcParams)

  const chips: ActiveChip[] = []
  const bank = ref.banks.find((b) => b.slug === query.bank)
  const category = ref.categories.find((c) => c.slug === query.category)
  const district = ref.districts.find((d) => d.slug === query.district)
  const city = ref.cities.find((c) => c.slug === query.city)
  if (query.q) chips.push({ key: 'q', label: `“${query.q}”` })
  if (bank) chips.push({ key: 'bank', label: bank.name })
  if (category) chips.push({ key: 'category', label: category.name })
  if (query.cardKind) chips.push({ key: 'cardKind', label: `${query.cardKind} cards` })
  if (query.network) chips.push({ key: 'network', label: query.network })
  if (query.discountType) chips.push({ key: 'discountType', label: query.discountType })
  if (query.min) chips.push({ key: 'min', label: `${query.min}%+ discount` })
  if (query.budget) chips.push({ key: 'budget', label: `Min. spend ≤ ${formatCurrency(query.budget)}` })
  if (district) chips.push({ key: 'district', label: district.name })
  if (city) chips.push({ key: 'city', label: city.name })
  if (query.valid) chips.push({ key: 'valid', label: `Valid: ${query.valid}` })
  if (query.expiring) chips.push({ key: 'expiring', label: `Expires in ${query.expiring} days` })
  if (query.verified) chips.push({ key: 'verified', label: 'Verified only' })
  if (query.online) chips.push({ key: 'online', label: 'Online' })
  if (query.installments) chips.push({ key: 'installments', label: 'Installments' })
  if (query.cashback) chips.push({ key: 'cashback', label: 'Cashback' })
  if (query.upcoming) chips.push({ key: 'upcoming', label: 'Includes upcoming' })
  if (query.mycards && myCards.length > 0) chips.push({ key: 'mycards', label: 'My cards only' })

  const activeCount = countActiveFilters(query)

  return (
    <div className="page-container py-8">
      <header className="max-w-3xl">
        <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">{t('explore.title')}</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">{t('explore.subtitle')}</p>
      </header>

      <div className="mt-8 grid gap-6 lg:grid-cols-[17.5rem_1fr]">
        <FilterPanel
          query={query}
          banks={ref.banks}
          categories={ref.categories}
          districts={ref.districts}
          cities={ref.cities}
          signedIn={Boolean(ctx)}
          hasCards={myCards.length > 0}
        />

        <section aria-label="Offer results" className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground" role="status" aria-live="polite">
              <span className="font-semibold text-foreground tabular-nums">{result.total}</span> {t('explore.results')}
              {activeCount > 0 && <span className="ml-1">· {activeCount} filters</span>}
            </p>
            <div className="flex items-center gap-2">
              <ShareBar />
              <Suspense fallback={null}>
                <SortSelect value={query.sort ?? 'recommended'} />
              </Suspense>
            </div>
          </div>

          {chips.length > 0 && (
            <div className="mt-3">
              <ActiveFilterChips query={query} chips={chips} />
            </div>
          )}

          {result.items.length === 0 ? (
            <div className="mt-8 flex flex-col items-center justify-center rounded-3xl border border-dashed border-border bg-card px-6 py-16 text-center">
              <span className="flex size-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
                <SearchX className="size-6" aria-hidden="true" />
              </span>
              <h2 className="mt-4 font-display text-lg font-bold">{t('common.noResults')}</h2>
              <p className="mt-1 max-w-sm text-sm leading-relaxed text-muted-foreground">
                Try removing a filter, widening your budget, or checking upcoming offers.
              </p>
              <a
                href="/explore"
                className="mt-5 inline-flex h-10 items-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
              >
                {t('common.resetFilters')}
              </a>
            </div>
          ) : (
            <OfferGrid
              offers={result.items}
              savedIds={new Set(savedIds)}
              signedIn={Boolean(ctx)}
              className="mt-5"
            />
          )}

          <Pagination query={query} page={result.page} pageCount={result.pageCount} />
        </section>
      </div>
    </div>
  )
}
