import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Terms of use',
  description: 'The terms that apply when you use OffersLanka to find and compare card offers in Sri Lanka.',
  alternates: { canonical: '/terms' },
}

export default function TermsPage() {
  return (
    <div className="page-container py-8 sm:py-10">
      <article className="max-w-3xl">
        <p className="text-xs font-semibold tracking-[0.14em] text-primary uppercase">Legal</p>
        <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">Terms of use</h1>
        <p className="mt-2 text-sm text-muted-foreground">Last updated: 27 December 2026</p>

        <div className="mt-6 space-y-6 text-sm leading-relaxed text-muted-foreground">
          <section>
            <h2 className="font-display text-lg font-bold text-foreground">What OffersLanka is</h2>
            <p className="mt-2">
              OffersLanka is an independent directory of credit and debit card promotions in Sri Lanka. We are not a
              bank, card issuer, merchant or financial adviser, and we are not affiliated with any bank or merchant
              listed on the site.
            </p>
          </section>

          <section>
            <h2 className="font-display text-lg font-bold text-foreground">Accuracy of offers</h2>
            <p className="mt-2">
              Offers are provided for information only. Banks and merchants can change or withdraw promotions at any
              time, and eligibility depends on your specific card, account status and the issuer&apos;s terms. The terms
              shown on the issuer&apos;s or merchant&apos;s official materials always take precedence. Always confirm
              before you pay. See the{' '}
              <Link href="/disclaimer" className="font-medium text-primary hover:underline">
                offer disclaimer
              </Link>
              .
            </p>
          </section>

          <section>
            <h2 className="font-display text-lg font-bold text-foreground">Your account</h2>
            <p className="mt-2">
              Keep your sign-in details private, use a password you do not reuse for banking, and never share card
              numbers, CVVs, PINs or OTPs with anyone — including us. You are responsible for activity under your account.
            </p>
          </section>

          <section>
            <h2 className="font-display text-lg font-bold text-foreground">Acceptable use</h2>
            <ul className="mt-2 list-disc space-y-1.5 pl-5">
              <li>Do not scrape, resell or bulk-export the service or its data without written permission.</li>
              <li>Do not submit false reports, spam submissions or content you are not authorised to share.</li>
              <li>Do not attempt to access other users&apos; data or interfere with the service.</li>
            </ul>
          </section>

          <section>
            <h2 className="font-display text-lg font-bold text-foreground">Liability</h2>
            <p className="mt-2">
              The service is provided &ldquo;as is&rdquo; without warranties of any kind. To the extent permitted by law, we are
              not liable for losses arising from reliance on information on the site, including missed or changed
              promotions, or for the acts of banks and merchants.
            </p>
          </section>

          <section>
            <h2 className="font-display text-lg font-bold text-foreground">Changes</h2>
            <p className="mt-2">
              We may update these terms as the service evolves. Material changes will be reflected by the date above.
              Continued use after a change means you accept the updated terms.
            </p>
          </section>
        </div>
      </article>
    </div>
  )
}
