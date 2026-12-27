import type { Metadata } from 'next'
import Link from 'next/link'
import { BRAND } from '@/lib/brand'

export const metadata: Metadata = {
  title: 'Privacy policy',
  description: 'What OffersLanka stores, why we store it, how long we keep it and the rights you have over your data.',
  alternates: { canonical: '/privacy' },
}

export default function PrivacyPage() {
  return (
    <div className="page-container py-8 sm:py-10">
      <article className="max-w-3xl">
        <p className="text-xs font-semibold tracking-[0.14em] text-primary uppercase">Legal</p>
        <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">Privacy policy</h1>
        <p className="mt-2 text-sm text-muted-foreground">Last updated: 27 December 2026</p>

        <div className="mt-6 space-y-6 text-sm leading-relaxed text-muted-foreground">
          <section>
            <h2 className="font-display text-lg font-bold text-foreground">What we collect</h2>
            <ul className="mt-2 list-disc space-y-1.5 pl-5">
              <li>Account details: display name, email address and preferred language.</li>
              <li>Card products you choose to add (bank and product name only — never card numbers, CVVs, PINs or OTPs).</li>
              <li>Preferences: district/city, categories, budget range, offer types and notification choices.</li>
              <li>Activity: saved offers, offers you viewed recently, notifications and reports you submit.</li>
              <li>Technical basics needed to run the service, including security cookies and basic request logs.</li>
            </ul>
          </section>

          <section>
            <h2 className="font-display text-lg font-bold text-foreground">Why we collect it</h2>
            <ul className="mt-2 list-disc space-y-1.5 pl-5">
              <li>To match offers to the cards you hold and the things you buy.</li>
              <li>To rank recommendations by savings, location, category fit and urgency.</li>
              <li>To send the notifications you have asked for — and nothing else.</li>
              <li>To detect broken or changed offers and improve accuracy.</li>
            </ul>
          </section>

          <section>
            <h2 className="font-display text-lg font-bold text-foreground">Storage and security</h2>
            <p className="mt-2">
              Data is stored in our Supabase Postgres database. Row Level Security restricts every personal table so that
              you can only read and change your own rows. Administrative actions are restricted to staff roles and
              recorded in an audit log. The theme setting and compare tray are kept only in your browser.
            </p>
          </section>

          <section>
            <h2 className="font-display text-lg font-bold text-foreground">Sharing</h2>
            <p className="mt-2">
              We do not sell personal data. We do not share your data with banks or merchants. Infrastructure providers
              (hosting, database, email delivery) process data on our behalf under their terms.
            </p>
          </section>

          <section>
            <h2 className="font-display text-lg font-bold text-foreground">Retention and control</h2>
            <p className="mt-2">
              You can download a copy of your data from{' '}
              <Link href="/settings" className="font-medium text-primary hover:underline">
                Settings
              </Link>{' '}
              and delete your account there at any time. Deleting your account removes your profile, cards, preferences,
              saved offers and notifications.
            </p>
          </section>

          <section>
            <h2 className="font-display text-lg font-bold text-foreground">Contact</h2>
            <p className="mt-2">
              Questions about privacy? Use the{' '}
              <Link href="/contact" className="font-medium text-primary hover:underline">
                contact page
              </Link>{' '}
              or email {BRAND.supportEmail}.
            </p>
          </section>
        </div>
      </article>
    </div>
  )
}
