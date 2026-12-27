import Image from 'next/image'
import Link from 'next/link'
import { ArrowUpRight, Search } from 'lucide-react'
import { DiscountTicket } from '@/components/offer/discount-ticket'
import { discountHeadline, timingLabel, offerTiming } from '@/lib/offers'
import { formatDate } from '@/lib/format'
import type { OfferListItem } from '@/types'

type Labels = {
  badge: string
  title: string
  subtitle: string
  searchPlaceholder: string
  searchButton: string
  popular: string
}

const POPULAR_SEARCHES = [
  { label: 'Groceries', href: '/explore?category=groceries' },
  { label: '0% installments', href: '/explore?installments=1' },
  { label: 'Weekend dining', href: '/explore?category=restaurants&valid=weekend' },
  { label: 'Electronics', href: '/explore?category=electronics' },
]

export function HomeHero({
  labels,
  stats,
  spotlight,
}: {
  labels: Labels
  stats: { offers: number; banks: number; merchants: number }
  spotlight: OfferListItem | null
}) {
  const timing = spotlight ? offerTiming(spotlight.start_date, spotlight.end_date) : null

  return (
    <section className="relative overflow-hidden border-b border-border">
      <div
        className="ledger-grid pointer-events-none absolute inset-0 -z-10 opacity-60 [mask-image:linear-gradient(to_bottom,black,transparent_85%)]"
        aria-hidden="true"
      />
      <div className="page-container grid items-center gap-12 py-12 lg:grid-cols-[1.05fr_0.95fr] lg:py-20">
        <div className="animate-fade-up">
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
            <span className="size-1.5 rounded-full bg-savings" aria-hidden="true" />
            {labels.badge}
          </span>

          <h1 className="mt-5 font-display text-[2.5rem] leading-[1.04] font-extrabold tracking-tight text-balance sm:text-5xl xl:text-[3.4rem]">
            {labels.title}
          </h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">{labels.subtitle}</p>

          <form action="/explore" method="get" role="search" className="mt-7 flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <label htmlFor="hero-search" className="sr-only">
                {labels.searchPlaceholder}
              </label>
              <input
                id="hero-search"
                name="q"
                type="search"
                placeholder={labels.searchPlaceholder}
                className="h-12 w-full rounded-xl border border-border bg-card pr-4 pl-10 text-sm shadow-sm transition-colors outline-none placeholder:text-muted-foreground focus:border-primary/60 focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <button
              type="submit"
              className="inline-flex h-12 items-center justify-center rounded-xl bg-primary px-6 text-sm font-semibold text-primary-foreground shadow-sm shadow-primary/20 transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              {labels.searchButton}
            </button>
          </form>

          <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span className="font-medium">{labels.popular}</span>
            {POPULAR_SEARCHES.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-full border border-border bg-card px-2.5 py-1 text-xs font-medium text-foreground/80 transition-colors hover:border-primary/50 hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                {item.label}
              </Link>
            ))}
          </div>

          <dl className="mt-9 grid max-w-md grid-cols-3 gap-5 border-t border-border pt-6">
            {[
              { value: stats.offers, label: 'Live offers' },
              { value: stats.banks, label: 'Card issuers' },
              { value: stats.merchants, label: 'Partner merchants' },
            ].map((stat) => (
              <div key={stat.label}>
                <dt className="order-2 text-xs text-muted-foreground">{stat.label}</dt>
                <dd className="font-display text-2xl font-extrabold tracking-tight tabular-nums">{stat.value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="relative mx-auto w-full max-w-lg lg:max-w-none">
          <div className="absolute -inset-8 -z-10 rounded-[3rem] bg-primary/10 blur-3xl" aria-hidden="true" />
          <Image
            src="/images/hero-tickets.png"
            alt="Illustration of stacked voucher tickets and payment cards"
            width={1024}
            height={768}
            priority
            className="w-full rounded-3xl border border-border shadow-2xl shadow-primary/10"
          />

          {spotlight && timing && (
            <div className="absolute -bottom-6 -left-3 w-[17rem] rounded-2xl border border-border bg-card p-3 shadow-xl shadow-black/10 sm:-left-6">
              <div className="flex items-stretch gap-3">
                <DiscountTicket offer={spotlight} size="sm" className="w-20 shrink-0 rounded-xl" />
                <div className="min-w-0 flex-1 py-0.5">
                  <p className="truncate text-[11px] font-medium text-muted-foreground">{spotlight.merchant_name}</p>
                  <p className="line-clamp-2 text-sm leading-snug font-semibold">{spotlight.title}</p>
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    {timingLabel(timing)} · {formatDate(spotlight.end_date)}
                  </p>
                </div>
              </div>
              <Link
                href={`/offers/${spotlight.slug}`}
                className="mt-2.5 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                {discountHeadline(spotlight).detail}
                <ArrowUpRight className="size-3.5" aria-hidden="true" />
              </Link>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
