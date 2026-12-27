import { OfferCard } from '@/components/offer/offer-card'
import type { OfferListItem } from '@/types'
import { cn } from '@/lib/utils'

export function OfferGrid({
  offers,
  savedIds,
  signedIn,
  className,
  columns = 'default',
}: {
  offers: OfferListItem[]
  savedIds?: Set<string> | string[]
  signedIn?: boolean
  className?: string
  columns?: 'default' | 'wide'
}) {
  const saved = savedIds instanceof Set ? savedIds : new Set(savedIds ?? [])
  return (
    <div
      className={cn(
        'grid gap-4',
        columns === 'wide' ? 'sm:grid-cols-2 xl:grid-cols-3' : 'sm:grid-cols-2 lg:grid-cols-3',
        className,
      )}
    >
      {offers.map((offer, i) => (
        <OfferCard
          key={offer.id}
          offer={offer}
          saved={saved.has(offer.id)}
          signedIn={Boolean(signedIn)}
          priority={i < 3}
        />
      ))}
    </div>
  )
}

export function OfferGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-hidden="true">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="h-44 animate-pulse rounded-2xl border border-border bg-card" />
      ))}
    </div>
  )
}
