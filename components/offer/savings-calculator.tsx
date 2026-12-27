'use client'

import { useMemo, useState } from 'react'
import { Calculator, Info } from 'lucide-react'
import { calculateDiscount, calculateInstallment } from '@/lib/calculations'
import { formatCurrency, formatPercent } from '@/lib/format'
import type { DiscountType, InstallmentPlan } from '@/types'
import { cn } from '@/lib/utils'

type Props = {
  offer: {
    discountType: DiscountType
    discountPercent: number | null
    fixedAmount: number | null
    cashbackAmount: number | null
    maxDiscount: number | null
    minPurchase: number
  }
  plans: InstallmentPlan[]
}

const inputClass =
  'h-11 w-full rounded-xl border border-input bg-background pr-3 pl-10 text-sm font-medium tabular-nums outline-none transition-colors focus:border-primary/60 focus:ring-2 focus:ring-primary/20'

export function SavingsCalculator({ offer, plans }: Props) {
  const defaultAmount = Math.max(offer.minPurchase, 10000)
  const [amountInput, setAmountInput] = useState(String(defaultAmount))
  const amount = Number(amountInput) || 0

  const [planId, setPlanId] = useState(plans[0]?.id ?? '')
  const [months, setMonths] = useState(plans[0]?.months?.[0] ?? 0)

  const discount = useMemo(
    () =>
      calculateDiscount(
        {
          discountType: offer.discountType,
          discountPercent: offer.discountPercent,
          fixedAmount: offer.fixedAmount,
          cashbackAmount: offer.cashbackAmount,
          maxDiscount: offer.maxDiscount,
          minPurchase: offer.minPurchase,
        },
        amount,
      ),
    [amount, offer],
  )

  const plan = plans.find((p) => p.id === planId) ?? plans[0] ?? null
  const activeMonths = plan ? (plan.months.includes(months) ? months : plan.months[0]) : 0

  const installment = useMemo(() => {
    if (!plan || !activeMonths) return null
    // 'original' plans calculate interest on the pre-discount purchase; 'charged' on the final amount.
    const principal = plan.amount_basis === 'original' ? amount : discount.payAtCounter
    return {
      principal,
      result: calculateInstallment({
        amount: principal,
        months: activeMonths,
        method: plan.interest_method,
        annualRate: plan.annual_rate,
        processingFee: plan.processing_fee,
      }),
    }
  }, [plan, activeMonths, amount, discount.payAtCounter])

  return (
    <section aria-labelledby="calc-heading" className="rounded-2xl border border-border bg-card p-5">
      <h2 id="calc-heading" className="flex items-center gap-2 font-display text-base font-bold">
        <Calculator className="size-4 text-primary" aria-hidden="true" />
        Savings calculator
      </h2>
      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
        See how much this offer saves on your planned purchase. Enter an amount in Sri Lankan rupees.
      </p>

      <div className="mt-4">
        <label htmlFor="calc-amount" className="mb-1.5 block text-xs font-semibold tracking-wide text-muted-foreground uppercase">
          Purchase amount
        </label>
        <div className="relative">
          <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-sm text-muted-foreground">
            Rs.
          </span>
          <input
            id="calc-amount"
            type="number"
            inputMode="numeric"
            min={0}
            step={500}
            value={amountInput}
            onChange={(e) => setAmountInput(e.target.value)}
            className={inputClass}
          />
        </div>
        {offer.minPurchase > 0 && (
          <p className="mt-1.5 text-xs text-muted-foreground">
            Minimum spend for this offer is {formatCurrency(offer.minPurchase)}.
          </p>
        )}
      </div>

      <dl className="mt-4 overflow-hidden rounded-xl border border-border">
        <div className="flex items-center justify-between gap-3 bg-savings-soft px-4 py-3">
          <dt className="text-sm font-medium text-savings-foreground">You save</dt>
          <dd className="font-display text-xl font-extrabold text-savings tabular-nums">
            {discount.eligible ? formatCurrency(discount.savings) : '—'}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-3 border-t border-border px-4 py-2.5 text-sm">
          <dt className="text-muted-foreground">Pay at the counter</dt>
          <dd className="font-semibold tabular-nums">{formatCurrency(discount.payAtCounter)}</dd>
        </div>
        <div className="flex items-center justify-between gap-3 border-t border-border px-4 py-2.5 text-sm">
          <dt className="text-muted-foreground">Effective saving</dt>
          <dd className="font-semibold tabular-nums">{formatPercent(discount.effectiveRate)}</dd>
        </div>
      </dl>

      <p className="mt-3 flex items-start gap-1.5 text-xs leading-relaxed text-muted-foreground">
        <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
        {discount.explanation}
      </p>

      {plan && (
        <div className="mt-5 border-t border-dashed border-border pt-4">
          <h3 className="text-sm font-semibold">Installment plan estimate</h3>
          {plans.length > 1 && (
            <label className="mt-2 block">
              <span className="sr-only">Choose a plan</span>
              <select
                value={plan.id}
                onChange={(e) => {
                  setPlanId(e.target.value)
                  const next = plans.find((p) => p.id === e.target.value)
                  setMonths(next?.months[0] ?? 0)
                }}
                className="h-9 w-full rounded-lg border border-border bg-card px-2.5 text-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                {plans.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.bank?.short_name ? `${p.bank.short_name} · ` : ''}
                    {p.title}
                  </option>
                ))}
              </select>
            </label>
          )}

          <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="Tenure in months">
            {plan.months.map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={activeMonths === m}
                onClick={() => setMonths(m)}
                className={cn(
                  'h-8 rounded-lg border px-3 text-xs font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                  activeMonths === m ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card hover:bg-muted',
                )}
              >
                {m} months
              </button>
            ))}
          </div>

          {installment && (
            <>
              <dl className="mt-3 space-y-2 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted-foreground">Monthly payment</dt>
                  <dd className="font-display text-lg font-bold tabular-nums">{formatCurrency(installment.result.monthly)}</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted-foreground">Interest ({plan.interest_method})</dt>
                  <dd className="font-medium tabular-nums">{formatCurrency(installment.result.totalInterest)}</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted-foreground">Processing fee</dt>
                  <dd className="font-medium tabular-nums">
                    {plan.processing_fee === null ? 'Not disclosed' : formatCurrency(plan.processing_fee)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3 border-t border-border pt-2">
                  <dt className="font-medium">Total payable</dt>
                  <dd className="font-bold tabular-nums">{formatCurrency(installment.result.totalPayable)}</dd>
                </div>
              </dl>
              <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
                {plan.min_amount > 0 && installment.principal < plan.min_amount
                  ? `Plan requires a minimum of ${formatCurrency(plan.min_amount)}.`
                  : `Interest is calculated on ${plan.amount_basis === 'original' ? 'the original purchase' : 'the final charged amount'} of ${formatCurrency(installment.principal)}.`}{' '}
                Estimates only — your bank&apos;s statement is final.
              </p>
            </>
          )}
        </div>
      )}
    </section>
  )
}
