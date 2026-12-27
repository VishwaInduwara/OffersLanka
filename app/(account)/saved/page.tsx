import type { Metadata } from 'next'
import Link from 'next/link'
import { Bookmark, Clock, MapPin } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { EmptyState } from '@/components/ui/empty-state'
import { CompareButton } from '@/components/offer/compare-button'
import { DiscountTicket } from '@/components/offer/discount-ticket'
import { SaveButton } from '@/components/offer/save-button'
import { requireUser } from '@/lib/auth'
import { getSavedFavorites, type SavedFavorite } from '@/lib/data/account'
import { formatDate } from '@/lib/format'
import { discountHeadline, offerTiming, timingLabel } from '@/lib/offers'
import { cn } from '@/lib/utils'

export const metadata: Metadata = {
  title: 'Saved offers',
  robots: { index: false, follow: false },
}

type SavedOffer = NonNullable<SavedFavorite['offer']>

function shape(offer: SavedOffer) {
  return {
    discount_type: offer.discount_type as 'percentage' | 'fixed' | 'cashback' | 'installment',
    discount_percent: offer.discount_percent,
    fixed_amount: offer.fixed_amount,
    cashback_amount: offer.cashback_amount,
    max_discount: offer.max_discount,
    min_purchase: offer.min_purchase,
  }
}

export default async function SavedPage() {
  const ctx = await requireUser('/saved')
  const favorites = await getSavedFavorites(ctx.user.id)

  const live: SavedFavorite[] = []
  const expired: SavedFavorite[] = []
  for (const fav of favorites) {
    if (!fav.offer) continue
    const timing = offerTiming(fav.offer.start_date, fav.offer.end_date)
    if (timing.state === 'expired' || fav.offer.status !== 'published') expired.push(fav)
    else live.push(fav)
  }

  function renderRow(fav: SavedFavorite) {
    const offer = fav.offer!
    const timing = offerTiming(offer.start_date, offer.end_date)
    const headline = discountHeadline(shape(offer))
    const isExpired = timing.state === 'expired'
    return (
      <li
        key={fav.offer_id}
        className={cn(
          'relative flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 transition-colors sm:flex-row sm:items-stretch',
          !isExpired && 'hover:border-primary/40',
          isExpired && 'opacity-70',
        )}
      >
        <DiscountTicket offer={shape(offer)} className="w-full shrink-0 rounded-xl sm:w-24" size="sm" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
            <span className="font-medium text-foreground/70">{offer.merchant?.name}</span>
            {offer.bank && (
              <>
                <span aria-hidden="true">·</span>
                <span>{offer.bank.short_name}</span>
              </>
            )}
            {offer.online_only && <Badge tone="neutral">Online</Badge>}
          </div>
          <h2 className="mt-1 font-display text-base leading-snug font-semibold">
            <Link href={`/offers/${offer.slug}`} className="hover:text-primary">
              <span className="absolute inset-0" aria-hidden="true" />
              {offer.title}
            </Link>
          </h2>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
            <span
              className={cn(
                'inline-flex items-center gap-1',
                timing.endsSoon && 'font-medium text-warning',
                isExpired && 'font-medium text-destructive',
              )}
            >
              <Clock className="size-3" aria-hidden="true" />
              {isExpired ? `Expired ${formatDate(offer.end_date)}` : `${timingLabel(timing)} · ${formatDate(offer.end_date)}`}
            </span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="size-3" aria-hidden="true" />
              {headline.detail}
            </span>
          </p>
        </div>
        <div className="relative z-10 flex shrink-0 items-center gap-1 self-start sm:self-center">
          <SaveButton offerId={offer.id} initialSaved signedIn withLabel />
          <CompareButton
            entry={{ id: offer.id, slug: offer.slug, title: offer.title, merchant: offer.merchant?.name ?? '', stub: `${headline.value} ${headline.label}` }}
            withLabel
          />
        </div>
      </li>
    )
  }

  return (
    <div>
      <header className="max-w-2xl">
        <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">Saved offers</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Offers you have bookmarked. We keep the expiry dates in view so nothing slips past.
        </p>
      </header>

      {favorites.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            icon={<Bookmark className="size-6" aria-hidden="true" />}
            title="Nothing saved yet"
            description="Tap the bookmark icon on any offer to keep it here for later."
            actionHref="/explore"
            actionLabel="Explore offers"
          />
        </div>
      ) : (
        <>
          <section className="mt-6" aria-labelledby="live-heading">
            <h2 id="live-heading" className="font-display text-lg font-bold">
              Still valid <span className="text-muted-foreground tabular-nums">({live.length})</span>
            </h2>
            {live.length > 0 ? (
              <ul className="mt-3 space-y-3">{live.map(renderRow)}</ul>
            ) : (
              <p className="mt-3 rounded-2xl border border-dashed border-border bg-card px-4 py-6 text-sm text-muted-foreground">
                None of your saved offers are currently valid. Browse Explore for fresh ones.
              </p>
            )}
          </section>

          {expired.length > 0 && (
            <section className="mt-10" aria-labelledby="expired-heading">
              <h2 id="expired-heading" className="font-display text-lg font-bold">
                Expired <span className="text-muted-foreground tabular-nums">({expired.length})</span>
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">Kept for reference — remove them any time.</p>
              <ul className="mt-3 space-y-3">{expired.map(renderRow)}</ul>
            </section>
          )}
        </>
      )}
    </div>
  )
}
