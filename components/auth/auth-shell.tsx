import Link from 'next/link'
import { BadgeCheck, Bookmark, CreditCard, Radar } from 'lucide-react'
import { LogoMark } from '@/components/brand/logo'

export function AuthShell({
  title,
  description,
  children,
  footer,
}: {
  title: string
  description: string
  children: React.ReactNode
  footer?: React.ReactNode
}) {
  return (
    <div className="page-container py-10 sm:py-14">
      <div className="mx-auto grid max-w-5xl overflow-hidden rounded-3xl border border-border bg-card shadow-xl shadow-black/5 lg:grid-cols-[0.9fr_1.1fr]">
        <aside className="relative hidden flex-col justify-between overflow-hidden bg-brand-ink p-8 text-white lg:flex">
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.14]"
            style={{
              backgroundImage:
                'radial-gradient(circle at 20% 20%, #60a5fa 0, transparent 45%), radial-gradient(circle at 85% 70%, #34d399 0, transparent 40%)',
            }}
            aria-hidden="true"
          />
          <div className="relative">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <LogoMark className="size-10" />
              <span className="font-display text-xl font-extrabold tracking-tight">
                Offers<span className="text-blue-300">Lanka</span>
              </span>
            </Link>
            <p className="mt-6 font-display text-2xl leading-tight font-bold text-balance">
              Every card offer in Sri Lanka, in one clean ledger.
            </p>
          </div>

          <ul className="relative mt-10 space-y-4 text-sm text-blue-50/90">
            {[
              { icon: CreditCard, text: 'Add the cards you already hold — never your card numbers.' },
              { icon: Radar, text: 'Personalised matches ranked by savings, distance and urgency.' },
              { icon: Bookmark, text: 'Save offers, compare them side by side and get expiry alerts.' },
              { icon: BadgeCheck, text: 'Verified status and last-checked dates on every promotion.' },
            ].map((item) => (
              <li key={item.text} className="flex items-start gap-3">
                <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg bg-white/10">
                  <item.icon className="size-4" aria-hidden="true" />
                </span>
                <span className="leading-relaxed">{item.text}</span>
              </li>
            ))}
          </ul>

          <p className="relative text-xs text-blue-100/60">
            Demo environment: offers are sample data and clearly labelled.
          </p>
        </aside>

        <div className="p-6 sm:p-10">
          <div className="mx-auto w-full max-w-md">
            <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{description}</p>
            <div className="mt-6">{children}</div>
            {footer && <div className="mt-6 border-t border-border pt-4 text-sm text-muted-foreground">{footer}</div>}
          </div>
        </div>
      </div>
    </div>
  )
}
