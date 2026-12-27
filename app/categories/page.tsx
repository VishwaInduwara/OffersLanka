import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight, LayoutGrid } from 'lucide-react'
import { CategoryIcon } from '@/components/category-icon'
import { getActiveOfferCounts } from '@/lib/data/offers'
import { getReferenceData } from '@/lib/data/reference'

export const metadata: Metadata = {
  title: 'Offer categories',
  description:
    'Browse card offers by category — fashion, electronics, groceries, dining, hotels, travel, fuel, installments and more.',
  alternates: { canonical: '/categories' },
}

export default async function CategoriesPage() {
  const [ref, counts] = await Promise.all([getReferenceData(), getActiveOfferCounts()])

  return (
    <div className="page-container py-8 sm:py-10">
      <header className="max-w-3xl">
        <p className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.14em] text-primary uppercase">
          <LayoutGrid className="size-3.5" aria-hidden="true" />
          Categories
        </p>
        <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">Browse offers by category</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">
          From groceries to 0% installments — pick where you want to save and compare every bank&apos;s offer.
        </p>
      </header>

      <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {ref.categories.map((category) => {
          const count = counts.byCategory[category.id] ?? 0
          return (
            <li key={category.id}>
              <Link
                href={`/categories/${category.slug}`}
                className="group flex h-full items-center gap-3.5 rounded-2xl border border-border bg-card p-4 transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                  <CategoryIcon name={category.icon} className="size-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{category.name}</span>
                  <span className="block text-xs text-muted-foreground">
                    {count} live {count === 1 ? 'offer' : 'offers'}
                    {category.name_si ? ` · ${category.name_si}` : ''}
                  </span>
                </span>
                <ArrowRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </Link>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
