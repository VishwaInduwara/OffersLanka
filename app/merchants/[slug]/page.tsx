import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ExternalLink, MapPin, Store } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { SectionHeading } from '@/components/ui/section-heading'
import { OfferGrid } from '@/components/offer/offer-grid'
import { CategoryIcon } from '@/components/category-icon'
import { getAuthContext } from '@/lib/auth'
import { getSavedOfferIds, searchOffers } from '@/lib/data/offers'
import { getReferenceData } from '@/lib/data/reference'
import { getTranslation } from '@/lib/i18n/server'
import { initials } from '@/lib/format'
import { createClient } from '@/lib/supabase/server'

type PageProps = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params
  const ref = await getReferenceData()
  const merchant = ref.merchants.find((m) => m.slug === slug)
  if (!merchant) return { title: 'Merchant not found' }
  return {
    title: `${merchant.name} card offers`,
    description: merchant.description ?? `Live card offers at ${merchant.name}.`,
    alternates: { canonical: `/merchants/${merchant.slug}` },
  }
}

export default async function MerchantDetailPage({ params }: PageProps) {
  const { slug } = await params
  const ref = await getReferenceData()
  const merchant = ref.merchants.find((m) => m.slug === slug)
  if (!merchant) notFound()

  const supabase = await createClient()
  const [{ t }, ctx, branchesRes] = await Promise.all([
    getTranslation(),
    getAuthContext(),
    supabase
      .from('merchant_branches')
      .select('id, name, address, city:cities(id, name, slug), district:districts(id, name)')
      .eq('merchant_id', merchant.id)
      .order('name'),
  ])

  const [result, savedIds] = await Promise.all([
    searchOffers({ merchant: merchant.slug, perPage: 12 }),
    ctx ? getSavedOfferIds(ctx.user.id) : Promise.resolve([]),
  ])

  const category = ref.categories.find((c) => c.id === merchant.category_id)
  const branches = (branchesRes.data ?? []) as unknown as {
    id: string
    name: string
    address: string | null
    city: { id: string; name: string; slug: string } | null
    district: { id: string; name: string } | null
  }[]

  return (
    <div className="page-container py-8 sm:py-10">
      <header className="flex flex-col gap-5 rounded-3xl border border-border bg-card p-6 sm:flex-row sm:items-start sm:p-8">
        <span className="flex size-16 shrink-0 items-center justify-center rounded-2xl bg-accent text-lg font-extrabold text-accent-foreground">
          {initials(merchant.name)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold tracking-[0.14em] text-primary uppercase">Merchant</p>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">{merchant.name}</h1>
          {merchant.description && (
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">{merchant.description}</p>
          )}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {category && (
              <Link href={`/categories/${category.slug}`}>
                <Badge tone="primary" className="transition-colors hover:opacity-80">
                  <CategoryIcon name={category.icon} className="size-3" />
                  {category.name}
                </Badge>
              </Link>
            )}
            <Badge tone={result.total > 0 ? 'savings' : 'neutral'}>{result.total} live offers</Badge>
            {branches.length > 0 && <Badge tone="neutral">{branches.length} branches</Badge>}
            {merchant.is_demo && <Badge tone="neutral">Demo merchant</Badge>}
            {merchant.website && (
              <a
                href={merchant.website}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
              >
                Website
                <ExternalLink className="size-3" aria-hidden="true" />
              </a>
            )}
          </div>
        </div>
      </header>

      <section className="mt-8">
        <SectionHeading
          title={`Offers at ${merchant.name}`}
          href={`/explore?q=${encodeURIComponent(merchant.name)}`}
          linkLabel={t('common.viewAll')}
        />
        {result.items.length > 0 ? (
          <OfferGrid offers={result.items} savedIds={new Set(savedIds)} signedIn={Boolean(ctx)} className="mt-5" />
        ) : (
          <div className="mt-5 flex flex-col items-center rounded-2xl border border-dashed border-border bg-card px-6 py-12 text-center">
            <Store className="size-7 text-muted-foreground" aria-hidden="true" />
            <p className="mt-3 text-sm font-medium">No live offers from {merchant.name} right now</p>
            <Link href="/merchants" className="mt-3 inline-flex text-sm font-semibold text-primary hover:underline">
              Browse other merchants
            </Link>
          </div>
        )}
      </section>

      {branches.length > 0 && (
        <section className="mt-10" aria-labelledby="branches-heading">
          <h2 id="branches-heading" className="flex items-center gap-2 font-display text-xl font-bold">
            <MapPin className="size-4 text-primary" aria-hidden="true" />
            Branches
          </h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {branches.map((branch) => (
              <li key={branch.id} className="rounded-2xl border border-border bg-card px-4 py-3.5">
                <p className="text-sm font-semibold">{branch.name}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {branch.address ?? branch.city?.name ?? branch.district?.name ?? 'Sri Lanka'}
                  {branch.district?.name && branch.city?.name !== branch.district.name ? ` · ${branch.district.name} District` : ''}
                </p>
                {branch.city && (
                  <Link
                    href={`/nearby?city=${branch.city.slug}`}
                    className="mt-2 inline-flex text-xs font-medium text-primary hover:underline"
                  >
                    Offers near {branch.city.name}
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
