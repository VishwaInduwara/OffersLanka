import Link from 'next/link'
import { Plus, Search } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { OfferStatusButtons } from '@/components/admin/admin-controls'
import { requireStaff } from '@/lib/auth'
import { listAdminOffers } from '@/lib/data/admin'
import { formatDate } from '@/lib/format'
import { describeDiscount } from '@/lib/offers'
import type { OfferStatus } from '@/types'
import { cn } from '@/lib/utils'

const STATUSES: Array<OfferStatus | 'all'> = ['all', 'published', 'pending_review', 'draft', 'rejected', 'archived', 'expired']

const STATUS_TONE: Record<string, 'primary' | 'neutral' | 'savings' | 'warning' | 'danger'> = {
  published: 'savings',
  pending_review: 'warning',
  draft: 'neutral',
  rejected: 'danger',
  archived: 'neutral',
  expired: 'neutral',
}

export default async function AdminOffersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string }>
}) {
  await requireStaff()
  const sp = await searchParams
  const status = STATUSES.includes(sp.status as OfferStatus) ? (sp.status as OfferStatus | 'all') : 'all'
  const q = sp.q?.trim() ?? ''
  const offers = await listAdminOffers({ status, q })

  function href(nextStatus: OfferStatus | 'all') {
    const params = new URLSearchParams()
    if (nextStatus !== 'all') params.set('status', nextStatus)
    if (q) params.set('q', q)
    const qs = params.toString()
    return qs ? `/admin/offers?${qs}` : '/admin/offers'
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold">Offers</h2>
          <p className="mt-1 text-sm text-muted-foreground">Approve, edit and archive offers. Changes are audit-logged and versioned.</p>
        </div>
        <Link
          href="/admin/offers/new"
          className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
        >
          <Plus className="size-4" aria-hidden="true" />
          New offer
        </Link>
      </div>

      <div className="mt-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <nav aria-label="Filter by status" className="flex flex-wrap gap-1.5">
          {STATUSES.map((s) => (
            <Link
              key={s}
              href={href(s)}
              aria-current={status === s ? 'page' : undefined}
              className={cn(
                'rounded-full border px-3 py-1.5 text-xs font-medium transition-colors',
                status === s ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card hover:bg-muted',
              )}
            >
              {s.replace('_', ' ')}
            </Link>
          ))}
        </nav>
        <form action="/admin/offers" method="get" role="search" className="flex items-center gap-2 rounded-xl border border-border bg-card px-3 py-1.5">
          {status !== 'all' && <input type="hidden" name="status" value={status} />}
          <Search className="size-4 text-muted-foreground" aria-hidden="true" />
          <label htmlFor="admin-offer-search" className="sr-only">
            Search offers by title
          </label>
          <input
            id="admin-offer-search"
            name="q"
            type="search"
            defaultValue={q}
            placeholder="Search titles…"
            className="h-7 w-44 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
        </form>
      </div>

      {offers.length === 0 ? (
        <p className="mt-6 rounded-2xl border border-dashed border-border bg-card px-4 py-10 text-center text-sm text-muted-foreground">
          No offers match this filter.
        </p>
      ) : (
        <ul className="mt-5 space-y-2.5">
          {offers.map((offer) => (
            <li key={offer.id} className="rounded-2xl border border-border bg-card p-4">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge tone={STATUS_TONE[offer.status] ?? 'neutral'}>{offer.status.replace('_', ' ')}</Badge>
                    <Badge tone={offer.verification_status === 'verified' ? 'primary' : 'warning'}>{offer.verification_status}</Badge>
                    {offer.is_demo && <Badge tone="neutral">demo</Badge>}
                    {offer.is_featured && <Badge tone="savings">featured</Badge>}
                  </div>
                  <Link href={`/admin/offers/${offer.id}`} className="mt-1.5 block truncate font-semibold hover:text-primary">
                    {offer.title}
                  </Link>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {offer.merchant?.name ?? '—'}
                    {offer.bank ? ` · ${offer.bank.short_name}` : ' · merchant-wide'} ·{' '}
                    {describeDiscount({
                      discount_type: offer.discount_type as 'percentage' | 'fixed' | 'cashback' | 'installment',
                      discount_percent: offer.discount_percent,
                      fixed_amount: offer.fixed_amount,
                      cashback_amount: offer.cashback_amount,
                      max_discount: null,
                      min_purchase: 0,
                    })}{' '}
                    · {formatDate(offer.start_date)} → {formatDate(offer.end_date)}
                  </p>
                </div>
                <OfferStatusButtons offerId={offer.id} status={offer.status} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
