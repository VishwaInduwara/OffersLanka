import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight, Landmark } from 'lucide-react'
import { getActiveOfferCounts } from '@/lib/data/offers'
import { getReferenceData } from '@/lib/data/reference'
import { Badge } from '@/components/ui/badge'

export const metadata: Metadata = {
  title: 'Banks & card issuers in Sri Lanka',
  description:
    'Browse Sri Lankan banks and card issuers on OffersLanka — see live card offers and the credit, debit and prepaid cards each bank issues.',
  alternates: { canonical: '/banks' },
}

export default async function BanksPage() {
  const [ref, counts] = await Promise.all([getReferenceData(), getActiveOfferCounts()])

  const banks = ref.banks
    .map((bank) => ({
      ...bank,
      offers: counts.byBank[bank.id] ?? 0,
      cards: ref.cards.filter((c) => c.bank_id === bank.id),
    }))
    .sort((a, b) => b.offers - a.offers || a.name.localeCompare(b.name))

  return (
    <div className="page-container py-8 sm:py-10">
      <header className="max-w-3xl">
        <p className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.14em] text-primary uppercase">
          <Landmark className="size-3.5" aria-hidden="true" />
          Issuer directory
        </p>
        <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">Banks & card issuers</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">
          Every bank and finance company with card promotions on OffersLanka. Open an issuer to see the cards they issue
          and the offers currently live for them.
        </p>
      </header>

      <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {banks.map((bank) => (
          <li key={bank.id}>
            <Link
              href={`/banks/${bank.slug}`}
              className="group flex h-full flex-col rounded-2xl border border-border bg-card p-5 transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <div className="flex items-center gap-3">
                <span
                  className="flex size-12 shrink-0 items-center justify-center rounded-2xl text-sm font-extrabold text-white"
                  style={{ backgroundColor: bank.accent_color ?? undefined }}
                  aria-hidden="true"
                >
                  {bank.short_name.slice(0, 3).toUpperCase()}
                </span>
                <div className="min-w-0">
                  <h2 className="truncate font-display text-base font-bold">{bank.name}</h2>
                  <p className="text-xs text-muted-foreground">{bank.short_name}</p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-1.5">
                <Badge tone={bank.offers > 0 ? 'primary' : 'neutral'}>{bank.offers} live offers</Badge>
                <Badge tone="neutral">{bank.cards.length} cards listed</Badge>
              </div>

              <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-primary">
                View issuer
                <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </span>
            </Link>
          </li>
        ))}
      </ul>

      <p className="mt-8 text-xs leading-relaxed text-muted-foreground">
        Issuer names and card product names are listed for identification. Offers marked as demo data are fictional
        samples and are not promotions from these institutions.
      </p>
    </div>
  )
}
