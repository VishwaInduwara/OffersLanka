import type { Metadata } from 'next'
import Link from 'next/link'
import { Mail, MessageSquare, ShieldAlert } from 'lucide-react'
import { ContactForm } from '@/components/contact-form'
import { BRAND } from '@/lib/brand'

export const metadata: Metadata = {
  title: 'Contact us',
  description: 'Report a wrong offer, request a source link or ask a question about OffersLanka.',
  alternates: { canonical: '/contact' },
}

export default function ContactPage() {
  return (
    <div className="page-container py-8 sm:py-10">
      <header className="max-w-3xl">
        <p className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.14em] text-primary uppercase">
          <Mail className="size-3.5" aria-hidden="true" />
          Contact
        </p>
        <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">Talk to us</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">
          Spotted an offer that changed, a broken source link or a promotion we are missing? Send a note and we will
          re-verify it.
        </p>
      </header>

      <div className="mt-7 grid gap-6 lg:grid-cols-[1fr_18rem]">
        <ContactForm />

        <aside className="space-y-4">
          <div className="rounded-2xl border border-border bg-card p-5">
            <h2 className="flex items-center gap-2 font-display text-base font-bold">
              <MessageSquare className="size-4 text-primary" aria-hidden="true" />
              Faster options
            </h2>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              <li>
                <Link href="/help" className="font-medium text-primary hover:underline">
                  Help &amp; FAQ
                </Link>{' '}
                — answers about cards, privacy and alerts.
              </li>
              <li>
                Look for <strong>Report an issue</strong> on any offer page — that routes straight to our review queue.
              </li>
              <li>
                <Link href="/merchant" className="font-medium text-primary hover:underline">
                  Merchant portal
                </Link>{' '}
                — submit a promotion for verification.
              </li>
            </ul>
          </div>

          <div className="rounded-2xl border border-warning/30 bg-warning-soft p-5">
            <h2 className="flex items-center gap-2 font-display text-base font-bold text-warning">
              <ShieldAlert className="size-4" aria-hidden="true" />
              Never share card secrets
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-warning">
              We will never ask for card numbers, CVVs, PINs or online banking passwords — not here, not in email.
            </p>
          </div>

          <p className="text-xs text-muted-foreground">
            Prefer email? Write to{' '}
            <a href={`mailto:${BRAND.supportEmail}`} className="font-medium text-primary hover:underline">
              {BRAND.supportEmail}
            </a>
            .
          </p>
        </aside>
      </div>
    </div>
  )
}
