import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowRight, CreditCard, ExternalLink, Wallet } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { SectionHeading } from '@/components/ui/section-heading'
import { OfferGrid } from '@/components/offer/offer-grid'
import { getAuthContext } from '@/lib/auth'
import { getSavedOfferIds, searchOffers } from '@/lib/data/offers'
import { getReferenceData } from '@/lib/data/reference'
import { getTranslation } from '@/lib/i18n/server'

type PageProps = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params
  const ref = await getReferenceData()
  const bank = ref.banks.find((b) => b.slug === slug)
  if (!bank) return { title: 'Bank not found' }
  return {
    title: `${bank.name} card offers`,
    description: `Live credit and debit card offers from ${bank.name} — discounts, cashback and installment plans in Sri Lanka.`,
    alternates: { canonical: `/banks/${bank.slug}` },
  }
}

const KIND_LABELS: Record<string, string> = { credit: 'Credit cards', debit: 'Debit cards', prepaid: 'Prepaid cards' }

export default async function BankDetailPage({ params }: PageProps) {
  const { slug } = await params
  const ref = await getReferenceData()
  const bank = ref.banks.find((b) => b.slug === slug)
  if (!bank) notFound()

  const [{ t }, ctx] = await Promise.all([getTranslation(), getAuthContext()])
  const [result, savedIds] = await Promise.all([
    searchOffers({ bank: bank.slug, perPage: 12 }),
    ctx ? getSavedOfferIds(ctx.user.id) : Promise.resolve([]),
  ])

  const cards = ref.cards.filter((c) => c.bank_id === bank.id)
  const byKind = new Map<string, typeof cards>()
  for (const card of cards) {
    const list = byKind.get(card.kind) ?? []
    list.push(card)
    byKind.set(card.kind, list)
  }

  return (
    <div className="page-container py-8 sm:py-10">
      <header className="flex flex-col gap-5 rounded-3xl border border-border bg-card p-6 sm:flex-row sm:items-center sm:p-8">
        <span
          className="flex size-16 shrink-0 items-center justify-center rounded-2xl text-lg font-extrabold text-white"
          style={{ backgroundColor: bank.accent_color ?? undefined }}
          aria-hidden="true"
        >
          {bank.short_name.slice(0, 3).toUpperCase()}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold tracking-[0.14em] text-primary uppercase">Card issuer</p>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">{bank.name}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Badge tone={result.total > 0 ? 'primary' : 'neutral'}>{result.total} live offers</Badge>
            <Badge tone="neutral">{cards.length} cards listed</Badge>
            {bank.website && (
              <a
                href={bank.website}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
              >
                Bank website
                <ExternalLink className="size-3" aria-hidden="true" />
              </a>
            )}
          </div>
        </div>
      </header>

      <section className="mt-8 rounded-2xl border border-border bg-card p-5 sm:p-6" aria-labelledby="cards-heading">
        <h2 id="cards-heading" className="flex items-center gap-2 font-display text-lg font-bold">
          <CreditCard className="size-4 text-primary" aria-hidden="true" />
          Cards issued by {bank.short_name}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Add these cards to your wallet in{' '}
          <Link href="/my-cards" className="font-medium text-primary hover:underline">
            My cards
          </Link>{' '}
          to see offers you qualify for.
        </p>
        <div className="mt-4 grid gap-5 md:grid-cols-3">
          {(['credit', 'debit', 'prepaid'] as const).map((kind) =>
            byKind.has(kind) ? (
              <div key={kind}>
                <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{KIND_LABELS[kind]}</h3>
                <ul className="mt-2 space-y-2">
                  {(byKind.get(kind) ?? []).map((card) => (
                    <li key={card.id} className="flex items-center justify-between gap-2 rounded-xl border border-border bg-background px-3 py-2 text-sm">
                      <span className="font-medium">{card.name}</span>
                      <span className="text-xs text-muted-foreground capitalize">{card.network}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null,
          )}
        </div>
      </section>

      <section className="mt-10">
        <SectionHeading
          title={`${bank.short_name} offers`}
          description="Published offers sponsored by this issuer or issued on its cards."
          href={`/explore?bank=${bank.slug}`}
          linkLabel={t('common.viewAll')}
        />
        {result.items.length > 0 ? (
          <OfferGrid offers={result.items} savedIds={new Set(savedIds)} signedIn={Boolean(ctx)} className="mt-5" />
        ) : (
          <div className="mt-5 flex flex-col items-center rounded-2xl border border-dashed border-border bg-card px-6 py-12 text-center">
            <Wallet className="size-7 text-muted-foreground" aria-hidden="true" />
            <p className="mt-3 text-sm font-medium">No live offers from {bank.name} right now</p>
            <p className="mt-1 text-xs text-muted-foreground">Check back soon or browse other issuers.</p>
            <Link href="/banks" className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
              All issuers
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
        )}
      </section>
    </div>
  )
}
