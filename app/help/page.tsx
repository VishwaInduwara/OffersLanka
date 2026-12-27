import type { Metadata } from 'next'
import Link from 'next/link'
import { HelpCircle } from 'lucide-react'

export const metadata: Metadata = {
  title: 'Help & FAQ',
  description: 'How OffersLanka works, how offers are verified, how we handle your cards and data, and how alerts work.',
  alternates: { canonical: '/help' },
}

const FAQS = [
  {
    q: 'Is OffersLanka free to use?',
    a: 'Yes. Browsing, saving, comparing and the calculators are free. You only need an account for personalised matching, saved offers and alerts.',
  },
  {
    q: 'How do I know an offer is real?',
    a: 'Every offer shows a verification badge and a last-checked date. Offers marked “Verified” have been checked against a recorded source, which is linked on the offer page. Offers marked “Demo data” are clearly labelled fictional samples used in this preview — they are not real promotions.',
  },
  {
    q: 'Do you ask for my card number?',
    a: 'Never. You pick the card product you hold (for example “Visa Platinum Credit” from a bank). We never ask for card numbers, CVVs, PINs, OTPs or online banking passwords.',
  },
  {
    q: 'How does eligibility work?',
    a: 'When you add your cards and open an offer, we compare the offer’s eligible card list with the cards in your wallet and tell you whether you hold a matching card. We also match offers by your city, preferred categories and budget to rank recommendations.',
  },
  {
    q: 'Why does an offer show “minimum spend”?',
    a: 'Most card promotions only apply when your transaction is at least a certain amount. The savings calculator applies the minimum spend and any maximum-discount cap, so the estimate reflects the real terms.',
  },
  {
    q: 'How do installment estimates work?',
    a: 'We use the standard formulas for 0% interest, flat-rate and reducing-balance plans. The calculator notes whether interest applies to the original purchase or the final charged amount. Bank statements are always final.',
  },
  {
    q: 'How do alerts work?',
    a: 'If you consent in Settings, we can notify you when saved offers are about to expire or when new offers match your cards. You can choose email or browser notifications, frequency and quiet hours, and withdraw consent at any time.',
  },
  {
    q: 'I found a mistake — what should I do?',
    a: 'Use “Report an issue” on the offer page. Reports go to our review queue, and staff re-check the offer against its source.',
  },
]

export default function HelpPage() {
  return (
    <div className="page-container py-8 sm:py-10">
      <header className="max-w-3xl">
        <p className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.14em] text-primary uppercase">
          <HelpCircle className="size-3.5" aria-hidden="true" />
          Help
        </p>
        <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">Help &amp; FAQ</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">
          How offers are verified, how we handle your cards and data, and what to do when something looks off.
        </p>
      </header>

      <div className="mt-7 max-w-3xl space-y-3">
        {FAQS.map((faq) => (
          <details key={faq.q} className="group rounded-2xl border border-border bg-card p-4 open:shadow-sm">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
              {faq.q}
              <span className="text-muted-foreground transition-transform group-open:rotate-45" aria-hidden="true">
                +
              </span>
            </summary>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{faq.a}</p>
          </details>
        ))}
      </div>

      <div className="mt-8 max-w-3xl rounded-2xl border border-border bg-card p-5 text-sm leading-relaxed text-muted-foreground">
        Still stuck? Head to the{' '}
        <Link href="/contact" className="font-medium text-primary hover:underline">
          contact page
        </Link>{' '}
        or read the{' '}
        <Link href="/disclaimer" className="font-medium text-primary hover:underline">
          offer disclaimer
        </Link>
        .
      </div>
    </div>
  )
}
