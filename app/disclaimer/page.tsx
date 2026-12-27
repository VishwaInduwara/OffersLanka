import type { Metadata } from 'next'
import Link from 'next/link'
import { ShieldAlert } from 'lucide-react'

export const metadata: Metadata = {
  title: 'Offer disclaimer',
  description: 'How to read verification badges, demo-data labels and estimated savings on OffersLanka.',
  alternates: { canonical: '/disclaimer' },
}

const POINTS = [
  {
    title: 'Verification means we checked — not that we guarantee',
    body: 'A “Verified” badge means an editor compared the offer details with a recorded official source on the date shown as “last checked”. Issuers can still change terms at any time without notice.',
  },
  {
    title: '“Demo data” offers are fictional samples',
    body: 'In this preview environment, offers, merchants and installment plans flagged as demo data are fabricated examples created for testing. They are not offers from any real bank or merchant.',
  },
  {
    title: 'Savings and installment figures are estimates',
    body: 'Calculators apply the stated percentage or fixed amount, caps and minimum spend. For installments we use standard formulas for zero, flat-rate and reducing-balance interest. Your bank’s statement is always final.',
  },
  {
    title: 'Eligibility depends on your card and account',
    body: 'Holding a matching card product is a strong signal but not a guarantee: the issuer may exclude certain card variants, account states or transactions.',
  },
  {
    title: 'Not financial advice',
    body: 'Nothing on OffersLanka is financial, tax or legal advice. Consider whether an installment plan or card offer suits your finances before using it.',
  },
  {
    title: 'We never ask for card secrets',
    body: 'No genuine offer requires you to share a CVV, PIN or OTP. If anything on the site or an offer page asks for one, report it immediately.',
  },
]

export default function DisclaimerPage() {
  return (
    <div className="page-container py-8 sm:py-10">
      <article className="max-w-3xl">
        <p className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.14em] text-primary uppercase">
          <ShieldAlert className="size-3.5" aria-hidden="true" />
          Legal
        </p>
        <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">Offer disclaimer</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          How to read the badges, numbers and estimates on OffersLanka so you can rely on them exactly as much as they
          deserve.
        </p>

        <div className="mt-7 grid gap-3 sm:grid-cols-2">
          {POINTS.map((point) => (
            <section key={point.title} className="rounded-2xl border border-border bg-card p-5">
              <h2 className="font-display text-base font-bold">{point.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{point.body}</p>
            </section>
          ))}
        </div>

        <p className="mt-7 rounded-2xl border border-warning/30 bg-warning-soft p-4 text-sm leading-relaxed text-warning">
          Found an offer that no longer matches its terms? Use “Report an issue” on the offer page or{' '}
          <Link href="/contact" className="font-semibold underline">
            contact us
          </Link>
          .
        </p>
      </article>
    </div>
  )
}
