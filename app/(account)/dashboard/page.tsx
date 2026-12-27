import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight, BadgeCheck, Bell, Bookmark, CreditCard, Sparkles, TriangleAlert } from 'lucide-react'
import { RecommendedOffer } from '@/components/dashboard/recommended-offer'
import { DiscountTicket } from '@/components/offer/discount-ticket'
import { EmptyState } from '@/components/ui/empty-state'
import { SectionHeading } from '@/components/ui/section-heading'
import { requireUser } from '@/lib/auth'
import {
  getNotifications,
  getPreferredCategorySlugs,
  getUserCards,
  getUserPreferences,
  getSavedFavorites,
  getUnreadNotificationCount,
} from '@/lib/data/account'
import { getSavedOfferIds, searchOffers } from '@/lib/data/offers'
import { getReferenceData } from '@/lib/data/reference'
import { formatDate, relativeTime, todayInColombo } from '@/lib/format'
import { offerTiming, timingLabel } from '@/lib/offers'
import { rankOffers } from '@/lib/recommendations'
import type { SavedFavorite } from '@/lib/data/account'

export const metadata: Metadata = {
  title: 'Dashboard',
  robots: { index: false, follow: false },
}

type SavedOfferShape = NonNullable<SavedFavorite['offer']>

function toDiscountShape(offer: SavedOfferShape) {
  return {
    discount_type: offer.discount_type as 'percentage' | 'fixed' | 'cashback' | 'installment',
    discount_percent: offer.discount_percent,
    fixed_amount: offer.fixed_amount,
    cashback_amount: offer.cashback_amount,
    max_discount: offer.max_discount,
    min_purchase: offer.min_purchase,
  }
}

function greetingForNow(): string {
  const hour = Number(new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hour12: false, timeZone: 'Asia/Colombo' }).format(new Date()))
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

