'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Check, Crown, X } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { DiscountTicket } from '@/components/offer/discount-ticket'
import { calculateDiscount } from '@/lib/calculations'
import { describeWeekdays, formatCurrency, formatPercent } from '@/lib/format'
import { describeDiscount, eligibleCardLabels, locationSummary, offerTiming, timingLabel } from '@/lib/offers'
import type { OfferDetail } from '@/types'
import { cn } from '@/lib/utils'

export function CompareTable({ offers }: { offers: OfferDetail[] }) {
  const router = useRouter()
  const defaultAmount = Math.max(10000, ...offers.map((o) => o.min_purchase))
  const [amountInput, setAmountInput] = useState(String(defaultAmount))
  const amount = Number(amountInput) || 0

  const results = useMemo(
    () =>
      offers.map((offer) => ({
        offer,
        timing: offerTiming(offer.start_date, offer.end_date),
        result: calculateDiscount(
          {
            discountType: offer.discount_type,
            discountPercent: offer.discount_percent,
            fixedAmount: offer.fixed_amount,
            cashbackAmount: offer.cashback_amount,
            maxDiscount: offer.max_discount,
            minPurchase: offer.min_purchase,
          },
          amount,
        ),
      })),
    [offers, amount],
  )

  const eligibleResults = results.filter((r) => r.result.eligible)
  const bestSavings = eligibleResults.reduce((max, r) => Math.max(max, r.result.savings), 0)
  const bestValueId = bestSavings > 0 ? eligibleResults.find((r) => r.result.savings === bestSavings)?.offer.id : undefined

  function remove(offerId: string) {
    const remaining = offers.filter((o) => o.id !== offerId).map((o) => o.id)
    router.push(remaining.length > 0 ? `/compare?ids=${remaining.join(',')}` : '/compare')
  }

  return (
    <div>
      <div className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <label htmlFor="compare-amount" className="block text-sm font-semibold">
            Purchase amount to compare
          </label>
          <p className="text-xs text-muted-foreground">Savings are recalculated for every offer using the same amount.</p>
        </div>
        <div className="relative w-full sm:w-56">
          <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-sm text-muted-foreground">Rs.</span>
          <input
            id="compare-amount"
            type="number"
            inputMode="numeric"
            min={0}
            step={500}
            value={amountInput}
            onChange={(e) => setAmountInput(e.target.value)}
            className="h-11 w-full rounded-xl border border-input bg-background pr-3 pl-10 text-sm font-semibold tabular-nums outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/20"
          />
        </div>
      </div>

      <div className="mt-5 overflow-x-auto rounded-2xl border border-border bg-card">
        <table className="w-full min-w-[44rem] border-collapse text-sm">
          <caption className="sr-only">Side-by-side comparison of {offers.length} offers</caption>
          <thead>
            <tr className="border-b border-border">
              <th scope="col" className="w-40 bg-muted/40 p-4 text-left text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                Offer
              </th>
              {results.map(({ offer, timing }) => (
                <th key={offer.id} scope="col" className="min-w-[13rem] p-4 text-left align-top">
                  <div className="flex items-start justify-between gap-2">
                    <DiscountTicket offer={offer} size="sm" className="w-20 rounded-xl" />
                    <button
                      type="button"
                      onClick={() => remove(offer.id)}
                      aria-label={`Remove ${offer.title} from comparison`}
                      className="inline-flex size-7 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                    >
                      <X className="size-3.5" aria-hidden="true" />
                    </button>
                  </div>
                  <p className="mt-2 text-[11px] font-medium text-muted-foreground">{offer.merchant.name}</p>
                  <Link href={`/offers/${offer.slug}`} className="mt-0.5 block font-semibold leading-snug hover:text-primary">
                    {offer.title}
                  </Link>
                  <p className="mt-1.5 text-xs text-muted-foreground">{timingLabel(timing)}</p>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <CompareRow label="Deal" results={results} render={(o) => describeDiscount(o)} />
            <tr className="border-b border-border">
              <th scope="row" className="bg-muted/40 p-4 text-left text-xs font-semibold text-muted-foreground">
                Estimated savings
              </th>
              {results.map(({ offer, result }) => (
                <td
                  key={offer.id}
                  className={cn(
                    'p-4 align-top',
                    offer.id === bestValueId && 'bg-savings-soft',
                  )}
                >
                  {result.eligible ? (
                    <>
                      <p className="flex items-center gap-1.5 font-display text-xl font-extrabold text-savings tabular-nums">
                        {formatCurrency(result.savings)}
                        {offer.id === bestValueId && (
                          <Badge tone="savings">
                            <Crown className="size-3" aria-hidden="true" />
                            Best value
                          </Badge>
                        )}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        You pay {formatCurrency(result.payAtCounter)} · {formatPercent(result.effectiveRate)} effective
                      </p>
                    </>
                  ) : (
                    <p className="text-xs text-warning">{result.explanation}</p>
                  )}
                </td>
              ))}
            </tr>
            <CompareRow label="Minimum spend" results={results} render={(o) => formatCurrency(o.min_purchase)} />
            <CompareRow label="Maximum discount" results={results} render={(o) => (o.max_discount ? formatCurrency(o.max_discount) : 'No cap stated')} />
            <CompareRow label="Bank" results={results} render={(o) => o.bank?.name ?? 'Any payment method'} />
            <CompareRow
              label="Eligible cards"
              results={results}
              render={(o) =>
                o.eligible_cards.length > 0 ? eligibleCardLabels(o).join(' · ') : o.bank ? `Any ${o.bank.short_name} card` : 'Any card'
              }
            />
            <CompareRow label="Installments" results={results} render={(o) => (o.installment_plans.length > 0 ? `${o.installment_plans.length} plan${o.installment_plans.length === 1 ? '' : 's'} available` : 'Not offered')} />
            <CompareRow label="Where" results={results} render={(o) => locationSummary(o)} />
            <CompareRow label="Channel" results={results} render={(o) => (o.online_only ? 'Online only' : 'In-store')} />
            <CompareRow label="Days valid" results={results} render={(o) => describeWeekdays(o.valid_weekdays)} />
            <CompareRow label="Ends" results={results} render={(o) => o.end_date} />
            <CompareRow
              label="Verified"
              results={results}
              render={(o) =>
                o.verification_status === 'verified' ? (
                  <Check className="size-4 text-primary" aria-label="Verified" />
                ) : (
                  <span className="text-xs text-warning">Not yet</span>
                )
              }
            />
            <CompareRow label="Promo code" results={results} render={(o) => o.promo_code ?? '—'} />
          </tbody>
        </table>
      </div>
    </div>
  )
}

function CompareRow({
  label,
  results,
  render,
}: {
  label: string
  results: { offer: OfferDetail }[]
  render: (offer: OfferDetail) => React.ReactNode
}) {
  return (
    <tr className="border-b border-border last:border-b-0">
      <th scope="row" className="bg-muted/40 p-4 text-left align-top text-xs font-semibold text-muted-foreground">
        {label}
      </th>
      {results.map(({ offer }) => (
        <td key={offer.id} className="p-4 align-top text-sm leading-relaxed">
          {render(offer)}
        </td>
      ))}
    </tr>
  )
}
