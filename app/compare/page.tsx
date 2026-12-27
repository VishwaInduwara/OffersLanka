import type { Metadata } from 'next'
import { ArrowLeftRight } from 'lucide-react'
import { CompareTable } from '@/components/compare/compare-table'
import { EmptyState } from '@/components/ui/empty-state'
import { getOffersByIds } from '@/lib/data/offers'

export const metadata: Metadata = {
  title: 'Compare card offers',
  description: 'Put up to four card offers side by side and see which one saves the most for your purchase amount.',
  alternates: { canonical: '/compare' },
  robots: { index: false, follow: true },
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export default async function ComparePage({ searchParams }: { searchParams: Promise<{ ids?: string }> }) {
  const { ids } = await searchParams
  const parsedIds = (ids ?? '')
    .split(',')
    .map((id) => id.trim())
    .filter((id) => UUID.test(id))
    .slice(0, 4)

  const offers = await getOffersByIds(parsedIds)

  return (
    <div className="page-container py-8 sm:py-10">
      <header className="max-w-3xl">
        <p className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.14em] text-primary uppercase">
          <ArrowLeftRight className="size-3.5" aria-hidden="true" />
          Compare
        </p>
        <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">Compare card offers side by side</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">
          Add up to four offers to the compare tray from any offer card, then enter your purchase amount to see which
          offer actually saves you the most — including caps and minimum spend rules.
        </p>
      </header>

      <div className="mt-7">
        {offers.length === 0 ? (
          <EmptyState
            icon={<ArrowLeftRight className="size-6" aria-hidden="true" />}
            title="Nothing to compare yet"
            description="Use the compare button (two arrows) on any offer card in Explore, Saved offers or Near me to add it here."
            actionHref="/explore"
            actionLabel="Browse offers"
          />
        ) : offers.length === 1 ? (
          <>
            <p className="mb-4 rounded-xl border border-warning/30 bg-warning-soft px-3.5 py-2.5 text-sm text-warning">
              Add at least one more offer to compare. Showing your selected offer below.
            </p>
            <CompareTable offers={offers} />
          </>
        ) : (
          <CompareTable offers={offers} />
        )}
      </div>
    </div>
  )
}
