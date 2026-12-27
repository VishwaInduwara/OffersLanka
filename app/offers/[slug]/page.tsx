import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import {
  ArrowRight,
  BadgeCheck,
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  CircleAlert,
  Clock,
  CreditCard,
  ExternalLink,
  Info,
  Landmark,
  MapPin,
  Percent,
  ShieldAlert,
  Sparkles,
  Store,
  Wallet,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { SectionHeading } from '@/components/ui/section-heading'
import { OfferGrid } from '@/components/offer/offer-grid'
import { DiscountTicket } from '@/components/offer/discount-ticket'
import { SaveButton } from '@/components/offer/save-button'
import { CompareButton } from '@/components/offer/compare-button'
import { ShareButton } from '@/components/offer/share-button'
import { CopyCode } from '@/components/offer/copy-code'
import { ReportDialog } from '@/components/offer/report-dialog'
import { SavingsCalculator } from '@/components/offer/savings-calculator'
import { getAuthContext } from '@/lib/auth'
import { getOfferDetail, getSavedOfferIds, getUserCardProductIds, searchOffers, trackOfferView } from '@/lib/data/offers'
import { BRAND } from '@/lib/brand'
import { describeWeekdays, formatCurrency, formatDate, formatPercent, relativeTime } from '@/lib/format'
import {
  cardRequirementText,
  checkEligibility,
  describeDiscount,
  discountHeadline,
  eligibleCardLabels,
  locationSummary,
  offerTiming,
  timingLabel,
} from '@/lib/offers'

type PageProps = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params
  const offer = await getOfferDetail(slug)
  if (!offer) return { title: 'Offer not found' }

  const title = `${offer.title} — ${offer.merchant.name}`
  const description = `${describeDiscount(offer)} at ${offer.merchant.name}. Valid until ${formatDate(offer.end_date)}. ${offer.bank ? `Card offer from ${offer.bank.name}.` : 'Merchant offer.'}`

  return {
    title,
    description,
    alternates: { canonical: `/offers/${offer.slug}` },
    openGraph: { title, description, url: `/offers/${offer.slug}`, type: 'article' },
    twitter: { card: 'summary_large_image', title, description },
  }
}

const INTEREST_LABELS: Record<string, string> = {
  zero: '0% interest',
  flat: 'Flat-rate interest',
  reducing: 'Reducing-balance interest',
}