export default async function DashboardPage() {
  const ctx = await requireUser('/dashboard')
  const userId = ctx.user.id
  const ref = await getReferenceData()

  const [cards, prefs, categorySlugs, favorites, notifications, unread, savedIds] = await Promise.all([
    getUserCards(userId),
    getUserPreferences(userId),
    getPreferredCategorySlugs(userId),
    getSavedFavorites(userId),
    getNotifications(userId, 4),
    getUnreadNotificationCount(userId),
    getSavedOfferIds(userId),
  ])

  const cardProductIds = cards.map((c) => c.card_product?.id).filter((id): id is string => Boolean(id))
  const savedSet = new Set(savedIds)

  // Candidates: offers the user's cards qualify for; fall back to all verified offers.
  const candidates = cardProductIds.length
    ? await searchOffers({ myCards: cardProductIds, verified: true, perPage: 48 })
    : await searchOffers({ verified: true, perPage: 48 })

  const city = ref.cities.find((c) => c.id === ctx.profile?.city_id) ?? null
  const district = ref.districts.find((d) => d.id === ctx.profile?.district_id) ?? null
  const cardBanks = [
    ...new Set(cards.map((c) => c.card_product?.bank?.short_name).filter((b): b is string => Boolean(b))),
  ]

  const ranked = rankOffers(candidates.items, {
    categorySlugs,
    cityName: city?.name ?? null,
    districtName: district?.name ?? null,
    budget: prefs?.shopping_budget ?? null,
    discountTypes: prefs?.discount_types ?? [],
    cardBanks,
  }).slice(0, 6)

  const today = todayInColombo()
  const activeSaved = favorites.filter((f) => f.offer && f.offer.end_date >= today && f.offer.status === 'published')
  const expiringSaved = activeSaved
    .filter((f) => {
      const timing = offerTiming(f.offer!.start_date, f.offer!.end_date)
      return timing.state === 'active' && timing.daysLeft <= 7
    })
    .slice(0, 3)

  const displayName = ctx.profile?.display_name ?? ctx.user.email?.split('@')[0] ?? 'there'

  const stats = [
    {
      label: cardProductIds.length ? 'Offers your cards qualify for' : 'Verified offers to explore',
      value: candidates.total,
      icon: BadgeCheck,
      href: cardProductIds.length ? '/explore?mycards=1' : '/my-cards',
      hint: cardProductIds.length ? 'Based on cards in your wallet' : 'Add your cards to personalise',
    },
    { label: 'Saved offers', value: activeSaved.length, icon: Bookmark, href: '/saved', hint: 'Still valid today' },
    { label: 'Cards in wallet', value: cards.length, icon: CreditCard, href: '/my-cards', hint: 'Credit, debit or prepaid' },
    { label: 'Unread notifications', value: unread, icon: Bell, href: '/notifications', hint: 'Alerts about your offers' },
  ]

  return (
    <div>
      <header className="flex flex-col gap-2">
        <p className="text-sm text-muted-foreground">{greetingForNow()},</p>
        <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">{displayName}</h1>
        <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
          {ranked.length === 0
            ? 'Add a card or two and we will start matching offers to your wallet.'
            : cardProductIds.length > 0
              ? 'Here is what fits your cards, your city and your interests right now.'
              : 'Verified offers to get you started — add your cards to personalise these matches.'}
        </p>
      </header>

      {ctx.profile && !ctx.profile.onboarding_completed && (
        <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-warning/30 bg-warning-soft p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-start gap-2 text-sm leading-relaxed text-warning">
            <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            Your profile is not finished yet. Complete onboarding to unlock card matching, location filters and alerts.
          </p>
          <Link
            href="/onboarding"
            className="inline-flex h-10 shrink-0 items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
          >
            Finish setup
          </Link>
        </div>
      )}

      <section aria-label="Your summary" className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <Link
            key={stat.label}
            href={stat.href}
            className="group rounded-2xl border border-border bg-card p-4 transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            <div className="flex items-center justify-between">
              <span className="flex size-9 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                <stat.icon className="size-4" aria-hidden="true" />
              </span>
              <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </div>
            <p className="mt-3 font-display text-2xl font-extrabold tabular-nums">{stat.value}</p>
            <p className="text-sm font-medium">{stat.label}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">{stat.hint}</p>
          </Link>
        ))}
      </section>

      <section className="mt-10">
        <SectionHeading
          title={cardProductIds.length ? 'Recommended for your cards' : 'Start with these offers'}
          description={
            cardProductIds.length
              ? `Ranked by savings, location, your interests and urgency.${city ? ` Showing branch offers in ${city.name} first.` : ''}`
              : 'These verified offers are open to any card. Add your cards to get personalised matches.'
          }
          href={cardProductIds.length ? '/explore?mycards=1' : '/explore'}
          linkLabel="See all"
        />
        {ranked.length > 0 ? (
          <div className="mt-5 grid gap-6 sm:grid-cols-2">
            {ranked.map((scored) => (
              <RecommendedOffer key={scored.offer.id} scored={scored} saved={savedSet.has(scored.offer.id)} signedIn />
            ))}
          </div>
        ) : (
          <div className="mt-5">
            <EmptyState
              icon={<Sparkles className="size-6" aria-hidden="true" />}
              title="No matches yet"
              description="Add the cards you hold to your wallet and we will rank live offers for you."
              actionHref="/my-cards"
              actionLabel="Add my cards"
            />
          </div>
        )}
      </section>

      <div className="mt-10 grid gap-6 md:grid-cols-2">
        <section aria-labelledby="expiring-heading" className="rounded-2xl border border-border bg-card p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 id="expiring-heading" className="font-display text-lg font-bold">Saved offers ending soon</h2>
            <Link href="/saved" className="text-sm font-medium text-primary hover:underline">
              All saved
            </Link>
          </div>
          {expiringSaved.length > 0 ? (
            <ul className="mt-4 space-y-3">
              {expiringSaved.map((fav) => {
                const offer = fav.offer!
                const timing = offerTiming(offer.start_date, offer.end_date)
                return (
                  <li key={fav.offer_id} className="flex items-stretch gap-3">
                    <DiscountTicket offer={toDiscountShape(offer)} size="sm" className="w-16 shrink-0 rounded-xl" />
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] text-muted-foreground">{offer.merchant?.name}</p>
                      <Link href={`/offers/${offer.slug}`} className="line-clamp-1 text-sm font-semibold hover:text-primary">
                        {offer.title}
                      </Link>
                      <p className="text-[11px] font-medium text-warning">
                        {timingLabel(timing)} · {formatDate(offer.end_date)}
                      </p>
                    </div>
                  </li>
                )
              })}
            </ul>
          ) : (
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              Nothing saved is expiring in the next 7 days. Save offers you plan to use and we&apos;ll keep an eye on
              their end dates.
            </p>
          )}
        </section>

        <section aria-labelledby="notifications-heading" className="rounded-2xl border border-border bg-card p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 id="notifications-heading" className="font-display text-lg font-bold">Latest notifications</h2>
            <Link href="/notifications" className="text-sm font-medium text-primary hover:underline">
              View all
            </Link>
          </div>
          {notifications.length > 0 ? (
            <ul className="mt-4 space-y-3">
              {notifications.map((n) => (
                <li key={n.id} className="rounded-xl border border-border bg-background px-3.5 py-3">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-semibold">{n.title}</p>
                    {!n.read_at && <span className="mt-1 size-2 shrink-0 rounded-full bg-primary" aria-label="Unread" />}
                  </div>
                  {n.body && <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{n.body}</p>}
                  <p className="mt-1.5 flex items-center gap-2 text-[11px] text-muted-foreground">
                    {relativeTime(n.created_at)}
                    {n.link && (
                      <Link href={n.link} className="font-medium text-primary hover:underline">
                        Open
                      </Link>
                    )}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              No notifications yet. Turn on alerts in Settings to hear about expiring saved offers and new matches.
            </p>
          )}
        </section>
      </div>
    </div>
  )
}
