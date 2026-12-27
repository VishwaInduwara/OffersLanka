import Link from 'next/link'
import { BadgeCheck, Clock, MapPin } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { CompareButton } from '@/components/offer/compare-button'
import { DiscountTicket } from '@/components/offer/discount-ticket'
import { SaveButton } from '@/components/offer/save-button'
import { cardRequirementText, discountHeadline, offerTiming, timingLabel } from '@/lib/offers'
import { formatDate } from '@/lib/format'
import type { OfferListItem } from '@/types'
import { cn } from '@/lib/utils'

export function OfferCard({
  offer,
  saved = false,
  signedIn = false,
  className,
  priority = false,
}: {
  offer: OfferListItem
  saved?: boolean
  signedIn?: boolean
  className?: string
  priority?: boolean
}) {
  const timing = offerTiming(offer.start_date, offer.end_date)
  const headline = discountHeadline(offer)
  const firstCity = offer.city_names?.split(',')[0]?.trim()

  return (
    <article
      className={cn(
        'group relative flex flex-col overflow-hidden rounded-2xl border border-border bg-card transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/5',
        priority && 'animate-fade-up',
        className,
      )}
    >
      <div className="flex flex-1 items-stretch">
        <DiscountTicket offer={offer} className="w-[6.75rem] shrink-0" />
        <div className="flex min-w-0 flex-1 flex-col gap-1.5 p-4 pl-4">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <span className="truncate font-medium text-foreground/70">{offer.merchant_name}</span>
            {offer.is_demo && (
              <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">Demo</span>
            )}
          </div>

          <h3 className="font-display text-[15px] leading-snug font-semibold text-balance">
            <Link
              href={`/offers/${offer.slug}`}
              className="transition-colors group-hover:text-primary focus-visible:outline-none"
            >
              <span className="absolute inset-0 z-0" aria-hidden="true" />
              {offer.title}
            </Link>
          </h3>

          <p className="text-xs leading-relaxed text-muted-foreground">{headline.detail}</p>

          <div className="mt-auto flex flex-wrap gap-1.5 pt-1">
            {offer.verification_status === 'verified' ? (
              <Badge tone="primary">
                <BadgeCheck className="size-3" aria-hidden="true" />
                Verified
              </Badge>
            ) : (
              <Badge tone="warning">Unverified</Badge>
            )}
            {offer.online_only ? <Badge tone="neutral">Online</Badge> : <Badge tone="neutral">In-store</Badge>}
            {offer.has_installments && <Badge tone="savings">Installments</Badge>}
            {offer.category_name && <Badge tone="outline">{offer.category_name}</Badge>}
          </div>
        </div>
      </div>

      <div className="mt-auto flex items-center justify-between gap-2 border-t border-dashed border-border py-2 pr-2 pl-4">
        <div className="flex min-w-0 items-center gap-3 text-[11px] text-muted-foreground">
          <span className={cn('inline-flex shrink-0 items-center gap-1', timing.endsSoon && 'font-medium text-warning')}>
            <Clock className="size-3" aria-hidden="true" />
            {timingLabel(timing)}
          </span>
          <span className="hidden min-w-0 items-center gap-1 sm:inline-flex">
            <MapPin className="size-3 shrink-0" aria-hidden="true" />
            <span className="truncate">{firstCity ?? (offer.online_only ? 'Online' : 'Islandwide')}</span>
          </span>
        </div>
        <div className="relative z-10 flex shrink-0 items-center">
          <SaveButton offerId={offer.id} initialSaved={saved} signedIn={signedIn} />
          <CompareButton
            entry={{
              id: offer.id,
              slug: offer.slug,
              title: offer.title,
              merchant: offer.merchant_name,
              stub: `${headline.value} ${headline.label}`,
            }}
          />
        </div>
      </div>
      <span className="sr-only">Offer valid until {formatDate(offer.end_date)}</span>
    </article>
  )
}
