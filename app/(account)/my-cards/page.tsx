import type { Metadata } from 'next'
import Link from 'next/link'
import { BadgeCheck } from 'lucide-react'
import { CardManager } from '@/components/account/card-manager'
import { requireUser } from '@/lib/auth'
import { getUserCards } from '@/lib/data/account'
import { searchOffers } from '@/lib/data/offers'
import { getReferenceData } from '@/lib/data/reference'

export const metadata: Metadata = {
  title: 'My cards',
  robots: { index: false, follow: false },
}

export default async function MyCardsPage() {
  const ctx = await requireUser('/my-cards')
  const [ref, cards] = await Promise.all([getReferenceData(), getUserCards(ctx.user.id)])

  const cardProductIds = cards.map((c) => c.card_product?.id).filter((id): id is string => Boolean(id))
  const eligible = cardProductIds.length > 0 ? await searchOffers({ myCards: cardProductIds, perPage: 1 }) : null

  const owned = cards
    .filter((c) => c.card_product)
    .map((c) => ({ id: c.id, card_product_id: c.card_product!.id, is_preferred: c.is_preferred }))
  const preferred = owned.find((c) => c.is_preferred)?.id ?? null

  return (
    <div>
      <header className="max-w-2xl">
        <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">My cards</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Tell us which card products you hold. We use this to check offer eligibility and rank recommendations — card
          numbers, PINs and CVVs are never requested.
        </p>
      </header>

      {eligible && (
        <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-savings/30 bg-savings-soft p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-center gap-2 text-sm font-medium text-savings-foreground">
            <BadgeCheck className="size-4 shrink-0 text-savings" aria-hidden="true" />
            Your {cardProductIds.length} {cardProductIds.length === 1 ? 'card qualifies' : 'cards qualify'} for {eligible.total} live
            offers.
          </p>
          <Link
            href="/explore?mycards=1"
            className="inline-flex h-9 shrink-0 items-center justify-center rounded-lg bg-primary px-3.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
          >
            See matching offers
          </Link>
        </div>
      )}

      <div className="mt-6">
        <CardManager banks={ref.banks} cards={ref.cards} owned={owned} preferredId={preferred} />
      </div>
    </div>
  )
}
