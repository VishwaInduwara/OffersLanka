import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight, Store } from 'lucide-react'
import { CategoryIcon } from '@/components/category-icon'
import { getActiveOfferCounts } from '@/lib/data/offers'
import { getReferenceData } from '@/lib/data/reference'
import { initials } from '@/lib/format'

export const metadata: Metadata = {
  title: 'Merchants with card offers',
  description: 'Browse shops, restaurants, hotels and service providers with live credit and debit card offers in Sri Lanka.',
  alternates: { canonical: '/merchants' },
}

export default async function MerchantsPage() {
  const [ref, counts] = await Promise.all([getReferenceData(), getActiveOfferCounts()])
  const categoryMap = new Map(ref.categories.map((c) => [c.id, c]))

  const groups = ref.categories
    .map((category) => ({
      category,
      merchants: ref.merchants
        .filter((m) => m.category_id === category.id)
        .map((m) => ({ ...m, offers: counts.byMerchant[m.id] ?? 0 }))
        .sort((a, b) => b.offers - a.offers || a.name.localeCompare(b.name)),
    }))
    .filter((g) => g.merchants.length > 0)

  const otherMerchants = ref.merchants
    .filter((m) => !m.category_id)
    .map((m) => ({ ...m, offers: counts.byMerchant[m.id] ?? 0 }))
    .sort((a, b) => b.offers - a.offers || a.name.localeCompare(b.name))

  return (
    <div className="page-container py-8 sm:py-10">
      <header className="max-w-3xl">
        <p className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.14em] text-primary uppercase">
          <Store className="size-3.5" aria-hidden="true" />
          Merchant directory
        </p>
        <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">Merchants with card offers</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">
          {ref.merchants.length} merchants across {groups.length} categories. Open a merchant to see every card offer
          they currently accept.
        </p>
      </header>

      <div className="mt-8 space-y-8">
        {groups.map(({ category, merchants }) => (
          <section key={category.id} aria-labelledby={`cat-${category.slug}`}>
            <div className="flex items-center justify-between gap-3">
              <h2 id={`cat-${category.slug}`} className="flex items-center gap-2 font-display text-lg font-bold">
                <CategoryIcon name={category.icon} className="size-4 text-primary" />
                {category.name}
              </h2>
              <Link
                href={`/categories/${category.slug}`}
                className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
              >
                View offers
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </div>
            <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {merchants.map((merchant) => (
                <li key={merchant.id}>
                  <Link
                    href={`/merchants/${merchant.slug}`}
                    className="flex h-full items-center gap-3 rounded-2xl border border-border bg-card p-4 transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                  >
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-accent text-sm font-bold text-accent-foreground">
                      {initials(merchant.name)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{merchant.name}</span>
                      <span className="block text-xs text-muted-foreground">
                        {merchant.offers} live {merchant.offers === 1 ? 'offer' : 'offers'}
                        {merchant.is_demo ? ' · demo' : ''}
                      </span>
                    </span>
                    <ArrowRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
            {/* keep categoryMap referenced for potential empty-state rendering */}
            {categoryMap.size === 0 && null}
          </section>
        ))}

        {otherMerchants.length > 0 && (
          <section aria-labelledby="cat-other">
            <div className="flex items-center justify-between gap-3">
              <h2 id="cat-other" className="flex items-center gap-2 font-display text-lg font-bold">
                <Store className="size-4 text-primary" aria-hidden="true" />
                Other merchants
              </h2>
            </div>
            <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {otherMerchants.map((merchant) => (
                <li key={merchant.id}>
                  <Link
                    href={`/merchants/${merchant.slug}`}
                    className="flex h-full items-center gap-3 rounded-2xl border border-border bg-card p-4 transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                  >
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-accent text-sm font-bold text-accent-foreground">
                      {initials(merchant.name)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{merchant.name}</span>
                      <span className="block text-xs text-muted-foreground">
                        {merchant.offers} live {merchant.offers === 1 ? 'offer' : 'offers'}
                        {merchant.is_demo ? ' · demo' : ''}
                      </span>
                    </span>
                    <ArrowRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  )
}