export default async function OfferDetailPage({ params }: PageProps) {
  const { slug } = await params
  const offer = await getOfferDetail(slug)
  if (!offer) notFound()

  const ctx = await getAuthContext()
  const [myCards, savedIds] = ctx
    ? await Promise.all([getUserCardProductIds(ctx.user.id), getSavedOfferIds(ctx.user.id)])
    : [[], []]

  const signedIn = Boolean(ctx)
  const saved = savedIds.includes(offer.id)
  const eligible = checkEligibility(offer, myCards, signedIn)
  const timing = offerTiming(offer.start_date, offer.end_date)
  const headline = discountHeadline(offer)

  const primaryCategory = offer.categories[0]?.slug ?? offer.merchant.category?.slug
  const [merchantOffers, categoryOffers] = await Promise.all([
    searchOffers({ merchant: offer.merchant.slug, perPage: 4 }),
    primaryCategory ? searchOffers({ category: primaryCategory, perPage: 5 }) : Promise.resolve({ items: [] }),
  ])
  const relatedMap = new Map<string, (typeof merchantOffers.items)[number]>()
  for (const item of [...merchantOffers.items, ...categoryOffers.items]) {
    if (item.id !== offer.id && !relatedMap.has(item.id)) relatedMap.set(item.id, item)
  }
  const related = [...relatedMap.values()].slice(0, 3)

  await trackOfferView(offer.id)

  const cardLabels = eligibleCardLabels(offer)
  const includedLocations = offer.locations.filter((l) => !l.is_excluded)
  const locationRows = includedLocations
    .map((loc) => ({
      key: loc.branch_id ?? loc.city_id ?? loc.district_id ?? 'loc',
      name: loc.branch?.name ?? loc.city?.name ?? loc.district?.name ?? 'Location',
      address: loc.branch?.address ?? loc.branch?.city?.name ?? loc.district?.name ?? null,
    }))
    .filter((row, index, arr) => arr.findIndex((r) => r.name === row.name) === index)

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Offer',
    name: offer.title,
    description: offer.description ?? describeDiscount(offer),
    url: `${BRAND.url}/offers/${offer.slug}`,
    validFrom: offer.start_date,
    validThrough: offer.end_date,
    availability: timing.state === 'expired' ? 'https://schema.org/Discontinued' : 'https://schema.org/InStock',
    seller: { '@type': 'Organization', name: offer.merchant.name },
    ...(offer.bank ? { offeredBy: { '@type': 'BankOrCreditUnion', name: offer.bank.name } } : {}),
  }

  return (
    <div className="page-container py-6 sm:py-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li>
            <Link href="/" className="hover:text-foreground">Home</Link>
          </li>
          <li aria-hidden="true"><ChevronRight className="size-3.5" /></li>
          <li>
            <Link href="/explore" className="hover:text-foreground">Explore</Link>
          </li>
          {primaryCategory && (
            <>
              <li aria-hidden="true"><ChevronRight className="size-3.5" /></li>
              <li>
                <Link href={`/categories/${primaryCategory}`} className="hover:text-foreground">
                  {offer.categories[0]?.name ?? offer.merchant.category?.name}
                </Link>
              </li>
            </>
          )}
          <li aria-hidden="true"><ChevronRight className="size-3.5" /></li>
          <li aria-current="page" className="max-w-[16rem] truncate font-medium text-foreground">{offer.title}</li>
        </ol>
      </nav>

      {/* Header */}
      <header className="mt-4 overflow-hidden rounded-3xl border border-border bg-card">
        <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-stretch sm:p-7">
          <DiscountTicket offer={offer} className="min-h-28 w-full shrink-0 rounded-2xl sm:w-36" />

          <div className="flex min-w-0 flex-1 flex-col">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
              <Link href={`/merchants/${offer.merchant.slug}`} className="inline-flex items-center gap-1.5 font-medium text-foreground hover:text-primary">
                <Store className="size-3.5" aria-hidden="true" />
                {offer.merchant.name}
              </Link>
              {offer.bank && (
                <>
                  <span aria-hidden="true">·</span>
                  <Link href={`/banks/${offer.bank.slug}`} className="inline-flex items-center gap-1.5 hover:text-primary">
                    <span
                      className="flex size-5 items-center justify-center rounded-md text-[8px] font-bold text-white"
                      style={{ backgroundColor: offer.bank.accent_color ?? undefined }}
                      aria-hidden="true"
                    >
                      {offer.bank.short_name.slice(0, 3).toUpperCase()}
                    </span>
                    {offer.bank.name}
                  </Link>
                </>
              )}
            </div>

            <h1 className="mt-2 font-display text-2xl leading-tight font-extrabold tracking-tight text-balance sm:text-3xl">
              {offer.title}
            </h1>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground sm:text-base">{offer.description}</p>

            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              {offer.verification_status === 'verified' ? (
                <Badge tone="primary">
                  <BadgeCheck className="size-3" aria-hidden="true" />
                  Verified offer
                </Badge>
              ) : (
                <Badge tone="warning">
                  <ShieldAlert className="size-3" aria-hidden="true" />
                  Not yet verified
                </Badge>
              )}
              {offer.is_demo && <Badge tone="neutral">Demo data</Badge>}
              {offer.online_only ? <Badge tone="neutral">Online only</Badge> : <Badge tone="neutral">In-store</Badge>}
              {offer.is_featured && <Badge tone="savings">Featured</Badge>}
              {offer.categories.map((cat) => (
                <Link key={cat.id} href={`/categories/${cat.slug}`}>
                  <Badge tone="outline" className="transition-colors hover:border-primary/50 hover:text-primary">{cat.name}</Badge>
                </Link>
              ))}
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-2">
              <SaveButton offerId={offer.id} initialSaved={saved} signedIn={signedIn} withLabel className="h-10" />
              <CompareButton
                entry={{ id: offer.id, slug: offer.slug, title: offer.title, merchant: offer.merchant.name, stub: `${headline.value} ${headline.label}` }}
                withLabel
              />
              <ShareButton title={`${offer.title} — ${offer.merchant.name}`} />
            </div>
          </div>
        </div>

        <div className="grid gap-px border-t border-border bg-border sm:grid-cols-3">
          {[
            { icon: Percent, label: 'The deal', value: describeDiscount(offer) },
            { icon: CalendarClock, label: 'Validity', value: `${timingLabel(timing)} · ends ${formatDate(offer.end_date)}` },
            { icon: MapPin, label: 'Where', value: locationSummary(offer) },
          ].map((item) => (
            <div key={item.label} className="flex items-start gap-3 bg-card px-5 py-4">
              <item.icon className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
              <div>
                <p className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">{item.label}</p>
                <p className="mt-0.5 text-sm font-medium">{item.value}</p>
              </div>
            </div>
          ))}
        </div>
      </header>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_22rem]">
        <div className="min-w-0 space-y-8">
          {/* Eligibility */}
          <section aria-labelledby="eligible-cards" className="rounded-2xl border border-border bg-card p-5 sm:p-6">
            <h2 id="eligible-cards" className="flex items-center gap-2 font-display text-lg font-bold">
              <CreditCard className="size-4 text-primary" aria-hidden="true" />
              Eligible cards
            </h2>
            {cardLabels.length > 0 ? (
              <>
                <p className="mt-1 text-sm text-muted-foreground">
                  Pay with one of these cards to get the offer{offer.bank ? ` from ${offer.bank.name}` : ''}.
                </p>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {cardLabels.map((label) => (
                    <li key={label} className="rounded-full border border-border bg-background px-3 py-1.5 text-xs font-medium">
                      {label}
                    </li>
                  ))}
                </ul>
              </>
            ) : offer.bank ? (
              <p className="mt-1 text-sm text-muted-foreground">
                {cardRequirementText({ bank_short: offer.bank.short_name, card_kinds: null, bank_name: offer.bank.name })} — confirm
                the specific card with {offer.bank.name} before you pay.
              </p>
            ) : (
              <p className="mt-1 text-sm text-muted-foreground">
                This is a merchant offer with no card restrictions. Any payment method works, subject to the terms.
              </p>
            )}
            {offer.eligible_cards.length > 0 && (
              <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                Add your cards in{' '}
                <Link href="/my-cards" className="font-medium text-primary hover:underline">
                  My cards
                </Link>{' '}
                and we will flag offers you already qualify for.
              </p>
            )}
          </section>

          {/* How to redeem */}
          <section aria-labelledby="redeem" className="rounded-2xl border border-border bg-card p-5 sm:p-6">
            <h2 id="redeem" className="flex items-center gap-2 font-display text-lg font-bold">
              <Sparkles className="size-4 text-primary" aria-hidden="true" />
              How to redeem
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              {offer.redemption_instructions ??
                'Present an eligible card at checkout and mention the promotion. Keep the receipt until the discount or cashback appears on your statement.'}
            </p>
            {offer.promo_code && (
              <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-border bg-muted/40 px-4 py-3">
                <span className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Promo code</span>
                <CopyCode code={offer.promo_code} />
              </div>
            )}
            {offer.online_only && (
              <p className="mt-3 inline-flex items-start gap-1.5 text-xs leading-relaxed text-muted-foreground">
                <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                This offer is available online only — branch purchases are not eligible.
              </p>
            )}
          </section>

          {/* Installment plans */}
          {offer.installment_plans.length > 0 && (
            <section aria-labelledby="installments" className="rounded-2xl border border-border bg-card p-5 sm:p-6">
              <h2 id="installments" className="flex items-center gap-2 font-display text-lg font-bold">
                <Wallet className="size-4 text-savings" aria-hidden="true" />
                Installment plans
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Terms differ by plan. Estimates use the standard formulas for each interest method.
              </p>
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                {offer.installment_plans.map((plan) => (
                  <div key={plan.id} className="rounded-xl border border-border bg-background p-4">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-semibold">{plan.title}</h3>
                      {plan.bank && <Badge tone="outline">{plan.bank.short_name}</Badge>}
                    </div>
                    <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                      <div>
                        <dt className="text-muted-foreground">Interest method</dt>
                        <dd className="font-medium">{INTEREST_LABELS[plan.interest_method]}</dd>
                      </div>
                      <div>
                        <dt className="text-muted-foreground">Annual rate</dt>
                        <dd className="font-medium tabular-nums">{formatPercent(plan.annual_rate)}</dd>
                      </div>
                      <div>
                        <dt className="text-muted-foreground">Tenures</dt>
                        <dd className="font-medium">{plan.months.map((m) => `${m}m`).join(', ')}</dd>
                      </div>
                      <div>
                        <dt className="text-muted-foreground">Min. transaction</dt>
                        <dd className="font-medium tabular-nums">{formatCurrency(plan.min_amount)}</dd>
                      </div>
                      <div>
                        <dt className="text-muted-foreground">Processing fee</dt>
                        <dd className="font-medium tabular-nums">
                          {plan.processing_fee === null ? 'Not disclosed' : formatCurrency(plan.processing_fee)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-muted-foreground">Interest applied to</dt>
                        <dd className="font-medium">{plan.amount_basis === 'original' ? 'Original purchase' : 'Final charged amount'}</dd>
                      </div>
                    </dl>
                    {plan.terms && <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{plan.terms}</p>}
                  </div>
                ))}
              </div>
              <Link
                href="/calculator"
                className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
              >
                Compare installment methods in the calculator
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </section>
          )}

          {/* Locations */}
          <section aria-labelledby="locations" className="rounded-2xl border border-border bg-card p-5 sm:p-6">
            <h2 id="locations" className="flex items-center gap-2 font-display text-lg font-bold">
              <MapPin className="size-4 text-primary" aria-hidden="true" />
              Where it applies
            </h2>
            {locationRows.length > 0 ? (
              <>
                <p className="mt-1 text-sm text-muted-foreground">
                  {includedLocations.length} participating {includedLocations.length === 1 ? 'location' : 'locations'} across{' '}
                  {locationSummary(offer)}
                </p>
                <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                  {locationRows.map((row) => (
                    <li key={row.key} className="flex items-start gap-2.5 rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm">
                      <MapPin className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                      <span>
                        <span className="block font-medium">{row.name}</span>
                        {row.address && <span className="block text-xs text-muted-foreground">{row.address}</span>}
                      </span>
                    </li>
                  ))}
                </ul>
                <Link href="/nearby" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
                  Find offers near you
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
              </>
            ) : (
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                {offer.online_only
                  ? 'This offer is available online Sri Lanka-wide — no branch visit needed.'
                  : 'This offer has no location restrictions. Check the terms below for exclusions.'}
              </p>
            )}
          </section>

          {/* Terms */}
          <section aria-labelledby="terms" className="rounded-2xl border border-border bg-card p-5 sm:p-6">
            <h2 id="terms" className="flex items-center gap-2 font-display text-lg font-bold">
              <CircleAlert className="size-4 text-muted-foreground" aria-hidden="true" />
              Terms & conditions
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              {offer.terms ?? 'Standard issuer terms apply. Check with the bank and merchant before paying.'}
            </p>
            <dl className="mt-4 grid gap-3 border-t border-border pt-4 text-sm sm:grid-cols-2">
              <div className="flex items-start gap-2">
                <CalendarClock className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                <div>
                  <dt className="text-xs text-muted-foreground">Valid from → until</dt>
                  <dd className="font-medium">
                    {formatDate(offer.start_date)} → {formatDate(offer.end_date)}
                  </dd>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Clock className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                <div>
                  <dt className="text-xs text-muted-foreground">Days valid</dt>
                  <dd className="font-medium">{describeWeekdays(offer.valid_weekdays)}</dd>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Wallet className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                <div>
                  <dt className="text-xs text-muted-foreground">Minimum spend</dt>
                  <dd className="font-medium tabular-nums">{formatCurrency(offer.min_purchase)}</dd>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Percent className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                <div>
                  <dt className="text-xs text-muted-foreground">Maximum discount</dt>
                  <dd className="font-medium tabular-nums">
                    {offer.max_discount ? formatCurrency(offer.max_discount) : 'No cap stated'}
                  </dd>
                </div>
              </div>
            </dl>
          </section>

          {/* Source & verification */}
          <section aria-labelledby="source" className="rounded-2xl border border-border bg-card p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 id="source" className="flex items-center gap-2 font-display text-lg font-bold">
                <Landmark className="size-4 text-primary" aria-hidden="true" />
                Source & verification
              </h2>
              <ReportDialog offerId={offer.id} />
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-border bg-background px-4 py-3">
                <p className="text-xs text-muted-foreground">Verification status</p>
                <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold">
                  {offer.verification_status === 'verified' ? (
                    <>
                      <BadgeCheck className="size-4 text-primary" aria-hidden="true" />
                      Verified{offer.verified_at ? ` · ${formatDate(offer.verified_at)}` : ''}
                    </>
                  ) : (
                    <>
                      <ShieldAlert className="size-4 text-warning" aria-hidden="true" />
                      Awaiting verification
                    </>
                  )}
                </p>
              </div>
              <div className="rounded-xl border border-border bg-background px-4 py-3">
                <p className="text-xs text-muted-foreground">Last checked</p>
                <p className="mt-1 text-sm font-semibold">{offer.last_checked_at ? relativeTime(offer.last_checked_at) : 'Never'}</p>
              </div>
            </div>

            <div className="mt-4 text-sm leading-relaxed text-muted-foreground">
              {offer.source_url ? (
                <a
                  href={offer.source_url}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className="inline-flex items-center gap-1.5 font-semibold text-primary hover:underline"
                >
                  View the official source
                  <ExternalLink className="size-3.5" aria-hidden="true" />
                </a>
              ) : (
                <p>
                  {offer.is_demo
                    ? 'This is demo data created for the preview — no official source link exists. Always confirm offer details with the bank or merchant before paying.'
                    : 'No official source link has been recorded for this offer yet.'}
                </p>
              )}
            </div>
            <p className="mt-3 rounded-xl border border-warning/30 bg-warning-soft px-3.5 py-2.5 text-xs leading-relaxed text-warning">
              OffersLanka is not affiliated with any bank or merchant. Card offers can change or end early — confirm the
              terms with your issuer before you pay.
            </p>
          </section>
        </div>

        {/* Sidebar */}
        <aside className="space-y-5 lg:sticky lg:top-20 lg:self-start">
          <SavingsCalculator
            offer={{
              discountType: offer.discount_type,
              discountPercent: offer.discount_percent,
              fixedAmount: offer.fixed_amount,
              cashbackAmount: offer.cashback_amount,
              maxDiscount: offer.max_discount,
              minPurchase: offer.min_purchase,
            }}
            plans={offer.installment_plans}
          />

          <section
            aria-labelledby="eligibility"
            className={
              eligible.status === 'eligible'
                ? 'rounded-2xl border border-savings/30 bg-savings-soft p-5'
                : eligible.status === 'ineligible'
                  ? 'rounded-2xl border border-warning/30 bg-warning-soft p-5'
                  : 'rounded-2xl border border-border bg-card p-5'
            }
          >
            <h2 id="eligibility" className="flex items-center gap-2 font-display text-base font-bold">
              {eligible.status === 'eligible' ? (
                <CheckCircle2 className="size-4 text-savings" aria-hidden="true" />
              ) : (
                <CreditCard className="size-4 text-primary" aria-hidden="true" />
              )}
              {eligible.title}
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{eligible.message}</p>
            {eligible.status === 'login' && (
              <Link
                href={`/login?next=${encodeURIComponent(`/offers/${offer.slug}`)}`}
                className="mt-3 inline-flex h-10 items-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
              >
                Sign in
              </Link>
            )}
            {eligible.status === 'ineligible' && (
              <Link href="/my-cards" className="mt-3 inline-flex h-10 items-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90">
                Update my cards
              </Link>
            )}
          </section>

          <section className="rounded-2xl border border-border bg-card p-5">
            <h2 className="font-display text-base font-bold">Explore more</h2>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link href={`/merchants/${offer.merchant.slug}`} className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 hover:bg-muted">
                  <span className="inline-flex items-center gap-2">
                    <Store className="size-4 text-muted-foreground" aria-hidden="true" />
                    All {offer.merchant.name} offers
                  </span>
                  <ArrowRight className="size-3.5 text-muted-foreground" aria-hidden="true" />
                </Link>
              </li>
              {offer.bank && (
                <li>
                  <Link href={`/banks/${offer.bank.slug}`} className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 hover:bg-muted">
                    <span className="inline-flex items-center gap-2">
                      <Landmark className="size-4 text-muted-foreground" aria-hidden="true" />
                      {offer.bank.short_name} card offers
                    </span>
                    <ArrowRight className="size-3.5 text-muted-foreground" aria-hidden="true" />
                  </Link>
                </li>
              )}
              {primaryCategory && (
                <li>
                  <Link href={`/categories/${primaryCategory}`} className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 hover:bg-muted">
                    <span className="inline-flex items-center gap-2">
                      <Percent className="size-4 text-muted-foreground" aria-hidden="true" />
                      More in {offer.categories[0]?.name ?? offer.merchant.category?.name}
                    </span>
                    <ArrowRight className="size-3.5 text-muted-foreground" aria-hidden="true" />
                  </Link>
                </li>
              )}
            </ul>
            {offer.merchant.website && (
              <a
                href={offer.merchant.website}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
              >
                Merchant website
                <ExternalLink className="size-3" aria-hidden="true" />
              </a>
            )}
          </section>
        </aside>
      </div>

      {related.length > 0 && (
        <section className="mt-16">
          <SectionHeading title="More offers you might like" description="From the same merchant and similar categories." />
          <OfferGrid offers={related} savedIds={new Set(savedIds)} signedIn={signedIn} className="mt-5" />
        </section>
      )}
    </div>
  )
}
