import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowRight } from 'lucide-react'
import { CategoryIcon } from '@/components/category-icon'
import { OfferGrid } from '@/components/offer/offer-grid'
import { SectionHeading } from '@/components/ui/section-heading'
import { getAuthContext } from '@/lib/auth'
import { getSavedOfferIds, searchOffers } from '@/lib/data/offers'
import { getReferenceData } from '@/lib/data/reference'
import { getTranslation } from '@/lib/i18n/server'

type PageProps = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params
  const ref = await getReferenceData()
  const category = ref.categories.find((c) => c.slug === slug)
  if (!category) return { title: 'Category not found' }
  return {
    title: `${category.name} card offers in Sri Lanka`,
    description: `Compare ${category.name.toLowerCase()} offers from Sri Lankan banks and merchants — discounts, cashback and installment plans.`,
    alternates: { canonical: `/categories/${category.slug}` },
  }
}

export default async function CategoryDetailPage({ params }: PageProps) {
  const { slug } = await params
  const ref = await getReferenceData()
  const category = ref.categories.find((c) => c.slug === slug)
  if (!category) notFound()

  const [{ t }, ctx] = await Promise.all([getTranslation(), getAuthContext()])
  const [result, savedIds] = await Promise.all([
    searchOffers({ category: category.slug, perPage: 12 }),
    ctx ? getSavedOfferIds(ctx.user.id) : Promise.resolve([]),
  ])

  const related = ref.categories.filter((c) => c.id !== category.id).slice(0, 8)

  return (
    <div className="page-container py-8 sm:py-10">
      <header className="flex flex-col gap-5 rounded-3xl border border-border bg-card p-6 sm:flex-row sm:items-center sm:p-8">
        <span className="flex size-16 shrink-0 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
          <CategoryIcon name={category.icon} className="size-8" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold tracking-[0.14em] text-primary uppercase">Category</p>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">{category.name}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {result.total} live {result.total === 1 ? 'offer' : 'offers'}
            {category.name_si ? ` · ${category.name_si}` : ''}
            {category.name_ta ? ` · ${category.name_ta}` : ''}
          </p>
        </div>
      </header>

      {result.items.length > 0 ? (
        <OfferGrid offers={result.items} savedIds={new Set(savedIds)} signedIn={Boolean(ctx)} className="mt-7" />
      ) : (
        <div className="mt-7 flex flex-col items-center rounded-2xl border border-dashed border-border bg-card px-6 py-12 text-center">
          <p className="text-sm font-medium">No live offers in {category.name} right now</p>
          <Link href="/explore" className="mt-3 inline-flex text-sm font-semibold text-primary hover:underline">
            Explore all offers
          </Link>
        </div>
      )}

      <div className="mt-10 flex flex-wrap items-center gap-2">
        <Link
          href={`/explore?category=${category.slug}&sort=recommended`}
          className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
        >
          {t('common.viewAll')} {category.name.toLowerCase()} offers in Explore
          <ArrowRight className="size-3.5" aria-hidden="true" />
        </Link>
      </div>

      <section className="mt-12">
        <SectionHeading title="Other categories" href="/categories" />
        <ul className="mt-4 flex flex-wrap gap-2">
          {related.map((cat) => (
            <li key={cat.id}>
              <Link
                href={`/categories/${cat.slug}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-sm font-medium transition-colors hover:border-primary/50 hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                <CategoryIcon name={cat.icon} className="size-3.5" />
                {cat.name}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
